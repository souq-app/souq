-- يقدر المستخدم يشوف بلاغاته ويلغيها (يحذفها) — بلاغاته هو بس
grant select, delete on public.reports to authenticated;
drop policy if exists "reports own read" on public.reports;
create policy "reports own read" on public.reports for select to authenticated using (reporter = auth.uid());
drop policy if exists "reports own delete" on public.reports;
create policy "reports own delete" on public.reports for delete to authenticated using (reporter = auth.uid());
