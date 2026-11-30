---
description: "Task list for the Annual Review Objective Tracker"
---

# Tasks: Annual Review Objective Tracker

**Input**: Design documents from `/specs/001-objective-tracker/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: The spec doesn't ask for TDD. The test tasks below are only the ones named in plan.md and research.md R9:
- unit tests for the pure logic (`classifyLink`, London time)
- Deno tests for the reminder function
- Playwright checks that automate the quickstart.md validation scenarios

**Organization**: Tasks are grouped by user story, so each story can be built and tested on its own.

**Field constraints**: [data-model.md](./data-model.md) is the canonical source for every field rule. Tasks cite fields as `data-model.md › table.field`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: The user story the task belongs to (US1–US4)
- Paths are relative to the repo root, following the single-project layout in plan.md

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and tooling

- [X] T001 Scaffold a Vite React 19 + TypeScript project at the repo root: `package.json`, `index.html`, `src/main.tsx`, `src/index.css`, `tsconfig.json` with `strict: true` and `@/*` → `src/*` path alias, and `vite.config.ts` with the same alias
- [X] T002 Add the runtime dependencies listed in plan.md Technical Context to `package.json`: react-router, @tanstack/react-query, react-hook-form, @hookform/resolvers, zod, @supabase/supabase-js, browser-image-compression, heic2any. Add the dev dependencies: vite-plugin-pwa, workbox-precaching, tailwindcss, vitest, @testing-library/react, @testing-library/user-event, jsdom, msw, @playwright/test, eslint, prettier, supabase (CLI)
- [X] T003 [P] Configure Tailwind CSS in `src/index.css` (the `@import "tailwindcss"` and theme tokens) and the Vite plugin in `vite.config.ts`
- [X] T004 [P] Configure ESLint (`eslint.config.js`, with typescript-eslint and react-hooks) and Prettier (`.prettierrc`). Add npm scripts to `package.json`: `dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `test:e2e`, `db:types`
- [X] T005 [P] Configure Vitest in `vitest.config.ts` (jsdom environment) with the setup file `tests/setup.ts`, which loads `@testing-library/jest-dom` and starts the MSW server
- [X] T006 [P] Configure Playwright in `playwright.config.ts`: Chromium desktop at 1280×800 and a Pixel 7 device profile, with `baseURL` http://localhost:5173 and `webServer` running `npm run dev`
- [X] T007 [P] Create `netlify.toml` as described in research.md R8: build command `npm run build`, publish `dist`, `NODE_VERSION = "22"`, SPA redirect `/*` → `/index.html` 200, `Cache-Control: no-cache` for `/sw.js` and `/manifest.webmanifest`, and immutable caching for `/assets/*`
- [X] T008 [P] Create `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VAPID_PUBLIC_KEY`), `supabase/.env.example` (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`) and a `.gitignore` that excludes `.env.local`, `supabase/.env.local`, `dist`, `node_modules` and `test-results`
- [X] T009 Run `supabase init` to create `supabase/config.toml`. Set `[functions.send-reminders] verify_jwt = false` and `[functions.send-test-reminder] verify_jwt = true`, as in contracts/edge-functions.md. Set `site_url` to http://localhost:5173

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Auth, the app shell, the Supabase client and the PWA base that every story needs

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T010 Create the migration `supabase/migrations/20261201000000_base.sql`. It enables the `pgcrypto` and `btree_gist` extensions and adds a shared `public.set_updated_at()` trigger function, which the later migrations attach to each table's `updated_at`
- [X] T011 Create `supabase/seed.sql` with two local test users in `auth.users` and `auth.identities`. Use emails `owner@example.test` and `other@example.test` with password `password123`. These are used by the e2e and RLS tests
- [X] T012 Create the typed Supabase client `src/lib/supabase.ts`. It reads `import.meta.env.VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` and throws a clear error if either is missing. Add a `db:types` script that writes `supabase gen types typescript --local` output to `src/lib/database.types.ts`
- [X] T013 [P] Create shared UI primitives in `src/components/ui/`: `Button.tsx`, `Field.tsx` (label, hint and error), `TextInput.tsx`, `TextArea.tsx`, `ConfirmDialog.tsx` (an accessible modal with focus trap), `Badge.tsx`, `Spinner.tsx`, `EmptyState.tsx` and `Toast.tsx` (with a `useToast` hook)
- [X] T014 [P] Create the `src/app/AuthProvider.tsx` context. It exposes `session`, `user`, `signIn(email, password)` and `signOut()`, and subscribes to `supabase.auth.onAuthStateChange`
- [X] T015 Create `src/features/auth/LoginPage.tsx`: an email and password form (react-hook-form + zod) with an error message on failure. After sign-in it redirects to the `?next=` path, or `/objectives`. It must fit a 360 px wide screen with tap targets of at least 44 px (FR-025)
- [X] T016 Create the app shell. This covers `src/app/providers.tsx` (QueryClient, AuthProvider, Toast), `src/app/RequireAuth.tsx` (redirects to `/login?next=…`), `src/app/Layout.tsx` (a laptop-width header with nav links Objectives, Years and Settings, a sign-out button and an `<Outlet/>`), `src/app/ErrorBoundary.tsx` and `src/app/router.tsx` (`/login` is public, `/` redirects to `/objectives`). Wire them up in `src/main.tsx`
- [X] T017 Configure `vite-plugin-pwa` in `vite.config.ts` with `strategies: 'injectManifest'` and `srcDir: 'src'`, `filename: 'sw.ts'`. Add a manifest (name "Objective tracker", `display: standalone`, theme colour) and icons in `public/icons/` (`icon-192.png`, `icon-512.png`, `badge-72.png`). Create a minimal `src/sw.ts` that only calls `precacheAndRoute(self.__WB_MANIFEST)`, and register it in `src/main.tsx`

**Checkpoint**: `npm run dev` shows the login page, and the seeded owner can sign in and reach an empty, protected layout

---

## Phase 3: User Story 1 – Create and manage review objectives (Priority: P1) 🎯 MVP

**Goal**: Sign in on the laptop, get a default review year, then create, edit, delete and list objectives by year and switch between years.

**Independent Test**: quickstart.md V1–V3 pass. That means a default year exists, objective create, edit and delete work, and each year shows only its own objectives.

- [X] T018 [US1] Create the migration `supabase/migrations/20261201000100_objectives.sql`. It creates `review_years` and `objectives` (without the rating columns, which come in US3), RLS policies `user_id = auth.uid()` on both tables, `updated_at` triggers, and an index on `objectives(review_year_id, position)`. It implements these fields: `data-model.md › review_years.id`, `review_years.user_id`, `review_years.name` (including unique per user), `review_years.starts_on`, `review_years.ends_on` (check against starts_on), the non-overlap exclusion constraint described under review_years, `objectives.id`, `objectives.user_id`, `objectives.review_year_id`, `objectives.title`, `objectives.description`, `objectives.target_date` and `objectives.position`. Then run `npm run db:types`
- [X] T019 [P] [US1] Create zod schemas `ReviewYearInput` in `src/features/review-years/schemas.ts` and `ObjectiveInput` in `src/features/objectives/schemas.ts`. They mirror `data-model.md › review_years.name`, `review_years.starts_on`, `review_years.ends_on`, `objectives.title`, `objectives.description` and `objectives.target_date`, as listed in that file's Validation section
- [X] T020 [P] [US1] Create `src/features/review-years/currentYear.ts` with pure functions `pickCurrentYear(years, today)` and `defaultYearFor(today)`, which returns name `YYYY/YY` and a range from 1 April to 31 March, as in research.md R10. Add a unit test in `tests/unit/currentYear.test.ts` covering a date inside a range, a date outside every range, and dates on either side of 1 April
- [X] T021 [US1] Create TanStack Query hooks in `src/features/review-years/hooks.ts`: `useReviewYears`, `useCreateReviewYear`, `useUpdateReviewYear` and `useEnsureDefaultYear`. The last one inserts `defaultYearFor(today)` when the user has no years. It runs once after sign-in from `src/app/Layout.tsx`. Overlap and duplicate-name errors from Postgres are shown as friendly messages
- [X] T022 [US1] Create `src/features/review-years/useSelectedYear.ts`, which reads `?year=` from the URL and falls back to `pickCurrentYear`. Create `src/features/review-years/YearSwitcher.tsx`, a select that updates `?year=`
- [X] T023 [US1] Create `src/features/review-years/YearsPage.tsx` to list, create, rename and edit dates of review years, using the `ReviewYearInput` schema
- [X] T024 [US1] Create objective hooks in `src/features/objectives/hooks.ts`:
  - `useObjectives(yearId)`, ordered by `position`
  - `useObjective(id)`
  - `useCreateObjective`, which appends at max(position)+1 per `data-model.md › objectives.position`
  - `useUpdateObjective`
  - `useDeleteObjective`
  
  Each one invalidates the relevant queries.
- [X] T025 [US1] Create `src/features/objectives/ObjectiveForm.tsx`, a shared create and edit form (title, description, target date) built on the `ObjectiveInput` schema. Create `src/features/objectives/NewObjectivePage.tsx` and `src/features/objectives/EditObjectivePage.tsx` around it
- [X] T026 [US1] Create `src/features/objectives/OverviewPage.tsx` with a YearSwitcher, an objectives list (title, target date, link to detail), an "Add objective" button, and an empty state that says "Add your first objective". Lay it out for 1024 px and wider
- [X] T027 [US1] Create `src/features/objectives/ObjectiveDetailPage.tsx` showing the title, description, target date and Edit and Delete actions. Delete uses `ConfirmDialog` and returns to `/objectives?year=…`. Leave a clearly marked slot for evidence (US2) and rating (US3)
- [X] T028 [US1] Register the routes `/objectives`, `/objectives/new`, `/objectives/:id`, `/objectives/:id/edit` and `/years` behind `RequireAuth` in `src/app/router.tsx`, as in contracts/ui-routes.md
- [X] T029 [US1] Write the Playwright test `tests/e2e/objectives.spec.ts`, which automates quickstart.md V1 (default year and empty state), V2 without evidence (add, edit, delete objective) and V3 (two years, switch between them). Add a login helper in `tests/e2e/helpers/auth.ts`

**Checkpoint**: US1 works on its own. This is a usable MVP list of annual objectives.

---

## Phase 4: User Story 2 – Attach evidence to an objective (Priority: P1)

**Goal**: Add Jira, Bitbucket and general links, screenshots (choose a file, drag and drop, or paste) and notes to an objective. Edit and delete them. Show evidence counts in the overview.

**Independent Test**: quickstart.md V2 (deleting with evidence) and V4–V7 pass.

- [X] T030 [P] [US2] Write the unit test `tests/unit/classifyLink.test.ts`, which covers every row of the `classifyLink` table in contracts/ui-routes.md
- [X] T031 [P] [US2] Implement `src/lib/classifyLink.ts` as specified in contracts/ui-routes.md and research.md R6 (the `LinkClassification` type, trimming, adding a missing `https://`, Jira `/browse/` and `selectedIssue`, Bitbucket Cloud and Server PR paths, and the scheme allow-list) until T030 passes
- [X] T032 [US2] Create the migration `supabase/migrations/20261201000200_evidence.sql`, which:
  - creates `evidence_items` with RLS, an `updated_at` trigger, and an index on `(objective_id, created_at desc)`
  - implements `data-model.md › evidence_items.id`, `evidence_items.user_id`, `evidence_items.objective_id` (cascade), `evidence_items.kind`, `evidence_items.title`, `evidence_items.description`, `evidence_items.url`, `evidence_items.note_body`, `evidence_items.image_path`, `evidence_items.thumb_path`, `evidence_items.image_width` and `evidence_items.image_height`, including the per-kind check constraint
  - creates the `objective_overview` view with `security_invoker = true` and `evidence_count`
  - creates the private Storage bucket `evidence` with the size limit, MIME types and folder-owner policies given under "Storage: bucket `evidence`" in data-model.md
  
  Then run `npm run db:types`.
- [X] T033 [P] [US2] Create zod schemas `LinkEvidenceInput`, `NoteEvidenceInput` and `ImageEvidenceInput` in `src/features/evidence/schemas.ts`. They mirror `data-model.md › evidence_items.url`, `evidence_items.title`, `evidence_items.description` and `evidence_items.note_body`, and the image file rule in the Validation section. That rule narrows FR-010 to a check on the original file before compression
- [X] T034 [P] [US2] Implement `src/lib/images.ts`, as in research.md R5:
  - `validateImageFile(file)`: type and the 10 MB limit, with a friendly error that lists the accepted formats
  - `toJpegIfHeic(file)`: lazy `import('heic2any')`
  - `compressForUpload(file)`: longest edge 2560 px, about 1.5 MB or less
  - `makeThumbnail(file)`: 400 px WebP
  - `readDimensions(file)`
  - `fileFromClipboard(event)` and `fileFromDrop(event)`
- [X] T035 [US2] Create evidence hooks in `src/features/evidence/hooks.ts`:
  - `useEvidence(objectiveId)`: newest first
  - `useAddLinkEvidence`: runs `classifyLink`, sets `kind`, and has a `findDuplicate(objectiveId, url)` pre-check
  - `useAddNoteEvidence`
  - `useAddImageEvidence`: generates the id on the client, uploads the image and thumbnail to `{user_id}/{objective_id}/{evidence_id}.{ext}` and `.thumb.webp`, then inserts the row and removes the uploaded files if the insert fails
  - `useUpdateEvidence`: re-runs `classifyLink` when the url changes
  - `useDeleteEvidence`: removes the Storage objects, then the row
  - `useSignedImageUrl(path)`: 1-hour signed URLs
- [X] T036 [P] [US2] Create `src/features/evidence/AddLinkEvidence.tsx`. It has a URL field with a live kind badge (Jira, Pull request or Link), a title pre-filled from the `reference` (with the hostname as placeholder for general links), an optional description, and a duplicate warning in `ConfirmDialog`
- [X] T037 [P] [US2] Create `src/features/evidence/AddNoteEvidence.tsx` with title and body fields, using `NoteEvidenceInput`
- [X] T038 [P] [US2] Create `src/features/evidence/AddScreenshotEvidence.tsx`. It has a drop zone, a "choose file" button and paste support (Ctrl/Cmd+V while the panel is focused), a preview before saving, and title and description fields. It shows progress during the HEIC conversion, compression and upload steps and shows `validateImageFile` errors
- [X] T039 [US2] Create `src/features/evidence/AddEvidence.tsx`, a tabbed container (Link, Screenshot, Note) that resets after a successful save
- [X] T040 [US2] Create the evidence display components:
  - `src/features/evidence/EvidenceList.tsx`: newest first, with the date added
  - `src/features/evidence/EvidenceItem.tsx`: a kind icon or badge, and the title linked with `target="_blank" rel="noopener noreferrer"` for links, the note body for notes, or a thumbnail for images. It has inline edit and delete with confirmation
  - `src/features/evidence/ImageViewer.tsx`: a full-size modal using a signed URL
- [X] T041 [US2] Add `AddEvidence` and `EvidenceList` to `src/features/objectives/ObjectiveDetailPage.tsx`, filling the evidence slot from T027
- [X] T042 [US2] Update objective deletion in `src/features/objectives/hooks.ts` and `ObjectiveDetailPage.tsx`:
  - The confirmation says "N evidence items will also be deleted".
  - Before deleting the row, list everything under the Storage prefix `{user_id}/{objective_id}/` and remove it.
  
  Switch `useObjectives` to read from `objective_overview` and show the evidence count in `OverviewPage.tsx`.
- [X] T043 [US2] Write the Playwright test `tests/e2e/evidence.spec.ts`, which automates quickstart.md V2 (deleting with evidence warns about the count), V4 (every classifyLink URL shows the expected badge and title), V5 (duplicate link warning), V6 (file picker PNG, drag-dropped HEIC, clipboard paste, and the 12 MB and `.pdf` rejections) and V7 (note add, edit, delete, newest first). Put the test images in `tests/e2e/fixtures/`

**Checkpoint**: US1 and US2 work. The objectives hold evidence.

---

## Phase 5: User Story 3 – Rate progress on each objective out of 4 (Priority: P2)

**Goal**: Rate each objective from 1 to 4, or leave it unrated, with labels. Record when the rating last changed. Show the rating in the overview.

**Independent Test**: quickstart.md V8 passes.

- [X] T044 [US3] Create the migration `supabase/migrations/20261201000300_rating.sql`. It adds `data-model.md › objectives.rating` (with its check constraint) and `objectives.rating_updated_at`, plus a `BEFORE UPDATE` trigger that sets `rating_updated_at = now()` only when `rating IS DISTINCT FROM OLD.rating`. It then recreates `objective_overview` so it includes the new columns. Run `npm run db:types`
- [X] T045 [P] [US3] Create `src/lib/ratings.ts` with the `RATING_LABELS` map and a `Rating` type (`null | 1 | 2 | 3 | 4`), as defined in the rating labels table under `data-model.md › objectives.rating`. Also add the `RatingInput` zod schema
- [X] T046 [P] [US3] Create `src/features/rating/RatingBadge.tsx` (number and label, with a distinct "Not yet rated" style) and `src/features/rating/RatingPicker.tsx`. The picker is an accessible radio group with 4 options and a "Clear" option, and works with arrow keys
- [X] T047 [US3] Create the `useSetRating` hook in `src/features/rating/hooks.ts`. It makes an optimistic update to the objective and overview queries, rolls back on error, and refetches so it gets the `rating_updated_at` set by the server
- [X] T048 [US3] Add `RatingPicker` and "Rating updated {relative date}" to `src/features/objectives/ObjectiveDetailPage.tsx`, and `RatingBadge` to each row in `src/features/objectives/OverviewPage.tsx`
- [X] T049 [US3] Write the Playwright test `tests/e2e/rating.spec.ts`, which automates quickstart.md V8

**Checkpoint**: US1–US3 work. The objectives show the self-assessment.

---

## Phase 6: User Story 4 – Daily work-day reminder on my phone (Priority: P2)

**Goal**: A one-off opt-in on the Android phone. A push at 14:00 UK time Monday to Friday. Pause, resume and test from either device. Tapping opens `/reminder`.

**Independent Test**: quickstart.md V9–V14 pass. V9, V13 and V14 are manual checks on a real Android phone.

- [X] T050 [US4] Create the migration `supabase/migrations/20261201000400_reminders.sql`, which creates:
  - `reminder_settings`, implementing `data-model.md › reminder_settings.user_id`, `reminder_settings.paused`, `reminder_settings.paused_until` and `reminder_settings.updated_at` (with the shared `updated_at` trigger), with RLS
  - `push_subscriptions`, implementing `data-model.md › push_subscriptions.id`, `push_subscriptions.user_id`, `push_subscriptions.endpoint` (unique), `push_subscriptions.created_at`, `push_subscriptions.p256dh`, `push_subscriptions.auth`, `push_subscriptions.device_label`, `push_subscriptions.last_success_at` and `push_subscriptions.failure_count`, with RLS
  - `reminder_runs`, implementing `data-model.md › reminder_runs.run_date`, `reminder_runs.started_at`, `reminder_runs.sent_count` and `reminder_runs.failed_count`, with RLS enabled and no policies
  
  Then run `npm run db:types`.
- [X] T051 [US4] Create the migration `supabase/migrations/20261201000500_cron.sql`. It enables `pg_cron` and `pg_net` and schedules `daily-evidence-reminder` at `0 13,14 * * 1-5`, calling `send-reminders` with the URL and secret read from Vault (`project_url`, `cron_secret`), as in contracts/edge-functions.md. In `supabase/seed.sql`, create the local Vault secrets with `vault.create_secret('http://host.docker.internal:54321', 'project_url')` and `vault.create_secret('<same value as CRON_SECRET in supabase/.env.local>', 'cron_secret')`, so the local database container can reach the locally served functions. The production values are set by hand in T072
- [X] T052 [P] [US4] Implement the London-time helpers in `supabase/functions/_shared/londonTime.ts`:
  - `londonParts(now)`: the weekday, hour and ISO date in Europe/London, using `Intl.DateTimeFormat`
  - `isReminderWindow(now)`: a weekday and hour 14
  - `isEffectivelyPaused(settings, londonDate)`, per the effective state in `data-model.md › reminder_settings.paused_until`
  
  Copy the file to `src/lib/londonTime.ts` for client use, with a header comment saying the two copies must stay identical.
- [X] T053 [P] [US4] Write the unit test `tests/unit/londonTime.test.ts`. It covers 13:00 and 14:00 UTC in January (GMT) and July (BST), a Saturday, the paused state with and without `paused_until`, and resuming the day after `paused_until`
- [X] T054 [P] [US4] Implement `supabase/functions/_shared/webpush.ts`. It wraps `jsr:@negrel/webpush` using the VAPID secrets, and `sendPush(subscription, payload, { ttl: 14400, urgency: 'high', topic })` returns `{ ok, status }`. Fall back to `npm:web-push` only if `@negrel/webpush` doesn't work, as noted in research.md R3
- [X] T055 [P] [US4] Implement `supabase/functions/_shared/payload.ts` with `buildReminderPayload({ test, runDate })`, producing the JSON defined in contracts/push-payload.md with `url: '/reminder'`. Implement `supabase/functions/_shared/admin.ts`, a service-role Supabase client
- [X] T056 [US4] Implement `supabase/functions/send-reminders/index.ts` exactly as specified in contracts/edge-functions.md: `CRON_SECRET` auth, the window check (skipped by `force`), the `reminder_runs` idempotency insert, choosing unpaused recipients (a user with no `reminder_settings` row counts as **not paused**), the send loop, updates to `push_subscriptions.last_success_at` and `failure_count`, deletion on 404 or 410 or when `failure_count` reaches 5, and the counts in the response. Pass dependencies in through parameters so the logic can be tested
- [X] T057 [US4] Write the Deno test `supabase/functions/send-reminders/index.test.ts`, with a fake clock, a fake database and a fake sender. It covers: outside the window → skipped; a second call on the same date → `already-sent`; a paused user → no send; 410 → subscription deleted; a fifth failure → deleted; `force` skips the window but not the idempotency check
- [X] T058 [US4] Implement `supabase/functions/send-test-reminder/index.ts`, as in contracts/edge-functions.md. It is JWT-authenticated and limited to the caller's subscriptions, with an optional `endpoint` filter. It ignores paused state and the time window, does not touch `reminder_runs`, applies the same 404/410 cleanup, and returns `404 no-subscription` when the caller has none
- [X] T059 [US4] Extend `src/sw.ts` with the `push`, `notificationclick` and `pushsubscriptionchange` handlers specified in contracts/push-payload.md. `push` always shows a notification, falling back to the default title and body. `notificationclick` focuses an existing window and navigates, or opens `/reminder`. `pushsubscriptionchange` re-subscribes using `event.oldSubscription.options.applicationServerKey` and does **not** call the database. The app uploads the new subscription through `resync()` (T060) the next time it opens
- [X] T060 [US4] Implement `src/features/reminders/usePushSubscription.ts`, which:
  - detects support
  - derives the state (`blocked`, `off`, `paused` or `active`) as defined under `data-model.md › reminder_settings` "Effective state"
  - provides `enable()`: a user gesture, then `requestPermission`, then `pushManager.subscribe` with `VITE_VAPID_PUBLIC_KEY`, then an upsert into `push_subscriptions` on `endpoint` with `device_label` taken from the user agent, for example "Android – Chrome"
  - provides `disable()`
  - provides `resync()` for app start (step 5 in contracts/push-payload.md)
- [X] T061 [US4] Implement hooks in `src/features/reminders/hooks.ts`: `useReminderSettings` (gets the row, upserting it if missing), `usePauseReminders(pausedUntil?)`, `useResumeReminders`, `useDevices` (lists `push_subscriptions`), `useRemoveDevice` and `useSendTestReminder` (`supabase.functions.invoke('send-test-reminder')`, which turns `no-subscription` into an "Enable reminders on your phone first" message)
- [X] T062 [P] [US4] Create `src/features/reminders/ReminderStatus.tsx`, a badge and one-line explanation for each state. The **blocked** state includes the Chrome steps: Site settings → Notifications → Allow
- [X] T063 [US4] Create `src/features/reminders/SettingsPage.tsx` with: ReminderStatus; an Enable or Disable button for this device (hidden with an explanation when push isn't supported); Pause, with an optional "resume on" date; Resume; Send test reminder; the registered devices list with Remove; and Android tips (allow Chrome notifications, set Chrome battery to "Unrestricted" if reminders arrive late). It must fit a 360 px screen with tap targets of at least 44 px
- [X] T064 [US4] Create `src/features/reminders/ReminderPage.tsx` for `/reminder`. It shows "Time to add today's evidence on your laptop", a compact ReminderStatus and a link to `/settings`. It must fit a 360 px screen (FR-021, FR-025)
- [X] T065 [US4] Register `/settings` and `/reminder` behind `RequireAuth` in `src/app/router.tsx`. Call `usePushSubscription().resync()` once after sign-in in `src/app/Layout.tsx`. Use a minimal header for `/reminder` and `/settings` at phone width
- [X] T066 [US4] Write the Playwright test `tests/e2e/reminders.spec.ts`, using the Pixel 7 profile and a seeded `push_subscriptions` row. It checks that Settings shows the device and state, that pause, resume and pause-until update the state, that `/reminder` renders, and that Send test reminder calls the function (mocked with `page.route`). Leave the real-phone checks to quickstart.md V9, V13 and V14

**Checkpoint**: All four user stories work.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Hardening, layout checks, documentation and deployment

- [X] T067 [P] Write the Playwright test `tests/e2e/rls.spec.ts`, which automates quickstart.md V15. Sign in as `other@example.test` and confirm none of the owner's objectives or evidence are visible, and that a direct fetch of one of the owner's Storage paths is denied
- [X] T068 [P] Write the Playwright test `tests/e2e/layout.spec.ts`, which automates quickstart.md V16. The laptop screens are checked at 1280 px. On the Pixel 7 profile, `/login`, `/settings` and `/reminder` must have no horizontal scroll
- [X] T069 [P] Make an accessibility pass across `src/features/**` and `src/components/ui/**`: every input has a label, dialogs trap and restore focus, RatingPicker and evidence tabs can be used from the keyboard, and colour contrast is AA or better
- [X] T070 [P] Write `README.md`: a project overview, local setup, test commands and free deployment. Link to `specs/001-objective-tracker/quickstart.md` rather than duplicating it, and note the Supabase pause and Netlify credit limits
- [ ] T071 *(partly done: typecheck, lint, `npm test` (31 passing), `npm run test:functions` (16 passing) and the build all pass. `npm run test:e2e` hasn't been run because Docker wasn't available for the local Supabase stack)* Run `npm run typecheck`, `npm run lint`, `npm test`, `deno test supabase/functions` and `npm run test:e2e`, and fix any failures
- [ ] T072 Deploy following quickstart.md "Free deployment":
  - **Supabase**: link, `db push`, deploy the functions, set the secrets, store the Vault secrets, and turn off sign-ups after creating the owner account
  - **Netlify**: create the site, set the `VITE_*` env vars, and deploy to production from `main` only
- [ ] T073 Run quickstart.md V9–V14 on the real Android phone against the deployed site, including the live 14:00 weekday check and the weekend check (SC-003, SC-004)
- [ ] T074 Check performance on the deployed site from the laptop. Run Lighthouse on `/objectives` (interactive in under 2 s, as in plan.md Performance Goals), then time adding a link (under 30 s) and a pasted screenshot (under 60 s) as in SC-001. Record the results in `specs/001-objective-tracker/quickstart.md` under a "Results" heading

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: needs Setup. **Blocks every user story**
- **US1 (Phase 3)**: needs Foundational
- **US2 (Phase 4)**: needs US1, because evidence belongs to objectives and its UI goes into ObjectiveDetailPage. T030, T031, T033 and T034 can start as soon as Foundational is done
- **US3 (Phase 5)**: needs US1. It only touches US2's files where it recreates `objective_overview` (T044); if you do US3 before US2, create the view in T044 without `evidence_count`
- **US4 (Phase 6)**: needs Foundational only. It doesn't depend on objectives and can run in parallel with US1–US3
- **Polish (Phase 7)**: needs all the stories you want to ship

### Story completion order

```text
Setup → Foundational ─┬─ US1 ─┬─ US2
                      │       └─ US3
                      └─ US4 (independent)
```

### Within each story

The migration comes first, then `db:types`, then schemas and pure helpers, then hooks, then components and pages, then routing and integration, then the e2e test.

Migrations have fixed timestamps, so apply them in file order.

---

## Parallel Examples

### Setup
```text
T003 Tailwind · T004 ESLint/Prettier · T005 Vitest · T006 Playwright · T007 netlify.toml · T008 env examples
```

### Foundational
```text
T013 UI primitives · T014 AuthProvider   (after T012 Supabase client)
```

### User Story 1
```text
T019 zod schemas · T020 currentYear + test   (after T018 migration)
```

### User Story 2
```text
T030 classifyLink test · T031 classifyLink · T033 evidence schemas · T034 images.ts
then T036 AddLinkEvidence · T037 AddNoteEvidence · T038 AddScreenshotEvidence   (after T035 hooks)
```

### User Story 3
```text
T045 ratings.ts · T046 RatingBadge/RatingPicker   (after T044 migration)
```

### User Story 4
```text
T052 londonTime · T053 londonTime test · T054 webpush.ts · T055 payload/admin   (after T050)
T062 ReminderStatus alongside T060/T061
```

### Across stories
After Foundational, one person can work on US1 → US2 → US3 while another works on US4.

---

## Implementation Strategy

### MVP first (US1)

1. Phase 1 Setup, then Phase 2 Foundational
2. Phase 3 US1, then **stop and validate** quickstart.md V1–V3
3. Optionally deploy to Netlify and Supabase now (T072 subset) and start recording objectives

### Incremental delivery

1. Add **US2** (evidence): this is the core value, and the most useful release
2. Add **US3** (rating)
3. Add **US4** (2pm Android reminder), then do the real-phone check (T073)
4. Polish (Phase 7)

Each increment keeps the earlier stories working. Re-run the e2e suite at each checkpoint.

---

## Notes

- [P] means different files with no dependency on an incomplete task
- The [USx] labels trace each task back to spec.md
- Field rules live in data-model.md. If a rule changes, update data-model.md first, then the migration and the zod schema that cite it
- Commit after each task or logical group, once a git repo exists (none has been set up yet)
- Never store customer personal data in evidence. The spec's assumptions ask the user to redact it from screenshots
