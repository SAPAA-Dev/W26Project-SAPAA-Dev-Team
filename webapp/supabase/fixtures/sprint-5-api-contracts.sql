-- Sprint 5 QA fixtures for the API contract cases of #575. Local disposable stack only.
-- Run from the repository root, inside the local database container `supabase_db_webapp` through
-- the Unix socket, after scripts/e2e_seed.js. Never run it against a hosted database:
--   docker exec -i supabase_db_webapp psql -X -U postgres -v ON_ERROR_STOP=1 \
--     < webapp/supabase/fixtures/sprint-5-api-contracts.sql
-- A repeat run deletes the earlier QA575 rows first.
\set ON_ERROR_STOP on
begin;

do $fixture$
declare
  steward_id uuid;
  site_a bigint;
  site_b bigint;
  gate_a bigint;
begin
  if inet_client_addr() is not null then
    raise exception 'Use the Unix socket in the disposable local QA container.';
  end if;
  select id into steward_id from auth.users where email = 'e2e-steward@example.com';
  if steward_id is null then
    raise exception 'Run scripts/e2e_seed.js on the local stack before this fixture.';
  end if;

  delete from public.form_responses where site_id in (select id from public.sites_pa where namesite like 'QA575 %');
  delete from public.site_assets where site_id in (select id from public.sites_pa where namesite like 'QA575 %');
  delete from public.sites_pa where namesite like 'QA575 %';

  insert into public.sites_pa (namesite, is_active) values ('QA575 Site A', true) returning id into site_a;
  insert into public.sites_pa (namesite, is_active) values ('QA575 Site B', true) returning id into site_b;

  insert into public.form_responses (site_id, user_id, inspection_no, inspection_date, created_at, is_active, archived_at) values
    (site_a, steward_id, 'QA575-A-NEW', '2026-11-20', '2026-11-20 12:00+00', true, null),
    (site_a, steward_id, 'QA575-A-OLD', '2026-11-10', '2026-11-10 12:00+00', true, null),
    (site_a, steward_id, 'QA575-A-INACTIVE', '2026-11-15', '2026-11-15 12:00+00', false, null),
    (site_a, steward_id, 'QA575-A-ARCHIVED', '2026-11-16', '2026-11-16 12:00+00', true, now()),
    (site_a, steward_id, 'QA575-A-TO-ARCHIVE', '2026-11-17', '2026-11-17 12:00+00', true, null),
    (site_b, steward_id, 'QA575-B-VISIT', '2026-11-18', '2026-11-18 12:00+00', true, null);

  insert into public.site_assets (site_id, kind, name, ownership, notes)
  values (site_a, 'gate', 'QA575 A gate', 'owned', 'QA note A') returning id into gate_a;
  insert into public.site_assets (site_id, parent_asset_id, kind, name, ownership, notes)
  values (site_a, gate_a, 'sign', 'QA575 A sign', 'owned', 'QA note sign');
  insert into public.site_assets (site_id, kind, name, ownership, notes)
  values (site_b, 'gate', 'QA575 B gate', 'owned', 'QA note B');
end
$fixture$;

commit;

select 'site', id, namesite from public.sites_pa where namesite like 'QA575 %' order by id;
select 'visit', id, site_id, inspection_no, is_active, archived_at is not null
from public.form_responses where inspection_no like 'QA575-%' order by id;
select 'asset', id, site_id, parent_asset_id, name from public.site_assets where name like 'QA575 %' order by id;
