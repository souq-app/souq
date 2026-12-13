-- =========================================================
-- سوق — المرحلة 3: تقوية أمنية (نتيجة الفحص الأمني)
-- آمن لو انعاد تشغيله
-- =========================================================

-- 1) الأرقام التسلسلية يحددها السيرفر بس.
--    قبل: أي مستخدم يقدر يحجز أرقام قدّام (مثلاً 100001..100500) فتفشل إعلانات الباقين.
alter table public.listings alter column id set generated always;
alter table public.requests alter column id set generated always;
alter table public.comments alter column id set generated always;
alter table public.messages alter column id set generated always;
alter table public.reports  alter column id set generated always;
alter table public.reviews  alter column id set generated always;

-- 2) تاريخ النشر من السيرفر بس، وما يتغيّر بعدين.
--    قبل: أحد يقدر يحط تاريخ بالمستقبل فيثبت إعلانه أول القائمة للأبد.
create or replace function public.lock_created_at() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.created_at := now(); else new.created_at := old.created_at; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['listings', 'requests', 'comments', 'messages', 'reviews', 'reports', 'comment_likes'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_lock_created', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.lock_created_at()', t || '_lock_created', t);
  end loop;
end $$;

-- 3) الرسالة الجديدة دايماً «ما انقرت»
create or replace function public.msg_insert_guard() returns trigger language plpgsql as $$
begin new.read_at := null; return new; end $$;
drop trigger if exists messages_insert_guard on public.messages;
create trigger messages_insert_guard before insert on public.messages for each row execute function public.msg_insert_guard();

-- 4) الصور والمقاطع في الإعلانات لازم تكون من مخزن سوق نفسه (ما نقبل روابط خارجية تتتبّع الزوار)
create or replace function public.check_media() returns trigger language plpgsql as $$
declare p text; base text := 'https://bpauooicstkgkostrtsm.supabase.co/storage/v1/object/public/photos/';
begin
  if tg_table_name = 'listings' then
    foreach p in array coalesce(new.photos, '{}') loop
      if left(p, length(base)) <> base then raise exception 'BAD_MEDIA'; end if;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists listings_media on public.listings;
create trigger listings_media before insert or update of photos on public.listings for each row execute function public.check_media();
