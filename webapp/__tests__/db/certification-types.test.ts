/**
 * @jest-environment node
 */
// US 9.0.4 AT3: the certification type name is unique within an organization, ignoring letter case.
// Runs on a REAL local Supabase, not mocks. Skipped unless SUPABASE_LOCAL_URL is set. It needs `psql`
// on the PATH. Each script applies the PoC migration and the certification migration twice inside
// begin ... rollback, so it also checks that a second run does not fail and leaves the database unchanged.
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
  return { ok: result.status === 0, out: result.stdout, err: result.stderr };
}

const setup = `
  ${migration('20261102000000_create_poc_sites_assets_conditions.sql')}
  ${migration('20261110010000_create_certification_types.sql')}
  ${migration('20261110010000_create_certification_types.sql')}
  insert into public.organizations (name) values ('Certification probe one'), ('Certification probe two');
  insert into public.certification_types (organization_id, name)
  select id, 'Chainsaw Level 3' from public.organizations where name = 'Certification probe one';`;
const organization = (name: string) => `(select id from public.organizations where name = '${name}')`;

describeDb('certification types unique name (9.0.4 AT3)', () => {
  it('(9.0.4 AT3) accepts a distinct name and the same name in another organization', () => {
    const { ok, out, err } = runSql(`${setup}
      insert into public.certification_types (organization_id, name) values
        (${organization('Certification probe one')}, 'Chainsaw Level 2'),
        (${organization('Certification probe two')}, 'chainsaw level 3');
      select count(*) from public.certification_types where name ilike 'chainsaw level _';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.trim()).toBe('3');
  });

  it('(9.0.4 AT3) refuses a name that differs only in letter case in the same organization', () => {
    const { ok, err } = runSql(`${setup}
      insert into public.certification_types (organization_id, name)
      values (${organization('Certification probe one')}, 'chainsaw LEVEL 3');`);
    expect(ok).toBe(false);
    expect(err).toContain('certification_types_organization_name_key');
  });
});
