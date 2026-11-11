/**
 * @jest-environment node
 */
// US 1.0.7 (F016): membership administration (levels, custom fields, groups, notes, roster, merge,
// dashboard) on a REAL local Supabase, not mocks. Skipped unless SUPABASE_LOCAL_URL is set. Run with
// `npm run test:db -- --runInBand` after `supabase start` and after 20261108000200_membership_admin.sql is applied.
// Every row this file makes carries a random tag and is deleted in afterAll.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const localUrl = process.env.SUPABASE_LOCAL_URL;
const describeDb = localUrl ? describe : describe.skip;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const PASSWORD = 'f016-local-only-Passw0rd';
const dbUrl = process.env.SUPABASE_LOCAL_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

interface Login {
  userId: string;
  email: string;
  personId: number;
}

describeDb('membership administration on the local Supabase (1.0.7 MA)', () => {
  const hex = randomBytes(3).toString('hex');
  const tag = `ma-${hex}`; // display names and group names
  const keyTag = `ma${hex}`; // level codes and field keys must be lower case without a hyphen
  let url: string;
  let anonKey: string;
  let service: SupabaseClient;
  let admin: Login;
  const userIds: string[] = [];

  // Throws on an error, so the data that comes back is never null.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function must(query: PromiseLike<{ data: any; error: unknown }>): Promise<{ data: any }> {
    const result = await query;
    if (result.error) throw new Error(JSON.stringify(result.error));
    return result;
  }

  async function newLogin(name: string, role = 'steward', approved = true): Promise<Login> {
    const email = `${tag}-${randomBytes(4).toString('hex')}@example.test`;
    const { data, error } = await service.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
      app_metadata: { role, authenticated: approved },
      user_metadata: { full_name: `${tag} ${name}` },
    });
    if (error) throw error;
    userIds.push(data.user.id);
    const { data: link } = await must(service.from('person_logins').select('person_id').eq('auth_user_id', data.user.id).single());
    return { userId: data.user.id, email, personId: link.person_id };
  }

  async function signIn(login: Login): Promise<SupabaseClient> {
    const client = createClient(url, anonKey, options);
    const { error } = await client.auth.signInWithPassword({ email: login.email, password: PASSWORD });
    if (error) throw error;
    return client;
  }

  const rpc = (name: string, args: Record<string, unknown>) => service.rpc(name, { ...args, p_actor: admin.userId });
  const personOf = async (id: number) => (await must(service.from('people').select('*').eq('id', id).single())).data;

  /** A person with no login, made by the same function the admin screen calls. */
  async function newLoginless(name: string): Promise<number> {
    const { data } = await must(
      rpc('create_person', { p_display_name: `${tag} ${name}`, p_person_type: 'individual', p_email: null, p_reason: 'Imported' })
    );
    return data;
  }

  let counter = 0;
  const nextName = (prefix: string) => `${prefix}_${++counter}`;

  async function newLevel(patch: Record<string, unknown> = {}): Promise<string> {
    const code = `${keyTag}_${nextName('lv')}`;
    await must(service.from('membership_levels').insert({ code, name: `${tag} level`, renewal_months: 12, ...patch }));
    return code;
  }

  async function newField(patch: Record<string, unknown> = {}): Promise<{ id: number; key: string }> {
    const key = `${keyTag}_${nextName('f')}`;
    const { data } = await must(
      service
        .from('person_field_definitions')
        .insert({ key, label: `${tag} field`, field_type: 'text', visibility: 'admin', ...patch })
        .select('id')
        .single()
    );
    return { id: data.id, key };
  }

  async function newGroup(patch: Record<string, unknown> = {}): Promise<number> {
    const { data } = await must(
      service
        .from('person_groups')
        .insert({ name: `${tag} ${nextName('group')}`, kind: 'committee', ...patch })
        .select('id')
        .single()
    );
    return data.id;
  }

  const setValue = (personId: number, fieldId: number, value: unknown) =>
    must(service.from('person_field_values').upsert({ person_id: personId, field_id: fieldId, value }));
  const addToGroup = (groupId: number, personId: number, role: string | null = null) =>
    must(service.from('person_group_members').insert({ group_id: groupId, person_id: personId, role }));
  const addNote = async (personId: number, body: string): Promise<number> =>
    (await must(service.from('person_notes').insert({ person_id: personId, body }).select('id').single())).data.id;

  beforeAll(async () => {
    const status = dotenv.parse(
      execFileSync('npx', ['--no-install', 'supabase', 'status', '-o', 'env'], {
        cwd: path.join(__dirname, '../..'),
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'inherit'],
      })
    );
    url = status.API_URL;
    anonKey = status.PUBLISHABLE_KEY || status.ANON_KEY;
    expect(url.replace(/\/$/, '')).toBe(localUrl!.replace(/\/$/, ''));
    service = createClient(url, status.SERVICE_ROLE_KEY || status.SECRET_KEY, options);
    admin = await newLogin('Admin', 'admin');
    // 1.0.7 FA-2: only a Super-User merges people and undoes a merge.
    await must(service.from('people').update({ is_super_user: true }).eq('id', admin.personId));
  }, 60_000);

  afterAll(async () => {
    if (!service) return;
    const { data: people } = await service.from('people').select('id').like('display_name', `${tag}%`);
    const ids = (people ?? []).map((row: { id: number }) => row.id);
    const { data: groups } = await service.from('person_groups').select('id').like('name', `${tag}%`);
    const groupIds = (groups ?? []).map((row: { id: number }) => row.id);
    if (ids.length) {
      await service.from('person_notes').delete().in('person_id', ids);
      await service.from('person_field_values').delete().in('person_id', ids);
      await service.from('person_group_members').delete().in('person_id', ids);
      await service.from('person_terms_acceptances').delete().in('person_id', ids);
      await service.from('person_emails').delete().in('person_id', ids);
      const touching = `person_id.in.(${ids.join(',')}),other_person_id.in.(${ids.join(',')})`;
      await service.from('person_identity_log').delete().not('undoes', 'is', null).or(touching);
      await service.from('person_identity_log').delete().or(touching);
      await service.from('people').update({ branched_from: null }).in('id', ids);
    }
    if (groupIds.length) await service.from('person_groups').delete().in('id', groupIds);
    await service.from('person_field_definitions').delete().like('key', `${keyTag}%`);
    for (const id of userIds) await service.auth.admin.deleteUser(id);
    for (let pass = 0; pass < 3 && ids.length; pass++) {
      await service.from('people').delete().in('id', ids).not('merged_into', 'is', null);
      await service.from('people').delete().in('id', ids).is('merged_into', null);
    }
    await service.from('membership_levels').delete().like('code', `${keyTag}%`);
  }, 60_000);

  // ---- levels ----

  it('(1.0.7 MA-levels) the five original levels are seeded with their labels and renewal', async () => {
    const { data } = await must(
      service.from('membership_levels').select('code, name, renewal_months, grace_days, active, shown_in_roster, colour').in('code', ['paid_annual', 'in_kind_annual', 'lifetime', 'invited_guest', 'goa_staff'])
    );
    const byCode = Object.fromEntries(data.map((row: { code: string }) => [row.code, row]));
    expect(Object.keys(byCode).sort()).toEqual(['goa_staff', 'in_kind_annual', 'invited_guest', 'lifetime', 'paid_annual']);
    expect(byCode.paid_annual).toMatchObject({ name: 'Paid annual', renewal_months: 12, grace_days: 30, active: true, shown_in_roster: true, colour: 'forest' });
    expect(byCode.in_kind_annual).toMatchObject({ name: 'In-kind annual', renewal_months: 12 });
    expect(byCode.lifetime).toMatchObject({ name: 'Lifetime', renewal_months: null });
    expect(byCode.invited_guest).toMatchObject({ name: 'Invited guest', renewal_months: 12 });
    expect(byCode.goa_staff).toMatchObject({ name: 'GoA staff', renewal_months: 12 });
  });

  it('(1.0.7 MA-levels) an admin level takes every setting and a person can be given it', async () => {
    const code = await newLevel({
      description: 'Founding circle', renewal_months: null, grace_days: 0, requires_approval: true, active: true,
      shown_in_roster: false, colour: 'honey', sort_order: 9,
    });
    const { data } = await must(service.from('membership_levels').select('*').eq('code', code).single());
    expect(data).toMatchObject({ renewal_months: null, grace_days: 0, requires_approval: true, shown_in_roster: false, colour: 'honey', sort_order: 9 });
    const person = await newLoginless('Level holder');
    await must(service.from('people').update({ membership_type: code }).eq('id', person));
    expect((await personOf(person)).membership_type).toBe(code);
  });

  it.each([
    ['a code with a capital letter', { code: 'BadCode' }],
    ['a code that starts with a digit', { code: '1abc' }],
    ['a one character code', { code: 'a' }],
    ['a code with a hyphen', { code: 'a-bc' }],
    ['an empty name', { name: '   ' }],
    ['a name over 60 characters', { name: 'x'.repeat(61) }],
    ['a description over 500 characters', { description: 'x'.repeat(501) }],
    ['a colour outside the list', { colour: 'purple' }],
    ['a grace period over 365 days', { grace_days: 366 }],
    ['a negative grace period', { grace_days: -1 }],
    ['a renewal of 0 months', { renewal_months: 0 }],
  ])('(1.0.7 MA-levels) refuses %s', async (_label, patch) => {
    const { error } = await service.from('membership_levels').insert({ code: `${keyTag}_bad`, name: 'Bad', renewal_months: 12, ...patch });
    expect(error?.code).toBe('23514');
  });

  it('(1.0.7 MA-levels) a level code is unique', async () => {
    const code = await newLevel();
    const { error } = await service.from('membership_levels').insert({ code, name: 'Again' });
    expect(error?.code).toBe('23505');
  });

  it('(1.0.7 MA-levels) a person cannot have a level that does not exist', async () => {
    const person = await newLoginless('No such level');
    const { error } = await service.from('people').update({ membership_type: 'gold' }).eq('id', person);
    expect(error?.code).toBe('23503');
  });

  it('(1.0.7 MA-levels) a level in use cannot be deleted, an unused one can, and a changed code follows', async () => {
    const used = await newLevel();
    const person = await newLoginless('Uses level');
    await must(service.from('people').update({ membership_type: used }).eq('id', person));
    const refused = await service.from('membership_levels').delete().eq('code', used);
    expect(refused.error?.code).toBe('23503');

    const renamed = `${keyTag}_renamed`;
    await must(service.from('membership_levels').update({ code: renamed }).eq('code', used));
    expect((await personOf(person)).membership_type).toBe(renamed);

    const spare = await newLevel();
    expect((await service.from('membership_levels').delete().eq('code', spare)).error).toBeNull();
  });

  it('(1.0.7 MA-levels) a member reads the active levels only and cannot change any', async () => {
    const active = await newLevel();
    const inactive = await newLevel({ active: false });
    const member = await newLogin('Level reader');
    const client = await signIn(member);
    const { data, error } = await client.from('membership_levels').select('code').in('code', [active, inactive]);
    expect(error).toBeNull();
    expect(data).toEqual([{ code: active }]);
    expect((await client.from('membership_levels').insert({ code: `${keyTag}_mine`, name: 'Mine' })).error?.code).toBe('42501');
    expect((await client.from('membership_levels').update({ name: 'Hacked' }).eq('code', active)).error?.code).toBe('42501');
    const anonymous = await createClient(url, anonKey, options).from('membership_levels').select('code');
    expect(anonymous.error?.code).toBe('42501');
  });

  // ---- custom fields ----

  it('(1.0.7 MA-fields) every field type is accepted, and select fields keep their options', async () => {
    for (const field_type of ['text', 'long_text', 'number', 'date', 'checkbox', 'url', 'email', 'phone']) {
      await newField({ field_type });
    }
    const select = await newField({ field_type: 'select', options: ['Red', 'Blue'], visibility: 'roster', member_editable: true, applies_to: ['individual', 'household'] });
    await newField({ field_type: 'multi_select', options: ['A'] });
    const { data } = await must(service.from('person_field_definitions').select('*').eq('id', select.id).single());
    expect(data).toMatchObject({ options: ['Red', 'Blue'], visibility: 'roster', member_editable: true, applies_to: ['individual', 'household'], required: false, archived: false });
  });

  it.each([
    ['a key with a capital letter', { key: 'BadKey' }],
    ['a key with a hyphen', { key: 'bad-key' }],
    ['a label over 80 characters', { label: 'x'.repeat(81) }],
    ['an empty label', { label: ' ' }],
    ['a help text over 300 characters', { help_text: 'x'.repeat(301) }],
    ['a field type outside the list', { field_type: 'file' }],
    ['a visibility outside the list', { visibility: 'public' }],
    ['a select with no options', { field_type: 'select' }],
    ['a select with an empty option list', { field_type: 'select', options: [] }],
    ['a select with a blank option', { field_type: 'select', options: ['A', ' '] }],
    ['a select option over 80 characters', { field_type: 'multi_select', options: ['x'.repeat(81)] }],
    ['a select with 51 options', { field_type: 'select', options: Array.from({ length: 51 }, (_, i) => `o${i}`) }],
    ['options on a text field', { field_type: 'text', options: ['A'] }],
    ['an applies-to value that is not a person type', { applies_to: ['family'] }],
    ['an empty applies-to list', { applies_to: [] }],
  ])('(1.0.7 MA-fields) refuses %s', async (_label, patch) => {
    const { error } = await service
      .from('person_field_definitions')
      .insert({ key: `${keyTag}_bad`, label: 'Bad', field_type: 'text', visibility: 'admin', ...patch });
    expect(error?.code).toBe('23514');
  });

  it('(1.0.7 MA-fields) a field key is unique', async () => {
    const field = await newField();
    const { error } = await service.from('person_field_definitions').insert({ key: field.key, label: 'Again', field_type: 'text' });
    expect(error?.code).toBe('23505');
  });

  it('(1.0.7 MA-fields) a person has one value per field, of a basic json type', async () => {
    const field = await newField({ field_type: 'multi_select', options: ['A', 'B'] });
    const person = await newLoginless('Values');
    await setValue(person, field.id, ['A', 'B']);
    await setValue(person, field.id, ['B']);
    const { data } = await must(service.from('person_field_values').select('value, updated_at').eq('person_id', person));
    expect(data).toHaveLength(1);
    expect(data[0].value).toEqual(['B']);
    for (const value of ['text', 42, true, false]) await setValue(person, (await newField()).id, value);

    expect((await service.from('person_field_values').insert({ person_id: person, field_id: field.id, value: ['A'] })).error?.code).toBe('23505');
    expect((await service.from('person_field_values').upsert({ person_id: person, field_id: field.id, value: null })).error?.code).toBe('23502');
    expect((await service.from('person_field_values').upsert({ person_id: person, field_id: field.id, value: { a: 1 } })).error?.code).toBe('23514');
    expect((await service.from('person_field_values').upsert({ person_id: person, field_id: 999999999, value: 'x' })).error?.code).toBe('23503');
  });

  it('(1.0.7 MA-fields) a member reads only their own values of member and roster fields that are not archived', async () => {
    const member = await newLogin('Field reader');
    const other = await newLogin('Other reader');
    const adminOnly = await newField({ visibility: 'admin' });
    const memberField = await newField({ visibility: 'member' });
    const rosterField = await newField({ visibility: 'roster' });
    const archived = await newField({ visibility: 'member', archived: true });
    for (const field of [adminOnly, memberField, rosterField, archived]) {
      await setValue(member.personId, field.id, `mine ${field.key}`);
      await setValue(other.personId, field.id, `theirs ${field.key}`);
    }
    const client = await signIn(member);
    const { data, error } = await client
      .from('person_field_values')
      .select('field_id, value')
      .in('field_id', [adminOnly.id, memberField.id, rosterField.id, archived.id]);
    expect(error).toBeNull();
    expect(data!.map((row) => row.field_id).sort()).toEqual([memberField.id, rosterField.id].sort());
    expect(data!.every((row) => String(row.value).startsWith('mine'))).toBe(true);
  });

  it('(1.0.7 MA-fields) a member cannot write values or read, change or add definitions', async () => {
    const member = await newLogin('Field writer');
    const field = await newField({ visibility: 'member', member_editable: true });
    await setValue(member.personId, field.id, 'before');
    const client = await signIn(member);
    expect((await client.from('person_field_values').update({ value: 'after' }).eq('person_id', member.personId)).error?.code).toBe('42501');
    expect((await client.from('person_field_values').insert({ person_id: member.personId, field_id: field.id, value: 'x' })).error?.code).toBe('42501');
    expect((await client.from('person_field_definitions').select('id')).error?.code).toBe('42501');
    expect((await client.from('person_field_definitions').insert({ key: `${keyTag}_mine`, label: 'Mine', field_type: 'text' })).error?.code).toBe('42501');
    const { data } = await must(service.from('person_field_values').select('value').eq('person_id', member.personId).eq('field_id', field.id));
    expect(data).toEqual([{ value: 'before' }]);
  });

  // ---- member since, level changed ----

  const edmontonToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Edmonton' });

  it('(1.0.7 MA-levels) the first level sets member_since to today, and every change of level stamps level_changed_at', async () => {
    const person = await newLoginless('Since');
    expect(await personOf(person)).toMatchObject({ member_since: null, level_changed_at: null });
    await must(service.from('people').update({ membership_type: 'paid_annual' }).eq('id', person));
    const first = await personOf(person);
    expect(first.member_since).toBe(edmontonToday());
    expect(first.level_changed_at).toBeTruthy();

    await new Promise((resolve) => setTimeout(resolve, 20));
    await must(service.from('people').update({ membership_type: 'lifetime' }).eq('id', person));
    const second = await personOf(person);
    expect(new Date(second.level_changed_at).getTime()).toBeGreaterThan(new Date(first.level_changed_at).getTime());
    expect(second.member_since).toBe(first.member_since);
  });

  it('(1.0.7 MA-levels) member_since and level_changed_at are not touched by other edits, an unchanged level, a removed level or a renamed level code', async () => {
    const code = await newLevel();
    const person = await newLoginless('Since kept');
    await must(service.from('people').update({ membership_type: code, member_since: '2015-03-01' }).eq('id', person));
    const set = await personOf(person);
    // An earlier member_since is kept when the level is first set.
    expect(set.member_since).toBe('2015-03-01');

    await must(service.from('people').update({ pronouns: 'they/them' }).eq('id', person));
    await must(service.from('people').update({ membership_type: code }).eq('id', person));
    expect((await personOf(person)).level_changed_at).toBe(set.level_changed_at);

    const renamed = `${keyTag}_since_renamed`;
    await must(service.from('membership_levels').update({ code: renamed }).eq('code', code));
    expect((await personOf(person)).level_changed_at).toBe(set.level_changed_at);

    await must(service.from('people').update({ membership_type: null }).eq('id', person));
    const removed = await personOf(person);
    expect(removed.member_since).toBe('2015-03-01');
    expect(removed.level_changed_at).not.toBe(set.level_changed_at);
    // Getting a level again does not move member_since.
    await must(service.from('people').update({ membership_type: 'goa_staff' }).eq('id', person));
    expect((await personOf(person)).member_since).toBe('2015-03-01');
  });

  it('(1.0.7 MA-merge) a merge fills a blank member_since from the loser, keeps the survivor\'s own, and the undo blanks only what was filled', async () => {
    const blank = await newLoginless('Since blank');
    const dated = await newLoginless('Since dated');
    const other = await newLoginless('Since other');
    await must(service.from('people').update({ membership_type: 'paid_annual', member_since: '2010-05-05' }).eq('id', dated));
    await must(service.from('people').update({ membership_type: 'paid_annual', member_since: '2020-06-06' }).eq('id', other));

    const { data: logId } = await must(rpc('merge_people', { p_survivor: blank, p_loser: dated, p_reason: 'Same person' }));
    expect((await personOf(blank)).member_since).toBe('2010-05-05');
    const { data: entry } = await must(service.from('person_identity_log').select('moved').eq('id', logId).single());
    expect(entry.moved.filled).toMatchObject({ member_since: '2010-05-05', membership_type: 'paid_annual' });
    await must(rpc('undo_identity_action', { p_log_id: logId, p_reason: 'Not the same person' }));
    expect(await personOf(blank)).toMatchObject({ member_since: null, membership_type: null });
    expect((await personOf(dated)).member_since).toBe('2010-05-05');

    // Both set: the survivor keeps its own date.
    await must(service.from('people').update({ membership_type: 'paid_annual', member_since: '2018-01-01' }).eq('id', blank));
    await must(rpc('merge_people', { p_survivor: blank, p_loser: other, p_reason: 'Same person' }));
    expect((await personOf(blank)).member_since).toBe('2018-01-01');
  });

  // ---- groups ----

  it('(1.0.7 MA-groups) a group takes a kind and visibility, and a person joins it once with a role', async () => {
    const person = await newLoginless('Chair');
    const group = await newGroup({ kind: 'team', description: 'Bog team', visible_to_members: false });
    const { data } = await must(service.from('person_groups').select('*').eq('id', group).single());
    expect(data).toMatchObject({ kind: 'team', visible_to_members: false, archived: false, description: 'Bog team' });

    await addToGroup(group, person, 'Chair');
    const { data: row } = await must(service.from('person_group_members').select('role, joined_at, added_by').eq('group_id', group).eq('person_id', person).single());
    expect(row.role).toBe('Chair');
    expect(row.joined_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect((await service.from('person_group_members').insert({ group_id: group, person_id: person })).error?.code).toBe('23505');
  });

  it.each([
    ['an empty name', { name: ' ' }],
    ['a name over 80 characters', { name: 'x'.repeat(81) }],
    ['a description over 500 characters', { description: 'x'.repeat(501) }],
    ['a kind outside the list', { kind: 'club' }],
  ])('(1.0.7 MA-groups) refuses a group with %s', async (_label, patch) => {
    const { error } = await service.from('person_groups').insert({ name: `${tag} bad`, kind: 'committee', ...patch });
    expect(error?.code).toBe('23514');
  });

  it('(1.0.7 MA-groups) a group name is unique, a role is at most 60 characters, and the person must exist', async () => {
    const group = await newGroup();
    const { data } = await must(service.from('person_groups').select('name').eq('id', group).single());
    expect((await service.from('person_groups').insert({ name: data.name })).error?.code).toBe('23505');
    const person = await newLoginless('Long role');
    expect((await service.from('person_group_members').insert({ group_id: group, person_id: person, role: 'x'.repeat(61) })).error?.code).toBe('23514');
    expect((await service.from('person_group_members').insert({ group_id: group, person_id: 999999999 })).error?.code).toBe('23503');
    expect((await service.from('person_group_members').insert({ group_id: 999999999, person_id: person })).error?.code).toBe('23503');
  });

  it('(1.0.7 MA-groups) a member sees the groups meant for members and their own memberships in them', async () => {
    const member = await newLogin('Group reader');
    const other = await newLogin('Group other');
    const open = await newGroup({ visible_to_members: true });
    const hidden = await newGroup({ visible_to_members: false });
    const archived = await newGroup({ visible_to_members: true, archived: true });
    for (const group of [open, hidden, archived]) {
      await addToGroup(group, member.personId, 'Member');
      await addToGroup(group, other.personId);
    }
    const client = await signIn(member);
    const groups = await client.from('person_groups').select('id').in('id', [open, hidden, archived]);
    expect(groups.error).toBeNull();
    expect(groups.data).toEqual([{ id: open }]);
    const mine = await client.from('person_group_members').select('group_id, person_id').in('group_id', [open, hidden, archived]);
    expect(mine.data).toEqual([{ group_id: open, person_id: member.personId }]);
    expect((await client.from('person_group_members').insert({ group_id: open, person_id: member.personId + 1 })).error?.code).toBe('42501');
    expect((await client.from('person_groups').update({ name: 'Mine' }).eq('id', open)).error?.code).toBe('42501');
    expect((await client.from('person_group_members').delete().eq('group_id', open)).error?.code).toBe('42501');
  });

  // ---- notes ----

  it('(1.0.7 MA-notes) an admin note belongs to a person, can be pinned and edited', async () => {
    const person = await newLoginless('Noted');
    const id = await addNote(person, 'Prefers email.');
    await must(service.from('person_notes').update({ pinned: true, body: 'Prefers email. Moved to Calgary.', updated_at: new Date().toISOString() }).eq('id', id));
    const { data } = await must(service.from('person_notes').select('body, pinned, created_by, created_at').eq('id', id).single());
    expect(data).toMatchObject({ body: 'Prefers email. Moved to Calgary.', pinned: true, created_by: null });
    expect(data.created_at).toBeTruthy();
    await must(service.from('person_notes').insert({ person_id: person, body: 'By admin', created_by: admin.userId }));
    expect((await must(service.from('person_notes').select('id').eq('person_id', person))).data).toHaveLength(2);
  });

  it.each([
    ['an empty body', ' '],
    ['a body over 2000 characters', 'x'.repeat(2001)],
  ])('(1.0.7 MA-notes) refuses a note with %s', async (_label, body) => {
    const person = await newLoginless('Bad note');
    expect((await service.from('person_notes').insert({ person_id: person, body })).error?.code).toBe('23514');
    expect((await service.from('person_notes').insert({ person_id: 999999999, body: 'x' })).error?.code).toBe('23503');
  });

  it('(1.0.7 MA-notes) a member cannot read or write notes, not even their own', async () => {
    const member = await newLogin('Note subject');
    await addNote(member.personId, 'Private to admins');
    const client = await signIn(member);
    expect((await client.from('person_notes').select('id')).error?.code).toBe('42501');
    expect((await client.from('person_notes').insert({ person_id: member.personId, body: 'x' })).error?.code).toBe('42501');
    expect((await client.from('person_notes').delete().eq('person_id', member.personId)).error?.code).toBe('42501');
    expect((await must(service.from('person_notes').select('id').eq('person_id', member.personId))).data).toHaveLength(1);
  });

  // ---- roster ----

  it('(1.0.7 MA-roster) member_roster shows the level, the visible groups and the roster fields, and lists only levels shown in the roster', async () => {
    const viewer = await newLogin('Roster viewer');
    const shown = await newLogin('Roster shown');
    const hiddenLevel = await newLogin('Roster hidden level');
    const levelShown = await newLevel({ name: `${tag} Sky level`, colour: 'sky', shown_in_roster: true });
    const levelHidden = await newLevel({ shown_in_roster: false });
    await must(service.from('people').update({ membership_type: levelShown, share_contact: false }).eq('id', shown.personId));
    await must(service.from('people').update({ membership_type: levelHidden }).eq('id', hiddenLevel.personId));

    const rosterText = await newField({ label: 'Favourite bog', visibility: 'roster', sort_order: 2 });
    const rosterNumber = await newField({ label: 'Years', field_type: 'number', visibility: 'roster', sort_order: 1 });
    const memberOnly = await newField({ visibility: 'member' });
    const adminOnly = await newField({ visibility: 'admin' });
    const archivedRoster = await newField({ visibility: 'roster', archived: true });
    for (const [field, value] of [
      [rosterText, 'Muskeg'], [rosterNumber, 7], [memberOnly, 'm'], [adminOnly, 'a'], [archivedRoster, 'old'],
    ] as [{ id: number }, unknown][]) {
      await setValue(shown.personId, field.id, value);
      await setValue(hiddenLevel.personId, field.id, value);
    }
    const open = await newGroup({ name: `${tag} Open committee` });
    const secret = await newGroup({ visible_to_members: false });
    const archivedGroup = await newGroup({ archived: true });
    await addToGroup(open, shown.personId, 'Chair');
    await addToGroup(secret, shown.personId, 'Spy');
    await addToGroup(archivedGroup, shown.personId);

    const client = await signIn(viewer);
    const { data, error } = await client.rpc('member_roster');
    expect(error).toBeNull();
    const mine = (data as { display_name: string }[]).filter((row) => row.display_name.startsWith(`${tag} Roster`));
    expect(mine.map((row) => row.display_name)).toEqual([`${tag} Roster shown`]);
    expect(mine[0]).toMatchObject({
      id: shown.personId, membership_type: levelShown, level_name: `${tag} Sky level`, level_colour: 'sky', emails: [], phones: [],
      groups: [{ name: `${tag} Open committee`, role: 'Chair' }],
      fields: [
        { key: rosterNumber.key, label: 'Years', type: 'number', value: 7 },
        { key: rosterText.key, label: 'Favourite bog', type: 'text', value: 'Muskeg' },
      ],
    });
  });

  it('(1.0.7 MA-roster) a listed person with no groups and no roster fields gets empty arrays', async () => {
    const viewer = await newLogin('Empty viewer');
    const plain = await newLogin('Roster plain');
    await must(service.from('people').update({ membership_type: 'paid_annual' }).eq('id', plain.personId));
    const { data } = await must((await signIn(viewer)).rpc('member_roster'));
    const row = (data as { id: number; groups: unknown; fields: unknown; level_name: string; level_colour: string }[]).find((entry) => entry.id === plain.personId);
    expect(row).toMatchObject({ groups: [], fields: [], level_name: 'Paid annual', level_colour: 'forest' });
  });

  it('(1.0.7 MA-roster) member_roster returns nothing to a member who is not approved, and is closed to anonymous callers', async () => {
    const waiting = await newLogin('Roster waiting', 'steward', false);
    const listed = await newLogin('Roster listed');
    await must(service.from('people').update({ membership_type: 'lifetime' }).eq('id', listed.personId));
    const unapproved = await (await signIn(waiting)).rpc('member_roster');
    expect(unapproved.error).toBeNull();
    expect(unapproved.data).toEqual([]);
    expect((await createClient(url, anonKey, options).rpc('member_roster')).error?.code).toBe('42501');
    const asServer = await service.rpc('member_roster');
    expect(asServer.error).toBeNull();
    expect((asServer.data as { id: number }[]).some((row) => row.id === listed.personId)).toBe(true);
  });

  // ---- merge and undo ----

  it('(1.0.7 MA-merge) a merge moves field values, group memberships and notes; the survivor keeps its own value and role', async () => {
    const survivor = await newLoginless('Survivor');
    const loser = await newLoginless('Loser');
    const shared = await newField();
    const onlyLoser = await newField();
    const onlySurvivor = await newField();
    await setValue(survivor, shared.id, 'keep');
    await setValue(loser, shared.id, 'lose');
    await setValue(loser, onlyLoser.id, 'moves');
    await setValue(survivor, onlySurvivor.id, 'stays');
    const both = await newGroup();
    const loserGroup = await newGroup();
    await addToGroup(both, survivor, 'Chair');
    await addToGroup(both, loser, 'Member');
    await addToGroup(loserGroup, loser, 'Treasurer');
    const survivorNote = await addNote(survivor, 'Survivor note');
    const noteA = await addNote(loser, 'Loser note A');
    const noteB = await addNote(loser, 'Loser note B');

    const { data: logId } = await must(rpc('merge_people', { p_survivor: survivor, p_loser: loser, p_reason: 'Same person' }));
    const values = async (id: number) =>
      (await must(service.from('person_field_values').select('field_id, value').eq('person_id', id).order('field_id'))).data;
    expect(await values(survivor)).toEqual(
      [{ field_id: shared.id, value: 'keep' }, { field_id: onlyLoser.id, value: 'moves' }, { field_id: onlySurvivor.id, value: 'stays' }].sort((a, b) => a.field_id - b.field_id)
    );
    // The loser's value for the shared field stays on the loser.
    expect(await values(loser)).toEqual([{ field_id: shared.id, value: 'lose' }]);
    const roles = async (id: number) =>
      (await must(service.from('person_group_members').select('group_id, role').eq('person_id', id).order('group_id'))).data;
    expect(await roles(survivor)).toEqual([{ group_id: both, role: 'Chair' }, { group_id: loserGroup, role: 'Treasurer' }].sort((a, b) => a.group_id - b.group_id));
    expect(await roles(loser)).toEqual([{ group_id: both, role: 'Member' }]);
    const noteIds = async (id: number) =>
      (await must(service.from('person_notes').select('id').eq('person_id', id).order('id'))).data.map((row: { id: number }) => row.id);
    expect(await noteIds(survivor)).toEqual([survivorNote, noteA, noteB]);
    expect(await noteIds(loser)).toEqual([]);

    const { data: entry } = await must(service.from('person_identity_log').select('moved').eq('id', logId).single());
    expect(entry.moved).toMatchObject({ field_values: [onlyLoser.id], group_members: [loserGroup], note_ids: [noteA, noteB] });
  });

  it('(1.0.7 MA-merge) undoing a merge puts exactly those field values, memberships and notes back on the loser', async () => {
    const survivor = await newLoginless('Undo survivor');
    const loser = await newLoginless('Undo loser');
    const shared = await newField();
    const onlyLoser = await newField();
    await setValue(survivor, shared.id, 'keep');
    await setValue(loser, shared.id, 'lose');
    await setValue(loser, onlyLoser.id, 'moves');
    const both = await newGroup();
    const loserGroup = await newGroup();
    await addToGroup(both, survivor, 'Chair');
    await addToGroup(both, loser, 'Member');
    await addToGroup(loserGroup, loser, 'Treasurer');
    const survivorNote = await addNote(survivor, 'Stays');
    const noteA = await addNote(loser, 'Back to loser A');
    const noteB = await addNote(loser, 'Deleted after the merge');

    const { data: logId } = await must(rpc('merge_people', { p_survivor: survivor, p_loser: loser, p_reason: 'Same person' }));
    // A change made after the merge: one moved note was deleted. The undo still works for the rest.
    await must(service.from('person_notes').delete().eq('id', noteB));
    await must(rpc('undo_identity_action', { p_log_id: logId, p_reason: 'Not the same person' }));

    const values = async (id: number) =>
      (await must(service.from('person_field_values').select('field_id, value').eq('person_id', id).order('field_id'))).data;
    expect(await values(survivor)).toEqual([{ field_id: shared.id, value: 'keep' }]);
    expect(await values(loser)).toEqual([{ field_id: shared.id, value: 'lose' }, { field_id: onlyLoser.id, value: 'moves' }].sort((a, b) => a.field_id - b.field_id));
    const roles = async (id: number) =>
      (await must(service.from('person_group_members').select('group_id, role').eq('person_id', id).order('group_id'))).data;
    expect(await roles(survivor)).toEqual([{ group_id: both, role: 'Chair' }]);
    expect(await roles(loser)).toEqual([{ group_id: both, role: 'Member' }, { group_id: loserGroup, role: 'Treasurer' }].sort((a, b) => a.group_id - b.group_id));
    const noteIds = async (id: number) =>
      (await must(service.from('person_notes').select('id').eq('person_id', id).order('id'))).data.map((row: { id: number }) => row.id);
    expect(await noteIds(survivor)).toEqual([survivorNote]);
    expect(await noteIds(loser)).toEqual([noteA]);
    expect((await personOf(loser)).merged_into).toBeNull();
  });

  it('(1.0.7 MA-merge) a merge of people with nothing to move records empty lists, and a second undo is refused', async () => {
    const survivor = await newLoginless('Plain survivor');
    const loser = await newLoginless('Plain loser');
    const { data: logId } = await must(rpc('merge_people', { p_survivor: survivor, p_loser: loser, p_reason: 'Duplicate' }));
    const { data: entry } = await must(service.from('person_identity_log').select('moved').eq('id', logId).single());
    expect(entry.moved).toMatchObject({ field_values: [], group_members: [], note_ids: [] });
    await must(rpc('undo_identity_action', { p_log_id: logId, p_reason: 'Oops' }));
    const again = await rpc('undo_identity_action', { p_log_id: logId, p_reason: 'Oops again' });
    expect(again.error?.code).toBe('22023');
  });

  it('(1.0.7 MA-merge) a branched person that was given a note or a group cannot be undone, only merged', async () => {
    const origin = await newLoginless('Household');
    const { data: newId } = await must(
      rpc('branch_person', { p_from: origin, p_display_name: `${tag} Branch`, p_person_type: 'individual', p_auth_user_ids: [], p_reason: 'Moved out' })
    );
    const { data: branchLog } = await must(
      service.from('person_identity_log').select('id').eq('action', 'branch').eq('other_person_id', newId).single()
    );
    await addNote(newId, 'Added after the branch');
    const refused = await rpc('undo_identity_action', { p_log_id: branchLog.id, p_reason: 'Undo' });
    expect(refused.error?.code).toBe('22023');
    expect(refused.error?.message).toContain('changed since');
    expect((await personOf(newId)).merged_into).toBeNull();
  });

  it('(1.0.7 MA-merge) a merge is refused for the same person twice, and a signed-in user cannot call merge or undo', async () => {
    const same = await newLoginless('Same');
    const refused = await rpc('merge_people', { p_survivor: same, p_loser: same, p_reason: 'r' });
    expect(refused.error?.code).toBe('22023');
    const rogue = await newLogin('Rogue');
    const client = await signIn(rogue);
    expect((await client.rpc('merge_people', { p_survivor: rogue.personId, p_loser: same, p_reason: 'r', p_actor: rogue.userId })).error?.code).toBe('42501');
    expect((await client.rpc('undo_identity_action', { p_log_id: 1, p_reason: 'r', p_actor: rogue.userId })).error?.code).toBe('42501');
  });

  // ---- dashboard ----

  type Dashboard = {
    totalActive: number;
    byLevel: { code: string; name: string; colour: string; count: number }[];
    byState: Record<string, number>;
    newThisMonth: number;
    newThisYear: number;
    dueSoon: { id: number; memberNo: string; displayName: string; nextPayDue: string; memberSince: string | null; levelChangedAt: string | null }[];
    lapsed: { id: number; memberNo: string; displayName: string; nextPayDue: string; memberSince: string | null; levelChangedAt: string | null }[];
    termsNotAcceptedThisYear: number;
    noLogin: number;
    groups: { id: number; name: string; count: number }[];
  };
  const dashboard = async (): Promise<Dashboard> => (await must(service.rpc('membership_dashboard'))).data;
  const daysFromNow = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

  it('(1.0.7 MA-dashboard) membership_dashboard counts levels and states, lists renewals and lapsed people, and counts groups', async () => {
    const before = await dashboard();
    const annual = await newLevel({ renewal_months: 12, renewal_mode: 'months', grace_days: 30 });
    // 1.0.7 FA-4: a lifetime level is one with renewal_mode never.
    const forever = await newLevel({ renewal_months: null, renewal_mode: 'never' });
    const make = async (name: string, level: string | null, due: string | null, waived = false) => {
      const id = await newLoginless(name);
      await must(service.from('people').update({ membership_type: level, next_pay_due: due, next_pay_waived: waived }).eq('id', id));
      return id;
    };
    const current = await make('Dash current', annual, daysFromNow(90));
    const soon = await make('Dash soon', annual, daysFromNow(10));
    const overdue = await make('Dash overdue', annual, daysFromNow(-5));
    const lapsed = await make('Dash lapsed', annual, daysFromNow(-40));
    const life = await make('Dash life', forever, null);
    const waived = await make('Dash waived', annual, daysFromNow(-400), true);
    const none = await make('Dash none', null, null);
    // One member accepted this year's terms.
    await must(service.from('person_terms_acceptances').insert({ person_id: current, year: new Date().getFullYear() }));
    const group = await newGroup();
    await addToGroup(group, soon);
    await addToGroup(group, lapsed);
    const archivedGroup = await newGroup({ archived: true });

    const after = await dashboard();
    const delta = (key: string) => after.byState[key] - before.byState[key];
    expect({ current: delta('current'), due_soon: delta('due_soon'), overdue: delta('overdue'), lapsed: delta('lapsed'), lifetime: delta('lifetime'), waived: delta('waived'), none: delta('none') })
      .toEqual({ current: 1, due_soon: 1, overdue: 1, lapsed: 1, lifetime: 1, waived: 1, none: 1 });
    // 1.0.7 R-F10: active is current, due soon, overdue, lifetime or waived; not lapsed and not none.
    expect(after.totalActive - before.totalActive).toBe(5);
    expect(after.newThisMonth - before.newThisMonth).toBe(7);
    expect(after.newThisYear - before.newThisYear).toBe(7);
    expect(after.noLogin - before.noLogin).toBe(7);
    // Six members, one accepted this year's terms.
    expect(after.termsNotAcceptedThisYear - before.termsNotAcceptedThisYear).toBe(5);
    expect(after.byLevel.find((row) => row.code === annual)).toMatchObject({ count: 5, colour: 'forest' });
    expect(after.byLevel.find((row) => row.code === forever)).toMatchObject({ count: 1 });
    expect(after.dueSoon.find((row) => row.id === soon)).toMatchObject({ nextPayDue: daysFromNow(10), displayName: `${tag} Dash soon`, memberSince: edmontonToday() });
    expect(after.dueSoon.find((row) => row.id === soon)!.levelChangedAt).toBeTruthy();
    expect(after.dueSoon.find((row) => row.id === soon)!.memberNo).toMatch(/^SAPAA-\d{6}$/);
    expect(after.dueSoon.some((row) => [current, overdue, lapsed, life, waived, none].includes(row.id))).toBe(false);
    expect(after.lapsed.find((row) => row.id === lapsed)).toMatchObject({ nextPayDue: daysFromNow(-40) });
    expect(after.lapsed.some((row) => [current, soon, overdue, life, waived, none].includes(row.id))).toBe(false);
    expect(after.groups.find((row) => row.id === group)).toMatchObject({ count: 2 });
    expect(after.groups.some((row) => row.id === archivedGroup)).toBe(false);
  });

  it('(1.0.7 MA-dashboard) a merged-away person is not counted, and a signed-in user cannot call the dashboard', async () => {
    const before = await dashboard();
    const survivor = await newLoginless('Dash survivor');
    const loser = await newLoginless('Dash loser');
    // 1.0.7 R-F10: only people in an open state are active, so both get a current membership.
    const annual = await newLevel();
    await must(service.from('people').update({ membership_type: annual, next_pay_due: daysFromNow(90) }).in('id', [survivor, loser]));
    const afterCreate = await dashboard();
    expect(afterCreate.totalActive - before.totalActive).toBe(2);
    await must(rpc('merge_people', { p_survivor: survivor, p_loser: loser, p_reason: 'Duplicate' }));
    expect((await dashboard()).totalActive - before.totalActive).toBe(1);

    const rogue = await newLogin('Dash rogue');
    expect((await (await signIn(rogue)).rpc('membership_dashboard')).error?.code).toBe('42501');
    expect((await createClient(url, anonKey, options).rpc('membership_dashboard')).error?.code).toBe('42501');
  });

  // ---- running the file again ----

  it('(1.0.7 MA-levels) running the migration again keeps the levels, fields, groups and notes an admin entered', async () => {
    const code = await newLevel({ name: `${tag} Edited level`, colour: 'clay' });
    const field = await newField({ label: `${tag} Edited field` });
    const group = await newGroup();
    const person = await newLoginless('Rerun');
    await must(service.from('people').update({ membership_type: code }).eq('id', person));
    await setValue(person, field.id, 'kept');
    await addToGroup(group, person, 'Chair');
    await addNote(person, 'Kept');
    // 20261109 changed merge_people and member_roster after 000200, so run it again after 000200 puts the older ones back.
    for (const name of ['20261108000200_membership_admin.sql', '20261109000000_person_frank_answers.sql', '20261110000000_person_review_fixes.sql']) {
      execFileSync('psql', [dbUrl, '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-f', path.join(__dirname, '../../supabase/migrations', name)], {
        stdio: ['ignore', 'ignore', 'ignore'],
      });
    }
    expect((await must(service.from('membership_levels').select('name, colour').eq('code', code).single())).data).toEqual({ name: `${tag} Edited level`, colour: 'clay' });
    expect((await personOf(person)).membership_type).toBe(code);
    expect((await must(service.from('person_field_values').select('value').eq('person_id', person))).data).toEqual([{ value: 'kept' }]);
    expect((await must(service.from('person_group_members').select('role').eq('person_id', person))).data).toEqual([{ role: 'Chair' }]);
    expect((await must(service.from('person_notes').select('body').eq('person_id', person))).data).toEqual([{ body: 'Kept' }]);
    // The five original levels are still there with their settings.
    expect((await must(service.from('membership_levels').select('code').in('code', ['paid_annual', 'lifetime']))).data).toHaveLength(2);
  });
});
