/**
 * @jest-environment node
 */
// US 1.0.7 (F016), Frank's answers of Nov 9, on a REAL local Supabase, not mocks. Skipped unless
// SUPABASE_LOCAL_URL is set. Run with `npm run test:db -- --runInBand` after `supabase start` and after
// 20261109000000_person_frank_answers.sql is applied. Every row this file makes carries a random tag and
// is deleted in afterAll. Super-User flags that other people already have are put back.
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
const migrationFile = path.join(__dirname, '../../supabase/migrations/20261109000000_person_frank_answers.sql');
const laterMigrationFile = path.join(__dirname, '../../supabase/migrations/20261110000000_person_review_fixes.sql');

interface Login {
  userId: string;
  email: string;
  personId: number;
}

describeDb('Frank answers on the local Supabase (1.0.7 FA)', () => {
  const hex = randomBytes(3).toString('hex');
  const tag = `fa-${hex}`; // display names
  const keyTag = `fa${hex}`; // level codes and field keys must be lower case without a hyphen
  let url: string;
  let anonKey: string;
  let service: SupabaseClient;
  let admin: Login; // approved admin and Super-User
  let plainAdmin: Login; // approved admin, not a Super-User
  const userIds: string[] = [];
  // People that were Super-Users before this file ran (a developer's own data). Put back in afterAll.
  let formerSuperUsers: number[] = [];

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

  const rpcAs = (actor: string | null, name: string, args: Record<string, unknown>) => service.rpc(name, { ...args, p_actor: actor });
  const rpc = (name: string, args: Record<string, unknown>) => rpcAs(admin.userId, name, args);
  const personOf = async (id: number) => (await must(service.from('people').select('*').eq('id', id).single())).data;
  const logOf = async (id: number) => (await must(service.from('person_identity_log').select('*').eq('id', id).single())).data;
  const pick = (row: Record<string, unknown>, keys: string[]) => Object.fromEntries(keys.map((key) => [key, row[key]]));
  const setFlag = (personId: number, on: boolean) => must(service.from('people').update({ is_super_user: on }).eq('id', personId));

  /** A person with no login, made by the same function the admin screen calls, then given values. */
  async function newPerson(name: string, patch: Record<string, unknown> = {}): Promise<number> {
    const { data } = await must(
      rpc('create_person', { p_display_name: `${tag} ${name}`, p_person_type: 'individual', p_email: null, p_reason: 'Imported' })
    );
    if (Object.keys(patch).length) await must(service.from('people').update(patch).eq('id', data));
    return data;
  }

  const merge = (survivor: number, loser: number, choices?: unknown, actor: string | null = admin.userId) =>
    rpcAs(actor, 'merge_people', { p_survivor: survivor, p_loser: loser, p_reason: 'Same person', ...(choices === undefined ? {} : { p_choices: choices }) });
  const undo = (logId: number, actor: string | null = admin.userId) =>
    rpcAs(actor, 'undo_identity_action', { p_log_id: logId, p_reason: 'Mistake' });

  let counter = 0;
  async function newLevel(patch: Record<string, unknown> = {}): Promise<string> {
    const code = `${keyTag}_lv${++counter}`;
    await must(service.from('membership_levels').insert({ code, name: `${tag} level`, renewal_months: 12, ...patch }));
    return code;
  }

  const edmontonToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Edmonton' });
  const edmontonYear = () => Number(edmontonToday().slice(0, 4));
  // The later migration (PR #443 review fixes) runs again after it, so the database stays at the newest version.
  const rerunMigration = () => {
    for (const file of [migrationFile, laterMigrationFile]) {
      execFileSync('psql', [dbUrl, '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-f', file], { stdio: ['ignore', 'ignore', 'ignore'] });
    }
  };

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
    plainAdmin = await newLogin('Plain admin', 'admin');
    await setFlag(admin.personId, true);
  }, 60_000);

  afterAll(async () => {
    if (!service) return;
    const { data: people } = await service.from('people').select('id').like('display_name', `${tag}%`);
    const ids = (people ?? []).map((row: { id: number }) => row.id);
    if (ids.length) {
      await service.from('person_notes').delete().in('person_id', ids);
      await service.from('person_field_values').delete().in('person_id', ids);
      await service.from('person_terms_acceptances').delete().in('person_id', ids);
      await service.from('person_emails').delete().in('person_id', ids);
      await service.from('person_phones').delete().in('person_id', ids);
      await service.from('socials').delete().in('person_id', ids);
      const touching = `person_id.in.(${ids.join(',')}),other_person_id.in.(${ids.join(',')})`;
      await service.from('person_identity_log').delete().not('undoes', 'is', null).or(touching);
      await service.from('person_identity_log').delete().or(touching);
      await service.from('people').update({ branched_from: null, is_super_user: false }).in('id', ids);
    }
    await service.from('person_field_definitions').delete().like('key', `${keyTag}%`);
    for (const id of userIds) await service.auth.admin.deleteUser(id);
    for (let pass = 0; pass < 3 && ids.length; pass++) {
      await service.from('people').delete().in('id', ids).not('merged_into', 'is', null);
      await service.from('people').delete().in('id', ids).is('merged_into', null);
    }
    await service.from('membership_levels').delete().like('code', `${keyTag}%`);
    if (formerSuperUsers.length) await service.from('people').update({ is_super_user: true }).in('id', formerSuperUsers);
  }, 60_000);

  // ---- FA-1: the admin picks each field in a merge ----

  const NAME = ['display_name', 'first_name', 'last_name', 'other_names', 'nickname'];
  const ADDRESS = ['address_street', 'address_city', 'address_province', 'address_postal_code', 'address_country'];
  const EMERGENCY = ['emergency_name', 'emergency_relationship', 'emergency_phone', 'emergency_notes'];
  const MEMBERSHIP = ['membership_type', 'next_pay_due', 'next_pay_waived', 'member_since', 'membership_approved_at', 'membership_approved_by'];

  it('(1.0.7 FA-1) a "loser" choice overwrites the survivor group by group, a "survivor" choice keeps it, and the undo restores exactly', async () => {
    const survivor = await newPerson('Surv', {
      first_name: 'Sam', last_name: 'Old', pronouns: 'he/him', preferred_login: 'google',
      address_street: '1 Old St', address_city: 'Edmonton', address_province: 'AB',
      biography: 'Old bio', photo_path: 'old.png', emergency_name: 'Old EC', emergency_phone: '111',
      nearest_leap_year: 2024,
    });
    const loser = await newPerson('Lose', {
      first_name: 'Samuel', last_name: 'New', pronouns: 'they/them', preferred_login: 'microsoft',
      address_street: '2 New St', address_city: 'Calgary', // no province: the address is copied as one
      biography: 'New bio', photo_path: 'new.png', emergency_name: 'New EC', emergency_phone: '222',
      nearest_leap_year: 2028, person_type: 'household',
    });
    const before = await personOf(survivor);
    const choices = {
      name: 'loser', address: 'loser', biography: 'loser', emergency: 'loser', leap_year: 'loser', person_type: 'loser',
      photo: 'survivor', pronouns: 'survivor',
    };
    const { data: logId, error } = await merge(survivor, loser, choices);
    expect(error).toBeNull();

    expect(await personOf(survivor)).toMatchObject({
      display_name: `${tag} Lose`, first_name: 'Samuel', last_name: 'New',
      address_street: '2 New St', address_city: 'Calgary', address_province: null,
      biography: 'New bio', emergency_name: 'New EC', emergency_phone: '222', nearest_leap_year: 2028, person_type: 'household',
      photo_path: 'old.png', pronouns: 'he/him', preferred_login: 'google', // kept; preferred_login had no choice
    });
    const moved = (await logOf(logId)).moved;
    expect(moved.choices).toEqual(choices);
    expect(moved.replaced.display_name).toEqual({ from: `${tag} Surv`, to: `${tag} Lose` });
    expect(moved.replaced.address_province).toEqual({ from: 'AB', to: null });
    expect(moved.replaced.person_type).toEqual({ from: 'individual', to: 'household' });
    expect(Object.keys(moved.replaced)).not.toEqual(expect.arrayContaining(['photo_path']));
    expect(moved.replaced.pronouns).toBeUndefined();

    expect((await undo(logId)).error).toBeNull();
    const restored = await personOf(survivor);
    const touched = [...NAME, ...ADDRESS, ...EMERGENCY, 'biography', 'nearest_leap_year', 'person_type', 'photo_path', 'pronouns', 'preferred_login'];
    expect(pick(restored, touched)).toEqual(pick(before, touched));
    expect((await personOf(loser)).merged_into).toBeNull();
  });

  it('(1.0.7 FA-1) taking the loser\'s membership group changes level, expiry, waiver, member since and approval, and the undo restores level_changed_at too', async () => {
    const levelA = await newLevel();
    const levelB = await newLevel();
    const survivor = await newPerson('MemS', { membership_type: levelA, next_pay_due: '2026-12-31', member_since: '2020-01-01' });
    const loser = await newPerson('MemL', {
      membership_type: levelB, next_pay_due: '2027-12-31', next_pay_waived: true, member_since: '2022-05-05',
      membership_approved_at: '2026-01-02T03:04:05+00:00',
    });
    const before = await personOf(survivor);
    const { data: logId, error } = await merge(survivor, loser, { membership: 'loser' });
    expect(error).toBeNull();
    expect(await personOf(survivor)).toMatchObject({
      membership_type: levelB, next_pay_due: '2027-12-31', next_pay_waived: true, member_since: '2022-05-05',
    });
    const replaced = (await logOf(logId)).moved.replaced;
    expect(Object.keys(replaced).sort()).toEqual(
      ['level_changed_at', 'member_since', 'membership_approved_at', 'membership_type', 'next_pay_due', 'next_pay_waived']
    );
    expect(replaced.membership_type).toEqual({ from: levelA, to: levelB });

    expect((await undo(logId)).error).toBeNull();
    const restored = await personOf(survivor);
    expect(pick(restored, [...MEMBERSHIP, 'level_changed_at'])).toEqual(pick(before, [...MEMBERSHIP, 'level_changed_at']));
  });

  it('(1.0.7 FA-1) with no choice the survivor keeps its values and blanks are still filled; a loser group with nothing in it changes nothing', async () => {
    const survivor = await newPerson('KeepS', { address_street: '1 Old St', pronouns: 'she/her' });
    const loser = await newPerson('KeepL', { address_street: '9 Other St', pronouns: 'they/them', biography: 'Filled' });
    const { data: logId, error } = await merge(survivor, loser); // the four-argument call: p_choices defaults to {}
    expect(error).toBeNull();
    expect(await personOf(survivor)).toMatchObject({ address_street: '1 Old St', pronouns: 'she/her', biography: 'Filled' });
    const moved = (await logOf(logId)).moved;
    expect(moved.replaced).toEqual({});
    expect(moved.filled).toEqual({ biography: 'Filled' });

    // The loser has no emergency contact, so choosing it takes nothing and the survivor's stays.
    const s2 = await newPerson('KeepS2', { emergency_name: 'Mine' });
    const l2 = await newPerson('KeepL2');
    const { data: id2 } = await merge(s2, l2, { emergency: 'loser' });
    expect((await personOf(s2)).emergency_name).toBe('Mine');
    expect((await logOf(id2)).moved.replaced).toEqual({});
  });

  it('(1.0.7 FA-1) a "loser" contact email replaces the survivor\'s email in the contact row and the undo puts it back; "survivor" keeps it', async () => {
    const survivor = await newPerson('MailS');
    const loser = await newPerson('MailL');
    await must(service.from('socials').insert([
      { person_id: survivor, email: `${tag}-mine@example.test` },
      { person_id: loser, email: `${tag}-theirs@example.test` },
    ]));
    const { data: logId, error } = await merge(survivor, loser, { contact_email: 'loser' });
    expect(error).toBeNull();
    const email = async () => (await must(service.from('socials').select('email').eq('person_id', survivor).single())).data.email;
    expect(await email()).toBe(`${tag}-theirs@example.test`);
    expect((await logOf(logId)).moved.contact_email).toEqual({ from: `${tag}-mine@example.test`, to: `${tag}-theirs@example.test` });
    expect((await undo(logId)).error).toBeNull();
    expect(await email()).toBe(`${tag}-mine@example.test`);

    const keep = await merge(survivor, loser, { contact_email: 'survivor' });
    expect(keep.error).toBeNull();
    expect(await email()).toBe(`${tag}-mine@example.test`);
  });

  it('(1.0.7 FA-1) the undo leaves a replaced value alone when the survivor changed it since', async () => {
    const survivor = await newPerson('SinceS', { biography: 'Mine', pronouns: 'she/her' });
    const loser = await newPerson('SinceL', { biography: 'Theirs', pronouns: 'they/them' });
    const { data: logId } = await merge(survivor, loser, { biography: 'loser', pronouns: 'loser' });
    await must(service.from('people').update({ biography: 'Edited after' }).eq('id', survivor));
    expect((await undo(logId)).error).toBeNull();
    expect(await personOf(survivor)).toMatchObject({ biography: 'Edited after', pronouns: 'she/her' });
  });

  it('(1.0.7 FA-1) refuses a choice for an unknown group, a value that is not survivor or loser, or choices that are not an object', async () => {
    const survivor = await newPerson('BadS');
    const loser = await newPerson('BadL');
    for (const choices of [{ bogus: 'loser' }, { address: 'both' }, { address: null }, ['address']]) {
      const { error } = await merge(survivor, loser, choices);
      expect(error).toMatchObject({ code: '22023', message: 'Choose survivor or loser for each field group.' });
    }
    expect((await personOf(loser)).merged_into).toBeNull();
    // The old four-argument function is gone, so PostgREST sees one merge_people.
    const { data } = await must(service.rpc('actor_is_super_user', { p_actor: admin.userId }));
    expect(data).toBe(true);
  });

  // ---- FA-2: Super-Users ----

  it('(1.0.7 FA-2) only an effective Super-User can merge: not an admin without the flag, a flagged login with no admin role, an unapproved admin, or no actor', async () => {
    const steward = await newLogin('Flagged steward');
    const waiting = await newLogin('Waiting admin', 'admin', false);
    await setFlag(steward.personId, true);
    await setFlag(waiting.personId, true);
    const survivor = await newPerson('RoleS');
    const loser = await newPerson('RoleL');
    for (const actor of [plainAdmin.userId, steward.userId, waiting.userId, null, crypto.randomUUID()]) {
      const { error } = await merge(survivor, loser, undefined, actor);
      expect(error).toMatchObject({ code: '22023', message: 'Only a Super-User can merge people.' });
    }
    expect((await personOf(loser)).merged_into).toBeNull();
    expect((await merge(survivor, loser)).error).toBeNull(); // the Super-User
    expect((await personOf(loser)).merged_into).toBe(survivor);
  });

  it('(1.0.7 FA-2) only a Super-User can undo a merge, while a plain admin can still undo a branch', async () => {
    const survivor = await newPerson('UndoS');
    const loser = await newPerson('UndoL');
    const { data: mergeId } = await merge(survivor, loser);
    for (const actor of [plainAdmin.userId, null]) {
      expect((await undo(mergeId, actor)).error).toMatchObject({ code: '22023', message: 'Only a Super-User can undo a merge.' });
    }
    expect((await personOf(loser)).merged_into).toBe(survivor);
    expect((await undo(mergeId)).error).toBeNull();
    expect((await personOf(loser)).merged_into).toBeNull();

    const { data: branched } = await must(
      rpcAs(plainAdmin.userId, 'branch_person', { p_from: survivor, p_display_name: `${tag} Branch`, p_person_type: 'individual', p_auth_user_ids: [], p_reason: 'Split' })
    );
    const { data: entry } = await must(service.from('person_identity_log').select('id').eq('action', 'branch').eq('other_person_id', branched).single());
    expect((await undo(entry.id, plainAdmin.userId)).error).toBeNull();
  });

  it('(1.0.7 FA-2) set_super_user: the first one is made by an approved admin, after that only by a Super-User; it logs and refuses a no-op', async () => {
    const steward = await newLogin('Steward');
    const admin2 = await newLogin('Second admin', 'admin');
    const { data: flagged } = await must(service.from('people').select('id').eq('is_super_user', true).is('merged_into', null));
    formerSuperUsers = (flagged as { id: number }[]).map((row) => row.id).filter((id) => id !== admin.personId);
    try {
      await must(service.from('people').update({ is_super_user: false }).eq('is_super_user', true));
      const set = (actor: string | null, person: number, on: boolean | null, reason = 'Board decision') =>
        rpcAs(actor, 'set_super_user', { p_person: person, p_on: on, p_reason: reason });

      // Bootstrap: nobody is a Super-User yet.
      expect((await set(steward.userId, steward.personId, true)).error).toMatchObject({ code: '22023', message: 'Only an administrator can make the first Super-User.' });
      expect((await set(null, plainAdmin.personId, true)).error).toMatchObject({ code: '22023', message: 'Only an administrator can make the first Super-User.' });
      expect((await set(plainAdmin.userId, plainAdmin.personId, null)).error?.code).toBe('22023');
      expect((await set(plainAdmin.userId, plainAdmin.personId, true, '  ')).error?.message).toBe('Give a reason of at most 500 characters.');
      const { data: firstId, error } = await set(plainAdmin.userId, plainAdmin.personId, true);
      expect(error).toBeNull();
      expect((await personOf(plainAdmin.personId)).is_super_user).toBe(true);
      expect(await logOf(firstId)).toMatchObject({
        action: 'super_user', person_id: plainAdmin.personId, actor: plainAdmin.userId, reason: 'Board decision',
        moved: { on: true, was: false, bootstrap: true },
      });

      // Now one exists: an admin who is not one cannot make or remove another.
      const refused = { code: '22023', message: 'Only a Super-User can make or remove a Super-User.' };
      expect((await set(admin2.userId, admin2.personId, true)).error).toMatchObject(refused);
      expect((await set(admin2.userId, plainAdmin.personId, false)).error).toMatchObject(refused);
      expect((await personOf(plainAdmin.personId)).is_super_user).toBe(true);

      // A Super-User makes another, and refuses a no-op.
      const { data: secondId } = await set(plainAdmin.userId, admin.personId, true);
      expect((await logOf(secondId)).moved).toEqual({ on: true, was: false, bootstrap: false });
      expect((await set(plainAdmin.userId, admin.personId, true)).error?.message).toBe('This person is already a Super-User.');
      expect((await set(admin.userId, admin2.personId, false)).error?.message).toBe('This person is not a Super-User.');
      expect((await set(admin.userId, 999999999, true)).error?.message).toBe('Person not found.');

      // Removing works, and the person is a plain admin again.
      expect((await set(admin.userId, plainAdmin.personId, false)).error).toBeNull();
      expect((await personOf(plainAdmin.personId)).is_super_user).toBe(false);
      expect((await merge(await newPerson('X1'), await newPerson('X2'), undefined, plainAdmin.userId)).error?.message).toBe('Only a Super-User can merge people.');

      // A merged-away person cannot be made one.
      const gone = await newPerson('Gone');
      await must(merge(await newPerson('Kept'), gone));
      expect((await set(admin.userId, gone, true)).error?.message).toBe('Person not found.');
    } finally {
      await setFlag(admin.personId, true);
      await setFlag(plainAdmin.personId, false);
    }
  });

  it('(1.0.7 FA-2) a signed-in user cannot call merge_people or set_super_user, and the flag cannot be set from the browser', async () => {
    const client = await signIn(plainAdmin);
    const merge5 = await client.rpc('merge_people', { p_survivor: 1, p_loser: 2, p_reason: 'r', p_actor: plainAdmin.userId, p_choices: {} });
    expect(merge5.error?.code).toBe('42501');
    const grant = await client.rpc('set_super_user', { p_person: plainAdmin.personId, p_on: true, p_reason: 'r', p_actor: plainAdmin.userId });
    expect(grant.error?.code).toBe('42501');
    expect((await client.rpc('actor_is_super_user', { p_actor: admin.userId })).error?.code).toBe('42501');
    const own = await client.from('people').update({ is_super_user: true }).eq('id', plainAdmin.personId);
    expect(own.error?.code).toBe('42501');
    expect((await personOf(plainAdmin.personId)).is_super_user).toBe(false);
  });

  // ---- FA-3: membership changes are a log entry ----

  it('(1.0.7 FA-3) a membership entry is accepted in the log, cannot be undone, and does not block the undo of an older merge', async () => {
    const survivor = await newPerson('LogS');
    const loser = await newPerson('LogL');
    const { data: mergeId } = await merge(survivor, loser);
    const { data: entry, error } = await service
      .from('person_identity_log')
      .insert({
        action: 'membership', person_id: survivor, actor: admin.userId, reason: 'Board approved pro bono time',
        moved: { next_pay_due: { from: '2026-12-31', to: '2027-12-31' }, membership_type: { from: null, to: null } },
      })
      .select('id')
      .single();
    expect(error).toBeNull();
    expect((await undo(entry!.id)).error).toMatchObject({ code: '22023', message: 'This change cannot be undone. Make the change again instead.' });
    expect((await undo(mergeId)).error).toBeNull();
    expect((await personOf(loser)).merged_into).toBeNull();
  });

  it('(1.0.7 FA-3) the log refuses an unknown action and a reason over 500 characters', async () => {
    const person = await newPerson('LogBad');
    const bad = await service.from('person_identity_log').insert({ action: 'bogus', person_id: person });
    expect(bad.error?.code).toBe('23514');
    const long = await service.from('person_identity_log').insert({ action: 'membership', person_id: person, reason: 'x'.repeat(501) });
    expect(long.error?.code).toBe('23514');
    const { data: superEntry } = await must(
      service.from('person_identity_log').insert({ action: 'super_user', person_id: person, moved: {} }).select('id').single()
    );
    expect((await undo(superEntry.id)).error?.message).toBe('This change cannot be undone. Make the change again instead.');
  });

  // ---- FA-4: renewal modes ----

  it('(1.0.7 FA-4) the five original levels follow Frank\'s table, a new level is calendar year, and a bad mode is refused', async () => {
    const { data } = await must(
      service.from('membership_levels').select('code, name, description, renewal_mode, grace_days, requires_approval').in('code', ['paid_annual', 'in_kind_annual', 'lifetime', 'invited_guest', 'goa_staff'])
    );
    const byCode = Object.fromEntries(data.map((row: { code: string }) => [row.code, row]));
    expect(byCode.paid_annual).toMatchObject({ name: 'Paid annual', renewal_mode: 'calendar_year', grace_days: 30, requires_approval: true });
    expect(byCode.in_kind_annual).toMatchObject({ renewal_mode: 'calendar_year', grace_days: 30, requires_approval: true });
    expect(byCode.lifetime).toMatchObject({ renewal_mode: 'never', requires_approval: true });
    for (const code of ['invited_guest', 'goa_staff']) {
      expect(byCode[code]).toMatchObject({ renewal_mode: 'calendar_year', grace_days: 30, requires_approval: true, description: 'GoA and Guest level: 365 days, 30 days grace.' });
    }
    expect(byCode.invited_guest.name).toBe('Invited guest');
    expect(byCode.goa_staff.name).toBe('GoA staff');

    const code = await newLevel({ renewal_months: null });
    expect((await must(service.from('membership_levels').select('renewal_mode').eq('code', code).single())).data.renewal_mode).toBe('calendar_year');
    const bad = await service.from('membership_levels').insert({ code: `${keyTag}_badmode`, name: 'x', renewal_mode: 'weekly' });
    expect(bad.error?.code).toBe('23514');
  });

  it('(1.0.7 FA-4) the dashboard counts a level as lifetime only when its renewal_mode is never', async () => {
    const dashboard = async () => (await must(service.rpc('membership_dashboard'))).data;
    const before = await dashboard();
    const calendar = await newLevel({ renewal_months: null, renewal_mode: 'calendar_year' });
    const forever = await newLevel({ renewal_months: null, renewal_mode: 'never' });
    await newPerson('CalNoMonths', { membership_type: calendar });
    await newPerson('Forever', { membership_type: forever });
    const after = await dashboard();
    expect(after.byState.lifetime - before.byState.lifetime).toBe(1);
    expect(after.byState.current - before.byState.current).toBe(1);
  });

  // ---- FA-5: approval and the Pending state ----

  it('(1.0.7 FA-5) a level that requires approval puts a member in Pending until approved, whatever the terms say', async () => {
    const dashboard = async () => (await must(service.rpc('membership_dashboard'))).data;
    const before = await dashboard();
    const approvalLevel = await newLevel({ requires_approval: true, renewal_mode: 'calendar_year' });
    const approvalForever = await newLevel({ requires_approval: true, renewal_months: null, renewal_mode: 'never' });
    const openLevel = await newLevel({ requires_approval: false });
    const approvedAt = '2026-01-02T03:04:05+00:00';
    const unapproved = await newPerson('Unapproved', { membership_type: approvalLevel });
    const lifetimeUnapproved = await newPerson('LifeWait', { membership_type: approvalForever });
    const approvedNoTerms = await newPerson('NoTerms', { membership_type: approvalLevel, membership_approved_at: approvedAt });
    const approvedTerms = await newPerson('Done', { membership_type: approvalLevel, membership_approved_at: approvedAt });
    const open = await newPerson('Open', { membership_type: openLevel });
    const unapprovedTerms = await newPerson('WaitTerms', { membership_type: approvalLevel });
    await must(service.from('person_terms_acceptances').insert([
      { person_id: approvedTerms, year: edmontonYear() },
      { person_id: unapprovedTerms, year: edmontonYear() }, // accepted terms do not approve
    ]));

    const after = await dashboard();
    expect(after.byState.pending - before.byState.pending).toBe(3);
    expect(after.byState.current - before.byState.current).toBe(3); // approved with or without terms, and the level that needs no approval
    expect(after.byState.lifetime - before.byState.lifetime).toBe(0); // pending is decided first
    const pending = after.pendingList as { id: number; displayName: string; memberNo: string; approvedAt: string | null; termsAccepted: boolean }[];
    const ids = pending.map((row) => row.id);
    for (const id of [unapproved, lifetimeUnapproved, unapprovedTerms]) expect(ids).toContain(id);
    for (const id of [approvedNoTerms, approvedTerms, open]) expect(ids).not.toContain(id);
    expect(pending.find((row) => row.id === unapproved)).toMatchObject({ approvedAt: null, termsAccepted: false, displayName: `${tag} Unapproved` });
    expect(pending.find((row) => row.id === unapprovedTerms)).toMatchObject({ approvedAt: null, termsAccepted: true });
    expect(pending.find((row) => row.id === unapproved)!.memberNo).toMatch(/^SAPAA-\d{6}$/);
  });

  it('(1.0.7 FA-5) approving a pending member (membership_approved_at set) takes them out of Pending', async () => {
    const dashboard = async () => (await must(service.rpc('membership_dashboard'))).data;
    const level = await newLevel({ requires_approval: true });
    const person = await newPerson('Approve', { membership_type: level });
    const before = await dashboard();
    expect(before.pendingList.some((row: { id: number }) => row.id === person)).toBe(true);
    await must(service.from('people').update({ membership_approved_at: new Date().toISOString(), membership_approved_by: admin.userId }).eq('id', person));
    const after = await dashboard();
    expect(after.pendingList.some((row: { id: number }) => row.id === person)).toBe(false);
    expect(before.byState.pending - after.byState.pending).toBe(1);
  });

  it('(1.0.7 FA-5) running the migration again does not approve anyone or reset an edited level', async () => {
    const level = await newLevel({ requires_approval: true });
    const person = await newPerson('Rerun', { membership_type: level });
    const { data: paid } = await must(service.from('membership_levels').select('description, grace_days').eq('code', 'paid_annual').single());
    try {
      await must(service.from('membership_levels').update({ description: 'Edited by an admin', grace_days: 45 }).eq('code', 'paid_annual'));
      rerunMigration();
      expect((await personOf(person)).membership_approved_at).toBeNull();
      expect((await must(service.from('membership_levels').select('description, grace_days').eq('code', 'paid_annual').single())).data)
        .toEqual({ description: 'Edited by an admin', grace_days: 45 });
    } finally {
      await service.from('membership_levels').update(paid).eq('code', 'paid_annual');
    }
  });

  it('(1.0.7 FA-5) a merge fills the survivor\'s approval from the loser along with the level, and the undo takes it back', async () => {
    const level = await newLevel({ requires_approval: true });
    const survivor = await newPerson('ApprS');
    const loser = await newPerson('ApprL', { membership_type: level, membership_approved_at: '2026-03-04T05:06:07+00:00' });
    const { data: logId } = await merge(survivor, loser);
    expect(await personOf(survivor)).toMatchObject({ membership_type: level });
    expect((await personOf(survivor)).membership_approved_at).not.toBeNull();
    await undo(logId);
    expect(await personOf(survivor)).toMatchObject({ membership_type: null, membership_approved_at: null });
  });

  // ---- FA-6: Frank's custom fields ----

  it('(1.0.7 FA-6) the four fields are seeded with their options, visibility and Other', async () => {
    const { data } = await must(
      service.from('person_field_definitions')
        .select('key, label, help_text, field_type, options, visibility, member_editable, allow_other, applies_to, archived, sort_order')
        .in('key', ['important', 'volunteer_interests', 'certificates', 'area_org'])
    );
    const byKey = Object.fromEntries(data.map((row: { key: string }) => [row.key, row]));
    expect(Object.keys(byKey).sort()).toEqual(['area_org', 'certificates', 'important', 'volunteer_interests']);
    expect(byKey.important).toMatchObject({
      label: 'Important to me', field_type: 'multi_select', visibility: 'member', member_editable: true, allow_other: true, applies_to: null, archived: false,
      options: ['Oil/gas on natural areas', 'Off-highway vehicles', 'Vandalism', 'Overuse/abuse', 'Grazing', 'How to report to authorities', 'Being a good neighbour to a natural area'],
    });
    expect(byKey.volunteer_interests).toMatchObject({
      label: 'Volunteer interests', field_type: 'multi_select', member_editable: true, allow_other: true,
      options: ['Executive/Board', 'Newsletter', 'Social media', 'Conference organization', 'Field trips'],
    });
    expect(byKey.certificates).toMatchObject({
      label: 'Certificates', help_text: 'Admins update these once a year.', member_editable: true, allow_other: true,
      options: ['First aid - basic', 'First aid - intermediate or higher'],
    });
    expect(byKey.area_org).toMatchObject({ label: 'Area or organization', field_type: 'text', visibility: 'admin', member_editable: false, allow_other: false, options: null });
    expect(byKey.important.sort_order).toBeLessThan(byKey.volunteer_interests.sort_order);
    expect(byKey.certificates.sort_order).toBeLessThan(byKey.area_org.sort_order);
  });

  it('(1.0.7 FA-6) allow_other is only for select fields, a seeded key cannot be added twice, and running the migration again keeps an edited field', async () => {
    const key = `${keyTag}_other`;
    const bad = await service.from('person_field_definitions').insert({ key, label: 'x', field_type: 'text', allow_other: true });
    expect(bad.error?.code).toBe('23514');
    const ok = await service.from('person_field_definitions').insert({ key, label: 'x', field_type: 'select', options: ['A'], allow_other: true });
    expect(ok.error).toBeNull();
    const dup = await service.from('person_field_definitions').insert({ key: 'important', label: 'again', field_type: 'text' });
    expect(dup.error?.code).toBe('23505');

    try {
      await must(service.from('person_field_definitions').update({ label: 'Edited label', archived: true }).eq('key', 'certificates'));
      rerunMigration();
      const { data } = await must(service.from('person_field_definitions').select('label, archived').eq('key', 'certificates').single());
      expect(data).toEqual({ label: 'Edited label', archived: true });
      expect((await must(service.from('person_field_definitions').select('id').eq('key', 'certificates'))).data).toHaveLength(1);
    } finally {
      await service.from('person_field_definitions').update({ label: 'Certificates', archived: false }).eq('key', 'certificates');
    }
  });

  // ---- FA-7: the roster always shows email and phone ----

  it('(1.0.7 FA-7) member_roster returns emails and phones for every listed person, with no address or emergency contact', async () => {
    const viewer = await newLogin('Viewer');
    const listed = await newPerson('Listed', {
      membership_type: 'paid_annual', share_contact: false, address_street: '1 Secret St', emergency_name: 'Secret EC', pronouns: 'she/her',
    });
    const noContact = await newPerson('NoContact', { membership_type: 'paid_annual' });
    await must(service.from('person_emails').insert([
      { person_id: listed, email: `${tag}-b@mail.test`, is_primary: false },
      { person_id: listed, email: `${tag}-a@mail.test`, is_primary: true },
    ]));
    await must(service.from('person_phones').insert({ person_id: listed, number: '780-555-0101', is_primary: true }));

    const { data, error } = await (await signIn(viewer)).rpc('member_roster');
    expect(error).toBeNull();
    const rows = data as Record<string, unknown>[];
    const row = rows.find((r) => r.id === listed)!;
    expect(row).toMatchObject({ display_name: `${tag} Listed`, emails: [`${tag}-a@mail.test`, `${tag}-b@mail.test`], phones: ['780-555-0101'], pronouns: 'she/her' });
    expect(rows.find((r) => r.id === noContact)).toMatchObject({ emails: [], phones: [] });
    expect(Object.keys(row).sort()).toEqual(
      ['biography', 'display_name', 'emails', 'fields', 'groups', 'id', 'level_colour', 'level_name', 'member_no', 'membership_type', 'person_type', 'phones', 'photo_path', 'pronouns']
    );
    expect(JSON.stringify(rows)).not.toMatch(/Secret/);
  });

  it('(1.0.7 FA-7) member_roster returns nothing to a login that is not approved and is closed to anonymous callers', async () => {
    const waiting = await newLogin('Roster waiting', 'steward', false);
    const listed = await newPerson('Listed2', { membership_type: 'paid_annual' });
    await must(service.from('person_emails').insert({ person_id: listed, email: `${tag}-c@mail.test`, is_primary: true }));
    const { data, error } = await (await signIn(waiting)).rpc('member_roster');
    expect(error).toBeNull();
    expect(data).toEqual([]);
    expect((await createClient(url, anonKey, options).rpc('member_roster')).error?.code).toBe('42501');
  });
});
