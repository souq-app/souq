-- 010: let the import-listing function (service_role) write its log.
-- Without these grants every insert/count on import_log failed silently, so the daily limit,
-- duplicate check and failure alerts never worked.
grant select, insert on public.import_log to service_role;
grant usage, select on all sequences in schema public to service_role;
select has_table_privilege('service_role', 'public.import_log', 'insert') as import_log_insert_ok;
