import { edmontonTimeZoneAt, formatDate } from '@/lib/dates';
import { workPartyRoleLabels } from '@/lib/poc/workParties';
import type { WorkParty } from '@/lib/api/v1/types';

function dateAndTime(instant: string): string {
  return formatDate(instant, 'medium', { includeTime: true, timeZone: edmontonTimeZoneAt(instant) });
}

export default function WorkPartyDetails({ party, open }: { party: WorkParty; open?: boolean }) {
  const spots = party.roles.reduce((total, role) => total + role.openSpots, 0);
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
              <span className="num shrink-0">{role.openSpots} open</span>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
