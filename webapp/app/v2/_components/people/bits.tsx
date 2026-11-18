'use client';

import type { ReactNode } from 'react';
import { AlertCircle, Building2, CalendarClock, CircleCheck, CircleDashed, CircleMinus, CircleX, Clock3, Hourglass, Infinity as InfinityIcon, ShieldCheck, TriangleAlert, UserRound, Users, type LucideIcon } from 'lucide-react';
import type { LevelColour, MembershipStatus, MembershipType, PersonActionResult, PersonType } from '@/lib/personTypes';
import { formatDate, initials } from '@/app/v2/_components/flows/format';
import { HEADING } from '@/app/v2/_components/sites/ui';

/* US 1.0.7 (F016): the small pieces the admin People page, /v2/me and /v2/members all draw the same way. */

export const TYPE_LABEL: Record<PersonType, string> = { individual: 'Individual', household: 'Household', organization: 'Organization' };
export const TYPE_HELP: Record<PersonType, string> = {
  individual: 'One human being',
  household: 'A family unit, with one membership',
  organization: 'An external organization that is registered',
};
const TYPE_ICON: Record<PersonType, LucideIcon> = { individual: UserRound, household: Users, organization: Building2 };

export const MEMBERSHIP_LABEL: Record<MembershipType, string> = {
  paid_annual: 'Paid annual',
  in_kind_annual: 'In-kind annual',
  lifetime: 'Lifetime',
  invited_guest: 'Invited guest',
  goa_staff: 'GoA staff',
};

/** The level's own name when the server sent it, else the label of one of the five starting levels, else the code. */
export const levelLabel = (m: Pick<MembershipStatus, 'type' | 'levelName'>): string | null => m.levelName ?? (m.type ? (MEMBERSHIP_LABEL[m.type] ?? m.type) : null);

/** Level colours are forest tokens. They only ever colour a dot and a border: the level name is always written in --ink. */
export const LEVEL_COLOUR: Record<LevelColour, string> = {
  forest: 'var(--forest)',
  sage: 'var(--moss)',
  honey: 'var(--honey)',
  clay: 'var(--clay)',
  sky: 'var(--level-sky)', // a calm blue, 4.9:1 on the paper surface
  stone: 'var(--level-stone)',
};
export const LEVEL_COLOURS = Object.keys(LEVEL_COLOUR) as LevelColour[];
export const LEVEL_COLOUR_NAME: Record<LevelColour, string> = { forest: 'Forest', sage: 'Sage', honey: 'Honey', clay: 'Clay', sky: 'Sky', stone: 'Stone' };

export function LevelDot({ colour, size = 10 }: { colour: LevelColour | null | undefined; size?: number }) {
  return <span aria-hidden style={{ width: size, height: size, background: LEVEL_COLOUR[colour ?? 'forest'] }} className="inline-block shrink-0 rounded-full ring-1 ring-[rgba(18,42,28,0.28)]" />;
}

/** A level as a chip: colour dot and border, name in ink. */
export function LevelChip({ name, colour, dark = false }: { name: string; colour: LevelColour | null | undefined; dark?: boolean }) {
  const c = LEVEL_COLOUR[colour ?? 'forest'];
  return dark ? (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[13px] font-bold whitespace-nowrap text-[var(--birch)]">
      <span aria-hidden style={{ background: c }} className="size-2.5 rounded-full ring-1 ring-white/60" />
      {name}
    </span>
  ) : (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-bold whitespace-nowrap text-[var(--ink)]"
      style={{ borderColor: `color-mix(in srgb, ${c} 60%, var(--line))`, background: `color-mix(in srgb, ${c} 12%, var(--surface))` }}
    >
      <LevelDot colour={colour} size={8} />
      {name}
    </span>
  );
}

/** The level chip for a person's membership, or nothing when they have no level. */
export function MemberLevelChip({ membership, dark }: { membership: MembershipStatus; dark?: boolean }) {
  const name = levelLabel(membership);
  return name ? <LevelChip name={name} colour={membership.levelColour} dark={dark} /> : null;
}

/** An inline error. role="alert" so a screen reader hears it when it appears. */
export function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-1.5 text-[15px] font-semibold text-[var(--clay-ink)]">
      <AlertCircle size={16} aria-hidden className="mt-0.5 shrink-0" />
      {children}
    </p>
  );
}

type State = MembershipStatus['state'];
export const STATE_LABEL: Record<State, string> = {
  pending: 'Pending',
  current: 'Current',
  due_soon: 'Due soon',
  overdue: 'Overdue',
  lapsed: 'Lapsed',
  waived: 'Waived',
  lifetime: 'Lifetime',
  none: 'No membership',
};
export const STATE_ORDER = Object.keys(STATE_LABEL) as State[];
const STATE_ICON: Record<State, LucideIcon> = {
  pending: Hourglass,
  current: CircleCheck,
  due_soon: Clock3,
  overdue: TriangleAlert,
  lapsed: CircleX,
  waived: CircleMinus,
  lifetime: InfinityIcon,
  none: CircleDashed,
};
/** Text colour on the surface colour (4.5:1; never put these small inks on birch-2) and the dot colour on the dark card. The label is always written out. */
const STATE_INK: Record<State, string> = {
  pending: 'var(--st-due-ink)',
  current: 'var(--st-recent-ink)',
  due_soon: 'var(--st-due-ink)',
  overdue: 'var(--st-overdue-ink)',
  lapsed: 'var(--st-overdue-ink)',
  waived: 'var(--st-never-ink)',
  lifetime: 'var(--st-recent-ink)',
  none: 'var(--st-never-ink)',
};
const STATE_DOT: Record<State, string> = {
  pending: 'var(--honey)',
  current: 'var(--moss)',
  due_soon: 'var(--honey)',
  overdue: 'var(--clay)',
  lapsed: 'var(--clay)',
  waived: 'var(--sage)',
  lifetime: 'var(--moss)',
  none: 'var(--lichen)',
};

/** A failed or thrown server action as one user-facing message. */
export async function run<T>(call: () => Promise<PersonActionResult<T>>, fallback: string): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const r = await call();
    return r.success ? { ok: true, data: (r as { data: T }).data } : { ok: false, error: r.error || fallback };
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.message ? e.message : fallback };
  }
}

/** The photo, or initials on honey when there is none. Decorative: the name is always written next to it. */
export function Avatar({ name, url, size = 44, ring = false }: { name: string; url?: string | null; size?: number; ring?: boolean }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) };
  const cls = `grid shrink-0 place-items-center overflow-hidden rounded-full font-bold ${ring ? 'ring-4 ring-[var(--bg)]' : ''}`;
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed URL, not an optimizable asset
    <img src={url} alt="" aria-hidden style={style} className={`${cls} object-cover`} />
  ) : (
    <span aria-hidden style={style} className={`${cls} bg-[var(--honey)] text-[var(--canopy)]`}>
      {initials(name)}
    </span>
  );
}

export function TypeBadge({ type, dark = false }: { type: PersonType; dark?: boolean }) {
  const Icon = TYPE_ICON[type];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap ${
        dark ? 'border border-[var(--sage)]/50 text-[var(--birch)]' : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]'
      }`}
    >
      <Icon size={13} aria-hidden />
      {TYPE_LABEL[type]}
    </span>
  );
}

export function MembershipChip({ state, dark = false }: { state: State; dark?: boolean }) {
  const Icon = STATE_ICON[state];
  return dark ? (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[13px] font-bold whitespace-nowrap text-[var(--birch)]">
      <span aria-hidden className="size-2 rounded-full" style={{ background: STATE_DOT[state] }} />
      {STATE_LABEL[state]}
    </span>
  ) : (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2 py-0.5 text-xs font-bold whitespace-nowrap"
      style={{ color: STATE_INK[state] }}
    >
      <Icon size={13} aria-hidden />
      {STATE_LABEL[state]}
    </span>
  );
}

/** "November 2026" from an ISO date or timestamp. */
export const monthYear = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** "Membership expires Dec 31, 2026", "Waived", "Pending", and so on, in words. */
export function nextPayText(m: MembershipStatus): string {
  if (m.state === 'pending') return 'Waiting for an admin to approve this membership.';
  if (m.state === 'lifetime') return 'Lifetime member. Nothing to pay.';
  if (m.state === 'none') return 'No membership recorded yet.';
  if (m.waived) return 'Waived. No expiry date applies.';
  if (m.nextPayDue) {
    if (m.state === 'lapsed') return `Membership expired ${formatDate(m.nextPayDue)}. It has lapsed.`;
    return `${m.state === 'overdue' ? 'Membership expired' : 'Membership expires'} ${formatDate(m.nextPayDue)}.`;
  }
  return 'No expiry date recorded.';
}

/** Role of a person in SIR-SAPAA, from the logins. A Super-User flag without an approved admin login has no effect, so it reads as Member. */
export type RoleName = 'Member' | 'Administrator' | 'Super-User';
export const roleOf = (sirRole: 'member' | 'administrator' | 'super_user'): RoleName => (sirRole === 'super_user' ? 'Super-User' : sirRole === 'administrator' ? 'Administrator' : 'Member');

export function RoleChip({ role }: { role: RoleName }) {
  const Icon = role === 'Member' ? UserRound : ShieldCheck;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-0.5 text-sm font-bold text-[var(--ink)]">
      <Icon size={14} aria-hidden />
      {role}
    </span>
  );
}

/**
 * The membership card: member number large and mono, type, membership state, next pay or waived.
 * No QR code. Dark canopy so it reads as one object on the paper page, with the spruce skyline as its one detail.
 */
export function MemberCard({
  memberNo,
  displayName,
  personType,
  membership,
  photoUrl,
  groups,
  footer,
}: {
  memberNo: string;
  displayName: string;
  personType: PersonType;
  membership: MembershipStatus;
  photoUrl?: string | null;
  /** Committees and teams the person is in (only those they may see). */
  groups?: { name: string; role: string | null }[];
  footer?: ReactNode;
}) {
  return (
    <article
      aria-label={`Membership card for ${displayName}`}
      className="relative overflow-hidden rounded-[var(--radius-l)] p-5 text-[var(--birch)] shadow-[0_1px_2px_rgba(18,42,28,0.1),0_14px_34px_rgba(18,42,28,0.22)] md:p-6"
      style={{ background: 'radial-gradient(120% 100% at 100% 0%, var(--forest-2) 0%, var(--forest) 38%, var(--canopy) 100%)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow">SAPAA member</p>
        <TypeBadge type={personType} dark />
      </div>
      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-[var(--sage)] uppercase">Member no.</p>
          <p className="mt-0.5 font-mono text-[26px] leading-tight font-bold tracking-[0.04em] break-all sm:text-[32px] md:text-[36px]">{memberNo}</p>
        </div>
        <Avatar name={displayName} url={photoUrl} size={56} />
      </div>
      <p style={HEADING} className="mt-3 truncate text-xl font-bold">
        {displayName}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <MembershipChip state={membership.state} dark />
        {levelLabel(membership) && (membership.levelColour ? <MemberLevelChip membership={membership} dark /> : <span className="text-[15px] font-semibold">{levelLabel(membership)}</span>)}
      </div>
      <p className="mt-2 flex items-center gap-2 text-[15px] text-[var(--sage)]">
        <CalendarClock size={16} aria-hidden className="shrink-0" />
        {nextPayText(membership)}
      </p>
      {membership.memberSince && <p className="mt-1 text-[15px] text-[var(--sage)]">Member since {monthYear(membership.memberSince!)}</p>}
      {groups && groups.length > 0 && (
        <ul aria-label="Groups" className="mt-3 flex flex-wrap gap-1.5">
          {groups.map((g) => (
            <li key={g.name} className="rounded-full border border-[var(--sage)]/50 px-2.5 py-0.5 text-[13px] font-semibold text-[var(--birch)]">
              {g.name}
              {g.role && <span className="font-normal text-[var(--sage)]"> · {g.role}</span>}
            </li>
          ))}
        </ul>
      )}
      {footer}
      <div aria-hidden className="hairline-treeline mt-5" />
    </article>
  );
}
