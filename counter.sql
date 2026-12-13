-- Run once in the Supabase SQL editor. The initial value matches the Figma placeholder.
create table if not exists public.shark_counter (
  singleton boolean primary key default true check (singleton),
  total bigint not null default 12847
);
insert into public.shark_counter (singleton, total)
values (true, 12847) on conflict (singleton) do nothing;

create table if not exists public.shark_quiz_sessions (
  session_id uuid primary key,
  completed_at timestamptz not null default now()
);

alter table public.shark_counter enable row level security;
alter table public.shark_quiz_sessions enable row level security;
revoke all on public.shark_counter from anon, authenticated;
revoke all on public.shark_quiz_sessions from anon, authenticated;

create or replace function public.get_count()
returns bigint
language sql stable security definer
set search_path = ''
as $$ select total from public.shark_counter where singleton = true; $$;

create or replace function public.complete_quiz(p_session_id uuid)
returns bigint
language plpgsql security definer
set search_path = ''
as $$
declare
  inserted_id uuid;
  current_total bigint;
begin
  insert into public.shark_quiz_sessions (session_id)
  values (p_session_id)
  on conflict (session_id) do nothing
  returning session_id into inserted_id;

  if inserted_id is not null then
    update public.shark_counter set total = total + 1 where singleton = true;
  end if;
  select total into current_total from public.shark_counter where singleton = true;
  return current_total;
end;
$$;

revoke all on function public.get_count() from public;
revoke all on function public.complete_quiz(uuid) from public;
grant execute on function public.get_count() to anon, authenticated;
grant execute on function public.complete_quiz(uuid) to anon, authenticated;

-- Per-shark match totals. Existing sessions predate per-shark tracking and cannot
-- be attributed retroactively, so these totals start with results recorded below.
create table if not exists public.shark_result_sessions (
  session_id uuid primary key references public.shark_quiz_sessions(session_id) on delete cascade,
  shark_id text not null check (shark_id in (
    'thresher','hammerhead','whale','nurse','lemon','cookiecutter','epaulette',
    'greenland','spinner','tangerine','greatwhite','tiger','goblin','wobbegong'
  )),
  recorded_at timestamptz not null default now()
);

alter table public.shark_result_sessions enable row level security;
revoke all on public.shark_result_sessions from anon, authenticated;

create or replace function public.record_shark_result(p_session_id uuid, p_shark_id text)
returns bigint
language plpgsql security definer
set search_path = ''
as $$
declare
  current_total bigint;
begin
  insert into public.shark_result_sessions (session_id, shark_id)
  values (p_session_id, p_shark_id)
  on conflict (session_id) do update set shark_id = excluded.shark_id;

  select count(*) into current_total
  from public.shark_result_sessions
  where shark_id = p_shark_id;
  return current_total;
end;
$$;

create or replace function public.get_shark_count(p_shark_id text)
returns bigint
language sql stable security definer
set search_path = ''
as $$
  select count(*) from public.shark_result_sessions where shark_id = p_shark_id;
$$;

revoke all on function public.record_shark_result(uuid, text) from public;
revoke all on function public.get_shark_count(text) from public;
grant execute on function public.record_shark_result(uuid, text) to anon, authenticated;
grant execute on function public.get_shark_count(text) to anon, authenticated;

-- Record each download/share button activation without storing visitor details.
-- The client-generated event UUID makes retries idempotent.
create table if not exists public.shark_card_actions (
  event_id uuid primary key,
  action text not null check (action in ('download', 'share')),
  recorded_at timestamptz not null default now()
);

alter table public.shark_card_actions enable row level security;
revoke all on public.shark_card_actions from anon, authenticated;

create or replace function public.record_card_action(p_event_id uuid, p_action text)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if p_action not in ('download', 'share') then
    raise exception 'Unsupported Shark ID action' using errcode = '22023';
  end if;

  insert into public.shark_card_actions (event_id, action)
  values (p_event_id, p_action)
  on conflict (event_id) do nothing;
  return true;
end;
$$;

create or replace function public.get_card_action_counts()
returns table(downloads bigint, shares bigint)
language sql stable security definer
set search_path = ''
as $$
  select
    count(*) filter (where action = 'download'),
    count(*) filter (where action = 'share')
  from public.shark_card_actions;
$$;

revoke all on function public.record_card_action(uuid, text) from public;
revoke all on function public.get_card_action_counts() from public;
grant execute on function public.record_card_action(uuid, text) to anon, authenticated;
grant execute on function public.get_card_action_counts() to anon, authenticated;

-- Visitor feedback submitted from the Shark ID page.
-- Readable in the Supabase Table Editor (no public select policy).
create table if not exists public.shark_feedback (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(btrim(message)) between 1 and 500),
  shark_id text check (shark_id is null or shark_id in (
    'thresher','hammerhead','whale','nurse','lemon','cookiecutter','epaulette',
    'greenland','spinner','tangerine','greatwhite','tiger','goblin','wobbegong'
  )),
  visitor_name text check (visitor_name is null or char_length(visitor_name) <= 40),
  created_at timestamptz not null default now()
);

alter table public.shark_feedback enable row level security;
revoke all on public.shark_feedback from anon, authenticated;

create or replace function public.submit_feedback(
  p_message text,
  p_shark_id text default null,
  p_visitor_name text default null
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  cleaned text := btrim(coalesce(p_message, ''));
begin
  if char_length(cleaned) < 1 or char_length(cleaned) > 500 then
    raise exception 'Feedback must be between 1 and 500 characters' using errcode = '22023';
  end if;

  insert into public.shark_feedback (message, shark_id, visitor_name)
  values (
    cleaned,
    nullif(btrim(coalesce(p_shark_id, '')), ''),
    left(nullif(btrim(coalesce(p_visitor_name, '')), ''), 40)
  );
  return true;
end;
$$;

revoke all on function public.submit_feedback(text, text, text) from public;
grant execute on function public.submit_feedback(text, text, text) to anon, authenticated;
