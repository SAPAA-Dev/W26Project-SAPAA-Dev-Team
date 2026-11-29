/**
 * @jest-environment node
 */
// F016 Project 2b: person type, branching, duplicate check on create, every Annex attribute,
// membership, photo, report credits, roster. Supabase is mocked; the SQL is tested in __tests__/db.
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import {
  acceptTermsThisYear,
  assignReportsByName,
  branchPerson,
  checkNewPerson,
  countReportsByName,
  createPerson,
  exportRosterCsv,
  getMyProfile,
  getPerson,
  listPeople,
  listRoster,
  recordTermsAcceptance,
  removeMyPhoto,
  removePersonPhoto,
  setMembership,
  setMyEmails,
  setMyPhones,
  setMyPhoto,
  setPersonEmails,
  setPersonPhones,
  setPersonPhoto,
  updateMyProfile,
  updatePersonProfile,
} from '@/utils/person-actions';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));

type Log = [string, unknown[]][];
type Rows = unknown[] | ((log: Log) => unknown[]);

const ADMIN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const LOGIN = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const NOT_ADMIN = 'Only admins can manage people.';
const NOT_MEMBER = 'Sign in with an approved account to use this.';
const SAVE_FAILED = 'The change could not be saved.';

const rpc = jest.fn();
const sessionRpc = jest.fn();
const listUsers = jest.fn();
const getUserById = jest.fn();
const upload = jest.fn();
const remove = jest.fn();
const createSignedUrl = jest.fn();
const createSignedUrls = jest.fn();
const calls: Record<string, Log[]> = {};
let tables: Record<string, Rows> = {};
/** `table.op` -> the error that query answers with, for example `person_emails.insert`. */
let failures: Record<string, { code?: string; message: string }> = {};

function service() {
  return {
    rpc,
    auth: { admin: { listUsers, getUserById } },
    storage: { from: () => ({ upload, remove, createSignedUrl, createSignedUrls }) },
    from(table: string) {
      const log: Log = [];
      (calls[table] ??= []).push(log);
      let one = false;
      const chain: unknown = new Proxy(
        {},
        {
          get(_target, prop) {
            if (prop === 'then') {
              return (resolve: (value: unknown) => unknown, reject: (error: unknown) => unknown) => {
                const failed = log.map(([method]) => failures[`${table}.${method}`]).find(Boolean);
                const source = tables[table] ?? [];
                const rows = typeof source === 'function' ? source(log) : source;
                const result = failed
                  ? { data: null, error: failed }
                  : { data: one ? (rows[0] ?? null) : rows, error: null };
                return Promise.resolve(result).then(resolve, reject);
              };
            }
            return (...args: unknown[]) => {
              log.push([String(prop), args]);
              if (prop === 'single' || prop === 'maybeSingle') one = true;
              return chain;
            };
          },
        }
      );
      return chain;
    },
  };
}

/** Every call made on `table`, flattened. */
const made = (table: string) => (calls[table] ?? []).flat();
const lastUpdate = (table: string) => made(table).filter(([m]) => m === 'update').at(-1)?.[1][0];

function signIn(role: string | null, approved = true) {
  const user = role === null ? null : { id: ADMIN_ID, app_metadata: { role, authenticated: approved } };
  (createClient as jest.Mock).mockResolvedValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }) },
    rpc: sessionRpc,
  });
}

const person = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
  id,
  member_no: `SAPAA-${String(id).padStart(6, '0')}`,
  display_name: name,
  auth_user_id: null,
  activity_points: 0,
  merged_into: null,
  created_at: '2026-01-01T00:00:00Z',
  skills: [],
  focus_areas: [],
  socials: null,
  person_logins: [],
  site_stewards: [],
  ...extra,
});

const USERS = [
  { id: 'u1', email: 'ann@sapaa.test', app_metadata: { role: 'admin', authenticated: true } },
  { id: 'u2', email: 'cara@x.test', app_metadata: { role: 'steward', authenticated: false } },
  { id: ADMIN_ID, email: 'boss@sapaa.test', app_metadata: { role: 'admin', authenticated: true } },
];

const ANN = person(1, 'Ann Lee', {
  auth_user_id: 'u1',
  person_logins: [{ auth_user_id: 'u1' }],
  person_type: 'household',
  first_name: 'Ann',
  last_name: 'Lee',
  pronouns: 'she/her',
  nearest_leap_year: 2024,
  biography: 'Loves wetlands.',
  photo_path: '1/old.jpg',
  emergency_name: 'Sam',
  address_city: 'Edmonton',
  membership_type: 'paid_annual',
  next_pay_due: '2026-12-01',
  share_contact: true,
  person_emails: [
    { id: 2, email: 'b@x.test', label: null, is_primary: false },
    { id: 1, email: 'ann@home.test', label: 'home', is_primary: true },
  ],
  person_phones: [{ id: 1, number: '+1 780 555 0100', kind: 'mobile', is_primary: true }],
  person_terms_acceptances: [
    { year: 2025, accepted_at: '2025-03-01T00:00:00Z', recorded_by: null },
    { year: 2026, accepted_at: '2026-02-01T00:00:00Z', recorded_by: ADMIN_ID },
  ],
});
const KID = person(5, 'Kid Lee', { branched_from: 1 });
const CARA = person(2, 'Cara Moss', { person_logins: [{ auth_user_id: 'u2' }], socials: { email: 'cara@x.test' } });
const GONE = person(3, 'Gone Person', { merged_into: 1 });

const png = () => new File([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'me.png', { type: 'image/png' });
const form = (file: File) => {
  const data = new FormData();
  data.set('photo', file);
  return data;
};

/** The people table: all rows, or the ones an `eq('id', n)` or `eq('photo_path', p)` asks for. */
const peopleTable = (log: Log) => {
  const eq = (column: string) => log.find(([method, args]) => method === 'eq' && args[0] === column)?.[1][1];
  const id = eq('id');
  const photo = eq('photo_path');
  const other = log.find(([method, args]) => method === 'neq' && args[0] === 'id')?.[1][1];
  return [ANN, CARA, GONE, KID].filter((row) => (id === undefined || row.id === id) && row.id !== other && (photo === undefined || (row as { photo_path?: string }).photo_path === photo));
};
/** What each set_person_membership call wrote (1.0.7 R-F4). */
const savedMembership = () => rpc.mock.calls.filter(([name]) => name === 'set_person_membership').map(([, args]) => args);
/** member_roster() is read in pages with .range() (1.0.7 R-F11). */
const rosterAnswers = (...pages: unknown[]) => {
  const range = jest.fn();
  for (const page of pages) range.mockResolvedValueOnce(page);
  sessionRpc.mockReturnValue({ range });
  return range;
};

beforeEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
  for (const key of Object.keys(calls)) delete calls[key];
  failures = {};
  (createServerSupabase as jest.Mock).mockImplementation(service);
  listUsers.mockResolvedValue({ data: { users: USERS }, error: null });
  getUserById.mockImplementation(async (id: string) => ({ data: { user: USERS.find((u) => u.id === id) ?? null }, error: null }));
  upload.mockResolvedValue({ error: null });
  remove.mockResolvedValue({ error: null });
  createSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://signed.test/p.jpg' }, error: null });
  createSignedUrls.mockResolvedValue({ data: [], error: null });
  tables = {
    people: peopleTable,
    form_responses: [{ user_id: 'u1' }],
    person_report_credits: [{ person_id: 2 }, { person_id: 2 }],
    person_identity_log: [],
    // Levels are admin-defined rows now; setMembership looks the code up.
    membership_levels: (log) => {
      const code = log.find(([method, args]) => method === 'eq' && args[0] === 'code')?.[1][1];
      return ['paid_annual', 'in_kind_annual', 'lifetime', 'invited_guest', 'goa_staff'].filter((c) => c === code).map((c) => ({ code: c }));
    },
  };
  signIn('admin');
});

describe('(1.0.7 F016a) person type', () => {
  it('lists the type of each person and defaults an old row to individual', async () => {
    const people = await listPeople();
    expect(people.find((p) => p.id === 1)?.personType).toBe('household');
    expect(people.find((p) => p.id === 2)?.personType).toBe('individual');
  });

  it('creates an organization and refuses a type that is not on the list', async () => {
    rpc.mockResolvedValue({ data: 9, error: null });
    tables.people = [{ member_no: 'SAPAA-000009' }];
    const ok = await createPerson({ displayName: 'Nature Club', personType: 'organization', reason: 'New club' });
    expect(ok).toEqual({ success: true, data: { id: 9, memberNo: 'SAPAA-000009' } });
    expect(rpc).toHaveBeenCalledWith('create_person', {
      p_display_name: 'Nature Club', p_person_type: 'organization', p_email: null, p_reason: 'New club', p_actor: ADMIN_ID,
    });

    rpc.mockClear();
    const bad = await createPerson({ displayName: 'X', personType: 'club' as never, reason: 'r' });
    expect(bad).toEqual({ success: false, error: 'Choose individual, household or organization as the type.' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('changes the type through updatePersonProfile and refuses a wrong one', async () => {
    expect(await updatePersonProfile(1, { personType: 'organization' })).toEqual({ success: true });
    expect(lastUpdate('people')).toEqual({ person_type: 'organization' });
    const bad = await updatePersonProfile(1, { personType: 'family' as never });
    expect(bad.success).toBe(false);
  });
});

describe('(1.0.7 F016b) branching a member of a household', () => {
  it('branches a person and moves the chosen logins', async () => {
    rpc.mockResolvedValue({ data: 11, error: null });
    tables.people = [{ member_no: 'SAPAA-000011' }];
    const result = await branchPerson(1, { displayName: 'Kid Lee', personType: 'individual', loginIds: [LOGIN, LOGIN], reason: 'Own membership' });
    expect(result).toEqual({ success: true, data: { id: 11, memberNo: 'SAPAA-000011' } });
    expect(rpc).toHaveBeenCalledWith('branch_person', {
      p_from: 1, p_display_name: 'Kid Lee', p_person_type: 'individual', p_auth_user_ids: [LOGIN], p_reason: 'Own membership', p_actor: ADMIN_ID,
    });
  });

  it('refuses a non-admin, a bad login id, a long name and shows the database refusal', async () => {
    const input = { displayName: 'Kid', personType: 'individual' as const, loginIds: [], reason: 'r' };
    signIn('steward');
    expect(await branchPerson(1, input)).toEqual({ success: false, error: NOT_ADMIN });
    signIn('admin');
    expect(await branchPerson(1, { ...input, loginIds: ['nope'] })).toEqual({ success: false, error: 'Login not found.' });
    expect((await branchPerson(1, { ...input, displayName: 'x'.repeat(30) })).success).toBe(false);
    expect(rpc).not.toHaveBeenCalled();

    rpc.mockResolvedValue({ data: null, error: { code: '22023', message: 'That login is not on this person.' } });
    expect(await branchPerson(1, { ...input, loginIds: [LOGIN] })).toEqual({ success: false, error: 'That login is not on this person.' });
    rpc.mockResolvedValue({ data: null, error: { code: 'XX000', message: 'boom' } });
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await branchPerson(1, { ...input, loginIds: [LOGIN] })).toEqual({ success: false, error: SAVE_FAILED });
  });

  it('shows who a person branched from and the branches of a person', async () => {
    const parent = await getPerson(1);
    expect(parent?.profile.branches).toEqual([{ id: 5, memberNo: 'SAPAA-000005', displayName: 'Kid Lee' }]);
    const child = await getPerson(5);
    expect(child?.profile.branchedFrom).toEqual({ id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee' });
  });
});

describe('(1.0.7 F016c) duplicate check and creating a person with no login', () => {
  it('finds people by the same name or by any email they use, and no one for a new name', async () => {
    const byName = await checkNewPerson({ displayName: '  ann   LEE ' });
    expect(byName.map((p) => p.id)).toEqual([1]);
    const byProfileEmail = await checkNewPerson({ displayName: 'Someone Else', email: ' B@X.test' });
    expect(byProfileEmail.map((p) => p.id)).toEqual([1]);
    const byLoginEmail = await checkNewPerson({ displayName: 'Other', email: 'ann@sapaa.test' });
    expect(byLoginEmail.map((p) => p.id)).toEqual([1]);
    const byContactEmail = await checkNewPerson({ displayName: 'Other', email: 'cara@x.test' });
    expect(byContactEmail.map((p) => p.id)).toEqual([2]);
    expect(await checkNewPerson({ displayName: 'Brand New', email: 'new@x.test' })).toEqual([]);
    expect(await checkNewPerson({ displayName: 'Gone Person' })).toEqual([]);
  });

  it('answers nothing to a steward', async () => {
    signIn('steward');
    expect(await checkNewPerson({ displayName: 'Ann Lee' })).toEqual([]);
  });

  it('creates a person with an email and refuses a blank name, a bad email and a missing reason', async () => {
    rpc.mockResolvedValue({ data: 12, error: null });
    tables.people = [{ member_no: 'SAPAA-000012' }];
    const ok = await createPerson({ displayName: ' Old Friend ', personType: 'individual', email: ' old@x.test ', reason: 'Moved away' });
    expect(ok).toEqual({ success: true, data: { id: 12, memberNo: 'SAPAA-000012' } });
    expect(rpc).toHaveBeenCalledWith('create_person', expect.objectContaining({ p_display_name: 'Old Friend', p_email: 'old@x.test' }));

    rpc.mockClear();
    expect((await createPerson({ displayName: ' ', personType: 'individual', reason: 'r' })).success).toBe(false);
    expect((await createPerson({ displayName: 'A', personType: 'individual', email: 'nope', reason: 'r' })).success).toBe(false);
    expect((await createPerson({ displayName: 'A', personType: 'individual', reason: '' })).success).toBe(false);
    signIn('steward');
    expect(await createPerson({ displayName: 'A', personType: 'individual', reason: 'r' })).toEqual({ success: false, error: NOT_ADMIN });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('shows the database refusal of a create', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '22023', message: 'Give a name.' } });
    expect(await createPerson({ displayName: 'A', personType: 'individual', reason: 'r' })).toEqual({ success: false, error: 'Give a name.' });
  });
});

describe('(1.0.7 F016d) Annex attributes: names, address, leap year, biography, emergency contact', () => {
  it('(1.0.7 F016-annex) reads every attribute of a person', async () => {
    const detail = await getPerson(1);
    expect(detail?.profile).toMatchObject({
      personType: 'household',
      firstName: 'Ann',
      lastName: 'Lee',
      otherNames: null,
      pronouns: 'she/her',
      nearestLeapYear: 2024,
      biography: 'Loves wetlands.',
      address: { street: null, city: 'Edmonton', province: null, postalCode: null, country: null },
      emergencyContact: { name: 'Sam', relationship: null, phone: null, notes: null },
      shareContactWithMembers: true,
      photoUrl: 'https://signed.test/p.jpg',
    });
    expect(createSignedUrl).toHaveBeenCalledWith('1/old.jpg', 3600);
    expect(detail?.profile.emails.map((e) => e.email)).toEqual(['ann@home.test', 'b@x.test']);
  });

  it('(1.0.7 F016-annex) updates names, address, leap year, biography and emergency contact, and clears with null', async () => {
    const result = await updatePersonProfile(1, {
      displayName: ' Ann L ',
      firstName: ' Ann ',
      nickname: '',
      preferredLogin: 'google',
      address: { street: '1 Main St', postalCode: 'T5K 2A1' },
      nearestLeapYear: 2024,
      biography: 'Hello',
      emergencyContact: { name: 'Sam', phone: '780 555 0199' },
      shareContactWithMembers: false,
    });
    expect(result).toEqual({ success: true });
    expect(lastUpdate('people')).toEqual({
      display_name: 'Ann L',
      first_name: 'Ann',
      nickname: null,
      preferred_login: 'google',
      address_street: '1 Main St',
      address_postal_code: 'T5K 2A1',
      nearest_leap_year: 2024,
      biography: 'Hello',
      emergency_name: 'Sam',
      emergency_phone: '780 555 0199',
      share_contact: false,
    });
    expect(await updatePersonProfile(1, { nearestLeapYear: null, biography: null })).toEqual({ success: true });
    expect(lastUpdate('people')).toEqual({ nearest_leap_year: null, biography: null });
  });

  it('(1.0.7 F016-annex) (QA S5-PROF-13) refuses a long biography, a year that is not a leap year, a long name and a merged person', async () => {
    expect(await updatePersonProfile(1, { biography: 'x'.repeat(501) })).toEqual({
      success: false, error: 'The biography must be 500 characters or fewer.',
    });
    for (const year of [2023, 1900, 2104, 2024.5]) {
      expect((await updatePersonProfile(1, { nearestLeapYear: year })).success).toBe(false);
    }
    expect((await updatePersonProfile(1, { displayName: 'x'.repeat(30) })).success).toBe(false);
    expect((await updatePersonProfile(1, { preferredLogin: 'fax' as never })).success).toBe(false);
    expect((await updatePersonProfile(1, { firstName: 'x'.repeat(101) })).success).toBe(false);
    expect(made('people').some(([m]) => m === 'update')).toBe(false);

    expect(await updatePersonProfile(3, { nickname: 'x' })).toEqual({ success: false, error: expect.stringContaining('merged') });
    expect(await updatePersonProfile(99, { nickname: 'x' })).toEqual({ success: false, error: 'Person not found.' });
  });

  it.each([
    ['(QA S5-PM-11)', 'firstName', 'First name can be up to 100 characters.'],
    ['(QA S5-PM-11)', 'lastName', 'Last name can be up to 100 characters.'],
    ['(QA S5-PROF-13)', 'biography', 'The biography must be 500 characters or fewer.'],
  ])('%s an admin who sends too much %s get the plan wording and nothing is written', async (_tag, key, error) => {
    const tooLong = { [key]: 'x'.repeat(key === 'biography' ? 501 : 101) };
    expect(await updatePersonProfile(1, tooLong)).toEqual({ success: false, error });
    expect(lastUpdate('people')).toBeUndefined();
  });

  it('(1.0.7 F016-annex) refuses a steward, a bad id and a failed save', async () => {
    signIn('steward');
    expect(await updatePersonProfile(1, { nickname: 'x' })).toEqual({ success: false, error: NOT_ADMIN });
    signIn('admin');
    expect(await updatePersonProfile(0, { nickname: 'x' })).toEqual({ success: false, error: 'Person not found.' });
    failures['people.update'] = { code: 'XX000', message: 'boom' };
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await updatePersonProfile(1, { nickname: 'x' })).toEqual({ success: false, error: SAVE_FAILED });
  });

  it('(1.0.7 F016-annex) replaces the emails with one primary and refuses none, two, a duplicate and a bad address', async () => {
    const emails = [
      { email: ' A@x.test ', label: 'home', isPrimary: true },
      { email: 'b@x.test', label: null, isPrimary: false },
    ];
    rpc.mockResolvedValue({ data: null, error: null });
    expect(await setPersonEmails(1, emails)).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith('replace_person_contacts', {
      p_person: 1,
      p_emails: [
        { email: 'A@x.test', label: 'home', is_primary: true },
        { email: 'b@x.test', label: null, is_primary: false },
      ],
      p_phones: null,
    });

    expect(await setPersonEmails(1, [])).toEqual({ success: true });
    expect(await setPersonEmails(1, [{ ...emails[0], isPrimary: false }])).toEqual({ success: false, error: 'Choose exactly one primary email.' });
    expect((await setPersonEmails(1, emails.map((e) => ({ ...e, isPrimary: true })))).success).toBe(false);
    expect((await setPersonEmails(1, [emails[0], { ...emails[0], isPrimary: false }])).success).toBe(false);
    expect((await setPersonEmails(1, [{ email: 'nope', label: null, isPrimary: true }])).success).toBe(false);
    signIn('steward');
    expect(await setPersonEmails(1, emails)).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('(1.0.7 R-F4) saves the emails in one transaction: a refused list writes nothing, so the old emails stay', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '23505', message: 'duplicate' } });
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const result = await setPersonEmails(1, [{ email: 'new@x.test', label: null, isPrimary: true }]);
    expect(result).toEqual({ success: false, error: SAVE_FAILED });
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(made('person_emails').some(([m]) => m === 'delete' || m === 'insert')).toBe(false);
  });

  it('(1.0.7 F016-annex) replaces the phones with one primary and refuses a wrong kind and a missing primary', async () => {
    const phones = [
      { number: '780 555 0100', kind: 'mobile' as const, isPrimary: true },
      { number: '780 555 0101', kind: 'work' as const, isPrimary: false },
    ];
    rpc.mockResolvedValue({ data: null, error: null });
    expect(await setPersonPhones(1, phones)).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith('replace_person_contacts', {
      p_person: 1,
      p_emails: null,
      p_phones: [
        { number: '780 555 0100', kind: 'mobile', is_primary: true },
        { number: '780 555 0101', kind: 'work', is_primary: false },
      ],
    });
    expect((await setPersonPhones(1, [{ ...phones[0], kind: 'pager' as never }])).success).toBe(false);
    expect(await setPersonPhones(1, [{ ...phones[0], isPrimary: false }])).toEqual({ success: false, error: 'Choose exactly one primary phone.' });
    expect((await setPersonPhones(1, [{ ...phones[0], number: ' ' }])).success).toBe(false);
    signIn(null);
    expect(await setPersonPhones(1, phones)).toEqual({ success: false, error: NOT_ADMIN });
  });
});

describe('(1.0.7 F016d) Annex: preferred login, membership, next pay, annual terms', () => {
  it('(1.0.7 F016-annex) saves a membership type with a due date, with waived, and with none', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    const row = (type: string | null, due: string | null, waived: boolean) => ({ p_person: 1, p_type: type, p_next_pay_due: due, p_waived: waived, p_reason: null, p_actor: ADMIN_ID });
    expect(await setMembership(1, { type: 'paid_annual', nextPayDue: '2027-01-31', waived: false })).toEqual({ success: true });
    expect(await setMembership(1, { type: 'in_kind_annual', nextPayDue: '2027-01-31', waived: true })).toEqual({ success: true });
    expect(await setMembership(1, { type: null, nextPayDue: null, waived: false })).toEqual({ success: true });
    expect(savedMembership()).toEqual([row('paid_annual', '2027-01-31', false), row('in_kind_annual', null, true), row(null, null, false)]);
    expect(lastUpdate('people')).toBeUndefined();
  });

  it('(1.0.7 R-F16) refuses a new assignment to an inactive level', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    tables.membership_levels = [{ code: 'old_friend', active: false }];
    expect(await setMembership(2, { type: 'old_friend' as never, nextPayDue: null, waived: false })).toEqual({ success: false, error: 'That level is inactive. Make it active first.' });
    expect(savedMembership()).toEqual([]);
  });

  it('(1.0.7 R-F16) lets a person keep an inactive level they already have, for example to change the date', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    tables.membership_levels = [{ code: 'paid_annual', active: false }]; // Ann has paid_annual
    expect(await setMembership(1, { type: 'paid_annual', nextPayDue: '2027-06-30', waived: false })).toEqual({ success: true });
    expect(savedMembership()).toEqual([expect.objectContaining({ p_person: 1, p_type: 'paid_annual', p_next_pay_due: '2027-06-30' })]);
  });

  it('(1.0.7 F016-annex) refuses an unknown type, a bad date, a steward and a merged person', async () => {
    expect((await setMembership(1, { type: 'gold' as never, nextPayDue: null, waived: false })).success).toBe(false);
    expect((await setMembership(1, { type: 'paid_annual', nextPayDue: '2027-02-31', waived: false })).success).toBe(false);
    expect((await setMembership(1, { type: 'paid_annual', nextPayDue: 'soon', waived: false })).success).toBe(false);
    expect(made('people').some(([m]) => m === 'update')).toBe(false);
    expect(await setMembership(3, { type: 'lifetime', nextPayDue: null, waived: false })).toEqual({ success: false, error: expect.stringContaining('merged') });
    signIn('steward');
    expect(await setMembership(1, { type: 'lifetime', nextPayDue: null, waived: false })).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('(1.0.7 F016-annex) works out the membership state in Edmonton time', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    const state = async (extra: Record<string, unknown>) => {
      tables.people = [person(7, 'Pat', extra)];
      return (await listPeople())[0].membership;
    };
    expect(await state({ membership_type: 'lifetime', next_pay_due: '2020-01-01' })).toMatchObject({ state: 'lifetime' });
    expect(await state({ membership_type: 'paid_annual', next_pay_waived: true })).toMatchObject({ state: 'waived', waived: true });
    expect(await state({})).toMatchObject({ state: 'none', type: null });
    expect(await state({ membership_type: 'paid_annual', next_pay_due: '2026-11-07' })).toMatchObject({ state: 'overdue' });
    expect(await state({ membership_type: 'paid_annual', next_pay_due: '2026-11-08' })).toMatchObject({ state: 'due_soon' });
    expect(await state({ membership_type: 'paid_annual', next_pay_due: '2026-12-08' })).toMatchObject({ state: 'due_soon' });
    expect(await state({ membership_type: 'paid_annual', next_pay_due: '2026-12-09' })).toMatchObject({ state: 'current', nextPayDue: '2026-12-09' });
    // The level decides: no renewal period is lifetime; past due beyond its grace days is lapsed.
    const level = { name: 'Friend', colour: 'sky', renewal_months: 6, grace_days: 10 };
    expect(await state({ membership_type: 'friend', membership_levels: level, next_pay_due: '2026-10-29' })).toMatchObject({ state: 'overdue', levelName: 'Friend', levelColour: 'sky' });
    expect(await state({ membership_type: 'friend', membership_levels: level, next_pay_due: '2026-10-28' })).toMatchObject({ state: 'lapsed' });
    expect(await state({ membership_type: 'patron', membership_levels: { ...level, renewal_months: null } })).toMatchObject({ state: 'lifetime' });
    expect(await state({ membership_type: 'in_kind_annual' })).toMatchObject({ state: 'current' });
    // 2026-11-08T05:00Z is still 7 November 22:00 in Edmonton, so a due date of 7 November is not overdue yet.
    jest.setSystemTime(new Date('2026-11-08T05:00:00Z'));
    expect(await state({ membership_type: 'paid_annual', next_pay_due: '2026-11-07' })).toMatchObject({ state: 'due_soon' });
  });

  it('(1.0.7 F016-annex) records the terms of a year once and refuses a duplicate, a future year and a bad year', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    expect(await recordTermsAcceptance(1, 2026)).toEqual({ success: true });
    expect(made('person_terms_acceptances').find(([m]) => m === 'insert')?.[1][0]).toEqual({ person_id: 1, year: 2026, recorded_by: ADMIN_ID });

    failures['person_terms_acceptances.insert'] = { code: '23505', message: 'duplicate' };
    expect(await recordTermsAcceptance(1, 2026)).toEqual({ success: false, error: 'The terms for 2026 are already accepted.' });
    expect((await recordTermsAcceptance(1, 2027)).success).toBe(false);
    expect((await recordTermsAcceptance(1, 1999)).success).toBe(false);
    expect((await recordTermsAcceptance(1, 2025.5)).success).toBe(false);
    signIn('steward');
    expect(await recordTermsAcceptance(1, 2026)).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('(1.0.7 F016-annex) lists the terms by year and says whether this year is accepted', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    const detail = await getPerson(1);
    expect(detail?.profile.termsAcceptances).toEqual([
      { year: 2026, acceptedAt: '2026-02-01T00:00:00Z', recordedByEmail: 'boss@sapaa.test' },
      { year: 2025, acceptedAt: '2025-03-01T00:00:00Z', recordedByEmail: null },
    ]);
    expect(detail?.profile.acceptedTermsThisYear).toBe(true);
    jest.setSystemTime(new Date('2027-01-15T12:00:00Z'));
    expect((await getPerson(1))?.profile.acceptedTermsThisYear).toBe(false);
  });
});

describe('(1.0.7 F016-annex) photo', () => {
  it('(QA S5-PM-18) stores a PNG in the private bucket under the person, signs it and removes the old one', async () => {
    const result = await setPersonPhoto(1, form(png()));
    expect(result).toEqual({ success: true, data: { photoUrl: 'https://signed.test/p.jpg' } });
    const [path, , options] = upload.mock.calls[0];
    expect(path).toMatch(/^1\/[0-9a-f-]{36}\.png$/);
    expect(options).toMatchObject({ contentType: 'image/png', upsert: false });
    expect(lastUpdate('people')).toEqual({ photo_path: path });
    expect(remove).toHaveBeenCalledWith(['1/old.jpg']);
    expect(createSignedUrl).toHaveBeenCalledWith(path, 3600);
  });

  it('(QA S5-PM-18) refuses no file, a GIF, a file that only claims to be a PNG, a file over 5 MB and a merged person', async () => {
    const message = 'Choose a JPEG, PNG or WebP photo.';
    expect(await setPersonPhoto(1, new FormData())).toEqual({ success: false, error: message });
    expect(await setPersonPhoto(1, form(new File([Buffer.from('GIF89a')], 'a.gif', { type: 'image/gif' })))).toEqual({ success: false, error: message });
    expect(await setPersonPhoto(1, form(new File([Buffer.from('not an image')], 'a.png', { type: 'image/png' })))).toEqual({ success: false, error: message });
    const big = Buffer.alloc(5 * 1024 * 1024 + 1);
    big[0] = 0xff; big[1] = 0xd8; big[2] = 0xff;
    expect(await setPersonPhoto(1, form(new File([big], 'big.jpg', { type: 'image/jpeg' })))).toEqual({ success: false, error: 'The photo must be 5 MB or smaller.' });
    expect(await setPersonPhoto(3, form(png()))).toEqual({ success: false, error: expect.stringContaining('merged') });
    signIn('steward');
    expect(await setPersonPhoto(1, form(png()))).toEqual({ success: false, error: NOT_ADMIN });
    expect(upload).not.toHaveBeenCalled();
  });

  it('deletes the new file when the person cannot be updated, and keeps the old one', async () => {
    failures['people.update'] = { code: 'XX000', message: 'boom' };
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await setPersonPhoto(1, form(png()))).toEqual({ success: false, error: SAVE_FAILED });
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).not.toHaveBeenCalledWith(['1/old.jpg']);
  });

  it('removes a photo and refuses a steward', async () => {
    expect(await removePersonPhoto(1)).toEqual({ success: true });
    expect(lastUpdate('people')).toEqual({ photo_path: null });
    expect(remove).toHaveBeenCalledWith(['1/old.jpg']);
    signIn('steward');
    expect(await removePersonPhoto(1)).toEqual({ success: false, error: NOT_ADMIN });
  });

  // After a merge the kept person and the merged record name one object: the kept person took the merged one's photo.
  const mergedPhoto = (path: string) => {
    const kept = { ...ANN, photo_path: path };
    const merged = { ...GONE, photo_path: path };
    tables.people = (log: Log) => {
      const eq = (column: string) => log.find(([method, args]) => method === 'eq' && args[0] === column)?.[1][1];
      const other = log.find(([method, args]) => method === 'neq' && args[0] === 'id')?.[1][1];
      return [kept, CARA, merged].filter((row) => (eq('id') === undefined || row.id === eq('id')) && row.id !== other && (eq('photo_path') === undefined || (row as { photo_path?: string }).photo_path === eq('photo_path')));
    };
  };

  it('(1.0.7 R-F8) keeps the photo object on a replace when the merged record still names it', async () => {
    mergedPhoto('3/shared.jpg');
    expect((await setPersonPhoto(1, form(png()))).success).toBe(true);
    expect(remove).not.toHaveBeenCalled();
    expect(await removePersonPhoto(1)).toEqual({ success: true });
    expect(remove).not.toHaveBeenCalled();
  });

  it('(1.0.7 R-F8) keeps the photo object while a merge record (for its undo) names it', async () => {
    tables.person_identity_log = (log: Log) => (log.some(([method, args]) => method === 'or' && String(args[0]).includes('"1/old.jpg"')) ? [{ id: 4 }] : []);
    expect(await removePersonPhoto(1)).toEqual({ success: true });
    expect(remove).not.toHaveBeenCalled();
    const filter = String(made('person_identity_log').find(([method]) => method === 'or')?.[1][0]);
    expect(filter).toContain('moved->replaced->photo_path->>from.eq."1/old.jpg"');
    expect(filter).toContain('moved->filled->>photo_path.eq."1/old.jpg"');
  });
});

describe('(1.0.7 F016e) access: logins, approval and the derived SIR role', () => {
  it('shows each login with its approval and the role derived from the logins', async () => {
    const ann = await getPerson(1);
    expect(ann?.logins[0]).toMatchObject({ authUserId: 'u1', approved: true, role: 'admin' });
    expect(ann?.profile.sirRole).toBe('administrator');
    const cara = await getPerson(2);
    expect(cara?.logins[0]).toMatchObject({ approved: false, role: 'steward' });
    expect(cara?.profile.sirRole).toBe('member');
    expect(await getPerson(99)).toBeNull();
  });

  it('gives nothing to a steward', async () => {
    signIn('steward');
    expect(await getPerson(1)).toBeNull();
  });
});

describe('(1.0.7 F016f) government officials and invited guests', () => {
  it('accepts goa_staff and invited_guest as membership types', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    for (const type of ['goa_staff', 'invited_guest'] as const) {
      expect(await setMembership(1, { type, nextPayDue: null, waived: false })).toEqual({ success: true });
      expect(savedMembership().at(-1)).toMatchObject({ p_type: type });
    }
  });

  it('refuses a membership type that is not one of the five', async () => {
    expect((await setMembership(1, { type: 'guest' as never, nextPayDue: null, waived: false })).success).toBe(false);
  });
});

// The SQL half (approve and reject through decide_access_request) is in __tests__/db/decide-access-requests.test.ts.
describe('(US 1.0.7 AT18) GoA staff and Invited guest still go through the access request', () => {
  it('(US 1.0.7 AT18) gives the type but no app access: the login stays unapproved and the member is refused', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    for (const type of ['goa_staff', 'invited_guest'] as const) {
      expect(await setMembership(2, { type, nextPayDue: null, waived: true })).toEqual({ success: true });
    }
    // Only the membership RPC runs. The mock has no auth.admin.updateUserById, so an account flag write would fail the call.
    expect(rpc.mock.calls.map(([name]) => name)).toEqual(['set_person_membership', 'set_person_membership']);
    expect((await getPerson(2))?.logins[0]).toMatchObject({ authUserId: 'u2', approved: false });
    signIn('steward', false);
    expect(await getMyProfile()).toBeNull();
    expect(await updateMyProfile({ pronouns: 'they/them' })).toEqual({ success: false, error: NOT_MEMBER });
  });

  it('(US 1.0.7 AT18) shows the login approved once the access request approval has set the account flag', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    expect(await setMembership(2, { type: 'goa_staff', nextPayDue: null, waived: true })).toEqual({ success: true });
    const approvedCara = { ...USERS[1], app_metadata: { role: 'steward', authenticated: true } };
    listUsers.mockResolvedValue({ data: { users: [USERS[0], approvedCara, USERS[2]] }, error: null });
    getUserById.mockImplementation(async (id: string) => ({
      data: { user: [USERS[0], approvedCara, USERS[2]].find((u) => u.id === id) ?? null },
      error: null,
    }));
    expect((await getPerson(2))?.logins[0]).toMatchObject({ authUserId: 'u2', approved: true });
  });
});

describe('(1.0.7 F016g) everything hangs on the person: reports by typed name and report credits', () => {
  it('counts credited reports with the reports of the logins', async () => {
    const people = await listPeople();
    expect(people.find((p) => p.id === 1)?.reportCount).toBe(1);
    expect(people.find((p) => p.id === 2)?.reportCount).toBe(2);
    expect(made('person_report_credits')).toContainEqual(['is', ['form_responses.archived_at', null]]);
  });

  it('counts reports by typed steward name and moves nothing', async () => {
    rpc.mockResolvedValue({ data: 4, error: null });
    expect(await countReportsByName('Pat Q')).toEqual({ success: true, data: { count: 4 } });
    expect(rpc).toHaveBeenCalledWith('count_reports_by_name', { p_name: 'Pat Q' });
    expect((await countReportsByName('  ')).success).toBe(false);
    signIn('steward');
    expect(await countReportsByName('Pat Q')).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('gives reports by typed name to a person and returns the count from the history entry', async () => {
    rpc.mockResolvedValue({ data: 30, error: null });
    tables.person_identity_log = [{ other_person_id: null, moved: { by: 'name', report_ids: [1, 2, 3] } }];
    expect(await assignReportsByName(2, 'Pat Q', 'Typed on old reports')).toEqual({ success: true, data: { logId: 30, count: 3 } });
    expect(rpc).toHaveBeenCalledWith('assign_reports_by_name', { p_person: 2, p_name: 'Pat Q', p_reason: 'Typed on old reports', p_actor: ADMIN_ID });
  });

  it('refuses a missing reason, a bad person, a steward and shows the database refusal', async () => {
    expect((await assignReportsByName(2, 'Pat Q', '')).success).toBe(false);
    expect(await assignReportsByName(0, 'Pat Q', 'r')).toEqual({ success: false, error: 'Person not found.' });
    signIn('steward');
    expect(await assignReportsByName(2, 'Pat Q', 'r')).toEqual({ success: false, error: NOT_ADMIN });
    signIn('admin');
    rpc.mockResolvedValue({ data: null, error: { code: '22023', message: 'That person was merged.' } });
    expect(await assignReportsByName(2, 'Pat Q', 'r')).toEqual({ success: false, error: 'That person was merged.' });
  });

  it('describes a name assignment, a create and a branch in the history, and never offers undo for a create', async () => {
    tables.person_identity_log = [
      { id: 3, action: 'assign_reports', person_id: 1, other_person_id: null, undoes: null, moved: { by: 'name', name: 'Pat Q', report_ids: [1, 2] }, reason: null, actor: null, created_at: 'x', undone_at: null },
      { id: 2, action: 'branch', person_id: 5, other_person_id: 1, undoes: null, moved: { logins: ['a'] }, reason: null, actor: null, created_at: 'x', undone_at: null },
      { id: 1, action: 'create', person_id: 1, other_person_id: null, undoes: null, moved: {}, reason: null, actor: null, created_at: 'x', undone_at: null },
    ];
    const history = (await getPerson(1))!.history;
    expect(history.map((h) => h.summary)).toEqual(['2 reports (typed name Pat Q)', 'Branched from another person, 1 login moved', 'Created without a login']);
    expect(history.find((h) => h.action === 'create')?.canUndo).toBe(false);
  });
});

describe('(1.0.7 F016-annex) roster export', () => {
  it('exports every active person, guards formulas and quotes commas', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    tables.people = [
      ANN,
      person(2, '=HYPERLINK("x")', { pronouns: '@them', address_street: '1 Main St, Unit 4', person_emails: [{ id: 1, email: '-a@x.test', label: null, is_primary: true }] }),
      GONE,
    ];
    const result = await exportRosterCsv();
    if (!result.success) throw new Error(result.error);
    expect(result.data.filename).toBe('sapaa-members-2026-11-08.csv');
    const lines = result.data.csv.trim().split('\r\n');
    expect(lines).toHaveLength(3); // header + two active people (the merged one is left out)
    expect(lines[0]).toContain('Member number,Type,Display name');
    expect(lines[1]).toContain('SAPAA-000001,household,Ann Lee,Ann,Lee');
    expect(lines[1]).toContain('ann@home.test,+1 780 555 0100'.replace('+1', "'+1")); // primary email, primary phone (formula guard)
    expect(lines[1]).toContain(',paid_annual,due_soon,2026-12-01,N,Y,1');
    expect(lines[2]).toContain(`"'=HYPERLINK(""x"")"`);
    expect(lines[2]).toContain("'@them");
    expect(lines[2]).toContain("'-a@x.test");
    expect(lines[2]).toContain('"1 Main St, Unit 4"');
  });

  it('refuses a steward and a failed read', async () => {
    signIn('steward');
    expect(await exportRosterCsv()).toEqual({ success: false, error: NOT_ADMIN });
    signIn('admin');
    listUsers.mockResolvedValue({ data: { users: [] }, error: { message: 'down' } });
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await exportRosterCsv()).toEqual({ success: false, error: SAVE_FAILED });
  });
});

describe('(1.0.7 F016-annex) member actions on their own person', () => {
  beforeEach(() => {
    signIn('steward');
    tables.person_logins = [{ person_id: 1 }];
    tables.people = (log: Log) => (log.some(([m]) => m === 'or') ? [KID] : [ANN]);
  });

  it('(9.0.1 AT1) saves the display name and emergency contact on the caller person', async () => {
    expect(await updateMyProfile({ displayName: 'Annie', emergencyContact: { name: 'Pat', relationship: 'Partner', phone: '780 555 0199' } })).toEqual({ success: true });
    expect(lastUpdate('people')).toEqual({ display_name: 'Annie', emergency_name: 'Pat', emergency_relationship: 'Partner', emergency_phone: '780 555 0199' });
    expect(made('people').filter(([method, args]) => method === 'eq' && args[0] === 'id').at(-1)?.[1][1]).toBe(1);
  });

  it('(#501) refuses a member change to other names and writes nothing', async () => {
    expect(await updateMyProfile({ otherNames: 'Changed', displayName: 'Annie' })).toEqual({ success: false, error: 'Only an admin can change other names.' });
    expect(lastUpdate('people')).toBeUndefined();
  });

  it('(#501) saves my first and last name on my own person, never on an id the client sends', async () => {
    const patch = { firstName: ' Annabel ', lastName: 'Leigh', id: 2, personId: 2 };
    expect(await updateMyProfile(patch as never)).toEqual({ success: true });
    expect(lastUpdate('people')).toEqual({ first_name: 'Annabel', last_name: 'Leigh' });
    expect(made('people').filter(([method, args]) => method === 'eq' && args[0] === 'id').map(([, args]) => args[1])).toEqual([1, 1]);
  });

  it.each([
    ['(QA S5-PM-11)', 'firstName', 'First name can be up to 100 characters.'],
    ['(QA S5-PM-11)', 'lastName', 'Last name can be up to 100 characters.'],
    ['(QA S5-PROF-13)', 'biography', 'The biography must be 500 characters or fewer.'],
  ])('%s a member who sends too much %s get the plan wording and nothing is written', async (_tag, key, error) => {
    const tooLong = { [key]: 'x'.repeat(key === 'biography' ? 501 : 101) };
    expect(await updateMyProfile(tooLong)).toEqual({ success: false, error });
    expect(await updateMyProfile(tooLong)).toEqual({ success: false, error });
    expect(lastUpdate('people')).toBeUndefined();
  });

  it('(#501) refuses clearing a first name that is set on an individual and writes nothing', async () => {
    tables.people = () => [{ ...ANN, person_type: 'individual' }];
    expect(await updateMyProfile({ firstName: null })).toEqual({ success: false, error: 'First name is required.' });
    expect(lastUpdate('people')).toBeUndefined();
  });

  it('(#501) refuses a signed-in user with no approved access and writes nothing', async () => {
    signIn('steward', false);
    expect((await updateMyProfile({ firstName: 'Mallory' })).success).toBe(false);
    expect(lastUpdate('people')).toBeUndefined();
  });

  it.each([true, false])('(9.0.1 AT2) reads the emergency phone from storage after save success=%s', async (success) => {
    const stored = { ...ANN, emergency_phone: '780 555 0100' };
    tables.people = (log: Log) => {
      if (log.some(([method]) => method === 'or')) return [];
      const update = log.find(([method]) => method === 'update')?.[1][0];
      if (update && !failures['people.update']) Object.assign(stored, update);
      return [stored];
    };
    if (!success) {
      failures['people.update'] = { message: 'No network.' };
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
    }
    expect((await updateMyProfile({ emergencyContact: { phone: '780 555 0199' } })).success).toBe(success);
    expect((await getMyProfile())?.profile.emergencyContact.phone).toBe(success ? '780 555 0199' : '780 555 0100');
  });

  it.each(['missing-at.example.test', 'two@@example.test', 'has space@example.test'])('(9.0.1 AT3) refuses invalid email %s before a contact write', async (email) => {
    expect(await setMyEmails([{ email, label: null, isPrimary: true }])).toEqual({ success: false, error: 'Give a valid email address.' });
    expect(rpc).not.toHaveBeenCalled();
    expect(made('person_emails').some(([method]) => ['delete', 'insert', 'update'].includes(method))).toBe(false);
  });

  it('(9.0.1 AT3) accepts a valid contact email for the caller person', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    expect(await setMyEmails([{ email: 'volunteer@example.test', label: 'Home', isPrimary: true }])).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith('replace_person_contacts', { p_person: 1, p_emails: [{ email: 'volunteer@example.test', label: 'Home', is_primary: true }], p_phones: null });
  });

  it('reads my profile with branches and the signed photo', async () => {
    const mine = await getMyProfile();
    expect(mine).toMatchObject({ personId: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee' });
    expect(mine?.profile.firstName).toBe('Ann');
    expect(mine?.profile.branches).toEqual([{ id: 5, memberNo: 'SAPAA-000005', displayName: 'Kid Lee' }]);
    expect(mine?.profile.photoUrl).toBe('https://signed.test/p.jpg');
    expect(mine?.profile.sirRole).toBe('administrator'); // Ann's login u1 is an approved admin
  });

  it('gives null to someone not signed in, not approved, or with no person', async () => {
    signIn(null);
    expect(await getMyProfile()).toBeNull();
    signIn('steward', false);
    expect(await getMyProfile()).toBeNull();
    signIn('steward');
    tables.person_logins = [];
    expect(await getMyProfile()).toBeNull();
  });

  it('updates my details but never my type, and refuses a long biography', async () => {
    expect(await updateMyProfile({ pronouns: 'they/them', personType: 'organization' } as never)).toEqual({ success: true });
    expect(lastUpdate('people')).toEqual({ pronouns: 'they/them' });
    expect(made('people').filter(([m, a]) => m === 'eq' && a[0] === 'id').at(-1)?.[1][1]).toBe(1);
    expect((await updateMyProfile({ biography: 'x'.repeat(501) })).success).toBe(false);
    signIn('steward', false);
    expect(await updateMyProfile({ pronouns: 'x' })).toEqual({ success: false, error: NOT_MEMBER });
    signIn('steward');
    tables.person_logins = [];
    expect(await updateMyProfile({ pronouns: 'x' })).toEqual({ success: false, error: 'Your account is not linked to a person yet.' });
  });

  it('replaces my emails and phones and refuses a list without a primary', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    expect(await setMyEmails([{ email: 'me@x.test', label: null, isPrimary: true }])).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith('replace_person_contacts', {
      p_person: 1, p_emails: [{ email: 'me@x.test', label: null, is_primary: true }], p_phones: null,
    });
    expect(await setMyPhones([{ number: '780 555 0100', kind: 'home', isPrimary: true }])).toEqual({ success: true });
    expect((await setMyEmails([{ email: 'me@x.test', label: null, isPrimary: false }])).success).toBe(false);
    expect((await setMyPhones([{ number: '1', kind: 'home', isPrimary: false }])).success).toBe(false);
    signIn(null);
    expect(await setMyEmails([])).toEqual({ success: false, error: NOT_MEMBER });
    expect(await setMyPhones([])).toEqual({ success: false, error: NOT_MEMBER });
  });

  it('sets and removes my photo and refuses a wrong file', async () => {
    expect(await setMyPhoto(form(png()))).toEqual({ success: true, data: { photoUrl: 'https://signed.test/p.jpg' } });
    expect(upload.mock.calls[0][0]).toMatch(/^1\//);
    expect(await removeMyPhoto()).toEqual({ success: true });
    expect((await setMyPhoto(new FormData())).success).toBe(false);
    signIn(null);
    expect(await setMyPhoto(form(png()))).toEqual({ success: false, error: NOT_MEMBER });
    expect(await removeMyPhoto()).toEqual({ success: false, error: NOT_MEMBER });
  });

  it("accepts this year's terms once", async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    expect(await acceptTermsThisYear()).toEqual({ success: true });
    expect(made('person_terms_acceptances').find(([m]) => m === 'insert')?.[1][0]).toEqual({ person_id: 1, year: 2026, recorded_by: ADMIN_ID });
    failures['person_terms_acceptances.insert'] = { code: '23505', message: 'duplicate' };
    expect(await acceptTermsThisYear()).toEqual({ success: false, error: 'The terms for 2026 are already accepted.' });
    signIn('steward', false);
    expect(await acceptTermsThisYear()).toEqual({ success: false, error: NOT_MEMBER });
  });
});

describe('(1.0.7 F016-annex) members roster', () => {
  const row = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
    id, member_no: `SAPAA-${String(id).padStart(6, '0')}`, display_name: name, person_type: 'individual', membership_type: 'paid_annual',
    pronouns: null, biography: null, photo_path: null, emails: null, phones: null, ...extra,
  });

  it('lists the roster by name with signed photos and contact details, and searches', async () => {
    signIn('steward');
    rosterAnswers({
      data: [
        row(2, 'Zed', { emails: ['z@x.test'], phones: [], photo_path: '2/a.png', biography: 'Hi' }),
        row(1, 'Amy', { emails: [], phones: [], level_name: 'Paid annual', level_colour: 'sage', groups: [{ name: 'Board', role: 'Chair' }], fields: [{ key: 'bird', label: 'Bird', type: 'text', value: 'Heron' }] }),
      ],
      error: null,
    });
    createSignedUrls.mockResolvedValue({ data: [{ path: '2/a.png', signedUrl: 'https://signed.test/2.png', error: null }], error: null });
    const roster = await listRoster();
    rosterAnswers({ data: [row(2, 'Zed', { emails: ['z@x.test'], phones: [], photo_path: '2/a.png', biography: 'Hi' }), row(1, 'Amy')], error: null });
    expect(sessionRpc).toHaveBeenCalledWith('member_roster');
    expect(roster.map((r) => r.displayName)).toEqual(['Amy', 'Zed']);
    expect(roster[0]).toMatchObject({ memberNo: 'SAPAA-000001', contact: { emails: [], phones: [] }, photoUrl: null, levelName: 'Paid annual', levelColour: 'sage', groups: [{ name: 'Board', role: 'Chair' }], fields: [{ key: 'bird', value: 'Heron' }] });
    expect(roster[1]).toMatchObject({ levelName: null, levelColour: null, groups: [], fields: [] });
    expect(roster[1]).toMatchObject({ photoUrl: 'https://signed.test/2.png', biography: 'Hi', contact: { emails: ['z@x.test'], phones: [] } });
    expect(createSignedUrls).toHaveBeenCalledWith(['2/a.png'], 3600);
    expect((await listRoster(' zed ')).map((r) => r.id)).toEqual([2]);
    rosterAnswers({ data: [row(1, 'Amy')], error: null });
    expect((await listRoster('sapaa-000001')).map((r) => r.id)).toEqual([1]);
  });

  it('(1.0.7 R-F11) reads the roster in pages of 1000 until a short page, so a member on page 2 is listed', async () => {
    signIn('steward');
    const first = Array.from({ length: 1000 }, (_, i) => row(i + 10, `Member ${String(i).padStart(4, '0')}`));
    const range = rosterAnswers({ data: first, error: null }, { data: [row(5000, 'Zoe Page Two')], error: null });
    const roster = await listRoster();
    expect(range.mock.calls).toEqual([[0, 999], [1000, 1999]]);
    expect(roster).toHaveLength(1001);
    expect(roster.some((r) => r.displayName === 'Zoe Page Two')).toBe(true);
  });

  it('gives nothing to someone not approved and throws when the database fails', async () => {
    signIn('steward', false);
    expect(await listRoster()).toEqual([]);
    signIn(null);
    expect(await listRoster()).toEqual([]);
    expect(sessionRpc).not.toHaveBeenCalled();
    signIn('steward');
    rosterAnswers({ data: null, error: { message: 'down' } });
    await expect(listRoster()).rejects.toThrow('down');
  });
});
