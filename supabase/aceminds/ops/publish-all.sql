-- ============================================================
-- AceMinds — publish the whole question bank
--
-- Owner decision, 12 December 2026: publish material from every source. This script does
-- not look at where a question came from.
--
-- Paste the whole file into the Supabase SQL Editor and run it once. It is safe to run
-- again (a second run publishes nothing new). Run migration 0006 first.
--
-- A question is left as a draft ONLY when the app could not use it:
--   1. it does not have exactly one option marked correct, or has fewer than 2 options
--      (it cannot be marked);
--   2. it has no question text;
--   3. it is an exact copy — same subject, same text, same options — of a question that
--      is being published (students would just see the same question twice);
--   4. it sits under a subject no exam offers (university course codes left over from
--      imports — no student can reach these).
-- Archived questions are not touched: archiving is how a question is withdrawn on purpose.
-- The last result shows how many were published and how many were left out for each reason.
-- ============================================================

-- ---------- the rules, in one place ----------
create or replace view publish_review
with (security_invoker = true) as
with q as (
  select
    q.id,
    q.bank_code,
    q.status,
    q.stem,
    q.created_at,
    upper(sub.code) as subject_code,
    lower(regexp_replace(btrim(q.stem), '\s+', ' ', 'g')) as stem_key,
    (select count(*) from question_options o where o.question_id = q.id) as options,
    (select count(*) from question_options o where o.question_id = q.id and o.is_correct) as correct_options,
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
           -- a copy that is already live wins, then one that can be marked, then the oldest
           order by (status = 'published') desc,
                    (correct_options = 1 and options >= 2) desc,
                    created_at, id
         ) as copy_rank
  from q
)
select
  id, bank_code, status, subject_code, stem,
  case
    when subject_code not in (
      'ENG','MTH','PHY','CHM','BIO','ECO','GOV','LIT','ACC','AGR','ARA','ART','CIV','COM','CRK','CST',
      'FRE','GEO','HAU','HEC','HIS','IGB','INS','ISL','MUS','PHE','YOR','PUTME','POSTUTME'
    ) then 'subject no exam offers'
    when length(btrim(coalesce(stem, ''))) = 0 then 'no question text'
    when options < 2 or correct_options <> 1 then 'cannot be marked'
    when copy_rank > 1 then 'exact copy of another question'
    else null
  end as left_out_because
from ranked;

revoke all on publish_review from anon, authenticated;

-- ---------- publish ----------
begin;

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

commit;

-- ---------- result ----------
-- One row for what is live, then one row per reason for what was left out.
select 'published (live now)' as outcome, count(*) as questions
from questions where status = 'published'
union all
select 'left out: ' || left_out_because, count(*)
from publish_review
where status <> 'published' and left_out_because is not null
group by left_out_because
union all
select 'archived (withdrawn earlier, untouched)', count(*)
from questions where status = 'archived'
order by 2 desc;

-- ---------- optional follow-ups (run one at a time) ----------
-- Live questions per subject:
--   select upper(s.code) as subject, count(*) as live
--   from questions q join topics t on t.id = q.topic_id join subjects s on s.id = t.subject_id
--   where q.status = 'published' group by 1 order by 2 desc;
--
-- Live questions per source:
--   select s.source, count(*) as live
--   from question_sources s join questions q on q.id = s.question_id
--   where q.status = 'published' group by 1 order by 2 desc;
--
-- The questions that were left out, to fix by hand in the Admin screen:
--   select left_out_because, subject_code, bank_code, left(stem, 100) as stem
--   from publish_review where status <> 'published' and left_out_because is not null
--   order by 1, 2 limit 500;
--
-- To withdraw everything from one source later (takedown request):
--   docs/10-aceminds-operations-runbook.md §5.
