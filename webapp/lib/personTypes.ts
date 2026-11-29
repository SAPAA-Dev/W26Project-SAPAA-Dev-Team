// US 1.0.7 (F016): the shapes the person-management server actions return to the admin UI.
// The database model is in supabase/migrations/20261108000000_person_identity.sql and docs/person-management.md.

/** One sign-in (one email) linked to a person. Approval and role belong to the login, not the person. */
export interface PersonLogin {
  authUserId: string;
  email: string | null;
  approved: boolean;
  role: 'admin' | 'steward';
  /** The login people.auth_user_id points at, shown first. */
  primary: boolean;
  lastSignInAt: string | null;
}

export interface PersonSummary {
  id: number;
  /** Permanent, never changes: SAPAA-000123. */
  memberNo: string;
  displayName: string;
  logins: PersonLogin[];
  /** Contact email from the profile (socials), which may differ from every login email. */
  contactEmail: string | null;
  stewardSiteCount: number;
  /** Reports whose user_id is any login of this person. */
  reportCount: number;
  activityPoints: number;
  /** Set on a person that was merged into another; such a person is read-only. */
  mergedInto: { id: number; memberNo: string; displayName: string } | null;
  createdAt: string;
  /** F016 (a). */
  personType: PersonType;
  /** F016 Annex "Membership type" and "Next Pay". */
  membership: MembershipStatus;
  /** True when a terms acceptance exists for the current Edmonton year. */
  acceptedTermsThisYear?: boolean;
  /** 1.0.7 FA-2: the people.is_super_user flag. It only has an effect while the person has an approved admin login. */
  isSuperUser: boolean;
  /** 1.0.7 FA-8: labels of the required details that are empty (see lib/personRequired.ts). Empty = complete. */
  missingRequired: string[];
}

export interface PersonDetail extends PersonSummary {
  skills: string[];
  focusAreas: string[];
  stewardSites: { siteId: number; name: string }[];
  /** People merged into this one. */
  mergedFrom: { id: number; memberNo: string; displayName: string }[];
  history: IdentityLogEntry[];
  /** F016 (d): every Annex attribute. */
  profile: PersonProfile;
}

export type IdentityAction =
  | 'merge' | 'undo' | 'detach_login' | 'assign_reports' | 'create' | 'branch'
  /** 1.0.7 FA-3: a change of membership level or expiry. History shows it; it cannot be undone. */
  | 'membership'
  /** 1.0.7 FA-2: Super-User granted or removed. History shows it; it cannot be undone. */
  | 'super_user';

export interface IdentityLogEntry {
  id: number;
  action: IdentityAction;
  person: { id: number; memberNo: string; displayName: string };
  otherPerson: { id: number; memberNo: string; displayName: string } | null;
  /** For an undo: the entry it reversed. */
  undoes: number | null;
  /** What moved, in words, for example "2 logins, 1 steward site, 5 points" or "3 reports". */
  summary: string;
  reason: string | null;
  actorEmail: string | null;
  /** "Display Name · SAPAA-000123" of the person behind the actor login; null when the login has no person. */
  actorLabel: string | null;
  createdAt: string;
  undoneAt: string | null;
  /** True when this entry can be undone now (not an undo itself, not undone, no later change in the way). */
  canUndo: boolean;
}

/** Two active people who may be the same human. The app only suggests; an admin decides. */
export interface DuplicateSuggestion {
  a: PersonSummary;
  b: PersonSummary;
  /** Why they were paired, for example "Same name" or "Same contact email". */
  reasons: string[];
}

// ---- 1.0.7 FA-1: the admin picks each differing field when two people are merged ----

export const MERGE_FIELD_GROUPS = [
  'name', 'pronouns', 'preferred_login', 'contact_email', 'address', 'biography', 'photo', 'emergency', 'membership',
  'leap_year', 'person_type',
] as const;
export type MergeFieldGroup = (typeof MERGE_FIELD_GROUPS)[number];
/** Missing group = keep the value of the kept person (the survivor). */
export type MergeChoices = Partial<Record<MergeFieldGroup, 'survivor' | 'loser'>>;
/** Only the groups where both people have a value and the values differ. Values are readable text. */
export interface MergePreview {
  groups: { group: MergeFieldGroup; label: string; survivor: string; loser: string }[];
  /** F010g: the loser's active reports that move, the same ones its report count counts. */
  reports: { id: number; inspectionNo: string | null }[];
}

export type PersonActionResult<T = undefined> =
  | ({ success: true } & (T extends undefined ? object : { data: T }))
  | { success: false; error: string };

// ---- F016 Project 2b (docs/assets/F016 - Student Proj 2b.pdf): Person attributes, membership, roster ----
// Requirement letters (a-g) and the Annex fields are mapped in docs/person-management.md.

/** (a) A Person is one individual, one household (family unit) or one registered external organization. */
export type PersonType = 'individual' | 'household' | 'organization';
/** Annex "Membership type": the code of an admin-defined membership level (see MembershipLevel). */
export type MembershipType = string;
/** The five levels that every database starts with; admins can add, rename or retire levels. */
export const DEFAULT_MEMBERSHIP_LEVELS = ['paid_annual', 'in_kind_annual', 'lifetime', 'invited_guest', 'goa_staff'] as const;
/** Annex "Preferred log in method". */
export type LoginMethod = 'google' | 'microsoft' | 'email';
export type PhoneKind = 'mobile' | 'home' | 'work' | 'other';

export interface PersonEmail { id: number; email: string; label: string | null; isPrimary: boolean }
export interface PersonPhone { id: number; number: string; kind: PhoneKind; isPrimary: boolean }
export interface PersonAddress {
  street: string | null; city: string | null; province: string | null; postalCode: string | null; country: string | null;
}
export interface EmergencyContact { name: string | null; relationship: string | null; phone: string | null; notes: string | null }

/** Annex "Next Pay": a due date, or waived. `state` is computed in Edmonton time; due_soon = within 30 days. */
export interface MembershipStatus {
  type: MembershipType | null;
  nextPayDue: string | null; // YYYY-MM-DD
  waived: boolean;
  /** lapsed = past due by more than the level's grace days. */
  state: 'current' | 'due_soon' | 'overdue' | 'lapsed' | 'waived' | 'lifetime' | 'pending' | 'none';
  /** The level's display name and colour, when the person has a level. */
  levelName?: string | null;
  levelColour?: LevelColour | null;
  /** The day the person first got a level (YYYY-MM-DD), kept by the database. */
  memberSince?: string | null;
  /** When the level last changed (ISO timestamp), kept by the database. */
  levelChangedAt?: string | null;
  /** 1.0.7 FA-5: when an admin approved the membership (ISO timestamp); null = not approved yet. */
  approvedAt?: string | null;
}
/** Annex "Annual T/C": one row per calendar year accepted. */
export interface TermsAcceptance { year: number; acceptedAt: string; recordedByEmail: string | null }

export interface PersonProfile {
  personType: PersonType;
  firstName: string | null;
  lastName: string | null;
  otherNames: string | null;
  nickname: string | null;
  pronouns: string | null;
  preferredLogin: LoginMethod | null;
  emails: PersonEmail[];
  phones: PersonPhone[];
  address: PersonAddress;
  /** Optional, a leap year (divisible by 4) between 1904 and the current year. */
  nearestLeapYear: number | null;
  /** At most 500 characters. */
  biography: string | null;
  /** Short-lived signed URL, or null. */
  photoUrl: string | null;
  emergencyContact: EmergencyContact;
  membership: MembershipStatus;
  termsAcceptances: TermsAcceptance[];
  acceptedTermsThisYear: boolean;
  termsYear?: number;
  /** The member chose to show their emails and phones in the members roster. */
  shareContactWithMembers: boolean;
  /** Derived from the logins: administrator if any login is an approved admin; super_user if also flagged. */
  sirRole: 'member' | 'administrator' | 'super_user';
  /** (b) The household or organization this Person branched from. */
  branchedFrom: { id: number; memberNo: string; displayName: string } | null;
  branches: { id: number; memberNo: string; displayName: string }[];
}

/** The fields an admin (all) or the member themselves (all but personType and membership) may change. */
export interface PersonProfileInput {
  displayName?: string;
  personType?: PersonType;
  firstName?: string | null;
  lastName?: string | null;
  otherNames?: string | null;
  nickname?: string | null;
  pronouns?: string | null;
  preferredLogin?: LoginMethod | null;
  address?: Partial<PersonAddress>;
  nearestLeapYear?: number | null;
  biography?: string | null;
  emergencyContact?: Partial<EmergencyContact>;
  /** Deprecated (1.0.7 FA-7): the roster always shows email and phone. Still accepted and stored; the UI no longer uses it. */
  shareContactWithMembers?: boolean;
}

/** One row of the members roster that every approved member may read (Alberta Societies Act). */
export interface RosterEntry {
  id: number;
  memberNo: string;
  displayName: string;
  personType: PersonType;
  membershipType: MembershipType | null;
  pronouns: string | null;
  biography: string | null;
  photoUrl: string | null;
  /** 1.0.7 FA-7: always present; the lists may be empty. */
  contact: { emails: string[]; phones: string[] };
  levelName?: string | null;
  levelColour?: LevelColour | null;
  /** Groups visible to members. */
  groups?: { name: string; role: string | null }[];
  /** Custom fields with visibility 'roster' that have a value. */
  fields?: { key: string; label: string; type: CustomFieldType; value: CustomFieldScalar }[];
}

// ---- Membership administration (docs/person-management.md, "Membership administration") ----

export type LevelColour = 'forest' | 'sage' | 'honey' | 'clay' | 'sky' | 'stone';

/** 1.0.7 FA-4: calendar_year ends Dec 31; months adds renewalMonths; never is lifetime. */
export type LevelRenewalMode = 'calendar_year' | 'months' | 'never';

export interface MembershipLevel {
  code: string;
  name: string;
  description: string | null;
  renewalMode: LevelRenewalMode;
  /** Used only when renewalMode is 'months'; null otherwise. */
  renewalMonths: number | null;
  graceDays: number;
  requiresApproval: boolean;
  active: boolean;
  shownInRoster: boolean;
  colour: LevelColour;
  sortOrder: number;
  /** People who have this level now. */
  memberCount: number;
}
export type MembershipLevelInput = Omit<MembershipLevel, 'memberCount' | 'sortOrder' | 'renewalMode'> & {
  sortOrder?: number;
  /** Omitted = 'never' when renewalMonths is null, otherwise 'months'. */
  renewalMode?: LevelRenewalMode;
};

export type CustomFieldType = 'text' | 'long_text' | 'number' | 'date' | 'select' | 'multi_select' | 'checkbox' | 'url' | 'email' | 'phone';
export type CustomFieldVisibility = 'admin' | 'member' | 'roster';
/** string for text/long_text/date(YYYY-MM-DD)/select/url/email/phone, number, boolean for checkbox, string[] for multi_select; null clears. */
export type CustomFieldScalar = string | number | boolean | string[] | null;

export interface CustomFieldDefinition {
  id: number;
  key: string;
  label: string;
  helpText: string | null;
  fieldType: CustomFieldType;
  options: string[];
  required: boolean;
  visibility: CustomFieldVisibility;
  memberEditable: boolean;
  /** 1.0.7 FA-6: select / multi_select may also hold "Other: <text>" (text 1 to 80 characters; one per multi_select). */
  allowOther: boolean;
  /** null = every person type. */
  appliesTo: PersonType[] | null;
  sortOrder: number;
  archived: boolean;
}
export type CustomFieldDefinitionInput = Omit<CustomFieldDefinition, 'id' | 'sortOrder' | 'archived' | 'allowOther'> & { id?: number; allowOther?: boolean };

export interface CustomFieldValue {
  field: CustomFieldDefinition;
  value: CustomFieldScalar;
  updatedAt: string | null;
}

export type GroupKind = 'committee' | 'team' | 'interest' | 'household' | 'other';
export interface PersonGroup {
  id: number;
  name: string;
  description: string | null;
  kind: GroupKind;
  visibleToMembers: boolean;
  archived: boolean;
  memberCount: number;
}
export type PersonGroupInput = { id?: number; name: string; description: string | null; kind: GroupKind; visibleToMembers: boolean };
export interface PersonGroupMembership { groupId: number; name: string; kind: GroupKind; role: string | null; joinedAt: string }

export interface PersonNote { id: number; body: string; pinned: boolean; createdByEmail: string | null; createdAt: string; updatedAt: string }

export interface MembershipDashboard {
  totalActive: number;
  byLevel: { code: string; name: string; colour: LevelColour; count: number }[];
  byState: Record<MembershipStatus['state'], number>;
  newThisMonth: number;
  newThisYear: number;
  dueSoon: { id: number; memberNo: string; displayName: string; nextPayDue: string; email: string | null; memberSince: string | null; levelChangedAt: string | null }[];
  lapsed: { id: number; memberNo: string; displayName: string; nextPayDue: string; email: string | null; memberSince: string | null; levelChangedAt: string | null }[];
  /** 1.0.7 FA-5: waiting for approval or this year's terms. nextPayDue is '' when none is set. */
  pendingList: { id: number; memberNo: string; displayName: string; nextPayDue: string; email: string | null; memberSince: string | null; levelChangedAt: string | null }[];
  termsNotAcceptedThisYear: number;
  noLogin: number;
  groups: { id: number; name: string; count: number }[];
}

export type BulkAction =
  | { kind: 'set_level'; personIds: number[]; level: string | null; nextPayDue?: string | null }
  | { kind: 'renew'; personIds: number[] }
  | { kind: 'add_to_group'; personIds: number[]; groupId: number; role?: string | null }
  | { kind: 'remove_from_group'; personIds: number[]; groupId: number }
  | { kind: 'record_terms'; personIds: number[]; year: number };
export interface BulkResult { done: number; failed: { personId: number; error: string }[] }

/** CSV column index -> target. Targets: 'display_name','first_name','last_name','email','phone','person_type','membership_level','next_pay_due','member_since','address_street','address_city','address_province','address_postal_code','address_country','pronouns','biography', 'note' (private admin note "Imported comment: ..."), 'membership_year:<YYYY>' (2000..2100), or 'field:<custom key>' (including 'field:area_org'), or 'ignore'. */
export type ImportMapping = Record<number, string>;
export interface ImportPreviewRow {
  row: number; // 1-based data row
  values: Record<string, string>;
  errors: string[];
  duplicates: { id: number; memberNo: string; displayName: string; reason: string }[];
  suggested: 'create' | 'skip' | 'update';
  /** 1.0.7 FA-10: what the import will do besides the plain fields, e.g. "Membership expires 2026-12-31", "Level Paid annual", "Note: 2025: Board". */
  effects: string[];
}
export interface ImportPreview { columns: string[]; mapping: ImportMapping; rows: ImportPreviewRow[]; totalRows: number }
export interface ImportDecision { row: number; action: 'create' | 'skip' | 'update'; personId?: number }
export interface ImportResult { created: number; updated: number; skipped: number; failed: { row: number; error: string }[] }