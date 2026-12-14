-- 006: phrases that contain a banned word but are legitimate (e.g. lawn / fodder «حشيش»).
-- They are removed from the text before the banned-word check runs.
create table if not exists public.banned_safe (phrase text primary key);
alter table public.banned_safe enable row level security;
insert into public.banned_safe (phrase) values
  ('حشيش صناعي'),('حشيش طبيعي'),('حشيش زراعي'),('حشيش زراعه'),('حشيش للحديقه'),('حشيش حديقه'),('حشيش حدائق'),
  ('حشيش ملاعب'),('حشيش للملاعب'),('حشيش رول'),('رول حشيش'),('حشيش جداري'),('حشيش ديكور'),('حشيش للحوش'),('حشيش حوش'),
  ('حشيش برسيم'),('حشيش اعلاف'),('حشيش للمواشي'),('حشيش للغنم'),('حشيش للحلال'),('قص حشيش'),('قص الحشيش'),
  ('مكينه حشيش'),('ماكينه حشيش'),('مكينه قص حشيش'),('قصاصه حشيش'),('جزازه حشيش'),('تركيب حشيش'),('زراعه حشيش'),
  ('بذور حشيش'),('بذور الحشيش'),('الحشيش الصناعي'),('الحشيش الطبيعي'),('الحشيش الزراعي')
on conflict (phrase) do nothing;

create or replace function public.check_banned() returns trigger
language plpgsql security definer set search_path = public as $$
declare hit record; body text; s record; j jsonb := to_jsonb(new);
begin
  body := public.ar_norm(coalesce(j->>'title', j->>'item', '') || ' ' || coalesce(j->>'description', '') || ' ' || coalesce(j->'data'->>'desc', ''));
  body := regexp_replace(body, '\s+', ' ', 'g');
  for s in select phrase from public.banned_safe loop
    body := replace(body, ' ' || s.phrase || ' ', ' ✓ ');
  end loop;
  select * into hit from public.banned_words b
   where body ~ ('\s(ال|و|ب|بال)?' || b.word || '(ات|ه|ين)?\s') limit 1;
  if found then raise exception 'BANNED:%:%', hit.category, hit.word using errcode = 'P0001'; end if;
  return new;
end $$;
