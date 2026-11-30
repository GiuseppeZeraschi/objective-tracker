-- T010: shared extensions and helpers. See specs/001-objective-tracker/data-model.md.
create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions; -- uuid equality inside the review_years exclusion constraint

-- Keeps every table's updated_at column current. Attached per table in later migrations.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
