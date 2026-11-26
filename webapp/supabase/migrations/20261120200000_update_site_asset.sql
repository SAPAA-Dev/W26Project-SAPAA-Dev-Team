-- Issue #365. A human applies this file to the PoC database after the site asset schema.
-- Serializing edits at the site keeps concurrent parent changes from creating a cycle.
create or replace function public.update_site_asset(
  asset_site_id bigint,
  target_asset_id bigint,
  asset_patch jsonb
)
returns setof public.site_assets
language plpgsql
set search_path = public
as $$
declare
  saved_asset public.site_assets%rowtype;
  next_asset public.site_assets%rowtype;
begin
  if asset_patch is null or jsonb_typeof(asset_patch) <> 'object' or asset_patch = '{}'::jsonb then
    raise exception using errcode = 'PT400', message = 'Send at least one field to change.';
  end if;
  if exists (
    select 1 from jsonb_object_keys(asset_patch) as field(name)
    where name not in ('kind', 'name', 'parent_asset_id', 'ownership', 'lock_status', 'latitude', 'longitude', 'notes')
  ) then
    raise exception using errcode = 'PT400', message = 'Send only the asset fields to change.';
  end if;

  -- Foreign-key checks take KEY SHARE on the site. NO KEY UPDATE permits those inserts
  -- while still serializing asset edits that check the same parent tree.
  perform 1 from public.sites_pa where id = asset_site_id for no key update;
  select * into saved_asset from public.site_assets
    where id = target_asset_id and site_id = asset_site_id for update;
  if not found then
    raise exception using errcode = 'PT404', message = 'Asset not found at this site.';
  end if;
  next_asset := jsonb_populate_record(saved_asset, asset_patch);

  if (next_asset.latitude is null) <> (next_asset.longitude is null) then
    raise exception using errcode = 'PT400', message = 'Give both latitude and longitude, or neither.';
  end if;
  if next_asset.parent_asset_id is not null then
    if not exists (
      select 1 from public.site_assets where id = next_asset.parent_asset_id and site_id = asset_site_id
    ) then
      raise exception using errcode = 'PT400', message = 'The parent must be an asset of this site.';
    end if;
    if exists (
      with recursive ancestors as (
        select id, parent_asset_id from public.site_assets where id = next_asset.parent_asset_id
        union
        select parent.id, parent.parent_asset_id from public.site_assets parent
          join ancestors child on parent.id = child.parent_asset_id
      )
      select 1 from ancestors where id = target_asset_id
    ) then
      raise exception using errcode = 'PT400', message = 'An asset cannot belong to itself or one of its children.';
    end if;
  end if;

  return query update public.site_assets
    set kind = next_asset.kind,
        name = next_asset.name,
        parent_asset_id = next_asset.parent_asset_id,
        ownership = next_asset.ownership,
        lock_status = next_asset.lock_status,
        latitude = next_asset.latitude,
        longitude = next_asset.longitude,
        notes = next_asset.notes
    where id = target_asset_id and site_id = asset_site_id
    returning *;
end;
$$;

revoke all on function public.update_site_asset(bigint, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.update_site_asset(bigint, bigint, jsonb) to service_role;

notify pgrst, 'reload schema';
