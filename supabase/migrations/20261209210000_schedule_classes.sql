-- Klasser från lärarens schema (Skapa schema): lektioner och områdesplaneringar kopplas till
-- klasser med korta namn som 7A och 8B, utan att klassen behöver höra till ett ämne.
-- En klass utan ämne finns bara en gång per lärare och namn.
alter table public.classes alter column subject_id drop not null;

create unique index if not exists classes_user_schedule_name_key
  on public.classes (user_id, lower(replace(name, ' ', '')))
  where subject_id is null;

drop policy if exists "Egna klasser: skapa" on public.classes;
create policy "Egna klasser: skapa" on public.classes
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
  );

drop policy if exists "Egna klasser: uppdatera" on public.classes;
create policy "Egna klasser: uppdatera" on public.classes
  for update to authenticated using (user_id = (select auth.uid())) with check (
    user_id = (select auth.uid())
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
  );
