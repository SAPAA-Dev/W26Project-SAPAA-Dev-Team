/** @jest-environment node */
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const database = process.env.SUPABASE_LOCAL_DB_URL;
const describeDatabase = process.env.SUPABASE_LOCAL_URL && database ? describe : describe.skip;
const migration = (name: string) => `\\i '${path.join(__dirname, '../../supabase/migrations', name)}'`;
const certificatesMigration = migration('20261114020000_create_volunteer_certificates.sql');
const deletionMigration = migration('20261114040000_allow_certificate_deletion.sql');
const reviewMigration = migration('20261114030000_review_volunteer_certificates.sql');

function runSql(script: string) {
  const target = database ? new URL(database) : null;
  if (!target || !['postgres:', 'postgresql:'].includes(target.protocol)
    || !['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) || target.search) {
    throw new Error('Use a loopback PostgreSQL URL for the certificate database tests.');
  }
  const result = spawnSync('psql', [target.href, '-X', '-w', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'], {
    input: `begin;\n${migration('20261110010000_create_certification_types.sql')}\n${certificatesMigration}\n${deletionMigration}\n${script}\nrollback;\n`,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return result;
}

const setup = `
  create temporary table certificate_fixture as
  with organization as (
    insert into public.organizations (name) values ('Certificate migration test') returning id
  ), account as (
    insert into auth.users (id) values (gen_random_uuid()) returning id
  ), required_type as (
    insert into public.certification_types (organization_id, name, expiry_required)
    select id, 'First Aid', true from organization returning id
  ), optional_type as (
    insert into public.certification_types (organization_id, name, expiry_required)
    select id, 'Boat Safety', false from organization returning id
  )
  select account.id as user_id, required_type.id as required_id, optional_type.id as optional_id
  from account cross join required_type cross join optional_type;
  grant select on certificate_fixture to service_role;`;

function insert({
  type = 'required_id', issuer = "'Training Board'", issue = "'2026-01-01'", expiry = "'2027-01-01'",
  storage = "'owner/new.pdf'", status = "'pending'", size = '1024', contentType = "'application/pdf'",
}: { type?: string; issuer?: string; issue?: string; expiry?: string; storage?: string; status?: string; size?: string; contentType?: string } = {}) {
  return `insert into public.volunteer_certificates
    (user_id, certification_type_id, issuer, issue_date, expiry_date, status, original_file_name, storage_path, content_type, file_size)
    select user_id, ${type}, ${issuer}, ${issue}, ${expiry}, ${status}, 'certificate.pdf', ${storage}, ${contentType}, ${size}
    from certificate_fixture;`;
}

const reviewSetup = `${reviewMigration}\n${setup}
  alter table certificate_fixture add column actor_id uuid default gen_random_uuid();
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
    select actor_id, 'certificate-review-test@example.com', '{"role":"admin","authenticated":true}'::jsonb,
      '{"full_name":"Certificate Reviewer"}'::jsonb from certificate_fixture;
  insert into public.organization_admins (organization_id, user_id)
    select t.organization_id, f.actor_id from certificate_fixture f
      join public.certification_types t on t.id = f.required_id;`;

const reviewCall = (status = 'approved', notes = '') => `select public.review_volunteer_certificate(
  (select id from public.volunteer_certificates where user_id = (select user_id from certificate_fixture)),
  (select actor_id from certificate_fixture), '${status}', '${notes}') ->> 'status';`;

describeDatabase('certificate review migration (9.0.7)', () => {
  it('(9.0.7 AT1) saves the decision, actor, actor name, server time and expiry together', () => {
    const result = runSql(`${reviewSetup} ${insert()} set local role service_role; ${reviewCall()}
      select json_build_object(
        'status', status,
        'reviewedByMatches', reviewed_by = f.actor_id,
        'reviewerName', reviewer_name,
        'reviewedAtMatches', reviewed_at = now(),
        'expiryDate', expiry_date
      )::text
      from public.volunteer_certificates c join certificate_fixture f on c.user_id = f.user_id;`);
    expect(result.status).toBe(0);
    const [status, savedReview] = result.stdout.trim().split('\n');
    expect(status).toBe('approved');
    expect(JSON.parse(savedReview)).toEqual({
      status: 'approved',
      reviewedByMatches: true,
      reviewerName: 'Certificate Reviewer',
      reviewedAtMatches: true,
      expiryDate: '2027-01-01',
    });
  });

  it('(9.0.7 AT1) preserves legacy approval and is safe to apply twice', () => {
    const result = runSql(`${setup} ${insert({ status: "'approved'" })} ${reviewMigration} ${reviewMigration}
      select status || '|' || (reviewed_at is null)::text from public.volunteer_certificates
        where user_id = (select user_id from certificate_fixture);`);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe('approved|true');
  });

  it('(9.0.7 AT1) refuses a second decision instead of overwriting the first review', () => {
    const result = runSql(`${reviewSetup} ${insert()} ${reviewCall()}
      ${reviewCall('rejected', 'Another decision')}`);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('already been reviewed');
  });

  it('(9.0.7 AT1) permits an organization admin to review their own certificate', () => {
    const result = runSql(`${reviewSetup} ${insert()}
      update public.volunteer_certificates set user_id = (select actor_id from certificate_fixture)
        where user_id = (select user_id from certificate_fixture);
      select public.review_volunteer_certificate(
        (select id from public.volunteer_certificates where user_id = (select actor_id from certificate_fixture)),
        (select actor_id from certificate_fixture), 'approved', '') ->> 'status';`);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe('approved');
  });

  it('(9.0.7 AT1) requires the organization link and trusted approved admin metadata', () => {
    for (const change of [
      'delete from public.organization_admins where user_id = (select actor_id from certificate_fixture);',
      `update auth.users set raw_app_meta_data = '{"role":"steward","authenticated":true}', raw_user_meta_data = '{"role":"admin"}' where id = (select actor_id from certificate_fixture);`,
      `update auth.users set raw_app_meta_data = '{"role":"admin","authenticated":false}' where id = (select actor_id from certificate_fixture);`,
    ]) {
      const result = runSql(`${reviewSetup} ${insert()} ${change} ${reviewCall()}`);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toMatch(/do not manage|Only an approved admin/);
    }
  });

  it('(9.0.7 AT1) refuses direct client function calls and table reads', () => {
    for (const role of ['anon', 'authenticated']) {
      const result = runSql(`${reviewSetup} ${insert()} set local role ${role}; ${reviewCall()}`);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('permission denied');
    }
  });

  it('(9.0.7 AT2) stores a trimmed rejection reason with the decision', () => {
    const result = runSql(`${reviewSetup} ${insert()} ${reviewCall('rejected', '  Wrong certificate level.  ')}
      select review_notes from public.volunteer_certificates where user_id = (select user_id from certificate_fixture);`);
    expect(result.status).toBe(0);
    expect(result.stdout.trim().split('\n')).toEqual(['rejected', 'Wrong certificate level.']);
  });

  it('(9.0.7 AT2) refuses a rejection with no reason', () => {
    const result = runSql(`${reviewSetup} ${insert()} ${reviewCall('rejected', '   ')}`);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('Enter a reason for rejection');
  });

  it('(9.0.7 AT3) blocks approval when expiry becomes required after upload, but permits rejection', () => {
    const typeChange = 'update public.certification_types set expiry_required = true where id = (select optional_id from certificate_fixture);';
    const missing = insert({ type: 'optional_id', expiry: 'null' });
    const blocked = runSql(`${reviewSetup} ${missing} ${typeChange} ${reviewCall()}`);
    expect(blocked.status).not.toBe(0);
    expect(blocked.stderr).toContain('Expiry date is required. Approval is blocked.');
    const rejected = runSql(`${reviewSetup} ${missing} ${typeChange} ${reviewCall('rejected', 'Missing expiry date')}`);
    expect(rejected.status).toBe(0);
    expect(rejected.stdout.trim()).toBe('rejected');
  });

  it('(9.0.7 AT3) permits no expiry for an optional type', () => {
    const result = runSql(`${reviewSetup} ${insert({ type: 'optional_id', expiry: 'null' })} ${reviewCall()}`);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe('approved');
  });
});

describeDatabase('certificate migration (9.0.6)', () => {
  it('(9.0.6 AT1 deletion) permits a server hard delete and refuses direct client deletion', () => {
    const server = runSql(`${deletionMigration}\n${setup}\n${insert({ status: "'approved'" })}
      set local role service_role;
      delete from public.volunteer_certificates where user_id = (select user_id from certificate_fixture);
      select count(*) from public.volunteer_certificates where user_id = (select user_id from certificate_fixture);`);
    expect(server.status).toBe(0);
    expect(server.stdout.trim()).toBe('0');
    for (const role of ['anon', 'authenticated']) {
      const client = runSql(`${setup} ${insert()} set local role ${role}; delete from public.volunteer_certificates where false;`);
      expect(client.status).not.toBe(0);
      expect(client.stderr).toContain('permission denied');
    }
  });
  it('(9.0.6 AT1) applies twice without losing an entry and keeps the bucket private', () => {
    const result = runSql(`${setup}
      ${insert()}
      ${certificatesMigration}
      select status from public.volunteer_certificates where user_id = (select user_id from certificate_fixture);
      select public::text || '|' || file_size_limit::text || '|' || cardinality(allowed_mime_types)::text
      from storage.buckets where id = 'volunteer-certificates';
      select relrowsecurity from pg_class where oid = 'public.volunteer_certificates'::regclass;
    `);
    expect(result.stderr).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(result.stdout.trim().split('\n')).toEqual(['pending', 'false|15728640|4', 't']);
  });

  it('(9.0.6 AT1) lets the server insert pending proof and refuses client reads and writes', () => {
    const server = runSql(`${setup} set local role service_role; ${insert()}
      select status from public.volunteer_certificates where user_id = (select user_id from certificate_fixture);`);
    expect(server.status).toBe(0);
    expect(server.stdout.trim()).toBe('pending');
    for (const role of ['anon', 'authenticated']) {
      for (const statement of ['select * from public.volunteer_certificates;', insert()]) {
        const client = runSql(`${setup} set local role ${role}; ${statement}`);
        expect(client.status).not.toBe(0);
        expect(client.stderr).toContain('permission denied');
      }
    }
  });

  it.each([
    { issuer: "'   '" }, { issuer: "repeat('a', 201)" }, { issue: 'null' },
    { size: '0' }, { size: '15728641' }, { contentType: "'image/svg+xml'" }, { status: "'unreviewed'" },
  ])('(9.0.6 AT1) refuses invalid certificate data %j', (values) => {
    const result = runSql(`${setup} set local role service_role; ${insert(values)}`);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/violates (check|not-null) constraint/);
  });

  it('(9.0.6 AT2) inserts a renewal without changing the older approval', () => {
    const result = runSql(`${setup} set local role service_role;
      ${insert({ storage: "'owner/old.pdf'", status: "'approved'", expiry: "'2026-11-20'" })}
      ${insert()}
      select status || '|' || expiry_date::text from public.volunteer_certificates
      where user_id = (select user_id from certificate_fixture) order by id;`);
    expect(result.status).toBe(0);
    expect(result.stdout.trim().split('\n')).toEqual(['approved|2026-11-20', 'pending|2027-01-01']);
  });

  it('(9.0.6 AT2) refuses a reused file and leaves the old approval intact', () => {
    const result = runSql(`${setup} set local role service_role;
      ${insert({ status: "'approved'" })}
      do $$ begin
        begin
          ${insert()}
          raise exception 'A duplicate file was accepted.';
        exception when unique_violation then null;
        end;
      end; $$;
      select status from public.volunteer_certificates where user_id = (select user_id from certificate_fixture);`);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe('approved');
  });

  it('(9.0.6 AT3) accepts equal dates and optional expiry but refuses expiry before issue', () => {
    const accepted = runSql(`${setup} set local role service_role;
      ${insert({ expiry: "'2026-01-01'" })}
      ${insert({ type: 'optional_id', expiry: 'null', storage: "'owner/optional.pdf'" })}
      select count(*) from public.volunteer_certificates where user_id = (select user_id from certificate_fixture);`);
    expect(accepted.status).toBe(0);
    expect(accepted.stdout.trim()).toBe('2');
    const refused = runSql(`${setup} set local role service_role; ${insert({ expiry: "'2025-12-31'" })}`);
    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain('violates check constraint');
  });

  it('(9.0.6 AT3) enforces required expiry after the saved type rule changes', () => {
    const required = runSql(`${setup} set local role service_role; ${insert({ expiry: 'null' })}`);
    expect(required.status).not.toBe(0);
    expect(required.stderr).toContain('This certificate type requires an expiry date.');
    const changed = runSql(`${setup}
      update public.certification_types set expiry_required = true where id = (select optional_id from certificate_fixture);
      set local role service_role;
      ${insert({ type: 'optional_id', expiry: 'null' })}`);
    expect(changed.status).not.toBe(0);
    expect(changed.stderr).toContain('This certificate type requires an expiry date.');
  });
});
