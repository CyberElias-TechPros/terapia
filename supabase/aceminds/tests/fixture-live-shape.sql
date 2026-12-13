-- ============================================================
-- A small bank shaped like the live one BEFORE migration 0006 (read from the live
-- project's public tables on 13 December 2026): the import-leftover subjects and topics,
-- and one question for every kind of problem ops/bank-repair.sql has to deal with.
-- Loaded after migrations 0001–0005 and seed.sql.
-- ============================================================

insert into subjects (code, name) values
  ('ACC', 'Principles of Accounts'), ('AGR', 'Agricultural Science'), ('ART', 'Fine Art'),
  ('COM', 'Commerce'), ('CRK', 'Christian Religious Studies'), ('ISL', 'Islamic Studies'),
  ('BFN', 'BFN'), ('BI0', 'BI0'), ('BUS', 'BUS'), ('GEN', 'GEN'), ('GST', 'NOUN GST Studies'),
  ('IRS', 'IRS'), ('postutme', 'Post-UTME')
on conflict (code) do nothing;

insert into topics (code, subject_id, name)
select v.code, s.id, v.name
from (values
  ('bfn303credi', 'BFN', 'BFN303CREDI'),
  ('bi0301', 'BI0', 'BI0301'),
  ('bio304', 'BIO', 'BIO304'),
  ('acc407credi', 'ACC', 'ACC407CREDI'),
  ('bus322', 'BUS', 'BUS322'),
  ('gen', 'GEN', 'GEN'),
  ('gst101', 'GST', 'GST101'),
  ('gst105', 'GST', 'GST105'),
  ('waec-irs', 'IRS', 'WAEC IRS'),
  ('waec-bio', 'BIO', 'WAEC BIO'),
  ('isl-gen-islamic-studies', 'ISL', 'General Islamic Studies'),
  ('exampast-police-npf-exam-past-questions-and-answers', 'postutme', 'Police Npf Exam Past Questions And Answers'),
  ('exampast-unilag-post-utme-exam-past-questions-and-answers', 'postutme', 'Unilag Post Utme Exam Past Questions And Answers'),
  ('com-nigerian-government', 'COM', 'Nigerian Government'),
  ('gov-nigerian-government', 'GOV', 'Nigerian Government'),
  ('com-crop-production', 'COM', 'Crop Production'),
  ('crk-quran', 'CRK', 'Quran'),
  ('com-gen-commerce', 'COM', 'General Commerce'),
  ('jamb-art-art-terms', 'ART', 'ART TERMS'),
  ('jamb-isl-part-ii-tawh-d-and-fiqh', 'ISL', 'PART II: TAWHĪD AND FIQH')
) as v (code, subject, name)
join subjects s on s.code = v.subject;

-- fx_q(bank code, topic code, text, explanation, options, 1-based positions of the
--      correct options, status, saved import version)
create or replace function fx_q(
  p_bank text, p_topic text, p_stem text, p_expl text,
  p_options text[] default '{}', p_correct int[] default '{}',
  p_status content_status default 'draft', p_snapshot jsonb default null,
  p_source text default 'fixture source', p_year int default null
) returns uuid
language plpgsql
as $$
declare
  qid uuid;
  i int;
  labels text[] := array['A', 'B', 'C', 'D', 'E'];
begin
  insert into questions (bank_code, topic_id, type, status, stem, explanation, year, updated_at)
  select p_bank, t.id, 'mcq', p_status, p_stem, coalesce(p_expl, ''), p_year, timestamptz '2026-12-12 09:00:00+01'
  from topics t where t.code = p_topic
  returning id into qid;
  if qid is null then
    raise exception 'fixture: unknown topic %', p_topic;
  end if;
  for i in 1 .. coalesce(array_length(p_options, 1), 0) loop
    insert into question_options (question_id, label, content, position, is_correct)
    values (qid, labels[i], p_options[i], i, i = any (p_correct));
  end loop;
  insert into question_sources (question_id, source, licence, reference)
  values (qid, p_source, 'fixture licence', 'https://example.test/' || coalesce(p_bank, 'no-code'));
  if p_snapshot is not null then
    insert into question_versions (question_id, version, snapshot) values (qid, 1, p_snapshot);
  end if;
  return qid;
end;
$$;

-- A draft created by an import keeps type 'mcq' whatever its options are. (The triggers
-- that retype on option changes arrive with migration 0007, after this fixture.)

-- ---- healthy objective questions ----
select fx_q('fx-ok-1', 'com-gen-commerce', 'Which of these is an aid to trade?', 'Banking helps trade happen.',
            array['Banking', 'Farming', 'Mining', 'Fishing'], array[1]);
select fx_q('fx-ok-2', 'bfn303credi', 'Credit analysis is mainly concerned with:', 'It assesses the ability to repay.',
            array['Repayment ability', 'Advertising', 'Recruitment', 'Logistics'], array[1]);
select fx_q('fx-ok-3', 'gst101', 'A summary should be:', 'Brief and faithful to the passage.',
            array['Long', 'Brief', 'Poetic', 'Vague'], array[2]);
select fx_q('fx-ok-4', 'bi0301', 'The powerhouse of the cell is the:', '',
            array['Nucleus', 'Mitochondrion', 'Ribosome', 'Vacuole'], array[2]);
select fx_q('fx-ok-5', 'exampast-police-npf-exam-past-questions-and-answers', 'Who heads the Nigeria Police Force?',
            'The Inspector-General of Police.', array['IGP', 'COAS', 'CG', 'DG'], array[1]);
select fx_q('fx-ok-6', 'waec-irs', 'How many daily prayers are obligatory in Islam?', 'Five.',
            array['Three', 'Four', 'Five', 'Six'], array[3]);
select fx_q('fx-ok-7', 'com-nigerian-government', 'Nigeria became a republic in:', '1963.',
            array['1960', '1963', '1966', '1979'], array[2]);
select fx_q('fx-ok-8', 'gen', 'Mixed course question: 2 + 2 = ?', '4.', array['3', '4', '5', '6'], array[2]);

-- imported without a bank code: the app could never serve it
select fx_q(null, 'com-gen-commerce', 'A bill of lading is used in:', 'Sea transport.',
            array['Sea transport', 'Road transport', 'Banking', 'Insurance'], array[1]);

-- ---- essay / theory questions (no options) ----
select fx_q('fx-theory-guide', 'waec-bio', 'Describe the process of osmosis.',
            'Movement of water molecules across a semi-permeable membrane from a dilute to a concentrated solution.');
select fx_q('fx-theory-noguide', 'waec-bio', 'Explain three adaptations of desert plants.', '');
select fx_q('fx-one-option', 'waec-bio', 'State the function of the xylem.', '',
            array['It carries water and mineral salts from the roots to the leaves.'], array[1]);

-- ---- options but no marked answer ----
select fx_q('fx-key-letter', 'com-gen-commerce', 'Which document acknowledges payment?', 'Answer: B. A receipt is issued after payment.',
            array['Invoice', 'Receipt', 'Quotation', 'Order'], '{}');
select fx_q('fx-key-brackets', 'com-gen-commerce', 'A retailer sells mainly to:', 'Retailers break bulk. The correct answer is (c).',
            array['Wholesalers', 'Manufacturers', 'Consumers', 'Importers'], '{}');
select fx_q('fx-key-snapshot', 'com-gen-commerce', 'Which is a function of a wholesaler?', 'Wholesalers buy in bulk.',
            array['Advertising to consumers', 'Retail display', 'Breaking bulk', 'After-sales repair'], '{}', 'draft',
            '{"bank":"fx-key-snapshot","stem":"Which is a function of a wholesaler?","correct":2}'::jsonb);
select fx_q('fx-key-snapshot-flag', 'com-gen-commerce', 'Money is best described as:', '',
            array['A store of value', 'A commodity only', 'A debt only', 'A tax'], '{}', 'draft',
            '{"stem":"Money is best described as:","options":[{"label":"A","content":"A store of value","is_correct":true},{"label":"B","content":"A commodity only","is_correct":false}]}'::jsonb);
select fx_q('fx-key-text', 'com-gen-commerce', 'The capital of Nigeria is:', 'Answer: Abuja.',
            array['Lagos', 'Abuja', 'Kano', 'Enugu'], '{}');
select fx_q('fx-key-none', 'com-gen-commerce', 'Which of these is the best form of business unit?', 'It depends on the size of the business.',
            array['Sole trader', 'Partnership', 'Company', 'Co-operative'], '{}');
-- prose that must NOT be read as "option A"
select fx_q('fx-key-prose', 'com-gen-commerce', 'Gold is classified as:', 'The answer is a metal that resists corrosion.',
            array['A gas', 'A liquid', 'A precious metal', 'A plastic'], '{}');

-- ---- several marked answers ----
select fx_q('fx-multi-named', 'com-gen-commerce', 'Which is a means of payment?', 'Option C, the cheque, is a means of payment.',
            array['Invoice', 'Catalogue', 'Cheque', 'Bank draft'], array[3, 4]);
select fx_q('fx-multi-both', 'com-gen-commerce', 'Which of these is a direct tax?', 'Both are taxes on income.',
            array['Income tax', 'VAT', 'Company tax', 'Excise duty'], array[1, 3]);

-- ---- exact copies ----
select fx_q('fx-copy-a', 'com-gen-commerce', 'Trade by barter means:', '',
            array['Exchange of goods for goods', 'Buying on credit', 'Selling abroad', 'Hire purchase'], array[1],
            'draft', null, 'source A', null);
select fx_q('fx-copy-b', 'com-gen-commerce', 'Trade  by barter means:', 'Goods are exchanged directly for goods, without money.',
            array['Exchange of goods for goods', 'Buying on credit', 'Selling abroad', 'Hire purchase'], array[1],
            'draft', null, 'source B', 2019);
-- the live copy has no key; the draft copy has it
select fx_q('fx-copy-live', 'com-gen-commerce', 'E-commerce is trade conducted:', '',
            array['By post', 'Over the internet', 'At a market', 'By barter'], '{}', 'published', null, 'source A');
select fx_q('fx-copy-keyed', 'com-gen-commerce', 'E-commerce is trade conducted:', 'Online.',
            array['By post', 'Over the internet', 'At a market', 'By barter'], array[2], 'draft', null, 'source B');
-- same instruction, different options: NOT copies
select fx_q('fx-instr-1', 'com-gen-commerce', 'Choose the odd one out.', '', array['Cheque', 'Draft', 'Tractor', 'Cash'], array[3]);
select fx_q('fx-instr-2', 'com-gen-commerce', 'Choose the odd one out.', '', array['Road', 'Rail', 'Air', 'Invoice'], array[4]);

-- ---- text problems ----
select fx_q('fx-html', 'com-gen-commerce', '<p>The formula of water is H<sub>2</sub>O.&nbsp;It is a:</p> Show answer', 'Water is a compound &amp; a solvent.',
            array['<b>Compound</b>', 'Mixture', 'Element', 'Metal'], array[1]);
select fx_q('fx-stem-wiped', 'com-gen-commerce', '', 'A cheque is drawn on a bank.',
            array['A bank', 'A shop', 'A school', 'A farm'], array[1], 'draft',
            '{"stem":"A cheque is drawn on:","correct":0}'::jsonb);
select fx_q('fx-stem-gone', 'com-gen-commerce', '   ', '', array['Yes', 'No'], array[1]);

-- ---- archived ----
-- by the old clean-up, only because it was a university course paper → comes back
select fx_q('fx-arch-course', 'bus322', 'Business policy is set by:', 'Top management.',
            array['Top management', 'Customers', 'Suppliers', 'Competitors'], array[1], 'archived');
-- withdrawn on purpose (carries a reject review) → stays archived
select fx_q('fx-arch-withdrawn', 'gst105', 'Science is best defined as:', 'Systematic knowledge.',
            array['Systematic knowledge', 'Magic', 'Opinion', 'Custom'], array[1], 'archived');
insert into question_reviews (question_id, decision, note)
select id, 'reject', 'Withdrawn at the rights holder''s request' from questions where bank_code = 'fx-arch-withdrawn';

-- ---- already live with no key (published by hand before 0007) ----
select fx_q('fx-live-nokey', 'com-crop-production', 'Which crop is a cereal?', '',
            array['Yam', 'Maize', 'Cassava', 'Cocoa'], '{}', 'published');


-- ---------- questions that arrived with NO answer options ----------
-- options pasted into the question text, key named by the explanation
select fx_q('fx-inline-brackets', 'waec-bio', 'Which of these is the capital of Nigeria? (a) Lagos (b) Abuja (c) Kano (d) Jos',
            'Answer: B');
-- options on their own lines, with the answer left at the end of the text
select fx_q('fx-inline-lines', 'waec-bio', E'The SI unit of force is the\nA. Joule\nB. Newton\nC. Watt\nD. Pascal\nAnswer: B', '');
-- options in the text and no answer anywhere
select fx_q('fx-inline-nokey', 'waec-bio', 'Which of these is a primary colour? A. Green B. Red C. Orange D. Purple', '');
-- an essay question with parts: must be left exactly as it is
select fx_q('fx-inline-essay', 'waec-bio', 'Study the passage and answer what follows. (a) Define osmosis. (b) State two examples of it. (c) Explain diffusion.', '');
-- options and key only in the saved import version, keyed by letter
select fx_q('fx-saved-options', 'waec-bio', 'Which gas do green plants take in for photosynthesis?', '', '{}', '{}', 'draft',
            '{"question":"Which gas do green plants take in for photosynthesis?","option":{"a":"Oxygen","b":"Carbon dioxide","c":"Nitrogen","d":"Helium","e":null},"answer":"b"}'::jsonb);
-- options as a plain list in the saved version, key as a 0-based index
select fx_q('fx-saved-list', 'waec-bio', 'The powerhouse of the cell is the:', '', '{}', '{}', 'draft',
            '{"options":["Nucleus","Mitochondrion","Ribosome"],"correct":1}'::jsonb);
-- has options; the answer was left at the end of the question text
select fx_q('fx-stem-answer', 'waec-bio', 'Which of these is a noble gas? Answer: C', '',
            array['Oxygen', 'Nitrogen', 'Argon', 'Chlorine']);
-- prose that only looks like it: nothing may change
select fx_q('fx-stem-prose', 'waec-bio', 'Which option is right if the answer is a', '',
            array['Metal', 'Gas', 'Liquid', 'Plasma']);

-- ---------- no key on file, but there is something to suggest one ----------
-- the notes mention exactly one option (not word for word, so nothing is applied)
select fx_q('fx-hint-notes', 'waec-bio', 'In which part of a plant cell does photosynthesis take place?',
            'Photosynthesis happens inside the chloroplast, which holds chlorophyll.',
            array['Nucleus', 'Chloroplast', 'Ribosome', 'Vacuole']);
-- the same question is marked elsewhere in the bank, with a different set of options
select fx_q('fx-hint-twin', 'waec-bio', 'Which organelle is responsible for the release of energy in a living cell?', '',
            array['Nucleus', 'Mitochondrion', 'Golgi body']);
select fx_q('fx-hint-twin-keyed', 'bio304', 'Which organelle is responsible for the release of energy in a living cell?', '',
            array['Mitochondrion', 'Chloroplast', 'Lysosome', 'Vacuole'], array[1]);

drop function fx_q(text, text, text, text, text[], int[], content_status, jsonb, text, int);
