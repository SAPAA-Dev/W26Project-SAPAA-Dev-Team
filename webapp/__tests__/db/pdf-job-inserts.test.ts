/** @jest-environment node */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { localDatabaseUrl } from '@/test-utils/localDatabaseUrl';

const databaseUrl = process.env.SUPABASE_LOCAL_DB_URL;
const describeDatabase = databaseUrl ? describe : describe.skip;
const migrationPath = path.join(__dirname, '../../supabase/migrations/20261116000000_restrict_pdf_job_inserts.sql');
const ownerId = '65656565-6565-4565-8565-656565656565';
const otherId = '76767676-7676-4767-8767-767676767676';
const jobId = '87878787-8787-4787-8787-878787878787';

describe('PDF job database test guard', () => {
  const local = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

  it('(7.0.1 AT2) returns a validated PostgreSQL URL for loopback', () => {
    expect(localDatabaseUrl(` ${local} `, {})).toBe(local);
    expect(localDatabaseUrl('postgres://[::1]:54322/local%23database', {}))
      .toBe('postgres://[::1]:54322/local%23database');
  });

  it.each([
    [`${local}?hostaddr=10.0.0.5`, {}],
    [`${local}?host=db.example.com`, {}],
    [`${local}?service=prod`, {}],
    [`${local}#?hostaddr=10.0.0.5&dbname=postgres`, {}],
    [`${local}#`, {}],
    [`${local}?`, {}],
    ['https://localhost/postgres', {}],
    [local, { PGHOSTADDR: '10.0.0.5' }],
    [local, { PGSERVICE: 'prod' }],
    ['postgresql://postgres@db.example.com:5432/postgres', {}],
    [undefined, {}],
  ])('(7.0.1 AT2) refuses %s with %j before psql runs', (url, env) => {
    expect(() => localDatabaseUrl(url, env)).toThrow('A local SUPABASE_LOCAL_DB_URL is required');
  });
});

function runSql(script: string) {
  const result = spawnSync('psql', [localDatabaseUrl(databaseUrl), '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'], {
    input: `begin;\n${script}\nrollback;\n`, encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return { status: result.status, output: result.stdout.trim(), error: result.stderr };
}

const setup = `
  insert into auth.users (id, email) values
    ('${ownerId}', 'pdf-job-owner@example.test'),
    ('${otherId}', 'pdf-job-other@example.test');
  grant select, insert on public."S26_pdf_jobs" to authenticated;
  grant insert (created_by, mode, request_payload, status, storage_path, error)
    on public."S26_pdf_jobs" to public, anon, authenticated;
  drop policy if exists "Users can create their PDF jobs" on public."S26_pdf_jobs";
  create policy "Users can create their PDF jobs"
    on public."S26_pdf_jobs" for insert to authenticated
    with check (created_by = (select auth.uid()));`;
const applyMigration = `\\i '${migrationPath}'`;
const asOwner = `set local role authenticated;
  set local request.jwt.claims = '{"sub":"${ownerId}","role":"authenticated","app_metadata":{"role":"steward","authenticated":true}}';`;
const forgedInsert = `insert into public."S26_pdf_jobs"
  (created_by, mode, request_payload, status, storage_path, error)
  values ('${ownerId}', 'x', '{}', 'complete', 'inspections/hidden/photo.jpg', null);`;

describeDatabase('PDF job insert permissions', () => {
  it('(7.0.1 AT2) reproduces a forged completed job with the old grant and policy', () => {
    const result = runSql(`${setup}\n${asOwner}\n${forgedInsert}
      select storage_path from public."S26_pdf_jobs" where created_by = '${ownerId}';`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(result.output).toBe('inspections/hidden/photo.jpg');
  });

  it('(7.0.1 AT2) refuses the same insert after the migration', () => {
    const result = runSql(`${setup}\n${applyMigration}\n${asOwner}\n${forgedInsert}`);
    expect(result.status).not.toBe(0);
    expect(result.error).toContain('permission denied for table S26_pdf_jobs');
  });

  it('(7.0.1 AT2) refuses a direct pending insert after the migration', () => {
    const result = runSql(`${setup}\n${applyMigration}\n${asOwner}
      insert into public."S26_pdf_jobs" (created_by, mode, request_payload)
      values ('${ownerId}', 'single', '{}');`);
    expect(result.status).not.toBe(0);
    expect(result.error).toContain('permission denied for table S26_pdf_jobs');
  });

  it.each(['anon', 'authenticated'])('(7.0.1 AT2) removes table and column write grants for %s', (role) => {
    const result = runSql(`${setup}
      grant update, delete on public."S26_pdf_jobs" to ${role};
      grant update (status, storage_path) on public."S26_pdf_jobs" to ${role};
      ${applyMigration}\n${applyMigration}
      select has_table_privilege('${role}', 'public."S26_pdf_jobs"', 'INSERT'),
        has_any_column_privilege('${role}', 'public."S26_pdf_jobs"', 'INSERT'),
        has_table_privilege('${role}', 'public."S26_pdf_jobs"', 'UPDATE'),
        has_any_column_privilege('${role}', 'public."S26_pdf_jobs"', 'UPDATE'),
        has_table_privilege('${role}', 'public."S26_pdf_jobs"', 'DELETE');`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(result.output).toBe('f|f|f|f|f');
  });

  it('(7.0.1 AT1) permits the service-role insert and keeps owner-only reads', () => {
    const result = runSql(`${setup}\n${applyMigration}
      set local role service_role;
      insert into public."S26_pdf_jobs" (id, created_by, mode, request_payload)
      values ('${jobId}', '${ownerId}', 'single', '{}')
      returning status, storage_path is null, error is null;
      reset role;
      ${asOwner}
      select id from public."S26_pdf_jobs" where id = '${jobId}';
      set local request.jwt.claims = '{"sub":"${otherId}","role":"authenticated"}';
      select count(*) from public."S26_pdf_jobs" where id = '${jobId}';`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(result.output.split('\n')).toEqual(['pending|t|t', jobId, '0']);
  });
});
