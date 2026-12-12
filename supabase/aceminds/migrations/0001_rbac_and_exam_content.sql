-- ============================================================
-- AceMinds 0001 — RBAC + exam content (docs/04-database-design.md §A)
-- Board → ExamType → Subject → Topic → Question (board-independent)
-- ============================================================
create extension if not exists pgcrypto;

create type user_role as enum ('student', 'admin', 'teacher');
create type content_status as enum ('draft', 'review', 'approved', 'published', 'archived');
create type question_type as enum ('mcq', 'multiple-response', 'theory');

-- ---------- RBAC ----------
create table user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role user_role not null default 'student',
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- security definer: avoids RLS recursion when policies check admin status
create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from user_roles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function is_admin() from public;
grant execute on function is_admin() to authenticated, anon;

-- ---------- Exam structure ----------
create table exam_boards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,           -- JAMB | WAEC | NECO
  name text not null,
  created_at timestamptz not null default now()
);

create table exam_types (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references exam_boards (id) on delete restrict,
  code text not null,                  -- UTME | SSCE
  name text not null,
  available boolean not null default false, -- MVP: UTME only
  created_at timestamptz not null default now(),
  unique (board_id, code, name)
);

create table subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,           -- ENG | MTH | PHY ...
  name text not null,
  created_at timestamptz not null default now()
);

create table exam_subjects (
  exam_type_id uuid not null references exam_types (id) on delete cascade,
  subject_id uuid not null references subjects (id) on delete cascade,
  primary key (exam_type_id, subject_id)
);

create table topics (
  id uuid primary key default gen_random_uuid(),
  code text unique,                    -- stable code (e.g. eng-lec) shared with the app
  subject_id uuid not null references subjects (id) on delete cascade,
  parent_id uuid references topics (id) on delete set null,
  name text not null,
  created_at timestamptz not null default now(),
  unique (subject_id, name)
);

-- ---------- Question bank ----------
create table questions (
  id uuid primary key default gen_random_uuid(),
  bank_code text unique,               -- stable code tying DB rows to app seed ids (e.g. q-eng-1)
  topic_id uuid not null references topics (id) on delete restrict,
  type question_type not null default 'mcq',
  difficulty smallint not null default 2 check (difficulty between 1 and 3),
  year int,
  status content_status not null default 'draft',
  stem text not null,
  explanation text not null default '',
  version int not null default 1,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index questions_status_idx on questions (status);
create index questions_topic_idx on questions (topic_id);

-- Immutable snapshots of published question versions
create table question_versions (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions (id) on delete cascade,
  version int not null,
  snapshot jsonb not null,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (question_id, version)
);

-- Answer keys live ONLY here; never exposed to students (see RLS below)
create table question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions (id) on delete cascade,
  label text not null,                 -- A | B | C | D
  content text not null,
  position smallint not null default 0,
  is_correct boolean not null default false,
  unique (question_id, label)
);

create table question_assets (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions (id) on delete cascade,
  storage_path text not null,
  mime_type text not null,
  alt_text text,
  created_at timestamptz not null default now()
);

create table question_sources (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions (id) on delete cascade,
  source text not null,                -- 'AceMinds original' | licensed past question
  licence text,
  reference text,
  created_at timestamptz not null default now()
);

create table question_reviews (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions (id) on delete cascade,
  reviewer_id uuid references auth.users (id),
  decision text not null check (decision in ('approve', 'reject', 'request_changes')),
  note text,
  created_at timestamptz not null default now()
);

-- ---------- Mock templates (configurable exam rules) ----------
create table mock_templates (
  id uuid primary key default gen_random_uuid(),
  exam_type_id uuid not null references exam_types (id) on delete cascade,
  title text not null,
  duration_seconds int not null check (duration_seconds > 0),
  question_count int not null check (question_count > 0),
  config jsonb not null default '{}',   -- randomise options, feedback mode, etc.
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table mock_sections (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references mock_templates (id) on delete cascade,
  subject_id uuid not null references subjects (id) on delete cascade,
  question_count int not null check (question_count > 0)
);

-- ---------- updated_at trigger ----------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger questions_set_updated_at
  before update on questions
  for each row execute function set_updated_at();

-- ============================================================
-- RLS
-- ============================================================
alter table user_roles enable row level security;
alter table exam_boards enable row level security;
alter table exam_types enable row level security;
alter table subjects enable row level security;
alter table exam_subjects enable row level security;
alter table topics enable row level security;
alter table questions enable row level security;
alter table question_versions enable row level security;
alter table question_options enable row level security;
alter table question_assets enable row level security;
alter table question_sources enable row level security;
alter table question_reviews enable row level security;
alter table mock_templates enable row level security;
alter table mock_sections enable row level security;

-- user_roles: users read their own; admins manage all
create policy user_roles_select_own on user_roles
  for select to authenticated using (user_id = auth.uid());
create policy user_roles_admin_all on user_roles
  for all to authenticated using (is_admin()) with check (is_admin());

-- reference data: everyone reads, admins write
create policy boards_select on exam_boards for select to anon, authenticated using (true);
create policy boards_admin on exam_boards for all to authenticated using (is_admin()) with check (is_admin());
create policy exam_types_select on exam_types for select to anon, authenticated using (true);
create policy exam_types_admin on exam_types for all to authenticated using (is_admin()) with check (is_admin());
create policy subjects_select on subjects for select to anon, authenticated using (true);
create policy subjects_admin on subjects for all to authenticated using (is_admin()) with check (is_admin());
create policy exam_subjects_select on exam_subjects for select to anon, authenticated using (true);
create policy exam_subjects_admin on exam_subjects for all to authenticated using (is_admin()) with check (is_admin());
create policy topics_select on topics for select to anon, authenticated using (true);
create policy topics_admin on topics for all to authenticated using (is_admin()) with check (is_admin());
create policy mock_templates_select on mock_templates for select to authenticated using (active or is_admin());
create policy mock_templates_admin on mock_templates for all to authenticated using (is_admin()) with check (is_admin());
create policy mock_sections_select on mock_sections for select to authenticated using (true);
create policy mock_sections_admin on mock_sections for all to authenticated using (is_admin()) with check (is_admin());

-- questions: students see published stems only; admins manage all.
-- Students have NO direct read on question_options / question_versions /
-- question_reviews / question_sources / question_assets: answers and internals
-- are served exclusively by the `cbt` Edge Function (service role).
create policy questions_select_published on questions
  for select to authenticated using (status = 'published' or is_admin());
create policy questions_admin_all on questions
  for all to authenticated using (is_admin()) with check (is_admin());

create policy question_versions_admin_all on question_versions
  for all to authenticated using (is_admin()) with check (is_admin());
create policy question_options_admin_all on question_options
  for all to authenticated using (is_admin()) with check (is_admin());
create policy question_assets_admin_all on question_assets
  for all to authenticated using (is_admin()) with check (is_admin());
create policy question_sources_admin_all on question_sources
  for all to authenticated using (is_admin()) with check (is_admin());
create policy question_reviews_admin_all on question_reviews
  for all to authenticated using (is_admin()) with check (is_admin());
