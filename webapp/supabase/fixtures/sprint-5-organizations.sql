\set ON_ERROR_STOP on
begin;

select set_config('qa.organization_fixture_token', :'fixture_token', true);

do $fixture$
declare
  fixture_token text := current_setting('qa.organization_fixture_token');
  name_prefix text := 'A QA590 ' || fixture_token || ' ';
  admin_id uuid;
  super_user_id uuid;
  linked_org_id bigint;
  hidden_link_org_id bigint;
  active_site_id bigint;
  work_order_id bigint;
begin
  if inet_client_addr() is not null then
    raise exception 'Run this seed through the Unix socket in the disposable QA database container.';
  end if;
  if fixture_token !~ '^[a-z0-9]{8}$' then
    raise exception 'Use an eight-character lower-case test token.';
  end if;

  select id into admin_id from auth.users
  where email = 'qa590-' || fixture_token || '-admin@example.test'
    and raw_app_meta_data @> '{"role":"admin","authenticated":true}';
  select id into super_user_id from auth.users
  where email = 'qa590-' || fixture_token || '-super@example.test'
    and raw_app_meta_data @> '{"role":"admin","authenticated":true}';
  if admin_id is null or super_user_id is null then
    raise exception 'Create the two approved synthetic QA590 logins first.';
  end if;

  -- The sign-up trigger creates the person of each synthetic login. Grant the flag only when
  -- both the login email and the person name are in the token namespace, so this update can
  -- never reach a real member.
  update public.people as person
  set is_super_user = true
  where person.id = (
    select login.person_id
    from public.person_logins as login
    join auth.users as account on account.id = login.auth_user_id
    where login.auth_user_id = super_user_id
      and account.email = 'qa590-' || fixture_token || '-super@example.test'
  )
    and person.display_name like 'QA590 ' || fixture_token || '%';
  if not found then
    raise exception 'No linked QA590 person for the synthetic Super-User login. Create the login with user metadata full_name "QA590 <token> Super".';
  end if;

  insert into public.organizations (name, created_at)
  values (name_prefix || 'Linked', '2026-11-24T03:00:00Z')
  returning id into linked_org_id;

  insert into public.organizations (name) values (name_prefix || 'Hidden administrator link')
  returning id into hidden_link_org_id;

  insert into public.organizations (name) values
    (name_prefix || 'Empty'),
    (name_prefix || 'EMPTY'),
    (name_prefix || '0 Picker fallback');

  insert into public.organizations (name)
  select name_prefix || 'Page ' || lpad(row_number::text, 4, '0')
  from generate_series(1, 1001) as records(row_number);

  insert into public.sites_pa (namesite, organization_id, is_active)
  values (name_prefix || 'Active site', linked_org_id, true)
  returning id into active_site_id;

  insert into public.sites_pa (namesite, organization_id, is_active, archived_at)
  values (name_prefix || 'Archived site', linked_org_id, false, '2026-11-24T03:00:00Z');

  insert into public.organization_admins (organization_id, user_id)
  values (linked_org_id, admin_id), (hidden_link_org_id, admin_id);

  insert into public.certification_types (organization_id, name)
  values (linked_org_id, name_prefix || 'Training');

  insert into public.work_orders (site_id, title)
  values (active_site_id, name_prefix || 'Repair')
  returning id into work_order_id;

  insert into public.work_parties (work_order_id, organization_id, starts_at, ends_at, meeting_point, hazard_briefing)
  values (work_order_id, linked_org_id, '2026-11-29T17:00:00Z', '2026-11-29T18:00:00Z',
          'Synthetic trailhead', 'Synthetic briefing');
end;
$fixture$;

select id, name from public.organizations
where name like 'A QA590 ' || :'fixture_token' || ' %'
  and name not like 'A QA590 ' || :'fixture_token' || ' Page %'
order by name;

select count(*) as paging_organization_count from public.organizations
where name like 'A QA590 ' || :'fixture_token' || ' Page %';

select id, namesite, organization_id, archived_at is not null as archived
from public.sites_pa
where namesite like 'A QA590 ' || :'fixture_token' || ' %'
order by namesite;

commit;
