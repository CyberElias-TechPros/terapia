-- ============================================================
-- AceMinds — GO LIVE: the whole question bank, every exam, in one run
--
-- GENERATED FILE — do not edit. Edit the parts and run: node tools/build-go-live.mjs
--
-- How to use: Supabase → SQL Editor → paste this whole file → Run.
-- It is safe to run again; a second run changes nothing.
--
-- It runs, in this order:
--   1. migrations/0006_multi_exam_catalogue.sql
--   2. migrations/0007_whole_bank_in_use.sql
--   3. migrations/0008_server_side_picking.sql
--   4. migrations/0009_answer_key_tools.sql
--   5. migrations/0010_schema_catch_up.sql
--   6. migrations/0011_question_pictures.sql
--   7. migrations/0012_public_topic_counts.sql
--   8. ops/bank-repair.sql
--   9. ops/publish-all.sql
--
-- When it finishes, the result grid shows what is live and how each kind of question is
-- served. Deploy the two edge functions in the same sitting
-- (docs/10-aceminds-operations-runbook.md §1), then run ops/launch-check.sql.
-- ============================================================


-- >>>>>>>>>>>>>>>>>>>>  migrations/0006_multi_exam_catalogue.sql  >>>>>>>>>>>>>>>>>>>>

-- ============================================================
-- AceMinds 0006 — multi-exam catalogue, public counts, UTME mock blueprint
--
-- What this does (all idempotent — safe to run more than once):
--   1. Adds the "UNI" board and the Post-UTME exam type (switched OFF).
--   2. Aligns the subject catalogue with the web app (apps/aceminds-web/src/lib/store.ts):
--      names, the Post-UTME subject code (postutme → PUTME) and any missing subjects.
--   3. Links every exam to the subjects it offers (exam_subjects).
--   4. Adds published_question_counts() so the app can label empty subjects "soon"
--      without exposing drafts.
--   5. Replaces the 15-question demo mock with a real UTME blueprint
--      (Use of English 60 + 3 subjects × 40 = 180 questions, 2 hours).
--   6. Stops signed-out visitors calling has_active_subscription().
--   7. Keeps payment records (unlinked from the person) when an account is deleted.
--
-- What this deliberately does NOT do:
--   - It does not switch on WAEC, NECO or Post-UTME. Do that with
--     ops/exam-availability.sql once each exam has enough published questions.
--   - It does not publish any question. See ops/publish-all.sql.
--
-- Run order: this migration FIRST, then deploy the `cbt` and `paystack` edge functions.
-- (The functions read profiles.subjects / mock_templates.config written by this schema.)
-- ============================================================
begin;

-- ---------- 1. boards + exam types ----------
insert into exam_boards (code, name)
values ('UNI', 'University screening (Post-UTME)')
on conflict (code) do nothing;

insert into exam_types (board_id, code, name, available)
select b.id, 'PUTME', 'Post-UTME', false
from exam_boards b
where b.code = 'UNI'
  and not exists (select 1 from exam_types t where t.board_id = b.id and t.code = 'PUTME');

-- ---------- 2. subject catalogue ----------
-- The Post-UTME paper was imported with a lower-case code; every other code is upper-case
-- and the edge function upper-cases what the client sends, so normalise it.
update subjects
set code = 'PUTME'
where code = 'postutme'
  and not exists (select 1 from subjects where code = 'PUTME');

insert into subjects (code, name) values
  ('ENG', 'Use of English'),
  ('MTH', 'Mathematics'),
  ('PHY', 'Physics'),
  ('CHM', 'Chemistry'),
  ('BIO', 'Biology'),
  ('ECO', 'Economics'),
  ('GOV', 'Government'),
  ('LIT', 'Literature-in-English'),
  ('ACC', 'Principles of Accounts'),
  ('AGR', 'Agricultural Science'),
  ('ARA', 'Arabic'),
  ('ART', 'Fine Art'),
  ('CIV', 'Civic Education'),
  ('COM', 'Commerce'),
  ('CRK', 'Christian Religious Studies'),
  ('CST', 'Computer Studies'),
  ('FRE', 'French'),
  ('GEO', 'Geography'),
  ('HAU', 'Hausa'),
  ('HEC', 'Home Economics'),
  ('HIS', 'History'),
  ('IGB', 'Igbo'),
  ('INS', 'Insurance'),
  ('ISL', 'Islamic Studies'),
  ('MUS', 'Music'),
  ('PHE', 'Physical & Health Education'),
  ('YOR', 'Yoruba'),
  ('PUTME', 'Post-UTME General Paper')
on conflict (code) do update set name = excluded.name;

-- ---------- 3. exam ↔ subject links ----------
-- UTME: the 25 subjects JAMB examines (no Civic Education, no Insurance).
insert into exam_subjects (exam_type_id, subject_id)
select t.id, s.id
from exam_types t
join exam_boards b on b.id = t.board_id
join subjects s on s.code in (
  'ENG','MTH','PHY','CHM','BIO','ECO','GOV','LIT','ACC','AGR','ARA','ART','COM','CRK','CST',
  'FRE','GEO','HAU','HEC','HIS','IGB','ISL','MUS','PHE','YOR'
)
where b.code = 'JAMB' and t.code = 'UTME'
on conflict do nothing;

-- SSCE (WAEC and NECO): everything above plus Civic Education and Insurance.
insert into exam_subjects (exam_type_id, subject_id)
select t.id, s.id
from exam_types t
join exam_boards b on b.id = t.board_id
join subjects s on s.code in (
  'ENG','MTH','PHY','CHM','BIO','ECO','GOV','LIT','ACC','AGR','ARA','ART','CIV','COM','CRK','CST',
  'FRE','GEO','HAU','HEC','HIS','IGB','INS','ISL','MUS','PHE','YOR'
)
where b.code in ('WAEC', 'NECO') and t.code = 'SSCE'
on conflict do nothing;

-- Post-UTME: the general screening paper plus the UTME subjects.
insert into exam_subjects (exam_type_id, subject_id)
select t.id, s.id
from exam_types t
join exam_boards b on b.id = t.board_id
join subjects s on s.code in (
  'PUTME','ENG','MTH','PHY','CHM','BIO','ECO','GOV','LIT','ACC','AGR','ARA','ART','COM','CRK','CST',
  'FRE','GEO','HAU','HEC','HIS','IGB','ISL','MUS','PHE','YOR'
)
where b.code = 'UNI' and t.code = 'PUTME'
on conflict do nothing;

-- ---------- 4. public published-question counts ----------
-- Anonymous visitors cannot read `questions` (RLS). This exposes only an aggregate:
-- how many PUBLISHED questions each subject has. Drafts are never counted or revealed.
create or replace function public.published_question_counts()
returns table (subject_code text, question_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select upper(s.code) as subject_code, count(*)::bigint as question_count
  from questions q
  join topics t on t.id = q.topic_id
  join subjects s on s.id = t.subject_id
  where q.status = 'published'
  group by upper(s.code)
$$;

revoke all on function public.published_question_counts() from public;
grant execute on function public.published_question_counts() to anon, authenticated, service_role;

-- ---------- 5. UTME mock blueprint ----------
-- Real paper: Use of English 60 + three other subjects × 40 = 180 questions in 2 hours.
-- `mode: profile_subjects` tells the cbt function to build the papers from the learner's
-- own four subjects. When a subject has fewer published questions than its paper needs,
-- the mock is shorter and the timer is scaled to keep the same pace.
insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select
  'd1000000-0000-4000-8000-000000000002',
  t.id,
  'UTME Full Mock',
  7200,
  180,
  '{"mode":"profile_subjects","first":["ENG"],"per_subject":{"ENG":60},"per_subject_default":40,"max_subjects":4,"feedback":"after_submit"}'::jsonb,
  true
from exam_types t
join exam_boards b on b.id = t.board_id
where b.code = 'JAMB' and t.code = 'UTME'
on conflict (id) do update
  set title = excluded.title,
      duration_seconds = excluded.duration_seconds,
      question_count = excluded.question_count,
      config = excluded.config;

-- Retire the 15-question demo template (kept, not deleted: old sessions reference it).
update mock_templates
set active = false
where id = 'd1000000-0000-4000-8000-000000000001'
  and exists (select 1 from mock_templates where id = 'd1000000-0000-4000-8000-000000000002' and active);

-- ---------- 6. tighten function privileges ----------
-- Supabase grants EXECUTE on new public functions to `anon` by default. Signed-out visitors
-- have no business asking whether a given account has a subscription.
revoke execute on function public.has_active_subscription(uuid) from anon, public;
grant execute on function public.has_active_subscription(uuid) to authenticated, service_role;

-- ---------- 7. keep payment records when an account is deleted ----------
-- The Privacy Policy says payment records are kept (about six years) for financial-records
-- rules even after an account is deleted. The original foreign key deleted them with the
-- user. Now the row stays and only its link to the person is removed.
alter table payment_transactions alter column user_id drop not null;
alter table payment_transactions drop constraint if exists payment_transactions_user_id_fkey;
alter table payment_transactions
  add constraint payment_transactions_user_id_fkey
  foreign key (user_id) references auth.users (id) on delete set null;

commit;

-- ---------- verify ----------
-- select b.code as board, t.code as exam, t.available, count(es.subject_id) as subjects
-- from exam_types t join exam_boards b on b.id = t.board_id
-- left join exam_subjects es on es.exam_type_id = t.id
-- group by 1, 2, 3 order by 1;
--   expected: JAMB/UTME 25 · NECO/SSCE 27 · UNI/PUTME 26 · WAEC/SSCE 27
-- select * from published_question_counts() order by 2 desc;
-- select title, active, question_count, duration_seconds from mock_templates order by created_at;

-- <<<<<<<<<<<<<<<<<<<<  migrations/0006_multi_exam_catalogue.sql  <<<<<<<<<<<<<<<<<<<<

-- >>>>>>>>>>>>>>>>>>>>  migrations/0007_whole_bank_in_use.sql  >>>>>>>>>>>>>>>>>>>>

-- ============================================================
-- AceMinds 0007 — the whole bank in use
--
-- Owner decision, 13 December 2026: nothing in the question bank is to be wasted, and every
-- exam is switched on. This migration adds what the app needs for that. It is idempotent —
-- safe to run more than once — and must run AFTER 0006.
--
--   1. A fifth exam, "University courses" (GST and NOUN course papers), so the university
--      material that no secondary-school exam offers has a home.
--   2. Theory practice: questions that cannot be machine-marked (essay questions, and
--      objective questions whose answer key is not on file) are served self-marked.
--      `questions.type` now says how a question is served, and triggers keep it true:
--        mcq    — 2+ options and at least one marked correct → practice and mock exams
--        theory — everything else                           → theory practice
--   3. Mock papers for WAEC, NECO, Post-UTME and University courses.
--   4. Every exam switched ON.
--   5. At most one running mock per learner (two fast taps used to open two).
--   6. Admin tools: bank summary, fix queues, one-step answer key, atomic question save
--      with a version snapshot.
--
-- It publishes nothing and moves no question. Run ops/bank-repair.sql and then
-- ops/publish-all.sql for that (or ops/go-live.sql, which is all of it in one file).
-- ============================================================
begin;

-- ---------- 1. University courses ----------
insert into exam_boards (code, name)
values ('UNI', 'University screening (Post-UTME)')
on conflict (code) do nothing;

update exam_boards set name = 'Universities (Post-UTME and course papers)' where code = 'UNI';

insert into exam_types (board_id, code, name, available)
select b.id, 'UGRAD', 'University courses', true
from exam_boards b
where b.code = 'UNI'
  and not exists (select 1 from exam_types t where t.board_id = b.id and t.code = 'UGRAD');

insert into subjects (code, name) values
  ('GST', 'General Studies (GST)'),
  ('UNC', 'University Course Papers')
on conflict (code) do update set name = excluded.name;

insert into exam_subjects (exam_type_id, subject_id)
select t.id, s.id
from exam_types t
join exam_boards b on b.id = t.board_id
join subjects s on s.code in ('GST', 'UNC')
where b.code = 'UNI' and t.code = 'UGRAD'
on conflict do nothing;

-- ---------- 2. Theory practice ----------
create table if not exists theory_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references questions (id) on delete cascade,
  subject_id uuid references subjects (id) on delete set null,
  topic_id uuid references topics (id) on delete set null,
  -- The learner marks their own answer against the guide.
  rating text check (rating in ('got_it', 'partly', 'missed')),
  revealed_at timestamptz not null default now(),
  rated_at timestamptz
);

create index if not exists theory_attempts_user_time_idx on theory_attempts (user_id, revealed_at desc);
create index if not exists theory_attempts_user_question_idx on theory_attempts (user_id, question_id);

alter table theory_attempts enable row level security;

-- Learners read their own history; writes happen only in the cbt function (service role).
drop policy if exists theory_attempts_select_own on theory_attempts;
create policy theory_attempts_select_own on theory_attempts
  for select to authenticated
  using (user_id = auth.uid() or is_admin());

create index if not exists questions_status_type_idx on questions (status, type);

-- The import loaders (supabase/aceminds/imports) write these two; make sure they exist
-- wherever this schema is built from the migrations alone.
alter table question_sources add column if not exists url text;
alter table question_sources add column if not exists imported_at timestamptz default now();

-- Free plan: 10 theory questions a day. Paid plans: no limit.
update plans
set entitlements = entitlements || '{"theory_daily_limit": 10}'::jsonb
where code = 'free' and not (entitlements ? 'theory_daily_limit');

update plans
set entitlements = entitlements || '{"theory_daily_limit": null}'::jsonb
where code <> 'free' and not (entitlements ? 'theory_daily_limit');

-- How a question is served follows from its options, whoever wrote them (import, Admin
-- screen, SQL editor). 'multiple-response' is left alone.
create or replace function public.question_served_as(p_question uuid)
returns question_type
language sql
stable
set search_path = public
as $$
  select case
    when count(*) >= 2 and count(*) filter (where o.is_correct) >= 1 then 'mcq'::question_type
    else 'theory'::question_type
  end
  from question_options o
  where o.question_id = p_question
$$;

create or replace function public.questions_keep_type()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status = 'published' and old.status is distinct from 'published' then
    if length(btrim(coalesce(new.stem, ''))) = 0 then
      raise exception 'A question needs its text before it can be published.'
        using errcode = 'check_violation';
    end if;
    if new.type in ('mcq', 'theory') then
      new.type := question_served_as(new.id);
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists questions_keep_type on questions;
create trigger questions_keep_type
  before update of status on questions
  for each row execute function questions_keep_type();

create or replace function public.question_options_keep_type()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  qid uuid := coalesce(new.question_id, old.question_id);
  served question_type;
begin
  served := question_served_as(qid);
  update questions
  set type = served
  where id = qid and type in ('mcq', 'theory') and type <> served;
  return null;
end;
$$;

drop trigger if exists question_options_keep_type on question_options;
create trigger question_options_keep_type
  after insert or delete or update of is_correct, question_id on question_options
  for each row execute function question_options_keep_type();

-- Public counts. published_question_counts() (0006) keeps counting every live question;
-- this one splits them so the app can offer theory practice only where there is some.
create or replace function public.published_question_split()
returns table (subject_code text, objective_count bigint, theory_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select upper(s.code) as subject_code,
         count(*) filter (where q.type <> 'theory')::bigint as objective_count,
         count(*) filter (where q.type = 'theory')::bigint as theory_count
  from questions q
  join topics t on t.id = q.topic_id
  join subjects s on s.id = t.subject_id
  where q.status = 'published'
  group by upper(s.code)
$$;

revoke all on function public.published_question_split() from public;
grant execute on function public.published_question_split() to anon, authenticated, service_role;

-- ---------- 3. Mock papers ----------
-- Modes the cbt function understands (functions/cbt/index.ts):
--   profile_subjects — one sitting made of the learner's own subjects (UTME, Post-UTME)
--   single_subject   — the learner picks ONE of their subjects per sitting (SSCE papers
--                      are sat one subject at a time)
-- `seconds_per_question` sets the clock from the number of questions actually served.
-- Counts and timings follow the usual objective papers; a school or a year can differ, and
-- the app says so. Change the numbers here — no deploy needed.

-- UTME (unchanged from 0006, restated so this file is complete on its own).
insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select 'd1000000-0000-4000-8000-000000000002', t.id, 'UTME Full Mock', 7200, 180,
       '{"mode":"profile_subjects","first":["ENG"],"per_subject":{"ENG":60},"per_subject_default":40,"max_subjects":4,"feedback":"after_submit"}'::jsonb,
       true
from exam_types t join exam_boards b on b.id = t.board_id
where b.code = 'JAMB' and t.code = 'UTME'
on conflict (id) do nothing;

insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select 'd1000000-0000-4000-8000-000000000003', t.id, 'WAEC Objective Paper', 3600, 50,
       '{"mode":"single_subject","per_subject":{"ENG":80},"per_subject_default":50,"minutes":{"MTH":90,"PHY":75},"minutes_default":60,"feedback":"after_submit"}'::jsonb,
       true
from exam_types t join exam_boards b on b.id = t.board_id
where b.code = 'WAEC' and t.code = 'SSCE'
on conflict (id) do update
  set title = excluded.title, duration_seconds = excluded.duration_seconds,
      question_count = excluded.question_count, config = excluded.config;

insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select 'd1000000-0000-4000-8000-000000000004', t.id, 'NECO Objective Paper', 3600, 60,
       '{"mode":"single_subject","per_subject":{"ENG":80},"per_subject_default":60,"minutes":{"MTH":90},"minutes_default":60,"feedback":"after_submit"}'::jsonb,
       true
from exam_types t join exam_boards b on b.id = t.board_id
where b.code = 'NECO' and t.code = 'SSCE'
on conflict (id) do update
  set title = excluded.title, duration_seconds = excluded.duration_seconds,
      question_count = excluded.question_count, config = excluded.config;

insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select 'd1000000-0000-4000-8000-000000000005', t.id, 'Post-UTME Screening Mock', 3600, 100,
       '{"mode":"profile_subjects","first":["PUTME","ENG","MTH"],"per_subject_default":20,"max_subjects":5,"seconds_per_question":36,"feedback":"after_submit"}'::jsonb,
       true
from exam_types t join exam_boards b on b.id = t.board_id
where b.code = 'UNI' and t.code = 'PUTME'
on conflict (id) do update
  set title = excluded.title, duration_seconds = excluded.duration_seconds,
      question_count = excluded.question_count, config = excluded.config;

insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select 'd1000000-0000-4000-8000-000000000006', t.id, 'University Course Test', 2700, 50,
       '{"mode":"single_subject","per_subject_default":50,"minutes_default":45,"feedback":"after_submit"}'::jsonb,
       true
from exam_types t join exam_boards b on b.id = t.board_id
where b.code = 'UNI' and t.code = 'UGRAD'
on conflict (id) do update
  set title = excluded.title, duration_seconds = excluded.duration_seconds,
      question_count = excluded.question_count, config = excluded.config;

-- ---------- 4. Every exam on ----------
update exam_types set available = true where not available;

-- ---------- 5. One running mock per learner ----------
-- Keep the newest running mock for anyone who has several, close the rest, then let the
-- database refuse a second one. (The cbt function resumes the running mock instead.)
with ranked as (
  select id, row_number() over (partition by user_id order by started_at desc, id) as rn
  from exam_sessions
  where status = 'in_progress' and mode = 'mock'
)
update exam_sessions s
set status = 'auto_submitted', submitted_at = now()
from ranked r
where s.id = r.id and r.rn > 1;

create unique index if not exists exam_sessions_one_running_mock
  on exam_sessions (user_id)
  where status = 'in_progress' and mode = 'mock';

-- ---------- 6. Admin tools ----------
-- All four check is_admin() themselves and run as the owner, so they work the same from
-- the Admin screen whatever the table policies are.

create or replace function public.admin_bank_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;

  with q as (
    select q.id, q.status, q.type,
           length(btrim(coalesce(q.stem, ''))) = 0 as no_text,
           length(btrim(coalesce(q.explanation, ''))) = 0 as no_explanation,
           (select count(*) from question_options o where o.question_id = q.id) as options,
           (select count(*) from question_options o where o.question_id = q.id and o.is_correct) as correct
    from questions q
  )
  select jsonb_build_object(
    'total',            count(*),
    'live',             count(*) filter (where status = 'published'),
    'live_objective',   count(*) filter (where status = 'published' and type <> 'theory'),
    'live_theory',      count(*) filter (where status = 'published' and type = 'theory'),
    'not_live',         count(*) filter (where status in ('draft', 'review', 'approved')),
    'archived',         count(*) filter (where status = 'archived'),
    -- fix queues (archived questions are not counted)
    'needs_key',        count(*) filter (where status <> 'archived' and options >= 2 and correct = 0),
    'no_guide',         count(*) filter (where status <> 'archived' and options < 2 and no_explanation and not no_text),
    'no_explanation',   count(*) filter (where status <> 'archived' and options >= 2 and correct >= 1 and no_explanation),
    'no_text',          count(*) filter (where status <> 'archived' and no_text)
  )
  into result
  from q;

  return result;
end;
$$;

-- (Dropped first: migration 0009 adds columns to what this returns, and Postgres will not
-- replace a function with one that returns something different.)
drop function if exists public.admin_question_queue(text, text, int, int);
create function public.admin_question_queue(
  p_kind text,
  p_subject text default null,
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  id uuid,
  bank_code text,
  subject_code text,
  topic_name text,
  status content_status,
  stem text,
  explanation text,
  options jsonb,
  total bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_kind not in ('needs_key', 'no_guide', 'no_explanation', 'no_text') then
    raise exception 'Unknown queue: %', p_kind using errcode = 'invalid_parameter_value';
  end if;

  return query
  with q as (
    select q.id, q.bank_code, upper(s.code) as subject_code, t.name as topic_name, q.status,
           q.stem, q.explanation, q.created_at,
           length(btrim(coalesce(q.stem, ''))) = 0 as no_text,
           length(btrim(coalesce(q.explanation, ''))) = 0 as no_explanation,
           (select count(*) from question_options o where o.question_id = q.id) as n_options,
           (select count(*) from question_options o where o.question_id = q.id and o.is_correct) as n_correct
    from questions q
    join topics t on t.id = q.topic_id
    join subjects s on s.id = t.subject_id
    where q.status <> 'archived'
      and (p_subject is null or p_subject = '' or upper(s.code) = upper(p_subject))
  ),
  picked as (
    select * from q
    where case p_kind
      when 'needs_key'      then n_options >= 2 and n_correct = 0
      when 'no_guide'       then n_options < 2 and no_explanation and not no_text
      when 'no_explanation' then n_options >= 2 and n_correct >= 1 and no_explanation
      when 'no_text'        then no_text
    end
  )
  select p.id, p.bank_code, p.subject_code, p.topic_name, p.status, p.stem, p.explanation,
         coalesce((
           select jsonb_agg(jsonb_build_object(
                    'id', o.id, 'label', o.label, 'content', o.content, 'is_correct', o.is_correct
                  ) order by o.position, o.label)
           from question_options o where o.question_id = p.id
         ), '[]'::jsonb) as options,
         count(*) over () as total
  from picked p
  order by p.subject_code, p.created_at, p.id
  limit greatest(1, least(coalesce(p_limit, 20), 100))
  offset greatest(0, coalesce(p_offset, 0));
end;
$$;

-- Save a question in one transaction: text, explanation, options, the answer key, and a
-- snapshot of the new version. Pass p_correct_label = null for a theory question.
create or replace function public.admin_save_question(
  p_question uuid,
  p_stem text,
  p_explanation text,
  p_options jsonb default '[]'::jsonb,   -- [{ "id": uuid, "content": text }]
  p_correct_label text default null,
  p_publish boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stem text := btrim(coalesce(p_stem, ''));
  v_version int;
  v_type question_type;
  v_status content_status;
  opt jsonb;
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  if length(v_stem) < 5 then
    raise exception 'The question text is too short.' using errcode = 'check_violation';
  end if;
  perform 1 from questions where id = p_question for update;
  if not found then
    raise exception 'Question not found' using errcode = 'no_data_found';
  end if;

  for opt in select value from jsonb_array_elements(coalesce(p_options, '[]'::jsonb)) loop
    if length(btrim(coalesce(opt ->> 'content', ''))) = 0 then
      raise exception 'Every option needs text.' using errcode = 'check_violation';
    end if;
    update question_options
    set content = btrim(opt ->> 'content')
    where id = (opt ->> 'id')::uuid and question_id = p_question;
  end loop;

  if p_correct_label is not null and btrim(p_correct_label) <> '' then
    if not exists (
      select 1 from question_options where question_id = p_question and label = btrim(p_correct_label)
    ) then
      raise exception 'There is no option % on this question.', p_correct_label using errcode = 'check_violation';
    end if;
    -- Mark the new answer before clearing the others: the question is never left unkeyed.
    update question_options set is_correct = true
    where question_id = p_question and label = btrim(p_correct_label) and not is_correct;
    update question_options set is_correct = false
    where question_id = p_question and label <> btrim(p_correct_label) and is_correct;
  end if;

  update questions
  set stem = v_stem,
      explanation = btrim(coalesce(p_explanation, '')),
      version = version + 1,
      status = case when p_publish then 'published'::content_status else status end
  where id = p_question
  returning version, status into v_version, v_status;

  -- The triggers retype on option or status changes; this covers a save that changed neither.
  update questions
  set type = question_served_as(id)
  where id = p_question and type in ('mcq', 'theory') and type <> question_served_as(id);
  select type into v_type from questions where id = p_question;

  insert into question_versions (question_id, version, snapshot, created_by)
  select q.id, q.version,
         jsonb_build_object(
           'stem', q.stem,
           'explanation', q.explanation,
           'type', q.type,
           'status', q.status,
           'options', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'label', o.label, 'content', o.content, 'is_correct', o.is_correct
                    ) order by o.position, o.label)
             from question_options o where o.question_id = q.id
           ), '[]'::jsonb)
         ),
         auth.uid()
  from questions q
  where q.id = p_question
  on conflict (question_id, version) do update set snapshot = excluded.snapshot, created_by = excluded.created_by;

  insert into audit_logs (actor_id, action, entity, entity_id, metadata)
  values (auth.uid(), 'question.save', 'question', p_question::text,
          jsonb_build_object('version', v_version, 'type', v_type, 'status', v_status));

  return jsonb_build_object('id', p_question, 'version', v_version, 'type', v_type, 'status', v_status);
end;
$$;

-- One step for the "needs an answer" queue: mark the answer and put the question live as
-- an objective question.
create or replace function public.admin_set_answer_key(p_question uuid, p_label text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  q record;
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  select id, stem, explanation into q from questions where id = p_question;
  if not found then
    raise exception 'Question not found' using errcode = 'no_data_found';
  end if;
  return admin_save_question(p_question, q.stem, q.explanation, '[]'::jsonb, p_label, true);
end;
$$;

revoke all on function public.admin_bank_summary() from public, anon;
revoke all on function public.admin_question_queue(text, text, int, int) from public, anon;
revoke all on function public.admin_save_question(uuid, text, text, jsonb, text, boolean) from public, anon;
revoke all on function public.admin_set_answer_key(uuid, text) from public, anon;
grant execute on function public.admin_bank_summary() to authenticated, service_role;
grant execute on function public.admin_question_queue(text, text, int, int) to authenticated, service_role;
grant execute on function public.admin_save_question(uuid, text, text, jsonb, text, boolean) to authenticated, service_role;
grant execute on function public.admin_set_answer_key(uuid, text) to authenticated, service_role;

commit;

-- ---------- verify ----------
-- select b.code as board, t.code as exam, t.available,
--        (select count(*) from exam_subjects es where es.exam_type_id = t.id) as subjects,
--        (select count(*) from mock_templates m where m.exam_type_id = t.id and m.active) as mock_papers
-- from exam_types t join exam_boards b on b.id = t.board_id order by 1, 2;
--   expected: every exam available = true with 1 mock paper;
--             JAMB/UTME 25 · NECO/SSCE 27 · UNI/PUTME 26 · UNI/UGRAD 2 · WAEC/SSCE 27 subjects

-- <<<<<<<<<<<<<<<<<<<<  migrations/0007_whole_bank_in_use.sql  <<<<<<<<<<<<<<<<<<<<

-- >>>>>>>>>>>>>>>>>>>>  migrations/0008_server_side_picking.sql  >>>>>>>>>>>>>>>>>>>>

-- ============================================================
-- AceMinds 0008 — pick questions inside the database
--
-- Until now the `cbt` function read the id of EVERY live question in a subject and
-- sampled them in memory — fine for 200 questions, slow for the 15,000+ now live.
-- These two functions do the sampling and the counting in the database and return only
-- what is needed. `cbt` uses them when they exist and falls back to the old way when
-- they do not, so the function and this migration can go out in either order.
--
-- Safe to run again.
-- ============================================================

-- Random live question ids of one kind (objective or theory), for a subject and/or topic.
create or replace function public.pick_question_ids(
  p_subject uuid default null,
  p_topic uuid default null,
  p_theory boolean default false,
  p_limit int default 10,
  p_exclude uuid[] default '{}'
)
returns table (id uuid)
language sql
volatile
security definer
set search_path = public
as $$
  select q.id
  from questions q
  join topics t on t.id = q.topic_id
  where q.status = 'published'
    and (q.type = 'theory') = coalesce(p_theory, false)
    and (p_topic is null or q.topic_id = p_topic)
    and (p_subject is null or t.subject_id = p_subject)
    and not (q.id = any (coalesce(p_exclude, '{}'::uuid[])))
  order by random()
  limit greatest(0, least(coalesce(p_limit, 10), 500));
$$;

-- Live questions per topic of one subject, split by kind.
create or replace function public.topic_question_counts(p_subject uuid)
returns table (topic_id uuid, objective_count bigint, theory_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select q.topic_id,
         count(*) filter (where q.type <> 'theory') as objective_count,
         count(*) filter (where q.type = 'theory') as theory_count
  from questions q
  join topics t on t.id = q.topic_id
  where q.status = 'published' and t.subject_id = p_subject
  group by q.topic_id;
$$;

-- Server-side only: students never call these directly.
revoke all on function public.pick_question_ids(uuid, uuid, boolean, int, uuid[]) from public, anon, authenticated;
revoke all on function public.topic_question_counts(uuid) from public, anon, authenticated;
grant execute on function public.pick_question_ids(uuid, uuid, boolean, int, uuid[]) to service_role;
grant execute on function public.topic_question_counts(uuid) to service_role;

-- Picking by subject goes topic by topic (topics are already indexed by subject through
-- their unique (subject_id, name)); this makes the second hop cover the status filter.
create index if not exists questions_topic_status_idx on questions (topic_id, status);

-- <<<<<<<<<<<<<<<<<<<<  migrations/0008_server_side_picking.sql  <<<<<<<<<<<<<<<<<<<<

-- >>>>>>>>>>>>>>>>>>>>  migrations/0009_answer_key_tools.sql  >>>>>>>>>>>>>>>>>>>>

-- ============================================================
-- AceMinds 0009 — tools for giving questions their answers
--
-- After the bank repair, some objective questions still have no answer on file, and some
-- questions have no options at all. Nobody can know those answers from the data alone, so
-- they are served as self-marked theory until a person supplies the answer. This
-- migration makes supplying it fast:
--
--   question_key_hint        a SUGGESTED answer with its reason — never applied by itself
--   admin_question_queue     now carries that suggestion for the "needs an answer" list
--   admin_set_answer_keys    set many answers in one go (from a spreadsheet)
--   admin_set_options        give a question its options (and answer) when it has none
--
-- Safe to run again.
-- ============================================================

begin;

-- A suggestion for the answer of a question that has options but no key. Two sources:
--   1. the same question text elsewhere in the bank, already marked, whose correct option
--      reads the same as one option here (and every such copy agrees);
--   2. notes on file that mention exactly one of the options.
-- It is only ever shown to an admin, who confirms or ignores it.
create or replace function public.question_key_hint(p_question uuid)
returns table (label text, reason text)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select q.id,
           btrim(q.stem) as stem,
           ' ' || btrim(regexp_replace(lower(coalesce(q.explanation, '')), '[^a-z0-9]+', ' ', 'g')) || ' ' as notes
    from questions q
    where q.id = p_question
  ),
  opts as (
    select o.label,
           lower(btrim(o.content, E' \t\n.')) as content_key,
           btrim(regexp_replace(lower(o.content), '[^a-z0-9]+', ' ', 'g')) as words
    from question_options o
    where o.question_id = p_question
  ),
  twin as (
    select min(o.label) as label
    from me
    join questions other
      on other.id <> me.id and other.status <> 'archived' and btrim(other.stem) = me.stem
    join question_options oc on oc.question_id = other.id and oc.is_correct
    join opts o on o.content_key = lower(btrim(oc.content, E' \t\n.'))
    where length(me.stem) >= 40
    having count(distinct o.label) = 1
  ),
  mentioned as (
    select min(o.label) as label
    from me
    join opts o on length(o.words) >= 3 and position(' ' || o.words || ' ' in me.notes) > 0
    having count(distinct o.label) = 1
  )
  select t.label, 'A copy of this question elsewhere in the bank is marked with this answer'
  from twin t
  where t.label is not null
  union all
  select m.label, 'The notes on file mention only this option'
  from mentioned m
  where m.label is not null and not exists (select 1 from twin t where t.label is not null)
  limit 1;
$$;

revoke all on function public.question_key_hint(uuid) from public, anon, authenticated;
grant execute on function public.question_key_hint(uuid) to service_role;

-- The queue gains two columns, so it has to be dropped and made again.
drop function if exists public.admin_question_queue(text, text, int, int);

create function public.admin_question_queue(
  p_kind text,
  p_subject text default null,
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  id uuid,
  bank_code text,
  subject_code text,
  topic_name text,
  status content_status,
  stem text,
  explanation text,
  options jsonb,
  total bigint,
  hint_label text,
  hint_reason text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_kind not in ('needs_key', 'no_guide', 'no_explanation', 'no_text') then
    raise exception 'Unknown queue: %', p_kind using errcode = 'invalid_parameter_value';
  end if;

  return query
  with q as (
    select q.id, q.bank_code, upper(s.code) as subject_code, t.name as topic_name, q.status,
           q.stem, q.explanation, q.created_at,
           length(btrim(coalesce(q.stem, ''))) = 0 as no_text,
           length(btrim(coalesce(q.explanation, ''))) = 0 as no_explanation,
           (select count(*) from question_options o where o.question_id = q.id) as n_options,
           (select count(*) from question_options o where o.question_id = q.id and o.is_correct) as n_correct
    from questions q
    join topics t on t.id = q.topic_id
    join subjects s on s.id = t.subject_id
    where q.status <> 'archived'
      and (p_subject is null or p_subject = '' or upper(s.code) = upper(p_subject))
  ),
  picked as (
    select * from q
    where case p_kind
      when 'needs_key'      then n_options >= 2 and n_correct = 0
      when 'no_guide'       then n_options < 2 and no_explanation and not no_text
      when 'no_explanation' then n_options >= 2 and n_correct >= 1 and no_explanation
      when 'no_text'        then no_text
    end
  ),
  page as (
    select p.*, count(*) over () as total
    from picked p
    order by p.subject_code, p.created_at, p.id
    limit greatest(1, least(coalesce(p_limit, 20), 100))
    offset greatest(0, coalesce(p_offset, 0))
  )
  select p.id, p.bank_code, p.subject_code, p.topic_name, p.status, p.stem, p.explanation,
         coalesce((
           select jsonb_agg(jsonb_build_object(
                    'id', o.id, 'label', o.label, 'content', o.content, 'is_correct', o.is_correct
                  ) order by o.position, o.label)
           from question_options o where o.question_id = p.id
         ), '[]'::jsonb) as options,
         p.total,
         h.label as hint_label,
         h.reason as hint_reason
  from page p
  -- the suggestion is worked out only for the rows on this page
  left join lateral (
    select k.label, k.reason from question_key_hint(p.id) k where p_kind = 'needs_key'
  ) h on true
  order by p.subject_code, p.created_at, p.id;
end;
$$;

-- Many answers at once: [{ "bank_code": "…", "label": "B" }, …]. Each row is handled on
-- its own, so one bad row never loses the rest. A question that already has a different
-- answer is left alone and reported — changing an answer stays a deliberate, single edit.
create or replace function public.admin_set_answer_keys(p_keys jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  v_code text;
  v_label text;
  v_id uuid;
  v_stem text;
  v_expl text;
  v_current text;
  v_applied int := 0;
  v_unchanged int := 0;
  v_skipped jsonb := '[]'::jsonb;
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_keys is null or jsonb_typeof(p_keys) <> 'array' then
    raise exception 'Send a list of { bank_code, label }.' using errcode = 'invalid_parameter_value';
  end if;
  if jsonb_array_length(p_keys) > 2000 then
    raise exception 'At most 2,000 answers at a time.' using errcode = 'invalid_parameter_value';
  end if;

  for item in select value from jsonb_array_elements(p_keys) loop
    v_code := btrim(coalesce(item ->> 'bank_code', ''));
    v_label := upper(btrim(coalesce(item ->> 'label', '')));
    v_id := null;
    select q.id, q.stem, q.explanation into v_id, v_stem, v_expl
    from questions q
    where q.bank_code = v_code and q.status <> 'archived';

    if v_id is null then
      v_skipped := v_skipped || jsonb_build_object('bank_code', v_code, 'reason', 'no question with this code');
      continue;
    end if;
    if v_label = '' or not exists (
      select 1 from question_options o where o.question_id = v_id and o.label = v_label
    ) then
      v_skipped := v_skipped || jsonb_build_object(
        'bank_code', v_code, 'reason', 'this question has no option "' || v_label || '"');
      continue;
    end if;

    select string_agg(o.label, '' order by o.label) into v_current
    from question_options o
    where o.question_id = v_id and o.is_correct;
    if v_current = v_label then
      v_unchanged := v_unchanged + 1;
      continue;
    end if;
    if v_current is not null then
      v_skipped := v_skipped || jsonb_build_object(
        'bank_code', v_code,
        'reason', 'already has answer ' || v_current || ' — change it in the question editor');
      continue;
    end if;

    begin
      perform admin_save_question(v_id, v_stem, v_expl, '[]'::jsonb, v_label, true);
      v_applied := v_applied + 1;
    exception when others then
      v_skipped := v_skipped || jsonb_build_object('bank_code', v_code, 'reason', sqlerrm);
    end;
  end loop;

  return jsonb_build_object('applied', v_applied, 'unchanged', v_unchanged, 'skipped', v_skipped);
end;
$$;

-- Give options to a question that has none (or only a lone "option" that was really its
-- answer). p_correct is the 1-based position of the right option, or null when the
-- answer is not known yet. A question that already has two or more options is edited in
-- the question editor instead, so learners' past answers always point at real options.
create or replace function public.admin_set_options(
  p_question uuid,
  p_options text[],
  p_correct int default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stem text;
  v_expl text;
  v_list text[] := '{}';
  v_item text;
  v_count int;
  i int;
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  select q.stem, q.explanation into v_stem, v_expl from questions q where q.id = p_question for update;
  if not found then
    raise exception 'Question not found' using errcode = 'no_data_found';
  end if;
  if (select count(*) from question_options o where o.question_id = p_question) >= 2 then
    raise exception 'This question already has options. Edit them in the question editor.'
      using errcode = 'check_violation';
  end if;

  foreach v_item in array coalesce(p_options, '{}'::text[]) loop
    if length(btrim(coalesce(v_item, ''))) > 0 then
      v_list := v_list || btrim(v_item);
    end if;
  end loop;
  v_count := coalesce(array_length(v_list, 1), 0);
  if v_count < 2 or v_count > 5 then
    raise exception 'Give between two and five options.' using errcode = 'check_violation';
  end if;
  if p_correct is not null and (p_correct < 1 or p_correct > v_count) then
    raise exception 'The answer must be one of the options.' using errcode = 'check_violation';
  end if;
  if (select count(distinct lower(x)) from unnest(v_list) as x) < v_count then
    raise exception 'Two options read the same.' using errcode = 'check_violation';
  end if;

  delete from question_options where question_id = p_question;
  for i in 1 .. v_count loop
    insert into question_options (question_id, label, content, position, is_correct)
    values (p_question, chr(64 + i), v_list[i], i, false);
  end loop;

  -- One path for the key, the version snapshot, the audit row and putting it live.
  return admin_save_question(
    p_question, v_stem, v_expl, '[]'::jsonb,
    case when p_correct is null then null else chr(64 + p_correct) end,
    true
  );
end;
$$;

revoke all on function public.admin_question_queue(text, text, int, int) from public, anon;
revoke all on function public.admin_set_answer_keys(jsonb) from public, anon;
revoke all on function public.admin_set_options(uuid, text[], int) from public, anon;
grant execute on function public.admin_question_queue(text, text, int, int) to authenticated, service_role;
grant execute on function public.admin_set_answer_keys(jsonb) to authenticated, service_role;
grant execute on function public.admin_set_options(uuid, text[], int) to authenticated, service_role;

commit;

-- <<<<<<<<<<<<<<<<<<<<  migrations/0009_answer_key_tools.sql  <<<<<<<<<<<<<<<<<<<<

-- >>>>>>>>>>>>>>>>>>>>  migrations/0010_schema_catch_up.sql  >>>>>>>>>>>>>>>>>>>>

-- ============================================================
-- AceMinds 0010 — columns the live database has that no migration created
--
-- Found by running the `cbt` function against a database built only from these
-- migrations (tests/edge.mjs): practice answers failed to save and the progress page
-- returned an error, because two columns the function uses were added to the live
-- database by hand and never written down. On the live database this changes nothing;
-- on a fresh one it makes the migrations complete.
--
-- Safe to run again.
-- ============================================================

-- The option the learner chose, and the practice set the answer belonged to
-- (review of a finished set, "sets per day" on the progress page).
alter table practice_logs add column if not exists selected_label text;
alter table practice_logs add column if not exists set_id uuid;

create index if not exists practice_logs_set_idx on practice_logs (set_id) where set_id is not null;

-- <<<<<<<<<<<<<<<<<<<<  migrations/0010_schema_catch_up.sql  <<<<<<<<<<<<<<<<<<<<

-- >>>>>>>>>>>>>>>>>>>>  migrations/0011_question_pictures.sql  >>>>>>>>>>>>>>>>>>>>

-- ============================================================
-- AceMinds 0011 — pictures for questions
--
-- Many past questions point at a diagram, a graph or a labelled drawing. Until now the app
-- could not show one, so ops/needs-a-picture.sql withdraws those questions. This migration
-- adds what is needed to show a picture with a question:
--
--   1. `question_assets` gets an order (`position`) and cannot hold the same file twice.
--   2. A public storage bucket, `question-pictures`. Only admins can add, replace or
--      remove files. Anyone with the link can view a file — the pictures are parts of
--      exam questions, not personal data.
--   3. `question_pictures(codes)`, which the `cbt` function calls to attach pictures to
--      the questions it serves. Only the service role can call it.
--
-- Nothing changes for a learner until an admin uploads a picture for a question (Admin →
-- Edit question → Pictures) and publishes that question again.
--
-- Safe to run again.
-- ============================================================

alter table question_assets add column if not exists position smallint not null default 0;

create index if not exists question_assets_question_idx on question_assets (question_id, position);
create unique index if not exists question_assets_one_file_idx on question_assets (question_id, storage_path);

-- A path inside the bucket, never a link to another site: the app builds the address
-- itself, so a row cannot make a learner's browser load a file from somewhere else.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'question_assets_path_is_local') then
    alter table question_assets
      add constraint question_assets_path_is_local
      check (storage_path !~ '^[a-z][a-z0-9+.-]*:' and storage_path !~ '^/' and storage_path !~ '\.\.') not valid;
  end if;
end $$;

-- ---------- storage ----------
-- Guarded so the migration also runs on a plain Postgres with no Supabase storage (tests).
do $$
begin
  if to_regclass('storage.buckets') is null then
    raise notice 'storage.buckets not found — skipping the question-pictures bucket';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values (
    'question-pictures', 'question-pictures', true, 1048576,
    array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
  )
  on conflict (id) do update
    set public = excluded.public,
        file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types;

  if to_regclass('storage.objects') is not null then
    drop policy if exists question_pictures_admin_insert on storage.objects;
    drop policy if exists question_pictures_admin_update on storage.objects;
    drop policy if exists question_pictures_admin_delete on storage.objects;
    drop policy if exists question_pictures_admin_select on storage.objects;

    create policy question_pictures_admin_insert on storage.objects
      for insert to authenticated
      with check (bucket_id = 'question-pictures' and public.is_admin());
    create policy question_pictures_admin_update on storage.objects
      for update to authenticated
      using (bucket_id = 'question-pictures' and public.is_admin())
      with check (bucket_id = 'question-pictures' and public.is_admin());
    create policy question_pictures_admin_delete on storage.objects
      for delete to authenticated
      using (bucket_id = 'question-pictures' and public.is_admin());
    -- Listing files is for admins; viewing one by its link needs no policy on a public bucket.
    create policy question_pictures_admin_select on storage.objects
      for select to authenticated
      using (bucket_id = 'question-pictures' and public.is_admin());
  end if;
exception when others then
  -- Storage belongs to Supabase, and what the SQL editor may change there has shifted
  -- between versions. Never let that stop the rest of the script: say what to do by hand.
  raise warning 'Could not set up the question-pictures bucket here (%). Do it in the dashboard: Storage → New bucket → name "question-pictures", Public ON, file size limit 1 MB, allowed types image/png, image/jpeg, image/webp, image/gif. Then Storage → Policies → question-pictures: allow INSERT, UPDATE, DELETE and SELECT for "authenticated" with the expression  bucket_id = ''question-pictures'' and public.is_admin()', sqlerrm;
end $$;

-- ---------- reading ----------
-- Pictures for a list of questions, by bank code, in display order. Images only.
create or replace function public.question_pictures(p_codes text[])
returns table (bank_code text, storage_path text, alt_text text, "position" smallint)
language sql
stable
security definer
set search_path = public
as $$
  select q.bank_code, a.storage_path, coalesce(a.alt_text, ''), a.position
  from question_assets a
  join questions q on q.id = a.question_id
  where q.bank_code = any (p_codes)
    and a.mime_type like 'image/%'
  order by q.bank_code, a.position, a.created_at
$$;

revoke all on function public.question_pictures(text[]) from public;
revoke all on function public.question_pictures(text[]) from anon, authenticated;
grant execute on function public.question_pictures(text[]) to service_role;

-- ---------- checks ----------
-- select id, public, file_size_limit from storage.buckets where id = 'question-pictures';
-- select count(*) from question_assets;
-- select * from question_pictures(array(select bank_code from questions q
--   join question_assets a on a.question_id = q.id limit 5));

-- <<<<<<<<<<<<<<<<<<<<  migrations/0011_question_pictures.sql  <<<<<<<<<<<<<<<<<<<<

-- >>>>>>>>>>>>>>>>>>>>  migrations/0012_public_topic_counts.sql  >>>>>>>>>>>>>>>>>>>>

-- ============================================================
-- AceMinds 0012 — live question counts per topic, for the public topic pages
--
-- The public pages (/topics and /topics/<subject>) listed every topic in the database,
-- including topics whose questions are all withdrawn or not yet published. A visitor who
-- signed up for such a topic found nothing to practise. This function lets the site list
-- only topics that have live questions, and say how many.
--
-- It gives counts only — no question text, no answers — so anyone may call it, like
-- published_question_split() (0007).
--
-- Safe to run again.
-- ============================================================

create or replace function public.public_topic_counts()
returns table (topic_code text, subject_code text, objective_count bigint, theory_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select t.code as topic_code,
         upper(s.code) as subject_code,
         count(*) filter (where q.type <> 'theory')::bigint as objective_count,
         count(*) filter (where q.type = 'theory')::bigint as theory_count
  from questions q
  join topics t on t.id = q.topic_id
  join subjects s on s.id = t.subject_id
  where q.status = 'published' and t.code is not null
  group by t.code, upper(s.code)
$$;

revoke all on function public.public_topic_counts() from public;
grant execute on function public.public_topic_counts() to anon, authenticated, service_role;

-- ---------- check ----------
-- select subject_code, count(*) as topics, sum(objective_count + theory_count) as questions
-- from public_topic_counts() group by 1 order by 1;

-- <<<<<<<<<<<<<<<<<<<<  migrations/0012_public_topic_counts.sql  <<<<<<<<<<<<<<<<<<<<

-- >>>>>>>>>>>>>>>>>>>>  ops/bank-repair.sql  >>>>>>>>>>>>>>>>>>>>

-- ============================================================
-- AceMinds — repair the question bank so that nothing in it is wasted
--
-- Owner decision, 13 December 2026: every question is to be usable. This script repairs
-- what the imports left behind instead of setting it aside. Nothing is deleted except
-- empty topics and subjects left over after their questions have been moved.
--
-- Run AFTER migrations 0006 and 0007, and BEFORE ops/publish-all.sql. It is safe to run
-- again: a second run finds nothing left to do.
--
-- What it does, in order:
--   1. Homes. Every topic ends up under a subject that an exam offers.
--        - WAEC Islamic Religious Studies (subject "IRS") joins Islamic Studies.
--        - University course papers (GST101, BFN303, BIO304, ACC407 …) move to the
--          University courses exam: GST papers under General Studies, the rest under
--          University Course Papers. "BI0" (a zero typed for an O) becomes BIO.
--        - Seven topics that were filed under the wrong subject move to the right one;
--          where the right subject already has a topic of that name the two are merged.
--        - Import-style topic names are tidied ("WAEC BIO", "Police Npf Exam Past
--          Questions And Answers", names in capitals).
--   2. Text. HTML left over from scraped pages is turned into plain text, a question
--      whose text was wiped by an earlier clean-up gets it back from its saved version,
--      and a question with no bank code is given one (the app cannot serve it without).
--      A question with NO answer options gets them back when they are on file: from its
--      saved import version, or from its own text when the options were pasted into the
--      question ("… A. Lagos B. Abuja C. Kano D. Jos"). The text is only split, never
--      rewritten, and an essay question with parts (a), (b), (c) is left alone.
--   3. Answer keys. A question with options but no marked answer gets its key back when
--      the key is on file somewhere: the saved import version, an "Answer: B" left at the
--      end of the question text (which is also removed — it gave the answer away), or an
--      explanation that names the option ("Answer: B") or repeats one option word for
--      word. A question with several marked answers keeps the one its explanation names;
--      otherwise every marked option stays accepted.
--   4. How each question is served. 2+ options with a key → objective (practice and mock
--      exams). Everything else → theory practice, self-marked: essay questions, and
--      objective questions whose key could not be found (these also appear in
--      Admin → Bank health → "Needs an answer", where one tap sets the key).
--   5. Copies. Where the same question was imported twice, one copy is kept. It takes
--      over the other's explanation, answer key and source credits if it lacks them,
--      and the other copy is archived with a note saying where it was merged.
--   6. Questions archived by the old clean-up only because they were university course
--      papers are brought back.
--
-- Every change to an answer key and every merge is recorded in question_reviews.
-- ============================================================

begin;

-- A bank of 20,000+ questions takes a little while; do not let a default limit cut it short.
set local statement_timeout = '15min';

do $$
begin
  if not exists (select 1 from subjects where code = 'UNC')
     or not exists (select 1 from subjects where code = 'PUTME') then
    raise exception 'Run migrations 0006 and 0007 first (subjects UNC / PUTME are missing).';
  end if;
end $$;

-- ---------- helpers (dropped at the end of the session) ----------

-- Move a topic to a subject under a (possibly new) name. If the subject already has a
-- topic of that name, merge: questions and history move over and the empty topic goes.
create or replace function pg_temp.move_topic(p_topic uuid, p_subject uuid, p_name text)
returns void
language plpgsql
as $$
declare
  v_clash uuid;
  v_final uuid;
begin
  select id into v_clash
  from topics
  where subject_id = p_subject and lower(btrim(name)) = lower(btrim(p_name)) and id <> p_topic
  limit 1;

  if v_clash is null then
    update topics set subject_id = p_subject, name = btrim(p_name)
    where id = p_topic and (subject_id <> p_subject or name <> btrim(p_name));
    v_final := p_topic;
  else
    update questions set topic_id = v_clash where topic_id = p_topic;
    update practice_logs set topic_id = v_clash where topic_id = p_topic;
    update theory_attempts set topic_id = v_clash where topic_id = p_topic;
    update result_breakdowns set topic_id = v_clash where topic_id = p_topic;
    update topics set parent_id = v_clash where parent_id = p_topic;
    delete from topics where id = p_topic;
    v_final := v_clash;
  end if;

  -- History rows carry the subject too; keep it in step with the topic.
  update practice_logs set subject_id = p_subject where topic_id = v_final and subject_id is distinct from p_subject;
  update theory_attempts set subject_id = p_subject where topic_id = v_final and subject_id is distinct from p_subject;
  update result_breakdowns set subject_id = p_subject where topic_id = v_final and subject_id is distinct from p_subject;
end;
$$;

-- Scraped text → plain text. The app shows question text as written, so tags and
-- entities would otherwise be visible to students.
create or replace function pg_temp.plain_text(p text)
returns text
language plpgsql
immutable
as $$
declare
  t text := p;
  ent text;
  put text;
  n int;
begin
  if t is null then
    return null;
  end if;
  if t ~* '<\s*/?\s*(p|div|span|b|i|u|strong|em|sub|sup|li|ol|ul|font|br|h[1-6])(\s[^<>]*)?/?\s*>' then
    t := regexp_replace(t, '<\s*br\s*/?\s*>', E'\n', 'gi');
    t := regexp_replace(t, '<\s*/\s*(p|div|li|h[1-6])\s*>', E'\n', 'gi');
    t := regexp_replace(t, '<\s*sup(\s[^<>]*)?>', '^', 'gi');
    t := regexp_replace(t, '<\s*/?\s*(p|div|span|b|i|u|strong|em|sub|sup|li|ol|ul|font|h[1-6])(\s[^<>]*)?/?\s*>', '', 'gi');
  end if;
  if t ~ '&(nbsp|quot|#39|#039|apos|lt|gt|amp);' then
    t := replace(t, '&nbsp;', ' ');
    t := replace(t, '&quot;', '"');
    t := replace(t, '&#39;', '''');
    t := replace(t, '&#039;', '''');
    t := replace(t, '&apos;', '''');
    t := replace(t, '&lt;', '<');
    t := replace(t, '&gt;', '>');
    t := replace(t, '&amp;', '&');
  end if;
  -- Every other entity the scrapers left behind: "candidates&rsquo;", "&pi;", "&#8217;".
  -- One it does not know is left as it is.
  if t ~ '&(#[0-9]{2,7}|#[xX][0-9a-fA-F]{2,6}|[a-zA-Z][a-zA-Z0-9]{1,8});' then
    for ent in
      select distinct x[1]
      from regexp_matches(t, '&(#[0-9]{2,7}|#[xX][0-9a-fA-F]{2,6}|[a-zA-Z][a-zA-Z0-9]{1,8});', 'g') as x
    loop
      put := null;
      if ent ~ '^#' then
        n := case
          when ent ~ '^#[0-9]+$' then substr(ent, 2)::int
          else ('x' || lpad(substr(ent, 3), 8, '0'))::bit(32)::int
        end;
        if n between 32 and 126 or n between 161 and 55295 or n between 57344 and 65533 then
          put := chr(n);
        elsif n = 160 then
          put := ' ';
        end if;
      else
        put := case ent
          when 'rsquo' then '’' when 'lsquo' then '‘' when 'rdquo' then '”' when 'ldquo' then '“'
          when 'sbquo' then '‚' when 'bdquo' then '„' when 'laquo' then '«' when 'raquo' then '»'
          when 'hellip' then '…' when 'ndash' then '–' when 'mdash' then '—' when 'minus' then '−'
          when 'bull' then '•' when 'middot' then '·' when 'prime' then '′' when 'Prime' then '″'
          when 'ensp' then ' ' when 'emsp' then ' ' when 'thinsp' then ' ' when 'shy' then '' when 'zwnj' then ''
          when 'frasl' then '/' when 'frac12' then '½' when 'frac14' then '¼' when 'frac34' then '¾'
          when 'sup1' then '¹' when 'sup2' then '²' when 'sup3' then '³' when 'deg' then '°'
          when 'times' then '×' when 'divide' then '÷' when 'plusmn' then '±' when 'radic' then '√'
          when 'le' then '≤' when 'ge' then '≥' when 'ne' then '≠' when 'asymp' then '≈' when 'equiv' then '≡'
          when 'cong' then '≅' when 'sim' then '∼' when 'prop' then '∝' when 'infin' then '∞'
          when 'there4' then '∴' when 'ang' then '∠' when 'perp' then '⊥' when 'sum' then '∑' when 'int' then '∫'
          when 'part' then '∂' when 'isin' then '∈' when 'cap' then '∩' when 'cup' then '∪' when 'sub' then '⊂'
          when 'empty' then '∅' when 'rarr' then '→' when 'larr' then '←' when 'harr' then '↔' when 'rArr' then '⇒'
          when 'uarr' then '↑' when 'darr' then '↓'
          when 'alpha' then 'α' when 'beta' then 'β' when 'gamma' then 'γ' when 'delta' then 'δ' when 'epsilon' then 'ε'
          when 'theta' then 'θ' when 'lambda' then 'λ' when 'mu' then 'μ' when 'pi' then 'π' when 'rho' then 'ρ'
          when 'sigma' then 'σ' when 'tau' then 'τ' when 'phi' then 'φ' when 'omega' then 'ω' when 'eta' then 'η'
          when 'Delta' then 'Δ' when 'Omega' then 'Ω' when 'Sigma' then 'Σ' when 'Theta' then 'Θ' when 'Phi' then 'Φ'
          when 'micro' then 'µ' when 'pound' then '£' when 'euro' then '€' when 'cent' then '¢' when 'yen' then '¥'
          when 'copy' then '©' when 'reg' then '®' when 'trade' then '™' when 'sect' then '§' when 'para' then '¶'
          when 'agrave' then 'à' when 'aacute' then 'á' when 'acirc' then 'â' when 'auml' then 'ä' when 'aring' then 'å'
          when 'ccedil' then 'ç' when 'egrave' then 'è' when 'eacute' then 'é' when 'ecirc' then 'ê' when 'euml' then 'ë'
          when 'igrave' then 'ì' when 'iacute' then 'í' when 'icirc' then 'î' when 'iuml' then 'ï' when 'ntilde' then 'ñ'
          when 'ograve' then 'ò' when 'oacute' then 'ó' when 'ocirc' then 'ô' when 'ouml' then 'ö' when 'oslash' then 'ø'
          when 'ugrave' then 'ù' when 'uacute' then 'ú' when 'ucirc' then 'û' when 'uuml' then 'ü' when 'szlig' then 'ß'
          when 'Eacute' then 'É' when 'Ccedil' then 'Ç' when 'Ouml' then 'Ö' when 'Uuml' then 'Ü' when 'Auml' then 'Ä'
          else null
        end;
      end if;
      if put is not null then
        t := replace(t, '&' || ent || ';', put);
      end if;
    end loop;
  end if;
  -- buttons the scraper picked up with the question
  t := regexp_replace(t, '\s*(show|view|hide|see)\s+(the\s+)?answer\s*$', '', 'i');
  t := regexp_replace(t, E'[ \t]+\n', E'\n', 'g');
  t := regexp_replace(t, E'\n{3,}', E'\n\n', 'g');
  return btrim(t, E' \t\n\r');
end;
$$;

-- "… Answer: B" left at the end of a question's text by an importer. Returns the text
-- without it and the letter. A capital letter, or any letter in brackets, so that prose
-- ("… the answer is a") is never read as option A.
create or replace function pg_temp.stem_answer(p text)
returns table (stem text, label text)
language plpgsql
immutable
as $$
declare
  pat constant text :=
    '\s+(?:[Tt]he\s+)?(?:[Cc]orrect\s+)?(?:[Aa]nswer|ANSWER|[Aa]ns|ANS)\.?\s*(?:is\s+|[:=–-]\s*)(?:[Oo]ption\s*)?(?:[\(\[]\s*([A-Ea-e])\s*[\)\]]|([A-E]))[\s.]*$';
  m text[];
begin
  m := regexp_match(p, pat);
  if m is null then
    return;
  end if;
  stem := btrim(regexp_replace(p, pat, ''), E' \t\n\r');
  label := upper(coalesce(m[1], m[2]));
  return next;
end;
$$;

-- Options that were pasted into the question text: "(a) … (b) … (c) …", "A. … B. … C. …"
-- or "a) … b) …" at the start of lines. Returns the question without them, the options,
-- and the answer letter if the text ended with one. Returns nothing unless it is plainly
-- a list of choices: at least three in order from A, each short, none of them a question
-- or an instruction ("(a) Define … (b) State …" is an essay with parts, not choices).
create or replace function pg_temp.inline_options(p text)
returns table (stem text, labels text[], contents text[], answer text)
language plpgsql
immutable
as $$
declare
  body text := p;
  ans text;
  letters constant text[] := array['A', 'B', 'C', 'D', 'E'];
  style int;
  pat text;
  starts int[];
  ends int[];
  i int;
  n int;
  from_at int;
  rest text;
  m text;
  at int;
  head text;
  piece text;
  pieces text[];
  ok boolean;
begin
  if p is null or length(p) < 20 then
    return;
  end if;
  if p ~* '\d+\s*marks?\M' then      -- "(5 marks)": an essay question
    return;
  end if;
  select sa.stem, sa.label into body, ans from pg_temp.stem_answer(p) sa;
  if body is null then
    body := p;
    ans := null;
  end if;

  for style in 1 .. 3 loop
    starts := '{}';
    ends := '{}';
    from_at := 1;
    for i in 1 .. 5 loop
      pat := case style
        when 1 then '\(\s*[' || letters[i] || lower(letters[i]) || ']\s*\)\s*'
        when 2 then '(?:^|\s)' || letters[i] || '[.)]\s+'
        else '(?:^|\n)[ \t]*' || lower(letters[i]) || '[.)]\s+'
      end;
      rest := substr(body, from_at);
      m := substring(rest from pat);
      exit when m is null;
      at := from_at + position(m in rest) - 1;
      starts := starts || at;
      ends := ends || (at + length(m));
      from_at := at + length(m);
    end loop;

    n := coalesce(array_length(starts, 1), 0);
    if n < 3 then
      continue;
    end if;
    head := btrim(substr(body, 1, starts[1] - 1), E' \t\n\r');
    if length(head) < 12 then
      continue;
    end if;
    pieces := '{}';
    ok := true;
    for i in 1 .. n loop
      piece := substr(body, ends[i], case when i < n then starts[i + 1] - ends[i] else length(body) end);
      piece := btrim(regexp_replace(piece, '\s+', ' ', 'g'), E' \t\n\r');
      if length(piece) = 0 or length(piece) > 200
         or piece ~ '\?$'
         or piece ~ '\(\s*i+\s*\)'
         or piece ~* '^(define|state|explain|describe|list|mention|give|name|outline|discuss|what|why|how|write|calculate|find|draw|identify|differentiate|distinguish|enumerate|highlight|show|determine|compare|account|examine|assess|evaluate|solve|prove|suggest|comment|briefly|with the aid|using|in what)\M' then
        ok := false;
        exit;
      end if;
      pieces := pieces || piece;
    end loop;
    if not ok then
      continue;
    end if;

    stem := head;
    labels := letters[1:n];
    contents := pieces;
    answer := case when ans = any (letters[1:n]) then ans end;
    return next;
    return;
  end loop;
end;
$$;

-- A WAEC theory-paper question as the scraper left it: the question, then a line of
-- underscores and / or the heading "Observation", then the Chief Examiner's report on how
-- candidates answered (often with the expected answers). Returns the two parts, or nothing
-- when the text has no such mark. "Record your observations and identify the gas" is a
-- question, not a heading: the heading is followed by a capital letter or ends the text.
create or replace function pg_temp.essay_report(p text)
returns table (question text, report text)
language plpgsql
immutable
as $$
declare
  cut constant text :=
    '^(.*?)(?:_{30,}|\m(?:Observations?|OBSERVATIONS?)\M(?=\s*:|\s*$|\s+[A-Z(])|\mobservations?\M(?=\s+[A-Z])|\m(?:Comments|COMMENTS)\M(?=\s*:|\s*$|\s+[A-Z(])|\m[Tt]he Chief Examiner\M)';
  m text[];
  rest text;
begin
  if p is null then
    return;
  end if;
  m := regexp_match(p, cut);
  if m is null then
    return;
  end if;
  question := regexp_replace(m[1], '[\s_]+$', '');
  rest := substr(p, length(m[1]) + 1);
  rest := regexp_replace(rest, '^[\s_]*(?:Observations?|OBSERVATIONS?|observations?|Comments|COMMENTS)?[\s:.\-]*', '');
  rest := regexp_replace(rest, '\s*Copyright\s*(?:\([cC]\)|©)?\s*[0-9]{4}.*$', '');
  rest := btrim(rest, E' \t\n\r_');
  if rest ~* '^not available\W*$' then
    rest := '';
  end if;
  report := rest;
  return next;
end;
$$;

-- ==================== 1. HOMES ====================

create temporary table if not exists repair_emptied_subjects (id uuid primary key) on commit drop;

-- 1a. WAEC Islamic Religious Studies → Islamic Studies.
do $$
declare
  r record;
  target uuid;
begin
  select id into target from subjects where code = 'ISL';
  if target is null then
    return;
  end if;
  for r in
    select t.id, t.name, t.subject_id
    from topics t join subjects s on s.id = t.subject_id
    where upper(s.code) in ('IRS', 'IRK')
  loop
    insert into repair_emptied_subjects values (r.subject_id) on conflict do nothing;
    perform pg_temp.move_topic(r.id, target, r.name);
  end loop;
end $$;

-- 1b. University course papers. A topic whose code is a course code (three letters and
--     three digits, e.g. gst101, bfn303credi, bi0301) belongs to the University exam.
do $$
declare
  r record;
  gst uuid;
  unc uuid;
  course text;
  title text;
begin
  select id into gst from subjects where code = 'GST';
  select id into unc from subjects where code = 'UNC';
  for r in
    select t.id, t.code, t.subject_id, upper(s.code) as subject_code
    from topics t join subjects s on s.id = t.subject_id
    where t.code ~ '^[a-z]{2}[a-z0][0-9]{3}'
  loop
    -- "bi0301" → "BIO301": a zero typed for the letter O in the department code.
    course := upper(translate(left(r.code, 3), '0', 'o')) || substring(r.code from 4 for 3);
    title := case course
      when 'GST101' then 'GST101 — Use of English and Communication Skills'
      when 'GST103' then 'GST103 — Computer Fundamentals'
      when 'GST104' then 'GST104 — Use of Library'
      when 'GST105' then 'GST105 — History and Philosophy of Science'
      when 'GST107' then 'GST107 — The Good Study Guide'
      else course
    end;
    if r.subject_code not in ('GST', 'UNC') then
      insert into repair_emptied_subjects values (r.subject_id) on conflict do nothing;
    end if;
    perform pg_temp.move_topic(r.id, case when course like 'GST%' then gst else unc end, title);
  end loop;
end $$;

-- 1c. Anything still under a subject that no exam offers moves to University Course
--     Papers, keeping its old subject in the topic name. (Today that is only "GEN".)
do $$
declare
  r record;
  unc uuid;
begin
  select id into unc from subjects where code = 'UNC';
  for r in
    select t.id, t.name, t.subject_id, s.code as subject_code, s.name as subject_name
    from topics t join subjects s on s.id = t.subject_id
    where not exists (select 1 from exam_subjects es where es.subject_id = s.id)
  loop
    insert into repair_emptied_subjects values (r.subject_id) on conflict do nothing;
    perform pg_temp.move_topic(
      r.id, unc,
      case
        when upper(r.subject_code) = 'GEN' or upper(r.name) = 'GEN' then 'Mixed course questions'
        when lower(r.name) = lower(r.subject_name) or lower(r.name) = lower(r.subject_code) then r.subject_name
        else r.subject_name || ': ' || r.name
      end
    );
  end loop;
end $$;

-- The emptied leftover subjects (BFN, BI0, BUS, GEN, IRS …) are no longer needed.
delete from subjects s
using repair_emptied_subjects e
where s.id = e.id
  and not exists (select 1 from topics t where t.subject_id = s.id)
  and not exists (select 1 from exam_subjects es where es.subject_id = s.id);

-- 1d. Topics filed under the wrong subject (checked by hand on 12 December 2026).
do $$
declare
  r record;
begin
  for r in
    select t.id, t.name, target.id as target_id
    from (values
      ('crk-islamic-history',     'ISL'),
      ('crk-quran',               'ISL'),
      ('com-crop-production',     'AGR'),
      ('com-nigerian-government', 'GOV'),
      ('com-political-concepts',  'GOV'),
      ('com-company-accounts',    'ACC'),
      ('acc-financial-economics', 'ECO')
    ) as m (topic_code, target_subject)
    join topics t on t.code = m.topic_code
    join subjects target on target.code = m.target_subject
    where t.subject_id <> target.id
  loop
    perform pg_temp.move_topic(r.id, r.target_id, r.name);
  end loop;
end $$;

-- 1e. Topic names students can read.
do $$
declare
  r record;
  new_name text;
begin
  for r in
    select t.id, t.code, t.name, t.subject_id from topics t
    where t.name ~ '^WAEC [A-Z0-9]{3}$'
       or t.code like 'exampast-%'
       or (t.name = upper(t.name) and t.name ~ '[A-Z]{4}' and t.name !~ '^[A-Z]{3}[0-9]{3}')
  loop
    if r.name ~ '^WAEC [A-Z0-9]{3}$' then
      new_name := 'WAEC Past Questions';
    elsif r.code like 'exampast-%' then
      new_name := regexp_replace(r.name, '\s+Exam Past Questions And Answers$', '', 'i');
      new_name := regexp_replace(new_name, '\s+Past Questions And Answers$', '', 'i');
      new_name := regexp_replace(new_name, '\yDssc\y', 'DSSC', 'g');
      new_name := regexp_replace(new_name, '\yNcs\y', '(NCS)', 'g');
      new_name := regexp_replace(new_name, '\yNis\y', '(NIS)', 'g');
      new_name := regexp_replace(new_name, '\yNaf\y', '(NAF)', 'g');
      new_name := regexp_replace(new_name, '\yNpf\y', '(NPF)', 'g');
      new_name := regexp_replace(new_name, '\yFrsc\y', '(FRSC)', 'g');
      new_name := regexp_replace(new_name, '\yNdlea\y', 'NDLEA', 'g');
      new_name := regexp_replace(new_name, '\ySubeb\y', 'SUBEB', 'g');
      new_name := regexp_replace(new_name, '\yUnilag Post Utme\y', 'UNILAG Post-UTME', 'g');
      new_name := replace(new_name, 'Prison Correctional Service', 'Correctional Service');
    else
      -- "CLASSIFICATION OF ART" → "Classification of Art"
      new_name := initcap(lower(r.name));
      new_name := regexp_replace(new_name, ' Of ', ' of ', 'g');
      new_name := regexp_replace(new_name, ' And ', ' and ', 'g');
      new_name := regexp_replace(new_name, ' The ', ' the ', 'g');
      new_name := regexp_replace(new_name, ' In ', ' in ', 'g');
      new_name := regexp_replace(new_name, '\yIi\y', 'II', 'g');
    end if;
    if new_name is not null and btrim(new_name) <> '' and new_name <> r.name then
      perform pg_temp.move_topic(r.id, r.subject_id, new_name);
    end if;
  end loop;
end $$;

-- ==================== 2. TEXT ====================

-- 2a. A question whose text is empty gets it back from its newest saved version that
--     still has one (an earlier clean-up of scraper text wiped some questions entirely).
with saved as (
  select distinct on (v.question_id)
         v.question_id,
         coalesce(
           nullif(btrim(v.snapshot ->> 'stem'), ''),
           nullif(btrim(v.snapshot ->> 'question'), ''),
           nullif(btrim(v.snapshot ->> 'questionText'), ''),
           nullif(btrim(v.snapshot ->> 'text'), '')
         ) as stem
  from question_versions v
  where coalesce(
          nullif(btrim(v.snapshot ->> 'stem'), ''),
          nullif(btrim(v.snapshot ->> 'question'), ''),
          nullif(btrim(v.snapshot ->> 'questionText'), ''),
          nullif(btrim(v.snapshot ->> 'text'), '')
        ) is not null
  order by v.question_id, v.version desc
),
restored as (
  update questions q
  set stem = pg_temp.plain_text(s.stem)
  from saved s
  where s.question_id = q.id
    and length(btrim(coalesce(q.stem, ''))) = 0
    and length(pg_temp.plain_text(s.stem)) > 0
  returning q.id
)
insert into question_reviews (question_id, decision, note)
select id, 'request_changes', 'Bank repair: question text restored from its saved version'
from restored;

-- 2b. Plain text everywhere students read.
update questions
set stem = pg_temp.plain_text(stem)
where stem is distinct from pg_temp.plain_text(stem);

update questions
set explanation = pg_temp.plain_text(explanation)
where explanation is not null and explanation is distinct from pg_temp.plain_text(explanation);

update question_options
set content = pg_temp.plain_text(content)
where content is distinct from pg_temp.plain_text(content)
  and length(pg_temp.plain_text(content)) > 0;

-- 2c. Every question needs a bank code — it is how the app names a question when a
--     learner answers or reports it. A question without one could never be served.
update questions
set bank_code = 'q-' || left(replace(id::text, '-', ''), 16)
where bank_code is null or btrim(bank_code) = '';

-- 2g. A marking guide that only says there is none ("Answer not recorded — see source.")
--     is emptied, so the app tells the learner plainly that no guide has been written
--     and Admin → Bank health lists the question.
update questions
set explanation = ''
where status <> 'archived'
  and explanation ~* '^\s*(noun exam question\s*[—–-]\s*)?answer not recorded\M.{0,40}$';

-- 2h. WAEC theory papers: the examiner's report is taken out of the question text. Where
--     it says something (80 characters or more) it becomes the marking guide, under a
--     line that says what it is. A row with no question before the report is withdrawn.
create temporary table if not exists repair_essays on commit drop as
select q.id as question_id, x.question, x.report
from questions q
cross join lateral pg_temp.essay_report(q.stem) x
where q.status <> 'archived'
  and q.bank_code ~ '^waec-'
  and not exists (select 1 from question_options o where o.question_id = q.id);

insert into question_reviews (question_id, decision, note)
select question_id, 'reject', 'Bank repair: only the examiner''s report is on file, there is no question'
from repair_essays
where length(question) < 15;

update questions q
set status = 'archived'
from repair_essays r
where q.id = r.question_id and length(r.question) < 15;

update questions q
set stem = r.question,
    explanation = btrim(
      coalesce(q.explanation, '')
      || case
           when length(r.report) >= 80 then
             E'\n\nFrom the WAEC Chief Examiner''s report:\n' || r.report
             || case when r.report ~ '[.!?)]$' then '' else ' …' end
           else ''
         end,
      E' \t\n\r')
from repair_essays r
where q.id = r.question_id and length(r.question) >= 15;

-- The note also keeps sections 2d and 2e away: parts (a) (b) (c) of an essay are not choices.
insert into question_reviews (question_id, decision, note)
select question_id, 'approve',
       'Essay question: the examiner''s report was taken out of the question text'
       || case when length(report) >= 80 then ' and kept as the marking guide' else '' end
from repair_essays
where length(question) >= 15;

-- ==================== 2B. OPTIONS ====================

-- An "Answer: B" found at the end of a question's text is kept here for section 3.
create temporary table if not exists repair_stem_answers (
  question_id uuid primary key,
  label text not null
) on commit drop;

-- 2d. A question with no options at all gets them back from a saved version that still
--     has them. The importers wrote them as a list ("options": ["…", "…"]), as objects
--     ("options": [{"label": "A", "content": "…"}]), keyed by letter
--     ("option": {"a": "…", "b": "…"}) or flat ("option_a": "…").
create temporary table if not exists repair_saved_options on commit drop as
with bare as (
  select q.id
  from questions q
  where q.status <> 'archived'
    and not exists (select 1 from question_options o where o.question_id = q.id)
    -- A person has ruled that this is an essay question: its parts are not choices.
    and not exists (
      select 1 from question_reviews r where r.question_id = q.id and r.note like 'Essay question:%'
    )
),
src as (
  select v.question_id, v.version, k.key, v.snapshot -> k.key as val
  from question_versions v
  join bare b on b.id = v.question_id
  cross join (values ('options'), ('option'), ('choices')) as k (key)
  where jsonb_typeof(v.snapshot -> k.key) in ('array', 'object')
),
items as (
  select s.question_id, s.version, s.key, e.ord::int as ordinal,
         case jsonb_typeof(e.opt)
           when 'string' then e.opt #>> '{}'
           when 'object' then coalesce(e.opt ->> 'content', e.opt ->> 'text', e.opt ->> 'option', e.opt ->> 'value')
         end as content
  from src s
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(s.val) = 'array' then s.val else '[]'::jsonb end
  ) with ordinality as e (opt, ord)
  union all
  select s.question_id, s.version, s.key, ascii(lower(o.k)) - 96, o.v
  from src s
  cross join lateral jsonb_each_text(
    case when jsonb_typeof(s.val) = 'object' then s.val else '{}'::jsonb end
  ) as o (k, v)
  where lower(o.k) ~ '^[a-e]$'
  union all
  select v.question_id, v.version, 'flat', l.n,
         coalesce(v.snapshot ->> ('option_' || l.c), v.snapshot ->> ('option' || upper(l.c)))
  from question_versions v
  join bare b on b.id = v.question_id
  cross join (values (1, 'a'), (2, 'b'), (3, 'c'), (4, 'd'), (5, 'e')) as l (n, c)
),
clean as (
  select question_id, version, key, ordinal, pg_temp.plain_text(content) as content
  from items
  where length(btrim(coalesce(pg_temp.plain_text(content), ''))) > 0
),
sets as (
  select question_id, version, key, count(*) as n
  from clean
  group by question_id, version, key
  having count(*) between 2 and 5 and max(ordinal) <= 5 and count(distinct ordinal) = count(*)
),
best as (
  select distinct on (question_id) question_id, version, key
  from sets
  order by question_id, version desc, n desc, key
)
select c.question_id, c.ordinal, c.content
from clean c
join best b on b.question_id = c.question_id and b.version = c.version and b.key = c.key;

insert into question_options (question_id, label, content, position, is_correct)
select question_id, chr(64 + ordinal), content, ordinal, false
from repair_saved_options
on conflict (question_id, label) do nothing;

insert into question_reviews (question_id, decision, note)
select distinct question_id, 'request_changes', 'Bank repair: answer options restored from the saved import version'
from repair_saved_options;

-- 2e. Options pasted into the question text are moved into the option list. Nothing is
--     rewritten: the text is split where the option letters stand.
create temporary table if not exists repair_inline on commit drop as
select q.id as question_id, x.stem, x.labels, x.contents, x.answer
from questions q
cross join lateral pg_temp.inline_options(q.stem) x
where q.status <> 'archived'
  and not exists (select 1 from question_options o where o.question_id = q.id)
  -- WAEC theory papers ("waec-<subject>-na-…") are essays with parts, never choices.
  and q.bank_code !~ '^waec-[a-z0-9]+-na-'
  and not exists (
    select 1 from question_reviews r where r.question_id = q.id and r.note like 'Essay question:%'
  );

insert into question_options (question_id, label, content, position, is_correct)
select r.question_id, r.labels[i], r.contents[i], i, false
from repair_inline r
cross join lateral generate_subscripts(r.labels, 1) as i
on conflict (question_id, label) do nothing;

update questions q
set stem = r.stem
from repair_inline r
where q.id = r.question_id;

insert into repair_stem_answers (question_id, label)
select question_id, answer from repair_inline where answer is not null
on conflict do nothing;

insert into question_reviews (question_id, decision, note)
select question_id, 'request_changes',
       'Bank repair: options ' || labels[1] || '–' || labels[array_length(labels, 1)]
       || ' were written inside the question text; moved into the option list'
from repair_inline;

-- 2f. "Answer: B" at the end of the text of a question that has options: remember the
--     letter and take it out of the text, where it gave the answer away.
with tail as (
  select q.id, x.stem, x.label
  from questions q
  cross join lateral pg_temp.stem_answer(q.stem) x
  where q.status <> 'archived'
    and length(x.stem) >= 5
    and exists (
      select 1 from question_options o where o.question_id = q.id and upper(btrim(o.label)) = x.label
    )
    and (select count(*) from question_options o where o.question_id = q.id) >= 2
),
stripped as (
  update questions q
  set stem = t.stem
  from tail t
  where q.id = t.id
  returning q.id, t.label
)
insert into repair_stem_answers (question_id, label)
select id, label from stripped
on conflict do nothing;

-- ==================== 3. ANSWER KEYS ====================

create temporary table if not exists repair_keys (
  question_id uuid primary key,
  option_id uuid not null,
  how text not null
) on commit drop;

create temporary table if not exists repair_named (
  question_id uuid primary key,
  label text not null
) on commit drop;

-- The option an explanation names outright: "Answer: B", "The correct answer is (c)",
-- "Option D". The letter must be a capital, or sit in brackets, so that ordinary prose
-- ("the answer is a metal") is never read as option A.
insert into repair_named (question_id, label)
select q.id,
       upper(coalesce(
         substring(q.explanation from '^\s*(?:[Tt]he\s+)?(?:[Cc]orrect\s+)?(?:[Aa]nswer|ANSWER|[Aa]ns\.?|[Oo]ption|OPTION)\s*(?:is|=|:|-|–)?\s*(?:[Oo]ption\s*)?[\(\[]?([A-E])[\)\]]?(?:[\s.,:;]|$)'),
         substring(q.explanation from '(?:[Cc]orrect\s+(?:answer|option)\s+is|[Aa]nswer\s*[:=])\s*(?:[Oo]ption\s*)?[\(\[]?([A-E])[\)\]]?(?:[\s.,:;]|$)'),
         substring(q.explanation from '(?:[Cc]orrect\s+(?:answer|option)\s+is|[Aa]nswer\s*(?:is|[:=]))\s*(?:[Oo]ption\s*)?[\(\[]([a-e])[\)\]]')
       )) as label
from questions q
where q.status <> 'archived'
  and q.explanation is not null
  and coalesce(
        substring(q.explanation from '^\s*(?:[Tt]he\s+)?(?:[Cc]orrect\s+)?(?:[Aa]nswer|ANSWER|[Aa]ns\.?|[Oo]ption|OPTION)\s*(?:is|=|:|-|–)?\s*(?:[Oo]ption\s*)?[\(\[]?([A-E])[\)\]]?(?:[\s.,:;]|$)'),
        substring(q.explanation from '(?:[Cc]orrect\s+(?:answer|option)\s+is|[Aa]nswer\s*[:=])\s*(?:[Oo]ption\s*)?[\(\[]?([A-E])[\)\]]?(?:[\s.,:;]|$)'),
        substring(q.explanation from '(?:[Cc]orrect\s+(?:answer|option)\s+is|[Aa]nswer\s*(?:is|[:=]))\s*(?:[Oo]ption\s*)?[\(\[]([a-e])[\)\]]')
      ) is not null
on conflict do nothing;

-- 3a. Key from the saved import version (the question's own data, most trustworthy).
with unkeyed as (
  select q.id
  from questions q
  where q.status <> 'archived'
    and (select count(*) from question_options o where o.question_id = q.id) >= 2
    and not exists (select 1 from question_options o where o.question_id = q.id and o.is_correct)
),
numbered as (
  select o.question_id, o.id as option_id, upper(btrim(o.label)) as label,
         lower(btrim(o.content, E' \t\n.')) as content_key,
         row_number() over (partition by o.question_id order by o.position, o.label) as ordinal
  from question_options o
  join unkeyed u on u.id = o.question_id
),
saved as (
  select distinct on (v.question_id) v.question_id, v.snapshot
  from question_versions v
  join unkeyed u on u.id = v.question_id
  order by v.question_id, v.version desc
),
hints as (
  -- a letter, an index or the answer text, under the names the importers used
  select s.question_id, k.key, btrim(s.snapshot ->> k.key) as val
  from saved s
  cross join (values ('answer'), ('correct'), ('correctAnswer'), ('correct_answer'), ('correct_option'),
                     ('correctOption'), ('correct_label'), ('correct_index'), ('correctIndex'), ('ans'), ('a')) as k (key)
  where jsonb_typeof(s.snapshot -> k.key) in ('string', 'number')
),
by_hint as (
  select h.question_id, n.option_id
  from hints h
  join numbered n on n.question_id = h.question_id
  where (h.val ~ '^[A-Fa-f]$' and n.label = upper(h.val))
     or (h.key in ('correct', 'correct_index', 'correctIndex', 'a') and h.val ~ '^[0-9]$' and n.ordinal = h.val::int + 1)
     or (length(h.val) > 1 and h.val !~ '^[0-9]$' and n.content_key = lower(btrim(h.val, E' \t\n.')))
),
by_flag as (
  -- an options array that still carries the flag
  select s.question_id, n.option_id
  from saved s
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(s.snapshot -> 'options') = 'array' then s.snapshot -> 'options' else '[]'::jsonb end
  ) as e (opt)
  join numbered n on n.question_id = s.question_id
  where jsonb_typeof(e.opt) = 'object'
    and (e.opt ->> 'is_correct' = 'true' or e.opt ->> 'correct' = 'true' or e.opt ->> 'isCorrect' = 'true')
    and (n.label = upper(btrim(coalesce(e.opt ->> 'label', '')))
         or n.content_key = lower(btrim(coalesce(e.opt ->> 'content', e.opt ->> 'text', ''), E' \t\n.')))
),
found as (
  select question_id, option_id from by_hint
  union
  select question_id, option_id from by_flag
)
insert into repair_keys (question_id, option_id, how)
select question_id, min(option_id::text)::uuid, 'the saved import version'
from found
group by question_id
having count(distinct option_id) = 1      -- only when the saved version points at ONE option
on conflict do nothing;

-- 3a². Key that stood at the end of the question text ("… Answer: B").
insert into repair_keys (question_id, option_id, how)
select a.question_id, o.id, 'the question text, which ended with "Answer: ' || a.label || '"'
from repair_stem_answers a
join question_options o on o.question_id = a.question_id and upper(btrim(o.label)) = a.label
join questions q on q.id = a.question_id
where q.status <> 'archived'
  and (select count(*) from question_options x where x.question_id = q.id) >= 2
  and not exists (select 1 from question_options x where x.question_id = q.id and x.is_correct)
on conflict do nothing;

-- 3b. Key named by the explanation.
insert into repair_keys (question_id, option_id, how)
select n.question_id, o.id, 'the explanation, which names option ' || n.label
from repair_named n
join question_options o on o.question_id = n.question_id and upper(btrim(o.label)) = n.label
join questions q on q.id = n.question_id
where q.status <> 'archived'
  and (select count(*) from question_options x where x.question_id = q.id) >= 2
  and not exists (select 1 from question_options x where x.question_id = q.id and x.is_correct)
on conflict do nothing;

-- 3c. Explanation that repeats exactly one option ("Answer: Lagos", or just "Lagos").
with unkeyed as (
  select q.id,
         lower(btrim(regexp_replace(
           q.explanation,
           '^\s*(?:the\s+)?(?:correct\s+)?(?:answer|ans\.?)\s*(?:is|=|:|-|–)?\s*', '', 'i'
         ), E' \t\n.')) as said
  from questions q
  where q.status <> 'archived'
    and length(btrim(coalesce(q.explanation, ''))) > 0
    and (select count(*) from question_options o where o.question_id = q.id) >= 2
    and not exists (select 1 from question_options o where o.question_id = q.id and o.is_correct)
    and not exists (select 1 from repair_keys k where k.question_id = q.id)
)
insert into repair_keys (question_id, option_id, how)
select u.id, min(o.id::text)::uuid, 'the explanation, which repeats one option word for word'
from unkeyed u
join question_options o on o.question_id = u.id and lower(btrim(o.content, E' \t\n.')) = u.said
where length(u.said) > 0
group by u.id
having count(*) = 1
on conflict do nothing;

-- Apply the recovered keys, with a note on each.
update question_options o
set is_correct = true
from repair_keys k
where o.id = k.option_id and not o.is_correct;

insert into question_reviews (question_id, decision, note)
select question_id, 'approve', 'Bank repair: answer key recovered from ' || how
from repair_keys;

-- 3d. Several marked answers. Where the explanation names one of them, keep that one.
with multi as (
  select q.id
  from questions q
  where q.status <> 'archived' and q.type <> 'multiple-response'
    and (select count(*) from question_options o where o.question_id = q.id and o.is_correct) > 1
),
settle as (
  select m.id, o.id as keep_id
  from multi m
  join repair_named n on n.question_id = m.id
  join question_options o on o.question_id = m.id and upper(btrim(o.label)) = n.label and o.is_correct
),
cleared as (
  update question_options o
  set is_correct = false
  from settle s
  where o.question_id = s.id and o.id <> s.keep_id and o.is_correct
  returning o.question_id
)
insert into question_reviews (question_id, decision, note)
select distinct question_id, 'approve', 'Bank repair: several options were marked correct; kept the one the explanation names'
from cleared;

-- 3e. The same option text marked correct twice: keep the first, so the key is one option.
with ranked as (
  select o.id,
         row_number() over (
           partition by o.question_id, lower(btrim(o.content))
           order by o.position, o.label
         ) as rn
  from question_options o
  where o.is_correct
)
update question_options o
set is_correct = false
from ranked r
where o.id = r.id and r.rn > 1;

-- ==================== 4. HOW EACH QUESTION IS SERVED ====================

-- 4a. A single "option" on an essay question is its answer: use it as the marking guide
--     when there is none.
update questions q
set explanation = (select o.content from question_options o where o.question_id = q.id limit 1)
where q.status <> 'archived'
  and length(btrim(coalesce(q.explanation, ''))) = 0
  and (select count(*) from question_options o where o.question_id = q.id) = 1
  and length(btrim((select o.content from question_options o where o.question_id = q.id limit 1))) > 0;

-- 4b. Objective (2+ options with a key) or theory (everything else). The triggers from
--     migration 0007 keep this true from now on; this brings existing rows into line.
update questions q
set type = question_served_as(q.id)
where q.type in ('mcq', 'theory')
  and q.type <> question_served_as(q.id);

-- ==================== 5. COPIES ====================

-- "The same question" = same subject, same text and same options. Many English questions
-- share an instruction as their text and differ only in the options; those are different.
create temporary table if not exists repair_copies on commit drop as
with keyed as (
  select q.id, q.status, q.created_at, q.type,
         t.subject_id,
         lower(regexp_replace(btrim(q.stem), '\s+', ' ', 'g')) as stem_key,
         (select coalesce(string_agg(lower(btrim(o.content)), ' | ' order by lower(btrim(o.content))), '')
            from question_options o where o.question_id = q.id) as options_key,
         length(btrim(coalesce(q.explanation, ''))) > 0 as has_explanation
  from questions q
  join topics t on t.id = q.topic_id
  where q.status in ('draft', 'review', 'approved', 'published')
    and length(btrim(coalesce(q.stem, ''))) > 0
),
ranked as (
  select k.*,
         first_value(k.id) over w as keep_id,
         row_number() over w as copy_rank
  from keyed k
  window w as (
    partition by k.subject_id, k.stem_key, k.options_key
    -- the copy that is already live wins, then one that can be marked, then one with an
    -- explanation, then the oldest
    order by (k.status = 'published') desc, (k.type <> 'theory') desc, k.has_explanation desc, k.created_at, k.id
  )
)
select id as copy_id, keep_id from ranked where copy_rank > 1;

-- The kept copy takes the explanation if it has none …
update questions keep
set explanation = donor.explanation
from (
  select distinct on (c.keep_id) c.keep_id, q.explanation
  from repair_copies c
  join questions q on q.id = c.copy_id
  where length(btrim(coalesce(q.explanation, ''))) > 0
  order by c.keep_id, length(q.explanation) desc
) donor
where keep.id = donor.keep_id
  and length(btrim(coalesce(keep.explanation, ''))) = 0;

-- … the answer key if it has none (options are matched by their text) …
with donor as (
  select distinct on (c.keep_id) c.keep_id, c.copy_id
  from repair_copies c
  where exists (select 1 from question_options o where o.question_id = c.copy_id and o.is_correct)
    and not exists (select 1 from question_options o where o.question_id = c.keep_id and o.is_correct)
  order by c.keep_id, c.copy_id
)
update question_options ko
set is_correct = true
from donor d
join question_options co on co.question_id = d.copy_id and co.is_correct
where ko.question_id = d.keep_id
  and lower(btrim(ko.content)) = lower(btrim(co.content))
  and not ko.is_correct;

-- … the year if it has none …
update questions keep
set year = donor.year
from (
  select c.keep_id, max(q.year) as year
  from repair_copies c join questions q on q.id = c.copy_id
  where q.year is not null
  group by c.keep_id
) donor
where keep.id = donor.keep_id and keep.year is null;

-- … and every source credit the copies carried, so each source is still credited.
insert into question_sources (question_id, source, licence, reference, url)
select distinct c.keep_id, s.source, s.licence, s.reference, s.url
from repair_copies c
join question_sources s on s.question_id = c.copy_id
where not exists (
  select 1 from question_sources k
  where k.question_id = c.keep_id and k.source = s.source
    and coalesce(k.reference, '') = coalesce(s.reference, '')
);

insert into question_reviews (question_id, decision, note)
select c.copy_id, 'reject',
       'Bank repair: exact copy, merged into ' || coalesce(k.bank_code, k.id::text)
from repair_copies c
join questions k on k.id = c.keep_id;

update questions q
set status = 'archived'
from repair_copies c
where q.id = c.copy_id;

-- ==================== 6. BRING BACK WHAT THE OLD CLEAN-UP ARCHIVED ====================

-- The earlier ops/qa-fixes.sql archived university course papers because no exam offered
-- them. They have a home now. Only questions archived before this script replaced that
-- one are brought back, and never one that carries a 'reject' review (a takedown, a
-- learner report or a merged copy) — so a question withdrawn on purpose stays withdrawn.
update questions q
set status = 'draft'
from topics t
join subjects s on s.id = t.subject_id
where q.topic_id = t.id
  and q.status = 'archived'
  and s.code in ('GST', 'UNC')
  and q.updated_at < timestamptz '2026-12-15 00:00:00+01'
  and not exists (
    select 1 from question_reviews r where r.question_id = q.id and r.decision = 'reject'
  );

commit;

-- ---------- what the bank looks like now (read-only) ----------
select
  case
    when length(btrim(coalesce(q.stem, ''))) = 0 then '4. no question text (cannot be shown — fix in Admin)'
    when q.type <> 'theory' then '1. objective — marked automatically'
    when (select count(*) from question_options o where o.question_id = q.id) >= 2
      then '3. theory practice — has options but no answer key on file'
    when length(btrim(coalesce(q.explanation, ''))) > 0 then '2. theory practice — with a marking guide'
    else '2. theory practice — no marking guide yet'
  end as how_it_is_served,
  count(*) as questions
from questions q
where q.status <> 'archived'
group by 1
union all
select '5. archived (merged copies and withdrawn questions)', count(*)
from questions where status = 'archived'
order by 1;

-- Now run ops/publish-all.sql.

-- <<<<<<<<<<<<<<<<<<<<  ops/bank-repair.sql  <<<<<<<<<<<<<<<<<<<<

-- >>>>>>>>>>>>>>>>>>>>  ops/publish-all.sql  >>>>>>>>>>>>>>>>>>>>

-- ============================================================
-- AceMinds — publish the whole question bank
--
-- Owner decisions: 12 December 2026 — publish material from every source;
-- 13 December 2026 — nothing in the bank is to be wasted. This script does not look at
-- where a question came from.
--
-- Run migrations 0006 and 0007 and ops/bank-repair.sql first (or run ops/go-live.sql,
-- which is all of them in order). Safe to run again: a second run publishes nothing new.
--
-- Every question that has text is published:
--   - 2+ options with an answer key → objective: topic practice and mock exams;
--   - anything else                 → theory practice, self-marked (essay questions, and
--                                     objective questions whose key is not on file).
-- The database decides which of the two a question is at the moment it is published
-- (trigger from migration 0007), so an unmarkable question can never reach a marked exam.
--
-- A question stays unpublished ONLY when:
--   1. it has no text at all (there is nothing to show);
--   2. it is an exact copy of another question (ops/bank-repair.sql merges these — if you
--      see any here, run it);
--   3. it sits under a subject no exam offers (ops/bank-repair.sql moves these — same).
-- Archived questions are not touched: archiving is how a question is withdrawn on purpose.
-- ============================================================

-- ---------- the rules, in one place ----------
drop view if exists publish_review;

create view publish_review
with (security_invoker = true) as
with q as (
  select
    q.id,
    q.bank_code,
    q.status,
    q.type,
    q.stem,
    q.created_at,
    upper(sub.code) as subject_code,
    exists (select 1 from exam_subjects es where es.subject_id = sub.id) as subject_offered,
    lower(regexp_replace(btrim(q.stem), '\s+', ' ', 'g')) as stem_key,
    (select coalesce(string_agg(lower(btrim(o.content)), ' | ' order by lower(btrim(o.content))), '')
       from question_options o where o.question_id = q.id) as options_key
  from questions q
  join topics t on t.id = q.topic_id
  join subjects sub on sub.id = t.subject_id
  where q.status in ('draft', 'review', 'approved', 'published')
),
ranked as (
  select q.*,
         row_number() over (
           partition by subject_code, stem_key, options_key
           order by (status = 'published') desc, (type <> 'theory') desc, created_at, id
         ) as copy_rank
  from q
)
select
  id, bank_code, status, type, subject_code, stem,
  case
    when length(btrim(coalesce(stem, ''))) = 0 then 'no question text'
    when not subject_offered then 'subject no exam offers (run ops/bank-repair.sql)'
    when copy_rank > 1 then 'exact copy of another question (run ops/bank-repair.sql)'
    else null
  end as left_out_because
from ranked;

revoke all on publish_review from anon, authenticated;

-- ---------- publish ----------
begin;

set local statement_timeout = '15min';

with published as (
  update questions q
  set status = 'published', updated_at = now()
  from publish_review r
  where q.id = r.id
    and r.status <> 'published'
    and r.left_out_because is null
  returning q.id
)
insert into question_reviews (question_id, reviewer_id, decision, note)
select id, auth.uid(), 'approve',
       'Bulk publish ' || to_char(now(), 'YYYY-MM-DD') || ': whole bank, all sources (ops/publish-all.sql)'
from published;

-- Questions that were already live before migration 0007 never passed through its
-- publish trigger. File them the same way: no answer key → theory practice.
update questions q
set type = question_served_as(q.id)
where q.status = 'published'
  and q.type in ('mcq', 'theory')
  and q.type <> question_served_as(q.id);

commit;

-- ---------- result ----------
-- What is live and how it is served, then anything left out and why.
select outcome, questions from (
  select 1 as ord, 'LIVE — objective (practice and mock exams)' as outcome, count(*) as questions
  from questions where status = 'published' and type <> 'theory'
  union all
  select 2, 'LIVE — theory practice, with a marking guide', count(*)
  from questions q
  where q.status = 'published' and q.type = 'theory'
    and length(btrim(coalesce(q.explanation, ''))) > 0
    and (select count(*) from question_options o where o.question_id = q.id) < 2
  union all
  select 3, 'LIVE — theory practice, no marking guide yet (Admin → Bank health)', count(*)
  from questions q
  where q.status = 'published' and q.type = 'theory'
    and length(btrim(coalesce(q.explanation, ''))) = 0
    and (select count(*) from question_options o where o.question_id = q.id) < 2
  union all
  select 4, 'LIVE — theory practice, options but no answer key (Admin → Needs an answer)', count(*)
  from questions q
  where q.status = 'published' and q.type = 'theory'
    and (select count(*) from question_options o where o.question_id = q.id) >= 2
  union all
  select 5, 'LIVE — total', count(*) from questions where status = 'published'
  union all
  select 6, 'NOT LIVE — ' || left_out_because, count(*)
  from publish_review
  where status <> 'published' and left_out_because is not null
  group by left_out_because
  union all
  select 7, 'ARCHIVED — merged copies and withdrawn questions (untouched)', count(*)
  from questions where status = 'archived'
) r
order by ord, outcome;

-- ---------- optional follow-ups (run one at a time) ----------
-- Live questions per subject, objective and theory:
--   select * from published_question_split() order by 1;
--
-- Live questions per source:
--   select s.source, count(*) as live
--   from question_sources s join questions q on q.id = s.question_id
--   where q.status = 'published' group by 1 order by 2 desc;
--
-- The questions that are not live, to fix in the Admin screen:
--   select left_out_because, subject_code, bank_code, left(stem, 100) as stem
--   from publish_review where status <> 'published' and left_out_because is not null
--   order by 1, 2 limit 500;
--
-- To withdraw everything from one source later (takedown request):
--   docs/10-aceminds-operations-runbook.md §5.

-- <<<<<<<<<<<<<<<<<<<<  ops/publish-all.sql  <<<<<<<<<<<<<<<<<<<<
