-- ============================================================
-- AceMinds — tidy the topic list
--
-- How to use: Supabase → SQL Editor → paste this whole file → Run. Safe to run again.
-- Run it after ops/go-live.sql, and again after any import.
--
-- What it changes (small, and only where there is no judgement to make):
--   1. Topics in the SAME subject whose names are the same once capitals, punctuation,
--      "&" / "and" and extra spaces are ignored ("Lexis & Structure", "LEXIS AND
--      STRUCTURE.") become one topic. The one with the most live questions is kept; the
--      questions and each learner's history move to it; the empty one is removed.
--      No question is deleted, withdrawn or changed.
--   2. Topic names lose stray spaces at the ends and doubled spaces inside.
--
-- What it only reports, for a person to decide (the result grid at the end):
--   - "merged"              what step 1 did in this run
--   - "possible duplicate"  two topics in a subject that differ by a plural, a small word
--                           or spacing ("Structure of Matter" / "Structures of matter")
--   - "code cut short"      a topic code of exactly 64 characters (cut off by an import)
--   - "short code"          a topic code under 3 characters
--   - "no code"             a topic the app and the public pages cannot address
--   - "no live questions"   per subject, how many topics have nothing published (the app
--                           and the public pages hide these; they are not removed)
--
-- To merge a "possible duplicate" by hand, keeping KEEP and removing GONE (both are topic
-- codes from the grid):
--   update questions set topic_id = (select id from topics where code = 'KEEP')
--     where topic_id = (select id from topics where code = 'GONE');
--   delete from topics where code = 'GONE';
-- ============================================================

begin;

set local statement_timeout = '10min';

-- The part of a name that matters when asking "is this the same topic?".
create or replace function pg_temp.topic_key(p text)
returns text
language sql
immutable
as $$
  select btrim(regexp_replace(
    regexp_replace(replace(lower(coalesce(p, '')), '&', ' and '), '[^a-z0-9 ]+', ' ', 'g'),
    '\s+', ' ', 'g'))
$$;

-- A looser key, used only to REPORT look-alikes: no small words, no plural "s", no spaces.
create or replace function pg_temp.topic_loose_key(p text)
returns text
language sql
immutable
as $$
  select regexp_replace(
    regexp_replace(
      regexp_replace(' ' || pg_temp.topic_key(p) || ' ', ' (and|of|the|in|on|to|a|an) ', ' ', 'g'),
      's ', ' ', 'g'),
    '\s+', '', 'g')
$$;

create temp table topic_cleanup_log (
  what text not null,
  subject text,
  topic text,
  detail text
) on commit drop;

-- ---------- 1. same name, same subject → one topic ----------
do $$
declare
  r record;
  v_moved int;
begin
  for r in
    with scored as (
      select t.id, t.name, t.code, t.subject_id, pg_temp.topic_key(t.name) as k,
             (select count(*) from questions q where q.topic_id = t.id and q.status = 'published') as live,
             (select count(*) from questions q where q.topic_id = t.id) as total
      from topics t
    ),
    ranked as (
      select s.*,
             row_number() over w as rn,
             first_value(s.id) over w as keeper_id,
             first_value(s.name) over w as keeper_name
      from scored s
      where s.k <> ''
      window w as (partition by s.subject_id, s.k order by (s.code is null), s.live desc, s.total desc, s.id)
    )
    select x.id, x.name, x.total, x.keeper_id, x.keeper_name, sub.code as subject_code
    from ranked x join subjects sub on sub.id = x.subject_id
    where x.rn > 1
  loop
    update questions set topic_id = r.keeper_id where topic_id = r.id;
    get diagnostics v_moved = row_count;
    update practice_logs set topic_id = r.keeper_id where topic_id = r.id;
    update result_breakdowns set topic_id = r.keeper_id where topic_id = r.id;
    if to_regclass('public.theory_attempts') is not null then
      update theory_attempts set topic_id = r.keeper_id where topic_id = r.id;
    end if;
    update topics set parent_id = r.keeper_id where parent_id = r.id;
    delete from topics where id = r.id;
    insert into topic_cleanup_log values (
      'merged', r.subject_code, r.keeper_name,
      format('"%s" joined it (%s question%s moved)', r.name, v_moved, case when v_moved = 1 then '' else 's' end));
  end loop;
end $$;

-- ---------- 2. stray spaces in names ----------
update topics t
set name = regexp_replace(btrim(t.name), '\s+', ' ', 'g')
where t.name <> regexp_replace(btrim(t.name), '\s+', ' ', 'g')
  and not exists (
    select 1 from topics o
    where o.subject_id = t.subject_id and o.id <> t.id
      and o.name = regexp_replace(btrim(t.name), '\s+', ' ', 'g'));

-- ---------- result (read-only) ----------
with live as (
  select t.id, t.code, t.name, t.subject_id, s.code as subject_code,
         (select count(*) from questions q where q.topic_id = t.id and q.status = 'published') as live
  from topics t join subjects s on s.id = t.subject_id
),
report as (
  select 1 as ord, what, subject, topic, detail from topic_cleanup_log
  union all
  select 2, 'possible duplicate', a.subject_code, a.name,
         format('looks like "%s" — codes %s (%s live) and %s (%s live)', b.name, coalesce(a.code, '—'), a.live, coalesce(b.code, '—'), b.live)
  from live a join live b
    on b.subject_id = a.subject_id and a.id < b.id
   and pg_temp.topic_loose_key(a.name) = pg_temp.topic_loose_key(b.name)
   and pg_temp.topic_loose_key(a.name) <> ''
  union all
  select 3, 'code cut short', subject_code, name, format('code is exactly 64 characters: %s', code) from live where length(code) = 64
  union all
  select 4, 'short code', subject_code, name, format('code "%s", %s live', code, live) from live where length(code) < 3
  union all
  select 5, 'no code', subject_code, name, format('%s live', live) from live where code is null
  union all
  select 6, 'no live questions', subject_code, null,
         format('%s of %s topics have nothing published', count(*) filter (where live = 0), count(*))
  from live group by subject_code having count(*) filter (where live = 0) > 0
)
select what, subject, topic, detail from report order by ord, subject, topic;

commit;
