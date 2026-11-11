/**
 * @jest-environment node
 */
// US 1.0.7 (F016, Project 2b): the person profile, branching, report credits and the members roster
// on a REAL local Supabase, not mocks. Skipped unless SUPABASE_LOCAL_URL is set. Run with
// `npm run test:db -- --runInBand` after `supabase start` and after 20261108000100_person_profile.sql is applied.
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

describeDb('person profile on the local Supabase (1.0.7 F016)', () => {
  const tag = `f016b-${randomBytes(3).toString('hex')}`;
  let url: string;
  let anonKey: string;
  let service: SupabaseClient;
  let admin: Login;
  let q11: number;
  let q12: number;
  const userIds: string[] = [];
  const reportIds: number[] = [];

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
  const emailsOf = async (id: number) =>
    (await must(service.from('person_emails').select('email, is_primary').eq('person_id', id).order('id'))).data as {
      email: string;
      is_primary: boolean;
    }[];
  const phonesOf = async (id: number) =>
    (await must(service.from('person_phones').select('number, is_primary').eq('person_id', id).order('id'))).data as {
      number: string;
      is_primary: boolean;
    }[];
  const yearsOf = async (id: number) =>
    (await must(service.from('person_terms_acceptances').select('year').eq('person_id', id).order('year'))).data.map(
      (row: { year: number }) => row.year
    );
  const creditsOf = async (id: number) =>
    (await must(service.from('person_report_credits').select('response_id').eq('person_id', id).order('response_id'))).data.map(
      (row: { response_id: number }) => row.response_id
    );
  const addEmail = (personId: number, email: string, primary: boolean) =>
    must(service.from('person_emails').insert({ person_id: personId, email, is_primary: primary }));
  const addPhone = (personId: number, number: string, primary: boolean) =>
    must(service.from('person_phones').insert({ person_id: personId, number, kind: 'mobile', is_primary: primary }));

  /** A person with no login, made by the same function the admin screen calls. */
  async function newLoginless(name: string, email: string | null = null): Promise<number> {
    const { data } = await must(
      rpc('create_person', { p_display_name: `${tag} ${name}`, p_person_type: 'individual', p_email: email, p_reason: 'Moved away' })
    );
    return data;
  }

  /** A report with no account and the typed Q11 email and/or Q12 steward name. */
  async function report(userId: string | null, typedEmail: string | null, typedName: string | null = null): Promise<number> {
    const { data } = await must(service.from('form_responses').insert({ user_id: userId, is_active: true }).select('id').single());
    reportIds.push(data.id);
    if (typedEmail !== null) {
      await must(service.from('answers').insert({ response_id: data.id, question_id: q11, obs_value: typedEmail }));
    }
    if (typedName !== null) {
      await must(service.from('answers').insert({ response_id: data.id, question_id: q12, obs_value: typedName }));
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
    const { data: anyQuestion } = await must(service.from('questions').select('section_id').limit(1).single());
    const makeQuestion = async (key: string, label: string) =>
      (
        await must(
          service
            .from('questions')
            .insert({ 'question key': key, section_id: anyQuestion.section_id, form_question: `${tag} ${label}`, is_active: false })
            .select('id')
            .single()
        )
      ).data.id;
    q11 = await makeQuestion(`Q11_${tag}`, 'email');
    q12 = await makeQuestion(`Q12_${tag}`, 'steward name');
  }, 60_000);

  afterAll(async () => {
    if (!service) return;
    const { data: people } = await service.from('people').select('id').like('display_name', `${tag}%`);
    const ids = (people ?? []).map((row: { id: number }) => row.id);
    // Credits go with their reports; the log rows they point at are deleted after.
    if (reportIds.length) await service.from('form_responses').delete().in('id', reportIds);
    for (const id of [q11, q12]) if (id) await service.from('questions').delete().eq('id', id);
    if (ids.length) {
      await service.from('person_report_credits').delete().in('person_id', ids);
      await service.from('person_emails').delete().in('person_id', ids);
      await service.from('person_phones').delete().in('person_id', ids);
      await service.from('person_terms_acceptances').delete().in('person_id', ids);
      await service.from('site_stewards').delete().in('steward_id', ids);
      const touching = `person_id.in.(${ids.join(',')}),other_person_id.in.(${ids.join(',')})`;
      await service.from('person_identity_log').delete().not('undoes', 'is', null).or(touching);
      await service.from('person_identity_log').delete().or(touching);
      await service.from('people').update({ branched_from: null }).in('id', ids);
    }
    for (const id of userIds) await service.auth.admin.deleteUser(id);
    // A merged person points at the person it was merged into, so delete those first.
    for (let pass = 0; pass < 3 && ids.length; pass++) {
      await service.from('people').delete().in('id', ids).not('merged_into', 'is', null);
      await service.from('people').delete().in('id', ids).is('merged_into', null);
    }
  }, 60_000);

  // ---- (d) the columns and their rules ----

  it('(1.0.7 F016-annex) a person takes every Annex attribute and a new person is an individual with no membership', async () => {
    const login = await newLogin('Annex');
    const fresh = await personOf(login.personId);
    expect(fresh).toMatchObject({ person_type: 'individual', membership_type: null, next_pay_waived: false, share_contact: false, branched_from: null });

    await must(
      service
        .from('people')
        .update({
          person_type: 'household', first_name: 'Ann', last_name: 'Annex', other_names: 'Marie', nickname: 'Annie', pronouns: 'she/her',
          preferred_login: 'google', address_street: '1 Main St', address_city: 'Edmonton', address_province: 'AB',
          address_postal_code: 'T5J 0A1', address_country: 'Canada', nearest_leap_year: 2024, biography: 'Birds and bogs.',
          photo_path: '1/photo.png', emergency_name: 'Bo', emergency_relationship: 'Partner', emergency_phone: '780-555-0100',
          emergency_notes: 'Call first', membership_type: 'lifetime', next_pay_due: '2027-01-31', next_pay_waived: true, share_contact: true,
        })
        .eq('id', login.personId)
    );
    expect(await personOf(login.personId)).toMatchObject({ person_type: 'household', membership_type: 'lifetime', nearest_leap_year: 2024, next_pay_due: '2027-01-31' });
  });

  it.each([
    ['a person type outside the list', { person_type: 'family' }],
    ['a preferred login outside the list', { preferred_login: 'facebook' }],
    ['a leap year that is not divisible by 4', { nearest_leap_year: 2023 }],
    ['a leap year before 1904', { nearest_leap_year: 1900 }],
    ['a leap year after 2100', { nearest_leap_year: 2104 }],
    ['a biography over 500 characters', { biography: 'x'.repeat(501) }],
    ['a pronouns value over 100 characters', { pronouns: 'x'.repeat(101) }],
  ])('(1.0.7 F016-annex) refuses %s', async (_label, patch) => {
    const login = await newLogin('Bad value');
    const { error } = await service.from('people').update(patch).eq('id', login.personId);
    expect(error?.code).toBe('23514');
  });

  it('(1.0.7 F016-annex) refuses a membership type that is not a membership level', async () => {
    const login = await newLogin('Bad level');
    const { error } = await service.from('people').update({ membership_type: 'gold' }).eq('id', login.personId);
    expect(error?.code).toBe('23503');
  });

  it('(1.0.7 F016-annex) a person has several emails and phones, one primary each, and no email twice', async () => {
    const login = await newLogin('Contacts');
    const mail = `${tag}-a@mail.test`;
    await addEmail(login.personId, mail, true);
    await addEmail(login.personId, `${tag}-b@mail.test`, false);
    await addPhone(login.personId, '780-555-0101', true);
    await addPhone(login.personId, '780-555-0102', false);

    const secondPrimary = await service.from('person_emails').insert({ person_id: login.personId, email: `${tag}-c@mail.test`, is_primary: true });
    expect(secondPrimary.error?.code).toBe('23505');
    const sameEmail = await service.from('person_emails').insert({ person_id: login.personId, email: mail.toUpperCase() });
    expect(sameEmail.error?.code).toBe('23505');
    const noAt = await service.from('person_emails').insert({ person_id: login.personId, email: 'not-an-email' });
    expect(noAt.error?.code).toBe('23514');
    const phonePrimary = await service.from('person_phones').insert({ person_id: login.personId, number: '1', is_primary: true });
    expect(phonePrimary.error?.code).toBe('23505');
    const badKind = await service.from('person_phones').insert({ person_id: login.personId, number: '2', kind: 'fax' });
    expect(badKind.error?.code).toBe('23514');
    expect((await emailsOf(login.personId)).map((row) => row.is_primary)).toEqual([true, false]);
  });

  it('(1.0.7 F016-annex) terms are accepted once per person and year', async () => {
    const login = await newLogin('Terms');
    await must(service.from('person_terms_acceptances').insert({ person_id: login.personId, year: 2026, recorded_by: admin.userId }));
    const again = await service.from('person_terms_acceptances').insert({ person_id: login.personId, year: 2026 });
    expect(again.error?.code).toBe('23505');
    await must(service.from('person_terms_acceptances').insert({ person_id: login.personId, year: 2027 }));
    expect(await yearsOf(login.personId)).toEqual([2026, 2027]);
  });

  it('(1.0.7 F016-annex) the photo bucket is private', async () => {
    const { data, error } = await service.storage.getBucket('person-photos');
    expect(error).toBeNull();
    expect(data).toMatchObject({ id: 'person-photos', public: false, file_size_limit: 5242880 });
    expect(data?.allowed_mime_types).toEqual(['image/jpeg', 'image/png', 'image/webp']);
  });

  it('(1.0.7 F016-annex) a member reads their own emails, not another person’s, and cannot write profile fields', async () => {
    const mine = await newLogin('Own');
    const theirs = await newLogin('Other');
    await addEmail(mine.personId, `${tag}-own@mail.test`, true);
    await addEmail(theirs.personId, `${tag}-their@mail.test`, true);
    const client = await signIn(mine);

    const rows = await client.from('person_emails').select('email, person_id');
    expect(rows.error).toBeNull();
    expect(rows.data).toEqual([{ email: `${tag}-own@mail.test`, person_id: mine.personId }]);
    const write = await client.from('person_emails').insert({ person_id: mine.personId, email: `${tag}-new@mail.test` });
    expect(write.error?.code).toBe('42501');
    // Membership and person type are set by the server only.
    const raise = await client.from('people').update({ membership_type: 'lifetime' }).eq('id', mine.personId);
    expect(raise.error?.code).toBe('42501');
    expect((await personOf(mine.personId)).membership_type).toBeNull();
  });

  // ---- (c) create_person ----

  it('(1.0.7 F016c) create_person makes a person with a member number, no login, a primary email, and a log row', async () => {
    const email = `${tag}-Created@Mail.Test`;
    const { data: id, error } = await rpc('create_person', {
      p_display_name: `${tag} Moved`, p_person_type: 'household', p_email: email, p_reason: 'Moved to BC',
    });
    expect(error).toBeNull();
    const person = await personOf(id);
    expect(person).toMatchObject({ display_name: `${tag} Moved`, person_type: 'household', auth_user_id: null, merged_into: null });
    expect(person.member_no).toBe(`SAPAA-${String(id).padStart(6, '0')}`);
    expect(await loginsOf(id)).toEqual([]);
    expect(await emailsOf(id)).toEqual([{ email, is_primary: true }]);
    const { data: entry } = await must(service.from('person_identity_log').select('*').eq('person_id', id).single());
    expect(entry).toMatchObject({ action: 'create', reason: 'Moved to BC', actor: admin.userId, other_person_id: null });
  });

  it('(1.0.7 F016c) create_person without an email makes no email row', async () => {
    const id = await newLoginless('No Email');
    expect(await emailsOf(id)).toEqual([]);
  });

  it.each([
    ['an empty name', { p_display_name: '  ' }, 'Give the new person a name of 1 to 29 characters.'],
    ['a name of 30 characters', { p_display_name: 'x'.repeat(30) }, 'Give the new person a name of 1 to 29 characters.'],
    ['an unknown type', { p_person_type: 'family' }, 'Choose individual, household or organization.'],
    ['an email without @', { p_email: 'nope' }, 'Give a valid email address.'],
    ['no reason', { p_reason: ' ' }, 'Give a reason of at most 500 characters.'],
  ])('(1.0.7 F016c) create_person refuses %s', async (_label, override, message) => {
    const { error } = await rpc('create_person', {
      p_display_name: `${tag} Valid`, p_person_type: 'individual', p_email: null, p_reason: 'r', ...override,
    });
    expect(error).toMatchObject({ code: '22023', message });
  });

  it('(1.0.7 F016c) a created person cannot be undone; merge it instead', async () => {
    const id = await newLoginless('Permanent');
    const { data: entry } = await must(service.from('person_identity_log').select('id').eq('person_id', id).single());
    const { error } = await rpc('undo_identity_action', { p_log_id: entry.id, p_reason: 'r' });
    expect(error).toMatchObject({ code: '22023', message: 'A created person cannot be undone. Merge the person into another person instead.' });
    expect((await personOf(id)).merged_into).toBeNull();
  });

  // ---- (b) branch_person ----

  it('(1.0.7 F016b) branch_person makes a new person that links back, takes the chosen logins, and undo moves them back', async () => {
    const a = await newLogin('Parent');
    const b = await newLogin('Child');
    const c = await newLogin('Spare');
    await must(rpc('merge_people', { p_survivor: a.personId, p_loser: b.personId, p_reason: 'Household' }));
    await must(rpc('merge_people', { p_survivor: a.personId, p_loser: c.personId, p_reason: 'Household' }));
    await must(service.from('people').update({ person_type: 'household' }).eq('id', a.personId));
    const reportId = await report(a.userId, null);
    expect((await personOf(a.personId)).auth_user_id).toBe(a.userId);

    // Branch the household's main login, so the main login of the household has to change.
    const { data: newId, error } = await rpc('branch_person', {
      p_from: a.personId, p_display_name: `${tag} Teen`, p_person_type: 'individual', p_auth_user_ids: [a.userId], p_reason: 'Own membership',
    });
    expect(error).toBeNull();
    const teen = await personOf(newId);
    expect(teen).toMatchObject({ branched_from: a.personId, person_type: 'individual', auth_user_id: a.userId, merged_into: null });
    expect(teen.id).not.toBe(a.personId);
    expect(await loginsOf(newId)).toEqual([a.userId]);
    expect(await loginsOf(a.personId)).toEqual([b.userId, c.userId].sort());
    const home = await personOf(a.personId);
    expect([b.userId, c.userId]).toContain(home.auth_user_id);
    // The report stays keyed by the login, so it follows the login to the new person.
    expect((await must(service.from('form_responses').select('user_id').eq('id', reportId).single())).data.user_id).toBe(a.userId);
    const { data: entry } = await must(
      service.from('person_identity_log').select('*').eq('action', 'branch').eq('other_person_id', newId).single()
    );
    expect(entry).toMatchObject({ person_id: a.personId, reason: 'Own membership', actor: admin.userId });
    expect(entry.moved.logins).toEqual([a.userId]);

    const { error: undoError } = await rpc('undo_identity_action', { p_log_id: entry.id, p_reason: 'Mistake' });
    expect(undoError).toBeNull();
    expect(await loginsOf(a.personId)).toEqual([a.userId, b.userId, c.userId].sort());
    expect(await loginsOf(newId)).toEqual([]);
    expect((await personOf(a.personId)).auth_user_id).toBe(a.userId);
    // The new person is closed by pointing it back at the person it came from.
    expect(await personOf(newId)).toMatchObject({ merged_into: a.personId, auth_user_id: null, branched_from: a.personId });
  });

  it('(1.0.7 F016b) branch_person may branch with no login at all', async () => {
    const parent = await newLoginless('Household');
    const { data: childId, error } = await rpc('branch_person', {
      p_from: parent, p_display_name: `${tag} Baby`, p_person_type: 'individual', p_auth_user_ids: [], p_reason: 'New member',
    });
    expect(error).toBeNull();
    expect(await personOf(childId)).toMatchObject({ branched_from: parent, auth_user_id: null });
    const { data: entry } = await must(service.from('person_identity_log').select('id').eq('action', 'branch').eq('other_person_id', childId).single());
    expect((await rpc('undo_identity_action', { p_log_id: entry.id, p_reason: 'r' })).error).toBeNull();
    expect((await personOf(childId)).merged_into).toBe(parent);
  });

  it('(1.0.7 F016b) refuses to undo a branch once the new person has changed', async () => {
    const a = await newLogin('Branch A');
    const b = await newLogin('Branch B');
    await must(rpc('merge_people', { p_survivor: a.personId, p_loser: b.personId, p_reason: 'r' }));
    const { data: newId } = await must(
      rpc('branch_person', { p_from: a.personId, p_display_name: `${tag} Grown`, p_person_type: 'individual', p_auth_user_ids: [b.userId], p_reason: 'r' })
    );
    const { data: entry } = await must(service.from('person_identity_log').select('id').eq('action', 'branch').eq('other_person_id', newId).single());
    await must(service.from('people').update({ membership_type: 'paid_annual' }).eq('id', newId));

    const { error } = await rpc('undo_identity_action', { p_log_id: entry.id, p_reason: 'r' });
    expect(error).toMatchObject({ code: '22023', message: 'The new person has changed since. Merge the two people instead.' });
    expect(await loginsOf(newId)).toEqual([b.userId]);
    expect((await personOf(newId)).merged_into).toBeNull();
  });

  it('(1.0.7 F016b) refuses a branch with a login of another person, a merged person, or a bad type', async () => {
    const a = await newLogin('Origin');
    const stranger = await newLogin('Stranger');
    const base = { p_from: a.personId, p_display_name: `${tag} Nope`, p_person_type: 'individual', p_auth_user_ids: [] as string[], p_reason: 'r' };

    const wrongLogin = await rpc('branch_person', { ...base, p_auth_user_ids: [stranger.userId] });
    expect(wrongLogin.error).toMatchObject({ code: '22023', message: 'A chosen login does not belong to this person.' });
    expect(await loginsOf(stranger.personId)).toEqual([stranger.userId]);

    const badType = await rpc('branch_person', { ...base, p_person_type: 'club' });
    expect(badType.error).toMatchObject({ code: '22023', message: 'Choose individual, household or organization.' });
    const noName = await rpc('branch_person', { ...base, p_display_name: '' });
    expect(noName.error).toMatchObject({ code: '22023', message: 'Give the new person a name of 1 to 29 characters.' });
    const missing = await rpc('branch_person', { ...base, p_from: 2_000_000_000 });
    expect(missing.error).toMatchObject({ code: '22023', message: 'Person not found.' });

    await must(rpc('merge_people', { p_survivor: stranger.personId, p_loser: a.personId, p_reason: 'r' }));
    const merged = await rpc('branch_person', base);
    expect(merged.error).toMatchObject({ code: '22023', message: 'A person who was merged cannot be branched.' });
  });

  // ---- reports by typed name, and report credits ----

  it('(1.0.7 F016g) assign_reports_by_name gives account-less reports with a matching Q12 name to the login, and undo takes them back', async () => {
    const person = await newLogin('Named');
    const typed = `${tag} Jane Doe`;
    const match = await report(null, null, `  ${typed.toUpperCase().replace(' ', '   ')} `);
    const otherName = await report(null, null, `${tag} John Roe`);
    const hasAccount = await report(admin.userId, null, typed);
    const emailOnly = await report(null, typed, null);

    expect((await must(service.rpc('count_reports_by_name', { p_name: typed }))).data).toBe(1);
    const { data: logId, error } = await rpc('assign_reports_by_name', { p_person: person.personId, p_name: typed, p_reason: 'Old reports' });
    expect(error).toBeNull();

    const owners = async () =>
      Object.fromEntries(
        (await must(service.from('form_responses').select('id, user_id').in('id', [match, otherName, hasAccount, emailOnly]))).data.map(
          (row: { id: number; user_id: string | null }) => [row.id, row.user_id]
        )
      );
    expect(await owners()).toEqual({ [match]: person.userId, [otherName]: null, [hasAccount]: admin.userId, [emailOnly]: null });
    const { data: entry } = await must(service.from('person_identity_log').select('*').eq('id', logId).single());
    expect(entry).toMatchObject({ action: 'assign_reports', person_id: person.personId, reason: 'Old reports', actor: admin.userId });
    expect(entry.moved).toMatchObject({ by: 'name', report_ids: [match], login: person.userId, credited: false });

    await must(rpc('undo_identity_action', { p_log_id: logId, p_reason: 'Wrong person' }));
    expect(await owners()).toEqual({ [match]: null, [otherName]: null, [hasAccount]: admin.userId, [emailOnly]: null });
    expect((await must(service.rpc('count_reports_by_name', { p_name: typed }))).data).toBe(1);
  });

  it('(1.0.7 F016g) assign_reports_by_name refuses an empty name, no match, no reason and an unknown person', async () => {
    const person = await newLogin('No Match');
    const empty = await rpc('assign_reports_by_name', { p_person: person.personId, p_name: '  ', p_reason: 'r' });
    expect(empty.error).toMatchObject({ code: '22023', message: 'Give the steward name typed on the reports.' });
    const none = await rpc('assign_reports_by_name', { p_person: person.personId, p_name: `${tag} Nobody`, p_reason: 'r' });
    expect(none.error).toMatchObject({ code: '22023', message: 'No report without an account has that name.' });
    const noReason = await rpc('assign_reports_by_name', { p_person: person.personId, p_name: `${tag} Nobody`, p_reason: '' });
    expect(noReason.error).toMatchObject({ code: '22023', message: 'Give a reason of at most 500 characters.' });
    const unknown = await rpc('assign_reports_by_name', { p_person: 2_000_000_000, p_name: `${tag} Nobody`, p_reason: 'r' });
    expect(unknown.error).toMatchObject({ code: '22023', message: 'Person not found.' });
    expect((await must(service.rpc('count_reports_by_name', { p_name: `${tag} Nobody` }))).data).toBe(0);
  });

  it('(1.0.7 F016g) a person with no login is credited with reports by typed email, and undo removes the credit', async () => {
    const personId = await newLoginless('Credited Email');
    const typed = `${tag}-gone@old.test`;
    const first = await report(null, typed);
    const second = await report(null, ` ${typed.toUpperCase()}`);
    const other = await report(null, `${tag}-else@old.test`);

    expect((await must(service.rpc('count_reports_by_email', { p_email: typed }))).data).toBe(2);
    const { data: logId, error } = await rpc('assign_reports_by_email', { p_person: personId, p_email: typed, p_reason: 'Deceased member' });
    expect(error).toBeNull();

    expect(await creditsOf(personId)).toEqual([first, second].sort((x, y) => x - y));
    // The reports still have no account.
    const { data: rows } = await must(service.from('form_responses').select('user_id').in('id', [first, second, other]));
    expect(rows.map((row: { user_id: string | null }) => row.user_id)).toEqual([null, null, null]);
    const { data: entry } = await must(service.from('person_identity_log').select('*').eq('id', logId).single());
    expect(entry.moved).toMatchObject({ by: 'email', credited: true, login: null });
    const { data: credit } = await must(service.from('person_report_credits').select('log_id').eq('response_id', first).single());
    expect(credit.log_id).toBe(logId);
    // A credited report is not offered again.
    expect((await must(service.rpc('count_reports_by_email', { p_email: typed }))).data).toBe(0);
    const again = await rpc('assign_reports_by_email', { p_person: personId, p_email: typed, p_reason: 'r' });
    expect(again.error).toMatchObject({ code: '22023', message: 'No report without an account has that email.' });

    await must(rpc('undo_identity_action', { p_log_id: logId, p_reason: 'Wrong person' }));
    expect(await creditsOf(personId)).toEqual([]);
    expect((await must(service.rpc('count_reports_by_email', { p_email: typed }))).data).toBe(2);
  });

  it('(1.0.7 F016g) a person with no login is credited with reports by typed name', async () => {
    const personId = await newLoginless('Credited Name');
    const typed = `${tag} Old Steward`;
    const match = await report(null, null, typed);
    const { data: logId, error } = await rpc('assign_reports_by_name', { p_person: personId, p_name: typed.toLowerCase(), p_reason: 'Moved away' });
    expect(error).toBeNull();
    expect(await creditsOf(personId)).toEqual([match]);
    const { data: entry } = await must(service.from('person_identity_log').select('moved').eq('id', logId).single());
    expect(entry.moved).toMatchObject({ by: 'name', credited: true });
  });

  it('(1.0.7 F016g) credits follow a merge and come back on undo', async () => {
    const gone = await newLoginless('Gone');
    const kept = await newLogin('Keeper');
    const typed = `${tag} Merge Steward`;
    const match = await report(null, null, typed);
    await must(rpc('assign_reports_by_name', { p_person: gone, p_name: typed, p_reason: 'r' }));
    expect(await creditsOf(gone)).toEqual([match]);

    const { data: mergeId } = await must(rpc('merge_people', { p_survivor: kept.personId, p_loser: gone, p_reason: 'Same volunteer' }));
    expect(await creditsOf(kept.personId)).toEqual([match]);
    expect(await creditsOf(gone)).toEqual([]);

    await must(rpc('undo_identity_action', { p_log_id: mergeId, p_reason: 'Wrong' }));
    expect(await creditsOf(gone)).toEqual([match]);
    expect(await creditsOf(kept.personId)).toEqual([]);
  });

  // ---- merge and undo of the new attributes ----

  it('(1.0.7 F016-annex) merge moves emails, phones and terms, fills blank attributes, and undo puts back exactly that', async () => {
    const kept = await newLogin('Kay Keep');
    const other = await newLogin('Olly Other');
    await must(
      service.from('people').update({ first_name: 'Kay', pronouns: 'she/her', person_type: 'household' }).eq('id', kept.personId)
    );
    await must(
      service
        .from('people')
        .update({
          first_name: 'Olly', last_name: 'Other', pronouns: 'he/him', biography: 'Mosses.', nearest_leap_year: 2020,
          emergency_name: 'Pat', membership_type: 'paid_annual', next_pay_due: '2027-03-01', next_pay_waived: true,
        })
        .eq('id', other.personId)
    );
    await addEmail(kept.personId, `${tag}-kp@mail.test`, true);
    await addEmail(kept.personId, `${tag}-shared@mail.test`, false);
    await addEmail(other.personId, `${tag}-op@mail.test`, true);
    await addEmail(other.personId, `${tag}-SHARED@mail.test`, false);
    await addPhone(kept.personId, '780-555-0001', true);
    await addPhone(other.personId, '780-555-0002', true);
    await addPhone(other.personId, '780-555-0001', false);
    for (const year of [2025, 2026]) await must(service.from('person_terms_acceptances').insert({ person_id: kept.personId, year }));
    for (const year of [2024, 2026]) await must(service.from('person_terms_acceptances').insert({ person_id: other.personId, year }));

    const { data: logId, error } = await rpc('merge_people', { p_survivor: kept.personId, p_loser: other.personId, p_reason: 'Same volunteer' });
    expect(error).toBeNull();

    // The survivor keeps its primary; the moved primary is demoted; the exact duplicate stays on the loser.
    expect(await emailsOf(kept.personId)).toEqual([
      { email: `${tag}-kp@mail.test`, is_primary: true },
      { email: `${tag}-shared@mail.test`, is_primary: false },
      { email: `${tag}-op@mail.test`, is_primary: false },
    ]);
    expect(await emailsOf(other.personId)).toEqual([{ email: `${tag}-SHARED@mail.test`, is_primary: false }]);
    expect(await phonesOf(kept.personId)).toEqual([
      { number: '780-555-0001', is_primary: true },
      { number: '780-555-0002', is_primary: false },
    ]);
    expect(await phonesOf(other.personId)).toEqual([{ number: '780-555-0001', is_primary: false }]);
    // The survivor's row wins for 2026; 2024 moves; the loser keeps its own 2026 row.
    expect(await yearsOf(kept.personId)).toEqual([2024, 2025, 2026]);
    expect(await yearsOf(other.personId)).toEqual([2026]);
    // Blank attributes are filled; attributes the survivor has stay.
    expect(await personOf(kept.personId)).toMatchObject({
      first_name: 'Kay', last_name: 'Other', pronouns: 'she/her', person_type: 'household', biography: 'Mosses.', nearest_leap_year: 2020,
      emergency_name: 'Pat', membership_type: 'paid_annual', next_pay_due: '2027-03-01', next_pay_waived: true, other_names: null,
    });
    const { data: entry } = await must(service.from('person_identity_log').select('moved').eq('id', logId).single());
    expect(Object.keys(entry.moved.filled).sort()).toEqual(
      ['biography', 'emergency_name', 'last_name', 'member_since', 'membership_type', 'nearest_leap_year', 'next_pay_due'].sort()
    );

    const { error: undoError } = await rpc('undo_identity_action', { p_log_id: logId, p_reason: 'Wrong merge' });
    expect(undoError).toBeNull();
    expect(await emailsOf(kept.personId)).toEqual([
      { email: `${tag}-kp@mail.test`, is_primary: true },
      { email: `${tag}-shared@mail.test`, is_primary: false },
    ]);
    expect(await emailsOf(other.personId)).toEqual([
      { email: `${tag}-op@mail.test`, is_primary: true },
      { email: `${tag}-SHARED@mail.test`, is_primary: false },
    ]);
    expect(await phonesOf(kept.personId)).toEqual([{ number: '780-555-0001', is_primary: true }]);
    expect(await phonesOf(other.personId)).toEqual([
      { number: '780-555-0002', is_primary: true },
      { number: '780-555-0001', is_primary: false },
    ]);
    expect(await yearsOf(kept.personId)).toEqual([2025, 2026]);
    expect(await yearsOf(other.personId)).toEqual([2024, 2026]);
    expect(await personOf(kept.personId)).toMatchObject({
      first_name: 'Kay', last_name: null, pronouns: 'she/her', biography: null, nearest_leap_year: null, emergency_name: null,
      membership_type: null, next_pay_due: null, next_pay_waived: false,
    });
    expect(await personOf(other.personId)).toMatchObject({ merged_into: null, last_name: 'Other', membership_type: 'paid_annual' });
  });

  it('(1.0.7 F016-annex) merge gives the survivor a primary email when the only primary was a duplicate, and undo removes it again', async () => {
    const kept = await newLogin('Promote Keep');
    const other = await newLogin('Promote Other');
    await addEmail(kept.personId, `${tag}-pk@mail.test`, false);
    await addEmail(other.personId, `${tag}-PK@mail.test`, true);
    await addEmail(other.personId, `${tag}-po@mail.test`, false);

    const { data: logId } = await must(rpc('merge_people', { p_survivor: kept.personId, p_loser: other.personId, p_reason: 'r' }));
    expect(await emailsOf(kept.personId)).toEqual([
      { email: `${tag}-pk@mail.test`, is_primary: true },
      { email: `${tag}-po@mail.test`, is_primary: false },
    ]);
    await must(rpc('undo_identity_action', { p_log_id: logId, p_reason: 'r' }));
    expect(await emailsOf(kept.personId)).toEqual([{ email: `${tag}-pk@mail.test`, is_primary: false }]);
    expect(await emailsOf(other.personId)).toEqual([
      { email: `${tag}-PK@mail.test`, is_primary: true },
      { email: `${tag}-po@mail.test`, is_primary: false },
    ]);
  });

  it('(1.0.7 F016-annex) undoing a merge leaves a filled attribute alone when the survivor changed it since', async () => {
    const kept = await newLogin('Edit Keep');
    const other = await newLogin('Edit Other');
    await must(service.from('people').update({ biography: 'From the loser' }).eq('id', other.personId));
    const { data: logId } = await must(rpc('merge_people', { p_survivor: kept.personId, p_loser: other.personId, p_reason: 'r' }));
    await must(service.from('people').update({ biography: 'Rewritten by the member' }).eq('id', kept.personId));
    await must(rpc('undo_identity_action', { p_log_id: logId, p_reason: 'r' }));
    expect((await personOf(kept.personId)).biography).toBe('Rewritten by the member');
  });

  it('(1.0.7 F016-annex) a detach is refused to undo once the new person has a profile value or an email', async () => {
    const a = await newLogin('Detach Keep');
    const b = await newLogin('Detach Split');
    await must(rpc('merge_people', { p_survivor: a.personId, p_loser: b.personId, p_reason: 'r' }));
    const { data: logId } = await must(rpc('detach_login', { p_auth_user_id: b.userId, p_display_name: `${tag} Split`, p_reason: 'r' }));
    const { data: entry } = await must(service.from('person_identity_log').select('other_person_id').eq('id', logId).single());
    await addEmail(entry.other_person_id, `${tag}-split@mail.test`, true);

    const { error } = await rpc('undo_identity_action', { p_log_id: logId, p_reason: 'r' });
    expect(error).toMatchObject({ code: '22023', message: 'The new person has changed since. Merge the two people instead.' });
  });

  // ---- (d) members roster ----

  it('(1.0.7 F016-annex) member_roster shows an approved member active people with a membership and their contact details', async () => {
    const viewer = await newLogin('Viewer');
    const sharing = await newLogin('Sharing');
    const private_ = await newLogin('Private');
    const none = await newLogin('No Membership');
    const closed = await newLogin('Closed');
    await must(service.from('people').update({ membership_type: 'paid_annual', share_contact: true, pronouns: 'they/them', biography: 'Hi', photo_path: '1/a.png' }).eq('id', sharing.personId));
    await must(service.from('people').update({ membership_type: 'goa_staff', share_contact: false }).eq('id', private_.personId));
    await must(service.from('people').update({ membership_type: 'lifetime' }).eq('id', closed.personId));
    await addEmail(sharing.personId, `${tag}-share-b@mail.test`, false);
    await addEmail(sharing.personId, `${tag}-share-a@mail.test`, true);
    await addPhone(sharing.personId, '780-555-0300', true);
    await addEmail(private_.personId, `${tag}-secret@mail.test`, true);
    await must(rpc('merge_people', { p_survivor: none.personId, p_loser: closed.personId, p_reason: 'r' }));
    // The merge fills the blank membership of the survivor, so give it one that is then removed again.
    await must(service.from('people').update({ membership_type: null }).eq('id', none.personId));

    const client = await signIn(viewer);
    const { data, error } = await client.rpc('member_roster');
    expect(error).toBeNull();
    const names = ['Viewer', 'Sharing', 'Private', 'No Membership', 'Closed'].map((name) => `${tag} ${name}`);
    const mine = (data as { display_name: string }[]).filter((row) => names.includes(row.display_name));
    // Viewer and No Membership have no membership, Closed was merged away: two members, sorted by name.
    expect(mine.map((row) => row.display_name)).toEqual([`${tag} Private`, `${tag} Sharing`]);
    const byName = Object.fromEntries(mine.map((row: { display_name: string }) => [row.display_name, row]));
    expect(byName[`${tag} Sharing`]).toMatchObject({
      id: sharing.personId, member_no: `SAPAA-${String(sharing.personId).padStart(6, '0')}`, person_type: 'individual',
      membership_type: 'paid_annual', pronouns: 'they/them', biography: 'Hi', photo_path: '1/a.png',
      emails: [`${tag}-share-a@mail.test`, `${tag}-share-b@mail.test`], phones: ['780-555-0300'],
    });
    // 1.0.7 FA-7: share_contact is no longer read, so a person who did not share is listed with contact too.
    // Not a member, or merged away: not listed.
    expect(byName[`${tag} Private`]).toMatchObject({ membership_type: 'goa_staff', emails: [`${tag}-secret@mail.test`], phones: [] });
    expect(mine.some((row) => row.display_name === `${tag} No Membership` || row.display_name === `${tag} Closed`)).toBe(false);
  });

  it('(1.0.7 F016-annex) member_roster returns nothing for a member who is not approved or not signed in', async () => {
    const waiting = await newLogin('Waiting', 'steward', false);
    const member = await newLogin('Listed');
    await must(service.from('people').update({ membership_type: 'in_kind_annual', share_contact: true }).eq('id', member.personId));
    await addEmail(member.personId, `${tag}-listed@mail.test`, true);

    const unapproved = await (await signIn(waiting)).rpc('member_roster');
    expect(unapproved.error).toBeNull();
    expect(unapproved.data).toEqual([]);
    const anonymous = await createClient(url, anonKey, options).rpc('member_roster');
    expect(anonymous.error?.code).toBe('42501');
  });

  it('(1.0.7 F016-annex) the server may call member_roster with the service role', async () => {
    const member = await newLogin('Server Listed');
    await must(service.from('people').update({ membership_type: 'invited_guest' }).eq('id', member.personId));
    const { data, error } = await service.rpc('member_roster');
    expect(error).toBeNull();
    expect((data as { id: number }[]).some((row) => row.id === member.personId)).toBe(true);
  });

  // ---- who may call what ----

  it('(1.0.7 F016-annex) a signed-in user cannot call the admin functions', async () => {
    const a = await newLogin('Rogue');
    const client = await signIn(a);
    const calls: [string, Record<string, unknown>][] = [
      ['create_person', { p_display_name: `${tag} X`, p_person_type: 'individual', p_email: null, p_reason: 'r', p_actor: a.userId }],
      ['branch_person', { p_from: a.personId, p_display_name: `${tag} X`, p_person_type: 'individual', p_auth_user_ids: [], p_reason: 'r', p_actor: a.userId }],
      ['assign_reports_by_name', { p_person: a.personId, p_name: 'x', p_reason: 'r', p_actor: a.userId }],
      ['count_reports_by_name', { p_name: 'x' }],
      ['person_untouched', { p_id: a.personId, p_logins: [] }],
    ];
    for (const [name, args] of calls) expect((await client.rpc(name, args)).error?.code).toBe('42501');
    expect((await client.from('person_report_credits').insert({ person_id: a.personId, response_id: 1 })).error?.code).toBe('42501');
  });

  it('(1.0.7 F016-annex) running the migration again keeps what members and admins entered', async () => {
    const login = await newLogin('Rerun');
    await addEmail(login.personId, `${tag}-rerun@mail.test`, true);
    await must(service.from('people').update({ first_name: 'Edited', biography: 'Kept' }).eq('id', login.personId));
    const { execFileSync: run } = await import('node:child_process');
    const db = process.env.SUPABASE_LOCAL_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
    // 000200 and 20261109 changed member_roster and merge_people, so run them again after 000100 puts the older ones back.
    run('psql', [db, '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-c', 'drop function if exists public.member_roster()'], { stdio: 'ignore' });
    for (const name of ['20261108000100_person_profile.sql', '20261108000200_membership_admin.sql', '20261109000000_person_frank_answers.sql', '20261110000000_person_review_fixes.sql']) {
      run('psql', [db, '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-f', path.join(__dirname, '../../supabase/migrations', name)], {
        stdio: ['ignore', 'ignore', 'ignore'],
      });
    }
    expect(await emailsOf(login.personId)).toEqual([{ email: `${tag}-rerun@mail.test`, is_primary: true }]);
    expect(await personOf(login.personId)).toMatchObject({ first_name: 'Edited', biography: 'Kept' });
  });
});
