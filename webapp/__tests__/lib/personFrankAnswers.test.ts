/**
 * @jest-environment node
 */
// US 1.0.7, Frank's answers of Nov 9 (FA-1 merge choices, FA-2 Super-User, FA-3 logged expiry, FA-5 pending,
// FA-7 roster contact, FA-8 required details). Supabase is mocked; the SQL is tested in __tests__/db.
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import { missingRequired } from '@/lib/personRequired';
import { GROUPS_ENABLED } from '@/lib/membershipFeatures';
import {
  approveMembership, getMergePreview, getMyProfile, getPerson, getSuperUserAccess, listPeople, listRoster, mergePeople,
  setMembership, setMyEmails, setSuperUser, updateMyProfile,
} from '@/utils/person-actions';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));

type Log = [string, unknown[]][];
type Rows = unknown[] | ((log: Log) => unknown[]);

const ADMIN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const NOT_ADMIN = 'Only admins can manage people.';
const NOT_MEMBER = 'Sign in with an approved account to use this.';
const REASON_ERROR = 'Give a reason of at most 500 characters.';
const NOT_SUPER_USER = 'Only a Super-User can make or remove a Super-User.';

const rpc = jest.fn();
const sessionRpc = jest.fn();
const listUsers = jest.fn();
const getUserById = jest.fn();
const calls: Record<string, Log[]> = {};
let tables: Record<string, Rows> = {};

function service() {
  return {
    rpc,
    auth: { admin: { listUsers, getUserById } },
    storage: { from: () => ({ createSignedUrls: jest.fn().mockResolvedValue({ data: [], error: null }) }) },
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
                const source = tables[table] ?? [];
                const rows = typeof source === 'function' ? source(log) : source;
                return Promise.resolve({ data: one ? (rows[0] ?? null) : rows, error: null, count: rows.length }).then(resolve, reject);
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

const made = (table: string) => (calls[table] ?? []).flat();
/** Every row passed to insert() on the table. */
const inserted = (table: string) => made(table).filter(([m]) => m === 'insert').flatMap(([, a]) => [a[0]].flat());
const lastUpdate = (table: string) => made(table).filter(([m]) => m === 'update').at(-1)?.[1][0];
const eqOf = (log: Log, column: string) => log.find(([m, a]) => m === 'eq' && a[0] === column)?.[1][1];
const hasEq = (log: Log, column: string, value: unknown) => eqOf(log, column) === value;

function signIn(role: string | null, approved = true) {
  const user = role === null ? null : { id: ADMIN_ID, app_metadata: { role, authenticated: approved } };
  (createClient as jest.Mock).mockResolvedValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }) },
    rpc: sessionRpc,
  });
}

const person = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
  id, member_no: `SAPAA-${String(id).padStart(6, '0')}`, display_name: name, auth_user_id: null, activity_points: 0,
  merged_into: null, created_at: '2026-01-01T00:00:00Z', skills: [], focus_areas: [], socials: null, person_logins: [],
  site_stewards: [], person_type: 'individual', person_emails: [], person_phones: [], person_terms_acceptances: [], ...extra,
});
const LEVEL = { name: 'Paid annual', colour: 'forest', renewal_months: 12, renewal_mode: 'calendar_year', grace_days: 30, requires_approval: true };
const THIS_YEAR = Number(new Date().getFullYear());

/** Rows for a people query: filtered by eq(id) or in(id). */
const peopleTable = (rows: Record<string, unknown>[]) => (log: Log) => {
  const ids = log.find(([m, a]) => m === 'in' && a[0] === 'id')?.[1][1] as number[] | undefined;
  const id = eqOf(log, 'id');
  return rows.filter((r) => (id === undefined || r.id === id) && (!ids || ids.includes(r.id as number)));
};

beforeEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
  for (const key of Object.keys(calls)) delete calls[key];
  (createServerSupabase as jest.Mock).mockImplementation(service);
  rpc.mockResolvedValue({ data: 7, error: null });
  listUsers.mockResolvedValue({ data: { users: [{ id: 'u1', email: 'ann@x.test', app_metadata: { role: 'admin', authenticated: true } }] }, error: null });
  getUserById.mockImplementation(async (id: string) => ({
    data: { user: { id, email: `${id}@x.test`, app_metadata: id === 'u1' ? { role: 'admin', authenticated: true } : { role: 'steward', authenticated: true } } },
    error: null,
  }));
  tables = { people: [], person_identity_log: [], form_responses: [], person_logins: [] };
  signIn('admin');
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-8) missingRequired', () => {
  const full = {
    profile: { personType: 'individual' as const, firstName: 'Ann', lastName: 'Lee', emails: [{ email: 'a@x.test' }], address: { street: '1 Main', city: 'Edmonton' } },
    membership: { type: 'paid_annual', nextPayDue: '2026-12-31', waived: false, state: 'current' as const },
  };

  it('is empty for a complete person', () => {
    expect(missingRequired(full.profile, full.membership, true)).toEqual([]);
  });

  it('lists every empty required detail in order', () => {
    const empty = { personType: 'individual' as const, firstName: ' ', lastName: null, emails: [], address: { street: null, city: '' } };
    expect(missingRequired(empty, { type: null, nextPayDue: null, waived: false, state: 'none' }, false)).toEqual([
      'Membership level', 'First name', 'Last name', 'Email', 'Street address', 'City', 'Terms accepted this year',
    ]);
  });

  it('asks for the expiry only with a level, and not when waived or lifetime', () => {
    const noDate = { type: 'paid_annual', nextPayDue: null, waived: false, state: 'current' as const };
    expect(missingRequired(full.profile, noDate, true)).toEqual(['Membership expiry']);
    expect(missingRequired(full.profile, { ...noDate, waived: true, state: 'waived' }, true)).toEqual([]);
    expect(missingRequired(full.profile, { ...noDate, type: 'lifetime', state: 'lifetime' }, true)).toEqual([]);
  });

  it('needs only a display name for a household or an organization', () => {
    const org = { ...full.profile, personType: 'organization' as const, firstName: null, lastName: null };
    expect(missingRequired(org, full.membership, true)).toEqual([]);
  });

  it('is on every summary: listPeople shows what is missing and what is complete', async () => {
    tables.people = [
      person(1, 'Ann Lee'),
      person(2, 'Bea Fir', {
        first_name: 'Bea', last_name: 'Fir', address_street: '1 Main', address_city: 'Edmonton',
        person_emails: [{ id: 1, email: 'b@x.test', label: null, is_primary: true }],
        person_terms_acceptances: [{ year: THIS_YEAR, accepted_at: 'x', recorded_by: null }],
        membership_type: 'lifetime', membership_levels: { ...LEVEL, name: 'Lifetime', renewal_months: null, renewal_mode: 'never', requires_approval: false },
      }),
    ];
    const list = await listPeople();
    expect(list.find((p) => p.id === 2)?.missingRequired).toEqual([]);
    expect(list.find((p) => p.id === 1)?.missingRequired).toContain('Email');
  });
});

describe('(1.0.7 FA-9) groups feature switch', () => {
  it('is off for 2026', () => expect(GROUPS_ENABLED).toBe(false));
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-1) merge with a choice per field', () => {
  const ann = person(1, 'Ann Lee', { first_name: 'Ann', address_street: '1 Main St', address_city: 'Edmonton', pronouns: 'she/her', biography: 'Birder', member_since: '2020-01-01', membership_type: 'paid_annual', membership_levels: LEVEL });
  const anne = person(2, 'Anne Lee', { first_name: 'Anne', address_street: '9 Oak Rd', address_city: 'Calgary', address_province: 'AB', pronouns: null, biography: 'Birder', member_since: '2019-06-01', membership_type: 'lifetime', membership_levels: { ...LEVEL, name: 'Lifetime', renewal_mode: 'never', renewal_months: null } });
  // The caller is person 1, and the people mock returns person 1 for the Super-User query too.
  beforeEach(() => {
    tables.person_logins = [{ person_id: 1 }];
  });

  it('passes the choices to the database as p_choices', async () => {
    expect(await mergePeople(1, 2, 'Same person', { address: 'loser', name: 'survivor' })).toEqual({ success: true, data: { logId: 7 } });
    expect(rpc).toHaveBeenCalledWith('merge_people', {
      p_survivor: 1, p_loser: 2, p_reason: 'Same person', p_actor: ADMIN_ID, p_choices: { address: 'loser', name: 'survivor' },
    });
  });

  it.each([
    [{ shoe_size: 'loser' }],
    [{ address: 'both' }],
    [['name']],
    ['name'],
  ])('refuses choices %p before the database', async (choices) => {
    expect(await mergePeople(1, 2, 'r', choices as never)).toEqual({ success: false, error: 'Choose which value to keep for each field.' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('passes on the database refusal when the admin is not a Super-User', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '22023', message: 'Only a Super-User can merge people.' } });
    expect(await mergePeople(1, 2, 'r')).toEqual({ success: false, error: 'Only a Super-User can merge people.' });
  });

  it('previews only the groups where both people have a value and the values differ, in readable text', async () => {
    tables.people = peopleTable([ann, anne]);
    const preview = await getMergePreview(1, 2);
    expect(preview?.groups.map((g) => g.group)).toEqual(['name', 'address', 'membership']);
    expect(preview?.groups.find((g) => g.group === 'address')).toEqual({
      group: 'address', label: 'Address', survivor: '1 Main St, Edmonton', loser: '9 Oak Rd, Calgary, AB',
    });
    expect(preview?.groups.find((g) => g.group === 'membership')).toMatchObject({
      survivor: 'Paid annual, member since 2020-01-01', loser: 'Lifetime, member since 2019-06-01',
    });
    // Pronouns are one-sided and the biography is equal, so neither is a choice.
    expect(preview?.groups.some((g) => g.group === 'pronouns' || g.group === 'biography')).toBe(false);
  });

  it('gives nothing for a non-admin, the same person twice, a missing person or a merged one', async () => {
    tables.people = peopleTable([ann, { ...anne, merged_into: 9 }]);
    expect(await getMergePreview(1, 2)).toBeNull();
    expect(await getMergePreview(1, 1)).toBeNull();
    expect(await getMergePreview(1, 99)).toBeNull();
    signIn('steward');
    expect(await getMergePreview(1, 2)).toBeNull();
  });

  // F010g: the preview lists the inspection number of each report that moves.
  it('lists each moving report, its logins\' reports then credits, with a null number when it has none', async () => {
    tables.people = peopleTable([ann, { ...anne, person_logins: [{ auth_user_id: 'u2' }] }]);
    tables.form_responses = [{ id: 11, inspection_no: '2026-0042' }];
    tables.person_report_credits = [{ form_responses: { id: 123, inspection_no: null, archived_at: null } }];
    const preview = await getMergePreview(1, 2);
    expect(preview?.reports).toEqual([{ id: 11, inspectionNo: '2026-0042' }, { id: 123, inspectionNo: null }]);
    const reportQuery = made('form_responses');
    expect(reportQuery).toContainEqual(['in', ['user_id', ['u2']]]);
    expect(reportQuery).toContainEqual(['is', ['archived_at', null]]);
    expect(made('person_report_credits')).toContainEqual(['eq', ['person_id', 2]]);
  });

  it('lists a report once when it is both owned by the login and credited to the same person', async () => {
    tables.people = peopleTable([ann, { ...anne, person_logins: [{ auth_user_id: 'u2' }] }]);
    tables.form_responses = [{ id: 11, inspection_no: '2026-0042' }];
    tables.person_report_credits = [{ form_responses: { id: 11, inspection_no: '2026-0042', archived_at: null } }];
    expect((await getMergePreview(1, 2))?.reports).toEqual([{ id: 11, inspectionNo: '2026-0042' }]);
  });

  it('lists no reports for a person with none, and does not read reports without a login', async () => {
    tables.people = peopleTable([ann, anne]);
    tables.form_responses = [{ id: 11, inspection_no: '2026-0042' }];
    tables.person_report_credits = [];
    expect((await getMergePreview(1, 2))?.reports).toEqual([]);
    expect(calls.form_responses).toBeUndefined();
  });

  it('gives an admin who is not a Super-User nothing, and reads no reports', async () => {
    tables.people = peopleTable([ann, anne]);
    tables.person_logins = [{ person_id: 3 }];
    expect(await getMergePreview(1, 2)).toBeNull();
    expect(calls.form_responses).toBeUndefined();
    expect(calls.person_report_credits).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-2) Super-User', () => {
  /** supers = the people flagged; own = the person the caller belongs to. */
  function world(supers: { id: number; logins: string[] }[], own: number | null) {
    tables.people = (log) =>
      hasEq(log, 'is_super_user', true) ? supers.map((s) => ({ id: s.id, person_logins: s.logins.map((l) => ({ auth_user_id: l })) })) : [];
    tables.person_logins = own === null ? [] : [{ person_id: own }];
  }

  it('lets a Super-User grant and remove, through the database with the actor', async () => {
    world([{ id: 1, logins: ['u1'] }], 1);
    expect(await setSuperUser(5, true, 'New chair')).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith('set_super_user', { p_person: 5, p_on: true, p_reason: 'New chair', p_actor: ADMIN_ID });
    expect(await setSuperUser(5, false, 'Term ended')).toEqual({ success: true });
    expect(await getSuperUserAccess()).toEqual({ isSuperUser: true, bootstrap: false });
  });

  it('lets any approved admin make the first Super-User when nobody is one', async () => {
    world([], 3);
    expect(await getSuperUserAccess()).toEqual({ isSuperUser: false, bootstrap: true });
    expect(await setSuperUser(3, true, 'First Super-User')).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('counts a flagged person without an approved admin login as nobody, so the bootstrap stays open', async () => {
    world([{ id: 1, logins: ['u9'] }], 3);
    expect(await getSuperUserAccess()).toEqual({ isSuperUser: false, bootstrap: true });
  });

  it('refuses an ordinary admin once a Super-User exists, and calls nothing', async () => {
    world([{ id: 1, logins: ['u1'] }], 3);
    expect(await setSuperUser(3, true, 'Me')).toEqual({ success: false, error: NOT_SUPER_USER });
    expect(await setSuperUser(1, false, 'Remove')).toEqual({ success: false, error: NOT_SUPER_USER });
    expect(await getSuperUserAccess()).toEqual({ isSuperUser: false, bootstrap: false });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('refuses removing when nobody is a Super-User yet, a steward, and bad input', async () => {
    world([], 3);
    expect(await setSuperUser(3, false, 'x')).toEqual({ success: false, error: NOT_SUPER_USER });
    expect(await setSuperUser(0, true, 'x')).toEqual({ success: false, error: 'Person not found.' });
    expect(await setSuperUser(3, 'yes' as never, 'x')).toEqual({ success: false, error: 'Choose whether the person is a Super-User.' });
    expect(await setSuperUser(3, true, ' ')).toEqual({ success: false, error: REASON_ERROR });
    signIn('steward');
    expect(await setSuperUser(3, true, 'x')).toEqual({ success: false, error: NOT_ADMIN });
    expect(await getSuperUserAccess()).toEqual({ isSuperUser: false, bootstrap: false });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('shows the SIR role Super-User only with the flag and an approved admin login', async () => {
    tables.people = [
      person(1, 'Ann Lee', { is_super_user: true, person_logins: [{ auth_user_id: 'u1' }] }),
      person(2, 'Bea Fir', { is_super_user: true, person_logins: [{ auth_user_id: 'u2' }] }),
      person(3, 'Cy Oak', { person_logins: [{ auth_user_id: 'u1' }] }),
    ];
    listUsers.mockResolvedValue({
      data: { users: [
        { id: 'u1', email: 'a@x.test', app_metadata: { role: 'admin', authenticated: true } },
        { id: 'u2', email: 'b@x.test', app_metadata: { role: 'steward', authenticated: true } },
      ] },
      error: null,
    });
    const rows = tables.people as Record<string, unknown>[];
    tables.people = peopleTable(rows);
    expect((await getPerson(1))?.profile.sirRole).toBe('super_user');
    expect((await getPerson(1))?.isSuperUser).toBe(true);
    expect((await getPerson(2))?.profile.sirRole).toBe('member');
    expect((await getPerson(2))?.isSuperUser).toBe(true);
    expect((await getPerson(3))?.profile.sirRole).toBe('administrator');
  });
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-3) the expiry is set by hand and logged', () => {
  const ann = person(1, 'Ann Lee', { membership_type: 'paid_annual', next_pay_due: '2026-12-31', next_pay_waived: false });
  beforeEach(() => {
    tables.people = peopleTable([ann]);
    tables.membership_levels = [{ code: 'paid_annual' }];
  });

  it('(1.0.7 R-F4) writes the date with the reason through set_person_membership, one transaction with its log line', async () => {
    expect(await setMembership(1, { type: 'paid_annual', nextPayDue: '2030-06-30', waived: false }, 'Board approved pro bono time')).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith('set_person_membership', {
      p_person: 1, p_type: 'paid_annual', p_next_pay_due: '2030-06-30', p_waived: false, p_reason: 'Board approved pro bono time', p_actor: ADMIN_ID,
    });
    // Nothing is written outside the database function.
    expect(lastUpdate('people')).toBeUndefined();
    expect(inserted('person_identity_log')).toEqual([]);
  });

  it('needs no reason, and shows the database refusal', async () => {
    expect(await setMembership(1, { type: 'paid_annual', nextPayDue: '2027-12-31', waived: false })).toEqual({ success: true });
    expect(rpc).toHaveBeenLastCalledWith('set_person_membership', expect.objectContaining({ p_reason: null }));
    rpc.mockResolvedValueOnce({ data: null, error: { code: '22023', message: 'This person was merged into another person.' } });
    expect(await setMembership(1, { type: 'paid_annual', nextPayDue: '2027-12-31', waived: false })).toEqual({ success: false, error: 'This person was merged into another person.' });
  });

  it('refuses a reason over 500 characters, a bad date and an unknown level, and writes nothing', async () => {
    expect(await setMembership(1, { type: 'paid_annual', nextPayDue: '2027-01-01', waived: false }, 'x'.repeat(501))).toEqual({ success: false, error: REASON_ERROR });
    expect(await setMembership(1, { type: 'paid_annual', nextPayDue: '31/12/2027', waived: false })).toEqual({ success: false, error: 'Give the expiry date as year-month-day.' });
    tables.membership_levels = [];
    expect(await setMembership(1, { type: 'gold', nextPayDue: null, waived: false })).toEqual({ success: false, error: 'Choose a membership type from the list.' });
    expect(made('people').filter(([m]) => m === 'update')).toEqual([]);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('shows the entry in the history as a summary that cannot be undone and does not block an undo', async () => {
    tables.people = peopleTable([ann]);
    tables.person_identity_log = [
      { id: 5, action: 'membership', person_id: 1, other_person_id: null, undoes: null, reason: 'Pro bono', actor: null, created_at: '2026-11-09T00:00:00Z', undone_at: null,
        moved: { old: { type: 'paid_annual', next_pay_due: '2026-12-31', waived: false }, new: { type: 'paid_annual', next_pay_due: '2030-06-30', waived: false } } },
      { id: 4, action: 'merge', person_id: 1, other_person_id: 2, undoes: null, reason: 'dup', actor: null, created_at: '2026-11-08T00:00:00Z', undone_at: null, moved: {} },
    ];
    const history = (await getPerson(1))!.history;
    expect(history[0]).toMatchObject({ action: 'membership', summary: 'Expires 2026-12-31 to 2030-06-30', canUndo: false });
    expect(history[1]).toMatchObject({ action: 'merge', canUndo: true });
  });
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-5) pending until approved; approving needs this year\'s terms', () => {
  const terms = [{ year: THIS_YEAR, accepted_at: 'x', recorded_by: null }];
  const row = (extra: Record<string, unknown>) =>
    person(1, 'Ann Lee', { membership_type: 'paid_annual', next_pay_due: `${THIS_YEAR + 1}-12-31`, membership_levels: LEVEL, ...extra });

  it('is pending when not approved, whether or not the terms are accepted', async () => {
    tables.people = [row({ person_terms_acceptances: terms }), row({ id: 2 })];
    const [withTerms, noTerms] = await listPeople();
    expect(withTerms.membership.state).toBe('pending');
    expect(noTerms.membership.state).toBe('pending');
  });

  it('is current once approved even without this year\'s terms (those show as missing), and a level without approval is never pending', async () => {
    tables.people = [
      row({ membership_approved_at: '2026-01-01T00:00:00Z' }),
      row({ id: 2, membership_levels: { ...LEVEL, requires_approval: false } }),
    ];
    const [approved, free] = await listPeople();
    expect(approved.membership).toMatchObject({ state: 'current', approvedAt: '2026-01-01T00:00:00Z' });
    expect(approved.missingRequired).toContain('Terms accepted this year');
    expect(free.membership.state).toBe('current');
  });

  it('(1.0.7 AT40) approves and logs the History entry in one database call', async () => {
    tables.people = peopleTable([{ id: 1, merged_into: null, membership_type: 'paid_annual', next_pay_due: '2026-12-31', next_pay_waived: false, membership_approved_at: null, membership_levels: { requires_approval: true }, person_terms_acceptances: terms }]);
    expect(await approveMembership(1, 'Board minutes Nov 9')).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith('approve_person_membership', { p_person: 1, p_reason: 'Board minutes Nov 9', p_actor: ADMIN_ID });
    expect(made('people').filter(([m]) => m === 'update')).toEqual([]);
    expect(inserted('person_identity_log')).toEqual([]);
  });

  it('(1.0.7 AT40) reports a failed approval and writes nothing of its own when the transaction fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    tables.people = peopleTable([{ id: 1, merged_into: null, membership_type: 'paid_annual', next_pay_due: '2026-12-31', next_pay_waived: false, membership_approved_at: null, membership_levels: { requires_approval: true }, person_terms_acceptances: terms }]);
    rpc.mockResolvedValueOnce({ data: null, error: { message: 'log insert failed' } });
    const result = await approveMembership(1);
    expect(result.success).toBe(false);
    expect(made('people').filter(([m]) => m === 'update')).toEqual([]);
    expect(inserted('person_identity_log')).toEqual([]);
  });

  it.each([
    ['no level', { membership_type: null }, 'Choose a membership level before approving.'],
    ['a level that needs no approval', { membership_levels: { requires_approval: false } }, 'This level does not need approval.'],
    ['already approved', { membership_approved_at: '2026-01-01T00:00:00Z' }, 'This membership is already approved.'],
    ['a merged person', { merged_into: 3 }, expect.stringContaining('merged')],
    ['no terms for this year', { person_terms_acceptances: [{ year: THIS_YEAR - 1 }] }, "Record this year's terms before approving."],
  ])('refuses %s', async (_name, extra, message) => {
    tables.people = peopleTable([{ id: 1, merged_into: null, membership_type: 'paid_annual', next_pay_due: null, next_pay_waived: false, membership_approved_at: null, membership_levels: { requires_approval: true }, person_terms_acceptances: terms, ...extra }]);
    expect(await approveMembership(1)).toEqual({ success: false, error: message });
    expect(made('people').filter(([m]) => m === 'update')).toEqual([]);
  });

  it('refuses a non-admin, a bad id and a long reason', async () => {
    expect(await approveMembership(0)).toEqual({ success: false, error: 'Person not found.' });
    expect(await approveMembership(1, 'x'.repeat(501))).toEqual({ success: false, error: REASON_ERROR });
    signIn('steward');
    expect(await approveMembership(1)).toEqual({ success: false, error: NOT_ADMIN });
  });
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-7) the roster always carries contact', () => {
  it('returns emails and phones for everyone, empty lists when there are none', async () => {
    sessionRpc.mockReturnValue({ range: jest.fn().mockResolvedValue({ data: [
      { id: 1, member_no: 'SAPAA-000001', display_name: 'Amy', person_type: 'individual', membership_type: null, pronouns: null, biography: null, photo_path: null, emails: ['a@x.test'], phones: ['780'] },
      { id: 2, member_no: 'SAPAA-000002', display_name: 'Zed', person_type: 'individual', membership_type: null, pronouns: null, biography: null, photo_path: null, emails: null, phones: null },
    ], error: null }) });
    const roster = await listRoster();
    expect(roster[0].contact).toEqual({ emails: ['a@x.test'], phones: ['780'] });
    expect(roster[1].contact).toEqual({ emails: [], phones: [] });
  });

  it('gives nothing to someone who is not an approved member', async () => {
    signIn('steward', false);
    expect(await listRoster()).toEqual([]);
    expect(sessionRpc).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-8) a member cannot empty a required detail', () => {
  const me = (extra: Record<string, unknown> = {}) => ({ id: 1, person_type: 'individual', first_name: 'Ann', last_name: 'Lee', address_street: '1 Main', address_city: 'Edmonton', merged_into: null, photo_path: null, ...extra });
  beforeEach(() => {
    tables.person_logins = [{ person_id: 1 }];
    tables.people = peopleTable([me()]);
  });

  it.each([
    ['street', { address: { street: ' ' } }, 'Street address is required.'],
    ['city', { address: { city: null } }, 'City is required.'],
  ])('refuses clearing %s that is set', async (_name, patch, message) => {
    expect(await updateMyProfile(patch as never)).toEqual({ success: false, error: message });
    expect(made('people').filter(([m]) => m === 'update')).toEqual([]);
  });

  it('allows changing a required detail, clearing an optional one, and filling one at a time', async () => {
    expect(await updateMyProfile({ displayName: 'Anna', nickname: null, address: { postalCode: null } })).toEqual({ success: true });
    expect(lastUpdate('people')).toEqual({ display_name: 'Anna', nickname: null, address_postal_code: null });
  });

  it('allows clearing a required address that was never set', async () => {
    tables.people = peopleTable([me({ first_name: null, address_city: null })]);
    expect(await updateMyProfile({ address: { city: null } })).toEqual({ success: true });
  });

  it('refuses removing the last email, but not when there is none or when another is given', async () => {
    tables.person_emails = [{ id: 1 }];
    expect(await setMyEmails([])).toEqual({ success: false, error: 'Email is required.' });
    expect(await setMyEmails([{ email: 'new@x.test', label: null, isPrimary: true }])).toEqual({ success: true });
    tables.person_emails = [];
    expect(await setMyEmails([])).toEqual({ success: true });
  });

  it('getMyProfile carries missingRequired; refuses a non-member', async () => {
    tables.people = (log) => (eqOf(log, 'id') === 1 ? [person(1, 'Ann Lee', { first_name: 'Ann', address_city: 'Edmonton' })] : []);
    getUserById.mockResolvedValue({ data: { user: null }, error: null });
    const mine = await getMyProfile();
    expect(mine?.missingRequired).toEqual(['Membership level', 'Last name', 'Email', 'Street address', 'Terms accepted this year']);
    signIn('steward', false);
    expect(await updateMyProfile({ firstName: 'X' })).toEqual({ success: false, error: NOT_MEMBER });
    expect(await getMyProfile()).toBeNull();
  });
});
