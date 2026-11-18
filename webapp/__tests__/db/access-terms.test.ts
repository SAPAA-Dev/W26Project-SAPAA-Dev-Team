/**
 * @jest-environment node
 */
// US 5.0.8: the publish and submit functions in 20261110020000_manage_access_terms.sql.
// Runs on a REAL local Supabase, not mocks. Skipped unless SUPABASE_LOCAL_URL is set.
// Run with `npm run test:db -- --runInBand` after `supabase start`. It needs `psql` on the PATH.
// Every script runs inside begin ... rollback and applies the access migrations first, so the
// local database is left unchanged.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const localUrl = process.env.SUPABASE_LOCAL_URL;
const describeDb = localUrl ? describe : describe.skip;
const dbUrl = process.env.SUPABASE_LOCAL_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const migration = (name: string) => `\\i '${path.join(__dirname, '../../supabase/migrations', name)}'`;

function runSql(script: string) {
  const result = spawnSync('psql', [dbUrl, '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'], {
    input: `begin;\n${script}\nrollback;\n`,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return { ok: result.status === 0, out: result.stdout.trim(), err: result.stderr };
}

// Runs a statement and prints the SQLSTATE and message of its error, so one script can check a
// refused call and the table state after it.
const sqlState = (statement: string) => `
  do $probe$ begin ${statement}; raise notice 'state=none';
  exception when others then raise notice 'state=% message=%', sqlstate, sqlerrm; end $probe$;`;

const editorId = '50850850-0000-4000-8000-000000000001';
const applicantId = '50850850-0000-4000-8000-000000000002';
const approvedId = '50850850-0000-4000-8000-000000000003';
const applicantEmail = 'terms-applicant@example.test';

// The migration runs twice to show that a second run is safe.
const setup = `
  ${migration('20261106000000_create_access_requests.sql')}
  ${migration('20261106030000_bind_access_request_email.sql')}
  ${migration('20261107010000_limit_access_request_reads.sql')}
  ${migration('20261110020000_manage_access_terms.sql')}
  ${migration('20261110020000_manage_access_terms.sql')}
  insert into auth.users (id, email) values
    ('${editorId}', 'terms-editor@example.test'),
    ('${applicantId}', '${applicantEmail}'),
    ('${approvedId}', 'terms-member@example.test');
  create temporary table probe_start on commit drop as
    select max(version) as version from public.access_terms where is_active;
  grant select on probe_start to authenticated, service_role;
  set local role service_role;`;
const startVersion = '(select version from probe_start)';
const activeRow = 'select version - (select version from probe_start), is_active, updated_by from public.access_terms where is_active;';

const submit = (version: string, email = applicantEmail) => `public.submit_access_request(
  ${version}, '${applicantId}', '${email}', 'Terms Applicant', null, 'Current SAPAA Member', null)`;

describeDb('access terms publish (US 5.0.8)', () => {
  it('publishes a new active version with the editor and keeps the old text (5.0.8 AT3, AT6)', () => {
    const { ok, out, err } = runSql(`${setup}
      select public.publish_access_terms(${startVersion}, '  New first term  ', 'New second term', '${editorId}')
        - (select version from probe_start);
      ${activeRow}
      select term_one from public.access_terms where is_active;
      select count(*) from public.access_terms where version = ${startVersion} and not is_active;`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['1', `1|t|${editorId}`, 'New first term', '1']);
  });

  it('refuses a stale version with 40001 and keeps the old row active (5.0.8 AT8)', () => {
    const { ok, out, err } = runSql(`${setup}
      ${sqlState(`perform public.publish_access_terms(${startVersion} - 1, 'Stale one', 'Stale two', '${editorId}')`)}
      ${activeRow}`);
    expect(ok).toBe(true);
    expect(err).toContain('state=40001');
    expect(out).toBe('0|t|');
  });

  it('refuses a term over 20000 characters with its own message (5.0.8 AT2, AT8)', () => {
    const { ok, out, err } = runSql(`${setup}
      ${sqlState(`perform public.publish_access_terms(${startVersion}, repeat('a', 20001), 'Second', '${editorId}')`)}
      ${sqlState(`perform public.publish_access_terms(${startVersion}, '   ', 'Second', '${editorId}')`)}
      ${activeRow}`);
    expect(ok).toBe(true);
    expect(err).toContain('state=22001 message=Each access term must be 20000 characters or fewer.');
    expect(err).toContain('state=22023 message=Both terms and the editor are required.');
    expect(out).toBe('0|t|');
  });

  it('refuses a change to the text of a published version (5.0.8 AT4)', () => {
    const { ok, out, err } = runSql(`${setup}
      ${sqlState(`update public.access_terms set term_one = 'Rewritten' where version = ${startVersion}`)}
      select count(*) from public.access_terms where term_one = 'Rewritten';`);
    expect(ok).toBe(true);
    expect(err).toContain('state=55000');
    expect(out).toBe('0');
  });

  it('keeps the editor and the direct table read away from signed-in users (5.0.8 AT7)', () => {
    const { ok, err } = runSql(`${setup}
      set local role authenticated;
      ${sqlState(`perform public.publish_access_terms(${startVersion}, 'One', 'Two', '${editorId}')`)}
      ${sqlState('perform term_one from public.access_terms')}
      select count(*) from public.get_active_access_terms();`);
    expect(ok).toBe(true);
    expect(err.match(/state=42501/g)).toHaveLength(2);
  });
});

describeDb('access request submit (US 5.0.8)', () => {
  it('stores the version that the applicant accepted (5.0.8 AT4)', () => {
    const { ok, out, err } = runSql(`${setup}
      select public.publish_access_terms(${startVersion}, 'Second first', 'Second second', '${editorId}') > 0;
      select request_status, already_submitted from ${submit(`${startVersion} + 1`)};
      select terms_version - (select version from probe_start), email from public.access_requests where user_id = '${applicantId}';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['t', 'pending|f', `1|${applicantEmail}`]);
  });

  it('refuses a request for an old version and saves no row (5.0.8 AT3, AT4)', () => {
    const { ok, out, err } = runSql(`${setup}
      select public.publish_access_terms(${startVersion}, 'Second first', 'Second second', '${editorId}') > 0;
      ${sqlState(`perform ${submit(startVersion)}`)}
      select count(*) from public.access_requests where user_id = '${applicantId}';`);
    expect(ok).toBe(true);
    expect(err).toContain('state=40001');
    expect(out.split('\n')).toEqual(['t', '0']);
  });

  it('refuses an email that is not the email of the account (#427)', () => {
    const { ok, out, err } = runSql(`${setup}
      ${sqlState(`perform ${submit(startVersion, 'someone-else@example.test')}`)}
      select count(*) from public.access_requests where user_id = '${applicantId}';`);
    expect(ok).toBe(true);
    expect(err).toContain('state=42501');
    expect(out).toBe('0');
  });

  it('keeps the accepted version of an existing request after a new version (5.0.8 AT5)', () => {
    const { ok, out, err } = runSql(`${setup}
      reset role;
      insert into public.access_requests (user_id, full_name, email, reason, terms_version, status)
      values ('${approvedId}', 'Approved member', 'terms-member@example.test', 'Current SAPAA Member',
        ${startVersion}, 'approved');
      set local role service_role;
      select public.publish_access_terms(${startVersion}, 'Second first', 'Second second', '${editorId}') > 0;
      select status, terms_version - (select version from probe_start) from public.access_requests
        where user_id = '${approvedId}';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['t', 'approved|0']);
  });
});

// US 5.0.5 AT11: the client gave the confidentiality terms for the access request in issue #306.
// This is the text of version 2, and an applicant can no longer accept version 1.
describeDb('client access terms (US 5.0.5 AT11)', () => {
  const termsMigration = migration('20261116190000_publish_client_access_terms.sql');
  const clientTermOne =
    "By accessing SIR-SAPAA, I acknowledge and agree that I may have access to confidential, private, or protected information within the SIR-SAPAA application. I will not disclose, share, or distribute any information obtained through SIR-SAPAA without prior written authorization from the Stewards of Alberta's Protected Areas Association (SAPAA).";
  const clientTermTwo =
    "I will use information contained within SIR-SAPAA only for purposes consistent with SAPAA's mission and objectives. I will not use information obtained through SIR-SAPAA for commercial purposes or for activities that are inconsistent with, or detrimental to, the objectives of SAPAA.";
  // The migration runs twice to show that a second run does nothing.
  const clientSetup = `
    ${migration('20261106000000_create_access_requests.sql')}
    ${migration('20261106030000_bind_access_request_email.sql')}
    ${migration('20261107010000_limit_access_request_reads.sql')}
    ${migration('20261110020000_manage_access_terms.sql')}
    ${termsMigration}
    ${termsMigration}
    insert into auth.users (id, email) values ('${applicantId}', '${applicantEmail}');
    set local role anon;`;

  it('publishes the client text as version 2 and retires version 1', () => {
    const { ok, out, err } = runSql(`${clientSetup}
      select jsonb_build_object(
        'version', terms.version,
        'termOne', terms.term_one,
        'termTwo', terms.term_two
      ) from public.get_active_access_terms() terms;
      set local role service_role;
      select jsonb_object_agg(version::text, is_active order by version) from public.access_terms;
      select count(*) from public.access_terms where version = 2;`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    const [active, versions, versionTwoRows] = out.trim().split('\n');
    expect(JSON.parse(active)).toEqual({ version: 2, termOne: clientTermOne, termTwo: clientTermTwo });
    expect(JSON.parse(versions)).toEqual({ 1: false, 2: true });
    expect(versionTwoRows).toBe('1');
  });

  it('refuses a request that accepts the retired version 1', () => {
    const { ok, out, err } = runSql(`${clientSetup}
      set local role service_role;
      ${sqlState(`perform ${submit('1')}`)}
      select count(*) from public.access_requests where user_id = '${applicantId}';`);
    expect(ok).toBe(true);
    expect(err).toContain('state=40001');
    expect(out).toBe('0');
  });
});
