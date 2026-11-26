-- Run this file only through webapp/scripts/verify_sprint_5_migrations.sh.
-- It inserts fixture rows, renames tables and commits, so it needs the disposable project.

begin;

create function pg_temp.require_result(passed boolean, test_name text)
returns void language plpgsql as $$
begin
  if passed is distinct from true then
    raise exception '% failed', test_name;
  end if;
  raise notice '% passed', test_name;
end;
$$;

create function pg_temp.expect_failure(statement text, expected_state text)
returns void language plpgsql as $$
begin
  execute statement;
  raise exception 'Expected SQLSTATE %', expected_state;
exception when others then
  if sqlstate <> expected_state then raise; end if;
end;
$$;

insert into auth.users (id, email, raw_app_meta_data)
values ('57300000-0000-4000-8000-000000000001', 'migration-check@example.test',
        '{"role":"admin","authenticated":true}');

insert into public.sites_pa (namesite, archived_at)
values ('QA migration delete site', now()) returning id as delete_site \gset
insert into public.sites_pa (namesite)
values ('QA migration other site') returning id as other_site \gset

insert into public.work_orders (site_id, title)
values (:delete_site, 'QA migration work order') returning id as work_order \gset
insert into public.work_parties (work_order_id, organization_id, starts_at, ends_at, starts_on, meeting_point, hazard_briefing)
select :work_order, id, '2026-12-01 10:00:00+00', '2026-12-01 12:00:00+00',
       '2026-12-01', 'QA gate', 'QA briefing'
from public.organizations where name = 'QA migration retained organization'
returning id as work_party, organization_id as organization \gset
insert into public.work_party_roles (work_party_id, role, spots)
values (:work_party, 'general_labourer', 2) returning id as work_role \gset
insert into public.certification_types (organization_id, name)
values (:organization, 'QA migration certificate') returning id as certificate \gset
insert into public.work_party_role_certificates (work_party_role_id, certification_type_id)
values (:work_role, :certificate);
insert into public.work_party_role_signups (work_party_role_id, user_id)
values (:work_role, '57300000-0000-4000-8000-000000000001');
insert into public.work_order_time_entries (work_order_id, user_id, clocked_out_at)
values (:work_order, '57300000-0000-4000-8000-000000000001', now());
insert into public.work_order_assignments (work_order_id, person_id, photo_path)
select :work_order, person_id, 'qa-migrations/private.jpg'
from public.person_logins where auth_user_id = '57300000-0000-4000-8000-000000000001';
insert into public.site_stewards (site_id, steward_id)
select :delete_site, person_id
from public.person_logins where auth_user_id = '57300000-0000-4000-8000-000000000001';
insert into public.site_page_fields (site_id, field_key)
values (:delete_site, 'QA migration field');
insert into public.site_assets (site_id, kind, name)
values (:delete_site, 'gate', 'QA migration gate');
insert into public.site_conditions (site_id, category, latitude, longitude, photo_path)
values (:delete_site, 'other', 53, -113, 'qa-migrations/private.jpg'),
       (:delete_site, 'other', 53, -113, 'qa-migrations/shared.jpg'),
       (:other_site, 'other', 53, -113, 'qa-migrations/shared.jpg');
insert into public.form_responses (site_id) values (:delete_site) returning id as report \gset
insert into public.form_sections (title)
values ('QA migration section') returning id as section \gset
insert into public.questions (section_id, "question key", form_question)
values (:section, 'qa-migration-question', 'QA migration question') returning id as question \gset
insert into public.answers (response_id, question_id) values (:report, :question);
insert into public.attachments (site_id, response_id, storage_key)
values (:delete_site, :report, 'qa-migrations/report.jpg');
insert into public.homepage_image_uploads (site_id, storage_key)
values (:delete_site, 'qa-migrations/homepage.jpg');
set local role service_role;
insert into public.gpx_tracks (site_id, user_id, storage_path, original_file_name, track_point_count, form_response_id)
values (:delete_site, '57300000-0000-4000-8000-000000000001',
        '57300000-0000-4000-8000-000000000001/probe/fixture.gpx', 'fixture.gpx', 2, :report)
returning id as track \gset
reset role;

select pg_temp.require_result(
  public.get_site_delete_impact(:delete_site) - array['siteId', 'siteName'] =
  '{
    "siteStewardCount":1,"gpxTrackCount":1,"sitePageFieldCount":1,"siteAssetCount":1,
    "workOrderCount":1,"siteConditionCount":2,"workOrderTimeEntryCount":1,
    "workOrderAssignmentCount":1,"workPartyCount":1,"workPartyRoleCount":1,
    "workPartyRoleCertificateCount":1,"workPartyRoleSignupCount":1,
    "conditionPhotoCount":1,"inspectionCount":1,"answerCount":1,
    "attachmentCount":1,"homepageImageCount":1
  }'::jsonb,
  'US 2.0.4 AT2 (S5-DEL-03): 17 checked impact counts; one distinct unshared photo'
);

select public.get_site_delete_impact(:delete_site) as before_delete_impact,
  (select to_jsonb(site) from public.sites_pa site where id = :delete_site) as before_delete_site,
  (select jsonb_agg(to_jsonb(job) order by job.photo_path)
   from public.site_photo_cleanup job) as before_delete_queue
\gset

savepoint failed_delete;
create function pg_temp.reject_cleanup() returns trigger language plpgsql as $$
begin raise check_violation using message = 'QA cleanup insert refused'; end;
$$;
create trigger qa_reject_cleanup before insert on public.site_photo_cleanup
  for each row execute function pg_temp.reject_cleanup();
select pg_temp.expect_failure(format('select public.permanently_delete_site(%s)', :delete_site), '23514');
select pg_temp.require_result(
  (select to_jsonb(site) from public.sites_pa site where id = :delete_site) = :'before_delete_site'::jsonb
    and public.get_site_delete_impact(:delete_site) = :'before_delete_impact'::jsonb
    and (select jsonb_agg(to_jsonb(job) order by job.photo_path)
         from public.site_photo_cleanup job) = :'before_delete_queue'::jsonb,
  'US 2.0.4 AT4 (S5-DEL-14): site row, complete impact and queue contents unchanged after failed insert'
);
rollback to failed_delete;

savepoint optional_tables;
alter table public.site_assets rename to qa_site_assets;
alter table public.site_conditions rename to qa_site_conditions;
alter table public.work_orders rename to qa_work_orders;
alter table public.work_order_time_entries rename to qa_work_order_time_entries;
alter table public.work_order_assignments rename to qa_work_order_assignments;
alter table public.work_parties rename to qa_work_parties;
alter table public.work_party_roles rename to qa_work_party_roles;
alter table public.work_party_role_certificates rename to qa_work_party_role_certificates;
alter table public.work_party_role_signups rename to qa_work_party_role_signups;
select pg_temp.require_result(
  public.get_site_delete_impact(:delete_site) @>
  '{"siteAssetCount":0,"workOrderCount":0,"siteConditionCount":0,"workOrderTimeEntryCount":0,
    "workOrderAssignmentCount":0,"workPartyCount":0,"workPartyRoleCount":0,
    "workPartyRoleCertificateCount":0,"workPartyRoleSignupCount":0,"conditionPhotoCount":0}'::jsonb,
  'US 2.0.4 AT2 (S5-DEL-18): database fallback returns ten zero counts'
);
rollback to optional_tables;

set local role authenticated;
select pg_temp.expect_failure('select * from public.site_photo_cleanup', '42501');
select pg_temp.expect_failure(
  $$insert into public.site_photo_cleanup (photo_path) values ('qa-migrations/refused.jpg')$$,
  '42501'
);
set local request.jwt.claims = '{"sub":"57300000-0000-4000-8000-000000000001","role":"authenticated","app_metadata":{"role":"admin","authenticated":true}}';
select pg_temp.expect_failure(format($query$
  insert into public.gpx_tracks (site_id, user_id, storage_path, original_file_name, track_point_count)
  values (%s, '57300000-0000-4000-8000-000000000001',
          '57300000-0000-4000-8000-000000000001/probe/refused.gpx', 'refused.gpx', 2)
$query$, :delete_site), '42501');
reset role;

select pg_temp.require_result(
  has_table_privilege('service_role', 'public.site_photo_cleanup', 'SELECT')
    and has_table_privilege('service_role', 'public.site_photo_cleanup', 'INSERT')
    and has_table_privilege('service_role', 'public.site_photo_cleanup', 'UPDATE')
    and not has_table_privilege('authenticated', 'public.site_photo_cleanup', 'SELECT,INSERT,UPDATE,DELETE')
    and not has_table_privilege('anon', 'public.site_photo_cleanup', 'SELECT,INSERT,UPDATE,DELETE')
    and (select relrowsecurity from pg_class where oid = 'public.site_photo_cleanup'::regclass),
  'US 2.0.4 AT2 (S5-DEL-24): only the service role can read or write the queue, and RLS is enabled'
);

set local role service_role;
select pg_temp.require_result(
  (select count(*) from public.site_photo_cleanup where completed_at is null) = 1,
  'US 2.0.4 AT2 (S5-DEL-24): authenticated reads and writes refused; service read succeeds'
);

savepoint service_cleanup_write;
insert into public.site_photo_cleanup (photo_path) values ('qa-migrations/service-write.jpg');
update public.site_photo_cleanup set completed_at = now()
where photo_path = 'qa-migrations/service-write.jpg';
select pg_temp.require_result(
  (select completed_at is not null from public.site_photo_cleanup
    where photo_path = 'qa-migrations/service-write.jpg'),
  'US 2.0.4 AT2 (S5-DEL-24): service role inserts and completes a cleanup job'
);
rollback to service_cleanup_write;
reset role;

select pg_temp.require_result(
  to_regclass('public.gpx_tracks_form_response_id_idx') is not null
  and exists (select from pg_constraint
    where conrelid = 'public.gpx_tracks'::regclass
      and confrelid = 'public.form_responses'::regclass and confdeltype = 'n')
  and not exists (select from pg_policies where schemaname = 'public'
    and tablename = 'gpx_tracks' and cmd = 'INSERT')
  and (select form_response_id from public.gpx_tracks where id = :track) = :report,
  'US 2.0.9 AT2 (S5-GPX-26): service insert succeeds and browser insert is refused'
);
savepoint gpx_fk;
delete from public.form_responses where id = :report;
select pg_temp.require_result(
  exists (select from public.gpx_tracks where id = :track and form_response_id is null),
  'US 2.0.9 AT2 (S5-GPX-26): track survives visit deletion'
);
rollback to gpx_fk;

select pg_temp.require_result(
  bool_and(has_function_privilege('service_role', signature, 'EXECUTE')
    and not has_function_privilege('anon', signature, 'EXECUTE')
    and not has_function_privilege('authenticated', signature, 'EXECUTE')),
  'Service-only grants: all seven new or replaced RPCs refuse anon and authenticated'
)
from (values
  ('public.remove_unlinked_organization(bigint,uuid)'),
  ('public.rename_organization(bigint,text,uuid)'),
  ('public.get_site_delete_impact(bigint)'),
  ('public.get_site_delete_photo_paths(bigint)'),
  ('public.permanently_delete_site(bigint)'),
  ('public.update_site_asset(bigint,bigint,jsonb)'),
  ('public.archive_site_inspection_report(bigint,text,uuid)')
) functions(signature);

savepoint failed_archive;
create function pg_temp.reject_archive_note() returns trigger language plpgsql as $$
begin raise check_violation using message = 'QA archive note refused'; end;
$$;
create trigger qa_reject_archive_note before insert on public.report_archive_notes
  for each row execute function pg_temp.reject_archive_note();
set local role service_role;
select pg_temp.expect_failure(format($query$
  select public.archive_site_inspection_report(%s, 'QA note', '57300000-0000-4000-8000-000000000001')
$query$, :report), '23514');
reset role;
select pg_temp.require_result(
  (select archived_at is null from public.form_responses where id = :report)
    and not exists (select from public.report_archive_notes where response_id = :report),
  'F019a AT3 (S5-ARC-11): archive and note rolled back together'
);
rollback to failed_archive;

select pg_temp.require_result(
  has_table_privilege('service_role', 'public.report_archive_notes', 'SELECT')
    and has_table_privilege('service_role', 'public.report_archive_notes', 'INSERT')
    and not has_table_privilege('authenticated', 'public.report_archive_notes', 'SELECT,INSERT,UPDATE,DELETE')
    and not has_table_privilege('anon', 'public.report_archive_notes', 'SELECT,INSERT,UPDATE,DELETE')
    and (select relrowsecurity from pg_class where oid = 'public.report_archive_notes'::regclass),
  'F019a AT4 (S5-ARC-23): only the service role can read or write archive notes, and RLS is enabled'
);

set local role service_role;
select public.archive_site_inspection_report(:report, 'QA note', '57300000-0000-4000-8000-000000000001') is not null;
select pg_temp.require_result(
  exists (select from public.report_archive_notes note
    join public.form_responses response on response.id = note.response_id
    where note.response_id = :report and note.archived_at = response.archived_at
      and note.reason = 'QA note' and note.author_name <> ''
      and note.author_id = '57300000-0000-4000-8000-000000000001'),
  'F019a AT2 (S5-ARC-11, S5-ARC-23): saved note fields verified'
);
commit;
