-- 006: phrases that contain a banned word but are legitimate (e.g. lawn / fodder «حشيش»).
-- They are removed from the text before the banned-word check runs.
create table if not exists public.banned_safe (phrase text primary key);
alter table public.banned_safe enable row level security;
insert into public.banned_safe (phrase) values
  ('حشيش صناعي'),('حشيش طبيعي'),('حشيش زراعي'),('حشيش زراعه'),('حشيش للحديقه'),('حشيش حديقه'),('حشيش حدائق'),
  ('حشيش ملاعب'),('حشيش للملاعب'),('حشيش رول'),('رول حشيش'),('حشيش جداري'),('حشيش ديكور'),('حشيش للحوش'),('حشيش حوش'),
  ('حشيش برسيم'),('حشيش اعلاف'),('حشيش للمواشي'),('حشيش للغنم'),('حشيش للحلال'),('قص حشيش'),('قص الحشيش'),
  ('مكينه حشيش'),('ماكينه حشيش'),('مكينه قص حشيش'),('قصاصه حشيش'),('جزازه حشيش'),('تركيب حشيش'),('زراعه حشيش'),
  ('بذور حشيش'),('بذور الحشيش'),('الحشيش الصناعي'),('الحشيش الطبيعي'),('الحشيش الزراعي'),
  ('مسدس حراري'),('مسدس سيليكون'),('مسدس شمع'),('مسدس رش'),('مسدس بخاخ'),('مسدس مسامير'),('مسدس دباسه'),('مسدس ماء'),('مسدس مويه'),
  ('مسدس لعبه'),('مسدس العاب'),('مسدس هواء'),('مسدس تنظيف'),('مسدس غسيل'),('مسدس بويه'),('مسدس دهان'),('مسدس مساج'),('مسدس تدليك'),('مسدس غراء'),('مسدس صمغ'),
  ('بندقيه لعبه'),('بندقيه ماء'),('بندقيه مويه'),('بندقيه خرز'),('بندقيه فقاعات'),('رشاش ماء'),('رشاش مويه'),('رشاش لعبه'),('رشاش رش'),
  ('لعبه مسدس'),('لعبه بندقيه'),('لعبه سلاح'),('العاب مسدس'),('سلاح لعبه'),('سلاح الجو'),
  ('صاعق حشرات'),('صاعق بعوض'),('صاعق ناموس'),('صاعق ذباب'),('حافظه هويه'),('محفظه هويه'),('جراب هويه'),('كفر هويه'),('غلاف هويه'),('حامل هويه'),
  ('محفظه عملات رقميه'),('جهاز تعدين'),('جهاز بيتكوين')
on conflict (phrase) do nothing;

-- could-be-legal words: the app asks the seller to confirm instead of blocking, so the server stops refusing them
delete from public.banned_words where word in ('مسدس','بندقيه','سلاح','اسلحه','رشاش','صاعق كهربائي','حساب سناب','حساب تيك توك','حساب انستقرام','متابعين','قرض','قروض','تمويل شخصي','بيتكوين','عملات رقميه');

create or replace function public.check_banned() returns trigger
language plpgsql security definer set search_path = public as $$
declare hit record; body text; s record; j jsonb := to_jsonb(new);
begin
  body := public.ar_norm(coalesce(j->>'title', j->>'item', '') || ' ' || coalesce(j->>'description', '') || ' ' || coalesce(j->'data'->>'desc', ''));
  body := regexp_replace(body, '\s+', ' ', 'g');
  body := regexp_replace(body, '\s(مو|ليس|ليست|غير|بدون|مب|ماهو|ماهي|مهو|مش|مافيه|لا)\s(ال)?(تقليد|مقلد|مقلده|كوبي)\s', ' ✓ ', 'g');
  for s in select phrase from public.banned_safe loop
    body := replace(body, ' ' || s.phrase || ' ', ' ✓ ');
  end loop;
  select * into hit from public.banned_words b
   where body ~ ('\s(ال|و|ب|بال)?' || b.word || '(ات|ه|ين)?\s') limit 1;
  if found then raise exception 'BANNED:%:%', hit.category, hit.word using errcode = 'P0001'; end if;
  return new;
end $$;
