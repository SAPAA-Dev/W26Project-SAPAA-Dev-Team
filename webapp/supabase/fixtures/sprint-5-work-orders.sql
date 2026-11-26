\set ON_ERROR_STOP on
begin;

set local qa.work_order_fixture_run to :'fixture_token';

do $fixture$
declare
  fixture_token text := current_setting('qa.work_order_fixture_run');
  name_prefix text := 'QA586 ' || fixture_token || ' ';
  admin_id uuid;
  steward_id uuid;
  steward_person_id bigint;
  after_photo text;
  primary_site bigint;
  other_site bigint;
  trial_asset bigint;
  open_order bigint;
  completed_order bigint;
  combined_order bigint;
  clocked_order bigint;
begin
  if inet_client_addr() is not null or fixture_token !~ '^[a-z0-9]{8}$' then
    raise exception 'Use the Unix socket in the disposable QA container and an eight-character fixture token.';
  end if;

  select id into admin_id from auth.users
  where email = 'qa586-' || fixture_token || '-admin@example.test'
    and raw_app_meta_data @> '{"role":"admin","authenticated":true}';
  select id into steward_id from auth.users
  where email = 'qa586-' || fixture_token || '-steward@example.test'
    and raw_app_meta_data @> '{"role":"steward","authenticated":true}';
  select person_id into steward_person_id from public.person_logins where auth_user_id = steward_id;
  if admin_id is null or steward_person_id is null then
    raise exception 'Create the approved synthetic QA586 Admin and linked Steward before seeding.';
  end if;
  after_photo := steward_id::text || '/qa586-' || fixture_token || '.png';
  if not exists (
    select 1 from storage.objects where bucket_id = 'site-condition-photos' and name = after_photo
  ) then
    raise exception 'Upload the synthetic QA586 after photo before seeding.';
  end if;

  insert into public.sites_pa (namesite, is_active) values (name_prefix || 'Primary', true) returning id into primary_site;
  insert into public.sites_pa (namesite, is_active) values (name_prefix || 'Other', true) returning id into other_site;
  insert into public.site_assets (site_id, kind, name, created_by)
  values (primary_site, 'gate', name_prefix || 'Draft gate', admin_id) returning id into trial_asset;

  insert into public.work_orders (site_id, title, created_by)
  values (primary_site, name_prefix || 'Open with report', admin_id) returning id into open_order;
  insert into public.work_orders (site_id, title, created_by, status, closed_at)
  values (primary_site, name_prefix || 'Completed', admin_id, 'closed', now()) returning id into completed_order;
  insert into public.work_orders (site_id, title, created_by, status)
  values (primary_site, name_prefix || 'Combined', admin_id, 'combined') returning id into combined_order;
  insert into public.work_orders (site_id, title, created_by)
  values (primary_site, name_prefix || 'Clocked in', admin_id) returning id into clocked_order;
  insert into public.work_orders (site_id, title, created_by, kind)
  values (primary_site, name_prefix || 'Standing', admin_id, 'standing');

  insert into public.site_conditions (site_id, asset_id, description, work_order_id, status,
    category, latitude, longitude, reporter_user_id)
  select site_id, asset_id, name_prefix || description, work_order_id, status,
    'other', 53, -113, steward_id
  from (values
    (primary_site, trial_asset, 'Unresolved one', null, 'reviewed'),
    (primary_site, null, 'Unresolved two', null, 'reported'),
    (other_site, null, 'Other site unresolved', null, 'reviewed'),
    (primary_site, trial_asset, 'Open order condition one', open_order, 'in_work_order'),
    (primary_site, null, 'Open order condition two', open_order, 'in_work_order'),
    (primary_site, null, 'Resolved on completed order', completed_order, 'resolved'),
    (primary_site, null, 'Combined order condition one', combined_order, 'in_work_order'),
    (primary_site, null, 'Combined order condition two', combined_order, 'in_work_order')
  ) as fixture(site_id, asset_id, description, work_order_id, status);

  insert into public.site_conditions (site_id, description, status, category, latitude, longitude, reporter_user_id)
  select other_site, name_prefix || 'Selection limit ' || condition_number, 'reviewed', 'other', 53, -113, steward_id
  from generate_series(1, 51) as conditions(condition_number);

  update public.site_conditions set resolved_photo_path = after_photo where work_order_id = completed_order;

  insert into public.work_order_assignments (work_order_id, person_id, assigned_by, status,
    completed_condition_ids, report_note, reported_at, photo_path, confirmed_at, confirmed_by)
  values (
    open_order, steward_person_id, admin_id, 'reported_done',
    array(select id from public.site_conditions where work_order_id = open_order order by id),
    'Synthetic completion report', now(), after_photo, null, null
  ), (
    completed_order, steward_person_id, admin_id, 'confirmed',
    array(select id from public.site_conditions where work_order_id = completed_order order by id),
    'Synthetic completed report', now(), after_photo, now(), admin_id
  );
  insert into public.work_order_time_entries (work_order_id, user_id) values (clocked_order, steward_id);
end;
$fixture$;

select site.namesite, orders.id, orders.title, orders.status, orders.kind
from public.work_orders as orders join public.sites_pa as site on site.id = orders.site_id
where orders.title like 'QA586 ' || :'fixture_token' || ' %' order by orders.id;

select id, description, site_id, work_order_id, status from public.site_conditions
where description like 'QA586 ' || :'fixture_token' || ' %'
  and description not like 'QA586 ' || :'fixture_token' || ' Selection limit %'
order by id;

commit;
