-- ============================================================
-- AceMinds 0008 — pick questions inside the database
--
-- Until now the `cbt` function read the id of EVERY live question in a subject and
-- sampled them in memory — fine for 200 questions, slow for the 15,000+ now live.
-- These two functions do the sampling and the counting in the database and return only
-- what is needed. `cbt` uses them when they exist and falls back to the old way when
-- they do not, so the function and this migration can go out in either order.
--
-- Safe to run again.
-- ============================================================

-- Random live question ids of one kind (objective or theory), for a subject and/or topic.
create or replace function public.pick_question_ids(
  p_subject uuid default null,
  p_topic uuid default null,
  p_theory boolean default false,
  p_limit int default 10,
  p_exclude uuid[] default '{}'
)
returns table (id uuid)
language sql
volatile
security definer
set search_path = public
as $$
  select q.id
  from questions q
  join topics t on t.id = q.topic_id
  where q.status = 'published'
    and (q.type = 'theory') = coalesce(p_theory, false)
    and (p_topic is null or q.topic_id = p_topic)
    and (p_subject is null or t.subject_id = p_subject)
    and not (q.id = any (coalesce(p_exclude, '{}'::uuid[])))
  order by random()
  limit greatest(0, least(coalesce(p_limit, 10), 500));
$$;

-- Live questions per topic of one subject, split by kind.
create or replace function public.topic_question_counts(p_subject uuid)
returns table (topic_id uuid, objective_count bigint, theory_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select q.topic_id,
         count(*) filter (where q.type <> 'theory') as objective_count,
         count(*) filter (where q.type = 'theory') as theory_count
  from questions q
  join topics t on t.id = q.topic_id
  where q.status = 'published' and t.subject_id = p_subject
  group by q.topic_id;
$$;

-- Server-side only: students never call these directly.
revoke all on function public.pick_question_ids(uuid, uuid, boolean, int, uuid[]) from public, anon, authenticated;
revoke all on function public.topic_question_counts(uuid) from public, anon, authenticated;
grant execute on function public.pick_question_ids(uuid, uuid, boolean, int, uuid[]) to service_role;
grant execute on function public.topic_question_counts(uuid) to service_role;

-- Picking by subject goes topic by topic (topics are already indexed by subject through
-- their unique (subject_id, name)); this makes the second hop cover the status filter.
create index if not exists questions_topic_status_idx on questions (topic_id, status);
