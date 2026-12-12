-- ============================================================
-- AceMinds — database security audit (read-only)
-- Run before launch and after every migration.
-- ============================================================

-- SEC-1  Every table in `public` must have row-level security ON. Expect 0 rows.
select 'SEC-1 RLS off' as finding, c.relname as table_name
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
order by 1, 2;

-- SEC-2  Tables with RLS on but no policy at all are readable by nobody except the
--        service role. That is correct for server-only tables — confirm each one is meant.
select 'SEC-2 RLS on, no policy (server-only?)' as finding, c.relname as table_name
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
  and not exists (select 1 from pg_policy p where p.polrelid = c.oid)
order by 2;

-- SEC-3  Answer keys and internals must NOT be readable by students. Expect 0 rows:
--        no policy on these tables may apply to `anon`, and any `authenticated` policy
--        must be admin-gated.
select 'SEC-3 sensitive table exposed' as finding, c.relname as table_name, p.polname as policy,
       pg_get_expr(p.polqual, p.polrelid) as using_expression
from pg_policy p
join pg_class c on c.oid = p.polrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('question_options', 'question_versions', 'question_sources', 'question_reviews',
                    'payment_transactions', 'audit_logs', 'user_roles')
  and p.polcmd in ('r', '*')
  and coalesce(pg_get_expr(p.polqual, p.polrelid), 'true') !~* '(is_admin\(\)|auth\.uid\(\))';

-- SEC-4  Views run with the owner's rights unless security_invoker is set, which can
--        bypass RLS. Expect 0 rows.
select 'SEC-4 view without security_invoker' as finding, c.relname as view_name
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'v'
  and not coalesce((select option_value = 'true' from pg_options_to_table(c.reloptions) where option_name = 'security_invoker'), false);

-- SEC-5  SECURITY DEFINER functions must pin search_path. Expect 0 rows.
select 'SEC-5 definer function without search_path' as finding, p.proname as function_name
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
  and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%');

-- SEC-6  Every function a signed-out visitor can call through the API. Each one must be
--        intentionally public. Expected after migration 0006:
--          is_admin                    (used inside row-level-security policies)
--          published_question_counts   (public topic pages)
--        Trigger functions (handle_new_user …) are excluded: Postgres refuses to run them
--        outside a trigger.
--        Anything else — especially leftover import helpers such as aloc_tick, aloc_resume,
--        smartest_tick or syllabus_tick — must be locked down:
--          revoke execute on function public.<name>(<argument types>) from anon, authenticated, public;
select 'SEC-6 function callable by anon' as finding,
       p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       case when p.prosecdef then 'runs with owner rights' else 'runs with caller rights' end as runs_as
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prokind = 'f'
  and p.prorettype <> 'trigger'::regtype
  and has_function_privilege('anon', p.oid, 'execute')
order by 2;

-- SEC-7  Who is an admin? Expect only accounts you recognise.
select 'SEC-7 admin account' as finding, u.email, r.granted_at
from user_roles r
join auth.users u on u.id = r.user_id
where r.role = 'admin'
order by r.granted_at;

-- SEC-8  Scheduled jobs (content pullers must be unscheduled before launch). Expect 0 rows.
--        Skip this query if the pg_cron extension is not installed.
-- select 'SEC-8 cron job' as finding, jobname, schedule, active from cron.job;
