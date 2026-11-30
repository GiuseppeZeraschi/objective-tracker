-- T044 (US3): progress rating. Field rules: data-model.md › objectives.rating, objectives.rating_updated_at.

alter table public.objectives
  add column rating smallint check (rating is null or rating between 1 and 4),
  add column rating_updated_at timestamptz;

create or replace function public.set_rating_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.rating is distinct from old.rating then
    new.rating_updated_at = now();
  end if;
  return new;
end;
$$;

create trigger objectives_set_rating_updated_at before update on public.objectives
  for each row execute function public.set_rating_updated_at();

-- Recreate the overview so o.* picks up the new columns (a view's column list is fixed at creation).
drop view if exists public.objective_overview;
create view public.objective_overview
with (security_invoker = true) as
select
  o.*,
  (select count(*) from public.evidence_items e where e.objective_id = o.id)::integer as evidence_count
from public.objectives o;
