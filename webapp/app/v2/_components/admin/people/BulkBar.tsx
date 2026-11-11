'use client';

import { useId, useState } from 'react';
import { Download, FileCheck2, Layers, Loader2, RefreshCw, UserMinus, UserPlus, X } from 'lucide-react';
import type { BulkAction, BulkResult, PersonSummary } from '@/lib/personTypes';
import { GROUPS_ENABLED } from '@/lib/membershipFeatures';
import { edmontonToday } from '@/lib/dates';
import { bulkAction, exportPeopleCsv, listGroups, listLevels } from '@/utils/membership-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { btn, Field, fieldAria, inputCls, Sheet } from '@/app/v2/_components/flows/ui';
import { downloadFile, plural, toast } from '../shared';
import { Alert, run } from '../../people/bits';
import { DEFAULT_LEVELS } from '../../people/levels';
import { refreshPeople } from './common';

/* Feature 9 (bulk actions): Select mode's sticky bar. Every action runs on the server for each id and reports per-person failures. */

type Kind = 'set_level' | 'renew' | 'add_to_group' | 'remove_from_group' | 'record_terms';
const TITLES: Record<Kind, string> = {
  set_level: 'Set level',
  renew: 'Renew',
  add_to_group: 'Add to group',
  remove_from_group: 'Remove from group',
  record_terms: 'Record terms',
};

export function BulkBar({ selected, people, onClear, onExit }: { selected: number[]; people: PersonSummary[]; onClear: () => void; onExit: () => void }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const n = selected.length;
  const icons = { set_level: Layers, renew: RefreshCw, add_to_group: UserPlus, remove_from_group: UserMinus, record_terms: FileCheck2 } as const;

  const exportSelected = async () => {
    setExporting(true);
    setError(null);
    const r = await run(() => exportPeopleCsv(selected), 'The people were not exported. Try again.');
    setExporting(false);
    if (!r.ok) return setError(r.error);
    downloadFile(r.data.filename, r.data.csv, 'text/csv;charset=utf-8');
    toast(`${plural(n, 'person', 'people')} exported as ${r.data.filename}.`);
  };

  return (
    <div
      role="region"
      aria-label="Actions for selected people"
      className="sticky z-30 mt-4 flex flex-col gap-2 rounded-[var(--radius-l)] bg-[var(--canopy)] p-3 text-[var(--birch)] shadow-[0_8px_28px_rgba(10,24,16,0.35)]"
      style={{ bottom: 'calc(var(--nav-clear) + 12px)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="num pl-1 text-[15px] font-bold" aria-live="polite">
          {n === 0 ? 'Select people to act on' : `${plural(n, 'person', 'people')} selected`}
        </p>
        <div className="flex items-center">
          {n > 0 && (
            <button type="button" onClick={onClear} className="press min-h-11 rounded-full px-3 text-sm font-semibold underline underline-offset-2">
              Clear
            </button>
          )}
          <button type="button" onClick={onExit} aria-label="Done selecting" className="press grid size-11 place-items-center rounded-full hover:bg-white/10">
            <X size={20} aria-hidden />
          </button>
        </div>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-0.5">
        {(Object.keys(TITLES) as Kind[]).filter((k) => GROUPS_ENABLED || (k !== 'add_to_group' && k !== 'remove_from_group')).map((k) => {
          const Icon = icons[k];
          return (
            <button key={k} type="button" disabled={n === 0} onClick={() => setKind(k)} className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-[var(--sage)]/50 px-3.5 text-sm font-semibold whitespace-nowrap disabled:opacity-40">
              <Icon size={15} aria-hidden />
              {TITLES[k]}
            </button>
          );
        })}
        <button type="button" disabled={n === 0 || exporting} onClick={exportSelected} className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-[var(--honey)] px-3.5 text-sm font-bold whitespace-nowrap text-[var(--canopy)] disabled:opacity-40">
          {exporting ? <Loader2 size={15} aria-hidden className="animate-spin" /> : <Download size={15} aria-hidden />}
          Export selected
        </button>
      </div>
      {error && (
        <p role="alert" className="rounded-[var(--radius-s)] bg-[var(--surface)] p-2 text-[15px] font-semibold text-[var(--clay-ink)]">
          {error}
        </p>
      )}
      {kind && <BulkSheet kind={kind} selected={selected} people={people} onClose={() => setKind(null)} onDone={onClear} />}
    </div>
  );
}

function BulkSheet({ kind, selected, people, onClose, onDone }: { kind: Kind; selected: number[]; people: PersonSummary[]; onClose: () => void; onDone: () => void }) {
  const uid = useId();
  const levels = useApi('membership:levels:all', () => listLevels(true));
  const groups = useApi(GROUPS_ENABLED ? 'membership:groups' : null, () => listGroups(true));
  const [level, setLevel] = useState('');
  const [due, setDue] = useState('');
  const [groupId, setGroupId] = useState('');
  const [role, setRole] = useState('');
  const [year, setYear] = useState(edmontonToday().slice(0, 4));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BulkResult | null>(null);
  const n = selected.length;
  const nameOf = (id: number) => people.find((p) => p.id === id)?.displayName ?? `Person ${id}`;

  const levelOptions = (levels.data ?? DEFAULT_LEVELS).filter((l) => l.active);
  const groupOptions = (groups.data ?? []).filter((g) => !g.archived);
  const ready = kind === 'set_level' ? true : kind === 'add_to_group' || kind === 'remove_from_group' ? groupId !== '' : kind === 'record_terms' ? /^\d{4}$/.test(year) : true;

  const action = (): BulkAction => {
    switch (kind) {
      case 'set_level':
        // A blank expiry is left out, so the server keeps each person's date (or the level decides).
        return { kind, personIds: selected, level: level || null, ...(due ? { nextPayDue: due } : {}) };
      case 'renew':
        return { kind, personIds: selected };
      case 'add_to_group':
        return { kind, personIds: selected, groupId: Number(groupId), role: role.trim() || null };
      case 'remove_from_group':
        return { kind, personIds: selected, groupId: Number(groupId) };
      case 'record_terms':
        return { kind, personIds: selected, year: Number(year) };
    }
  };
  const go = async () => {
    setBusy(true);
    setError(null);
    const r = await run(() => bulkAction(action()), 'The action did not run. Try again.');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    refreshPeople();
    if (r.data.failed.length === 0) {
      toast(`${TITLES[kind]}: done for ${plural(r.data.done, 'person', 'people')}.`);
      onDone();
      return onClose();
    }
    setResult(r.data);
  };

  return (
    <Sheet
      open
      onClose={() => !busy && onClose()}
      title={`${TITLES[kind]} for ${plural(n, 'person', 'people')}`}
      footer={
        result ? (
          <button type="button" onClick={() => { onDone(); onClose(); }} className={`${btn.primary} w-full`}>
            Close
          </button>
        ) : (
          <div className="flex gap-3">
            <button type="button" onClick={onClose} disabled={busy} className={`${btn.secondary} flex-1`}>
              Cancel
            </button>
            <button type="button" onClick={go} disabled={busy || !ready} className={`${btn.primary} flex-1`}>
              {busy && <Loader2 size={18} aria-hidden className="animate-spin" />}
              {TITLES[kind]}
            </button>
          </div>
        )
      }
    >
      {result ? (
        <div className="flex flex-col gap-3 pt-1">
          <p className="text-[16px] font-semibold">
            {plural(result.done, 'person', 'people')} done, {result.failed.length} not.
          </p>
          <ul aria-label="Not done" className="divide-y divide-[var(--line)] rounded-[var(--radius-m)] border border-[var(--line)]">
            {result.failed.map((f) => (
              <li key={f.personId} role="alert" className="px-3 py-2 text-[15px]">
                <span className="font-semibold">{nameOf(f.personId)}</span>
                <span className="block text-[var(--clay-ink)]">{f.error}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="flex flex-col gap-5 pt-1">
          {kind === 'set_level' && (
            <>
              <Field id={`${uid}-level`} label="Level">
                <select {...fieldAria(`${uid}-level`)} value={level} onChange={(e) => setLevel(e.target.value)} className={`${inputCls} h-12`}>
                  <option value="">No membership</option>
                  {levelOptions.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id={`${uid}-due`} label="Membership expires" hint="Optional. Leave empty to keep each person’s date, or to let the level decide.">
                <input {...fieldAria(`${uid}-due`, null, true)} type="date" value={due} onChange={(e) => setDue(e.target.value)} className={`${inputCls} h-12`} />
              </Field>
            </>
          )}
          {kind === 'renew' && <p className="text-[15px]">Each membership is renewed by its level’s rule: calendar-year levels end on Dec 31, month-based levels add their months. People with a lifetime level or a waived membership are skipped and listed.</p>}
          {(kind === 'add_to_group' || kind === 'remove_from_group') && (
            <Field id={`${uid}-group`} label="Group" hint={groups.error ? undefined : groupOptions.length === 0 && groups.data ? 'There are no groups yet. Add one in Membership settings.' : undefined}>
              <select {...fieldAria(`${uid}-group`, null, true)} value={groupId} onChange={(e) => setGroupId(e.target.value)} className={`${inputCls} h-12`}>
                <option value="">Choose a group</option>
                {groupOptions.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {kind === 'add_to_group' && (
            <Field id={`${uid}-role`} label="Role" hint="Optional, for example Member or Volunteer.">
              <input {...fieldAria(`${uid}-role`, null, true)} value={role} maxLength={60} autoComplete="off" onChange={(e) => setRole(e.target.value)} className={`${inputCls} h-12`} />
            </Field>
          )}
          {kind === 'record_terms' && (
            <Field id={`${uid}-year`} label="Year" hint="Use this when members agreed outside the app, for example on paper.">
              <input {...fieldAria(`${uid}-year`, null, true)} inputMode="numeric" value={year} maxLength={4} onChange={(e) => setYear(e.target.value)} className={`${inputCls} h-12`} />
            </Field>
          )}
          {error && <Alert>{error}</Alert>}
        </div>
      )}
    </Sheet>
  );
}
