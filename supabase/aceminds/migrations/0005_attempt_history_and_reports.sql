-- ============================================================
-- AceMinds 0005 — attempt history, question reports
--   practice_logs : every practice answer, server-side (durable
--                   across devices; feeds stats/streaks/limits)
--   question_reports : student "this question is broken" queue
--                   (feeds the Admin CMS review loop)
-- ============================================================

create table if not exists practice_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references questions (id) on delete cascade,
  subject_id uuid references subjects (id) on delete set null,
  topic_id uuid references topics (id) on delete set null,
  is_correct boolean not null,
  answered_at timestamptz not null default now()
);

create index if not exists practice_logs_user_time_idx
  on practice_logs (user_id, answered_at desc);
-- date_trunc() on a timestamptz is only STABLE (it depends on the session time zone), and
-- Postgres rejects it in an index. Pinning the zone makes the expression IMMUTABLE — and
-- Africa/Lagos is the day boundary the daily allowances use.
create index if not exists practice_logs_user_day_idx
  on practice_logs (user_id, date_trunc('day', answered_at at time zone 'Africa/Lagos'));
create index if not exists practice_logs_subject_idx
  on practice_logs (subject_id);
create index if not exists practice_logs_topic_idx
  on practice_logs (topic_id);

alter table practice_logs enable row level security;

-- Students read their own history; admins read everything for support.
-- Writes happen only from Edge Functions (service role bypasses RLS).
drop policy if exists practice_logs_select_own on practice_logs;
create policy practice_logs_select_own on practice_logs
  for select to authenticated
  using (user_id = auth.uid() or is_admin());

-- ------------------------------------------------------------
create table if not exists question_reports (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('wrong_answer', 'typo', 'unclear', 'duplicate', 'other')),
  detail text not null default '',
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- one open report per user per question (idempotent reporting)
create unique index if not exists question_reports_open_uidx
  on question_reports (question_id, user_id)
  where status = 'open';

create index if not exists question_reports_status_idx
  on question_reports (status, created_at desc);

alter table question_reports enable row level security;

drop policy if exists question_reports_insert_own on question_reports;
create policy question_reports_insert_own on question_reports
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists question_reports_select_own on question_reports;
create policy question_reports_select_own on question_reports
  for select to authenticated
  using (user_id = auth.uid() or is_admin());

drop policy if exists question_reports_admin_update on question_reports;
create policy question_reports_admin_update on question_reports
  for update to authenticated
  using (is_admin())
  with check (is_admin());
