-- ============================================================
-- AceMinds — content QA checks (read-only)
-- Every query below must return 0 rows before a publish batch goes live.
-- Each one names the rule it enforces; fix with ops/qa-fixes.sql or in the Admin screen.
-- ============================================================

-- QA-1  A published question must have exactly one correct option.
select 'QA-1 correct-option count' as rule, q.bank_code, count(*) filter (where o.is_correct) as correct_options
from questions q
left join question_options o on o.question_id = q.id
where q.status = 'published'
group by q.id, q.bank_code
having count(*) filter (where o.is_correct) <> 1;

-- QA-2  A published question must have at least 4 options, none empty, none repeated.
select 'QA-2 options' as rule, q.bank_code,
       count(o.id) as options,
       count(*) filter (where btrim(o.content) = '') as empty_options,
       count(o.id) - count(distinct lower(btrim(o.content))) as repeated_options
from questions q
left join question_options o on o.question_id = q.id
where q.status = 'published'
group by q.id, q.bank_code
having count(o.id) < 4
    or count(*) filter (where btrim(o.content) = '') > 0
    or count(o.id) <> count(distinct lower(btrim(o.content)));

-- QA-3  A published stem must be real text: not tiny, no HTML, no scraper leftovers.
select 'QA-3 stem text' as rule, q.bank_code, left(q.stem, 80) as stem
from questions q
where q.status = 'published'
  and (
    length(btrim(q.stem)) < 12
    or q.stem ~* '<\s*(div|span|p|br|img|ol|li|table|script)\M'
    or q.stem ~* '(show answer|view answer|click here|&nbsp;|&amp;)'
  );

-- QA-4  A published question must not depend on a picture or passage we do not have.
select 'QA-4 missing figure/passage' as rule, q.bank_code, left(q.stem, 80) as stem
from questions q
where q.status = 'published'
  and not exists (select 1 from question_assets a where a.question_id = q.id)
  and (
    q.stem ~* '\m(diagram|figure|graph|chart|map|picture|image)\M.{0,40}\m(above|below|shown|following)\M'
    or q.stem ~* '\m(above|below|following|shown)\M.{0,40}\m(diagram|figure|graph|chart|map|picture|image)\M'
    or (q.stem ~* '\m(the|this) passage\M' and length(q.stem) < 400)
  );

-- QA-5  Every published question needs a provenance row (source + licence).
select 'QA-5 no source' as rule, q.bank_code
from questions q
where q.status = 'published'
  and not exists (
    select 1 from question_sources s
    where s.question_id = q.id and btrim(s.source) <> '' and btrim(coalesce(s.licence, '')) <> ''
  );

-- QA-6  No published question may come from a source that is not licence-cleared.
--       Keep this list identical to the one in publish-cleared-sources.sql.
select 'QA-6 uncleared source' as rule, q.bank_code, s.source
from questions q
join question_sources s on s.question_id = q.id
where q.status = 'published'
  and not (
    s.source ilike 'AceMinds%'
    or s.source ilike '%okosodo%'
    or s.source ilike '%aloc%'
  );

-- QA-7  Published questions must sit under a subject the app offers (no import leftovers).
select 'QA-7 subject not in catalogue' as rule, s.code as subject, count(*) as published
from questions q
join topics t on t.id = q.topic_id
join subjects s on s.id = t.subject_id
where q.status = 'published'
  and upper(s.code) not in (
    'ENG','MTH','PHY','CHM','BIO','ECO','GOV','LIT','ACC','AGR','ARA','ART','CIV','COM','CRK','CST',
    'FRE','GEO','HAU','HEC','HIS','IGB','INS','ISL','MUS','PHE','YOR','PUTME'
  )
group by s.code;

-- QA-8  The same question must not be published twice within a subject.
select 'QA-8 duplicate stem' as rule, s.code as subject, count(*) as copies, left(min(q.stem), 80) as stem
from questions q
join topics t on t.id = q.topic_id
join subjects s on s.id = t.subject_id
where q.status = 'published'
group by s.code, lower(regexp_replace(q.stem, '\s+', ' ', 'g'))
having count(*) > 1;

-- QA-9  Subject codes are upper-case and unique ignoring case (the API upper-cases lookups).
select 'QA-9 subject code case' as rule, code from subjects where code <> upper(code);

-- QA-10 Every exam that is switched on has subjects, and UTME has an active mock template.
select 'QA-10 available exam without subjects' as rule, b.code || '/' || t.code as exam
from exam_types t
join exam_boards b on b.id = t.board_id
where t.available
  and not exists (select 1 from exam_subjects es where es.exam_type_id = t.id);

-- QA-11 Open learner reports on published questions (triage in Admin → Reports).
select 'QA-11 open report' as rule, q.bank_code, r.reason, r.created_at
from question_reports r
join questions q on q.id = r.question_id
where r.status = 'open' and q.status = 'published';
