'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Clock } from 'lucide-react';
import { api } from '@/lib/api/v1/client';
import type { ClockedWorkOrder, WorkOrderClockEntry, WorkParty } from '@/lib/api/v1/types';
import { groupWorkParties } from '@/lib/poc/workParties';
import { invalidate, useApi } from '@/app/v2/_lib/useApi';
import { formatDate } from '@/app/v2/_components/flows/format';
import WorkPartyDetails from '@/app/v2/_components/flows/WorkPartyDetails';
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  PageHeader,
  SectionTitle,
  btn,
  card,
  tabBarPadding,
  useNow,
} from '@/app/v2/_components/flows/ui';

const KIND_LABEL: Record<ClockedWorkOrder['kind'], string> = {
  repair: 'Repair',
  standing: 'Standing inspection',
  education: 'Education',
};

/** 90 -> "1 h 30 min"; 45 -> "45 min". */
function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

const timeOf = (iso: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton', hour: 'numeric', minute: '2-digit' }).format(
    new Date(iso),
  );

const reason = (error: unknown) => (error instanceof Error ? error.message : 'Try again.');

/**
 * US 11.0.3: any approved user clocks in and out of an open work order. The server keeps the time.
 * A running entry shows its clock; a second clock-in returns the same entry, never a second one.
 */
export default function WorkOrdersPage() {
  const orders = useApi('work-orders:open', api.openWorkOrders);
  const params = useSearchParams();
  const site = params.get('site');
  const shown = orders.data?.filter((order) => !site || order.siteSlug === site);
  const workParties = useApi(shown?.some((order) => order.kind === 'repair') ? 'work-parties:volunteer' : null, api.volunteerWorkParties);
  const partiesByOrder = groupWorkParties(workParties.data);

  return (
    <>
      <PageHeader
        eyebrow="Volunteer"
        title="Work orders"
        back={<Link href="/v2/me" className={btn.onPhoto}>You</Link>}
      />
      <main className="mx-auto max-w-3xl space-y-6 px-4 pt-4 md:px-8" style={tabBarPadding}>
        <section aria-labelledby="open-orders-h">
          <SectionTitle id="open-orders-h">Open work orders</SectionTitle>
          {site && (
            <p className="mt-1 text-sm text-[var(--ink-2)]">
              Showing {site}.{' '}
              <Link href="/v2/work-orders" className="underline">
                Show all work orders
              </Link>
            </p>
          )}
          {workParties.error && (
            <ErrorState title="Work parties did not load" error={workParties.error} onRetry={workParties.refetch} />
          )}
          <div className="mt-3">
            {orders.error ? (
              <ErrorState title="Work orders did not load" error={orders.error} onRetry={orders.refetch} />
            ) : !orders.data ? (
              <ListSkeleton label="Loading work orders" rows={3} />
            ) : shown?.length === 0 ? (
              <EmptyState
                title={site ? 'No open work orders at this site' : 'No open work orders'}
                body={
                  site
                    ? 'This site has no open work order. Show all work orders to find another site.'
                    : 'An admin opens a work order before a volunteer can clock in.'
                }
              />
            ) : (
              <ul className="space-y-3">
                {shown?.map((order) => <OrderClock key={order.id} order={order} parties={partiesByOrder.get(order.id) ?? []} />)}
              </ul>
            )}
          </div>
        </section>
      </main>
    </>
  );
}

function OrderClock({ order, parties }: { order: ClockedWorkOrder; parties: WorkParty[] }) {
  const [clockUpdate, setClockUpdate] = useState<{
    source: ClockedWorkOrder;
    runningEntry: WorkOrderClockEntry | null;
    totalMinutes: number;
  } | null>(null);
  // A fresh response must replace the local save result, even when the card stays mounted.
  const clock = clockUpdate?.source === order ? clockUpdate : order;
  const running = clock.runningEntry;
  const totalMinutes = clock.totalMinutes;
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'in' | 'out' | null>(null);
  const now = useNow(running ? 60_000 : null);
  const elapsed = running ? Math.max(0, Math.floor((now - Date.parse(running.clockedInAt)) / 60_000)) : 0;

  const start = async () => {
    setNotice(null);
    setError(null);
    setBusy('in');
    try {
      const entry = await api.clockIn(order.id);
      setClockUpdate({ source: order, runningEntry: entry, totalMinutes });
      invalidate('work-orders');
    } catch (failure) {
      setError(`The clock did not start. ${reason(failure)}`);
    } finally {
      setBusy(null);
    }
  };

  const stop = async () => {
    setNotice(null);
    setError(null);
    setBusy('out');
    try {
      const entry = await api.clockOut(order.id);
      const saved = entry.minutes ?? 0;
      setClockUpdate({ source: order, runningEntry: null, totalMinutes: totalMinutes + saved });
      setNotice(`Your time was saved: ${saved} ${saved === 1 ? 'minute' : 'minutes'}.`);
      invalidate('work-orders');
    } catch (failure) {
      setError(`The time was not saved. ${reason(failure)}`);
    } finally {
      setBusy(null);
    }
  };

  const label = busy === 'out' ? 'Stopping' : busy === 'in' ? 'Starting' : running ? 'Clock out' : 'Clock in';

  return (
    <li className={`${card} p-4`}>
      <p className="text-[17px] font-bold">{order.title}</p>
      <p className="text-sm text-[var(--ink-2)]">
        #{order.id} · {order.siteName} · {KIND_LABEL[order.kind]}
        {order.targetDate && <> · Target {formatDate(order.targetDate)}</>}
      </p>
      {order.locationNote && <p className="text-sm text-[var(--ink-2)]">{order.locationNote}</p>}
      {parties.length > 0 && (
        <section aria-label={`Work parties for work order ${order.id}`} className="mt-3 space-y-2 border-t border-[var(--line)] pt-3">
          <h3 className="text-sm font-bold">Work parties</h3>
          {parties.map((party) => <WorkPartyDetails key={party.id} party={party} />)}
        </section>
      )}

      {running ? (
        <p className="mt-3 flex items-center gap-2 text-sm">
          <Clock size={16} aria-hidden className="shrink-0 text-[var(--forest)]" />
          <span>
            Clocked in since <span className="font-semibold">{timeOf(running.clockedInAt)}</span> ·{' '}
            <span className="font-semibold">{duration(elapsed)}</span> so far
          </span>
        </p>
      ) : totalMinutes > 0 ? (
        <p className="mt-3 text-sm text-[var(--ink-2)]">
          Your time on this order: <span className="font-semibold">{duration(totalMinutes)}</span>
        </p>
      ) : null}

      {notice && (
        <p role="status" className="mt-2 text-sm font-semibold">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-[var(--clay-ink)]">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={busy !== null}
        aria-busy={busy !== null || undefined}
        onClick={() => void (running ? stop() : start())}
        className={`${running ? btn.secondary : btn.primary} mt-3`}
      >
        {label}
      </button>
    </li>
  );
}
