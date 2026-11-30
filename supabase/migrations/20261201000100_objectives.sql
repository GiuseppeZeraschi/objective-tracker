-- T018 (US1): review years and objectives. Field rules: data-model.md › review_years, objectives.

create table public.review_years (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 40),
  starts_on   date not null,
  ends_on     date not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint review_years_dates_check check (ends_on > starts_on),
  constraint review_years_name_unique unique (user_id, name),
  -- lets child tables reference (id, user_id) so rows can never point at another user's year
  constraint review_years_id_user_unique unique (id, user_id),
  constraint review_years_no_overlap exclude using gist (
    user_id with =,
    daterange(starts_on, ends_on, '[]') with &&
  )
);

create table public.objectives (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  review_year_id  uuid not null,
  title           text not null check (char_length(btrim(title)) between 1 and 200),
  description     text check (description is null or char_length(description) <= 5000),
  target_date     date,
  position        integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint objectives_review_year_fk foreign key (review_year_id, user_id)
    references public.review_years (id, user_id) on delete cascade,
  constraint objectives_id_user_unique unique (id, user_id)
);

create index objectives_review_year_position_idx on public.objectives (review_year_id, position);

create trigger review_years_set_updated_at before update on public.review_years
  for each row execute function public.set_updated_at();
create trigger objectives_set_updated_at before update on public.objectives
  for each row execute function public.set_updated_at();

alter table public.review_years enable row level security;
alter table public.objectives enable row level security;

create policy "Owner has full access" on public.review_years
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Owner has full access" on public.objectives
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
