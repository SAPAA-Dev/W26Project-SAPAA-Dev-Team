-- Follow-ups to the site delete cleanup from 20261120180000 (#622, #630, #637).
-- #622: check the photo links of a cleanup batch in one query, and mark the batch done with the
--       paths in the request body, so a full batch of 100 jobs cannot exceed the URL limit.
-- #630: a permanent delete also queues the site's GPX files (bucket gpx-tracks) for removal.
-- #637: the photo-reuse guard conflicts only with a permanent delete. It no longer uses the site
--       row lock, which archive, restore and rename also take. This replaces the retry from
--       20261126000000.
-- Proposed SQL for Green review. A human applies it after 20261126000000. Safe to run twice.
-- Deploy order: deploy the code that reads site_photo_cleanup.bucket (webapp/lib/sites/photoCleanup.ts)
-- BEFORE you apply this file. The old worker ignores the bucket: it would remove a queued
-- ('gpx-tracks', path) job from site-condition-photos and mark it done, so the GPX file stays
-- forever. Until this file is applied, the new worker cannot read the queue, and the cleanup
-- jobs only stay pending ("Photo cleanup is pending") until a retry after the apply.

alter table public.site_photo_cleanup
  add column if not exists bucket text not null default 'site-condition-photos'
    check (bucket in ('site-condition-photos', 'gpx-tracks'));

-- The same object key can exist in two buckets, so the bucket is part of the job key.
do $$
begin
  if (select array_length(conkey, 1) from pg_constraint
      where conrelid = 'public.site_photo_cleanup'::regclass and contype = 'p') = 1 then
    alter table public.site_photo_cleanup drop constraint site_photo_cleanup_pkey;
    alter table public.site_photo_cleanup add constraint site_photo_cleanup_pkey primary key (bucket, photo_path);
  end if;
end;
$$;

-- Returns the given condition photo paths that a row still references. Same rules as
-- is_site_delete_photo_referenced without an excluded site, for all paths in one call.
create or replace function public.site_delete_photos_referenced(p_photo_paths text[])
returns text[]
language plpgsql stable security invoker set search_path = ''
as $$
declare
  referenced text[] := array[]::text[];
begin
  if to_regclass('public.site_conditions') is not null then
    referenced := referenced || array(
      select paths.photo_path from public.site_conditions conditions
      cross join lateral (values
        (conditions.photo_path), (to_jsonb(conditions)->>'resolved_photo_path')
      ) paths(photo_path)
      where paths.photo_path = any(p_photo_paths));
  end if;
  if to_regclass('public.work_order_assignments') is not null
     and to_regclass('public.work_orders') is not null then
    referenced := referenced || array(
      select assignments.photo_path from public.work_order_assignments assignments
      join public.work_orders orders on orders.id = assignments.work_order_id
      where assignments.photo_path = any(p_photo_paths));
  end if;
  return referenced;
end;
$$;

-- Returns the given GPX paths that a gpx_tracks row still uses. The worker keeps those files and
-- marks their jobs done, so a track that uses a queued path is never left without its file.
create or replace function public.site_delete_gpx_referenced(p_photo_paths text[])
returns text[]
language sql stable security invoker set search_path = ''
as $$
  select coalesce(array_agg(tracks.storage_path), array[]::text[])
  from public.gpx_tracks tracks
  where tracks.storage_path = any(p_photo_paths);
$$;

create or replace function public.complete_site_photo_cleanup(p_bucket text, p_photo_paths text[])
returns void
language sql security invoker set search_path = ''
as $$
  update public.site_photo_cleanup set completed_at = now()
  where bucket = p_bucket and photo_path = any(p_photo_paths) and completed_at is null;
$$;

create or replace function public.guard_site_delete_photo_reuse()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
declare
  candidate_path text;
  target_site_id bigint;
begin
  if tg_op = 'UPDATE'
     and to_jsonb(new)->'photo_path' is not distinct from to_jsonb(old)->'photo_path'
     and to_jsonb(new)->'resolved_photo_path' is not distinct from to_jsonb(old)->'resolved_photo_path'
     and to_jsonb(new)->'site_id' is not distinct from to_jsonb(old)->'site_id'
     and to_jsonb(new)->'work_order_id' is not distinct from to_jsonb(old)->'work_order_id' then
    return new;
  end if;
  if new.photo_path is null and to_jsonb(new)->>'resolved_photo_path' is null then
    return new;
  end if;

  if tg_table_name = 'site_conditions' then
    target_site_id := new.site_id;
  else
    select orders.site_id into target_site_id from public.work_orders orders where orders.id = new.work_order_id;
  end if;

  -- #637: only permanently_delete_site takes this lock in exclusive mode, so archive, restore
  -- and rename never conflict here. A writer can already hold an order/assignment lock while
  -- a delete waits for it, so never wait: abort the writer for retry and release its locks.
  -- A writer that gets the shared lock first makes the delete wait until the writer commits,
  -- so the delete then sees and cleans up the new photo.
  if target_site_id is not null
     and not pg_try_advisory_xact_lock_shared(hashtextextended('site-delete:' || target_site_id, 0)) then
    raise exception 'The site is being changed. Reload and try again.' using errcode = 'PT409';
  end if;

  for candidate_path in
    select distinct paths.photo_path from (values
      (to_jsonb(new)->>'photo_path'), (to_jsonb(new)->>'resolved_photo_path')
    ) paths(photo_path) where nullif(btrim(paths.photo_path), '') is not null order by paths.photo_path
  loop
    perform pg_advisory_xact_lock(hashtextextended('site-photo-cleanup:' || candidate_path, 0));
    if exists (select 1 from public.site_photo_cleanup
               where bucket = 'site-condition-photos' and photo_path = candidate_path) then
      raise exception 'This photo belongs to a deleted site. Upload a new photo.' using errcode = '23514';
    end if;
  end loop;
  return new;
end;
$$;

create or replace function public.permanently_delete_site(p_site_id bigint)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  delete_impact jsonb;
  photo_paths text[];
  gpx_paths text[];
  candidate_path text;
begin
  -- #637: take the delete lock before any row lock. Photo writers try it in shared mode and
  -- fail at once while it is held. A writer that holds it makes this wait with no other lock.
  perform pg_advisory_xact_lock(hashtextextended('site-delete:' || p_site_id, 0));

  -- Lock the site so another request cannot change it during this transaction.
  perform 1
  from public.sites_pa
  where id = p_site_id
  for update;

  if not found then
    raise exception 'Site % does not exist', p_site_id
      using errcode = 'P0002';
  end if;

  -- Permanent deletion is only offered for archived sites in the archived sites UI.
  if not exists (
    select 1
    from public.sites_pa
    where id = p_site_id
      and archived_at is not null
  ) then
    raise exception 'Site % must be archived before it can be permanently deleted', p_site_id;
  end if;

  -- Capture the connected-record counts while the site and its rows still exist.
  select public.get_site_delete_impact(p_site_id)
  into delete_impact;

  select array_agg(distinct photo_path order by photo_path) into photo_paths
  from public.get_site_delete_photo_paths(p_site_id) photo_path;
  foreach candidate_path in array coalesce(photo_paths, array[]::text[]) loop
    perform pg_advisory_xact_lock(hashtextextended('site-photo-cleanup:' || candidate_path, 0));
  end loop;

  -- #630: GPX rows cascade with the site. storage_path is unique, so no other row uses the file.
  select array_agg(storage_path) into gpx_paths
  from public.gpx_tracks
  where site_id = p_site_id;

  -- Disconnect the records that must survive. Answers stay connected to their
  -- reports, and attachments that belong to a report keep their response_id.
  update public.form_responses
  set site_id = null
  where site_id = p_site_id;

  update public.attachments
  set site_id = null
  where site_id = p_site_id;

  update public.homepage_image_uploads
  set site_id = null
  where site_id = p_site_id;

  -- All dependent PoC rows also cascade through their site and work order links.
  delete from public.sites_pa
  where id = p_site_id;

  foreach candidate_path in array coalesce(photo_paths, array[]::text[]) loop
    if not public.is_site_delete_photo_referenced(candidate_path) then
      insert into public.site_photo_cleanup (bucket, photo_path) values ('site-condition-photos', candidate_path)
      on conflict (bucket, photo_path) do nothing;
    end if;
  end loop;

  insert into public.site_photo_cleanup (bucket, photo_path)
  select 'gpx-tracks', gpx_path from unnest(coalesce(gpx_paths, array[]::text[])) gpx_path
  on conflict (bucket, photo_path) do nothing;

  return delete_impact;
end;
$$;

revoke all on function public.site_delete_photos_referenced(text[]) from public, anon, authenticated;
grant execute on function public.site_delete_photos_referenced(text[]) to service_role;
revoke all on function public.site_delete_gpx_referenced(text[]) from public, anon, authenticated;
grant execute on function public.site_delete_gpx_referenced(text[]) to service_role;
revoke all on function public.complete_site_photo_cleanup(text, text[]) from public, anon, authenticated;
grant execute on function public.complete_site_photo_cleanup(text, text[]) to service_role;
revoke all on function public.guard_site_delete_photo_reuse() from public, anon, authenticated;
grant execute on function public.guard_site_delete_photo_reuse() to service_role;
revoke all on function public.permanently_delete_site(bigint) from public, anon, authenticated;
grant execute on function public.permanently_delete_site(bigint) to service_role;

notify pgrst, 'reload schema';
