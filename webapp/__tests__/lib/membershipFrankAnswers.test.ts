/**
 * @jest-environment node
 */
// US 1.0.7, Frank's answers of Nov 9 (FA-3 logged level changes, FA-4 calendar-year renewal, FA-5 pending in the
// dashboard, FA-6 "Other" values, FA-10 mailing-list import). Supabase is mocked; the SQL is tested in __tests__/db.
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import { calendarYearExpiry } from '@/lib/personServer';
import { detectMapping, yearOfHeader, yearOfTarget } from '@/lib/membershipCsv';
import {
  bulkAction, commitImport, getMembershipDashboard, listLevels, previewImport, renewMembership, saveFieldDefinition,
  saveLevel, setPersonFieldValues,
} from '@/utils/membership-actions';
import type { CustomFieldDefinition } from '@/lib/personTypes';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));

type Log = [string, unknown[]][];
type Rows = unknown[] | ((log: Log) => unknown[]);

const ADMIN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const rpc = jest.fn();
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
const inserted = (table: string) => made(table).filter(([m]) => m === 'insert').flatMap(([, a]) => [a[0]].flat());
const updates = (table: string) => made(table).filter(([m]) => m === 'update').map(([, a]) => a[0]);
const eqOf = (log: Log, column: string) => log.find(([m, a]) => m === 'eq' && a[0] === column)?.[1][1];
const inOf = (log: Log, column: string) => log.find(([m, a]) => m === 'in' && a[0] === column)?.[1][1] as unknown[] | undefined;
const byId = (rows: Record<string, unknown>[]) => (log: Log) => {
  const id = eqOf(log, 'id');
  const list = inOf(log, 'id');
  return rows.filter((r) => (id === undefined || r.id === id) && (!list || list.includes(r.id)));
};

function signIn(role: string | null) {
  const user = role === null ? null : { id: ADMIN_ID, app_metadata: { role, authenticated: true } };
  (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }) } });
}
/** Edmonton is UTC-7 in winter and UTC-6 in summer. */
const at = (iso: string) => jest.useFakeTimers({ now: new Date(iso) });
/** What each set_person_membership call wrote; the function writes the change and its history line together (1.0.7 R-F4). */
const saved = () => rpc.mock.calls.filter(([name]) => name === 'set_person_membership').map(([, args]) => args);

const level = (code: string, mode: string, extra: Record<string, unknown> = {}) => ({
  code, name: code === 'paid_annual' ? 'Paid annual' : code, description: null, renewal_months: mode === 'months' ? 6 : mode === 'never' ? null : 12,
  renewal_mode: mode, grace_days: 30, requires_approval: false, active: true, shown_in_roster: true, colour: 'forest', sort_order: 1, ...extra,
});
const LEVELS = [level('paid_annual', 'calendar_year', { requires_approval: true }), level('lifetime', 'never'), level('half', 'months'), level('old_one', 'calendar_year', { active: false })];
const holder = (id: number, code: string | null, due: string | null, extra: Record<string, unknown> = {}) => ({
  id, merged_into: null, membership_type: code, next_pay_due: due, next_pay_waived: false,
  membership_levels: LEVELS.find((l) => l.code === code) ?? null, ...extra,
});

beforeEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
  for (const key of Object.keys(calls)) delete calls[key];
  rpc.mockImplementation(async (name: string) => (name === 'set_person_membership' ? { data: null, error: null } : { data: null, error: { message: 'no function' } }));
  (createServerSupabase as jest.Mock).mockImplementation(service);
  listUsers.mockResolvedValue({ data: { users: [] }, error: null });
  getUserById.mockResolvedValue({ data: { user: null }, error: null });
  tables = { membership_levels: LEVELS, people: [], person_identity_log: [], person_field_definitions: [], person_notes: [], person_emails: [] };
  signIn('admin');
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-4) calendar-year renewal', () => {
  it('moves a current or in-grace expiry to Dec 31 of the year after it', () => {
    expect(calendarYearExpiry('2026-12-31', 30, '2026-11-09')).toBe('2027-12-31');
    expect(calendarYearExpiry('2030-03-01', 30, '2026-11-09')).toBe('2031-12-31');
    expect(calendarYearExpiry('2026-10-20', 30, '2026-11-09')).toBe('2027-12-31'); // 20 days past, 30 days grace
    expect(calendarYearExpiry('2026-10-10', 30, '2026-11-09')).toBe('2027-12-31'); // exactly 30 days past
  });

  it('ends a new or lapsed membership this year before July 1 and next year from July 1', () => {
    expect(calendarYearExpiry(null, 30, '2026-06-30')).toBe('2026-12-31');
    expect(calendarYearExpiry(null, 30, '2026-07-01')).toBe('2027-12-31');
    expect(calendarYearExpiry('2026-01-01', 30, '2026-03-01')).toBe('2026-12-31'); // lapsed
    expect(calendarYearExpiry('2025-12-31', 30, '2026-07-01')).toBe('2027-12-31'); // lapsed, after July 1
    expect(calendarYearExpiry('2026-10-09', 30, '2026-11-09')).toBe('2027-12-31'); // 31 days past: lapsed, and after July 1
  });

  it('renews with the Edmonton date, not the UTC date', async () => {
    tables.people = byId([holder(1, 'paid_annual', null)]);
    at('2026-07-01T05:59:00Z'); // still June 30 in Edmonton
    expect(await renewMembership(1)).toEqual({ success: true, data: { nextPayDue: '2026-12-31' } });
    at('2026-07-01T06:00:00Z');
    expect(await renewMembership(1)).toEqual({ success: true, data: { nextPayDue: '2027-12-31' } });
  });

  it('writes the date and a "Renewed" membership log entry', async () => {
    at('2026-11-09T18:00:00Z');
    tables.people = byId([holder(1, 'paid_annual', '2026-12-31')]);
    expect(await renewMembership(1)).toEqual({ success: true, data: { nextPayDue: '2027-12-31' } });
    expect(saved()).toEqual([{ p_person: 1, p_type: 'paid_annual', p_next_pay_due: '2027-12-31', p_waived: false, p_reason: 'Renewed', p_actor: ADMIN_ID }]);
    expect(updates('people')).toEqual([]);
    expect(inserted('person_identity_log')).toEqual([]);
  });

  it('still adds the months for a months level, and refuses a level that never expires', async () => {
    at('2026-11-09T18:00:00Z');
    tables.people = byId([holder(1, 'half', '2027-01-31'), holder(2, 'lifetime', null)]);
    expect(await renewMembership(1)).toEqual({ success: true, data: { nextPayDue: '2027-07-31' } });
    expect(await renewMembership(2)).toEqual({ success: false, error: 'This level never expires, so there is nothing to renew.' });
    expect(saved()).toHaveLength(1);
  });

  it('refuses a waived membership and a person without a level', async () => {
    tables.people = byId([holder(1, 'paid_annual', null, { next_pay_waived: true }), holder(2, null, null)]);
    expect(await renewMembership(1)).toEqual({ success: false, error: 'The membership is waived, so there is nothing to renew.' });
    expect(await renewMembership(2)).toEqual({ success: false, error: 'This person has no membership level.' });
    expect(saved()).toEqual([]);
  });

  it('bulk renew uses the same rule for every person and reports the one that fails', async () => {
    at('2026-11-09T18:00:00Z');
    tables.people = byId([holder(1, 'paid_annual', '2026-12-31'), holder(2, 'paid_annual', null), holder(3, 'lifetime', null)]);
    const result = await bulkAction({ kind: 'renew', personIds: [1, 2, 3] });
    expect(result).toEqual({ success: true, data: { done: 2, failed: [{ personId: 3, error: 'This level never expires, so there is nothing to renew.' }] } });
    expect(saved().map((a) => (a as { p_next_pay_due: string }).p_next_pay_due)).toEqual(['2027-12-31', '2027-12-31']);
  });

  it('saves and lists a level with its renewal mode; months only for "months"', async () => {
    const base = { code: 'ya', name: 'Year', description: null, graceDays: 30, requiresApproval: false, active: true, shownInRoster: true, colour: 'forest' as const };
    tables.membership_levels = [];
    expect(await saveLevel({ ...base, renewalMode: 'calendar_year', renewalMonths: null })).toEqual({ success: true, data: { code: 'ya' } });
    expect(inserted('membership_levels')[0]).toMatchObject({ renewal_mode: 'calendar_year', renewal_months: null });
    expect(await saveLevel({ ...base, code: 'forever', renewalMode: 'never', renewalMonths: 12 })).toEqual({ success: true, data: { code: 'forever' } });
    expect(inserted('membership_levels')[1]).toMatchObject({ renewal_mode: 'never', renewal_months: null });
    expect(await saveLevel({ ...base, code: 'six', renewalMode: 'months', renewalMonths: 6 })).toEqual({ success: true, data: { code: 'six' } });
    // Without a mode, no months means never (the old behaviour).
    expect(await saveLevel({ ...base, code: 'old', renewalMonths: null })).toEqual({ success: true, data: { code: 'old' } });
    expect(inserted('membership_levels')[3]).toMatchObject({ renewal_mode: 'never' });
    tables.membership_levels = LEVELS;
    expect((await listLevels(true)).map((l) => l.renewalMode)).toEqual(['calendar_year', 'never', 'months', 'calendar_year']);
  });

  it('refuses a months level without months, and an unknown mode', async () => {
    const base = { code: 'ya', name: 'Year', description: null, graceDays: 30, requiresApproval: false, active: true, shownInRoster: true, colour: 'forest' as const };
    expect(await saveLevel({ ...base, renewalMode: 'months', renewalMonths: null })).toEqual({ success: false, error: 'Renewal must be 1 to 120 months, or empty for a level that never expires.' });
    expect(await saveLevel({ ...base, renewalMode: 'weekly' as never, renewalMonths: 3 })).toEqual({ success: false, error: 'Choose calendar year, every N months or never as the renewal.' });
    expect(inserted('membership_levels')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-3) bulk level changes are logged', () => {
  it('(1.0.7 R-F4) writes each person through set_person_membership, which logs the ones that changed', async () => {
    tables.people = byId([holder(1, null, null), holder(2, 'lifetime', null), holder(3, 'paid_annual', '2026-12-31')]);
    const result = await bulkAction({ kind: 'set_level', personIds: [1, 2, 3], level: 'paid_annual', nextPayDue: '2026-12-31' });
    expect(result).toMatchObject({ success: true, data: { done: 3 } });
    // The database compares old and new and writes the history line in the same transaction.
    expect(saved()).toEqual([1, 2, 3].map((id) => ({
      p_person: id, p_type: 'paid_annual', p_next_pay_due: '2026-12-31', p_waived: false, p_reason: 'Bulk change', p_actor: ADMIN_ID,
    })));
    expect(inserted('person_identity_log')).toEqual([]);
  });

  it('refuses a bad date and logs nothing', async () => {
    tables.people = byId([holder(1, null, null)]);
    expect(await bulkAction({ kind: 'set_level', personIds: [1], level: 'paid_annual', nextPayDue: 'soon' })).toEqual({ success: false, error: 'Give the expiry date as year-month-day.' });
    expect(saved()).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-5) dashboard pending', () => {
  it('counts and lists pending people when it reads the plain tables', async () => {
    const year = String(new Date().getFullYear());
    const dash = (id: number, extra: Record<string, unknown>) => ({
      ...holder(id, 'paid_annual', `${Number(year) + 1}-12-31`), member_no: `SAPAA-00000${id}`, display_name: `P${id}`, created_at: '2020-01-01T00:00:00Z',
      person_logins: [], person_terms_acceptances: [], membership_approved_at: null, ...extra,
    });
    tables.people = [
      dash(1, {}),
      dash(2, { membership_approved_at: '2026-01-01T00:00:00Z' }), // approved without terms: current, not pending
      dash(3, { membership_type: null, membership_levels: null }),
    ];
    tables.person_emails = [{ person_id: 1, email: 'p1@x.test' }];
    tables.person_groups = [];
    tables.person_group_members = [];
    const d = await getMembershipDashboard();
    expect(d?.byState).toMatchObject({ pending: 1, current: 1, none: 1 });
    expect(d?.pendingList).toEqual([expect.objectContaining({ id: 1, displayName: 'P1', email: 'p1@x.test', nextPayDue: `${Number(year) + 1}-12-31` })]);
  });

  it('shows zero pending when an older database function does not know the state, and nothing for a non-admin', async () => {
    rpc.mockResolvedValue({ data: {
      totalActive: 1, byLevel: [], byState: { current: 1 }, newThisMonth: 0, newThisYear: 0, dueSoon: [], lapsed: [],
      termsNotAcceptedThisYear: 0, noLogin: 0, groups: [],
    }, error: null });
    const d = await getMembershipDashboard();
    expect(d?.byState.pending).toBe(0);
    expect(d?.pendingList).toEqual([]);
    signIn('steward');
    expect(await getMembershipDashboard()).toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-6) "Other" values', () => {
  const def = (type: string, allowOther: boolean, extra: Record<string, unknown> = {}) => ({
    id: 1, key: 'important', label: 'Important to me', help_text: null, field_type: type, options: ['Vandalism', 'Grazing'], required: false,
    visibility: 'member', member_editable: true, allow_other: allowOther, applies_to: null, sort_order: 1, archived: false, ...extra,
  });
  const set = (value: unknown) => setPersonFieldValues(5, [{ fieldId: 1, value: value as never }]);
  const written = () => (made('person_field_values').find(([m]) => m === 'upsert')?.[1][0] as { value: unknown }[] | undefined)?.[0]?.value;
  beforeEach(() => {
    tables.people = [{ id: 5, person_type: 'individual', merged_into: null }];
  });

  it('accepts one "Other: text" in a multi-select that allows it, and keeps the listed options', async () => {
    tables.person_field_definitions = [def('multi_select', true)];
    expect(await set(['Vandalism', 'Other:  Bats in the barn '])).toEqual({ success: true });
    expect(written()).toEqual(['Vandalism', 'Other: Bats in the barn']);
  });

  it('accepts "Other: text" for a select that allows it', async () => {
    tables.person_field_definitions = [def('select', true)];
    expect(await set('Other: Wolves')).toEqual({ success: true });
    expect(written()).toBe('Other: Wolves');
  });

  it.each([
    ['two Other values', ['Other: a', 'Other: b'], 'Important to me: give at most one "Other" value.'],
    ['an empty Other', ['Other:   '], 'Important to me: write 1 to 80 characters after "Other:".'],
    ['an Other over 80 characters', [`Other: ${'x'.repeat(81)}`], 'Important to me: write 1 to 80 characters after "Other:".'],
    ['an unlisted value that is not Other', ['Wolves'], 'Important to me: choose only the listed options, or "Other: " followed by your own text.'],
  ])('refuses %s', async (_name, value, message) => {
    tables.person_field_definitions = [def('multi_select', true)];
    expect(await set(value)).toEqual({ success: false, error: message });
    expect(made('person_field_values')).toEqual([]);
  });

  it('refuses "Other" when the field does not allow it', async () => {
    tables.person_field_definitions = [def('multi_select', false)];
    expect(await set(['Other: Bats'])).toEqual({ success: false, error: 'Important to me: choose only the listed options.' });
    tables.person_field_definitions = [def('select', false)];
    expect(await set('Other: Bats')).toEqual({ success: false, error: 'Important to me: choose one of the listed options.' });
  });

  it('lets an admin turn "Other" on for a choice field and refuses it for other types', async () => {
    const input = { key: 'volunteer', label: 'Volunteer interests', helpText: null, fieldType: 'multi_select' as const, options: ['Newsletter'], required: false, visibility: 'member' as const, memberEditable: true, appliesTo: null };
    tables.person_field_definitions = [{ id: 9, sort_order: 1 }];
    expect(await saveFieldDefinition({ ...input, allowOther: true })).toEqual({ success: true, data: { id: 9 } });
    expect(inserted('person_field_definitions')[0]).toMatchObject({ allow_other: true });
    expect(await saveFieldDefinition({ ...input, key: 'plain', fieldType: 'text', options: [], allowOther: true })).toEqual({
      success: false, error: 'Only a choice field (one choice or several) can allow "Other".',
    });
    expect(inserted('person_field_definitions')).toHaveLength(1);
  });

  it('maps allow_other onto the definition the UI reads', async () => {
    tables.person_field_definitions = [def('multi_select', true)];
    const { listFieldDefinitions } = await import('@/utils/membership-actions');
    expect((await listFieldDefinitions())[0] as CustomFieldDefinition).toMatchObject({ allowOther: true });
  });
});

// ---------------------------------------------------------------------------------------------
describe('(1.0.7 FA-10) Frank\'s mailing-list import', () => {
  const AREA = { id: 1, key: 'area_org', label: 'Area or organization', help_text: null, field_type: 'text', options: [], required: false, visibility: 'admin', member_editable: false, allow_other: false, applies_to: null, sort_order: 1, archived: false };
  const SHEET = [
    'LAST NAME,FIRST NAME,E-MAIL,AREA/ORG,2025,Comments,2026',
    'LEE,ANN,ann@x.test,Elk Island,y,Likes birds,',
    'MOSS,CARA,cara@x.test,,,,(Board)',
    'FIR,DAN,dan@x.test,Whitemud,Yes,,Paid',
    'OAK,EVA,,,,,',
  ].join('\n');
  beforeEach(() => {
    tables.person_field_definitions = [AREA];
  });

  it('recognises the year columns, the comment column and the area column from the headers', () => {
    const mapping = detectMapping(['LAST NAME', 'FIRST NAME', 'E-MAIL', 'AREA/ORG', '2025', 'Comments', '2026'], [AREA] as never);
    expect(Object.values(mapping)).toEqual(['last_name', 'first_name', 'email', 'field:area_org', 'membership_year:2025', 'note', 'membership_year:2026']);
    expect(['Area', 'Organization', 'Org'].map((h) => detectMapping([h], [{ key: 'area_org', label: 'x' } as never])[0])).toEqual(['field:area_org', 'field:area_org', 'field:area_org']);
    expect(detectMapping(['Area/Org'], [])[0]).toBe('ignore'); // no such field in this database
    expect(['Notes', 'Note'].map((h) => detectMapping([h], [])[0])).toEqual(['note', 'note']);
  });

  it('reads only years 2000 to 2100 as year columns', () => {
    expect([yearOfHeader('2000'), yearOfHeader(' 2100 '), yearOfHeader('1999'), yearOfHeader('2101'), yearOfHeader('FY2026'), yearOfHeader('26')]).toEqual([2000, 2100, null, null, null, null]);
    expect([yearOfTarget('membership_year:2026'), yearOfTarget('membership_year:1999'), yearOfTarget('note')]).toEqual([2026, null, null]);
  });

  it('previews each row with its effects: expiry, level and notes; the latest year wins; names stay as typed', async () => {
    const result = await previewImport({ filename: 'master.csv', csv: SHEET });
    if (!result.success) throw new Error(result.error);
    const rows = result.data.rows;
    expect(rows.map((r) => r.errors)).toEqual([[], [], [], []]);
    expect(rows[0].effects).toEqual(['Level Paid annual', 'Membership expires 2025-12-31', 'Note: Imported comment: Likes birds']);
    expect(rows[1].effects).toEqual(['Membership expires 2026-12-31', 'Note: 2026: (Board)']); // other text: expiry, no level
    expect(rows[2].effects).toEqual(['Level Paid annual', 'Membership expires 2026-12-31']);
    expect(rows[3].effects).toEqual([]);
    expect(rows[0].values.last_name).toBe('LEE');
  });

  it('an explicit expiry column wins over the year, and a mapped level column stops the default level', async () => {
    const csv = 'Name,Expires,Level,2026\nAnn,2031-01-01,,y\nBea,,Lifetime,y';
    const result = await previewImport({ filename: 'a.csv', csv });
    if (!result.success) throw new Error(result.error);
    expect(result.data.rows[0].effects).toEqual(['Membership expires 2031-01-01']);
    expect(result.data.rows[1].effects).toEqual(['Level lifetime']); // lifetime never expires, so no date
  });

  it('flags a "paid" year when the paid_annual level is missing, and a comment that is too long', async () => {
    tables.membership_levels = [level('lifetime', 'never')];
    const missing = await previewImport({ filename: 'a.csv', csv: 'Name,2026\nAnn,y' });
    if (!missing.success) throw new Error(missing.error);
    expect(missing.data.rows[0].errors).toEqual(['A year column says paid, but the level "paid_annual" is missing or inactive.']);
    expect(missing.data.rows[0].suggested).toBe('skip');
    tables.membership_levels = LEVELS;
    const long = await previewImport({ filename: 'a.csv', csv: `Name,Comments\nAnn,${'x'.repeat(2001)}` });
    if (!long.success) throw new Error(long.error);
    expect(long.data.rows[0].errors).toEqual(['A comment is longer than 2000 characters.']);
  });

  it('refuses a mapping to a year outside 2000 to 2100', async () => {
    const result = await previewImport({ filename: 'a.csv', csv: 'Name,1999\nAnn,y', mapping: { 0: 'display_name', 1: 'membership_year:1999' } });
    expect(result).toEqual({ success: false, error: 'Column "1999" cannot be mapped to "membership_year:1999".' });
  });

  it('commits: creates the person, the notes, the level and the expiry (logged as "Imported from <file>")', async () => {
    rpc.mockImplementation(async (name: string) => (name === 'create_person' ? { data: 10, error: null } : { data: null, error: { message: 'no function' } }));
    tables.people = [{ id: 10, merged_into: null, photo_path: null, person_type: 'individual', membership_type: null, next_pay_due: null, next_pay_waived: false }];
    const mapping = { 0: 'last_name', 1: 'first_name', 2: 'email', 3: 'field:area_org', 4: 'membership_year:2025', 5: 'note', 6: 'membership_year:2026' };
    const result = await commitImport({ filename: 'master.csv', csv: SHEET, mapping, decisions: [{ row: 1, action: 'create' }] });
    expect(result).toEqual({ success: true, data: { created: 1, updated: 0, skipped: 3, failed: [] } });
    expect(rpc).toHaveBeenCalledWith('create_person', expect.objectContaining({ p_display_name: 'ANN LEE', p_reason: 'Imported from master.csv' }));
    expect(inserted('person_notes')).toEqual([{ person_id: 10, body: 'Imported comment: Likes birds', created_by: ADMIN_ID }]);
    expect(updates('people')).toContainEqual({ membership_type: 'paid_annual', next_pay_due: '2025-12-31' });
    expect(inserted('person_identity_log')).toEqual([expect.objectContaining({ action: 'membership', person_id: 10, reason: 'Imported from master.csv' })]);
  });

  it('commit: the note for "(Board)" is kept with the year, and a year never shortens a later expiry', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'no function' } });
    tables.people = [{ id: 5, merged_into: null, photo_path: null, person_type: 'individual', membership_type: 'paid_annual', next_pay_due: '2030-12-31', next_pay_waived: false }];
    tables.person_notes = [];
    const mapping = { 0: 'last_name', 1: 'first_name', 2: 'email', 3: 'field:area_org', 4: 'membership_year:2025', 5: 'note', 6: 'membership_year:2026' };
    const result = await commitImport({ filename: 'master.csv', csv: SHEET, mapping, decisions: [{ row: 2, action: 'update', personId: 5 }] });
    expect(result).toEqual({ success: true, data: { created: 0, updated: 1, skipped: 3, failed: [] } });
    expect(inserted('person_notes')).toEqual([{ person_id: 5, body: '2026: (Board)', created_by: ADMIN_ID }]);
    // 2026-12-31 is earlier than the 2030-12-31 she already has, so the expiry is left alone and nothing is logged.
    expect(updates('people').some((u) => 'next_pay_due' in (u as object))).toBe(false);
    expect(inserted('person_identity_log')).toEqual([]);
  });

  it('commit: a note already on the person is not added twice', async () => {
    tables.people = [{ id: 5, merged_into: null, photo_path: null, person_type: 'individual', membership_type: null, next_pay_due: null, next_pay_waived: false }];
    tables.person_notes = [{ body: 'Imported comment: Likes birds' }];
    const mapping = { 0: 'last_name', 1: 'first_name', 2: 'email', 3: 'field:area_org', 4: 'membership_year:2025', 5: 'note', 6: 'membership_year:2026' };
    await commitImport({ filename: 'master.csv', csv: SHEET, mapping, decisions: [{ row: 1, action: 'update', personId: 5 }] });
    expect(inserted('person_notes')).toEqual([]);
  });

  it('refuses a non-admin before reading the file', async () => {
    signIn('steward');
    expect(await previewImport({ filename: 'a.csv', csv: SHEET })).toEqual({ success: false, error: 'Only admins can manage people.' });
  });
});
