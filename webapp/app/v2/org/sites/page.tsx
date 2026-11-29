'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { api } from '@/lib/api/v1/client';
import { MAX_SITE_NAME_LENGTH } from '@/lib/sites/name';
import { invalidate, useApi } from '@/app/v2/_lib/useApi';
import { PageHeader, SectionTitle, btn, card, ErrorState, Field, fieldAria, inputCls, tabBarPadding } from '@/app/v2/_components/flows/ui';
import { siteHref } from '@/app/v2/_components/sites/ui';

/** US 8.0.2: an organization admin adds land that is not in the government data, and sees the organization's sites. */
export default function OrgSitesPage() {
  const orgs = useApi('org:organizations', api.organizations);
  const [picked, setPicked] = useState<number | null>(null);
  const organizationId = orgs.data?.find((org) => org.id === picked)?.id ?? orgs.data?.[0]?.id ?? null;
  const sites = useApi(organizationId ? `org:sites:${organizationId}` : null, () => api.orgSites(organizationId!));

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setAdded(null);
    setFormError(null);
    if (!name.trim()) {
      setNameError('Enter the site name.');
      return;
    }
    if (organizationId === null) {
      setFormError('Choose an organization.');
      return;
    }
    setNameError(null);
    setSaving(true);
    try {
      const site = await api.createOrgSite({ name: name.trim(), organizationId });
      setAdded(site.name);
      setName('');
      invalidate('org:sites:');
      invalidate(`org:organization:${organizationId}`);
    } catch (e) {
      // The server names the field in its message (for example "The name field is required.").
      const message = e instanceof Error ? e.message : 'The site was not saved.';
      if (/name/i.test(message)) setNameError(message);
      else setFormError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Organization"
        title="Organization sites"
        back={
          <Link href="/v2/org" aria-label="Back to organization tools" className={`${btn.onPhoto} -ml-1`}>
            <ArrowLeft size={22} aria-hidden />
          </Link>
        }
      />
      <main className="mx-auto max-w-3xl px-4 pt-6 md:px-8" style={tabBarPadding}>
        {orgs.error ? (
          <ErrorState title="The organizations didn’t load" error={orgs.error} onRetry={orgs.refetch} />
        ) : !orgs.data ? (
          <p role="status">Loading organizations…</p>
        ) : orgs.data.length === 0 ? (
          <p role="status">There are no organizations to link to a site.</p>
        ) : (
          <>
            <Field id="org-picker" label="Organization">
              <select
                id="org-picker"
                className={`${inputCls} min-h-12`}
                value={organizationId ?? ''}
                onChange={(e) => setPicked(Number(e.target.value))}
              >
                {orgs.data.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            </Field>

            <div className="mb-2 mt-6">
              <SectionTitle>Add a site</SectionTitle>
            </div>
            <form onSubmit={submit} noValidate className={`${card} space-y-4 p-4`}>
              <Field id="site-name" label="Site name" required error={nameError} hint="For land that is not in the provincial data.">
                <input
                  {...fieldAria('site-name', nameError, 'hint')}
                  className={`${inputCls} min-h-12`}
                  value={name}
                  maxLength={MAX_SITE_NAME_LENGTH}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              {formError && (
                <p role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">
                  {formError}
                </p>
              )}
              {added && (
                <p role="status" className="text-sm font-semibold">
                  {added} was added.
                </p>
              )}
              <button type="submit" disabled={saving} className={btn.primary}>
                {saving && <Loader2 size={18} aria-hidden className="animate-spin" />}
                Add site
              </button>
            </form>

            <div className="mb-2 mt-6">
              <SectionTitle>Sites of this organization</SectionTitle>
            </div>
            {sites.error ? (
              <ErrorState title="The sites didn’t load" error={sites.error} onRetry={sites.refetch} />
            ) : !sites.data ? (
              <p className="text-sm text-[var(--ink-2)]">Loading</p>
            ) : sites.data.length === 0 ? (
              <p className="text-sm text-[var(--ink-2)]">No sites yet.</p>
            ) : (
              <ul className={`${card} divide-y divide-[var(--line)]`}>
                {sites.data.map((site) => (
                  <li key={site.id}>
                    <Link href={siteHref(site.slug)} className="press flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-[var(--bg)]">
                      <span className="min-w-0 flex-1 truncate font-semibold">{site.name}</span>
                      <span className="shrink-0 text-sm text-[var(--ink-2)]">{site.hasBoundary ? 'Boundary saved' : 'No boundary yet'}</span>
                    </Link>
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
