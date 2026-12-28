-- Only our Cloudflare Worker may use the shared AI counters.
--
-- Before this, a signed-in person could call photo_quota_left() / use_ai_model()
-- directly and use up everyone's AI photos for the day (no cost, no data exposed).
-- Now both functions need a secret that only the Worker sends, in a request header.
--
-- The secret is created here, inside the database, and shown once as the result of this
-- query. Copy it to Cloudflare: Workers -> app -> Settings -> Variables and Secrets ->
-- Add -> type Secret, name AI_LIMIT_SECRET. Never commit it or share it.
--
-- AI photos keep working in between: the check switches itself on (armed) the first time
-- the Worker sends the right secret, and stays on.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.

create schema if not exists private; -- not reachable through the API
revoke all on schema private from public, anon, authenticated;

create table if not exists private.worker_secret (
  id integer primary key default 1 check (id = 1),
  secret text not null,
  armed boolean not null default false
);
alter table private.worker_secret enable row level security;
revoke all on table private.worker_secret from public, anon, authenticated;

insert into private.worker_secret (id, secret)
values (1, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (id) do nothing;

create or replace function private.require_worker()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  sent text := nullif(current_setting('request.headers', true), '')::json ->> 'x-worker-secret';
  expected text;
  is_armed boolean;
begin
  select secret, armed into expected, is_armed from private.worker_secret where id = 1;
  if sent is not null and sent = expected then
    if not is_armed then
      update private.worker_secret set armed = true where id = 1;
    end if;
    return;
  end if;
  -- "is not false" also refuses when the secret row is missing.
  if is_armed is not false then
    raise exception 'worker only' using errcode = 'P0001';
  end if;
end;
$$;
revoke all on function private.require_worker() from public, anon, authenticated;

create or replace function public.photo_quota_left()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  daily_limit constant integer := 50;
  per_minute constant integer := 5;
  site_daily_limit constant integer := 1000;
  today date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
  used integer;
  recent integer;
  site integer;
begin
  perform private.require_worker();
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  select count into used
  from public.photo_usage
  where user_id = auth.uid() and day = today;
  if coalesce(used, 0) >= daily_limit then
    raise exception 'daily photo limit reached' using errcode = 'P0001';
  end if;

  -- Fixed one-minute window per person.
  insert into public.photo_rate (user_id, window_start, count, last_try)
  values (auth.uid(), now(), 1, now())
  on conflict (user_id) do update set
    count = case
      when public.photo_rate.window_start < now() - interval '1 minute' then 1
      else public.photo_rate.count + 1
    end,
    window_start = case
      when public.photo_rate.window_start < now() - interval '1 minute' then now()
      else public.photo_rate.window_start
    end,
    last_try = now()
  returning count into recent;
  if recent > per_minute then
    raise exception 'photo rate limit reached' using errcode = 'P0001';
  end if;

  insert into public.photo_global (day, attempts)
  values (today, 1)
  on conflict (day) do update set attempts = public.photo_global.attempts + 1
  returning attempts into site;
  if site > site_daily_limit then
    raise exception 'site daily limit reached' using errcode = 'P0001';
  end if;

  return daily_limit - coalesce(used, 0);
end;
$$;

create or replace function public.use_ai_model(p_model text, p_daily_limit integer, p_time_zone text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  last_seen timestamptz;
  used integer;
begin
  perform private.require_worker();
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if p_time_zone not in ('America/Los_Angeles', 'UTC')
     or p_daily_limit is null or p_daily_limit < 1 or p_daily_limit > 100000
     or p_model is null or length(p_model) > 80 then
    raise exception 'bad model limit' using errcode = 'P0001';
  end if;
  select last_try into last_seen from public.photo_rate where user_id = auth.uid();
  if last_seen is null or last_seen < now() - interval '2 minutes' then
    raise exception 'no recent photo try' using errcode = 'P0001';
  end if;

  insert into public.ai_model_usage (day, model, count)
  values ((now() at time zone p_time_zone)::date, p_model, 1)
  on conflict (day, model) do update set count = public.ai_model_usage.count + 1
    where public.ai_model_usage.count < p_daily_limit
  returning count into used;
  return used is not null; -- null: the model already reached its limit today
end;
$$;

revoke all on function public.photo_quota_left() from public, anon;
grant execute on function public.photo_quota_left() to authenticated;
revoke all on function public.use_ai_model(text, integer, text) from public, anon;
grant execute on function public.use_ai_model(text, integer, text) to authenticated;

-- Copy this value to Cloudflare (AI_LIMIT_SECRET). Do not take a screenshot of it.
select secret as copy_this_to_cloudflare from private.worker_secret;
