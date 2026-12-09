-- Färger i lärarens schema: läraren väljer om passen färgas efter ämne eller klass,
-- och kan sätta en egen färg på varje klass (t.ex. 7A blå, 9E grön).
alter table public.profiles
  add column if not exists schedule_color_by text not null default 'subject'
  constraint profiles_schedule_color_by_valid check (schedule_color_by in ('subject', 'class'));

-- class_key är klassnamnet i gemener utan mellanslag ("9 C" och "9C" blir samma klass).
create table public.class_colors (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  class_key text not null check (char_length(class_key) between 1 and 60),
  color text not null check (color ~ '^[a-z]{2,20}$'),
  updated_at timestamptz not null default now(),
  primary key (user_id, class_key)
);

alter table public.class_colors enable row level security;
revoke all on public.class_colors from anon;

create policy "Egna klassfärger: läsa" on public.class_colors
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Egna klassfärger: skapa" on public.class_colors
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Egna klassfärger: uppdatera" on public.class_colors
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Egna klassfärger: ta bort" on public.class_colors
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.class_colors to authenticated, service_role;
