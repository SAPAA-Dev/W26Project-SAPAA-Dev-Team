/**
 * @jest-environment node
 */
// US 1.0.7 AT40 (review of #468) on a REAL local Supabase, not mocks. Skipped unless SUPABASE_LOCAL_URL is set.
// beforeAll runs 20261111000000_approve_membership_atomically.sql twice, so it is also checked to be safe to run
// twice. Every row this file makes carries a random tag and is deleted in afterAll.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const localUrl = process.env.SUPABASE_LOCAL_URL;
const describeDb = localUrl ? describe : describe.skip;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const PASSWORD = 'f016-local-only-Passw0rd';
const migrationFile = path.join(__dirname, '../../supabase/migrations/20261111000000_approve_membership_atomically.sql');

describeDb('approve_person_membership on the local Supabase (1.0.7 AT40)', () => {
  const hex = randomBytes(3).toString('hex');
  const tag = `ap-${hex}`;
  const keyTag = `ap${hex}`;
  let url: string;
  let anonKey: string;
  let service: SupabaseClient;
  let adminId: string;
  const userIds: string[] = [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function must(query: PromiseLike<{ data: any; error: unknown }>): Promise<{ data: any }> {
    const result = await query;
    if (result.error) throw new Error(JSON.stringify(result.error));
    return result;
  }

  async function newLogin(role: string): Promise<{ id: string; email: string }> {
    const email = `${tag}-${randomBytes(4).toString('hex')}@example.test`;
    const { data, error } = await service.auth.admin.createUser({
      email, password: PASSWORD, email_confirm: true,
      app_metadata: { role, authenticated: true }, user_metadata: { full_name: `${tag} ${role}` },
    });
    if (error) throw error;
    userIds.push(data.user.id);
    return { id: data.user.id, email };
  }

  const thisYear = () => Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton', year: 'numeric' }).format(new Date()));

  async function newMember(withTerms = true): Promise<number> {
    const code = `${keyTag}_lv${randomBytes(2).toString('hex')}`;
    await must(service.from('membership_levels').insert({ code, name: `${tag} level`, renewal_months: 12, requires_approval: true }));
    const { data: id } = await must(service.rpc('create_person', {
      p_display_name: `${tag} Member`, p_person_type: 'individual', p_email: null, p_reason: 'Imported', p_actor: adminId,
    }));
    await must(service.from('people').update({ membership_type: code, next_pay_due: '2026-12-31' }).eq('id', id));
    if (withTerms) await must(service.from('person_terms_acceptances').insert({ person_id: id, year: thisYear(), recorded_by: adminId }));
    return id;
  }

  const personOf = async (id: number) => (await must(service.from('people').select('*').eq('id', id).single())).data;
  const logsOf = async (id: number) =>
    (await must(service.from('person_identity_log').select('moved, reason, actor').eq('person_id', id).eq('action', 'membership'))).data;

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
    // The SQL connection comes from the same `supabase status` as the API URL, so the migration runs on the
    // database this test checks, never on one named by another setting.
    const dbUrl = status.DB_URL;
    expect(new URL(dbUrl).hostname).toMatch(/^(127\.0\.0\.1|localhost)$/);
    for (let run = 0; run < 2; run++) {
      execFileSync('psql', [dbUrl, '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-f', migrationFile], { stdio: ['ignore', 'ignore', 'inherit'] });
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
    adminId = (await newLogin('admin')).id;
  }, 60_000);

  afterAll(async () => {
    if (!service) return;
    const { data: people } = await service.from('people').select('id').like('display_name', `${tag}%`);
    const ids = (people ?? []).map((row: { id: number }) => row.id);
    if (ids.length) {
      await service.from('person_identity_log').delete().in('person_id', ids);
      await service.from('person_terms_acceptances').delete().in('person_id', ids);
    }
    for (const id of userIds) await service.auth.admin.deleteUser(id);
    if (ids.length) await service.from('people').delete().in('id', ids);
    await service.from('membership_levels').delete().like('code', `${keyTag}%`);
  }, 60_000);

  it('(1.0.7 AT40) approves and writes the History entry together', async () => {
    const id = await newMember();
    await must(service.rpc('approve_person_membership', { p_person: id, p_reason: 'Board minutes', p_actor: adminId }));
    const person = await personOf(id);
    expect(person.membership_approved_at).not.toBeNull();
    expect(person.membership_approved_by).toBe(adminId);
    const level = person.membership_type;
    expect(await logsOf(id)).toEqual(expect.arrayContaining([{
      moved: { old: { type: level, next_pay_due: '2026-12-31', waived: false }, new: { type: level, next_pay_due: '2026-12-31', waived: false }, approved: true },
      reason: 'Board minutes', actor: adminId,
    }]));
    const again = await service.rpc('approve_person_membership', { p_person: id, p_reason: null, p_actor: adminId });
    expect(again.error).toMatchObject({ code: '22023', message: 'This membership is already approved.' });
  });

  it('(1.0.7 AT40) keeps the person Pending when the History entry cannot be written', async () => {
    const id = await newMember();
    const before = (await logsOf(id)).length;
    // The log refuses a reason over 500 characters, so the insert fails after the update in the same call.
    const failed = await service.rpc('approve_person_membership', { p_person: id, p_reason: 'x'.repeat(501), p_actor: adminId });
    expect(failed.error?.code).toBe('23514');
    expect((await personOf(id)).membership_approved_at).toBeNull();
    expect(await logsOf(id)).toHaveLength(before);
    // A retry with a valid reason then works and logs once.
    await must(service.rpc('approve_person_membership', { p_person: id, p_reason: 'Retry', p_actor: adminId }));
    expect(await logsOf(id)).toHaveLength(before + 1);
  });

  it("(1.0.7 AT40) refuses to approve without this year's terms and changes nothing", async () => {
    const id = await newMember(false);
    const refused = await service.rpc('approve_person_membership', { p_person: id, p_reason: null, p_actor: adminId });
    expect(refused.error).toMatchObject({ code: '22023', message: "Record this year's terms before approving." });
    expect((await personOf(id)).membership_approved_at).toBeNull();
    expect(await logsOf(id)).toHaveLength(0);
  });

  it('(1.0.7 AT40) refuses when the level was changed to one that needs no approval, and changes nothing', async () => {
    const id = await newMember();
    // Another admin moves the person to a level without approval after the app checked the old one.
    const free = `${keyTag}_free${randomBytes(2).toString('hex')}`;
    await must(service.from('membership_levels').insert({ code: free, name: `${tag} free level`, renewal_months: 12, requires_approval: false }));
    await must(service.from('people').update({ membership_type: free }).eq('id', id));
    const before = (await logsOf(id)).length;
    const refused = await service.rpc('approve_person_membership', { p_person: id, p_reason: null, p_actor: adminId });
    expect(refused.error).toMatchObject({ code: '22023', message: 'This level does not need approval.' });
    const person = await personOf(id);
    expect(person.membership_approved_at).toBeNull();
    expect(person.membership_approved_by).toBeNull();
    expect(await logsOf(id)).toHaveLength(before);
  });

  it('(1.0.7 AT40) a signed-in user cannot call it', async () => {
    const login = await newLogin('steward');
    const client = createClient(url, anonKey, options);
    const { error } = await client.auth.signInWithPassword({ email: login.email, password: PASSWORD });
    if (error) throw error;
    const id = await newMember();
    expect((await client.rpc('approve_person_membership', { p_person: id, p_reason: null, p_actor: login.id })).error?.code).toBe('42501');
    expect((await personOf(id)).membership_approved_at).toBeNull();
  });
});
