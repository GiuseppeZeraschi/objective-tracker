-- T050 (US4): reminder settings, push subscriptions, run log.
-- Field rules: data-model.md › reminder_settings, push_subscriptions, reminder_runs.

create table public.reminder_settings (
  user_id       uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  paused        boolean not null default false,
  paused_until  date,
  updated_at    timestamptz not null default now()
);

create trigger reminder_settings_set_updated_at before update on public.reminder_settings
  for each row execute function public.set_updated_at();

create table public.push_subscriptions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint         text not null unique check (endpoint ~ '^https://'),
  p256dh           text not null,
  auth             text not null,
  device_label     text check (device_label is null or char_length(device_label) <= 100),
  created_at       timestamptz not null default now(),
  last_success_at  timestamptz,
  failure_count    integer not null default 0 check (failure_count >= 0)
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- System table: one row per London date a reminder run happened. Service role only.
create table public.reminder_runs (
  run_date      date primary key,
  started_at    timestamptz not null default now(),
  sent_count    integer not null default 0,
  failed_count  integer not null default 0
);

alter table public.reminder_settings enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_runs enable row level security; -- deliberately no policies

create policy "Owner has full access" on public.reminder_settings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Owner has full access" on public.push_subscriptions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.reminder_runs from anon, authenticated;
