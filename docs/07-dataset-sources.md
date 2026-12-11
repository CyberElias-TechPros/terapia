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
| Sites: `smartest.ng` (234 free papers), `passverse.com.ng` (26k Qs), `aspiralane.to` (14k), `studentbrief.com.ng` (PDFs), `varsity.ng`, `exambuddy.com.ng` | volume + question-format research | scrape/republish = IP risk; use as *format* research only |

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

## Open decisions

- [ ] ALOC Station free key → **partial: 699 Qs pulled (47 pages, 14 subjects × 4 exams) 2026-12-11**; sandbox credit wall hit (`ERR_EMAIL_VERIFICATION_REQUIRED`) — after email verification at aloc.com.ng run `select aloc_resume();` in Supabase SQL to continue (34 chains paused at their cursors, `aloc_pull` machinery: `aloc_chains`/`aloc_tick`/pg_cron)
- [ ] SdashAPI token → verify claimed 100k volume
- [ ] jambcbt-premium: request explicit licence from author before paid tier
- [x] okosodo extraction (HTML → JSON) — MIT; 998 Qs extracted from `index.html` and imported as drafts
- [ ] Attribution line in AceMinds footer/About: "Past-question data sources: …"
