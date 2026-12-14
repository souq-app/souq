-- 008: security hardening from the Supabase Security Advisor.
-- 1) every public function gets a fixed search_path (prevents search-path hijacking)
-- 2) SECURITY DEFINER functions can't be called by visitors who aren't signed in, and trigger-only
--    functions can't be called as an API at all. Triggers still fire normally (Postgres doesn't check
--    EXECUTE when a trigger runs). is_admin() stays callable: the read policies use it for everyone.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig, p.proname, p.prosecdef, p.proconfig, t.typname as ret
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_type t on t.oid = p.prorettype
    where n.nspname = 'public'
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    if f.proconfig is null or not exists (select 1 from unnest(f.proconfig) c where c like 'search_path=%') then
      execute format('alter function %s set search_path = public', f.sig);
    end if;
    if f.prosecdef and f.proname <> 'is_admin' then
      execute format('revoke execute on function %s from public, anon', f.sig);
      if f.ret = 'trigger' then
        execute format('revoke execute on function %s from authenticated', f.sig);
      end if;
    end if;
  end loop;
end $$;

-- the app's own calls stay open to signed-in users
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.admin_queue() to authenticated;
grant execute on function public.admin_resolve(text, text, text) to authenticated;
do $$ begin
  execute 'grant execute on function public.delete_my_account() to authenticated';
exception when undefined_function then null; end $$;

select 'ok' as hardening;
