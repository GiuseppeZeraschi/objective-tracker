-- T032 (US2): evidence items, overview view, private storage bucket.
-- Field rules: data-model.md › evidence_items and "Storage: bucket evidence".

create table public.evidence_items (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  objective_id  uuid not null,
  kind          text not null check (kind in ('jira', 'bitbucket_pr', 'link', 'image', 'note')),
  title         text not null check (char_length(btrim(title)) between 1 and 200),
  description   text check (description is null or char_length(description) <= 5000),
  url           text check (url is null or url ~* '^https?://'),
  note_body     text check (note_body is null or char_length(note_body) <= 10000),
  image_path    text,
  thumb_path    text,
  image_width   integer check (image_width is null or image_width > 0),
  image_height  integer check (image_height is null or image_height > 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint evidence_items_objective_fk foreign key (objective_id, user_id)
    references public.objectives (id, user_id) on delete cascade,
  -- exactly the right content field for each kind
  constraint evidence_items_content_check check (
    (kind in ('jira', 'bitbucket_pr', 'link')
      and url is not null and note_body is null and image_path is null and thumb_path is null)
    or (kind = 'note'
      and note_body is not null and char_length(btrim(note_body)) >= 1
      and url is null and image_path is null and thumb_path is null)
    or (kind = 'image'
      and image_path is not null and url is null and note_body is null)
  )
);

create index evidence_items_objective_created_idx on public.evidence_items (objective_id, created_at desc);

create trigger evidence_items_set_updated_at before update on public.evidence_items
  for each row execute function public.set_updated_at();

alter table public.evidence_items enable row level security;

create policy "Owner has full access" on public.evidence_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Overview list with evidence counts (FR-004). security_invoker so RLS of the caller applies.
create view public.objective_overview
with (security_invoker = true) as
select
  o.*,
  (select count(*) from public.evidence_items e where e.objective_id = o.id)::integer as evidence_count
from public.objectives o;

-- Private bucket for screenshots. Paths: {user_id}/{objective_id}/{evidence_id}.{ext}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 10485760,
        array['image/png', 'image/jpeg', 'image/gif', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Evidence owner can read" on storage.objects
  for select to authenticated
  using (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Evidence owner can upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Evidence owner can update" on storage.objects
  for update to authenticated
  using (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Evidence owner can delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
