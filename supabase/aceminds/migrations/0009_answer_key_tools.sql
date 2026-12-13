-- ============================================================
-- AceMinds 0009 — tools for giving questions their answers
--
-- After the bank repair, some objective questions still have no answer on file, and some
-- questions have no options at all. Nobody can know those answers from the data alone, so
-- they are served as self-marked theory until a person supplies the answer. This
-- migration makes supplying it fast:
--
--   question_key_hint        a SUGGESTED answer with its reason — never applied by itself
--   admin_question_queue     now carries that suggestion for the "needs an answer" list
--   admin_set_answer_keys    set many answers in one go (from a spreadsheet)
--   admin_set_options        give a question its options (and answer) when it has none
--
-- Safe to run again.
-- ============================================================

begin;

-- A suggestion for the answer of a question that has options but no key. Two sources:
--   1. the same question text elsewhere in the bank, already marked, whose correct option
--      reads the same as one option here (and every such copy agrees);
--   2. notes on file that mention exactly one of the options.
-- It is only ever shown to an admin, who confirms or ignores it.
create or replace function public.question_key_hint(p_question uuid)
returns table (label text, reason text)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select q.id,
           btrim(q.stem) as stem,
           ' ' || btrim(regexp_replace(lower(coalesce(q.explanation, '')), '[^a-z0-9]+', ' ', 'g')) || ' ' as notes
    from questions q
    where q.id = p_question
  ),
  opts as (
    select o.label,
           lower(btrim(o.content, E' \t\n.')) as content_key,
           btrim(regexp_replace(lower(o.content), '[^a-z0-9]+', ' ', 'g')) as words
    from question_options o
    where o.question_id = p_question
  ),
  twin as (
    select min(o.label) as label
    from me
    join questions other
      on other.id <> me.id and other.status <> 'archived' and btrim(other.stem) = me.stem
    join question_options oc on oc.question_id = other.id and oc.is_correct
    join opts o on o.content_key = lower(btrim(oc.content, E' \t\n.'))
    where length(me.stem) >= 40
    having count(distinct o.label) = 1
  ),
  mentioned as (
    select min(o.label) as label
    from me
    join opts o on length(o.words) >= 3 and position(' ' || o.words || ' ' in me.notes) > 0
    having count(distinct o.label) = 1
  )
  select t.label, 'A copy of this question elsewhere in the bank is marked with this answer'
  from twin t
  where t.label is not null
  union all
  select m.label, 'The notes on file mention only this option'
  from mentioned m
  where m.label is not null and not exists (select 1 from twin t where t.label is not null)
  limit 1;
$$;

revoke all on function public.question_key_hint(uuid) from public, anon, authenticated;
grant execute on function public.question_key_hint(uuid) to service_role;

-- The queue gains two columns, so it has to be dropped and made again.
drop function if exists public.admin_question_queue(text, text, int, int);

create function public.admin_question_queue(
  p_kind text,
  p_subject text default null,
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  id uuid,
  bank_code text,
  subject_code text,
  topic_name text,
  status content_status,
  stem text,
  explanation text,
  options jsonb,
  total bigint,
  hint_label text,
  hint_reason text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_kind not in ('needs_key', 'no_guide', 'no_explanation', 'no_text') then
    raise exception 'Unknown queue: %', p_kind using errcode = 'invalid_parameter_value';
  end if;

  return query
  with q as (
    select q.id, q.bank_code, upper(s.code) as subject_code, t.name as topic_name, q.status,
           q.stem, q.explanation, q.created_at,
           length(btrim(coalesce(q.stem, ''))) = 0 as no_text,
           length(btrim(coalesce(q.explanation, ''))) = 0 as no_explanation,
           (select count(*) from question_options o where o.question_id = q.id) as n_options,
           (select count(*) from question_options o where o.question_id = q.id and o.is_correct) as n_correct
    from questions q
    join topics t on t.id = q.topic_id
    join subjects s on s.id = t.subject_id
    where q.status <> 'archived'
      and (p_subject is null or p_subject = '' or upper(s.code) = upper(p_subject))
  ),
  picked as (
    select * from q
    where case p_kind
      when 'needs_key'      then n_options >= 2 and n_correct = 0
      when 'no_guide'       then n_options < 2 and no_explanation and not no_text
      when 'no_explanation' then n_options >= 2 and n_correct >= 1 and no_explanation
      when 'no_text'        then no_text
    end
  ),
  page as (
    select p.*, count(*) over () as total
    from picked p
    order by p.subject_code, p.created_at, p.id
    limit greatest(1, least(coalesce(p_limit, 20), 100))
    offset greatest(0, coalesce(p_offset, 0))
  )
  select p.id, p.bank_code, p.subject_code, p.topic_name, p.status, p.stem, p.explanation,
         coalesce((
           select jsonb_agg(jsonb_build_object(
                    'id', o.id, 'label', o.label, 'content', o.content, 'is_correct', o.is_correct
                  ) order by o.position, o.label)
           from question_options o where o.question_id = p.id
         ), '[]'::jsonb) as options,
         p.total,
         h.label as hint_label,
         h.reason as hint_reason
  from page p
  -- the suggestion is worked out only for the rows on this page
  left join lateral (
    select k.label, k.reason from question_key_hint(p.id) k where p_kind = 'needs_key'
  ) h on true
  order by p.subject_code, p.created_at, p.id;
end;
$$;

-- Many answers at once: [{ "bank_code": "…", "label": "B" }, …]. Each row is handled on
-- its own, so one bad row never loses the rest. A question that already has a different
-- answer is left alone and reported — changing an answer stays a deliberate, single edit.
create or replace function public.admin_set_answer_keys(p_keys jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  v_code text;
  v_label text;
  v_id uuid;
  v_stem text;
  v_expl text;
  v_current text;
  v_applied int := 0;
  v_unchanged int := 0;
  v_skipped jsonb := '[]'::jsonb;
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_keys is null or jsonb_typeof(p_keys) <> 'array' then
    raise exception 'Send a list of { bank_code, label }.' using errcode = 'invalid_parameter_value';
  end if;
  if jsonb_array_length(p_keys) > 2000 then
    raise exception 'At most 2,000 answers at a time.' using errcode = 'invalid_parameter_value';
  end if;

  for item in select value from jsonb_array_elements(p_keys) loop
    v_code := btrim(coalesce(item ->> 'bank_code', ''));
    v_label := upper(btrim(coalesce(item ->> 'label', '')));
    v_id := null;
    select q.id, q.stem, q.explanation into v_id, v_stem, v_expl
    from questions q
    where q.bank_code = v_code and q.status <> 'archived';

    if v_id is null then
      v_skipped := v_skipped || jsonb_build_object('bank_code', v_code, 'reason', 'no question with this code');
      continue;
    end if;
    if v_label = '' or not exists (
      select 1 from question_options o where o.question_id = v_id and o.label = v_label
    ) then
      v_skipped := v_skipped || jsonb_build_object(
        'bank_code', v_code, 'reason', 'this question has no option "' || v_label || '"');
      continue;
    end if;

    select string_agg(o.label, '' order by o.label) into v_current
    from question_options o
    where o.question_id = v_id and o.is_correct;
    if v_current = v_label then
      v_unchanged := v_unchanged + 1;
      continue;
    end if;
    if v_current is not null then
      v_skipped := v_skipped || jsonb_build_object(
        'bank_code', v_code,
        'reason', 'already has answer ' || v_current || ' — change it in the question editor');
      continue;
    end if;

    begin
      perform admin_save_question(v_id, v_stem, v_expl, '[]'::jsonb, v_label, true);
      v_applied := v_applied + 1;
    exception when others then
      v_skipped := v_skipped || jsonb_build_object('bank_code', v_code, 'reason', sqlerrm);
    end;
  end loop;

  return jsonb_build_object('applied', v_applied, 'unchanged', v_unchanged, 'skipped', v_skipped);
end;
$$;

-- Give options to a question that has none (or only a lone "option" that was really its
-- answer). p_correct is the 1-based position of the right option, or null when the
-- answer is not known yet. A question that already has two or more options is edited in
-- the question editor instead, so learners' past answers always point at real options.
create or replace function public.admin_set_options(
  p_question uuid,
  p_options text[],
  p_correct int default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stem text;
  v_expl text;
  v_list text[] := '{}';
  v_item text;
  v_count int;
  i int;
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  select q.stem, q.explanation into v_stem, v_expl from questions q where q.id = p_question for update;
  if not found then
    raise exception 'Question not found' using errcode = 'no_data_found';
  end if;
  if (select count(*) from question_options o where o.question_id = p_question) >= 2 then
    raise exception 'This question already has options. Edit them in the question editor.'
      using errcode = 'check_violation';
  end if;

  foreach v_item in array coalesce(p_options, '{}'::text[]) loop
    if length(btrim(coalesce(v_item, ''))) > 0 then
      v_list := v_list || btrim(v_item);
    end if;
  end loop;
  v_count := coalesce(array_length(v_list, 1), 0);
  if v_count < 2 or v_count > 5 then
    raise exception 'Give between two and five options.' using errcode = 'check_violation';
  end if;
  if p_correct is not null and (p_correct < 1 or p_correct > v_count) then
    raise exception 'The answer must be one of the options.' using errcode = 'check_violation';
  end if;
  if (select count(distinct lower(x)) from unnest(v_list) as x) < v_count then
    raise exception 'Two options read the same.' using errcode = 'check_violation';
  end if;

  delete from question_options where question_id = p_question;
  for i in 1 .. v_count loop
    insert into question_options (question_id, label, content, position, is_correct)
    values (p_question, chr(64 + i), v_list[i], i, false);
  end loop;

  -- One path for the key, the version snapshot, the audit row and putting it live.
  return admin_save_question(
    p_question, v_stem, v_expl, '[]'::jsonb,
    case when p_correct is null then null else chr(64 + p_correct) end,
    true
  );
end;
$$;

revoke all on function public.admin_question_queue(text, text, int, int) from public, anon;
revoke all on function public.admin_set_answer_keys(jsonb) from public, anon;
revoke all on function public.admin_set_options(uuid, text[], int) from public, anon;
grant execute on function public.admin_question_queue(text, text, int, int) to authenticated, service_role;
grant execute on function public.admin_set_answer_keys(jsonb) to authenticated, service_role;
grant execute on function public.admin_set_options(uuid, text[], int) to authenticated, service_role;

commit;
