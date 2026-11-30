# Research: Annual Review Objective Tracker

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-11-30

The user asked for React with TypeScript and no costs. Every hosted service below has a free tier that **does not require a payment card**. Each decision lists the free-tier limits that apply.

---

## R1. Frontend framework and build tooling

- **Decision**: React 19 + TypeScript 5 (strict), built with **Vite**. The layout is designed for laptop screens (1024 px and wider). Only the sign-in, settings and reminder screens are also laid out for phone width. Routing uses **React Router**, server state uses **TanStack Query**, forms use **react-hook-form** with **zod** for validation, and styling uses **Tailwind CSS**.
- **Rationale**: The user asked for React and TypeScript. Vite builds a static site that any free host can serve, and the app needs no server-side rendering. TanStack Query takes care of caching, refetching and optimistic updates when ratings and evidence change. A single zod schema per entity can check both form input and data coming back from the database.
- **Alternatives considered**: Next.js was rejected because it needs a server runtime, and free hosting for it is either restricted (Vercel Hobby is for non-commercial use only) or more work to set up, all for SSR the app doesn't need. Create React App is deprecated. Redux was rejected because the app has almost no client-only state.

## R2. Backend, database and authentication

- **Decision**: **Supabase on the free plan**. It provides a Postgres database with Row Level Security, Supabase Auth (email and password, with public sign-ups turned off once the owner's account exists), Supabase Storage and Edge Functions.
- **Rationale**: One free service, with no card needed, covers every backend need: persistence (FR-026), sign-in (FR-024), private image storage (FR-010/011) and server-side scheduled code for push (FR-018). Because the frontend talks to Supabase directly through its typed client, no custom API server has to be hosted. RLS policies tie every row to `auth.uid()`, so the data stays private even though the anon key is public.
- **Free-tier limits**: 500 MB database, 1 GB file storage, 500k Edge Function invocations per month, and 50k monthly active users. A single user with compressed screenshots will stay well inside these limits (see R5).
- **Risk**: free projects are **paused after 7 days without activity**. Mitigation: the weekday cron job (R4) calls an Edge Function that queries the database through the API every weekday, which counts as activity, and the user also uses the app regularly. If the project is paused anyway, it can be restored from the dashboard without losing data. The quickstart documents this.
- **Alternatives considered**:
  - Firebase (Spark plan) was rejected because Cloud Functions, which scheduled push needs, require the Blaze plan with a card, and new Cloud Storage buckets also need Blaze.
  - Cloudflare Workers + D1 + R2 was rejected because R2 needs a payment method on file, D1 rows are capped at 2 MB (too small for images), and auth would have to be built by hand.
  - PocketBase or a self-hosted Node server was rejected because there's no free always-on host for it that reliably runs a 2pm job.

## R3. Push notifications to the phone

- **Decision**: Standard **Web Push** (Push API + Notifications API + VAPID). The app is a **PWA** built with `vite-plugin-pwa` in `injectManifest` mode, using a custom service worker that handles `push` and `notificationclick`.
- **Rationale**: Web Push is free and needs no developer account. The user's phone is **Android**, where Chrome supports Web Push from an ordinary browser tab: once the user grants permission, notifications arrive even when Chrome is closed. Installing to the home screen is optional and only gives an app icon. iPhone is out of scope, which removes the iOS rule that push only works from a home-screen install.
- **Android delivery**: Chrome on Android receives Web Push through Google's push service (FCM) at no cost, with no Firebase project needed. Some Android phones use aggressive battery saving that can delay notifications. The quickstart tells the user to allow notifications for Chrome and set Chrome's battery usage to "Unrestricted" if reminders arrive late.
- **Implementation notes**:
  - Generate the VAPID keys once. The public key goes in the frontend env, and the private key is stored as a Supabase Edge Function secret.
  - The subscription is requested from a user gesture (the "Enable reminders" button), because Chrome blocks or quietly suppresses permission prompts that appear without one.
  - Reminders are sent with `TTL = 14400` (4 hours), so a phone that is offline at 2pm still gets the reminder if it reconnects within 4 hours. After that the push service drops it, which covers the "stale reminder" edge case.
  - Sends use `Urgency: high` and a fixed `topic` (`daily-reminder`), so if several reminders are still queued for an offline device, a newer one replaces an older one instead of stacking.
  - When a send returns HTTP `404` or `410`, the subscription is deleted, because the permission was revoked or the subscription expired.
- **Library**: the Edge Function (Deno) uses `jsr:@negrel/webpush`, which is built on WebCrypto and runs natively in Deno with no Node polyfills. `npm:web-push` through Deno's Node compatibility layer is the fallback.
- **Alternatives considered**:
  - Using the Firebase Cloud Messaging SDK directly was rejected. It adds a Firebase project and a second vendor, while standard Web Push already reaches Android Chrome through FCM behind the scenes.
  - Third-party push services (OneSignal and others) were rejected because they add a third-party data processor and their free tiers include branding or limits.
  - ntfy.sh was rejected because it needs a separate app on the phone and its topics are public by default.

## R4. Scheduling the 2pm work-day reminder

- **Decision**: Supabase **pg_cron + pg_net** call the `send-reminders` Edge Function at **13:00 and 14:00 UTC, Monday to Friday** (`0 13,14 * * 1-5`). The function works out the current time in `Europe/London` and only sends when the local hour is 14. A `reminder_runs` table with a unique local date stops the same day being sent twice.
- **Rationale**: pg_cron on Supabase runs in UTC. Firing at both candidate UTC hours and checking against London time handles BST and GMT correctly without changing the schedule twice a year. The cron fires on the hour, so delivery lands well within the 5-minute target in SC-003. The weekday filter in the cron expression covers FR-019, and the function checks the weekday again in London time.
- **Alternatives considered**:
  - GitHub Actions `schedule` was rejected because GitHub documents that scheduled runs can be delayed by many minutes under load, which breaks SC-003.
  - Cloudflare Worker cron triggers would work, but they add a second platform and another place to keep secrets.
  - A client-side scheduled local notification was rejected because the Notification Triggers API isn't shipped in any browser.

## R5. Screenshot and image storage

- **Decision**: Images go into a **private Supabase Storage bucket** called `evidence`. Paths follow `{user_id}/{objective_id}/{evidence_id}.{ext}`, with storage RLS limited to the owner's folder. Images are shown through **short-lived signed URLs** (1 hour).
  - Before upload, the client **resizes and compresses** each image with `browser-image-compression` to a longest edge of 2560 px and roughly 1.5 MB at most, which keeps text in screenshots readable. It also creates a ~400 px thumbnail and uploads it alongside.
  - Screenshots can be added on the laptop by choosing a file, dragging and dropping it, or **pasting from the clipboard**. Pasting covers the common "take a screenshot, paste it straight in" flow.
  - HEIC/HEIF files (for example photos copied from a Mac's Photos app) are converted to JPEG on the client with `heic2any`. It is lazy-loaded so the main bundle stays small.
- **Rationale**: FR-010 accepts originals up to 10 MB. Compressing first keeps a year's worth of evidence far below the 1 GB free storage limit: about 1,000 screenshots at roughly 1 MB each is still under 1 GB. Thumbnails keep objective pages fast to load. The bucket is private because the screenshots contain internal work information.
- **Alternatives considered**: storing images in the database as base64 was rejected because it bloats the 500 MB database. Public buckets were rejected because the screenshots are private.

## R6. Link recognition (Jira and Bitbucket)

- **Decision**: A pure TypeScript `classifyLink(url)` function returns `{ kind, reference }`:
  - **Jira**: any host whose path matches `/browse/{KEY-123}`, or with a `selectedIssue={KEY-123}` query parameter (covers Jira Cloud `*.atlassian.net` and self-hosted Jira). The reference is the issue key, for example `ECOM-1234`.
  - **Bitbucket PR**: `bitbucket.org/{workspace}/{repo}/pull-requests/{id}` for Cloud, or `/projects/{P}/repos/{repo}/pull-requests/{id}` for Bitbucket Server/Data Center. The reference is `{repo} PR #{id}`.
  - **Anything else** with an `http`/`https` scheme becomes `link`. Other schemes are rejected.
- **Rationale**: This covers FR-008 and the pre-filled title in FR-009 without calling the Jira or Bitbucket APIs, which the spec rules out (no account integration). Because it's a pure function, it's easy to unit-test thoroughly.

## R7. Authentication approach for a single-user app

- **Decision**: Supabase Auth with **email and password**. The owner creates their account once, and then "Allow new users to sign up" is turned **off** in the Supabase dashboard. Sessions persist in the PWA, using Supabase's default refresh-token rotation.
- **Rationale**: This meets FR-024 with no extra cost. The user signs in once on the laptop and once on the phone (to register it for reminders), and sessions persist on both. A password manager makes this quick on both devices. Magic links were rejected as the main method because the link opens in whichever browser handles email on each device, which isn't always the one being signed in. Even if sign-up were accidentally left on, RLS still keeps each user's data separate.

## R8. Hosting the frontend

- **Decision**: **Netlify** on the **Free plan**, with no card needed. This was the user's choice, made after the first plan. It hosts the static `dist/` build with automatic HTTPS, which push and service workers require.
  - **Configuration**: a `netlify.toml` at the repo root sets:
    - the build: `command = "npm run build"`, `publish = "dist"`, with Node 22
    - the SPA fallback: a redirect from `/*` to `/index.html` with status `200`
    - headers: `Cache-Control: no-cache` for `/sw.js` and `/manifest.webmanifest`, so browsers pick up new service worker versions straight away. Hashed assets under `/assets/*` get long-lived immutable caching.
  - **Deploys**: either Git-connected continuous deployment from GitHub, Bitbucket or GitLab, or manual deploys with `npx netlify-cli deploy --prod --dir dist`.
  - **Environment variables**: the `VITE_*` values are set in the Netlify site settings. They're only needed at build time, because Vite builds them into the static bundle.
- **Free-plan limits**: new Netlify accounts get a monthly credit allowance, about 300 credits at the time of writing. Production deploys, bandwidth and requests all use credits.
  - The Free plan never charges. If the credits run out, the site is **paused until the next month**.
  - A one-user app uses very little bandwidth, so **production deploys** are what mostly uses up the credits. Mitigation: deploy to production only from `main`, rather than on every push, and use Deploy Previews or local `npm run preview` for checking changes.
  - The current allowance is on Netlify's pricing page.
- **Rationale**: Netlify allows commercial use on its Free plan, which matters because this is a work tool. It needs no card, and it has first-class SPA redirects and custom headers. Only the static frontend is hosted here. Netlify Functions and Scheduled Functions are **not** used, because Supabase Edge Functions and pg_cron already cover push and scheduling (R3, R4). That keeps secrets in one place.
- **Alternatives considered**:
  - Cloudflare Pages was in the original plan. It's an equally valid free option with unlimited bandwidth, and was replaced at the user's request.
  - Netlify Scheduled Functions were rejected for the 2pm reminder. Like pg_cron they only run in UTC, they would split secrets across two platforms, and they would use Netlify credits.
  - Vercel Hobby is restricted to non-commercial use.
  - GitHub Pages has no SPA fallback.

## R9. Testing strategy

- **Decision**:
  - **Vitest** with **React Testing Library** and **MSW** for unit and component tests.
  - **Playwright** for end-to-end tests against a **local Supabase stack** (`supabase start`, run in Docker).
  - **Deno test** for the Edge Function logic, which covers the London-time window check, weekday logic, idempotency and subscription cleanup.
  - The `classifyLink` function, the London-time helper and the zod schemas have their own unit tests.
- **Rationale**: Every tool here is free and runs locally. The local Supabase stack means tests never touch the hosted free project.

## R10. Review year default

- **Decision**: The first time the user signs in, a review year is created with the label `YYYY/YY` and a 1 April to 31 March range. The user can edit the name and dates. The "current" year is the one whose date range contains today. If none does, the most recently started year is used.
- **Rationale**: This covers FR-002 and FR-005, and matches the assumption in the spec that review years can be named and edited. April to March is a sensible UK default that the user can change.
