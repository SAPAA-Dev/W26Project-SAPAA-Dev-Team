'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api/v1/client';
import type { ConditionSeverity, ConditionStatus, SiteCondition } from '@/lib/api/v1/types';
import { CONDITION_STATUSES } from '@/lib/poc/conditionStatus';
import { invalidate, useApi } from '@/app/v2/_lib/useApi';
import { formatDate } from '@/app/v2/_components/flows/format';
import {
  EmptyState,
  ErrorState,
  Field,
  ListSkeleton,
  PageHeader,
  btn,
  card,
  fieldAria,
  inputCls,
  tabBarPadding,
  useUrlParam,
} from '@/app/v2/_components/flows/ui';

const SEVERITIES: ConditionSeverity[] = ['low', 'medium', 'high'];
const STATUS_LABEL: Record<ConditionStatus, string> = {
  reported: 'Reported',
  reviewed: 'Reviewed',
  in_work_order: 'In work order',
  resolved: 'Resolved',
};
const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');
const mapLink = (c: SiteCondition) => `https://www.openstreetmap.org/?mlat=${c.latitude}&mlon=${c.longitude}#map=18/${c.latitude}/${c.longitude}`;

/** US 10.0.3: an organization admin reviews the conditions volunteers reported. */
export default function OrgConditionsPage() {
  const [site, setSite] = useUrlParam('site');
  const [severity, setSeverity] = useUrlParam('severity');
  const [status, setStatus] = useUrlParam('status');
  const [picked, setPicked] = useState<number[]>([]);
  const [pickError, setPickError] = useState('');
  const sites = useApi('sites', api.sites);
  const conditions = useApi(`org-conditions:${site}:${severity}:${status}`, () =>
    api.conditions({
      site: site || undefined,
      severity: (severity as ConditionSeverity) || undefined,
      status: (status as ConditionStatus) || undefined,
    }),
  );

  const list = conditions.data;
  const pickedSite = list?.find((c) => c.id === picked[0])?.siteSlug;
  const orderHref = `/v2/org/work-orders?site=${encodeURIComponent(pickedSite ?? '')}&conditions=${picked.join(',')}`;

  return (
    <>
      <PageHeader
        eyebrow="Organization"
        title="Site conditions"
        back={<Link href="/v2/org" className={btn.onPhoto}>Organization</Link>}
        action={<Link href="/v2/org/work-orders" className={btn.onPhoto}>Work orders</Link>}
      />
      <main className="mx-auto max-w-3xl px-4 pt-4 md:px-8" style={tabBarPadding}>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Field id="f-site" label="Site">
            <select {...fieldAria('f-site')} className={`${inputCls} h-12`} value={site} onChange={(e) => { setSite(e.target.value); setPicked([]); setPickError(''); }}>
              <option value="">All sites</option>
              {sites.data?.map((s) => <option key={s.id} value={s.slug}>{s.name}</option>)}
            </select>
          </Field>
          <Field id="f-severity" label="Severity">
            <select {...fieldAria('f-severity')} className={`${inputCls} h-12`} value={severity} onChange={(e) => { setSeverity(e.target.value); setPicked([]); setPickError(''); }}>
              <option value="">Any severity</option>
              {SEVERITIES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
            </select>
          </Field>
          <Field id="f-status" label="Status">
            <select {...fieldAria('f-status')} className={`${inputCls} h-12`} value={status} onChange={(e) => { setStatus(e.target.value); setPicked([]); setPickError(''); }}>
              <option value="">Any status</option>
              {CONDITION_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </Field>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          {picked.length > 0 ? (
            <Link href={orderHref} className={btn.primary}>Create work order ({picked.length})</Link>
          ) : (
            <button type="button" disabled className={btn.primary}>Create work order</button>
          )}
          <span className="text-sm text-[var(--ink-2)]">Select conditions of one site to put them in one work order.</span>
        </div>
        {pickError && (
          <p role="alert" className="mb-4 text-sm font-semibold text-[var(--st-overdue-ink)]">
            {pickError}
          </p>
        )}

        {conditions.error ? (
          <ErrorState title="Conditions did not load" error={conditions.error} onRetry={conditions.refetch} />
        ) : !list ? (
          <ListSkeleton label="Loading conditions" />
        ) : list.length === 0 ? (
          <EmptyState title="No conditions match" body="Change the site, severity or status filter." />
        ) : (
          <ul className="space-y-3">
            {list.map((c) => (
              <ConditionCard
                key={c.id}
                condition={c}
                checked={picked.includes(c.id)}
                // Only an unresolved, unlinked condition can join an order, and only with others of its site (US 10.0.5).
                selectable={c.status !== 'resolved' && c.workOrderId === null}
                onPick={(on) => {
                  if (on && pickedSite && pickedSite !== c.siteSlug) {
                    setPickError(
                      `${c.siteName} is a different site from ${list.find((x) => x.siteSlug === pickedSite)?.siteName ?? pickedSite}. One work order covers one site, so make one order per site.`,
                    );
                    return;
                  }
                  setPickError('');
                  setPicked((cur) => (on ? [...cur, c.id] : cur.filter((id) => id !== c.id)));
                }}
              />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

function ConditionCard({ condition: c, checked, selectable, onPick }: { condition: SiteCondition; checked: boolean; selectable: boolean; onPick: (on: boolean) => void }) {
  const [severity, setSeverity] = useState<string>(c.severity ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = c.status === 'reported';
  const changed = severity !== (c.severity ?? '');

  const save = async (moveToReviewed: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await api.reviewCondition(c.id, {
        ...(changed && { severity: (severity as ConditionSeverity) || null }),
        ...(moveToReviewed && { status: 'reviewed' as const }),
      });
      invalidate('org-conditions');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The review was not saved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className={`${card} p-4`}>
      <div className="flex gap-3">
        {c.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed URL, not an optimizable asset
          <img src={c.photoUrl} alt={`Photo of condition ${c.id}`} className="size-20 shrink-0 rounded-[var(--radius-m)] object-cover" />
        ) : (
          <span className="grid size-20 shrink-0 place-items-center rounded-[var(--radius-m)] bg-[var(--bg-sunken)] text-xs text-[var(--ink-2)]">No photo</span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{label(c.category)}</p>
          <p className="text-sm text-[var(--ink-2)]">
            {c.siteName} · {formatDate(c.observedAt)}
          </p>
          <p className="mt-1 flex flex-wrap gap-2 text-[13px] font-semibold">
            <span className="rounded-full bg-[var(--bg-sunken)] px-2.5 py-1">Severity: {c.severity ? label(c.severity) : 'Not set'}</span>
            <span className="rounded-full bg-[var(--bg-sunken)] px-2.5 py-1">Status: {STATUS_LABEL[c.status]}</span>
            {c.workOrderId !== null && <span className="rounded-full bg-[var(--bg-sunken)] px-2.5 py-1">Work order #{c.workOrderId}</span>}
          </p>
          {c.description && <p className="mt-1.5 text-sm">{c.description}</p>}
          {c.status === 'resolved' && c.resolvedPhotoUrl && (
            <a
              href={c.resolvedPhotoUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-block text-sm font-semibold underline"
            >
              See the after photo
            </a>
          )}
          <p className="mt-1.5 text-sm text-[var(--ink-2)]">
            Pin <span className="num">{c.latitude.toFixed(5)}, {c.longitude.toFixed(5)}</span>{' '}
            <a href={mapLink(c)} target="_blank" rel="noreferrer" className="font-semibold underline">
              Open in a map
            </a>
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={checked} disabled={!selectable} onChange={(e) => onPick(e.target.checked)} className="size-5" />
          <span>Select condition {c.id}</span>
        </label>
        <select
          aria-label={`Severity for condition ${c.id}`}
          className={`${inputCls} h-11 w-auto`}
          value={severity}
          disabled={busy || c.status === 'resolved'}
          onChange={(e) => setSeverity(e.target.value)}
        >
          <option value="">Not set</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
        {isNew ? (
          <button type="button" disabled={busy} onClick={() => void save(true)} className={`${btn.primary} min-h-11 text-sm`}>
            Mark reviewed
          </button>
        ) : (
          changed && (
            <button type="button" disabled={busy} onClick={() => void save(false)} className={`${btn.secondary} min-h-11 text-sm`}>
              Save severity
            </button>
          )
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-[var(--clay-ink)]">{error}</p>}
    </li>
  );
}
