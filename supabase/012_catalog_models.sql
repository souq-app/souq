-- 012: model lists (iPhone 18, new cars…) live on the server, so a new model shows in the app
-- without an app update. Everyone can read; only the dashboard (service role) can add or edit.
-- To add a model later: Supabase › Table editor › catalog_models › Insert row.
--   cat   = section id   (phones, cars, watches, games …)
--   brand = brand id     (apple, samsung, toyota …)
--   id    = short unique model id (ip19pm)
--   ar / en = names; aliases = other spellings people type; rank = smaller shows first (newest first)
create table if not exists public.catalog_models (
  cat text not null,
  brand text not null,
  id text not null,
  ar text not null,
  en text not null default '',
  aliases text[] not null default '{}',
  rank int not null default 100,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (cat, brand, id)
);
alter table public.catalog_models enable row level security;
grant select on public.catalog_models to anon, authenticated;
drop policy if exists "catalog read" on public.catalog_models;
create policy "catalog read" on public.catalog_models for select to anon, authenticated using (active);

-- the newest iPhones, as a start (the app already has them built in; the server copy is what you edit from now on)
insert into public.catalog_models (cat, brand, id, ar, en, aliases, rank) values
  ('phones', 'apple', 'ip18pm', 'آيفون 18 برو ماكس', 'iPhone 18 Pro Max', '{"ايفون 18 برو ماكس"}', 1),
  ('phones', 'apple', 'ip18p', 'آيفون 18 برو', 'iPhone 18 Pro', '{"ايفون 18 برو"}', 2),
  ('phones', 'apple', 'ipfold', 'آيفون المطوي (فولد)', 'iPhone Fold', '{"ايفون فولد","ايفون دو","ايفون المطوي"}', 3),
  ('phones', 'apple', 'ip18', 'آيفون 18', 'iPhone 18', '{"ايفون 18"}', 4),
  ('phones', 'apple', 'ipair', 'آيفون إير', 'iPhone Air', '{"ايفون اير"}', 5),
  ('phones', 'apple', 'ip17e', 'آيفون 17e', 'iPhone 17e', '{"ايفون 17 اي"}', 6)
on conflict (cat, brand, id) do nothing;
select 'catalog_models' as ready;
