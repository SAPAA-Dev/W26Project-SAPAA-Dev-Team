/**
 * @jest-environment node
 */
// US 1.0.7, review fixes of PR #443, on a REAL local Supabase, not mocks. Skipped unless SUPABASE_LOCAL_URL is set.
// Run with `npm run test:db -- --runInBand` after `supabase start`. beforeAll runs
// 20261110000000_person_review_fixes.sql again, so the file is also checked to be safe to run twice (and a rerun
// of an older migration by another test file does not hide it). Every row this file makes carries a random tag
// and is deleted in afterAll.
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
const migrationFile = path.join(__dirname, '../../supabase/migrations/20261110000000_person_review_fixes.sql');

interface Login {
  userId: string;
  email: string;
  personId: number;
}

describeDb('PR #443 review fixes on the local Supabase (1.0.7 R)', () => {
  const hex = randomBytes(3).toString('hex');
  const tag = `rv-${hex}`;
  const keyTag = `rv${hex}`;
  let url: string;
  let anonKey: string;
  let service: SupabaseClient;
  let admin: Login;
  const userIds: string[] = [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function must(query: PromiseLike<{ data: any; error: unknown }>): Promise<{ data: any }> {
    const result = await query;
    if (result.error) throw new Error(JSON.stringify(result.error));
    return result;
  }

  async function newLogin(name: string, role = 'steward'): Promise<Login> {
    const email = `${tag}-${randomBytes(4).toString('hex')}@example.test`;
    const { data, error } = await service.auth.admin.createUser({
      email, password: PASSWORD, email_confirm: true,
      app_metadata: { role, authenticated: true }, user_metadata: { full_name: `${tag} ${name}` },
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

  async function newPerson(name: string, patch: Record<string, unknown> = {}): Promise<number> {
    const { data } = await must(service.rpc('create_person', {
      p_display_name: `${tag} ${name}`, p_person_type: 'individual', p_email: null, p_reason: 'Imported', p_actor: admin.userId,
    }));
    if (Object.keys(patch).length) await must(service.from('people').update(patch).eq('id', data));
    return data;
  }

  let counter = 0;
  async function newLevel(patch: Record<string, unknown> = {}): Promise<string> {
    const code = `${keyTag}_lv${++counter}`;
    await must(service.from('membership_levels').insert({ code, name: `${tag} level`, renewal_months: 12, ...patch }));
    return code;
  }

  const personOf = async (id: number) => (await must(service.from('people').select('*').eq('id', id).single())).data;
  const daysFromNow = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

  beforeAll(async () => {
    const status = dotenv.parse(
      execFileSync('npx', ['--no-install', 'supabase', 'status', '-o', 'env'], {
        cwd: path.join(__dirname, '../..'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'],
      })
    );
    url = status.API_URL;
    anonKey = status.PUBLISHABLE_KEY || status.ANON_KEY;
    expect(url.replace(/\/$/, '')).toBe(localUrl!.replace(/\/$/, ''));
    service = createClient(url, status.SERVICE_ROLE_KEY || status.SECRET_KEY, options);
    execFileSync('psql', [dbUrl, '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-f', migrationFile], { stdio: ['ignore', 'ignore', 'inherit'] });
    // PostgREST reloads its schema cache after the migration's notify; give it a moment.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    admin = await newLogin('Admin', 'admin');
  }, 60_000);

  afterAll(async () => {
    if (!service) return;
    const { data: people } = await service.from('people').select('id').like('display_name', `${tag}%`);
    const ids = (people ?? []).map((row: { id: number }) => row.id);
    if (ids.length) {
      await service.from('person_emails').delete().in('person_id', ids);
      await service.from('person_phones').delete().in('person_id', ids);
      await service.from('person_identity_log').delete().in('person_id', ids);
    }
    for (const id of userIds) await service.auth.admin.deleteUser(id);
    if (ids.length) await service.from('people').delete().in('id', ids);
    await service.from('membership_levels').delete().like('code', `${keyTag}%`);
  }, 60_000);

  // ---- R-F1: private columns ----

  it('(1.0.7 R-F1) another approved steward cannot read the address or emergency contact of a person', async () => {
    const owner = await newLogin('Owner');
    await must(service.from('people').update({ address_street: '1 Private St', emergency_phone: '780-555-0199' }).eq('id', owner.personId));
    const client = await signIn(await newLogin('Nosy'));

    for (const column of ['address_street', 'emergency_phone', 'emergency_name', 'biography', 'membership_type']) {
      const { data, error } = await client.from('people').select(`id, ${column}`).eq('id', owner.personId);
      expect(error?.code).toBe('42501');
      expect(data).toBeNull();
    }
    expect((await client.from('people').select('*').eq('id', owner.personId)).error?.code).toBe('42501');
    // The public columns still read, as the steward search does.
    const { data } = await must(client.from('people').select('id, display_name, member_no, merged_into').eq('id', owner.personId));
    expect(data).toEqual([expect.objectContaining({ id: owner.personId, display_name: `${tag} Owner`, merged_into: null })]);
  });

  it('(1.0.7 R-F1) the owner edits their profile with the session; the service role (admin and owner paths) reads the private fields', async () => {
    const owner = await newLogin('Self');
    await must(service.from('people').update({ address_street: '2 Own St', emergency_phone: '780-555-0111' }).eq('id', owner.personId));
    const client = await signIn(owner);
    // PATCH /api/profile: update by id, read back the public columns.
    const { data: saved, error } = await client
      .from('people')
      .update({ display_name: `${tag} Self2`, skills: ['Birds'], focus_areas: [] })
      .eq('id', owner.personId)
      .select('id, auth_user_id, display_name, skills, focus_areas');
    expect(error).toBeNull();
    expect(saved).toEqual([expect.objectContaining({ id: owner.personId, display_name: `${tag} Self2`, skills: ['Birds'] })]);
    // Even the owner's session does not read the private columns; the server reads them after its own check.
    expect((await client.from('people').select('address_street').eq('id', owner.personId)).error?.code).toBe('42501');
    expect(await personOf(owner.personId)).toMatchObject({ address_street: '2 Own St', emergency_phone: '780-555-0111' });
  });

  it('(1.0.7 R-F1) the members roster still works for an approved steward', async () => {
    const level = await newLevel();
    const listed = await newPerson('Rostered', { membership_type: level, address_street: '3 Hidden St' });
    const client = await signIn(await newLogin('Reader'));
    const { data, error } = await client.rpc('member_roster');
    expect(error).toBeNull();
    const row = (data as Record<string, unknown>[]).find((r) => r.id === listed);
    expect(row).toMatchObject({ display_name: `${tag} Rostered`, membership_type: level });
    expect(row).not.toHaveProperty('address_street');
  });

  it('(1.0.7 R-F1) the anonymous key reads nothing from people', async () => {
    expect((await createClient(url, anonKey, options).from('people').select('id').limit(1)).error?.code).toBe('42501');
  });

  // ---- R-F4: contact lists and membership in one transaction ----

  const emailsOf = async (id: number) =>
    (await must(service.from('person_emails').select('email, is_primary').eq('person_id', id).order('id'))).data;
  const phonesOf = async (id: number) =>
    (await must(service.from('person_phones').select('number, kind, is_primary').eq('person_id', id).order('id'))).data;

  it('(1.0.7 R-F4) replace_person_contacts replaces one list, leaves the null one, and keeps the old list when the new one fails', async () => {
    const id = await newPerson('Contacts');
    await must(service.rpc('replace_person_contacts', {
      p_person: id,
      p_emails: [{ email: 'old@x.test', label: null, is_primary: true }],
      p_phones: [{ number: '780 555 0100', kind: 'mobile', is_primary: true }],
    }));
    await must(service.rpc('replace_person_contacts', {
      p_person: id, p_emails: [{ email: 'a@x.test', label: 'home', is_primary: true }, { email: 'b@x.test', label: null, is_primary: false }], p_phones: null,
    }));
    expect(await emailsOf(id)).toEqual([{ email: 'a@x.test', is_primary: true }, { email: 'b@x.test', is_primary: false }]);
    expect(await phonesOf(id)).toEqual([{ number: '780 555 0100', kind: 'mobile', is_primary: true }]);

    // Two primaries break the one-primary index after the delete ran: the whole call is undone.
    const failed = await service.rpc('replace_person_contacts', {
      p_person: id, p_emails: [{ email: 'c@x.test', label: null, is_primary: true }, { email: 'd@x.test', label: null, is_primary: true }], p_phones: null,
    });
    expect(failed.error?.code).toBe('23505');
    expect(await emailsOf(id)).toEqual([{ email: 'a@x.test', is_primary: true }, { email: 'b@x.test', is_primary: false }]);

    await must(service.rpc('replace_person_contacts', { p_person: id, p_emails: null, p_phones: [] }));
    expect(await phonesOf(id)).toEqual([]);
    expect(await emailsOf(id)).toHaveLength(2);
  });

  it('(1.0.7 R-F4) set_person_membership writes the level and its History line together, or neither', async () => {
    const level = await newLevel({ renewal_mode: 'months' });
    const id = await newPerson('Member');
    const logs = async () =>
      (await must(service.from('person_identity_log').select('moved, reason, actor').eq('person_id', id).eq('action', 'membership').order('id'))).data;

    await must(service.rpc('set_person_membership', {
      p_person: id, p_type: level, p_next_pay_due: '2027-01-31', p_waived: false, p_reason: 'Paid at the AGM', p_actor: admin.userId,
    }));
    expect(await personOf(id)).toMatchObject({ membership_type: level, next_pay_due: '2027-01-31', next_pay_waived: false });
    expect(await logs()).toEqual([{
      moved: { old: { type: null, next_pay_due: null, waived: false }, new: { type: level, next_pay_due: '2027-01-31', waived: false } },
      reason: 'Paid at the AGM', actor: admin.userId,
    }]);

    // The History insert fails (reason over 500 characters): the membership change is rolled back too.
    const failed = await service.rpc('set_person_membership', {
      p_person: id, p_type: level, p_next_pay_due: '2028-01-31', p_waived: false, p_reason: 'x'.repeat(501), p_actor: admin.userId,
    });
    expect(failed.error?.code).toBe('23514');
    expect((await personOf(id)).next_pay_due).toBe('2027-01-31');
    expect(await logs()).toHaveLength(1);

    // Waived keeps no date; nothing changed writes no line.
    await must(service.rpc('set_person_membership', {
      p_person: id, p_type: level, p_next_pay_due: '2029-01-31', p_waived: true, p_reason: null, p_actor: admin.userId,
    }));
    expect(await personOf(id)).toMatchObject({ next_pay_due: null, next_pay_waived: true });
    await must(service.rpc('set_person_membership', {
      p_person: id, p_type: level, p_next_pay_due: null, p_waived: true, p_reason: null, p_actor: admin.userId,
    }));
    expect(await logs()).toHaveLength(2);
  });

  it('(1.0.7 R-F4) a signed-in user cannot call the new functions', async () => {
    const client = await signIn(await newLogin('Rogue'));
    const id = await newPerson('Target');
    expect((await client.rpc('replace_person_contacts', { p_person: id, p_emails: [], p_phones: null })).error?.code).toBe('42501');
    expect((await client.rpc('set_person_membership', {
      p_person: id, p_type: null, p_next_pay_due: null, p_waived: false, p_reason: null, p_actor: null,
    })).error?.code).toBe('42501');
  });

  // ---- R-F7: a new membership needs its own approval ----

  it('(1.0.7 R-F7) removing then reassigning an approved membership is Pending again; a change of level keeps the approval', async () => {
    const levelA = await newLevel({ requires_approval: true });
    const levelB = await newLevel({ requires_approval: true });
    const id = await newPerson('Approved', { membership_type: levelA });
    const approved = { membership_approved_at: new Date().toISOString(), membership_approved_by: admin.userId };
    await must(service.from('people').update(approved).eq('id', id));

    await must(service.from('people').update({ membership_type: levelB }).eq('id', id));
    expect((await personOf(id)).membership_approved_by).toBe(admin.userId);

    await must(service.rpc('set_person_membership', {
      p_person: id, p_type: null, p_next_pay_due: null, p_waived: false, p_reason: null, p_actor: admin.userId,
    }));
    expect(await personOf(id)).toMatchObject({ membership_approved_at: null, membership_approved_by: null });

    await must(service.from('people').update(approved).eq('id', id)); // as if the old approval were left behind
    await must(service.from('people').update({ membership_type: null }).eq('id', id));
    await must(service.from('people').update({ membership_type: levelA }).eq('id', id));
    expect(await personOf(id)).toMatchObject({ membership_type: levelA, membership_approved_at: null, membership_approved_by: null });
    const { data: dash } = await must(service.rpc('membership_dashboard'));
    expect(dash.pendingList.some((row: { id: number }) => row.id === id)).toBe(true);
  });

  // ---- R-F10: the Active total ----

  it('(1.0.7 R-F10) the Active total counts current, due soon, overdue, lifetime and waived, not pending, lapsed or none', async () => {
    const dashboard = async () => (await must(service.rpc('membership_dashboard'))).data;
    const before = await dashboard();
    const open = (d: { byState: Record<string, number> }) =>
      d.byState.current + d.byState.due_soon + d.byState.overdue + d.byState.lifetime + d.byState.waived;
    expect(before.totalActive).toBe(open(before));

    const annual = await newLevel({ renewal_mode: 'months', grace_days: 30 });
    const pending = await newLevel({ requires_approval: true });
    await newPerson('Act current', { membership_type: annual, next_pay_due: daysFromNow(90) });
    await newPerson('Act pending', { membership_type: pending, next_pay_due: daysFromNow(90) });
    await newPerson('Act lapsed', { membership_type: annual, next_pay_due: daysFromNow(-60) });
    await newPerson('Act none');

    const after = await dashboard();
    expect(after.totalActive - before.totalActive).toBe(1);
    expect(after.totalActive).toBe(open(after));
  });

  // ---- R-F11: the roster pages in a stable order ----

  it('(1.0.7 R-F11) member_roster pages with range() in the same order as the whole list', async () => {
    const level = await newLevel();
    for (const name of ['Zed', 'amy', 'Bob']) await newPerson(`Page ${name}`, { membership_type: level });
    const all = ((await must(service.rpc('member_roster'))).data as { id: number }[]).map((r) => r.id);
    const paged: number[] = [];
    for (let from = 0; ; from += 2) {
      const { data } = await must(service.rpc('member_roster').range(from, from + 1));
      paged.push(...(data as { id: number }[]).map((r) => r.id));
      if (data.length < 2) break;
    }
    expect(paged).toEqual(all);
  });
});
