/** @jest-environment node */
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const database = process.env.SUPABASE_LOCAL_DB_URL;
const describeDatabase = process.env.SUPABASE_LOCAL_URL && database ? describe : describe.skip;
const migration = path.join(__dirname, '../../supabase/migrations/20261112010000_create_work_parties.sql');

function runSql(script: string) {
  const target = database ? new URL(database) : null;
  if (!target || !['postgres:', 'postgresql:'].includes(target.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) || target.search) {
    throw new Error('Use a loopback PostgreSQL URL for the work party database tests.');
  }
  const result = spawnSync('psql', [target.href, '-X', '-w', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'], {
    input: `begin;\n\\i '${migration}'\n${script}\nrollback;\n`,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return result;
}

const setup = `
  create temporary table work_party_fixture as
  with organization as (
    insert into public.organizations (name) values ('Work party date test') returning id
  ), site as (
    insert into public.sites_pa (namesite, organization_id, is_active)
    select 'Work party date test site', id, true from organization returning id
  ), work_order as (
    insert into public.work_orders (site_id, title, target_date)
    select id, 'Repair test sign', current_date from site returning id
  ), account as (
    insert into auth.users (id) values (gen_random_uuid()) returning id
  ), membership as (
    insert into public.organization_admins (organization_id, user_id)
    select organization.id, account.id from organization cross join account
    returning organization_id, user_id
  ), certificate as (
    insert into public.certification_types (organization_id, name)
    select id, 'Standard First Aid' from organization returning id
  )
  select work_order.id as order_id, membership.organization_id, membership.user_id, certificate.id as certificate_id
  from work_order cross join membership cross join certificate;
  grant select on work_party_fixture to service_role;`;

function schedule(startsAt: string, endsAt: string): string {
  return `select public.schedule_work_party(
    order_id, organization_id, user_id, '${startsAt}', '${endsAt}', 'Test trailhead', 'Test hazard briefing',
    jsonb_build_array(jsonb_build_object('role', 'first_aider', 'spots', 1, 'certificateTypeIds', jsonb_build_array(certificate_id)))
  ) from work_party_fixture;`;
}

describeDatabase('work party migration (11.0.1)', () => {
  it('(11.0.1 AT1) applies twice and saves distinct Edmonton dates on the same order', () => {
    const result = runSql(`
      \\i '${migration}'
      ${setup}
      set local role service_role;
      ${schedule('2026-01-02T06:30Z', '2026-01-02T08:00Z')}
      ${schedule('2026-11-15T06:30Z', '2026-11-15T08:00Z')}
      select string_agg(starts_on::text, ',' order by starts_on)
      from public.work_parties where work_order_id = (select order_id from work_party_fixture);
    `);
    expect(result.stderr).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(result.stdout.trim().split('\n').at(-1)).toBe('2026-01-01,2026-11-15');
  });

  it('(11.0.1 AT1) refuses two parties on the same Edmonton date across UTC midnight', () => {
    const result = runSql(`
      ${setup}
      set local role service_role;
      ${schedule('2026-11-15T07:00Z', '2026-11-15T08:00Z')}
      ${schedule('2026-11-16T05:30Z', '2026-11-16T06:30Z')}
    `);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('duplicate key value violates unique constraint "work_parties_order_day_key"');
  });
});
