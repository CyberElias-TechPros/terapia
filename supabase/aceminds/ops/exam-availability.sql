-- ============================================================
-- AceMinds — exam readiness report and the on/off switch
--
-- `exam_types.available` is what the app reads: an exam that is switched off shows as
-- "Coming soon" at onboarding. No deploy is needed — the change is live at once.
--
-- Owner decision, 13 December 2026: every exam is ON (migration 0007 switches them on).
-- The report below shows how much content stands behind each one; the switches at the
-- bottom are there in case an exam ever has to be taken off sale.
-- ============================================================

-- ---------- readiness report (read-only) ----------
-- "Objective" questions feed topic practice and mock exams; "theory" questions feed
-- theory practice. A subject with fewer objective questions than its mock paper needs
-- simply gets a shorter mock with a proportionally shorter clock.
with counts as (
  select subject_code, objective_count, theory_count from published_question_split()
)
select
  b.code || ' ' || t.name as exam,
  t.available as switched_on,
  count(es.subject_id) as subjects_offered,
  count(*) filter (where coalesce(c.objective_count, 0) + coalesce(c.theory_count, 0) > 0) as subjects_with_content,
  count(*) filter (where coalesce(c.objective_count, 0) >= 50) as subjects_with_50_plus_objective,
  coalesce(sum(c.objective_count), 0) as objective_questions,
  coalesce(sum(c.theory_count), 0) as theory_questions,
  case t.code
    when 'UTME'  then bool_or(s.code = 'ENG'   and coalesce(c.objective_count, 0) >= 60)
    when 'SSCE'  then bool_or(s.code = 'ENG'   and coalesce(c.objective_count, 0) >= 50)
                  and bool_or(s.code = 'MTH'   and coalesce(c.objective_count, 0) >= 50)
    when 'PUTME' then bool_or(s.code = 'PUTME' and coalesce(c.objective_count, 0) >= 20)
    when 'UGRAD' then bool_or(coalesce(c.objective_count, 0) + coalesce(c.theory_count, 0) > 0)
  end as compulsory_papers_have_content
from exam_types t
join exam_boards b on b.id = t.board_id
left join exam_subjects es on es.exam_type_id = t.id
left join subjects s on s.id = es.subject_id
left join counts c on c.subject_code = upper(s.code)
group by b.code, t.id, t.name, t.code, t.available
order by b.code, t.code;

-- Per subject: what each one holds.
select * from published_question_split() order by subject_code;

-- Does each exam have an active mock template? (No template → the app says mock exams
-- for that exam are not ready and offers topic practice instead.)
select b.code || ' ' || t.name as exam, m.title, m.active, m.question_count, m.duration_seconds
from exam_types t
join exam_boards b on b.id = t.board_id
left join mock_templates m on m.exam_type_id = t.id
order by b.code, m.created_at;

-- ---------- switches ----------
-- All exams are on. To take one off sale, run ONE line with `false`; `true` puts it back.

-- update exam_types set available = false where code = 'SSCE'
--   and board_id = (select id from exam_boards where code = 'WAEC');

-- update exam_types set available = false where code = 'SSCE'
--   and board_id = (select id from exam_boards where code = 'NECO');

-- update exam_types set available = false where code = 'PUTME'
--   and board_id = (select id from exam_boards where code = 'UNI');

-- update exam_types set available = false where code = 'UGRAD'
--   and board_id = (select id from exam_boards where code = 'UNI');
