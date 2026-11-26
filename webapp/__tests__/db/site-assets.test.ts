/** @jest-environment node */
// The two-session tests must commit the migration so both connections can call it. They leave
// update_site_asset installed in the configured local database and remove their site fixtures.
// Skipped unless SUPABASE_LOCAL_URL (set by `npm run test:db`) and a loopback SUPABASE_LOCAL_DB_URL are set.
import { execFile, spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const database = process.env.SUPABASE_LOCAL_DB_URL;
const describeDatabase = process.env.SUPABASE_LOCAL_URL && database ? describe : describe.skip;
const migration = path.join(__dirname, '../../supabase/migrations/20261120200000_update_site_asset.sql');

function databaseArguments(): string[] {
  const target = database ? new URL(database) : null;
  if (!target || !['postgres:', 'postgresql:'].includes(target.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) || target.search) {
    throw new Error('Use a loopback PostgreSQL URL for the asset database tests.');
  }
  return [target.href, '-X', '-w', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'];
}

function runSql(script: string) {
  const result = spawnSync('psql', databaseArguments(), { input: script, encoding: 'utf8' });
  if (result.error) throw result.error;
  return result;
}

function startLockedTransaction(script: string, holdOpen = false) {
  const transaction = spawn('psql', databaseArguments());
  let output = '';
  const ready = new Promise<void>((resolve, reject) => {
    transaction.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString();
      if (output.includes('locked')) resolve();
    });
    transaction.on('error', reject);
    transaction.on('close', () => reject(new Error('The transaction ended before taking its lock.')));
  });
  const finished = new Promise<number | null>((resolve, reject) => {
    transaction.on('close', resolve);
    transaction.on('error', reject);
  });
  if (holdOpen) transaction.stdin.write(script);
  else transaction.stdin.end(script);
  return {
    ready,
    finished,
    finish: (tail: string) => {
      if (!transaction.stdin.destroyed && !transaction.stdin.writableEnded) transaction.stdin.end(tail);
    },
  };
}

function runSqlInParallel(script: string) {
  return new Promise<{ succeeded: boolean; stderr: string }>((resolve) => {
    execFile('psql', [...databaseArguments(), '-c', script], { timeout: 10000 }, (error, _stdout, stderr) => {
      resolve({ succeeded: !error, stderr });
    });
  });
}

async function waitForSiteLock(holder: string, waiter: string) {
  const deadline = Date.now() + 5000;
  do {
    const activity = runSql(`select exists (
      select 1 from pg_stat_activity as blocked, pg_stat_activity as locker
      where blocked.application_name = '${waiter}' and locker.application_name = '${holder}'
      and locker.pid = any(pg_blocking_pids(blocked.pid))
    );`);
    expect(activity.status).toBe(0);
    if (activity.stdout.trim() === 't') return;
    await delay(50);
  } while (Date.now() < deadline);
  throw new Error('The competing edit never waited for the first transaction to release the site lock.');
}

const fixture = `
  create temporary table asset_fixture as
  with site as (
    insert into public.sites_pa (namesite) values ('Asset edit test ' || gen_random_uuid()) returning id
  ), root as (
    insert into public.site_assets (site_id, kind, name, lock_status, latitude, longitude)
    select id, 'gate', 'Root', 'locked', 53, -113 from site returning id
  ), child as (
    insert into public.site_assets (site_id, parent_asset_id, kind, name)
    select site.id, root.id, 'building', 'Child' from site cross join root returning id
  ), grandchild as (
    insert into public.site_assets (site_id, parent_asset_id, kind, name)
    select site.id, child.id, 'trail', 'Grandchild' from site cross join child returning id
  ), other_site as (
    insert into public.sites_pa (namesite) values ('Other asset edit test ' || gen_random_uuid()) returning id
  ), other_asset as (
    insert into public.site_assets (site_id, kind) select id, 'gate' from other_site returning id
  )
  select site.id as site_id, root.id as root_id, child.id as child_id, grandchild.id as grandchild_id,
    other_site.id as other_site_id, other_asset.id as other_id
  from site cross join root cross join child cross join grandchild cross join other_site cross join other_asset;`;
const updateRoot = (patch: string) => `select name, notes from public.update_site_asset(
  (select site_id from asset_fixture), (select root_id from asset_fixture), ${patch});`;
const setup = `begin;\n\\i '${migration}'\n${fixture}\n`;

describeDatabase('asset editing database (#365 AT1)', () => {
  it('(#365 AT1) applies twice, changes supplied fields and preserves omitted values and metadata', () => {
    const result = runSql(`${setup}
      \\i '${migration}'
      create temporary table original_asset as select * from public.site_assets where id = (select root_id from asset_fixture);
      ${updateRoot(`'{"name":"West gate"}'`)}
      select asset.name, asset.lock_status, asset.latitude, asset.longitude,
        asset.created_at = original.created_at and asset.created_by is not distinct from original.created_by
      from public.site_assets asset join original_asset original on asset.id = original.id;
      rollback;`);
    expect(result.status).toBe(0);
    expect(result.stderr).not.toContain('ERROR');
    expect(result.stdout.trim().split('\n').at(-1)).toBe('West gate|locked|53|-113|t');
  });

  it('(#365 AT1) clears optional fields and can detach a child', () => {
    const result = runSql(`${setup}
      ${updateRoot(`'{"lock_status":null,"latitude":null,"longitude":null}'`)}
      select parent_asset_id is null from public.update_site_asset(
        (select site_id from asset_fixture), (select child_id from asset_fixture), '{"parent_asset_id":null}');
      select lock_status is null and latitude is null and longitude is null
        from public.site_assets where id = (select root_id from asset_fixture);
      rollback;`);
    expect(result.status).toBe(0);
    expect(result.stdout.trim().split('\n').slice(-2)).toEqual(['t', 't']);
  });

  it.each(['root_id', 'child_id', 'grandchild_id', 'other_id'])(
    '(#365 AT1) refuses an invalid parent %s and rolls back the edit', (parent) => {
      const result = runSql(`${setup}
        do $$ begin
          perform public.update_site_asset((select site_id from asset_fixture), (select root_id from asset_fixture),
            jsonb_build_object('name', 'Unsaved', 'parent_asset_id', (select ${parent} from asset_fixture)));
          raise exception 'Invalid parent accepted';
        exception when sqlstate 'PT400' then null;
        end $$;
        select name, parent_asset_id is null from public.site_assets where id = (select root_id from asset_fixture);
        rollback;`);
      expect(result.status).toBe(0);
      expect(result.stdout.trim()).toBe('Root|t');
    },
  );

  it.each([
    ['empty patch', `(select root_id from asset_fixture)`, `'{}'`, 'Send at least one field to change.'],
    ['missing asset', `(select other_id from asset_fixture)`, `'{"name":"Unsaved"}'`, 'Asset not found at this site.'],
    ['half location', `(select root_id from asset_fixture)`, `'{"latitude":null}'`, 'Give both latitude and longitude, or neither.'],
    ['immutable field', `(select root_id from asset_fixture)`, `'{"site_id":999}'`, 'Send only the asset fields to change.'],
  ])('(#365 AT1) rejects %s', (_label, assetId, patch, error) => {
    const result = runSql(`${setup}
      select * from public.update_site_asset((select site_id from asset_fixture), ${assetId}, ${patch});
      rollback;`);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(error);
  });

  it('(#365 AT1) grants execution only to the service role', () => {
    const result = runSql(`${setup}
      select has_function_privilege('service_role', 'public.update_site_asset(bigint,bigint,jsonb)', 'EXECUTE'),
        has_function_privilege('anon', 'public.update_site_asset(bigint,bigint,jsonb)', 'EXECUTE'),
        has_function_privilege('authenticated', 'public.update_site_asset(bigint,bigint,jsonb)', 'EXECUTE');
      rollback;`);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe('t|f|f');
  });

  it('(#365 AT1) permits new assets and conditions while an edit holds the site lock', async () => {
    const created = runSql(`${setup}
      select site_id, root_id, other_site_id from asset_fixture;
      commit;`);
    expect(created.status).toBe(0);
    const [siteId, rootId, otherSiteId] = created.stdout.trim().split('|').map(Number);
    try {
      const edit = startLockedTransaction(`begin;
        select id from public.update_site_asset(${siteId}, ${rootId}, '{"notes":"Lock check"}');
        select 'locked';
        select pg_sleep(0.5);
        commit;`);
      await edit.ready;
      const inserted = runSql(`begin;
        set local lock_timeout = '100ms';
        insert into public.site_assets (site_id, kind, name) values (${siteId}, 'sign', 'New sign');
        insert into public.site_conditions (site_id, category, latitude, longitude)
          values (${siteId}, 'other', 53, -113);
        rollback;`);
      expect(await edit.finished).toBe(0);
      expect(inserted.status).toBe(0);
      expect(inserted.stderr).not.toContain('ERROR');
    } finally {
      runSql(`delete from public.sites_pa where id in (${siteId}, ${otherSiteId});`);
    }
  });

  it('(#365 AT1, S5-AST-11) waits for the site lock before rejecting a concurrent parent cycle', async () => {
    const created = runSql(`${setup}
      select site_id, root_id, child_id, other_site_id from asset_fixture;
      commit;`);
    expect(created.status).toBe(0);
    const [siteId, rootId, childId, otherSiteId] = created.stdout.trim().split('|').map(Number);
    const holder = `asset-lock-holder-${siteId}`;
    const waiter = `asset-lock-waiter-${siteId}`;
    let first: ReturnType<typeof startLockedTransaction> | undefined;
    let second: ReturnType<typeof runSqlInParallel> | undefined;
    try {
      // Both directions are initially valid. Lock only the site until PostgreSQL
      // reports the competing edit is waiting, before taking any asset locks.
      expect(runSql(`update public.site_assets set parent_asset_id = null where id = ${childId};`).status).toBe(0);
      first = startLockedTransaction(`set application_name = '${holder}';
        begin;
        set local idle_in_transaction_session_timeout = '10s';
        select 1 from public.sites_pa where id = ${siteId} for no key update;
        select 'locked';
      `, true);
      await first.ready;
      second = runSqlInParallel(`set application_name = '${waiter}';
        select id from public.update_site_asset(${siteId}, ${rootId}, '{"parent_asset_id":${childId}}');`);
      await waitForSiteLock(holder, waiter);
      first.finish(`
        select id from public.update_site_asset(${siteId}, ${childId}, '{"parent_asset_id":${rootId}}');
        commit;`);
      expect(await first.finished).toBe(0);
      const refused = await second;
      expect(refused.succeeded).toBe(false);
      expect(refused.stderr).toContain('An asset cannot belong to itself or one of its children.');
      const saved = runSql(`select root.parent_asset_id is null, child.parent_asset_id = root.id
        from public.site_assets as root, public.site_assets as child
        where root.id = ${rootId} and child.id = ${childId};`);
      expect(saved.stdout.trim()).toBe('t|t');
    } finally {
      first?.finish('rollback;');
      await Promise.allSettled([first?.finished, second]);
      runSql(`delete from public.sites_pa where id in (${siteId}, ${otherSiteId});`);
    }
  }, 15000);
});
