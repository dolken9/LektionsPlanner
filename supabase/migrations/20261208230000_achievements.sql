-- Utmärkelser: milstolpar för planerade och genomförda lektioner.
-- En utmärkelse sparas när den låses upp och finns kvar även om lektioner tas bort senare.
-- Tabellen skrivs bara via funktionerna nedan, så att ingen kan dela ut utmärkelser till sig själv.

create table public.achievements (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null check (key ~ '^(planned|completed)_[0-9]+$'),
  earned_at timestamptz not null default now(),
  seen_at timestamptz,
  primary key (user_id, key)
);

alter table public.achievements enable row level security;
revoke all on public.achievements from anon, authenticated;

create policy "Egna utmärkelser: läsa" on public.achievements
  for select to authenticated using (user_id = (select auth.uid()));

grant select on public.achievements to authenticated;
grant select, insert, update, delete on public.achievements to service_role;

-- Räknar den inloggade lärarens lektioner, delar ut nya milstolpar och
-- returnerar alla utmärkelser som läraren ännu inte har sett.
create or replace function public.sync_achievements()
returns table (key text, earned_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  planned integer;
  completed integer;
  milestones integer[] := array[1, 10, 25, 50, 100, 250, 500, 1000];
begin
  if uid is null then
    return;
  end if;

  select count(*) filter (where l.status <> 'installd'),
         count(*) filter (where l.status = 'genomford')
    into planned, completed
    from public.lessons l
   where l.user_id = uid;

  insert into public.achievements (user_id, key)
  select uid, 'planned_' || m from unnest(milestones) m where planned >= m
  union all
  select uid, 'completed_' || m from unnest(milestones) m where completed >= m
  on conflict do nothing;

  return query
    select a.key, a.earned_at
      from public.achievements a
     where a.user_id = uid and a.seen_at is null
     order by a.earned_at, a.key;
end;
$$;

-- Markerar alla den inloggade lärarens utmärkelser som sedda.
create or replace function public.mark_achievements_seen()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.achievements
     set seen_at = now()
   where user_id = (select auth.uid()) and seen_at is null;
$$;

revoke execute on function public.sync_achievements() from public, anon;
revoke execute on function public.mark_achievements_seen() from public, anon;
grant execute on function public.sync_achievements() to authenticated;
grant execute on function public.mark_achievements_seen() to authenticated;
