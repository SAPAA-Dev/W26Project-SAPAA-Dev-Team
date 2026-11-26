'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Confirm, errMsg, toast } from '@/app/v2/_components/admin/shared';
import { ErrorState, Field, PageHeader, SectionTitle, btn, card, fieldAria, inputCls, tabBarPadding } from '@/app/v2/_components/flows/ui';
import { siteHref } from '@/app/v2/_components/sites/ui';
import { evictCachedRead, invalidate, useApi } from '@/app/v2/_lib/useApi';
import { ApiError, api } from '@/lib/api/v1/client';
import type { OrganizationDetail } from '@/lib/api/v1/types';

const formatDate = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium', timeZone: 'America/Edmonton' });

export default function OrganizationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, refetch } = useApi(`org:organization:${id}`, () => api.organization(id));

  return (
    <>
      <PageHeader
        eyebrow="Organization"
        title={data?.name ?? 'Organization details'}
        back={<Link href="/v2/org/organizations" className={btn.onPhoto}>Organizations</Link>}
      />
      <main className="mx-auto max-w-3xl space-y-6 px-4 pt-6 md:px-8" style={tabBarPadding}>
        {error ? (
          <ErrorState title="The organization did not load" error={error} onRetry={refetch} />
        ) : !data ? (
          <p role="status">Loading organization…</p>
        ) : (
          <>
            <p className="text-sm text-[var(--ink-2)]">
              Added <time dateTime={data.createdAt}>{formatDate.format(new Date(data.createdAt))}</time>
            </p>
            {data.canManage && <OrganizationActions key={data.id} organization={data} />}
            <section className="space-y-2">
              <SectionTitle>Linked sites</SectionTitle>
              {data.sites.length === 0 ? (
                <p className="text-sm text-[var(--ink-2)]">No sites are linked to this organization.</p>
              ) : (
                <ul className={`${card} divide-y divide-[var(--line)]`}>
                  {data.sites.map((site) => (
                    <li key={site.id} className="px-4">
                      {site.archived ? (
                        <span className="flex min-h-12 items-center justify-between gap-3 py-2">
                          {site.name}
                          <span className="text-sm text-[var(--ink-2)]">Archived</span>
                        </span>
                      ) : (
                        <Link href={siteHref(site.name)} className="flex min-h-12 items-center py-2 font-semibold underline">
                          {site.name}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}

function OrganizationActions({ organization }: { organization: OrganizationDetail }) {
  const router = useRouter();
  const [draft, setDraft] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const [removalError, setRemovalError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);

  function startEditing() {
    setDraft(organization.name);
    setNameError(null);
    setSaveError(null);
    setSaved(false);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const name = draft?.trim();
    if (!name) {
      setNameError('Enter an organization name.');
      return;
    }

    setNameError(null);
    setSaveError(null);
    setSaving(true);
    try {
      await api.renameOrganization(organization.id, name);
      invalidate('org:organizations');
      invalidate(`org:organization:${organization.id}`);
      setSaved(true);
      setDraft(null);
    } catch (error) {
      const message = errMsg(error, 'The organization was not saved. Try again.');
      if (error instanceof ApiError && (error.status === 400 || error.status === 409)) setNameError(message);
      else setSaveError(message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setRemovalError(null);
    setRemoving(true);
    try {
      await api.removeOrganization(organization.id);
      invalidate('org:organizations');
      evictCachedRead(`org:organization:${organization.id}`);
      router.replace('/v2/org/organizations');
      toast(`${organization.name} was removed.`);
    } catch (error) {
      setRemovalError(errMsg(error, 'The organization was not removed. Try again.'));
      setRemoving(false);
    }
  }

  return (
    <section aria-label="Manage organization" className="space-y-3">
      {draft === null && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn.secondary} onClick={startEditing}>Edit name</button>
          <button
            type="button"
            className={`${btn.secondary} text-[var(--clay-ink)]`}
            onClick={() => {
              setRemovalError(null);
              setConfirmRemoval(true);
            }}
          >
            Remove organization
          </button>
        </div>
      )}
      {saved && <p role="status">Organization name saved.</p>}
      {draft !== null && (
        <form noValidate onSubmit={save} className={`${card} space-y-3 p-4`}>
          <Field id="organization-name" label="Organization name" required error={nameError}>
            <input
              {...fieldAria('organization-name', nameError)}
              autoFocus
              className={inputCls}
              value={draft}
              maxLength={200}
              disabled={saving}
              onChange={(event) => setDraft(event.target.value)}
            />
          </Field>
          {saveError && <p role="alert" className="text-sm text-[var(--clay-ink)]">{saveError}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={btn.primary} disabled={saving}>{saving ? 'Saving…' : 'Save name'}</button>
            <button type="button" className={btn.secondary} disabled={saving} onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </form>
      )}
      <Confirm
        open={confirmRemoval}
        onClose={() => setConfirmRemoval(false)}
        title={`Remove ${organization.name}?`}
        description={organization.sites.length
          ? 'This organization still has linked sites and cannot be removed.'
          : 'Removal is permanent. The server checks for linked sites, administrators, certification types, and work parties before removing this organization.'}
        ready={organization.sites.length === 0}
        confirmLabel={removing ? 'Removing…' : 'Remove organization'}
        busy={removing}
        error={removalError}
        onConfirm={() => void remove()}
      />
    </section>
  );
}
