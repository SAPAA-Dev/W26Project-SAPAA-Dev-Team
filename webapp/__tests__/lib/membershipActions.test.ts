/**
 * @jest-environment node
 */
// US 1.0.7 membership administration: levels, custom fields, groups, notes, dashboard, bulk actions,
// CSV import and export, member self-service. Supabase is mocked; the SQL is tested in __tests__/db.
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import { coerceFieldText, detectMapping, parseCsv, parseDate, unescapeCell } from '@/lib/membershipCsv';
import { listRoster } from '@/utils/person-actions';
import {
  addNote, archiveFieldDefinition, archiveGroup, bulkAction, commitImport, deleteLevel, deleteNote, exportPeopleCsv,
  getMembershipDashboard, getMyFieldValues, getMyGroups, getPersonFieldValues, getPersonGroups, listFieldDefinitions,
  listGroupMembers, listGroups, listLevels, listNotes, previewImport, renewMembership, reorderFieldDefinitions,
  reorderLevels, saveFieldDefinition, saveGroup, saveLevel, setGroupMembership, setMyFieldValues, setPersonFieldValues,
  updateNote,
} from '@/utils/membership-actions';
import type { CustomFieldDefinitionInput, ImportPreviewRow, MembershipLevelInput } from '@/lib/personTypes';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));

type Log = [string, unknown[]][];
type Rows = unknown[] | ((log: Log) => unknown[]);

const ADMIN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const NOT_ADMIN = 'Only admins can manage people.';
const NOT_MEMBER = 'Sign in with an approved account to use this.';
const SAVE_FAILED = 'The change could not be saved.';

const rpc = jest.fn();
const sessionRpc = jest.fn();
const listUsers = jest.fn();
const getUserById = jest.fn();
const calls: Record<string, Log[]> = {};
let tables: Record<string, Rows> = {};
/** `table.op` -> the error that query answers with. */
let failures: Record<string, { code?: string; message: string }> = {};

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
                const failed = log.map(([method]) => failures[`${table}.${method}`]).find(Boolean);
                const source = tables[table] ?? [];
                const rows = typeof source === 'function' ? source(log) : source;
                const result = failed
                  ? { data: null, error: failed, count: null }
                  : { data: one ? (rows[0] ?? null) : rows, error: null, count: rows.length };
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

const made = (table: string) => (calls[table] ?? []).flat();
const ops = (table: string, op: string) => made(table).filter(([m]) => m === op).map(([, args]) => args);
const lastOp = (table: string, op: string) => ops(table, op).at(-1)?.[0];
/** The value an `eq(column, value)` asks for. */
const eqOf = (log: Log, column: string) => log.find(([m, a]) => m === 'eq' && a[0] === column)?.[1][1];
const inOf = (log: Log, column: string) => log.find(([m, a]) => m === 'in' && a[0] === column)?.[1][1] as unknown[] | undefined;

function signIn(role: string | null, approved = true) {
  const user = role === null ? null : { id: ADMIN_ID, app_metadata: { role, authenticated: approved } };
  (createClient as jest.Mock).mockResolvedValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }) },
    rpc: sessionRpc,
  });
}

const LEVELS = [
  { code: 'paid_annual', name: 'Paid annual', description: null, renewal_months: 12, grace_days: 30, requires_approval: false, active: true, shown_in_roster: true, colour: 'forest', sort_order: 1 },
  { code: 'lifetime', name: 'Lifetime', description: 'Forever', renewal_months: null, grace_days: 0, requires_approval: false, active: true, shown_in_roster: true, colour: 'honey', sort_order: 2 },
  { code: 'old_friend', name: 'Old friend', description: null, renewal_months: 6, grace_days: 10, requires_approval: true, active: false, shown_in_roster: false, colour: 'stone', sort_order: 3 },
];
const def = (id: number, key: string, type: string, extra: Record<string, unknown> = {}) => ({
  id, key, label: key.replace(/^./, (c) => c.toUpperCase()), help_text: null, field_type: type, options: [], required: false,
  visibility: 'member', member_editable: true, applies_to: null, sort_order: id, archived: false, ...extra,
});
const DEFS = [
  def(1, 'bird', 'text'),
  def(2, 'kids', 'number', { visibility: 'admin', member_editable: false }),
  def(3, 'since', 'date'),
  def(4, 'diet', 'select', { options: ['None', 'Vegan'] }),
  def(5, 'areas', 'multi_select', { options: ['Wetland', 'Forest'], visibility: 'roster' }),
  def(6, 'vip', 'checkbox'),
  def(7, 'site', 'url'),
  def(8, 'mail', 'email'),
  def(9, 'tel', 'phone'),
  def(10, 'must', 'text', { required: true }),
  def(11, 'orgonly', 'text', { applies_to: ['organization'] }),
];
const person = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
  id, member_no: `SAPAA-${String(id).padStart(6, '0')}`, display_name: name, auth_user_id: null, activity_points: 0, merged_into: null,
  created_at: '2026-01-01T00:00:00Z', skills: [], focus_areas: [], socials: null, person_logins: [], site_stewards: [],
  person_type: 'individual', person_emails: [], person_phones: [], person_terms_acceptances: [], ...extra,
});
const ANN = person(1, 'Ann Lee', {
  membership_type: 'paid_annual', next_pay_due: '2026-12-01', member_since: '2020-05-01', level_changed_at: '2026-03-02T15:00:00Z',
  membership_levels: { name: 'Paid annual', colour: 'forest', renewal_months: 12, grace_days: 30 },
  person_emails: [{ id: 1, email: 'ann@home.test', label: null, is_primary: true }, { id: 2, email: 'b@x.test', label: null, is_primary: false }],
  person_phones: [{ id: 1, number: '+1 780 555 0100', kind: 'mobile', is_primary: true }],
  person_logins: [{ auth_user_id: 'u1' }], person_terms_acceptances: [{ year: 2026, accepted_at: 'x', recorded_by: null }],
  last_name: '=cmd()',
});
const CARA = person(2, 'Cara Moss', { socials: { email: 'cara@x.test' } });
const GONE = person(3, 'Gone', { merged_into: 1 });
const ORG = person(4, 'Marsh Society', { person_type: 'organization' });
const ALL = [ANN, CARA, GONE, ORG];

/** A table that answers an `eq(id, n)` / `in(id, [...])` filter. */
const byId = (rows: Record<string, unknown>[]) => (log: Log) => {
  const id = eqOf(log, 'id');
  const list = inOf(log, 'id');
  return rows.filter((r) => (id === undefined || r.id === id) && (!list || list.includes(r.id)));
};

beforeEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
  for (const key of Object.keys(calls)) delete calls[key];
  failures = {};
  (createServerSupabase as jest.Mock).mockImplementation(service);
  // set_person_membership answers; any other function is missing, so the dashboard reads the tables.
  rpc.mockImplementation(async (name: string) => (name === 'set_person_membership' ? { data: null, error: null } : { data: null, error: { message: 'no function' } }));
  listUsers.mockResolvedValue({ data: { users: [{ id: 'u1', email: 'ann@login.test', app_metadata: { role: 'steward', authenticated: true } }] }, error: null });
  getUserById.mockImplementation(async (id: string) => ({ data: { user: id === ADMIN_ID ? { id, email: 'boss@sapaa.test' } : null }, error: null }));
  tables = {
    membership_levels: (log) => LEVELS.filter((l) => eqOf(log, 'code') === undefined || l.code === eqOf(log, 'code')),
    people: byId(ALL),
    person_field_definitions: (log) => DEFS.filter((d) => (eqOf(log, 'id') === undefined || d.id === eqOf(log, 'id')) && (!eqOf(log, 'archived') === false ? true : true)),
    person_field_values: [],
    person_groups: [],
    person_group_members: [],
    person_notes: [],
    person_emails: [],
    person_phones: [],
    person_terms_acceptances: [],
  };
  signIn('admin');
});

/** What each set_person_membership call wrote (1.0.7 R-F4: the change and its history line in one transaction). */
const saved = () => rpc.mock.calls.filter(([name]) => name === 'set_person_membership').map(([, args]) => args);
const savedRow = (id: number, type: string | null, due: string | null, reason: string, waived = false) => ({
  p_person: id, p_type: type, p_next_pay_due: due, p_waived: waived, p_reason: reason, p_actor: ADMIN_ID,
});
/** member_roster() is read in pages with .range() (1.0.7 R-F11). */
const rosterAnswers = (...pages: unknown[]) => {
  const range = jest.fn();
  for (const page of pages) range.mockResolvedValueOnce(page);
  sessionRpc.mockReturnValue({ range });
  return range;
};

const asMemberPerson = () => {
  signIn('steward');
  tables.person_logins = [{ person_id: 1 }];
};

describe('(1.0.7 MA-levels) membership levels', () => {
  it('lists active levels with member counts for a member and every level for an admin', async () => {
    tables.people = [{ membership_type: 'paid_annual' }, { membership_type: 'paid_annual' }, { membership_type: 'old_friend' }];
    signIn('steward');
    const forMember = await listLevels(true); // a member cannot ask for the inactive ones
    expect(forMember.map((l) => l.code)).toEqual(['paid_annual', 'lifetime']);
    expect(forMember[0]).toMatchObject({ name: 'Paid annual', renewalMonths: 12, graceDays: 30, colour: 'forest', memberCount: 2 });
    expect(forMember[1]).toMatchObject({ renewalMonths: null, memberCount: 0 });
    signIn('admin');
    expect((await listLevels()).map((l) => l.code)).toEqual(['paid_annual', 'lifetime']);
    expect((await listLevels(true)).map((l) => l.code)).toEqual(['paid_annual', 'lifetime', 'old_friend']);
    signIn('steward', false);
    expect(await listLevels()).toEqual([]);
    signIn(null);
    expect(await listLevels()).toEqual([]);
  });

  const level: MembershipLevelInput = {
    code: 'friend', name: ' Friend ', description: 'Supporters', renewalMonths: 6, graceDays: 14, requiresApproval: true, active: true, shownInRoster: false, colour: 'sky',
  };

  it('creates a level after the last one and updates an existing one by code', async () => {
    tables.membership_levels = (log) => (log.some(([m]) => m === 'order') && log.some(([m]) => m === 'limit') ? [{ sort_order: 3 }] : []);
    expect(await saveLevel(level)).toEqual({ success: true, data: { code: 'friend' } });
    expect(lastOp('membership_levels', 'insert')).toMatchObject({
      code: 'friend', name: 'Friend', renewal_months: 6, grace_days: 14, requires_approval: true, shown_in_roster: false, colour: 'sky', sort_order: 4,
    });
    tables.membership_levels = [{ code: 'friend' }];
    expect(await saveLevel({ ...level, renewalMonths: null, sortOrder: 9 })).toEqual({ success: true, data: { code: 'friend' } });
    expect(lastOp('membership_levels', 'update')).toMatchObject({ renewal_months: null, sort_order: 9 });
    expect(lastOp('membership_levels', 'update')).not.toHaveProperty('code');
  });

  it('refuses a bad code, name, renewal, grace days, colour, a duplicate, a failure and a non-admin', async () => {
    for (const bad of [
      { ...level, code: 'Bad Code' }, { ...level, name: ' ' }, { ...level, name: 'x'.repeat(61) }, { ...level, renewalMonths: 0 },
      { ...level, renewalMonths: 1.5 }, { ...level, graceDays: 366 }, { ...level, colour: 'pink' as never }, { ...level, active: 'yes' as never },
      { ...level, description: 'x'.repeat(501) },
    ]) {
      expect((await saveLevel(bad)).success).toBe(false);
    }
    expect(ops('membership_levels', 'insert')).toHaveLength(0);
    failures['membership_levels.insert'] = { code: '23505', message: 'dup' };
    expect(await saveLevel(level)).toEqual({ success: false, error: 'A level with that code already exists.' });
    failures['membership_levels.insert'] = { code: 'XX', message: 'down' };
    expect(await saveLevel(level)).toEqual({ success: false, error: SAVE_FAILED });
    signIn('steward');
    expect(await saveLevel(level)).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('reorders levels and refuses a repeated, unknown or empty list', async () => {
    expect(await reorderLevels(['lifetime', 'paid_annual'])).toEqual({ success: true });
    expect(ops('membership_levels', 'update').map((a) => a[0])).toEqual([{ sort_order: 1 }, { sort_order: 2 }]);
    expect((await reorderLevels(['lifetime', 'lifetime'])).success).toBe(false);
    expect(await reorderLevels(['nope'])).toEqual({ success: false, error: 'Level not found.' });
    expect((await reorderLevels([])).success).toBe(false);
    signIn('steward');
    expect(await reorderLevels(['lifetime'])).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('deletes an unused level and refuses one in use, an unknown one and a non-admin', async () => {
    tables.membership_levels = [{ code: 'old_friend' }];
    tables.people = [];
    expect(await deleteLevel('old_friend')).toEqual({ success: true });
    expect(ops('membership_levels', 'delete')).toHaveLength(1);
    tables.people = [{ id: 1 }, { id: 2 }, { id: 3 }];
    expect(await deleteLevel('old_friend')).toEqual({ success: false, error: '3 people have this level. Make it inactive instead.' });
    tables.people = [{ id: 1 }];
    expect(await deleteLevel('old_friend')).toEqual({ success: false, error: '1 person has this level. Make it inactive instead.' });
    tables.people = [];
    failures['membership_levels.delete'] = { code: '23503', message: 'fk' };
    expect((await deleteLevel('old_friend')).success).toBe(false);
    tables.membership_levels = [];
    expect(await deleteLevel('old_friend')).toEqual({ success: false, error: 'Level not found.' });
    signIn('steward');
    expect(await deleteLevel('old_friend')).toEqual({ success: false, error: NOT_ADMIN });
  });

  const renewable = (extra: Record<string, unknown> = {}) => ({
    id: 1, merged_into: null, membership_type: 'paid_annual', next_pay_due: '2027-01-31', next_pay_waived: false, membership_levels: { renewal_months: 12 }, ...extra,
  });

  it('renews from the later of today and the current due date', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    tables.people = [renewable()];
    expect(await renewMembership(1)).toEqual({ success: true, data: { nextPayDue: '2028-01-31' } });
    expect(saved().at(-1)).toEqual(savedRow(1, 'paid_annual', '2028-01-31', 'Renewed'));
    expect(ops('people', 'update')).toHaveLength(0);
    tables.people = [renewable({ next_pay_due: '2026-01-01' })]; // lapsed: counts from today
    expect(await renewMembership(1)).toEqual({ success: true, data: { nextPayDue: '2027-11-08' } });
    tables.people = [renewable({ next_pay_due: null, membership_levels: { renewal_months: 6 } })];
    expect(await renewMembership(1)).toEqual({ success: true, data: { nextPayDue: '2027-05-08' } });
    tables.people = [renewable({ next_pay_due: '2026-08-31', membership_levels: { renewal_months: 6 } })]; // before today
    expect((await renewMembership(1)) as { data: unknown }).toMatchObject({ data: { nextPayDue: '2027-05-08' } });
    tables.people = [renewable({ next_pay_due: '2027-08-31', membership_levels: { renewal_months: 6 } })]; // month end clamps
    expect(await renewMembership(1)).toEqual({ success: true, data: { nextPayDue: '2028-02-29' } });
  });

  it('refuses to renew a lifetime, waived, no-level, merged or unknown person, and a non-admin', async () => {
    tables.people = [renewable({ membership_levels: { renewal_months: null } })];
    expect(await renewMembership(1)).toEqual({ success: false, error: 'This level never expires, so there is nothing to renew.' });
    tables.people = [renewable({ next_pay_waived: true })];
    expect((await renewMembership(1)).success).toBe(false);
    tables.people = [renewable({ membership_type: null })];
    expect(await renewMembership(1)).toEqual({ success: false, error: 'This person has no membership level.' });
    tables.people = [renewable({ merged_into: 9 })];
    expect(await renewMembership(1)).toEqual({ success: false, error: expect.stringContaining('merged') });
    tables.people = [];
    expect(await renewMembership(1)).toEqual({ success: false, error: 'Person not found.' });
    expect(await renewMembership(-1)).toEqual({ success: false, error: 'Person not found.' });
    tables.people = [renewable()];
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    rpc.mockResolvedValue({ data: null, error: { message: 'down' } });
    expect(await renewMembership(1)).toEqual({ success: false, error: SAVE_FAILED });
    signIn('steward');
    expect(await renewMembership(1)).toEqual({ success: false, error: NOT_ADMIN });
  });
});

describe('(1.0.7 MA-fields) custom fields', () => {
  it('(9.0.1 AT1) stores and reads a T-shirt size through the member custom fields', async () => {
    signIn('steward');
    tables.person_logins = [{ person_id: 1 }];
    tables.person_field_definitions = [def(12, 'tshirt_size', 'select', { options: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'] })];
    tables.person_field_values = (log) => {
      const saved = log.find(([method]) => method === 'upsert')?.[1][0];
      if (saved) tables.person_field_values = saved as unknown[];
      return (Array.isArray(tables.person_field_values) ? tables.person_field_values : []) as unknown[];
    };
    expect(await setMyFieldValues([{ fieldId: 12, value: 'XL' }])).toEqual({ success: true });
    expect(lastOp('person_field_values', 'upsert')).toEqual([expect.objectContaining({ person_id: 1, field_id: 12, value: 'XL', updated_by: ADMIN_ID })]);
    expect((await getMyFieldValues()).find((value) => value.field.key === 'tshirt_size')?.value).toBe('XL');
  });

  it('(9.0.1 AT1) refuses a T-shirt size outside the choices and an unapproved member', async () => {
    signIn('steward');
    tables.person_logins = [{ person_id: 1 }];
    tables.person_field_definitions = [def(12, 'tshirt_size', 'select', { options: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'] })];
    expect((await setMyFieldValues([{ fieldId: 12, value: '4XL' }])).success).toBe(false);
    expect(ops('person_field_values', 'upsert')).toHaveLength(0);
    signIn('steward', false);
    expect(await setMyFieldValues([{ fieldId: 12, value: 'XL' }])).toEqual({ success: false, error: NOT_MEMBER });
    expect(await getMyFieldValues()).toEqual([]);
  });

  const input = (extra: Partial<CustomFieldDefinitionInput> = {}): CustomFieldDefinitionInput => ({
    key: 'pet', label: 'Pet', helpText: null, fieldType: 'text', options: [], required: false, visibility: 'member', memberEditable: true, appliesTo: null, ...extra,
  });

  it('lists the definitions for an admin only', async () => {
    const defs = await listFieldDefinitions();
    expect(defs[0]).toMatchObject({ id: 1, key: 'bird', fieldType: 'text', helpText: null, memberEditable: true, appliesTo: null });
    expect(made('person_field_definitions').some(([m, a]) => m === 'eq' && a[0] === 'archived')).toBe(true);
    await listFieldDefinitions(true);
    expect(made('person_field_definitions').filter(([m, a]) => m === 'eq' && a[0] === 'archived')).toHaveLength(1);
    signIn('steward');
    expect(await listFieldDefinitions()).toEqual([]);
  });

  it('creates a field after the last one, with trimmed options and applies-to', async () => {
    tables.person_field_definitions = (log) => (log.some(([m]) => m === 'limit') ? [{ sort_order: 11 }] : log.some(([m]) => m === 'insert') ? [{ id: 12 }] : []);
    const result = await saveFieldDefinition(input({ key: 'diet2', label: 'Diet', fieldType: 'select', options: [' A ', 'B'], appliesTo: ['household', 'household'], helpText: ' hint ' }));
    expect(result).toEqual({ success: true, data: { id: 12 } });
    expect(lastOp('person_field_definitions', 'insert')).toMatchObject({
      key: 'diet2', label: 'Diet', field_type: 'select', options: ['A', 'B'], applies_to: ['household'], help_text: 'hint', sort_order: 12,
    });
    // text fields drop options; an empty applies-to list means every type
    await saveFieldDefinition(input({ options: ['x'], appliesTo: [] }));
    expect(lastOp('person_field_definitions', 'insert')).toMatchObject({ options: [], applies_to: null });
  });

  it('updates a field and keeps the type of a field that has values', async () => {
    tables.person_field_definitions = [{ id: 4, field_type: 'select' }];
    tables.person_field_values = [];
    expect(await saveFieldDefinition(input({ id: 4, fieldType: 'select', options: ['A'] }))).toEqual({ success: true, data: { id: 4 } });
    expect(ops('person_field_definitions', 'update')).toHaveLength(1);
    expect((await saveFieldDefinition(input({ id: 4, fieldType: 'number' }))).success).toBe(true); // no values yet
    tables.person_field_values = [{ person_id: 1 }, { person_id: 2 }];
    expect(await saveFieldDefinition(input({ id: 4, fieldType: 'number' }))).toEqual({
      success: false, error: expect.stringContaining('2 people have a value in this field'),
    });
    tables.person_field_definitions = [];
    expect(await saveFieldDefinition(input({ id: 99 }))).toEqual({ success: false, error: 'Field not found.' });
  });

  it('refuses invalid definitions, a duplicate key, a failure and a non-admin', async () => {
    const bad: Partial<CustomFieldDefinitionInput>[] = [
      { key: 'Bad' }, { key: 'a' }, { label: '' }, { label: 'x'.repeat(81) }, { fieldType: 'colour' as never }, { visibility: 'public' as never },
      { visibility: 'admin', memberEditable: true }, { fieldType: 'select', options: [] }, { fieldType: 'select', options: ['a', 'a'] },
      { fieldType: 'multi_select', options: ['x'.repeat(81)] }, { fieldType: 'select', options: Array.from({ length: 51 }, (_, i) => `o${i}`) },
      { appliesTo: ['alien' as never] }, { helpText: 'x'.repeat(301) }, { required: 'no' as never },
    ];
    for (const extra of bad) expect((await saveFieldDefinition(input(extra))).success).toBe(false);
    expect(ops('person_field_definitions', 'insert')).toHaveLength(0);
    failures['person_field_definitions.insert'] = { code: '23505', message: 'dup' };
    expect(await saveFieldDefinition(input())).toEqual({ success: false, error: 'Another field already uses that key.' });
    failures['person_field_definitions.insert'] = { message: 'down' };
    expect(await saveFieldDefinition(input())).toEqual({ success: false, error: SAVE_FAILED });
    signIn('steward');
    expect(await saveFieldDefinition(input())).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('reorders and archives fields', async () => {
    expect(await reorderFieldDefinitions([2, 1])).toEqual({ success: true });
    expect(ops('person_field_definitions', 'update').map((a) => a[0])).toEqual([{ sort_order: 1 }, { sort_order: 2 }]);
    expect(await reorderFieldDefinitions([99])).toEqual({ success: false, error: 'Field not found.' });
    expect((await reorderFieldDefinitions([1, 1])).success).toBe(false);
    expect(await archiveFieldDefinition(1, true)).toEqual({ success: true });
    expect(lastOp('person_field_definitions', 'update')).toEqual({ archived: true });
    tables.person_field_definitions = [];
    expect(await archiveFieldDefinition(1, true)).toEqual({ success: false, error: 'Field not found.' });
    expect((await archiveFieldDefinition(0, true)).success).toBe(false);
    signIn('steward');
    expect(await archiveFieldDefinition(1, true)).toEqual({ success: false, error: NOT_ADMIN });
    expect(await reorderFieldDefinitions([1])).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('reads a person\'s fields for their type, with empty values as null', async () => {
    tables.person_field_values = [{ field_id: 1, value: 'Heron', updated_at: '2026-01-01T00:00:00Z' }];
    const values = await getPersonFieldValues(1);
    expect(values.find((v) => v.field.key === 'bird')).toMatchObject({ value: 'Heron', updatedAt: '2026-01-01T00:00:00Z' });
    expect(values.find((v) => v.field.key === 'kids')).toMatchObject({ value: null, updatedAt: null });
    expect(values.some((v) => v.field.key === 'orgonly')).toBe(false); // applies to organizations only
    expect((await getPersonFieldValues(4)).some((v) => v.field.key === 'orgonly')).toBe(true);
    tables.people = [];
    expect(await getPersonFieldValues(1)).toEqual([]);
    signIn('steward');
    expect(await getPersonFieldValues(1)).toEqual([]);
  });

  it('saves a value of every type, trimmed, and clears a value with null', async () => {
    const result = await setPersonFieldValues(1, [
      { fieldId: 1, value: '  Heron ' }, { fieldId: 2, value: 3 }, { fieldId: 3, value: '2026-02-28' }, { fieldId: 4, value: 'Vegan' },
      { fieldId: 5, value: ['Forest', 'Forest', 'Wetland'] }, { fieldId: 6, value: false }, { fieldId: 7, value: 'https://x.test/a' },
      { fieldId: 8, value: 'a@b.test' }, { fieldId: 9, value: '+1 (780) 555-0100' }, { fieldId: 10, value: 'ok' },
    ]);
    expect(result).toEqual({ success: true });
    const rows = lastOp('person_field_values', 'upsert') as { field_id: number; value: unknown; updated_by: string }[];
    expect(rows.map((r) => r.value)).toEqual(['Heron', 3, '2026-02-28', 'Vegan', ['Forest', 'Wetland'], false, 'https://x.test/a', 'a@b.test', '+1 (780) 555-0100', 'ok']);
    expect(rows[0]).toMatchObject({ person_id: 1, field_id: 1, updated_by: ADMIN_ID });
    expect(ops('person_field_values', 'upsert')[0][1]).toEqual({ onConflict: 'person_id,field_id' });

    expect(await setPersonFieldValues(1, [{ fieldId: 1, value: '  ' }, { fieldId: 5, value: [] }, { fieldId: 2, value: null }])).toEqual({ success: true });
    expect(ops('person_field_values', 'upsert')).toHaveLength(1); // nothing new was upserted
    expect(made('person_field_values').find(([m]) => m === 'in')?.[1]).toEqual(['field_id', [1, 5, 2]]);
  });

  it('writes nothing when one value is wrong, and names the field', async () => {
    const wrong: [number, unknown, string][] = [
      [2, 'three', 'Kids: must be a number.'], [2, NaN, 'Kids: must be a number.'], [3, '2026-02-31', 'Since: must be a date as year-month-day.'],
      [4, 'Keto', 'Diet: choose one of the listed options.'], [5, ['Desert'], 'Areas: choose only the listed options.'], [5, 'Forest', 'Areas: must be a list of options.'],
      [6, 'yes', 'Vip: must be yes or no.'], [7, 'ftp://x', 'Site: must be a web address starting with http:// or https://.'],
      [7, 'not a url', 'Site: must be a web address starting with http:// or https://.'], [8, 'nope', 'Mail: must be a valid email address.'],
      [9, 'abc', 'Tel: must be a phone number.'], [1, 'x'.repeat(201), 'Bird: must be at most 200 characters.'], [1, 5, 'Bird: must be text.'],
      [10, null, 'Must: is required.'], [11, 'x', 'Orgonly: does not apply to this type of person.'], [99, 'x', 'Field not found.'],
    ];
    for (const [fieldId, value, error] of wrong) {
      expect(await setPersonFieldValues(1, [{ fieldId: 1, value: 'fine' }, { fieldId, value: value as never }])).toEqual({ success: false, error });
    }
    expect(ops('person_field_values', 'upsert')).toHaveLength(0);
    tables.people = byId([GONE]);
    expect(await setPersonFieldValues(3, [{ fieldId: 1, value: 'x' }])).toEqual({ success: false, error: expect.stringContaining('merged') });
    tables.people = [];
    expect(await setPersonFieldValues(1, [{ fieldId: 1, value: 'x' }])).toEqual({ success: false, error: 'Person not found.' });
    tables.people = byId(ALL);
    failures['person_field_values.upsert'] = { message: 'down' };
    expect(await setPersonFieldValues(1, [{ fieldId: 1, value: 'x' }])).toEqual({ success: false, error: SAVE_FAILED });
    signIn('steward');
    expect(await setPersonFieldValues(1, [{ fieldId: 1, value: 'x' }])).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('lets a member read and change only the fields meant for members', async () => {
    asMemberPerson();
    tables.person_field_values = [{ field_id: 5, value: ['Forest'], updated_at: null }];
    const mine = await getMyFieldValues();
    expect(mine.map((v) => v.field.key)).toEqual(['bird', 'since', 'diet', 'areas', 'vip', 'site', 'mail', 'tel', 'must']);
    expect(mine.find((v) => v.field.key === 'areas')?.value).toEqual(['Forest']);
    expect(await setMyFieldValues([{ fieldId: 1, value: 'Owl' }])).toEqual({ success: true });
    expect(lastOp('person_field_values', 'upsert')).toEqual([expect.objectContaining({ person_id: 1, field_id: 1, value: 'Owl', updated_by: ADMIN_ID })]);
    // admin-only (kids), and a field a member sees but may not edit
    expect(await setMyFieldValues([{ fieldId: 2, value: 3 }])).toEqual({ success: false, error: 'You cannot change "Kids".' });
    tables.person_field_definitions = [def(5, 'areas', 'multi_select', { options: ['Forest'], visibility: 'roster', member_editable: false })];
    expect(await setMyFieldValues([{ fieldId: 5, value: ['Forest'] }])).toEqual({ success: false, error: 'You cannot change "Areas".' });
    tables.person_logins = [];
    expect(await setMyFieldValues([{ fieldId: 1, value: 'x' }])).toEqual({ success: false, error: 'Your account is not linked to a person yet.' });
    expect(await getMyFieldValues()).toEqual([]);
    signIn('steward', false);
    expect(await setMyFieldValues([{ fieldId: 1, value: 'x' }])).toEqual({ success: false, error: NOT_MEMBER });
    expect(await getMyFieldValues()).toEqual([]);
  });
});

describe('(1.0.7 MA-groups) groups and committees', () => {
  const GROUPS = [
    { id: 1, name: 'Board', description: null, kind: 'committee', visible_to_members: true, archived: false },
    { id: 2, name: 'Old', description: 'x', kind: 'other', visible_to_members: false, archived: true },
  ];

  it('lists groups with member counts and hides archived ones unless asked', async () => {
    tables.person_groups = GROUPS;
    tables.person_group_members = [{ group_id: 1 }, { group_id: 1 }, { group_id: 2 }];
    expect(await listGroups()).toEqual([{ id: 1, name: 'Board', description: null, kind: 'committee', visibleToMembers: true, archived: false, memberCount: 2 }]);
    expect((await listGroups(true)).map((g) => g.id)).toEqual([1, 2]);
    signIn('steward');
    expect(await listGroups()).toEqual([]);
  });

  it('creates and updates a group and refuses bad input, a duplicate name and a non-admin', async () => {
    const group = { name: ' Trails ', description: null, kind: 'team' as const, visibleToMembers: true };
    tables.person_groups = [{ id: 7 }];
    expect(await saveGroup(group)).toEqual({ success: true, data: { id: 7 } });
    expect(lastOp('person_groups', 'insert')).toEqual({ name: 'Trails', description: null, kind: 'team', visible_to_members: true });
    expect(await saveGroup({ ...group, id: 7 })).toEqual({ success: true, data: { id: 7 } });
    expect(ops('person_groups', 'update')).toHaveLength(1);
    for (const bad of [{ ...group, name: '' }, { ...group, name: 'x'.repeat(81) }, { ...group, kind: 'club' as never }, { ...group, description: 'x'.repeat(501) }, { ...group, visibleToMembers: 1 as never }]) {
      expect((await saveGroup(bad)).success).toBe(false);
    }
    tables.person_groups = [];
    expect(await saveGroup({ ...group, id: 8 })).toEqual({ success: false, error: 'Group not found.' });
    failures['person_groups.insert'] = { code: '23505', message: 'dup' };
    expect(await saveGroup(group)).toEqual({ success: false, error: 'A group with that name already exists.' });
    signIn('steward');
    expect(await saveGroup(group)).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('archives and restores a group', async () => {
    tables.person_groups = GROUPS;
    expect(await archiveGroup(1, true)).toEqual({ success: true });
    expect(lastOp('person_groups', 'update')).toEqual({ archived: true });
    tables.person_groups = [];
    expect(await archiveGroup(1, false)).toEqual({ success: false, error: 'Group not found.' });
    expect((await archiveGroup(0, true)).success).toBe(false);
    signIn('steward');
    expect(await archiveGroup(1, true)).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('adds a member with a role, removes one, and refuses an archived group, a merged person and a long role', async () => {
    tables.person_groups = [GROUPS[0]];
    expect(await setGroupMembership(1, 1, true, ' Chair ')).toEqual({ success: true });
    expect(lastOp('person_group_members', 'upsert')).toEqual({ group_id: 1, person_id: 1, role: 'Chair', added_by: ADMIN_ID });
    expect(await setGroupMembership(1, 1, false)).toEqual({ success: true });
    expect(made('person_group_members').filter(([m]) => m === 'delete')).toHaveLength(1);
    expect((await setGroupMembership(1, 1, true, 'x'.repeat(61))).success).toBe(false);
    expect(await setGroupMembership(1, 3, true)).toEqual({ success: false, error: expect.stringContaining('merged') });
    expect(await setGroupMembership(1, 99, true)).toEqual({ success: false, error: 'Person not found.' });
    tables.person_groups = [GROUPS[1]];
    expect(await setGroupMembership(2, 1, true)).toEqual({ success: false, error: 'This group is archived. Restore it before adding people.' });
    expect(await setGroupMembership(2, 1, false)).toEqual({ success: true }); // people can still be removed
    tables.person_groups = [];
    expect(await setGroupMembership(1, 1, true)).toEqual({ success: false, error: 'Group not found.' });
    expect((await setGroupMembership(0, 1, true)).success).toBe(false);
    expect((await setGroupMembership(1, 0, true)).success).toBe(false);
    expect((await setGroupMembership(1, 1, 'yes' as never)).success).toBe(false);
    signIn('steward');
    expect(await setGroupMembership(1, 1, true)).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('lists the members of a group and the groups of a person', async () => {
    tables.person_group_members = [
      { person_id: 2, role: null, joined_at: '2026-02-01', people: { member_no: 'SAPAA-000002', display_name: 'Zed' } },
      { person_id: 1, role: 'Chair', joined_at: '2026-01-01', people: { member_no: 'SAPAA-000001', display_name: 'Amy' } },
    ];
    expect((await listGroupMembers(1)).map((m) => [m.displayName, m.role])).toEqual([['Amy', 'Chair'], ['Zed', null]]);
    tables.person_group_members = [
      { group_id: 2, role: null, joined_at: '2026-02-01', person_groups: { name: 'Trails', kind: 'team', archived: false, visible_to_members: false } },
      { group_id: 1, role: 'Chair', joined_at: '2026-01-01', person_groups: { name: 'Board', kind: 'committee', archived: false, visible_to_members: true } },
      { group_id: 3, role: null, joined_at: '2026-01-01', person_groups: { name: 'Gone', kind: 'other', archived: true, visible_to_members: true } },
    ];
    expect((await getPersonGroups(1)).map((g) => g.name)).toEqual(['Board', 'Trails']);
    asMemberPerson();
    expect(await getMyGroups()).toEqual([{ groupId: 1, name: 'Board', kind: 'committee', role: 'Chair', joinedAt: '2026-01-01' }]);
    expect(await getPersonGroups(1)).toEqual([]);
    expect(await listGroupMembers(1)).toEqual([]);
    tables.person_logins = [];
    expect(await getMyGroups()).toEqual([]);
  });
});

describe('(1.0.7 MA-notes) admin notes', () => {
  const NOTE = { id: 5, body: 'Called', pinned: false, created_by: ADMIN_ID, created_at: '2026-02-02T00:00:00Z', updated_at: '2026-02-02T00:00:00Z' };

  it('lists notes with the author email and refuses a non-admin', async () => {
    tables.person_notes = [NOTE, { ...NOTE, id: 6, pinned: true, created_by: null }];
    const notes = await listNotes(1);
    expect(notes[0]).toMatchObject({ id: 5, createdByEmail: 'boss@sapaa.test' });
    expect(notes[1].createdByEmail).toBeNull();
    expect(made('person_notes').filter(([m]) => m === 'order').map(([, a]) => a[0])).toEqual(['pinned', 'created_at']);
    signIn('steward');
    expect(await listNotes(1)).toEqual([]);
  });

  it('adds, edits, pins and deletes a note and refuses bad input', async () => {
    tables.person_notes = [{ id: 5 }];
    expect(await addNote(1, ' Called Ann ')).toEqual({ success: true, data: { id: 5 } });
    expect(lastOp('person_notes', 'insert')).toEqual({ person_id: 1, body: 'Called Ann', created_by: ADMIN_ID });
    expect((await addNote(1, '  ')).success).toBe(false);
    expect((await addNote(1, 'x'.repeat(2001))).success).toBe(false);
    tables.people = [];
    expect(await addNote(1, 'hi')).toEqual({ success: false, error: 'Person not found.' });
    tables.people = byId(ALL);
    expect(await updateNote(5, { body: ' New ', pinned: true })).toEqual({ success: true });
    expect(lastOp('person_notes', 'update')).toMatchObject({ body: 'New', pinned: true, updated_at: expect.any(String) });
    expect((await updateNote(5, {})).success).toBe(false);
    expect((await updateNote(5, { body: '' })).success).toBe(false);
    expect((await updateNote(5, { pinned: 'yes' as never })).success).toBe(false);
    expect(await deleteNote(5)).toEqual({ success: true });
    expect(ops('person_notes', 'delete')).toHaveLength(1);
    tables.person_notes = [];
    expect(await updateNote(5, { pinned: true })).toEqual({ success: false, error: 'Note not found.' });
    expect(await deleteNote(5)).toEqual({ success: false, error: 'Note not found.' });
    failures['person_notes.insert'] = { message: 'down' };
    expect(await addNote(1, 'hi')).toEqual({ success: false, error: SAVE_FAILED });
    signIn('steward');
    expect(await addNote(1, 'hi')).toEqual({ success: false, error: NOT_ADMIN });
    expect(await updateNote(5, { pinned: true })).toEqual({ success: false, error: NOT_ADMIN });
    expect(await deleteNote(5)).toEqual({ success: false, error: NOT_ADMIN });
  });
});

describe('(1.0.7 MA-dashboard) membership dashboard', () => {
  const SUMMARY = {
    totalActive: 3, byLevel: [], byState: { current: 1, due_soon: 1, overdue: 0, lapsed: 1, waived: 0, lifetime: 0, none: 0 }, newThisMonth: 1,
    newThisYear: 2, dueSoon: [{ id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann', nextPayDue: '2026-11-20', memberSince: '2020-01-01', levelChangedAt: '2026-01-01T00:00:00Z' }],
    lapsed: [{ id: 2, memberNo: 'SAPAA-000002', displayName: 'Cara', nextPayDue: '2025-01-01', memberSince: null, levelChangedAt: null }], termsNotAcceptedThisYear: 4, noLogin: 2, groups: [],
  };

  it('uses the database summary and adds the primary email to the lists', async () => {
    rpc.mockResolvedValue({ data: SUMMARY, error: null });
    tables.person_emails = [{ person_id: 1, email: 'ann@home.test' }];
    const dashboard = await getMembershipDashboard();
    expect(rpc).toHaveBeenCalledWith('membership_dashboard');
    expect(dashboard).toMatchObject({ totalActive: 3, newThisMonth: 1 });
    expect(dashboard?.dueSoon).toEqual([{ ...SUMMARY.dueSoon[0], email: 'ann@home.test' }]);
    expect(dashboard?.dueSoon[0]).toMatchObject({ memberSince: '2020-01-01', levelChangedAt: '2026-01-01T00:00:00Z' });
    expect(dashboard?.lapsed[0].email).toBeNull();
  });

  it('works from the plain tables when the function is missing', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    const row = (id: number, name: string, extra: Record<string, unknown>) => ({
      id, member_no: `SAPAA-${id}`, display_name: name, created_at: '2026-03-01T12:00:00Z', member_since: null, level_changed_at: null, membership_type: null, next_pay_due: null, next_pay_waived: false,
      membership_levels: null, person_logins: [{ auth_user_id: 'u' }], person_terms_acceptances: [{ year: 2026 }], ...extra,
    });
    const paid = { name: 'Paid annual', colour: 'forest', renewal_months: 12, grace_days: 30 };
    tables.people = [
      row(1, 'Soon', { membership_type: 'paid_annual', membership_levels: paid, next_pay_due: '2026-11-20', created_at: '2026-11-02T10:00:00Z', member_since: '2020-05-01', level_changed_at: '2026-03-01T12:00:00Z' }),
      row(2, 'Late', { membership_type: 'paid_annual', membership_levels: paid, next_pay_due: '2026-11-01', person_logins: [] }),
      row(3, 'Lapsed', { membership_type: 'paid_annual', membership_levels: paid, next_pay_due: '2026-01-01', person_terms_acceptances: [] }),
      row(4, 'Life', { membership_type: 'lifetime', membership_levels: { ...paid, name: 'Lifetime', renewal_months: null }, created_at: '2025-12-31T23:00:00Z' }),
      row(5, 'Nobody', {}),
    ];
    tables.person_groups = [{ id: 1, name: 'Board' }];
    tables.person_group_members = [{ group_id: 1 }, { group_id: 1 }];
    tables.person_emails = [{ person_id: 3, email: 'lapsed@x.test' }];
    const d = await getMembershipDashboard();
    expect(d?.byState).toEqual({ current: 0, due_soon: 1, overdue: 1, lapsed: 1, waived: 0, lifetime: 1, pending: 0, none: 1 });
    expect(d?.totalActive).toBe(3); // due soon, overdue and lifetime; not lapsed or none (1.0.7 R-F10)
    expect(d?.byLevel).toEqual([
      { code: 'paid_annual', name: 'Paid annual', colour: 'forest', count: 3 },
      { code: 'lifetime', name: 'Lifetime', colour: 'honey', count: 1 },
    ]);
    expect(d).toMatchObject({ newThisMonth: 1, newThisYear: 4, termsNotAcceptedThisYear: 1, noLogin: 1, groups: [{ id: 1, name: 'Board', count: 2 }] });
    expect(d?.dueSoon).toEqual([{ id: 1, memberNo: 'SAPAA-1', displayName: 'Soon', nextPayDue: '2026-11-20', email: null, memberSince: '2020-05-01', levelChangedAt: '2026-03-01T12:00:00Z' }]);
    expect(d?.lapsed).toEqual([{ id: 3, memberNo: 'SAPAA-3', displayName: 'Lapsed', nextPayDue: '2026-01-01', email: 'lapsed@x.test', memberSince: null, levelChangedAt: null }]);
  });

  it('(1.0.7 R-F10) the fallback Active total counts current, due soon, overdue, lifetime and waived only', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    const paid = { name: 'Paid annual', colour: 'forest', renewal_months: 12, grace_days: 30, requires_approval: false };
    const row = (id: number, extra: Record<string, unknown>) => ({
      id, member_no: `SAPAA-${id}`, display_name: `P${id}`, created_at: '2026-03-01T12:00:00Z', member_since: null, level_changed_at: null, membership_type: 'paid_annual',
      next_pay_due: '2027-06-01', next_pay_waived: false, membership_approved_at: null, membership_levels: paid, person_logins: [], person_terms_acceptances: [], ...extra,
    });
    tables.people = [
      row(1, {}), // current
      row(2, { next_pay_waived: true }), // waived
      row(3, { membership_levels: { ...paid, requires_approval: true } }), // pending
      row(4, { next_pay_due: '2025-01-01' }), // lapsed
      row(5, { membership_type: null, membership_levels: null }), // none
    ];
    const d = await getMembershipDashboard();
    expect(d?.byState).toMatchObject({ current: 1, waived: 1, pending: 1, lapsed: 1, none: 1 });
    expect(d?.totalActive).toBe(2);
  });

  it('gives nothing to a non-admin and throws when a table read fails', async () => {
    signIn('steward');
    expect(await getMembershipDashboard()).toBeNull();
    expect(rpc).not.toHaveBeenCalled();
    signIn('admin');
    failures['person_groups.order'] = { message: 'down' };
    await expect(getMembershipDashboard()).rejects.toThrow('down');
  });
});

describe('(1.0.7 MA-bulk) bulk actions', () => {
  it('sets a level on many people at once and reports the ones that cannot change', async () => {
    tables.people = byId(ALL);
    const result = await bulkAction({ kind: 'set_level', personIds: [1, 2, 3, 99, 1], level: 'paid_annual', nextPayDue: '2027-01-31' });
    expect(result).toEqual({
      success: true,
      data: { done: 2, failed: [{ personId: 3, error: expect.stringContaining('merged') }, { personId: 99, error: 'Person not found.' }] },
    });
    expect(saved()).toEqual([savedRow(1, 'paid_annual', '2027-01-31', 'Bulk change'), savedRow(2, 'paid_annual', '2027-01-31', 'Bulk change')]);
    expect(ops('people', 'update')).toHaveLength(0);
    await bulkAction({ kind: 'set_level', personIds: [1], level: 'lifetime', nextPayDue: '2027-01-31' });
    expect(saved().at(-1)).toEqual(savedRow(1, 'lifetime', null, 'Bulk change')); // never expires: no due date
    await bulkAction({ kind: 'set_level', personIds: [1], level: null });
    expect(saved().at(-1)).toEqual(savedRow(1, null, null, 'Bulk change'));
  });

  it('(1.0.7 R-bulk-expiry) keeps the expiry when nextPayDue is absent and clears it when it is null', async () => {
    tables.people = byId(ALL);
    await bulkAction({ kind: 'set_level', personIds: [1], level: 'paid_annual' });
    expect(saved().at(-1)).toEqual(savedRow(1, 'paid_annual', '2026-12-01', 'Bulk change')); // Ann's own date
    await bulkAction({ kind: 'set_level', personIds: [1], level: 'paid_annual', nextPayDue: null });
    expect(saved().at(-1)).toEqual(savedRow(1, 'paid_annual', null, 'Bulk change'));
  });

  it('(1.0.7 R-F4) bulk set level writes each person through set_person_membership and reports each failure', async () => {
    tables.people = byId(ALL);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    rpc.mockImplementation(async (_name: string, args: { p_person: number }) =>
      args.p_person === 2 ? { data: null, error: { code: '22023', message: 'Person not found.' } } : { data: null, error: null });
    expect(await bulkAction({ kind: 'set_level', personIds: [1, 2], level: 'paid_annual' })).toEqual({
      success: true, data: { done: 1, failed: [{ personId: 2, error: 'Person not found.' }] },
    });
    expect(ops('people', 'update')).toHaveLength(0);
    expect(ops('person_identity_log', 'insert')).toHaveLength(0);
  });

  it('refuses an unknown or inactive level, a bad date and a failed batch', async () => {
    expect(await bulkAction({ kind: 'set_level', personIds: [1], level: 'gold' })).toEqual({ success: false, error: 'Choose a membership level from the list.' });
    expect(await bulkAction({ kind: 'set_level', personIds: [1], level: 'old_friend' })).toEqual({ success: false, error: 'That level is inactive. Make it active first.' });
    expect((await bulkAction({ kind: 'set_level', personIds: [1], level: 'paid_annual', nextPayDue: '2027-02-31' })).success).toBe(false);
    expect(saved()).toHaveLength(0);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    rpc.mockResolvedValue({ data: null, error: { message: 'down' } });
    expect(await bulkAction({ kind: 'set_level', personIds: [1, 2], level: 'paid_annual' })).toEqual({
      success: true, data: { done: 0, failed: [{ personId: 1, error: SAVE_FAILED }, { personId: 2, error: SAVE_FAILED }] },
    });
  });

  it('renews each person on their own and lists the ones refused', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    const own = (id: number) => ({ id, merged_into: null, membership_type: 'paid_annual', next_pay_due: '2027-01-31', next_pay_waived: false, membership_levels: { renewal_months: 12 } });
    tables.people = (log) => {
      const id = eqOf(log, 'id');
      const list = inOf(log, 'id');
      if (list) return [own(1), own(2), { ...own(3), membership_levels: { renewal_months: null } }].filter((r) => list.includes(r.id));
      return id === 1 ? [own(1)] : id === 2 ? [own(2)] : id === 3 ? [{ ...own(3), membership_levels: { renewal_months: null } }] : [];
    };
    expect(await bulkAction({ kind: 'renew', personIds: [1, 2, 3] })).toEqual({
      success: true, data: { done: 2, failed: [{ personId: 3, error: 'This level never expires, so there is nothing to renew.' }] },
    });
    expect(saved().map((args) => (args as { p_person: number }).p_person)).toEqual([1, 2]);
  });

  it('(1.0.7 AT29) keeps the renewals that worked when a database error hits one person in the middle', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const own = (id: number) => ({ id, merged_into: null, membership_type: 'paid_annual', next_pay_due: '2027-01-31', next_pay_waived: false, membership_levels: { renewal_months: 12 } });
    tables.people = (log) => {
      const list = inOf(log, 'id');
      if (list) return [own(1), own(2), own(3)].filter((r) => list.includes(r.id));
      if (eqOf(log, 'id') === 2) throw new Error('connection reset');
      return [own(eqOf(log, 'id') as number)];
    };
    expect(await bulkAction({ kind: 'renew', personIds: [1, 2, 3] })).toEqual({
      success: true, data: { done: 2, failed: [{ personId: 2, error: SAVE_FAILED }] },
    });
    expect(saved().map((args) => (args as { p_person: number }).p_person)).toEqual([1, 3]);
  });

  it('adds people to a group with a role, removes them, and refuses an archived or unknown group', async () => {
    tables.person_groups = [{ id: 1, archived: false }];
    expect(await bulkAction({ kind: 'add_to_group', personIds: [1, 2], groupId: 1, role: 'Member' })).toEqual({ success: true, data: { done: 2, failed: [] } });
    expect(lastOp('person_group_members', 'upsert')).toEqual([
      { group_id: 1, person_id: 1, role: 'Member', added_by: ADMIN_ID }, { group_id: 1, person_id: 2, role: 'Member', added_by: ADMIN_ID },
    ]);
    expect(await bulkAction({ kind: 'remove_from_group', personIds: [1, 2], groupId: 1 })).toEqual({ success: true, data: { done: 2, failed: [] } });
    expect(made('person_group_members').find(([m, a]) => m === 'in' && a[0] === 'person_id')?.[1][1]).toEqual([1, 2]);
    expect((await bulkAction({ kind: 'add_to_group', personIds: [1], groupId: 1, role: 'x'.repeat(61) })).success).toBe(false);
    expect((await bulkAction({ kind: 'add_to_group', personIds: [1], groupId: 0 })).success).toBe(false);
    tables.person_groups = [{ id: 1, archived: true }];
    expect((await bulkAction({ kind: 'add_to_group', personIds: [1], groupId: 1 })) as { error: string }).toMatchObject({ error: expect.stringContaining('archived') });
    tables.person_groups = [];
    expect(await bulkAction({ kind: 'remove_from_group', personIds: [1], groupId: 1 })).toEqual({ success: false, error: 'Group not found.' });
    failures['person_group_members.delete'] = { message: 'down' };
    tables.person_groups = [{ id: 1, archived: false }];
    expect(await bulkAction({ kind: 'remove_from_group', personIds: [1], groupId: 1 })).toEqual({ success: true, data: { done: 0, failed: [{ personId: 1, error: SAVE_FAILED }] } });
  });

  it('records this year\'s terms and reports people who already accepted', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    let n = 0;
    tables.person_terms_acceptances = [];
    expect(await bulkAction({ kind: 'record_terms', personIds: [1, 2], year: 2026 })).toEqual({ success: true, data: { done: 2, failed: [] } });
    expect(ops('person_terms_acceptances', 'insert')[0][0]).toEqual({ person_id: 1, year: 2026, recorded_by: ADMIN_ID });
    failures['person_terms_acceptances.insert'] = { code: '23505', message: 'dup' };
    n++;
    expect(await bulkAction({ kind: 'record_terms', personIds: [1], year: 2026 })).toEqual({
      success: true, data: { done: 0, failed: [{ personId: 1, error: 'The terms for 2026 are already accepted.' }] },
    });
    expect(n).toBe(1);
    expect(await bulkAction({ kind: 'record_terms', personIds: [1], year: 2031 })).toEqual({
      success: true, data: { done: 0, failed: [{ personId: 1, error: 'Give a year from 2000 to 2026.' }] },
    });
  });

  it('refuses an empty, huge or invalid list, an unknown action and a non-admin', async () => {
    expect(await bulkAction({ kind: 'renew', personIds: [] })).toEqual({ success: false, error: 'Choose 1 to 500 people.' });
    expect((await bulkAction({ kind: 'renew', personIds: Array.from({ length: 501 }, (_, i) => i + 1) })).success).toBe(false);
    expect((await bulkAction({ kind: 'renew', personIds: [1, -2] })).success).toBe(false);
    expect((await bulkAction({ kind: 'renew', personIds: 'all' as never })).success).toBe(false);
    expect(await bulkAction({ kind: 'explode' as never, personIds: [1] })).toEqual({ success: false, error: 'Choose an action from the list.' });
    signIn('steward');
    expect(await bulkAction({ kind: 'renew', personIds: [1] })).toEqual({ success: false, error: NOT_ADMIN });
  });
});

describe('(1.0.7 MA-export) export people as CSV', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-08T12:00:00Z'));
    tables.person_field_values = [{ person_id: 1, field_id: 1, value: 'Heron, "great"' }, { person_id: 1, field_id: 5, value: ['Forest', 'Wetland'] }, { person_id: 1, field_id: 6, value: true }];
    tables.person_group_members = [
      { person_id: 1, role: 'Chair', person_groups: { name: 'Board', archived: false } },
      { person_id: 1, role: null, person_groups: { name: 'Trails', archived: false } },
      { person_id: 1, role: null, person_groups: { name: 'Old', archived: true } },
    ];
    tables.people = ALL;
  });

  it('exports everyone with custom fields as columns, groups joined, a BOM and formula-safe cells', async () => {
    const result = await exportPeopleCsv('all');
    expect(result.success).toBe(true);
    const { filename, csv } = (result as { data: { filename: string; csv: string } }).data;
    expect(filename).toBe('sapaa-people-2026-11-08.csv');
    expect(csv.startsWith('﻿')).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines[0]).toContain('Member since,Level changed,Next pay due');
    expect(lines[0].endsWith('Orgonly')).toBe(true);
    expect(lines[0]).toContain(',Groups,Logins,Bird,Kids,');
    expect(lines).toHaveLength(5); // header, Ann, Cara, Org (the merged person is left out) + the empty piece after the last CRLF
    expect(lines[1]).toContain('SAPAA-000001,individual,Ann Lee,,\'=cmd(),'); // formula-safe
    expect(lines[1]).toContain('Paid annual,due_soon,2020-05-01,2026-03-02,2026-12-01,N,Y,Board (Chair); Trails,1,');
    expect(lines[1]).toContain('"Heron, ""great"""');
    expect(lines[1]).toContain('Forest; Wetland');
    expect(lines[1]).toContain('ann@home.test,b@x.test');
    expect(lines[2]).toContain('SAPAA-000002');
  });

  it('exports only the people chosen and refuses an empty choice, nobody found and a non-admin', async () => {
    const result = await exportPeopleCsv([2]);
    const { filename, csv } = (result as { data: { filename: string; csv: string } }).data;
    expect(filename).toBe('sapaa-people-selected-2026-11-08.csv');
    expect(csv).toContain('Cara Moss');
    expect(csv).not.toContain('Ann Lee');
    expect(await exportPeopleCsv([])).toEqual({ success: false, error: 'Choose at least one person.' });
    expect(await exportPeopleCsv([3])).toEqual({ success: false, error: 'None of those people can be exported.' });
    failures['person_group_members.select'] = { message: 'down' };
    expect(await exportPeopleCsv('all')).toEqual({ success: false, error: SAVE_FAILED });
    signIn('steward');
    expect(await exportPeopleCsv('all')).toEqual({ success: false, error: NOT_ADMIN });
  });

  it('writes its own export back as a CSV that the import maps without help', async () => {
    const { csv } = (await exportPeopleCsv('all') as { data: { csv: string } }).data;
    const [header] = parseCsv(csv);
    const mapping = detectMapping(header, DEFS.map((d) => ({ ...d, helpText: null, fieldType: d.field_type, memberEditable: d.member_editable, appliesTo: d.applies_to, sortOrder: d.sort_order, options: d.options }) as never));
    const targets = header.map((_, i) => mapping[i]);
    expect(targets).toEqual(expect.arrayContaining(['display_name', 'email', 'phone', 'person_type', 'membership_level', 'member_since', 'next_pay_due', 'address_city', 'field:bird']));
    expect(targets[header.indexOf('Member number')]).toBe('ignore');
  });
});

describe('(1.0.7 MA-import) CSV reader', () => {
  it('reads quotes, escaped quotes, line breaks inside a cell, CRLF, CR, a BOM and a missing final newline', () => {
    expect(parseCsv('﻿a,b\r\n"x, y","say ""hi"""\r\n"two\nlines",z')).toEqual([['a', 'b'], ['x, y', 'say "hi"'], ['two\nlines', 'z']]);
    expect(parseCsv('a,b\rc,d\n')).toEqual([['a', 'b'], ['c', 'd']]);
    expect(parseCsv('a,b\n\n  ,\nc,d\n')).toEqual([['a', 'b'], ['c', 'd']]); // blank lines are dropped
    expect(parseCsv('a,"",c\n,,')).toEqual([['a', '', 'c']]);
    expect(parseCsv('a;b\n1;2')).toEqual([['a', 'b'], ['1', '2']]); // European Excel
    expect(parseCsv('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseCsv('"a,b",c\n1,2')).toEqual([['a,b', 'c'], ['1', '2']]); // a comma inside quotes is not the delimiter
    expect(parseCsv('say "hi",x')).toEqual([['say "hi"', 'x']]); // a quote inside an unquoted cell is text
    expect(parseCsv('')).toEqual([]);
  });

  it('refuses a quote that never closes, naming the line', () => {
    expect(() => parseCsv('a,b\n1,"oops\n2,3')).toThrow('line 2');
  });

  it('reads dates it is sure about and refuses ambiguous ones', () => {
    for (const [text, iso] of [
      ['2026-11-08', '2026-11-08'], ['2026/1/5', '2026-01-05'], ['2026-11-08T10:00:00Z', '2026-11-08'], ['2026-11-08 10:30', '2026-11-08'],
      ['8 Nov 2026', '2026-11-08'], ['November 8, 2026', '2026-11-08'], ['Nov. 8th 2026', '2026-11-08'], ['08-Nov-2026', '2026-11-08'],
      ['25/12/2026', '2026-12-25'], ['12/25/2026', '2026-12-25'], ['05/05/2026', '2026-05-05'],
    ]) expect(parseDate(text)).toBe(iso);
    for (const text of ['03/04/2026', '2026-02-30', '31/31/2026', '1/2/26', 'soon', '', '2026-13-01', 'Foo 8 2026']) expect(parseDate(text)).toBeNull();
  });

  it('guesses column targets from header names, once each, and maps custom fields by label or key', () => {
    const fields = [{ key: 'bird', label: 'Favourite bird' }, { key: 'kids', label: 'Kids' }] as never;
    const mapping = detectMapping(
      ['First Name', 'LAST name', 'E-mail', 'Email 2', 'Membership', 'Renewal due', 'Cell Phone', 'Favourite bird', 'kids', 'Notes', 'Postal Code', 'Member since', 'Type'],
      fields
    );
    expect(Object.values(mapping)).toEqual([
      'first_name', 'last_name', 'email', 'ignore', 'membership_level', 'next_pay_due', 'phone', 'field:bird', 'field:kids', 'note', 'address_postal_code', 'member_since', 'person_type',
    ]);
    expect(detectMapping(['Email', 'email'], [])).toEqual({ 0: 'email', 1: 'ignore' });
  });

  it('coerces a cell for each field type and removes the export apostrophe', () => {
    const f = (fieldType: string) => ({ fieldType }) as never;
    expect(coerceFieldText(f('number'), '1,200.5')).toBe(1200.5);
    expect(coerceFieldText(f('number'), 'many')).toBe('many');
    expect(coerceFieldText(f('date'), '8 Nov 2026')).toBe('2026-11-08');
    expect(coerceFieldText(f('checkbox'), 'Yes')).toBe(true);
    expect(coerceFieldText(f('checkbox'), 'N')).toBe(false);
    expect(coerceFieldText(f('multi_select'), 'A; B|C')).toEqual(['A', 'B', 'C']);
    expect(coerceFieldText(f('text'), '  ')).toBeNull();
    expect(unescapeCell("'=SUM(A1)")).toBe('=SUM(A1)');
    expect(unescapeCell("'+1 780")).toBe('+1 780');
    expect(unescapeCell("'tis")).toBe("'tis");
  });
});

describe('(1.0.7 MA-import) preview and commit', () => {
  const CSV = [
    'First Name,Last Name,E-mail,Phone,Membership,Renewal due,Type,Favourite,Member since',
    'Dana,Fox,dana@x.test,780 555 0000,Paid Annual,2027-03-01,,Owl,2019-04-05',
    'Ann,Lee,ann@home.test,,lifetime,,,,',
    'Cara,Moss,,,,,,,',
    'Bad,Email,not-an-email,,Gold,31/31/2026,alien,,',
    'Dup,File,dana@x.test,,,,,,',
    ',,,,,,,,',
    ',Nameless,,,,,,,',
  ].join('\r\n');
  const FIELDS = [def(1, 'favourite', 'text', { label: 'Favourite' })];

  beforeEach(() => {
    tables.person_field_definitions = (log) => FIELDS.filter((d) => eqOf(log, 'id') === undefined || d.id === eqOf(log, 'id'));
    tables.people = [ANN, CARA, GONE];
  });

  it('shows the columns, an auto-detected mapping, row errors and likely duplicates, and writes nothing', async () => {
    const result = await previewImport({ filename: 'members.csv', csv: CSV });
    expect(result).toMatchObject({ success: true });
    const preview = (result as { data: Awaited<ReturnType<typeof previewImport>> extends infer R ? R extends { data: infer D } ? D : never : never }).data;
    expect(preview.columns[2]).toBe('E-mail');
    expect(preview.mapping).toMatchObject({ 0: 'first_name', 2: 'email', 4: 'membership_level', 5: 'next_pay_due', 7: 'field:favourite', 8: 'member_since' });
    expect(preview.totalRows).toBe(6);
    const [dana, ann, cara, bad, dup, nameless] = preview.rows;
    expect(dana).toMatchObject({ row: 1, errors: [], duplicates: [], suggested: 'create' });
    expect(dana.values).toMatchObject({ first_name: 'Dana', email: 'dana@x.test', membership_level: 'Paid Annual', 'field:favourite': 'Owl' });
    expect(ann.duplicates).toEqual([{ id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee', reason: 'Same email and name' }]);
    expect(ann.suggested).toBe('update');
    expect(cara.duplicates[0]).toMatchObject({ id: 2, reason: 'Same name' });
    expect(cara.suggested).toBe('skip');
    expect(bad.errors).toEqual([
      'Type "alien" is not individual, household or organization.', 'Email "not-an-email" is not valid.',
      'Membership level "Gold" does not exist.', expect.stringContaining('Expiry date "31/31/2026"'),
    ]);
    expect(bad.suggested).toBe('skip');
    expect(dup.errors).toEqual([]); // 1.0.7 R-F9: a shared email is a warning
    expect((dup as { warnings?: string[] }).warnings).toEqual(['Same email as row 1 in this file. Check that they are different people.']);
    expect(nameless.errors).toEqual([]); // last name alone is a name
    expect(rpc).not.toHaveBeenCalled();
    expect(ops('people', 'update')).toHaveLength(0);
    expect(ops('people', 'insert')).toHaveLength(0);
  });

  const previewRows = async (csv: string) =>
    ((await previewImport({ filename: 'x.csv', csv })) as { data: { rows: (ImportPreviewRow & { warnings?: string[] })[] } }).data.rows;

  it('(1.0.7 R-F2) does not suggest a person when one matches by email and another by name only', async () => {
    tables.people = [person(1, 'Pat Lee'), person(2, 'Sam Lee', { person_emails: [{ id: 9, email: 'pat@x.test', is_primary: true }] })];
    const [row] = await previewRows('Name,Email\nPat Lee,pat@x.test');
    expect(row.duplicates.map((d) => [d.id, d.reason])).toEqual([[2, 'Same email'], [1, 'Same name']]);
    expect(row.suggested).toBe('skip');
  });

  it('(1.0.7 R-F2) suggests the one person with the same email and name, listed first', async () => {
    tables.people = [person(2, 'Sam Lee', { person_emails: [{ id: 9, email: 'fam@x.test', is_primary: true }] }), person(1, 'Pat Lee', { person_emails: [{ id: 8, email: 'fam@x.test', is_primary: true }] })];
    const [row] = await previewRows('Name,Email\nPat Lee,fam@x.test');
    expect(row.duplicates.map((d) => d.id)).toEqual([1, 2]);
    expect(row.suggested).toBe('update');
  });

  it('(1.0.7 R-F9) re-importing an export with a shared email keeps every row actionable', async () => {
    const shared = (id: number, name: string) => person(id, name, { person_emails: [{ id, email: 'family@x.test', label: null, is_primary: true }] });
    tables.people = [shared(1, 'Pat Lee'), shared(2, 'Sam Lee')];
    const exported = (await exportPeopleCsv('all')) as { data: { csv: string } };
    const rows = await previewRows(exported.data.csv);
    expect(rows.map((r) => r.errors)).toEqual([[], []]);
    expect(rows[1].warnings).toEqual(['Same email as row 1 in this file. Check that they are different people.']);
    expect(rows.map((r) => [r.suggested, r.duplicates[0].id])).toEqual([['update', 1], ['update', 2]]);
  });

  it('uses the mapping it is given, and refuses a mapping to a target that does not exist', async () => {
    const csv = 'Who,Mail\nDana Fox,dana@x.test';
    const mapped = await previewImport({ filename: 'a.csv', csv, mapping: { 0: 'display_name', 1: 'email' } });
    expect((mapped as { data: { rows: { values: unknown }[] } }).data.rows[0].values).toEqual({ display_name: 'Dana Fox', email: 'dana@x.test' });
    expect(await previewImport({ filename: 'a.csv', csv, mapping: { 0: 'shoe_size' } })).toEqual({ success: false, error: 'Column "Who" cannot be mapped to "shoe_size".' });
    expect(await previewImport({ filename: 'a.csv', csv, mapping: { 5: 'email' } })).toEqual({ success: false, error: 'The column mapping is not valid.' });
    expect(await previewImport({ filename: 'a.csv', csv, mapping: { 0: 'field:ghost' } })).toEqual({ success: false, error: 'Column "Who" cannot be mapped to "field:ghost".' });
  });

  it('refuses a missing file name, an empty file, no rows, too many rows, a big file, a bad quote and a non-admin', async () => {
    expect(await previewImport({ filename: ' ', csv: CSV })).toEqual({ success: false, error: 'Give the file name.' });
    expect(await previewImport({ filename: 'a.csv', csv: '  ' })).toEqual({ success: false, error: 'The file is empty.' });
    expect(await previewImport({ filename: 'a.csv', csv: 'name,email' })).toEqual({ success: false, error: 'The file needs a header row and at least one person.' });
    const many = 'name\n' + Array.from({ length: 2001 }, (_, i) => `P${i}`).join('\n');
    expect(await previewImport({ filename: 'a.csv', csv: many })).toEqual({ success: false, error: 'The file has more than 2,000 rows. Split it into smaller files.' });
    expect((await previewImport({ filename: 'a.csv', csv: 'name\n' + 'x'.repeat(2 * 1024 * 1024) })) as { error: string }).toMatchObject({ error: 'The file is larger than 2 MB.' });
    expect((await previewImport({ filename: 'a.csv', csv: 'name\n"open' })) as { error: string }).toMatchObject({ error: expect.stringContaining('never closes') });
    expect((await previewImport({ filename: 'a.csv', csv: 'name\n' + Array.from({ length: 2000 }, (_, i) => `P${i}`).join('\n') })).success).toBe(true);
    signIn('steward');
    expect(await previewImport({ filename: 'a.csv', csv: CSV })).toEqual({ success: false, error: NOT_ADMIN });
  });

  const decide = (...actions: [number, 'create' | 'skip' | 'update', number?][]) =>
    actions.map(([row, action, personId]) => ({ row, action, ...(personId ? { personId } : {}) }));

  async function mappingOf() {
    return ((await previewImport({ filename: 'members.csv', csv: CSV })) as { data: { mapping: Record<number, string> } }).data.mapping;
  }

  it('creates people with the reason "Imported from <file>" and sets profile, phone, level, dates and custom fields', async () => {
    rpc.mockResolvedValue({ data: 50, error: null });
    tables.people = (log) => (eqOf(log, 'id') === 50 ? [{ id: 50, merged_into: null, person_type: 'individual', photo_path: null }] : [ANN, CARA, GONE]);
    tables.person_field_definitions = (log) => FIELDS.filter((d) => eqOf(log, 'id') === undefined || d.id === eqOf(log, 'id'));
    const result = await commitImport({ filename: 'members.csv', csv: CSV, mapping: await mappingOf(), decisions: decide([1, 'create']) });
    expect(result).toEqual({ success: true, data: { created: 1, updated: 0, skipped: 5, failed: [] } });
    expect(rpc).toHaveBeenCalledWith('create_person', {
      p_display_name: 'Dana Fox', p_person_type: 'individual', p_email: 'dana@x.test', p_reason: 'Imported from members.csv', p_actor: ADMIN_ID,
    });
    expect(ops('people', 'update').map((a) => a[0])).toEqual(
      expect.arrayContaining([{ first_name: 'Dana', last_name: 'Fox' }, { membership_type: 'paid_annual', next_pay_due: '2027-03-01', member_since: '2019-04-05' }])
    );
    expect(lastOp('person_phones', 'insert')).toEqual({ person_id: 50, number: '780 555 0000', kind: 'other', is_primary: true });
    expect((lastOp('person_field_values', 'upsert') as { value: unknown }[])[0]).toMatchObject({ person_id: 50, field_id: 1, value: 'Owl' });
  });

  it('updates the person chosen, adds a new email as non-primary, and leaves a lifetime level without a due date', async () => {
    tables.person_emails = [{ email: 'old@x.test' }];
    const csv = 'Name,Email,Membership,Renewal due\nAnn Lee,new@x.test,lifetime,2027-01-01';
    const mapping = ((await previewImport({ filename: 'u.csv', csv })) as { data: { mapping: Record<number, string> } }).data.mapping;
    const result = await commitImport({ filename: 'u.csv', csv, mapping, decisions: decide([1, 'update', 1]) });
    expect(result).toEqual({ success: true, data: { created: 0, updated: 1, skipped: 0, failed: [] } });
    expect(lastOp('person_emails', 'insert')).toEqual({ person_id: 1, email: 'new@x.test', is_primary: false });
    expect(lastOp('people', 'update')).toEqual({ membership_type: 'lifetime' });
    expect(rpc).not.toHaveBeenCalled();
    // an email the person already has is not added twice
    tables.person_emails = [{ email: 'NEW@x.test' }];
    await commitImport({ filename: 'u.csv', csv, mapping, decisions: decide([1, 'update', 1]) });
    expect(ops('person_emails', 'insert')).toHaveLength(1);
  });

  it('reports a row with errors, a refused create, a merged or missing person, and a later step that failed, and keeps going', async () => {
    rpc.mockImplementation(async (_name: string, args: { p_display_name: string }) =>
      args.p_display_name === 'Dana Fox' ? { data: 50, error: null } : { data: null, error: { code: '22023', message: 'Give the new person a name of 1 to 29 characters.' } }
    );
    tables.people = (log) => (eqOf(log, 'id') === 50 ? [{ id: 50, merged_into: null }] : eqOf(log, 'id') === 3 ? [GONE] : eqOf(log, 'id') === 77 ? [] : [ANN, CARA, GONE]);
    failures['person_phones.insert'] = { message: 'down' };
    const result = await commitImport({
      filename: 'members.csv', csv: CSV, mapping: await mappingOf(),
      decisions: decide([1, 'create'], [2, 'update', 3], [3, 'update', 77], [4, 'create'], [5, 'skip'], [6, 'create']),
    });
    expect(result).toEqual({
      success: true,
      data: {
        created: 1, updated: 0, skipped: 1,
        failed: [
          { row: 1, error: `The person was created, but: ${SAVE_FAILED}` },
          { row: 2, error: expect.stringContaining('merged') },
          { row: 3, error: 'Person not found.' },
          { row: 4, error: 'Type "alien" is not individual, household or organization.' },
          { row: 6, error: 'Give the new person a name of 1 to 29 characters.' }, // the database's own refusal is shown as written
        ],
      },
    });
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it('validates the decisions and the arguments before writing anything', async () => {
    const mapping = await mappingOf();
    const base = { filename: 'members.csv', csv: CSV, mapping };
    expect(await commitImport({ ...base, decisions: decide([99, 'create']) })).toEqual({ success: false, error: 'A choice names a row that is not in the file.' });
    expect(await commitImport({ ...base, decisions: decide([1, 'create'], [1, 'skip']) })).toEqual({ success: false, error: 'Row 1 has more than one choice.' });
    expect(await commitImport({ ...base, decisions: [{ row: 1, action: 'delete' as never }] })).toEqual({ success: false, error: 'Row 1: choose create, skip or update.' });
    expect(await commitImport({ ...base, decisions: [{ row: 1, action: 'update' }] })).toEqual({ success: false, error: 'Row 1: choose the person to update.' });
    expect(await commitImport({ ...base, decisions: 'all' as never })).toEqual({ success: false, error: 'Choose what to do with each row.' });
    expect(await commitImport({ ...base, filename: '', decisions: [] })).toEqual({ success: false, error: 'Give the file name.' });
    expect(await commitImport({ ...base, csv: 'a\n"x', decisions: [] })).toMatchObject({ success: false });
    expect(await commitImport({ ...base, mapping: { 0: 'shoe' }, decisions: [] })).toEqual({ success: false, error: 'Column "First Name" cannot be mapped to "shoe".' });
    expect(rpc).not.toHaveBeenCalled();
    signIn('steward');
    expect(await commitImport({ ...base, decisions: [] })).toEqual({ success: false, error: NOT_ADMIN });
  });
});

describe('(1.0.7 MA-roster) members roster with level, groups and fields', () => {
  it('maps the new roster columns and tolerates a database that has not been migrated', async () => {
    signIn('steward');
    const base = { id: 1, member_no: 'SAPAA-000001', display_name: 'Amy', person_type: 'individual', membership_type: 'paid_annual', pronouns: null, biography: null, photo_path: null, emails: null, phones: null };
    rosterAnswers({
      data: [
        { ...base, level_name: 'Paid annual', level_colour: 'forest', groups: [{ name: 'Board', role: 'Chair' }], fields: [{ key: 'bird', label: 'Bird', type: 'text', value: 'Heron' }] },
        { ...base, id: 2, display_name: 'Ben' },
      ],
      error: null,
    });
    const roster = await listRoster();
    expect(roster[0]).toMatchObject({ levelName: 'Paid annual', levelColour: 'forest', groups: [{ name: 'Board', role: 'Chair' }], fields: [{ key: 'bird', value: 'Heron' }] });
    expect(roster[1]).toMatchObject({ levelName: null, levelColour: null, groups: [], fields: [] });
  });
});
