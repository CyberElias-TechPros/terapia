-- ============================================================
-- AceMinds — questions that seem to need a picture, a specimen or a passage (read-only)
--
-- How to use: Supabase → SQL Editor → paste this whole file → Run. It changes nothing.
-- The app cannot show a picture with a question yet, so a question that says "in the
-- diagram" or "identify specimen K" cannot be answered. This lists counts and samples so
-- that a rule for withdrawing them can be written without catching "figure of speech" or
-- "the image formed by a mirror".
-- ============================================================

with q as (
  select x.bank_code, s.code as subject, x.type::text as type,
         case when x.type = 'theory' then 'theory' else 'objective' end as kind,
         regexp_replace(x.stem, '\s+', ' ', 'g') as stem,
         md5(x.bank_code) as pick
  from questions x
  join topics t on t.id = x.topic_id
  join subjects s on s.id = t.subject_id
  where x.status = 'published'
    and not exists (select 1 from question_assets a where a.question_id = x.id)
),
f as (
  select *,
    stem ~* '\mspecimens?\M' as specimen,
    stem ~* '\m(in|from|on|using|use|study|consider|observe) the (diagram|figure|sketch|illustration|picture|graph|chart|map|table)s?\M'
      or stem ~* '\mthe (diagram|figure|sketch|illustration|picture|graph|chart|map|table)s? (above|below|shown|shows?|represents?|illustrates?|is a|is an)\M'
      or stem ~* '\m(above|below|following|accompanying) (diagram|figure|sketch|illustration|picture|graph|chart|map|table)s?\M'
      or stem ~* '\m(diagram|figure|sketch|illustration|picture|graph|chart|map|table)s? (above|below|shown)\M'
      or stem ~* '\m(shown|illustrated|labell?ed|represented) (above|below|in the (diagram|figure|sketch))\M'
      or stem ~* '\m(figure|fig\.?) ?[0-9]' as picture,
    stem ~* '\mdiagrams?\M' as diagram_word,
    stem ~* '\m(draw|sketch|construct|make)\M[^.?]{0,80}\m(diagram|graph|chart|map|sketch)s?\M' as asks_to_draw,
    stem ~* '\m(the|this|above|following) passage\M' as passage
  from q
),
g as (
  select *,
    case when specimen then 'specimen'
         when picture then 'picture'
         when diagram_word and not asks_to_draw then 'diagram word only'
         when passage then 'passage'
    end as needs
  from f
),
s as (
  select *, row_number() over (partition by kind, needs order by pick) as n from g where needs is not null
)
select what, result
from (
  select 1 as ord, 'COUNT ' || kind || ' — ' || needs as what, count(*)::text as result
  from g where needs is not null group by kind, needs
  union all
  select 2, 'COUNT BY SUBJECT ' || subject || ' — ' || kind, count(*)::text
  from g where needs in ('specimen', 'picture') group by subject, kind
  union all
  select 3, 'COUNT objective with a theory-paper code (waec-…-na-…)', count(*)::text
  from g where kind = 'objective' and bank_code ~ '^waec-[a-z0-9]+-na-'
  union all
  select 3, 'COUNT objective with the examiner''s report in the text', count(*)::text
  from g where kind = 'objective'
    and stem ~ '(_{30,}|\m(Observations?|OBSERVATIONS?)\M(\s*:|\s*$|\s+[A-Z(])|\m[Tt]he Chief Examiner\M)'
  union all
  select 3, 'COUNT objective asked to draw (not counted as needing a picture)', count(*)::text
  from g where kind = 'objective' and asks_to_draw
  union all
  select 4, 'SAMPLE ' || kind || ' — ' || needs || ' — ' || bank_code, left(stem, 260)
  from s
  where (kind = 'objective' and n <= case needs when 'picture' then 25 when 'diagram word only' then 12 when 'passage' then 10 else 6 end)
     or (kind = 'theory' and n <= case needs when 'picture' then 8 when 'specimen' then 5 else 4 end)
) x
order by ord, what;
