-- ============================================================
-- AceMinds 0012 — live question counts per topic, for the public topic pages
--
-- The public pages (/topics and /topics/<subject>) listed every topic in the database,
-- including topics whose questions are all withdrawn or not yet published. A visitor who
-- signed up for such a topic found nothing to practise. This function lets the site list
-- only topics that have live questions, and say how many.
--
-- It gives counts only — no question text, no answers — so anyone may call it, like
-- published_question_split() (0007).
--
-- Safe to run again.
-- ============================================================

create or replace function public.public_topic_counts()
returns table (topic_code text, subject_code text, objective_count bigint, theory_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select t.code as topic_code,
         upper(s.code) as subject_code,
         count(*) filter (where q.type <> 'theory')::bigint as objective_count,
         count(*) filter (where q.type = 'theory')::bigint as theory_count
  from questions q
  join topics t on t.id = q.topic_id
  join subjects s on s.id = t.subject_id
  where q.status = 'published' and t.code is not null
  group by t.code, upper(s.code)
$$;

revoke all on function public.public_topic_counts() from public;
grant execute on function public.public_topic_counts() to anon, authenticated, service_role;

-- ---------- check ----------
-- select subject_code, count(*) as topics, sum(objective_count + theory_count) as questions
-- from public_topic_counts() group by 1 order by 1;
