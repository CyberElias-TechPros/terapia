-- ============================================================
-- AceMinds import — jamb-cbt-platform sample (schema demo)
-- Generated 2026-12-11T20:25:09.382Z by tools/import-questions.mjs
-- 6 questions, ALL AS status='draft' (publish via review workflow)
-- Licence on file: Terms unknown — verify before commercial use
-- ============================================================
begin;

-- Subjects
insert into subjects (code, name) values ('BIO', 'Biology') on conflict (code) do nothing;
insert into subjects (code, name) values ('CHM', 'Chemistry') on conflict (code) do nothing;
insert into subjects (code, name) values ('ENG', 'Use of English') on conflict (code) do nothing;
insert into subjects (code, name) values ('MTH', 'Mathematics') on conflict (code) do nothing;
insert into subjects (code, name) values ('PHY', 'Physics') on conflict (code) do nothing;

-- Topics (created only when neither code nor subject+name exists)
insert into topics (code, subject_id, name)
select 'bio-cell-biology', s.id, 'Cell Biology' from subjects s
where s.code = 'BIO'
  and not exists (
    select 1 from topics t where t.subject_id = s.id
      and (t.code = 'bio-cell-biology' or t.name = 'Cell Biology')
  )
on conflict (code) do nothing;
insert into topics (code, subject_id, name)
select 'chm-atomic-structure', s.id, 'Atomic Structure' from subjects s
where s.code = 'CHM'
  and not exists (
    select 1 from topics t where t.subject_id = s.id
      and (t.code = 'chm-atomic-structure' or t.name = 'Atomic Structure')
  )
on conflict (code) do nothing;
insert into topics (code, subject_id, name)
select 'eng-lexis-and-structure', s.id, 'Lexis and Structure' from subjects s
where s.code = 'ENG'
  and not exists (
    select 1 from topics t where t.subject_id = s.id
      and (t.code = 'eng-lexis-and-structure' or t.name = 'Lexis and Structure')
  )
on conflict (code) do nothing;
insert into topics (code, subject_id, name)
select 'mth-algebra', s.id, 'Algebra' from subjects s
where s.code = 'MTH'
  and not exists (
    select 1 from topics t where t.subject_id = s.id
      and (t.code = 'mth-algebra' or t.name = 'Algebra')
  )
on conflict (code) do nothing;
insert into topics (code, subject_id, name)
select 'phy-motion', s.id, 'Motion' from subjects s
where s.code = 'PHY'
  and not exists (
    select 1 from topics t where t.subject_id = s.id
      and (t.code = 'phy-motion' or t.name = 'Motion')
  )
on conflict (code) do nothing;

-- Questions (draft) + options + provenance
with ins as (
  insert into questions (bank_code, topic_id, type, difficulty, year, status, stem, explanation)
  select 'jcb-bio-00001', (select t.id from topics t join subjects s2 on s2.id = t.subject_id
         where s2.code = 'BIO'
           and (t.code = 'bio-cell-biology' or t.name = 'Cell Biology')
         order by (t.code = 'bio-cell-biology') desc
         limit 1), 'mcq', 2, null, 'draft',
         'Which organelle is responsible for energy production in a cell?', 'The mitochondrion produces ATP, which provides usable energy for cellular activities.'
  on conflict (bank_code) do nothing
  returning id
)
insert into question_options (question_id, label, content, position, is_correct)
select ins.id, v.label, v.content, v.pos, v.correct
from ins
cross join (values
         ('A', 'Ribosome', 1, false),
         ('B', 'Mitochondrion', 2, true),
         ('C', 'Nucleus', 3, false),
         ('D', 'Golgi apparatus', 4, false)
       ) as v(label, content, pos, correct);
insert into question_sources (question_id, source, licence)
select q.id, 'jamb-cbt-platform sample (schema demo)', 'Terms unknown — verify before commercial use' from questions q
where q.bank_code = 'jcb-bio-00001'
  and not exists (select 1 from question_sources s where s.question_id = q.id and s.source = 'jamb-cbt-platform sample (schema demo)');

with ins as (
  insert into questions (bank_code, topic_id, type, difficulty, year, status, stem, explanation)
  select 'jcb-bio-00002', (select t.id from topics t join subjects s2 on s2.id = t.subject_id
         where s2.code = 'BIO'
           and (t.code = 'bio-cell-biology' or t.name = 'Cell Biology')
         order by (t.code = 'bio-cell-biology') desc
         limit 1), 'mcq', 1, null, 'draft',
         'Which structure controls the activities of a living cell?', 'The nucleus controls cell activities and stores genetic information.'
  on conflict (bank_code) do nothing
  returning id
)
insert into question_options (question_id, label, content, position, is_correct)
select ins.id, v.label, v.content, v.pos, v.correct
from ins
cross join (values
         ('A', 'Cell membrane', 1, false),
         ('B', 'Nucleus', 2, true),
         ('C', 'Cytoplasm', 3, false),
         ('D', 'Cell wall', 4, false)
       ) as v(label, content, pos, correct);
insert into question_sources (question_id, source, licence)
select q.id, 'jamb-cbt-platform sample (schema demo)', 'Terms unknown — verify before commercial use' from questions q
where q.bank_code = 'jcb-bio-00002'
  and not exists (select 1 from question_sources s where s.question_id = q.id and s.source = 'jamb-cbt-platform sample (schema demo)');

with ins as (
  insert into questions (bank_code, topic_id, type, difficulty, year, status, stem, explanation)
  select 'jcb-chm-00003', (select t.id from topics t join subjects s2 on s2.id = t.subject_id
         where s2.code = 'CHM'
           and (t.code = 'chm-atomic-structure' or t.name = 'Atomic Structure')
         order by (t.code = 'chm-atomic-structure') desc
         limit 1), 'mcq', 2, null, 'draft',
         'Which particle is found in the nucleus of an atom?', 'Protons are located in the nucleus; electrons orbit around it.'
  on conflict (bank_code) do nothing
  returning id
)
insert into question_options (question_id, label, content, position, is_correct)
select ins.id, v.label, v.content, v.pos, v.correct
from ins
cross join (values
         ('A', 'Electron', 1, false),
         ('B', 'Proton', 2, true),
         ('C', 'Neutron', 3, false),
         ('D', 'Photon', 4, false)
       ) as v(label, content, pos, correct);
insert into question_sources (question_id, source, licence)
select q.id, 'jamb-cbt-platform sample (schema demo)', 'Terms unknown — verify before commercial use' from questions q
where q.bank_code = 'jcb-chm-00003'
  and not exists (select 1 from question_sources s where s.question_id = q.id and s.source = 'jamb-cbt-platform sample (schema demo)');

with ins as (
  insert into questions (bank_code, topic_id, type, difficulty, year, status, stem, explanation)
  select 'jcb-eng-00004', (select t.id from topics t join subjects s2 on s2.id = t.subject_id
         where s2.code = 'ENG'
           and (t.code = 'eng-lexis-and-structure' or t.name = 'Lexis and Structure')
         order by (t.code = 'eng-lexis-and-structure') desc
         limit 1), 'mcq', 1, null, 'draft',
         'Choose the correct synonym for ''vivid''.', '''Vivid'' means bright or lively; it is closest in meaning to ''bright''.'
  on conflict (bank_code) do nothing
  returning id
)
insert into question_options (question_id, label, content, position, is_correct)
select ins.id, v.label, v.content, v.pos, v.correct
from ins
cross join (values
         ('A', 'Dull', 1, false),
         ('B', 'Bright', 2, true),
         ('C', 'Silent', 3, false),
         ('D', 'Slow', 4, false)
       ) as v(label, content, pos, correct);
insert into question_sources (question_id, source, licence)
select q.id, 'jamb-cbt-platform sample (schema demo)', 'Terms unknown — verify before commercial use' from questions q
where q.bank_code = 'jcb-eng-00004'
  and not exists (select 1 from question_sources s where s.question_id = q.id and s.source = 'jamb-cbt-platform sample (schema demo)');

with ins as (
  insert into questions (bank_code, topic_id, type, difficulty, year, status, stem, explanation)
  select 'jcb-mth-00005', (select t.id from topics t join subjects s2 on s2.id = t.subject_id
         where s2.code = 'MTH'
           and (t.code = 'mth-algebra' or t.name = 'Algebra')
         order by (t.code = 'mth-algebra') desc
         limit 1), 'mcq', 1, null, 'draft',
         'Solve for x: 2x + 5 = 15', '2x = 10, so x = 5.'
  on conflict (bank_code) do nothing
  returning id
)
insert into question_options (question_id, label, content, position, is_correct)
select ins.id, v.label, v.content, v.pos, v.correct
from ins
cross join (values
         ('A', '3', 1, false),
         ('B', '4', 2, false),
         ('C', '5', 3, true),
         ('D', '6', 4, false)
       ) as v(label, content, pos, correct);
insert into question_sources (question_id, source, licence)
select q.id, 'jamb-cbt-platform sample (schema demo)', 'Terms unknown — verify before commercial use' from questions q
where q.bank_code = 'jcb-mth-00005'
  and not exists (select 1 from question_sources s where s.question_id = q.id and s.source = 'jamb-cbt-platform sample (schema demo)');

with ins as (
  insert into questions (bank_code, topic_id, type, difficulty, year, status, stem, explanation)
  select 'jcb-phy-00006', (select t.id from topics t join subjects s2 on s2.id = t.subject_id
         where s2.code = 'PHY'
           and (t.code = 'phy-motion' or t.name = 'Motion')
         order by (t.code = 'phy-motion') desc
         limit 1), 'mcq', 2, null, 'draft',
         'The rate of change of velocity with time is called ________.', 'Acceleration is the rate of change of velocity with time.'
  on conflict (bank_code) do nothing
  returning id
)
insert into question_options (question_id, label, content, position, is_correct)
select ins.id, v.label, v.content, v.pos, v.correct
from ins
cross join (values
         ('A', 'Velocity', 1, false),
         ('B', 'Acceleration', 2, true),
         ('C', 'Displacement', 3, false),
         ('D', 'Speed', 4, false)
       ) as v(label, content, pos, correct);
insert into question_sources (question_id, source, licence)
select q.id, 'jamb-cbt-platform sample (schema demo)', 'Terms unknown — verify before commercial use' from questions q
where q.bank_code = 'jcb-phy-00006'
  and not exists (select 1 from question_sources s where s.question_id = q.id and s.source = 'jamb-cbt-platform sample (schema demo)');

commit;