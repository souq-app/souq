-- 009: «انقل إعلانك بالرابط» — log for the import-listing Edge Function (rate limit, duplicates, health).
-- Run once in Supabase → SQL Editor, then deploy supabase/functions/import-listing.
create table if not exists public.import_log (
  id bigserial primary key,
  user_id uuid not null references auth.users on delete cascade,
  host text not null,
  url text not null,
  ok boolean not null,
  layers text[] default '{}',
  missing text[] default '{}',
  error text,
  created_at timestamptz not null default now()
);
create index if not exists import_log_user on public.import_log (user_id, created_at desc);
create index if not exists import_log_host on public.import_log (host, created_at desc);
create index if not exists import_log_url on public.import_log (url);
alter table public.import_log enable row level security;   -- no policies: only the Edge Function (service role) touches it

-- one admin alert per site per day
create table if not exists public.import_alerts (host text not null, day date not null default current_date, primary key (host, day));
alter table public.import_alerts enable row level security;
create or replace function public.import_alert_once(site text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.import_alerts (host) values (site);
  return true;
exception when unique_violation then return false;
end $$;
revoke execute on function public.import_alert_once(text) from public, anon, authenticated;
grant execute on function public.import_alert_once(text) to service_role;
grant execute on function public.notify_admin(text) to service_role;

-- admin panel: import health for the last 7 days
create or replace function public.import_health() returns table (host text, tries bigint, ok bigint) language sql stable security definer set search_path = public as $$
  select host, count(*), count(*) filter (where ok) from public.import_log
  where created_at > now() - interval '7 days' and public.is_admin() group by host order by 2 desc
$$;
revoke execute on function public.import_health() from public, anon;
grant execute on function public.import_health() to authenticated;

select 'import' as step, 'ok' as result;
