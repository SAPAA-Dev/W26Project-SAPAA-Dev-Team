'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Clock, Loader2 } from 'lucide-react';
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
  Sheet,
  btn,
  card,
  inputCls,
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
      <PageHeader eyebrow="Volunteer" title="Work orders" />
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
                {shown?.map((order) => (
                  <OrderClock key={order.id} order={order} parties={partiesByOrder.get(order.id) ?? []} onChanged={orders.refetch} />
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </>
  );
}

function OrderClock({ order, parties, onChanged }: { order: ClockedWorkOrder; parties: WorkParty[]; onChanged: () => void }) {
  const [clockUpdate, setClockUpdate] = useState<{
    source: ClockedWorkOrder;
    runningEntry: WorkOrderClockEntry | null;
    totalMinutes: number;
  } | null>(null);
  // A fresh response must replace the local save result, even when the card stays mounted.
  const clock = clockUpdate?.source === order ? clockUpdate : order;
  const running = clock.runningEntry;
  const totalMinutes = clock.totalMinutes;
  const assignment = order.myAssignment ?? null;
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'in' | 'out' | null>(null);
  const [picking, setPicking] = useState(false);
  const [reporting, setReporting] = useState(false);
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

  const pick = async () => {
    setPicking(true);
    setError(null);
    try {
      await api.pickWorkOrder(order.id);
      onChanged();
    } catch (failure) {
      setError(`The order was not picked up. ${reason(failure)}`);
    } finally {
      setPicking(false);
    }
  };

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
          {parties.map((party) => <WorkPartyDetails key={party.id} party={party} canSignUp />)}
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

      {!(assignment?.status === 'reported_done' && !running) && (
        <button
          type="button"
          disabled={busy !== null}
          aria-busy={busy !== null || undefined}
          onClick={() => void (running ? stop() : start())}
          className={`${running ? btn.secondary : btn.primary} mt-3`}
        >
          {label}
        </button>
      )}

      {assignment?.status === 'reported_done' && (
        <p className="mt-3 text-sm text-[var(--ink-2)]">
          You reported this done
          {assignment.reportedAt ? ` on ${formatDate(assignment.reportedAt, 'medium', { includeTime: true })}` : ''}.
          An admin will confirm. You cannot clock in again unless an admin reopens the order.
        </p>
      )}
      {assignment?.status === 'confirmed' && (
        <p className="mt-3 text-sm text-[var(--ink-2)]">An admin confirmed this order is done.</p>
      )}
      {assignment?.status === 'assigned' && (
        <button type="button" onClick={() => setReporting(true)} className={`${btn.secondary} mt-3`}>
          Report done
        </button>
      )}
      {(order.assignments ?? []).length > 0 && (
        <p className="mt-3 text-sm text-[var(--ink-2)]">
          On this order: {(order.assignments ?? []).map((person) => person.displayName).join(', ')}
        </p>
      )}
      {!assignment && order.audience === 'everyone' && (
        <div className="mt-3">
          <p className="text-sm text-[var(--ink-2)]">Pick up this order to report the work done. Other people can pick it too.</p>
          <button type="button" disabled={picking} onClick={() => void pick()} className={`${btn.secondary} mt-2`}>
            {picking && <Loader2 size={16} aria-hidden className="animate-spin" />}
            {picking ? 'Picking up' : 'Pick up this order'}
          </button>
        </div>
      )}
      {!assignment && order.audience === 'assigned' && (
        <p className="mt-3 text-sm text-[var(--ink-2)]">
          Only the people an admin assigned can report this order done.
        </p>
      )}

      {reporting && (
        <ReportDoneSheet
          order={order}
          onClose={() => setReporting(false)}
          onDone={() => { setReporting(false); onChanged(); }}
        />
      )}
    </li>
  );
}

function ReportDoneSheet({ order, onClose, onDone }: { order: ClockedWorkOrder; onClose: () => void; onDone: () => void }) {
  const [checked, setChecked] = useState<number[]>(order.myAssignment?.completedConditionIds ?? []);
  const [note, setNote] = useState(order.myAssignment?.reportNote ?? '');
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tasks = order.tasks ?? [];

  const submit = async () => {
    if (!photo) {
      setError('Add an after photo before you report the work done.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const photoPath = await api.uploadConditionPhoto(order.siteSlug, photo);
      await api.reportWorkOrderDone(order.id, { completedConditionIds: checked, note, photoPath });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The report was not saved. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title="Report the work done" description={order.title}>
      <div className="flex flex-col gap-4">
        <fieldset>
          <legend className="mb-1.5 text-[15px] font-semibold">Tasks done</legend>
          {tasks.length ? tasks.map((task) => (
            <label key={task.id} className="flex min-h-11 items-center gap-2 text-[15px]">
              <input
                type="checkbox"
                className="size-5"
                checked={checked.includes(task.id)}
                onChange={(event) => setChecked((current) =>
                  event.target.checked ? [...current, task.id] : current.filter((id) => id !== task.id),
                )}
              />
              <span>
                #{task.id} {task.category.replace(/_/g, ' ')}
                {task.description ? ` · ${task.description}` : ''}
              </span>
            </label>
          )) : <p className="text-sm text-[var(--ink-2)]">This order has no linked tasks.</p>}
        </fieldset>
        <label className="flex flex-col gap-1 text-[15px] font-semibold">
          Note
          <textarea
            className={`${inputCls} min-h-24 py-2`}
            maxLength={2000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
        <div className="flex flex-col gap-1">
          <span className="text-[15px] font-semibold">After photo</span>
          <div className="flex flex-wrap items-center gap-3">
            <label className={`${btn.secondary} focus-control min-h-11 cursor-pointer px-4 text-[15px]`}>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                className="sr-only"
                onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
              />
              Choose a photo
            </label>
            <span className="min-w-0 flex-1 truncate text-sm text-[var(--ink-2)]">
              {photo ? photo.name : 'No photo chosen'}
            </span>
            {photo && (
              <button type="button" onClick={() => setPhoto(null)} className="text-sm font-semibold underline">
                Remove
              </button>
            )}
          </div>
          <span className="text-sm text-[var(--ink-2)]">JPEG, PNG, WebP or HEIC.</span>
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">{error}</p>}
        <button type="button" disabled={busy} onClick={() => void submit()} className={btn.primary}>
          {busy ? 'Sending' : 'Report done'}
        </button>
      </div>
    </Sheet>
  );
}
