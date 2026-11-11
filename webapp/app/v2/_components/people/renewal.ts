import type { LevelRenewalMode, MembershipLevel, MembershipStatus } from '@/lib/personTypes';

/* US 1.0.7 FA-4: the date a Renew button will set, worked out the way the server does it, on the Edmonton calendar.
   The server decides the real date; this only tells the admin what to expect on the button. */

export const todayEdmonton = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Edmonton' });

type LevelRule = Pick<MembershipLevel, 'renewalMonths' | 'graceDays'> & { renewalMode?: LevelRenewalMode };

export const modeOf = (l: LevelRule): LevelRenewalMode => l.renewalMode ?? (l.renewalMonths === null ? 'never' : 'months');

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

function addMonths(from: string, months: number): string {
  const d = utc(from);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return iso(d);
}

/** The expiry date after Renew, or null when the level never expires. */
export function renewTarget(level: LevelRule, m: Pick<MembershipStatus, 'nextPayDue'>, today = todayEdmonton()): string | null {
  const mode = modeOf(level);
  if (mode === 'never') return null;
  const due = m.nextPayDue;
  if (mode === 'months') return addMonths(due && due > today ? due : today, level.renewalMonths ?? 12);
  // calendar_year: a membership that is still open (future, or inside its grace days) moves to Dec 31 of the next year.
  const open = !!due && iso(new Date(utc(due).getTime() + level.graceDays * 86_400_000)) >= today;
  if (open) return `${Number(due.slice(0, 4)) + 1}-12-31`;
  const year = Number(today.slice(0, 4));
  return `${today >= `${year}-07-01` ? year + 1 : year}-12-31`;
}
