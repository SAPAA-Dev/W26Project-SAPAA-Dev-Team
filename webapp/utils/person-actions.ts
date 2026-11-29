'use server';

// US 1.0.7 (F016): admin person management. The database does the work in one transaction per
// action (supabase/migrations/20261108000000_person_identity.sql); this file checks the caller,
// checks the input with the same messages, and shapes the result for the admin UI.
import { randomUUID } from 'node:crypto';
import type { User as AuthUser } from '@supabase/supabase-js';
import { fetchAll } from '@/lib/api/v1/server/db';
import { buildActivityPoints, type ActivityPointPhoto, type ActivityPointReport } from '@/lib/activityPoints';
import { MERGE_FIELD_GROUPS } from '@/lib/personTypes';
import type {
  DuplicateSuggestion,
  IdentityLogEntry,
  LevelColour,
  MembershipType,
  MergeChoices,
  MergeFieldGroup,
  MergePreview,
  PersonActionResult,
  PersonDetail,
  PersonLogin,
  PersonProfile,
  PersonProfileInput,
  PersonSummary,
  PersonType,
  RosterEntry,
} from '@/lib/personTypes';
import {
  type Admin, type Directory, type EmailInput, type LogRow, type PersonRow, type PhoneInput,
  MERGED, NOT_ADMIN, NOT_MEMBER, NOT_SUPER_USER, NAME_ERROR, PERSON_COLUMNS, PERSON_TYPES, PHOTO_BUCKET, PHOTO_MAX_BYTES, PHOTO_TTL_SECONDS,
  REASON_ERROR, SAVE_FAILED, TYPE_ERROR, UUID,
  adminId, asMember, attempt, csvCell, edmontonToday, emailRows, extrasOf, loadDirectory, membershipOf,
  normalEmail, normalName, openPerson, optionalReason, phoneRows, readMembershipValues, refused, superUserAccess,
  validDate, validEmail, validId, validName, validReason, writeList, writeProfile, writeTerms,
} from '@/lib/personServer';
import { getPersonLabels } from '@/lib/personLabels';
import { requireApprovedCaller } from './auth-checks';
import { createClient, createServerSupabase } from './supabase/server';

/** Reports per login: rows whose user_id is that login and that are not archived. */
async function countReports(admin: Admin, userIds?: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (userIds && userIds.length === 0) return counts;
  const rows = await fetchAll<{ user_id: string }>((from, to) => {
    const query = admin.from('form_responses').select('user_id').not('user_id', 'is', null).is('archived_at', null);
    return (userIds ? query.in('user_id', userIds) : query).order('id').range(from, to);
  });
  for (const row of rows) counts.set(row.user_id, (counts.get(row.user_id) ?? 0) + 1);
  return counts;
}

/** F016: reports credited to a person who has no login (person_report_credits), not archived. */
async function countCredits(admin: Admin, personIds?: number[]): Promise<Map<number, number>> {
  const counts = new Map<number, number>();
  if (personIds && personIds.length === 0) return counts;
  const rows = await fetchAll<{ person_id: number }>((from, to) => {
    const query = admin
      .from('person_report_credits')
      .select('person_id, form_responses!inner(archived_at, user_id)')
      .is('form_responses.archived_at', null)
      // #625: once a login owns the report (reassign owner), countReports counts it; do not count it twice.
      .is('form_responses.user_id', null);
    return (personIds ? query.in('person_id', personIds) : query).order('response_id').range(from, to);
  });
  for (const row of rows) counts.set(row.person_id, (counts.get(row.person_id) ?? 0) + 1);
  return counts;
}

type PointReport = ActivityPointReport & { user_id: string | null };
type PointPhoto = ActivityPointPhoto & { user_id: string | null };

/**
 * 1.0.7 F6: the US 1.0.5 activity points, worked out live as /api/profile does: active reports of every login and the
 * reports credited to the person, plus direct photos. The stored people.activity_points is not used. With `everyone`
 * every report and photo is read (the admin list); otherwise only those of `rows`.
 * ponytail: the list reads every active report and photo; aggregate in SQL if that gets slow.
 */
async function livePoints(admin: Admin, rows: PersonRow[], everyone = false): Promise<Map<number, number>> {
  const totals = new Map<number, number>();
  if (rows.length === 0) return totals;
  const personOf = new Map<string, number>();
  for (const row of rows) for (const login of row.person_logins) personOf.set(login.auth_user_id, row.id);
  const logins = [...personOf.keys()];
  const credits = await fetchAll<{ person_id: number; response_id: number }>((from, to) => {
    const query = admin.from('person_report_credits').select('person_id, response_id');
    return (everyone ? query : query.in('person_id', rows.map((row) => row.id))).order('response_id').range(from, to);
  });
  const creditOf = new Map(credits.map((credit) => [credit.response_id, credit.person_id]));
  const owners = [
    logins.length ? `user_id.in.(${logins.join(',')})` : '',
    creditOf.size ? `id.in.(${[...creditOf.keys()].join(',')})` : '',
  ].filter(Boolean).join(',');
  const [reports, photos] = await Promise.all([
    everyone || owners
      ? fetchAll<PointReport>((from, to) => {
          const query = admin
            .from('form_responses')
            .select('id, user_id, inspection_date, created_at, inspection_no, sites_pa(id, namesite, sir_points, is_active, archived_at)')
            .eq('is_active', true)
            .not('site_id', 'is', null)
            .is('archived_at', null);
          return (everyone ? query : query.or(owners)).order('id').range(from, to);
        })
      : [],
    everyone || logins.length
      ? fetchAll<PointPhoto>((from, to) => {
          const query = admin
            .from('homepage_image_uploads')
            .select('id, user_id, created_at, date, sites_pa(id, namesite, is_active, archived_at)')
            .not('site_id', 'is', null);
          return (everyone ? query : query.in('user_id', logins)).order('id').range(from, to);
        })
      : [],
  ]);
  const reportsOf = new Map<number, PointReport[]>();
  const photosOf = new Map<number, PointPhoto[]>();
  const add = <T>(map: Map<number, T[]>, id: number | undefined, item: T) => {
    if (id === undefined) return;
    const list = map.get(id);
    if (list) list.push(item);
    else map.set(id, [item]);
  };
  for (const report of reports) {
    const owner = report.user_id ? personOf.get(report.user_id) : undefined;
    const credited = creditOf.get(report.id);
    add(reportsOf, owner, report);
    if (credited !== owner) add(reportsOf, credited, report);
  }
  for (const photo of photos) add(photosOf, photo.user_id ? personOf.get(photo.user_id) : undefined, photo);
  for (const row of rows) totals.set(row.id, buildActivityPoints(reportsOf.get(row.id) ?? [], photosOf.get(row.id) ?? []).total);
  return totals;
}

function personRef(row: PersonRow | undefined, id: number) {
  return { id, memberNo: row?.member_no ?? '', displayName: row?.display_name ?? 'Unknown person' };
}

function toLogin(authUserId: string, primaryId: string | null, users: Map<string, AuthUser>): PersonLogin {
  const user = users.get(authUserId);
  return {
    authUserId,
    email: user?.email ?? null,
    approved: user?.app_metadata?.authenticated === true,
    role: user?.app_metadata?.role === 'admin' ? 'admin' : 'steward',
    primary: authUserId === primaryId,
    lastSignInAt: user?.last_sign_in_at ?? null,
  };
}

function toSummary(
  row: PersonRow,
  directory: Directory,
  reports: Map<string, number>,
  credits: Map<number, number>,
  points: Map<number, number>
): PersonSummary {
  const logins = row.person_logins
    .map((login) => toLogin(login.auth_user_id, row.auth_user_id, directory.users))
    .sort((a, b) => Number(b.primary) - Number(a.primary) || (a.email ?? '').localeCompare(b.email ?? ''));
  const membership = membershipOf(row);
  return {
    id: row.id,
    memberNo: row.member_no,
    displayName: row.display_name,
    logins,
    contactEmail: row.socials?.email ?? null,
    stewardSiteCount: row.site_stewards.length,
    reportCount: logins.reduce((sum, login) => sum + (reports.get(login.authUserId) ?? 0), 0) + (credits.get(row.id) ?? 0),
    activityPoints: points.get(row.id) ?? 0,
    mergedInto: row.merged_into === null ? null : personRef(directory.byId.get(row.merged_into), row.merged_into),
    createdAt: row.created_at,
    personType: row.person_type ?? 'individual',
    membership,
    acceptedTermsThisYear: (row.person_terms_acceptances ?? []).some((t) => String(t.year) === edmontonToday().slice(0, 4)),
    ...extrasOf(row, membership),
  };
}

const byName = (a: PersonSummary, b: PersonSummary) => a.displayName.localeCompare(b.displayName) || a.id - b.id;

/** 1.0.7: people for the admin list, searched by name, member number or login email. */
export async function listPeople(query = '', includeMerged = false): Promise<PersonSummary[]> {
  if (!(await adminId())) return [];
  const admin = createServerSupabase();
  const [directory, reports, credits] = await Promise.all([loadDirectory(admin), countReports(admin), countCredits(admin)]);
  const points = await livePoints(admin, directory.people, true);
  const term = query.trim().toLowerCase();
  return directory.people
    .filter((row) => includeMerged || row.merged_into === null)
    .map((row) => toSummary(row, directory, reports, credits, points))
    .filter(
      (person) =>
        !term ||
        person.displayName.toLowerCase().includes(term) ||
        person.memberNo.toLowerCase().includes(term) ||
        person.logins.some((login) => login.email?.toLowerCase().includes(term))
    )
    .sort(byName);
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const lengthOf = (value: unknown) => (Array.isArray(value) ? value.length : 0);
/** The profile fields a merge filled in: the database records them as a list or as an object. */
const sizeOf = (value: unknown) =>
  Array.isArray(value) ? value.length : value && typeof value === 'object' ? Object.keys(value).length : 0;

function summarise(entry: LogRow): string {
  const moved = entry.moved ?? {};
  switch (entry.action) {
    case 'merge': {
      const parts = [
        lengthOf(moved.logins) && plural(lengthOf(moved.logins), 'login'),
        lengthOf(moved.site_ids) && plural(lengthOf(moved.site_ids), 'steward site'),
        Number(moved.activity_points) > 0 && plural(Number(moved.activity_points), 'point'),
        moved.socials_moved === true && 'contact details',
        sizeOf(moved.filled) && plural(sizeOf(moved.filled), 'profile field'),
      ].filter((part): part is string => typeof part === 'string');
      return parts.length ? parts.join(', ') : 'Nothing moved';
    }
    case 'detach_login':
      return plural(lengthOf(moved.logins), 'login');
    case 'assign_reports':
      return moved.by === 'name'
        ? `${plural(lengthOf(moved.report_ids), 'report')} (typed name ${String(moved.name ?? '')})`
        : `${plural(lengthOf(moved.report_ids), 'report')} (typed email ${String(moved.email ?? '')})`;
    case 'create':
      return 'Created without a login';
    case 'branch':
      return `Branched from another person, ${plural(lengthOf(moved.logins), 'login')} moved`;
    case 'undo':
      return `Undid #${entry.undoes}`;
    case 'membership':
      return summariseMembership(moved);
    case 'super_user':
      return moved.on === false || moved.is_super_user === false ? 'Super-User removed' : 'Made Super-User';
  }
}

/** FA-3: "Level paid_annual to lifetime, expires 2025-12-31 to 2026-12-31". */
function summariseMembership(moved: Record<string, unknown>): string {
  const before = (moved.old ?? {}) as Record<string, unknown>;
  const after = (moved.new ?? {}) as Record<string, unknown>;
  const show = (value: unknown) => (value === null || value === undefined ? 'none' : String(value));
  const parts = [
    moved.approved === true && 'Membership approved',
    before.type !== after.type && `Level ${show(before.type)} to ${show(after.type)}`,
    before.next_pay_due !== after.next_pay_due && `Expires ${show(before.next_pay_due)} to ${show(after.next_pay_due)}`,
    before.waived !== after.waived && (after.waived === true ? 'Waived' : 'No longer waived'),
  ].filter((part): part is string => typeof part === 'string');
  return parts.length ? parts.join(', ') : 'Membership changed';
}

/** The same test undo_identity_action runs before it changes anything. */
function canUndo(entry: LogRow, open: LogRow[]): boolean {
  // A created person is never undone; an admin merges it instead.
  if (['undo', 'create', 'membership', 'super_user'].includes(entry.action) || entry.undone_at) return false;
  const people = [entry.person_id, entry.other_person_id].filter((id): id is number => id !== null);
  return !open.some(
    (later) =>
      later.id > entry.id &&
      !['membership', 'super_user'].includes(later.action) &&
      (people.includes(later.person_id) || (later.other_person_id !== null && people.includes(later.other_person_id)))
  );
}

async function signPhoto(admin: Admin, path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await admin.storage.from(PHOTO_BUCKET).createSignedUrl(path, PHOTO_TTL_SECONDS);
  return error || !data ? null : data.signedUrl;
}

/** F016 (d): every Annex attribute of one person. Branches are the people in the directory that point back at them. */
function toProfile(row: PersonRow, summary: PersonSummary, directory: Directory, photoUrl: string | null): PersonProfile {
  const year = Number(edmontonToday().slice(0, 4));
  const terms = (row.person_terms_acceptances ?? [])
    .map((t) => ({
      year: t.year,
      acceptedAt: t.accepted_at,
      recordedByEmail: (t.recorded_by && directory.users.get(t.recorded_by)?.email) || null,
    }))
    .sort((a, b) => b.year - a.year);
  return {
    personType: summary.personType,
    firstName: row.first_name ?? null,
    lastName: row.last_name ?? null,
    otherNames: row.other_names ?? null,
    nickname: row.nickname ?? null,
    pronouns: row.pronouns ?? null,
    preferredLogin: row.preferred_login ?? null,
    emails: (row.person_emails ?? [])
      .map((e) => ({ id: e.id, email: e.email, label: e.label, isPrimary: e.is_primary }))
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.email.localeCompare(b.email)),
    phones: (row.person_phones ?? [])
      .map((p) => ({ id: p.id, number: p.number, kind: p.kind, isPrimary: p.is_primary }))
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.number.localeCompare(b.number)),
    address: {
      street: row.address_street ?? null,
      city: row.address_city ?? null,
      province: row.address_province ?? null,
      postalCode: row.address_postal_code ?? null,
      country: row.address_country ?? null,
    },
    nearestLeapYear: row.nearest_leap_year ?? null,
    biography: row.biography ?? null,
    photoUrl,
    emergencyContact: {
      name: row.emergency_name ?? null,
      relationship: row.emergency_relationship ?? null,
      phone: row.emergency_phone ?? null,
      notes: row.emergency_notes ?? null,
    },
    membership: summary.membership,
    termsAcceptances: terms,
    acceptedTermsThisYear: terms.some((t) => t.year === year),
    termsYear: year,
    shareContactWithMembers: row.share_contact === true,
    sirRole: !summary.logins.some((login) => login.approved && login.role === 'admin') ? 'member' : summary.isSuperUser ? 'super_user' : 'administrator',
    branchedFrom: row.branched_from == null ? null : personRef(directory.byId.get(row.branched_from), row.branched_from),
    branches: directory.people.filter((p) => p.branched_from === row.id).map((p) => personRef(p, p.id)),
  };
}

/** 1.0.7: one person with logins, sites, the people merged into them and the identity history. */
export async function getPerson(id: number): Promise<PersonDetail | null> {
  if (!(await adminId())) return null;
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const admin = createServerSupabase();
  const directory = await loadDirectory(admin);
  const row = directory.byId.get(id);
  if (!row) return null;

  const LOG_COLUMNS = 'id, action, person_id, other_person_id, undoes, moved, reason, actor, created_at, undone_at';
  const [reports, credits, points, photoUrl, { data: log, error: logError }] = await Promise.all([
    countReports(admin, row.person_logins.map((login) => login.auth_user_id)),
    countCredits(admin, [id]),
    livePoints(admin, [row]),
    signPhoto(admin, row.photo_path),
    admin
      .from('person_identity_log')
      .select(LOG_COLUMNS)
      .or(`person_id.eq.${id},other_person_id.eq.${id}`)
      .order('id', { ascending: false }),
  ]);
  if (logError) throw new Error(logError.message);
  const entries = (log ?? []) as LogRow[];

  // Entries that still block an undo: not undone, not an undo, touching anyone in this history.
  const related = [...new Set(entries.flatMap((e) => [e.person_id, e.other_person_id]).filter((p) => p !== null))];
  let open: LogRow[] = [];
  if (related.length) {
    const { data, error } = await admin
      .from('person_identity_log')
      .select(LOG_COLUMNS)
      .neq('action', 'undo')
      .is('undone_at', null)
      .or(`person_id.in.(${related.join(',')}),other_person_id.in.(${related.join(',')})`);
    if (error) throw new Error(error.message);
    open = (data ?? []) as LogRow[];
  }

  const actorLabels = await getPersonLabels(entries.map((entry) => entry.actor));
  const summary = toSummary(row, directory, reports, credits, points);
  return {
    ...summary,
    profile: toProfile(row, summary, directory, photoUrl),
    skills: row.skills ?? [],
    focusAreas: row.focus_areas ?? [],
    stewardSites: row.site_stewards
      .map((site) => ({ siteId: site.site_id, name: site.sites_pa?.namesite ?? '' }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    mergedFrom: directory.people
      .filter((person) => person.merged_into === id)
      .map((person) => personRef(person, person.id)),
    history: entries.map(
      (entry): IdentityLogEntry => ({
        id: entry.id,
        action: entry.action,
        person: personRef(directory.byId.get(entry.person_id), entry.person_id),
        otherPerson:
          entry.other_person_id === null
            ? null
            : personRef(directory.byId.get(entry.other_person_id), entry.other_person_id),
        undoes: entry.undoes,
        summary: summarise(entry),
        reason: entry.reason,
        actorEmail: (entry.actor && directory.users.get(entry.actor)?.email) || null,
        actorLabel: (entry.actor && actorLabels.get(entry.actor)?.label) || null,
        createdAt: entry.created_at,
        undoneAt: entry.undone_at,
        canUndo: canUndo(entry, open),
      })
    ),
  };
}

/** 1.0.7 AT3: pairs of active people who may be the same human. It only suggests; it never merges. */
export async function findDuplicates(): Promise<DuplicateSuggestion[]> {
  if (!(await adminId())) return [];
  const admin = createServerSupabase();
  const [directory, reports, credits] = await Promise.all([loadDirectory(admin), countReports(admin), countCredits(admin)]);
  const points = await livePoints(admin, directory.people, true);
  const people = directory.people
    .filter((row) => row.merged_into === null)
    .map((row) => toSummary(row, directory, reports, credits, points))
    .sort(byName);
  const loginEmails = (person: PersonSummary) =>
    person.logins.map((login) => normalEmail(login.email)).filter((email): email is string => email !== null);

  // ponytail: compares every pair, O(n^2); group by key if the list reaches tens of thousands.
  const suggestions: DuplicateSuggestion[] = [];
  for (let i = 0; i < people.length; i++) {
    for (let j = i + 1; j < people.length; j++) {
      const a = people[i];
      const b = people[j];
      const reasons: string[] = [];
      if (normalName(a.displayName) === normalName(b.displayName)) reasons.push('Same name');
      const contactA = normalEmail(a.contactEmail);
      const contactB = normalEmail(b.contactEmail);
      if (contactA && contactA === contactB) reasons.push('Same contact email');
      if ((contactA && loginEmails(b).includes(contactA)) || (contactB && loginEmails(a).includes(contactB))) {
        reasons.push('Contact email matches a login email');
      }
      if (reasons.length) suggestions.push({ a, b, reasons });
    }
  }
  return suggestions;
}

async function logRow(admin: Admin, logId: number) {
  const { data, error } = await admin
    .from('person_identity_log')
    .select('other_person_id, moved')
    .eq('id', logId)
    .single();
  if (error) throw new Error(error.message);
  return data as { other_person_id: number | null; moved: Record<string, unknown> };
}

const MERGE_LABELS: Record<MergeFieldGroup, string> = {
  name: 'Name', pronouns: 'Pronouns', preferred_login: 'Preferred sign-in', contact_email: 'Contact email', address: 'Address',
  biography: 'Biography', photo: 'Photo', emergency: 'Emergency contact', membership: 'Membership',
  leap_year: 'Nearest leap year', person_type: 'Person type',
};
const LOGIN_NAMES: Record<string, string> = { google: 'Google', microsoft: 'Microsoft', email: 'Email' };

/** Each group as its raw column values; the text is what the admin reads. Empty text = no value. */
function mergeGroups(row: PersonRow): Record<MergeFieldGroup, { raw: unknown[]; text: string }> {
  const join = (parts: (string | number | null | undefined)[], glue = ', ') => parts.filter((p) => p !== null && p !== undefined && p !== '').join(glue);
  const level = row.membership_levels?.name ?? row.membership_type ?? null;
  const group = (raw: unknown[], text: string) => ({ raw, text });
  return {
    name: group(
      [row.display_name, row.first_name, row.last_name, row.other_names, row.nickname],
      join([row.display_name, join([row.first_name, row.last_name], ' ') && `(${join([row.first_name, row.last_name], ' ')})`,
        row.other_names && `also ${row.other_names}`, row.nickname && `"${row.nickname}"`], ' ')
    ),
    pronouns: group([row.pronouns], row.pronouns ?? ''),
    preferred_login: group([row.preferred_login], row.preferred_login ? (LOGIN_NAMES[row.preferred_login] ?? row.preferred_login) : ''),
    contact_email: group([row.socials?.email], row.socials?.email ?? ''),
    address: group(
      [row.address_street, row.address_city, row.address_province, row.address_postal_code, row.address_country],
      join([row.address_street, row.address_city, row.address_province, row.address_postal_code, row.address_country])
    ),
    biography: group([row.biography], row.biography ?? ''),
    photo: group([row.photo_path], row.photo_path ? 'Has a photo' : ''),
    emergency: group(
      [row.emergency_name, row.emergency_relationship, row.emergency_phone, row.emergency_notes],
      join([row.emergency_name, row.emergency_relationship, row.emergency_phone, row.emergency_notes])
    ),
    membership: group(
      [row.membership_type, row.next_pay_due, row.next_pay_waived === true, row.member_since],
      join([level, row.next_pay_waived ? 'waived' : row.next_pay_due && `expires ${row.next_pay_due}`, row.member_since && `member since ${row.member_since}`])
    ),
    leap_year: group([row.nearest_leap_year], row.nearest_leap_year ? String(row.nearest_leap_year) : ''),
    person_type: group([row.person_type ?? 'individual'], row.person_type ?? 'individual'),
  };
}

/** 1.0.7 FA-1: the field groups where both people have a value and the values differ. Null when they cannot be merged. */
export async function getMergePreview(survivorId: number, loserId: number): Promise<MergePreview | null> {
  const actor = await adminId();
  if (!actor) return null;
  if (!validId(survivorId) || !validId(loserId) || survivorId === loserId) return null;
  const admin = createServerSupabase();
  // F010g: the preview lists report numbers, so only a Super-User (the only one who may merge) gets it.
  if (!(await superUserAccess(admin, actor)).isSuperUser) return null;
  const { data, error } = await admin.from('people').select(PERSON_COLUMNS).in('id', [survivorId, loserId]);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as PersonRow[];
  const survivor = rows.find((r) => r.id === survivorId);
  const loser = rows.find((r) => r.id === loserId);
  if (!survivor || !loser || survivor.merged_into !== null || loser.merged_into !== null) return null;
  const a = mergeGroups(survivor);
  const b = mergeGroups(loser);
  return {
    groups: MERGE_FIELD_GROUPS.filter(
      (group) => a[group].text && b[group].text && JSON.stringify(a[group].raw) !== JSON.stringify(b[group].raw)
    ).map((group) => ({ group, label: MERGE_LABELS[group], survivor: a[group].text, loser: b[group].text })),
    reports: await movingReports(admin, loser),
  };
}

/** F010g: the active reports of a person, the same ones countReports and countCredits count: its logins' reports, then credits. */
async function movingReports(admin: Admin, row: PersonRow): Promise<MergePreview['reports']> {
  type Report = { id: number; inspection_no: string | null };
  const userIds = row.person_logins.map((login) => login.auth_user_id);
  const own = userIds.length === 0 ? [] : await fetchAll<Report>((from, to) =>
    admin.from('form_responses').select('id, inspection_no').in('user_id', userIds).is('archived_at', null).order('id').range(from, to)
  );
  const credited = await fetchAll<{ form_responses: Report }>((from, to) =>
    admin
      .from('person_report_credits')
      .select('form_responses!inner(id, inspection_no, archived_at, user_id)')
      .eq('person_id', row.id)
      .is('form_responses.archived_at', null)
      .is('form_responses.user_id', null) // #625: the same rule as countCredits
      .order('response_id')
      .range(from, to)
  );
  // A report credited before the person had a login can later be owned by that login too: list it once.
  const byId = new Map([...own, ...credited.map((c) => c.form_responses)].map((r) => [r.id, r]));
  return [...byId.values()].map((r) => ({ id: r.id, inspectionNo: r.inspection_no }));
}

/** The choices as the database expects them, or the message to show. */
function cleanChoices(choices: unknown): MergeChoices | string {
  if (choices === undefined || choices === null) return {};
  if (typeof choices !== 'object' || Array.isArray(choices)) return 'Choose which value to keep for each field.';
  const clean: MergeChoices = {};
  for (const [group, side] of Object.entries(choices)) {
    if (!(MERGE_FIELD_GROUPS as readonly string[]).includes(group) || (side !== 'survivor' && side !== 'loser')) {
      return 'Choose which value to keep for each field.';
    }
    clean[group as MergeFieldGroup] = side;
  }
  return clean;
}

/**
 * 1.0.7 AT2 and FA-1/FA-2: move everything of `loserId` to `survivorId`. The loser stays as a merged record.
 * Only a Super-User may merge; the database checks that with the actor and refuses with its own message.
 */
export async function mergePeople(
  survivorId: number,
  loserId: number,
  reason: string,
  choices?: MergeChoices
): Promise<PersonActionResult<{ logId: number }>> {
  const actor = await adminId();
  if (!actor) return { success: false, error: NOT_ADMIN };
  if (!validId(survivorId) || !validId(loserId) || survivorId === loserId) {
    return { success: false, error: 'Choose two different people.' };
  }
  if (!validReason(reason)) return { success: false, error: REASON_ERROR };
  const clean = cleanChoices(choices);
  if (typeof clean === 'string') return { success: false, error: clean };
  const { data, error } = await createServerSupabase().rpc('merge_people', {
    p_survivor: survivorId,
    p_loser: loserId,
    p_reason: reason,
    p_actor: actor,
    p_choices: clean,
  });
  if (error) return refused('mergePeople', error);
  return { success: true, data: { logId: Number(data) } };
}

/** 1.0.7 FA-2: whether the signed-in admin is a Super-User, and whether anyone may make the first one. */
export async function getSuperUserAccess(): Promise<{ isSuperUser: boolean; bootstrap: boolean }> {
  const actor = await adminId();
  if (!actor) return { isSuperUser: false, bootstrap: false };
  return superUserAccess(createServerSupabase(), actor);
}

/**
 * 1.0.7 FA-2: make a person a Super-User or remove it. A Super-User may do it; when nobody is a Super-User yet, any
 * approved admin may make the first one. Granting the admin role itself stays on the Accounts page.
 */
export async function setSuperUser(personId: number, on: boolean, reason: string): Promise<PersonActionResult> {
  const actor = await adminId();
  if (!actor) return { success: false, error: NOT_ADMIN };
  if (!validId(personId)) return { success: false, error: 'Person not found.' };
  if (typeof on !== 'boolean') return { success: false, error: 'Choose whether the person is a Super-User.' };
  if (!validReason(reason)) return { success: false, error: REASON_ERROR };
  return attempt('setSuperUser', async () => {
    const admin = createServerSupabase();
    const access = await superUserAccess(admin, actor);
    if (!access.isSuperUser && !(access.bootstrap && on)) return { success: false as const, error: NOT_SUPER_USER };
    const { error } = await admin.rpc('set_super_user', { p_person: personId, p_on: on, p_reason: reason, p_actor: actor });
    if (error) return refused('setSuperUser', error);
    return { success: true as const };
  });
}

/** 1.0.7 AT5: move one login of a person to a new person with its own member number. */
export async function detachLogin(
  authUserId: string,
  displayName: string,
  reason: string
): Promise<PersonActionResult<{ logId: number; newPersonId: number }>> {
  const actor = await adminId();
  if (!actor) return { success: false, error: NOT_ADMIN };
  const name = typeof displayName === 'string' ? displayName.trim() : '';
  if (!name || name.length > 29) return { success: false, error: 'Give the new person a name of 1 to 29 characters.' };
  if (!validReason(reason)) return { success: false, error: REASON_ERROR };
  if (typeof authUserId !== 'string' || !UUID.test(authUserId)) return { success: false, error: 'Login not found.' };
  const admin = createServerSupabase();
  const { data, error } = await admin.rpc('detach_login', {
    p_auth_user_id: authUserId,
    p_display_name: name,
    p_reason: reason,
    p_actor: actor,
  });
  if (error) return refused('detachLogin', error);
  try {
    const logId = Number(data);
    const entry = await logRow(admin, logId);
    return { success: true, data: { logId, newPersonId: Number(entry.other_person_id) } };
  } catch (readError) {
    return refused('detachLogin', readError as Error);
  }
}

/** 1.0.7 AT6: how many old reports without an account carry this typed email. Moves nothing. */
export async function countReportsByEmail(email: string): Promise<PersonActionResult<{ count: number }>> {
  if (!(await adminId())) return { success: false, error: NOT_ADMIN };
  if (!validEmail(email)) return { success: false, error: 'Give the email address typed on the reports.' };
  const { data, error } = await createServerSupabase().rpc('count_reports_by_email', { p_email: email });
  if (error) return refused('countReportsByEmail', error);
  return { success: true, data: { count: Number(data ?? 0) } };
}

/** 1.0.7 AT6: give old reports without an account, matched by their typed email, to a person. */
export async function assignReportsByEmail(
  personId: number,
  email: string,
  reason: string
): Promise<PersonActionResult<{ logId: number; count: number }>> {
  const actor = await adminId();
  if (!actor) return { success: false, error: NOT_ADMIN };
  if (!validId(personId)) return { success: false, error: 'Person not found.' };
  if (!validEmail(email)) return { success: false, error: 'Give the email address typed on the reports.' };
  if (!validReason(reason)) return { success: false, error: REASON_ERROR };
  const admin = createServerSupabase();
  const { data, error } = await admin.rpc('assign_reports_by_email', {
    p_person: personId,
    p_email: email,
    p_reason: reason,
    p_actor: actor,
  });
  if (error) return refused('assignReportsByEmail', error);
  try {
    const logId = Number(data);
    const entry = await logRow(admin, logId);
    return { success: true, data: { logId, count: lengthOf(entry.moved?.report_ids) } };
  } catch (readError) {
    return refused('assignReportsByEmail', readError as Error);
  }
}

/** 1.0.7 AT4: reverse one merge, detach or assignment. The database refuses when a later change is in the way. */
export async function undoIdentityAction(logId: number, reason: string): Promise<PersonActionResult<{ logId: number }>> {
  const actor = await adminId();
  if (!actor) return { success: false, error: NOT_ADMIN };
  if (!validId(logId)) return { success: false, error: 'Nothing to undo.' };
  if (!validReason(reason)) return { success: false, error: REASON_ERROR };
  const { data, error } = await createServerSupabase().rpc('undo_identity_action', {
    p_log_id: logId,
    p_reason: reason,
    p_actor: actor,
  });
  if (error) return refused('undoIdentityAction', error);
  return { success: true, data: { logId: Number(data) } };
}

// ---------------------------------------------------------------------------------------------
// F016 Project 2b (docs/assets/F016 - Student Proj 2b.pdf): create, branch, Annex attributes,
// membership, photo, roster. Messages mirror supabase/migrations/20261108000100_person_profile.sql.
// ---------------------------------------------------------------------------------------------

/** What the file's first bytes say it is. The browser's file type is only a hint. */
function sniffImage(bytes: Buffer): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'image/png';
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}
const PHOTO_EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/**
 * 1.0.7 F8: removes a person's old photo unless another person row or a merge record (filled or replaced, which an undo
 * puts back) still names it. A merge can leave two rows on one object. When the check fails the object is kept.
 */
async function dropUnusedPhoto(admin: Admin, id: number, path: string): Promise<void> {
  const quoted = `"${path.replace(/"/g, '')}"`;
  const [people, log] = await Promise.all([
    admin.from('people').select('id').eq('photo_path', path).neq('id', id).limit(1),
    admin
      .from('person_identity_log')
      .select('id')
      .or(`moved->filled->>photo_path.eq.${quoted},moved->replaced->photo_path->>from.eq.${quoted},moved->replaced->photo_path->>to.eq.${quoted}`)
      .limit(1),
  ]);
  if (people.error || log.error || (people.data ?? []).length > 0 || (log.data ?? []).length > 0) return;
  await admin.storage.from(PHOTO_BUCKET).remove([path]);
}

async function writePhoto(admin: Admin, id: number, form: FormData): Promise<PersonActionResult<{ photoUrl: string }>> {
  const file = form instanceof FormData ? form.get('photo') : null;
  const typeError = 'Choose a JPEG, PNG or WebP photo.';
  if (!(file instanceof Blob) || file.size === 0) return { success: false, error: typeError };
  if (file.size > PHOTO_MAX_BYTES) return { success: false, error: 'The photo must be 5 MB or smaller.' };
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type || file.type !== type) return { success: false, error: typeError };
  const open = await openPerson(admin, id);
  if ('error' in open) return { success: false, error: open.error };

  const path = `${id}/${randomUUID()}.${PHOTO_EXTENSIONS[type]}`;
  const bucket = admin.storage.from(PHOTO_BUCKET);
  const { error: uploadError } = await bucket.upload(path, bytes, { contentType: type, upsert: false });
  if (uploadError) return refused('setPersonPhoto', uploadError);
  const { error } = await admin.from('people').update({ photo_path: path }).eq('id', id);
  if (error) {
    await bucket.remove([path]);
    return refused('setPersonPhoto', error);
  }
  if (open.photoPath) await dropUnusedPhoto(admin, id, open.photoPath);
  const photoUrl = await signPhoto(admin, path);
  return photoUrl ? { success: true, data: { photoUrl } } : { success: false, error: SAVE_FAILED };
}

async function dropPhoto(admin: Admin, id: number): Promise<PersonActionResult> {
  const open = await openPerson(admin, id);
  if ('error' in open) return { success: false, error: open.error };
  const { error } = await admin.from('people').update({ photo_path: null }).eq('id', id);
  if (error) return refused('removePersonPhoto', error);
  if (open.photoPath) await dropUnusedPhoto(admin, id, open.photoPath);
  return { success: true };
}

// ---- admin actions ----

/** F016 (c): people who may already be this person, by name or by any email they use. It only suggests. */
export async function checkNewPerson(input: { displayName: string; email?: string }): Promise<PersonSummary[]> {
  if (!(await adminId())) return [];
  const name = normalName(typeof input?.displayName === 'string' ? input.displayName : '');
  const email = normalEmail(typeof input?.email === 'string' ? input.email : null);
  if (!name && !email) return [];
  const admin = createServerSupabase();
  const directory = await loadDirectory(admin);
  const emailsOf = (row: PersonRow) =>
    [
      row.socials?.email,
      ...(row.person_emails ?? []).map((entry) => entry.email),
      ...row.person_logins.map((login) => directory.users.get(login.auth_user_id)?.email),
    ].map((value) => normalEmail(value ?? null));
  const matches = directory.people.filter(
    (row) =>
      row.merged_into === null &&
      ((name !== '' && normalName(row.display_name) === name) || (email !== null && emailsOf(row).includes(email)))
  );
  const [reports, credits, points] = await Promise.all([
    countReports(admin, matches.flatMap((row) => row.person_logins.map((login) => login.auth_user_id))),
    countCredits(admin, matches.map((row) => row.id)),
    livePoints(admin, matches),
  ]);
  return matches.map((row) => toSummary(row, directory, reports, credits, points)).sort(byName);
}

async function memberNoOf(admin: Admin, id: number): Promise<string> {
  const { data, error } = await admin.from('people').select('member_no').eq('id', id).single();
  if (error) throw new Error(error.message);
  return (data as { member_no: string }).member_no;
}

/** F016 (c): a new person with no login, for someone who moved away or died. */
export async function createPerson(input: {
  displayName: string;
  personType: PersonType;
  email?: string;
  reason: string;
}): Promise<PersonActionResult<{ id: number; memberNo: string }>> {
  const actor = await adminId();
  if (!actor) return { success: false, error: NOT_ADMIN };
  if (!validName(input?.displayName)) return { success: false, error: NAME_ERROR };
  if (!PERSON_TYPES.includes(input.personType)) return { success: false, error: TYPE_ERROR };
  const email = typeof input.email === 'string' ? input.email.trim() : '';
  if (email && !validEmail(email)) return { success: false, error: 'Give a valid email address.' };
  if (!validReason(input.reason)) return { success: false, error: REASON_ERROR };
  return attempt('createPerson', async () => {
    const admin = createServerSupabase();
    const { data, error } = await admin.rpc('create_person', {
      p_display_name: input.displayName.trim(),
      p_person_type: input.personType,
      p_email: email || null,
      p_reason: input.reason,
      p_actor: actor,
    });
    if (error) return refused('createPerson', error);
    const id = Number(data);
    return { success: true as const, data: { id, memberNo: await memberNoOf(admin, id) } };
  });
}

/** F016 (b): a member of a household or organization becomes a new person, with the logins given moved to them. */
export async function branchPerson(
  fromId: number,
  input: { displayName: string; personType: PersonType; loginIds: string[]; reason: string }
): Promise<PersonActionResult<{ id: number; memberNo: string }>> {
  const actor = await adminId();
  if (!actor) return { success: false, error: NOT_ADMIN };
  if (!validId(fromId)) return { success: false, error: 'Person not found.' };
  if (!validName(input?.displayName)) return { success: false, error: NAME_ERROR };
  if (!PERSON_TYPES.includes(input.personType)) return { success: false, error: TYPE_ERROR };
  const loginIds = input.loginIds;
  if (!Array.isArray(loginIds) || loginIds.length > 50 || loginIds.some((id) => typeof id !== 'string' || !UUID.test(id))) {
    return { success: false, error: 'Login not found.' };
  }
  if (!validReason(input.reason)) return { success: false, error: REASON_ERROR };
  return attempt('branchPerson', async () => {
    const admin = createServerSupabase();
    const { data, error } = await admin.rpc('branch_person', {
      p_from: fromId,
      p_display_name: input.displayName.trim(),
      p_person_type: input.personType,
      p_auth_user_ids: [...new Set(loginIds)],
      p_reason: input.reason,
      p_actor: actor,
    });
    if (error) return refused('branchPerson', error);
    const id = Number(data);
    return { success: true as const, data: { id, memberNo: await memberNoOf(admin, id) } };
  });
}

/** The admin's gate for the single-person writes below. */
async function asAdmin(id: number): Promise<{ actor: string; admin: Admin } | { error: string }> {
  const actor = await adminId();
  if (!actor) return { error: NOT_ADMIN };
  if (!validId(id)) return { error: 'Person not found.' };
  return { actor, admin: createServerSupabase() };
}

export async function updatePersonProfile(id: number, patch: PersonProfileInput): Promise<PersonActionResult> {
  const gate = await asAdmin(id);
  if ('error' in gate) return { success: false, error: gate.error };
  return attempt('updatePersonProfile', () => writeProfile(gate.admin, id, patch));
}

export async function setPersonEmails(id: number, emails: EmailInput[]): Promise<PersonActionResult> {
  const gate = await asAdmin(id);
  if ('error' in gate) return { success: false, error: gate.error };
  return attempt('setPersonEmails', () => writeList(gate.admin, id, 'person_emails', () => emailRows(emails)));
}

export async function setPersonPhones(id: number, phones: PhoneInput[]): Promise<PersonActionResult> {
  const gate = await asAdmin(id);
  if ('error' in gate) return { success: false, error: gate.error };
  return attempt('setPersonPhones', () => writeList(gate.admin, id, 'person_phones', () => phoneRows(phones)));
}

/**
 * F016 Annex "Membership type" and "Membership expires" (1.0.7 FA-3): any date, set by hand, or waived. Waived means
 * no date is kept. A change of level or expiry is written to the identity log with the optional reason.
 */
export async function setMembership(
  id: number,
  m: { type: MembershipType | null; nextPayDue: string | null; waived: boolean },
  reason?: string
): Promise<PersonActionResult> {
  const gate = await asAdmin(id);
  if ('error' in gate) return { success: false, error: gate.error };
  if (m?.type !== null && (typeof m?.type !== 'string' || !m.type)) {
    return { success: false, error: 'Choose a membership type from the list.' };
  }
  if (typeof m.waived !== 'boolean') return { success: false, error: 'Choose whether the membership is waived.' };
  if (m.nextPayDue !== null && (typeof m.nextPayDue !== 'string' || !validDate(m.nextPayDue))) {
    return { success: false, error: 'Give the expiry date as year-month-day.' };
  }
  const why = optionalReason(reason);
  if (why === false) return { success: false, error: REASON_ERROR };
  return attempt('setMembership', async () => {
    const open = await openPerson(gate.admin, id);
    if ('error' in open) return { success: false as const, error: open.error };
    if (m.type !== null) {
      // The level must exist in membership_levels; admins add, rename and retire levels there.
      const { data: level, error: levelError } = await gate.admin.from('membership_levels').select('code, active').eq('code', m.type).maybeSingle();
      if (levelError) throw new Error(levelError.message);
      if (!level) return { success: false as const, error: 'Choose a membership type from the list.' };
      // 1.0.7 F16: people who have an inactive level keep it, but nobody new is given it.
      if ((level as { active?: boolean }).active === false && (await readMembershipValues(gate.admin, [id])).get(id)?.type !== m.type) {
        return { success: false as const, error: 'That level is inactive. Make it active first.' };
      }
    }
    // 1.0.7 F4: the database writes the change and its 'membership' history line in one transaction.
    const { error } = await gate.admin.rpc('set_person_membership', {
      p_person: id,
      p_type: m.type,
      p_next_pay_due: m.waived ? null : m.nextPayDue,
      p_waived: m.waived,
      p_reason: why,
      p_actor: gate.actor,
    });
    if (error) return refused('setMembership', error);
    return { success: true as const };
  });
}

/**
 * 1.0.7 FA-5: an admin approves a new membership. The person shows as Pending until this is done. The yearly terms
 * must be accepted first. Logged as a 'membership' entry.
 */
export async function approveMembership(id: number, reason?: string): Promise<PersonActionResult> {
  const gate = await asAdmin(id);
  if ('error' in gate) return { success: false, error: gate.error };
  const why = optionalReason(reason);
  if (why === false) return { success: false, error: REASON_ERROR };
  return attempt('approveMembership', async () => {
    const { data, error: readError } = await gate.admin
      .from('people')
      .select('merged_into, membership_type, next_pay_due, next_pay_waived, membership_approved_at, membership_levels(requires_approval), person_terms_acceptances(year)')
      .eq('id', id)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    const row = data as unknown as {
      merged_into: number | null; membership_type: string | null; next_pay_due: string | null; next_pay_waived: boolean | null;
      membership_approved_at: string | null; membership_levels: { requires_approval: boolean } | null;
      person_terms_acceptances: { year: number }[] | null;
    } | null;
    if (!row) return { success: false as const, error: 'Person not found.' };
    if (row.merged_into !== null) return { success: false as const, error: MERGED };
    if (!row.membership_type) return { success: false as const, error: 'Choose a membership level before approving.' };
    if (!row.membership_levels?.requires_approval) return { success: false as const, error: 'This level does not need approval.' };
    if (row.membership_approved_at) return { success: false as const, error: 'This membership is already approved.' };
    const year = edmontonToday().slice(0, 4);
    if (!(row.person_terms_acceptances ?? []).some((t) => String(t.year) === year)) {
      return { success: false as const, error: "Record this year's terms before approving." };
    }
    // 1.0.7 AT40: the approval and its History entry are written in one transaction.
    const { error } = await gate.admin.rpc('approve_person_membership', { p_person: id, p_reason: why, p_actor: gate.actor });
    if (error) return refused('approveMembership', error);
    return { success: true as const };
  });
}

export async function recordTermsAcceptance(id: number, year: number): Promise<PersonActionResult> {
  const gate = await asAdmin(id);
  if ('error' in gate) return { success: false, error: gate.error };
  return attempt('recordTermsAcceptance', () => writeTerms(gate.admin, id, year, gate.actor));
}

/** F016: how many old reports without an account carry this typed steward name (Q12). Moves nothing. */
export async function countReportsByName(name: string): Promise<PersonActionResult<{ count: number }>> {
  if (!(await adminId())) return { success: false, error: NOT_ADMIN };
  if (!validTypedName(name)) return { success: false, error: 'Give the steward name typed on the reports.' };
  const { data, error } = await createServerSupabase().rpc('count_reports_by_name', { p_name: name });
  if (error) return refused('countReportsByName', error);
  return { success: true, data: { count: Number(data ?? 0) } };
}

const validTypedName = (name: unknown): name is string => typeof name === 'string' && name.trim().length > 0 && name.length <= 200;

/** F016: give old reports without an account, matched by the typed steward name, to a person. */
export async function assignReportsByName(
  personId: number,
  name: string,
  reason: string
): Promise<PersonActionResult<{ logId: number; count: number }>> {
  const actor = await adminId();
  if (!actor) return { success: false, error: NOT_ADMIN };
  if (!validId(personId)) return { success: false, error: 'Person not found.' };
  if (!validTypedName(name)) return { success: false, error: 'Give the steward name typed on the reports.' };
  if (!validReason(reason)) return { success: false, error: REASON_ERROR };
  return attempt('assignReportsByName', async () => {
    const admin = createServerSupabase();
    const { data, error } = await admin.rpc('assign_reports_by_name', {
      p_person: personId,
      p_name: name,
      p_reason: reason,
      p_actor: actor,
    });
    if (error) return refused('assignReportsByName', error);
    const logId = Number(data);
    const entry = await logRow(admin, logId);
    return { success: true as const, data: { logId, count: lengthOf(entry.moved?.report_ids) } };
  });
}

export async function setPersonPhoto(id: number, form: FormData): Promise<PersonActionResult<{ photoUrl: string }>> {
  const gate = await asAdmin(id);
  if ('error' in gate) return { success: false, error: gate.error };
  return attempt('setPersonPhoto', () => writePhoto(gate.admin, id, form));
}

export async function removePersonPhoto(id: number): Promise<PersonActionResult> {
  const gate = await asAdmin(id);
  if ('error' in gate) return { success: false, error: gate.error };
  return attempt('removePersonPhoto', () => dropPhoto(gate.admin, id));
}

/** Societies Act: the members roster as a CSV, to replace the spreadsheet and the mailing list. */
export async function exportRosterCsv(): Promise<PersonActionResult<{ filename: string; csv: string }>> {
  if (!(await adminId())) return { success: false, error: NOT_ADMIN };
  return attempt('exportRosterCsv', async () => {
    const admin = createServerSupabase();
    const directory = await loadDirectory(admin);
    const today = edmontonToday();
    const year = Number(today.slice(0, 4));
    const header = [
      'Member number', 'Type', 'Display name', 'First name', 'Last name', 'Other names', 'Nickname', 'Pronouns',
      'Primary email', 'Primary phone', 'Street', 'City', 'Province', 'Postal code', 'Country',
      'Membership type', 'Membership state', 'Next pay due', 'Payment waived', 'Terms accepted this year', 'Logins',
    ];
    const lines = directory.people
      .filter((row) => row.merged_into === null)
      .sort((a, b) => a.member_no.localeCompare(b.member_no))
      .map((row) => {
        const membership = membershipOf(row);
        return [
          row.member_no, row.person_type ?? 'individual', row.display_name, row.first_name, row.last_name, row.other_names,
          row.nickname, row.pronouns,
          (row.person_emails ?? []).find((e) => e.is_primary)?.email,
          (row.person_phones ?? []).find((p) => p.is_primary)?.number,
          row.address_street, row.address_city, row.address_province, row.address_postal_code, row.address_country,
          membership.type, membership.state, membership.nextPayDue, membership.waived ? 'Y' : 'N',
          (row.person_terms_acceptances ?? []).some((t) => t.year === year) ? 'Y' : 'N',
          row.person_logins.length,
        ];
      });
    // The byte-order mark makes Excel read accented names as UTF-8.
    const csv = '\uFEFF' + [header, ...lines].map((line) => line.map(csvCell).join(',')).join('\r\n') + '\r\n';
    return { success: true as const, data: { filename: `sapaa-members-${today}.csv`, csv } };
  });
}

// ---- member actions (any approved signed-in member, for their own person) ----

/** Members read the roster through their own session, so the database checks their approval itself. */
export async function listRoster(query = ''): Promise<RosterEntry[]> {
  try {
    await requireApprovedCaller(NOT_MEMBER);
  } catch (error) {
    if (error instanceof Error && error.message === NOT_MEMBER) return [];
    throw error;
  }
  const session = await createClient();
  // 1.0.7 F11: member_roster() has a fixed order (name, then id), so pages of the PostgREST row limit join up.
  const rows = await fetchAll<{
    id: number;
    member_no: string;
    display_name: string;
    person_type: PersonType;
    membership_type: MembershipType | null;
    pronouns: string | null;
    biography: string | null;
    photo_path: string | null;
    emails: string[] | null;
    phones: string[] | null;
    level_name?: string | null;
    level_colour?: LevelColour | null;
    groups?: { name: string; role: string | null }[] | null;
    fields?: RosterEntry['fields'] | null;
  }>((from, to) => session.rpc('member_roster').range(from, to));
  const term = query.trim().toLowerCase();
  const shown = rows.filter(
    (row) => !term || row.display_name.toLowerCase().includes(term) || row.member_no.toLowerCase().includes(term)
  );

  const urls = new Map<string, string>();
  const paths = shown.map((row) => row.photo_path).filter((path): path is string => !!path);
  if (paths.length > 0) {
    const { data: signed } = await createServerSupabase().storage.from(PHOTO_BUCKET).createSignedUrls(paths, PHOTO_TTL_SECONDS);
    for (const entry of signed ?? []) if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
  }
  return shown
    .map(
      (row): RosterEntry => ({
        id: row.id,
        memberNo: row.member_no,
        displayName: row.display_name,
        personType: row.person_type,
        membershipType: row.membership_type,
        pronouns: row.pronouns,
        biography: row.biography,
        photoUrl: (row.photo_path && urls.get(row.photo_path)) || null,
        contact: { emails: row.emails ?? [], phones: row.phones ?? [] },
        levelName: row.level_name ?? null,
        levelColour: row.level_colour ?? null,
        groups: row.groups ?? [],
        fields: row.fields ?? [],
      })
    )
    .sort((a, b) => a.displayName.localeCompare(b.displayName) || a.id - b.id);
}

/** The member's own person with every Annex attribute. Null when not signed in, not approved or not linked. */
export async function getMyProfile(): Promise<{
  personId: number;
  memberNo: string;
  displayName: string;
  profile: PersonProfile;
  /** 1.0.7 FA-8: labels of the required details still empty; the same list as profile completeness elsewhere. */
  missingRequired: string[];
} | null> {
  const gate = await asMember();
  if ('error' in gate) return null;
  const { admin, personId } = gate;
  const { data, error } = await admin.from('people').select(PERSON_COLUMNS).eq('id', personId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as unknown as PersonRow;

  // Only this person's own logins and the people next to them in a branch are read, not the whole directory.
  const related = [row.branched_from ? `id.eq.${row.branched_from}` : null, `branched_from.eq.${row.id}`].filter(Boolean).join(',');
  const [{ data: others, error: othersError }, loginUsers, reports, credits, points, photoUrl] = await Promise.all([
    admin.from('people').select('id, member_no, display_name, branched_from').or(related),
    Promise.all(row.person_logins.map((login) => admin.auth.admin.getUserById(login.auth_user_id))),
    countReports(admin, row.person_logins.map((login) => login.auth_user_id)),
    countCredits(admin, [row.id]),
    livePoints(admin, [row]),
    signPhoto(admin, row.photo_path),
  ]);
  if (othersError) throw new Error(othersError.message);
  const users = new Map<string, AuthUser>();
  for (const { data: user } of loginUsers) if (user?.user) users.set(user.user.id, user.user);
  const people = [row, ...((others ?? []) as unknown as PersonRow[])];
  const directory: Directory = { people, byId: new Map(people.map((p) => [p.id, p])), users };
  const summary = toSummary(row, directory, reports, credits, points);
  return {
    personId: row.id,
    memberNo: row.member_no,
    displayName: row.display_name,
    profile: toProfile(row, summary, directory, photoUrl),
    missingRequired: summary.missingRequired,
  };
}

export async function updateMyProfile(patch: Omit<PersonProfileInput, 'personType'>): Promise<PersonActionResult> {
  const gate = await asMember();
  if ('error' in gate) return { success: false, error: gate.error };
  // #501: a member edits their own first and last name (Annex); other names stay with the admins.
  if (patch?.otherNames !== undefined) {
    return { success: false, error: 'Only an admin can change other names.' };
  }
  // A member never changes their own type; that is the society's record.
  // A member may fill details one at a time, but cannot empty a required detail that is already set (1.0.7 FA-8).
  return attempt('updateMyProfile', () => writeProfile(gate.admin, gate.personId, { ...patch, personType: undefined }, { keepRequired: true }));
}

export async function setMyEmails(emails: EmailInput[]): Promise<PersonActionResult> {
  const gate = await asMember();
  if ('error' in gate) return { success: false, error: gate.error };
  return attempt('setMyEmails', async () => {
    if (Array.isArray(emails) && emails.length === 0) {
      const { count, error } = await gate.admin.from('person_emails').select('id', { count: 'exact', head: true }).eq('person_id', gate.personId);
      if (error) throw new Error(error.message);
      if (count) return { success: false as const, error: 'Email is required.' };
    }
    return writeList(gate.admin, gate.personId, 'person_emails', () => emailRows(emails));
  });
}

export async function setMyPhones(phones: PhoneInput[]): Promise<PersonActionResult> {
  const gate = await asMember();
  if ('error' in gate) return { success: false, error: gate.error };
  return attempt('setMyPhones', () => writeList(gate.admin, gate.personId, 'person_phones', () => phoneRows(phones)));
}

export async function setMyPhoto(form: FormData): Promise<PersonActionResult<{ photoUrl: string }>> {
  const gate = await asMember();
  if ('error' in gate) return { success: false, error: gate.error };
  return attempt('setMyPhoto', () => writePhoto(gate.admin, gate.personId, form));
}

export async function removeMyPhoto(): Promise<PersonActionResult> {
  const gate = await asMember();
  if ('error' in gate) return { success: false, error: gate.error };
  return attempt('removeMyPhoto', () => dropPhoto(gate.admin, gate.personId));
}

/** F016 Annex "Annual T/C": the member accepts this year's terms. */
export async function acceptTermsThisYear(): Promise<PersonActionResult> {
  const gate = await asMember();
  if ('error' in gate) return { success: false, error: gate.error };
  const year = Number(edmontonToday().slice(0, 4));
  return attempt('acceptTermsThisYear', () => writeTerms(gate.admin, gate.personId, year, gate.userId));
}