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
  it('reports the GPX track and page field counts', () => {
    const { ok, err, out } = runSql(`${probeSite}
      ${migration('20261025000000_fix_site_delete_impact.sql')}
      select public.get_site_delete_impact(${probeSiteId});`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    const impact = JSON.parse(out.split('\n').find((line) => line.startsWith('{')) ?? '{}');
    expect(impact).toMatchObject({
      siteName: 'Migration safety probe',
      gpxTrackCount: 0,
      sitePageFieldCount: 0,
    });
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
