-- 007: reports moderation — auto-hide for review, admin alerts, admin actions.
-- Run once in Supabase → SQL Editor. Before running, put YOUR sign-in email in the last section (search ADMIN_EMAIL).
--
-- How a listing gets hidden for review (not deleted):
--   • it needs 5 reports from 5 different "trusted" accounts within 14 days;
--   • a trusted reporter = not the owner, account at least 3 days old, fewer than 3 rejected reports,
--     and not more than 10 reports in the last 24 hours (mass-reporting is ignored);
--   • the admin gets an alert when it is hidden, and earlier (at 2 trusted reports) when the reason is
--     fraud or a banned item, so serious cases are seen fast.
-- The admin then deletes it or marks it fine; «fine» puts it back and counts a rejected report
-- against everyone who reported it.

-- ── admins ──
create table if not exists public.admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;
grant execute on function public.is_admin() to authenticated, anon;

-- ── rejected-report counter on profiles ──
alter table public.profiles add column if not exists false_reports int not null default 0;

-- ── new status «review» (hidden from everyone except the owner and the admin) ──
alter table public.listings drop constraint if exists listings_status_check;
alter table public.listings add constraint listings_status_check check (status in ('active', 'sold', 'paused', 'review'));
alter table public.requests drop constraint if exists requests_status_check;
alter table public.requests add constraint requests_status_check check (status in ('active', 'done', 'paused', 'review'));

drop policy if exists "listings read" on public.listings;
create policy "listings read" on public.listings for select using (status not in ('paused', 'review') or owner = auth.uid() or public.is_admin());
drop policy if exists "requests read" on public.requests;
create policy "requests read" on public.requests for select using (status not in ('paused', 'review') or owner = auth.uid() or public.is_admin());

-- the owner can't lift «review» by editing; only the admin can
create or replace function public.keep_review() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status = 'review' and new.status <> 'review' and not public.is_admin() then new.status := 'review'; end if;
  return new;
end $$;
drop trigger if exists listings_keep_review on public.listings;
create trigger listings_keep_review before update on public.listings for each row execute function public.keep_review();
drop trigger if exists requests_keep_review on public.requests;
create trigger requests_keep_review before update on public.requests for each row execute function public.keep_review();

-- ── admin alerts ──
create table if not exists public.admin_alerts (
  id bigint generated always as identity primary key,
  kind text not null,               -- 'hidden' | 'urgent' | 'comment'
  target text not null,
  target_id text not null,
  title text,
  reports int not null default 0,
  seen boolean not null default false,
  created_at timestamptz not null default now(),
  unique (kind, target, target_id)
);
alter table public.admin_alerts enable row level security;
grant select, update on public.admin_alerts to authenticated;
drop policy if exists "alerts admin read" on public.admin_alerts;
create policy "alerts admin read" on public.admin_alerts for select to authenticated using (public.is_admin());
drop policy if exists "alerts admin update" on public.admin_alerts;
create policy "alerts admin update" on public.admin_alerts for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- optional: instant Telegram message to the admin's phone (free).
-- Works only after you save two secrets in Supabase → Project Settings → Vault: tg_bot_token and tg_chat_id.
create extension if not exists pg_net;
create or replace function public.notify_admin(msg text) returns void language plpgsql security definer set search_path = public as $$
declare tok text; chat text;
begin
  begin
    select decrypted_secret into tok from vault.decrypted_secrets where name = 'tg_bot_token';
    select decrypted_secret into chat from vault.decrypted_secrets where name = 'tg_chat_id';
    if tok is not null and chat is not null then
      perform net.http_post(
        url := 'https://api.telegram.org/bot' || tok || '/sendMessage',
        body := jsonb_build_object('chat_id', chat, 'text', msg),
        headers := '{"Content-Type":"application/json"}'::jsonb);
    end if;
  exception when others then null;  -- an alert must never block a report
  end;
end $$;
revoke execute on function public.notify_admin(text) from public, anon, authenticated;

-- ── the rule, run on every new report ──
create or replace function public.on_report() returns trigger language plpgsql security definer set search_path = public as $$
declare
  owner_id uuid; ttl text; trusted int; serious int; num bigint;
begin
  if new.target not in ('listing', 'request', 'comment') then return new; end if;
  num := nullif(regexp_replace(new.target_id, '\D', '', 'g'), '')::bigint;
  if num is null then return new; end if;

  if new.target = 'listing' then select owner, title into owner_id, ttl from public.listings where id = num;
  elsif new.target = 'request' then select owner, item into owner_id, ttl from public.requests where id = num;
  else select owner, left(text, 60) into owner_id, ttl from public.comments where id = num;
  end if;
  if owner_id is null then return new; end if;

  with r as (
    select distinct on (rp.reporter) rp.reporter, rp.reason
    from public.reports rp
    join public.profiles p on p.id = rp.reporter
    where rp.target = new.target and rp.target_id = new.target_id
      and rp.created_at > now() - interval '14 days'
      and rp.reporter <> owner_id
      and p.created_at < now() - interval '3 days'
      and p.false_reports < 3
      and (select count(*) from public.reports x where x.reporter = rp.reporter and x.created_at > now() - interval '24 hours') <= 10
  )
  select count(*), count(*) filter (where reason in ('scam', 'banned') or reason like '%احتيال%' or reason like '%ممنوع%')
    into trusted, serious from r;

  if trusted >= 5 then
    if new.target = 'listing' then update public.listings set status = 'review' where id = num and status = 'active';
    elsif new.target = 'request' then update public.requests set status = 'review' where id = num and status = 'active';
    end if;
    insert into public.admin_alerts (kind, target, target_id, title, reports)
      values (case when new.target = 'comment' then 'comment' else 'hidden' end, new.target, new.target_id, ttl, trusted)
      on conflict (kind, target, target_id) do update set reports = excluded.reports, seen = false, created_at = now();
    perform public.notify_admin('🛡️ سوق: ' || case when new.target = 'comment' then 'تعليق' else 'إعلان انخفى للمراجعة' end
      || ' — «' || coalesce(ttl, '') || '» عليه ' || trusted || ' بلاغات. افتح لوحة الإدارة.');
  elsif serious >= 2 then
    insert into public.admin_alerts (kind, target, target_id, title, reports)
      values ('urgent', new.target, new.target_id, ttl, serious)
      on conflict (kind, target, target_id) do update set reports = excluded.reports, seen = false;
    if serious = 2 then
      perform public.notify_admin('⚠️ سوق: بلاغين احتيال/ممنوعات على «' || coalesce(ttl, '') || '». راجعه من لوحة الإدارة.');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists reports_moderate on public.reports;
create trigger reports_moderate after insert on public.reports for each row execute function public.on_report();

-- ── admin: list of reported items ──
create or replace function public.admin_queue() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return coalesce((
    select jsonb_agg(q order by q->>'last' desc) from (
      select jsonb_build_object(
        'target', rp.target, 'target_id', rp.target_id, 'count', count(distinct rp.reporter),
        'reasons', jsonb_agg(distinct rp.reason), 'notes', jsonb_agg(rp.note) filter (where rp.note is not null),
        'last', max(rp.created_at),
        'title', coalesce(
          (select l.title from public.listings l where rp.target = 'listing' and l.id::text = regexp_replace(rp.target_id, '\D', '', 'g')),
          (select r.item from public.requests r where rp.target = 'request' and r.id::text = regexp_replace(rp.target_id, '\D', '', 'g')),
          (select left(c.text, 80) from public.comments c where rp.target = 'comment' and c.id::text = rp.target_id),
          rp.target_id),
        'status', coalesce(
          (select l.status from public.listings l where rp.target = 'listing' and l.id::text = regexp_replace(rp.target_id, '\D', '', 'g')),
          (select r.status from public.requests r where rp.target = 'request' and r.id::text = regexp_replace(rp.target_id, '\D', '', 'g')),
          'active')
      ) q
      from public.reports rp
      group by rp.target, rp.target_id
      limit 200
    ) s), '[]'::jsonb);
end $$;
grant execute on function public.admin_queue() to authenticated;

-- ── admin: decide ──  action = 'delete' | 'ok'
create table if not exists public.moderation_log (
  id bigint generated always as identity primary key,
  admin uuid not null, target text not null, target_id text not null, action text not null, title text,
  created_at timestamptz not null default now()
);
alter table public.moderation_log enable row level security;
drop policy if exists "modlog admin read" on public.moderation_log;
create policy "modlog admin read" on public.moderation_log for select to authenticated using (public.is_admin());
grant select on public.moderation_log to authenticated;

create or replace function public.admin_resolve(p_target text, p_target_id text, p_action text) returns void
language plpgsql security definer set search_path = public as $$
declare num bigint := nullif(regexp_replace(p_target_id, '\D', '', 'g'), '')::bigint; ttl text;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  if p_action not in ('delete', 'ok') then raise exception 'bad action'; end if;
  select title into ttl from (
    select l.title from public.listings l where p_target = 'listing' and l.id = num
    union all select r.item from public.requests r where p_target = 'request' and r.id = num
    union all select left(c.text, 80) from public.comments c where p_target = 'comment' and c.id = num) t limit 1;

  if p_action = 'delete' then
    if p_target = 'listing' then delete from public.listings where id = num;
    elsif p_target = 'request' then delete from public.requests where id = num;
    elsif p_target = 'comment' then delete from public.comments where id = num;
    end if;
  else
    if p_target = 'listing' then update public.listings set status = 'active' where id = num and status = 'review';
    elsif p_target = 'request' then update public.requests set status = 'active' where id = num and status = 'review';
    end if;
    update public.profiles set false_reports = false_reports + 1
      where id in (select reporter from public.reports where target = p_target and target_id = p_target_id);
  end if;
  delete from public.reports where target = p_target and target_id = p_target_id;
  update public.admin_alerts set seen = true where target = p_target and target_id = p_target_id;
  insert into public.moderation_log (admin, target, target_id, action, title) values (auth.uid(), p_target, p_target_id, p_action, ttl);
end $$;
grant execute on function public.admin_resolve(text, text, text) to authenticated;

-- ── make yourself the admin: replace ADMIN_EMAIL with the email you sign in to Souq with ──
insert into public.admins (user_id) select id from auth.users where lower(email) = lower('ADMIN_EMAIL') on conflict do nothing;
select count(*) as admins_now from public.admins;  -- should be 1
