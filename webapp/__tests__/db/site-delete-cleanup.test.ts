/** @jest-environment node */
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

const describeLocal = process.env.SUPABASE_LOCAL_URL ? describe : describe.skip;
const migration = (name: string) => `\\i '${path.join(__dirname, '../../supabase/migrations', name)}'`;
const userId = '41800000-0000-4000-8000-000000000002';
const target = "(select id from public.sites_pa where namesite = '418 delete target')";
const other = "(select id from public.sites_pa where namesite = '418 retained site')";
const followups = migration('20261127000000_site_delete_cleanup_followups.sql');
const setup = `
  ${migration("20261120180000_complete_site_delete_impact.sql")}
  ${followups}
  insert into auth.users (id, email) values ('${userId}', '418-cleanup@example.test');
  insert into public.organizations (name) values ('418 organization');
  insert into public.sites_pa (namesite, archived_at) values ('418 delete target', now()), ('418 retained site', now());
  insert into public.work_orders (site_id, title) values (${target}, '418 order'), (${other}, '418 retained order');
  insert into public.work_order_assignments (work_order_id, person_id, photo_path)
    select orders.id, people.id, case when orders.site_id = ${target} then '418/after.jpg' else '418/shared.jpg' end
    from public.work_orders orders cross join public.people people
    where orders.title in ('418 order', '418 retained order') and people.auth_user_id = '${userId}';
  insert into public.site_conditions (site_id, category, latitude, longitude, photo_path, resolved_photo_path)
    values (${target}, 'other', 53, -113, '418/original.jpg', '418/after.jpg'),
           (${target}, 'other', 53, -113, '418/shared.jpg', '418/after.jpg');
  insert into public.work_parties (work_order_id, organization_id, starts_at, ends_at, meeting_point, hazard_briefing)
    select orders.id, organizations.id, '2026-12-01T10:00:00Z', '2026-12-01T12:00:00Z', 'Gate', 'Ice'
    from public.work_orders orders cross join public.organizations organizations
    where orders.title in ('418 order', '418 retained order') and organizations.name = '418 organization';
  insert into public.work_party_roles (work_party_id, role, spots)
    select parties.id, 'general_labourer', 2 from public.work_parties parties
    join public.work_orders orders on orders.id = parties.work_order_id
    where orders.title in ('418 order', '418 retained order');
  insert into public.certification_types (organization_id, name)
    select id, '418 certificate' from public.organizations where name = '418 organization';
  insert into public.work_party_role_certificates (work_party_role_id, certification_type_id)
    select roles.id, certificates.id from public.work_party_roles roles
    join public.work_parties parties on parties.id = roles.work_party_id
    join public.work_orders orders on orders.id = parties.work_order_id
    cross join public.certification_types certificates
    where orders.title in ('418 order', '418 retained order') and certificates.name = '418 certificate';
  insert into public.work_party_role_signups (work_party_role_id, user_id)
    select roles.id, '${userId}' from public.work_party_roles roles
    join public.work_parties parties on parties.id = roles.work_party_id
    join public.work_orders orders on orders.id = parties.work_order_id
    where orders.title in ('418 order', '418 retained order');`;

function databaseArguments() {
  const database = new URL(process.env.SUPABASE_LOCAL_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres');
  if (!['postgres:', 'postgresql:'].includes(database.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(database.hostname) || database.search) {
    throw new Error('Use a loopback PostgreSQL URL for the site delete tests.');
  }
  return [database.href, '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'];
}

function runSql(sql: string, rollback = true) {
  const result = spawnSync('psql', databaseArguments(), {
    input: rollback ? `begin;\n${sql}\nrollback;\n` : sql, encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return { status: result.status, output: result.stdout.trim(), error: result.stderr };
}

function sqlSession() {
  const process = spawn('psql', databaseArguments());
  let output = '';
  let error = '';
  process.stdout.on('data', (chunk: Buffer) => { output += chunk.toString(); });
  process.stderr.on('data', (chunk: Buffer) => { error += chunk.toString(); });
  const finished = new Promise<{ status: number | null; output: string; error: string }>((resolve, reject) => {
    process.once('error', reject);
    process.once('close', (status) => resolve({ status, output, error }));
  });
  const waitFor = (marker: string) => new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => { clean(); reject(new Error(`Missing database marker: ${marker}. ${error}`)); }, 8000);
    const clean = () => {
      clearTimeout(timer);
      process.stdout.off('data', check);
      process.off('close', ended);
    };
    const check = () => { if (output.includes(marker)) { clean(); resolve(); } };
    const ended = () => { clean(); reject(new Error(`Database ended before ${marker}: ${error}`)); };
    process.stdout.on('data', check);
    process.once('close', ended);
    check();
  });
  return { process, finished, waitFor };
}

const extraCounts = {
  workOrderAssignmentCount: 1,
  workPartyCount: 1,
  workPartyRoleCount: 1,
  workPartyRoleCertificateCount: 1,
  workPartyRoleSignupCount: 1,
  conditionPhotoCount: 2,
};

// Ordinary cases roll back. Two-session cases commit disposable local fixtures and clean them in finally.
describeLocal('complete site delete impact (#418)', () => {
  it('counts every work order dependent and distinct unshared photos (2.0.4 AT2)', () => {
    const result = runSql(`${setup}
      set local role service_role;
      select public.get_site_delete_impact(${target});`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(JSON.parse(result.output)).toMatchObject(extraCounts);
  });

  it('queues only unshared photos and removes every dependent in the same transaction (2.0.4 AT3)', () => {
    const result = runSql(`${setup}
      select id as target_order from public.work_orders where title = '418 order' \\gset
      select parties.id as target_party, roles.id as target_role
        from public.work_parties parties join public.work_party_roles roles on roles.work_party_id = parties.id
        where parties.work_order_id = :'target_order'::bigint \\gset
      set local role service_role;
      select public.permanently_delete_site(${target});
      select jsonb_build_object(
        'photos', (select jsonb_agg(photo_path order by photo_path) from public.site_photo_cleanup),
        'orderGone', not exists (select 1 from public.work_orders where id = :'target_order'::bigint),
        'assignmentsGone', not exists (select 1 from public.work_order_assignments where work_order_id = :'target_order'::bigint),
        'partyGone', not exists (select 1 from public.work_parties where id = :'target_party'::bigint),
        'rolesGone', not exists (select 1 from public.work_party_roles where id = :'target_role'::bigint),
        'requirementsGone', not exists (select 1 from public.work_party_role_certificates where work_party_role_id = :'target_role'::bigint),
        'signupsGone', not exists (select 1 from public.work_party_role_signups where work_party_role_id = :'target_role'::bigint),
        'certificateKept', exists (select 1 from public.certification_types where name = '418 certificate'),
        'otherImpact', public.get_site_delete_impact(${other}));`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    const [impact, after] = result.output.split('\n').map((line) => JSON.parse(line));
    expect(impact).toMatchObject(extraCounts);
    expect(after).toMatchObject({
      photos: ['418/after.jpg', '418/original.jpg'],
      orderGone: true, assignmentsGone: true, partyGone: true, rolesGone: true,
      requirementsGone: true, signupsGone: true, certificateKept: true,
      otherImpact: { ...extraCounts, conditionPhotoCount: 1 },
    });
  });

  it('rolls back the site delete if the cleanup job cannot be saved (2.0.4 AT4)', () => {
    const result = runSql(`${setup}
      create function pg_temp.reject_photo_cleanup() returns trigger language plpgsql as $$
      begin raise check_violation using message = 'Forced cleanup failure'; end; $$;
      create trigger reject_photo_cleanup before insert on public.site_photo_cleanup
        for each row execute function pg_temp.reject_photo_cleanup();
      do $$ begin
        perform public.permanently_delete_site(${target});
        raise exception 'Expected failure';
      exception when check_violation then
        if sqlerrm <> 'Forced cleanup failure' then raise; end if;
      end; $$;
      select public.get_site_delete_impact(${target});
      select count(*) from public.site_photo_cleanup;`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    const [impact, queued] = result.output.split('\n');
    expect(JSON.parse(impact)).toMatchObject(extraCounts);
    expect(queued).toBe('0');
  });

  it.each([false, true])('refuses reuse of a queued photo, including after cleanup: %s (2.0.4 AT4)', (completed) => {
    const result = runSql(`${setup}
      select public.permanently_delete_site(${target});
      ${completed ? 'update public.site_photo_cleanup set completed_at = now();' : ''}
      set local role service_role;
      insert into public.site_conditions (site_id, category, latitude, longitude, photo_path)
        values (${other}, 'other', 53, -113, '418/original.jpg');`);
    expect(result.status).not.toBe(0);
    expect(result.error).toContain('This photo belongs to a deleted site. Upload a new photo.');
  });

  it.each(['close', 'delete'] as const)(
    'rejects a conflicting work order %s without deadlocking the site delete (2.0.4 AT4)', async (action) => {
      const prepared = runSql(`begin;
        ${setup}
        update public.site_conditions set work_order_id = (select id from public.work_orders where title = '418 order'),
          resolved_photo_path = null
          where site_id = ${target};
        update public.work_order_assignments set status = 'reported_done',
          completed_condition_ids = array(select id from public.site_conditions where site_id = ${target})
          where work_order_id = (select id from public.work_orders where title = '418 order');
        ${action === 'delete' ? `
          update public.work_orders set status = 'closed' where site_id = ${target};
          update public.site_conditions set resolved_photo_path = '418/after.jpg' where site_id = ${target};` : ''}
        select id, site_id from public.work_orders where title = '418 order';
        commit;`, false);
      expect(prepared.error).not.toContain('ERROR');
      expect(prepared.status).toBe(0);
      const [orderId, siteId] = prepared.output.split('|').map(Number);
      const sessions: ReturnType<typeof sqlSession>[] = [];
      try {
        const writer = sqlSession();
        sessions.push(writer);
        writer.process.stdin.write(`begin; set local statement_timeout = '5s';
          \\set VERBOSITY verbose
          select id from public.work_orders where id = ${orderId} for update;
          select 'order_locked';\n`);
        await writer.waitFor('order_locked');
        const deleter = sqlSession();
        sessions.push(deleter);
        // #637: the guard conflicts with the delete lock that permanently_delete_site takes, not the row lock.
        deleter.process.stdin.write(`begin; set local statement_timeout = '5s';
          select pg_advisory_xact_lock(hashtextextended('site-delete:' || ${siteId}, 0));
          select id from public.sites_pa where id = ${siteId} for update;
          select 'site_locked';\n`);
        await deleter.waitFor('site_locked');
        deleter.process.stdin.end(`select public.permanently_delete_site(${siteId}); commit;\n`);
        writer.process.stdin.end(`select public.${action === 'close' ? 'close_work_order' : 'delete_work_order'}(${orderId}, '${userId}'); commit;\n`);
        const [writeResult, deleteResult] = await Promise.all([writer.finished, deleter.finished]);
        expect(writeResult.status).not.toBe(0);
        expect(writeResult.error).toContain('PT409');
        expect(writeResult.error).toContain('The site is being changed. Reload and try again.');
        expect(writeResult.error).not.toContain('deadlock detected');
        expect(deleteResult.error).not.toContain('ERROR');
        expect(deleteResult.status).toBe(0);
        const saved = runSql(`select exists (select 1 from public.sites_pa where id = ${siteId}),
          (select count(*) from public.site_photo_cleanup where photo_path in ('418/original.jpg', '418/after.jpg'));`);
        expect(saved.status).toBe(0);
        expect(saved.output).toBe('f|2');
      } finally {
        for (const session of sessions) {
          if (!session.process.stdin.writableEnded) session.process.stdin.end('rollback;\n');
        }
        await Promise.allSettled(sessions.map((session) => session.finished));
        const cleanup = runSql(`
          delete from public.site_photo_cleanup where photo_path like '418/%';
          delete from public.sites_pa where namesite in ('418 delete target', '418 retained site');
          delete from public.organizations where name = '418 organization';
          delete from auth.users where id = '${userId}';`, false);
        expect(cleanup.error).not.toContain('ERROR');
        expect(cleanup.status).toBe(0);
      }
    }, 20000,
  );

  it('works with all optional PoC tables absent (2.0.4 AT2)', () => {
    const optional = ['site_assets', 'site_conditions', 'work_order_time_entries', 'work_orders',
      'work_order_assignments', 'work_parties', 'work_party_roles', 'work_party_role_certificates', 'work_party_role_signups'];
    const result = runSql(`
      ${optional.map((table) => `alter table public.${table} rename to ${table}_418_hidden;`).join('\n')}
      ${migration('20261120180000_complete_site_delete_impact.sql')}
      ${followups}
      insert into public.sites_pa (namesite, archived_at) values ('418 delete target', now());
      set local role service_role;
      select public.permanently_delete_site(${target});`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(JSON.parse(result.output)).toMatchObject(Object.fromEntries(Object.keys(extraCounts).map((key) => [key, 0])));
  });

  it('can apply the migration twice without losing pending jobs (2.0.4 AT3)', () => {
    const result = runSql(`${setup}
      select public.permanently_delete_site(${target});
      ${migration('20261120180000_complete_site_delete_impact.sql')}
      ${followups}
      select count(*) from public.site_photo_cleanup where completed_at is null;`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(result.output.split('\n').at(-1)).toBe('2');
  });

  it('grants only the cleanup operations needed by the service role (2.0.4 AT2)', () => {
    const result = runSql(`${migration('20261120180000_complete_site_delete_impact.sql')}
      ${followups}
      select has_table_privilege('service_role', 'public.site_photo_cleanup', 'SELECT'),
        has_table_privilege('service_role', 'public.site_photo_cleanup', 'INSERT'),
        has_table_privilege('service_role', 'public.site_photo_cleanup', 'UPDATE'),
        has_table_privilege('service_role', 'public.site_photo_cleanup', 'DELETE'),
        has_function_privilege('anon', 'public.get_site_delete_photo_paths(bigint)', 'EXECUTE'),
        has_function_privilege('authenticated', 'public.is_site_delete_photo_referenced(text,bigint)', 'EXECUTE'),
        has_function_privilege('authenticated', 'public.site_delete_photos_referenced(text[])', 'EXECUTE'),
        has_function_privilege('anon', 'public.complete_site_photo_cleanup(text,text[])', 'EXECUTE');`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(result.output).toBe('t|t|t|f|f|f|f|f');
  });

  it.each([
    'select * from public.site_photo_cleanup',
    "select public.get_site_delete_photo_paths(1)",
    "select public.is_site_delete_photo_referenced('418/photo.jpg')",
    "select public.site_delete_photos_referenced(array['418/photo.jpg'])",
    "select public.site_delete_gpx_referenced(array['418/track.gpx'])",
    "select public.complete_site_photo_cleanup('gpx-tracks', array['418/photo.jpg'])",
    'select public.permanently_delete_site(1)',
  ])('keeps cleanup data and functions private: %s (2.0.4 AT2 failure)', (query) => {
    const result = runSql(`${migration('20261120180000_complete_site_delete_impact.sql')}
      ${followups}
      set local role authenticated; ${query};`);
    expect(result.status).not.toBe(0);
    expect(result.error).toContain('permission denied');
  });

  it('(#630) queues the GPX files of a deleted site for the GPX bucket and can finish them', () => {
    const result = runSql(`${setup}
      insert into public.gpx_tracks (site_id, user_id, storage_path, original_file_name, track_point_count)
        values (${target}, '${userId}', '${userId}/630-upload/deleted.gpx', 'deleted.gpx', 2),
               (${other}, '${userId}', '${userId}/630-upload/kept.gpx', 'kept.gpx', 2);
      set local role service_role;
      select public.permanently_delete_site(${target});
      select jsonb_build_object(
        'gpx', (select jsonb_agg(photo_path) from public.site_photo_cleanup where bucket = 'gpx-tracks'),
        'photos', (select jsonb_agg(photo_path order by photo_path) from public.site_photo_cleanup
          where bucket = 'site-condition-photos'),
        'tracksLeft', (select jsonb_agg(storage_path) from public.gpx_tracks where storage_path like '${userId}/630-upload/%'));
      select public.complete_site_photo_cleanup('gpx-tracks', array['${userId}/630-upload/deleted.gpx']);
      select jsonb_build_object(
        'gpxPending', (select count(*) from public.site_photo_cleanup where bucket = 'gpx-tracks' and completed_at is null),
        'photosPending', (select count(*) from public.site_photo_cleanup
          where bucket = 'site-condition-photos' and completed_at is null));`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    const [impact, queued, finished] = result.output.split('\n').filter(Boolean).map((line) => JSON.parse(line));
    expect(impact).toMatchObject({ gpxTrackCount: 1 });
    expect(queued).toEqual({
      gpx: [`${userId}/630-upload/deleted.gpx`],
      photos: ['418/after.jpg', '418/original.jpg'],
      tracksLeft: [`${userId}/630-upload/kept.gpx`],
    });
    expect(finished).toEqual({ gpxPending: 0, photosPending: 2 });
  });

  it('(#630) returns only the GPX paths that a track row still uses, in one call', () => {
    const result = runSql(`${setup}
      insert into public.gpx_tracks (site_id, user_id, storage_path, original_file_name, track_point_count)
        values (${other}, '${userId}', '${userId}/630-upload/kept.gpx', 'kept.gpx', 2);
      set local role service_role;
      select to_jsonb(public.site_delete_gpx_referenced(
        array['${userId}/630-upload/kept.gpx', '${userId}/630-upload/gone.gpx']));`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(JSON.parse(result.output.split('\n').at(-1) ?? '[]')).toEqual([`${userId}/630-upload/kept.gpx`]);
  });

  it('(#622) returns only the paths that a row still references, in one call', () => {
    const result = runSql(`${setup}
      select public.permanently_delete_site(${target});
      set local role service_role;
      select to_jsonb(public.site_delete_photos_referenced(
        array['418/shared.jpg', '418/after.jpg', '418/original.jpg', '418/never-used.jpg']));`);
    expect(result.error).not.toContain('ERROR');
    expect(result.status).toBe(0);
    expect(new Set(JSON.parse(result.output.split('\n').at(-1) ?? '[]'))).toEqual(new Set(['418/shared.jpg']));
  });

  it('(#637) saves a condition photo while the site is being archived, without PT409', async () => {
    const prepared = runSql(`begin;
      ${migration('20261120180000_complete_site_delete_impact.sql')}
      ${followups}
      insert into public.sites_pa (namesite) values ('637 archive target');
      select id from public.sites_pa where namesite = '637 archive target';
      commit;`, false);
    expect(prepared.error).not.toContain('ERROR');
    expect(prepared.status).toBe(0);
    const siteId = Number(prepared.output.split('\n').at(-1));
    const sessions: ReturnType<typeof sqlSession>[] = [];
    try {
      const archiver = sqlSession();
      sessions.push(archiver);
      archiver.process.stdin.write(`begin; set local statement_timeout = '10s';
        select public.archive_site(${siteId}) is not null;
        select 'site_archived';\n`);
      await archiver.waitFor('site_archived');
      const writer = sqlSession();
      sessions.push(writer);
      writer.process.stdin.end(`begin; set local statement_timeout = '10s'; set local role service_role;
        insert into public.site_conditions (site_id, category, latitude, longitude, photo_path)
          values (${siteId}, 'other', 53, -113, '637/during-archive.jpg');
        commit;
        select 'photo_saved';\n`);
      // Hold the archive lock longer than the one-second retry of 20261126000000.
      archiver.process.stdin.end(`select pg_sleep(2.5); commit;\n`);
      const [archiveResult, writeResult] = await Promise.all([archiver.finished, writer.finished]);
      expect(archiveResult.error).not.toContain('ERROR');
      expect(archiveResult.status).toBe(0);
      expect(writeResult.error).not.toContain('PT409');
      expect(writeResult.error).not.toContain('ERROR');
      expect(writeResult.status).toBe(0);
      expect(writeResult.output).toContain('photo_saved');
      const saved = runSql(`select (select archived_at is not null from public.sites_pa where id = ${siteId}),
        (select count(*) from public.site_conditions where site_id = ${siteId} and photo_path = '637/during-archive.jpg');`);
      expect(saved.status).toBe(0);
      expect(saved.output).toBe('t|1');
    } finally {
      for (const session of sessions) {
        if (!session.process.stdin.writableEnded) session.process.stdin.end('rollback;\n');
      }
      await Promise.allSettled(sessions.map((session) => session.finished));
      const cleanup = runSql(`delete from public.sites_pa where namesite = '637 archive target';`, false);
      expect(cleanup.error).not.toContain('ERROR');
      expect(cleanup.status).toBe(0);
    }
  }, 20000);

});
