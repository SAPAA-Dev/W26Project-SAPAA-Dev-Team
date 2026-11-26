'use client';

import { useEffect, useId, useState } from 'react';
import { Check, ChevronRight, Loader2 } from 'lucide-react';
import type { IdentityLogEntry, MergeChoices, MergeFieldGroup, MergePreview, PersonDetail, PersonLogin, PersonSummary } from '@/lib/personTypes';
import {
  assignReportsByEmail,
  assignReportsByName,
  countReportsByEmail,
  countReportsByName,
  detachLogin,
  getMergePreview,
  mergePeople,
  setSuperUser,
  undoIdentityAction,
} from '@/utils/person-actions';
import { btn, Field, inputCls, SearchField, Sheet } from '@/app/v2/_components/flows/ui';
import { Confirm, ImpactList, plural, toast } from '../shared';
import { Alert, run } from '../../people/bits';
import { ACTION_WORDS, matches, NAME_MAX, ReasonField, refreshPeople, who } from './common';

/* US 1.0.7 (F016): the confirm steps behind a person: merge, move a login, give reports, undo. */

export function MergeSheet({
  survivor: first,
  loser: second,
  people,
  onClose,
  onDone,
}: {
  survivor: PersonSummary;
  loser: PersonSummary | null;
  people: PersonSummary[];
  onClose: () => void;
  onDone: (survivorId: number) => void;
}) {
  const [pair, setPair] = useState({ survivor: first, loser: second });
  const [q, setQ] = useState('');
  const { survivor, loser } = pair;

  if (!loser) {
    const term = q.trim().toLowerCase();
    const options = people.filter((p) => p.id !== survivor.id && !p.mergedInto && term && matches(p, term));
    return (
      <Sheet open onClose={onClose} title={`Merge into ${survivor.displayName}`} description="Find the other record of the same person.">
        <div className="flex flex-col gap-3 pt-1">
          <SearchField label="Find the other person" placeholder="Name, email or member number" value={q} onChange={setQ} />
          {term && options.length === 0 ? (
            <p className="text-[15px] text-[var(--ink-2)]">No one else matches.</p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {options.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setPair({ survivor, loser: p })}
                    className="press flex min-h-14 w-full items-center gap-3 rounded-[var(--radius-m)] px-2 py-2 text-left hover:bg-[var(--bg-sunken)]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{who(p)}</span>
                      <span className="block truncate text-sm text-[var(--ink-2)]">{p.logins.map((l) => l.email).filter(Boolean).join(', ') || 'No login'}</span>
                    </span>
                    <ChevronRight size={18} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Sheet>
    );
  }

  return <MergeConfirm first={survivor} second={loser} onClose={onClose} onDone={onDone} />;
}

type Side = 'survivor' | 'loser';
type Preview = { status: 'loading' } | { status: 'error'; error: string } | ({ status: 'ready' } & MergePreview);

/** 1.0.7 FA-1: the merge step. Where both records have a different value, the admin picks which one stays. */
function MergeConfirm({ first, second, onClose, onDone }: { first: PersonSummary; second: PersonSummary; onClose: () => void; onDone: (survivorId: number) => void }) {
  const [pair, setPair] = useState({ survivor: first, loser: second });
  const { survivor, loser } = pair;
  const [reason, setReason] = useState('');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState<Partial<Record<MergeFieldGroup, Side>>>({});
  const uid = useId();

  useEffect(() => {
    let live = true;
    getMergePreview(survivor.id, loser.id).then(
      (r) => live && setPreview(r ? { status: 'ready', ...r } : { status: 'error', error: 'These two records cannot be compared. Close this and open the people again.' }),
      (e: unknown) => live && setPreview({ status: 'error', error: e instanceof Error && e.message ? e.message : 'The two records could not be compared. Try again.' }),
    );
    return () => {
      live = false;
    };
  }, [survivor.id, loser.id, attempt]);

  // Swapping starts a clean slate: the choices and the comparison belong to the old pair.
  const swap = () => {
    setPair({ survivor: loser, loser: survivor });
    setPicked({});
    setPreview({ status: 'loading' });
  };

  const groups = preview.status === 'ready' ? preview.groups : [];
  const side = (g: MergeFieldGroup): Side => picked[g] ?? 'survivor';
  const changes = groups.filter((g) => side(g.group) === 'loser');
  const ready = preview.status === 'ready' && reason.trim().length > 0 && typed === 'MERGE';

  const submit = async () => {
    setBusy(true);
    setError(null);
    const choices: MergeChoices = Object.fromEntries(groups.map((g) => [g.group, side(g.group)]));
    const r = await run(() => mergePeople(survivor.id, loser.id, reason.trim(), choices), 'The merge did not happen. Try again.');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast(`${who(loser)} merged into ${who(survivor)}.`);
    refreshPeople();
    onDone(survivor.id);
  };

  return (
    <Confirm
      open
      onClose={onClose}
      title={`Merge ${loser.displayName} into ${survivor.displayName}?`}
      description={`${who(survivor)} keeps their member number. ${who(loser)} is kept as a merged record that points to it. You can undo this from History.`}
      confirmLabel={busy ? 'Merging' : 'Merge'}
      busy={busy}
      ready={ready}
      error={error}
      onConfirm={submit}
    >
      <div className="flex flex-col gap-5">
        <section aria-labelledby={`${uid}-choose`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id={`${uid}-choose`} className="text-[15px] font-semibold">
              Choose the details to keep
            </h3>
            {groups.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={() => setPicked({})} className={`${btn.secondary} min-h-11 px-3 text-sm`}>
                  Keep all of {survivor.displayName}
                </button>
                <button type="button" disabled={busy} onClick={() => setPicked(Object.fromEntries(groups.map((g) => [g.group, 'loser'])))} className={`${btn.secondary} min-h-11 px-3 text-sm`}>
                  Take all of {loser.displayName}
                </button>
              </div>
            )}
          </div>
          {preview.status === 'loading' && (
            <p role="status" className="mt-2 flex items-center gap-2 text-[15px] text-[var(--ink-2)]">
              <Loader2 size={16} aria-hidden className="animate-spin" />
              Comparing the two records
            </p>
          )}
          {preview.status === 'error' && (
            <div className="mt-2 flex flex-col items-start gap-2">
              <Alert>{preview.error}</Alert>
              <button
                type="button"
                onClick={() => {
                  setPreview({ status: 'loading' });
                  setAttempt((n) => n + 1);
                }}
                className={`${btn.secondary} min-h-11 px-4 text-[15px]`}
              >
                Compare again
              </button>
            </div>
          )}
          {preview.status === 'ready' && groups.length === 0 && (
            <p className="mt-2 text-[15px] text-[var(--ink-2)]">The two records have no different details, so there is nothing to choose. Details only one of them has are kept.</p>
          )}
          {groups.length > 0 && (
            <>
              <p className="mt-1 text-sm text-[var(--ink-2)]">Where both records have a value and the values differ, pick the one that stays. Details only one record has are always kept.</p>
              <div className="mt-3 flex flex-col gap-3">
                {groups.map((g) => (
                  <fieldset key={g.group} disabled={busy} className="min-w-0">
                    <legend className="mb-1.5 text-[15px] font-semibold">{g.label}</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {([['survivor', survivor, g.survivor, 'kept record'], ['loser', loser, g.loser, 'merged in']] as const).map(([s, person, value, role]) => {
                        const on = side(g.group) === s;
                        return (
                          <label
                            key={s}
                            className={`press flex min-h-14 cursor-pointer items-start gap-2.5 rounded-[var(--radius-m)] border px-3 py-2.5 focus-control ${
                              on ? 'border-[var(--forest)] bg-[var(--bg-sunken)] shadow-[inset_0_0_0_1px_var(--forest)]' : 'border-[var(--line)] bg-[var(--surface)]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`${uid}-${g.group}`}
                              checked={on}
                              onChange={() => setPicked((cur) => ({ ...cur, [g.group]: s }))}
                              aria-label={`${g.label}: keep ${person.displayName}’s value, ${value}`}
                              className="mt-0.5 size-5 shrink-0 accent-[var(--forest)]"
                            />
                            <span className="min-w-0 flex-1" aria-hidden>
                              <span className="block text-xs font-semibold text-[var(--ink-2)]">
                                {person.displayName}, {role}
                              </span>
                              <span className="block text-[15px] font-semibold break-words">{value}</span>
                            </span>
                            {on && <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-[var(--forest)]" />}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            </>
          )}
        </section>

        <section aria-labelledby={`${uid}-changes`} className="rounded-[var(--radius-m)] bg-[var(--bg-sunken)] p-3.5">
          <h3 id={`${uid}-changes`} className="text-[15px] font-semibold">
            What will change on {survivor.displayName}
          </h3>
          <div aria-live="polite">
            {preview.status !== 'ready' ? (
              <p className="mt-1 text-[15px] text-[var(--ink-2)]">Shown once the records are compared.</p>
            ) : changes.length === 0 ? (
              <p className="mt-1 text-[15px]">Every detail stays as it is on {survivor.displayName}.</p>
            ) : (
              <ul className="mt-1 list-disc pl-5 text-[15px]">
                {changes.map((g) => (
                  <li key={g.group}>
                    <span className="font-semibold">{g.label}</span> becomes {g.loser}, instead of {g.survivor}.
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <div>
          <p className="mb-1.5 text-[15px] font-semibold">What moves from {who(loser)}</p>
          <ImpactList
            loading={false}
            rows={[
              ['Logins', loser.logins.length],
              // F010g: once compared, the count is the length of the list below, so the two always agree.
              ['Reports', preview.status === 'ready' ? preview.reports.length : loser.reportCount],
              ['Steward sites', loser.stewardSiteCount],
              ['Activity points', loser.activityPoints],
            ]}
          />
          {preview.status === 'ready' && preview.reports.length > 0 && (
            <ul aria-label="Reports that move" className="mt-2 text-[15px]">
              {preview.reports.map((r) => (
                <li key={r.id} className="num">
                  {r.inspectionNo ? `Report ${r.inspectionNo}` : `Report #${r.id} (no inspection number)`}
                </li>
              ))}
            </ul>
          )}
          {loser.logins.length > 0 && (
            <ul aria-label="Logins that move" className="mt-2 text-[15px]">
              {loser.logins.map((l) => (
                <li key={l.authUserId} className="break-all">
                  {l.email ?? 'No email'}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-sm text-[var(--ink-2)]">
            Skills and focus areas are added. Emails, phone numbers and terms acceptances move too. Details that {survivor.displayName} has not filled in are filled from {loser.displayName}.
          </p>
        </div>
        <button type="button" onClick={swap} disabled={busy} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
          Keep {who(loser)} instead
        </button>
        <ReasonField id="merge-reason" value={reason} onChange={setReason} disabled={busy} />
        <Field id="merge-typed" label="Type MERGE to confirm" required>
          <input
            id="merge-typed"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            disabled={busy}
            className={`${inputCls} h-12`}
          />
        </Field>
      </div>
    </Confirm>
  );
}

export function DetachConfirm({ person, login, onClose, onDone }: { person: PersonDetail; login: PersonLogin; onClose: () => void; onDone: (m: string) => void }) {
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const email = login.email ?? 'this login';
  const submit = async () => {
    setBusy(true);
    setError(null);
    const r = await run(() => detachLogin(login.authUserId, name.trim(), reason.trim()), 'The login was not moved. Try again.');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onDone(`${email} moved to ${name.trim()}.`);
  };
  return (
    <Confirm
      open
      onClose={onClose}
      title={`Move ${email} to a new person?`}
      description={`The login and the reports it filed become a new person with a new member number. ${person.displayName} keeps the other logins.`}
      confirmLabel={busy ? 'Moving' : 'Move login'}
      busy={busy}
      ready={name.trim().length > 0 && reason.trim().length > 0}
      error={error}
      onConfirm={submit}
    >
      <div className="flex flex-col gap-4">
        <Field id="detach-name" label="New person’s name" required counter={`${name.length}/${NAME_MAX}`}>
          <input
            id="detach-name"
            value={name}
            maxLength={NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
            disabled={busy}
            className={`${inputCls} h-12`}
          />
        </Field>
        <ReasonField id="detach-reason" value={reason} onChange={setReason} disabled={busy} />
      </div>
    </Confirm>
  );
}

/** Older reports carry no login: the steward typed an email (Q11) or a name (Q12). Count them, then give them to this person. */
export function AssignConfirm({ person, by, onClose, onDone }: { person: PersonDetail; by: 'email' | 'name'; onClose: () => void; onDone: (m: string) => void }) {
  const isEmail = by === 'email';
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState<{ typed: string; count: number } | null>(null);
  const [checking, setChecking] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const count = checked?.typed === typed.trim() ? checked.count : null;
  const noLogin = person.logins.length === 0;

  const check = async () => {
    setChecking(true);
    setError(null);
    const r = await run(() => (isEmail ? countReportsByEmail(typed.trim()) : countReportsByName(typed.trim())), 'The reports were not counted. Try again.');
    setChecking(false);
    if (!r.ok) return setError(r.error);
    setChecked({ typed: typed.trim(), count: r.data.count });
  };
  const submit = async () => {
    setBusy(true);
    setError(null);
    const r = await run(
      () => (isEmail ? assignReportsByEmail(person.id, typed.trim(), reason.trim()) : assignReportsByName(person.id, typed.trim(), reason.trim())),
      'The reports were not given. Try again.',
    );
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onDone(`${plural(r.data.count, 'report')} given to ${person.displayName}.`);
  };

  const target = noLogin ? `${person.displayName} (who has no login, so the reports are credited to them)` : `${person.displayName}’s main login`;
  const label = isEmail ? 'Email typed on the reports' : 'Steward name typed on the reports';
  return (
    <Confirm
      open
      onClose={onClose}
      title={isEmail ? 'Give reports by typed email' : 'Give reports by typed name'}
      description={
        isEmail
          ? `Older reports were filed without a login: the steward typed an email in question 11. Reports with this email and no account go to ${target}.`
          : `Older reports were filed without a login: the steward typed their name in question 12. Reports with this name and no account go to ${target}. Capital letters and extra spaces are ignored.`
      }
      confirmLabel={busy ? 'Giving' : count ? `Give ${plural(count, 'report')}` : 'Give reports'}
      busy={busy}
      ready={!!count && reason.trim().length > 0}
      error={error}
      onConfirm={submit}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (typed.trim()) void check();
        }}
        className="flex flex-col gap-4"
      >
        <Field id="assign-typed" label={label} required>
          <div className="flex gap-2">
            <input
              id="assign-typed"
              type={isEmail ? 'email' : 'text'}
              inputMode={isEmail ? 'email' : 'text'}
              autoComplete="off"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={busy || checking}
              className={`${inputCls} h-12`}
            />
            <button type="submit" disabled={!typed.trim() || busy || checking} className={`${btn.secondary} shrink-0 px-4`}>
              {checking && <Loader2 size={16} aria-hidden className="animate-spin" />}
              Check
            </button>
          </div>
        </Field>
        {count !== null && (
          <p role="status" className="text-[15px] font-semibold">
            {count === 0
              ? `No report without an account has this ${by}.`
              : `${plural(count, 'report has', 'reports have')} this ${by} and no account.`}
          </p>
        )}
        {!!count && <ReasonField id="assign-reason" value={reason} onChange={setReason} disabled={busy} />}
      </form>
    </Confirm>
  );
}

export function UndoConfirm({ entry, onClose, onDone }: { entry: IdentityLogEntry; onClose: () => void; onDone: (m: string) => void }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    setBusy(true);
    setError(null);
    const r = await run(() => undoIdentityAction(entry.id, reason.trim()), 'The change was not undone. Try again.');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onDone('Change undone.');
  };
  return (
    <Confirm
      open
      onClose={onClose}
      title="Undo this change?"
      description={`${ACTION_WORDS[entry.action]}: ${entry.summary}. Only what is still where this change put it moves back.`}
      confirmLabel={busy ? 'Undoing' : 'Undo change'}
      busy={busy}
      ready={reason.trim().length > 0}
      error={error}
      onConfirm={submit}
    >
      <ReasonField id="undo-reason" value={reason} onChange={setReason} disabled={busy} />
    </Confirm>
  );
}

/** 1.0.7 FA-2: make or remove a Super-User. Only a Super-User may do it (the first one can be made by any approved admin). */
export function SuperUserConfirm({ person, on, onClose, onDone }: { person: PersonDetail; on: boolean; onClose: () => void; onDone: (m: string) => void }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    setBusy(true);
    setError(null);
    const r = await run(() => setSuperUser(person.id, on, reason.trim()), on ? 'Super-User access was not given. Try again.' : 'Super-User access was not removed. Try again.');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onDone(on ? `${person.displayName} is now a Super-User.` : `${person.displayName} is no longer a Super-User.`);
  };
  const needsAdmin = on && person.profile.sirRole === 'member';
  return (
    <Confirm
      open
      onClose={onClose}
      title={on ? `Make ${person.displayName} a Super-User?` : `Remove Super-User from ${person.displayName}?`}
      description={
        on
          ? 'A Super-User can merge people, undo a merge, and make or remove other Super-Users.'
          : 'They keep their administrator access, but can no longer merge people, undo a merge or manage Super-Users.'
      }
      confirmLabel={busy ? 'Saving' : on ? 'Make Super-User' : 'Remove Super-User'}
      busy={busy}
      ready={reason.trim().length > 0}
      error={error}
      onConfirm={submit}
    >
      <div className="flex flex-col gap-4">
        {needsAdmin && (
          <p className="rounded-[var(--radius-m)] bg-[var(--bg-sunken)] p-3 text-[15px]">
            {person.displayName} has no approved administrator login yet, so this has no effect until an admin login is approved on the Accounts page.
          </p>
        )}
        <ReasonField id="superuser-reason" value={reason} onChange={setReason} disabled={busy} />
      </div>
    </Confirm>
  );
}
