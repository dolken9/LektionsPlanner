-- Lärarens eget veckoschema: pass som upprepas varje vecka.
-- Läraren bygger det genom att klicka på lektioner i klassernas scheman i Skola24.
create table public.schedule_slots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  title text not null check (char_length(title) between 1 and 200),
  class_name text not null default '' check (char_length(class_name) <= 60),
  room text check (char_length(room) <= 100),
  details text check (char_length(details) <= 300),
  subject_id uuid references public.subjects (id) on delete set null,
  class_id uuid references public.classes (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint schedule_slots_times_valid check (end_time > start_time),
  unique (user_id, weekday, start_time, end_time, title, class_name)
);
create index schedule_slots_user_id_idx on public.schedule_slots (user_id);
create index schedule_slots_subject_id_idx on public.schedule_slots (subject_id);
create index schedule_slots_class_id_idx on public.schedule_slots (class_id);

alter table public.schedule_slots enable row level security;
revoke all on public.schedule_slots from anon;

create policy "Eget schema: läsa" on public.schedule_slots
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Eget schema: skapa" on public.schedule_slots
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
    and (class_id is null or exists (select 1 from public.classes c where c.id = class_id and c.user_id = (select auth.uid())))
  );
create policy "Eget schema: uppdatera" on public.schedule_slots
  for update to authenticated using (user_id = (select auth.uid())) with check (
    user_id = (select auth.uid())
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
    and (class_id is null or exists (select 1 from public.classes c where c.id = class_id and c.user_id = (select auth.uid())))
  );
create policy "Eget schema: ta bort" on public.schedule_slots
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.schedule_slots to authenticated, service_role;
