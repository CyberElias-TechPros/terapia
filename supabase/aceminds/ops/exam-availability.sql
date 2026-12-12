-- ============================================================
-- AceMinds — exam readiness and the on/off switch
--
-- `exam_types.available` is what the app reads: an exam that is switched off shows as
-- "Coming soon" at onboarding. No deploy is needed — the change is live at once.
-- ============================================================

-- ---------- readiness report (read-only) ----------
-- Launch bar (docs/09 §D4): an exam is ready when at least 5 of its subjects have 50 or
-- more published questions, including every compulsory subject.
with counts as (
  select subject_code, question_count from published_question_counts()
)
select
  b.code || ' ' || t.name as exam,
  t.available as switched_on,
  count(es.subject_id) as subjects_offered,
  count(*) filter (where coalesce(c.question_count, 0) >= 50) as subjects_with_50_plus,
  coalesce(sum(c.question_count), 0) as published_questions,
  case t.code
    when 'UTME'  then bool_or(s.code = 'ENG'   and coalesce(c.question_count, 0) >= 60)
    when 'SSCE'  then bool_or(s.code = 'ENG'   and coalesce(c.question_count, 0) >= 50)
                  and bool_or(s.code = 'MTH'   and coalesce(c.question_count, 0) >= 50)
    when 'PUTME' then bool_or(s.code = 'PUTME' and coalesce(c.question_count, 0) >= 50)
  end as compulsory_ready,
  (count(*) filter (where coalesce(c.question_count, 0) >= 50) >= 5) as meets_subject_bar
from exam_types t
join exam_boards b on b.id = t.board_id
left join exam_subjects es on es.exam_type_id = t.id
left join subjects s on s.id = es.subject_id
left join counts c on c.subject_code = upper(s.code)
group by b.code, t.id, t.name, t.code, t.available
order by b.code;

-- Does each exam have an active mock template? (No template → the app says mock exams
-- for that exam are not ready and offers topic practice instead.)
select b.code || ' ' || t.name as exam, m.title, m.active, m.question_count, m.duration_seconds
from exam_types t
join exam_boards b on b.id = t.board_id
left join mock_templates m on m.exam_type_id = t.id
order by b.code, m.created_at;

-- ---------- switches ----------
-- Run ONE line when the report above says the exam is ready. Set false to switch it off.

-- update exam_types set available = true where code = 'SSCE'
--   and board_id = (select id from exam_boards where code = 'WAEC');

-- update exam_types set available = true where code = 'SSCE'
--   and board_id = (select id from exam_boards where code = 'NECO');

-- update exam_types set available = true where code = 'PUTME'
--   and board_id = (select id from exam_boards where code = 'UNI');
