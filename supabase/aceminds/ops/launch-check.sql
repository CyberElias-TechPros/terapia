-- ============================================================
-- AceMinds — launch check (read-only, ONE result grid)
--
-- How to use: Supabase → SQL Editor → paste this whole file → Run.
-- The SQL Editor shows only the result of the LAST query in a file, so the separate
-- queries in qa-checks.sql and security-audit.sql cannot be read there in one go. This
-- file puts the checks that must pass before launch into a single query.
--
-- Reading the result:
--   OK    nothing found.
--   FIX   must be zero before launch; `details` names the first few.
--   LOOK  a list for a person to read; not a failure in itself.
--
-- The content rules are the same as qa-checks.sql PART 1 (QA-…) and the security rules
-- the same as security-audit.sql (SEC-…). Change a rule there and here together.
-- ============================================================

with
qa1 as (
  -- A live objective question must be markable: 2+ options and at least one marked correct.
  select q.bank_code as d
  from questions q
  left join question_options o on o.question_id = q.id
  where q.status = 'published' and q.type <> 'theory'
  group by q.id, q.bank_code
  having count(o.id) < 2 or count(*) filter (where o.is_correct) < 1
),
qa12 as (
  select q.bank_code as d
  from questions q
  where q.status = 'published' and length(btrim(coalesce(q.stem, ''))) = 0
),
qa7 as (
  select s.code as d
  from topics t
  join subjects s on s.id = t.subject_id
  where not exists (select 1 from exam_subjects es where es.subject_id = s.id)
  group by s.code
),
keyed as (
  select upper(s.code) as subject,
         lower(regexp_replace(btrim(q.stem), '\s+', ' ', 'g')) as stem_key,
         (select coalesce(string_agg(lower(btrim(o.content)), ' | ' order by lower(btrim(o.content))), '')
            from question_options o where o.question_id = q.id) as options_key,
         q.bank_code
  from questions q
  join topics t on t.id = q.topic_id
  join subjects s on s.id = t.subject_id
  where q.status = 'published'
),
qa8 as (
  select subject || ' ' || min(bank_code) as d
  from keyed
  group by subject, stem_key, options_key
  having count(*) > 1
),
qa9 as (
  select code as d from subjects where code <> upper(code)
),
qa10 as (
  select b.code || '/' || t.code as d
  from exam_types t
  join exam_boards b on b.id = t.board_id
  where t.available
    and (
      not exists (select 1 from exam_subjects es where es.exam_type_id = t.id)
      or not exists (select 1 from mock_templates m where m.exam_type_id = t.id and m.active)
    )
),
qa13 as (
  select q.bank_code as d
  from questions q
  where q.status in ('draft', 'review', 'approved')
    and length(btrim(coalesce(q.stem, ''))) > 0
),
qa16 as (
  select q.bank_code as d
  from questions q
  where q.status = 'published'
    and q.explanation ~* '^\s*(noun exam question\s*[—–-]\s*)?answer not recorded\M.{0,40}$'
),
qa17 as (
  select q.bank_code as d
  from questions q
  where q.status = 'published'
    and q.bank_code ~ '^waec-'
    and not exists (select 1 from question_options o where o.question_id = q.id)
    and q.stem ~ '(_{30,}|\m(Observations?|OBSERVATIONS?)\M(\s*:|\s*$|\s+[A-Z(])|\mobservations?\M\s+[A-Z]|\m(Comments|COMMENTS)\M(\s*:|\s*$|\s+[A-Z(])|\m[Tt]he Chief Examiner\M)'
),
guides as (
  select count(*) filter (where length(btrim(coalesce(q.explanation, ''))) > 0) as with_guide,
         count(*) filter (where length(btrim(coalesce(q.explanation, ''))) = 0) as without_guide
  from questions q
  where q.status = 'published' and q.type = 'theory'
),
sec1 as (
  select c.relname::text as d
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
),
sec3 as (
  select c.relname || '.' || p.polname as d
  from pg_policy p
  join pg_class c on c.oid = p.polrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname in ('question_options', 'question_versions', 'question_sources', 'question_reviews',
                      'payment_transactions', 'audit_logs', 'user_roles')
    and p.polcmd in ('r', '*')
    and coalesce(pg_get_expr(p.polqual, p.polrelid), 'true') !~* '(is_admin\(\)|auth\.uid\(\))'
),
sec4 as (
  select c.relname::text as d
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'v'
    and not coalesce((select option_value = 'true' from pg_options_to_table(c.reloptions)
                      where option_name = 'security_invoker'), false)
),
sec5 as (
  select p.proname::text as d
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prosecdef
    and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%')
),
-- Functions a signed-out visitor can call through the API. Three are meant to be public,
-- and question_served_as is a harmless helper the triggers need.
-- Functions that belong to an extension and trigger functions are left out.
anon_fn as (
  select p.proname::text as name, p.prosecdef as owner_rights
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prokind = 'f'
    and p.prorettype <> 'trigger'::regtype
    and has_function_privilege('anon', p.oid, 'execute')
    and p.proname not in ('is_admin', 'published_question_counts', 'published_question_split', 'public_topic_counts', 'question_served_as')
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
),
sec6a as (select name as d from anon_fn where owner_rights),
sec6b as (select name as d from anon_fn where not owner_rights),
sec2 as (
  select c.relname::text as d
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
    and not exists (select 1 from pg_policy p where p.polrelid = c.oid)
),
sec7 as (
  select u.email::text as d
  from user_roles r
  join auth.users u on u.id = r.user_id
  where r.role = 'admin'
),
live as (
  select b.code || ' ' || t.name as d
  from exam_types t
  join exam_boards b on b.id = t.board_id
  where t.available
),
checks (ord, item, kind, found, details) as (
  select 1, 'QA-1 live objective question that cannot be marked', 'must',
         (select count(*) from qa1), (select string_agg(d, ', ') from (select d from qa1 order by d limit 8) x)
  union all
  select 2, 'QA-12 live question with no text', 'must',
         (select count(*) from qa12), (select string_agg(d, ', ') from (select d from qa12 order by d limit 8) x)
  union all
  select 3, 'QA-7 subject that no exam offers', 'must',
         (select count(*) from qa7), (select string_agg(d, ', ') from (select d from qa7 order by d limit 8) x)
  union all
  select 4, 'QA-8 same question live twice in a subject', 'must',
         (select count(*) from qa8), (select string_agg(d, ', ') from (select d from qa8 order by d limit 8) x)
  union all
  select 5, 'QA-9 subject code not in capitals', 'must',
         (select count(*) from qa9), (select string_agg(d, ', ') from (select d from qa9 order by d limit 8) x)
  union all
  select 6, 'QA-10 exam switched on without subjects or a mock paper', 'must',
         (select count(*) from qa10), (select string_agg(d, ', ') from (select d from qa10 order by d limit 8) x)
  union all
  select 7, 'QA-13 usable question that is not live', 'must',
         (select count(*) from qa13), (select string_agg(d, ', ') from (select d from qa13 order by d limit 8) x)
  union all
  select 7.1, 'QA-16 marking guide that only says the answer is not recorded', 'must',
         (select count(*) from qa16), (select string_agg(d, ', ') from (select d from qa16 order by d limit 8) x)
  union all
  select 7.2, 'QA-17 examiner''s report inside the question text', 'must',
         (select count(*) from qa17), (select string_agg(d, ', ') from (select d from qa17 order by d limit 8) x)
  union all
  select 7.3, 'Theory questions live without a marking guide', 'look',
         (select without_guide from guides), (select 'with a guide: ' || with_guide from guides)
  union all
  select 8, 'SEC-1 table without row-level security', 'must',
         (select count(*) from sec1), (select string_agg(d, ', ') from (select d from sec1 order by d limit 20) x)
  union all
  select 9, 'SEC-3 answer keys or payments readable by students', 'must',
         (select count(*) from sec3), (select string_agg(d, ', ') from (select d from sec3 order by d limit 20) x)
  union all
  select 10, 'SEC-4 view that can bypass row-level security', 'must',
         (select count(*) from sec4), (select string_agg(d, ', ') from (select d from sec4 order by d limit 20) x)
  union all
  select 11, 'SEC-5 owner-rights function without a pinned search_path', 'must',
         (select count(*) from sec5), (select string_agg(d, ', ') from (select d from sec5 order by d limit 20) x)
  union all
  select 12, 'SEC-6 owner-rights function a signed-out visitor can call', 'must',
         (select count(*) from sec6a), (select string_agg(d, ', ') from (select d from sec6a order by d limit 40) x)
  union all
  select 13, 'SEC-6 other function a signed-out visitor can call', 'look',
         (select count(*) from sec6b), (select string_agg(d, ', ') from (select d from sec6b order by d limit 40) x)
  union all
  select 14, 'SEC-2 table only the server can read (confirm each is meant)', 'look',
         (select count(*) from sec2), (select string_agg(d, ', ') from (select d from sec2 order by d limit 40) x)
  union all
  select 15, 'SEC-7 admin accounts (recognise every one)', 'look',
         (select count(*) from sec7), (select string_agg(d, ', ') from (select d from sec7 order by d limit 20) x)
  union all
  select 16, 'Exams switched on', 'look',
         (select count(*) from live), (select string_agg(d, ', ') from (select d from live order by d) x)
)
select item,
       found,
       case when found = 0 then 'OK' when kind = 'must' then 'FIX' else 'LOOK' end as verdict,
       coalesce(details, '') as details
from checks
order by ord;
