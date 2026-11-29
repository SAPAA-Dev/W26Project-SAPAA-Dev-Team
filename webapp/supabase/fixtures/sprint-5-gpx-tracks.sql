-- Sprint 5 QA fixtures for the GPX cases of #584. Local disposable stack only.
-- Run from the repository root, inside the local database container `supabase_db_webapp` through
-- the Unix socket, after scripts/e2e_seed.js. Never run it against a hosted database:
--   docker exec -i supabase_db_webapp psql -X -U postgres -v ON_ERROR_STOP=1 \
--     < webapp/supabase/fixtures/sprint-5-gpx-tracks.sql
-- A repeat run deletes the earlier QA584 rows first. Track files are staged separately in the
-- local gpx-tracks bucket under the E2E steward's own folder.
\set ON_ERROR_STOP on
begin;

do $fixture$
declare
  steward_id uuid;
  track_site bigint;
begin
  if inet_client_addr() is not null then
    raise exception 'Use the Unix socket in the disposable local QA container.';
  end if;
  select id into steward_id from auth.users where email = 'e2e-steward@example.com';
  if steward_id is null then
    raise exception 'Run scripts/e2e_seed.js on the local stack before this fixture.';
  end if;

  delete from public.gpx_tracks where site_id in (select id from public.sites_pa where namesite like 'QA584 %');
  delete from public.form_responses where site_id in (select id from public.sites_pa where namesite like 'QA584 %');
  delete from public.sites_pa where namesite like 'QA584 %';

  insert into public.sites_pa (namesite, is_active) values ('QA584 Track Site', true) returning id into track_site;
  insert into public.form_responses (site_id, user_id, inspection_no, inspection_date, created_at, is_active) values
    (track_site, steward_id, 'QA584-VISIT', '2026-11-21', '2026-11-21 12:00+00', true);
  -- A legacy track with no visit link, as before migration 20261120190000.
  insert into public.gpx_tracks (site_id, user_id, storage_path, original_file_name, track_point_count)
  values (track_site, steward_id, steward_id || '/qa584/legacy.gpx', 'legacy.gpx', 2);
end
$fixture$;

commit;

select 'site', id, namesite from public.sites_pa where namesite like 'QA584 %';
select 'visit', id, inspection_no from public.form_responses where inspection_no = 'QA584-VISIT';
select 'track', id, original_file_name, form_response_id from public.gpx_tracks where storage_path like '%/qa584/legacy.gpx';
