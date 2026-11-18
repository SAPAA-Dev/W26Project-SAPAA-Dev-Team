/**
 * @jest-environment node
 */
// US 5.0.7: decide_access_request in 20261113000000_decide_access_requests.sql.
// Runs on a REAL local Supabase, not mocks. Skipped unless SUPABASE_LOCAL_URL is set.
// Run with `npm run test:db -- --runInBand` after `supabase start`. It needs `psql` on the PATH.
// Every script runs inside begin ... rollback, so the local database is left unchanged.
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

const sqlState = (statement: string) => `
  do $probe$ begin perform ${statement}; raise notice 'state=none';
  exception when others then raise notice 'state=% message=%', sqlstate, sqlerrm; end $probe$;`;

const adminId = '50750750-0000-4000-8000-000000000001';
const applicantId = '50750750-0000-4000-8000-000000000002';
const legacyId = '50750750-0000-4000-8000-000000000003';

const setup = `
  ${migration('20261106000000_create_access_requests.sql')}
  ${migration('20261106030000_bind_access_request_email.sql')}
  ${migration('20261107010000_limit_access_request_reads.sql')}
  ${migration('20261110020000_manage_access_terms.sql')}
  ${migration('20261113000000_decide_access_requests.sql')}
  ${migration('20261113000000_decide_access_requests.sql')}
  insert into auth.users (id, email, raw_app_meta_data) values
    ('${adminId}', 'decide-admin@example.test', '{"role":"admin","authenticated":true}'),
    ('${applicantId}', 'decide-applicant@example.test', '{"role":"steward","authenticated":false,"provider":"email"}'),
    ('${legacyId}', 'decide-legacy@example.test', '{"role":"steward","authenticated":false}');
  set local role service_role;
  select request_status from public.submit_access_request(
    (select version from public.access_terms where is_active), '${applicantId}', 'decide-applicant@example.test',
    'Decide Applicant', null, 'Current SAPAA Member', null);`;

const decide = (userId: string, decision: string, admin = adminId) =>
  `public.decide_access_request('${userId}', '${decision}', '${admin}')`;
const state = (userId: string) => `
  reset role;
  select concat_ws('|',
    coalesce((select concat_ws('|', status, coalesce(decided_by = '${adminId}', false), decided_at is not null)
                from public.access_requests where user_id = '${userId}'), 'none'),
    raw_app_meta_data ->> 'authenticated',
    coalesce(raw_app_meta_data ->> 'access_rejected', ''),
    (raw_app_meta_data ->> 'provider') is not null)
  from auth.users where id = '${userId}';
  set local role service_role;`;

describeDb('access request decisions (US 5.0.7)', () => {
  it('(5.0.7 AT3, AT4, AT7) approves the request and the account together and records the admin', () => {
    const { ok, out, err } = runSql(`${setup}
      select request_status, already_decided, has_request from ${decide(applicantId, 'approved')};
      ${state(applicantId)}
      reset role;
      select raw_app_meta_data ->> 'provider' from auth.users where id = '${applicantId}';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['pending', 'approved|f|t', 'approved|t|t|true|false|t', 'email']);
  });

  it('(5.0.7 AT5, AT6) rejects the request and keeps the account without access', () => {
    const { ok, out, err } = runSql(`${setup}
      select request_status from ${decide(applicantId, 'rejected')};
      ${state(applicantId)}`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['pending', 'rejected', 'rejected|t|t|false|true|t']);
  });

  it('(5.0.7 AT6) keeps a rejected account without access when an approval is refused', () => {
    const { ok, out, err } = runSql(`${setup}
      select request_status from ${decide(applicantId, 'rejected')};
      ${sqlState(decide(applicantId, 'approved', legacyId))}
      ${state(applicantId)}`);
    expect(ok).toBe(true);
    expect(err).toContain('state=42501');
    expect(out.split('\n')).toEqual(['pending', 'rejected', 'rejected|t|t|false|true|t']);
  });

  it('(5.0.7 AT8) changes nothing on a repeated decision', () => {
    const { ok, out, err } = runSql(`${setup}
      select decided_at from ${decide(applicantId, 'approved')};
      select already_decided, decided_at from ${decide(applicantId, 'approved')};
      select count(*) from public.access_requests where user_id = '${applicantId}';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    const [, firstDecidedAt, repeated, count] = out.split('\n');
    expect(repeated).toBe(`t|${firstDecidedAt}`);
    expect(count).toBe('1');
  });

  it('(5.0.7 AT4, AT8, AT10) approves again after the account flag was moved back to Pending', () => {
    const { ok, out, err } = runSql(`${setup}
      select decided_at from ${decide(applicantId, 'approved')};
      reset role;
      update auth.users set raw_app_meta_data = raw_app_meta_data || '{"authenticated":false}' where id = '${applicantId}';
      set local role service_role;
      select already_decided, decided_at from ${decide(applicantId, 'approved')};
      ${state(applicantId)}`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    const [, firstDecidedAt, repeated, after] = out.split('\n');
    expect(repeated).toBe(`f|${firstDecidedAt}`);
    expect(after).toBe('approved|t|t|true|false|t');
  });

  it('(5.0.7 AT4) moves the request back to pending with the account, then approves again', () => {
    const { ok, out, err } = runSql(`${setup}
      select request_status from ${decide(applicantId, 'approved')};
      select request_status, already_decided from ${decide(applicantId, 'pending')};
      ${state(applicantId)}
      select request_status, already_decided from ${decide(applicantId, 'approved')};
      ${state(applicantId)}`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual([
      'pending', 'approved', 'pending|f', 'pending|f|f|false|false|t', 'approved|f', 'approved|t|t|true|false|t',
    ]);
  });

  it('(5.0.7 AT7, AT9, AT10) refuses an admin id that is not an approved admin and records no decision', () => {
    const { ok, out, err } = runSql(`${setup}
      select request_status from ${decide(applicantId, 'approved')};
      select request_status from ${decide(applicantId, 'pending')};
      ${sqlState(decide(applicantId, 'approved', legacyId))}
      ${state(applicantId)}`);
    expect(ok).toBe(true);
    expect(err).toContain('state=42501');
    expect(out.split('\n')).toEqual(['pending', 'approved', 'pending', 'pending|f|f|false|false|t']);
  });

  it('(5.0.7 AT9) cannot be called by a signed-in user or a visitor', () => {
    const { ok, err } = runSql(`${setup}
      reset role;
      set local role authenticated;
      ${sqlState(decide(applicantId, 'approved'))}
      reset role;
      set local role anon;
      ${sqlState(decide(applicantId, 'approved'))}`);
    expect(ok).toBe(true);
    expect(err.match(/state=42501/g)).toHaveLength(2);
  });

  it('(5.0.7 AT10, AT11) refuses an unknown decision or account and leaves the request and account unchanged', () => {
    const { ok, out, err } = runSql(`${setup}
      ${sqlState(decide(applicantId, 'maybe'))}
      ${sqlState(decide('50750750-0000-4000-8000-000000000099', 'approved'))}
      ${state(applicantId)}`);
    expect(ok).toBe(true);
    expect(err).toContain('state=22023');
    expect(err).toContain('state=P0002');
    expect(out.split('\n')).toEqual(['pending', 'pending|f|f|false||t']);
  });

  it('(5.0.7 AT11) decides a legacy account that has no request', () => {
    const { ok, out, err } = runSql(`${setup}
      select request_status, has_request from ${decide(legacyId, 'approved')};
      ${state(legacyId)}
      select count(*) from public.access_requests where user_id = '${legacyId}';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['pending', 'approved|f', 'none|true|false|f', '0']);
  });
});

// US 1.0.7 AT18: a membership type is a person field. Only an access request decision sets the account flag.
describeDb('(US 1.0.7 AT18) GoA staff and Invited guest still go through the access request', () => {
  const giveMembership = (userId: string, type: string) => `
    select public.set_person_membership(
      (select person_id from public.person_logins where auth_user_id = '${userId}'), '${type}', null, true, 'AT18', '${adminId}');
    reset role;
    select p.membership_type from public.people p
      join public.person_logins l on l.person_id = p.id where l.auth_user_id = '${userId}';
    set local role service_role;`;

  it.each(['goa_staff', 'invited_guest'])('(US 1.0.7 AT18) %s: the member has access only after the request is approved', (type) => {
    const { ok, out, err } = runSql(`${setup}
      ${giveMembership(applicantId, type)}
      ${state(applicantId)}
      select request_status from ${decide(applicantId, 'approved')};
      ${state(applicantId)}`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['pending', '', type, 'pending|f|f|false||t', 'approved', 'approved|t|t|true|false|t']);
  });

  it.each(['goa_staff', 'invited_guest'])('(US 1.0.7 AT18) %s: the member has no access when the request is rejected or missing', (type) => {
    const { ok, out, err } = runSql(`${setup}
      ${giveMembership(applicantId, type)}
      select request_status from ${decide(applicantId, 'rejected')};
      ${state(applicantId)}
      ${giveMembership(legacyId, type)}
      ${state(legacyId)}`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual([
      'pending', '', type, 'rejected', 'rejected|t|t|false|true|t', '', type, 'none|false||f',
    ]);
  });
});
