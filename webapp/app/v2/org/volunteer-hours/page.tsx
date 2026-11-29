'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api/v1/client';
import { invalidate, useApi } from '@/app/v2/_lib/useApi';
import { ErrorState, PageHeader, SectionTitle, btn, card, tabBarPadding } from '@/app/v2/_components/flows/ui';

const reportDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Edmonton', year: 'numeric', month: '2-digit', day: '2-digit',
});
const startTime = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Edmonton', dateStyle: 'medium', timeStyle: 'short',
});

function dateInputValue(date: Date) {
  const parts = reportDay.formatToParts(date);
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
}

function duration(minutes: number) {
  const wholeHours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  const hourText = wholeHours === 1 ? '1 hour' : `${wholeHours} hours`;
  const minuteText = remainder === 1 ? '1 minute' : `${remainder} minutes`;
  if (!remainder) return hourText;
  return wholeHours ? `${hourText} ${minuteText}` : minuteText;
}

export default function VolunteerHoursPage() {
  const [end, setEnd] = useState(() => dateInputValue(new Date()));
  const [start, setStart] = useState(() => {
    const first = new Date(`${end}T12:00:00Z`);
    first.setUTCDate(first.getUTCDate() - 29);
    return dateInputValue(first);
  });
  const [submitted, setSubmitted] = useState<string | null>(null);
  const rangeKey = `volunteer-hours:${start}:${end}`;
  const validation = !start || !end
    ? 'Enter a start date and an end date.'
    : start > end ? 'The end date cannot be before the start date.' : null;
  const reportKey = !validation && rangeKey === submitted ? submitted : null;
  const report = useApi(reportKey, () => api.volunteerHours(start, end));
  return (
    <>
      <PageHeader eyebrow="Organization" title="Volunteer hours" back={<Link href="/v2/org" className={btn.onPhoto}>Organization</Link>} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 pt-4 md:px-8" style={tabBarPadding}>
        <form
          className={`${card} grid gap-3 p-4 sm:grid-cols-2`}
          aria-label="Hours report date range"
          onSubmit={(event) => {
            event.preventDefault();
            if (validation) return;
            invalidate(rangeKey);
            setSubmitted(rangeKey);
          }}
        >
          <label className="text-sm font-semibold">
            Start date
            <input
              required type="date" value={start} className="mt-1 block w-full rounded border p-2"
              onChange={(event) => {
                setStart(event.target.value);
                setSubmitted(null);
              }}
            />
          </label>
          <label className="text-sm font-semibold">
            End date
            <input
              required type="date" value={end} className="mt-1 block w-full rounded border p-2"
              onChange={(event) => {
                setEnd(event.target.value);
                setSubmitted(null);
              }}
            />
          </label>
          <p className="text-sm text-[var(--ink-2)] sm:col-span-2">The report uses each shift’s clock-in date in Edmonton.</p>
          {validation && <p role="alert" className="text-sm text-[var(--st-overdue-ink)] sm:col-span-2">{validation}</p>}
          <button type="submit" disabled={!!validation} className={`${btn.primary} justify-self-start sm:col-span-2`}>Run report</button>
        </form>
        {!reportKey ? null : report.error ? <ErrorState title="Volunteer hours did not load" error={report.error} onRetry={report.refetch} /> : !report.data ? <p role="status">Loading volunteer hours.</p> : (
          <>
            <section aria-labelledby="completed-h"><SectionTitle id="completed-h">Completed time: {duration(report.data.totalMinutes)}</SectionTitle>
              <ul className={`${card} mt-3 divide-y`}>
                {report.data.completed.map((row) => <li key={`${row.userId}-${row.workOrderId}`} className="flex items-start justify-between gap-3 p-3">
                  <div><b>{row.personName}</b><span> · {row.workOrderTitle}</span>{row.siteName && <p className="text-sm text-[var(--ink-2)]">{row.siteName}</p>}</div>
                  <span className="shrink-0">{duration(row.minutes)}</span>
                </li>)}
                {!report.data.completed.length && <li className="p-3 text-sm">No completed volunteer time in this range.</li>}
              </ul>
            </section>
            <section aria-labelledby="running-h"><SectionTitle id="running-h">Still clocked in</SectionTitle>
              <ul className={`${card} mt-3 divide-y`}>
                {report.data.running.map((row) => <li key={`${row.userId}-${row.workOrderId}`} className="p-3">
                  <b>{row.personName}</b><span> · {row.workOrderTitle}</span>
                  {row.siteName && <p className="text-sm text-[var(--ink-2)]">{row.siteName}</p>}
                  <p className="text-sm">
                    Started {startTime.format(new Date(row.clockedInAt))} · {duration(row.elapsedMinutes)} elapsed
                  </p>
                </li>)}
                {!report.data.running.length && <li className="p-3 text-sm">No volunteer is clocked in for this range.</li>}
              </ul>
            </section>
          </>
        )}
      </main>
    </>
  );
}
