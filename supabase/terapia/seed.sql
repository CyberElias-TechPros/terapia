-- Terapia seed (idempotent) — sample pathway, lessons, exercises
-- docs/04-database-design.md §B / docs/00-master-plan.md

-- Pathway: Getting started (published)
insert into pathways (id, slug, title, level, description, published, sort) values
  ('f1000000-0000-4000-8000-000000000001', 'getting-started', 'Getting Started with Terapia', 1,
   'A gentle introduction to guided self-help: how CBT works, what to expect, and your first tools.', true, 0),
  ('f1000000-0000-4000-8000-000000000002', 'managing-stress', 'Managing Stress & Exam Anxiety', 2,
   'Practical skills for pressure moments: grounding, breathing, and reframing unhelpful thoughts.', true, 1)
on conflict do nothing;

-- Courses
insert into courses (id, pathway_id, slug, title, description, sort) values
  ('f2000000-0000-4000-8000-000000000001', 'f1000000-0000-4000-8000-000000000001', 'how-ctbt-works',
   'How guided self-help works', 'What CBT is, why it helps, and how to get the most from each session.', 0),
  ('f2000000-0000-4000-8000-000000000002', 'f1000000-0000-4000-8000-000000000002', 'pressure-moments',
   'Skills for pressure moments', 'Grounding, breathing, and thought reframing for exam nerves.', 0)
on conflict do nothing;

-- Modules
insert into modules (id, course_id, slug, title, sort) values
  ('f3000000-0000-4000-8000-000000000001', 'f2000000-0000-4000-8000-000000000001', 'welcome', 'Welcome', 0),
  ('f3000000-0000-4000-8000-000000000002', 'f2000000-0000-4000-8000-000000000002', 'grounding', 'Grounding skills', 0)
on conflict do nothing;

-- Lessons (non-clinical markdown bodies)
insert into lessons (id, module_id, slug, title, body, sort, clinical) values
  ('f4000000-0000-4000-8000-000000000001', 'f3000000-0000-4000-8000-000000000001', 'what-is-cbt',
   'What is CBT?',
   E'# What is CBT?\n\nCognitive Behavioural Therapy (CBT) is a practical, evidence-informed way of understanding the link between **thoughts, feelings, and behaviour**.\n\nIn guided self-help you will:\n\n1. Learn a few core models\n2. Try short exercises\n3. Notice what works for *you*\n\nNothing here replaces professional care — if things feel heavy, reach out (see Support).',
   0, false),
  ('f4000000-0000-4000-8000-000000000002', 'f3000000-0000-4000-8000-000000000002', 'five-four-three',
   'The 5-4-3-2-1 grounding technique',
   E'# 5-4-3-2-1\n\nWhen anxiety spikes, pull your attention back to the present using your senses:\n\n- **5** things you can see\n- **4** things you can touch\n- **3** things you can hear\n- **2** things you can smell\n- **1** thing you can taste\n\nDo it slowly. The goal is not to relax instantly — it is to *anchor*.',
   0, false)
on conflict do nothing;

-- Exercises (approved-for-use content)
insert into exercises (id, slug, title, principle, safety_notes, estimated_minutes, published, sort) values
  ('f5000000-0000-4000-8000-000000000001', 'grounding-54321', '5-4-3-2-1 Grounding',
   'Sensory anchoring for acute anxiety', 'Stop if you feel more distressed; ground only as long as comfortable.', 5, true, 0),
  ('f5000000-0000-4000-8000-000000000002', 'paced-breathing', 'Paced Breathing',
   'Physiological regulation via slow exhale', 'Stop if you feel dizzy. Never force a breath hold.', 3, true, 1),
  ('f5000000-0000-4000-8000-000000000003', 'thought-record', 'Quick Thought Record',
   'CBT cognitive reframing', 'This is a reflection tool, not a substitute for therapy.', 10, true, 2)
on conflict do nothing;

insert into exercise_steps (id, exercise_id, position, prompt, input_type, config) values
  ('f6000000-0000-4000-8000-000000000001', 'f5000000-0000-4000-8000-000000000001', 1,
   'Look around and name 5 things you can see.', 'text', '{}'::jsonb),
  ('f6000000-0000-4000-8000-000000000002', 'f5000000-0000-4000-8000-000000000001', 2,
   'Name 4 things you can physically feel right now.', 'text', '{}'::jsonb),
  ('f6000000-0000-4000-8000-000000000003', 'f5000000-0000-4000-8000-000000000001', 3,
   'Name 3 things you can hear.', 'text', '{}'::jsonb),
  ('f6000000-0000-4000-8000-000000000004', 'f5000000-0000-4000-8000-000000000001', 4,
   'Name 2 things you can smell (or 2 smells you like).', 'text', '{}'::jsonb),
  ('f6000000-0000-4000-8000-000000000005', 'f5000000-0000-4000-8000-000000000001', 5,
   'Name 1 thing you can taste.', 'text', '{}'::jsonb),
  ('f6000000-0000-4000-8000-000000000006', 'f5000000-0000-4000-8000-000000000002', 1,
   'Breathe in gently for 4 counts.', 'info', '{}'::jsonb),
  ('f6000000-0000-4000-8000-000000000007', 'f5000000-0000-4000-8000-000000000002', 2,
   'Breathe out slowly for 6 counts. Repeat for one minute.', 'info', '{}'::jsonb),
  ('f6000000-0000-4000-8000-000000000008', 'f5000000-0000-4000-8000-000000000003', 1,
   'What situation were you in?', 'text', '{}'::jsonb),
  ('f6000000-0000-4000-8000-000000000009', 'f5000000-0000-4000-8000-000000000003', 2,
   'What automatic thought went through your mind?', 'text', '{}'::jsonb),
  ('f6000000-0000-4000-8000-000000000010', 'f5000000-0000-4000-8000-000000000003', 3,
   'How intense is that feeling right now? (0–10)', 'scale', '{"min":0,"max":10}'::jsonb),
  ('f6000000-0000-4000-8000-000000000011', 'f5000000-0000-4000-8000-000000000003', 4,
   'What is a more balanced way to see this situation?', 'text', '{}'::jsonb),
  ('f6000000-0000-4000-8000-000000000012', 'f5000000-0000-4000-8000-000000000003', 5,
   'Re-rate the feeling now (0–10).', 'scale', '{"min":0,"max":10}'::jsonb)
on conflict do nothing;

select 'terapia seed complete' as result,
  (select count(*) from pathways) as pathways,
  (select count(*) from lessons) as lessons,
  (select count(*) from exercises) as exercises,
  (select count(*) from exercise_steps) as steps;
