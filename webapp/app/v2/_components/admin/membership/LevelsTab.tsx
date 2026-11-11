'use client';

import { useId, useState } from 'react';
import { Check, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import type { LevelColour, LevelRenewalMode, MembershipLevel } from '@/lib/personTypes';
import { deleteLevel, listLevels, reorderLevels, saveLevel } from '@/utils/membership-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { btn, card, EmptyState, ErrorState, Field, fieldAria, inputCls, ListSkeleton, Sheet } from '@/app/v2/_components/flows/ui';
import { Confirm, plural, toast, Toggle } from '../shared';
import { modeOf } from '../../people/renewal';
import { Alert, LEVEL_COLOUR, LEVEL_COLOUR_NAME, LEVEL_COLOURS, LevelChip, LevelDot, run } from '../../people/bits';
import { KEY_PATTERN, MoveButtons, moved, refreshMembership, slug, Tag } from './common';

/* Feature 1 (membership levels): the admin defines the levels. A level in use cannot be deleted, only made inactive. */

const MODES: { value: LevelRenewalMode; title: string; body: string }[] = [
  { value: 'calendar_year', title: 'Calendar year', body: 'Every membership ends on Dec 31.' },
  { value: 'months', title: 'Every N months', body: 'A fixed number of months from the renewal date.' },
  { value: 'never', title: 'Never expires', body: 'For a lifetime membership. Nothing is ever due.' },
];
const renewalText = (mode: LevelRenewalMode, months: number | null) =>
  mode === 'never' ? 'Never expires' : mode === 'calendar_year' ? 'Ends every Dec 31' : months === 12 ? 'Renews every year' : `Renews every ${plural(months ?? 12, 'month')}`;

export function LevelsTab() {
  const levels = useApi('membership:levels:all', () => listLevels(true));
  const [editing, setEditing] = useState<MembershipLevel | 'new' | null>(null);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const move = async (from: number, to: number) => {
    if (!levels.data) return;
    setMoving(true);
    setError(null);
    const r = await run(() => reorderLevels(moved(levels.data!, from, to).map((l) => l.code)), 'The order was not saved. Try again.');
    setMoving(false);
    if (!r.ok) return setError(r.error);
    refreshMembership();
  };

  return (
    <section aria-labelledby="levels-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="levels-title" className="text-lg font-bold">
            Membership levels
          </h2>
          <p className="text-sm text-[var(--ink-2)]">The kinds of membership SAPAA offers. A level sets when a membership ends (on Dec 31, after a number of months, or never) and how long after that date it stays open before it lapses.</p>
        </div>
        <button type="button" onClick={() => setEditing('new')} className={`${btn.primary} min-h-11 px-4 text-[15px]`}>
          <Plus size={18} aria-hidden />
          New level
        </button>
      </div>
      {error && <Alert>{error}</Alert>}
      {levels.error ? (
        <ErrorState title="Levels didn’t load" error={levels.error} onRetry={levels.refetch} />
      ) : !levels.data ? (
        <ListSkeleton label="Loading levels" rows={4} />
      ) : levels.data.length === 0 ? (
        <EmptyState title="No levels yet" body="Add the first level, for example Paid annual." />
      ) : (
        <ul className={`${card} divide-y divide-[var(--line)] overflow-hidden`}>
          {levels.data.map((l, i, all) => (
            <li key={l.code} className={`flex items-start gap-3 py-3 pr-2 pl-4 ${l.active ? '' : 'bg-[var(--bg-sunken)]'}`}>
              <span aria-hidden style={{ background: LEVEL_COLOUR[l.colour] }} className="mt-1 size-9 shrink-0 rounded-[var(--radius-s)] ring-1 ring-[rgba(18,42,28,0.25)]" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold">{l.name}</span>
                  <span className="font-mono text-xs text-[var(--ink-2)]">{l.code}</span>
                </p>
                {l.description && <p className="text-sm text-[var(--ink-2)]">{l.description}</p>}
                <p className="mt-1.5 flex flex-wrap gap-1.5">
                  <Tag>{renewalText(modeOf(l), l.renewalMonths)}</Tag>
                  {modeOf(l) !== 'never' && <Tag>{plural(l.graceDays, 'day')} of grace</Tag>}
                  {l.requiresApproval && <Tag>Needs approval</Tag>}
                  <Tag>{l.shownInRoster ? 'In the roster' : 'Not in the roster'}</Tag>
                  {!l.active && <Tag tone="warn">Inactive</Tag>}
                  <Tag>{plural(l.memberCount, 'person', 'people')}</Tag>
                </p>
              </div>
              <div className="flex shrink-0 items-center">
                <MoveButtons name={l.name} first={i === 0} last={i === all.length - 1} busy={moving} onUp={() => move(i, i - 1)} onDown={() => move(i, i + 1)} />
                <button type="button" onClick={() => setEditing(l)} aria-label={`Edit ${l.name}`} className="press grid size-11 place-items-center rounded-full text-[var(--ink-2)] hover:bg-[var(--bg-sunken)] hover:text-[var(--ink)]">
                  <Pencil size={18} aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && <LevelSheet level={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

function LevelSheet({ level, onClose }: { level: MembershipLevel | null; onClose: () => void }) {
  const uid = useId();
  const [name, setName] = useState(level?.name ?? '');
  const [code, setCode] = useState(level?.code ?? '');
  const [codeTouched, setCodeTouched] = useState(false);
  const [description, setDescription] = useState(level?.description ?? '');
  const [mode, setMode] = useState<LevelRenewalMode>(level ? modeOf(level) : 'calendar_year');
  const [months, setMonths] = useState(String(level?.renewalMonths ?? 12));
  const [grace, setGrace] = useState(String(level?.graceDays ?? 30));
  const [approval, setApproval] = useState(level?.requiresApproval ?? false);
  const [inRoster, setInRoster] = useState(level?.shownInRoster ?? true);
  const [active, setActive] = useState(level?.active ?? true);
  const [colour, setColour] = useState<LevelColour>(level?.colour ?? 'forest');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const never = mode === 'never';
  const monthsN = Number(months);
  const graceN = Number(grace);
  const problems = {
    name: !name.trim() ? 'Enter a name.' : name.trim().length > 60 ? 'The name must be 60 characters or fewer.' : null,
    code: !KEY_PATTERN.test(code) ? 'Use 2 to 40 lowercase letters, digits or underscores, starting with a letter.' : null,
    months: mode === 'months' && (!Number.isInteger(monthsN) || monthsN < 1 || monthsN > 120) ? 'Enter a whole number of months from 1 to 120.' : null,
    grace: !never && (!Number.isInteger(graceN) || graceN < 0 || graceN > 365) ? 'Enter a whole number of days from 0 to 365.' : null,
  };
  const [tried, setTried] = useState(false);
  const show = (k: keyof typeof problems) => (tried ? problems[k] : null);

  const submit = async () => {
    setTried(true);
    setError(null);
    if (Object.values(problems).some(Boolean)) return;
    setBusy(true);
    const r = await run(
      () =>
        saveLevel({
          code,
          name: name.trim(),
          description: description.trim() || null,
          renewalMode: mode,
          renewalMonths: mode === 'months' ? monthsN : null,
          graceDays: never ? (level?.graceDays ?? 30) : graceN,
          requiresApproval: approval,
          active,
          shownInRoster: inRoster,
          colour,
        }),
      'The level was not saved. Try again.',
    );
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast(level ? `${name.trim()} saved.` : `${name.trim()} added.`);
    refreshMembership();
    onClose();
  };
  const remove = async () => {
    if (!level) return;
    setDeleting(true);
    setDeleteError(null);
    const r = await run(() => deleteLevel(level.code), 'The level was not deleted. Try again.');
    setDeleting(false);
    if (!r.ok) return setDeleteError(r.error);
    toast(`${level.name} deleted.`);
    refreshMembership();
    onClose();
  };

  return (
    <>
      <Sheet
        open={!confirmDelete}
        onClose={() => !busy && onClose()}
        title={level ? `Edit ${level.name}` : 'New level'}
        description="A level is what a person’s membership is called, and how it renews."
        footer={
          <div className="flex gap-3">
            {level && (
              <button type="button" onClick={() => setConfirmDelete(true)} disabled={busy} aria-label={`Delete ${level.name}`} className={`${btn.secondary} px-4 text-[var(--clay-ink)]`}>
                <Trash2 size={18} aria-hidden />
              </button>
            )}
            <button type="button" onClick={onClose} disabled={busy} className={`${btn.secondary} flex-1`}>
              Cancel
            </button>
            <button type="button" onClick={submit} disabled={busy} className={`${btn.primary} flex-1`}>
              {busy && <Loader2 size={18} aria-hidden className="animate-spin" />}
              Save level
            </button>
          </div>
        }
      >
        <div className="flex flex-col gap-5 pt-1">
          <div role="group" aria-label="Preview" className="flex flex-wrap items-center gap-3 rounded-[var(--radius-m)] bg-[var(--bg-sunken)] p-3.5">
            <LevelChip name={name.trim() || 'Level name'} colour={colour} />
            <span className="text-sm text-[var(--ink-2)]">
              {never ? 'Never expires.' : `${renewalText(mode, Number.isInteger(monthsN) && monthsN > 0 ? monthsN : 12)}, then ${plural(Number.isInteger(graceN) && graceN >= 0 ? graceN : 30, 'day')} of grace before it lapses.`}
            </span>
          </div>
          <Field id={`${uid}-name`} label="Name" required error={show('name')} counter={`${name.length}/60`}>
            <input
              {...fieldAria(`${uid}-name`, show('name'))}
              value={name}
              maxLength={60}
              autoComplete="off"
              onChange={(e) => {
                setName(e.target.value);
                if (!level && !codeTouched) setCode(slug(e.target.value));
              }}
              className={`${inputCls} h-12`}
            />
          </Field>
          <Field id={`${uid}-code`} label="Code" required error={show('code')} hint={level ? 'The code never changes. It is how reports and files refer to the level.' : 'Made from the name. It cannot be changed later.'}>
            <input
              {...fieldAria(`${uid}-code`, show('code'), true)}
              value={code}
              maxLength={40}
              readOnly={!!level}
              autoComplete="off"
              onChange={(e) => {
                setCodeTouched(true);
                setCode(e.target.value);
              }}
              className={`${inputCls} h-12 font-mono ${level ? 'bg-[var(--bg-sunken)]!' : ''}`}
            />
          </Field>
          <Field id={`${uid}-desc`} label="Description" hint="Shown to members who can pick a level." counter={`${description.length}/500`}>
            <textarea {...fieldAria(`${uid}-desc`, null, true)} value={description} maxLength={500} rows={3} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} py-2.5`} />
          </Field>

          <fieldset>
            <legend className="mb-1.5 text-[15px] font-semibold">Colour</legend>
            <div className="flex flex-wrap gap-2">
              {LEVEL_COLOURS.map((c) => (
                <label
                  key={c}
                  className={`press relative flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[15px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--honey)] ${
                    colour === c ? 'border-[var(--ink)] bg-[var(--bg-sunken)]' : 'border-[var(--line)] bg-[var(--surface)]'
                  }`}
                >
                  <input type="radio" name={`${uid}-colour`} value={c} checked={colour === c} onChange={() => setColour(c)} className="sr-only" />
                  <LevelDot colour={c} size={14} />
                  {LEVEL_COLOUR_NAME[c]}
                  {colour === c && <Check size={15} aria-hidden />}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-3 rounded-[var(--radius-m)] border border-[var(--line)] p-3">
            <fieldset>
              <legend className="mb-1.5 text-[15px] font-semibold">When it ends</legend>
              <div className="grid gap-2">
                {MODES.map(({ value, title, body }) => (
                  <label
                    key={value}
                    className={`press flex min-h-14 cursor-pointer items-center gap-3 rounded-[var(--radius-m)] border px-3.5 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--honey)] ${
                      mode === value ? 'border-[var(--forest)] bg-[var(--bg-sunken)]' : 'border-[var(--line)] bg-[var(--surface)]'
                    }`}
                  >
                    <input type="radio" name={`${uid}-mode`} value={value} checked={mode === value} onChange={() => setMode(value)} className="size-5 shrink-0 accent-[var(--forest)]" />
                    <span className="min-w-0">
                      <span className="block text-[16px] font-semibold">{title}</span>
                      <span className="block text-sm text-[var(--ink-2)]">{body}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {!never && (
              <div className="grid gap-4 pb-1 sm:grid-cols-2">
                {mode === 'months' && (
                  <Field id={`${uid}-months`} label="Renews every (months)" error={show('months')} hint="12 is a yearly membership.">
                    <input {...fieldAria(`${uid}-months`, show('months'), true)} type="number" inputMode="numeric" min={1} max={120} value={months} onChange={(e) => setMonths(e.target.value)} className={`${inputCls} h-12`} />
                  </Field>
                )}
                <Field id={`${uid}-grace`} label="Grace period (days)" error={show('grace')} hint="Days after the end date before it lapses.">
                  <input {...fieldAria(`${uid}-grace`, show('grace'), true)} type="number" inputMode="numeric" min={0} max={365} value={grace} onChange={(e) => setGrace(e.target.value)} className={`${inputCls} h-12`} />
                </Field>
              </div>
            )}
          </div>

          <div className="flex flex-col">
            <Toggle label="Needs approval" hint="A new member shows as Pending until an admin approves them. The yearly terms must be accepted before approval." checked={approval} onChange={setApproval} />
            <Toggle label="Shown in the members roster" hint="Members with this level appear on the roster every member can read." checked={inRoster} onChange={setInRoster} />
            <Toggle label="Active" hint="Inactive levels cannot be given to anyone new. People who have it keep it." checked={active} onChange={setActive} />
          </div>
          {error && <Alert>{error}</Alert>}
        </div>
      </Sheet>
      {level && (
        <Confirm
          open={confirmDelete}
          onClose={() => {
            setConfirmDelete(false);
            setDeleteError(null);
          }}
          title={`Delete ${level.name}?`}
          description={level.memberCount > 0 ? `${plural(level.memberCount, 'person', 'people')} have this level. Make it inactive instead.` : 'This cannot be undone.'}
          confirmLabel="Delete level"
          busy={deleting}
          error={deleteError}
          onConfirm={remove}
        />
      )}
    </>
  );
}
