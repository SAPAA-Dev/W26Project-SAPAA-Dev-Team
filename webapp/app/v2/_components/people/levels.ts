import { DEFAULT_MEMBERSHIP_LEVELS, type MembershipLevel } from '@/lib/personTypes';

/** The five starting levels (Frank's table: calendar-year memberships that need approval; lifetime never expires), used while the real list loads or when it cannot be read, so a picker is never empty. */
const NAMES: Record<string, string> = { paid_annual: 'Paid annual', in_kind_annual: 'In-kind annual', lifetime: 'Lifetime', invited_guest: 'Invited guest', goa_staff: 'GoA staff' };
export const DEFAULT_LEVELS: MembershipLevel[] = DEFAULT_MEMBERSHIP_LEVELS.map((code, i) => ({
  code,
  name: NAMES[code],
  description: null,
  renewalMode: code === 'lifetime' ? 'never' : 'calendar_year',
  renewalMonths: null,
  graceDays: 30,
  requiresApproval: true,
  active: true,
  shownInRoster: true,
  colour: 'forest',
  sortOrder: i,
  memberCount: 0,
}));
