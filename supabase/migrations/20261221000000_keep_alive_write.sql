-- The daily keep-alive now writes a row instead of only reading, so Supabase sees real
-- database activity, and it records when it last ran so we can check that the daily
-- Cloudflare cron really fires.
--
-- keep_alive() saves the time of this call and returns the time of the previous one.
-- To check: SQL Editor -> select * from public.keep_alive_ping;
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.

create table if not exists public.keep_alive_ping (
  id integer primary key default 1 check (id = 1),
  pinged_at timestamptz not null
);
alter table public.keep_alive_ping enable row level security;
revoke all on table public.keep_alive_ping from anon, authenticated;

drop function if exists public.keep_alive();

create function public.keep_alive()
returns timestamptz
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  previous timestamptz;
begin
  select pinged_at into previous from public.keep_alive_ping where id = 1;
  insert into public.keep_alive_ping (id, pinged_at)
  values (1, now())
  on conflict (id) do update set pinged_at = now();
  return previous;
end;
$$;

revoke all on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;
