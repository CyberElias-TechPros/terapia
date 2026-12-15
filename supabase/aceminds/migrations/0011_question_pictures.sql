-- ============================================================
-- AceMinds 0011 — pictures for questions
--
-- Many past questions point at a diagram, a graph or a labelled drawing. Until now the app
-- could not show one, so ops/needs-a-picture.sql withdraws those questions. This migration
-- adds what is needed to show a picture with a question:
--
--   1. `question_assets` gets an order (`position`) and cannot hold the same file twice.
--   2. A public storage bucket, `question-pictures`. Only admins can add, replace or
--      remove files. Anyone with the link can view a file — the pictures are parts of
--      exam questions, not personal data.
--   3. `question_pictures(codes)`, which the `cbt` function calls to attach pictures to
--      the questions it serves. Only the service role can call it.
--
-- Nothing changes for a learner until an admin uploads a picture for a question (Admin →
-- Edit question → Pictures) and publishes that question again.
--
-- Safe to run again.
-- ============================================================

alter table question_assets add column if not exists position smallint not null default 0;

create index if not exists question_assets_question_idx on question_assets (question_id, position);
create unique index if not exists question_assets_one_file_idx on question_assets (question_id, storage_path);

-- A path inside the bucket, never a link to another site: the app builds the address
-- itself, so a row cannot make a learner's browser load a file from somewhere else.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'question_assets_path_is_local') then
    alter table question_assets
      add constraint question_assets_path_is_local
      check (storage_path !~ '^[a-z][a-z0-9+.-]*:' and storage_path !~ '^/' and storage_path !~ '\.\.') not valid;
  end if;
end $$;

-- ---------- storage ----------
-- Guarded so the migration also runs on a plain Postgres with no Supabase storage (tests).
do $$
begin
  if to_regclass('storage.buckets') is null then
    raise notice 'storage.buckets not found — skipping the question-pictures bucket';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values (
    'question-pictures', 'question-pictures', true, 1048576,
    array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
  )
  on conflict (id) do update
    set public = excluded.public,
        file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types;

  if to_regclass('storage.objects') is not null then
    drop policy if exists question_pictures_admin_insert on storage.objects;
    drop policy if exists question_pictures_admin_update on storage.objects;
    drop policy if exists question_pictures_admin_delete on storage.objects;
    drop policy if exists question_pictures_admin_select on storage.objects;

    create policy question_pictures_admin_insert on storage.objects
      for insert to authenticated
      with check (bucket_id = 'question-pictures' and public.is_admin());
    create policy question_pictures_admin_update on storage.objects
      for update to authenticated
      using (bucket_id = 'question-pictures' and public.is_admin())
      with check (bucket_id = 'question-pictures' and public.is_admin());
    create policy question_pictures_admin_delete on storage.objects
      for delete to authenticated
      using (bucket_id = 'question-pictures' and public.is_admin());
    -- Listing files is for admins; viewing one by its link needs no policy on a public bucket.
    create policy question_pictures_admin_select on storage.objects
      for select to authenticated
      using (bucket_id = 'question-pictures' and public.is_admin());
  end if;
exception when others then
  -- Storage belongs to Supabase, and what the SQL editor may change there has shifted
  -- between versions. Never let that stop the rest of the script: say what to do by hand.
  raise warning 'Could not set up the question-pictures bucket here (%). Do it in the dashboard: Storage → New bucket → name "question-pictures", Public ON, file size limit 1 MB, allowed types image/png, image/jpeg, image/webp, image/gif. Then Storage → Policies → question-pictures: allow INSERT, UPDATE, DELETE and SELECT for "authenticated" with the expression  bucket_id = ''question-pictures'' and public.is_admin()', sqlerrm;
end $$;

-- ---------- reading ----------
-- Pictures for a list of questions, by bank code, in display order. Images only.
create or replace function public.question_pictures(p_codes text[])
returns table (bank_code text, storage_path text, alt_text text, "position" smallint)
language sql
stable
security definer
set search_path = public
as $$
  select q.bank_code, a.storage_path, coalesce(a.alt_text, ''), a.position
  from question_assets a
  join questions q on q.id = a.question_id
  where q.bank_code = any (p_codes)
    and a.mime_type like 'image/%'
  order by q.bank_code, a.position, a.created_at
$$;

revoke all on function public.question_pictures(text[]) from public;
revoke all on function public.question_pictures(text[]) from anon, authenticated;
grant execute on function public.question_pictures(text[]) to service_role;

-- ---------- checks ----------
-- select id, public, file_size_limit from storage.buckets where id = 'question-pictures';
-- select count(*) from question_assets;
-- select * from question_pictures(array(select bank_code from questions q
--   join question_assets a on a.question_id = q.id limit 5));
