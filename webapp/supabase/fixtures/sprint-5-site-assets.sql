\set ON_ERROR_STOP on
begin;

set local qa.asset_fixture_run to :'fixture_token';

do $fixture$
declare
  fixture_token text := current_setting('qa.asset_fixture_run');
  name_prefix text := 'QA585 ' || fixture_token || ' ';
  admin_id uuid;
  primary_site bigint;
  second_site bigint;
  parent_asset bigint;
begin
  if inet_client_addr() is not null or fixture_token !~ '^[a-z0-9]{8}$' then
    raise exception 'Use the Unix socket in the disposable QA container and an eight-character fixture token.';
  end if;

  select id into admin_id from auth.users
  where email = 'qa585-' || fixture_token || '-admin@example.test'
    and raw_app_meta_data @> '{"role":"admin","authenticated":true}';
  if admin_id is null then
    raise exception 'Create the approved synthetic QA585 admin before seeding.';
  end if;

  insert into public.sites_pa (namesite, is_active)
  values (name_prefix || 'Primary', true) returning id into primary_site;
  insert into public.sites_pa (namesite, is_active)
  values (name_prefix || 'Other', true) returning id into second_site;

  insert into public.site_assets
    (site_id, kind, name, ownership, lock_status, latitude, longitude, notes, created_by)
  values
    (primary_site, 'gate', name_prefix || 'Parent gate', 'owned', 'locked', 53, -113, 'Synthetic gate note', admin_id)
  returning id into parent_asset;

  insert into public.site_assets
    (site_id, parent_asset_id, kind, name, ownership, latitude, longitude, notes, created_by)
  values
    (primary_site, parent_asset, 'sign', name_prefix || 'Child sign', 'on_loan', 53, -113, 'Synthetic sign note', admin_id),
    (primary_site, null, 'building', name_prefix || 'Alternate parent', 'owned', null, null, '', admin_id),
    (second_site, null, 'trail', name_prefix || 'Other site trail', 'owned', null, null, '', admin_id);
end;
$fixture$;

select site.namesite, asset.id, asset.name, asset.kind, asset.parent_asset_id
from public.site_assets as asset
join public.sites_pa as site on site.id = asset.site_id
where site.namesite like 'QA585 ' || :'fixture_token' || ' %'
order by site.id, asset.id;

commit;
