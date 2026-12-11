-- ============================================================
-- AceMinds seed — reference data + original sample question bank
-- All questions are AceMinds originals (no copyrighted past questions).
-- Deterministic UUIDs so relationships stay stable across environments.
-- ============================================================

-- ---------- Boards & exam types ----------
insert into exam_boards (id, code, name) values
  ('a1000000-0000-4000-8000-000000000001', 'JAMB', 'Joint Admissions & Matriculation Board'),
  ('a1000000-0000-4000-8000-000000000002', 'WAEC', 'West African Examinations Council'),
  ('a1000000-0000-4000-8000-000000000003', 'NECO', 'National Examinations Council')
on conflict do nothing;

insert into exam_types (id, board_id, code, name, available) values
  ('a2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'UTME', 'UTME', true),
  ('a2000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'SSCE', 'SSCE', false),
  ('a2000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000003', 'SSCE', 'SSCE', false)
on conflict do nothing;

-- ---------- Subjects ----------
insert into subjects (id, code, name) values
  ('b1000000-0000-4000-8000-000000000001', 'ENG', 'Use of English'),
  ('b1000000-0000-4000-8000-000000000002', 'MTH', 'Mathematics'),
  ('b1000000-0000-4000-8000-000000000003', 'PHY', 'Physics'),
  ('b1000000-0000-4000-8000-000000000004', 'CHM', 'Chemistry'),
  ('b1000000-0000-4000-8000-000000000005', 'BIO', 'Biology'),
  ('b1000000-0000-4000-8000-000000000006', 'ECO', 'Economics'),
  ('b1000000-0000-4000-8000-000000000007', 'GOV', 'Government'),
  ('b1000000-0000-4000-8000-000000000008', 'LIT', 'Literature-in-English')
on conflict do nothing;

insert into exam_subjects (exam_type_id, subject_id)
select 'a2000000-0000-4000-8000-000000000001', id from subjects
on conflict do nothing;

-- ---------- Topics ----------
insert into topics (id, code, subject_id, name) values
  ('c1000000-0000-4000-8000-000000000001', 'eng-comp',  'b1000000-0000-4000-8000-000000000001', 'Comprehension'),
  ('c1000000-0000-4000-8000-000000000002', 'eng-lec',   'b1000000-0000-4000-8000-000000000001', 'Lexis & Structure'),
  ('c1000000-0000-4000-8000-000000000003', 'eng-oral',  'b1000000-0000-4000-8000-000000000001', 'Oral English'),
  ('c1000000-0000-4000-8000-000000000004', 'math-alc',  'b1000000-0000-4000-8000-000000000002', 'Algebra'),
  ('c1000000-0000-4000-8000-000000000005', 'math-geo',  'b1000000-0000-4000-8000-000000000002', 'Geometry'),
  ('c1000000-0000-4000-8000-000000000006', 'math-sta',  'b1000000-0000-4000-8000-000000000002', 'Statistics'),
  ('c1000000-0000-4000-8000-000000000007', 'phy-mec',   'b1000000-0000-4000-8000-000000000003', 'Mechanics'),
  ('c1000000-0000-4000-8000-000000000008', 'phy-ele',   'b1000000-0000-4000-8000-000000000003', 'Electricity & Magnetism'),
  ('c1000000-0000-4000-8000-000000000009', 'che-oro',   'b1000000-0000-4000-8000-000000000004', 'Organic Chemistry'),
  ('c1000000-0000-4000-8000-000000000010', 'che-phy',   'b1000000-0000-4000-8000-000000000004', 'Physical Chemistry'),
  ('c1000000-0000-4000-8000-000000000011', 'bio-cell',  'b1000000-0000-4000-8000-000000000005', 'Cell Biology'),
  ('c1000000-0000-4000-8000-000000000012', 'bio-eco',   'b1000000-0000-4000-8000-000000000005', 'Ecology'),
  ('c1000000-0000-4000-8000-000000000013', 'eco-mic',   'b1000000-0000-4000-8000-000000000006', 'Microeconomics'),
  ('c1000000-0000-4000-8000-000000000014', 'eco-mac',   'b1000000-0000-4000-8000-000000000006', 'Macroeconomics'),
  ('c1000000-0000-4000-8000-000000000015', 'gov-inst',  'b1000000-0000-4000-8000-000000000007', 'Nigerian Institutions'),
  ('c1000000-0000-4000-8000-000000000016', 'lit-drama', 'b1000000-0000-4000-8000-000000000008', 'Drama')
on conflict (id) do update set code = excluded.code, name = excluded.name;

-- ---------- Mock template (demo) ----------
insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config) values
  ('d1000000-0000-4000-8000-000000000001',
   'a2000000-0000-4000-8000-000000000001',
   'UTME Demo Mock', 1200, 15,
   '{"feedback":"after_submit","shuffle_options":true}'::jsonb)
on conflict do nothing;

-- ---------- Plans ----------
insert into plans (id, code, name, price_kobo, duration_days, entitlements, sort) values
  ('e1000000-0000-4000-8000-000000000001', 'free',    'Free',     0,        3650, '{"practice_daily_limit": 20, "mocks": 1}', 0),
  ('e1000000-0000-4000-8000-000000000002', 'basic',   'Basic',    150000,   30,   '{"practice_daily_limit": null, "mocks": 10}', 1),
  ('e1000000-0000-4000-8000-000000000003', 'premium', 'Premium',  1000000,  365,  '{"practice_daily_limit": null, "mocks": null, "offline": true, "analytics": "advanced"}', 2)
on conflict do nothing;

-- ============================================================
-- Question bank (original content, published)
-- ============================================================
do $$
declare
  q jsonb;
  opt record;
  qid uuid;
  topic_map jsonb := '{
    "eng-comp":"c1000000-0000-4000-8000-000000000001",
    "eng-lec":"c1000000-0000-4000-8000-000000000002",
    "eng-oral":"c1000000-0000-4000-8000-000000000003",
    "math-alc":"c1000000-0000-4000-8000-000000000004",
    "math-geo":"c1000000-0000-4000-8000-000000000005",
    "math-sta":"c1000000-0000-4000-8000-000000000006",
    "phy-mec":"c1000000-0000-4000-8000-000000000007",
    "phy-ele":"c1000000-0000-4000-8000-000000000008",
    "che-oro":"c1000000-0000-4000-8000-000000000009",
    "che-phy":"c1000000-0000-4000-8000-000000000010",
    "bio-cell":"c1000000-0000-4000-8000-000000000011",
    "bio-eco":"c1000000-0000-4000-8000-000000000012",
    "eco-mic":"c1000000-0000-4000-8000-000000000013",
    "eco-mac":"c1000000-0000-4000-8000-000000000014",
    "gov-inst":"c1000000-0000-4000-8000-000000000015",
    "lit-drama":"c1000000-0000-4000-8000-000000000016"
  }';
  questions jsonb := '[
    {"bank":"q-eng-1","topic":"eng-lec","diff":1,"stem":"Choose the option nearest in meaning to the underlined word: \"The chairman''s remarks were quite *pertinent* to the issue.\"","options":["Irrelevant","Relevant","Lengthy","Confusing"],"correct":1,"explanation":"\"Pertinent\" means relevant or appropriate to the matter at hand."},
    {"bank":"q-eng-2","topic":"eng-lec","diff":2,"stem":"Complete the sentence: \"Neither the teacher nor the students ___ aware of the new rule.\"","options":["was","were","is","has been"],"correct":1,"explanation":"With neither…nor, the verb agrees with the nearer subject: \"students\" (plural) → \"were\"."},
    {"bank":"q-eng-3","topic":"eng-comp","diff":2,"stem":"In a passage, a writer states: \"The policy, though well-intentioned, only tinkered at the edges.\" The writer implies that the policy was —","options":["fully effective","only superficially reformed","widely popular","immediately repealed"],"correct":1,"explanation":"\"Tinkered at the edges\" idiomatically means making only minor, superficial changes."},
    {"bank":"q-math-1","topic":"math-alc","diff":1,"stem":"Solve for x: 3x − 7 = 14","options":["x = 3","x = 7","x = 21","x = −7"],"correct":1,"explanation":"3x = 14 + 7 = 21, so x = 7."},
    {"bank":"q-math-2","topic":"math-geo","diff":2,"stem":"The circumference of a circle is 44 cm. Using π = 22/7, what is its radius?","options":["6 cm","7 cm","14 cm","22 cm"],"correct":1,"explanation":"C = 2πr → 44 = 2 × 22/7 × r → r = 44 × 7 / 44 = 7 cm."},
    {"bank":"q-math-3","topic":"math-sta","diff":2,"stem":"Find the mean of the data set: 4, 8, 6, 10, 2","options":["5","6","7","8"],"correct":1,"explanation":"Sum = 30, count = 5 → mean = 30/5 = 6."},
    {"bank":"q-phy-1","topic":"phy-mec","diff":2,"stem":"A body of mass 5 kg accelerates at 2 m/s². The resultant force on it is:","options":["2.5 N","7 N","10 N","25 N"],"correct":2,"explanation":"F = ma = 5 × 2 = 10 N."},
    {"bank":"q-phy-2","topic":"phy-ele","diff":2,"stem":"Two 6 Ω resistors connected in parallel have an effective resistance of:","options":["12 Ω","6 Ω","3 Ω","0.5 Ω"],"correct":2,"explanation":"1/R = 1/6 + 1/6 = 2/6 → R = 3 Ω."},
    {"bank":"q-che-1","topic":"che-oro","diff":2,"stem":"Which of the following is a saturated hydrocarbon?","options":["Ethene","Ethane","Benzene","Ethyne"],"correct":1,"explanation":"Ethane (C₂H₆) has only single bonds — saturated. The others contain double/triple bonds or aromatic rings."},
    {"bank":"q-che-2","topic":"che-phy","diff":3,"stem":"The pH of a 0.001 mol/L HCl solution is:","options":["1","2","3","11"],"correct":2,"explanation":"HCl is a strong acid: [H⁺] = 10⁻³ → pH = −log(10⁻³) = 3."},
    {"bank":"q-bio-1","topic":"bio-cell","diff":1,"stem":"Which organelle is the main site of aerobic respiration?","options":["Ribosome","Mitochondrion","Golgi body","Lysosome"],"correct":1,"explanation":"The mitochondrion produces most ATP via the Krebs cycle and oxidative phosphorylation."},
    {"bank":"q-bio-2","topic":"bio-eco","diff":2,"stem":"In a food chain grass → grasshopper → lizard → hawk, the lizard is a:","options":["Producer","Primary consumer","Secondary consumer","Decomposer"],"correct":2,"explanation":"The lizard eats the primary consumer (grasshopper), making it a secondary consumer."},
    {"bank":"q-eco-1","topic":"eco-mic","diff":2,"stem":"When the price of a good rises and total revenue falls, demand for the good is:","options":["Elastic","Inelastic","Unit elastic","Perfectly inelastic"],"correct":0,"explanation":"If price ↑ leads to total revenue ↓, quantity demanded fell proportionally more — demand is elastic."},
    {"bank":"q-eco-2","topic":"eco-mac","diff":2,"stem":"Which of these is most likely to reduce inflation in an economy?","options":["Increasing money supply","Reducing interest rates","Raising interest rates","Increasing government spending"],"correct":2,"explanation":"Higher interest rates cool demand and spending, easing inflationary pressure."},
    {"bank":"q-gov-1","topic":"gov-inst","diff":2,"stem":"The supreme law of the Federal Republic of Nigeria is the:","options":["National Anthem","Constitution","Electoral Act","Revenue Allocation Decree"],"correct":1,"explanation":"Section 1 of the 1999 Constitution declares it the supreme law of Nigeria."},
    {"bank":"q-lit-1","topic":"lit-drama","diff":2,"stem":"A speech in a play where a character speaks their inner thoughts aloud to the audience, hidden from other characters, is called:","options":["Aside","Soliloquy","Prologue","Chorus"],"correct":1,"explanation":"A soliloquy reveals a character''s private thoughts; an aside is brief and may be heard by some characters."}
  ]';
  labels text[] := array['A','B','C','D'];
begin
  for q in select value from jsonb_array_elements(questions) loop
    insert into questions (bank_code, topic_id, type, difficulty, year, status, stem, explanation, version)
    values (
      q->>'bank',
      (topic_map->>(q->>'topic'))::uuid,
      'mcq',
      (q->>'diff')::smallint,
      2024,
      'published',
      q->>'stem',
      q->>'explanation',
      1
    )
    on conflict (bank_code) do update
      set stem = excluded.stem, explanation = excluded.explanation, status = 'published'
    returning id into qid;

    if not exists (select 1 from question_sources where question_id = qid) then
      insert into question_sources (question_id, source, licence)
      values (qid, 'AceMinds original', 'Proprietary — all rights reserved');
    end if;

    insert into question_versions (question_id, version, snapshot)
    values (qid, 1, q || jsonb_build_object('explanation', q->>'explanation'))
    on conflict (question_id, version) do nothing;

    for opt in
      select ordinality as idx, value as content
      from jsonb_array_elements_text(q->'options') with ordinality
    loop
      insert into question_options (question_id, label, content, position, is_correct)
      values (
        qid,
        labels[opt.idx],
        opt.content,
        opt.idx::smallint,
        opt.idx - 1 = (q->>'correct')::int
      )
      on conflict (question_id, label) do update
        set content = excluded.content, is_correct = excluded.is_correct;
    end loop;
  end loop;
end $$;
