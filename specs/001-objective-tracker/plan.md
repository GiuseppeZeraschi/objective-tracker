# Implementation Plan: Annual Review Objective Tracker

**Branch**: `001-objective-tracker` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-objective-tracker/spec.md`

## Summary

This is a personal web app, used on a **laptop**, for recording annual review objectives, attaching evidence to them (Jira, Bitbucket and other links, screenshots, notes), and rating progress from 1 to 4. The user's **Android phone** is only used to receive a Web Push reminder at 2pm UK time every weekday, after a one-off sign-in and opt-in.

It is built with **React and TypeScript (Vite)** on the frontend. **Supabase** (free plan) provides Postgres with RLS, Auth, Storage and Edge Functions, and **pg_cron** handles the schedule. The site is hosted on **Netlify** (Free plan). Every service is on a free tier that needs no payment card (see [research.md](./research.md)).

## Technical Context

**Language/Version**: TypeScript 5.x (strict) for the frontend. TypeScript on Deno 2 for the Supabase Edge Functions. SQL (Postgres 15+) for migrations.

**Primary Dependencies**:
- React 19, Vite, React Router, TanStack Query, react-hook-form, zod, Tailwind CSS
- `@supabase/supabase-js` and `vite-plugin-pwa` (injectManifest mode)
- `browser-image-compression`, plus `heic2any` (lazy-loaded, for HEIC files copied to the laptop)
- `jsr:@negrel/webpush` in the Edge Functions

**Storage**: Supabase Postgres with RLS, and a private Supabase Storage bucket `evidence` for screenshots.

**Testing**:
- Vitest + React Testing Library + MSW for unit and component tests
- Playwright for end-to-end tests against a local Supabase stack
- `deno test` for the Edge Functions

**Target Platform**:
- **Laptop**: evergreen desktop browsers (Chrome, Edge, Firefox, Safari). This is where the app is used.
- **Phone**: Chrome on Android, for push reminders only. Only `/login`, `/settings` and `/reminder` need to work at phone width.
- iPhone/iOS is out of scope.

**Project Type**: A web application: a static single-page PWA plus a backend-as-a-service (Supabase) with two serverless functions.

**Performance Goals**:
- The overview is interactive in under 2 s on a laptop on office Wi-Fi.
- On the laptop, link evidence takes under 30 s to add, and a screenshot under 60 s (SC-001).
- The reminder is delivered within 5 minutes of 14:00 UK time on 99% of weekdays (SC-003).

**Constraints**:
- **Zero cost**: no paid tiers and no card on file.
- Supabase free limits: 500 MB database and 1 GB storage. Images are compressed on the client to about 1.5 MB or less.
- The Supabase project pauses after 7 days without activity (see the mitigation in research.md R2).
- Netlify Free has a monthly credit allowance. If it runs out, the site pauses until the next month; there are no charges. Production deploys go out only from `main` to save credits (see research.md R8).
- Push depends on Chrome being allowed to show notifications on the Android phone. Aggressive battery-saving settings on some Android phones can delay notifications (see research.md R3).
- Data is private. RLS is on for every table and for the bucket.

**Scale/Scope**: 1 user, 1 laptop plus 1 Android phone (more devices are allowed), roughly 5–20 objectives per year, a few hundred evidence items per year, and 8 screens.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` is still the **unfilled template** (placeholder principles only), so it imposes no project-specific gates. The plan follows these baseline principles instead:

| Principle | Status |
|---|---|
| Simplicity: one deployable frontend, no custom server, the fewest vendors that meet the requirements | ✅ Pass. Two vendors (Supabase and Netlify), and no hosted API server |
| Testability: core logic in pure, unit-tested functions (`classifyLink`, the London-time window check, zod schemas) | ✅ Pass |
| Security and privacy: authentication required, RLS on every table and the bucket, secrets only in Supabase secrets and Vault | ✅ Pass |
| Data policy: no customer PII stored. The app holds the user's own work evidence, and the assumptions in the spec ask users to redact customer data from screenshots | ✅ Pass |
| Zero cost (user constraint) | ✅ Pass. All services are on free tiers with no card |

**Post-design re-check**: ✅ Pass. Phase 1 added no further services or complexity. Recommendation: run `/speckit-constitution` to fill in the constitution properly before later features.

## Project Structure

### Documentation (this feature)

```text
specs/001-objective-tracker/
├── plan.md              # This file
├── research.md          # Phase 0: technology decisions (R1–R10)
├── data-model.md        # Phase 1: tables, RLS, storage, state transitions
├── quickstart.md        # Phase 1: setup, free deployment, validation scenarios
├── contracts/
│   ├── edge-functions.md   # send-reminders, send-test-reminder, pg_cron
│   ├── push-payload.md     # push JSON + service worker behaviour
│   └── ui-routes.md        # routes + classifyLink contract table
└── tasks.md             # Phase 2 (/speckit-tasks; not created here)
```

### Source Code (repository root)

```text
index.html
netlify.toml                   # build settings, SPA redirect, sw.js/manifest no-cache headers
vite.config.ts                 # vite-plugin-pwa (injectManifest → src/sw.ts)
public/
├── manifest icons (icons/)
src/
├── main.tsx
├── app/                       # router, QueryClient & auth providers, layout, RequireAuth
├── sw.ts                      # service worker: precache, push, notificationclick, pushsubscriptionchange
├── lib/
│   ├── supabase.ts            # typed client (generated database.types.ts)
│   ├── database.types.ts      # `supabase gen types typescript`
│   ├── classifyLink.ts
│   ├── londonTime.ts          # shared with the edge function via copy or import map
│   ├── images.ts              # HEIC conversion, compression, thumbnail, clipboard paste/drop handling
│   └── ratings.ts             # 1–4 label constants
├── features/
│   ├── auth/                  # LoginPage
│   ├── review-years/          # hooks + YearSwitcher + YearsPage
│   ├── objectives/            # OverviewPage, ObjectiveDetailPage, ObjectiveForm, hooks
│   ├── evidence/              # EvidenceList, AddEvidence (Link/Screenshot/Note), hooks
│   ├── rating/                # RatingPicker, RatingBadge
│   └── reminders/             # SettingsPage, ReminderPage (phone landing), usePushSubscription, ReminderStatus
└── components/ui/             # shared primitives (Button, Dialog, Field…)
supabase/
├── config.jsonc   # Supabase CLI v3 config (was config.toml in older CLIs)
├── migrations/                # tables, RLS, view, triggers, storage bucket/policies, pg_cron
├── seed.sql                   # local test data
└── functions/
    ├── _shared/               # webpush sender, londonTime, supabase admin client
    ├── send-reminders/
    └── send-test-reminder/
tests/
├── unit/                      # classifyLink, londonTime, schemas, ratings
└── e2e/                       # Playwright: V1–V8, V15 from quickstart.md
```

**Structure Decision**: The repo is a single Vite project at the root, with a `supabase/` directory for the backend (migrations and Edge Functions). Code under `src/` is grouped by feature so it lines up with the user stories, which keeps US1–US4 roughly independent to build and test. There's no separate `backend/` project because Supabase replaces a custom API server.

## Complexity Tracking

No constitution violations to justify.
