/** @jest-environment node */
// #682: reopen_work_order and create_work_order write everything in one transaction. Runs on the
// local Supabase database, inside a transaction that rolls back. Skipped unless SUPABASE_LOCAL_URL is set.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const describeLocal = process.env.SUPABASE_LOCAL_URL ? describe : describe.skip;
const migration = `\\i '${path.join(__dirname, '../../supabase/migrations', '20261128100000_reopen_and_create_work_order_atomically.sql')}'`;
const userId = '68200000-0000-4000-8000-000000000001';
const site = "(select id from public.sites_pa where namesite = '682 site')";
const order = "(select id from public.work_orders where title = '682 order')";
const setup = `
  ${migration}
  insert into auth.users (id, email) values ('${userId}', '682-work-order@example.test');
  insert into public.sites_pa (namesite) values ('682 site'), ('682 other site');
  insert into public.work_orders (site_id, title, status, closed_at) values (${site}, '682 order', 'closed', now());
  insert into public.work_order_assignments (work_order_id, person_id, status, confirmed_at, confirmed_by)
    select ${order}, people.id, 'confirmed', now(), '${userId}' from public.people people where people.auth_user_id = '${userId}';
  insert into public.site_conditions (site_id, category, latitude, longitude, status, description)
    values (${site}, 'other', 53, -113, 'reported', '682 a'), (${site}, 'other', 53, -113, 'reviewed', '682 b'),
           ((select id from public.sites_pa where namesite = '682 other site'), 'other', 53, -113, 'reported', '682 elsewhere');
  set local role service_role;`;
const conditionIds = (...names: string[]) =>
  `array(select id from public.site_conditions where description in (${names.map((name) => `'${name}'`).join(', ')}))`;
const createCall = (ids: string) => `public.create_work_order(${site}, null, 'repair', '682 new order', 'Gate',
  '2026-12-01', 2, array['saw'], '${userId}', ${ids})`;
const state = `select jsonb_build_object(
  'order', (select status from public.work_orders where id = ${order}),
  'assignments', (select jsonb_agg(status) from public.work_order_assignments where work_order_id = ${order}),
  'confirmedAt', (select bool_and(confirmed_at is not null) from public.work_order_assignments where work_order_id = ${order}),
  'newOrders', (select count(*) from public.work_orders where title = '682 new order'),
  'conditions', (select jsonb_object_agg(description, jsonb_build_array(status, work_order_id is not null))
                 from public.site_conditions where description like '682 %'));`;

function runSql(sql: string) {
  const database = new URL(process.env.SUPABASE_LOCAL_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres');
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(database.hostname)) throw new Error('Use a loopback database URL.');
  const result = spawnSync('psql', [database.href, '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'], {
    input: `begin;\n${setup}\n${sql}\nrollback;\n`, encoding: 'utf8',
  });
  if (result.error) throw result.error;
  expect(result.stderr).not.toContain('ERROR');
  expect(result.status).toBe(0);
  return result.stdout.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line));
}

// The forced failure fires after the function has already reset the assignments or linked a condition.
const failOn = (table: string, event: string) => `
  reset role;
  create function pg_temp.fail_write() returns trigger language plpgsql as $$
  begin raise check_violation using message = 'Forced 682 failure'; end; $$;
  create trigger fail_write before ${event} on public.${table} for each row execute function pg_temp.fail_write();
  set local role service_role;`;
const expectForcedFailure = (call: string) => `do $$ begin
    perform ${call};
    raise exception 'Expected failure';
  exception when check_violation then
    if sqlerrm <> 'Forced 682 failure' then raise; end if;
  end; $$;`;

describeLocal('atomic work order writes (#682)', () => {
  it('(#682) reopens the order and returns confirmed people to assigned', () => {
    const [after] = runSql(`select public.reopen_work_order(${order}); ${state}`);
    expect(after).toMatchObject({ order: 'open', assignments: ['assigned'], confirmedAt: false });
  });

  it('(#682) keeps the confirmed assignments when the order update fails', () => {
    const [after] = runSql(`${failOn('work_orders', 'update')}
      ${expectForcedFailure(`public.reopen_work_order(${order})`)}
      ${state}`);
    expect(after).toMatchObject({ order: 'closed', assignments: ['confirmed'], confirmedAt: true });
  });

  it('(#682) refuses to reopen an order that is not closed', () => {
    const [after] = runSql(`update public.work_orders set status = 'open' where id = ${order};
      do $$ begin
        perform public.reopen_work_order(${order});
        raise exception 'Expected failure';
      exception when others then
        if sqlstate <> 'PT409' then raise; end if;
      end; $$;
      ${state}`);
    expect(after).toMatchObject({ order: 'open', assignments: ['confirmed'] });
  });

  it('(#682, US 10.0.4 AT2) creates the order and links its conditions together', () => {
    const [after] = runSql(`do $$ begin perform ${createCall(conditionIds('682 a', '682 b'))}; end; $$; ${state}`);
    expect(after).toMatchObject({
      newOrders: 1,
      conditions: { '682 a': ['in_work_order', true], '682 b': ['in_work_order', true], '682 elsewhere': ['reported', false] },
    });
  });

  it('(#682, US 10.0.4 AT2) saves no order and links nothing when one condition cannot be linked', () => {
    const [after] = runSql(`do $$ begin
        perform ${createCall(conditionIds('682 a', '682 elsewhere'))};
        raise exception 'Expected failure';
      exception when others then
        if sqlstate <> 'PT409' then raise; end if;
      end; $$;
      ${state}`);
    expect(after).toMatchObject({
      newOrders: 0,
      conditions: { '682 a': ['reported', false], '682 b': ['reviewed', false], '682 elsewhere': ['reported', false] },
    });
  });

  it('(#682, US 10.0.4 AT2) saves no order when the condition update fails', () => {
    const [after] = runSql(`${failOn('site_conditions', 'update')}
      ${expectForcedFailure(createCall(conditionIds('682 a')))}
      ${state}`);
    expect(after).toMatchObject({ newOrders: 0, conditions: { '682 a': ['reported', false] } });
  });
});
