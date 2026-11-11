'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronRight, FileCheck2, Loader2, Pencil, TriangleAlert, UsersRound } from 'lucide-react';
import { GROUPS_ENABLED } from '@/lib/membershipFeatures';
import { edmontonToday } from '@/lib/dates';
import { getMyGroups } from '@/utils/membership-actions';
import { acceptTermsThisYear, getMyProfile } from '@/utils/person-actions';
import { invalidate, useApi } from '@/app/v2/_lib/useApi';
import { btn, card, ErrorState, SectionTitle, Toast, useToast } from '@/app/v2/_components/flows/ui';
import { MemberCard, run } from '@/app/v2/_components/people/bits';
import { EditMyDetailsSheet } from './EditMyDetailsSheet';

/* US 1.0.7 (F016d, F016g): your membership card, this year's terms, your own details, and the way to the members roster. */

export default function MyMembership() {
  const my = useApi('my-person', getMyProfile);
  const groups = useApi(GROUPS_ENABLED ? 'my-groups' : null, getMyGroups);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useToast();
  const [accepting, setAccepting] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);
  const year = Number(edmontonToday().slice(0, 4));

  const refresh = () => {
    invalidate('my-person');
    invalidate('roster');
    invalidate('my-groups');
    invalidate('my-fields');
  };
  const accept = async () => {
    setAccepting(true);
    setTermsError(null);
    const r = await run(acceptTermsThisYear, 'The terms were not accepted. Try again.');
    setAccepting(false);
    if (!r.ok) return setTermsError(r.error);
    setToast(`Thank you. The ${year} terms are accepted.`);
    refresh();
  };

  if (my.error) {
    return (
      <div className="mt-6">
        <ErrorState title="Your membership did not load" error={my.error} onRetry={my.refetch} />
      </div>
    );
  }
  // Null: no person is linked to this sign-in yet, so there is no card to show.
  if (my.data === null) return null;
  if (!my.data) return <div aria-hidden className="mt-6 h-52 animate-pulse rounded-[var(--radius-l)] bg-[var(--bg-sunken)]" />;
  const { memberNo, displayName, profile } = my.data;
  const missing = my.data.missingRequired ?? [];

  return (
    <section aria-labelledby="my-membership" className="mt-6">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <SectionTitle id="my-membership">Membership</SectionTitle>
        <button type="button" onClick={() => setEditing(true)} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
          <Pencil size={16} aria-hidden />
          Edit my details
        </button>
      </div>

      {!profile.acceptedTermsThisYear && (
        <div role="region" aria-labelledby="terms-banner" className="mb-3 flex flex-col gap-3 rounded-[var(--radius-l)] border border-[var(--honey)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center">
          <FileCheck2 size={24} aria-hidden className="shrink-0 text-[var(--st-due-ink)]" />
          <div className="min-w-0 flex-1">
            <p id="terms-banner" className="text-[16px] font-bold">
              Accept this year’s terms
            </p>
            <p className="text-sm text-[var(--ink-2)]">
              SAPAA asks every member to agree to the terms and conditions each year.{' '}
              <Link href={{ pathname: '/terms', query: { from: '/v2/me' } }} className="font-semibold text-[var(--ink)] underline underline-offset-2">
                Read the terms
              </Link>{' '}
              first, then accept for {year}.
            </p>
            {termsError && (
              <p role="alert" className="mt-1.5 text-sm font-semibold text-[var(--clay-ink)]">
                {termsError}
              </p>
            )}
          </div>
          <button type="button" onClick={accept} disabled={accepting} className={`${btn.primary} min-h-11 px-6 text-[15px]`}>
            {accepting && <Loader2 size={16} aria-hidden className="animate-spin" />}
            Accept
          </button>
        </div>
      )}

      {missing.length > 0 && (
        <div role="region" aria-labelledby="incomplete-banner" className="mb-3 flex flex-col gap-3 rounded-[var(--radius-l)] border border-[var(--honey)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center">
          <TriangleAlert size={24} aria-hidden className="shrink-0 text-[var(--st-due-ink)]" />
          <div className="min-w-0 flex-1">
            <p id="incomplete-banner" className="text-[16px] font-bold">
              Your profile is missing: {missing.join(', ')}
            </p>
            <p className="text-sm text-[var(--ink-2)]">Add what you can in Edit my details. An admin fills in your membership level and expiry.</p>
          </div>
          <button type="button" onClick={() => setEditing(true)} className={`${btn.secondary} min-h-11 px-6 text-[15px]`}>
            <Pencil size={16} aria-hidden />
            Edit my details
          </button>
        </div>
      )}

      <MemberCard memberNo={memberNo} displayName={displayName} personType={profile.personType} membership={profile.membership} photoUrl={profile.photoUrl} groups={GROUPS_ENABLED ? groups.data?.map((g) => ({ name: g.name, role: g.role })) : undefined} />

      <ul className={`${card} mt-3 overflow-hidden`}>
        <li>
          <Link
            href="/v2/members"
            className="press flex min-h-14 items-center gap-3 px-4 py-2 text-[15px] font-semibold [--press-scale:0.99] hover:bg-[var(--bg)] active:bg-[var(--bg-sunken)]"
          >
            <UsersRound size={20} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
            <span className="min-w-0 flex-1">
              Members
              <span className="block text-[13px] font-normal text-[var(--ink-2)]">The members roster, for approved members</span>
            </span>
            <ChevronRight size={18} aria-hidden className="text-[var(--ink-2)]" />
          </Link>
        </li>
      </ul>

      <EditMyDetailsSheet
        open={editing}
        onClose={() => setEditing(false)}
        displayName={displayName}
        profile={profile}
        onSaved={(m) => {
          setEditing(false);
          setToast(m);
          refresh();
        }}
        onPhotoChanged={refresh}
      />
      <Toast message={toast} />
    </section>
  );
}
