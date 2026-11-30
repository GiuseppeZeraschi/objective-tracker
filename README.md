# Objective tracker

A personal web app for annual review objectives:

- Add objectives for each review year (1 April – 31 March by default).
- Attach evidence: Jira tickets and Bitbucket pull requests (recognised automatically), other links, screenshots (choose a file, drag and drop, or paste) and notes.
- Rate each objective's progress from 1 to 4.
- Get a push notification on an **Android phone at 2pm UK time every weekday** reminding you to add evidence.

You use the app on a laptop. The phone only receives the reminder, after a one-off sign-in and "Enable reminders" in Chrome.

It runs entirely on free tiers that don't need a payment card: **Supabase** (database, sign-in, image storage, scheduled reminder function) and **Netlify** (hosting).

Design documents are in [specs/001-objective-tracker/](specs/001-objective-tracker/). The step-by-step setup, deployment and validation guide is [quickstart.md](specs/001-objective-tracker/quickstart.md).

## Stack

| Area | Choice |
|---|---|
| App | React 19 + TypeScript (strict), Vite, React Router, TanStack Query, react-hook-form + zod, Tailwind CSS |
| Push | Web Push with a custom service worker (`src/sw.ts`, via vite-plugin-pwa `injectManifest`) |
| Backend | Supabase: Postgres with Row Level Security, Auth (email + password), private Storage bucket, Edge Functions (Deno) |
| Schedule | `pg_cron` calls `send-reminders` at 13:00 and 14:00 UTC, Monday to Friday. The function only sends at 14:xx London time, so BST and GMT both work |
| Hosting | Netlify (`netlify.toml`) |

## Project layout

```text
src/
  app/            router, providers, auth, layout
  features/       objectives, evidence, rating, review-years, reminders, auth
  lib/            supabase client, classifyLink, images, londonTime, ratings, dates
  sw.ts           service worker: precache, push, notificationclick
supabase/
  migrations/     schema, RLS, storage bucket, cron job
  functions/      send-reminders, send-test-reminder, _shared (+ Deno tests)
  seed.sql        local test users and local Vault secrets
tests/
  unit/           Vitest
  e2e/            Playwright (needs the local Supabase stack)
```

## Requirements

- Node 22 or later. `.nvmrc` pins 24, so run `nvm use`.
- Docker (or OrbStack, Colima or Podman) for the local Supabase stack. This is only needed for local backend development and the e2e tests.
- The Supabase CLI and Deno are installed as dev dependencies. Run them with `npx supabase …` and `npx deno …`.

## Local development

```bash
nvm use
npm install
npx web-push generate-vapid-keys            # one-off; keep the private key secret
cp .env.example .env.local                   # fill VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_VAPID_PUBLIC_KEY
cp supabase/.env.example supabase/.env.local # fill VAPID_* (CRON_SECRET must match seed.sql)
npx supabase start                           # prints the local URL, anon key and service_role key
npx supabase db reset                        # applies migrations + seed (users owner@/other@example.test, password123)
npx supabase functions serve --env-file supabase/.env.local
npm run dev                                  # http://localhost:5173
npm run db:types                             # regenerate src/lib/database.types.ts from the local schema
```

## Tests

```bash
npm run typecheck
npm run lint
npm test                 # unit tests (classifyLink, London time, review years)
npm run test:functions   # Deno tests for the Edge Functions, including real Web Push encryption
npm run test:e2e         # Playwright; needs the local stack and these environment variables:
                         #   E2E_SUPABASE_SERVICE_ROLE_KEY=<service_role key from `npx supabase status`>
                         #   E2E_SUPABASE_ANON_KEY=<anon key> (optional, enables the direct-API RLS checks)
```

The e2e helpers refuse to run against a hosted (`*.supabase.co`) project.

## Deploying (free)

Follow the "Free deployment" section in [quickstart.md](specs/001-objective-tracker/quickstart.md). In short:

1. **Supabase**:
   - `npx supabase link` → `npx supabase db push` → `npx supabase functions deploy send-reminders send-test-reminder`
   - `npx supabase secrets set VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… VAPID_SUBJECT=mailto:… CRON_SECRET=…`
   - In the SQL editor, run `select vault.create_secret('https://<ref>.supabase.co', 'project_url'); select vault.create_secret('<CRON_SECRET>', 'cron_secret');`
   - Sign up once in the app, then turn off **Allow new users to sign up** (Authentication → Providers → Email).
2. **Netlify**: import the repo. `netlify.toml` provides the build settings. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_VAPID_PUBLIC_KEY`, and deploy to production from `main` only.
3. **Android phone**: open the site in Chrome, sign in, go to **Reminders** → **Enable reminders on this device** → **Send test reminder**.

## Free-tier limits

- **Supabase** pauses a free project after 7 days with no activity. The weekday reminder job and normal use keep it active. If it does pause, restore it from the dashboard; no data is lost. Limits: 500 MB database, 1 GB storage. Screenshots are compressed to about 1.5 MB or less before upload.
- **Netlify Free** has a monthly credit allowance. Production deploys use most of it. If it runs out, the site pauses until the next month; you're never charged.

## Data

Evidence must not contain customer personal data. Redact screenshots before uploading.
