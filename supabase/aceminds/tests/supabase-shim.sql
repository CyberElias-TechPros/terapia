-- The parts of a Supabase project the migrations rely on, for a bare Postgres.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
end $$;

create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}'
);

-- Tests choose the signed-in user with:  select set_config('test.uid', '<uuid>', false);
create or replace function auth.uid()
returns uuid
language sql
stable
as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
