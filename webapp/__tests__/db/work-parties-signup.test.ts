/** @jest-environment node */
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { localDatabaseUrl } from '@/test-utils/localDatabaseUrl';

const database = process.env.SUPABASE_LOCAL_DB_URL;
const describeDatabase = process.env.SUPABASE_LOCAL_URL && database ? describe : describe.skip;
const migration = `\\i '${path.join(__dirname, '../../supabase/migrations/20261117000000_work_party_role_signups.sql')}'`;

const psqlArguments = (databaseUrl = database, environment?: Record<string, string | undefined>) => [
  localDatabaseUrl(databaseUrl, environment), '-X', '-w', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1',
];

describe('Work party sign-up database test guard', () => {
  const loopback = 'postgresql://127.0.0.1:54322/postgres';

  it('(US 11.0.2 AT4) uses the validated loopback URL for psql', () => {
    expect(psqlArguments(loopback, {})[0]).toBe(loopback);
  });

  it('(US 11.0.2 AT4) refuses a fragment that changes the psql destination', () => {
    expect(() => psqlArguments(`${loopback}#?hostaddr=192.0.2.1&dbname=postgres`, {}))
      .toThrow('A local SUPABASE_LOCAL_DB_URL is required');
  });
});

function runSql(script: string, transaction = true) {
  const result = spawnSync('psql', psqlArguments(), {
    // A rerun of the migration on an updated database prints "already exists" notices. Hide them.
    input: transaction ? `begin;\nset local client_min_messages = warning;\n${migration}\n${script}\nrollback;\n` : script,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return result;
}

function runSqlAsync(script: string): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn('psql', psqlArguments());
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, stdout, stderr }));
    child.stdin.end(script);
  });
}

const lastLine = (output: string) => output.trim().split('\n').at(-1);

// The party starts in a week, so the fixture stays open for sign-up whenever the test runs.
const setup = `
  create temporary table signup_fixture as
  with organization as (
    insert into public.organizations (name) values ('Work party sign-up test') returning id
  ), site as (
    insert into public.sites_pa (namesite, organization_id, is_active)
    select 'Work party sign-up test site', id, true from organization returning id
  ), work_order as (
    insert into public.work_orders (site_id, title, target_date)
    select id, 'Clear the west trail', current_date from site returning id
  ), party as (
    insert into public.work_parties (work_order_id, organization_id, starts_at, ends_at, meeting_point, hazard_briefing)
    select work_order.id, organization.id, now() + interval '7 days', now() + interval '7 days 3 hours',
      'West trailhead', 'Stay outside the cutting area.'
    from work_order cross join organization returning id, starts_on
  ), volunteer as (
    insert into auth.users (id, raw_app_meta_data) values (gen_random_uuid(), '{"authenticated":true}') returning id
  ), other as (
    insert into auth.users (id, raw_app_meta_data) values (gen_random_uuid(), '{"authenticated":true}') returning id
  ), pending as (
    insert into auth.users (id) values (gen_random_uuid()) returning id
  ), level3 as (
    insert into public.certification_types (organization_id, name, expiry_required)
    select id, 'Chainsaw Level 3', true from organization returning id
  ), level1 as (
    insert into public.certification_types (organization_id, name, expiry_required)
    select id, 'Chainsaw Level 1', true from organization returning id
  ), first_aid as (
    insert into public.certification_types (organization_id, name, expiry_required)
    select id, 'Standard First Aid', false from organization returning id
  )
  select organization.id as organization_id, site.id as site_id, work_order.id as order_id,
    party.id as party_id, party.starts_on as party_date,
    volunteer.id as volunteer_id, other.id as other_id, pending.id as pending_id,
    level3.id as level3_id, level1.id as level1_id, first_aid.id as first_aid_id
  from organization, site, work_order, party, volunteer, other, pending, level3, level1, first_aid;

  insert into public.work_party_roles (work_party_id, role, spots)
  select party_id, spec.role, spec.spots from signup_fixture,
    (values ('chainsaw_operator', 2), ('first_aider', 1), ('general_labourer', 1)) as spec(role, spots);
  insert into public.work_party_role_certificates (work_party_role_id, certification_type_id)
  select party_role.id, case party_role.role when 'chainsaw_operator' then fixture.level3_id else fixture.first_aid_id end
  from public.work_party_roles as party_role join signup_fixture as fixture on fixture.party_id = party_role.work_party_id
  where party_role.role in ('chainsaw_operator', 'first_aider');

  create function pg_temp.sign_up(p_role text, p_user text default 'volunteer_id') returns text language plpgsql as $$
  declare
    actor uuid;
  begin
    execute format('select %I from signup_fixture', p_user) into actor;
    return public.sign_up_for_work_party_role((select party_id from signup_fixture), p_role, actor)::text;
  exception when others then
    return 'ERROR ' || sqlstate || ' ' || sqlerrm;
  end;
  $$;`;

function certificate(
  type: string,
  { status = 'approved', issue = 'party_date - 30', expiry = 'party_date' }: { status?: string; issue?: string; expiry?: string } = {},
) {
  return `insert into public.volunteer_certificates
    (user_id, certification_type_id, issuer, issue_date, expiry_date, status, original_file_name, storage_path, content_type, file_size)
    select volunteer_id, ${type}, 'Training Board', ${issue}, ${expiry}, '${status}', 'certificate.pdf',
      'signup-test/' || gen_random_uuid(), 'application/pdf', 1024
    from signup_fixture;`;
}

const signedUp = '{"signed_up": true, "missing_certifications": []}';
const missing = (name: string) => `{"signed_up": false, "missing_certifications": ["${name}"]}`;
const signUpCount = `select count(*) from public.work_party_role_signups as sign_up
  join public.work_party_roles as party_role on party_role.id = sign_up.work_party_role_id
  where party_role.work_party_id = (select party_id from signup_fixture);`;

describeDatabase('work party role sign-up (US 11.0.2)', () => {
  it('(US 11.0.2 AT1 success) adds a volunteer whose approved Level 3 is valid on the work party date', () => {
    const result = runSql(`${setup}
      ${certificate('level3_id')}
      select pg_temp.sign_up('chainsaw_operator');
      ${signUpCount}`);
    expect(result.stderr).toBe('');
    expect(result.stdout.trim().split('\n')).toEqual([signedUp, '1']);
  });

  it.each([
    ['only Level 1', certificate('level1_id')],
    ['an expired Level 3', certificate('level3_id', { expiry: 'party_date - 1' })],
    ['a pending Level 3', certificate('level3_id', { status: 'pending' })],
    ['a rejected Level 3', certificate('level3_id', { status: 'rejected' })],
    ['a Level 3 issued after the work party date', certificate('level3_id', { issue: 'party_date + 1', expiry: 'party_date + 400' })],
  ])('(US 11.0.2 AT2 failure) refuses a Chainsaw Operator with %s and names the certificate', (_case, certificateSql) => {
    const result = runSql(`${setup}
      ${certificateSql}
      select pg_temp.sign_up('chainsaw_operator');
      ${signUpCount}`);
    expect(result.stderr).toBe('');
    expect(result.stdout.trim().split('\n')).toEqual([missing('Chainsaw Level 3'), '0']);
  });

  it('(US 11.0.2 AT2) applies the same check to the First Aider role', () => {
    const result = runSql(`${setup}
      select pg_temp.sign_up('first_aider');
      ${certificate('first_aid_id', { expiry: 'null' })}
      select pg_temp.sign_up('first_aider');`);
    expect(result.stderr).toBe('');
    expect(result.stdout.trim().split('\n')).toEqual([missing('Standard First Aid'), signedUp]);
  });

  it('(US 11.0.2 AT3) lets a volunteer certified for two roles hold both', () => {
    const result = runSql(`${setup}
      ${certificate('level3_id')}
      ${certificate('first_aid_id', { expiry: 'null' })}
      select pg_temp.sign_up('chainsaw_operator');
      select pg_temp.sign_up('first_aider');
      select pg_temp.sign_up('first_aider');
      ${signUpCount}`);
    expect(result.stderr).toBe('');
    expect(result.stdout.trim().split('\n')).toEqual([signedUp, signedUp, signedUp, '2']);
  });

  it('(US 11.0.3 AT2) keeps one open clock entry for a volunteer who holds two roles', () => {
    const result = runSql(`${setup}
      ${certificate('level3_id')}
      ${certificate('first_aid_id', { expiry: 'null' })}
      select pg_temp.sign_up('chainsaw_operator');
      select pg_temp.sign_up('first_aider');
      insert into public.work_order_time_entries (work_order_id, user_id, clocked_in_at)
      select order_id, volunteer_id, now() from signup_fixture;
      do $$ begin
        insert into public.work_order_time_entries (work_order_id, user_id, clocked_in_at)
        select order_id, volunteer_id, now() from signup_fixture;
        raise exception 'A second open entry was saved.';
      exception when unique_violation then null;
      end $$;
      select count(*) from public.work_order_time_entries where user_id = (select volunteer_id from signup_fixture);`);
    expect(result.stderr).toBe('');
    expect(result.stdout.trim().split('\n')).toEqual([signedUp, signedUp, '1']);
  });

  it('(US 11.0.2 AT4) refuses a full role and keeps the first sign-up', () => {
    const result = runSql(`${setup}
      select pg_temp.sign_up('general_labourer');
      select pg_temp.sign_up('general_labourer', 'other_id');
      select pg_temp.sign_up('general_labourer');
      ${signUpCount}`);
    expect(result.stderr).toBe('');
    expect(result.stdout.trim().split('\n')).toEqual([
      signedUp, 'ERROR PT409 This role is full.', signedUp, '1',
    ]);
  });

  it('(US 11.0.2) refuses an assigned-only order unless the caller is on its assignment list', () => {
    const result = runSql(`${setup}
      insert into public.people (auth_user_id, display_name)
      select volunteer_id, 'Sign-up volunteer' from signup_fixture
      on conflict (auth_user_id) do nothing;
      insert into public.person_logins (auth_user_id, person_id)
      select person.auth_user_id, person.id from public.people as person
      join signup_fixture as fixture on fixture.volunteer_id = person.auth_user_id
      on conflict (auth_user_id) do nothing;
      update public.work_orders set audience = 'assigned' where id = (select order_id from signup_fixture);
      insert into public.work_order_assignments (work_order_id, person_id)
      select fixture.order_id, login.person_id from signup_fixture as fixture
      join public.person_logins as login on login.auth_user_id = fixture.volunteer_id;
      select pg_temp.sign_up('general_labourer');
      select pg_temp.sign_up('general_labourer', 'other_id');
      select pg_temp.sign_up('general_labourer');
      ${signUpCount}`);
    expect(result.stderr).toBe('');
    expect(result.stdout.trim().split('\n')).toEqual([
      signedUp, 'ERROR 42501 This work order is only for the people an admin assigned.', signedUp, '1',
    ]);
  });

  it('(US 11.0.2) refuses an unapproved account, an unknown role, and a party that has ended', () => {
    const result = runSql(`${setup}
      select pg_temp.sign_up('general_labourer', 'pending_id');
      select pg_temp.sign_up('leader');
      update public.work_parties set starts_at = now() - interval '3 hours', ends_at = now() - interval '1 hour'
        where id = (select party_id from signup_fixture);
      select pg_temp.sign_up('general_labourer');
      ${signUpCount}`);
    expect(result.stderr).toBe('');
    expect(result.stdout.trim().split('\n')).toEqual([
      'ERROR 42501 Your account is awaiting admin approval.',
      'ERROR P0002 Work party role not found.',
      'ERROR PT409 This work party is no longer open for sign-up.',
      '0',
    ]);
  });

  it('(US 11.0.2) gives clients no direct access and lets only the service role call the function', () => {
    const asService = runSql(`${setup}
      grant select on signup_fixture to service_role;
      set local role service_role;
      select public.sign_up_for_work_party_role(party_id, 'general_labourer', volunteer_id) from signup_fixture;`);
    expect(asService.stderr).toBe('');
    expect(lastLine(asService.stdout)).toBe(signedUp);

    const directInsert = runSql(`${setup}
      grant select on signup_fixture to service_role;
      set local role service_role;
      insert into public.work_party_role_signups (work_party_role_id, user_id)
      select party_role.id, volunteer_id from public.work_party_roles as party_role, signup_fixture limit 1;`);
    expect(directInsert.stderr).toContain('permission denied for table work_party_role_signups');

    for (const role of ['authenticated', 'anon']) {
      const call = runSql(`${setup}
        grant select on signup_fixture to ${role};
        set local role ${role};
        select public.sign_up_for_work_party_role(party_id, 'general_labourer', volunteer_id) from signup_fixture;`);
      expect(call.stderr).toContain('permission denied for function sign_up_for_work_party_role');
      const read = runSql(`set local role ${role}; select count(*) from public.work_party_role_signups;`);
      expect(read.stderr).toContain('permission denied for table work_party_role_signups');
    }
  });

  it('(US 11.0.2 AT4) gives the last spot to one of two volunteers who sign up at the same time', async () => {
    // Two sessions need committed rows, so this test commits its fixture and deletes it afterwards.
    const created = runSql(`${setup}
      select concat_ws(',', party_id, volunteer_id, other_id, order_id, site_id, organization_id, pending_id) from signup_fixture;`,
    false);
    expect(created.stderr).toBe('');
    const [partyId, volunteerId, otherId, orderId, siteId, organizationId, pendingId] = lastLine(created.stdout)!.split(',');
    const signUp = (user: string) =>
      `select public.sign_up_for_work_party_role(${partyId}, 'general_labourer', '${user}');`;
    try {
      const first = runSqlAsync(`begin;\n${signUp(volunteerId)}\nselect pg_sleep(1.5);\ncommit;\n`);
      await new Promise((resolve) => setTimeout(resolve, 300));
      const second = await runSqlAsync(signUp(otherId));
      const firstResult = await first;
      expect(firstResult.stderr).toBe('');
      expect(firstResult.stdout).toContain(signedUp);
      expect(second.status).not.toBe(0);
      expect(second.stderr).toContain('This role is full.');
      const count = runSql(`select count(*) from public.work_party_role_signups as sign_up
        join public.work_party_roles as party_role on party_role.id = sign_up.work_party_role_id
        where party_role.work_party_id = ${partyId};`, false);
      expect(lastLine(count.stdout)).toBe('1');
    } finally {
      const cleanup = runSql(`
        delete from public.work_orders where id = ${orderId};
        delete from public.certification_types where organization_id = ${organizationId};
        delete from public.sites_pa where id = ${siteId};
        delete from public.organizations where id = ${organizationId};
        delete from auth.users where id in ('${volunteerId}', '${otherId}', '${pendingId}');`, false);
      expect(cleanup.stderr).toBe('');
    }
  });
});
