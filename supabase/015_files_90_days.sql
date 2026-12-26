-- =========================================================
-- 015 — ملفات الصور والمقاطع الصوتية اللي ما عاد يستخدمها شي تنحذف من التخزين بعد 90 يوم
-- «ما عاد يستخدمها شي» = ما هي في إعلان ولا طلب ولا تعليق ولا رسالة ولا تقييم ولا ملف شخصي
-- ملفات الرسائل المحفوظة لبلاغ أو جهة رسمية (014) تبقى معها لين تنحذف النسخة
-- الحذف نفسه تسويه دالة purge-files (supabase/functions/purge-files)
-- يتشغّل بعد 014، وآمن لو انعاد تشغيله، وما يحذف أي ملف وقت التشغيل
-- =========================================================
create extension if not exists pg_net with schema extensions;

create table if not exists public.file_purge_queue (
  path text primary key,
  since timestamptz not null default now()
);
create table if not exists public.file_purge_tickets (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);
alter table public.file_purge_queue enable row level security;
alter table public.file_purge_tickets enable row level security;
revoke all on public.file_purge_queue, public.file_purge_tickets from anon, authenticated;

-- كل الملفات المستخدمة الحين
create or replace function public.files_in_use() returns table (path text)
language sql stable security definer set search_path = public as $$
  select distinct m[1] from (
    select t::text as x from public.listings t
    union all select t::text from public.requests t
    union all select t::text from public.comments t
    union all select t::text from public.messages t
    union all select t::text from public.reviews t
    union all select t::text from public.profiles t
  ) s, lateral regexp_matches(s.x, '/public/photos/([A-Za-z0-9_./-]+)', 'g') m
$$;

-- كل يوم: يسجّل الملفات اللي صارت بدون استخدام، ويشيل من القائمة اللي رجع استخدامها أو انحذفت
create or replace function public.mark_unused_files() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  create temp table used_files on commit drop as select u.path from public.files_in_use() u;
  delete from public.file_purge_queue q
    where exists (select 1 from used_files u where u.path = q.path)
       or not exists (select 1 from storage.objects o where o.bucket_id = 'photos' and o.name = q.path);
  insert into public.file_purge_queue (path)
    select o.name from storage.objects o
    where o.bucket_id = 'photos' and not exists (select 1 from used_files u where u.path = o.name)
    on conflict (path) do nothing;
  get diagnostics n = row_count;
  drop table used_files;
  return n;
end $$;

-- الملفات اللي كملت 90 يوم بدون استخدام؛ يحتاج تذكرة تنولد من السيرفر وتنستخدم مرة وحدة
create or replace function public.files_due(p_ticket uuid) returns setof text
language plpgsql security definer set search_path = public as $$
begin
  delete from public.file_purge_tickets where created_at < now() - interval '10 minutes';
  delete from public.file_purge_tickets where id = p_ticket;
  if not found then raise exception 'bad ticket'; end if;
  return query
    select q.path from public.file_purge_queue q
    where q.since < now() - interval '90 days'
      and not exists (select 1 from public.files_in_use() u where u.path = q.path)
      and not exists (select 1 from public.message_archive a where position(q.path in a.data::text) > 0)
    order by q.since limit 500;
end $$;

create or replace function public.call_purge_files() returns void
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  insert into public.file_purge_tickets default values returning id into t;
  perform net.http_post(
    url := 'https://bpauooicstkgkostrtsm.supabase.co/functions/v1/purge-files',
    body := jsonb_build_object('ticket', t),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 30000);
end $$;

revoke all on function public.files_in_use(), public.mark_unused_files(), public.call_purge_files() from public, anon, authenticated;
revoke all on function public.files_due(uuid) from public, anon, authenticated;
grant execute on function public.files_due(uuid) to service_role;

-- بعد حذف نسخ الرسائل (4:17): التسجيل 4:27، والحذف 4:37 الفجر بتوقيت السعودية
select cron.schedule('souq-files-mark', '27 1 * * *', 'select public.mark_unused_files()');
select cron.schedule('souq-files-purge', '37 1 * * *', 'select public.call_purge_files()');

select public.mark_unused_files();

-- لازم يطلع: jobs_on = 3 و due_now = 0
select
  (select count(*) from cron.job where jobname in ('souq-message-copies-90-days', 'souq-files-mark', 'souq-files-purge') and active) as jobs_on,
  (select count(*) from storage.objects where bucket_id = 'photos') as files_total,
  (select count(*) from public.files_in_use()) as files_in_use,
  (select count(*) from public.file_purge_queue) as unused_waiting,
  (select count(*) from public.file_purge_queue where since < now() - interval '90 days') as due_now;
