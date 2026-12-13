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
