-- ============================================================
-- AceMinds 0002 — profiles + exam sessions (docs/04-database-design.md §A)
-- Session deadlines are server-generated; scoring is server-side.
-- ============================================================
create type session_status as enum ('in_progress', 'submitted', 'auto_submitted');
create type session_mode as enum ('mock', 'timed_practice', 'practice');

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  avatar_url text,
  exam_type_id uuid references exam_types (id) on delete set null,
  subjects uuid[] not null default '{}',
  target_score int not null default 0 check (target_score between 0 and 400),
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_exam_type_idx on profiles (exam_type_id);

create table exam_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  template_id uuid references mock_templates (id) on delete set null,
  mode session_mode not null default 'mock',
  subject_id uuid references subjects (id) on delete set null,
  status session_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,       -- SERVER-generated deadline
  submitted_at timestamptz,
  score int,
  total int,
  created_at timestamptz not null default now()
);

create index exam_sessions_user_idx on exam_sessions (user_id, started_at desc);
create index exam_sessions_active_idx on exam_sessions (user_id) where status = 'in_progress';

-- Frozen question content per session (admin edits never rewrite history)
create table session_questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references exam_sessions (id) on delete cascade,
  question_id uuid not null references questions (id) on delete restrict,
  position smallint not null,
  snapshot jsonb not null,               -- { stem, options:[{label,content}] } — NO answer keys
  unique (session_id, position),
  unique (session_id, question_id)
);

create index session_questions_session_idx on session_questions (session_id, position);

-- Progressive autosave: one row per answered question
create table responses (
  id uuid primary key default gen_random_uuid(),
  session_question_id uuid not null references session_questions (id) on delete cascade,
  selected_option_id uuid references question_options (id) on delete set null,
  selected_label text,
  is_correct boolean,                    -- computed server-side at answer/submit time
  answered_at timestamptz not null default now(),
  unique (session_question_id)
);

create table exam_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references exam_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  total_score int not null,
  max_score int not null,
  duration_seconds int,
  submitted_at timestamptz not null default now()
);

create index exam_results_user_idx on exam_results (user_id, submitted_at desc);

create table result_breakdowns (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null references exam_results (id) on delete cascade,
  subject_id uuid references subjects (id) on delete set null,
  topic_id uuid references topics (id) on delete set null,
  correct int not null default 0,
  total int not null default 0
);

create table audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index audit_logs_entity_idx on audit_logs (entity, entity_id);

create trigger profiles_set_updated_at
  before update on profiles
  for each row execute function set_updated_at();

-- ============================================================
-- RLS
-- ============================================================
alter table profiles enable row level security;
alter table exam_sessions enable row level security;
alter table session_questions enable row level security;
alter table responses enable row level security;
alter table exam_results enable row level security;
alter table result_breakdowns enable row level security;
alter table audit_logs enable row level security;

create policy profiles_select_own on profiles
  for select to authenticated using (id = auth.uid() or is_admin());
create policy profiles_insert_own on profiles
  for insert to authenticated with check (id = auth.uid());
create policy profiles_update_own on profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Students read own sessions; writes (create/answer/submit) go through the
-- `cbt` Edge Function with the service role so deadlines stay server-held.
create policy sessions_select_own on exam_sessions
  for select to authenticated using (user_id = auth.uid() or is_admin());

create policy session_questions_select_own on session_questions
  for select to authenticated using (
    exists (
      select 1 from exam_sessions s
      where s.id = session_id and (s.user_id = auth.uid() or is_admin())
    )
  );

create policy responses_select_own on responses
  for select to authenticated using (
    exists (
      select 1 from session_questions sq
      join exam_sessions s on s.id = sq.session_id
      where sq.id = session_question_id and (s.user_id = auth.uid() or is_admin())
    )
  );

create policy results_select_own on exam_results
  for select to authenticated using (user_id = auth.uid() or is_admin());

create policy breakdowns_select_own on result_breakdowns
  for select to authenticated using (
    exists (
      select 1 from exam_results r
      where r.id = result_id and (r.user_id = auth.uid() or is_admin())
    )
  );

create policy audit_admin_select on audit_logs
  for select to authenticated using (is_admin());
