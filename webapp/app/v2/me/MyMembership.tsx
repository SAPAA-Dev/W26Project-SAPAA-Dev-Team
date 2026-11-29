'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronRight, FileCheck2, Loader2, Pencil, TriangleAlert, UsersRound } from 'lucide-react';
import { GROUPS_ENABLED } from '@/lib/membershipFeatures';
import { edmontonToday } from '@/lib/dates';
import { getMyFieldValues, getMyGroups } from '@/utils/membership-actions';
import { acceptTermsThisYear, getMyProfile } from '@/utils/person-actions';
import { invalidate, useApi } from '@/app/v2/_lib/useApi';
import { btn, card, ErrorState, SectionTitle, Toast, useToast } from '@/app/v2/_components/flows/ui';
import { MemberCard, run } from '@/app/v2/_components/people/bits';
import { applicable, CustomFieldValueText } from '@/app/v2/_components/people/CustomFields';
import { EditMyDetailsSheet } from './EditMyDetailsSheet';

/* US 1.0.7 (F016d, F016g): your membership card, this year's terms, your own details, and the way to the members roster. */

export default function MyMembership() {
  const my = useApi('my-person', getMyProfile);
  const fields = useApi('my-fields', getMyFieldValues);
  const groups = useApi(GROUPS_ENABLED ? 'my-groups' : null, getMyGroups);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useToast();
  const [accepting, setAccepting] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);
  const deviceYear = Number(edmontonToday().slice(0, 4));
  // #626: the server decides with its own clock and supplies termsYear for the labels.
  const termsAccepted = my.data?.profile.acceptedTermsThisYear ?? false;
  const year = my.data?.profile.termsYear
    ?? (termsAccepted ? my.data?.profile.termsAcceptances[0]?.year : undefined)
    ?? deviceYear;
  const termsHeading = useRef<HTMLHeadingElement>(null);
  const restoreTermsFocus = useRef(false);

  useEffect(() => {
    if (!termsAccepted || !restoreTermsFocus.current) return;
    restoreTermsFocus.current = false;
    if (document.activeElement === document.body) termsHeading.current?.focus();
  }, [termsAccepted]);

  useEffect(() => {
    let lastYear = edmontonToday().slice(0, 4);
    const checkYear = () => {
      if (document.visibilityState !== 'visible') return;
      const currentYear = edmontonToday().slice(0, 4);
      if (currentYear === lastYear) return;
      lastYear = currentYear;
      invalidate('my-person');
    };
    const timer = window.setInterval(checkYear, 60_000);
    document.addEventListener('visibilitychange', checkYear);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', checkYear);
    };
  }, []);

  const refresh = () => {
    invalidate('me');
    invalidate('profile:');
    invalidate('my-person');
    invalidate('roster');
    invalidate('my-groups');
    invalidate('my-fields');
  };
  const accept = async (button: HTMLButtonElement) => {
    restoreTermsFocus.current = document.activeElement === button;
    setAccepting(true);
    setTermsError(null);
    const r = await run(acceptTermsThisYear, 'The terms were not accepted. Try again.');
    setAccepting(false);
    if (!r.ok) {
      restoreTermsFocus.current = false;
      return setTermsError(r.error);
    }
    setToast('Thank you. Your membership terms are accepted.');
    refresh();
  };

  if (my.error && (!editing || !my.data)) {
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
  const shirtSize = applicable(fields.data ?? [], profile.personType).find((value) => value.field.key === 'tshirt_size');
  const editingDisabled = my.refreshing || fields.refreshing;

  return (
    <section aria-labelledby="my-membership" className="mt-6">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <SectionTitle id="my-membership">Membership</SectionTitle>
        <button type="button" disabled={editingDisabled} onClick={() => setEditing(true)} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
          <Pencil size={16} aria-hidden />
          Edit my details
        </button>
      </div>

      {/* The live region stays mounted so screen readers announce the text when it appears. */}
      <p role="status" aria-label="Profile update" className={editingDisabled ? 'mb-3 text-sm text-[var(--ink-2)]' : 'sr-only'}>
        {editingDisabled ? 'Loading saved details…' : ''}
      </p>

      <div role="region" aria-label="Membership terms" className={`mb-3 flex flex-col gap-3 rounded-[var(--radius-l)] border bg-[var(--surface)] p-4 sm:flex-row sm:items-center ${termsAccepted ? 'border-[var(--line)]' : 'border-[var(--honey)]'}`}>
        <FileCheck2 size={24} aria-hidden className={`shrink-0 ${termsAccepted ? 'text-[var(--st-recent-ink)]' : 'text-[var(--st-due-ink)]'}`} />
        <div className="min-w-0 flex-1">
          <h3 ref={termsHeading} tabIndex={-1} className="text-[16px] font-bold">
            {termsAccepted ? `${year} membership terms accepted` : 'Accept this year’s terms'}
          </h3>
          <p className="text-sm text-[var(--ink-2)]">
            {termsAccepted
              ? `Accept again when ${year + 1} begins in Edmonton.`
              : `Accept the ${year} membership terms after reading them.`}{' '}
            <Link href={{ pathname: '/terms', query: { from: '/v2/me' } }} className="font-semibold text-[var(--ink)] underline underline-offset-2">
              Read the terms
            </Link>
          </p>
          {!termsAccepted && termsError && (
            <p role="alert" className="mt-1.5 text-sm font-semibold text-[var(--clay-ink)]">
              {termsError}
            </p>
          )}
        </div>
        {!termsAccepted && (
          <button type="button" onClick={(event) => void accept(event.currentTarget)} disabled={accepting} className={`${btn.primary} min-h-11 px-6 text-[15px]`}>
            {accepting && <Loader2 size={16} aria-hidden className="animate-spin" />}
            Accept
          </button>
        )}
      </div>

      {missing.length > 0 && (
        <div role="region" aria-labelledby="incomplete-banner" className="mb-3 flex flex-col gap-3 rounded-[var(--radius-l)] border border-[var(--honey)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center">
          <TriangleAlert size={24} aria-hidden className="shrink-0 text-[var(--st-due-ink)]" />
          <div className="min-w-0 flex-1">
            <p id="incomplete-banner" className="text-[16px] font-bold">
              Your profile is missing: {missing.join(', ')}
            </p>
            <p className="text-sm text-[var(--ink-2)]">Add what you can in Edit my details. An admin fills in your membership level and expiry.</p>
          </div>
          <button type="button" disabled={editingDisabled} onClick={() => setEditing(true)} className={`${btn.secondary} min-h-11 px-6 text-[15px]`}>
            <Pencil size={16} aria-hidden />
            Edit my details
          </button>
        </div>
      )}

      <MemberCard memberNo={memberNo} displayName={displayName} personType={profile.personType} membership={profile.membership} photoUrl={profile.photoUrl} groups={GROUPS_ENABLED ? groups.data?.map((g) => ({ name: g.name, role: g.role })) : undefined} />

      <section aria-labelledby="my-contact-details" className={`${card} mt-3 p-4`}>
        <h3 id="my-contact-details" className="text-[17px] font-bold">Contact details</h3>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <Detail label="Name">{displayName}</Detail>
          <Detail label="Email">{profile.emails.length ? profile.emails.map((email) => <span key={email.id} className="block">{email.email}{email.isPrimary ? ' (primary)' : ''}</span>) : null}</Detail>
          <Detail label="Phone">{profile.phones.length ? profile.phones.map((phone) => <span key={phone.id} className="block">{phone.number} ({phone.kind}{phone.isPrimary ? ', primary' : ''})</span>) : null}</Detail>
          {shirtSize && <Detail label={shirtSize.field.label}><CustomFieldValueText type={shirtSize.field.fieldType} value={shirtSize.value} /></Detail>}
        </dl>
        {fields.error && <div className="mt-3"><ErrorState title="T-shirt size did not load" error={fields.error} onRetry={fields.refetch} /></div>}
      </section>

      <section aria-labelledby="my-emergency-contact" className={`${card} mt-3 p-4`}>
        <h3 id="my-emergency-contact" className="text-[17px] font-bold">Emergency contact</h3>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <Detail label="Name">{profile.emergencyContact.name}</Detail>
          <Detail label="Relationship">{profile.emergencyContact.relationship}</Detail>
          <Detail label="Phone">{profile.emergencyContact.phone}</Detail>
          <Detail label="Notes">{profile.emergencyContact.notes}</Detail>
        </dl>
      </section>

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
        refreshError={my.error}
        onRetryRefresh={my.refetch}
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

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-sm text-[var(--ink-2)]">{label}</dt><dd className="break-words whitespace-pre-wrap font-semibold">{children || 'Not set'}</dd></div>;
}