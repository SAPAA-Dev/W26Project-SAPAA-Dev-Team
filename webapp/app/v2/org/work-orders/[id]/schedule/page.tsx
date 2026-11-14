'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useRef, useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api/v1/client';
import type { NewWorkPartyInput, WorkPartyRoleKey, WorkPartyScheduleOptions } from '@/lib/api/v1/types';
import { invalidate, useApi } from '@/app/v2/_lib/useApi';
import { ErrorState, Field, ListSkeleton, PageHeader, btn, card, fieldAria, inputCls, tabBarPadding } from '@/app/v2/_components/flows/ui';
import {
  hazardBriefingLimit, meetingPointLimit, parseWorkPartyInput, WorkPartyInputError,
  workPartyRoleLabels, workPartyRoles, workPartySpotLimit,
} from '@/lib/poc/workParties';

const workOrdersPath = '/v2/org/work-orders';
const fieldId = (field: string) => `work-party-${field}`;
type DraftRole = { role: WorkPartyRoleKey; spots: string; certificateTypeIds: number[] };

export default function ScheduleWorkPartyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = use(params);
  const id = /^\d+$/.test(rawId) ? Number(rawId) : NaN;
  const valid = Number.isSafeInteger(id) && id > 0;
  const options = useApi(valid ? `work-party-options:${id}` : null, () => api.workPartyScheduleOptions(id));
  const back = valid ? `${workOrdersPath}#work-order-${id}` : workOrdersPath;
  return (
    <>
      <PageHeader
        eyebrow={valid ? `Organization · Work order #${id}` : 'Organization'}
        title="Schedule a work party"
        sub={options.data ? `${options.data.title} · ${options.data.siteName}` : undefined}
        back={<Link href={back} className={btn.onPhoto}>Work orders</Link>}
      />
      <main className="mx-auto max-w-3xl px-4 pt-4 md:px-8" style={tabBarPadding}>
        {!valid ? (
          <ErrorState title="Work order not found" error={new Error('Choose a work order to schedule a party.')} />
        ) : options.error ? (
          <ErrorState title="The scheduling form did not load" error={options.error} onRetry={options.refetch} />
        ) : !options.data ? (
          <ListSkeleton label="Loading work party form" rows={3} />
        ) : (
          <ScheduleForm key={id} id={id} options={options.data} back={back} />
        )}
      </main>
    </>
  );
}

function ScheduleForm({ id, options, back }: { id: number; options: WorkPartyScheduleOptions; back: string }) {
  const router = useRouter();
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<WorkPartyInputError | null>(null);
  const [roles, setRoles] = useState<DraftRole[]>([{ role: 'first_aider', spots: '1', certificateTypeIds: [] }]);
  const [choice, setChoice] = useState<WorkPartyRoleKey | ''>('');
  const available = workPartyRoles.filter((role) => !roles.some((entry) => entry.role === role));
  const errorFor = (field: string) => failure?.field === field ? failure.message : null;

  const focusField = (field: string) => requestAnimationFrame(() => {
    const input = document.getElementById(fieldId(field));
    const details = input?.closest('details');
    if (details) details.open = true;
    input?.focus();
  });

  const changeRole = (role: WorkPartyRoleKey, update: (entry: DraftRole) => DraftRole) =>
    setRoles((previous) => previous.map((entry) => entry.role === role ? update(entry) : entry));

  function addRole() {
    if (!choice || !available.includes(choice)) return;
    setRoles([...roles, { role: choice, spots: '1', certificateTypeIds: [] }]);
    setChoice('');
    focusField(`${choice}-spots`);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    const fields = new FormData(event.currentTarget);
    const input: NewWorkPartyInput = {
      startsAtLocal: String(fields.get('start') ?? ''),
      endsAtLocal: String(fields.get('end') ?? ''),
      meetingPoint: String(fields.get('meeting') ?? ''),
      hazardBriefing: String(fields.get('briefing') ?? ''),
      roles: roles.map((entry) => ({ ...entry, spots: Number(entry.spots) })),
    };
    try {
      parseWorkPartyInput(input);
    } catch (error) {
      if (!(error instanceof WorkPartyInputError)) throw error;
      setFailure(error);
      focusField(error.field);
      return;
    }
    saving.current = true;
    setBusy(true);
    setFailure(null);
    try {
      const party = await api.scheduleWorkParty(id, input);
      invalidate('work-parties:');
      router.push(`${workOrdersPath}?scheduled=${party.id}#work-order-${id}`);
    } catch (error) {
      const message = error instanceof ApiError && error.status < 500
        ? error.message
        : 'The save could not be confirmed. Check the work order before you try again.';
      setFailure(new WorkPartyInputError('form', message));
      focusField('form');
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <form className={`work-party-form ${card} space-y-5 p-4 sm:p-6`} noValidate onSubmit={submit}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <legend className="mb-2 text-lg font-bold">Time and place</legend>
        <p className="text-sm text-[var(--ink-2)]">Enter the start and end in Edmonton time.</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id={fieldId('start')} label="Start" required error={errorFor('start')}>
            <input {...fieldAria(fieldId('start'), errorFor('start'))} name="start" type="datetime-local" required className={`${inputCls} min-h-12`} />
          </Field>
          <Field id={fieldId('end')} label="End" required error={errorFor('end')}>
            <input {...fieldAria(fieldId('end'), errorFor('end'))} name="end" type="datetime-local" required className={`${inputCls} min-h-12`} />
          </Field>
        </div>
        <Field id={fieldId('meeting')} label="Meeting point" required error={errorFor('meeting')}>
          <input {...fieldAria(fieldId('meeting'), errorFor('meeting'))} name="meeting" required maxLength={meetingPointLimit} className={`${inputCls} min-h-12`} />
        </Field>
        <Field id={fieldId('briefing')} label="Hazard briefing" required error={errorFor('briefing')}>
          <textarea {...fieldAria(fieldId('briefing'), errorFor('briefing'))} name="briefing" required maxLength={hazardBriefingLimit} rows={3} className={`${inputCls} py-2`} />
        </Field>
      </fieldset>
      <fieldset disabled={busy} className="min-w-0 space-y-3 border-t border-[var(--line)] pt-2">
        <legend className="pr-2 text-lg font-bold">Volunteer roles</legend>
        <p className="text-sm text-[var(--ink-2)]">Include a First Aider and select a First Aid certificate type.</p>
        {!options.certificates.length && (
          <p className="text-sm">
            <Link href="/v2/org/certification-types" className="underline">Add a certificate type</Link> for this organization before you schedule.
          </p>
        )}
        {roles.map((entry) => {
          const name = workPartyRoleLabels[entry.role];
          const spotsField = `${entry.role}-spots`;
          const certificateField = `${entry.role}-certificates`;
          const certificateError = errorFor(certificateField);
          return (
            <fieldset key={entry.role} className="min-w-0 space-y-2 rounded-[var(--radius-m)] border border-[var(--line)] px-3 pb-3">
              <legend className="px-1 text-sm font-bold">{name}</legend>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <Field id={fieldId(spotsField)} label={`Spots for ${name}`} required error={errorFor(spotsField)}>
                  <input
                    {...fieldAria(fieldId(spotsField), errorFor(spotsField))}
                    type="number" min={1} max={workPartySpotLimit} step={1} required
                    value={entry.spots} onChange={(event) => changeRole(entry.role, (previous) => ({ ...previous, spots: event.target.value }))}
                    className={`${inputCls} min-h-12 max-w-28`}
                  />
                </Field>
                {entry.role !== 'first_aider' && (
                  <button type="button" className={btn.secondary} aria-label={`Remove ${name}`} onClick={() => {
                    setRoles(roles.filter((item) => item.role !== entry.role));
                    focusField('roles');
                  }}>Remove</button>
                )}
              </div>
              {!!options.certificates.length && (
                <details>
                  <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">
                    Certificates · {entry.certificateTypeIds.length} selected
                  </summary>
                  <fieldset className="min-w-0">
                    <legend className="sr-only">{`Certificates for ${name}`}</legend>
                    {options.certificates.map((certificate, index) => (
                      <label key={certificate.id} className="flex min-h-11 items-center gap-3 py-1 text-sm">
                        <input
                          {...(index === 0 ? fieldAria(fieldId(certificateField), certificateError) : {})}
                          type="checkbox"
                          checked={entry.certificateTypeIds.includes(certificate.id)}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            changeRole(entry.role, (previous) => ({
                              ...previous,
                              certificateTypeIds: checked ? [...previous.certificateTypeIds, certificate.id]
                                : previous.certificateTypeIds.filter((id) => id !== certificate.id),
                            }));
                          }}
                          className="size-4 shrink-0 accent-[var(--accent)]"
                        />
                        <span className="min-w-0 wrap-anywhere">{certificate.name}</span>
                      </label>
                    ))}
                  </fieldset>
                </details>
              )}
              {certificateError && <p id={`${fieldId(certificateField)}-msg`} className="text-sm font-semibold text-[var(--clay-ink)]">{certificateError}</p>}
            </fieldset>
          );
        })}
        {available.length > 0 && (
          <div className="flex flex-wrap items-end gap-2">
            <Field id={fieldId('roles')} label="Role to add" error={errorFor('roles')}>
              <select {...fieldAria(fieldId('roles'), errorFor('roles'))} className={`${inputCls} min-h-12`}
                value={choice} onChange={(event) => setChoice(event.target.value as WorkPartyRoleKey | '')}>
                <option value="">Choose a role</option>
                {available.map((role) => <option key={role} value={role}>{workPartyRoleLabels[role]}</option>)}
              </select>
            </Field>
            <button type="button" className={btn.secondary} disabled={!choice} onClick={addRole}>Add role</button>
          </div>
        )}
      </fieldset>
      {errorFor('form') && (
        <p id={fieldId('form')} tabIndex={-1} role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">{errorFor('form')}</p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Link href={back} className={btn.secondary}>Cancel</Link>
        <button type="submit" disabled={busy || !options.certificates.length} className={btn.primary}>
          {busy ? 'Scheduling…' : 'Schedule work party'}
        </button>
      </div>
    </form>
  );
}
