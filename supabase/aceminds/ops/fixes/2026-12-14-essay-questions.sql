-- ============================================================
-- AceMinds — the 28 "options but no answer key" questions (14 December 2026)
--
-- How to use: Supabase → SQL Editor → paste this whole file → Run. Safe to run again.
--
-- Read one by one, none of the 28 is a multiple-choice question. They are WAEC essay
-- questions whose parts "(a) … (b) … (c) …" were filed as answer options, so there is no
-- right option to mark. This file:
--   * 15 questions: puts the question text back together, removes the false options and
--     writes a marking guide. They stay in theory practice (self-marked).
--   * 13 questions: withdraws them (archived). They hold only the examiner's remarks with
--     no question, or cannot be answered without a diagram or table that is not on file.
--
-- The marking guides were written for AceMinds from the question text (not copied from
-- WAEC). Three Literature stems name the set book, which the original text left out.
--
-- All or nothing: if any of the 28 is missing, it stops and changes nothing.
-- The second query at the end only reads. It shows what was done and counts the same
-- kinds of fault in the rest of the theory bank.
-- ============================================================

do $do$
declare
  f record;
  qid uuid;
  n_found int;
begin
  select count(*) into n_found
  from questions
  where bank_code in (
    'waec-agr-na-2241-9', 'waec-com-na-1975-4', 'waec-com-na-2078-10', 'waec-com-na-2108-5',
    'waec-com-na-2163-3', 'waec-lit-na-1348-9', 'waec-lit-na-1350-11', 'waec-lit-na-1354-3',
    'waec-lit-na-1357-6', 'waec-mth-na-495-31', 'waec-mth-na-511-36', 'waec-mth-na-591-69',
    'waec-mth-na-595-72', 'waec-mth-na-599-76', 'waec-mth-na-601-78', 'waec-mth-na-602-79',
    'waec-mth-na-621-90', 'waec-mth-na-629-98', 'waec-mth-na-658-108', 'waec-mth-na-668-113',
    'waec-mth-na-685-3', 'waec-mth-na-691-7', 'waec-mth-na-724-13', 'waec-mth-na-733-17',
    'waec-mth-na-761-19', 'waec-mth-na-809-3', 'waec-mth-na-886-4', 'waec-phy-na-1132-7'
  );
  if n_found <> 28 then
    raise exception 'Expected 28 questions, found %. Nothing was changed.', n_found;
  end if;

  for f in
    select * from (values

    -- ---------- kept: essay questions with a marking guide ----------
    ('waec-com-na-2078-10', 'essay',
$t$(a) What is impulse buying?
(b) State four advantages of self-service.
(c) Explain five features of a self-service shop.$t$,
$t$(a) Impulse buying is buying goods on the spur of the moment, without having planned to buy them, usually because they are attractively displayed.

(b) Advantages of self-service (any four):
- Fewer shop assistants are needed, so running costs are lower.
- Lower costs allow lower prices.
- Shopping is quicker: customers do not wait to be served.
- Customers can examine and compare goods freely before choosing.
- Open display encourages impulse buying, which raises sales.
- Goods carry fixed, marked prices, so there is no bargaining.
- A wide variety of goods is found under one roof.

(c) Features of a self-service shop (any five, each explained):
- Goods are displayed on open shelves within the customer's reach.
- Customers pick the goods themselves, using the baskets or trolleys provided.
- Goods are pre-packed, branded and clearly priced.
- Payment is made at a checkout or cash point near the exit.
- Few sales assistants are employed; they restock shelves and help when asked.
- Sales are for cash; credit and delivery are not normally offered.
- The shop is laid out so that customers pass most of the displays.$t$,
     null),

    ('waec-com-na-2108-5', 'essay',
$t$(a) What is insurance?
(b) List six types of non-life insurance.
(c) List and explain four principles of insurance.$t$,
$t$(a) Insurance is a protection taken by an individual or an organisation against future losses to life and property. The insured pays a premium into a common pool, and those who suffer the loss insured against are compensated from it.

(b) Types of non-life insurance (any six): fire; burglary or theft; motor vehicle; marine; accident; fidelity guarantee; employer's liability; aviation; property; bad debt.

(c) Principles of insurance (any four, each explained):
- Insurable interest: the insured must stand to suffer a financial loss if the event happens.
- Utmost good faith (uberrimae fidei): both sides must disclose every material fact truthfully.
- Indemnity: the insured is restored to the position held before the loss, and must not profit from it. (It does not apply to life assurance.)
- Subrogation: after paying the claim, the insurer takes over the insured's rights in the damaged property and against whoever caused the loss.
- Contribution: where the same risk is insured with more than one insurer, they share the claim in proportion.
- Proximate cause: the loss must be caused directly by the risk insured against.$t$,
     null),

    ('waec-com-na-2163-3', 'essay',
$t$Write short notes on the following types of retail outlets:
(i) supermarket;
(ii) mobile shops;
(iii) department stores;
(iv) chain stores;
(v) hawking.$t$,
$t$(i) Supermarket: a large self-service shop selling mainly food and household goods. Goods are pre-packed, priced and displayed on open shelves; customers choose for themselves and pay at a checkout. It buys in bulk, sells for cash and keeps prices low.

(ii) Mobile shops: retailers who carry goods in vans, trucks, carts or on motorcycles and sell from place to place, near homes, in villages and at markets. They bring goods close to the consumer but carry a limited range, and prices may be higher.

(iii) Department stores: a large shop divided into departments, each selling a different class of goods, like many specialist shops under one roof and one management. They are usually in town centres, offer services such as delivery, credit and restaurants, and have high running costs.

(iv) Chain stores (multiple shops): many branches of the same business in different towns or areas, selling the same range of goods at the same prices, with the same name and shop front. Buying and control are centralised at the head office, and each branch has a manager.

(v) Hawking: small-scale retailing in which the seller carries goods on the head, in a tray, on a wheelbarrow or a bicycle from street to street or house to house, calling out the wares. It needs little capital, takes goods to the customer's door, and prices are settled by bargaining.$t$,
     null),

    ('waec-lit-na-1348-9', 'essay',
$t$Compare and contrast Hlestakov and the Mayor. (Nikolai Gogol: The Government Inspector)$t$,
$t$Points expected.

Similarities:
- Both are major characters in the play.
- Both are public servants.
- Both are corrupt and exploitative: the Mayor takes bribes from the townspeople and merchants; Hlestakov takes "loans" from the officials who mistake him for the inspector.
- Both are dishonest and ready to deceive others for gain.

Differences:
- Rank: the Mayor is a senior official who runs the town; Hlestakov is a poor junior clerk from St Petersburg.
- Family: Hlestakov is a young bachelor; the Mayor is an older married man with a wife and a daughter.
- Character: the Mayor is cunning, experienced and afraid of being exposed; Hlestakov is frivolous and boastful, and falls into the deception rather than planning it.
- Outcome: Hlestakov leaves town with the money before he is found out; the Mayor is left humiliated when the letter is read and the real inspector is announced.

A good answer supports each point with an incident from the play.$t$,
     null),

    ('waec-lit-na-1350-11', 'essay',
$t$To what extent is the play about friendship betrayed? (Joe de Graft: Sons and Daughters)$t$,
$t$Points expected.
- James Ofosu regards Lawyer Bonu as a trusted family friend and adviser, and wants his daughter Maanan to become a lawyer under him.
- Lawyer Bonu takes advantage of Mr Ofosu's little education and of his trust.
- Lawyer Bonu makes advances to Maanan, his friend's daughter, and so abuses that trust.
- Maanan's dislike of Bonu is not taken seriously until her father sees Bonu's behaviour for himself.
- When Mr Ofosu catches Lawyer Bonu, he realises he has been betrayed and turns him out of the house.
- The discovery changes Mr Ofosu: he becomes ready to listen to his children.

To what extent: betrayed friendship is an important thread, and it brings about the resolution. The play is also about the conflict between parents and children over the choice of career (Aaron wants to paint, Maanan to dance), so betrayal is not its only concern. A good answer takes a position and supports it from the play.$t$,
     null),

    ('waec-lit-na-1354-3', 'essay',
$t$Discuss the notion that Sir Thomas More is naïve. (Robert Bolt: A Man for All Seasons)$t$,
$t$Points expected.
- Sir Thomas More is the central character in the play.
- He fails to see the greed and ambition of Richard Rich: he refuses him a post and gives him the silver cup, and Rich later gives the false evidence that convicts him.
- He fails to understand that the King's visit to his home means he must openly support the King over the divorce.
- He trusts that the law and his silence will protect him, and underestimates how far Cromwell will go.
- He expects friendship and family ties, such as his friendship with Norfolk, to hold under pressure.

The other side: More is an experienced lawyer who knows the danger he is in and chooses his words with care. His refusal is a matter of conscience rather than ignorance. A good answer weighs both sides and reaches a conclusion.$t$,
     null),

    ('waec-lit-na-1357-6', 'essay',
$t$How does J.P. Clark present the theme of cultural alienation in "Agbor Dancer"?$t$,
$t$Points expected.
- The poet watches a girl dancing to the drums. The dance stands for the traditional culture, and for the poet's yearning to be identified with his roots.
- The poet is fascinated by this part of his culture, in which the dancer is wholly absorbed.
- The dancer contrasts sharply with the poet: her dance shows her deep knowledge of, and unity with, her tradition, while he can only look on.
- The poet is cut off from that culture: he is "early sequester'd from my tribe", a "lead-tether'd scribe". Western education has separated him from his people.
- He longs to answer her "communal call" and lose himself in the dance. The wish is put as a condition ("Could I … I should answer"), which shows that he doubts he can return.
- Images from nature (limbs like fresh foliage, the forest) present the dancer as rooted and natural.
- The tone is admiring, nostalgic and regretful.

A good answer quotes from the poem to support each point.$t$,
     null),

    ('waec-mth-na-602-79', 'essay',
$t$(a) If 3 and −2/7 are the roots of the quadratic equation px² + qx + r = 0, find the values of p, q and r.
(b) One of the parallel sides of a trapezium is one-third the length of the other. If the height of the trapezium is 5 cm and its area is 120 cm², find the lengths of the parallel sides.$t$,
$t$(a) (x − 3)(x + 2/7) = 0
(x − 3)(7x + 2) = 0
7x² − 19x − 6 = 0
p = 7, q = −19, r = −6.

(b) Let the parallel sides be x cm and 3x cm.
Area = ½ (x + 3x) × 5 = 120
10x = 120, so x = 12.
The parallel sides are 12 cm and 36 cm.$t$,
     null),

    ('waec-mth-na-621-90', 'essay',
$t$The probabilities of two candidates, M and N, passing an examination are 2/3 and 4/5 respectively. Find the probability that:
(a) only one candidate will pass;
(b) at least one candidate will pass.$t$,
$t$P(M fails) = 1 − 2/3 = 1/3. P(N fails) = 1 − 4/5 = 1/5.

(a) Only one passes = (2/3 × 1/5) + (1/3 × 4/5) = 2/15 + 4/15 = 6/15 = 2/5.

(b) At least one passes = 1 − P(both fail) = 1 − (1/3 × 1/5) = 14/15.$t$,
     null),

    ('waec-mth-na-629-98', 'essay',
$t$(a) The fifth term of an Arithmetic Progression (A.P.) is 11 and the eighth term is 20. Find the:
(i) 12th term;
(ii) sum of the first 12 terms.
(b) A trader collected ₦36,000.00 in cash after allowing a discount of 15%. How much was the discount?$t$,
$t$(a) a + 4d = 11 and a + 7d = 20.
Subtracting: 3d = 9, so d = 3 and a = −1.
(i) 12th term = a + 11d = −1 + 33 = 32.
(ii) Sum of the first 12 terms = 12/2 × (first term + 12th term) = 6 × (−1 + 32) = 186.

(b) ₦36,000 is 85% of the marked price.
Marked price = 36,000 ÷ 0.85 = ₦42,352.94.
Discount = 42,352.94 − 36,000 = ₦6,352.94.$t$,
     null),

    ('waec-mth-na-668-113', 'essay',
$t$The third term of an Arithmetic Progression (A.P.) is 4m − 2n. If the ninth term of the progression is 2m − 8n, find the common difference in terms of m and n.$t$,
$t$a + 2d = 4m − 2n and a + 8d = 2m − 8n.
Subtracting: 6d = (2m − 8n) − (4m − 2n) = −2m − 6n.
d = −(m + 3n)/3, which is the same as −m/3 − n.$t$,
     null),

    ('waec-mth-na-691-7', 'essay',
$t$Two positive numbers are in the ratio 3 : 4. The sum of thrice the first number and twice the second is 68. Find the smaller number.$t$,
$t$Let the numbers be 3k and 4k.
3(3k) + 2(4k) = 68
17k = 68, so k = 4.
The numbers are 12 and 16. The smaller number is 12.$t$,
     null),

    ('waec-mth-na-761-19', 'essay',
$t$The third term of an Arithmetic Progression (A.P.) is 23 and the sum of the first seven terms is 210. Find the:
(i) common difference;
(ii) first term;
(iii) sum of the first 20 terms.$t$,
$t$Third term: a + 2d = 23 … (1)
Sum of seven terms: 7/2 × (2a + 6d) = 210, so a + 3d = 30 … (2)

(i) (2) − (1): d = 7.
(ii) From (1): a = 23 − 14 = 9.
(iii) Sum of 20 terms = 20/2 × (2 × 9 + 19 × 7) = 10 × 151 = 1,510.$t$,
     null),

    ('waec-mth-na-809-3', 'essay',
$t$A cone has slant height 10.5 cm. If the curved surface area of the cone is 115.5 cm², calculate, correct to 3 significant figures, the:
(i) base radius, r;
(ii) height, h;
(iii) volume of the cone.
[Take π = 22/7]$t$,
$t$(i) Curved surface area = πrl
22/7 × r × 10.5 = 115.5
33r = 115.5, so r = 3.50 cm.

(ii) h² = l² − r² = 10.5² − 3.5² = 110.25 − 12.25 = 98
h = √98 = 9.90 cm.

(iii) Volume = ⅓ πr²h = ⅓ × 22/7 × 3.5² × 9.899 = 127 cm³.$t$,
     null),

    ('waec-phy-na-1132-7', 'essay',
$t$State one reason each why cathode rays:
(i) are not electromagnetic waves;
(ii) cast sharp shadows of objects in their path;
(iii) can rotate a light paddle wheel inside a discharge tube.$t$,
$t$(i) They are streams of negatively charged particles (electrons) and are deflected by electric and magnetic fields; electromagnetic waves carry no charge and are not deflected. (Also accepted: they have mass; they travel more slowly than light.)

(ii) They travel in straight lines.

(iii) They are particles with mass, so they have momentum and kinetic energy, which they pass on to the wheel.$t$,
     null),

    -- ---------- withdrawn ----------
    ('waec-agr-na-2241-9', 'withdraw', null, null, 'depends on diagrams of two pieces of equipment that are not on file'),
    ('waec-com-na-1975-4', 'withdraw', null, null, 'depends on diagrams of computer devices that are not on file'),
    ('waec-mth-na-495-31', 'withdraw', null, null, 'depends on a diagram and on angle values that are missing from the text'),
    ('waec-mth-na-511-36', 'withdraw', null, null, 'the expressions and the diagram are missing from the text'),
    ('waec-mth-na-591-69', 'withdraw', null, null, 'holds only the examiner''s remarks; there is no question'),
    ('waec-mth-na-595-72', 'withdraw', null, null, 'holds only the examiner''s remarks; there is no question'),
    ('waec-mth-na-599-76', 'withdraw', null, null, 'holds only the examiner''s remarks; there is no question'),
    ('waec-mth-na-601-78', 'withdraw', null, null, 'holds only the examiner''s remarks; there is no question'),
    ('waec-mth-na-658-108', 'withdraw', null, null, 'holds only the examiner''s remarks; there is no question'),
    ('waec-mth-na-685-3', 'withdraw', null, null, 'holds only the examiner''s remarks; there is no question'),
    ('waec-mth-na-724-13', 'withdraw', null, null, 'holds only the examiner''s remarks; there is no question'),
    ('waec-mth-na-733-17', 'withdraw', null, null, 'depends on a frequency table that is not on file'),
    ('waec-mth-na-886-4', 'withdraw', null, null, 'holds only the examiner''s remarks; there is no question')

    ) as v (bank_code, act, stem, guide, why)
  loop
    select id into qid from questions where bank_code = f.bank_code;

    if f.act = 'essay' then
      delete from question_options where question_id = qid;

      update questions
      set stem = f.stem, explanation = f.guide, version = version + 1, updated_at = now()
      where id = qid and (stem is distinct from f.stem or explanation is distinct from f.guide);

      -- This note also tells ops/bank-repair.sql to leave the question without options.
      insert into question_reviews (question_id, decision, note)
      select qid, 'approve',
             'Essay question: its parts had been filed as answer options. Text put back together, options removed, marking guide written for AceMinds (14 December 2026).'
      where not exists (
        select 1 from question_reviews r where r.question_id = qid and r.note like 'Essay question:%'
      );

      insert into question_versions (question_id, version, snapshot)
      select q.id, q.version,
             jsonb_build_object('stem', q.stem, 'explanation', q.explanation, 'type', q.type,
                                'status', q.status, 'options', '[]'::jsonb)
      from questions q
      where q.id = qid
      on conflict (question_id, version) do nothing;
    else
      -- A 'reject' note keeps a withdrawn question withdrawn when go-live.sql is run again.
      insert into question_reviews (question_id, decision, note)
      select qid, 'reject', 'Withdrawn 14 December 2026: ' || f.why
      where not exists (
        select 1 from question_reviews r
        where r.question_id = qid and r.decision = 'reject' and r.note like 'Withdrawn 14 December 2026:%'
      );

      update questions set status = 'archived', updated_at = now()
      where id = qid and status <> 'archived';
    end if;
  end loop;
end
$do$;

-- ---------- result (read-only) ----------
select what, result
from (
  select 1 as ord, q.bank_code as what,
         case
           when q.status = 'archived' then 'WITHDRAWN: ' || replace(r.note, 'Withdrawn 14 December 2026: ', '')
           else 'LIVE as ' || q.type::text || ' with a marking guide; options left: '
                || (select count(*) from question_options o where o.question_id = q.id)
         end as result
  from questions q
  join lateral (
    select note from question_reviews r
    where r.question_id = q.id
      and (r.note like 'Essay question:%' or r.note like 'Withdrawn 14 December 2026:%')
    order by r.created_at desc limit 1
  ) r on true
  union all
  select 2, 'COUNT: theory questions live', count(*)::text
  from questions q where q.status = 'published' and q.type = 'theory'
  union all
  select 3, 'COUNT: … still with options but no answer key', count(*)::text
  from questions q
  where q.status = 'published' and q.type = 'theory'
    and (select count(*) from question_options o where o.question_id = q.id) >= 2
  union all
  select 4, 'COUNT: … whose marking guide only says "Answer not recorded"', count(*)::text
  from questions q
  where q.status = 'published' and q.type = 'theory' and q.explanation ~* '^\s*answer not recorded'
  union all
  select 5, 'COUNT: … whose text starts with the examiner''s "Observation" (no question)', count(*)::text
  from questions q
  where q.status = 'published' and q.type = 'theory' and q.stem ~* '^\s*observation\M'
  union all
  select 6, 'COUNT: … whose text contains examiner''s remarks', count(*)::text
  from questions q
  where q.status = 'published' and q.type = 'theory'
    and q.stem ~* '(chief examiner|\mobservation\M|expected (answers?|responses?))'
  union all
  select 7, 'COUNT: … whose text refers to a diagram, figure or table', count(*)::text
  from questions q
  where q.status = 'published' and q.type = 'theory'
    and q.stem ~* '\m(diagrams?|figures?|table (below|above)|graph (below|above))\M'
  union all
  select 8, 'COUNT: objective questions whose text refers to a diagram or figure', count(*)::text
  from questions q
  where q.status = 'published' and q.type <> 'theory'
    and q.stem ~* '\m(diagrams?|figures?)\M'
) x
order by ord, what;
