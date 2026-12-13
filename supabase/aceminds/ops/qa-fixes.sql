-- ============================================================
-- AceMinds — one-off clean-up of import leftovers
--
-- Nothing is deleted. Questions that cannot be shown are ARCHIVED (reversible from the
-- Admin screen); misfiled topics are moved to the subject they belong to.
-- Review the preview, then run the transaction.
-- ============================================================

-- ---------- preview (read-only) ----------
-- Subjects the app does not offer, with what hangs off them:
select s.code, s.name,
       (select count(*) from topics t where t.subject_id = s.id) as topics,
       (select count(*) from questions q join topics t on t.id = q.topic_id where t.subject_id = s.id) as questions,
       (select count(*) from questions q join topics t on t.id = q.topic_id
         where t.subject_id = s.id and q.status = 'published') as published
from subjects s
where upper(s.code) not in (
  'ENG','MTH','PHY','CHM','BIO','ECO','GOV','LIT','ACC','AGR','ARA','ART','CIV','COM','CRK','CST',
  'FRE','GEO','HAU','HEC','HIS','IGB','INS','ISL','MUS','PHE','YOR','PUTME'
)
order by s.code;

-- Topics filed under the wrong subject (verified by hand on 2026-12-12):
select t.code, t.name, s.code as current_subject
from topics t join subjects s on s.id = t.subject_id
where t.code in (
  'crk-islamic-history', 'crk-quran',
  'com-crop-production', 'com-nigerian-government', 'com-political-concepts',
  'com-company-accounts', 'acc-financial-economics'
);

-- ---------- fixes ----------
begin;

-- 1. University course-code "subjects" (BFN, BI0, BUS, GEN, IRS, GST …) are not secondary
--    school content. Archive whatever is not already archived so it can never be served.
update questions q
set status = 'archived', updated_at = now()
from topics t
join subjects s on s.id = t.subject_id
where q.topic_id = t.id
  and q.status <> 'archived'
  and upper(s.code) not in (
    'ENG','MTH','PHY','CHM','BIO','ECO','GOV','LIT','ACC','AGR','ARA','ART','CIV','COM','CRK','CST',
    'FRE','GEO','HAU','HEC','HIS','IGB','INS','ISL','MUS','PHE','YOR','PUTME'
  );

-- 2. Move misfiled topics to the right subject. Skipped automatically when the target
--    subject already has a topic of the same name (unique (subject_id, name)) — those few
--    need merging by hand in the Admin screen.
with moves (topic_code, target_subject) as (
  values
    ('crk-islamic-history',     'ISL'),
    ('crk-quran',               'ISL'),
    ('com-crop-production',     'AGR'),
    ('com-nigerian-government', 'GOV'),
    ('com-political-concepts',  'GOV'),
    ('com-company-accounts',    'ACC'),
    ('acc-financial-economics', 'ECO')
)
update topics t
set subject_id = target.id
from moves m
join subjects target on target.code = m.target_subject
where t.code = m.topic_code
  and t.subject_id <> target.id
  and not exists (
    select 1 from topics clash where clash.subject_id = target.id and clash.name = t.name
  );

-- 3. Live questions that cannot be marked go back to draft for a human to fix:
--    not exactly one correct option, or fewer than 2 options.
update questions q
set status = 'draft', updated_at = now()
where q.status = 'published'
  and (
    (select count(*) from question_options o where o.question_id = q.id and o.is_correct) <> 1
    or (select count(*) from question_options o where o.question_id = q.id) < 2
  );

commit;

-- Now run ops/publish-all.sql, then ops/qa-checks.sql (PART 1 should return 0 rows).
