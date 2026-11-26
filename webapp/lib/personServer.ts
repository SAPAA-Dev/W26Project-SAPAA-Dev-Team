// US 1.0.7 (F016): the checks, readers and writers that person-actions.ts and membership-actions.ts share.
// This file is not a 'use server' file, so it can export constants, classes and helpers.
import 'server-only';
import type { User as AuthUser } from '@supabase/supabase-js';
import { fetchAll } from '@/lib/api/v1/server/db';
import { missingRequired } from '@/lib/personRequired';
import type {
  CustomFieldDefinition,
  CustomFieldScalar,
  IdentityAction,
  LevelColour,
  LevelRenewalMode,
  LoginMethod,
  MembershipStatus,
  MembershipType,
  PersonActionResult,
  PersonProfileInput,
  PersonSummary,
  PersonType,
  PhoneKind,
} from '@/lib/personTypes';
import { requireApprovedAdmin, requireApprovedCaller } from '@/utils/auth-checks';
import { createServerSupabase } from '@/utils/supabase/server';

export const NOT_ADMIN = 'Only admins can manage people.';
export const SAVE_FAILED = 'The change could not be saved.';
export const REASON_ERROR = 'Give a reason of at most 500 characters.';
export const USERS_PER_PAGE = 1000;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const NOT_MEMBER = 'Sign in with an approved account to use this.';
export const NO_PERSON = 'Your account is not linked to a person yet.';
export const MERGED = 'This person was merged into another one and cannot be changed.';
export const PHOTO_BUCKET = 'person-photos';
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_TTL_SECONDS = 3600;
export const PERSON_TYPES: PersonType[] = ['individual', 'household', 'organization'];

export const LOGIN_METHODS: LoginMethod[] = ['google', 'microsoft', 'email'];
export const PHONE_KINDS: PhoneKind[] = ['mobile', 'home', 'work', 'other'];

export const PERSON_COLUMNS =
  'id, member_no, display_name, auth_user_id, activity_points, merged_into, created_at, skills, focus_areas, ' +
  'socials(email), person_logins(auth_user_id), site_stewards(site_id, sites_pa(namesite)), ' +
  'person_type, first_name, last_name, other_names, nickname, pronouns, preferred_login, ' +
  'address_street, address_city, address_province, address_postal_code, address_country, nearest_leap_year, ' +
  'biography, photo_path, emergency_name, emergency_relationship, emergency_phone, emergency_notes, ' +
  'membership_type, next_pay_due, next_pay_waived, share_contact, branched_from, ' +
  'is_super_user, membership_approved_at, membership_approved_by, ' +
  'member_since, level_changed_at, membership_levels(name, colour, renewal_months, renewal_mode, grace_days, requires_approval), ' +
  'person_emails(id, email, label, is_primary), person_phones(id, number, kind, is_primary), ' +
  'person_terms_acceptances(year, accepted_at, recorded_by)';

export type Admin = ReturnType<typeof createServerSupabase>;

export interface LevelJoin {
  name: string;
  colour: LevelColour;
  renewal_months: number | null;
  /** Missing on a row read before the 1.0.7 FA-4 migration: then null renewal_months means never. */
  renewal_mode?: LevelRenewalMode;
  grace_days: number;
  requires_approval?: boolean;
}

export interface PersonRow {
  id: number;
  member_no: string;
  display_name: string;
  auth_user_id: string | null;
  activity_points: number;
  merged_into: number | null;
  created_at: string;
  skills: string[] | null;
  focus_areas: string[] | null;
  socials: { email: string | null } | null;
  person_logins: { auth_user_id: string }[];
  site_stewards: { site_id: number; sites_pa: { namesite: string } | null }[];
  // F016 Project 2b. Optional so a row read before the migration still maps.
  person_type?: PersonType | null;
  first_name?: string | null;
  last_name?: string | null;
  other_names?: string | null;
  nickname?: string | null;
  pronouns?: string | null;
  preferred_login?: LoginMethod | null;
  address_street?: string | null;
  address_city?: string | null;
  address_province?: string | null;
  address_postal_code?: string | null;
  address_country?: string | null;
  nearest_leap_year?: number | null;
  biography?: string | null;
  photo_path?: string | null;
  emergency_name?: string | null;
  emergency_relationship?: string | null;
  emergency_phone?: string | null;
  emergency_notes?: string | null;
  membership_type?: MembershipType | null;
  /** The level the person has (joined on membership_type). Missing on a row read before the migration. */
  membership_levels?: LevelJoin | null;
  member_since?: string | null;
  level_changed_at?: string | null;
  next_pay_due?: string | null;
  next_pay_waived?: boolean | null;
  share_contact?: boolean | null;
  /** 1.0.7 FA-2 and FA-5. */
  is_super_user?: boolean | null;
  membership_approved_at?: string | null;
  membership_approved_by?: string | null;
  branched_from?: number | null;
  person_emails?: { id: number; email: string; label: string | null; is_primary: boolean }[];
  person_phones?: { id: number; number: string; kind: PhoneKind; is_primary: boolean }[];
  person_terms_acceptances?: { year: number; accepted_at: string; recorded_by: string | null }[];
}

export interface LogRow {
  id: number;
  action: IdentityAction;
  person_id: number;
  other_person_id: number | null;
  undoes: number | null;
  moved: Record<string, unknown>;
  reason: string | null;
  actor: string | null;
  created_at: string;
  undone_at: string | null;
}

export interface Directory {
  people: PersonRow[];
  byId: Map<number, PersonRow>;
  users: Map<string, AuthUser>;
}

export async function adminId(): Promise<string | null> {
  try {
    return (await requireApprovedAdmin(NOT_ADMIN)).userId;
  } catch (error) {
    if (error instanceof Error && error.message === NOT_ADMIN) return null;
    throw error;
  }
}

export async function listAllUsers(admin: Admin): Promise<Map<string, AuthUser>> {
  const users = new Map<string, AuthUser>();
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: USERS_PER_PAGE });
    if (error) throw new Error(error.message);
    for (const user of data.users) users.set(user.id, user);
    if (data.users.length < USERS_PER_PAGE) return users;
  }
}

// ponytail: every person and every login is read on each call; fine for a few thousand volunteers.
export async function loadDirectory(admin: Admin): Promise<Directory> {
  const [people, users] = await Promise.all([
    fetchAll<PersonRow>((from, to) => admin.from('people').select(PERSON_COLUMNS).order('id').range(from, to)),
    listAllUsers(admin),
  ]);
  return { people, byId: new Map(people.map((person) => [person.id, person])), users };
}

export const EDMONTON = 'America/Edmonton';
/** Today in Edmonton as YYYY-MM-DD. */
export const edmontonToday = (at: Date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: EDMONTON, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
export const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000;

/** Add whole months to a YYYY-MM-DD date; a 31st that the month lacks becomes the month's last day. */
export function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const index = y * 12 + (m - 1) + months;
  const year = Math.floor(index / 12);
  const month = index % 12;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

export type MembershipFields = Pick<PersonRow, 'membership_type' | 'next_pay_due' | 'next_pay_waived' | 'membership_levels' | 'member_since' | 'level_changed_at'> &
  Partial<Pick<PersonRow, 'membership_approved_at'>> & { person_terms_acceptances?: { year: number }[] };

/** How a level renews: its mode, or (rows read before the migration) never when it has no months. */
export const renewalModeOf = (level: { renewal_months: number | null; renewal_mode?: LevelRenewalMode | null }): LevelRenewalMode =>
  level.renewal_mode ?? (level.renewal_months === null ? 'never' : 'months');

/**
 * Annex "Membership type" and "Membership expires" as one state, in Edmonton time. A level that needs approval is
 * pending until an admin approved it (1.0.7 FA-5; approving needs this year's terms). Then the level decides: a
 * level that never expires is lifetime, and an expiry more than the level's grace days in the past means lapsed.
 */
export function membershipOf(row: MembershipFields): MembershipStatus {
  const type = row.membership_type ?? null;
  const level = row.membership_levels ?? null;
  const waived = row.next_pay_waived === true;
  const nextPayDue = row.next_pay_due ?? null;
  const approvedAt = row.membership_approved_at ?? null;
  let state: MembershipStatus['state'] = 'current';
  // A row read without its level (before the migration) still treats the old 'lifetime' code as lifetime.
  if (type && level?.requires_approval === true && !approvedAt) state = 'pending';
  else if (type && (level ? renewalModeOf(level) === 'never' : type === 'lifetime')) state = 'lifetime';
  else if (waived) state = 'waived';
  else if (!type) state = 'none';
  else if (nextPayDue) {
    const days = dayNumber(nextPayDue) - dayNumber(edmontonToday());
    if (days < 0) state = -days > (level?.grace_days ?? 30) ? 'lapsed' : 'overdue';
    else state = days <= 30 ? 'due_soon' : 'current';
  }
  return { type, nextPayDue, waived, state, levelName: level?.name ?? null, levelColour: level?.colour ?? null,
    memberSince: row.member_since ?? null, levelChangedAt: row.level_changed_at ?? null, approvedAt };
}

/** Dec 31 of a year as YYYY-MM-DD. */
export const yearEnd = (year: number) => `${String(year).padStart(4, '0')}-12-31`;

/**
 * 1.0.7 FA-4: the expiry after a calendar-year renewal. A current expiry (in the future, or past by no more than the
 * grace days) moves to Dec 31 of the next year after it. A new or lapsed membership ends Dec 31 of this year, or of
 * next year when today (Edmonton) is on or after July 1.
 */
export function calendarYearExpiry(expiry: string | null, graceDays: number, today: string = edmontonToday()): string {
  if (expiry && dayNumber(today) - dayNumber(expiry) <= graceDays) return yearEnd(Number(expiry.slice(0, 4)) + 1);
  const year = Number(today.slice(0, 4));
  return yearEnd(today.slice(5) >= '07-01' ? year + 1 : year);
}

/** The labels of the required details this person lacks (lib/personRequired.ts). */
export function requiredOf(row: PersonRow, membership: MembershipStatus): string[] {
  const year = edmontonToday().slice(0, 4);
  return missingRequired(
    {
      personType: row.person_type ?? 'individual',
      firstName: row.first_name ?? null,
      lastName: row.last_name ?? null,
      emails: row.person_emails ?? [],
      address: { street: row.address_street ?? null, city: row.address_city ?? null },
    },
    { ...membership, renewalMode: row.membership_levels ? renewalModeOf(row.membership_levels) : null },
    (row.person_terms_acceptances ?? []).some((t) => String(t.year) === year)
  );
}

export type SummaryExtras = Pick<PersonSummary, 'isSuperUser' | 'missingRequired'>;
export const extrasOf = (row: PersonRow, membership: MembershipStatus): SummaryExtras => ({
  isSuperUser: row.is_super_user === true,
  missingRequired: requiredOf(row, membership),
});

// ---- 1.0.7 FA-3: every change of level or expiry is written to the identity log ----

export interface MembershipValues { type: string | null; next_pay_due: string | null; waived: boolean }

/** The reason is optional for a membership change; at most 500 characters. Returns the text, null, or false when too long. */
export function optionalReason(reason: unknown): string | null | false {
  if (reason === undefined || reason === null) return null;
  if (typeof reason !== 'string' || reason.length > 500) return false;
  return reason.trim() || null;
}

/** Writes one 'membership' entry per person whose level, expiry or waiver changed (or that was approved). */
export async function logMembership(
  admin: Admin,
  actor: string,
  entries: { id: number; before: MembershipValues; after: MembershipValues; approved?: boolean }[],
  reason: string | null
): Promise<void> {
  const rows = entries
    .filter((e) => e.approved === true || e.before.type !== e.after.type || e.before.next_pay_due !== e.after.next_pay_due || e.before.waived !== e.after.waived)
    .map((e) => ({
      action: 'membership', person_id: e.id, reason, actor,
      moved: { old: e.before, new: e.after, ...(e.approved ? { approved: true } : {}) },
    }));
  if (rows.length === 0) return;
  const { error } = await admin.from('person_identity_log').insert(rows);
  if (error) throw new Error(error.message);
}

/** The level, expiry and waiver of these people now (for the "old" side of the log). */
export async function readMembershipValues(admin: Admin, ids: number[]): Promise<Map<number, MembershipValues>> {
  const found = new Map<number, MembershipValues>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await admin.from('people').select('id, membership_type, next_pay_due, next_pay_waived').in('id', ids.slice(i, i + 200));
    if (error) throw new Error(error.message);
    for (const r of (data ?? []) as { id: number; membership_type: string | null; next_pay_due: string | null; next_pay_waived: boolean | null }[]) {
      found.set(r.id, { type: r.membership_type ?? null, next_pay_due: r.next_pay_due ?? null, waived: r.next_pay_waived === true });
    }
  }
  return found;
}

// ---- 1.0.7 FA-2: Super-User ----

export const NOT_SUPER_USER = 'Only a Super-User can make or remove a Super-User.';

/**
 * Whether the signed-in admin is a Super-User, and whether nobody is yet (bootstrap): when no active person is a
 * Super-User with an approved admin login, any approved admin may make the first one.
 */
export async function superUserAccess(admin: Admin, userId: string): Promise<{ isSuperUser: boolean; bootstrap: boolean }> {
  const { data, error } = await admin.from('people').select('id, person_logins(auth_user_id)').eq('is_super_user', true).is('merged_into', null);
  if (error) throw new Error(error.message);
  const supers = (data ?? []) as unknown as { id: number; person_logins: { auth_user_id: string }[] }[];
  const own = await admin.from('person_logins').select('person_id').eq('auth_user_id', userId).maybeSingle();
  if (own.error) throw new Error(own.error.message);
  const personId = own.data ? Number((own.data as { person_id: number }).person_id) : null;
  if (personId !== null && supers.some((p) => p.id === personId)) return { isSuperUser: true, bootstrap: false };
  for (const person of supers) {
    for (const login of person.person_logins ?? []) {
      const user = (await admin.auth.admin.getUserById(login.auth_user_id)).data?.user;
      if (user?.app_metadata?.authenticated === true && user.app_metadata?.role === 'admin') return { isSuperUser: false, bootstrap: false };
    }
  }
  return { isSuperUser: false, bootstrap: true };
}

export const normalName = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ');
export const normalEmail = (email: string | null) => email?.trim().toLowerCase() || null;

export const validId = (value: number) => Number.isSafeInteger(value) && value > 0;
export const validReason = (reason: string) => typeof reason === 'string' && reason.trim().length > 0 && reason.length <= 500;
export const validEmail = (email: string) => typeof email === 'string' && email.includes('@') && email.length <= 320;

export function refused(action: string, error: { code?: string; message: string }): { success: false; error: string } {
  // 22023 is the database's own refusal, written for the admin to read.
  if (error.code === '22023') return { success: false, error: error.message };
  console.error(`${action} failed`, error);
  return { success: false, error: SAVE_FAILED };
}

export const NAME_ERROR = 'Give the person a name of 1 to 29 characters.';
export const TYPE_ERROR = 'Choose individual, household or organization as the type.';

export class Invalid extends Error {}

/** Runs one action; anything unexpected is logged and answered with the generic message. */
export async function attempt<R extends { success: boolean }>(
  action: string,
  run: () => Promise<R>
): Promise<R | { success: false; error: string }> {
  try {
    return await run();
  } catch (error) {
    return refused(action, error instanceof Error ? error : new Error(String(error)));
  }
}

/** The signed-in approved member and the person their login belongs to. */
export async function asMember(): Promise<{ admin: Admin; userId: string; personId: number } | { error: string }> {
  let userId: string;
  try {
    userId = (await requireApprovedCaller(NOT_MEMBER)).userId;
  } catch (error) {
    if (error instanceof Error && error.message === NOT_MEMBER) return { error: NOT_MEMBER };
    throw error;
  }
  const admin = createServerSupabase();
  const { data, error } = await admin.from('person_logins').select('person_id').eq('auth_user_id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return { error: NO_PERSON };
  return { admin, userId, personId: Number((data as { person_id: number }).person_id) };
}

/** The person must exist and must not be a merged record. Returns the stored photo path. */
export async function openPerson(admin: Admin, id: number): Promise<{ photoPath: string | null } | { error: string }> {
  const { data, error } = await admin.from('people').select('id, merged_into, photo_path').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return { error: 'Person not found.' };
  const row = data as { merged_into: number | null; photo_path: string | null };
  return row.merged_into === null ? { photoPath: row.photo_path } : { error: MERGED };
}

// ---- validation ----

/** undefined = leave alone, null = clear. */
export function text(value: unknown, label: string, max: number, tooLong?: string): string | null | undefined {
  if (value === undefined || value === null) return value;
  if (typeof value !== 'string') throw new Invalid(`${label} must be text.`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new Invalid(tooLong ?? `${label} must be at most ${max} characters.`);
  return trimmed || null;
}

export const ADDRESS_COLUMNS = {
  street: ['address_street', 'Street'],
  city: ['address_city', 'City'],
  province: ['address_province', 'Province'],
  postalCode: ['address_postal_code', 'Postal code'],
  country: ['address_country', 'Country'],
} as const;
export const EMERGENCY_COLUMNS = {
  name: ['emergency_name', 'Emergency contact name', 100],
  relationship: ['emergency_relationship', 'Emergency contact relationship', 100],
  phone: ['emergency_phone', 'Emergency contact phone', 40],
  notes: ['emergency_notes', 'Emergency contact notes', 500],
} as const;

/** The people columns for a profile patch. Throws Invalid with a message the user can read. */
export function profileColumns(patch: PersonProfileInput): Record<string, unknown> {
  if (!patch || typeof patch !== 'object') throw new Invalid('Nothing to change.');
  const columns: Record<string, unknown> = {};
  const put = (column: string, value: unknown) => {
    if (value !== undefined) columns[column] = value;
  };
  if (patch.displayName !== undefined) {
    const name = typeof patch.displayName === 'string' ? patch.displayName.trim() : '';
    if (!name || name.length > 29) throw new Invalid(NAME_ERROR);
    columns.display_name = name;
  }
  if (patch.personType !== undefined) {
    if (!PERSON_TYPES.includes(patch.personType)) throw new Invalid(TYPE_ERROR);
    columns.person_type = patch.personType;
  }
  put('first_name', text(patch.firstName, 'First name', 100, 'First name can be up to 100 characters.'));
  put('last_name', text(patch.lastName, 'Last name', 100, 'Last name can be up to 100 characters.'));
  put('other_names', text(patch.otherNames, 'Other names', 100));
  put('nickname', text(patch.nickname, 'Nickname', 100));
  put('pronouns', text(patch.pronouns, 'Pronouns', 100));
  if (patch.preferredLogin !== undefined) {
    if (patch.preferredLogin !== null && !LOGIN_METHODS.includes(patch.preferredLogin)) {
      throw new Invalid('Choose Google, Microsoft or email as the preferred way to sign in.');
    }
    columns.preferred_login = patch.preferredLogin;
  }
  for (const [key, [column, label]] of Object.entries(ADDRESS_COLUMNS)) {
    put(column, text(patch.address?.[key as keyof typeof ADDRESS_COLUMNS], label, 200));
  }
  if (patch.nearestLeapYear !== undefined) {
    const year = patch.nearestLeapYear;
    if (year !== null && !(Number.isInteger(year) && year % 4 === 0 && year >= 1904 && year <= 2100)) {
      throw new Invalid('The nearest leap year must be divisible by 4, from 1904 to 2100.');
    }
    columns.nearest_leap_year = year;
  }
  put('biography', text(patch.biography, 'Biography', 500, 'The biography must be 500 characters or fewer.'));
  for (const [key, [column, label, max]] of Object.entries(EMERGENCY_COLUMNS)) {
    put(column, text(patch.emergencyContact?.[key as keyof typeof EMERGENCY_COLUMNS], label, max));
  }
  if (patch.shareContactWithMembers !== undefined) {
    if (typeof patch.shareContactWithMembers !== 'boolean') throw new Invalid('Choose whether to share contact details.');
    columns.share_contact = patch.shareContactWithMembers;
  }
  return columns;
}

export type EmailInput = { email: string; label: string | null; isPrimary: boolean };
export type PhoneInput = { number: string; kind: PhoneKind; isPrimary: boolean };

export function emailRows(emails: EmailInput[]): Record<string, unknown>[] {
  if (!Array.isArray(emails) || emails.length > 20) throw new Invalid('Give at most 20 email addresses.');
  const seen = new Set<string>();
  const rows = emails.map((entry) => {
    const email = typeof entry?.email === 'string' ? entry.email.trim() : '';
    if (!looksLikeEmail(email)) throw new Invalid('Give a valid email address.');
    if (seen.has(email.toLowerCase())) throw new Invalid('Each email address can be listed only once.');
    seen.add(email.toLowerCase());
    return { email, label: text(entry.label, 'Email label', 50) ?? null, is_primary: entry.isPrimary === true };
  });
  if (rows.length && rows.filter((row) => row.is_primary).length !== 1) throw new Invalid('Choose exactly one primary email.');
  return rows;
}

export function phoneRows(phones: PhoneInput[]): Record<string, unknown>[] {
  if (!Array.isArray(phones) || phones.length > 20) throw new Invalid('Give at most 20 phone numbers.');
  const rows = phones.map((entry) => {
    const number = typeof entry?.number === 'string' ? entry.number.trim() : '';
    if (!number || number.length > 40) throw new Invalid('Give a phone number of at most 40 characters.');
    if (!PHONE_KINDS.includes(entry.kind)) throw new Invalid('Choose mobile, home, work or other as the phone kind.');
    return { number, kind: entry.kind, is_primary: entry.isPrimary === true };
  });
  if (rows.length && rows.filter((row) => row.is_primary).length !== 1) throw new Invalid('Choose exactly one primary phone.');
  return rows;
}

/** A real YYYY-MM-DD day. An impossible one (2026-13-01, 2026-02-30) is false, not a thrown RangeError (1.0.7 R-F15). */
export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === value;
}
export const validName = (name: unknown): name is string => typeof name === 'string' && name.trim().length > 0 && name.trim().length <= 29;

/** Turns a thrown Invalid into a refusal; anything else is rethrown to attempt(). */
export function invalid(error: unknown): { success: false; error: string } {
  if (error instanceof Invalid) return { success: false, error: error.message };
  throw error;
}

// ---- shared writes (the admin and the member call the same code) ----

/** The columns a member may not empty once they have a value (1.0.7 FA-8), with the message to show. */
const KEEP_FILLED: [column: string, label: string, onlyFor?: PersonType][] = [
  ['first_name', 'First name', 'individual'],
  ['last_name', 'Last name', 'individual'],
  ['address_street', 'Street address'],
  ['address_city', 'City'],
];

export async function writeProfile(
  admin: Admin,
  id: number,
  patch: PersonProfileInput,
  options: { keepRequired?: boolean } = {}
): Promise<PersonActionResult> {
  let columns: Record<string, unknown>;
  try {
    columns = profileColumns(patch);
  } catch (error) {
    return invalid(error);
  }
  const open = await openPerson(admin, id);
  if ('error' in open) return { success: false, error: open.error };
  const clearing = options.keepRequired ? KEEP_FILLED.filter(([column]) => columns[column] === null) : [];
  if (clearing.length) {
    const { data, error } = await admin.from('people').select('person_type, first_name, last_name, address_street, address_city').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    const current = (data ?? {}) as Record<string, string | null>;
    const type = (current.person_type ?? 'individual') as PersonType;
    const blocked = clearing.find(([column, , onlyFor]) => current[column] && (!onlyFor || onlyFor === type));
    if (blocked) return { success: false, error: `${blocked[1]} is required.` };
  }
  if (Object.keys(columns).length === 0) return { success: true };
  const { error } = await admin.from('people').update(columns).eq('id', id);
  if (error) return refused('updatePersonProfile', error);
  return { success: true };
}

/**
 * Replace all rows of one person in one transaction (replace_person_contacts): when the new rows are refused,
 * the old ones stay (1.0.7 R-F4).
 */
export async function replaceRows(admin: Admin, table: 'person_emails' | 'person_phones', id: number, rows: Record<string, unknown>[]) {
  const { error } = await admin.rpc('replace_person_contacts', {
    p_person: id,
    p_emails: table === 'person_emails' ? rows : null,
    p_phones: table === 'person_phones' ? rows : null,
  });
  if (error) throw new Error(error.message);
}

export async function writeList(
  admin: Admin,
  id: number,
  table: 'person_emails' | 'person_phones',
  build: () => Record<string, unknown>[]
): Promise<PersonActionResult> {
  let rows: Record<string, unknown>[];
  try {
    rows = build();
  } catch (error) {
    return invalid(error);
  }
  const open = await openPerson(admin, id);
  if ('error' in open) return { success: false, error: open.error };
  await replaceRows(admin, table, id, rows);
  return { success: true };
}

export async function writeTerms(admin: Admin, id: number, year: number, recordedBy: string): Promise<PersonActionResult> {
  const thisYear = Number(edmontonToday().slice(0, 4));
  if (!Number.isInteger(year) || year < 2000 || year > thisYear) {
    return { success: false, error: `Give a year from 2000 to ${thisYear}.` };
  }
  const open = await openPerson(admin, id);
  if ('error' in open) return { success: false, error: open.error };
  const { error } = await admin
    .from('person_terms_acceptances')
    .insert({ person_id: id, year, recorded_by: recordedBy });
  if (error?.code === '23505') return { success: false, error: `The terms for ${year} are already accepted.` };
  if (error) return refused('recordTermsAcceptance', error);
  return { success: true };
}

/** A spreadsheet runs a cell that starts with = + - @ as a formula, so such a cell gets a leading quote. */
export function csvCell(value: unknown): string {
  let cell = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(cell)) cell = `'${cell}`;
  return /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
}


/** A stricter test than validEmail, for values that come from a spreadsheet. */
export const looksLikeEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 320;

/** 1.0.7 FA-6: "Other: <text>" with 1 to 80 characters of text. Anything else is not an Other value. */
function otherValue(value: string, bad: (message: string) => Error): string {
  const m = /^Other:\s*([\s\S]*)$/.exec(value);
  const text = m?.[1].trim() ?? '';
  if (!m) throw bad('choose only the listed options, or "Other: " followed by your own text.');
  if (text.length < 1 || text.length > 80) throw bad('write 1 to 80 characters after "Other:".');
  return `Other: ${text}`;
}

/**
 * The value to store for a custom field, or null to clear it. Throws Invalid with a message that names the field.
 * Text is trimmed; an empty text, an empty list or an empty select clears the value; false is a real checkbox value.
 */
export function validateFieldValue(def: CustomFieldDefinition, value: CustomFieldScalar | undefined): CustomFieldScalar {
  const bad = (message: string) => new Invalid(`${def.label}: ${message}`);
  if (value === undefined || value === null) return null;
  if (def.fieldType === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 1e12) throw bad('must be a number.');
    return value;
  }
  if (def.fieldType === 'checkbox') {
    if (typeof value !== 'boolean') throw bad('must be yes or no.');
    return value;
  }
  if (def.fieldType === 'multi_select') {
    if (!Array.isArray(value) || value.some((o) => typeof o !== 'string')) throw bad('must be a list of options.');
    const chosen = [...new Set(value.map((o) => o.trim()).filter(Boolean))];
    const others = chosen.filter((o) => !def.options.includes(o));
    if (others.length && !def.allowOther) throw bad('choose only the listed options.');
    if (others.length > 1) throw bad('give at most one "Other" value.');
    const checked = chosen.map((o) => (def.options.includes(o) ? o : otherValue(o, bad)));
    return checked.length ? checked : null;
  }
  if (typeof value !== 'string') throw bad('must be text.');
  const t = value.trim();
  if (!t) return null;
  switch (def.fieldType) {
    case 'text':
      if (t.length > 200) throw bad('must be at most 200 characters.');
      return t;
    case 'long_text':
      if (t.length > 2000) throw bad('must be at most 2000 characters.');
      return t;
    case 'date':
      if (!validDate(t)) throw bad('must be a date as year-month-day.');
      return t;
    case 'select':
      if (def.options.includes(t)) return t;
      if (!def.allowOther) throw bad('choose one of the listed options.');
      return otherValue(t, bad);
    case 'url': {
      let ok = t.length <= 500;
      try {
        ok = ok && ['http:', 'https:'].includes(new URL(t).protocol);
      } catch {
        ok = false;
      }
      if (!ok) throw bad('must be a web address starting with http:// or https://.');
      return t;
    }
    case 'email':
      if (!looksLikeEmail(t)) throw bad('must be a valid email address.');
      return t;
    case 'phone':
      if (t.length > 40 || !/^[+()\d\s.\-#x]+$/i.test(t) || (t.match(/\d/g) ?? []).length < 3) throw bad('must be a phone number.');
      return t;
    default:
      throw bad('has an unknown type.');
  }
}
