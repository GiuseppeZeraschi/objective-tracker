# Quickstart & Validation Guide: Annual Review Objective Tracker

This guide shows how to run the app locally, deploy it for free, and check each user story end to end. For the schema, see [data-model.md](./data-model.md). For the interfaces, see [contracts/](./contracts/).

## Prerequisites (all free)

- Node.js 22 LTS and npm
- Docker Desktop, for the local Supabase stack. A company Docker Desktop licence may be needed. Free alternatives are OrbStack (free for personal use), Colima and Podman.
- The Supabase CLI and Deno are installed as npm dev dependencies. Run them with `npx supabase …` and `npx deno …`.
- Accounts on the free plans, with no card: **Supabase**, **Netlify**, and a Git host (optional, for Git-based deploys)
- A laptop for using the app, and an **Android phone with Chrome** for reminders

## Local setup

```bash
npm install
npx web-push generate-vapid-keys          # one-off; keep the private key secret
cp .env.example .env.local                 # set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_VAPID_PUBLIC_KEY
npx supabase start                         # local Postgres/Auth/Storage/Functions
npx supabase db reset                      # apply migrations in supabase/migrations + seed.sql
npx supabase functions serve --env-file supabase/.env.local   # VAPID_*, CRON_SECRET (must match seed.sql)
npm run dev                                # http://localhost:5173
```

Push notifications need HTTPS or `localhost`. To test on a real phone against your local machine, use `npm run dev -- --host` together with a free HTTPS tunnel such as `cloudflared tunnel --url http://localhost:5173`, or use a Netlify Deploy Preview.

## Test commands

```bash
npm run typecheck        # tsc --noEmit
npm run lint
npm test                 # Vitest: classifyLink, zod schemas, London-time helper, components
npm run test:e2e         # Playwright against local Supabase (set E2E_SUPABASE_SERVICE_ROLE_KEY)
npm run test:functions   # Deno: send-reminders window/idempotency/cleanup, send-test-reminder, Web Push encryption
```

## Free deployment

1. **Supabase**:
   - Create a project on the free plan in an EU region such as London. Then run `supabase link` and `supabase db push`.
   - Deploy the functions with `supabase functions deploy send-reminders send-test-reminder`.
   - Set the secrets with `supabase secrets set VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… VAPID_SUBJECT=mailto:… CRON_SECRET=…`.
   - Store `project_url` and `cron_secret` in Vault. The cron migration reads them from there.
2. **Auth**: sign up once through the app. Then, in Dashboard → Authentication → Providers → Email, turn **off** "Allow new users to sign up".
3. **Netlify**:
   - Create a site, either by importing the Git repo or with `npx netlify-cli init`. The build settings come from `netlify.toml` (`npm run build` → `dist`).
   - Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_VAPID_PUBLIC_KEY` in Site configuration → Environment variables.
   - Limit production deploys to `main` to save the Free plan's credits.
   - For a manual deploy, run `npm run build && npx netlify-cli deploy --prod --dir dist`.
   - Check: deep links such as `/objectives/<id>` load directly (the SPA redirect works), and `/sw.js` is served with `Cache-Control: no-cache`.
4. **Laptop**: open the `*.netlify.app` URL, sign in and use the app from here.
5. **Android phone (one-off)**:
   - Open the same URL in Chrome and sign in.
   - Go to Settings → Enable reminders, allow notifications, then tap Send test reminder.
   - Optional: Chrome menu → Add to Home screen, for an app icon. Reminders work without it.
   - If reminders arrive late, go to Android Settings → Apps → Chrome → Battery and choose "Unrestricted". Also check that notifications for Chrome are allowed.

> The free Supabase project pauses after 7 days with no activity. The weekday cron job and normal daily use should prevent this. If it does pause, restore it from the dashboard. No data is lost.

## Validation scenarios

| # | Story | Steps | Expected outcome |
|---|---|---|---|
| V1 | US1 | Sign in for the first time | A review year (for example `2026/27`, 1 Apr to 31 Mar) exists and is selected, and the empty state prompts "Add your first objective" |
| V2 | US1 | Add, edit, then delete an objective that has 2 evidence items | The list updates after each step. The delete confirmation says "2 evidence items will also be deleted". The image files are gone from Storage |
| V3 | US1 | Create a second review year and switch between the two | Each year shows only its own objectives, unchanged |
| V4 | US2 | Paste each URL from the table in [contracts/ui-routes.md](./contracts/ui-routes.md) | The kind badge and pre-filled title match the table. `not a url` is rejected with a message |
| V5 | US2 | Add the same Jira link twice | The second attempt warns about a duplicate and saves only if confirmed |
| V6 | US2 | On the laptop, add screenshots three ways: choose a 6 MB PNG, drag and drop a HEIC file, and paste a screenshot from the clipboard | All three appear as thumbnails and open full size. A 12 MB file or a `.pdf` is rejected with the size limit and accepted formats |
| V7 | US2 | Add a note, then edit it and delete it | The changes show immediately. The list is in newest-first order with the dates added |
| V8 | US3 | Set a rating of 3 on a new objective, then change it to 4 | "Not yet rated" changes to "3 – Achieved", then to "4 – Exceeded". The "rating updated" date changes. The overview badge and evidence count are correct |
| V9 | US4 | Enable reminders on the Android phone, then tap "Send test reminder" | A notification arrives within 1 minute, even with Chrome closed. Tapping it opens the `/reminder` screen on the phone |
| V9a | US4 | On the laptop, open Settings | The Android phone is listed as a registered device. Pause, resume and Send test reminder all work from the laptop |
| V10 | US4 | Call `send-reminders` with `{"force":true}` twice on the same day (curl with `CRON_SECRET`) | The first call returns `sent`, the second returns `already-sent`. The phone gets one notification |
| V11 | US4 | Run `deno test`, which simulates 13:00 and 14:00 UTC in January (GMT) and July (BST), and a Saturday | Only 14:00 London on a weekday sends. Saturday is skipped |
| V12 | US4 | Pause reminders, then trigger a forced send | No notification. Resume, start a new day (or delete that day's `reminder_runs` row), and the reminder arrives |
| V13 | US4 | Block notifications for the site in Chrome on the phone, then open Settings in the app on the phone | The state shows **blocked** with instructions for re-enabling |
| V14 | US4 | Live check: leave reminders active over a weekday, with the phone locked and Chrome closed | The notification arrives between 14:00 and 14:05 UK time (SC-003). None arrives on Saturday or Sunday (SC-004) |
| V16 | FR-025 | Open `/objectives` and an objective page on the laptop at 1280 px, and `/login`, `/settings` and `/reminder` on the phone | The laptop screens use the full width. The three phone screens fit with no sideways scrolling |
| V15 | Security | Sign in as a second test user on a local stack | That user sees none of the first user's objectives or images (RLS) |
