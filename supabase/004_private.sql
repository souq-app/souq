-- بيانات خاصة بالمستخدم ما يشوفها إلا هو (يوم الميلاد للتهنئة)
-- الشهر واليوم "MM-DD"، والسنة اختيارية
create table if not exists public.user_private (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  birthday_md text check (birthday_md is null or birthday_md ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'),
  birth_year smallint check (birth_year is null or birth_year between 1900 and 2100),
  updated_at timestamptz not null default now()
);
alter table public.user_private add column if not exists birth_year smallint check (birth_year is null or birth_year between 1900 and 2100);
alter table public.user_private enable row level security;
revoke all on public.user_private from anon;
grant select, insert, update, delete on public.user_private to authenticated;
drop policy if exists "user_private own" on public.user_private;
create policy "user_private own" on public.user_private for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
