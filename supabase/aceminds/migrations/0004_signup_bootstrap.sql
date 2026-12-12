-- 0004 — signup bootstrap + profiles.exam_type fix (applied to live project 2026-12-12)
--
-- The web app (apps/aceminds-web/src/lib/{auth.tsx,cbt.ts}) reads and upserts
-- profiles.exam_type as a text code ('utme' | 'waec' | 'neco'), but the schema
-- only shipped exam_type_id (uuid FK → exam_types). Without this column every
-- profiles select errors and the onboarding upsert silently fails.
alter table profiles add column if not exists exam_type text;

-- Create the profile row at signup (the client upserts on onboarding, but the
-- row should exist for maybeSingle reads and the cbt edge function) and grant
-- the FIRST account the admin role while zero admins exist — this removes the
-- manual "grant first admin" step for the personal instance. Later accounts
-- stay students; grant them explicitly via supabase/README.md SQL.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into profiles (id, full_name, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;

  if not exists (select 1 from user_roles where role = 'admin') then
    insert into user_roles (user_id, role)
    values (new.id, 'admin')
    on conflict do nothing;   -- PK is composite (user_id, role): never name columns here
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
