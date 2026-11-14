'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CalendarPlus } from 'lucide-react';
import { ApiError, api } from '@/lib/api/v1/client';
import type { NewWorkOrderInput, WorkOrder, WorkParty } from '@/lib/api/v1/types';
import { groupWorkParties } from '@/lib/poc/workParties';
import { invalidate, useApi } from '@/app/v2/_lib/useApi';
import { formatDate } from '@/app/v2/_components/flows/format';
import WorkPartyDetails from '@/app/v2/_components/flows/WorkPartyDetails';
import {
  EmptyState,
  ErrorState,
  Field,
  ListSkeleton,
  PageHeader,
  SectionTitle,
  btn,
  card,
  fieldAria,
  inputCls,
  tabBarPadding,
} from '@/app/v2/_components/flows/ui';

const KIND_LABEL: Record<WorkOrder['kind'], string> = {
  repair: 'Repair',
  standing: 'Standing inspection',
  education: 'Education',
};

const categoryLabel = (category: string) =>
  category.charAt(0).toUpperCase() + category.slice(1).replace(/_/g, ' ');

/** US 10.0.4: an organization admin plans a repair or a standing inspection order (US 10.0.1). ?site=&conditions=1,2 prefill the form (from the conditions page). */
export default function WorkOrdersPage() {
  const orders = useApi('org-work-orders', () => api.workOrders());
  const workParties = useApi('work-parties:organization', api.organizationWorkParties);
  const savedPartyId = Number(useSearchParams().get('scheduled'));
  const partiesByOrder = groupWorkParties(workParties.data?.parties);
  const schedulable = new Set(workParties.data?.schedulableOrderIds);
  return (
    <>
      <PageHeader
        eyebrow="Organization"
        title="Work orders"
        back={<Link href="/v2/org" className={btn.onPhoto}>Admin</Link>}
        action={<Link href="/v2/org/conditions" className={btn.onPhoto}>Conditions</Link>}
      />
      <main className="mx-auto max-w-3xl space-y-8 px-4 pt-4 md:px-8" style={tabBarPadding}>
        <NewOrderForm />
        <section aria-labelledby="orders-h">
          <SectionTitle id="orders-h">Work orders</SectionTitle>
          {workParties.error && (
            <ErrorState title="Work parties did not load" error={workParties.error} onRetry={workParties.refetch} />
          )}
          <div className="mt-3">
            {orders.error ? (
              <ErrorState title="Work orders did not load" error={orders.error} onRetry={orders.refetch} />
            ) : !orders.data ? (
              <ListSkeleton label="Loading work orders" rows={3} />
            ) : orders.data.length === 0 ? (
              <EmptyState title="No work orders yet" body="Save the form above to create the first one." />
            ) : (
              <ul className="space-y-3">
                {orders.data.map((order) => (
                  <OrderCard key={order.id} order={order} parties={partiesByOrder.get(order.id) ?? []}
                    canSchedule={schedulable.has(order.id)} savedPartyId={savedPartyId} />
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </>
  );
}

function AssetName({ slug, id }: { slug: string; id: number }) {
  const assets = useApi(`site-assets:${slug}`, () => api.siteAssets(slug));
  const asset = assets.data?.find((a) => a.id === id);
  return <>{asset ? asset.name || asset.kind : `Asset ${id}`}</>;
}

function OrderCard({ order: o, parties, canSchedule, savedPartyId }: {
  order: WorkOrder; parties: WorkParty[]; canSchedule: boolean; savedPartyId: number;
}) {
  const standing = o.kind === 'standing';
  const saved = parties.some((party) => party.id === savedPartyId);
  const notice = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (saved) notice.current?.focus(); }, [saved]);
  return (
    <li id={`work-order-${o.id}`} tabIndex={-1} className={`${card} scroll-mt-4 p-4`}>
      <p className="text-[17px] font-bold">{o.title}</p>
      <p className="text-sm text-[var(--ink-2)]">
        {o.siteName}
        {o.assetId !== null && <> · <AssetName slug={o.siteSlug} id={o.assetId} /></>}
        {o.locationNote && <> · {o.locationNote}</>}
      </p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        <dt className="text-[var(--ink-2)]">Number</dt>
        <dd>#{o.id}</dd>
        <dt className="text-[var(--ink-2)]">Order type</dt>
        <dd>{KIND_LABEL[o.kind]}</dd>
        {!standing && (
          <>
            <dt className="text-[var(--ink-2)]">Target date</dt>
            <dd>{o.targetDate ? formatDate(o.targetDate) : 'None'}</dd>
            <dt className="text-[var(--ink-2)]">Estimated hours</dt>
            <dd>{o.estimatedHours ?? 'None'}</dd>
            <dt className="text-[var(--ink-2)]">Skills needed</dt>
            <dd>{o.skillsNeeded.length ? o.skillsNeeded.join(', ') : 'None'}</dd>
            <dt className="text-[var(--ink-2)]">Linked conditions</dt>
            <dd>{o.conditionIds.length ? o.conditionIds.map((id) => `#${id}`).join(', ') : 'None'}</dd>
          </>
        )}
        {standing && (
          <>
            <dt className="text-[var(--ink-2)]">End date</dt>
            <dd>No end date</dd>
          </>
        )}
        <dt className="text-[var(--ink-2)]">Status</dt>
        <dd>{o.status}</dd>
      </dl>
      {!standing && o.conditionIds.length > 0 && <OrderTasks order={o} />}
      {standing && <InspectionVisits order={o} />}
      {(canSchedule || parties.length > 0) && (
        <section aria-label={`Work parties for work order ${o.id}`} className="mt-3 space-y-2 border-t border-[var(--line)] pt-3">
          <h3 className="text-sm font-bold">Work parties</h3>
          {saved && <p ref={notice} tabIndex={-1} role="status" className="text-sm font-semibold">Work party scheduled.</p>}
          {parties.map((party) => <WorkPartyDetails key={party.id} party={party} open={party.id === savedPartyId || undefined} />)}
          {!parties.length && <p className="text-sm text-[var(--ink-2)]">No work parties scheduled.</p>}
          {canSchedule && (
            <Link href={`/v2/org/work-orders/${o.id}/schedule`} className={btn.primary}>
              <CalendarPlus size={18} aria-hidden />
              Schedule a work party
            </Link>
          )}
        </section>
      )}
    </li>
  );
}

/** US 10.0.1: the conditions volunteers logged as visits on a standing order. */
function InspectionVisits({ order: o }: { order: WorkOrder }) {
  if (!o.inspectionVisits.length) return <p className="mt-3 text-sm text-[var(--ink-2)]">No visits logged yet.</p>;
  return (
    <ul aria-label={`Inspection visits of work order ${o.id}`} className="mt-3 space-y-2">
      {o.inspectionVisits.map((visit) => (
        <li key={visit.id} className="text-sm">
          <span className="font-semibold">#{visit.id} {categoryLabel(visit.category)}</span>
          <span className="text-[var(--ink-2)]"> · {formatDate(visit.observedAt)}</span>
        </li>
      ))}
    </ul>
  );
}

/** US 10.0.5: the crew sees every task of the order with its photo and pin. Same cache key as the conditions page. */
function OrderTasks({ order: o }: { order: WorkOrder }) {
  const conditions = useApi(`org-conditions:${o.siteSlug}::`, () => api.conditions({ site: o.siteSlug }));
  const tasks = conditions.data?.filter((c) => o.conditionIds.includes(c.id));
  if (!tasks?.length) return null;
  return (
    <ul aria-label={`Tasks of work order ${o.id}`} className="mt-3 space-y-2">
      {tasks.map((c) => (
        <li key={c.id} className="flex items-center gap-3 text-sm">
          {c.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed URL, not an optimizable asset
            <img src={c.photoUrl} alt={`Photo of condition ${c.id}`} className="size-12 shrink-0 rounded-[var(--radius-m)] object-cover" />
          ) : (
            <span className="grid size-12 shrink-0 place-items-center rounded-[var(--radius-m)] bg-[var(--bg-sunken)] text-[11px] text-[var(--ink-2)]">No photo</span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">
              #{c.id} {categoryLabel(c.category)}
            </span>
            <a
              href={`https://www.openstreetmap.org/?mlat=${c.latitude}&mlon=${c.longitude}#map=18/${c.latitude}/${c.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--ink-2)] underline"
            >
              Pin {c.latitude.toFixed(5)}, {c.longitude.toFixed(5)}
            </a>
          </span>
        </li>
      ))}
    </ul>
  );
}

function NewOrderForm() {
  const params = useSearchParams();
  const [kind, setKind] = useState<'repair' | 'standing'>('repair');
  const standing = kind === 'standing';
  const [site, setSite] = useState(params.get('site') ?? '');
  const [assetId, setAssetId] = useState('');
  const [title, setTitle] = useState('');
  const [where, setWhere] = useState('');
  const [date, setDate] = useState('');
  const [hours, setHours] = useState('');
  const [skills, setSkills] = useState('');
  const [linked, setLinked] = useState<number[]>(() =>
    (params.get('conditions') ?? '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0),
  );
  const [errors, setErrors] = useState<{ site?: string; title?: string; date?: string; hours?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sites = useApi('sites', api.sites);
  const assets = useApi(!standing && site ? `site-assets:${site}` : null, () => api.siteAssets(site));
  const conditions = useApi(!standing && site ? `org-conditions:${site}::` : null, () => api.conditions({ site }));
  // Only an unresolved condition that is not in another order can be linked.
  const open = (conditions.data ?? []).filter((c) => c.status !== 'resolved' && c.workOrderId === null);

  const changeKind = (next: 'repair' | 'standing') => {
    setKind(next);
    setAssetId('');
    setDate('');
    setHours('');
    setSkills('');
    setLinked([]);
    setErrors({});
    setError(null);
    setSaved(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(null);
    const next: typeof errors = {};
    if (!site) next.site = 'Choose a site.';
    if (!title.trim()) next.title = 'Enter what to do.';
    if (!standing && !date) next.date = 'Choose a target date.';
    if (!standing && hours !== '' && (!Number.isFinite(Number(hours)) || Number(hours) < 0)) {
      next.hours = 'Enter 0 or more hours.';
    }
    setErrors(next);
    const firstInvalid = next.site ? 'wo-site' : next.title ? 'wo-title' : next.date ? 'wo-date' : next.hours ? 'wo-hours' : null;
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setBusy(true);
    try {
      const input: NewWorkOrderInput = standing
        ? { siteSlug: site, title, locationNote: where, kind: 'standing' }
        : {
            siteSlug: site,
            title,
            locationNote: where,
            assetId: assetId ? Number(assetId) : null,
            targetDate: date || null,
            estimatedHours: hours === '' ? null : Number(hours),
            skillsNeeded: skills.split(',').map((s) => s.trim()).filter(Boolean),
            conditionIds: linked.filter((id) => open.some((c) => c.id === id)),
          };
      const order = await api.createWorkOrder(input);
      invalidate('org-work-orders');
      invalidate('org-conditions');
      invalidate('work-parties:organization');
      setSaved(standing ? `Standing inspection order #${order.id} saved.` : `Work order #${order.id} saved.`);
      setTitle('');
      setWhere('');
      setDate('');
      setHours('');
      setSkills('');
      setAssetId('');
      setLinked([]);
      setErrors({});
    } catch (err) {
      // An unknown or inactive site is a 404 from findSite. The server names no field in that case.
      if (err instanceof ApiError && err.status === 404) {
        setErrors({ site: err.message });
        document.getElementById('wo-site')?.focus();
      } else {
        setError(err instanceof Error ? err.message : 'The work order was not saved.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="new-h">
      <SectionTitle id="new-h">New work order</SectionTitle>
      <form onSubmit={(e) => void submit(e)} noValidate className={`${card} mt-3 space-y-4 p-4`}>
        <Field id="wo-kind" label="Order type">
          <select {...fieldAria('wo-kind')} className={`${inputCls} h-12`} value={kind} onChange={(e) => changeKind(e.target.value as 'repair' | 'standing')}>
            <option value="repair">Repair</option>
            <option value="standing">Standing inspection</option>
          </select>
        </Field>
        <Field id="wo-site" label="Site" required error={errors.site}>
          <select
            {...fieldAria('wo-site', errors.site)}
            className={`${inputCls} h-12`}
            value={site}
            required
            onChange={(e) => {
              setSite(e.target.value);
              setAssetId('');
              setLinked([]);
              setErrors((cur) => ({ ...cur, site: undefined }));
            }}
          >
            <option value="">Choose a site</option>
            {sites.data?.map((s) => <option key={s.id} value={s.slug}>{s.name}</option>)}
          </select>
        </Field>
        {!standing && (
          <Field id="wo-asset" label="Asset">
            <select {...fieldAria('wo-asset')} className={`${inputCls} h-12`} value={assetId} disabled={!site} onChange={(e) => setAssetId(e.target.value)}>
              <option value="">No asset</option>
              {assets.data?.map((a) => <option key={a.id} value={a.id}>{a.name || a.kind}</option>)}
            </select>
          </Field>
        )}
        <Field id="wo-title" label="What to do" required error={errors.title}>
          <input
            {...fieldAria('wo-title', errors.title)}
            className={`${inputCls} h-12`}
            value={title}
            maxLength={500}
            required
            onChange={(e) => {
              setTitle(e.target.value);
              setErrors((cur) => ({ ...cur, title: undefined }));
            }}
          />
        </Field>
        <Field id="wo-where" label="Where">
          <input {...fieldAria('wo-where')} className={`${inputCls} h-12`} value={where} maxLength={500} onChange={(e) => setWhere(e.target.value)} />
        </Field>
        {!standing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="wo-date" label="Target date" required error={errors.date}>
              <input
                {...fieldAria('wo-date', errors.date)}
                type="date"
                className={`${inputCls} h-12`}
                value={date}
                required
                onChange={(e) => {
                  setDate(e.target.value);
                  setErrors((cur) => ({ ...cur, date: undefined }));
                }}
              />
            </Field>
            <Field id="wo-hours" label="Estimated hours" error={errors.hours}>
              <input
                {...fieldAria('wo-hours', errors.hours)}
                type="number"
                min={0}
                step="0.25"
                inputMode="decimal"
                className={`${inputCls} h-12`}
                value={hours}
                onChange={(e) => {
                  setHours(e.target.value);
                  setErrors((cur) => ({ ...cur, hours: undefined }));
                }}
              />
            </Field>
          </div>
        )}
        {!standing && (
          <Field id="wo-skills" label="Skills needed" hint="Separate skills with commas, for example chainsaw, carpentry.">
            <input {...fieldAria('wo-skills', null, true)} className={`${inputCls} h-12`} value={skills} onChange={(e) => setSkills(e.target.value)} />
          </Field>
        )}

        {!standing && (
          <fieldset>
            <legend className="mb-1.5 text-[15px] font-semibold">Conditions to link</legend>
            {!site ? (
              <p className="text-sm text-[var(--ink-2)]">Choose a site to see its conditions.</p>
            ) : open.length === 0 ? (
              <p className="text-sm text-[var(--ink-2)]">No unlinked conditions at this site.</p>
            ) : (
              <ul className="space-y-1">
                {open.map((c) => (
                  <li key={c.id}>
                    <label className="flex min-h-11 items-center gap-2 text-[15px]">
                      <input
                        type="checkbox"
                        className="size-5"
                        checked={linked.includes(c.id)}
                        onChange={(e) => setLinked((cur) => (e.target.checked ? [...cur, c.id] : cur.filter((id) => id !== c.id)))}
                      />
                      <span>Condition {c.id}: {c.category.replace(/_/g, ' ')} ({c.status.replace(/_/g, ' ')})</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
        )}

        {error && <p role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">{error}</p>}
        {saved && <p role="status" className="text-sm font-semibold">{saved}</p>}
        <button type="submit" disabled={busy} className={btn.primary}>
          {busy ? 'Saving' : 'Save work order'}
        </button>
      </form>
    </section>
  );
}
