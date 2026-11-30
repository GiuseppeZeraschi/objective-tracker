-- T051 (US4): schedule the weekday reminder. See contracts/edge-functions.md.
-- pg_cron runs in UTC, so fire at 13:00 and 14:00 UTC Mon–Fri; send-reminders only sends when it is
-- 14:xx in Europe/London, which handles GMT/BST without changing the schedule.
--
-- Requires two Vault secrets (set per environment, never committed):
--   project_url  e.g. https://<ref>.supabase.co   (locally: http://host.docker.internal:54321, see seed.sql)
--   cron_secret  same value as the CRON_SECRET function secret

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'daily-evidence-reminder',
  '0 13,14 * * 1-5',
  $$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
               || '/functions/v1/send-reminders',
    headers := jsonb_build_object(
                 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'),
                 'Content-Type', 'application/json'),
    body    := '{}'::jsonb
  );
  $$
);
