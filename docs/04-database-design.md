# 04 — Database Design (PostgreSQL via Supabase)

> Two separate databases. Schemas below are the MVP target; migrations live in `supabase/aceminds/migrations` and `supabase/terapia/migrations`.

## A. AceMinds (exam platform)

### Core tables

| Table | Key fields | Notes |
|---|---|---|
| `profiles` | id (→auth.users), full_name, avatar_url, target_score, exam_type_id | Student profile |
| `user_roles` | user_id, role (student/admin/teacher) | RBAC |
| `exam_boards` | id, name, code (JAMB/WAEC/NECO) | Board-independent |
| `exam_types` | id, board_id, name, code (UTME/SSCE) | |
| `subjects` | id, name, code | |
| `exam_subjects` | exam_type_id, subject_id | Available subjects per exam |
| `topics` | id, subject_id, parent_id, name | Subtopics via parent |
| `questions` | id, topic_id, type, difficulty, year, status | Draft→Published lifecycle |
| `question_versions` | id, question_id, version, snapshot (JSONB), created_by | **Immutable published versions** |
| `question_options` | id, question_id, label, content, is_correct | Answer keys protected |
| `question_assets` | id, question_id, file_path, mime | Images/diagrams/audio |
| `question_sources` | id, question_id, source, licence, reference | IP tracking |
| `question_reviews` | id, question_id, reviewer_id, decision, note | Approval history |
| `mock_templates` | id, exam_type_id, title, duration_seconds, config (JSONB) | Configurable exam rules |
| `mock_sections` | id, template_id, subject_id, question_count | |
| `exam_sessions` | id, user_id, template_id, status, started_at, expires_at, submitted_at, score | Server deadline |
| `session_questions` | id, session_id, question_version_id, order, snapshot (JSONB) | Frozen at start |
| `responses` | id, session_question_id, selected_option_id, is_correct, answered_at | Autosaved |
| `exam_results` | id, session_id, total_score, submitted_at | Idempotent scoring |
| `result_breakdowns` | id, result_id, subject_id, topic_id, correct, total | Analytics |
| `plans` | id, name, price, duration_days, entitlements (JSONB) | |
| `subscriptions` | id, user_id, plan_id, status, current_period_end | Backend entitlements |
| `payment_transactions` | id, user_id, reference (unique), amount, status | Paystack |
| `schools`, `classes`, `class_members`, `assignments` | — | Phase 2 |
| `audit_logs` | id, actor_id, action, entity, entity_id, metadata | Admin trail |

### Key relationships
Board 1—N ExamType 1—N ExamSubject N—1 Subject 1—N Topic 1—N Question 1—N Option/Version.
Student 1—N ExamSession 1—N SessionQuestion 1—0/1 Response. Session 1—1 ExamResult 1—N Breakdown.

### Integrity rules
- RLS: students read own sessions/responses only; `question_options.is_correct` never exposed during active session (Edge Function strips keys).
- Session snapshots freeze question content → admin edits never rewrite history.
- Scoring in Edge Function transaction; `payment_transactions.reference` unique for webhook idempotency.

## B. Terapia (CBT platform) — separate DB

### Core tables

| Table | Key fields | Notes |
|---|---|---|
| `profiles` | id (→auth.users), display_name, locale | Minimal PII |
| `user_preferences` | user_id, reminders, accessibility, language | |
| `consent_records` | id, user_id, type, version, granted_at, withdrawn_at | Consent history |
| `pathways` | id, title, level, description | 5-level structure |
| `courses` / `modules` / `lessons` | id, pathway_id, title, body, order | Educational content |
| `clinical_content_versions` | id, content_id, version, body, status, reviewer_id | Versioned + approved |
| `clinical_reviews` | id, content_version_id, reviewer, decision, note | Professional sign-off |
| `exercises` / `exercise_steps` | id, title, principle, steps (JSONB), safety_notes | Approved only |
| `exercise_sessions` | id, user_id, exercise_id, status, started_at | User attempts |
| `exercise_responses` | id, session_id, step_id, value (JSONB) | **Sensitive — RLS owner-only** |
| `thought_records` | id, user_id, situation, thoughts, emotions, evidence, balanced_thought, ratings | **Sensitive** |
| `mood_entries` | id, user_id, emotion, intensity, note, occurred_at | **Sensitive** |
| `journal_entries` / `journal_tags` | id, user_id, body, tags | **Sensitive** |
| `user_goals` | id, user_id, title, target_date, status | |
| `activities` / `activity_completions` | id, user_id, title, scheduled_at, done | Behavioural activation |
| `lesson_progress` / `exercise_progress` | user_id, content_id, completed_at | |
| `notifications` | id, user_id, type, schedule, enabled | Opt-in only |
| `ai_conversations` / `ai_messages` | id, user_id, role, body | Later phase; deletable |
| `subscriptions` / `payment_transactions` | — | Separate from AceMinds |
| `support_requests` | id, user_id, category, message, status | |
| `audit_logs` | id, actor_id, action, entity, metadata | Privileged-access trail |

### Key relationships
Pathway 1—N Course 1—N Module 1—N Lesson. Exercise 1—N Step. User 1—N ExerciseSession/ThoughtRecord/MoodEntry/JournalEntry/Goal.

### Privacy rules
- RLS owner-only on all sensitive tables; admins have **no** read access to journals/moods/records.
- Consent versioning; export (JSON) + delete (hard delete + backup purge policy) flows.
- Retention: configurable; AI (later) gets only user-approved summaries, never raw journals.

## C. Naming & migration conventions

- `snake_case` tables/columns; UUID PKs (`gen_random_uuid()`); `created_at/updated_at` timestamptz.
- Migrations: `YYYYMMDDHHMMSS_description.sql`, one concern per file, reversible where feasible.
- Seed: `supabase/<product>/seed.sql` — JAMB subjects/topics + sample questions (AceMinds); pathways/lessons/exercises (Terapia).
