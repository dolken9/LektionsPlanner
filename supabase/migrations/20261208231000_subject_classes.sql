-- Klasser per ämne: läraren lägger in vilka klasser (t.ex. 8C, 9A) hen har i varje ämne.
-- Lektioner och områdesplaneringar kan sedan kopplas till en eller flera av ämnets klasser.

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (subject_id, name)
);
create index classes_user_id_idx on public.classes (user_id);
create index classes_subject_id_idx on public.classes (subject_id);

create table public.lesson_classes (
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (lesson_id, class_id)
);
create index lesson_classes_class_id_idx on public.lesson_classes (class_id);
create index lesson_classes_user_id_idx on public.lesson_classes (user_id);

create table public.area_plan_classes (
  area_plan_id uuid not null references public.area_plans (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (area_plan_id, class_id)
);
create index area_plan_classes_class_id_idx on public.area_plan_classes (class_id);
create index area_plan_classes_user_id_idx on public.area_plan_classes (user_id);

-- ---------- Row Level Security ----------
alter table public.classes enable row level security;
alter table public.lesson_classes enable row level security;
alter table public.area_plan_classes enable row level security;

revoke all on public.classes, public.lesson_classes, public.area_plan_classes from anon;

create policy "Egna klasser: läsa" on public.classes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Egna klasser: skapa" on public.classes
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid()))
  );
create policy "Egna klasser: uppdatera" on public.classes
  for update to authenticated using (user_id = (select auth.uid())) with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid()))
  );
create policy "Egna klasser: ta bort" on public.classes
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Egna lektionsklasser: läsa" on public.lesson_classes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Egna lektionsklasser: skapa" on public.lesson_classes
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.lessons l where l.id = lesson_id and l.user_id = (select auth.uid()))
    and exists (select 1 from public.classes c where c.id = class_id and c.user_id = (select auth.uid()))
  );
create policy "Egna lektionsklasser: ta bort" on public.lesson_classes
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Egna områdesklasser: läsa" on public.area_plan_classes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Egna områdesklasser: skapa" on public.area_plan_classes
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.area_plans a where a.id = area_plan_id and a.user_id = (select auth.uid()))
    and exists (select 1 from public.classes c where c.id = class_id and c.user_id = (select auth.uid()))
  );
create policy "Egna områdesklasser: ta bort" on public.area_plan_classes
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- Rättigheter (projektet ger dem inte automatiskt) ----------
grant select, insert, update, delete on public.classes to authenticated;
grant select, insert, delete on public.lesson_classes, public.area_plan_classes to authenticated;
grant select, insert, update, delete on public.classes, public.lesson_classes, public.area_plan_classes to service_role;
