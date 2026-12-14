-- ============================================================
-- AceMinds — content checks (read-only)
--
-- PART 1 must return 0 rows: each row is something the app cannot use properly.
--        ops/bank-repair.sql followed by ops/publish-all.sql clears all of them.
-- PART 2 is a work list. The whole bank is live, so some questions have rough edges.
--        Work through these in Admin → Bank health over time; they do not block anything.
-- ============================================================

-- ==================== PART 1 — must be 0 rows ====================

-- QA-1  A live OBJECTIVE question must be markable: 2+ options and at least one marked
--       correct. (A question without a key is served as theory practice instead; the
--       triggers from migration 0007 file it there automatically.)
select 'QA-1 objective question that cannot be marked' as rule, q.bank_code,
       count(o.id) as options, count(*) filter (where o.is_correct) as correct_options
from questions q
left join question_options o on o.question_id = q.id
where q.status = 'published' and q.type <> 'theory'
group by q.id, q.bank_code
having count(o.id) < 2 or count(*) filter (where o.is_correct) < 1;

-- QA-12 A live question must have text.
select 'QA-12 live question with no text' as rule, q.bank_code
from questions q
where q.status = 'published' and length(btrim(coalesce(q.stem, ''))) = 0;

-- QA-7  Every topic must sit under a subject that an exam offers, or no student can
--       reach its questions.
select 'QA-7 subject no exam offers' as rule, s.code as subject, count(q.id) as questions
from topics t
join subjects s on s.id = t.subject_id
left join questions q on q.topic_id = t.id and q.status <> 'archived'
where not exists (select 1 from exam_subjects es where es.subject_id = s.id)
group by s.code;

-- QA-8  The same question must not be live twice within a subject. "Same" means the same
--       text AND the same options — many English questions share an instruction as their
--       text and differ only in the options, and those are different questions.
with keyed as (
  select q.id, q.stem, upper(s.code) as subject,
         lower(regexp_replace(btrim(q.stem), '\s+', ' ', 'g')) as stem_key,
         (select coalesce(string_agg(lower(btrim(o.content)), ' | ' order by lower(btrim(o.content))), '')
            from question_options o where o.question_id = q.id) as options_key
  from questions q
  join topics t on t.id = q.topic_id
  join subjects s on s.id = t.subject_id
  where q.status = 'published'
)
select 'QA-8 exact copy' as rule, subject, count(*) as copies, left(min(stem), 80) as stem
from keyed
group by subject, stem_key, options_key
having count(*) > 1;

-- QA-9  Subject codes are upper-case and unique ignoring case (the API upper-cases lookups).
select 'QA-9 subject code case' as rule, code from subjects where code <> upper(code);

-- QA-10 Every exam that is switched on has subjects and an active mock paper.
select 'QA-10 exam without subjects or mock paper' as rule, b.code || '/' || t.code as exam
from exam_types t
join exam_boards b on b.id = t.board_id
where t.available
  and (
    not exists (select 1 from exam_subjects es where es.exam_type_id = t.id)
    or not exists (select 1 from mock_templates m where m.exam_type_id = t.id and m.active)
  );

-- QA-13 A question that is not archived and has text should be live (nothing held back).
select 'QA-13 usable question not live' as rule, q.bank_code, q.status
from questions q
where q.status in ('draft', 'review', 'approved')
  and length(btrim(coalesce(q.stem, ''))) > 0;

-- QA-16 A marking guide must not be a sentence that only says there is none. An empty
--       guide is honest (the app says so, and PART 2 lists it); this placeholder is not.
select 'QA-16 marking guide that only says the answer is not recorded' as rule, q.bank_code
from questions q
where q.status = 'published'
  and q.explanation ~* '^\s*(noun exam question\s*[—–-]\s*)?answer not recorded\M.{0,40}$';

-- QA-17 A WAEC theory question must not carry the examiner's report in its text (it often
--       gives the answers away). ops/bank-repair.sql section 2h moves it out.
select 'QA-17 examiner''s report inside the question text' as rule, q.bank_code
from questions q
where q.status = 'published'
  and q.bank_code ~ '^waec-'
  and not exists (select 1 from question_options o where o.question_id = q.id)
  and q.stem ~ '(_{30,}|\m(Observations?|OBSERVATIONS?)\M(\s*:|\s*$|\s+[A-Z(])|\mobservations?\M\s+[A-Z]|\m(Comments|COMMENTS)\M(\s*:|\s*$|\s+[A-Z(])|\m[Tt]he Chief Examiner\M)';

-- ==================== PART 2 — work list (rows expected) ====================

-- QA-14 The fix queues, per subject. These are the same lists as Admin → Bank health.
--         needs_key      — has options but no answer key on file (served as theory until
--                          someone sets the key; one tap in Admin)
--         no_guide       — essay question with no marking guide yet
--         no_explanation — objective question with no explanation
--         no_text        — nothing to show; cannot be live until the text is written
with q as (
  select upper(s.code) as subject, q.id,
         length(btrim(coalesce(q.stem, ''))) = 0 as no_text,
         length(btrim(coalesce(q.explanation, ''))) = 0 as no_explanation,
         (select count(*) from question_options o where o.question_id = q.id) as options,
         (select count(*) from question_options o where o.question_id = q.id and o.is_correct) as correct
  from questions q
  join topics t on t.id = q.topic_id
  join subjects s on s.id = t.subject_id
  where q.status <> 'archived'
)
select 'QA-14 fix queues' as rule, subject,
       count(*) filter (where options >= 2 and correct = 0) as needs_key,
       count(*) filter (where options < 2 and no_explanation and not no_text) as no_guide,
       count(*) filter (where options >= 2 and correct >= 1 and no_explanation) as no_explanation,
       count(*) filter (where no_text) as no_text
from q
group by subject
having count(*) filter (where (options >= 2 and correct = 0) or (options < 2 and no_explanation) or no_text) > 0
    or count(*) filter (where options >= 2 and correct >= 1 and no_explanation) > 0
order by subject;

-- QA-15 Objective questions with more than one accepted answer. Marking accepts any of
--       them. Usually an import slip — set the single right answer in Admin.
select 'QA-15 several accepted answers' as rule, q.bank_code,
       string_agg(o.label, ', ' order by o.label) as accepted
from questions q
join question_options o on o.question_id = q.id and o.is_correct
where q.status = 'published' and q.type = 'mcq'
group by q.id, q.bank_code
having count(*) > 1;


-- QA-2  Options that look wrong: fewer than 4, an empty one, or the same text twice.
select 'QA-2 options' as rule, q.bank_code,
       count(o.id) as options,
       count(*) filter (where btrim(o.content) = '') as empty_options,
       count(o.id) - count(distinct lower(btrim(o.content))) as repeated_options
from questions q
left join question_options o on o.question_id = q.id
where q.status = 'published' and q.type <> 'theory'
group by q.id, q.bank_code
having count(o.id) < 4
    or count(*) filter (where btrim(o.content) = '') > 0
    or count(o.id) <> count(distinct lower(btrim(o.content)));

-- QA-3  Question text that looks wrong: very short, leftover HTML, or scraper text.
select 'QA-3 stem text' as rule, q.bank_code, left(q.stem, 80) as stem
from questions q
where q.status = 'published'
  and (
    length(btrim(q.stem)) < 12
    or q.stem ~* '<\s*(div|span|p|br|img|ol|li|table|script)\M'
    or q.stem ~* '(show answer|view answer|click here|&nbsp;|&amp;)'
  );

-- QA-4  Questions that refer to a picture or passage we do not have.
select 'QA-4 missing figure/passage' as rule, q.bank_code, left(q.stem, 80) as stem
from questions q
where q.status = 'published'
  and not exists (select 1 from question_assets a where a.question_id = q.id)
  and (
    q.stem ~* '\m(diagram|figure|graph|chart|map|picture|image)\M.{0,40}\m(above|below|shown|following)\M'
    or q.stem ~* '\m(above|below|following|shown)\M.{0,40}\m(diagram|figure|graph|chart|map|picture|image)\M'
    or (q.stem ~* '\m(the|this) passage\M' and length(q.stem) < 400)
  );

-- QA-5  Live questions with no record of where they came from (cannot be credited on
--       /sources or found again if a rights holder asks for removal).
select 'QA-5 no source' as rule, q.bank_code
from questions q
where q.status = 'published'
  and not exists (
    select 1 from question_sources s
    where s.question_id = q.id and btrim(s.source) <> '' and btrim(coalesce(s.licence, '')) <> ''
  );

-- QA-11 Open learner reports on published questions (triage in Admin → Reports).
select 'QA-11 open report' as rule, q.bank_code, r.reason, r.created_at
from question_reports r
join questions q on q.id = r.question_id
where r.status = 'open' and q.status = 'published';

-- QA-6  What is live, per source. Not a problem list: use it to keep the /sources page and
--       the ledger in docs/07 complete, and to size a takedown request.
select 'QA-6 live per source' as rule, s.source, count(*) as live_questions
from question_sources s
join questions q on q.id = s.question_id
where q.status = 'published'
group by s.source
order by live_questions desc;
