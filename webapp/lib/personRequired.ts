// US 1.0.7 FA-8: Frank's annex lists what a complete person record has. Pure, so the list, the sheet and /v2/me share it.
import type { LevelRenewalMode, MembershipStatus, PersonAddress, PersonEmail, PersonType } from '@/lib/personTypes';

export interface RequiredProfile {
  personType: PersonType | null;
  firstName: string | null;
  lastName: string | null;
  emails: Pick<PersonEmail, 'email'>[];
  address: Pick<PersonAddress, 'street' | 'city'>;
}

/** The label of each required detail; also the start of the message "<label> is required." */
export const REQUIRED_LABELS = {
  personType: 'Person type',
  level: 'Membership level',
  expiry: 'Membership expiry',
  firstName: 'First name',
  lastName: 'Last name',
  email: 'Email',
  street: 'Street address',
  city: 'City',
  terms: 'Terms accepted this year',
} as const;

const blank = (value: string | null | undefined) => !value || value.trim() === '';

/**
 * Labels of the required details that are empty, in a fixed order. Households and organizations need a display
 * name only (always set), not first and last name. The expiry is needed unless waived or the level never expires.
 * The level's renewal mode decides that, not the shown state: a Pending lifetime member needs no expiry (1.0.7 R-F13).
 * Without a renewal mode (a row read without its level) the lifetime state is used.
 * Creating a person still needs only a name; this list is a reminder, not a gate.
 */
export function missingRequired(
  profile: RequiredProfile,
  membership: Pick<MembershipStatus, 'type' | 'nextPayDue' | 'waived' | 'state'> & { renewalMode?: LevelRenewalMode | null },
  termsAcceptedThisYear: boolean
): string[] {
  const missing: string[] = [];
  const neverExpires = membership.renewalMode ? membership.renewalMode === 'never' : membership.state === 'lifetime';
  if (!profile.personType) missing.push(REQUIRED_LABELS.personType);
  if (!membership.type) missing.push(REQUIRED_LABELS.level);
  else if (!membership.waived && !neverExpires && !membership.nextPayDue) missing.push(REQUIRED_LABELS.expiry);
  if ((profile.personType ?? 'individual') === 'individual') {
    if (blank(profile.firstName)) missing.push(REQUIRED_LABELS.firstName);
    if (blank(profile.lastName)) missing.push(REQUIRED_LABELS.lastName);
  }
  if (profile.emails.length === 0) missing.push(REQUIRED_LABELS.email);
  if (blank(profile.address.street)) missing.push(REQUIRED_LABELS.street);
  if (blank(profile.address.city)) missing.push(REQUIRED_LABELS.city);
  if (!termsAcceptedThisYear) missing.push(REQUIRED_LABELS.terms);
  return missing;
}
