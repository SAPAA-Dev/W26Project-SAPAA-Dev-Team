\set ON_ERROR_STOP on
begin;

set local qa.site_delete_run to :'fixture_token';
set local qa.site_delete_variant to :'fixture_variant';

do $fixture$
declare
  fixture_token text := current_setting('qa.site_delete_run');
  fixture_variant text := current_setting('qa.site_delete_variant');
  name_prefix text := 'QA583 ' || fixture_token || ' ';
  actor_id uuid;
  person bigint;
  boundary bigint;
  target_site bigint;
  retained_site bigint;
  organization bigint;
  site_order bigint;
  party bigint;
  party_role bigint;
  certificate bigint;
  report bigint;
  section bigint;
  question bigint;
  photo_prefix text;
begin
  if inet_client_addr() is not null or fixture_token !~ '^[a-f0-9]{8}$' then
    raise exception 'Use the Unix socket in the disposable QA container and eight hexadecimal characters.';
  end if;
  select users.id, links.person_id into actor_id, person
  from auth.users users join public.person_logins links on links.auth_user_id = users.id
  where email = 'qa583-' || fixture_token || '-admin@example.test'
    and raw_app_meta_data @> '{"role":"admin","authenticated":true}';
  if actor_id is null or person is null then
    raise exception 'Create the approved synthetic QA583 Admin before seeding.';
  end if;
  photo_prefix := actor_id || '/qa583-' || fixture_token || '-';

  if fixture_variant = 'batch' then
    insert into public.site_photo_cleanup (photo_path, created_at)
    select photo_prefix || 'batch-' || item || '.png', now() + item * interval '1 millisecond'
    from generate_series(1, 101) as item;
    return;
  end if;
  if fixture_variant = 'stale' then
    if not exists (select from public.site_conditions where photo_path = photo_prefix || 'shared.png') then
      raise exception 'Seed the ledger before adding a stale job for the shared object.';
    end if;
    insert into public.site_photo_cleanup (photo_path) values (photo_prefix || 'shared.png');
    return;
  end if;
  if fixture_variant = 'reuse' then
    insert into public.site_photo_cleanup (photo_path, completed_at)
    values
      (actor_id || '/' || fixture_token || '-d583-4000-8000-000000000001.png', null),
      (actor_id || '/' || fixture_token || '-d583-4000-8000-000000000002.png', now());
    return;
  end if;
  if fixture_variant <> 'ledger' then
    raise exception 'Use ledger, batch, reuse, or stale.';
  end if;

  insert into public.protected_areas (name, folder, fid, area_type, geometry)
  values (name_prefix || 'Boundary', name_prefix || 'Folder', 1, 'Natural Area',
    '{"type":"MultiPolygon","coordinates":[[[[-113.24,53.67],[-113.23,53.67],[-113.23,53.68],[-113.24,53.68],[-113.24,53.67]]]]}')
  returning id into boundary;
  insert into public.sites_pa (namesite, is_active, archived_at, protected_area_id)
  values (name_prefix || 'Delete me', true, now(), boundary) returning id into target_site;
  insert into public.sites_pa (namesite, is_active)
  values (name_prefix || 'Keep me', true) returning id into retained_site;
  insert into public.work_orders (site_id, title)
  values (target_site, name_prefix || 'Order') returning id into site_order;
  insert into public.organizations (name)
  values (name_prefix || 'Organization') returning id into organization;
  insert into public.work_parties (work_order_id, organization_id, starts_at, ends_at,
    starts_on, meeting_point, hazard_briefing)
  values (site_order, organization, '2026-12-01 10:00:00+00', '2026-12-01 12:00:00+00',
    '2026-12-01', 'QA gate', 'QA briefing') returning id into party;
  insert into public.work_party_roles (work_party_id, role, spots)
  values (party, 'general_labourer', 2) returning id into party_role;
  insert into public.certification_types (organization_id, name)
  values (organization, name_prefix || 'Certificate') returning id into certificate;
  insert into public.work_party_role_certificates (work_party_role_id, certification_type_id)
  values (party_role, certificate);
  insert into public.work_party_role_signups (work_party_role_id, user_id)
  values (party_role, actor_id);
  insert into public.work_order_time_entries (work_order_id, user_id, clocked_out_at)
  values (site_order, actor_id, now());
  insert into public.work_order_assignments (work_order_id, person_id, photo_path)
  values (site_order, person, photo_prefix || 'private.png');
  insert into public.site_stewards (site_id, steward_id) values (target_site, person);
  insert into public.site_page_fields (site_id, field_key) values (target_site, name_prefix || 'Field');
  insert into public.site_assets (site_id, kind, name) values (target_site, 'gate', name_prefix || 'Gate');
  insert into public.site_conditions (site_id, category, latitude, longitude, photo_path)
  values (target_site, 'other', 53, -113, photo_prefix || 'private.png'),
         (target_site, 'other', 53, -113, photo_prefix || 'shared.png'),
         (retained_site, 'other', 53, -113, photo_prefix || 'shared.png');
  insert into public.form_responses (site_id, is_active, user_id)
  values (target_site, true, actor_id) returning id into report;
  insert into public.form_sections (title) values (name_prefix || 'Section') returning id into section;
  insert into public.questions (section_id, "question key", form_question)
  values (section, 'qa583-' || fixture_token, 'QA question') returning id into question;
  insert into public.answers (response_id, question_id) values (report, question);
  insert into public.attachments (site_id, response_id, storage_key)
  values (target_site, report, photo_prefix || 'report.png');
  insert into public.homepage_image_uploads (site_id, storage_key)
  values (target_site, photo_prefix || 'homepage.png');
  insert into public.gpx_tracks (site_id, user_id, storage_path, original_file_name, track_point_count)
  values (target_site, actor_id, photo_prefix || 'track.gpx', 'qa583-track.gpx', 2);
end;
$fixture$;

select id, namesite, archived_at is not null as archived from public.sites_pa
where namesite in ('QA583 ' || :'fixture_token' || ' Delete me', 'QA583 ' || :'fixture_token' || ' Keep me')
order by namesite;

commit;
