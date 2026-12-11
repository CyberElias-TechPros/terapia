-- Terapia 0001 — core identity, consent, content tree, clinical review
-- docs/04-database-design.md §B

create extension if not exists pgcrypto;

-- updated_at maintenance
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- admin helper (content moderation only — never grants access to sensitive data)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;

-- ---------- identity ----------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  locale text not null default 'en',
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reminders_enabled boolean not null default false,
  reminder_time time,
  accessibility_reduced_motion boolean not null default false,
  accessibility_large_text boolean not null default false,
  language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,          -- e.g. 'privacy_policy', 'data_processing', 'wellness_disclaimer'
  version text not null,
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  metadata jsonb not null default '{}'::jsonb
);
create index consent_records_user_idx on public.consent_records(user_id, type);

-- ---------- content tree (pathway 1—N course 1—N module 1—N lesson) ----------

create table public.pathways (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  level smallint not null default 1 check (level between 1 and 5),
  description text,
  published boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  pathway_id uuid not null references public.pathways(id) on delete cascade,
  slug text not null,
  title text not null,
  description text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (pathway_id, slug)
);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  slug text not null,
  title text not null,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, slug)
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  slug text not null,
  title text not null,
  body text,                     -- markdown; clinical lessons go through versioning below
  sort int not null default 0,
  clinical boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (module_id, slug)
);

-- ---------- clinical content versioning + professional sign-off ----------

create table public.clinical_content_versions (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null,                  -- lessons.id or exercises.id
  content_kind text not null check (content_kind in ('lesson', 'exercise')),
  version int not null default 1,
  body jsonb not null,
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'rejected', 'archived')),
  reviewer_id uuid references auth.users(id),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (content_id, content_kind, version)
);

create table public.clinical_reviews (
  id uuid primary key default gen_random_uuid(),
  content_version_id uuid not null references public.clinical_content_versions(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id),
  decision text not null check (decision in ('approve', 'reject', 'changes_requested')),
  note text,
  created_at timestamptz not null default now()
);
create index clinical_reviews_version_idx on public.clinical_reviews(content_version_id);

-- ---------- exercises ----------

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  principle text,               -- e.g. CBT thought record, paced breathing
  safety_notes text,
  estimated_minutes int,
  published boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exercise_steps (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  position smallint not null,
  prompt text not null,
  input_type text not null default 'text' check (input_type in ('text', 'scale', 'choice', 'info')),
  config jsonb not null default '{}'::jsonb,
  unique (exercise_id, position)
);

-- ---------- triggers ----------

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger user_preferences_updated_at before update on public.user_preferences
  for each row execute function public.set_updated_at();
create trigger pathways_updated_at before update on public.pathways
  for each row execute function public.set_updated_at();
create trigger courses_updated_at before update on public.courses
  for each row execute function public.set_updated_at();
create trigger modules_updated_at before update on public.modules
  for each row execute function public.set_updated_at();
create trigger lessons_updated_at before update on public.lessons
  for each row execute function public.set_updated_at();
create trigger exercises_updated_at before update on public.exercises
  for each row execute function public.set_updated_at();
create trigger clinical_content_versions_updated_at before update on public.clinical_content_versions
  for each row execute function public.set_updated_at();

-- ---------- RLS ----------

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.consent_records enable row level security;
alter table public.pathways enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.clinical_content_versions enable row level security;
alter table public.clinical_reviews enable row level security;
alter table public.exercises enable row level security;
alter table public.exercise_steps enable row level security;

-- profiles: self + admin
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid());

-- preferences: owner only
create policy "prefs_all_own" on public.user_preferences
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- consent: owner read/insert (withdrawal via update)
create policy "consent_read_own" on public.consent_records
  for select using (user_id = auth.uid());
create policy "consent_insert_own" on public.consent_records
  for insert with check (user_id = auth.uid());
create policy "consent_update_own" on public.consent_records
  for update using (user_id = auth.uid());

-- content tree: everyone reads published, admins write
create policy "pathways_read_published" on public.pathways
  for select using (published or public.is_admin());
create policy "pathways_write_admin" on public.pathways
  for all using (public.is_admin()) with check (public.is_admin());

create policy "courses_read" on public.courses for select using (true);
create policy "courses_write_admin" on public.courses
  for all using (public.is_admin()) with check (public.is_admin());
create policy "modules_read" on public.modules for select using (true);
create policy "modules_write_admin" on public.modules
  for all using (public.is_admin()) with check (public.is_admin());
create policy "lessons_read" on public.lessons for select using (true);
create policy "lessons_write_admin" on public.lessons
  for all using (public.is_admin()) with check (public.is_admin());

-- clinical workflow: admin/reviewer only
create policy "clinical_versions_admin" on public.clinical_content_versions
  for all using (public.is_admin()) with check (public.is_admin());
create policy "clinical_reviews_admin" on public.clinical_reviews
  for all using (public.is_admin()) with check (public.is_admin());

-- exercises: published read for all, admin write
create policy "exercises_read_published" on public.exercises
  for select using (published or public.is_admin());
create policy "exercises_write_admin" on public.exercises
  for all using (public.is_admin()) with check (public.is_admin());
create policy "exercise_steps_read" on public.exercise_steps for select using (true);
create policy "exercise_steps_write_admin" on public.exercise_steps
  for all using (public.is_admin()) with check (public.is_admin());
