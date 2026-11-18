import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api/v1/client';
import { invalidate } from '@/app/v2/_lib/useApi';
import { btn } from '@/app/v2/_components/flows/ui';
import { edmontonTimeZoneAt, formatDate } from '@/lib/dates';
import { workPartyRoleLabels } from '@/lib/poc/workParties';
import type { WorkParty, WorkPartyRoleKey } from '@/lib/api/v1/types';

function dateAndTime(instant: string): string {
  return formatDate(instant, 'medium', { includeTime: true, timeZone: edmontonTimeZoneAt(instant) });
}

/** canSignUp shows a Sign up button for each role (US 11.0.2). Only the volunteer list sets it. */
export default function WorkPartyDetails({ party, open, canSignUp }: { party: WorkParty; open?: boolean; canSignUp?: boolean }) {
  const spots = party.roles.reduce((total, role) => total + role.openSpots, 0);
  const [busy, setBusy] = useState<WorkPartyRoleKey | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);

  // The status element is empty and hidden until React renders the notice. Focus it after that
  // render, because the sign-up button no longer has focus when it is replaced.
  useEffect(() => {
    if (notice) statusRef.current?.focus();
  }, [notice]);

  const signUp = async (role: WorkPartyRoleKey) => {
    setBusy(role);
    setNotice(null);
    setError(null);
    try {
      await api.signUpForWorkPartyRole(party.id, role);
      setNotice(`You signed up as ${workPartyRoleLabels[role]}.`);
    } catch (failure) {
      setError(`You were not signed up as ${workPartyRoleLabels[role]}. ${failure instanceof Error ? failure.message : 'Try again.'}`);
    } finally {
      // Refresh the open spots after a refusal too, so a full role stops offering its button.
      invalidate('work-parties');
      setBusy(null);
    }
  };

  return (
    <details open={open} className="rounded-[var(--radius-m)] bg-[var(--bg-sunken)] px-3 py-1">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">
        <time dateTime={party.startsAt}>{dateAndTime(party.startsAt)}</time>
        <span className="ml-2 text-[var(--ink-2)]">· {spots} open</span>
      </summary>
      <div className="space-y-2 pb-3 text-sm">
        <dl className="space-y-2">
          <div>
            <dt className="font-semibold">Start and end (Edmonton time)</dt>
            <dd>
              <time dateTime={party.startsAt}>{dateAndTime(party.startsAt)}</time>
              {' to '}
              <time dateTime={party.endsAt}>{dateAndTime(party.endsAt)}</time>
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Meeting point</dt>
            <dd className="wrap-anywhere">{party.meetingPoint}</dd>
          </div>
          <div>
            <dt className="font-semibold">Hazard briefing</dt>
            <dd className="whitespace-pre-wrap wrap-anywhere">{party.hazardBriefing}</dd>
          </div>
        </dl>
        <ul aria-label="Volunteer roles and open spots">
          {party.roles.map((role) => (
            <li key={role.role} className="flex items-start justify-between gap-3 border-t border-[var(--line)] py-2">
              <div className="min-w-0 wrap-anywhere">
                <p className="font-semibold">{workPartyRoleLabels[role.role]}</p>
                <p className="text-[var(--ink-2)]">
                  {role.certificates.length ? role.certificates.map((certificate) => certificate.name).join(', ') : 'No certificate required'}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <span className="num">{role.openSpots} open</span>
                {canSignUp && (role.signedUp ? (
                  <span className="font-semibold">You hold this role</span>
                ) : (
                  <button
                    type="button"
                    disabled={busy !== null || role.openSpots === 0}
                    aria-busy={busy === role.role || undefined}
                    onClick={() => void signUp(role.role)}
                    className={btn.secondary}
                  >
                    {busy === role.role ? 'Signing up' : `Sign up as ${workPartyRoleLabels[role.role]}`}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
        {/* Always mounted, so screen readers announce the text when it changes. */}
        {canSignUp && <p ref={statusRef} tabIndex={-1} role="status" className="font-semibold empty:hidden">{notice}</p>}
        {error && <p role="alert" className="font-semibold text-[var(--clay-ink)]">{error}</p>}
      </div>
    </details>
  );
}
