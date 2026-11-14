'use server';

// US 1.0.7 (F016) membership administration: admin-defined levels, custom fields, groups, notes, the dashboard,
// bulk actions, CSV import and export. Writes go through the service role after the caller is checked.
// The tables are in supabase/migrations/20261108000200_membership_admin.sql.
import { fetchAll } from '@/lib/api/v1/server/db';
import {
  IMPORT_MAX_BYTES, IMPORT_MAX_ROWS, IMPORT_TARGETS,
  PAID_WORDS, coerceFieldText, detectMapping, normHeader, parseCsv, parseDate, parsePersonType, unescapeCell, yearOfTarget,
} from '@/lib/membershipCsv';
import type {
  BulkAction, BulkResult, CustomFieldDefinition, CustomFieldDefinitionInput, CustomFieldScalar, CustomFieldType,
  CustomFieldValue, CustomFieldVisibility, GroupKind, ImportDecision, ImportMapping, ImportPreview, ImportPreviewRow,
  ImportResult, LevelColour, LevelRenewalMode, MembershipDashboard, MembershipLevel, MembershipLevelInput, MembershipStatus,
  PersonActionResult, PersonGroup, PersonGroupInput, PersonGroupMembership, PersonNote, PersonProfileInput, PersonType,
} from '@/lib/personTypes';
import {
  type Admin, type MembershipValues, type PersonRow,
  Invalid, MERGED, NOT_ADMIN, NOT_MEMBER, PERSON_TYPES,
  addMonths, adminId, asMember, attempt, calendarYearExpiry, csvCell, edmontonToday, loadDirectory, logMembership, looksLikeEmail,
  membershipOf, normalEmail, normalName, readMembershipValues, refused, renewalModeOf, validDate, validId, validateFieldValue,
  writeProfile, writeTerms, yearEnd,
} from '@/lib/personServer';
import { requireApprovedCaller } from './auth-checks';
import { createServerSupabase } from './supabase/server';

const SLUG = /^[a-z][a-z0-9_]{1,39}$/;
const COLOURS: LevelColour[] = ['forest', 'sage', 'honey', 'clay', 'sky', 'stone'];
const FIELD_TYPES: CustomFieldType[] = ['text', 'long_text', 'number', 'date', 'select', 'multi_select', 'checkbox', 'url', 'email', 'phone'];
const VISIBILITIES: CustomFieldVisibility[] = ['admin', 'member', 'roster'];
const GROUP_KINDS: GroupKind[] = ['committee', 'team', 'interest', 'household', 'other'];
const BULK_MAX = 500;
const STATES: MembershipStatus['state'][] = ['current', 'due_soon', 'overdue', 'lapsed', 'waived', 'lifetime', 'pending', 'none'];
const RENEWAL_MODES: LevelRenewalMode[] = ['calendar_year', 'months', 'never'];
/** 1.0.7 F10: the states the Active members tile and filter count (the UI's OPEN_STATES). */
const OPEN_STATES: MembershipStatus['state'][] = ['current', 'due_soon', 'overdue', 'lifetime', 'waived'];

const fail = (error: string) => ({ success: false as const, error });
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const isText = (value: unknown, min: number, max: number): value is string =>
  typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
const optionalText = (value: unknown, max: number): string | null => {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || value.trim().length > max) throw new Invalid(`Use at most ${max} characters.`);
  return value.trim() || null;
};

/** 1.0.7 F4: level, expiry and waiver with their 'membership' history line, in one database transaction. */
async function writeMembership(admin: Admin, actor: string, id: number, after: MembershipValues, reason: string) {
  const { error } = await admin.rpc('set_person_membership', {
    p_person: id, p_type: after.type, p_next_pay_due: after.next_pay_due, p_waived: after.waived, p_reason: reason, p_actor: actor,
  });
  return error ? refused('setMembership', error) : { success: true as const };
}

/** Throws the database's message; a missing row is the caller's business. */
function must<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

/** An approved signed-in user. Members read levels, so this is not the admin gate. */
async function caller(): Promise<{ isAdmin: boolean } | null> {
  try {
    return { isAdmin: (await requireApprovedCaller(NOT_MEMBER)).isAdmin };
  } catch (error) {
    if (error instanceof Error && error.message === NOT_MEMBER) return null;
    throw error;
  }
}

/** The ids as a clean list, or the message to show. */
function idList(value: unknown, max: number): number[] | string {
  if (!Array.isArray(value) || value.length === 0 || value.length > max || value.some((id) => typeof id !== 'number' || !validId(id))) {
    return `Choose 1 to ${max} people.`;
  }
  return [...new Set(value as number[])];
}

// ---------------------------------------------------------------------------------------------
// Levels
// ---------------------------------------------------------------------------------------------

interface LevelRow {
  code: string; name: string; description: string | null; renewal_months: number | null; renewal_mode: LevelRenewalMode; grace_days: number;
  requires_approval: boolean; active: boolean; shown_in_roster: boolean; colour: LevelColour; sort_order: number;
}
const LEVEL_COLUMNS = 'code, name, description, renewal_months, renewal_mode, grace_days, requires_approval, active, shown_in_roster, colour, sort_order';

const toLevel = (row: LevelRow, memberCount: number): MembershipLevel => ({
  code: row.code,
  name: row.name,
  description: row.description,
  renewalMode: renewalModeOf(row),
  renewalMonths: row.renewal_months,
  graceDays: row.grace_days,
  requiresApproval: row.requires_approval,
  active: row.active,
  shownInRoster: row.shown_in_roster,
  colour: row.colour,
  sortOrder: row.sort_order,
  memberCount,
});

async function readLevels(admin: Admin): Promise<LevelRow[]> {
  return (must(await admin.from('membership_levels').select(LEVEL_COLUMNS).order('sort_order').order('name')) ?? []) as LevelRow[];
}

/** Members and admins read the active levels; only an admin can ask for the inactive ones too. */
export async function listLevels(includeInactive = false): Promise<MembershipLevel[]> {
  const who = await caller();
  if (!who) return [];
  const admin = createServerSupabase();
  const [levels, holders] = await Promise.all([
    readLevels(admin),
    // ponytail: every person's level is read to count; fine for a few thousand people.
    fetchAll<{ membership_type: string }>((from, to) =>
      admin.from('people').select('membership_type').not('membership_type', 'is', null).is('merged_into', null).order('id').range(from, to)
    ),
  ]);
  const counts = new Map<string, number>();
  for (const row of holders) counts.set(row.membership_type, (counts.get(row.membership_type) ?? 0) + 1);
  const all = includeInactive && who.isAdmin;
  return levels.filter((level) => all || level.active).map((level) => toLevel(level, counts.get(level.code) ?? 0));
}

function levelColumns(level: MembershipLevelInput): Record<string, unknown> {
  if (!level || typeof level !== 'object') throw new Invalid('Nothing to save.');
  if (typeof level.code !== 'string' || !SLUG.test(level.code)) {
    throw new Invalid('The code must be 2 to 40 characters: a lowercase letter, then lowercase letters, digits or underscores.');
  }
  if (!isText(level.name, 1, 60)) throw new Invalid('Give the level a name of 1 to 60 characters.');
  const description = optionalText(level.description, 500);
  const mode = level.renewalMode ?? (level.renewalMonths === null ? 'never' : 'months');
  if (!RENEWAL_MODES.includes(mode)) throw new Invalid('Choose calendar year, every N months or never as the renewal.');
  const validMonths = Number.isInteger(level.renewalMonths) && level.renewalMonths! >= 1 && level.renewalMonths! <= 120;
  if (mode === 'months' && !validMonths) throw new Invalid('Renewal must be 1 to 120 months, or empty for a level that never expires.');
  // The months only matter for 'months'; a calendar-year level may keep a valid number for reference.
  const months = mode === 'months' || (mode === 'calendar_year' && validMonths) ? level.renewalMonths : null;
  if (!(Number.isInteger(level.graceDays) && level.graceDays >= 0 && level.graceDays <= 365)) {
    throw new Invalid('Grace days must be a whole number from 0 to 365.');
  }
  for (const flag of ['requiresApproval', 'active', 'shownInRoster'] as const) {
    if (typeof level[flag] !== 'boolean') throw new Invalid('Choose yes or no for approval, active and roster.');
  }
  if (!COLOURS.includes(level.colour)) throw new Invalid(`Choose a colour: ${COLOURS.join(', ')}.`);
  if (level.sortOrder !== undefined && !Number.isInteger(level.sortOrder)) throw new Invalid('The order must be a whole number.');
  return {
    code: level.code, name: level.name.trim(), description, renewal_months: months, renewal_mode: mode, grace_days: level.graceDays,
    requires_approval: level.requiresApproval, active: level.active, shown_in_roster: level.shownInRoster, colour: level.colour,
    ...(level.sortOrder !== undefined ? { sort_order: level.sortOrder } : {}),
  };
}

/** Creates the level, or updates it when the code exists. The code never changes. */
export async function saveLevel(level: MembershipLevelInput): Promise<PersonActionResult<{ code: string }>> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  let columns: Record<string, unknown>;
  try {
    columns = levelColumns(level);
  } catch (error) {
    if (error instanceof Invalid) return fail(error.message);
    throw error;
  }
  return attempt('saveLevel', async () => {
    const admin = createServerSupabase();
    const code = String(columns.code);
    const existing = must(await admin.from('membership_levels').select('code').eq('code', code).maybeSingle());
    if (existing) {
      const { code: _same, ...changes } = columns;
      void _same;
      const { error } = await admin.from('membership_levels').update(changes).eq('code', code);
      if (error) return refused('saveLevel', error);
    } else {
      if (columns.sort_order === undefined) {
        const last = must(await admin.from('membership_levels').select('sort_order').order('sort_order', { ascending: false }).limit(1).maybeSingle());
        columns.sort_order = ((last as { sort_order: number } | null)?.sort_order ?? 0) + 1;
      }
      const { error } = await admin.from('membership_levels').insert(columns);
      if (error?.code === '23505') return fail('A level with that code already exists.');
      if (error) return refused('saveLevel', error);
    }
    return { success: true as const, data: { code } };
  });
}

/** One update per row, not one transaction; a failure part-way leaves the first rows moved. */
async function applyOrder(admin: Admin, table: string, key: string, keys: (string | number)[]): Promise<string | null> {
  const results = await Promise.all(keys.map((value, index) => admin.from(table).update({ sort_order: index + 1 }).eq(key, value)));
  return results.find((r) => r.error)?.error?.message ?? null;
}

/** The levels in this order, first to last. Levels not listed keep their place after these. */
export async function reorderLevels(codes: string[]): Promise<PersonActionResult> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  if (!Array.isArray(codes) || codes.length === 0 || codes.length > 200 || codes.some((c) => typeof c !== 'string') || new Set(codes).size !== codes.length) {
    return fail('Give each level once.');
  }
  return attempt('reorderLevels', async () => {
    const admin = createServerSupabase();
    const known = new Set((await readLevels(admin)).map((level) => level.code));
    if (codes.some((code) => !known.has(code))) return fail('Level not found.');
    const message = await applyOrder(admin, 'membership_levels', 'code', codes);
    if (message) return refused('reorderLevels', new Error(message));
    return { success: true as const };
  });
}

/** Removes a level nobody has. A level in use is made inactive instead. */
export async function deleteLevel(code: string): Promise<PersonActionResult> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  if (typeof code !== 'string' || !SLUG.test(code)) return fail('Level not found.');
  return attempt('deleteLevel', async () => {
    const admin = createServerSupabase();
    if (!must(await admin.from('membership_levels').select('code').eq('code', code).maybeSingle())) return fail('Level not found.');
    const { count, error: countError } = await admin.from('people').select('id', { count: 'exact', head: true }).eq('membership_type', code);
    if (countError) throw new Error(countError.message);
    const inUse = (n: number) => fail(`${plural(n, 'person has', 'people have')} this level. Make it inactive instead.`);
    if (count) return inUse(count);
    const { error } = await admin.from('membership_levels').delete().eq('code', code);
    // 23503: someone was given the level between the count and the delete.
    if (error?.code === '23503') return inUse(1);
    if (error) return refused('deleteLevel', error);
    return { success: true as const };
  });
}

interface RenewRow {
  merged_into: number | null; membership_type: string | null; next_pay_due: string | null; next_pay_waived: boolean;
  membership_levels: { renewal_months: number | null; renewal_mode: LevelRenewalMode | null; grace_days: number } | null;
}

/**
 * 1.0.7 FA-4. calendar_year: a current or in-grace expiry moves to Dec 31 of the next year after it; a new or lapsed
 * membership ends Dec 31 of this year (next year from July 1, Edmonton time). months: the later of today and the
 * current expiry plus the level's months. never: refused. The change is logged as a 'membership' entry.
 */
async function renewPerson(admin: Admin, id: number, actor: string): Promise<PersonActionResult<{ nextPayDue: string }>> {
  const row = must(
    await admin
      .from('people')
      .select('id, merged_into, membership_type, next_pay_due, next_pay_waived, membership_levels(renewal_months, renewal_mode, grace_days)')
      .eq('id', id)
      .maybeSingle()
  ) as RenewRow | null;
  if (!row) return fail('Person not found.');
  if (row.merged_into !== null) return fail(MERGED);
  if (!row.membership_type) return fail('This person has no membership level.');
  if (row.next_pay_waived) return fail('The membership is waived, so there is nothing to renew.');
  const level = row.membership_levels;
  const mode = level ? renewalModeOf(level) : 'never';
  if (!level || mode === 'never') return fail('This level never expires, so there is nothing to renew.');
  const today = edmontonToday();
  let nextPayDue: string;
  if (mode === 'calendar_year') nextPayDue = calendarYearExpiry(row.next_pay_due, level.grace_days, today);
  else nextPayDue = addMonths(row.next_pay_due && row.next_pay_due > today ? row.next_pay_due : today, level.renewal_months ?? 12);
  const saved = await writeMembership(admin, actor, id, { type: row.membership_type, next_pay_due: nextPayDue, waived: false }, 'Renewed');
  if (!saved.success) return saved;
  return { success: true, data: { nextPayDue } };
}

export async function renewMembership(personId: number): Promise<PersonActionResult<{ nextPayDue: string }>> {
  const actor = await adminId();
  if (!actor) return fail(NOT_ADMIN);
  if (!validId(personId)) return fail('Person not found.');
  return attempt('renewMembership', () => renewPerson(createServerSupabase(), personId, actor));
}

// ---------------------------------------------------------------------------------------------
// Custom fields
// ---------------------------------------------------------------------------------------------

interface DefRow {
  id: number; key: string; label: string; help_text: string | null; field_type: CustomFieldType; options: string[] | null;
  required: boolean; visibility: CustomFieldVisibility; member_editable: boolean; allow_other: boolean | null;
  applies_to: PersonType[] | null; sort_order: number; archived: boolean;
}
const DEF_COLUMNS = 'id, key, label, help_text, field_type, options, required, visibility, member_editable, allow_other, applies_to, sort_order, archived';

const toDef = (row: DefRow): CustomFieldDefinition => ({
  id: row.id,
  key: row.key,
  label: row.label,
  helpText: row.help_text,
  fieldType: row.field_type,
  options: row.options ?? [],
  required: row.required,
  visibility: row.visibility,
  memberEditable: row.member_editable,
  allowOther: row.allow_other === true,
  appliesTo: row.applies_to,
  sortOrder: row.sort_order,
  archived: row.archived,
});

async function readDefs(admin: Admin, includeArchived: boolean): Promise<CustomFieldDefinition[]> {
  const query = admin.from('person_field_definitions').select(DEF_COLUMNS);
  const rows = must(await (includeArchived ? query : query.eq('archived', false)).order('sort_order').order('id')) ?? [];
  return (rows as DefRow[]).map(toDef);
}

export async function listFieldDefinitions(includeArchived = false): Promise<CustomFieldDefinition[]> {
  if (!(await adminId())) return [];
  return readDefs(createServerSupabase(), includeArchived);
}

function defColumns(def: CustomFieldDefinitionInput): Record<string, unknown> {
  if (!def || typeof def !== 'object') throw new Invalid('Nothing to save.');
  if (typeof def.key !== 'string' || !SLUG.test(def.key)) {
    throw new Invalid('The key must be 2 to 40 characters: a lowercase letter, then lowercase letters, digits or underscores.');
  }
  if (!isText(def.label, 1, 80)) throw new Invalid('Give the field a label of 1 to 80 characters.');
  if (!FIELD_TYPES.includes(def.fieldType)) throw new Invalid('Choose a field type from the list.');
  if (!VISIBILITIES.includes(def.visibility)) throw new Invalid('Choose who can see the field: admin, member or roster.');
  if (typeof def.required !== 'boolean' || typeof def.memberEditable !== 'boolean') throw new Invalid('Choose yes or no for required and member editable.');
  if (def.memberEditable && def.visibility === 'admin') throw new Invalid('A field that only admins see cannot be edited by members.');
  if (def.allowOther !== undefined && typeof def.allowOther !== 'boolean') throw new Invalid('Choose yes or no for allowing "Other".');
  if (def.allowOther === true && def.fieldType !== 'select' && def.fieldType !== 'multi_select') {
    throw new Invalid('Only a choice field (one choice or several) can allow "Other".');
  }
  let options: string[] = [];
  if (def.fieldType === 'select' || def.fieldType === 'multi_select') {
    const given = Array.isArray(def.options) ? def.options : [];
    options = given.map((o) => (typeof o === 'string' ? o.trim() : ''));
    if (options.length < 1 || options.length > 50 || options.some((o) => o.length < 1 || o.length > 80) || new Set(options).size !== options.length) {
      throw new Invalid('Give 1 to 50 different options of 1 to 80 characters each.');
    }
  }
  let appliesTo: PersonType[] | null = null;
  if (def.appliesTo != null && def.appliesTo.length > 0) {
    if (!Array.isArray(def.appliesTo) || def.appliesTo.some((t) => !PERSON_TYPES.includes(t))) throw new Invalid('Choose person types from the list.');
    appliesTo = [...new Set(def.appliesTo)];
  }
  return {
    key: def.key, label: def.label.trim(), help_text: optionalText(def.helpText, 300), field_type: def.fieldType, options,
    required: def.required, visibility: def.visibility, member_editable: def.memberEditable,
    allow_other: def.allowOther === true, applies_to: appliesTo,
  };
}

/** Creates a field, or updates it when `id` is given. A field that has values keeps its type. */
export async function saveFieldDefinition(def: CustomFieldDefinitionInput): Promise<PersonActionResult<{ id: number }>> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  let columns: Record<string, unknown>;
  try {
    columns = defColumns(def);
  } catch (error) {
    if (error instanceof Invalid) return fail(error.message);
    throw error;
  }
  if (def.id !== undefined && !validId(def.id)) return fail('Field not found.');
  const duplicate = fail('Another field already uses that key.');
  return attempt('saveFieldDefinition', async () => {
    const admin = createServerSupabase();
    if (def.id === undefined) {
      const last = must(await admin.from('person_field_definitions').select('sort_order').order('sort_order', { ascending: false }).limit(1).maybeSingle());
      const { data, error } = await admin
        .from('person_field_definitions')
        .insert({ ...columns, sort_order: ((last as { sort_order: number } | null)?.sort_order ?? 0) + 1 })
        .select('id')
        .single();
      if (error?.code === '23505') return duplicate;
      if (error) return refused('saveFieldDefinition', error);
      return { success: true as const, data: { id: Number((data as { id: number }).id) } };
    }
    const existing = must(await admin.from('person_field_definitions').select('id, field_type').eq('id', def.id).maybeSingle()) as { field_type: CustomFieldType } | null;
    if (!existing) return fail('Field not found.');
    if (existing.field_type !== def.fieldType) {
      const { count, error: countError } = await admin.from('person_field_values').select('person_id', { count: 'exact', head: true }).eq('field_id', def.id);
      if (countError) throw new Error(countError.message);
      if (count) return fail(`${plural(count, 'person has', 'people have')} a value in this field, so its type cannot change. Archive it and add a new field.`);
    }
    const { error } = await admin.from('person_field_definitions').update(columns).eq('id', def.id);
    if (error?.code === '23505') return duplicate;
    if (error) return refused('saveFieldDefinition', error);
    return { success: true as const, data: { id: def.id } };
  });
}

export async function reorderFieldDefinitions(ids: number[]): Promise<PersonActionResult> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500 || ids.some((id) => typeof id !== 'number' || !validId(id)) || new Set(ids).size !== ids.length) {
    return fail('Give each field once.');
  }
  return attempt('reorderFieldDefinitions', async () => {
    const admin = createServerSupabase();
    const known = new Set((await readDefs(admin, true)).map((d) => d.id));
    if (ids.some((id) => !known.has(id))) return fail('Field not found.');
    const message = await applyOrder(admin, 'person_field_definitions', 'id', ids);
    if (message) return refused('reorderFieldDefinitions', new Error(message));
    return { success: true as const };
  });
}

/** An archived field keeps its values but is hidden everywhere. */
export async function archiveFieldDefinition(id: number, archived: boolean): Promise<PersonActionResult> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  if (!validId(id) || typeof archived !== 'boolean') return fail('Field not found.');
  return attempt('archiveFieldDefinition', async () => {
    const admin = createServerSupabase();
    if (!must(await admin.from('person_field_definitions').select('id').eq('id', id).maybeSingle())) return fail('Field not found.');
    const { error } = await admin.from('person_field_definitions').update({ archived }).eq('id', id);
    if (error) return refused('archiveFieldDefinition', error);
    return { success: true as const };
  });
}

/** The fields of one person that apply to their type, with their values (null when empty). */
async function readFieldValues(admin: Admin, personId: number, visibilities: CustomFieldVisibility[]): Promise<CustomFieldValue[]> {
  const person = must(await admin.from('people').select('person_type').eq('id', personId).maybeSingle()) as { person_type: PersonType | null } | null;
  if (!person) return [];
  const type = person.person_type ?? 'individual';
  const defs = (await readDefs(admin, false)).filter(
    (d) => visibilities.includes(d.visibility) && (d.appliesTo === null || d.appliesTo.includes(type))
  );
  if (defs.length === 0) return [];
  const rows = (must(await admin.from('person_field_values').select('field_id, value, updated_at').eq('person_id', personId)) ?? []) as {
    field_id: number; value: CustomFieldScalar; updated_at: string | null;
  }[];
  const byField = new Map(rows.map((r) => [r.field_id, r]));
  return defs.map((field) => ({ field, value: byField.get(field.id)?.value ?? null, updatedAt: byField.get(field.id)?.updated_at ?? null }));
}

export async function getPersonFieldValues(personId: number): Promise<CustomFieldValue[]> {
  if (!(await adminId()) || !validId(personId)) return [];
  return readFieldValues(createServerSupabase(), personId, VISIBILITIES);
}

/**
 * Validates every value first and writes only when all are fine. A null value clears the field.
 * A member (`memberOnly`) may change only fields that are member editable and visible to members.
 */
async function writeFieldValues(
  admin: Admin,
  personId: number,
  values: { fieldId: number; value: CustomFieldScalar }[],
  who: { userId: string; memberOnly: boolean }
): Promise<PersonActionResult> {
  if (!Array.isArray(values) || values.length > 200) return fail('Nothing to change.');
  const person = must(await admin.from('people').select('person_type, merged_into').eq('id', personId).maybeSingle()) as
    | { person_type: PersonType | null; merged_into: number | null }
    | null;
  if (!person) return fail('Person not found.');
  if (person.merged_into !== null) return fail(MERGED);
  const type = person.person_type ?? 'individual';
  const defs = new Map((await readDefs(admin, false)).map((d) => [d.id, d]));
  const clean = new Map<number, CustomFieldScalar>();
  try {
    for (const entry of values) {
      const def = typeof entry?.fieldId === 'number' ? defs.get(entry.fieldId) : undefined;
      if (!def) throw new Invalid('Field not found.');
      if (who.memberOnly && (!def.memberEditable || def.visibility === 'admin')) throw new Invalid(`You cannot change "${def.label}".`);
      if (def.appliesTo && !def.appliesTo.includes(type)) throw new Invalid(`${def.label}: does not apply to this type of person.`);
      const value = validateFieldValue(def, entry.value);
      if (value === null && def.required) throw new Invalid(`${def.label}: is required.`);
      clean.set(def.id, value);
    }
  } catch (error) {
    if (error instanceof Invalid) return fail(error.message);
    throw error;
  }
  const set = [...clean].filter(([, value]) => value !== null);
  const clear = [...clean].filter(([, value]) => value === null).map(([id]) => id);
  if (set.length) {
    const now = new Date().toISOString();
    const { error } = await admin.from('person_field_values').upsert(
      set.map(([fieldId, value]) => ({ person_id: personId, field_id: fieldId, value, updated_at: now, updated_by: who.userId })),
      { onConflict: 'person_id,field_id' }
    );
    if (error) return refused('setPersonFieldValues', error);
  }
  if (clear.length) {
    const { error } = await admin.from('person_field_values').delete().eq('person_id', personId).in('field_id', clear);
    if (error) return refused('setPersonFieldValues', error);
  }
  return { success: true };
}

export async function setPersonFieldValues(
  personId: number,
  values: { fieldId: number; value: CustomFieldScalar }[]
): Promise<PersonActionResult> {
  const actor = await adminId();
  if (!actor) return fail(NOT_ADMIN);
  if (!validId(personId)) return fail('Person not found.');
  return attempt('setPersonFieldValues', () => writeFieldValues(createServerSupabase(), personId, values, { userId: actor, memberOnly: false }));
}

// ---------------------------------------------------------------------------------------------
// Groups
// ---------------------------------------------------------------------------------------------

interface GroupRow {
  id: number; name: string; description: string | null; kind: GroupKind; visible_to_members: boolean; archived: boolean;
}

export async function listGroups(includeArchived = false): Promise<PersonGroup[]> {
  if (!(await adminId())) return [];
  const admin = createServerSupabase();
  const query = admin.from('person_groups').select('id, name, description, kind, visible_to_members, archived');
  const [groups, members] = await Promise.all([
    query.order('name').then((r) => (must(r) ?? []) as GroupRow[]),
    fetchAll<{ group_id: number }>((from, to) => admin.from('person_group_members').select('group_id').order('group_id').range(from, to)),
  ]);
  const counts = new Map<number, number>();
  for (const row of members) counts.set(row.group_id, (counts.get(row.group_id) ?? 0) + 1);
  return groups
    .filter((g) => includeArchived || !g.archived)
    .map((g) => ({
      id: g.id, name: g.name, description: g.description, kind: g.kind, visibleToMembers: g.visible_to_members,
      archived: g.archived, memberCount: counts.get(g.id) ?? 0,
    }));
}

export async function saveGroup(group: PersonGroupInput): Promise<PersonActionResult<{ id: number }>> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  let columns: Record<string, unknown>;
  try {
    if (!group || typeof group !== 'object') throw new Invalid('Nothing to save.');
    if (!isText(group.name, 1, 80)) throw new Invalid('Give the group a name of 1 to 80 characters.');
    if (!GROUP_KINDS.includes(group.kind)) throw new Invalid('Choose a group kind from the list.');
    if (typeof group.visibleToMembers !== 'boolean') throw new Invalid('Choose whether members can see the group.');
    columns = { name: group.name.trim(), description: optionalText(group.description, 500), kind: group.kind, visible_to_members: group.visibleToMembers };
  } catch (error) {
    if (error instanceof Invalid) return fail(error.message);
    throw error;
  }
  if (group.id !== undefined && !validId(group.id)) return fail('Group not found.');
  const taken = fail('A group with that name already exists.');
  return attempt('saveGroup', async () => {
    const admin = createServerSupabase();
    if (group.id === undefined) {
      const { data, error } = await admin.from('person_groups').insert(columns).select('id').single();
      if (error?.code === '23505') return taken;
      if (error) return refused('saveGroup', error);
      return { success: true as const, data: { id: Number((data as { id: number }).id) } };
    }
    if (!must(await admin.from('person_groups').select('id').eq('id', group.id).maybeSingle())) return fail('Group not found.');
    const { error } = await admin.from('person_groups').update(columns).eq('id', group.id);
    if (error?.code === '23505') return taken;
    if (error) return refused('saveGroup', error);
    return { success: true as const, data: { id: group.id } };
  });
}

export async function archiveGroup(id: number, archived: boolean): Promise<PersonActionResult> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  if (!validId(id) || typeof archived !== 'boolean') return fail('Group not found.');
  return attempt('archiveGroup', async () => {
    const admin = createServerSupabase();
    if (!must(await admin.from('person_groups').select('id').eq('id', id).maybeSingle())) return fail('Group not found.');
    const { error } = await admin.from('person_groups').update({ archived }).eq('id', id);
    if (error) return refused('archiveGroup', error);
    return { success: true as const };
  });
}

/** The group must exist and, for a new member, must not be archived. */
async function openGroup(admin: Admin, id: number, forAdding: boolean): Promise<string | null> {
  const group = must(await admin.from('person_groups').select('id, archived').eq('id', id).maybeSingle()) as { archived: boolean } | null;
  if (!group) return 'Group not found.';
  return forAdding && group.archived ? 'This group is archived. Restore it before adding people.' : null;
}

const groupRole = (role: unknown): string | null => {
  try {
    return optionalText(role, 60);
  } catch {
    throw new Invalid('Give a role of at most 60 characters.');
  }
};

export async function setGroupMembership(
  groupId: number,
  personId: number,
  member: boolean,
  role?: string | null
): Promise<PersonActionResult> {
  const actor = await adminId();
  if (!actor) return fail(NOT_ADMIN);
  if (!validId(groupId)) return fail('Group not found.');
  if (!validId(personId)) return fail('Person not found.');
  if (typeof member !== 'boolean') return fail('Choose whether the person is a member.');
  let cleanRole: string | null;
  try {
    cleanRole = groupRole(role);
  } catch (error) {
    if (error instanceof Invalid) return fail(error.message);
    throw error;
  }
  return attempt('setGroupMembership', async () => {
    const admin = createServerSupabase();
    const problem = await openGroup(admin, groupId, member);
    if (problem) return fail(problem);
    if (member) {
      const person = must(await admin.from('people').select('id, merged_into').eq('id', personId).maybeSingle()) as { merged_into: number | null } | null;
      if (!person) return fail('Person not found.');
      if (person.merged_into !== null) return fail(MERGED);
      const { error } = await admin
        .from('person_group_members')
        .upsert({ group_id: groupId, person_id: personId, role: cleanRole, added_by: actor }, { onConflict: 'group_id,person_id' });
      if (error) return refused('setGroupMembership', error);
    } else {
      const { error } = await admin.from('person_group_members').delete().eq('group_id', groupId).eq('person_id', personId);
      if (error) return refused('setGroupMembership', error);
    }
    return { success: true as const };
  });
}

export async function listGroupMembers(
  groupId: number
): Promise<{ personId: number; memberNo: string; displayName: string; role: string | null; joinedAt: string }[]> {
  if (!(await adminId()) || !validId(groupId)) return [];
  const rows = (must(
    await createServerSupabase()
      .from('person_group_members')
      .select('person_id, role, joined_at, people(member_no, display_name)')
      .eq('group_id', groupId)
  ) ?? []) as unknown as { person_id: number; role: string | null; joined_at: string; people: { member_no: string; display_name: string } | null }[];
  return rows
    .map((r) => ({
      personId: r.person_id, memberNo: r.people?.member_no ?? '', displayName: r.people?.display_name ?? 'Unknown person',
      role: r.role, joinedAt: r.joined_at,
    }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName) || a.personId - b.personId);
}

type MembershipRow = {
  group_id: number; role: string | null; joined_at: string;
  person_groups: { name: string; kind: GroupKind; archived: boolean; visible_to_members: boolean } | null;
};

async function readGroupsOf(admin: Admin, personId: number, onlyVisible: boolean): Promise<PersonGroupMembership[]> {
  const rows = (must(
    await admin
      .from('person_group_members')
      .select('group_id, role, joined_at, person_groups(name, kind, archived, visible_to_members)')
      .eq('person_id', personId)
  ) ?? []) as unknown as MembershipRow[];
  return rows
    .filter((r) => r.person_groups && !r.person_groups.archived && (!onlyVisible || r.person_groups.visible_to_members))
    .map((r) => ({ groupId: r.group_id, name: r.person_groups!.name, kind: r.person_groups!.kind, role: r.role, joinedAt: r.joined_at }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getPersonGroups(personId: number): Promise<PersonGroupMembership[]> {
  if (!(await adminId()) || !validId(personId)) return [];
  return readGroupsOf(createServerSupabase(), personId, false);
}

// ---------------------------------------------------------------------------------------------
// Notes (admins only)
// ---------------------------------------------------------------------------------------------

const NOTE_ERROR = 'Write a note of 1 to 2000 characters.';

export async function listNotes(personId: number): Promise<PersonNote[]> {
  if (!(await adminId()) || !validId(personId)) return [];
  const admin = createServerSupabase();
  const rows = (must(
    await admin
      .from('person_notes')
      .select('id, body, pinned, created_by, created_at, updated_at')
      .eq('person_id', personId)
      .order('pinned', { ascending: false })
      .order('created_at', { ascending: false })
  ) ?? []) as { id: number; body: string; pinned: boolean; created_by: string | null; created_at: string; updated_at: string }[];
  const emails = new Map<string, string | null>();
  await Promise.all(
    [...new Set(rows.map((r) => r.created_by).filter((id): id is string => !!id))].map(async (id) => {
      const { data } = await admin.auth.admin.getUserById(id);
      emails.set(id, data?.user?.email ?? null);
    })
  );
  return rows.map((r) => ({
    id: r.id, body: r.body, pinned: r.pinned, createdByEmail: (r.created_by && emails.get(r.created_by)) || null,
    createdAt: r.created_at, updatedAt: r.updated_at,
  }));
}

export async function addNote(personId: number, body: string): Promise<PersonActionResult<{ id: number }>> {
  const actor = await adminId();
  if (!actor) return fail(NOT_ADMIN);
  if (!validId(personId)) return fail('Person not found.');
  if (!isText(body, 1, 2000)) return fail(NOTE_ERROR);
  return attempt('addNote', async () => {
    const admin = createServerSupabase();
    if (!must(await admin.from('people').select('id').eq('id', personId).maybeSingle())) return fail('Person not found.');
    const { data, error } = await admin.from('person_notes').insert({ person_id: personId, body: body.trim(), created_by: actor }).select('id').single();
    if (error) return refused('addNote', error);
    return { success: true as const, data: { id: Number((data as { id: number }).id) } };
  });
}

export async function updateNote(id: number, patch: { body?: string; pinned?: boolean }): Promise<PersonActionResult> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  if (!validId(id)) return fail('Note not found.');
  const changes: Record<string, unknown> = {};
  if (patch?.body !== undefined) {
    if (!isText(patch.body, 1, 2000)) return fail(NOTE_ERROR);
    changes.body = patch.body.trim();
  }
  if (patch?.pinned !== undefined) {
    if (typeof patch.pinned !== 'boolean') return fail('Choose whether to pin the note.');
    changes.pinned = patch.pinned;
  }
  if (Object.keys(changes).length === 0) return fail('Nothing to change.');
  return attempt('updateNote', async () => {
    const admin = createServerSupabase();
    if (!must(await admin.from('person_notes').select('id').eq('id', id).maybeSingle())) return fail('Note not found.');
    const { error } = await admin.from('person_notes').update({ ...changes, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return refused('updateNote', error);
    return { success: true as const };
  });
}

export async function deleteNote(id: number): Promise<PersonActionResult> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  if (!validId(id)) return fail('Note not found.');
  return attempt('deleteNote', async () => {
    const admin = createServerSupabase();
    if (!must(await admin.from('person_notes').select('id').eq('id', id).maybeSingle())) return fail('Note not found.');
    const { error } = await admin.from('person_notes').delete().eq('id', id);
    if (error) return refused('deleteNote', error);
    return { success: true as const };
  });
}

// ---------------------------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------------------------

type DashRow = MembershipRowFields & {
  id: number; member_no: string; display_name: string; created_at: string;
  person_logins: { auth_user_id: string }[]; person_terms_acceptances: { year: number }[];
};
type MembershipRowFields = Pick<PersonRow, 'membership_type' | 'next_pay_due' | 'next_pay_waived' | 'membership_levels' | 'member_since' | 'level_changed_at' | 'membership_approved_at'>;

type Listed = MembershipDashboard['dueSoon'][number];
type Plain = Omit<Listed, 'email' | 'memberSince' | 'levelChangedAt'> & { memberSince?: string | null; levelChangedAt?: string | null };

/** The primary email of each listed person, for the "copy emails" follow-up. */
async function addEmails(admin: Admin, lists: Plain[][]): Promise<Map<number, string>> {
  const ids = [...new Set(lists.flat().map((p) => p.id))];
  const emails = new Map<number, string>();
  for (let i = 0; i < ids.length; i += 200) {
    const rows = (must(await admin.from('person_emails').select('person_id, email').eq('is_primary', true).in('person_id', ids.slice(i, i + 200))) ?? []) as {
      person_id: number; email: string;
    }[];
    for (const row of rows) emails.set(row.person_id, row.email);
  }
  return emails;
}

/**
 * Uses the database's membership_dashboard() when it answers, and otherwise reads the plain tables, so the
 * numbers are the same either way. The lists carry the primary email of each person.
 */
export async function getMembershipDashboard(): Promise<MembershipDashboard | null> {
  if (!(await adminId())) return null;
  const admin = createServerSupabase();
  type Summary = Omit<MembershipDashboard, 'dueSoon' | 'lapsed' | 'pendingList'> & { dueSoon: Plain[]; lapsed: Plain[]; pendingList?: Plain[] };
  let summary: Summary;
  const { data, error } = await admin.rpc('membership_dashboard');
  if (!error && data && typeof data === 'object') summary = data as Summary;
  else summary = await dashboardFromTables(admin);
  const pending = summary.pendingList ?? [];
  const emails = await addEmails(admin, [summary.dueSoon, summary.lapsed, pending]);
  const withEmail = (p: Plain): Listed => ({ ...p, memberSince: p.memberSince ?? null, levelChangedAt: p.levelChangedAt ?? null, email: emails.get(p.id) ?? null });
  // A database from before 1.0.7 FA-5 has no pending count; show zero rather than nothing.
  const byState = { ...summary.byState, pending: summary.byState.pending ?? 0 };
  return { ...summary, byState, dueSoon: summary.dueSoon.map(withEmail), lapsed: summary.lapsed.map(withEmail), pendingList: pending.map(withEmail) };
}

async function dashboardFromTables(admin: Admin) {
  const [levels, people, groups, members] = await Promise.all([
    readLevels(admin),
    fetchAll<DashRow>((from, to) =>
      admin
        .from('people')
        .select(
          'id, member_no, display_name, created_at, membership_type, next_pay_due, next_pay_waived, member_since, level_changed_at, membership_approved_at, ' +
            'membership_levels(name, colour, renewal_months, renewal_mode, grace_days, requires_approval), person_logins(auth_user_id), person_terms_acceptances(year)'
        )
        .is('merged_into', null)
        .order('id')
        .range(from, to)
    ),
    admin.from('person_groups').select('id, name').eq('archived', false).order('name').then((r) => (must(r) ?? []) as { id: number; name: string }[]),
    fetchAll<{ group_id: number }>((from, to) => admin.from('person_group_members').select('group_id').order('group_id').range(from, to)),
  ]);
  const today = edmontonToday();
  const year = today.slice(0, 4);
  const month = today.slice(0, 7);
  const byState = Object.fromEntries(STATES.map((s) => [s, 0])) as MembershipDashboard['byState'];
  const perLevel = new Map<string, number>();
  const dashboard = {
    totalActive: 0, byLevel: [], byState, newThisMonth: 0, newThisYear: 0, dueSoon: [] as Plain[], lapsed: [] as Plain[],
    pendingList: [] as Plain[], termsNotAcceptedThisYear: 0, noLogin: 0, groups: [],
  } as unknown as Omit<MembershipDashboard, 'dueSoon' | 'lapsed' | 'pendingList'> & { dueSoon: Plain[]; lapsed: Plain[]; pendingList: Plain[] };
  for (const row of people) {
    const status = membershipOf(row);
    byState[status.state]++;
    if (OPEN_STATES.includes(status.state)) dashboard.totalActive++;
    if (row.membership_type) perLevel.set(row.membership_type, (perLevel.get(row.membership_type) ?? 0) + 1);
    const created = edmontonToday(new Date(row.created_at));
    if (created.startsWith(year)) dashboard.newThisYear++;
    if (created.startsWith(month)) dashboard.newThisMonth++;
    const listed = { id: row.id, memberNo: row.member_no, displayName: row.display_name, nextPayDue: status.nextPayDue ?? '', memberSince: status.memberSince ?? null, levelChangedAt: status.levelChangedAt ?? null };
    if (status.state === 'due_soon') dashboard.dueSoon.push(listed);
    if (status.state === 'lapsed') dashboard.lapsed.push(listed);
    if (status.state === 'pending') dashboard.pendingList.push(listed);
    if (row.membership_type && !row.person_terms_acceptances.some((t) => String(t.year) === year)) dashboard.termsNotAcceptedThisYear++;
    if (row.person_logins.length === 0) dashboard.noLogin++;
  }
  const byDue = (a: { nextPayDue: string; displayName: string }, b: { nextPayDue: string; displayName: string }) =>
    a.nextPayDue.localeCompare(b.nextPayDue) || a.displayName.localeCompare(b.displayName);
  dashboard.dueSoon.sort(byDue);
  dashboard.lapsed.sort(byDue);
  dashboard.pendingList.sort(byDue);
  dashboard.byLevel = levels
    .filter((l) => l.active || perLevel.has(l.code))
    .map((l) => ({ code: l.code, name: l.name, colour: l.colour, count: perLevel.get(l.code) ?? 0 }));
  const inGroup = new Map<number, number>();
  for (const m of members) inGroup.set(m.group_id, (inGroup.get(m.group_id) ?? 0) + 1);
  dashboard.groups = groups.map((g) => ({ id: g.id, name: g.name, count: inGroup.get(g.id) ?? 0 }));
  return dashboard;
}

// ---------------------------------------------------------------------------------------------
// Bulk actions
// ---------------------------------------------------------------------------------------------

/** Splits the ids into people that can be changed and a failure for each that cannot. */
async function openPeople(admin: Admin, ids: number[]): Promise<{ ok: number[]; failed: BulkResult['failed'] }> {
  const found = new Map<number, number | null>();
  for (let i = 0; i < ids.length; i += 200) {
    const rows = (must(await admin.from('people').select('id, merged_into').in('id', ids.slice(i, i + 200))) ?? []) as { id: number; merged_into: number | null }[];
    for (const row of rows) found.set(row.id, row.merged_into);
  }
  const ok: number[] = [];
  const failed: BulkResult['failed'] = [];
  for (const personId of ids) {
    if (!found.has(personId)) failed.push({ personId, error: 'Person not found.' });
    else if (found.get(personId) !== null) failed.push({ personId, error: MERGED });
    else ok.push(personId);
  }
  return { ok, failed };
}

/** Each person is checked and reported on their own; one failure never stops the others. */
export async function bulkAction(action: BulkAction): Promise<PersonActionResult<BulkResult>> {
  const actor = await adminId();
  if (!actor) return fail(NOT_ADMIN);
  const ids = idList(action?.personIds, BULK_MAX);
  if (typeof ids === 'string') return fail(ids);
  return attempt('bulkAction', async () => {
    const admin = createServerSupabase();
    const { ok, failed } = await openPeople(admin, ids);
    const each = async (run: (id: number) => Promise<{ success: true } | { success: false; error: string }>) => {
      let done = 0;
      for (const id of ok) {
        // 1.0.7 AT29: a database error for one person is that person's failure; the others still run.
        const result = await attempt('bulkAction', () => run(id));
        if (result.success) done++;
        else failed.push({ personId: id, error: result.error });
      }
      return done;
    };
    const batch = async (error: { message: string; code?: string } | null): Promise<number> => {
      if (!error) return ok.length;
      const message = refused('bulkAction', error).error;
      for (const id of ok) failed.push({ personId: id, error: message });
      return 0;
    };
    let done = 0;
    switch (action.kind) {
      case 'set_level': {
        const { level, nextPayDue } = action;
        if (level !== null && typeof level !== 'string') return fail('Choose a membership level.');
        if (nextPayDue != null && (typeof nextPayDue !== 'string' || !validDate(nextPayDue))) return fail('Give the expiry date as year-month-day.');
        const row = level === null ? null : (await readLevels(admin)).find((l) => l.code === level);
        if (level !== null && !row) return fail('Choose a membership level from the list.');
        if (row && !row.active) return fail('That level is inactive. Make it active first.');
        // No level clears the expiry and the waiver; a level that never expires has no expiry; an absent expiry keeps the date.
        const after = (old: MembershipValues): MembershipValues =>
          level === null ? { type: null, next_pay_due: null, waived: false }
          : renewalModeOf(row!) === 'never' ? { type: level, next_pay_due: null, waived: old.waived }
          : { type: level, next_pay_due: nextPayDue !== undefined ? nextPayDue : old.next_pay_due, waived: old.waived };
        const before = ok.length ? await readMembershipValues(admin, ok) : new Map<number, MembershipValues>();
        // 1.0.7 F4: one transaction per person, so each change has its history line.
        done = await each(async (id) => {
          const old = before.get(id);
          return old ? writeMembership(admin, actor, id, after(old), 'Bulk change') : fail('Person not found.');
        });
        break;
      }
      case 'renew':
        done = await each((id) => renewPerson(admin, id, actor));
        break;
      case 'add_to_group': {
        if (!validId(action.groupId)) return fail('Group not found.');
        let role: string | null;
        try {
          role = groupRole(action.role);
        } catch (error) {
          if (error instanceof Invalid) return fail(error.message);
          throw error;
        }
        const problem = await openGroup(admin, action.groupId, true);
        if (problem) return fail(problem);
        const rows = ok.map((personId) => ({ group_id: action.groupId, person_id: personId, role, added_by: actor }));
        done = ok.length ? await batch((await admin.from('person_group_members').upsert(rows, { onConflict: 'group_id,person_id' })).error) : 0;
        break;
      }
      case 'remove_from_group': {
        if (!validId(action.groupId)) return fail('Group not found.');
        const problem = await openGroup(admin, action.groupId, false);
        if (problem) return fail(problem);
        done = ok.length ? await batch((await admin.from('person_group_members').delete().eq('group_id', action.groupId).in('person_id', ok)).error) : 0;
        break;
      }
      case 'record_terms':
        // Validates the year with the same message as one person; the first failure applies to all.
        done = await each((id) => writeTerms(admin, id, action.year, actor));
        break;
      default:
        return fail('Choose an action from the list.');
    }
    return { success: true as const, data: { done, failed } };
  });
}

// ---------------------------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------------------------

const yesNo = (value: boolean) => (value ? 'Y' : 'N');
const fieldCell = (value: CustomFieldScalar | undefined): string =>
  Array.isArray(value) ? value.join('; ') : typeof value === 'boolean' ? yesNo(value) : value === null || value === undefined ? '' : String(value);

/** The people as a CSV for a spreadsheet: custom fields as columns, groups joined with "; ", UTF-8 byte-order mark. */
export async function exportPeopleCsv(personIds: number[] | 'all'): Promise<PersonActionResult<{ filename: string; csv: string }>> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  const ids = personIds === 'all' ? null : idList(personIds, 10_000);
  if (typeof ids === 'string') return fail('Choose at least one person.');
  return attempt('exportPeopleCsv', async () => {
    const admin = createServerSupabase();
    const wanted = ids && new Set(ids);
    const [directory, defs, values, memberships] = await Promise.all([
      loadDirectory(admin),
      readDefs(admin, false),
      fetchAll<{ person_id: number; field_id: number; value: CustomFieldScalar }>((from, to) =>
        admin.from('person_field_values').select('person_id, field_id, value').order('person_id').order('field_id').range(from, to)
      ),
      fetchAll<{ person_id: number; role: string | null; person_groups: { name: string; archived: boolean } | null }>((from, to) =>
        admin.from('person_group_members').select('person_id, role, person_groups(name, archived)').order('person_id').order('group_id').range(from, to)
      ),
    ]);
    const people = directory.people
      .filter((row) => row.merged_into === null && (!wanted || wanted.has(row.id)))
      .sort((a, b) => a.member_no.localeCompare(b.member_no));
    if (people.length === 0) return fail('None of those people can be exported.');
    const fieldOf = new Map(values.map((v) => [`${v.person_id}:${v.field_id}`, v.value]));
    const groupsOf = new Map<number, string[]>();
    for (const m of memberships) {
      if (!m.person_groups || m.person_groups.archived) continue;
      const list = groupsOf.get(m.person_id) ?? [];
      list.push(m.role ? `${m.person_groups.name} (${m.role})` : m.person_groups.name);
      groupsOf.set(m.person_id, list);
    }
    const today = edmontonToday();
    const year = Number(today.slice(0, 4));
    const header = [
      'Member number', 'Type', 'Display name', 'First name', 'Last name', 'Other names', 'Nickname', 'Pronouns',
      'Primary email', 'Other emails', 'Primary phone', 'Street', 'City', 'Province', 'Postal code', 'Country',
      'Membership level', 'Membership state', 'Member since', 'Level changed', 'Next pay due', 'Payment waived', 'Terms accepted this year', 'Groups', 'Logins',
      ...defs.map((d) => d.label),
    ];
    const lines = people.map((row) => {
      const membership = membershipOf(row);
      const emails = row.person_emails ?? [];
      return [
        row.member_no, row.person_type ?? 'individual', row.display_name, row.first_name, row.last_name, row.other_names, row.nickname, row.pronouns,
        emails.find((e) => e.is_primary)?.email, emails.filter((e) => !e.is_primary).map((e) => e.email).join('; '),
        (row.person_phones ?? []).find((p) => p.is_primary)?.number,
        row.address_street, row.address_city, row.address_province, row.address_postal_code, row.address_country,
        membership.levelName ?? membership.type, membership.state, membership.memberSince, membership.levelChangedAt ? edmontonToday(new Date(membership.levelChangedAt)) : '',
        membership.nextPayDue, yesNo(membership.waived),
        yesNo((row.person_terms_acceptances ?? []).some((t) => t.year === year)),
        (groupsOf.get(row.id) ?? []).join('; '), row.person_logins.length,
        ...defs.map((d) => fieldCell(fieldOf.get(`${row.id}:${d.id}`))),
      ];
    });
    // The byte-order mark makes Excel read accented names as UTF-8.
    const csv = '﻿' + [header, ...lines].map((line) => line.map(csvCell).join(',')).join('\r\n') + '\r\n';
    const name = wanted ? 'sapaa-people-selected' : 'sapaa-people';
    return { success: true as const, data: { filename: `${name}-${today}.csv`, csv } };
  });
}

// ---------------------------------------------------------------------------------------------
// CSV import
// ---------------------------------------------------------------------------------------------

interface ImportRecord {
  name: string;
  type: PersonType;
  email: string | null;
  phone: string | null;
  level: string | null;
  levelRenews: boolean;
  nextPayDue: string | null;
  memberSince: string | null;
  profile: PersonProfileInput;
  fields: { fieldId: number; value: CustomFieldScalar }[];
  /** 1.0.7 FA-10: private admin notes to create ("Imported comment: ...", "2026: (Board)"). */
  notes: string[];
  /** The expiry came from a year column, so it never shortens an expiry the person already has. */
  expiryFromYear: boolean;
}
interface ImportRow { row: number; values: Record<string, string>; errors: string[]; warnings: string[]; record: ImportRecord | null; effects: string[] }

const PROFILE_TARGETS: Record<string, (profile: PersonProfileInput, value: string) => void> = {
  first_name: (p, v) => void (p.firstName = v),
  last_name: (p, v) => void (p.lastName = v),
  pronouns: (p, v) => void (p.pronouns = v),
  biography: (p, v) => void (p.biography = v),
  address_street: (p, v) => void (p.address = { ...p.address, street: v }),
  address_city: (p, v) => void (p.address = { ...p.address, city: v }),
  address_province: (p, v) => void (p.address = { ...p.address, province: v }),
  address_postal_code: (p, v) => void (p.address = { ...p.address, postalCode: v }),
  address_country: (p, v) => void (p.address = { ...p.address, country: v }),
};
const TARGET_LIMITS: Record<string, number> = { first_name: 100, last_name: 100, pronouns: 100, biography: 500, address_street: 200, address_city: 200, address_province: 200, address_postal_code: 200, address_country: 200, phone: 40 };

/** Reads the CSV, resolves the column mapping and turns every row into a record or a list of errors. */
function readImport(
  csv: unknown,
  given: ImportMapping | undefined,
  levels: LevelRow[],
  defs: CustomFieldDefinition[]
): { columns: string[]; mapping: ImportMapping; rows: ImportRow[] } {
  if (typeof csv !== 'string' || csv.trim() === '') throw new Invalid('The file is empty.');
  if (Buffer.byteLength(csv) > IMPORT_MAX_BYTES) throw new Invalid('The file is larger than 2 MB.');
  let table: string[][];
  try {
    table = parseCsv(csv);
  } catch (error) {
    throw new Invalid(error instanceof Error ? error.message : 'The file could not be read as CSV.');
  }
  if (table.length < 2) throw new Invalid('The file needs a header row and at least one person.');
  if (table.length - 1 > IMPORT_MAX_ROWS) throw new Invalid('The file has more than 2,000 rows. Split it into smaller files.');
  const columns = table[0].map((h, i) => h.trim() || `Column ${i + 1}`);
  const mapping: ImportMapping = {};
  if (given === undefined) Object.assign(mapping, detectMapping(columns, defs));
  else {
    if (!given || typeof given !== 'object') throw new Invalid('The column mapping is not valid.');
    const allowed = new Set<string>([...IMPORT_TARGETS, 'ignore', ...defs.map((d) => `field:${d.key}`)]);
    for (const [index, target] of Object.entries(given)) {
      const i = Number(index);
      if (!Number.isInteger(i) || i < 0 || i >= columns.length) throw new Invalid('The column mapping is not valid.');
      if (!allowed.has(target) && (typeof target !== 'string' || yearOfTarget(target) === null)) throw new Invalid(`Column "${columns[i]}" cannot be mapped to "${String(target)}".`);
      mapping[i] = target;
    }
    for (let i = 0; i < columns.length; i++) mapping[i] ??= 'ignore';
  }
  const levelMatch = (text: string) => levels.find((l) => l.code === text.toLowerCase() || normHeader(l.name) === normHeader(text) || normHeader(l.code) === normHeader(text));
  const defOf = new Map(defs.map((d) => [`field:${d.key}`, d]));
  const seenEmail = new Map<string, number>();

  const rows = table.slice(1).map((cells, i): ImportRow => {
    const row = i + 1;
    const values: Record<string, string> = {};
    columns.forEach((_, c) => {
      const target = mapping[c];
      const cell = unescapeCell(cells[c] ?? '').trim();
      if (target && target !== 'ignore' && cell && !(target in values)) values[target] = cell;
    });
    const errors: string[] = [];
    const warnings: string[] = [];
    const record: ImportRecord = { name: '', type: 'individual', email: null, phone: null, level: null, levelRenews: false, nextPayDue: null, memberSince: null, profile: {}, fields: [], notes: [], expiryFromYear: false };

    record.name = (values.display_name ?? [values.first_name, values.last_name].filter(Boolean).join(' ')).replace(/\s+/g, ' ').trim();
    if (!record.name) errors.push('Name is missing. Map a display name, or first and last name.');
    else if (record.name.length > 29) errors.push('Name is longer than 29 characters.');
    if (values.person_type) {
      const type = parsePersonType(values.person_type);
      if (type) record.type = type;
      else errors.push(`Type "${values.person_type}" is not individual, household or organization.`);
    }
    if (values.email) {
      if (looksLikeEmail(values.email)) {
        record.email = values.email;
        const key = values.email.toLowerCase();
        const first = seenEmail.get(key);
        // 1.0.7 F9: people may share an email (a family), so this is only a warning.
        if (first !== undefined) warnings.push(`Same email as row ${first} in this file. Check that they are different people.`);
        else seenEmail.set(key, row);
      } else errors.push(`Email "${values.email}" is not valid.`);
    }
    for (const [target, max] of Object.entries(TARGET_LIMITS)) {
      const value = values[target];
      if (!value) continue;
      if (value.length > max) errors.push(`${target.replace(/_/g, ' ')} is longer than ${max} characters.`);
      else if (target === 'phone') record.phone = value;
      else PROFILE_TARGETS[target](record.profile, value);
    }
    if (values.membership_level) {
      const level = levelMatch(values.membership_level);
      if (!level) errors.push(`Membership level "${values.membership_level}" does not exist.`);
      else if (!level.active) errors.push(`Membership level "${level.name}" is inactive.`);
      else Object.assign(record, { level: level.code, levelRenews: renewalModeOf(level) !== 'never' });
    }
    if (values.next_pay_due) {
      const due = parseDate(values.next_pay_due);
      if (due) record.nextPayDue = due;
      else errors.push(`Expiry date "${values.next_pay_due}" is not a date I can read safely. Use YYYY-MM-DD.`);
    }
    if (values.member_since) {
      const since = parseDate(values.member_since);
      if (since) record.memberSince = since;
      else errors.push(`Member since "${values.member_since}" is not a date I can read safely. Use YYYY-MM-DD.`);
    }
    // 1.0.7 FA-10: the comment column and the year columns of the mailing list.
    const addNote = (body: string) => {
      if (body.length > 2000) errors.push('A comment is longer than 2000 characters.');
      else record.notes.push(body);
    };
    if (values.note) addNote(`Imported comment: ${values.note}`);
    const yearCells = Object.keys(values)
      .map((target) => [target, yearOfTarget(target)] as const)
      .filter((cell): cell is readonly [string, number] => cell[1] !== null)
      .sort((a, b) => a[1] - b[1]);
    for (const [target, year] of yearCells) {
      if (!PAID_WORDS.includes(values[target].toLowerCase())) addNote(`${year}: ${values[target]}`);
    }
    if (yearCells.length) {
      const [latestTarget, latestYear] = yearCells[yearCells.length - 1];
      if (!values.next_pay_due) {
        record.nextPayDue = yearEnd(latestYear);
        record.expiryFromYear = true;
      }
      const paid = PAID_WORDS.includes(values[latestTarget].toLowerCase());
      if (paid && !record.level && !Object.values(mapping).includes('membership_level')) {
        const level = levels.find((l) => l.code === 'paid_annual');
        if (!level || !level.active) errors.push('A year column says paid, but the level "paid_annual" is missing or inactive.');
        else Object.assign(record, { level: level.code, levelRenews: renewalModeOf(level) !== 'never' });
      }
    }
    for (const [target, raw] of Object.entries(values)) {
      const def = defOf.get(target);
      if (!def) continue;
      if (def.appliesTo && !def.appliesTo.includes(record.type)) {
        errors.push(`${def.label}: does not apply to ${record.type}.`);
        continue;
      }
      try {
        const value = validateFieldValue(def, coerceFieldText(def, raw));
        if (value !== null) record.fields.push({ fieldId: def.id, value });
      } catch (error) {
        if (!(error instanceof Invalid)) throw error;
        errors.push(error.message);
      }
    }
    const effects = errors.length ? [] : [
      ...(record.level ? [`Level ${levels.find((l) => l.code === record.level)?.name ?? record.level}`] : []),
      ...(record.nextPayDue && (record.level ? record.levelRenews : true) ? [`Membership expires ${record.nextPayDue}`] : []),
      ...record.notes.map((body) => `Note: ${body}`),
    ];
    return { row, values, errors, warnings, record: errors.length ? null : record, effects };
  });
  return { columns, mapping, rows };
}

const importName = (filename: unknown): string | null => {
  const name = typeof filename === 'string' ? filename.replace(/[\\/\u0000-\u001f]/g, '_').trim() : '';
  return name && name.length <= 200 ? name : null;
};

/** The people the import could match: same email on any person, profile or login, or the same normalized name. */
function duplicatesFor(people: PersonRow[], users: Map<string, { email?: string }>, record: { name: string; email: string | null }) {
  const found = new Map<number, { id: number; memberNo: string; displayName: string; reason: string }>();
  const email = normalEmail(record.email);
  const name = normalName(record.name);
  for (const person of people) {
    const emails = [
      person.socials?.email,
      ...(person.person_emails ?? []).map((e) => e.email),
      ...person.person_logins.map((l) => users.get(l.auth_user_id)?.email),
    ].map((e) => normalEmail(e ?? null));
    const sameEmail = email !== null && emails.includes(email);
    const sameName = name !== '' && normalName(person.display_name) === name;
    if (sameEmail || sameName) {
      found.set(person.id, {
        id: person.id, memberNo: person.member_no, displayName: person.display_name,
        reason: sameEmail && sameName ? 'Same email and name' : sameEmail ? 'Same email' : 'Same name',
      });
    }
  }
  // The strongest match first: email and name, then email, then name.
  const rank = (reason: string) => ['Same email and name', 'Same email', 'Same name'].indexOf(reason);
  return [...found.values()].sort((a, b) => rank(a.reason) - rank(b.reason)).slice(0, 5);
}

function importFailure(error: unknown): { success: false; error: string } {
  if (error instanceof Invalid) return fail(error.message);
  throw error;
}

/** Step 1 of the import: nothing is written. Shows the columns, the mapping, each row's errors and likely duplicates. */
export async function previewImport(input: {
  filename: string;
  csv: string;
  mapping?: ImportMapping;
}): Promise<PersonActionResult<ImportPreview>> {
  if (!(await adminId())) return fail(NOT_ADMIN);
  if (!importName(input?.filename)) return fail('Give the file name.');
  return attempt('previewImport', async () => {
    const admin = createServerSupabase();
    let parsed: ReturnType<typeof readImport>;
    const [levels, defs] = await Promise.all([readLevels(admin), readDefs(admin, false)]);
    try {
      parsed = readImport(input.csv, input.mapping, levels, defs);
    } catch (error) {
      return importFailure(error);
    }
    const directory = await loadDirectory(admin);
    const active = directory.people.filter((p) => p.merged_into === null);
    // ponytail: `warnings` is not on ImportPreviewRow in lib/personTypes.ts yet; the wizard reads it as optional.
    const rows = parsed.rows.map((r): ImportPreviewRow & { warnings: string[] } => {
      // Match on the typed values even for a row with errors, so the admin sees the duplicate too.
      const email = r.values.email && looksLikeEmail(r.values.email) ? r.values.email : null;
      const name = r.record?.name ?? r.values.display_name ?? [r.values.first_name, r.values.last_name].filter(Boolean).join(' ');
      const duplicates = duplicatesFor(active, directory.users, { name, email });
      // 1.0.7 F2: Update is suggested only for one clear match, which is then first in the list: the only person with
      // the same email and name, or the only candidate, found by email. When candidates disagree the admin picks.
      const clear =
        duplicates.filter((d) => d.reason === 'Same email and name').length === 1 ||
        (duplicates.length === 1 && duplicates[0].reason !== 'Same name');
      const suggested: ImportPreviewRow['suggested'] = r.errors.length ? 'skip' : clear ? 'update' : duplicates.length ? 'skip' : 'create';
      return { row: r.row, values: r.values, errors: r.errors, warnings: r.warnings, duplicates, suggested, effects: r.effects };
    });
    return { success: true as const, data: { columns: parsed.columns, mapping: parsed.mapping, rows, totalRows: rows.length } };
  });
}

/** Everything after the person exists. Returns the first problem, or null. */
async function applyImported(admin: Admin, id: number, rec: ImportRecord, actor: string, isNew: boolean, filename: string): Promise<string | null> {
  if (Object.keys(rec.profile).length) {
    const result = await writeProfile(admin, id, rec.profile);
    if (!result.success) return result.error;
  }
  if (!isNew && rec.email) {
    const emails = (must(await admin.from('person_emails').select('email').eq('person_id', id)) ?? []) as { email: string }[];
    if (!emails.some((e) => normalEmail(e.email) === normalEmail(rec.email))) {
      const { error } = await admin.from('person_emails').insert({ person_id: id, email: rec.email, is_primary: emails.length === 0 });
      if (error) return refused('commitImport', error).error;
    }
  }
  if (rec.phone) {
    const phones = isNew ? [] : ((must(await admin.from('person_phones').select('number').eq('person_id', id)) ?? []) as { number: string }[]);
    if (!phones.some((p) => p.number === rec.phone)) {
      const { error } = await admin.from('person_phones').insert({ person_id: id, number: rec.phone, kind: 'other', is_primary: phones.length === 0 });
      if (error) return refused('commitImport', error).error;
    }
  }
  const membership: Record<string, unknown> = {};
  if (rec.level) membership.membership_type = rec.level;
  if (rec.nextPayDue && (rec.level ? rec.levelRenews : true)) membership.next_pay_due = rec.nextPayDue;
  if (rec.memberSince) membership.member_since = rec.memberSince;
  if (Object.keys(membership).length) {
    const before = (await readMembershipValues(admin, [id])).get(id);
    // A year column never shortens an expiry the person already has.
    if (rec.expiryFromYear && typeof membership.next_pay_due === 'string' && before?.next_pay_due && before.next_pay_due > membership.next_pay_due) {
      delete membership.next_pay_due;
    }
    if (Object.keys(membership).length) {
      const { error } = await admin.from('people').update(membership).eq('id', id);
      if (error) return refused('commitImport', error).error;
      if (before) {
        const after = {
          type: 'membership_type' in membership ? (membership.membership_type as string) : before.type,
          next_pay_due: 'next_pay_due' in membership ? (membership.next_pay_due as string) : before.next_pay_due,
          waived: before.waived,
        };
        await logMembership(admin, actor, [{ id, before, after }], `Imported from ${filename}`);
      }
    }
  }
  if (rec.notes.length) {
    const have = isNew ? [] : ((must(await admin.from('person_notes').select('body').eq('person_id', id)) ?? []) as { body: string }[]).map((n) => n.body);
    const fresh = rec.notes.filter((body) => !have.includes(body));
    if (fresh.length) {
      const { error } = await admin.from('person_notes').insert(fresh.map((body) => ({ person_id: id, body, created_by: actor })));
      if (error) return refused('commitImport', error).error;
    }
  }
  if (rec.fields.length) {
    const result = await writeFieldValues(admin, id, rec.fields, { userId: actor, memberOnly: false });
    if (!result.success) return result.error;
  }
  return null;
}

/**
 * Step 2 of the import. The file is read again (never trusted from the preview). Rows are done one at a time:
 * a row that fails is reported and the rest continue. A person who was created but whose later details failed
 * counts as created and also appears in `failed`.
 * ponytail: sequential, about five requests per person; chunk the rows in the UI if 2,000 rows meets a server timeout.
 */
export async function commitImport(input: {
  filename: string;
  csv: string;
  mapping: ImportMapping;
  decisions: ImportDecision[];
}): Promise<PersonActionResult<ImportResult>> {
  const actor = await adminId();
  if (!actor) return fail(NOT_ADMIN);
  const filename = importName(input?.filename);
  if (!filename) return fail('Give the file name.');
  if (!input.mapping || typeof input.mapping !== 'object') return fail('The column mapping is not valid.');
  if (!Array.isArray(input.decisions)) return fail('Choose what to do with each row.');
  return attempt('commitImport', async () => {
    const admin = createServerSupabase();
    const [levels, defs] = await Promise.all([readLevels(admin), readDefs(admin, false)]);
    let parsed: ReturnType<typeof readImport>;
    try {
      parsed = readImport(input.csv, input.mapping, levels, defs);
    } catch (error) {
      return importFailure(error);
    }
    const byRow = new Map(parsed.rows.map((r) => [r.row, r]));
    const chosen = new Map<number, ImportDecision>();
    for (const d of input.decisions) {
      if (!d || !byRow.has(d.row)) return fail('A choice names a row that is not in the file.');
      if (chosen.has(d.row)) return fail(`Row ${d.row} has more than one choice.`);
      if (!['create', 'skip', 'update'].includes(d.action)) return fail(`Row ${d.row}: choose create, skip or update.`);
      if (d.action === 'update' && (typeof d.personId !== 'number' || !validId(d.personId))) return fail(`Row ${d.row}: choose the person to update.`);
      chosen.set(d.row, d);
    }
    const result: ImportResult = { created: 0, updated: 0, skipped: 0, failed: [] };
    for (const row of parsed.rows) {
      const decision = chosen.get(row.row);
      if (!decision || decision.action === 'skip') {
        result.skipped++;
        continue;
      }
      const rec = row.record;
      if (!rec) {
        result.failed.push({ row: row.row, error: row.errors[0] });
        continue;
      }
      try {
        if (decision.action === 'create') {
          const { data, error } = await admin.rpc('create_person', {
            p_display_name: rec.name, p_person_type: rec.type, p_email: rec.email,
            p_reason: `Imported from ${filename}`, p_actor: actor,
          });
          if (error) {
            result.failed.push({ row: row.row, error: refused('commitImport', error).error });
            continue;
          }
          result.created++;
          const problem = await applyImported(admin, Number(data), rec, actor, true, filename);
          if (problem) result.failed.push({ row: row.row, error: `The person was created, but: ${problem}` });
        } else {
          const personId = decision.personId!;
          const person = must(await admin.from('people').select('id, merged_into').eq('id', personId).maybeSingle()) as { merged_into: number | null } | null;
          if (!person) {
            result.failed.push({ row: row.row, error: 'Person not found.' });
            continue;
          }
          if (person.merged_into !== null) {
            result.failed.push({ row: row.row, error: MERGED });
            continue;
          }
          const problem = await applyImported(admin, personId, rec, actor, false, filename);
          if (problem) result.failed.push({ row: row.row, error: problem });
          else result.updated++;
        }
      } catch (error) {
        result.failed.push({ row: row.row, error: refused('commitImport', error instanceof Error ? error : new Error(String(error))).error });
      }
    }
    return { success: true as const, data: result };
  });
}

// ---------------------------------------------------------------------------------------------
// Member self-service
// ---------------------------------------------------------------------------------------------

/** The member's own fields that are visible to members (member or roster), with their values. */
export async function getMyFieldValues(): Promise<CustomFieldValue[]> {
  const gate = await asMember();
  if ('error' in gate) return [];
  return readFieldValues(gate.admin, gate.personId, ['member', 'roster']);
}

/** A member changes only fields that are member editable and visible to members. */
export async function setMyFieldValues(values: { fieldId: number; value: CustomFieldScalar }[]): Promise<PersonActionResult> {
  const gate = await asMember();
  if ('error' in gate) return fail(gate.error);
  return attempt('setMyFieldValues', () => writeFieldValues(gate.admin, gate.personId, values, { userId: gate.userId, memberOnly: true }));
}

/** The groups the member belongs to that members may see. */
export async function getMyGroups(): Promise<PersonGroupMembership[]> {
  const gate = await asMember();
  if ('error' in gate) return [];
  return readGroupsOf(gate.admin, gate.personId, true);
}
