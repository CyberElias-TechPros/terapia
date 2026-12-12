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
--   - It does not publish any question. See ops/publish-cleared-sources.sql.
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
