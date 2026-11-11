'use client';

import { useId, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import type { PersonDetail, PersonType } from '@/lib/personTypes';
import { branchPerson } from '@/utils/person-actions';
import { btn, Field, fieldAria, inputCls, Sheet } from '@/app/v2/_components/flows/ui';
import { toast } from '../shared';
import { run, TYPE_LABEL } from '../../people/bits';
import { NAME_MAX, ReasonField, refreshPeople } from './common';

/* US 1.0.7 (F016b): a member of a household or organization becomes a Person of their own, for example a child who
   gets their own membership or files a report on their own. Their logins can move with them; the rest stays. */

export function BranchSheet({ from, onClose, onDone }: { from: PersonDetail; onClose: () => void; onDone: (newId: number) => void }) {
  const uid = useId();
  const [name, setName] = useState('');
  const [type, setType] = useState<PersonType>('individual');
  const [picked, setPicked] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = name.trim().length > 0 && reason.trim().length > 0;

  const submit = async () => {
    setBusy(true);
    setError(null);
    const r = await run(
      () => branchPerson(from.id, { displayName: name.trim(), personType: type, loginIds: picked, reason: reason.trim() }),
      'The new person was not created. Try again.',
    );
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast(`${name.trim()} branched from ${from.displayName} with member number ${r.data.memberNo}.`);
    refreshPeople();
    onDone(r.data.id);
  };

  return (
    <Sheet
      open
      onClose={() => !busy && onClose()}
      title={`Branch a new Person from ${from.displayName}`}
      description="The new Person gets a member number of their own and remembers where they branched from."
      footer={
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={`${btn.secondary} flex-1`}>
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={busy || !ready} className={`${btn.primary} flex-1`}>
            {busy && <Loader2 size={18} aria-hidden className="animate-spin" />}
            {busy ? 'Branching' : 'Branch new Person'}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-5 pt-1">
        <Field id={`${uid}-name`} label="New Person’s name" required counter={`${name.length}/${NAME_MAX}`}>
          <input
            {...fieldAria(`${uid}-name`)}
            value={name}
            maxLength={NAME_MAX}
            autoComplete="off"
            disabled={busy}
            onChange={(e) => setName(e.target.value)}
            className={`${inputCls} h-12`}
          />
        </Field>
        <Field id={`${uid}-type`} label="Type of new Person">
          <select {...fieldAria(`${uid}-type`)} value={type} disabled={busy} onChange={(e) => setType(e.target.value as PersonType)} className={`${inputCls} h-12`}>
            {(Object.keys(TYPE_LABEL) as PersonType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </Field>

        <fieldset disabled={busy} className="min-w-0">
          <legend className="text-[15px] font-semibold">Logins that move with them</legend>
          {from.logins.length === 0 ? (
            <p className="mt-1 text-[15px] text-[var(--ink-2)]">{from.displayName} has no login, so the new Person starts with none.</p>
          ) : (
            <>
              <p className="mt-0.5 text-sm text-[var(--ink-2)]">Pick none to give the new Person no login for now. Reports a login filed move with it.</p>
              <ul className="mt-2 divide-y divide-[var(--line)] rounded-[var(--radius-m)] border border-[var(--line)]">
                {from.logins.map((l) => (
                  <li key={l.authUserId}>
                    <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 text-[15px]">
                      <input
                        type="checkbox"
                        checked={picked.includes(l.authUserId)}
                        onChange={(e) => setPicked((c) => (e.target.checked ? [...c, l.authUserId] : c.filter((x) => x !== l.authUserId)))}
                        className="size-5 shrink-0 accent-[var(--forest)]"
                      />
                      <span className="min-w-0 flex-1 break-all font-semibold">{l.email ?? 'No email'}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        </fieldset>

        <ReasonField id={`${uid}-reason`} value={reason} onChange={setReason} disabled={busy} />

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
