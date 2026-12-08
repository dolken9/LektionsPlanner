-- Projektet ger inte automatiskt tabellrättigheter till API-rollerna.
-- RLS-policyerna avgör fortfarande vilka rader en inloggad lärare når.
grant usage on schema public to authenticated, service_role;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.subjects, public.blocks, public.area_plans, public.lessons to authenticated;

grant select, insert, update, delete on public.profiles, public.subjects, public.blocks, public.area_plans, public.lessons to service_role;
