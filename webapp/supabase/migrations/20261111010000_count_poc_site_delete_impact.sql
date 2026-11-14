-- #418: Add proof-of-concept record counts to the site delete impact.
-- A human runs this file in the Supabase dashboard for production and the PoC project.
-- Run after 20261025000000_fix_site_delete_impact.sql (step 29 in docs/contributing.md)
-- and before deploying the new confirmation dialogs.
-- A missing PoC table gives a count of zero. Safe to run twice.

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

  return impact || jsonb_build_object(
    'siteAssetCount', site_asset_count,
    'workOrderCount', work_order_count,
    'siteConditionCount', site_condition_count,
    'workOrderTimeEntryCount', work_order_time_entry_count
  );
end;
$$;

revoke all on function public.get_site_delete_impact(bigint) from public, anon, authenticated;
grant execute on function public.get_site_delete_impact(bigint) to service_role;

notify pgrst, 'reload schema';
