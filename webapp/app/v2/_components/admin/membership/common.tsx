'use client';

import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Briefcase, Heart, Home, Sparkles, Users, type LucideIcon } from 'lucide-react';
import type { GroupKind } from '@/lib/personTypes';
import { invalidate } from '@/app/v2/_lib/useApi';

/* Membership settings: small pieces the three tabs share. */

export const GROUP_KIND_LABEL: Record<GroupKind, string> = { committee: 'Committee', team: 'Team', interest: 'Interest group', household: 'Household', other: 'Other' };
export const GROUP_KIND_ICON: Record<GroupKind, LucideIcon> = { committee: Briefcase, team: Users, interest: Heart, household: Home, other: Sparkles };
export const GROUP_KINDS = Object.keys(GROUP_KIND_LABEL) as GroupKind[];

/** Settings changed: the People page, the person sheets, /v2/me and the roster read them, so they reload. */
export function refreshMembership() {
  ['membership:', 'admin:people', 'admin:person:', 'roster', 'my-'].forEach(invalidate);
}

/** "Fen Survey Team" -> "fen_survey_team": the key a level or field gets from its name (a-z, 0-9, _; starts with a letter; at most 40). */
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^[^a-z]+/, '')
    .replace(/_+$/, '')
    .slice(0, 40);
export const KEY_PATTERN = /^[a-z][a-z0-9_]{1,39}$/;

export function Tag({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'warn' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${
        tone === 'warn' ? 'border border-[var(--honey)] bg-[var(--surface)] text-[var(--st-due-ink)]' : 'bg-[var(--bg-sunken)] text-[var(--ink-2)]'
      }`}
    >
      {children}
    </span>
  );
}

export const smallBtn =
  'press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius-m)] border border-[var(--line)] bg-[var(--surface)] px-3.5 text-[15px] font-semibold text-[var(--ink)] hover:bg-[var(--bg-sunken)] disabled:cursor-not-allowed disabled:opacity-45';

/** Move up and down: buttons, so a keyboard or a screen reader can reorder without dragging. */
export function MoveButtons({ name, first, last, busy, onUp, onDown }: { name: string; first: boolean; last: boolean; busy?: boolean; onUp: () => void; onDown: () => void }) {
  const cls = 'press grid size-11 place-items-center rounded-full text-[var(--ink-2)] hover:bg-[var(--bg-sunken)] hover:text-[var(--ink)] disabled:opacity-30';
  return (
    <span className="flex shrink-0 items-center">
      <button type="button" onClick={onUp} disabled={first || busy} aria-label={`Move ${name} up`} className={cls}>
        <ArrowUp size={18} aria-hidden />
      </button>
      <button type="button" onClick={onDown} disabled={last || busy} aria-label={`Move ${name} down`} className={cls}>
        <ArrowDown size={18} aria-hidden />
      </button>
    </span>
  );
}

/** Swap two neighbours and return the new order. */
export function moved<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
