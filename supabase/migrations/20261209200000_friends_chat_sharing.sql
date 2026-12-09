-- Samarbete: vänner (läggs till via e-post), chattar (med en vän eller i grupp)
-- och samplanering (planeringar som delas i en chatt/grupp och kan redigeras tillsammans).
--
-- Allt som rör andra lärares uppgifter (namn, e-post) och delade planeringar går via
-- security definer-funktioner som kontrollerar vänskap/medlemskap. Basstabellernas
-- RLS (blocks, area_plans, lessons, profiles) ändras inte, så egna listor visar bara egna rader.

-- ---------- Hjälp: namn och e-post för en användare ----------
create or replace function public.person_name(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(nullif(trim(p.full_name), ''), split_part(u.email, '@', 1), 'Okänd')
    from auth.users u
    left join public.profiles p on p.id = u.id
   where u.id = p_user;
$$;
revoke execute on function public.person_name(uuid) from public, anon, authenticated;

-- ---------- Vänner ----------
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users (id) on delete cascade,
  addressee_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint friendships_not_self check (requester_id <> addressee_id)
);
create unique index friendships_pair_key on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on public.friendships (addressee_id);
create index friendships_requester_idx on public.friendships (requester_id);

alter table public.friendships enable row level security;
revoke all on public.friendships from anon, authenticated;

create policy "Egna vänskaper: läsa" on public.friendships
  for select to authenticated using ((select auth.uid()) in (requester_id, addressee_id));
create policy "Egna vänskaper: ta bort" on public.friendships
  for delete to authenticated using ((select auth.uid()) in (requester_id, addressee_id));

grant select, delete on public.friendships to authenticated;
grant select, insert, update, delete on public.friendships to service_role;

create or replace function public.are_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.friendships f
     where f.status = 'accepted'
       and least(f.requester_id, f.addressee_id) = least(a, b)
       and greatest(f.requester_id, f.addressee_id) = greatest(a, b)
  );
$$;
revoke execute on function public.are_friends(uuid, uuid) from public, anon, authenticated;

/** Skickar en vänförfrågan till den som har e-postadressen. Godkänner direkt om den andra redan har frågat. */
create or replace function public.send_friend_request(p_email text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  target uuid;
  existing public.friendships;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select u.id into target from auth.users u where lower(u.email) = lower(trim(p_email)) limit 1;
  if target is null then return 'not_found'; end if;
  if target = uid then return 'self'; end if;

  select * into existing from public.friendships f
   where least(f.requester_id, f.addressee_id) = least(uid, target)
     and greatest(f.requester_id, f.addressee_id) = greatest(uid, target);

  if existing.id is null then
    insert into public.friendships (requester_id, addressee_id) values (uid, target);
    return 'sent';
  elsif existing.status = 'accepted' then
    return 'already_friends';
  elsif existing.requester_id = uid then
    return 'already_sent';
  else
    update public.friendships set status = 'accepted', responded_at = now() where id = existing.id;
    return 'accepted';
  end if;
end;
$$;
revoke execute on function public.send_friend_request(text) from public, anon;
grant execute on function public.send_friend_request(text) to authenticated;

/** Godkänner (eller avböjer) en vänförfrågan som skickats till den inloggade läraren. */
create or replace function public.respond_friend_request(p_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_accept then
    update public.friendships set status = 'accepted', responded_at = now()
     where id = p_id and addressee_id = auth.uid() and status = 'pending';
  else
    delete from public.friendships where id = p_id and addressee_id = auth.uid() and status = 'pending';
  end if;
end;
$$;
revoke execute on function public.respond_friend_request(uuid, boolean) from public, anon;
grant execute on function public.respond_friend_request(uuid, boolean) to authenticated;

/** Vänner och förfrågningar med namn och e-post. */
create or replace function public.list_friends()
returns table (friendship_id uuid, user_id uuid, name text, email text, status text, incoming boolean, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select f.id,
         other.id,
         public.person_name(other.id),
         other.email::text,
         f.status,
         f.addressee_id = auth.uid(),
         f.created_at
    from public.friendships f
    join auth.users other on other.id = case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
   where auth.uid() in (f.requester_id, f.addressee_id)
   order by public.person_name(other.id);
$$;
revoke execute on function public.list_friends() from public, anon;
grant execute on function public.list_friends() to authenticated;

-- ---------- Chattar och grupper ----------
-- En chatt är antingen ett samtal mellan två vänner (is_group = false) eller en grupp med namn.
create table public.chats (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  name text check (name is null or char_length(name) between 1 and 80),
  description text check (description is null or char_length(description) <= 500),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  constraint chats_group_has_name check (not is_group or name is not null)
);

create table public.chat_members (
  chat_id uuid not null references public.chats (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);
create index chat_members_user_idx on public.chat_members (user_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  sender_id uuid default auth.uid() references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index chat_messages_chat_idx on public.chat_messages (chat_id, created_at desc);

create or replace function public.is_chat_member(p_chat uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.chat_members m where m.chat_id = p_chat and m.user_id = auth.uid());
$$;
revoke execute on function public.is_chat_member(uuid) from public, anon;
grant execute on function public.is_chat_member(uuid) to authenticated;

alter table public.chats enable row level security;
alter table public.chat_members enable row level security;
alter table public.chat_messages enable row level security;
revoke all on public.chats, public.chat_members, public.chat_messages from anon, authenticated;

create policy "Chattar: läsa som medlem" on public.chats
  for select to authenticated using (public.is_chat_member(id));
create policy "Chattmedlemmar: läsa som medlem" on public.chat_members
  for select to authenticated using (public.is_chat_member(chat_id));
create policy "Chattmedlemmar: markera som läst" on public.chat_members
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Meddelanden: läsa som medlem" on public.chat_messages
  for select to authenticated using (public.is_chat_member(chat_id));
create policy "Meddelanden: skriva som medlem" on public.chat_messages
  for insert to authenticated with check (sender_id = (select auth.uid()) and public.is_chat_member(chat_id));
create policy "Meddelanden: ta bort egna" on public.chat_messages
  for delete to authenticated using (sender_id = (select auth.uid()));

grant select on public.chats to authenticated;
grant select on public.chat_members to authenticated;
grant update (last_read_at) on public.chat_members to authenticated;
grant select, insert, delete on public.chat_messages to authenticated;
grant select, insert, update, delete on public.chats, public.chat_members, public.chat_messages to service_role;

create or replace function public.touch_chat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.chats set last_message_at = new.created_at where id = new.chat_id;
  update public.chat_members set last_read_at = new.created_at where chat_id = new.chat_id and user_id = new.sender_id;
  return new;
end;
$$;
revoke execute on function public.touch_chat() from public, anon, authenticated;
create trigger chat_messages_touch after insert on public.chat_messages
  for each row execute function public.touch_chat();

-- Livechatt: nya meddelanden skickas ut via Supabase Realtime (RLS avgör vem som får dem).
alter publication supabase_realtime add table public.chat_messages;

/** Öppnar (eller skapar) samtalet med en vän och returnerar chattens id. */
create or replace function public.open_direct_chat(p_friend uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  found uuid;
begin
  if uid is null or not public.are_friends(uid, p_friend) then raise exception 'not_friends'; end if;
  select c.id into found
    from public.chats c
    join public.chat_members a on a.chat_id = c.id and a.user_id = uid
    join public.chat_members b on b.chat_id = c.id and b.user_id = p_friend
   where not c.is_group
   limit 1;
  if found is not null then return found; end if;
  insert into public.chats (is_group, created_by) values (false, uid) returning id into found;
  insert into public.chat_members (chat_id, user_id, role) values (found, uid, 'owner'), (found, p_friend, 'member');
  return found;
end;
$$;
revoke execute on function public.open_direct_chat(uuid) from public, anon;
grant execute on function public.open_direct_chat(uuid) to authenticated;

/** Skapar en grupp med den inloggade läraren som ägare. Bara vänner kan läggas till. */
create or replace function public.create_group(p_name text, p_description text, p_members uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  new_id uuid;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'name_required'; end if;
  insert into public.chats (is_group, name, description, created_by)
  values (true, left(trim(p_name), 80), nullif(left(trim(coalesce(p_description, '')), 500), ''), uid)
  returning id into new_id;
  insert into public.chat_members (chat_id, user_id, role) values (new_id, uid, 'owner');
  insert into public.chat_members (chat_id, user_id)
  select new_id, m from unnest(coalesce(p_members, '{}')) m
   where m <> uid and public.are_friends(uid, m)
  on conflict do nothing;
  return new_id;
end;
$$;
revoke execute on function public.create_group(text, text, uuid[]) from public, anon;
grant execute on function public.create_group(text, text, uuid[]) to authenticated;

/** En gruppmedlem kan bjuda in sina vänner till gruppen. */
create or replace function public.add_group_members(p_chat uuid, p_members uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if not exists (select 1 from public.chats c where c.id = p_chat and c.is_group) or not public.is_chat_member(p_chat) then
    raise exception 'not_member';
  end if;
  insert into public.chat_members (chat_id, user_id)
  select p_chat, m from unnest(coalesce(p_members, '{}')) m
   where m <> uid and public.are_friends(uid, m)
  on conflict do nothing;
end;
$$;
revoke execute on function public.add_group_members(uuid, uuid[]) from public, anon;
grant execute on function public.add_group_members(uuid, uuid[]) to authenticated;

/** Ändrar gruppens namn och beskrivning (alla medlemmar får göra det). */
create or replace function public.update_group(p_chat uuid, p_name text, p_description text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(trim(p_name), '') = '' then raise exception 'name_required'; end if;
  if not public.is_chat_member(p_chat) then raise exception 'not_member'; end if;
  update public.chats
     set name = left(trim(p_name), 80), description = nullif(left(trim(coalesce(p_description, '')), 500), '')
   where id = p_chat and is_group;
end;
$$;
revoke execute on function public.update_group(uuid, text, text) from public, anon;
grant execute on function public.update_group(uuid, text, text) to authenticated;

-- ---------- Samplanering: planeringar som delas i en chatt ----------
create table public.chat_shares (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  item_type text not null check (item_type in ('block', 'area', 'lesson')),
  item_id uuid not null,
  shared_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  can_edit boolean not null default true,
  created_at timestamptz not null default now(),
  unique (chat_id, item_type, item_id)
);
create index chat_shares_item_idx on public.chat_shares (item_type, item_id);

alter table public.chat_shares enable row level security;
revoke all on public.chat_shares from anon, authenticated;
create policy "Delningar: läsa som medlem" on public.chat_shares
  for select to authenticated using (public.is_chat_member(chat_id));
create policy "Delningar: sluta dela egna" on public.chat_shares
  for delete to authenticated using (shared_by = (select auth.uid()));
grant select, delete on public.chat_shares to authenticated;
grant select, insert, update, delete on public.chat_shares to service_role;

/** Lämnar en grupp. Ägarskapet går vidare till den som varit med längst; en tom grupp tas bort. */
create or replace function public.leave_group(p_chat uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  delete from public.chat_members m
   using public.chats c
   where m.chat_id = p_chat and m.user_id = uid and c.id = m.chat_id and c.is_group;
  if not exists (select 1 from public.chat_members where chat_id = p_chat) then
    delete from public.chats where id = p_chat and is_group;
  elsif not exists (select 1 from public.chat_members where chat_id = p_chat and role = 'owner') then
    update public.chat_members set role = 'owner'
     where (chat_id, user_id) = (select chat_id, user_id from public.chat_members where chat_id = p_chat order by joined_at limit 1);
  end if;
  -- Planeringar som läraren själv har delat i gruppen slutar delas.
  delete from public.chat_shares where chat_id = p_chat and shared_by = uid;
end;
$$;
revoke execute on function public.leave_group(uuid) from public, anon;
grant execute on function public.leave_group(uuid) to authenticated;

/** Ägaren kan ta bort en medlem ur gruppen. */
create or replace function public.remove_group_member(p_chat uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.chat_members where chat_id = p_chat and user_id = auth.uid() and role = 'owner') then
    raise exception 'not_owner';
  end if;
  delete from public.chat_members m using public.chats c
   where m.chat_id = p_chat and m.user_id = p_user and p_user <> auth.uid() and c.id = m.chat_id and c.is_group;
  delete from public.chat_shares where chat_id = p_chat and shared_by = p_user;
end;
$$;
revoke execute on function public.remove_group_member(uuid, uuid) from public, anon;
grant execute on function public.remove_group_member(uuid, uuid) to authenticated;

/** Den inloggade lärarens chattar med titel, senaste meddelande och antal olästa. */
create or replace function public.list_chats()
returns table (
  id uuid, is_group boolean, title text, description text, other_user_id uuid,
  member_count integer, last_message text, last_sender text, last_message_at timestamptz, unread integer, role text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id,
         c.is_group,
         case when c.is_group then c.name else coalesce(public.person_name(o.user_id), 'Tidigare vän') end,
         c.description,
         o.user_id,
         (select count(*)::int from public.chat_members x where x.chat_id = c.id),
         lm.body,
         case when lm.sender_id = auth.uid() then 'Du' else public.person_name(lm.sender_id) end,
         c.last_message_at,
         (select count(*)::int from public.chat_messages x
           where x.chat_id = c.id and x.created_at > me.last_read_at and x.sender_id is distinct from auth.uid()),
         me.role
    from public.chat_members me
    join public.chats c on c.id = me.chat_id
    left join lateral (
      select m.user_id from public.chat_members m where m.chat_id = c.id and m.user_id <> auth.uid() limit 1
    ) o on not c.is_group
    left join lateral (
      select x.body, x.sender_id from public.chat_messages x where x.chat_id = c.id order by x.created_at desc limit 1
    ) lm on true
   where me.user_id = auth.uid()
   order by c.last_message_at desc;
$$;
revoke execute on function public.list_chats() from public, anon;
grant execute on function public.list_chats() to authenticated;

/** Medlemmarna i en chatt med namn och e-post (bara för den som själv är medlem). */
create or replace function public.chat_people(p_chat uuid)
returns table (user_id uuid, name text, email text, role text, joined_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, public.person_name(m.user_id), u.email::text, m.role, m.joined_at
    from public.chat_members m
    join auth.users u on u.id = m.user_id
   where m.chat_id = p_chat and public.is_chat_member(p_chat)
   order by m.role desc, public.person_name(m.user_id);
$$;
revoke execute on function public.chat_people(uuid) from public, anon;
grant execute on function public.chat_people(uuid) to authenticated;

/** Antal olästa meddelanden totalt (till menyn). */
create or replace function public.unread_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int
    from public.chat_members me
    join public.chat_messages x on x.chat_id = me.chat_id
   where me.user_id = auth.uid() and x.created_at > me.last_read_at and x.sender_id is distinct from auth.uid();
$$;
revoke execute on function public.unread_count() from public, anon;
grant execute on function public.unread_count() to authenticated;

-- Delningen försvinner när planeringen tas bort.
create or replace function public.drop_shares()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.chat_shares where item_type = tg_argv[0] and item_id = old.id;
  return old;
end;
$$;
revoke execute on function public.drop_shares() from public, anon, authenticated;
create trigger blocks_drop_shares after delete on public.blocks for each row execute function public.drop_shares('block');
create trigger area_plans_drop_shares after delete on public.area_plans for each row execute function public.drop_shares('area');
create trigger lessons_drop_shares after delete on public.lessons for each row execute function public.drop_shares('lesson');

/**
 * Vilken åtkomst den inloggade läraren har till en planering: 'owner', 'edit', 'view' eller null.
 * En delad blockplanering ger åtkomst till dess områden och lektioner, ett delat område till dess lektioner.
 */
create or replace function public.planning_access(p_type text, p_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  owner_id uuid;
  area_id uuid;
  block_id uuid;
  best boolean;
begin
  if uid is null then return null; end if;
  if p_type = 'block' then
    select b.user_id, b.id into owner_id, block_id from public.blocks b where b.id = p_id;
  elsif p_type = 'area' then
    select a.user_id, a.id, a.block_id into owner_id, area_id, block_id from public.area_plans a where a.id = p_id;
  elsif p_type = 'lesson' then
    select l.user_id, l.area_plan_id into owner_id, area_id from public.lessons l where l.id = p_id;
    if area_id is not null then select a.block_id into block_id from public.area_plans a where a.id = area_id; end if;
  else
    return null;
  end if;
  if owner_id is null then return null; end if;
  if owner_id = uid then return 'owner'; end if;

  select bool_or(s.can_edit) into best
    from public.chat_shares s
    join public.chat_members m on m.chat_id = s.chat_id and m.user_id = uid
   where (s.item_type = p_type and s.item_id = p_id)
      or (s.item_type = 'area' and s.item_id = area_id)
      or (s.item_type = 'block' and s.item_id = block_id);
  if best is null then return null; end if;
  return case when best then 'edit' else 'view' end;
end;
$$;
revoke execute on function public.planning_access(text, uuid) from public, anon;
grant execute on function public.planning_access(text, uuid) to authenticated;

/** Delar en egen planering i en chatt där läraren är medlem. */
create or replace function public.share_planning(p_chat uuid, p_type text, p_id uuid, p_can_edit boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_chat_member(p_chat) then raise exception 'not_member'; end if;
  if public.planning_access(p_type, p_id) is distinct from 'owner' then raise exception 'not_owner'; end if;
  insert into public.chat_shares (chat_id, item_type, item_id, shared_by, can_edit)
  values (p_chat, p_type, p_id, auth.uid(), coalesce(p_can_edit, true))
  on conflict (chat_id, item_type, item_id) do update set can_edit = excluded.can_edit;
end;
$$;
revoke execute on function public.share_planning(uuid, text, uuid, boolean) from public, anon;
grant execute on function public.share_planning(uuid, text, uuid, boolean) to authenticated;

/** Delningar i en chatt med planeringens rubrik, datum och vem som delade. */
create or replace function public.chat_shared_plannings(p_chat uuid)
returns table (share_id uuid, item_type text, item_id uuid, title text, start_date date, end_date date,
               owner_id uuid, owner_name text, shared_by uuid, shared_by_name text, can_edit boolean, created_at timestamptz, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.item_type, s.item_id,
         coalesce(b.title, a.title, l.title),
         coalesce(b.start_date, a.start_date, l.lesson_date),
         coalesce(b.end_date, a.end_date, l.lesson_date),
         coalesce(b.user_id, a.user_id, l.user_id),
         public.person_name(coalesce(b.user_id, a.user_id, l.user_id)),
         s.shared_by, public.person_name(s.shared_by), s.can_edit, s.created_at,
         coalesce(b.updated_at, a.updated_at, l.updated_at)
    from public.chat_shares s
    left join public.blocks b on s.item_type = 'block' and b.id = s.item_id
    left join public.area_plans a on s.item_type = 'area' and a.id = s.item_id
    left join public.lessons l on s.item_type = 'lesson' and l.id = s.item_id
   where s.chat_id = p_chat and public.is_chat_member(p_chat)
     and coalesce(b.id, a.id, l.id) is not null
   order by s.created_at desc;
$$;
revoke execute on function public.chat_shared_plannings(uuid) from public, anon;
grant execute on function public.chat_shared_plannings(uuid) to authenticated;

/** Alla planeringar som andra har delat med den inloggade läraren. */
create or replace function public.shared_with_me()
returns table (share_id uuid, chat_id uuid, chat_title text, item_type text, item_id uuid, title text,
               start_date date, end_date date, owner_name text, can_edit boolean, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.chat_id,
         case when c.is_group then c.name else public.person_name(s.shared_by) end,
         s.item_type, s.item_id,
         coalesce(b.title, a.title, l.title),
         coalesce(b.start_date, a.start_date, l.lesson_date),
         coalesce(b.end_date, a.end_date, l.lesson_date),
         public.person_name(coalesce(b.user_id, a.user_id, l.user_id)),
         s.can_edit, s.created_at
    from public.chat_shares s
    join public.chat_members me on me.chat_id = s.chat_id and me.user_id = auth.uid()
    join public.chats c on c.id = s.chat_id
    left join public.blocks b on s.item_type = 'block' and b.id = s.item_id
    left join public.area_plans a on s.item_type = 'area' and a.id = s.item_id
    left join public.lessons l on s.item_type = 'lesson' and l.id = s.item_id
   where s.shared_by <> auth.uid() and coalesce(b.id, a.id, l.id) is not null
   order by s.created_at desc;
$$;
revoke execute on function public.shared_with_me() from public, anon;
grant execute on function public.shared_with_me() to authenticated;

/** Var en egen planering är delad. */
create or replace function public.planning_shares(p_type text, p_id uuid)
returns table (share_id uuid, chat_id uuid, chat_title text, is_group boolean, can_edit boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.chat_id,
         case when c.is_group then c.name
              else (select public.person_name(m.user_id) from public.chat_members m where m.chat_id = c.id and m.user_id <> auth.uid() limit 1) end,
         c.is_group, s.can_edit
    from public.chat_shares s
    join public.chats c on c.id = s.chat_id
   where s.item_type = p_type and s.item_id = p_id and public.is_chat_member(s.chat_id)
   order by c.is_group desc, 3;
$$;
revoke execute on function public.planning_shares(text, uuid) from public, anon;
grant execute on function public.planning_shares(text, uuid) to authenticated;

/**
 * En delad planering (och dess områden/lektioner) som JSON, om läraren har åtkomst.
 * Ämnen och klasser hör till ägaren och visas bara som text.
 */
create or replace function public.get_planning(p_type text, p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  access text := public.planning_access(p_type, p_id);
  item jsonb;
  owner_id uuid;
  children jsonb := '[]'::jsonb;
  parent jsonb;
begin
  if access is null then return null; end if;
  if p_type = 'block' then
    select to_jsonb(b) || jsonb_build_object('subject_name', s.name, 'subject_color', s.color), b.user_id
      into item, owner_id
      from public.blocks b left join public.subjects s on s.id = b.subject_id where b.id = p_id;
    select coalesce(jsonb_agg(jsonb_build_object('type', 'area', 'id', a.id, 'title', a.title, 'start_date', a.start_date,
                                                 'end_date', a.end_date, 'status', a.status) order by a.start_date), '[]')
      into children from public.area_plans a where a.block_id = p_id;
  elsif p_type = 'area' then
    select to_jsonb(a) || jsonb_build_object('subject_name', s.name, 'subject_color', s.color,
             'classes', (select coalesce(jsonb_agg(c.name order by c.name), '[]') from public.area_plan_classes ac join public.classes c on c.id = ac.class_id where ac.area_plan_id = a.id)),
           a.user_id
      into item, owner_id
      from public.area_plans a left join public.subjects s on s.id = a.subject_id where a.id = p_id;
    select coalesce(jsonb_agg(jsonb_build_object('type', 'lesson', 'id', l.id, 'title', l.title, 'start_date', l.lesson_date,
                                                 'start_time', l.start_time, 'status', l.status) order by l.lesson_date, l.start_time), '[]')
      into children from public.lessons l where l.area_plan_id = p_id;
    select jsonb_build_object('type', 'block', 'id', b.id, 'title', b.title) into parent
      from public.blocks b where b.id = (item ->> 'block_id')::uuid and public.planning_access('block', b.id) is not null;
  else
    select to_jsonb(l) || jsonb_build_object('subject_name', s.name, 'subject_color', s.color,
             'classes', (select coalesce(jsonb_agg(c.name order by c.name), '[]') from public.lesson_classes lc join public.classes c on c.id = lc.class_id where lc.lesson_id = l.id)),
           l.user_id
      into item, owner_id
      from public.lessons l left join public.subjects s on s.id = l.subject_id where l.id = p_id;
    select jsonb_build_object('type', 'area', 'id', a.id, 'title', a.title) into parent
      from public.area_plans a where a.id = (item ->> 'area_plan_id')::uuid and public.planning_access('area', a.id) is not null;
  end if;
  return jsonb_build_object('type', p_type, 'access', access, 'item', item, 'children', children, 'parent', parent,
                            'owner_name', public.person_name(owner_id));
end;
$$;
revoke execute on function public.get_planning(text, uuid) from public, anon;
grant execute on function public.get_planning(text, uuid) to authenticated;

/** Sparar textfälten i en delad planering. Ägare, ämne, klasser och kopplingar ändras inte. */
create or replace function public.update_planning(p_type text, p_id uuid, p_fields jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f jsonb := coalesce(p_fields, '{}'::jsonb);
begin
  if coalesce(public.planning_access(p_type, p_id), '') not in ('owner', 'edit') then raise exception 'no_access'; end if;
  if p_type = 'block' then
    update public.blocks set
      title = coalesce(nullif(trim(f ->> 'title'), ''), title),
      description = case when f ? 'description' then nullif(f ->> 'description', '') else description end,
      start_date = coalesce((f ->> 'start_date')::date, start_date),
      end_date = coalesce((f ->> 'end_date')::date, end_date)
    where id = p_id;
  elsif p_type = 'area' then
    update public.area_plans set
      title = coalesce(nullif(trim(f ->> 'title'), ''), title),
      description = case when f ? 'description' then nullif(f ->> 'description', '') else description end,
      goals = case when f ? 'goals' then nullif(f ->> 'goals', '') else goals end,
      assessment = case when f ? 'assessment' then nullif(f ->> 'assessment', '') else assessment end,
      status = coalesce(nullif(f ->> 'status', ''), status),
      start_date = coalesce((f ->> 'start_date')::date, start_date),
      end_date = coalesce((f ->> 'end_date')::date, end_date)
    where id = p_id;
  elsif p_type = 'lesson' then
    update public.lessons set
      title = coalesce(nullif(trim(f ->> 'title'), ''), title),
      lesson_date = coalesce((f ->> 'lesson_date')::date, lesson_date),
      start_time = case when f ? 'start_time' then nullif(f ->> 'start_time', '')::time else start_time end,
      duration_minutes = case when f ? 'duration_minutes' then nullif(f ->> 'duration_minutes', '')::int else duration_minutes end,
      goals = case when f ? 'goals' then nullif(f ->> 'goals', '') else goals end,
      content = case when f ? 'content' then nullif(f ->> 'content', '') else content end,
      materials = case when f ? 'materials' then nullif(f ->> 'materials', '') else materials end,
      homework = case when f ? 'homework' then nullif(f ->> 'homework', '') else homework end,
      notes = case when f ? 'notes' then nullif(f ->> 'notes', '') else notes end,
      status = coalesce(nullif(f ->> 'status', ''), status)
    where id = p_id;
  end if;
end;
$$;
revoke execute on function public.update_planning(text, uuid, jsonb) from public, anon;
grant execute on function public.update_planning(text, uuid, jsonb) to authenticated;

/** Lägger till en lektion i en delad områdesplanering. Lektionen tillhör områdets ägare. */
create or replace function public.add_shared_lesson(p_area uuid, p_title text, p_date date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.area_plans;
  new_id uuid;
begin
  if coalesce(public.planning_access('area', p_area), '') not in ('owner', 'edit') then raise exception 'no_access'; end if;
  if coalesce(trim(p_title), '') = '' or p_date is null then raise exception 'title_and_date_required'; end if;
  select * into a from public.area_plans where id = p_area;
  insert into public.lessons (user_id, area_plan_id, subject_id, title, lesson_date)
  values (a.user_id, a.id, a.subject_id, left(trim(p_title), 200), p_date)
  returning id into new_id;
  insert into public.lesson_classes (lesson_id, class_id, user_id)
  select new_id, ac.class_id, a.user_id from public.area_plan_classes ac where ac.area_plan_id = a.id;
  return new_id;
end;
$$;
revoke execute on function public.add_shared_lesson(uuid, text, date) from public, anon;
grant execute on function public.add_shared_lesson(uuid, text, date) to authenticated;

/**
 * Kopierar en delad planering till den inloggade lärarens egna planeringar
 * (block med områden och lektioner, område med lektioner, eller en lektion).
 * Ämne och klasser följer inte med eftersom de hör till den andra läraren.
 */
create or replace function public.copy_planning(p_type text, p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  new_block uuid;
  new_area uuid;
  new_lesson uuid;
  a record;
begin
  if public.planning_access(p_type, p_id) is null then raise exception 'no_access'; end if;
  if p_type = 'lesson' then
    insert into public.lessons (user_id, title, lesson_date, start_time, duration_minutes, goals, content, materials, homework, notes, central_content, grading_criteria)
    select uid, l.title, l.lesson_date, l.start_time, l.duration_minutes, l.goals, l.content, l.materials, l.homework, l.notes, l.central_content, l.grading_criteria
      from public.lessons l where l.id = p_id
    returning id into new_lesson;
    return new_lesson;
  end if;

  if p_type = 'block' then
    insert into public.blocks (user_id, title, description, grade, start_date, end_date, color)
    select uid, b.title, b.description, b.grade, b.start_date, b.end_date, b.color from public.blocks b where b.id = p_id
    returning id into new_block;
  end if;

  for a in
    select * from public.area_plans
     where (p_type = 'area' and id = p_id) or (p_type = 'block' and block_id = p_id)
  loop
    insert into public.area_plans (user_id, block_id, title, description, grade, start_date, end_date, goals, assessment, central_content, grading_criteria)
    values (uid, new_block, a.title, a.description, a.grade, a.start_date, a.end_date, a.goals, a.assessment, a.central_content, a.grading_criteria)
    returning id into new_area;
    insert into public.lessons (user_id, area_plan_id, title, lesson_date, start_time, duration_minutes, goals, content, materials, homework, notes, central_content, grading_criteria)
    select uid, new_area, l.title, l.lesson_date, l.start_time, l.duration_minutes, l.goals, l.content, l.materials, l.homework, l.notes, l.central_content, l.grading_criteria
      from public.lessons l where l.area_plan_id = a.id;
  end loop;

  return coalesce(new_block, new_area);
end;
$$;
revoke execute on function public.copy_planning(text, uuid) from public, anon;
grant execute on function public.copy_planning(text, uuid) to authenticated;
