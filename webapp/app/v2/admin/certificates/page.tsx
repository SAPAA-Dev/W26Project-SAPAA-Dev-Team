'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api/v1/client';
import type { CertificateReviewEntry } from '@/lib/api/v1/types';
import { btn, card, ErrorState, PageHeader, tabBarPadding } from '@/app/v2/_components/flows/ui';
import { CertificateReviewModal } from '@/app/v2/_components/people/Certificates';

export default function CertificateReviewsPage() {
  const [entries, setEntries] = useState<CertificateReviewEntry[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [viewing, setViewing] = useState<{ entry: CertificateReviewEntry; opener: HTMLButtonElement } | null>(null);
  const [saved, setSaved] = useState(false);
  const list = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    api.certificateReviews().then(
      (result) => { if (active) setEntries(result); },
      (failure) => { if (active) setError(failure instanceof Error ? failure : new Error('Certificate reviews did not load.')); },
    );
    return () => { active = false; };
  }, [attempt]);

  return <>
    <PageHeader eyebrow="Admin tools" title="Certificate reviews" back={
      <Link href="/v2/manage" aria-label="Back to manage" className={`${btn.onPhoto} -ml-1`}><ArrowLeft size={22} aria-hidden /></Link>
    } />
    <main ref={list} tabIndex={-1} className="mx-auto max-w-3xl space-y-4 px-4 pt-6 md:px-8" style={tabBarPadding}>
      <p className="text-sm text-[var(--ink-2)]">Certificates waiting for review in the organizations you manage. Select an entry to view its file and details.</p>
      {saved && <p role="status" className="font-semibold">Certificate review saved.</p>}
      {error ? <ErrorState title="Certificate reviews did not load" error={error} onRetry={() => { setError(null); setEntries(null); setAttempt((value) => value + 1); }} /> :
        entries === null ? <p role="status">Loading certificate reviews</p> : entries.length === 0 ? <p>No certificates are waiting for review.</p> :
          <ul className={`${card} divide-y divide-[var(--line)] overflow-hidden`}>
            {entries.map((entry) => <li key={entry.id}>
              <button type="button" onClick={(event) => { setSaved(false); setViewing({ entry, opener: event.currentTarget }); }}
                className="press flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-[var(--bg-sunken)]">
                <span className="min-w-0 flex-1 break-words"><span className="block font-bold">{entry.typeName}</span>
                  <span className="block text-sm">{entry.memberName}</span>
                  <span className="block text-xs text-[var(--ink-2)]">{entry.organizationName}</span></span>
                <ChevronRight size={20} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
              </button>
            </li>)}
          </ul>}
      {viewing && <CertificateReviewModal entry={viewing.entry} memberName={viewing.entry.memberName}
        onClose={() => {
          const opener = viewing.opener;
          setViewing(null);
          requestAnimationFrame(() => { if (opener.isConnected) opener.focus(); else list.current?.focus(); });
        }}
        onReviewed={(updated) => {
          setEntries((current) => current?.filter((entry) => entry.id !== updated.id) ?? []);
          setSaved(true);
        }} />}
    </main>
  </>;
}
