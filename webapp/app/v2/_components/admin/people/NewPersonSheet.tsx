'use client';

import { useId, useState } from 'react';
import { AlertCircle, Loader2, TriangleAlert } from 'lucide-react';
import type { PersonSummary, PersonType } from '@/lib/personTypes';
import { checkNewPerson, createPerson } from '@/utils/person-actions';
import { btn, Field, fieldAria, inputCls, Sheet } from '@/app/v2/_components/flows/ui';
import { toast } from '../shared';
import { run, TYPE_HELP, TYPE_LABEL, TypeBadge } from '../../people/bits';
import { NAME_MAX, ReasonField, refreshPeople, who } from './common';

/* US 1.0.7 (F016c): create a Person, after a duplicate check. With no email the Person has no login at all:
   someone who moved away or died, whose older reports can then be credited to them. */

const TYPES = Object.keys(TYPE_LABEL) as PersonType[];

export function NewPersonSheet({ onClose, onCreated, onOpen }: { onClose: () => void; onCreated: (id: number) => void; onOpen: (id: number) => void }) {
  const uid = useId();
  const [type, setType] = useState<PersonType>('individual');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [similar, setSimilar] = useState<PersonSummary[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Any edit makes an earlier duplicate check stale, so the next Create checks again.
  const edit = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setSimilar(null);
  };
  const ready = name.trim().length > 0 && reason.trim().length > 0;

  const submit = async () => {
    setError(null);
    setBusy(true);
    if (similar === null) {
      let found: PersonSummary[];
      try {
        found = await checkNewPerson({ displayName: name.trim(), ...(email.trim() && { email: email.trim() }) });
      } catch (e) {
        setBusy(false);
        return setError(e instanceof Error && e.message ? e.message : 'The duplicate check did not run. Try again.');
      }
      if (found.length > 0) {
        setBusy(false);
        return setSimilar(found);
      }
    }
    const r = await run(
      () => createPerson({ displayName: name.trim(), personType: type, ...(email.trim() && { email: email.trim() }), reason: reason.trim() }),
      'The person was not created. Try again.',
    );
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast(`${name.trim()} created with member number ${r.data.memberNo}.`);
    refreshPeople();
    onCreated(r.data.id);
  };

  return (
    <Sheet
      open
      onClose={() => !busy && onClose()}
      title="New person"
      description="One Person is one individual, one household or one organization. Each gets a member number that never changes."
      footer={
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={`${btn.secondary} flex-1`}>
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={busy || !ready} className={`${btn.primary} flex-1`}>
            {busy && <Loader2 size={18} aria-hidden className="animate-spin" />}
            {similar ? 'Create anyway' : 'Create person'}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-5 pt-1">
        <fieldset disabled={busy} className="min-w-0">
          <legend className="mb-1.5 text-[15px] font-semibold">Type of person</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {TYPES.map((t) => (
              <label
                key={t}
                className={`press flex cursor-pointer flex-col gap-1 rounded-[var(--radius-m)] border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--honey)] ${
                  type === t ? 'border-[var(--forest)] bg-[var(--bg-sunken)] shadow-[inset_0_0_0_1px_var(--forest)]' : 'border-[var(--line)] bg-[var(--surface)]'
                }`}
              >
                <input type="radio" name={`${uid}-type`} value={t} checked={type === t} onChange={() => edit(setType)(t)} className="sr-only" />
                <TypeBadge type={t} />
                <span className="text-[13px] leading-snug text-[var(--ink-2)]">{TYPE_HELP[t]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field id={`${uid}-name`} label="Name" required counter={`${name.length}/${NAME_MAX}`}>
          <input
            {...fieldAria(`${uid}-name`)}
            value={name}
            maxLength={NAME_MAX}
            autoComplete="off"
            disabled={busy}
            onChange={(e) => edit(setName)(e.target.value)}
            className={`${inputCls} h-12`}
          />
        </Field>

        <Field
          id={`${uid}-email`}
          label="Email"
          hint="Optional. Leave it empty for someone who will never sign in, for example someone who moved away or has died. Their older reports can still be credited to them."
        >
          <input
            {...fieldAria(`${uid}-email`, null, true)}
            type="email"
            inputMode="email"
            autoComplete="off"
            value={email}
            disabled={busy}
            onChange={(e) => edit(setEmail)(e.target.value)}
            className={`${inputCls} h-12`}
          />
        </Field>

        <ReasonField id={`${uid}-reason`} value={reason} onChange={edit(setReason)} disabled={busy} />

        {similar && (
          <section aria-labelledby={`${uid}-similar`} className="rounded-[var(--radius-m)] border border-[var(--st-due-ink)] bg-[var(--bg-sunken)] p-4">
            <h3 id={`${uid}-similar`} className="flex items-center gap-2 text-[16px] font-bold">
              <TriangleAlert size={18} aria-hidden className="shrink-0 text-[var(--st-due-ink)]" />
              This may already be someone on the list
            </h3>
            <p className="mt-1 text-sm text-[var(--ink-2)]">
              The name or email matches {similar.length === 1 ? 'this person' : 'these people'}. Open them if it is the same Person. If it is not, for example a father and son, create a new one anyway.
            </p>
            <ul className="mt-3 divide-y divide-[var(--line)]">
              {similar.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-semibold">{who(p)}</span>
                      <TypeBadge type={p.personType} />
                    </span>
                    <span className="block truncate text-sm text-[var(--ink-2)]">
                      {p.logins.map((l) => l.email).filter(Boolean).join(', ') || p.contactEmail || 'No login'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpen(p.id)}
                    aria-label={`Open ${p.displayName} (${p.memberNo})`}
                    className={`${btn.secondary} min-h-11 shrink-0 px-4 text-[15px]`}
                  >
                    Open
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {error && (
          <p role="alert" className="flex items-start gap-1.5 text-[15px] font-semibold text-[var(--clay-ink)]">
            <AlertCircle size={16} aria-hidden className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}
