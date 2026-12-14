-- ============================================================
-- AceMinds — repair the question bank so that nothing in it is wasted
--
-- Owner decision, 13 December 2026: every question is to be usable. This script repairs
-- what the imports left behind instead of setting it aside. Nothing is deleted except
-- empty topics and subjects left over after their questions have been moved.
--
-- Run AFTER migrations 0006 and 0007, and BEFORE ops/publish-all.sql. It is safe to run
-- again: a second run finds nothing left to do.
--
-- What it does, in order:
--   1. Homes. Every topic ends up under a subject that an exam offers.
--        - WAEC Islamic Religious Studies (subject "IRS") joins Islamic Studies.
--        - University course papers (GST101, BFN303, BIO304, ACC407 …) move to the
--          University courses exam: GST papers under General Studies, the rest under
--          University Course Papers. "BI0" (a zero typed for an O) becomes BIO.
--        - Seven topics that were filed under the wrong subject move to the right one;
--          where the right subject already has a topic of that name the two are merged.
--        - Import-style topic names are tidied ("WAEC BIO", "Police Npf Exam Past
--          Questions And Answers", names in capitals).
--   2. Text. HTML left over from scraped pages is turned into plain text, a question
--      whose text was wiped by an earlier clean-up gets it back from its saved version,
--      and a question with no bank code is given one (the app cannot serve it without).
--      A question with NO answer options gets them back when they are on file: from its
--      saved import version, or from its own text when the options were pasted into the
--      question ("… A. Lagos B. Abuja C. Kano D. Jos"). The text is only split, never
--      rewritten, and an essay question with parts (a), (b), (c) is left alone.
--   3. Answer keys. A question with options but no marked answer gets its key back when
--      the key is on file somewhere: the saved import version, an "Answer: B" left at the
--      end of the question text (which is also removed — it gave the answer away), or an
--      explanation that names the option ("Answer: B") or repeats one option word for
--      word. A question with several marked answers keeps the one its explanation names;
--      otherwise every marked option stays accepted.
--   4. How each question is served. 2+ options with a key → objective (practice and mock
--      exams). Everything else → theory practice, self-marked: essay questions, and
--      objective questions whose key could not be found (these also appear in
--      Admin → Bank health → "Needs an answer", where one tap sets the key).
--   5. Copies. Where the same question was imported twice, one copy is kept. It takes
--      over the other's explanation, answer key and source credits if it lacks them,
--      and the other copy is archived with a note saying where it was merged.
--   6. Questions archived by the old clean-up only because they were university course
--      papers are brought back.
--
-- Every change to an answer key and every merge is recorded in question_reviews.
-- ============================================================

begin;

-- A bank of 20,000+ questions takes a little while; do not let a default limit cut it short.
set local statement_timeout = '15min';

do $$
begin
  if not exists (select 1 from subjects where code = 'UNC')
     or not exists (select 1 from subjects where code = 'PUTME') then
    raise exception 'Run migrations 0006 and 0007 first (subjects UNC / PUTME are missing).';
  end if;
end $$;

-- ---------- helpers (dropped at the end of the session) ----------

-- Move a topic to a subject under a (possibly new) name. If the subject already has a
-- topic of that name, merge: questions and history move over and the empty topic goes.
create or replace function pg_temp.move_topic(p_topic uuid, p_subject uuid, p_name text)
returns void
language plpgsql
as $$
declare
  v_clash uuid;
  v_final uuid;
begin
  select id into v_clash
  from topics
  where subject_id = p_subject and lower(btrim(name)) = lower(btrim(p_name)) and id <> p_topic
  limit 1;

  if v_clash is null then
    update topics set subject_id = p_subject, name = btrim(p_name)
    where id = p_topic and (subject_id <> p_subject or name <> btrim(p_name));
    v_final := p_topic;
  else
    update questions set topic_id = v_clash where topic_id = p_topic;
    update practice_logs set topic_id = v_clash where topic_id = p_topic;
    update theory_attempts set topic_id = v_clash where topic_id = p_topic;
    update result_breakdowns set topic_id = v_clash where topic_id = p_topic;
    update topics set parent_id = v_clash where parent_id = p_topic;
    delete from topics where id = p_topic;
    v_final := v_clash;
  end if;

  -- History rows carry the subject too; keep it in step with the topic.
  update practice_logs set subject_id = p_subject where topic_id = v_final and subject_id is distinct from p_subject;
  update theory_attempts set subject_id = p_subject where topic_id = v_final and subject_id is distinct from p_subject;
  update result_breakdowns set subject_id = p_subject where topic_id = v_final and subject_id is distinct from p_subject;
end;
$$;

-- Scraped text → plain text. The app shows question text as written, so tags and
-- entities would otherwise be visible to students.
create or replace function pg_temp.plain_text(p text)
returns text
language plpgsql
immutable
as $$
declare
  t text := p;
  ent text;
  put text;
  n int;
begin
  if t is null then
    return null;
  end if;
  if t ~* '<\s*/?\s*(p|div|span|b|i|u|strong|em|sub|sup|li|ol|ul|font|br|h[1-6])(\s[^<>]*)?/?\s*>' then
    t := regexp_replace(t, '<\s*br\s*/?\s*>', E'\n', 'gi');
    t := regexp_replace(t, '<\s*/\s*(p|div|li|h[1-6])\s*>', E'\n', 'gi');
    t := regexp_replace(t, '<\s*sup(\s[^<>]*)?>', '^', 'gi');
    t := regexp_replace(t, '<\s*/?\s*(p|div|span|b|i|u|strong|em|sub|sup|li|ol|ul|font|h[1-6])(\s[^<>]*)?/?\s*>', '', 'gi');
  end if;
  if t ~ '&(nbsp|quot|#39|#039|apos|lt|gt|amp);' then
    t := replace(t, '&nbsp;', ' ');
    t := replace(t, '&quot;', '"');
    t := replace(t, '&#39;', '''');
    t := replace(t, '&#039;', '''');
    t := replace(t, '&apos;', '''');
    t := replace(t, '&lt;', '<');
    t := replace(t, '&gt;', '>');
    t := replace(t, '&amp;', '&');
  end if;
  -- Every other entity the scrapers left behind: "candidates&rsquo;", "&pi;", "&#8217;".
  -- One it does not know is left as it is.
  if t ~ '&(#[0-9]{2,7}|#[xX][0-9a-fA-F]{2,6}|[a-zA-Z][a-zA-Z0-9]{1,8});' then
    for ent in
      select distinct x[1]
      from regexp_matches(t, '&(#[0-9]{2,7}|#[xX][0-9a-fA-F]{2,6}|[a-zA-Z][a-zA-Z0-9]{1,8});', 'g') as x
    loop
      put := null;
      if ent ~ '^#' then
        n := case
          when ent ~ '^#[0-9]+$' then substr(ent, 2)::int
          else ('x' || lpad(substr(ent, 3), 8, '0'))::bit(32)::int
        end;
        if n between 32 and 126 or n between 161 and 55295 or n between 57344 and 65533 then
          put := chr(n);
        elsif n = 160 then
          put := ' ';
        end if;
      else
        put := case ent
          when 'rsquo' then '’' when 'lsquo' then '‘' when 'rdquo' then '”' when 'ldquo' then '“'
          when 'sbquo' then '‚' when 'bdquo' then '„' when 'laquo' then '«' when 'raquo' then '»'
          when 'hellip' then '…' when 'ndash' then '–' when 'mdash' then '—' when 'minus' then '−'
          when 'bull' then '•' when 'middot' then '·' when 'prime' then '′' when 'Prime' then '″'
          when 'ensp' then ' ' when 'emsp' then ' ' when 'thinsp' then ' ' when 'shy' then '' when 'zwnj' then ''
          when 'frasl' then '/' when 'frac12' then '½' when 'frac14' then '¼' when 'frac34' then '¾'
          when 'sup1' then '¹' when 'sup2' then '²' when 'sup3' then '³' when 'deg' then '°'
          when 'times' then '×' when 'divide' then '÷' when 'plusmn' then '±' when 'radic' then '√'
          when 'le' then '≤' when 'ge' then '≥' when 'ne' then '≠' when 'asymp' then '≈' when 'equiv' then '≡'
          when 'cong' then '≅' when 'sim' then '∼' when 'prop' then '∝' when 'infin' then '∞'
          when 'there4' then '∴' when 'ang' then '∠' when 'perp' then '⊥' when 'sum' then '∑' when 'int' then '∫'
          when 'part' then '∂' when 'isin' then '∈' when 'cap' then '∩' when 'cup' then '∪' when 'sub' then '⊂'
          when 'empty' then '∅' when 'rarr' then '→' when 'larr' then '←' when 'harr' then '↔' when 'rArr' then '⇒'
          when 'uarr' then '↑' when 'darr' then '↓'
          when 'alpha' then 'α' when 'beta' then 'β' when 'gamma' then 'γ' when 'delta' then 'δ' when 'epsilon' then 'ε'
          when 'theta' then 'θ' when 'lambda' then 'λ' when 'mu' then 'μ' when 'pi' then 'π' when 'rho' then 'ρ'
          when 'sigma' then 'σ' when 'tau' then 'τ' when 'phi' then 'φ' when 'omega' then 'ω' when 'eta' then 'η'
          when 'Delta' then 'Δ' when 'Omega' then 'Ω' when 'Sigma' then 'Σ' when 'Theta' then 'Θ' when 'Phi' then 'Φ'
          when 'micro' then 'µ' when 'pound' then '£' when 'euro' then '€' when 'cent' then '¢' when 'yen' then '¥'
          when 'copy' then '©' when 'reg' then '®' when 'trade' then '™' when 'sect' then '§' when 'para' then '¶'
          when 'agrave' then 'à' when 'aacute' then 'á' when 'acirc' then 'â' when 'auml' then 'ä' when 'aring' then 'å'
          when 'ccedil' then 'ç' when 'egrave' then 'è' when 'eacute' then 'é' when 'ecirc' then 'ê' when 'euml' then 'ë'
          when 'igrave' then 'ì' when 'iacute' then 'í' when 'icirc' then 'î' when 'iuml' then 'ï' when 'ntilde' then 'ñ'
          when 'ograve' then 'ò' when 'oacute' then 'ó' when 'ocirc' then 'ô' when 'ouml' then 'ö' when 'oslash' then 'ø'
          when 'ugrave' then 'ù' when 'uacute' then 'ú' when 'ucirc' then 'û' when 'uuml' then 'ü' when 'szlig' then 'ß'
          when 'Eacute' then 'É' when 'Ccedil' then 'Ç' when 'Ouml' then 'Ö' when 'Uuml' then 'Ü' when 'Auml' then 'Ä'
          else null
        end;
      end if;
      if put is not null then
        t := replace(t, '&' || ent || ';', put);
      end if;
    end loop;
  end if;
  -- buttons the scraper picked up with the question
  t := regexp_replace(t, '\s*(show|view|hide|see)\s+(the\s+)?answer\s*$', '', 'i');
  t := regexp_replace(t, E'[ \t]+\n', E'\n', 'g');
  t := regexp_replace(t, E'\n{3,}', E'\n\n', 'g');
  return btrim(t, E' \t\n\r');
end;
$$;

-- "… Answer: B" left at the end of a question's text by an importer. Returns the text
-- without it and the letter. A capital letter, or any letter in brackets, so that prose
-- ("… the answer is a") is never read as option A.
create or replace function pg_temp.stem_answer(p text)
returns table (stem text, label text)
language plpgsql
immutable
as $$
declare
  pat constant text :=
    '\s+(?:[Tt]he\s+)?(?:[Cc]orrect\s+)?(?:[Aa]nswer|ANSWER|[Aa]ns|ANS)\.?\s*(?:is\s+|[:=–-]\s*)(?:[Oo]ption\s*)?(?:[\(\[]\s*([A-Ea-e])\s*[\)\]]|([A-E]))[\s.]*$';
  m text[];
begin
  m := regexp_match(p, pat);
  if m is null then
    return;
  end if;
  stem := btrim(regexp_replace(p, pat, ''), E' \t\n\r');
  label := upper(coalesce(m[1], m[2]));
  return next;
end;
$$;

-- Options that were pasted into the question text: "(a) … (b) … (c) …", "A. … B. … C. …"
-- or "a) … b) …" at the start of lines. Returns the question without them, the options,
-- and the answer letter if the text ended with one. Returns nothing unless it is plainly
-- a list of choices: at least three in order from A, each short, none of them a question
-- or an instruction ("(a) Define … (b) State …" is an essay with parts, not choices).
create or replace function pg_temp.inline_options(p text)
returns table (stem text, labels text[], contents text[], answer text)
language plpgsql
immutable
as $$
declare
  body text := p;
  ans text;
  letters constant text[] := array['A', 'B', 'C', 'D', 'E'];
  style int;
  pat text;
  starts int[];
  ends int[];
  i int;
  n int;
  from_at int;
  rest text;
  m text;
  at int;
  head text;
  piece text;
  pieces text[];
  ok boolean;
begin
  if p is null or length(p) < 20 then
    return;
  end if;
  if p ~* '\d+\s*marks?\M' then      -- "(5 marks)": an essay question
    return;
  end if;
  select sa.stem, sa.label into body, ans from pg_temp.stem_answer(p) sa;
  if body is null then
    body := p;
    ans := null;
  end if;

  for style in 1 .. 3 loop
    starts := '{}';
    ends := '{}';
    from_at := 1;
    for i in 1 .. 5 loop
      pat := case style
        when 1 then '\(\s*[' || letters[i] || lower(letters[i]) || ']\s*\)\s*'
        when 2 then '(?:^|\s)' || letters[i] || '[.)]\s+'
        else '(?:^|\n)[ \t]*' || lower(letters[i]) || '[.)]\s+'
      end;
      rest := substr(body, from_at);
      m := substring(rest from pat);
      exit when m is null;
      at := from_at + position(m in rest) - 1;
      starts := starts || at;
      ends := ends || (at + length(m));
      from_at := at + length(m);
    end loop;

    n := coalesce(array_length(starts, 1), 0);
    if n < 3 then
      continue;
    end if;
    head := btrim(substr(body, 1, starts[1] - 1), E' \t\n\r');
    if length(head) < 12 then
      continue;
    end if;
    pieces := '{}';
    ok := true;
    for i in 1 .. n loop
      piece := substr(body, ends[i], case when i < n then starts[i + 1] - ends[i] else length(body) end);
      piece := btrim(regexp_replace(piece, '\s+', ' ', 'g'), E' \t\n\r');
      if length(piece) = 0 or length(piece) > 200
         or piece ~ '\?$'
         or piece ~ '\(\s*i+\s*\)'
         or piece ~* '^(define|state|explain|describe|list|mention|give|name|outline|discuss|what|why|how|write|calculate|find|draw|identify|differentiate|distinguish|enumerate|highlight|show|determine|compare|account|examine|assess|evaluate|solve|prove|suggest|comment|briefly|with the aid|using|in what)\M' then
        ok := false;
        exit;
      end if;
      pieces := pieces || piece;
    end loop;
    if not ok then
      continue;
    end if;

    stem := head;
    labels := letters[1:n];
    contents := pieces;
    answer := case when ans = any (letters[1:n]) then ans end;
    return next;
    return;
  end loop;
end;
$$;

-- A WAEC theory-paper question as the scraper left it: the question, then a line of
-- underscores and / or the heading "Observation", then the Chief Examiner's report on how
-- candidates answered (often with the expected answers). Returns the two parts, or nothing
-- when the text has no such mark. "Record your observations and identify the gas" is a
-- question, not a heading: the heading is followed by a capital letter or ends the text.
create or replace function pg_temp.essay_report(p text)
returns table (question text, report text)
language plpgsql
immutable
as $$
declare
  cut constant text :=
    '^(.*?)(?:_{30,}|\m(?:Observations?|OBSERVATIONS?)\M(?=\s*:|\s*$|\s+[A-Z(])|\mobservations?\M(?=\s+[A-Z])|\m(?:Comments|COMMENTS)\M(?=\s*:|\s*$|\s+[A-Z(])|\m[Tt]he Chief Examiner\M)';
  m text[];
  rest text;
begin
  if p is null then
    return;
  end if;
  m := regexp_match(p, cut);
  if m is null then
    return;
  end if;
  question := regexp_replace(m[1], '[\s_]+$', '');
  rest := substr(p, length(m[1]) + 1);
  rest := regexp_replace(rest, '^[\s_]*(?:Observations?|OBSERVATIONS?|observations?|Comments|COMMENTS)?[\s:.\-]*', '');
  rest := regexp_replace(rest, '\s*Copyright\s*(?:\([cC]\)|©)?\s*[0-9]{4}.*$', '');
  rest := btrim(rest, E' \t\n\r_');
  if rest ~* '^not available\W*$' then
    rest := '';
  end if;
  report := rest;
  return next;
end;
$$;

-- ==================== 1. HOMES ====================

create temporary table if not exists repair_emptied_subjects (id uuid primary key) on commit drop;

-- 1a. WAEC Islamic Religious Studies → Islamic Studies.
do $$
declare
  r record;
  target uuid;
begin
  select id into target from subjects where code = 'ISL';
  if target is null then
    return;
  end if;
  for r in
    select t.id, t.name, t.subject_id
    from topics t join subjects s on s.id = t.subject_id
    where upper(s.code) in ('IRS', 'IRK')
  loop
    insert into repair_emptied_subjects values (r.subject_id) on conflict do nothing;
    perform pg_temp.move_topic(r.id, target, r.name);
  end loop;
end $$;

-- 1b. University course papers. A topic whose code is a course code (three letters and
--     three digits, e.g. gst101, bfn303credi, bi0301) belongs to the University exam.
do $$
declare
  r record;
  gst uuid;
  unc uuid;
  course text;
  title text;
begin
  select id into gst from subjects where code = 'GST';
  select id into unc from subjects where code = 'UNC';
  for r in
    select t.id, t.code, t.subject_id, upper(s.code) as subject_code
    from topics t join subjects s on s.id = t.subject_id
    where t.code ~ '^[a-z]{2}[a-z0][0-9]{3}'
  loop
    -- "bi0301" → "BIO301": a zero typed for the letter O in the department code.
    course := upper(translate(left(r.code, 3), '0', 'o')) || substring(r.code from 4 for 3);
    title := case course
      when 'GST101' then 'GST101 — Use of English and Communication Skills'
      when 'GST103' then 'GST103 — Computer Fundamentals'
      when 'GST104' then 'GST104 — Use of Library'
      when 'GST105' then 'GST105 — History and Philosophy of Science'
      when 'GST107' then 'GST107 — The Good Study Guide'
      else course
    end;
    if r.subject_code not in ('GST', 'UNC') then
      insert into repair_emptied_subjects values (r.subject_id) on conflict do nothing;
    end if;
    perform pg_temp.move_topic(r.id, case when course like 'GST%' then gst else unc end, title);
  end loop;
end $$;

-- 1c. Anything still under a subject that no exam offers moves to University Course
--     Papers, keeping its old subject in the topic name. (Today that is only "GEN".)
do $$
declare
  r record;
  unc uuid;
begin
  select id into unc from subjects where code = 'UNC';
  for r in
    select t.id, t.name, t.subject_id, s.code as subject_code, s.name as subject_name
    from topics t join subjects s on s.id = t.subject_id
    where not exists (select 1 from exam_subjects es where es.subject_id = s.id)
  loop
    insert into repair_emptied_subjects values (r.subject_id) on conflict do nothing;
    perform pg_temp.move_topic(
      r.id, unc,
      case
        when upper(r.subject_code) = 'GEN' or upper(r.name) = 'GEN' then 'Mixed course questions'
        when lower(r.name) = lower(r.subject_name) or lower(r.name) = lower(r.subject_code) then r.subject_name
        else r.subject_name || ': ' || r.name
      end
    );
  end loop;
end $$;

-- The emptied leftover subjects (BFN, BI0, BUS, GEN, IRS …) are no longer needed.
delete from subjects s
using repair_emptied_subjects e
where s.id = e.id
  and not exists (select 1 from topics t where t.subject_id = s.id)
  and not exists (select 1 from exam_subjects es where es.subject_id = s.id);

-- 1d. Topics filed under the wrong subject (checked by hand on 12 December 2026).
do $$
declare
  r record;
begin
  for r in
    select t.id, t.name, target.id as target_id
    from (values
      ('crk-islamic-history',     'ISL'),
      ('crk-quran',               'ISL'),
      ('com-crop-production',     'AGR'),
      ('com-nigerian-government', 'GOV'),
      ('com-political-concepts',  'GOV'),
      ('com-company-accounts',    'ACC'),
      ('acc-financial-economics', 'ECO')
    ) as m (topic_code, target_subject)
    join topics t on t.code = m.topic_code
    join subjects target on target.code = m.target_subject
    where t.subject_id <> target.id
  loop
    perform pg_temp.move_topic(r.id, r.target_id, r.name);
  end loop;
end $$;

-- 1e. Topic names students can read.
do $$
declare
  r record;
  new_name text;
begin
  for r in
    select t.id, t.code, t.name, t.subject_id from topics t
    where t.name ~ '^WAEC [A-Z0-9]{3}$'
       or t.code like 'exampast-%'
       or (t.name = upper(t.name) and t.name ~ '[A-Z]{4}' and t.name !~ '^[A-Z]{3}[0-9]{3}')
  loop
    if r.name ~ '^WAEC [A-Z0-9]{3}$' then
      new_name := 'WAEC Past Questions';
    elsif r.code like 'exampast-%' then
      new_name := regexp_replace(r.name, '\s+Exam Past Questions And Answers$', '', 'i');
      new_name := regexp_replace(new_name, '\s+Past Questions And Answers$', '', 'i');
      new_name := regexp_replace(new_name, '\yDssc\y', 'DSSC', 'g');
      new_name := regexp_replace(new_name, '\yNcs\y', '(NCS)', 'g');
      new_name := regexp_replace(new_name, '\yNis\y', '(NIS)', 'g');
      new_name := regexp_replace(new_name, '\yNaf\y', '(NAF)', 'g');
      new_name := regexp_replace(new_name, '\yNpf\y', '(NPF)', 'g');
      new_name := regexp_replace(new_name, '\yFrsc\y', '(FRSC)', 'g');
      new_name := regexp_replace(new_name, '\yNdlea\y', 'NDLEA', 'g');
      new_name := regexp_replace(new_name, '\ySubeb\y', 'SUBEB', 'g');
      new_name := regexp_replace(new_name, '\yUnilag Post Utme\y', 'UNILAG Post-UTME', 'g');
      new_name := replace(new_name, 'Prison Correctional Service', 'Correctional Service');
    else
      -- "CLASSIFICATION OF ART" → "Classification of Art"
      new_name := initcap(lower(r.name));
      new_name := regexp_replace(new_name, ' Of ', ' of ', 'g');
      new_name := regexp_replace(new_name, ' And ', ' and ', 'g');
      new_name := regexp_replace(new_name, ' The ', ' the ', 'g');
      new_name := regexp_replace(new_name, ' In ', ' in ', 'g');
      new_name := regexp_replace(new_name, '\yIi\y', 'II', 'g');
    end if;
    if new_name is not null and btrim(new_name) <> '' and new_name <> r.name then
      perform pg_temp.move_topic(r.id, r.subject_id, new_name);
    end if;
  end loop;
end $$;

-- ==================== 2. TEXT ====================

-- 2a. A question whose text is empty gets it back from its newest saved version that
--     still has one (an earlier clean-up of scraper text wiped some questions entirely).
with saved as (
  select distinct on (v.question_id)
         v.question_id,
         coalesce(
           nullif(btrim(v.snapshot ->> 'stem'), ''),
           nullif(btrim(v.snapshot ->> 'question'), ''),
           nullif(btrim(v.snapshot ->> 'questionText'), ''),
           nullif(btrim(v.snapshot ->> 'text'), '')
         ) as stem
  from question_versions v
  where coalesce(
          nullif(btrim(v.snapshot ->> 'stem'), ''),
          nullif(btrim(v.snapshot ->> 'question'), ''),
          nullif(btrim(v.snapshot ->> 'questionText'), ''),
          nullif(btrim(v.snapshot ->> 'text'), '')
        ) is not null
  order by v.question_id, v.version desc
),
restored as (
  update questions q
  set stem = pg_temp.plain_text(s.stem)
  from saved s
  where s.question_id = q.id
    and length(btrim(coalesce(q.stem, ''))) = 0
    and length(pg_temp.plain_text(s.stem)) > 0
  returning q.id
)
insert into question_reviews (question_id, decision, note)
select id, 'request_changes', 'Bank repair: question text restored from its saved version'
from restored;

-- 2b. Plain text everywhere students read.
update questions
set stem = pg_temp.plain_text(stem)
where stem is distinct from pg_temp.plain_text(stem);

update questions
set explanation = pg_temp.plain_text(explanation)
where explanation is not null and explanation is distinct from pg_temp.plain_text(explanation);

update question_options
set content = pg_temp.plain_text(content)
where content is distinct from pg_temp.plain_text(content)
  and length(pg_temp.plain_text(content)) > 0;

-- 2c. Every question needs a bank code — it is how the app names a question when a
--     learner answers or reports it. A question without one could never be served.
update questions
set bank_code = 'q-' || left(replace(id::text, '-', ''), 16)
where bank_code is null or btrim(bank_code) = '';

-- 2g. A marking guide that only says there is none ("Answer not recorded — see source.")
--     is emptied, so the app tells the learner plainly that no guide has been written
--     and Admin → Bank health lists the question.
update questions
set explanation = ''
where status <> 'archived'
  and explanation ~* '^\s*(noun exam question\s*[—–-]\s*)?answer not recorded\M.{0,40}$';

-- 2h. WAEC theory papers: the examiner's report is taken out of the question text. Where
--     it says something (80 characters or more) it becomes the marking guide, under a
--     line that says what it is. A row with no question before the report is withdrawn.
create temporary table if not exists repair_essays on commit drop as
select q.id as question_id, x.question, x.report
from questions q
cross join lateral pg_temp.essay_report(q.stem) x
where q.status <> 'archived'
  and q.bank_code ~ '^waec-'
  and not exists (select 1 from question_options o where o.question_id = q.id);

insert into question_reviews (question_id, decision, note)
select question_id, 'reject', 'Bank repair: only the examiner''s report is on file, there is no question'
from repair_essays
where length(question) < 15;

update questions q
set status = 'archived'
from repair_essays r
where q.id = r.question_id and length(r.question) < 15;

update questions q
set stem = r.question,
    explanation = btrim(
      coalesce(q.explanation, '')
      || case
           when length(r.report) >= 80 then
             E'\n\nFrom the WAEC Chief Examiner''s report:\n' || r.report
             || case when r.report ~ '[.!?)]$' then '' else ' …' end
           else ''
         end,
      E' \t\n\r')
from repair_essays r
where q.id = r.question_id and length(r.question) >= 15;

-- The note also keeps sections 2d and 2e away: parts (a) (b) (c) of an essay are not choices.
insert into question_reviews (question_id, decision, note)
select question_id, 'approve',
       'Essay question: the examiner''s report was taken out of the question text'
       || case when length(report) >= 80 then ' and kept as the marking guide' else '' end
from repair_essays
where length(question) >= 15;

-- ==================== 2B. OPTIONS ====================

-- An "Answer: B" found at the end of a question's text is kept here for section 3.
create temporary table if not exists repair_stem_answers (
  question_id uuid primary key,
  label text not null
) on commit drop;

-- 2d. A question with no options at all gets them back from a saved version that still
--     has them. The importers wrote them as a list ("options": ["…", "…"]), as objects
--     ("options": [{"label": "A", "content": "…"}]), keyed by letter
--     ("option": {"a": "…", "b": "…"}) or flat ("option_a": "…").
create temporary table if not exists repair_saved_options on commit drop as
with bare as (
  select q.id
  from questions q
  where q.status <> 'archived'
    and not exists (select 1 from question_options o where o.question_id = q.id)
    -- A person has ruled that this is an essay question: its parts are not choices.
    and not exists (
      select 1 from question_reviews r where r.question_id = q.id and r.note like 'Essay question:%'
    )
),
src as (
  select v.question_id, v.version, k.key, v.snapshot -> k.key as val
  from question_versions v
  join bare b on b.id = v.question_id
  cross join (values ('options'), ('option'), ('choices')) as k (key)
  where jsonb_typeof(v.snapshot -> k.key) in ('array', 'object')
),
items as (
  select s.question_id, s.version, s.key, e.ord::int as ordinal,
         case jsonb_typeof(e.opt)
           when 'string' then e.opt #>> '{}'
           when 'object' then coalesce(e.opt ->> 'content', e.opt ->> 'text', e.opt ->> 'option', e.opt ->> 'value')
         end as content
  from src s
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(s.val) = 'array' then s.val else '[]'::jsonb end
  ) with ordinality as e (opt, ord)
  union all
  select s.question_id, s.version, s.key, ascii(lower(o.k)) - 96, o.v
  from src s
  cross join lateral jsonb_each_text(
    case when jsonb_typeof(s.val) = 'object' then s.val else '{}'::jsonb end
  ) as o (k, v)
  where lower(o.k) ~ '^[a-e]$'
  union all
  select v.question_id, v.version, 'flat', l.n,
         coalesce(v.snapshot ->> ('option_' || l.c), v.snapshot ->> ('option' || upper(l.c)))
  from question_versions v
  join bare b on b.id = v.question_id
  cross join (values (1, 'a'), (2, 'b'), (3, 'c'), (4, 'd'), (5, 'e')) as l (n, c)
),
clean as (
  select question_id, version, key, ordinal, pg_temp.plain_text(content) as content
  from items
  where length(btrim(coalesce(pg_temp.plain_text(content), ''))) > 0
),
sets as (
  select question_id, version, key, count(*) as n
  from clean
  group by question_id, version, key
  having count(*) between 2 and 5 and max(ordinal) <= 5 and count(distinct ordinal) = count(*)
),
best as (
  select distinct on (question_id) question_id, version, key
  from sets
  order by question_id, version desc, n desc, key
)
select c.question_id, c.ordinal, c.content
from clean c
join best b on b.question_id = c.question_id and b.version = c.version and b.key = c.key;

insert into question_options (question_id, label, content, position, is_correct)
select question_id, chr(64 + ordinal), content, ordinal, false
from repair_saved_options
on conflict (question_id, label) do nothing;

insert into question_reviews (question_id, decision, note)
select distinct question_id, 'request_changes', 'Bank repair: answer options restored from the saved import version'
from repair_saved_options;

-- 2e. Options pasted into the question text are moved into the option list. Nothing is
--     rewritten: the text is split where the option letters stand.
create temporary table if not exists repair_inline on commit drop as
select q.id as question_id, x.stem, x.labels, x.contents, x.answer
from questions q
cross join lateral pg_temp.inline_options(q.stem) x
where q.status <> 'archived'
  and not exists (select 1 from question_options o where o.question_id = q.id)
  -- WAEC theory papers ("waec-<subject>-na-…") are essays with parts, never choices.
  and q.bank_code !~ '^waec-[a-z0-9]+-na-'
  and not exists (
    select 1 from question_reviews r where r.question_id = q.id and r.note like 'Essay question:%'
  );

insert into question_options (question_id, label, content, position, is_correct)
select r.question_id, r.labels[i], r.contents[i], i, false
from repair_inline r
cross join lateral generate_subscripts(r.labels, 1) as i
on conflict (question_id, label) do nothing;

update questions q
set stem = r.stem
from repair_inline r
where q.id = r.question_id;

insert into repair_stem_answers (question_id, label)
select question_id, answer from repair_inline where answer is not null
on conflict do nothing;

insert into question_reviews (question_id, decision, note)
select question_id, 'request_changes',
       'Bank repair: options ' || labels[1] || '–' || labels[array_length(labels, 1)]
       || ' were written inside the question text; moved into the option list'
from repair_inline;

-- 2f. "Answer: B" at the end of the text of a question that has options: remember the
--     letter and take it out of the text, where it gave the answer away.
with tail as (
  select q.id, x.stem, x.label
  from questions q
  cross join lateral pg_temp.stem_answer(q.stem) x
  where q.status <> 'archived'
    and length(x.stem) >= 5
    and exists (
      select 1 from question_options o where o.question_id = q.id and upper(btrim(o.label)) = x.label
    )
    and (select count(*) from question_options o where o.question_id = q.id) >= 2
),
stripped as (
  update questions q
  set stem = t.stem
  from tail t
  where q.id = t.id
  returning q.id, t.label
)
insert into repair_stem_answers (question_id, label)
select id, label from stripped
on conflict do nothing;

-- ==================== 3. ANSWER KEYS ====================

create temporary table if not exists repair_keys (
  question_id uuid primary key,
  option_id uuid not null,
  how text not null
) on commit drop;

create temporary table if not exists repair_named (
  question_id uuid primary key,
  label text not null
) on commit drop;

-- The option an explanation names outright: "Answer: B", "The correct answer is (c)",
-- "Option D". The letter must be a capital, or sit in brackets, so that ordinary prose
-- ("the answer is a metal") is never read as option A.
insert into repair_named (question_id, label)
select q.id,
       upper(coalesce(
         substring(q.explanation from '^\s*(?:[Tt]he\s+)?(?:[Cc]orrect\s+)?(?:[Aa]nswer|ANSWER|[Aa]ns\.?|[Oo]ption|OPTION)\s*(?:is|=|:|-|–)?\s*(?:[Oo]ption\s*)?[\(\[]?([A-E])[\)\]]?(?:[\s.,:;]|$)'),
         substring(q.explanation from '(?:[Cc]orrect\s+(?:answer|option)\s+is|[Aa]nswer\s*[:=])\s*(?:[Oo]ption\s*)?[\(\[]?([A-E])[\)\]]?(?:[\s.,:;]|$)'),
         substring(q.explanation from '(?:[Cc]orrect\s+(?:answer|option)\s+is|[Aa]nswer\s*(?:is|[:=]))\s*(?:[Oo]ption\s*)?[\(\[]([a-e])[\)\]]')
       )) as label
from questions q
where q.status <> 'archived'
  and q.explanation is not null
  and coalesce(
        substring(q.explanation from '^\s*(?:[Tt]he\s+)?(?:[Cc]orrect\s+)?(?:[Aa]nswer|ANSWER|[Aa]ns\.?|[Oo]ption|OPTION)\s*(?:is|=|:|-|–)?\s*(?:[Oo]ption\s*)?[\(\[]?([A-E])[\)\]]?(?:[\s.,:;]|$)'),
        substring(q.explanation from '(?:[Cc]orrect\s+(?:answer|option)\s+is|[Aa]nswer\s*[:=])\s*(?:[Oo]ption\s*)?[\(\[]?([A-E])[\)\]]?(?:[\s.,:;]|$)'),
        substring(q.explanation from '(?:[Cc]orrect\s+(?:answer|option)\s+is|[Aa]nswer\s*(?:is|[:=]))\s*(?:[Oo]ption\s*)?[\(\[]([a-e])[\)\]]')
      ) is not null
on conflict do nothing;

-- 3a. Key from the saved import version (the question's own data, most trustworthy).
with unkeyed as (
  select q.id
  from questions q
  where q.status <> 'archived'
    and (select count(*) from question_options o where o.question_id = q.id) >= 2
    and not exists (select 1 from question_options o where o.question_id = q.id and o.is_correct)
),
numbered as (
  select o.question_id, o.id as option_id, upper(btrim(o.label)) as label,
         lower(btrim(o.content, E' \t\n.')) as content_key,
         row_number() over (partition by o.question_id order by o.position, o.label) as ordinal
  from question_options o
  join unkeyed u on u.id = o.question_id
),
saved as (
  select distinct on (v.question_id) v.question_id, v.snapshot
  from question_versions v
  join unkeyed u on u.id = v.question_id
  order by v.question_id, v.version desc
),
hints as (
  -- a letter, an index or the answer text, under the names the importers used
  select s.question_id, k.key, btrim(s.snapshot ->> k.key) as val
  from saved s
  cross join (values ('answer'), ('correct'), ('correctAnswer'), ('correct_answer'), ('correct_option'),
                     ('correctOption'), ('correct_label'), ('correct_index'), ('correctIndex'), ('ans'), ('a')) as k (key)
  where jsonb_typeof(s.snapshot -> k.key) in ('string', 'number')
),
by_hint as (
  select h.question_id, n.option_id
  from hints h
  join numbered n on n.question_id = h.question_id
  where (h.val ~ '^[A-Fa-f]$' and n.label = upper(h.val))
     or (h.key in ('correct', 'correct_index', 'correctIndex', 'a') and h.val ~ '^[0-9]$' and n.ordinal = h.val::int + 1)
     or (length(h.val) > 1 and h.val !~ '^[0-9]$' and n.content_key = lower(btrim(h.val, E' \t\n.')))
),
by_flag as (
  -- an options array that still carries the flag
  select s.question_id, n.option_id
  from saved s
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(s.snapshot -> 'options') = 'array' then s.snapshot -> 'options' else '[]'::jsonb end
  ) as e (opt)
  join numbered n on n.question_id = s.question_id
  where jsonb_typeof(e.opt) = 'object'
    and (e.opt ->> 'is_correct' = 'true' or e.opt ->> 'correct' = 'true' or e.opt ->> 'isCorrect' = 'true')
    and (n.label = upper(btrim(coalesce(e.opt ->> 'label', '')))
         or n.content_key = lower(btrim(coalesce(e.opt ->> 'content', e.opt ->> 'text', ''), E' \t\n.')))
),
found as (
  select question_id, option_id from by_hint
  union
  select question_id, option_id from by_flag
)
insert into repair_keys (question_id, option_id, how)
select question_id, min(option_id::text)::uuid, 'the saved import version'
from found
group by question_id
having count(distinct option_id) = 1      -- only when the saved version points at ONE option
on conflict do nothing;

-- 3a². Key that stood at the end of the question text ("… Answer: B").
insert into repair_keys (question_id, option_id, how)
select a.question_id, o.id, 'the question text, which ended with "Answer: ' || a.label || '"'
from repair_stem_answers a
join question_options o on o.question_id = a.question_id and upper(btrim(o.label)) = a.label
join questions q on q.id = a.question_id
where q.status <> 'archived'
  and (select count(*) from question_options x where x.question_id = q.id) >= 2
  and not exists (select 1 from question_options x where x.question_id = q.id and x.is_correct)
on conflict do nothing;

-- 3b. Key named by the explanation.
insert into repair_keys (question_id, option_id, how)
select n.question_id, o.id, 'the explanation, which names option ' || n.label
from repair_named n
join question_options o on o.question_id = n.question_id and upper(btrim(o.label)) = n.label
join questions q on q.id = n.question_id
where q.status <> 'archived'
  and (select count(*) from question_options x where x.question_id = q.id) >= 2
  and not exists (select 1 from question_options x where x.question_id = q.id and x.is_correct)
on conflict do nothing;

-- 3c. Explanation that repeats exactly one option ("Answer: Lagos", or just "Lagos").
with unkeyed as (
  select q.id,
         lower(btrim(regexp_replace(
           q.explanation,
           '^\s*(?:the\s+)?(?:correct\s+)?(?:answer|ans\.?)\s*(?:is|=|:|-|–)?\s*', '', 'i'
         ), E' \t\n.')) as said
  from questions q
  where q.status <> 'archived'
    and length(btrim(coalesce(q.explanation, ''))) > 0
    and (select count(*) from question_options o where o.question_id = q.id) >= 2
    and not exists (select 1 from question_options o where o.question_id = q.id and o.is_correct)
    and not exists (select 1 from repair_keys k where k.question_id = q.id)
)
insert into repair_keys (question_id, option_id, how)
select u.id, min(o.id::text)::uuid, 'the explanation, which repeats one option word for word'
from unkeyed u
join question_options o on o.question_id = u.id and lower(btrim(o.content, E' \t\n.')) = u.said
where length(u.said) > 0
group by u.id
having count(*) = 1
on conflict do nothing;

-- Apply the recovered keys, with a note on each.
update question_options o
set is_correct = true
from repair_keys k
where o.id = k.option_id and not o.is_correct;

insert into question_reviews (question_id, decision, note)
select question_id, 'approve', 'Bank repair: answer key recovered from ' || how
from repair_keys;

-- 3d. Several marked answers. Where the explanation names one of them, keep that one.
with multi as (
  select q.id
  from questions q
  where q.status <> 'archived' and q.type <> 'multiple-response'
    and (select count(*) from question_options o where o.question_id = q.id and o.is_correct) > 1
),
settle as (
  select m.id, o.id as keep_id
  from multi m
  join repair_named n on n.question_id = m.id
  join question_options o on o.question_id = m.id and upper(btrim(o.label)) = n.label and o.is_correct
),
cleared as (
  update question_options o
  set is_correct = false
  from settle s
  where o.question_id = s.id and o.id <> s.keep_id and o.is_correct
  returning o.question_id
)
insert into question_reviews (question_id, decision, note)
select distinct question_id, 'approve', 'Bank repair: several options were marked correct; kept the one the explanation names'
from cleared;

-- 3e. The same option text marked correct twice: keep the first, so the key is one option.
with ranked as (
  select o.id,
         row_number() over (
           partition by o.question_id, lower(btrim(o.content))
           order by o.position, o.label
         ) as rn
  from question_options o
  where o.is_correct
)
update question_options o
set is_correct = false
from ranked r
where o.id = r.id and r.rn > 1;

-- ==================== 4. HOW EACH QUESTION IS SERVED ====================

-- 4a. A single "option" on an essay question is its answer: use it as the marking guide
--     when there is none.
update questions q
set explanation = (select o.content from question_options o where o.question_id = q.id limit 1)
where q.status <> 'archived'
  and length(btrim(coalesce(q.explanation, ''))) = 0
  and (select count(*) from question_options o where o.question_id = q.id) = 1
  and length(btrim((select o.content from question_options o where o.question_id = q.id limit 1))) > 0;

-- 4b. Objective (2+ options with a key) or theory (everything else). The triggers from
--     migration 0007 keep this true from now on; this brings existing rows into line.
update questions q
set type = question_served_as(q.id)
where q.type in ('mcq', 'theory')
  and q.type <> question_served_as(q.id);

-- ==================== 5. COPIES ====================

-- "The same question" = same subject, same text and same options. Many English questions
-- share an instruction as their text and differ only in the options; those are different.
create temporary table if not exists repair_copies on commit drop as
with keyed as (
  select q.id, q.status, q.created_at, q.type,
         t.subject_id,
         lower(regexp_replace(btrim(q.stem), '\s+', ' ', 'g')) as stem_key,
         (select coalesce(string_agg(lower(btrim(o.content)), ' | ' order by lower(btrim(o.content))), '')
            from question_options o where o.question_id = q.id) as options_key,
         length(btrim(coalesce(q.explanation, ''))) > 0 as has_explanation
  from questions q
  join topics t on t.id = q.topic_id
  where q.status in ('draft', 'review', 'approved', 'published')
    and length(btrim(coalesce(q.stem, ''))) > 0
),
ranked as (
  select k.*,
         first_value(k.id) over w as keep_id,
         row_number() over w as copy_rank
  from keyed k
  window w as (
    partition by k.subject_id, k.stem_key, k.options_key
    -- the copy that is already live wins, then one that can be marked, then one with an
    -- explanation, then the oldest
    order by (k.status = 'published') desc, (k.type <> 'theory') desc, k.has_explanation desc, k.created_at, k.id
  )
)
select id as copy_id, keep_id from ranked where copy_rank > 1;

-- The kept copy takes the explanation if it has none …
update questions keep
set explanation = donor.explanation
from (
  select distinct on (c.keep_id) c.keep_id, q.explanation
  from repair_copies c
  join questions q on q.id = c.copy_id
  where length(btrim(coalesce(q.explanation, ''))) > 0
  order by c.keep_id, length(q.explanation) desc
) donor
where keep.id = donor.keep_id
  and length(btrim(coalesce(keep.explanation, ''))) = 0;

-- … the answer key if it has none (options are matched by their text) …
with donor as (
  select distinct on (c.keep_id) c.keep_id, c.copy_id
  from repair_copies c
  where exists (select 1 from question_options o where o.question_id = c.copy_id and o.is_correct)
    and not exists (select 1 from question_options o where o.question_id = c.keep_id and o.is_correct)
  order by c.keep_id, c.copy_id
)
update question_options ko
set is_correct = true
from donor d
join question_options co on co.question_id = d.copy_id and co.is_correct
where ko.question_id = d.keep_id
  and lower(btrim(ko.content)) = lower(btrim(co.content))
  and not ko.is_correct;

-- … the year if it has none …
update questions keep
set year = donor.year
from (
  select c.keep_id, max(q.year) as year
  from repair_copies c join questions q on q.id = c.copy_id
  where q.year is not null
  group by c.keep_id
) donor
where keep.id = donor.keep_id and keep.year is null;

-- … and every source credit the copies carried, so each source is still credited.
insert into question_sources (question_id, source, licence, reference, url)
select distinct c.keep_id, s.source, s.licence, s.reference, s.url
from repair_copies c
join question_sources s on s.question_id = c.copy_id
where not exists (
  select 1 from question_sources k
  where k.question_id = c.keep_id and k.source = s.source
    and coalesce(k.reference, '') = coalesce(s.reference, '')
);

insert into question_reviews (question_id, decision, note)
select c.copy_id, 'reject',
       'Bank repair: exact copy, merged into ' || coalesce(k.bank_code, k.id::text)
from repair_copies c
join questions k on k.id = c.keep_id;

update questions q
set status = 'archived'
from repair_copies c
where q.id = c.copy_id;

-- ==================== 6. BRING BACK WHAT THE OLD CLEAN-UP ARCHIVED ====================

-- The earlier ops/qa-fixes.sql archived university course papers because no exam offered
-- them. They have a home now. Only questions archived before this script replaced that
-- one are brought back, and never one that carries a 'reject' review (a takedown, a
-- learner report or a merged copy) — so a question withdrawn on purpose stays withdrawn.
update questions q
set status = 'draft'
from topics t
join subjects s on s.id = t.subject_id
where q.topic_id = t.id
  and q.status = 'archived'
  and s.code in ('GST', 'UNC')
  and q.updated_at < timestamptz '2026-12-15 00:00:00+01'
  and not exists (
    select 1 from question_reviews r where r.question_id = q.id and r.decision = 'reject'
  );

commit;

-- ---------- what the bank looks like now (read-only) ----------
select
  case
    when length(btrim(coalesce(q.stem, ''))) = 0 then '4. no question text (cannot be shown — fix in Admin)'
    when q.type <> 'theory' then '1. objective — marked automatically'
    when (select count(*) from question_options o where o.question_id = q.id) >= 2
      then '3. theory practice — has options but no answer key on file'
    when length(btrim(coalesce(q.explanation, ''))) > 0 then '2. theory practice — with a marking guide'
    else '2. theory practice — no marking guide yet'
  end as how_it_is_served,
  count(*) as questions
from questions q
where q.status <> 'archived'
group by 1
union all
select '5. archived (merged copies and withdrawn questions)', count(*)
from questions where status = 'archived'
order by 1;

-- Now run ops/publish-all.sql.
