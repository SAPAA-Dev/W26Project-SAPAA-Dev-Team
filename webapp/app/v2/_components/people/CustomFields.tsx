'use client';

import { useId, useState, type ReactNode } from 'react';
import { AlignLeft, CalendarDays, CircleDot, Hash, ListChecks, Loader2, Mail, Phone, SquareCheck, Type, Link2, type LucideIcon } from 'lucide-react';
import type { CustomFieldDefinition, CustomFieldScalar, CustomFieldType, CustomFieldValue, PersonActionResult, PersonType } from '@/lib/personTypes';
import { btn, Field, fieldAria, inputCls } from '@/app/v2/_components/flows/ui';
import { HEADING } from '@/app/v2/_components/sites/ui';
import { formatDate } from '@/app/v2/_components/flows/format';
import { Alert, run } from './bits';

/* US 1.0.7 (membership administration): custom fields an admin defines. One input per type, one text form per type,
   and one small form that loads and saves a person's values (admin: any person; member: their own editable fields). */

export const FIELD_TYPE_LABEL: Record<CustomFieldType, string> = {
  text: 'Short text',
  long_text: 'Long text',
  number: 'Number',
  date: 'Date',
  select: 'Single choice',
  multi_select: 'Multiple choice',
  checkbox: 'Yes or no',
  url: 'Web link',
  email: 'Email address',
  phone: 'Phone number',
};
export const FIELD_TYPE_ICON: Record<CustomFieldType, LucideIcon> = {
  text: Type,
  long_text: AlignLeft,
  number: Hash,
  date: CalendarDays,
  select: CircleDot,
  multi_select: ListChecks,
  checkbox: SquareCheck,
  url: Link2,
  email: Mail,
  phone: Phone,
};
export const FIELD_TYPES = Object.keys(FIELD_TYPE_LABEL) as CustomFieldType[];
export const isChoice = (t: CustomFieldType) => t === 'select' || t === 'multi_select';

/* 1.0.7 FA-6: an "Other" answer is stored as "Other: <text>" (1 to 80 characters), one per multi_select. */
export const OTHER_PREFIX = 'Other: ';
export const OTHER_MAX = 80;
/** 1.0.7 R-F14: a single choice of Other with no text yet. It is refused before saving, so it never clears the stored answer. */
const OTHER_BLANK = 'Type your Other answer, up to 80 characters.';
const OTHER_SELECT = '__other__';
const textOfOther = (v: string) => v.slice(OTHER_PREFIX.length);
/** The one value that is not an offered option, if any. */
const otherIn = (options: string[], value: CustomFieldScalar): string | undefined =>
  Array.isArray(value) ? value.find((v) => !options.includes(v)) : typeof value === 'string' && value !== '' && !options.includes(value) ? value : undefined;

/** The empty value for a type, so an input is always controlled. */
export const emptyValue = (t: CustomFieldType): CustomFieldScalar => (t === 'checkbox' ? false : t === 'multi_select' ? [] : '');

/** Treat '', [] and null as "no value" (a checkbox is never empty). */
export const isBlank = (def: Pick<CustomFieldDefinition, 'fieldType'>, v: CustomFieldScalar | undefined) =>
  v === null || v === undefined || (def.fieldType !== 'checkbox' && (v === '' || (Array.isArray(v) && v.length === 0)));

/** One input for one field, by type. Used in the live preview, on the person sheet and in Edit my details. */
export function CustomFieldInput({
  def,
  value,
  onChange,
  disabled,
  error,
  idPrefix,
}: {
  def: Pick<CustomFieldDefinition, 'id' | 'label' | 'helpText' | 'fieldType' | 'options' | 'required'> & { allowOther?: boolean };
  value: CustomFieldScalar;
  onChange: (v: CustomFieldScalar) => void;
  disabled?: boolean;
  error?: string | null;
  idPrefix?: string;
}) {
  const auto = useId();
  const id = `${idPrefix ?? auto}-f${def.id}`;
  const t = def.fieldType;
  const text = typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value);
  const aria = fieldAria(id, error, def.helpText);
  const stored = def.allowOther ? otherIn(def.options, value) : undefined;
  // "Other" can be ticked before any text is typed, so the tick is kept here and the text lives in the value.
  const [otherTicked, setOtherTicked] = useState(false);
  const otherOn = def.allowOther === true && (otherTicked || stored !== undefined);
  const otherText = stored === undefined ? '' : stored.startsWith(OTHER_PREFIX) ? textOfOther(stored) : stored;
  const otherId = `${id}-other`;
  const otherInput = otherOn && (
    <div className="mt-2">
      <label htmlFor={otherId} className="mb-1 block text-sm font-semibold">
        {def.label}: describe your other answer
      </label>
      <input
        id={otherId}
        value={otherText}
        maxLength={OTHER_MAX}
        autoComplete="off"
        disabled={disabled}
        aria-invalid={otherText.trim() === '' ? true : undefined}
        aria-describedby={`${otherId}-msg`}
        onChange={(e) => {
          setOtherTicked(true);
          const next = e.target.value.trim() === '' ? '' : `${OTHER_PREFIX}${e.target.value}`;
          if (t === 'select') return onChange(next || OTHER_PREFIX);
          const kept = (Array.isArray(value) ? value : []).filter((v) => v !== stored);
          onChange(next ? [...kept, next] : kept);
        }}
        className={`${inputCls} h-12`}
      />
      <p id={`${otherId}-msg`} className={`mt-1 text-sm ${otherText.trim() === '' ? 'font-semibold text-[var(--clay-ink)]' : 'text-[var(--ink-2)]'}`}>
        {otherText.trim() === '' ? 'Type your answer, or untick Other. An empty Other is not saved.' : `${otherText.length}/${OTHER_MAX}`}
      </p>
    </div>
  );

  if (t === 'checkbox')
    return (
      <div>
        <label className="flex min-h-11 items-center gap-3 text-[16px] font-semibold">
          <input id={id} type="checkbox" checked={value === true} disabled={disabled} onChange={(e) => onChange(e.target.checked)} aria-describedby={def.helpText ? `${id}-msg` : undefined} className="size-5 shrink-0 accent-[var(--forest)]" />
          {def.label}
          {def.required && <span className="font-normal text-[var(--ink-2)]"> (required)</span>}
        </label>
        {error ? <p id={`${id}-msg`} className="text-sm font-semibold text-[var(--clay-ink)]">{error}</p> : def.helpText && <p id={`${id}-msg`} className="text-sm text-[var(--ink-2)]">{def.helpText}</p>}
      </div>
    );

  if (t === 'multi_select') {
    const chosen = Array.isArray(value) ? value : [];
    return (
      <fieldset disabled={disabled} className="min-w-0" aria-describedby={error || def.helpText ? `${id}-msg` : undefined}>
        <legend className="mb-1.5 text-[15px] font-semibold">
          {def.label}
          {def.required && <span className="font-normal text-[var(--ink-2)]"> (required)</span>}
        </legend>
        <div className="flex flex-wrap gap-2">
          {def.options.map((o) => {
            const on = chosen.includes(o);
            return (
              <label
                key={o}
                className={`press flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[15px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--honey)] ${
                  on ? 'border-transparent bg-[var(--accent)] text-[var(--on-accent)]' : 'border-[var(--line)] bg-[var(--surface)]'
                }`}
              >
                <input type="checkbox" checked={on} onChange={() => onChange(on ? chosen.filter((c) => c !== o) : [...chosen, o])} className="sr-only" />
                {o}
              </label>
            );
          })}
          {def.options.length === 0 && !def.allowOther && <p className="text-sm text-[var(--ink-2)]">No options yet.</p>}
          {def.allowOther && (
            <label
              className={`press flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[15px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--honey)] ${
                otherOn ? 'border-transparent bg-[var(--accent)] text-[var(--on-accent)]' : 'border-[var(--line)] bg-[var(--surface)]'
              }`}
            >
              <input
                type="checkbox"
                checked={otherOn}
                onChange={() => {
                  if (otherOn) {
                    setOtherTicked(false);
                    onChange(chosen.filter((c) => c !== stored));
                  } else setOtherTicked(true);
                }}
                className="sr-only"
              />
              Other
            </label>
          )}
        </div>
        {otherInput}
        {error ? <p id={`${id}-msg`} className="mt-1.5 text-sm font-semibold text-[var(--clay-ink)]">{error}</p> : def.helpText && <p id={`${id}-msg`} className="mt-1.5 text-sm text-[var(--ink-2)]">{def.helpText}</p>}
      </fieldset>
    );
  }

  return (
    <Field id={id} label={def.label} required={def.required} hint={def.helpText} error={error}>
      {t === 'long_text' ? (
        <textarea {...aria} value={text} rows={4} maxLength={2000} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={`${inputCls} py-2.5`} />
      ) : t === 'select' ? (
        <>
          <select
            {...aria}
            value={otherOn ? OTHER_SELECT : text}
            disabled={disabled}
            onChange={(e) => {
              const v = e.target.value;
              setOtherTicked(v === OTHER_SELECT);
              onChange(v === OTHER_SELECT ? OTHER_PREFIX : v);
            }}
            className={`${inputCls} h-12`}
          >
            <option value="">Not chosen</option>
            {def.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
            {def.allowOther && <option value={OTHER_SELECT}>Other</option>}
          </select>
          {otherInput}
        </>
      ) : (
        <input
          {...aria}
          type={t === 'number' ? 'number' : t === 'date' ? 'date' : t === 'url' ? 'url' : t === 'email' ? 'email' : t === 'phone' ? 'tel' : 'text'}
          inputMode={t === 'phone' ? 'tel' : t === 'number' ? 'decimal' : undefined}
          autoComplete="off"
          value={text}
          maxLength={t === 'text' || t === 'url' || t === 'email' || t === 'phone' ? 300 : undefined}
          disabled={disabled}
          onChange={(e) => onChange(t === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
          className={`${inputCls} h-12`}
        />
      )}
    </Field>
  );
}

/** A value as text, in words: links and emails are links, yes/no is written out, dates are formatted. */
export function CustomFieldValueText({ type, value }: { type: CustomFieldType; value: CustomFieldScalar }): ReactNode {
  if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) return <span className="text-[var(--ink-2)]">Not set</span>;
  if (type === 'checkbox') return value ? 'Yes' : 'No';
  if (type === 'multi_select' && Array.isArray(value)) return value.join(', ');
  const s = String(value);
  if (type === 'date') return formatDate(s);
  const link = 'font-semibold underline underline-offset-2 break-all';
  if (type === 'url' && /^https?:\/\//i.test(s))
    return (
      <a href={s} target="_blank" rel="noopener noreferrer" className={link}>
        {s}
      </a>
    );
  if (type === 'email') return <a href={`mailto:${s}`} className={link}>{s}</a>;
  if (type === 'phone') return <a href={`tel:${s.replace(/[^\d+]/g, '')}`} className={link}>{s}</a>;
  return s;
}

/** Fields that apply to a person type and are not archived. */
export const applicable = (values: CustomFieldValue[], personType?: PersonType) =>
  values.filter((v) => !v.field.archived && (!personType || !v.field.appliesTo || v.field.appliesTo.includes(personType)));

/**
 * A person's custom values as one small form with its own Save button. The caller loads `values` and supplies `save`.
 * Required fields are checked here; the server checks every type again.
 */
export function CustomFieldsForm({
  title,
  note,
  values,
  save,
  onSaved,
}: {
  title: string;
  note?: string;
  values: CustomFieldValue[];
  save: (values: { fieldId: number; value: CustomFieldScalar }[]) => Promise<PersonActionResult>;
  onSaved: () => void;
}) {
  const uid = useId();
  const start = () => Object.fromEntries(values.map((v) => [v.field.id, v.value ?? emptyValue(v.field.fieldType)])) as Record<number, CustomFieldScalar>;
  const [draft, setDraft] = useState(start);
  const [baseline, setBaseline] = useState(() => JSON.stringify(start()));
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // A required field left empty keeps Save available, so pressing it explains what is missing.
  const dirty = JSON.stringify(draft) !== baseline || values.some((v) => v.field.required && isBlank(v.field, draft[v.field.id]));

  if (values.length === 0) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const missing: Record<number, string> = {};
    for (const v of values) if (v.field.required && isBlank(v.field, draft[v.field.id])) missing[v.field.id] = `${v.field.label} is required.`;
    const required = Object.keys(missing).length;
    for (const v of values) if (draft[v.field.id] === OTHER_PREFIX) missing[v.field.id] = OTHER_BLANK;
    setErrors(missing);
    if (required) return setError(`Fill in ${required === 1 ? 'the required field' : 'the required fields'} to save.`);
    if (Object.keys(missing).length) return setError(OTHER_BLANK);
    setSaving(true);
    const changed = values
      .filter((v) => JSON.stringify(draft[v.field.id]) !== JSON.stringify(v.value ?? emptyValue(v.field.fieldType)))
      .map((v) => ({ fieldId: v.field.id, value: isBlank(v.field, draft[v.field.id]) ? null : (draft[v.field.id] ?? null) }));
    const r = await run(() => save(changed), 'The details were not saved. Try again.');
    setSaving(false);
    if (!r.ok) return setError(r.error);
    setBaseline(JSON.stringify(draft));
    onSaved();
  };

  return (
    <form noValidate onSubmit={submit} aria-busy={saving} aria-labelledby={`${uid}-title`} className="flex flex-col gap-4">
      <div>
        <h3 id={`${uid}-title`} style={HEADING} className="text-[17px] font-bold">
          {title}
        </h3>
        {note && <p className="text-sm text-[var(--ink-2)]">{note}</p>}
      </div>
      {values.map((v) => (
        <CustomFieldInput
          key={v.field.id}
          def={v.field}
          idPrefix={uid}
          value={draft[v.field.id] ?? emptyValue(v.field.fieldType)}
          error={errors[v.field.id]}
          disabled={saving}
          onChange={(val) => setDraft((d) => ({ ...d, [v.field.id]: val }))}
        />
      ))}
      {error && <Alert>{error}</Alert>}
      <button type="submit" disabled={saving || !dirty} className={`${btn.primary} self-start`}>
        {saving && <Loader2 size={18} aria-hidden className="animate-spin" />}
        {saving ? 'Saving' : 'Save details'}
      </button>
    </form>
  );
}
