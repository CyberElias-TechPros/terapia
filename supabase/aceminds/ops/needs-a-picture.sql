-- ============================================================
-- AceMinds — withdraw questions that need a picture, a specimen or a passage we do not have
--
-- How to use: Supabase → SQL Editor → paste this whole file → Run. Safe to run again.
-- Run it after ops/go-live.sql, and again after any import.
--
-- A question can now carry pictures (migration 0011; Admin → Edit question → Pictures), but
-- the imported bank came with none. A question that says "in the diagram
-- above", "the part labelled II", "identify specimen K" or "as used in the passage" (with
-- no passage in its text) cannot be answered, and in a mock exam it costs the learner a
-- mark for nothing. This file archives those questions with a note that says why.
--
-- It reads the wording, so it is a judgement, tuned on samples from the live bank
-- (14 December 2026; a first run withdrew 651, and its samples added "Table 3", "the mapped
-- area", "complete the table" with no figures, and "The reaction above …" as first words). It leaves alone: questions that ask the learner to draw ("draw a
-- Venn diagram", "with the aid of a diagram"), tables typed out in the question, a quoted
-- extract followed by "in the above passage", "figure of speech", "significant figures"
-- and "the image formed by a mirror". It will sometimes withdraw a question that could
-- have been answered ("the food chain illustrated below: J-K-L"), and miss one that
-- could not. The result lists what was withdrawn and samples of what is still live.
--
-- A question that has a picture on file (question_assets) is never touched. To bring ONE
-- question back: Admin → Archived → Edit → add its picture → move it to Published. To bring
-- them ALL back without pictures (not advised):
--   update questions q set status = 'draft' from question_reviews r
--   where r.question_id = q.id and r.note like 'Withdrawn: needs %' and q.status = 'archived';
--   delete from question_reviews where note like 'Withdrawn: needs %';
-- then run ops/go-live.sql.
-- ============================================================

create or replace function pg_temp.needs_picture(p text)
returns text
language plpgsql
immutable
as $$
declare
  s text := regexp_replace(
    regexp_replace(coalesce(p, ''), '\s+', ' ', 'g'),
    '(figures? of speech|(periodic|water|truth|times|multiplication|league) tables?|table (salt|tennis|of contents))', 'x.x.', 'gi');
  draws boolean;
  -- Digits that are data, not mark tags or question numbers.
  digits int := length(regexp_replace(
    regexp_replace(coalesce(p, ''), '([\[(]\s*[0-9]+\s*marks?\s*[\])]|Question\s*[0-9]+)', '', 'gi'),
    '[^0-9]', '', 'g'));
  thing constant text := '(diagram|figure|sketch|illustration|picture|map)s?';
  chart constant text := '(graph|chart|histogram|table)s?';
begin
  if s ~* '\mspecimens?\M' then
    return 'a specimen';
  end if;
  if s ~* '\myou are provided with\M' or s ~* '\mcarry out the following (exercises?|tests?|experiments?)\M' then
    return 'laboratory materials';
  end if;

  -- Something the question points at: "the diagram above", "Figure 8", "the part labelled II".
  if s ~* ('\m(in|from|on|using|use|study|consider|observe) (the|this) ([a-z]+ ){0,2}' || thing || '\M')
     or s ~* ('\m(the|this) ([a-z]+ ){0,2}' || thing || ' (above|below|shown|shows?|represents?|illustrates?|illustrated|is a|is an)\M')
     or s ~* ('\m(above|below|accompanying) ' || thing || '\M')
     or s ~* ('\m' || thing || ' ([a-z]+ ){0,4}(above|below|shown)\M')
     or s ~* '\m(shown|illustrated|labell?ed|represented|marked) (above|below)\M'
     or s ~* '\m(above|below) (illustrated|shown|represented)\M'
     or s ~* '\m(mapped area|map extract)\M'
     or s ~* ('\m(shown|given|illustrated|represented) in the ([a-z]+ ){0,2}' || thing || '\M')
     or s ~* '\mrepresents? the diagram\M'
     or s ~* '\mthe illustrated [a-z]'
     or s ~ '\millustrated by [A-Z]\M'
     or s ~ '\m(Figure|Fig\.?) ?[0-9]'
     or s ~ '\mDiagrams? [A-Z]\M'
     or s ~ '\m(parts?|structures?|organs?|regions?|areas?|points?|layers?|zones?|[Dd]iagrams?|figures?|features?|stages?) (labell?ed|marked) [A-Z0-9]'
  then
    return 'a diagram or picture';
  end if;

  -- "Draw a graph … use the graph to solve" asks the learner to make the picture.
  draws := s ~* '\m(draw|plot|sketch|construct|illustrate|represent|make)\M[^.?]{0,80}\m(diagram|graph|chart|histogram|map|sketch|drawing)s?\M'
        or s ~* '\mwith the aid of (a |an )?([a-z-]+ ){0,3}(diagram|sketch|graph)s?\M';
  if not draws then
    if s ~* '\m(this|the following) ((?!is |are |was |not )[a-z]+ ){0,3}diagrams?\M' then
      return 'a diagram or picture';
    end if;
    -- A table or chart is often typed out in the question; many digits mean the data is there.
    if digits < 8
       and (s ~* ('\m(the|this) ([a-z]+ ){0,2}' || chart || ' (above|below|shown|shows?)\M')
         or s ~* ('\m(above|below) ' || chart || '\M')
         or s ~* ('\m' || chart || ' (above|below|shown)\M')
         or s ~* '\m(complete|study|use|using|consider|from|in) the table\M'
         or s ~ '\mTables? [0-9]')
    then
      return 'a graph, chart or table';
    end if;
  end if;

  -- A question that opens with "The reaction above …": nothing can be above its first words.
  if s ~* '^\W*((in|from|for|using|consider) )?(the|this) ([a-z]+ ){1,3}above\M(?! (which|the|a|an|sea|ground|[0-9]))' then
    return 'something shown above the question';
  end if;

  -- A comprehension question without its passage.
  if length(s) < 150
     and s !~ '^\W*[''"‘“]'
     and s ~* '\m(as used in|according to|in|from) the (above |following )?passage\M'
  then
    return 'a passage';
  end if;
  return null;
end;
$$;

with hit as (
  select q.id, pg_temp.needs_picture(q.stem) as why
  from questions q
  where q.status = 'published'
    and not exists (select 1 from question_assets a where a.question_id = q.id)
),
noted as (
  insert into question_reviews (question_id, decision, note)
  select id, 'reject', 'Withdrawn: needs ' || why || ' that is not on file'
  from hit
  where why is not null
  returning question_id
)
update questions q
set status = 'archived'
from noted n
where q.id = n.question_id;

-- ---------- result (read-only) ----------
with w as (
  select q.id, q.bank_code, s.code as subject,
         case when q.type = 'theory' then 'theory' else 'objective' end as kind,
         replace(replace(r.note, 'Withdrawn: needs ', ''), ' that is not on file', '') as why
  from question_reviews r
  join questions q on q.id = r.question_id
  join topics t on t.id = q.topic_id
  join subjects s on s.id = t.subject_id
  where r.note like 'Withdrawn: needs %' and q.status = 'archived'
),
live as (
  select q.bank_code, q.type, s.code as subject, q.explanation,
         regexp_replace(q.stem, '\s+', ' ', 'g') as stem
  from questions q
  join topics t on t.id = q.topic_id
  join subjects s on s.id = t.subject_id
  where q.status = 'published'
),
near as (
  select bank_code, stem, row_number() over (order by md5(bank_code || '2')) as n
  from live
  where regexp_replace(stem, '(figures? of speech|significant figures?)', '', 'gi')
        ~* '\m(diagram|figure|sketch|illustrat|picture|graph|chart|histogram|map|table|passage)'
)
select what, result
from (
  select 1 as ord, 'WITHDRAWN ' || kind || ' — needs ' || why as what, count(*)::text as result
  from w group by kind, why
  union all
  select 2, 'BY SUBJECT ' || l.subject,
         'objective withdrawn ' || (select count(*) from w where w.subject = l.subject and w.kind = 'objective')
         || ', objective still live ' || count(*) filter (where l.type <> 'theory')
         || '; theory withdrawn ' || (select count(*) from w where w.subject = l.subject and w.kind = 'theory')
         || ', theory still live ' || count(*) filter (where l.type = 'theory')
  from live l
  where l.subject in (select subject from w)
  group by l.subject
  union all
  select 3, 'LIVE objective', count(*)::text from live where type <> 'theory'
  union all
  select 3, 'LIVE theory with a marking guide', count(*)::text
  from live where type = 'theory' and length(btrim(coalesce(explanation, ''))) > 0
  union all
  select 3, 'LIVE theory without a marking guide', count(*)::text
  from live where type = 'theory' and length(btrim(coalesce(explanation, ''))) = 0
  union all
  select 4, 'STILL LIVE and mentions a diagram, graph, table or passage', count(*)::text from near
  union all
  select 5, 'STILL LIVE sample ' || bank_code,
         case when length(stem) > 260 then left(stem, 170) || ' […] ' || right(stem, 80) else stem end
  from near where n <= 40
) x
order by ord, what;
