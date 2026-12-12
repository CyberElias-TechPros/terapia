-- Terapia 0002 — user progress + sensitive wellbeing data
-- docs/04-database-design.md §B
-- PRIVACY: every table here is owner-only. Admins have NO read access.

-- ---------- exercise attempts ----------

create table public.exercise_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'abandoned')),
  started_at timestamptz not null default now(),
  completed_at timestamptz
);
create index exercise_sessions_user_idx on public.exercise_sessions(user_id, started_at desc);

create table public.exercise_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.exercise_sessions(id) on delete cascade,
  step_id uuid references public.exercise_steps(id) on delete set null,
  value jsonb not null,
  created_at timestamptz not null default now()
);
create index exercise_responses_session_idx on public.exercise_responses(session_id);

-- ---------- sensitive journals / records ----------

create table public.thought_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  situation text not null,
  thoughts text,
  emotions text,
  emotion_intensity smallint check (emotion_intensity between 0 and 10),
  evidence_for text,
  evidence_against text,
  balanced_thought text,
  re_rating smallint check (re_rating between 0 and 10),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index thought_records_user_idx on public.thought_records(user_id, occurred_at desc);

create table public.mood_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  emotion text not null,
  intensity smallint not null check (intensity between 0 and 10),
  note text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index mood_entries_user_idx on public.mood_entries(user_id, occurred_at desc);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  body text not null,
  tags text[] not null default '{}',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_entries_user_idx on public.journal_entries(user_id, occurred_at desc);

-- ---------- goals / behavioural activation ----------

create table public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  target_date date,
  status text not null default 'active' check (status in ('active', 'done', 'dropped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_goals_user_idx on public.user_goals(user_id, status);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  notes text,
  scheduled_at timestamptz,
  created_at timestamptz not null default now()
);
create index activities_user_idx on public.activities(user_id, scheduled_at);

create table public.activity_completions (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  completed_at timestamptz not null default now(),
  unique (activity_id)
);

-- ---------- content progress ----------

create table public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  content_id uuid not null,             -- lessons.id
  completed_at timestamptz not null default now(),
  primary key (user_id, content_id)
);

create table public.exercise_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  content_id uuid not null,             -- exercises.id
  times_completed int not null default 1,
  last_completed_at timestamptz not null default now(),
  primary key (user_id, content_id)
);

-- ---------- notifications (opt-in) ----------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  body text not null,
  schedule timestamptz,
  enabled boolean not null default true,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, schedule);

-- ---------- AI (later phase; deletable) ----------

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index ai_conversations_user_idx on public.ai_conversations(user_id, created_at desc);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  body text not null,
  created_at timestamptz not null default now()
);
create index ai_messages_conversation_idx on public.ai_messages(conversation_id, created_at);

-- ---------- support ----------

create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null default 'general',
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_requests_user_idx on public.support_requests(user_id, created_at desc);

-- ---------- triggers ----------

create trigger thought_records_updated_at before update on public.thought_records
  for each row execute function public.set_updated_at();
create trigger journal_entries_updated_at before update on public.journal_entries
  for each row execute function public.set_updated_at();
create trigger user_goals_updated_at before update on public.user_goals
  for each row execute function public.set_updated_at();
create trigger support_requests_updated_at before update on public.support_requests
  for each row execute function public.set_updated_at();

-- ---------- RLS: owner-only everywhere (no admin reads) ----------

alter table public.exercise_sessions enable row level security;
alter table public.exercise_responses enable row level security;
alter table public.thought_records enable row level security;
alter table public.mood_entries enable row level security;
alter table public.journal_entries enable row level security;
alter table public.user_goals enable row level security;
alter table public.activities enable row level security;
alter table public.activity_completions enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.exercise_progress enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.support_requests enable row level security;

create policy "exercise_sessions_own" on public.exercise_sessions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "exercise_responses_own" on public.exercise_responses
  for all using (exists (
    select 1 from public.exercise_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.exercise_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  ));

create policy "thought_records_own" on public.thought_records
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mood_entries_own" on public.mood_entries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "journal_entries_own" on public.journal_entries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "user_goals_own" on public.user_goals
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "activities_own" on public.activities
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "activity_completions_own" on public.activity_completions
  for all using (exists (
    select 1 from public.activities a where a.id = activity_id and a.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.activities a where a.id = activity_id and a.user_id = auth.uid()
  ));

create policy "lesson_progress_own" on public.lesson_progress
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "exercise_progress_own" on public.exercise_progress
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications_own" on public.notifications
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "ai_conversations_own" on public.ai_conversations
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "ai_messages_own" on public.ai_messages
  for all using (exists (
    select 1 from public.ai_conversations c
    where c.id = conversation_id and c.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.ai_conversations c
    where c.id = conversation_id and c.user_id = auth.uid()
  ));

create policy "support_requests_own" on public.support_requests
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
