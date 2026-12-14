-- ============================================================
-- AceMinds — lock the tools left over from importing the question bank (14 December 2026)
--
-- How to use: Supabase → SQL Editor → paste this whole file → Run. Safe to run again.
--
-- ops/launch-check.sql found, on the live project:
--   * four import tables with row-level security off (aloc_debug, pdf_imported,
--     pdf_stage_queue, pdf_texts): anyone holding the site's public key could read them,
--     and with Supabase's default grants also change them;
--   * import functions that a signed-out visitor could call through the API, one of them
--     (pdf_stage_tick) running with the owner's rights.
-- None of these is used by the app. This file:
--   1. switches row-level security on for every table in `public` that has it off. With no
--      policy, only the server (service role) and the SQL Editor can reach such a table;
--   2. takes the right to call the import functions away from visitors and students, and
--      pins the search_path of those that run with the owner's rights.
-- The functions and tables themselves are kept, so an import can still be run from the
-- SQL Editor. The last query only reads: it shows what is left open and any scheduled job.
-- ============================================================

do $do$
declare
  r record;
begin
  for r in
    select c.oid::regclass as tbl
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  loop
    execute format('alter table %s enable row level security', r.tbl);
  end loop;

  for r in
    select p.oid::regprocedure as fn,
           p.prosecdef
             and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%') as unpinned
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind in ('f', 'p')
      and (p.proname ~ '^(pdf_|aloc_|waec_|smartest_|syllabus_|import_)' or p.proname = 'try_re')
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('revoke all on routine %s from public, anon, authenticated', r.fn);
    if r.unpinned then
      execute format('alter routine %s set search_path = public, extensions', r.fn);
    end if;
  end loop;
end
$do$;

create or replace function pg_temp.scheduled_jobs()
returns text
language plpgsql
as $$
declare
  jobs text;
begin
  if to_regclass('cron.job') is null then
    return 'none (pg_cron is not installed)';
  end if;
  execute $q$
    select coalesce(string_agg(coalesce(jobname, jobid::text) || ' [' || schedule
             || case when active then '' else ', switched off' end || ']: ' || left(command, 60), ' ; '), 'none')
    from cron.job
  $q$ into jobs;
  return jobs;
end;
$$;

-- ---------- result (read-only) ----------
select item, found, details
from (
  select 1 as ord, 'Tables with row-level security off (must be 0)' as item,
         count(*) as found, coalesce(string_agg(c.relname, ', ' order by c.relname), '') as details
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  union all
  select 2, 'Import functions a visitor or a student can still call (must be 0)',
         count(*), coalesce(string_agg(p.proname, ', ' order by p.proname), '')
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and (p.proname ~ '^(pdf_|aloc_|waec_|smartest_|syllabus_|import_)' or p.proname = 'try_re')
    and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))
  union all
  select 3, 'Owner-rights functions without a pinned search_path (must be 0)',
         count(*), coalesce(string_agg(p.proname, ', ' order by p.proname), '')
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prosecdef
    and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%')
  union all
  select 4, 'Scheduled jobs (an import job must not be running after launch)', null, pg_temp.scheduled_jobs()
) x
order by ord;
