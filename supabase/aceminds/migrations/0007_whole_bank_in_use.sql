-- ============================================================
-- AceMinds 0007 — the whole bank in use
--
-- Owner decision, 13 December 2026: nothing in the question bank is to be wasted, and every
-- exam is switched on. This migration adds what the app needs for that. It is idempotent —
-- safe to run more than once — and must run AFTER 0006.
--
--   1. A fifth exam, "University courses" (GST and NOUN course papers), so the university
--      material that no secondary-school exam offers has a home.
--   2. Theory practice: questions that cannot be machine-marked (essay questions, and
--      objective questions whose answer key is not on file) are served self-marked.
--      `questions.type` now says how a question is served, and triggers keep it true:
--        mcq    — 2+ options and at least one marked correct → practice and mock exams
--        theory — everything else                           → theory practice
--   3. Mock papers for WAEC, NECO, Post-UTME and University courses.
--   4. Every exam switched ON.
--   5. At most one running mock per learner (two fast taps used to open two).
--   6. Admin tools: bank summary, fix queues, one-step answer key, atomic question save
--      with a version snapshot.
--
-- It publishes nothing and moves no question. Run ops/bank-repair.sql and then
-- ops/publish-all.sql for that (or ops/go-live.sql, which is all of it in one file).
-- ============================================================
begin;

-- ---------- 1. University courses ----------
insert into exam_boards (code, name)
values ('UNI', 'University screening (Post-UTME)')
on conflict (code) do nothing;

update exam_boards set name = 'Universities (Post-UTME and course papers)' where code = 'UNI';

insert into exam_types (board_id, code, name, available)
select b.id, 'UGRAD', 'University courses', true
from exam_boards b
where b.code = 'UNI'
  and not exists (select 1 from exam_types t where t.board_id = b.id and t.code = 'UGRAD');

insert into subjects (code, name) values
  ('GST', 'General Studies (GST)'),
  ('UNC', 'University Course Papers')
on conflict (code) do update set name = excluded.name;

insert into exam_subjects (exam_type_id, subject_id)
select t.id, s.id
from exam_types t
join exam_boards b on b.id = t.board_id
join subjects s on s.code in ('GST', 'UNC')
where b.code = 'UNI' and t.code = 'UGRAD'
on conflict do nothing;

-- ---------- 2. Theory practice ----------
create table if not exists theory_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references questions (id) on delete cascade,
  subject_id uuid references subjects (id) on delete set null,
  topic_id uuid references topics (id) on delete set null,
  -- The learner marks their own answer against the guide.
  rating text check (rating in ('got_it', 'partly', 'missed')),
  revealed_at timestamptz not null default now(),
  rated_at timestamptz
);

create index if not exists theory_attempts_user_time_idx on theory_attempts (user_id, revealed_at desc);
create index if not exists theory_attempts_user_question_idx on theory_attempts (user_id, question_id);

alter table theory_attempts enable row level security;

-- Learners read their own history; writes happen only in the cbt function (service role).
drop policy if exists theory_attempts_select_own on theory_attempts;
create policy theory_attempts_select_own on theory_attempts
  for select to authenticated
  using (user_id = auth.uid() or is_admin());

create index if not exists questions_status_type_idx on questions (status, type);

-- The import loaders (supabase/aceminds/imports) write these two; make sure they exist
-- wherever this schema is built from the migrations alone.
alter table question_sources add column if not exists url text;
alter table question_sources add column if not exists imported_at timestamptz default now();

-- Free plan: 10 theory questions a day. Paid plans: no limit.
update plans
set entitlements = entitlements || '{"theory_daily_limit": 10}'::jsonb
where code = 'free' and not (entitlements ? 'theory_daily_limit');

update plans
set entitlements = entitlements || '{"theory_daily_limit": null}'::jsonb
where code <> 'free' and not (entitlements ? 'theory_daily_limit');

-- How a question is served follows from its options, whoever wrote them (import, Admin
-- screen, SQL editor). 'multiple-response' is left alone.
create or replace function public.question_served_as(p_question uuid)
returns question_type
language sql
stable
set search_path = public
as $$
  select case
    when count(*) >= 2 and count(*) filter (where o.is_correct) >= 1 then 'mcq'::question_type
    else 'theory'::question_type
  end
  from question_options o
  where o.question_id = p_question
$$;

create or replace function public.questions_keep_type()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status = 'published' and old.status is distinct from 'published' then
    if length(btrim(coalesce(new.stem, ''))) = 0 then
      raise exception 'A question needs its text before it can be published.'
        using errcode = 'check_violation';
    end if;
    if new.type in ('mcq', 'theory') then
      new.type := question_served_as(new.id);
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists questions_keep_type on questions;
create trigger questions_keep_type
  before update of status on questions
  for each row execute function questions_keep_type();

create or replace function public.question_options_keep_type()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  qid uuid := coalesce(new.question_id, old.question_id);
  served question_type;
begin
  served := question_served_as(qid);
  update questions
  set type = served
  where id = qid and type in ('mcq', 'theory') and type <> served;
  return null;
end;
$$;

drop trigger if exists question_options_keep_type on question_options;
create trigger question_options_keep_type
  after insert or delete or update of is_correct, question_id on question_options
  for each row execute function question_options_keep_type();

-- Public counts. published_question_counts() (0006) keeps counting every live question;
-- this one splits them so the app can offer theory practice only where there is some.
create or replace function public.published_question_split()
returns table (subject_code text, objective_count bigint, theory_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select upper(s.code) as subject_code,
         count(*) filter (where q.type <> 'theory')::bigint as objective_count,
         count(*) filter (where q.type = 'theory')::bigint as theory_count
  from questions q
  join topics t on t.id = q.topic_id
  join subjects s on s.id = t.subject_id
  where q.status = 'published'
  group by upper(s.code)
$$;

revoke all on function public.published_question_split() from public;
grant execute on function public.published_question_split() to anon, authenticated, service_role;

-- ---------- 3. Mock papers ----------
-- Modes the cbt function understands (functions/cbt/index.ts):
--   profile_subjects — one sitting made of the learner's own subjects (UTME, Post-UTME)
--   single_subject   — the learner picks ONE of their subjects per sitting (SSCE papers
--                      are sat one subject at a time)
-- `seconds_per_question` sets the clock from the number of questions actually served.
-- Counts and timings follow the usual objective papers; a school or a year can differ, and
-- the app says so. Change the numbers here — no deploy needed.

-- UTME (unchanged from 0006, restated so this file is complete on its own).
insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select 'd1000000-0000-4000-8000-000000000002', t.id, 'UTME Full Mock', 7200, 180,
       '{"mode":"profile_subjects","first":["ENG"],"per_subject":{"ENG":60},"per_subject_default":40,"max_subjects":4,"feedback":"after_submit"}'::jsonb,
       true
from exam_types t join exam_boards b on b.id = t.board_id
where b.code = 'JAMB' and t.code = 'UTME'
on conflict (id) do nothing;

insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select 'd1000000-0000-4000-8000-000000000003', t.id, 'WAEC Objective Paper', 3600, 50,
       '{"mode":"single_subject","per_subject":{"ENG":80},"per_subject_default":50,"minutes":{"MTH":90,"PHY":75},"minutes_default":60,"feedback":"after_submit"}'::jsonb,
       true
from exam_types t join exam_boards b on b.id = t.board_id
where b.code = 'WAEC' and t.code = 'SSCE'
on conflict (id) do update
  set title = excluded.title, duration_seconds = excluded.duration_seconds,
      question_count = excluded.question_count, config = excluded.config;

insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select 'd1000000-0000-4000-8000-000000000004', t.id, 'NECO Objective Paper', 3600, 60,
       '{"mode":"single_subject","per_subject":{"ENG":80},"per_subject_default":60,"minutes":{"MTH":90},"minutes_default":60,"feedback":"after_submit"}'::jsonb,
       true
from exam_types t join exam_boards b on b.id = t.board_id
where b.code = 'NECO' and t.code = 'SSCE'
on conflict (id) do update
  set title = excluded.title, duration_seconds = excluded.duration_seconds,
      question_count = excluded.question_count, config = excluded.config;

insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select 'd1000000-0000-4000-8000-000000000005', t.id, 'Post-UTME Screening Mock', 3600, 100,
       '{"mode":"profile_subjects","first":["PUTME","ENG","MTH"],"per_subject_default":20,"max_subjects":5,"seconds_per_question":36,"feedback":"after_submit"}'::jsonb,
       true
from exam_types t join exam_boards b on b.id = t.board_id
where b.code = 'UNI' and t.code = 'PUTME'
on conflict (id) do update
  set title = excluded.title, duration_seconds = excluded.duration_seconds,
      question_count = excluded.question_count, config = excluded.config;

insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config, active)
select 'd1000000-0000-4000-8000-000000000006', t.id, 'University Course Test', 2700, 50,
       '{"mode":"single_subject","per_subject_default":50,"minutes_default":45,"feedback":"after_submit"}'::jsonb,
       true
from exam_types t join exam_boards b on b.id = t.board_id
where b.code = 'UNI' and t.code = 'UGRAD'
on conflict (id) do update
  set title = excluded.title, duration_seconds = excluded.duration_seconds,
      question_count = excluded.question_count, config = excluded.config;

-- ---------- 4. Every exam on ----------
update exam_types set available = true where not available;

-- ---------- 5. One running mock per learner ----------
-- Keep the newest running mock for anyone who has several, close the rest, then let the
-- database refuse a second one. (The cbt function resumes the running mock instead.)
with ranked as (
  select id, row_number() over (partition by user_id order by started_at desc, id) as rn
  from exam_sessions
  where status = 'in_progress' and mode = 'mock'
)
update exam_sessions s
set status = 'auto_submitted', submitted_at = now()
from ranked r
where s.id = r.id and r.rn > 1;

create unique index if not exists exam_sessions_one_running_mock
  on exam_sessions (user_id)
  where status = 'in_progress' and mode = 'mock';

-- ---------- 6. Admin tools ----------
-- All four check is_admin() themselves and run as the owner, so they work the same from
-- the Admin screen whatever the table policies are.

create or replace function public.admin_bank_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;

  with q as (
    select q.id, q.status, q.type,
           length(btrim(coalesce(q.stem, ''))) = 0 as no_text,
           length(btrim(coalesce(q.explanation, ''))) = 0 as no_explanation,
           (select count(*) from question_options o where o.question_id = q.id) as options,
           (select count(*) from question_options o where o.question_id = q.id and o.is_correct) as correct
    from questions q
  )
  select jsonb_build_object(
    'total',            count(*),
    'live',             count(*) filter (where status = 'published'),
    'live_objective',   count(*) filter (where status = 'published' and type <> 'theory'),
    'live_theory',      count(*) filter (where status = 'published' and type = 'theory'),
    'not_live',         count(*) filter (where status in ('draft', 'review', 'approved')),
    'archived',         count(*) filter (where status = 'archived'),
    -- fix queues (archived questions are not counted)
    'needs_key',        count(*) filter (where status <> 'archived' and options >= 2 and correct = 0),
    'no_guide',         count(*) filter (where status <> 'archived' and options < 2 and no_explanation and not no_text),
    'no_explanation',   count(*) filter (where status <> 'archived' and options >= 2 and correct >= 1 and no_explanation),
    'no_text',          count(*) filter (where status <> 'archived' and no_text)
  )
  into result
  from q;

  return result;
end;
$$;

-- (Dropped first: migration 0009 adds columns to what this returns, and Postgres will not
-- replace a function with one that returns something different.)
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
  total bigint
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
  )
  select p.id, p.bank_code, p.subject_code, p.topic_name, p.status, p.stem, p.explanation,
         coalesce((
           select jsonb_agg(jsonb_build_object(
                    'id', o.id, 'label', o.label, 'content', o.content, 'is_correct', o.is_correct
                  ) order by o.position, o.label)
           from question_options o where o.question_id = p.id
         ), '[]'::jsonb) as options,
         count(*) over () as total
  from picked p
  order by p.subject_code, p.created_at, p.id
  limit greatest(1, least(coalesce(p_limit, 20), 100))
  offset greatest(0, coalesce(p_offset, 0));
end;
$$;

-- Save a question in one transaction: text, explanation, options, the answer key, and a
-- snapshot of the new version. Pass p_correct_label = null for a theory question.
create or replace function public.admin_save_question(
  p_question uuid,
  p_stem text,
  p_explanation text,
  p_options jsonb default '[]'::jsonb,   -- [{ "id": uuid, "content": text }]
  p_correct_label text default null,
  p_publish boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stem text := btrim(coalesce(p_stem, ''));
  v_version int;
  v_type question_type;
  v_status content_status;
  opt jsonb;
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  if length(v_stem) < 5 then
    raise exception 'The question text is too short.' using errcode = 'check_violation';
  end if;
  perform 1 from questions where id = p_question for update;
  if not found then
    raise exception 'Question not found' using errcode = 'no_data_found';
  end if;

  for opt in select value from jsonb_array_elements(coalesce(p_options, '[]'::jsonb)) loop
    if length(btrim(coalesce(opt ->> 'content', ''))) = 0 then
      raise exception 'Every option needs text.' using errcode = 'check_violation';
    end if;
    update question_options
    set content = btrim(opt ->> 'content')
    where id = (opt ->> 'id')::uuid and question_id = p_question;
  end loop;

  if p_correct_label is not null and btrim(p_correct_label) <> '' then
    if not exists (
      select 1 from question_options where question_id = p_question and label = btrim(p_correct_label)
    ) then
      raise exception 'There is no option % on this question.', p_correct_label using errcode = 'check_violation';
    end if;
    -- Mark the new answer before clearing the others: the question is never left unkeyed.
    update question_options set is_correct = true
    where question_id = p_question and label = btrim(p_correct_label) and not is_correct;
    update question_options set is_correct = false
    where question_id = p_question and label <> btrim(p_correct_label) and is_correct;
  end if;

  update questions
  set stem = v_stem,
      explanation = btrim(coalesce(p_explanation, '')),
      version = version + 1,
      status = case when p_publish then 'published'::content_status else status end
  where id = p_question
  returning version, status into v_version, v_status;

  -- The triggers retype on option or status changes; this covers a save that changed neither.
  update questions
  set type = question_served_as(id)
  where id = p_question and type in ('mcq', 'theory') and type <> question_served_as(id);
  select type into v_type from questions where id = p_question;

  insert into question_versions (question_id, version, snapshot, created_by)
  select q.id, q.version,
         jsonb_build_object(
           'stem', q.stem,
           'explanation', q.explanation,
           'type', q.type,
           'status', q.status,
           'options', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'label', o.label, 'content', o.content, 'is_correct', o.is_correct
                    ) order by o.position, o.label)
             from question_options o where o.question_id = q.id
           ), '[]'::jsonb)
         ),
         auth.uid()
  from questions q
  where q.id = p_question
  on conflict (question_id, version) do update set snapshot = excluded.snapshot, created_by = excluded.created_by;

  insert into audit_logs (actor_id, action, entity, entity_id, metadata)
  values (auth.uid(), 'question.save', 'question', p_question::text,
          jsonb_build_object('version', v_version, 'type', v_type, 'status', v_status));

  return jsonb_build_object('id', p_question, 'version', v_version, 'type', v_type, 'status', v_status);
end;
$$;

-- One step for the "needs an answer" queue: mark the answer and put the question live as
-- an objective question.
create or replace function public.admin_set_answer_key(p_question uuid, p_label text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  q record;
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  select id, stem, explanation into q from questions where id = p_question;
  if not found then
    raise exception 'Question not found' using errcode = 'no_data_found';
  end if;
  return admin_save_question(p_question, q.stem, q.explanation, '[]'::jsonb, p_label, true);
end;
$$;

revoke all on function public.admin_bank_summary() from public, anon;
revoke all on function public.admin_question_queue(text, text, int, int) from public, anon;
revoke all on function public.admin_save_question(uuid, text, text, jsonb, text, boolean) from public, anon;
revoke all on function public.admin_set_answer_key(uuid, text) from public, anon;
grant execute on function public.admin_bank_summary() to authenticated, service_role;
grant execute on function public.admin_question_queue(text, text, int, int) to authenticated, service_role;
grant execute on function public.admin_save_question(uuid, text, text, jsonb, text, boolean) to authenticated, service_role;
grant execute on function public.admin_set_answer_key(uuid, text) to authenticated, service_role;

commit;

-- ---------- verify ----------
-- select b.code as board, t.code as exam, t.available,
--        (select count(*) from exam_subjects es where es.exam_type_id = t.id) as subjects,
--        (select count(*) from mock_templates m where m.exam_type_id = t.id and m.active) as mock_papers
-- from exam_types t join exam_boards b on b.id = t.board_id order by 1, 2;
--   expected: every exam available = true with 1 mock paper;
--             JAMB/UTME 25 · NECO/SSCE 27 · UNI/PUTME 26 · UNI/UGRAD 2 · WAEC/SSCE 27 subjects
