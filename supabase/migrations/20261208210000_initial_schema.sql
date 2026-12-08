-- Lektionsplaneraren: grundschema
-- Hierarki: block (valfritt) -> områdesplanering -> lektion. Allt ägs av en lärare (auth.users).

-- ---------- Hjälpfunktioner ----------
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

-- ---------- Profiler ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  school text,
  grade_spans text[] not null default '{}'::text[],
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_grade_spans_valid check (grade_spans <@ array['F-3','4-6','7-9']::text[])
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Ämnen som läraren undervisar i ----------
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  skolverket_code text,
  name text not null check (char_length(name) between 1 and 120),
  grade_span text not null check (grade_span in ('F-3','4-6','7-9')),
  color text not null default 'indigo',
  created_at timestamptz not null default now(),
  unique (user_id, name, grade_span)
);
create index subjects_user_id_idx on public.subjects (user_id);

-- ---------- Blockplaneringar (kan sträcka sig över terminer) ----------
create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  grade smallint check (grade between 0 and 9),
  start_date date not null,
  end_date date not null,
  color text not null default 'indigo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint blocks_dates_valid check (end_date >= start_date)
);
create index blocks_user_id_idx on public.blocks (user_id, start_date);
create index blocks_subject_id_idx on public.blocks (subject_id);
create trigger blocks_updated_at before update on public.blocks
  for each row execute function public.set_updated_at();

-- ---------- Områdesplaneringar ----------
create table public.area_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  block_id uuid references public.blocks (id) on delete set null,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  grade smallint check (grade between 0 and 9),
  start_date date not null,
  end_date date not null,
  goals text,
  assessment text,
  central_content jsonb not null default '[]'::jsonb,
  grading_criteria jsonb not null default '[]'::jsonb,
  status text not null default 'planerad' check (status in ('planerad','pagaende','klar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint area_plans_dates_valid check (end_date >= start_date)
);
create index area_plans_user_id_idx on public.area_plans (user_id, start_date);
create index area_plans_block_id_idx on public.area_plans (block_id);
create index area_plans_subject_id_idx on public.area_plans (subject_id);
create trigger area_plans_updated_at before update on public.area_plans
  for each row execute function public.set_updated_at();

-- ---------- Lektioner ----------
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  area_plan_id uuid references public.area_plans (id) on delete set null,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  lesson_date date not null,
  start_time time,
  duration_minutes integer check (duration_minutes between 1 and 600),
  goals text,
  content text,
  materials text,
  homework text,
  notes text,
  reflection text,
  central_content jsonb not null default '[]'::jsonb,
  grading_criteria jsonb not null default '[]'::jsonb,
  status text not null default 'planerad' check (status in ('planerad','genomford','installd')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lessons_user_id_idx on public.lessons (user_id, lesson_date);
create index lessons_area_plan_id_idx on public.lessons (area_plan_id);
create index lessons_subject_id_idx on public.lessons (subject_id);
create trigger lessons_updated_at before update on public.lessons
  for each row execute function public.set_updated_at();

-- ---------- Row Level Security: varje lärare ser bara sitt eget ----------
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.blocks enable row level security;
alter table public.area_plans enable row level security;
alter table public.lessons enable row level security;

revoke all on public.profiles, public.subjects, public.blocks, public.area_plans, public.lessons from anon;

-- profiles
create policy "Egen profil: läsa" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Egen profil: uppdatera" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "Egen profil: skapa" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

-- subjects
create policy "Egna ämnen: läsa" on public.subjects
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Egna ämnen: skapa" on public.subjects
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Egna ämnen: uppdatera" on public.subjects
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Egna ämnen: ta bort" on public.subjects
  for delete to authenticated using (user_id = (select auth.uid()));

-- blocks (kopplat ämne måste vara ens eget)
create policy "Egna block: läsa" on public.blocks
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Egna block: skapa" on public.blocks
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
  );
create policy "Egna block: uppdatera" on public.blocks
  for update to authenticated using (user_id = (select auth.uid())) with check (
    user_id = (select auth.uid())
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
  );
create policy "Egna block: ta bort" on public.blocks
  for delete to authenticated using (user_id = (select auth.uid()));

-- area_plans
create policy "Egna områden: läsa" on public.area_plans
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Egna områden: skapa" on public.area_plans
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
    and (block_id is null or exists (select 1 from public.blocks b where b.id = block_id and b.user_id = (select auth.uid())))
  );
create policy "Egna områden: uppdatera" on public.area_plans
  for update to authenticated using (user_id = (select auth.uid())) with check (
    user_id = (select auth.uid())
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
    and (block_id is null or exists (select 1 from public.blocks b where b.id = block_id and b.user_id = (select auth.uid())))
  );
create policy "Egna områden: ta bort" on public.area_plans
  for delete to authenticated using (user_id = (select auth.uid()));

-- lessons
create policy "Egna lektioner: läsa" on public.lessons
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Egna lektioner: skapa" on public.lessons
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
    and (area_plan_id is null or exists (select 1 from public.area_plans a where a.id = area_plan_id and a.user_id = (select auth.uid())))
  );
create policy "Egna lektioner: uppdatera" on public.lessons
  for update to authenticated using (user_id = (select auth.uid())) with check (
    user_id = (select auth.uid())
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
    and (area_plan_id is null or exists (select 1 from public.area_plans a where a.id = area_plan_id and a.user_id = (select auth.uid())))
  );
create policy "Egna lektioner: ta bort" on public.lessons
  for delete to authenticated using (user_id = (select auth.uid()));
