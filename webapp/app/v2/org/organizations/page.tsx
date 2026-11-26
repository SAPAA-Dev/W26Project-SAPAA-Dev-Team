'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { ErrorState, Field, PageHeader, btn, card, inputCls, tabBarPadding } from '@/app/v2/_components/flows/ui';
import { useApi } from '@/app/v2/_lib/useApi';
import { api } from '@/lib/api/v1/client';

export default function OrganizationsPage() {
  const organizations = useApi('org:organizations', api.organizations);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const matches = organizations.data?.filter(({ name }) => name.toLowerCase().includes(query));

  return (
    <>
      <PageHeader
        eyebrow="Organization"
        title="Organizations"
        back={<Link href="/v2/org" className={btn.onPhoto}>Organization tools</Link>}
      />
      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-6 md:px-8" style={tabBarPadding}>
        <Field id="organization-search" label="Search organizations">
          <input
            id="organization-search"
            type="search"
            className={inputCls}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </Field>
        {organizations.error ? (
          <ErrorState title="The organizations did not load" error={organizations.error} onRetry={organizations.refetch} />
        ) : !matches ? (
          <p role="status">Loading organizations…</p>
        ) : matches.length === 0 ? (
          <p role="status">{query ? 'No organizations match your search.' : 'There are no organizations yet.'}</p>
        ) : (
          <ul className={`${card} divide-y divide-[var(--line)]`}>
            {matches.map((organization) => (
              <li key={organization.id}>
                <Link
                  href={`/v2/org/organizations/${organization.id}`}
                  className="press flex min-h-14 items-center justify-between gap-3 px-4 py-2 font-semibold hover:bg-[var(--bg)]"
                >
                  <span className="min-w-0 break-words">{organization.name}</span>
                  <ChevronRight size={18} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
