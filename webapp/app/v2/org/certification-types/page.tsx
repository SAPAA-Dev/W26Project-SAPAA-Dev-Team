'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api/v1/client';
import type { CertificationType, OrganizationCertificationTypes } from '@/lib/api/v1/types';
import { PageHeader, SectionTitle, btn, card, ErrorState, Field, fieldAria, inputCls, tabBarPadding } from '@/app/v2/_components/flows/ui';
import { invalidate } from '@/app/v2/_lib/useApi';

export default function CertificationTypesPage() {
  const [organizations, setOrganizations] = useState<OrganizationCertificationTypes[] | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loadingError, setLoadingError] = useState<Error | null>(null);
  const [editing, setEditing] = useState<CertificationType | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [issuer, setIssuer] = useState('');
  const [expiryRequired, setExpiryRequired] = useState(true);
  const [nameError, setNameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const nameInput = useRef<HTMLInputElement>(null);
  const descriptionInput = useRef<HTMLTextAreaElement>(null);
  const organization = organizations?.find((item) => item.id === selectedId) ?? organizations?.[0] ?? null;

  useEffect(() => {
    if (nameError && !saving) nameInput.current?.focus();
  }, [nameError, saving]);

  useEffect(() => {
    let active = true;
    api.certificationTypes().then(
      (result) => { if (active) setOrganizations(result); },
      (error) => { if (active) setLoadingError(error instanceof Error ? error : new Error('The certification types did not load.')); }
    );
    return () => { active = false; };
  }, [loadAttempt]);

  function clearForm() {
    setEditing(null);
    setName('');
    setDescription('');
    setIssuer('');
    setExpiryRequired(true);
    setNameError(null);
    setFormError(null);
  }

  function startEdit(type: CertificationType) {
    setEditing(type);
    setName(type.name);
    setDescription(type.description);
    setIssuer(type.issuer);
    setExpiryRequired(type.expiryRequired);
    setSaved(null);
    setNameError(null);
    setFormError(null);
    descriptionInput.current?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaved(null);
    setFormError(null);
    if (!name.trim()) {
      setNameError('Enter the certification type name.');
      // The effect does not run again when the same error repeats, so a second empty submit focuses here.
      nameInput.current?.focus();
      return;
    }
    if (!organization) {
      setFormError('Choose an organization.');
      return;
    }
    setNameError(null);
    setSaving(true);
    try {
      const details = { organizationId: organization.id, description, issuer, expiryRequired };
      const result = editing
        ? await api.editCertificationType(editing.id, details)
        : await api.createCertificationType({ ...details, name });
      if (!editing) invalidate('work-party-options:');
      setOrganizations((current) => current?.map((item) => item.id === organization.id
        ? { ...item, types: [...item.types.filter((type) => type.id !== result.id), result].sort((first, second) => first.name.localeCompare(second.name)) }
        : item) ?? null);
      clearForm();
      setSaved(`${result.name} was saved.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The certification type was not saved.';
      if (!editing && error instanceof ApiError && error.status === 409) {
        setNameError(message);
      } else {
        setFormError(message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Organization" title="Certification types" back={
        <Link href="/v2/org" aria-label="Back to organization tools" className={`${btn.onPhoto} -ml-1`}>
          <ArrowLeft size={22} aria-hidden />
        </Link>
      } />
      <main className="mx-auto max-w-3xl px-4 pt-6 md:px-8" style={tabBarPadding}>
        {loadingError ? <ErrorState title="The certification types did not load" error={loadingError} onRetry={() => { setLoadingError(null); setLoadAttempt((value) => value + 1); }} /> :
          !organizations ? <p role="status">Loading</p> :
          !organization ? <p>No organization is assigned to your admin account.</p> : (
            <>
              <Field id="organization" label="Organization">
                <select id="organization" className={`${inputCls} min-h-12`} value={organization.id} disabled={saving}
                  onChange={(event) => { setSelectedId(Number(event.target.value)); clearForm(); setSaved(null); }}>
                  {organizations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </Field>
              <div className="mb-2 mt-6"><SectionTitle>{editing ? 'Edit certification type' : 'Add a certification type'}</SectionTitle></div>
              <form onSubmit={submit} noValidate className={`${card} space-y-4 p-4`}>
                <Field id="certification-name" label="Name" required error={nameError}>
                  <input ref={nameInput} {...fieldAria('certification-name', nameError)} className={`${inputCls} min-h-12`} value={name}
                    onChange={(event) => { setName(event.target.value); setNameError(null); }} maxLength={200} readOnly={!!editing || saving} />
                </Field>
                <Field id="certification-description" label="Description">
                  <textarea ref={descriptionInput} id="certification-description" className={`${inputCls} py-3`} rows={3} value={description}
                    onChange={(event) => setDescription(event.target.value)} maxLength={4000} readOnly={saving} />
                </Field>
                <Field id="certification-issuer" label="Issuer">
                  <input id="certification-issuer" className={`${inputCls} min-h-12`} value={issuer}
                    onChange={(event) => setIssuer(event.target.value)} maxLength={200} readOnly={saving} />
                </Field>
                <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" checked={expiryRequired} disabled={saving}
                    onChange={(event) => setExpiryRequired(event.target.checked)} className="size-5 accent-[var(--forest)]" />
                  Expiry date required
                </label>
                {formError && <p role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">{formError}</p>}
                {saved && <p role="status" className="text-sm font-semibold">{saved}</p>}
                <div className="flex flex-wrap gap-3">
                  {/* aria-disabled, not disabled, keeps keyboard focus on the button or field while it saves. */}
                  <button type="submit" aria-disabled={saving} className={`${btn.primary} aria-disabled:cursor-not-allowed aria-disabled:opacity-45`}>
                    {saving && <Loader2 size={18} aria-hidden className="animate-spin" />}
                    {saving ? 'Saving…' : editing ? 'Save changes' : 'Add type'}
                  </button>
                  {editing && <button type="button" onClick={clearForm} disabled={saving} className={btn.secondary}>Cancel</button>}
                </div>
              </form>
              <div className="mb-2 mt-6"><SectionTitle>Certification types</SectionTitle></div>
              {organization.types.length === 0 ? <p>No certification types yet.</p> : (
                <ul className={`${card} divide-y divide-[var(--line)]`}>
                  {organization.types.map((type) => (
                    <li key={type.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                      <div><p className="font-semibold">{type.name}</p>
                        {type.description && <p>{type.description}</p>}
                        {type.issuer && <p className="text-sm text-[var(--ink-2)]">Issuer: {type.issuer}</p>}
                        <p className="text-sm">Expiry date: {type.expiryRequired ? 'Required' : 'Optional'}</p>
                      </div>
                      <button type="button" onClick={() => startEdit(type)} disabled={saving} className={btn.secondary}
                        aria-label={`Edit ${type.name}`}>Edit</button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
      </main>
    </>
  );
}
