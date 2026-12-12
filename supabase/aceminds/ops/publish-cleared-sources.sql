-- ============================================================
-- AceMinds — publish drafts from licence-cleared sources
--
-- A draft is published only when ALL of these hold:
--   • its source is on the cleared list below (see docs/07 licence ledger)
--   • it sits under a subject the app offers
--   • exactly one correct option, at least 4 options, none empty, none repeated
--   • the stem is clean text and does not depend on a missing figure or passage
--   • it is not a duplicate of another question in the same subject
--
-- These are automated checks, not a substitute for reading the questions. Step 3 gives
-- you a random sample per subject — read it before running step 4.
-- ============================================================

-- ---------- step 1: which sources are in the bank? (read-only) ----------
-- Compare with the licence ledger. Anything not cleared must stay out of the list below.
select s.source, s.licence, count(*) as questions,
       count(*) filter (where q.status = 'published') as published
from question_sources s
join questions q on q.id = s.question_id
group by s.source, s.licence
order by questions desc;

-- ---------- step 2: the candidate set ----------
-- A view keeps the rules in one place for the preview, the sample and the publish.
create or replace view publish_candidates
with (security_invoker = true) as
with scored as (
  select
    q.id,
    q.bank_code,
    q.stem,
    upper(sub.code) as subject_code,
    (select count(*) from question_options o where o.question_id = q.id) as options,
    (select count(*) from question_options o where o.question_id = q.id and o.is_correct) as correct_options,
    (select count(*) from question_options o where o.question_id = q.id and btrim(o.content) = '') as empty_options,
    (select count(distinct lower(btrim(o.content))) from question_options o where o.question_id = q.id) as distinct_options,
    row_number() over (
      partition by upper(sub.code), lower(regexp_replace(q.stem, '\s+', ' ', 'g'))
      -- an already-published copy always wins, so re-runs never publish a second copy
      order by (q.status = 'published') desc, q.created_at, q.id
    ) as copy_rank,
    q.status
  from questions q
  join topics t on t.id = q.topic_id
  join subjects sub on sub.id = t.subject_id
  where q.status in ('draft', 'review', 'approved', 'published')
    -- >>> CLEARED SOURCES — keep identical to QA-6 in qa-checks.sql <<<
    and exists (
      select 1 from question_sources s
      where s.question_id = q.id
        and btrim(coalesce(s.licence, '')) <> ''
        and (
          s.source ilike 'AceMinds%'      -- written by us
          or s.source ilike '%okosodo%'   -- MIT licence
          or s.source ilike '%aloc%'      -- ALOC API terms: attribution, no resale of raw data
        )
    )
    -- …and none of its sources is uncleared
    and not exists (
      select 1 from question_sources s
      where s.question_id = q.id
        and not (s.source ilike 'AceMinds%' or s.source ilike '%okosodo%' or s.source ilike '%aloc%')
    )
)
select id, bank_code, stem, subject_code
from scored
where status <> 'published'
  and copy_rank = 1
  and subject_code in (
    'ENG','MTH','PHY','CHM','BIO','ECO','GOV','LIT','ACC','AGR','ARA','ART','CIV','COM','CRK','CST',
    'FRE','GEO','HAU','HEC','HIS','IGB','INS','ISL','MUS','PHE','YOR','PUTME'
  )
  and correct_options = 1
  and options >= 4
  and empty_options = 0
  and distinct_options = options
  and length(btrim(stem)) >= 12
  and stem !~* '<\s*(div|span|p|br|img|ol|li|table|script)\M'
  and stem !~* '(show answer|view answer|click here|&nbsp;|&amp;)'
  and not (
    not exists (select 1 from question_assets a where a.question_id = scored.id)
    and (
      stem ~* '\m(diagram|figure|graph|chart|map|picture|image)\M.{0,40}\m(above|below|shown|following)\M'
      or stem ~* '\m(above|below|following|shown)\M.{0,40}\m(diagram|figure|graph|chart|map|picture|image)\M'
      or (stem ~* '\m(the|this) passage\M' and length(stem) < 400)
    )
  );

revoke all on publish_candidates from anon, authenticated;

-- How many would be published, per subject:
select subject_code, count(*) as would_publish
from publish_candidates
group by subject_code
order by would_publish desc;

-- ---------- step 3: read a sample (10 random questions per subject) ----------
select subject_code, bank_code, stem, options
from (
  select c.subject_code, c.bank_code, c.stem,
         (select string_agg(o.label || ') ' || o.content || case when o.is_correct then '  ✔' else '' end, E'\n' order by o.position)
            from question_options o where o.question_id = c.id) as options,
         row_number() over (partition by c.subject_code order by random()) as n
  from publish_candidates c
) sample
where n <= 10
order by subject_code, n;

-- ---------- step 4: publish ----------
begin;

with published as (
  update questions q
  set status = 'published', updated_at = now()
  from publish_candidates c
  where q.id = c.id
  returning q.id
)
insert into question_reviews (question_id, reviewer_id, decision, note)
select id, auth.uid(), 'approve',
       'Bulk publish ' || to_char(now(), 'YYYY-MM-DD') || ': cleared source + automated checks (ops/publish-cleared-sources.sql)'
from published;

commit;

-- ---------- step 5: where does the bank stand? ----------
select * from published_question_counts() order by question_count desc;
select count(*) as published_total from questions where status = 'published';
