-- 011: favorites in the cloud, so every ad can show how many people saved it.
-- Each user sees and changes only their own rows; the public only gets counts per ad.
create table if not exists public.favorites (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  listing_id bigint not null references public.listings on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index if not exists favorites_listing on public.favorites (listing_id);
alter table public.favorites enable row level security;
grant select, insert, delete on public.favorites to authenticated;
drop policy if exists "favorites own read" on public.favorites;
create policy "favorites own read" on public.favorites for select to authenticated using (user_id = auth.uid());
drop policy if exists "favorites own add" on public.favorites;
create policy "favorites own add" on public.favorites for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "favorites own remove" on public.favorites;
create policy "favorites own remove" on public.favorites for delete to authenticated using (user_id = auth.uid());

-- counts only (never who): one call for all ads on screen
create or replace function public.fav_counts(ids bigint[])
returns table (listing_id bigint, n int)
language sql stable security definer set search_path = public as $$
  select f.listing_id, count(*)::int from public.favorites f where f.listing_id = any(ids[1:500]) group by f.listing_id
$$;
revoke all on function public.fav_counts(bigint[]) from public;
grant execute on function public.fav_counts(bigint[]) to anon, authenticated;
select 'favorites' as ready;
