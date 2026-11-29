/** @jest-environment node */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { localDatabaseUrl } from '@/test-utils/localDatabaseUrl';

const database = process.env.SUPABASE_LOCAL_DB_URL;
const describeDatabase = process.env.SUPABASE_LOCAL_URL && database ? describe : describe.skip;
const migrations = [
  '20261120173041_remove_unlinked_organization.sql',
  '20261120183510_rename_organization.sql',
  '20261127020000_record_organization_history.sql',
].map((name) => readFileSync(path.join(__dirname, '../../supabase/migrations', name), 'utf8')).join('\n');

function runSql(script: string): string[] {
  const result = spawnSync('psql', [
    localDatabaseUrl(database), '-X', '-w', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1',
  ], {
    input: `begin;\n${migrations}\n${script}\nrollback;\n`,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr);
  return result.stdout.trim().split('\n');
}

const setup = `
  create temporary table removal_actors as
  select gen_random_uuid() as super_user, gen_random_uuid() as admin;
  insert into auth.users (id, email, raw_app_meta_data)
  select actor, actor || '@example.test', '{"role":"admin","authenticated":true}'
  from removal_actors cross join lateral (values (super_user), (admin)) as account(actor);

  update public.people set is_super_user = true
  where id = (select person_id from public.person_logins where auth_user_id = (select super_user from removal_actors));

  create temporary table removal_targets (kind text primary key, id bigint not null);
  with orgs as (
    insert into public.organizations (name)
    select 'F023 ' || kind || ' ' || gen_random_uuid()
    from (values ('unlinked'), ('site'), ('admin'), ('certificate'), ('party')) as target(kind)
    returning id, name
  )
  insert into removal_targets (kind, id)
  select split_part(name, ' ', 2), id from orgs;

  insert into public.sites_pa (namesite, organization_id, is_active, archived_at)
  select 'F023 archived test site ' || gen_random_uuid(), id, false, now()
  from removal_targets where kind = 'site';

  insert into public.organization_admins (organization_id, user_id)
  select id, admin from removal_targets cross join removal_actors where kind = 'admin';

  insert into public.certification_types (organization_id, name)
  select id, 'F023 certificate' from removal_targets where kind = 'certificate';

  with site as (
    insert into public.sites_pa (namesite, is_active)
    values ('F023 work order test site ' || gen_random_uuid(), true) returning id
  ), work_order as (
    insert into public.work_orders (site_id, title) select id, 'F023 test order' from site returning id
  )
  insert into public.work_parties (work_order_id, organization_id, starts_at, ends_at, meeting_point, hazard_briefing)
  select work_order.id, removal_targets.id, now(), now() + interval '1 hour', 'Trailhead', 'Confirm safe footing.'
  from work_order cross join removal_targets where kind = 'party';

  create function pg_temp.try_remove(target bigint, actor uuid) returns text language plpgsql as $$
  begin
    perform public.remove_unlinked_organization(target, actor);
    return 'removed';
  exception when sqlstate 'PT403' or sqlstate 'PT404' or sqlstate 'PT409' then
    return sqlstate;
  end;
  $$;
  create function pg_temp.try_rename(target bigint, new_name text, actor uuid) returns text language plpgsql as $$
  begin
    perform public.rename_organization(target, new_name, actor);
    return 'renamed';
  exception when sqlstate 'PT400' or sqlstate 'PT403' or sqlstate 'PT409' then
    return sqlstate;
  end;
  $$;
  grant select on removal_actors, removal_targets to service_role;
`;

describeDatabase('Manage organizations (F023)', () => {
  it('(F023 AT2) refuses case-insensitive duplicates and allows a case change on the same organization', () => {
    expect(runSql(`
      ${setup}
      set local role service_role;
      select pg_temp.try_rename(target.id, lower(existing.name), super_user)
      from removal_targets as target cross join removal_actors
      join removal_targets as other on other.kind = 'site'
      join public.organizations as existing on existing.id = other.id
      where target.kind = 'unlinked';
      select pg_temp.try_rename(target.id, upper(organization.name), super_user)
      from removal_targets as target cross join removal_actors
      join public.organizations as organization on organization.id = target.id
      where target.kind = 'site';
      select organization.name = upper(organization.name)
      from public.organizations as organization
      join public.sites_pa as site on site.organization_id = organization.id
      where organization.id = (select id from removal_targets where kind = 'site');
    `)).toEqual(['PT409', 'renamed', 't']);
  });

  it('(F023 AT4) refuses rename by an ordinary admin and denies execution by the client roles', () => {
    expect(runSql(`
      ${setup}
      select has_function_privilege('anon', 'public.rename_organization(bigint, text, uuid)', 'execute'),
             has_function_privilege('authenticated', 'public.rename_organization(bigint, text, uuid)', 'execute');
      set local role service_role;
      select pg_temp.try_rename(id, 'Unauthorized rename', admin)
      from removal_targets cross join removal_actors where kind = 'unlinked';
      select name like 'F023 unlinked %' from public.organizations
      where id = (select id from removal_targets where kind = 'unlinked');
    `)).toEqual(['f|f', 'PT403', 't']);
  });

  it('(F023 AT2) removes only the unlinked organization and retains each linked record', () => {
    expect(runSql(`
      ${setup}
      set local role service_role;
      select kind || ':' || pg_temp.try_remove(id, super_user)
      from removal_targets cross join removal_actors order by kind;
      select count(*) from public.organizations where id in (select id from removal_targets);
      select count(*) from public.sites_pa where organization_id = (select id from removal_targets where kind = 'site');
      select count(*) from public.organization_admins where organization_id = (select id from removal_targets where kind = 'admin');
      select count(*) from public.certification_types where organization_id = (select id from removal_targets where kind = 'certificate');
      select count(*) from public.work_parties where organization_id = (select id from removal_targets where kind = 'party');
    `)).toEqual(['admin:PT409', 'certificate:PT409', 'party:PT409', 'site:PT409', 'unlinked:removed', '4', '1', '1', '1', '1']);
  });

  it('(F023 AT4) rejects an approved admin without Super-User access and denies client-role execution', () => {
    expect(runSql(`
      ${setup}
      select has_function_privilege('anon', 'public.remove_unlinked_organization(bigint, uuid)', 'execute'),
             has_function_privilege('authenticated', 'public.remove_unlinked_organization(bigint, uuid)', 'execute');
      set local role service_role;
      select pg_temp.try_remove(id, admin) from removal_targets cross join removal_actors where kind = 'unlinked';
      select count(*) from public.organizations where id = (select id from removal_targets where kind = 'unlinked');
    `)).toEqual(['f|f', 'PT403', '1']);
  });
});

describeDatabase('Record organization history (#546)', () => {
  it('records a rename and a removal and keeps both after the organization is removed', () => {
    expect(runSql(`
      ${setup}
      set local role service_role;
      select pg_temp.try_rename(id, 'F023 renamed ' || id, super_user)
      from removal_targets cross join removal_actors where kind = 'unlinked';
      select pg_temp.try_remove(id, super_user) from removal_targets cross join removal_actors where kind = 'unlinked';
      select count(*) from public.organizations where id = (select id from removal_targets where kind = 'unlinked');
      select history.action
        || '|' || (history.previous_name like 'F023 unlinked %')::text
        || '|' || (history.previous_name = 'F023 renamed ' || target.id)::text
        || '|' || coalesce((history.new_name = 'F023 renamed ' || target.id)::text, 'null')
        || '|' || (history.actor = super_user)::text
        || '|' || (history.created_at is not null)::text
      from public.organization_history as history
      join removal_targets as target on target.id = history.organization_id
      cross join removal_actors
      where target.kind = 'unlinked'
      order by history.id;
    `)).toEqual([
      'renamed', 'removed', '0',
      'rename|true|false|true|true|true',
      'remove|false|true|null|true|true',
    ]);
  });

  it('records nothing for a refused rename or removal, or for an unchanged name', () => {
    expect(runSql(`
      ${setup}
      set local role service_role;
      select pg_temp.try_rename(id, 'Unauthorized rename', admin)
      from removal_targets cross join removal_actors where kind = 'unlinked';
      select pg_temp.try_rename(target.id, lower(existing.name), super_user)
      from removal_targets as target cross join removal_actors
      join removal_targets as other on other.kind = 'site'
      join public.organizations as existing on existing.id = other.id
      where target.kind = 'unlinked';
      select pg_temp.try_rename(id, ' padded', super_user)
      from removal_targets cross join removal_actors where kind = 'unlinked';
      select pg_temp.try_rename(target.id, organization.name, super_user)
      from removal_targets as target cross join removal_actors
      join public.organizations as organization on organization.id = target.id
      where target.kind = 'unlinked';
      select pg_temp.try_remove(id, admin) from removal_targets cross join removal_actors where kind = 'unlinked';
      select pg_temp.try_remove(id, super_user) from removal_targets cross join removal_actors where kind = 'site';
      select count(*) from public.organization_history where organization_id in (select id from removal_targets);
    `)).toEqual(['PT403', 'PT409', 'PT400', 'renamed', 'PT403', 'PT409', '0']);
  });

  it('rolls back the change when the history row cannot be written', () => {
    expect(runSql(`
      ${setup}
      create function pg_temp.reject_history() returns trigger language plpgsql as $$
      begin raise check_violation using message = 'History refused'; end;
      $$;
      create trigger reject_history before insert on public.organization_history
        for each row execute function pg_temp.reject_history();
      create function pg_temp.try_change(statement text) returns text language plpgsql as $$
      begin
        execute statement;
        return 'changed';
      exception when check_violation then
        return sqlstate;
      end;
      $$;
      set local role service_role;
      select pg_temp.try_change(format('select public.rename_organization(%s, %L, %L)', id, 'F023 refused rename', super_user))
      from removal_targets cross join removal_actors where kind = 'unlinked';
      select pg_temp.try_change(format('select public.remove_unlinked_organization(%s, %L)', id, super_user))
      from removal_targets cross join removal_actors where kind = 'unlinked';
      select name like 'F023 unlinked %' from public.organizations
      where id = (select id from removal_targets where kind = 'unlinked');
    `)).toEqual(['23514', '23514', 't']);
  });

  it('keeps the history away from client roles and lets only the server read it', () => {
    expect(runSql(`
      select relrowsecurity from pg_class where oid = 'public.organization_history'::regclass;
      select string_agg(role || ':' || privilege || ':' || has_table_privilege(role::name, 'public.organization_history', privilege)::text, ',' order by role, privilege)
      from (values ('anon'), ('authenticated'), ('service_role')) as roles(role)
      cross join (values ('select'), ('insert'), ('update'), ('delete')) as privileges(privilege);
    `)).toEqual([
      't',
      'anon:delete:false,anon:insert:false,anon:select:false,anon:update:false,'
        + 'authenticated:delete:false,authenticated:insert:false,authenticated:select:false,authenticated:update:false,'
        + 'service_role:delete:false,service_role:insert:false,service_role:select:true,service_role:update:false',
    ]);
  });
});
