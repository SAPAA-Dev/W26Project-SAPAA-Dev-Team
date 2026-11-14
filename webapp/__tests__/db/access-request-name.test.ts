/**
 * @jest-environment node
 */
// F005 (#474): the name typed during registration must reach the person record of the applicant,
// and must not touch another person. This checks 20261112000000_save_access_request_name.sql.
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

const applicantId = '47447470-0000-4000-8000-000000000001';
const otherId = '47447470-0000-4000-8000-000000000002';
const applicantEmail = 'name-applicant@example.test';

// The name migration runs twice to show that a second run is safe.
const setup = `
  ${migration('20261004000000_create_user_model.sql')}
  ${migration('20261108000000_person_identity.sql')}
  ${migration('20261106000000_create_access_requests.sql')}
  ${migration('20261106030000_bind_access_request_email.sql')}
  ${migration('20261107010000_limit_access_request_reads.sql')}
  ${migration('20261110020000_manage_access_terms.sql')}
  ${migration('20261112000000_save_access_request_name.sql')}
  ${migration('20261112000000_save_access_request_name.sql')}
  insert into auth.users (id, email, raw_user_meta_data) values
    ('${applicantId}', '${applicantEmail}', '{"full_name":"Provider Name"}'::jsonb),
    ('${otherId}', 'name-other@example.test', '{"full_name":"Other Person"}'::jsonb);
  set local role service_role;`;

const submit = (fullName: string) => `public.submit_access_request(
  1, '${applicantId}', '${applicantEmail}', '${fullName}', null, 'Current SAPAA Member', null)`;
const personName = (userId: string) => `
  select p.display_name from public.people as p
    join public.person_logins as l on l.person_id = p.id
   where l.auth_user_id = '${userId}';`;

describeDb('access request name (F005, #474)', () => {
  it('(5.0.5 AT13) writes the typed name to the person linked to the applicant', () => {
    const { ok, out, err } = runSql(`${setup}
      select request_status from ${submit('  Corrected Name  ')};
      ${personName(applicantId)};`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['pending', 'Corrected Name']);
  });

  it('(5.0.5 AT13 failure) leaves another person with a different name', () => {
    const { ok, out, err } = runSql(`${setup}
      select request_status from ${submit('Corrected Name')};
      ${personName(otherId)};`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['pending', 'Other Person']);
  });

  it('(5.0.5 AT13) keeps the name inside the people.display_name limit', () => {
    const longName = 'a'.repeat(30);
    const { ok, out, err } = runSql(`${setup}
      select request_status from ${submit(longName)};
      select length(display_name), display_name = repeat('a', 29) from public.people as p
        join public.person_logins as l on l.person_id = p.id
       where l.auth_user_id = '${applicantId}';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['pending', '29|t']);
  });

  it('(5.0.5 AT13 failure) changes no person when the login has no person link', () => {
    const { ok, out, err } = runSql(`${setup}
      reset role;
      delete from public.person_logins where auth_user_id = '${applicantId}';
      set local role service_role;
      select request_status from ${submit('Corrected Name')};
      ${personName(otherId)}
      select count(*) from public.people where display_name = 'Corrected Name';`);
    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['pending', 'Other Person', '0']);
  });

  it('(5.0.5 AT13 failure) a duplicate submit that loses the insert does not replace the saved name', () => {
    // The trigger emulates the other connection that wins the insert after this call reads the
    // request table. The losing call returns already_submitted and must not write its own name.
    const raceWinner = `
      create or replace function public.emulate_race_winner() returns trigger
      language plpgsql as $f$
      begin
        if new.full_name = 'Second Name' and pg_trigger_depth() = 1 then
          insert into public.access_requests
            (user_id, email, full_name, phone, reason, other_details, terms_version)
          values (new.user_id, new.email, 'First Name', new.phone, new.reason,
                  new.other_details, new.terms_version);
          update public.people as person
             set display_name = 'First Name'
           where person.id = (select login.person_id from public.person_logins as login
                               where login.auth_user_id = new.user_id);
          return null;
        end if;
        return new;
      end;
      $f$;
      create trigger emulate_race_winner before insert on public.access_requests
        for each row execute function public.emulate_race_winner();`;

    const { ok, out, err } = runSql(`${setup}
      reset role;
      ${raceWinner}
      set local role service_role;
      select already_submitted from ${submit('Second Name')};
      select full_name from public.access_requests where user_id = '${applicantId}';
      ${personName(applicantId)};`);

    expect(err).not.toContain('ERROR');
    expect(ok).toBe(true);
    expect(out.split('\n')).toEqual(['t', 'First Name', 'First Name']);
  });
});
