-- #418: Complete the delete impact and keep retryable photo cleanup jobs.
-- Proposed SQL for Green review. A human applies it in production and the PoC project
-- after 20261111010000. In the PoC project, apply the work order, work party, sign-up,
-- and completion-photo migrations first. Re-run this file if those tables are added later.
-- Apply before deploying the updated dialogs. Safe to run twice.

create table if not exists public.site_photo_cleanup (
  photo_path text primary key check (btrim(photo_path) <> ''),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists site_photo_cleanup_pending_idx
  on public.site_photo_cleanup (created_at) where completed_at is null;
alter table public.site_photo_cleanup enable row level security;
revoke all on public.site_photo_cleanup from public, anon, authenticated, service_role;
grant select, insert, update on public.site_photo_cleanup to service_role;

create or replace function public.get_site_delete_photo_paths(p_site_id bigint)
returns setof text
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if to_regclass('public.site_conditions') is not null then
    return query
      select paths.photo_path from public.site_conditions conditions
      cross join lateral (values
        (conditions.photo_path), (to_jsonb(conditions)->>'resolved_photo_path')
      ) paths(photo_path)
      where conditions.site_id = p_site_id and nullif(btrim(paths.photo_path), '') is not null;
  end if;
  if to_regclass('public.work_order_assignments') is not null
     and to_regclass('public.work_orders') is not null then
    return query
      select assignments.photo_path from public.work_order_assignments assignments
      join public.work_orders orders on orders.id = assignments.work_order_id
      where orders.site_id = p_site_id and nullif(btrim(assignments.photo_path), '') is not null;
  end if;
end;
$$;

create or replace function public.is_site_delete_photo_referenced(p_photo_path text, p_excluded_site_id bigint default null)
returns boolean
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if to_regclass('public.site_conditions') is not null then
    if exists (
      select 1 from public.site_conditions conditions
      where (p_excluded_site_id is null or conditions.site_id <> p_excluded_site_id)
        and (conditions.photo_path = p_photo_path or to_jsonb(conditions)->>'resolved_photo_path' = p_photo_path)
    ) then return true; end if;
  end if;
  if to_regclass('public.work_order_assignments') is not null
     and to_regclass('public.work_orders') is not null then
    if exists (
      select 1 from public.work_order_assignments assignments
      join public.work_orders orders on orders.id = assignments.work_order_id
      where (p_excluded_site_id is null or orders.site_id <> p_excluded_site_id)
        and assignments.photo_path = p_photo_path
    ) then return true; end if;
  end if;
  return false;
end;
$$;

-- The storage request runs after commit. Serialize new references with queue insertion,
-- and keep completed rows as tombstones, so a late report cannot reuse a deleted object.
-- These tables are written only by service_role after the API authorizes the caller.
-- Keep direct anon/authenticated writes revoked: this invoker reads the private cleanup queue.
create or replace function public.guard_site_delete_photo_reuse()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
declare
  candidate_path text;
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

  -- A writer can already hold an order/assignment lock, while a site delete holds
  -- the site first. Never wait in that opposite order: abort the writer for retry
  -- and release its locks, so the delete can finish without a deadlock.
  begin
    if tg_table_name = 'site_conditions' then
      perform 1 from public.sites_pa where id = new.site_id for key share nowait;
    else
      perform 1 from public.sites_pa sites
      join public.work_orders orders on orders.site_id = sites.id
      where orders.id = new.work_order_id for key share of sites nowait;
    end if;
  exception when lock_not_available then
    raise exception 'The site is being changed. Reload and try again.' using errcode = 'PT409';
  end;

  for candidate_path in
    select distinct paths.photo_path from (values
      (to_jsonb(new)->>'photo_path'), (to_jsonb(new)->>'resolved_photo_path')
    ) paths(photo_path) where nullif(btrim(paths.photo_path), '') is not null order by paths.photo_path
  loop
    perform pg_advisory_xact_lock(hashtextextended('site-photo-cleanup:' || candidate_path, 0));
    if exists (select 1 from public.site_photo_cleanup where photo_path = candidate_path) then
      raise exception 'This photo belongs to a deleted site. Upload a new photo.' using errcode = '23514';
    end if;
  end loop;
  return new;
end;
$$;

do $$
declare
  target_table text;
begin
  foreach target_table in array array['site_conditions', 'work_order_assignments'] loop
    if to_regclass('public.' || target_table) is not null then
      execute format('create or replace trigger guard_site_delete_photo_reuse before insert or update on public.%I
        for each row execute function public.guard_site_delete_photo_reuse()', target_table);
    end if;
  end loop;
end;
$$;

create or replace function public.get_site_delete_impact(p_site_id bigint)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  impact jsonb;
  site_asset_count bigint := 0;
  work_order_count bigint := 0;
  site_condition_count bigint := 0;
  work_order_time_entry_count bigint := 0;
  dependent record;
  dependent_count bigint;
  extra_impact jsonb := '{}'::jsonb;
  condition_photo_count bigint;
begin
  select jsonb_build_object(
    'siteId', sites.id,
    'siteName', sites.namesite,
    'inspectionCount', (
      select count(*)
      from public.form_responses responses
      where responses.site_id = sites.id
    ),
    'answerCount', (
      select count(*)
      from public.answers answers
      join public.form_responses responses on responses.id = answers.response_id
      where responses.site_id = sites.id
    ),
    'attachmentCount', (
      select count(*)
      from public.attachments attachments
      where attachments.site_id = sites.id
         or exists (
           select 1
           from public.form_responses responses
           where responses.id = attachments.response_id
             and responses.site_id = sites.id
         )
    ),
    'homepageImageCount', (
      select count(*)
      from public.homepage_image_uploads images
      where images.site_id = sites.id
    ),
    'siteStewardCount', (
      select count(*)
      from public.site_stewards stewards
      where stewards.site_id = sites.id
    ),
    'gpxTrackCount', (
      select count(*)
      from public.gpx_tracks tracks
      where tracks.site_id = sites.id
    ),
    'sitePageFieldCount', (
      select count(*)
      from public.site_page_fields fields
      where fields.site_id = sites.id
    )
  ) into impact
  from public.sites_pa sites
  where sites.id = p_site_id;

  if not found then
    return null;
  end if;

  -- Production omits the PoC migrations. Plan each query only if its tables exist.
  if to_regclass('public.site_assets') is not null then
    select count(*) into site_asset_count
    from public.site_assets
    where site_id = p_site_id;
  end if;

  if to_regclass('public.work_orders') is not null then
    select count(*) into work_order_count
    from public.work_orders
    where site_id = p_site_id;

    if to_regclass('public.work_order_time_entries') is not null then
      select count(*) into work_order_time_entry_count
      from public.work_order_time_entries entries
      join public.work_orders orders on orders.id = entries.work_order_id
      where orders.site_id = p_site_id;
    end if;
  end if;

  if to_regclass('public.site_conditions') is not null then
    select count(*) into site_condition_count
    from public.site_conditions
    where site_id = p_site_id;
  end if;

  for dependent in select * from (values
    ('work_order_assignments', 'workOrderAssignmentCount', 'join public.work_orders orders on orders.id = children.work_order_id'),
    ('work_parties', 'workPartyCount', 'join public.work_orders orders on orders.id = children.work_order_id'),
    ('work_party_roles', 'workPartyRoleCount', 'join public.work_parties parties on parties.id = children.work_party_id join public.work_orders orders on orders.id = parties.work_order_id'),
    ('work_party_role_certificates', 'workPartyRoleCertificateCount', 'join public.work_party_roles roles on roles.id = children.work_party_role_id join public.work_parties parties on parties.id = roles.work_party_id join public.work_orders orders on orders.id = parties.work_order_id'),
    ('work_party_role_signups', 'workPartyRoleSignupCount', 'join public.work_party_roles roles on roles.id = children.work_party_role_id join public.work_parties parties on parties.id = roles.work_party_id join public.work_orders orders on orders.id = parties.work_order_id')
  ) definitions(table_name, json_key, joins)
  loop
    dependent_count := 0;
    if to_regclass('public.' || dependent.table_name) is not null and to_regclass('public.work_orders') is not null then
      execute format('select count(*) from public.%I children %s where orders.site_id = $1', dependent.table_name, dependent.joins)
        into dependent_count using p_site_id;
    end if;
    extra_impact := extra_impact || jsonb_build_object(dependent.json_key, dependent_count);
  end loop;

  select count(*) into condition_photo_count from (
    select distinct photo_path from public.get_site_delete_photo_paths(p_site_id) photo_path
  ) photos where not public.is_site_delete_photo_referenced(photos.photo_path, p_site_id);

  return impact || extra_impact || jsonb_build_object(
    'conditionPhotoCount', condition_photo_count,
    'siteAssetCount', site_asset_count,
    'workOrderCount', work_order_count,
    'siteConditionCount', site_condition_count,
    'workOrderTimeEntryCount', work_order_time_entry_count
  );
end;
$$;

revoke all on function public.get_site_delete_impact(bigint) from public, anon, authenticated;
grant execute on function public.get_site_delete_impact(bigint) to service_role;

create or replace function public.permanently_delete_site(p_site_id bigint)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  delete_impact jsonb;
  photo_paths text[];
  candidate_path text;
begin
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
      insert into public.site_photo_cleanup (photo_path) values (candidate_path)
      on conflict (photo_path) do nothing;
    end if;
  end loop;

  return delete_impact;
end;
$$;

revoke all on function public.get_site_delete_photo_paths(bigint) from public, anon, authenticated;
grant execute on function public.get_site_delete_photo_paths(bigint) to service_role;
revoke all on function public.is_site_delete_photo_referenced(text, bigint) from public, anon, authenticated;
grant execute on function public.is_site_delete_photo_referenced(text, bigint) to service_role;
revoke all on function public.guard_site_delete_photo_reuse() from public, anon, authenticated;
grant execute on function public.guard_site_delete_photo_reuse() to service_role;
revoke all on function public.permanently_delete_site(bigint) from public, anon, authenticated;
grant execute on function public.permanently_delete_site(bigint) to service_role;

notify pgrst, 'reload schema';
