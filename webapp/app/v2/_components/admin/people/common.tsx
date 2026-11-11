'use client';

import { invalidate } from '@/app/v2/_lib/useApi';
import { edmontonToday } from '@/lib/dates';
import type { IdentityAction, MembershipStatus, PersonSummary, PersonType } from '@/lib/personTypes';
import { Field, fieldAria, inputCls } from '@/app/v2/_components/flows/ui';

/* US 1.0.7 (F016): helpers the admin People page and its sheets share. */

export type Ref = { id: number; memberNo: string; displayName: string };
export const who = (p: Ref) => `${p.displayName} (${p.memberNo})`;
export const REASON_MAX = 500;
export const NAME_MAX = 29;

export const ACTION_WORDS: Record<IdentityAction, string> = {
  merge: 'Merged people',
  undo: 'Undid a change',
  detach_login: 'Moved a login to a new person',
  assign_reports: 'Gave reports by typed email or name',
  create: 'Created this person',
  branch: 'Branched a new person',
  membership: 'Changed the membership',
  super_user: 'Changed Super-User access',
};

export function refreshPeople() {
  invalidate('admin:people');
  invalidate('admin:person:');
  invalidate('membership:');
}

/* ---------- the People page filters (a saved view stores exactly these) ---------- */

export interface PeopleFilters {
  type: '' | PersonType;
  /** A level code. */
  level: string;
  /** 'active' = anyone whose membership is open: current, due soon, overdue, lifetime or waived. */
  state: '' | 'active' | MembershipStatus['state'];
  /** A group id as text. */
  group: string;
  noLogin: boolean;
  newThisMonth: boolean;
  noTerms: boolean;
  /** 1.0.7 FA-8: a required detail is empty. */
  incomplete: boolean;
}
export const NO_FILTERS: PeopleFilters = { type: '', level: '', state: '', group: '', noLogin: false, newThisMonth: false, noTerms: false, incomplete: false };
export const isFiltering = (f: PeopleFilters) => (Object.keys(NO_FILTERS) as (keyof PeopleFilters)[]).some((k) => f[k] !== NO_FILTERS[k]);
export const sameFilters = (a: PeopleFilters, b: PeopleFilters) => (Object.keys(NO_FILTERS) as (keyof PeopleFilters)[]).every((k) => a[k] === b[k]);
/** Pending is not open: it waits for an admin to approve it. */
const OPEN_STATES: MembershipStatus['state'][] = ['current', 'due_soon', 'overdue', 'lifetime', 'waived'];
/** The list returns "acceptedTermsThisYear" when the server provides it; until then the No terms tile only counts. */
type WithTerms = PersonSummary & { acceptedTermsThisYear?: boolean };
export const termsKnown = (people: PersonSummary[]) => people.some((p) => typeof (p as WithTerms).acceptedTermsThisYear === 'boolean');

/** `inGroup` is the member ids of the chosen group (null while it loads or when no group is chosen). `month` is the Edmonton month (YYYY-MM), as the dashboard counts it. */
export function passes(p: PersonSummary, f: PeopleFilters, inGroup: Set<number> | null, month: string): boolean {
  if (f.type && p.personType !== f.type) return false;
  if (f.level && p.membership.type !== f.level) return false;
  if (f.state === 'active' ? !OPEN_STATES.includes(p.membership.state) : f.state && p.membership.state !== f.state) return false;
  if (f.group && inGroup && !inGroup.has(p.id)) return false;
  if (f.noLogin && p.logins.length > 0) return false;
  if (f.newThisMonth && !edmontonToday(new Date(p.createdAt)).startsWith(month)) return false;
  if (f.noTerms && (p as WithTerms).acceptedTermsThisYear !== false) return false;
  if (f.incomplete && (p.mergedInto || (p.missingRequired ?? []).length === 0)) return false;
  return true;
}

export const matches = (p: PersonSummary, term: string) =>
  !term ||
  p.displayName.toLowerCase().includes(term) ||
  p.memberNo.toLowerCase().includes(term) ||
  (p.contactEmail ?? '').toLowerCase().includes(term) ||
  p.logins.some((l) => (l.email ?? '').toLowerCase().includes(term));

export function ReasonField({ id, value, onChange, disabled }: { id: string; value: string; onChange: (v: string) => void; disabled: boolean }) {
  return (
    <Field id={id} label="Reason" required hint="Saved in the history with your email." counter={`${value.length}/${REASON_MAX}`}>
      <textarea
        {...fieldAria(id, null, true)}
        value={value}
        maxLength={REASON_MAX}
        rows={3}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`${inputCls} py-2.5`}
      />
    </Field>
  );
}
