'use client';

import Link from 'next/link';
import { ChevronRight, IdCard } from 'lucide-react';
import { findDuplicates } from '@/utils/person-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { plural, useIsAdmin } from './shared';

/** US 1.0.7: person management up front on the landing screen for admins, not only in Settings. */
export default function AdminPeopleCard() {
  const isAdmin = useIsAdmin();
  // Same key as the People page, so the count and the page share one read.
  const dupes = useApi(isAdmin ? 'admin:people-dupes' : null, findDuplicates);
  if (!isAdmin) return null;
  const n = dupes.data?.length ?? 0;

  return (
    <Link
      href="/v2/admin/people"
      className="press mx-4 mt-4 flex items-center gap-3 rounded-[var(--radius-l)] border border-[var(--line)] bg-[var(--surface)] p-4 [--press-scale:0.99] hover:bg-[var(--bg)] md:mx-0"
    >
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-s)] bg-[var(--bg-sunken)] text-[var(--forest)]">
        <IdCard size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base leading-snug font-bold">People</span>
        <span className="block text-sm text-[var(--ink-2)]">Member numbers, logins, possible duplicates</span>
        {n > 0 && (
          <span className="block text-sm font-semibold text-[var(--st-due-ink)]">{plural(n, 'possible duplicate')} to review</span>
        )}
      </span>
      <ChevronRight size={18} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
    </Link>
  );
}
