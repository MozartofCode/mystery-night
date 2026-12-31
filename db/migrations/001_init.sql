-- Mystery Night database.
--
-- Design: nothing here is readable or writable with the public key. Tables live in a schema
-- the API does not expose, with row-level security on and no policies. The only way in is the
-- five functions below, and each one refuses to run without the server secret. The database
-- stores only a hash of that secret (set once, see README: "Set the server secret").

create schema if not exists mn;
revoke all on schema mn from public, anon, authenticated;

create table if not exists mn.rooms (
  code        text primary key,
  doc         jsonb not null,
  version     integer not null default 1,
  created_at  timestamptz not null default now()
);
create index if not exists rooms_created_at on mn.rooms (created_at);

create table if not exists mn.counters (
  key  text primary key,
  n    integer not null default 0,
  day  date not null default current_date
);

create table if not exists mn.config (
  id           boolean primary key default true check (id),
  secret_hash  text not null
);

alter table mn.rooms    enable row level security;
alter table mn.counters enable row level security;
alter table mn.config   enable row level security;

create or replace function mn.guard(p_secret text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_secret is null or not exists (
    select 1 from mn.config
    where secret_hash = encode(sha256(convert_to(p_secret, 'utf8')), 'hex')
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

create or replace function public.mn_room_create(p_secret text, p_code text, p_doc jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform mn.guard(p_secret);
  insert into mn.rooms (code, doc) values (p_code, p_doc) on conflict (code) do nothing;
  return found;
end $$;

create or replace function public.mn_room_get(p_secret text, p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform mn.guard(p_secret);
  return (select jsonb_build_object('doc', doc, 'version', version) from mn.rooms where code = p_code);
end $$;

-- Compare-and-swap: the write only lands if nobody else wrote first.
-- On success, tell everyone at the table that something changed (the message has no content).
create or replace function public.mn_room_cas(
  p_secret text, p_code text, p_expected integer, p_doc jsonb, p_ping boolean
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform mn.guard(p_secret);
  update mn.rooms set doc = p_doc, version = p_expected + 1
  where code = p_code and version = p_expected;
  if not found then return false; end if;
  if p_ping then
    begin
      perform realtime.send(jsonb_build_object('v', p_expected + 1), 'v', 'room:' || p_code, false);
    exception when others then null; -- the app also polls, so a missed ping is harmless
    end;
  end if;
  return true;
end $$;

-- Rate limiting and the daily AI budget: count one use, report whether it is still within limit.
create or replace function public.mn_hit(p_secret text, p_key text, p_limit integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v integer;
begin
  perform mn.guard(p_secret);
  insert into mn.counters as c (key, n) values (p_key, 1)
  on conflict (key) do update set n = c.n + 1
  returning n into v;
  return v <= p_limit;
end $$;

create or replace function mn.cleanup() returns void
language sql security definer set search_path = '' as $$
  delete from mn.rooms where created_at < now() - interval '24 hours';
  delete from mn.counters where day < current_date - 1;
$$;

revoke all on function mn.guard(text), mn.cleanup() from public, anon, authenticated;
revoke all on function
  public.mn_room_create(text, text, jsonb),
  public.mn_room_get(text, text),
  public.mn_room_cas(text, text, integer, jsonb, boolean),
  public.mn_hit(text, text, integer)
from public;
grant execute on function
  public.mn_room_create(text, text, jsonb),
  public.mn_room_get(text, text),
  public.mn_room_cas(text, text, integer, jsonb, boolean),
  public.mn_hit(text, text, integer)
to anon, authenticated;

-- Delete tables 24 hours after they were opened.
create extension if not exists pg_cron;
select cron.schedule('mn-cleanup', '*/30 * * * *', 'select mn.cleanup()');
