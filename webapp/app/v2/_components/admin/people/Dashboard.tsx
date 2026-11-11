'use client';

import { useState } from 'react';
import { ClipboardCopy } from 'lucide-react';
import type { MembershipDashboard } from '@/lib/personTypes';
import { card, ErrorState, SectionTitle } from '@/app/v2/_components/flows/ui';
import { formatDate } from '@/app/v2/_components/flows/format';
import { plural } from '../shared';
import { LEVEL_COLOUR, LevelDot } from '../../people/bits';
import { smallBtn } from '../membership/common';
import { NO_FILTERS, sameFilters, type PeopleFilters } from './common';

/* Feature 8 (dashboard): numbers that are also shortcuts. Each tile sets the same filters the filter row shows. */

type FollowUp = MembershipDashboard['dueSoon'][number];
interface Tile {
  key: string;
  label: string;
  value: number;
  /** The filters the tile turns on. */
  set: Partial<PeopleFilters> | null;
  accent?: string;
  /** Says what the number counts. */
  hint?: string;
}

export function DashboardStrip({
  result,
  filters,
  onFilters,
  termsFilterable,
  incomplete,
  onOpen,
}: {
  result: { data?: MembershipDashboard | null; error: Error | null; refetch: () => void };
  filters: PeopleFilters;
  onFilters: (f: PeopleFilters) => void;
  /** False until the list carries each person’s terms status: that tile then only counts. */
  termsFilterable: boolean;
  /** People with a required detail empty, counted from the list (null while it loads). */
  incomplete: number | null;
  onOpen: (id: number) => void;
}) {
  const { data: d } = result;
  if (result.error) return <ErrorState title="The dashboard didn’t load" error={result.error} onRetry={result.refetch} />;
  if (d === null) return null; // not an admin
  if (!d)
    return (
      <div aria-hidden className="grid animate-pulse grid-cols-2 gap-2 sm:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-[84px] rounded-[var(--radius-m)] bg-[var(--bg-sunken)]" />
        ))}
      </div>
    );

  const tiles: Tile[] = [
    { key: 'active', label: 'Active members', value: d.totalActive, set: { state: 'active' }, accent: 'var(--moss)', hint: 'Current, due soon, overdue, lifetime or waived' },
    { key: 'pending', label: 'Pending approval', value: d.byState.pending ?? 0, set: { state: 'pending' }, accent: 'var(--st-due-ink)' },
    { key: 'due', label: 'Due soon', value: d.byState.due_soon, set: { state: 'due_soon' }, accent: 'var(--honey)' },
    { key: 'overdue', label: 'Overdue', value: d.byState.overdue, set: { state: 'overdue' }, accent: 'var(--clay)' },
    { key: 'lapsed', label: 'Lapsed', value: d.byState.lapsed, set: { state: 'lapsed' }, accent: 'var(--clay-ink)' },
    { key: 'new', label: 'New this month', value: d.newThisMonth, set: { newThisMonth: true }, accent: 'var(--forest)' },
    { key: 'terms', label: 'No terms this year', value: d.termsNotAcceptedThisYear, set: termsFilterable ? { noTerms: true } : null, accent: 'var(--lichen)' },
    ...(incomplete === null ? [] : [{ key: 'incomplete', label: 'Profile incomplete', value: incomplete, set: { incomplete: true }, accent: 'var(--honey)' } satisfies Tile]),
  ];
  const isOn = (t: Tile) => !!t.set && sameFilters({ ...NO_FILTERS, ...t.set }, filters);
  const press = (t: Tile) => t.set && onFilters(isOn(t) ? NO_FILTERS : { ...NO_FILTERS, ...t.set });
  const total = d.byLevel.reduce((n, l) => n + l.count, 0);

  return (
    <section aria-labelledby="people-dash" className="flex flex-col gap-3">
      <SectionTitle id="people-dash">Membership at a glance</SectionTitle>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map((t) => {
          const body = (
            <>
              <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: t.accent }} />
              <span className="num block text-[28px] leading-none font-bold [font-stretch:87.5%]">{t.value.toLocaleString('en-CA')}</span>
              <span className="mt-1.5 block text-[13px] leading-tight text-[var(--ink-2)]">{t.label}</span>
              {t.hint && <span id={`people-dash-${t.key}-hint`} className="mt-0.5 block text-xs leading-tight text-[var(--ink-2)]">{t.hint}</span>}
            </>
          );
          const base = 'relative block w-full overflow-hidden rounded-[var(--radius-m)] border bg-[var(--surface)] px-3.5 pt-4 pb-3 text-left';
          return (
            <li key={t.key}>
              {t.set ? (
                <button
                  type="button"
                  aria-pressed={isOn(t)}
                  aria-label={`${t.label}: ${t.value}`}
                  aria-describedby={t.hint ? `people-dash-${t.key}-hint` : undefined}
                  onClick={() => press(t)}
                  className={`press ${base} [--press-scale:0.98] hover:bg-[var(--bg)] ${isOn(t) ? 'border-[var(--forest)] shadow-[inset_0_0_0_1px_var(--forest)]' : 'border-[var(--line)]'}`}
                >
                  {body}
                </button>
              ) : (
                <div className={`${base} border-[var(--line)]`}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      {total > 0 && (
        <div className={`${card} p-3.5`}>
          <p className="mb-2 text-[13px] font-semibold text-[var(--ink-2)]">By level</p>
          <div role="img" aria-label={`People by level: ${d.byLevel.map((l) => `${l.name} ${l.count}`).join(', ')}`} className="flex h-2.5 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
            {d.byLevel.filter((l) => l.count > 0).map((l) => (
              <span key={l.code} style={{ flexGrow: l.count, background: LEVEL_COLOUR[l.colour] }} className="min-w-1 border-r border-[var(--surface)] last:border-r-0" />
            ))}
          </div>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {d.byLevel.map((l) => {
              const on = filters.level === l.code;
              return (
                <li key={l.code}>
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={`${l.name}, ${plural(l.count, 'person', 'people')}`}
                    onClick={() => onFilters(on ? { ...filters, level: '' } : { ...filters, level: l.code })}
                    className={`press flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold ${on ? 'border-transparent bg-[var(--accent)] text-[var(--on-accent)]' : 'border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--bg-sunken)]'}`}
                  >
                    <LevelDot colour={l.colour} size={9} />
                    {l.name}
                    <span className="num font-normal opacity-80">{l.count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <FollowUpPanel dueSoon={d.dueSoon} lapsed={d.lapsed} pending={d.pendingList ?? []} onOpen={onOpen} />
    </section>
  );
}

/** Renewal follow-up: who to write to. Stands in for renewal reminders until membership emails exist. */
export function FollowUpPanel({ dueSoon, lapsed, pending = [], onOpen }: { dueSoon: FollowUp[]; lapsed: FollowUp[]; pending?: FollowUp[]; onOpen: (id: number) => void }) {
  const [tab, setTab] = useState<'due' | 'lapsed' | 'pending'>('due');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  if (dueSoon.length === 0 && lapsed.length === 0 && pending.length === 0) return null;
  const rows = tab === 'due' ? dueSoon : tab === 'lapsed' ? lapsed : pending;
  const emails = [...new Set(rows.map((r) => r.email).filter((e): e is string => !!e))];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      setNote({ ok: true, text: `Copied ${plural(emails.length, 'email address', 'email addresses')}.` });
    } catch {
      setNote({ ok: false, text: 'The emails were not copied. Select them from the list and copy by hand.' });
    }
  };
  const tabs = [
    ['due', `Due soon (${dueSoon.length})`],
    ['lapsed', `Lapsed (${lapsed.length})`],
    ['pending', `Pending (${pending.length})`],
  ] as const;

  return (
    <div className={`${card} p-3.5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[15px] font-bold">Renewal follow-up</h3>
        <div role="group" aria-label="Follow up with" className="flex gap-1">
          {tabs.map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={tab === k}
              onClick={() => {
                setTab(k);
                setNote(null);
              }}
              className={`press min-h-11 rounded-full px-3.5 text-sm font-semibold ${tab === k ? 'bg-[var(--accent)] text-[var(--on-accent)]' : 'border border-[var(--line)] bg-[var(--surface)]'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="mt-2 text-[15px] text-[var(--ink-2)]">{tab === 'due' ? 'No memberships expire in the next 30 days.' : tab === 'lapsed' ? 'No one has lapsed.' : 'No one is waiting for approval.'}</p>
      ) : (
        <ul aria-label={tab === 'due' ? 'Due soon' : tab === 'lapsed' ? 'Lapsed' : 'Pending'} className="mt-2 max-h-56 divide-y divide-[var(--line)] overflow-y-auto">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-1.5">
              <button type="button" onClick={() => onOpen(r.id)} className="press min-h-11 min-w-0 flex-1 text-left">
                <span className="block truncate text-[15px] font-semibold">{r.displayName}</span>
                <span className="block truncate text-sm text-[var(--ink-2)]">
                  {r.email ?? 'No email'}, {r.nextPayDue ? `${tab === 'lapsed' ? 'expired' : 'expires'} ${formatDate(r.nextPayDue)}` : 'no expiry date yet'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={copy} disabled={emails.length === 0} className={smallBtn}>
          <ClipboardCopy size={16} aria-hidden />
          Copy emails
        </button>
        <p aria-live="polite" className={`text-sm ${note && !note.ok ? 'font-semibold text-[var(--clay-ink)]' : 'text-[var(--ink-2)]'}`}>
          {note?.text ?? (emails.length === 0 ? 'No one here has an email address on file.' : '')}
        </p>
      </div>
    </div>
  );
}
