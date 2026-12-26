-- =========================================================
-- 014 — نسخ الرسائل المعدّلة والمحذوفة تنحذف تلقائياً بعد 90 يوم
-- تبقى أكثر من 90 يوم في حالتين بس:
--   1) بلاغ ما انتهى من أحد طرفي المحادثة على الطرف الثاني أو إعلانه أو طلبه (بحد أقصى سنة من البلاغ)
--   2) طلب من جهة رسمية: الإدارة تحط hold = true على النسخ المطلوبة
-- ما يلمس الرسائل العادية ولا الإعلانات. يتشغّل بعد 013، وآمن لو انعاد تشغيله
-- =========================================================
create extension if not exists pg_cron with schema pg_catalog;

alter table public.message_archive add column if not exists hold boolean not null default false;
create index if not exists message_archive_age on public.message_archive (archived_at);

create or replace function public.purge_message_archive() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.message_archive a
  where a.archived_at < now() - interval '90 days'
    and not a.hold
    and not exists (
      select 1
      from public.reports r
      left join public.profiles p
        on p.id = case when r.reporter = a.sender then a.recipient else a.sender end  -- الطرف الثاني (فاضي لو حذف حسابه)
      where r.reporter in (a.sender, a.recipient)
        and r.created_at > now() - interval '1 year'
        and (
          (r.target = 'listing' and (r.target_id = a.listing_id::text or (a.listing_id is null and p.id is null)))
          or (r.target = 'request' and (r.target_id = a.request_id::text or (a.request_id is null and p.id is null)))
          or (r.target = 'user' and (p.id is null or r.target_id in (p.id::text, p.name)))
        )
    );
  get diagnostics n = row_count;
  return n;
end $$;
-- ما يشغّلها إلا السيرفر
revoke all on function public.purge_message_archive() from public, anon, authenticated;

-- كل يوم الساعة 4:17 الفجر بتوقيت السعودية
select cron.schedule('souq-message-copies-90-days', '17 1 * * *', 'select public.purge_message_archive()');

-- لازم يطلع: job_on = 1
select
  (select count(*) from cron.job where jobname = 'souq-message-copies-90-days' and active) as job_on,
  (select count(*) from public.message_archive) as copies_now,
  (select count(*) from public.message_archive where archived_at < now() - interval '90 days') as older_than_90_days;
