/**
 * @jest-environment node
 */
// US 1.0.7 (F016): the person identity model on a REAL local Supabase, not mocks.
// Skipped unless SUPABASE_LOCAL_URL is set. Run with `npm run test:db -- --runInBand` after
// `supabase start` and after 20261108000000_person_identity.sql is applied.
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

interface Login {
  userId: string;
  email: string;
  personId: number;
}

describeDb('person identity on the local Supabase (1.0.7)', () => {
  const tag = `f016-${randomBytes(3).toString('hex')}`;
  let url: string;
  let anonKey: string;
  let service: SupabaseClient;
  let admin: Login;
  let siteId: number;
  let q11: number;
  const userIds: string[] = [];
  const reportIds: number[] = [];

  // Throws on an error, so the data that comes back is never null.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function must(query: PromiseLike<{ data: any; error: unknown }>): Promise<{ data: any }> {
    const result = await query;
    if (result.error) throw new Error(JSON.stringify(result.error));
    return result;
  }

  async function newLogin(name: string, role = 'steward'): Promise<Login> {
    const email = `${tag}-${randomBytes(4).toString('hex')}@example.test`;
    const { data, error } = await service.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
      app_metadata: { role, authenticated: true },
      user_metadata: { full_name: `${tag} ${name}` },
    });
    if (error) throw error;
    userIds.push(data.user.id);
    const { data: link } = await must(
      service.from('person_logins').select('person_id').eq('auth_user_id', data.user.id).single()
    );
    return { userId: data.user.id, email, personId: link.person_id };
  }

  async function signIn(login: Login): Promise<SupabaseClient> {
    const client = createClient(url, anonKey, options);
    const { error } = await client.auth.signInWithPassword({ email: login.email, password: PASSWORD });
    if (error) throw error;
    return client;
  }

  const personOf = async (id: number) =>
    (await must(service.from('people').select('*').eq('id', id).single())).data;
  const loginsOf = async (id: number) =>
    (await must(service.from('person_logins').select('auth_user_id').eq('person_id', id))).data
      .map((row: { auth_user_id: string }) => row.auth_user_id)
      .sort();
  const rpc = (name: string, args: Record<string, unknown>) => service.rpc(name, { ...args, p_actor: admin.userId });

  async function report(userId: string | null, typedEmail: string | null): Promise<number> {
    const { data } = await must(service.from('form_responses').insert({ user_id: userId, is_active: true }).select('id').single());
    reportIds.push(data.id);
    if (typedEmail !== null) {
      await must(service.from('answers').insert({ response_id: data.id, question_id: q11, obs_value: typedEmail }));
    }
    return data.id;
  }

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
    const { data: sites } = await must(service.from('sites_pa').select('id, site_stewards(site_id)').order('id'));
    // site_id is the key of site_stewards, so the embed is one row or null.
    siteId = sites.find((site: { site_stewards: unknown }) => site.site_stewards === null).id;
    const { data: anyQuestion } = await must(service.from('questions').select('section_id').limit(1).single());
    const { data: question } = await must(
      service
        .from('questions')
        .insert({ 'question key': `Q11_${tag}`, section_id: anyQuestion.section_id, form_question: `${tag} email`, is_active: false })
        .select('id')
        .single()
    );
    q11 = question.id;
  }, 60_000);

  afterAll(async () => {
    if (!service) return;
    const { data: people } = await service.from('people').select('id').like('display_name', `${tag}%`);
    const ids = (people ?? []).map((row: { id: number }) => row.id);
    if (reportIds.length) await service.from('form_responses').delete().in('id', reportIds);
    if (q11) await service.from('questions').delete().eq('id', q11);
    if (ids.length) {
      await service.from('site_stewards').delete().in('steward_id', ids);
      const touching = `person_id.in.(${ids.join(',')}),other_person_id.in.(${ids.join(',')})`;
      await service.from('person_identity_log').delete().not('undoes', 'is', null).or(touching);
      await service.from('person_identity_log').delete().or(touching);
    }
    for (const id of userIds) await service.auth.admin.deleteUser(id);
    // A merged person points at the person it was merged into, so delete those first.
    for (let pass = 0; pass < 3 && ids.length; pass++) {
      await service.from('people').delete().in('id', ids).not('merged_into', 'is', null);
      await service.from('people').delete().in('id', ids).is('merged_into', null);
    }
  }, 60_000);

  /** Two people: the one kept (with a site, points, a skill and a contact email) and the one merged away. */
  async function twoPeople() {
    const kept = await newLogin('Ann Lee');
    const other = await newLogin('Ann L');
    await must(service.from('people').update({ activity_points: 2, skills: ['Bird ID'] }).eq('id', kept.personId));
    await must(
      service.from('people').update({ activity_points: 5, skills: ['Bird ID', 'Mosses'], focus_areas: ['Wetlands'] }).eq('id', other.personId)
    );
    await must(service.from('site_stewards').insert({ site_id: siteId, steward_id: other.personId }));
    await must(service.from('socials').insert({ person_id: other.personId, email: `${tag}@contact.test` }));
    return { kept, other };
  }

  it('(1.0.7 AT1) a member number follows the id and stays when the name and the email change', async () => {
    const login = await newLogin('Member');
    const before = await personOf(login.personId);
    expect(before.member_no).toBe(`SAPAA-${String(login.personId).padStart(6, '0')}`);

    await must(service.from('people').update({ display_name: `${tag} Renamed` }).eq('id', login.personId));
    await must(service.auth.admin.updateUserById(login.userId, { email: `${tag}-new@example.test` }));
    expect((await personOf(login.personId)).member_no).toBe(before.member_no);
  });

  it('(1.0.7 AT1) a member number cannot be written', async () => {
    const login = await newLogin('Fixed');
    const { error } = await service.from('people').update({ member_no: 'SAPAA-999999' }).eq('id', login.personId);
    expect(error).not.toBeNull();
  });

  it('(1.0.7 AT2, AT4) merge moves logins, site, points, skills and contact; undo puts them back', async () => {
    const { kept, other } = await twoPeople();

    const { data: logId, error } = await rpc('merge_people', { p_survivor: kept.personId, p_loser: other.personId, p_reason: 'Same volunteer' });
    expect(error).toBeNull();

    const merged = await personOf(other.personId);
    expect(merged.merged_into).toBe(kept.personId);
    expect(merged.merged_at).not.toBeNull();
    expect(merged.activity_points).toBe(0);
    const survivor = await personOf(kept.personId);
    expect(survivor.activity_points).toBe(7);
    expect(survivor.skills).toEqual(['Bird ID', 'Mosses']);
    expect(survivor.focus_areas).toEqual(['Wetlands']);
    expect(await loginsOf(kept.personId)).toEqual([kept.userId, other.userId].sort());
    expect((await must(service.from('site_stewards').select('steward_id').eq('site_id', siteId).single())).data.steward_id).toBe(kept.personId);
    expect((await must(service.from('socials').select('person_id').eq('email', `${tag}@contact.test`).single())).data.person_id).toBe(kept.personId);

    // AT7: who, when and why.
    const { data: entry } = await must(service.from('person_identity_log').select('*').eq('id', logId).single());
    expect(entry).toMatchObject({ action: 'merge', person_id: kept.personId, other_person_id: other.personId, reason: 'Same volunteer', actor: admin.userId });
    expect(entry.created_at).not.toBeNull();

    const { error: undoError } = await rpc('undo_identity_action', { p_log_id: logId, p_reason: 'Wrong merge' });
    expect(undoError).toBeNull();

    const restored = await personOf(other.personId);
    expect(restored).toMatchObject({ merged_into: null, merged_at: null, activity_points: 5, auth_user_id: other.userId });
    const back = await personOf(kept.personId);
    expect(back.activity_points).toBe(2);
    expect(back.skills).toEqual(['Bird ID']);
    expect(back.focus_areas).toEqual([]);
    expect(await loginsOf(other.personId)).toEqual([other.userId]);
    expect((await must(service.from('site_stewards').select('steward_id').eq('site_id', siteId).single())).data.steward_id).toBe(other.personId);
    expect((await must(service.from('socials').select('person_id').eq('email', `${tag}@contact.test`).single())).data.person_id).toBe(other.personId);
    await must(service.from('site_stewards').delete().eq('site_id', siteId));
  });

  it('(1.0.7 AT2) refuses to merge a person with themselves or a person already merged', async () => {
    const a = await newLogin('Merge A');
    const b = await newLogin('Merge B');
    const c = await newLogin('Merge C');

    const self = await rpc('merge_people', { p_survivor: a.personId, p_loser: a.personId, p_reason: 'r' });
    expect(self.error).toMatchObject({ code: '22023', message: 'Choose two different people.' });

    await must(rpc('merge_people', { p_survivor: a.personId, p_loser: b.personId, p_reason: 'r' }));
    const again = await rpc('merge_people', { p_survivor: c.personId, p_loser: b.personId, p_reason: 'r' });
    expect(again.error).toMatchObject({ code: '22023', message: 'A person who was already merged cannot be merged again.' });
    // The merged record is kept, not deleted.
    expect((await personOf(b.personId)).merged_into).toBe(a.personId);
  });

  it('(1.0.7 AT4) refuses to undo a merge while a later change is in the way, and twice', async () => {
    const a = await newLogin('Undo A');
    const b = await newLogin('Undo B');
    const typed = `${tag}-undo@old.test`;
    await report(null, typed);

    const { data: mergeId } = await must(rpc('merge_people', { p_survivor: a.personId, p_loser: b.personId, p_reason: 'r' }));
    const { data: assignId } = await must(rpc('assign_reports_by_email', { p_person: a.personId, p_email: typed, p_reason: 'r' }));

    const blocked = await rpc('undo_identity_action', { p_log_id: mergeId, p_reason: 'r' });
    expect(blocked.error).toMatchObject({ code: '22023', message: 'A later change to these people must be undone first.' });

    await must(rpc('undo_identity_action', { p_log_id: assignId, p_reason: 'r' }));
    await must(rpc('undo_identity_action', { p_log_id: mergeId, p_reason: 'r' }));
    const twice = await rpc('undo_identity_action', { p_log_id: mergeId, p_reason: 'r' });
    expect(twice.error).toMatchObject({ code: '22023', message: 'This was already undone.' });
  });

  it('(1.0.7 AT5) detach makes a new person with a new member number and the login’s own reports', async () => {
    const a = await newLogin('Detach A');
    const b = await newLogin('Detach B');
    const reportId = await report(b.userId, null);
    await must(rpc('merge_people', { p_survivor: a.personId, p_loser: b.personId, p_reason: 'r' }));

    const { data: logId, error } = await rpc('detach_login', { p_auth_user_id: b.userId, p_display_name: `${tag} Split`, p_reason: 'Two people' });
    expect(error).toBeNull();
    const { data: entry } = await must(service.from('person_identity_log').select('other_person_id').eq('id', logId).single());
    const fresh = await personOf(entry.other_person_id);

    expect(fresh.id).not.toBe(a.personId);
    expect(fresh.id).not.toBe(b.personId);
    expect(fresh.member_no).toBe(`SAPAA-${String(fresh.id).padStart(6, '0')}`);
    expect(await loginsOf(fresh.id)).toEqual([b.userId]);
    expect(await loginsOf(a.personId)).toEqual([a.userId]);
    // The report stays keyed by the login, so it now belongs to the new person.
    const { data: row } = await must(service.from('form_responses').select('user_id').eq('id', reportId).single());
    expect(row.user_id).toBe(b.userId);
  });

  it('(1.0.7 AT5) refuses to detach the only login of a person', async () => {
    const alone = await newLogin('Alone');
    const { error } = await rpc('detach_login', { p_auth_user_id: alone.userId, p_display_name: `${tag} X`, p_reason: 'r' });
    expect(error).toMatchObject({ code: '22023', message: 'This person has only one login. There is nothing to detach.' });
  });

  it('(1.0.7 AT6) assigns only account-less reports whose typed email matches, and undo puts them back', async () => {
    const person = await newLogin('Old Reports');
    const typed = `${tag}-ann@old.test`;
    const match = await report(null, `  ${typed.toUpperCase()} `);
    const otherEmail = await report(null, `${tag}-someone@old.test`);
    const hasAccount = await report(admin.userId, typed);

    expect((await must(service.rpc('count_reports_by_email', { p_email: typed }))).data).toBe(1);
    const { data: logId } = await must(rpc('assign_reports_by_email', { p_person: person.personId, p_email: typed, p_reason: 'Old reports' }));

    const owners = async () =>
      Object.fromEntries(
        (await must(service.from('form_responses').select('id, user_id').in('id', [match, otherEmail, hasAccount]))).data.map(
          (row: { id: number; user_id: string | null }) => [row.id, row.user_id]
        )
      );
    expect(await owners()).toEqual({ [match]: person.userId, [otherEmail]: null, [hasAccount]: admin.userId });
    const { data: entry } = await must(service.from('person_identity_log').select('*').eq('id', logId).single());
    expect(entry).toMatchObject({ action: 'assign_reports', reason: 'Old reports', actor: admin.userId });
    expect(entry.moved.report_ids).toEqual([match]);

    await must(rpc('undo_identity_action', { p_log_id: logId, p_reason: 'Wrong person' }));
    expect(await owners()).toEqual({ [match]: null, [otherEmail]: null, [hasAccount]: admin.userId });
  });

  it('(1.0.7 AT6) refuses an assignment when no account-less report has the email', async () => {
    const person = await newLogin('No Reports');
    const { error } = await rpc('assign_reports_by_email', { p_person: person.personId, p_email: `${tag}-none@old.test`, p_reason: 'r' });
    expect(error).toMatchObject({ code: '22023', message: 'No report without an account has that email.' });
  });

  it('(1.0.7 AT7) a signed-in user cannot merge or read the identity log', async () => {
    const a = await newLogin('Rogue A');
    const b = await newLogin('Rogue B');
    const client = await signIn(a);

    const merge = await client.rpc('merge_people', { p_survivor: a.personId, p_loser: b.personId, p_reason: 'r', p_actor: a.userId });
    expect(merge.error?.code).toBe('42501');
    const log = await client.from('person_identity_log').select('id').limit(1);
    expect(log.error?.code).toBe('42501');
    expect((await personOf(b.personId)).merged_into).toBeNull();
  });

  it('(1.0.7 AT8) both logins of a merged person reach the same person and either can edit it', async () => {
    const a = await newLogin('Signed A');
    const b = await newLogin('Signed B');
    await must(rpc('merge_people', { p_survivor: a.personId, p_loser: b.personId, p_reason: 'r' }));
    const first = await signIn(a);
    const second = await signIn(b);

    expect((await first.rpc('current_person_id')).data).toBe(a.personId);
    expect((await second.rpc('current_person_id')).data).toBe(a.personId);

    const { data: updated, error } = await second
      .from('people')
      .update({ display_name: `${tag} Edited` })
      .eq('id', a.personId)
      .select('id, display_name');
    expect(error).toBeNull();
    expect(updated).toEqual([{ id: a.personId, display_name: `${tag} Edited` }]);
  });

  it('(1.0.7 AT8) a login cannot edit the merged record it came from', async () => {
    const a = await newLogin('Closed A');
    const b = await newLogin('Closed B');
    await must(rpc('merge_people', { p_survivor: a.personId, p_loser: b.personId, p_reason: 'r' }));
    const client = await signIn(b);

    const { data } = await client.from('people').update({ display_name: `${tag} Nope` }).eq('id', b.personId).select('id');
    expect(data).toEqual([]);
    expect((await personOf(b.personId)).display_name).toBe(`${tag} Closed B`);
  });
});
