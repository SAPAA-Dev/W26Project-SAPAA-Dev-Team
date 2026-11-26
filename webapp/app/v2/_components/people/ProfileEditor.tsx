'use client';

import { useId, useRef, useState, type HTMLInputAutoCompleteAttribute, type ReactNode } from 'react';
import { AlertCircle, Camera, Loader2, Plus, Trash2 } from 'lucide-react';
import type { LoginMethod, PersonActionResult, PersonProfile, PersonProfileInput, PersonType, PhoneKind } from '@/lib/personTypes';
import { btn, Field, fieldAria, inputCls } from '@/app/v2/_components/flows/ui';
import { HEADING } from '@/app/v2/_components/sites/ui';
import { Avatar, run, TYPE_HELP, TYPE_LABEL } from './bits';

/* US 1.0.7 (F016d): one editor for every Annex attribute. An admin edits any Person with it (admin People page,
   Profile tab); a member edits their own with it (/v2/me, "Edit my details"). The mode only decides which
   fields show; the server actions check who may change what again. */

export interface EmailInput { email: string; label: string | null; isPrimary: boolean }
export interface PhoneInput { number: string; kind: PhoneKind; isPrimary: boolean }

/** The five server actions the editor needs, already bound to one Person (admin) or to the caller (member). */
export interface ProfileActions {
  updateProfile: (patch: PersonProfileInput) => Promise<PersonActionResult>;
  setEmails: (emails: EmailInput[]) => Promise<PersonActionResult>;
  setPhones: (phones: PhoneInput[]) => Promise<PersonActionResult>;
  setPhoto: (form: FormData) => Promise<PersonActionResult<{ photoUrl: string }>>;
  removePhoto: () => Promise<PersonActionResult>;
}

const BIO_MAX = 500;
const NAME_MAX = 29;
const FIELD_MAX = 100;
const PHOTO_MAX = 5 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const KIND_LABEL: Record<PhoneKind, string> = { mobile: 'Mobile', home: 'Home', work: 'Work', other: 'Other' };
const LOGIN_LABEL: Record<LoginMethod, string> = { google: 'Google', microsoft: 'Microsoft', email: 'Email' };

/** Every leap year from this year back to 1904, newest first (the control list the Annex asks for). */
export const leapYears = (now = new Date().getFullYear()) => {
  const out: number[] = [];
  for (let y = now - (now % 4); y >= 1904; y -= 4) out.push(y);
  return out;
};

interface Row { key: number; primary: boolean }
type EmailRow = Row & { email: string; label: string };
type PhoneRow = Row & { number: string; kind: PhoneKind };

interface Draft {
  displayName: string;
  personType: PersonType;
  firstName: string;
  lastName: string;
  otherNames: string;
  nickname: string;
  pronouns: string;
  preferredLogin: LoginMethod | '';
  street: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
  leapYear: string;
  biography: string;
  ecName: string;
  ecRelationship: string;
  ecPhone: string;
  ecNotes: string;
  emails: EmailRow[];
  phones: PhoneRow[];
}

let nextKey = 1;
const s = (v: string | null | undefined) => v ?? '';

function toDraft(displayName: string, p: PersonProfile): Draft {
  return {
    displayName,
    personType: p.personType,
    firstName: s(p.firstName),
    lastName: s(p.lastName),
    otherNames: s(p.otherNames),
    nickname: s(p.nickname),
    pronouns: s(p.pronouns),
    preferredLogin: p.preferredLogin ?? '',
    street: s(p.address.street),
    city: s(p.address.city),
    province: s(p.address.province),
    postalCode: s(p.address.postalCode),
    country: s(p.address.country),
    leapYear: p.nearestLeapYear ? String(p.nearestLeapYear) : '',
    biography: s(p.biography),
    ecName: s(p.emergencyContact.name),
    ecRelationship: s(p.emergencyContact.relationship),
    ecPhone: s(p.emergencyContact.phone),
    ecNotes: s(p.emergencyContact.notes),
    emails: p.emails.map((e) => ({ key: nextKey++, email: e.email, label: s(e.label), primary: e.isPrimary })),
    phones: p.phones.map((x) => ({ key: nextKey++, number: x.number, kind: x.kind, primary: x.isPrimary })),
  };
}

/** Blank rows dropped, and exactly one primary when the list is not empty. */
function emailsOut(rows: EmailRow[]): EmailInput[] {
  const kept = rows.filter((r) => r.email.trim());
  const at = Math.max(0, kept.findIndex((r) => r.primary));
  return kept.map((r, i) => ({ email: r.email.trim(), label: r.label.trim() || null, isPrimary: i === at }));
}
function phonesOut(rows: PhoneRow[]): PhoneInput[] {
  const kept = rows.filter((r) => r.number.trim());
  const at = Math.max(0, kept.findIndex((r) => r.primary));
  return kept.map((r, i) => ({ number: r.number.trim(), kind: r.kind, isPrimary: i === at }));
}

const orNull = (v: string) => v.trim() || null;

function validate(d: Draft, admin: boolean): string | null {
  if (admin && !d.displayName.trim()) return 'Enter the name that is shown for this Person.';
  const bad = d.emails.find((r) => r.email.trim() && !EMAIL.test(r.email.trim()));
  if (bad) return `“${bad.email.trim()}” is not a valid email address, like name@example.com.`;
  const seen = new Set<string>();
  for (const r of d.emails) {
    const k = r.email.trim().toLowerCase();
    if (!k) continue;
    if (seen.has(k)) return `${r.email.trim()} is listed twice.`;
    seen.add(k);
  }
  if (d.biography.length > BIO_MAX) return `The biography must be ${BIO_MAX} characters or fewer.`;
  return null;
}

export function ProfileEditor({
  mode,
  displayName,
  profile,
  actions,
  onSaved,
  onPhotoChanged,
}: {
  mode: 'admin' | 'member';
  displayName: string;
  profile: PersonProfile;
  actions: ProfileActions;
  /** Called once everything is stored, with a message for a toast. */
  onSaved: (message: string) => void;
  /** Called after a photo is uploaded or removed (they save at once), so the page can refresh. */
  onPhotoChanged?: () => void;
}) {
  const admin = mode === 'admin';
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const [draft, setDraft] = useState(() => toDraft(displayName, profile));
  const [baseline, setBaseline] = useState(() => JSON.stringify(toDraft(displayName, profile), (k, v) => (k === 'key' ? undefined : v)));
  const [photo, setPhoto] = useState(profile.photoUrl);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailErrors, setEmailErrors] = useState<Record<number, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const snapshot = (d: Draft) => JSON.stringify(d, (k, v) => (k === 'key' ? undefined : v));
  const dirty = snapshot(draft) !== baseline;
  const years = leapYears();
  if (draft.leapYear && !years.includes(Number(draft.leapYear))) years.push(Number(draft.leapYear));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setEmailErrors(Object.fromEntries(draft.emails
      .filter((row) => row.email.trim() && !EMAIL.test(row.email.trim()))
      .map((row) => [row.key, 'Enter a valid email address, like name@example.com.'])));
    const problem = validate(draft, admin);
    if (problem) return setError(problem);
    setSaving(true);
    const patch: PersonProfileInput = {
      ...(admin && { displayName: draft.displayName.trim(), personType: draft.personType, otherNames: orNull(draft.otherNames) }),
      firstName: orNull(draft.firstName),
      lastName: orNull(draft.lastName),
      nickname: orNull(draft.nickname),
      pronouns: orNull(draft.pronouns),
      preferredLogin: draft.preferredLogin || null,
      address: { street: orNull(draft.street), city: orNull(draft.city), province: orNull(draft.province), postalCode: orNull(draft.postalCode), country: orNull(draft.country) },
      nearestLeapYear: draft.leapYear ? Number(draft.leapYear) : null,
      biography: orNull(draft.biography),
      emergencyContact: { name: orNull(draft.ecName), relationship: orNull(draft.ecRelationship), phone: orNull(draft.ecPhone), notes: orNull(draft.ecNotes) },
    };
    const first = await run(() => actions.updateProfile(patch), 'Your details were not saved. Try again.');
    if (!first.ok) {
      setSaving(false);
      return setError(first.error);
    }
    // The details are stored; a failure below must say so, or the person would save the same details again.
    const before = JSON.parse(baseline) as Draft;
    const stored = 'Your other details were saved, but ';
    const emails = emailsOut(draft.emails);
    if (JSON.stringify(emails) !== JSON.stringify(emailsOut(before.emails.map((r) => ({ ...r, key: 0 }))))) {
      const r = await run(() => actions.setEmails(emails), 'Try again.');
      if (!r.ok) {
        setSaving(false);
        return setError(`${stored}the emails were not: ${r.error}`);
      }
    }
    const phones = phonesOut(draft.phones);
    if (JSON.stringify(phones) !== JSON.stringify(phonesOut(before.phones.map((r) => ({ ...r, key: 0 }))))) {
      const r = await run(() => actions.setPhones(phones), 'Try again.');
      if (!r.ok) {
        setSaving(false);
        return setError(`${stored}the phone numbers were not: ${r.error}`);
      }
    }
    setSaving(false);
    setBaseline(snapshot(draft));
    onSaved(admin ? 'Profile saved.' : 'Your details were saved.');
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    if (!PHOTO_TYPES.includes(file.type)) return setPhotoError('Choose a JPEG, PNG or WebP photo.');
    if (file.size > PHOTO_MAX) return setPhotoError('The photo must be 5 MB or smaller.');
    setPhotoBusy(true);
    const form = new FormData();
    form.set('photo', file);
    const r = await run(() => actions.setPhoto(form), 'The photo was not saved. Try again.');
    setPhotoBusy(false);
    if (fileRef.current) fileRef.current.value = '';
    if (!r.ok) return setPhotoError(r.error);
    setPhoto(r.data.photoUrl);
    onPhotoChanged?.();
  };
  const removePhoto = async () => {
    setPhotoError(null);
    setPhotoBusy(true);
    const r = await run(() => actions.removePhoto(), 'The photo was not removed. Try again.');
    setPhotoBusy(false);
    if (!r.ok) return setPhotoError(r.error);
    setPhoto(null);
    onPhotoChanged?.();
  };

  const text = (key: keyof Draft, label: string, extra: { max?: number; auto?: HTMLInputAutoCompleteAttribute; hint?: ReactNode; type?: string; inputMode?: 'tel' | 'email' } = {}) => (
    <Field id={id(key)} label={label} hint={extra.hint}>
      <input
        {...fieldAria(id(key), null, extra.hint)}
        type={extra.type ?? 'text'}
        inputMode={extra.inputMode}
        value={String(draft[key])}
        maxLength={extra.max ?? FIELD_MAX}
        autoComplete={extra.auto ?? 'off'}
        onChange={(e) => set({ [key]: e.target.value } as Partial<Draft>)}
        className={`${inputCls} h-12`}
      />
    </Field>
  );

  return (
    <form noValidate onSubmit={submit} aria-busy={saving} className="flex flex-col gap-7 pt-1">
      <Section title="Photo" note="So other members can find you in the natural area.">
        <div className="flex items-center gap-4">
          <Avatar name={draft.displayName || displayName} url={photo} size={72} />
          <div className="flex flex-wrap gap-2">
            <label
              className={`${btn.secondary} min-h-11 cursor-pointer px-4 text-[15px] focus-control ${photoBusy ? 'opacity-60' : ''}`}
            >
              {photoBusy ? <Loader2 size={16} aria-hidden className="animate-spin" /> : <Camera size={16} aria-hidden />}
              {photo ? 'Change photo' : 'Upload photo'}
              <input
                ref={fileRef}
                type="file"
                accept={PHOTO_TYPES.join(',')}
                disabled={photoBusy}
                onChange={(e) => void upload(e.target.files?.[0])}
                className="sr-only"
              />
            </label>
            {photo && (
              <button type="button" onClick={removePhoto} disabled={photoBusy} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
                <Trash2 size={16} aria-hidden />
                Remove photo
              </button>
            )}
          </div>
        </div>
        <p className="text-sm text-[var(--ink-2)]">JPEG, PNG or WebP, up to 5 MB. A photo saves as soon as you choose it.</p>
        {photoError && <Alert>{photoError}</Alert>}
      </Section>

      <Section title="Names">
        {admin && (
          <>
            <Field id={id('displayName')} label="Name shown" required counter={`${draft.displayName.length}/${NAME_MAX}`}>
              <input
                {...fieldAria(id('displayName'))}
                value={draft.displayName}
                maxLength={NAME_MAX}
                autoComplete="off"
                onChange={(e) => set({ displayName: e.target.value })}
                className={`${inputCls} h-12`}
              />
            </Field>
            <Field id={id('personType')} label="Type of Person" hint={TYPE_HELP[draft.personType]}>
              <select {...fieldAria(id('personType'), null, true)} value={draft.personType} onChange={(e) => set({ personType: e.target.value as PersonType })} className={`${inputCls} h-12`}>
                {(Object.keys(TYPE_LABEL) as PersonType[]).map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
            </Field>
          </>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {text('firstName', 'First name', { auto: 'given-name' })}
          {text('lastName', 'Last name', { auto: 'family-name' })}
        </div>
        {admin && text('otherNames', 'Other names', { hint: 'Middle names, maiden name, or a name used before.' })}
        <div className="grid gap-4 sm:grid-cols-2">
          {text('nickname', 'Nickname', { auto: 'nickname' })}
          {text('pronouns', 'Pronouns', { hint: 'For example she/her, he/him, they/them.' })}
        </div>
      </Section>

      <Section title="Email addresses" note="At least one is needed. The primary one is where SAPAA writes first.">
        <EmailRows rows={draft.emails} errors={emailErrors} onChange={(emails) => { set({ emails }); setEmailErrors({}); }} group={id('email-primary')} />
      </Section>

      <Section title="Phone numbers" note="Optional, with the kind of phone and a primary. Approved members see your emails and phones in the members roster, as the Societies Act asks.">
        <PhoneRows rows={draft.phones} onChange={(phones) => set({ phones })} group={id('phone-primary')} />
      </Section>

      <Section title="Address" note="Street and city are needed for a complete profile. The address is never shown to other members.">
        {text('street', 'Street address', { auto: 'street-address' })}
        <div className="grid gap-4 sm:grid-cols-2">
          {text('city', 'City', { auto: 'address-level2' })}
          {text('province', 'Province or state', { auto: 'address-level1' })}
          {text('postalCode', 'Postal code', { auto: 'postal-code', max: 20 })}
          {text('country', 'Country', { auto: 'country-name' })}
        </div>
      </Section>

      <Section title="About you">
        <Field
          id={id('leapYear')}
          label="Nearest leap year"
          hint="Optional. The leap year nearest your birthday, or one that reasonably stands for your generation."
        >
          <select {...fieldAria(id('leapYear'), null, true)} value={draft.leapYear} onChange={(e) => set({ leapYear: e.target.value })} className={`${inputCls} h-12`}>
            <option value="">Not chosen</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </Field>
        <Field id={id('preferredLogin')} label="Preferred sign-in method" hint="Which way you like to sign in. It does not change how you can sign in.">
          <select
            {...fieldAria(id('preferredLogin'), null, true)}
            value={draft.preferredLogin}
            onChange={(e) => set({ preferredLogin: e.target.value as LoginMethod | '' })}
            className={`${inputCls} h-12`}
          >
            <option value="">No preference</option>
            {(Object.keys(LOGIN_LABEL) as LoginMethod[]).map((m) => (
              <option key={m} value={m}>
                {LOGIN_LABEL[m]}
              </option>
            ))}
          </select>
        </Field>
        <Field id={id('biography')} label="Biography" hint="Optional. What do you want fellow members to know about?" counter={`${draft.biography.length}/${BIO_MAX}`}>
          <textarea
            {...fieldAria(id('biography'), null, true)}
            value={draft.biography}
            maxLength={BIO_MAX}
            rows={5}
            onChange={(e) => set({ biography: e.target.value })}
            className={`${inputCls} py-2.5`}
          />
        </Field>
        <p role="status" className="sr-only">
          {`${draft.biography.length} of ${BIO_MAX} characters used in the biography`}
        </p>
      </Section>

      <Section title="Emergency contact" note="Who to call for this Person in an emergency. Optional for government officials.">
        <div className="grid gap-4 sm:grid-cols-2">
          {text('ecName', 'Emergency contact name', { auto: 'off' })}
          {text('ecRelationship', 'Emergency contact relationship')}
        </div>
        {text('ecPhone', 'Emergency contact phone', { type: 'tel', inputMode: 'tel', max: 30 })}
        {text('ecNotes', 'Emergency contact notes', { hint: 'Allergies, medical notes, or the best time to call.' })}
      </Section>

      <div className="sticky bottom-0 z-10 -mx-5 flex flex-col gap-2 border-t border-[var(--line)] bg-[var(--surface)] px-5 pt-3 pb-3">
        {error && <Alert>{error}</Alert>}
        <button type="submit" disabled={saving || !dirty} className={btn.primary}>
          {saving && <Loader2 size={18} aria-hidden className="animate-spin" />}
          {saving ? 'Saving' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-1.5 text-[15px] font-semibold text-[var(--clay-ink)]">
      <AlertCircle size={16} aria-hidden className="mt-0.5 shrink-0" />
      {children}
    </p>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h3 style={HEADING} className="text-[17px] font-bold">
          {title}
        </h3>
        {note && <p className="text-sm text-[var(--ink-2)]">{note}</p>}
      </div>
      {children}
    </section>
  );
}

const ROW = 'rounded-[var(--radius-m)] border border-[var(--line)] bg-[var(--bg)] p-3';

function RowTools({ label, group, primary, onPrimary, onRemove }: { label: string; group: string; primary: boolean; onPrimary: () => void; onRemove: () => void }) {
  return (
    <>
      <label className="flex min-h-11 items-center gap-2 text-[15px] font-semibold">
        <input type="radio" name={group} checked={primary} onChange={onPrimary} aria-label={`Primary ${label}`} className="size-5 accent-[var(--forest)]" />
        Primary
      </label>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="press grid size-11 shrink-0 place-items-center rounded-full text-[var(--ink-2)] hover:bg-[var(--bg-sunken)]"
      >
        <Trash2 size={18} aria-hidden />
      </button>
    </>
  );
}

/** Make `at` the one primary row, or the first row when the primary was just removed. */
function withPrimary<T extends Row>(rows: T[], at: number): T[] {
  return rows.map((r, i) => ({ ...r, primary: i === at }));
}

function EmailRows({ rows, errors, onChange, group }: { rows: EmailRow[]; errors: Record<number, string>; onChange: (r: EmailRow[]) => void; group: string }) {
  const uid = useId();
  const edit = (i: number, patch: Partial<EmailRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="flex flex-col gap-3">
      {rows.length === 0 && <p className="text-[15px] text-[var(--ink-2)]">No email yet.</p>}
      {rows.map((r, i) => (
        <div key={r.key} className={ROW}>
          <Field id={`${uid}-e${r.key}`} label={`Email ${i + 1}`} error={errors[r.key]}>
            <input
              {...fieldAria(`${uid}-e${r.key}`, errors[r.key])}
              type="email"
              inputMode="email"
              autoComplete="off"
              value={r.email}
              maxLength={254}
              onChange={(e) => edit(i, { email: e.target.value })}
              className={`${inputCls} h-12`}
            />
          </Field>
          <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
            <div className="min-w-32 flex-1">
              <Field id={`${uid}-l${r.key}`} label={`Label for email ${i + 1}`}>
                <input
                  {...fieldAria(`${uid}-l${r.key}`)}
                  value={r.label}
                  maxLength={FIELD_MAX}
                  placeholder="Home, work, old"
                  onChange={(e) => edit(i, { label: e.target.value })}
                  className={`${inputCls} h-12`}
                />
              </Field>
            </div>
            <RowTools
              label={`email ${i + 1}`}
              group={group}
              primary={r.primary}
              onPrimary={() => onChange(withPrimary(rows, i))}
              onRemove={() => {
                const left = rows.filter((_, j) => j !== i);
                onChange(r.primary && left.length ? withPrimary(left, 0) : left);
              }}
            />
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...rows, { key: nextKey++, email: '', label: '', primary: rows.length === 0 }])}
        className={`${btn.secondary} min-h-11 self-start px-4 text-[15px]`}
      >
        <Plus size={16} aria-hidden />
        Add an email
      </button>
    </div>
  );
}

function PhoneRows({ rows, onChange, group }: { rows: PhoneRow[]; onChange: (r: PhoneRow[]) => void; group: string }) {
  const uid = useId();
  const edit = (i: number, patch: Partial<PhoneRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="flex flex-col gap-3">
      {rows.length === 0 && <p className="text-[15px] text-[var(--ink-2)]">No phone number yet.</p>}
      {rows.map((r, i) => (
        <div key={r.key} className={ROW}>
          <Field id={`${uid}-n${r.key}`} label={`Phone ${i + 1}`}>
            <input
              {...fieldAria(`${uid}-n${r.key}`)}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              value={r.number}
              maxLength={30}
              placeholder="780 555 0123"
              onChange={(e) => edit(i, { number: e.target.value })}
              className={`${inputCls} h-12`}
            />
          </Field>
          <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
            <div className="min-w-32 flex-1">
              <Field id={`${uid}-k${r.key}`} label={`Kind of phone ${i + 1}`}>
                <select {...fieldAria(`${uid}-k${r.key}`)} value={r.kind} onChange={(e) => edit(i, { kind: e.target.value as PhoneKind })} className={`${inputCls} h-12`}>
                  {(Object.keys(KIND_LABEL) as PhoneKind[]).map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABEL[k]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <RowTools
              label={`phone ${i + 1}`}
              group={group}
              primary={r.primary}
              onPrimary={() => onChange(withPrimary(rows, i))}
              onRemove={() => {
                const left = rows.filter((_, j) => j !== i);
                onChange(r.primary && left.length ? withPrimary(left, 0) : left);
              }}
            />
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...rows, { key: nextKey++, number: '', kind: 'mobile', primary: rows.length === 0 }])}
        className={`${btn.secondary} min-h-11 self-start px-4 text-[15px]`}
      >
        <Plus size={16} aria-hidden />
        Add a phone number
      </button>
    </div>
  );
}
