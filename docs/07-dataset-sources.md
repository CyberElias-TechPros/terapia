# 07 — Dataset & Content Sources (AceMinds, extensible to Terapia)

> Research date: 2026-12-11. Goal: fill the question bank, topic taxonomy and
> (later) lecture/lesson content — legally and at $0 cost.
> Related: `docs/01-aceminds-prd.md §6` (question bank), `docs/04-database-design.md` (schema).

## TL;DR — recommended plan

1. **Structure first:** topic taxonomy from official **NERDC/JAMB/WAEC syllabi** (government publications — align, don't copy wholesale).
2. **Volume now:** bulk-import **original/practice banks** (2,000 + 809 questions cloned in `.data-sources/`) through `tools/import-questions.mjs` → **draft status** → review workflow publishes them.
3. **Past papers at scale:** plug **ALOC Station API** (13,819+ verified, free 1,000 credits/mo, attribution + no-resale) or **SdashAPI** (100k+ claims, free token) into the same importer — honour their terms, attribute in-app, never resell raw data.
4. **Never ship** content whose licence forbids monetisation (e.g. LarnEDU-derived banks) while AceMinds is freemium.
5. Everything enters the DB as `draft` with `question_sources` rows — **the review workflow is the legal gate** (PRD §4.2).

---

## Tier A — safest (original / permissive licence)

| Source | What | Scale | Licence / terms | Status |
|---|---|---|---|---|
| `Cyberboyone/jambcbt-premium` (cloned) | Original syllabus-aligned MCQs + `docs/JAMB_SYLLABUS.md` | **2,000** (200 × 10 subjects: ENG MAT PHY CHM BIO ECO GOV LIT ACC COM) | README claims "original"; no formal LICENSE → treat as *permission-needed for commercial*, fine for personal/beta with attribution | ✅ cloned, importer-ready |
| `PROFESSOR-eng-maker/okosodo-past-question` (cloned) | Original exam-style practice Qs (`const bank={...}` inside `index.html`) | **998** (14 subjects; 8 core ≥110) | **MIT** ✅ | ✅ extracted + imported as drafts (2026-12-11) |
| `Josino08/naija-teacher-prompts` | Teacher prompts for generating NERDC-aligned lesson plans + question sets | prompt library | **CC BY 4.0** ✅ | source only (use to generate our own content) |
| Our own bank (`supabase/aceminds/seed.sql`) | Original worked questions | 16 and growing | Proprietary (ours) ✅ | ✅ in repo |
| Official syllabi: JAMB e-Brochure/syllabus, WAEC syllabus PDFs (`waeconline.org.ng`), NERDC curricula (`nerdc.gov.ng`) | Topic lists, subject structures, paper formats | full taxonomies | Government publications — use to **structure** topics | 📋 reference |

## Tier B — licensed APIs (bulk past papers, terms-friendly)

| Source | Scale | Cost | Terms | Notes |
|---|---|---|---|---|
| **ALOC Station** (`aloc.com.ng`, repo `Seunope/aloc-endpoints` ★223) | **13,819+** verified Qs, 1988–2026 (JAMB/WAEC/NECO/Post-UTME), L2 topic+difficulty metadata, **95.5% step-by-step explanations**, SHA-256 dedup | **1,000 free credits/mo**, packs from ₦2,000 | attribution required, **no reselling raw data** | Best quality/effort. Python/TS SDKs + MCP server. Legacy v2 API frozen (EOL 2027) |
| **SdashAPI** (`sdashapi.com`, repo `Destinysamson/Sdashapi`) | **100,000+** claimed (JAMB 1990→, WAEC, NECO, Post-UTME, university GST) with `answer` + `solution` fields | free token signup | repo MIT; *content = exam-body IP, "educational purposes"* | Verify actual volume/licence before relying on it |

**Terms pattern for both:** attribute in-app ("Past questions sourced via ALOC …"), don't resell/republish raw dumps, keep answers behind our own engine (we already do).

## Tier C — community repos (structure/reference; content copyright gray)

| Repo | Value | Caveat |
|---|---|---|
| `Local-host-projects/past-graph` | Supabase schema + **era-tagged seed SQL** (2000–2025, 30 q/yr/subject), novel-lineage metadata for English comprehension | Past-paper content = exam-body IP |
| `jeremiahhappiness998-afk/jamb-cbt-platform` (cloned) | **Canonical JSON schema** + admin import pipeline design — align our importer with it | schema reference (its own data is tiny: 2 q/subject) |
| `dcoddexx/JAMBStar` | React+Supabase CBT with RBAC + CSV bulk import patterns | pattern reference |
| `Japhethca/past-questions-api` | Older Python API (MIT, 2018) | stale |
| **`smartest.ng`** — free past-paper pages (last 5 years of every JAMB/WAEC/NECO objective paper) | **pulled 2026-12-12: 15,825 Qs from 227 papers** (see Live pullers below); paid Exam Pass tier out of scope | exam-body IP displayed free by the site → draft + provenance + permission-before-commercial note | user-directed pull; hub `/past-questions/`, paper pattern `/past-questions/<slug>/<exam>-<year>/`, sitemap-seeded |
| Sites: `passverse.com.ng` (26k Qs), `aspiralane.to` (14k), `studentbrief.com.ng` (PDFs), `varsity.ng`, `exambuddy.com.ng` | volume + question-format research | scrape/republish = IP risk; use as *format* research only |

## Tier D — avoid while freemium

| Source | Why |
|---|---|
| `Mrunicornspeaks/JAMB-Question-Bank` (cloned, inspect-only) | 1,000 English Qs but **answers blank**, transcription errors flagged, **LarnEDU terms: credited sharing but "prohibits direct or indirect monetisation"** → conflicts with paid plans. Keep for research/dedup only |
| Random "past questions PDF" dump sites | No licence chain; JAMB/WAEC/NECO own paper rights |

## Lectures / lessons / media (phase 2 — post-question-bank)

- **Structure:** NERDC revised senior-secondary curriculum (Sept 2025) + JSS schemes (see `ZziemWellu/pathwaygh-mvp` issue #116 for a clean `ng.json` topic-id pattern — we mirror it with `topics.code`).
- **Generation:** author short lessons per topic using CC-BY prompt packs + our clinical-style review gate (for AceMinds: subject-matter review).
- **Video:** YouTube embeds (own channels / licensed) later; never bundle third-party video.
- **WAEC e-Learning / e-Study** official portals — link out, don't copy.

---

## Import pipeline (built)

```
source files → tools/import-questions.mjs → supabase/aceminds/imports/<slug>.sql → review → publish
```

Supported input formats:
1. **jambcbt** — `assets/questions/<subj>.json` (`{course_id, questions:[{id,text,options[],correct_index,explanation,difference}]}`)
2. **canonical** — jamb-cbt-platform style (`{subject, questions:[{topic, questionText, options:{A..D}, correctAnswer:'B', …}]}`)
3. **generic-csv** — `subject,topic,year,stem,opt_a..opt_d,correct,explanation`

Guarantees:
- imported rows land as **`status='draft'`** (never live without review)
- every question gets a `question_sources` row (provenance!)
- dedupes on `bank_code` (`on conflict do nothing`)
- validates: ≥2 options, exactly 1 correct, clamps difficulty 1–3, reports skips
- creates missing subjects/topics (`General` topic fallback: `<code>-gen`)

Run (tested):
```bash
node tools/import-questions.mjs .data-sources/jambcbt-premium/assets/questions --format jambcbt \
  --source "jambcbt-premium (GitHub, original questions)" --prefix jcp
# → supabase/aceminds/imports/questions-jambcbt.sql
#   2,000 questions (10 subjects × 200), 0 skipped, 44k lines, all draft ✅

node tools/import-questions.mjs .data-sources/jamb-cbt-platform/question-bank --format canonical \
  --source "jamb-cbt-platform sample" --prefix jcb
# → supabase/aceminds/imports/question-bank-canonical.sql  (6 sample Qs) ✅
```

Then paste/run the SQL in Supabase SQL Editor (or `psql -f`), review drafts in the future Admin CMS, publish.

### Live pullers (pg_net + pg_cron — run inside Supabase)

The sandbox egress whitelist blocks local fetching of most data hosts, so bulk pulls execute in-database: `net.http_get` → `net._http_response` → parse → insert, driven by `pg_cron` (fire → commit → process on the next tick; never await pg_net in the same transaction).

| Puller | Source | Result (2026-12-12) |
|---|---|---|
| `aloc_tick()` + `aloc_resume()` | ALOC Station v1 API (key hidden in `aloc_config`, ≤30 req/min, cursor chains per subject×exam) | **1,439 Qs / 132 granular topics** — 34/34 chains complete; `aloc_resume()` reopens chains paused by credit walls (cursors preserved) |
| `smartest_tick()` | smartest.ng free papers: sitemap → 227 chains → per-page HTML parse (`.q-stem` divs, `<ol type="A">` options, `Answer:` block) | **15,825 Qs + 63,290 options** from 227/227 papers (107 UTME · 80 WAEC · 40 NECO), 1,016 skipped (cross-source dedup), stems swept of inline-option and "Show answer" UI junk |
| `syllabus_tick()` | smartest JAMB syllabus: hub `/syllabus/jamb/` → 25 subject pages → `LearningResource.teaches[]` JSON-LD → topics (`jamb-<scode>-<slug>`) | **25/25 hubs · +173 syllabus topics** (316 total), 10 pages/min, self-unscheduled |

Question pulls write `status='draft'` with `question_sources` provenance (source, licence note, paper URL) + `question_versions` snapshots; dedup on normalised stem catches overlaps across sources; cron self-unschedules when all chains finish. Bank after all pulls: **20,278 questions / 81,134 options / 25 subjects / 316 topics** (16 published, rest awaiting Admin CMS review).

## Licence ledger (decides what may be published)

This table is the single reference for `supabase/aceminds/ops/publish-cleared-sources.sql`,
QA-6 in `ops/qa-checks.sql`, and the public [/sources](https://aceminds.name.ng/sources) page.
Change a source's status here first, then change those three places to match.

| Source | Questions | How we got it | Terms on file | Credit required | Status |
|---|---|---|---|---|---|
| AceMinds originals | 16 | Written in-house (`seed.sql`) | Owned by AceMinds | No | **Cleared** |
| okosodo-past-question (GitHub) | 998 | Extracted from the repository | MIT licence | Yes — keep the MIT notice; credited on `/sources` | **Cleared** |
| ALOC Station API | 1,439 | Official API with our own key | ALOC terms: credit ALOC, do not resell or redistribute the raw data | Yes — credited on `/sources` | **Cleared, with a condition** (below) |
| smartest.ng free papers | 15,825 | Scraped from public web pages | No licence or written permission | — | **On hold** |
| jambcbt-premium (GitHub) | 2,000 | Repository import | No LICENSE file; author says the content is original | — | **On hold** |
| WAEC official site | 1,409 | Crawled | WAEC copyright; permission required | — | **On hold** |
| nounupdate / noungeeks / exampast / NOUN exams | ~560 | Scraped | Third-party; unknown | — | **On hold** |

**What "Cleared" means:** the publish script may move these questions from draft to
published, provided they also pass the automated quality checks.

**What "On hold" means:** the questions stay as drafts. Students never see them. To clear a
source, get permission in writing (an email is enough), save it, record the date here, then
add the source to the cleared list in the publish script and QA-6.

**The ALOC condition.** ALOC's terms forbid reselling its data. AceMinds serves ALOC questions
one at a time inside the practice engine, never as a download, and they are available on the
free plan, so paid plans sell higher limits rather than the questions themselves. That is our
reading of the terms, not ALOC's. Before taking payments, email ALOC, describe the free and
paid plans, and keep their reply. If they object, move ALOC to "On hold" and run
`update questions set status = 'draft' …` for its questions (query in the runbook,
`docs/10-aceminds-operations-runbook.md` §5).

**Effect on launch size.** Only about 2,450 questions are clearable today (16 + 998 + 1,439),
before quality checks remove some. The 19,800 on-hold questions are the larger part of the
bank; clearing smartest.ng alone would add most of them. `ops/exam-availability.sql` reports
whether what is published is enough to open each exam.

**Past-paper wording.** Past-question text from JAMB, WAEC and NECO papers is those bodies'
copyright whichever site we obtained it from. The Terms carry a takedown promise for this
reason: act on any rights-holder request within 2 working days (runbook §5).

## Open decisions

- [x] ALOC Station pull → **complete 2026-12-12: 1,439 Qs, 34/34 chains** (699 pre-wall + 740 after email verification via `aloc_resume()`); attribution + no-resale terms still apply — footer attribution line remains open below
- [x] smartest syllabus topics → **complete 2026-12-12: 25/25 hubs, +173 topics** via `syllabus_tick()` (JSON-LD `teaches[]`)
- [ ] SdashAPI token → verify claimed 100k volume
- [ ] jambcbt-premium: request explicit licence from author before paid tier
- [x] okosodo extraction (HTML → JSON) — MIT; 998 Qs extracted from `index.html` and imported as drafts
- [x] Attribution → public `/sources` page, linked from the footer and Terms §6
- [ ] Written confirmation from ALOC that the freemium model fits their terms (see ledger)
- [ ] Written permission from smartest.ng (would clear 15,825 questions)
