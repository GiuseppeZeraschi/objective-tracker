# Contract: Supabase Edge Functions

There are two HTTP functions under `supabase/functions/`. All other data access goes from the client straight to Postgres and Storage through `@supabase/supabase-js`, protected by RLS (see [data-model.md](../data-model.md)).

**Secrets** (set with `supabase secrets set`): `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (a `mailto:` address chosen by the owner), and `CRON_SECRET`. `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected by the platform.

---

## POST /functions/v1/send-reminders

Called by pg_cron through pg_net at `0 13,14 * * 1-5` (UTC). It is not meant to be called by users.

**Auth**: the header `Authorization: Bearer <CRON_SECRET>` must match. Otherwise the function returns `401`. JWT verification is turned off for this function (`"verify_jwt": false` in `supabase/config.jsonc`).

**Request body**: `{}`, or `{ "force": true }` for manual operator testing (this skips the time-window check but **not** the idempotency check).

**Behaviour**:
1. Work out `now` in the `Europe/London` time zone. If the weekday is Saturday or Sunday, or the hour is not 14 (and `force` is not set), return `200 {"status":"skipped","reason":"outside-window"}`.
2. `insert into reminder_runs(run_date)` for the London date, with `on conflict do nothing`. If no row was inserted, return `200 {"status":"skipped","reason":"already-sent"}`.
3. Choose the recipients: every `push_subscriptions` row whose user's `reminder_settings` is not effectively paused (see [data-model.md](../data-model.md) → reminder_settings). A user with **no** `reminder_settings` row counts as not paused.
4. Send the [push payload](./push-payload.md) to each subscription with `TTL: 14400`, `Urgency: high` and `Topic: daily-reminder`.
5. For each result:
   - `2xx`: set `last_success_at = now()` and `failure_count = 0`.
   - `404` or `410`: delete the subscription.
   - Any other status: increment `failure_count`, and delete the subscription once the count reaches 5.
6. Update `reminder_runs` with `sent_count` and `failed_count`.

**Response** `200`:
```json
{ "status": "sent", "runDate": "2026-12-01", "sent": 2, "failed": 0, "removed": 0 }
```

---

## POST /functions/v1/send-test-reminder

This function backs the "Send test reminder" button (FR-022).

**Auth**: the user's Supabase JWT (`verify_jwt = true`). The function acts only on the caller's own subscriptions.

**Request body**:
```json
{ "endpoint": "https://…" }
```
`endpoint` is optional. If it's given, only that device's subscription is used. If it's left out, every device belonging to the caller gets the test.

**Behaviour**: sends the push payload with `"test": true` in `data`. It **ignores** the paused state (so you can test while paused) and the time window, and does **not** write to `reminder_runs`. It cleans up subscriptions using the same 404/410 rule.

**Responses**:
- `200 { "sent": 1, "failed": 0 }`
- `404 { "error": "no-subscription" }`: the caller has no registered device. The UI asks the user to enable reminders first.
- `401`: the JWT is missing or invalid.

---

## pg_cron registration (migration)

```sql
select cron.schedule(
  'daily-evidence-reminder',
  '0 13,14 * * 1-5',
  $$ select net.http_post(
       url     := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/send-reminders',
       headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'),
                                     'Content-Type', 'application/json'),
       body    := '{}'::jsonb) $$
);
```

The project URL and `cron_secret` are stored in **Supabase Vault**, not in the migration file.
