'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { decideAccessRequest, getAllUsers, type User } from '@/utils/admin-actions';
import { invalidate, useApi } from '@/app/v2/_lib/useApi';
import { btn, card, ErrorState, SectionTitle } from '@/app/v2/_components/flows/ui';
import { errMsg, toast } from '../shared';
import { refreshPeople } from './common';

/* T01 ("I want one form"): new logins are approved here, next to the people they belong to. The same server
   actions as the Accounts page check the admin role again. Approving a login is not approving a membership. */

export function PendingLogins({ onOpen }: { onOpen: (personId: number, e: React.MouseEvent<HTMLElement>) => void }) {
  // Same key as the Accounts page, so both show the same list.
  const users = useApi('admin:users', getAllUsers);
  const [approving, setApproving] = useState<string | null>(null);
  if (users.error) return <ErrorState title="Logins waiting for approval didn’t load" error={users.error} onRetry={users.refetch} />;
  const waiting = (users.data ?? []).filter((u) => !u.authenticated && !u.accessRejected);
  if (waiting.length === 0) return null;

  const approve = async (u: User) => {
    setApproving(u.id);
    const r = await decideAccessRequest(u.id, 'approved').catch((e) => ({ success: false, error: errMsg(e, '') }));
    setApproving(null);
    invalidate('admin:users');
    invalidate('admin-inbox');
    if (!r.success) return toast(('error' in r && r.error) || `${u.email} was not approved. Try again.`, 'error');
    refreshPeople();
    toast(`${u.email} approved. If they have not verified their email yet, they need the link from their inbox first.`);
  };

  return (
    <section aria-labelledby="people-pending-logins" className="mb-6">
      <SectionTitle id="people-pending-logins">Logins waiting for approval</SectionTitle>
      <p className="text-sm text-[var(--ink-2)]">
        Approving a login lets the person sign in. It does not approve a membership. To reject a request or change a role, use{' '}
        <Link href="/v2/admin/accounts?show=pending" className="font-semibold underline underline-offset-2">
          Accounts
        </Link>
        .
      </p>
      <ul className={`${card} mt-2 divide-y divide-[var(--line)] overflow-hidden`}>
        {waiting.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-3 py-3 pr-3 pl-4">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{u.email || 'No email'}</span>
              {u.request && (
                <span className="block truncate text-sm text-[var(--ink-2)]">
                  {u.request.fullName} · {u.request.reason}
                </span>
              )}
            </span>
            {u.personId !== undefined && (
              <button type="button" onClick={(e) => onOpen(u.personId!, e)} aria-label={`Open the person for ${u.email}`} className={`${btn.secondary} min-h-11 shrink-0 px-4 text-[15px]`}>
                Open person
              </button>
            )}
            <button
              type="button"
              onClick={() => approve(u)}
              disabled={approving !== null}
              aria-label={`Approve login ${u.email}`}
              className={`${btn.primary} min-h-11 shrink-0 px-4 text-[15px]`}
            >
              {approving === u.id && <Loader2 size={16} aria-hidden className="animate-spin" />}
              Approve
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
