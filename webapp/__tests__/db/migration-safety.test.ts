/**
 * @jest-environment node
 */
// PR #321 review: checks for the seed guard, the duplicate protected area pre-check, the
// priority score constraint and the site delete impact keys.
// Runs on a REAL local Supabase, not mocks. Skipped unless SUPABASE_LOCAL_URL is set.
// Run with `npm run test:db -- --runInBand` after `supabase start`. It needs `psql` on the PATH.
// Every script runs inside begin ... rollback, and each test applies the migration or seed it
// checks first, so the local database is left unchanged and the result does not depend on
// which migrations the local database already has.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const localUrl = process.env.SUPABASE_LOCAL_URL;
const describeDb = localUrl ? describe : describe.skip;
const dbUrl = process.env.SUPABASE_LOCAL_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const supabaseDir = path.join(__dirname, '../../supabase');
const migration = (name: string) => `\\i '${path.join(supabaseDir, 'migrations', name)}'`;
const seedFile = `\\i '${path.join(supabaseDir, 'seed.sql')}'`;

function runSql(script: string) {
  const result = spawnSync('psql', [dbUrl, '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'], {
    input: `begin;\n${script}\nrollback;\n`,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return { ok: result.status === 0, out: result.stdout, err: result.stderr };
}

const probeSite = "insert into public.sites_pa (namesite) values ('Migration safety probe');";
const probeSiteId = "(select id from public.sites_pa where namesite = 'Migration safety probe')";

describeDb('access-request status privacy (US 5.0.9)', () => {
  const applicantId = '10101010-1010-4010-8010-101010101010';
  const otherId = '20202020-2020-4020-8020-202020202020';
  const newApplicantId = '30303030-3030-4030-8030-303030303030';
  const privacyMigration = migration('20261107010000_limit_access_request_reads.sql');
  const setup = `
    ${migration('20261106000000_create_access_requests.sql')}
    ${migration('20261106030000_bind_access_request_email.sql')}
    ${privacyMigration}
    insert into auth.users (id, email) values
      ('${applicantId}', 'status-privacy-one@example.test'),
      ('${otherId}', 'status-privacy-two@example.test'),
      ('${newApplicantId}', 'status-privacy-new@example.test');
    insert into public.access_requests (user_id, full_name, email, reason, terms_version, status, decided_by, decided_at)
    select users.id, 'Status privacy probe', users.email, 'Status privacy probe', terms.version,
      case when users.id = '${applicantId}' then 'rejected' else 'pending' end,
      '${otherId}', now()
    from auth.users users cross join (select version from public.access_terms order by version limit 1) terms
    where users.id in ('${applicantId}', '${otherId}');`;
  const asApplicant = `
    ${setup}
    set local role authenticated;
    set local request.jwt.claims = '{"sub":"${applicantId}","role":"authenticated"}';`;

  it('returns only the caller’s status, including for an unfiltered read (5.0.9 AT4)', () => {
    const { ok, out, err } = runSql(`${asApplicant}
      select status from public.access_requests order by user_id;`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim()).toBe('rejected');
  });

  it('returns no rows when the caller asks for another applicant (5.0.9 AT4 failure)', () => {
    const { ok, out, err } = runSql(`${asApplicant}
      select status from public.access_requests where user_id = '${otherId}';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim()).toBe('');
  });

  it.each(['decided_by', 'decided_at', '*'])(
    'refuses to expose %s to the applicant (5.0.9 AT5 failure)',
    (column) => {
      const { ok, err } = runSql(`${asApplicant}
        select ${column} from public.access_requests where user_id = '${applicantId}';`);
      expect(ok).toBe(false);
      expect(err).toContain('permission denied for table access_requests');
    },
  );

  it('keeps the review fields available to the service role (5.0.9 AT5)', () => {
    const { ok, out, err } = runSql(`${setup}
      set local role service_role;
      select decided_by from public.access_requests where user_id = '${applicantId}';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim()).toBe(otherId);
  });

  it('lets a new applicant submit and read the pending response (5.0.9 AT1)', () => {
    const { ok, out, err } = runSql(`${setup}
      set local role authenticated;
      set local request.jwt.claims = '{"sub":"${newApplicantId}","role":"authenticated","email":"status-privacy-new@example.test"}';
      insert into public.access_requests (user_id, full_name, email, reason, terms_version)
      select '${newApplicantId}', 'New applicant', 'status-privacy-new@example.test', 'Status privacy probe', version
      from public.access_terms where is_active
      returning status, id is not null, created_at is not null;`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim()).toBe('pending|t|t');
  });

  it('refuses status reads without a signed-in role (5.0.9 AT6 failure)', () => {
    const { ok, err } = runSql(`${setup}
      set local role anon;
      select status from public.access_requests;`);
    expect(ok).toBe(false);
    expect(err).toContain('permission denied for table access_requests');
  });
});

describeDb('seed.sql guard', () => {
  const foreignRows: Array<[string, string]> = [
    ['sites_pa', probeSite],
    [
      'form_responses',
      "insert into public.form_responses (site_id, inspection_no, inspection_date, is_active) values (null, 'GUARD-001', current_date, true);",
    ],
    [
      'question_keys',
      "insert into public.question_keys (category, \"question key\", comment, definition) values ('9', 'Guard_Probe', true, 'probe');",
    ],
    [
      'form_sections',
      "insert into public.form_sections (title, description, header) values ('Guard probe', 'probe', 'probe');",
    ],
  ];

  it.each(foreignRows)('skips the whole seed when %s holds rows it did not write', (table, insert) => {
    const { ok, err } = runSql(`${insert}\n${seedFile}`);
    expect(ok).toBe(true);
    expect(err).toContain('Skipping seed');
    expect(err).toContain(table);
  });
});

describeDb('protected area link constraint', () => {
  it('stops with a readable error when two sites share a protected area', () => {
    const { ok, err } = runSql(`
      alter table public.sites_pa drop constraint if exists sites_pa_protected_area_id_key;
      with area as (
        insert into public.protected_areas (name, area_type, geometry, folder, fid)
        values ('Migration safety probe', 'probe',
          '{"type":"MultiPolygon","coordinates":[[[[0,0],[1,0],[1,1],[0,0]]]]}'::jsonb, 'probe', -1)
        returning id
      )
      insert into public.sites_pa (namesite, protected_area_id)
      select 'Migration safety probe A', id from area
      union all
      select 'Migration safety probe B', id from area;
      ${migration('20261009120100_sites_pa_protected_area_id_unique.sql')}
    `);
    expect(ok).toBe(false);
    expect(err).toContain('Two or more sites link to protected area');
  });
});

describeDb('site priority scores constraint', () => {
  const apply = `${probeSite}\n${migration('20261024000000_add_site_priority_scores.sql')}`;

  it('rejects a partly scored row', () => {
    const { ok, err } = runSql(`${apply}
      update public.sites_pa set priority_abuses = 3, priority_saved_at = now() where id = ${probeSiteId};`);
    expect(ok).toBe(false);
    expect(err).toContain('sites_pa_priority_scores_valid');
  });

  it('rejects a score outside 0 to 5', () => {
    const { ok, err } = runSql(`${apply}
      update public.sites_pa set priority_abuses = 6, priority_biological = 1, priority_time = 1,
        priority_saved_at = now() where id = ${probeSiteId};`);
    expect(ok).toBe(false);
    expect(err).toContain('sites_pa_priority_scores_valid');
  });

  it('accepts a site with no scores and a site with all three', () => {
    const { ok, err } = runSql(`${apply}
      update public.sites_pa set priority_abuses = 3, priority_biological = 0, priority_time = 5,
        priority_saved_at = now() where id = ${probeSiteId};
      update public.sites_pa set priority_abuses = null, priority_biological = null, priority_time = null,
        priority_saved_at = null where id = ${probeSiteId};`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
  });

  it('can run twice', () => {
    const { ok, err } = runSql(`${apply}\n${migration('20261024000000_add_site_priority_scores.sql')}`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
  });
});

describeDb('site activity points', () => {
  const activityPointsMigration = '20261107000000_add_site_activity_points.sql';
  const apply = `${probeSite}\n${migration(activityPointsMigration)}`;

  it('defaults a site to 5 SIR points (1.0.5 AT1)', () => {
    const { ok, out, err } = runSql(`${apply}
      select sir_points from public.sites_pa where id = ${probeSiteId};`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim()).toBe('5');
  });

  it('rejects a negative SIR value (1.0.5 AT1 failure)', () => {
    const { ok, err } = runSql(`${apply}
      update public.sites_pa set sir_points = -1 where id = ${probeSiteId};`);
    expect(ok).toBe(false);
    expect(err).toContain('sites_pa_activity_points_valid');
  });

  it('accepts a zero SIR point value (1.0.5 AT1)', () => {
    const { ok, err } = runSql(`${apply}
      update public.sites_pa set sir_points = 0 where id = ${probeSiteId};`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
  });

  it('can run twice', () => {
    const { ok, err } = runSql(`${apply}\n${migration(activityPointsMigration)}`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
  });
});

describeDb('site delete impact', () => {
  const impactMigration = migration('20261111010000_count_poc_site_delete_impact.sql');
  const probeUser = '41800000-0000-4000-8000-000000000001';
  const setup = `
    ${impactMigration}
    insert into public.sites_pa (namesite, archived_at)
    values ('Migration safety probe', now()), ('Other site delete probe', now());
    insert into auth.users (id, email) values ('${probeUser}', 'site-delete-probe@example.test');
    insert into public.form_sections (title) values ('Site delete probe');
    insert into public.questions (section_id, "question key", form_question)
    select id, 'SITE_DELETE_PROBE', 'Site delete probe'
    from public.form_sections where title = 'Site delete probe';
    insert into public.form_responses (site_id, inspection_no)
    values (${probeSiteId}, 'SITE-DELETE-PROBE');
    insert into public.answers (response_id, question_id)
    select responses.id, questions.id from public.form_responses responses
    cross join public.questions questions
    where responses.inspection_no = 'SITE-DELETE-PROBE' and questions."question key" = 'SITE_DELETE_PROBE';
    insert into public.attachments (site_id, response_id, storage_key)
    select site_id, id, 'site-delete-probe/attachment' from public.form_responses
    where inspection_no = 'SITE-DELETE-PROBE';
    insert into public.homepage_image_uploads (site_id, storage_key)
    values (${probeSiteId}, 'site-delete-probe/homepage');
    insert into public.site_stewards (site_id, steward_id)
    select ${probeSiteId}, id from public.people where auth_user_id = '${probeUser}';
    insert into public.gpx_tracks (site_id, user_id, storage_path, original_file_name, track_point_count)
    values (${probeSiteId}, '${probeUser}', 'site-delete-probe/track.gpx', 'track.gpx', 2);
    insert into public.site_page_fields (site_id, field_key) values (${probeSiteId}, 'inaturalist');
    insert into public.site_assets (site_id, kind, name)
    select id, 'gate', 'Site delete probe gate' from public.sites_pa
    where namesite in ('Migration safety probe', 'Other site delete probe');
    insert into public.site_assets (site_id, parent_asset_id, kind)
    select site_id, id, 'sign' from public.site_assets where name = 'Site delete probe gate';
    insert into public.work_orders (site_id, title)
    select id, 'Site delete probe order' from public.sites_pa
    where namesite in ('Migration safety probe', 'Other site delete probe');
    insert into public.site_conditions (site_id, work_order_id, category, latitude, longitude)
    select site_id, id, 'other', 53, -113 from public.work_orders where title = 'Site delete probe order';
    insert into public.work_order_time_entries (work_order_id, user_id)
    select id, '${probeUser}' from public.work_orders where title = 'Site delete probe order';`;
  const counts = {
    siteName: 'Migration safety probe',
    inspectionCount: 1,
    answerCount: 1,
    attachmentCount: 1,
    homepageImageCount: 1,
    siteStewardCount: 1,
    gpxTrackCount: 1,
    sitePageFieldCount: 1,
    siteAssetCount: 2,
    workOrderCount: 1,
    siteConditionCount: 1,
    workOrderTimeEntryCount: 1,
  };

  it('returns zero for optional tables that are absent (2.0.4 AT2)', () => {
    const { ok, err, out } = runSql(`${probeSite}
      alter table if exists public.site_assets rename to site_assets_test_hidden;
      alter table if exists public.work_orders rename to work_orders_test_hidden;
      alter table if exists public.site_conditions rename to site_conditions_test_hidden;
      alter table if exists public.work_order_time_entries rename to work_order_time_entries_test_hidden;
      ${impactMigration}
      set local role service_role;
      select public.get_site_delete_impact(${probeSiteId});`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(JSON.parse(out.trim())).toMatchObject({
      siteName: 'Migration safety probe',
      gpxTrackCount: 0,
      sitePageFieldCount: 0,
      siteAssetCount: 0,
      workOrderCount: 0,
      siteConditionCount: 0,
      workOrderTimeEntryCount: 0,
    });
  });

  it('counts affected records for only the selected site (2.0.4 AT2)', () => {
    const { ok, err, out } = runSql(`${setup}
      set local role service_role;
      select public.get_site_delete_impact(${probeSiteId});`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(JSON.parse(out.trim())).toMatchObject(counts);
  });

  it('keeps the impact private from direct browser calls (2.0.4 AT2 failure)', () => {
    const { ok, err } = runSql(`${impactMigration}
      set local role authenticated;
      select public.get_site_delete_impact(1);`);
    expect(ok).toBe(false);
    expect(err).toContain('permission denied for function get_site_delete_impact');
  });

  it('deletes the counted dependents and preserves the inspection records (2.0.4 AT3)', () => {
    const { ok, err, out } = runSql(`${setup}
      set local role service_role;
      -- Save row IDs to detect records that survive with a cleared foreign key.
      select sites.id as target_site_id,
        array(select id from public.site_assets where site_id = sites.id) as target_asset_ids,
        array(select id from public.work_orders where site_id = sites.id) as target_order_ids,
        array(select id from public.site_conditions where site_id = sites.id) as target_condition_ids,
        array(
          select entries.id from public.work_order_time_entries entries
          join public.work_orders orders on orders.id = entries.work_order_id
          where orders.site_id = sites.id
        ) as target_time_entry_ids
      from public.sites_pa sites where sites.id = ${probeSiteId}
      \\gset
      select public.permanently_delete_site(:'target_site_id'::bigint);
      select jsonb_build_object(
        'siteRemoved', not exists (select 1 from public.sites_pa where namesite = 'Migration safety probe'),
        'reportKept', exists (select 1 from public.form_responses where inspection_no = 'SITE-DELETE-PROBE' and site_id is null),
        'answerAndAttachmentKept', exists (
          select 1 from public.form_responses responses
          join public.answers answers on answers.response_id = responses.id
          join public.attachments attachments on attachments.response_id = responses.id
          where responses.inspection_no = 'SITE-DELETE-PROBE' and attachments.site_id is null
        ),
        'homepageImageKept', exists (
          select 1 from public.homepage_image_uploads where storage_key = 'site-delete-probe/homepage' and site_id is null
        ),
        'trackRemoved', not exists (select 1 from public.gpx_tracks where storage_path = 'site-delete-probe/track.gpx'),
        'stewardAssignmentRemoved', not exists (
          select 1 from public.site_stewards where site_id = :'target_site_id'::bigint
        ),
        'pageFieldsRemoved', not exists (
          select 1 from public.site_page_fields where site_id = :'target_site_id'::bigint
        ),
        'assetsRemoved', not exists (
          select 1 from public.site_assets where id = any(:'target_asset_ids'::bigint[])
        ),
        'ordersRemoved', not exists (
          select 1 from public.work_orders where id = any(:'target_order_ids'::bigint[])
        ),
        'conditionsRemoved', not exists (
          select 1 from public.site_conditions where id = any(:'target_condition_ids'::bigint[])
        ),
        'timeEntriesRemoved', not exists (
          select 1 from public.work_order_time_entries where id = any(:'target_time_entry_ids'::bigint[])
        ),
        'otherSiteImpact', public.get_site_delete_impact((select id from public.sites_pa where namesite = 'Other site delete probe'))
      );`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    const [deleted, remaining] = out.trim().split('\n').map((row) => JSON.parse(row));
    expect(deleted).toMatchObject(counts);
    expect(remaining).toMatchObject({
      siteRemoved: true,
      reportKept: true,
      answerAndAttachmentKept: true,
      homepageImageKept: true,
      trackRemoved: true,
      stewardAssignmentRemoved: true,
      pageFieldsRemoved: true,
      assetsRemoved: true,
      ordersRemoved: true,
      conditionsRemoved: true,
      timeEntriesRemoved: true,
      otherSiteImpact: {
        siteAssetCount: 2,
        workOrderCount: 1,
        siteConditionCount: 1,
        workOrderTimeEntryCount: 1,
      },
    });
  });

  it('refuses to delete a site before it is archived (2.0.4 AT3 failure)', () => {
    const { ok, err } = runSql(`${probeSite}
      set local role service_role;
      select public.permanently_delete_site(${probeSiteId});`);
    expect(ok).toBe(false);
    expect(err).toContain('must be archived before it can be permanently deleted');
  });

  it('rolls back the detachments when the site delete fails (2.0.4 AT4)', () => {
    const { ok, err, out } = runSql(`${setup}
      create function pg_temp.reject_site_delete() returns trigger language plpgsql as $$
      begin
        raise check_violation using message = 'Forced site delete failure';
      end;
      $$;
      create trigger reject_site_delete before delete on public.sites_pa
      for each row execute function pg_temp.reject_site_delete();
      do $$
      begin
        perform public.permanently_delete_site(${probeSiteId});
        raise exception 'Expected the site delete to fail';
      exception when check_violation then
        if sqlerrm <> 'Forced site delete failure' then raise; end if;
      end;
      $$;
      select public.get_site_delete_impact(${probeSiteId});
      select exists (select 1 from public.attachments where storage_key = 'site-delete-probe/attachment' and site_id = ${probeSiteId});`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    const [impact, attachmentLinked] = out.trim().split('\n');
    expect(JSON.parse(impact)).toMatchObject(counts);
    expect(attachmentLinked).toBe('t');
  });
});

describeDb('naturalness chart count', () => {
  it('counts a report once even when it holds two Q31 rows', () => {
    const { ok, err, out } = runSql(`${probeSite}
      insert into public.form_responses (site_id, inspection_no, inspection_date, is_active)
      values (${probeSiteId}, 'DUP-001', current_date, true);
      insert into public.answers (response_id, question_id, obs_value)
      select responses.id, questions.id, 'Probe score'
      from public.form_responses as responses
      cross join public.questions as questions
      cross join generate_series(1, 2)
      where responses.inspection_no = 'DUP-001' and questions."question key" = 'Q31_Naturalness';
      ${migration('20261025000020_count_one_naturalness_answer_per_report.sql')}
      select count from public.get_naturalness_distribution() where naturalness_score = 'Probe score';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim()).toBe('1');
  });
});

// #553: sequences are not transactional, so the changed sequence belongs to a probe table and the
// rollback drops both. The real public sequences can only move up, which is the fix itself.
describeDb('id sequence resync (#553)', () => {
  const resync = migration('20261124000000_resync_id_sequences.sql');
  const probeTable = 'create table public.sequence_resync_probe (id bigint generated by default as identity primary key);';

  it('moves a sequence that is behind past max(id), so the next insert does not collide', () => {
    const { ok, err, out } = runSql(`${probeTable}
      insert into public.sequence_resync_probe (id) values (1), (2), (50);
      ${resync}
      insert into public.sequence_resync_probe default values returning id;`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim()).toBe('51');
  });

  it('moves a sequence whose last_value equals max(id) but was never called', () => {
    // nextval returns last_value itself when is_called is false, so last_value = max is still behind.
    const { ok, err, out } = runSql(`${probeTable}
      select setval(pg_get_serial_sequence('public.sequence_resync_probe', 'id'), 50, false);
      insert into public.sequence_resync_probe (id) values (50);
      ${resync}
      insert into public.sequence_resync_probe default values returning id;`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim().split('\n').pop()).toBe('51');
  });

  it('never lowers a sequence that is ahead, and a second run changes nothing', () => {
    const { ok, err, out } = runSql(`${probeTable}
      select setval(pg_get_serial_sequence('public.sequence_resync_probe', 'id'), 500);
      insert into public.sequence_resync_probe (id) values (50);
      ${resync}
      ${resync}
      insert into public.sequence_resync_probe default values returning id;`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim().split('\n').pop()).toBe('501');
  });

  it('leaves every public sequence at or above the max of its column', () => {
    const { ok, err, out } = runSql(`${resync}
      do $$
      declare
        target record;
        max_value bigint;
        sequence_last bigint;
      begin
        for target in
          select format('%I.%I', schema_row.nspname, table_row.relname) as table_name, column_row.attname as column_name,
                 pg_get_serial_sequence(format('%I.%I', schema_row.nspname, table_row.relname), column_row.attname) as sequence_name
          from pg_attribute column_row
          join pg_class table_row on table_row.oid = column_row.attrelid
          join pg_namespace schema_row on schema_row.oid = table_row.relnamespace
          where schema_row.nspname = 'public' and table_row.relkind in ('r', 'p')
            and column_row.attnum > 0 and not column_row.attisdropped
            and pg_get_serial_sequence(format('%I.%I', schema_row.nspname, table_row.relname), column_row.attname) is not null
        loop
          execute format('select max(%I)::bigint from %s', target.column_name, target.table_name) into max_value;
          execute format('select last_value from %s', target.sequence_name) into sequence_last;
          if max_value > sequence_last then
            raise exception '% is behind: max % > last_value %', target.sequence_name, max_value, sequence_last;
          end if;
        end loop;
      end
      $$;
      select 'checked';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim()).toBe('checked');
  });
});
