-- Bifogade filer i planeringar: en fil hör till exakt ett block, en områdesplanering eller en lektion.
-- Själva filerna ligger i Storage-hinken "attachments" under mappen <user_id>/.
create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  block_id uuid references public.blocks (id) on delete cascade,
  area_plan_id uuid references public.area_plans (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete cascade,
  storage_path text not null unique check (char_length(storage_path) <= 500),
  name text not null check (char_length(name) between 1 and 255),
  mime_type text check (char_length(mime_type) <= 255),
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  created_at timestamptz not null default now(),
  constraint attachments_one_parent check (num_nonnulls(block_id, area_plan_id, lesson_id) = 1)
);
create index attachments_user_id_idx on public.attachments (user_id);
create index attachments_block_id_idx on public.attachments (block_id);
create index attachments_area_plan_id_idx on public.attachments (area_plan_id);
create index attachments_lesson_id_idx on public.attachments (lesson_id);

alter table public.attachments enable row level security;
revoke all on public.attachments from anon;

create policy "Egna filer: läsa" on public.attachments
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Egna filer: skapa" on public.attachments
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
    and (block_id is null or exists (select 1 from public.blocks b where b.id = block_id and b.user_id = (select auth.uid())))
    and (area_plan_id is null or exists (select 1 from public.area_plans a where a.id = area_plan_id and a.user_id = (select auth.uid())))
    and (lesson_id is null or exists (select 1 from public.lessons l where l.id = lesson_id and l.user_id = (select auth.uid())))
  );
create policy "Egna filer: ta bort" on public.attachments
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, delete on public.attachments to authenticated;
grant select, insert, update, delete on public.attachments to service_role;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('attachments', 'attachments', false, 52428800)
on conflict (id) do nothing;

create policy "Egna bilagor: läsa" on storage.objects
  for select to authenticated using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Egna bilagor: ladda upp" on storage.objects
  for insert to authenticated with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Egna bilagor: ta bort" on storage.objects
  for delete to authenticated using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
