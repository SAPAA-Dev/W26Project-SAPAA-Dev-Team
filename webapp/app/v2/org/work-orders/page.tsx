'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CalendarPlus, Check, Loader2, Pencil, UserPlus } from 'lucide-react';
import { ApiError, api } from '@/lib/api/v1/client';
import type { NewWorkOrderInput, UpdateWorkOrderInput, WorkOrder, WorkOrderAssignment, WorkParty } from '@/lib/api/v1/types';
import type { PersonSummary } from '@/lib/personTypes';
import { listPeople } from '@/utils/person-actions';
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
  chip,
  fieldAria,
  inputCls,
  SearchField,
  Sheet,
  tabBarPadding,
} from '@/app/v2/_components/flows/ui';
import { Confirm } from '@/app/v2/_components/admin/shared';

const KIND_LABEL: Record<WorkOrder['kind'], string> = {
  repair: 'Repair',
  standing: 'Standing inspection',
  education: 'Education',
};

const STATUS_LABEL: Record<WorkOrder['status'], string> = {
  open: 'Open',
  closed: 'Completed',
  combined: 'Combined',
};

const categoryLabel = (category: string) =>
  category.charAt(0).toUpperCase() + category.slice(1).replace(/_/g, ' ');

type StatusFilter = 'all' | 'open' | 'closed';
type PickedFilter = 'all' | 'picked' | 'unpicked';
const STATUS_FILTERS: [StatusFilter, string][] = [
  ['all', 'All'],
  ['open', 'Open'],
  ['closed', 'Completed'],
];
const PICKED_FILTERS: [PickedFilter, string][] = [
  ['all', 'All'],
  ['picked', 'Picked up'],
  ['unpicked', 'Not picked up'],
];
const hasPicked = (order: WorkOrder) => order.assignments.some((person) => person.assignedBy === null);

/** US 10.0.4: an organization admin plans a repair or a standing inspection order (US 10.0.1). ?site=&conditions=1,2 prefill the form (from the conditions page). */
export default function WorkOrdersPage() {
  const orders = useApi('org-work-orders', () => api.workOrders());
  const workParties = useApi('work-parties:organization', api.organizationWorkParties);
  // The admin People source, not the members roster: it finds every person, with or without a membership.
  const directory = useApi('admin:people:active', () => listPeople(undefined, false));
  const [picking, setPicking] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [pickedFilter, setPickedFilter] = useState<PickedFilter>('all');
  const refreshOrders = () => {
    invalidate('org-work-orders');
    orders.refetch();
  };
  const savedPartyId = Number(useSearchParams().get('scheduled'));
  const partiesByOrder = groupWorkParties(workParties.data?.parties);
  const schedulable = new Set(workParties.data?.schedulableOrderIds);
  const visibleOrders = (orders.data ?? []).filter((order) => {
    if (statusFilter !== 'all' && order.status !== statusFilter) return false;
    if (pickedFilter === 'picked') return hasPicked(order);
    if (pickedFilter === 'unpicked') return !hasPicked(order);
    return true;
  });
  const showSchedulingAccessHint = workParties.data?.hasOrganizationAdminAccess === false &&
    !workParties.refreshing && !workParties.error && !orders.error &&
    visibleOrders.some((order) => order.kind === 'repair' && order.status === 'open');
  return (
    <>
      <PageHeader
        eyebrow="Organization"
        title="Work orders"
        back={<Link href="/v2/org" className={btn.onPhoto}>Organization</Link>}
        action={<Link href="/v2/org/conditions" className={btn.onPhoto}>Conditions</Link>}
      />
      <main className="mx-auto max-w-3xl space-y-8 px-4 pt-4 md:px-8" style={tabBarPadding}>
        <NewOrderForm />
        <section aria-labelledby="orders-h">
          <SectionTitle id="orders-h">Work orders</SectionTitle>
          <div className="mt-3 space-y-2">
            <div role="group" aria-label="Filter by status" className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[var(--ink-2)]">Status</span>
              {STATUS_FILTERS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={statusFilter === value}
                  onClick={() => setStatusFilter(value)}
                  className={chip(statusFilter === value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Filter by pickup" className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[var(--ink-2)]">Pickup</span>
              {PICKED_FILTERS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={pickedFilter === value}
                  onClick={() => setPickedFilter(value)}
                  className={chip(pickedFilter === value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-sm text-[var(--ink-2)]">Picked up means a person chose the order themselves. An admin assignment does not count.</p>
          </div>
          {workParties.error && (
            <ErrorState title="Work parties did not load" error={workParties.error} onRetry={workParties.refetch} />
          )}
          <div role="status">
            {showSchedulingAccessHint && (
              <p className="mt-3 text-sm text-[var(--ink-2)]">
                Your login does not manage an organization. Ask the app owner to link your account to the organization that manages the site before you schedule a work party.
              </p>
            )}
          </div>
          <div className="mt-3">
            {orders.error ? (
              <ErrorState title="Work orders did not load" error={orders.error} onRetry={orders.refetch} />
            ) : !orders.data ? (
              <ListSkeleton label="Loading work orders" rows={3} />
            ) : orders.data.length === 0 ? (
              <EmptyState title="No work orders yet" body="Save the form above to create the first one." />
            ) : visibleOrders.length === 0 ? (
              <EmptyState title="No work orders match these filters" body="Change the filters to see the other work orders." />
            ) : (
              <ul className="space-y-3">
                {visibleOrders.map((order) => (
                  <OrderCard key={order.id} order={order} parties={partiesByOrder.get(order.id) ?? []}
                    canSchedule={schedulable.has(order.id)} savedPartyId={savedPartyId}
                    onAssign={() => setPicking(order.id)} onChanged={refreshOrders} />
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
      {picking !== null && (
        <AssignPeopleSheet
          order={orders.data?.find((order) => order.id === picking) ?? null}
          people={directory.data}
          peopleError={directory.error}
          onRetryPeople={directory.refetch}
          onChanged={refreshOrders}
          onClose={() => setPicking(null)}
        />
      )}
    </>
  );
}

const ASSIGNMENT_LABEL: Record<WorkOrderAssignment['status'], string> = {
  assigned: 'Assigned',
  reported_done: 'Reported done',
  confirmed: 'Confirmed',
};

function AssignPeopleSheet({
  order, people, peopleError, onRetryPeople, onChanged, onClose,
}: {
  order: WorkOrder | null;
  people: PersonSummary[] | undefined;
  peopleError: Error | null;
  onRetryPeople: () => void;
  onChanged: () => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  const [audienceBusy, setAudienceBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const term = q.trim().toLowerCase();
  const assigned = order?.assignments ?? [];
  const selected = new Set(assigned.map((person) => person.personId));
  const restricted = order?.audience === 'assigned';
  const list = (people ?? []).filter((person) =>
    !term || [person.displayName, person.memberNo, ...person.logins.map((login) => login.email ?? '')]
      .some((value) => (value ?? '').toLowerCase().includes(term)),
  );

  const toggle = async (person: PersonSummary) => {
    if (!order) return;
    setBusy(person.id);
    setError(null);
    try {
      if (selected.has(person.id)) await api.unassignWorkOrderPerson(order.id, person.id);
      else await api.assignWorkOrderPerson(order.id, person.id);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The assignment was not saved. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const setAudience = async (value: boolean) => {
    if (!order) return;
    setAudienceBusy(true);
    setError(null);
    try {
      await api.setWorkOrderAudience(order.id, value ? 'assigned' : 'everyone');
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The visibility was not saved. Try again.');
    } finally {
      setAudienceBusy(false);
    }
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={order ? `Assign people to #${order.id}` : 'Assign people'}
      description={order?.title}
    >
      <div className="flex flex-col gap-4">
        <SearchField label="Search people" placeholder="Name, email or member number" value={q} onChange={setQ} />
        <label className="flex min-h-11 items-center gap-2 text-[15px] font-semibold">
          <input
            type="checkbox"
            className="size-5"
            checked={restricted}
            disabled={audienceBusy}
            onChange={(event) => void setAudience(event.target.checked)}
          />
          Only the assigned people see this order
        </label>
        {error && <p role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">{error}</p>}
        {peopleError ? (
          <div className="rounded-[var(--radius-m)] border border-[var(--line)] p-3 text-sm">
            <p role="alert">The people did not load.</p>
            <button type="button" onClick={onRetryPeople} className="mt-2 font-semibold underline">Try again</button>
          </div>
        ) : !people ? (
          <p role="status" className="text-sm text-[var(--ink-2)]">Loading people.</p>
        ) : (
          <ul className="max-h-80 divide-y divide-[var(--line)] overflow-y-auto rounded-[var(--radius-m)] border border-[var(--line)]">
            {list.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  aria-pressed={selected.has(person.id)}
                  disabled={busy !== null}
                  onClick={() => void toggle(person)}
                  className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left hover:bg-[var(--bg)] disabled:opacity-60"
                >
                  <span
                    aria-hidden
                    className={`grid size-6 shrink-0 place-items-center rounded-full border ${
                      selected.has(person.id)
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                        : 'border-[var(--line)]'
                    }`}
                  >
                    {busy === person.id ? <Loader2 size={14} className="animate-spin" /> : selected.has(person.id) && <Check size={14} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{person.displayName}</span>
                    <span className="block text-sm text-[var(--ink-2)]">
                      {person.memberNo}
                      {' · '}
                      {person.logins.find((login) => login.email)?.email ?? 'No login'}
                    </span>
                  </span>
                  {selected.has(person.id) && (() => {
                    const assignment = assigned.find((entry) => entry.personId === person.id);
                    if (!assignment) return null;
                    return (
                      <span className="text-xs font-semibold text-[var(--ink-2)]">
                        {assignment.assignedBy === null ? 'Picked up' : 'Assigned'} · {ASSIGNMENT_LABEL[assignment.status]}
                      </span>
                    );
                  })()}
                </button>
              </li>
            ))}
            {!list.length && <li className="p-3 text-sm text-[var(--ink-2)]">No person matches.</li>}
          </ul>
        )}
        <button type="button" onClick={onClose} className={btn.primary}>Done</button>
      </div>
    </Sheet>
  );
}

function EditOrderSheet({ order, onClose, onSaved }: {
  order: WorkOrder;
  onClose: () => void;
  onSaved: () => void;
}) {
  const standing = order.kind === 'standing';
  const requiresDate = order.kind === 'repair';
  const assets = useApi(!standing ? `site-assets:${order.siteSlug}` : null, () => api.siteAssets(order.siteSlug));
  const [title, setTitle] = useState(order.title);
  const [where, setWhere] = useState(order.locationNote);
  const [date, setDate] = useState(order.targetDate ?? '');
  const [hours, setHours] = useState(order.estimatedHours === null ? '' : String(order.estimatedHours));
  const [skills, setSkills] = useState(order.skillsNeeded.join(', '));
  const [assetId, setAssetId] = useState(order.assetId === null ? '' : String(order.assetId));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!title.trim()) return setError('Enter what to do.');
    if (requiresDate && !date) return setError('Choose a target date.');
    if (!standing && hours !== '' && (!Number.isFinite(Number(hours)) || Number(hours) < 0)) {
      return setError('Enter 0 or more hours.');
    }
    setBusy(true);
    try {
      const input: UpdateWorkOrderInput = {
        title,
        locationNote: where,
        ...(standing ? {} : {
          targetDate: date || null,
          estimatedHours: hours === '' ? null : Number(hours),
          skillsNeeded: skills.split(',').map((skill) => skill.trim()).filter(Boolean),
          assetId: assetId ? Number(assetId) : null,
        }),
      };
      await api.updateWorkOrder(order.id, input);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The work order was not saved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title={`Edit work order #${order.id}`} description={order.siteName}>
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
        <Field id="edit-title" label="What to do" required>
          <input id="edit-title" className={`${inputCls} h-12`} value={title} maxLength={500} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field id="edit-where" label="Where">
          <input id="edit-where" className={`${inputCls} h-12`} value={where} maxLength={500} onChange={(e) => setWhere(e.target.value)} />
        </Field>
        {!standing && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="edit-date" label="Target date" required={requiresDate}>
                <input id="edit-date" type="date" className={`${inputCls} h-12`} value={date} required={requiresDate} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field id="edit-hours" label="Estimated hours">
                <input id="edit-hours" type="number" min={0} step="0.25" inputMode="decimal" className={`${inputCls} h-12`} value={hours} onChange={(e) => setHours(e.target.value)} />
              </Field>
            </div>
            <Field id="edit-skills" label="Skills needed" hint="Separate skills with commas.">
              <input id="edit-skills" className={`${inputCls} h-12`} value={skills} onChange={(e) => setSkills(e.target.value)} />
            </Field>
            <Field id="edit-asset" label="Asset">
              <select id="edit-asset" className={`${inputCls} h-12`} value={assetId} onChange={(e) => setAssetId(e.target.value)}>
                <option value="">No asset</option>
                {(assets.data ?? []).map((asset) => (
                  <option key={asset.id} value={asset.id}>{asset.name || asset.kind}</option>
                ))}
              </select>
            </Field>
          </>
        )}
        <p className="text-sm text-[var(--ink-2)]">The site, order type and linked tasks cannot change.</p>
        {error && <p role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">{error}</p>}
        <button type="submit" disabled={busy} className={btn.primary}>
          {busy ? 'Saving' : 'Save work order'}
        </button>
      </form>
    </Sheet>
  );
}

function AssetName({ slug, id }: { slug: string; id: number }) {
  const assets = useApi(`site-assets:${slug}`, () => api.siteAssets(slug));
  const asset = assets.data?.find((a) => a.id === id);
  return <>{asset ? asset.name || asset.kind : `Asset ${id}`}</>;
}

function OrderCard({ order: o, parties, canSchedule, savedPartyId, onAssign, onChanged }: {
  order: WorkOrder; parties: WorkParty[]; canSchedule: boolean; savedPartyId: number;
  onAssign: () => void; onChanged: () => void;
}) {
  const standing = o.kind === 'standing';
  const people = o.assignments ?? [];
  const unreported = people.filter((person) => person.status === 'assigned').length;
  const unreportedSummary = `${unreported} assigned ${unreported === 1 ? 'person has' : 'people have'} not reported yet.`;
  const saved = parties.some((party) => party.id === savedPartyId);
  const notice = useRef<HTMLParagraphElement>(null);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  useEffect(() => { if (saved) notice.current?.focus(); }, [saved]);

  const changeStatus = async (action: 'close' | 'reopen') => {
    setClosing(true);
    setCloseError(null);
    try {
      if (action === 'close') {
        await api.closeWorkOrder(o.id);
        setConfirmClose(false);
      } else {
        await api.reopenWorkOrder(o.id);
      }
      invalidate('org-conditions');
      invalidate(`site-conditions:${o.siteSlug}`);
      invalidate('work-orders:open');
      invalidate('work-parties:');
      onChanged();
    } catch (e) {
      setCloseError(e instanceof Error ? e.message : 'The status was not changed. Try again.');
    } finally {
      setClosing(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteWorkOrder(o.id);
      // #627: deleting an order returns its conditions to reviewed, as close and reopen change them.
      invalidate('org-conditions');
      invalidate(`site-conditions:${o.siteSlug}`);
      invalidate('work-orders:open');
      invalidate('work-parties:');
      onChanged();
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'The work order was not deleted.');
    } finally {
      setDeleting(false);
    }
  };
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
        <dd>{STATUS_LABEL[o.status]}</dd>
      </dl>
      <section aria-label={`People assigned to work order ${o.id}`} className="mt-3 border-t border-[var(--line)] pt-3">
        <h3 className="text-sm font-bold">Assigned people</h3>
        {people.length ? (
          <ul className="mt-1.5 space-y-1.5">
            {people.map((person) => (
              <li key={person.id} className="rounded-[var(--radius-m)] bg-[var(--bg-sunken)] px-3 py-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{person.displayName || person.memberNo}</span>
                  <span className="shrink-0 text-xs font-semibold text-[var(--ink-2)]">
                    {person.assignedBy === null ? 'Picked up' : 'Assigned'} · {ASSIGNMENT_LABEL[person.status]}
                  </span>
                </div>
                {(person.status === 'reported_done' || person.status === 'confirmed') && (
                  <div className="mt-1 space-y-0.5 text-[var(--ink-2)]">
                    <p>{person.reportNote || 'No note.'}</p>
                    {person.completedConditionIds.length > 0 && (
                      <p>Tasks done: {person.completedConditionIds.map((id) => `#${id}`).join(', ')}</p>
                    )}
                    {person.reportedAt && <p>Reported {formatDate(person.reportedAt, 'medium', { includeTime: true })}</p>}
                    {person.photoUrl && (
                      <a href={person.photoUrl} target="_blank" rel="noreferrer" className="font-semibold underline">
                        See the after photo
                      </a>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--ink-2)]">No one is assigned.</p>
        )}
        <p className="mt-1 text-sm text-[var(--ink-2)]">
          {o.audience === 'assigned' ? 'Only the assigned people see this order.' : 'Open to all approved users.'}
        </p>
        {o.status === 'open' && (
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={onAssign} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
              <UserPlus size={16} aria-hidden />
              Assign people
            </button>
            <button type="button" onClick={() => setEditing(true)} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
              <Pencil size={16} aria-hidden />
              Edit work order
            </button>
          </div>
        )}
      </section>
      <section aria-label={`Completion of work order ${o.id}`} className="mt-3 border-t border-[var(--line)] pt-3">
        <h3 className="text-sm font-bold">Completion</h3>
        <p className="mt-1 text-sm text-[var(--ink-2)]">
          {o.status === 'closed'
            ? 'This order is completed.'
            : people.some((person) => person.status === 'reported_done')
              ? 'A person reported the work done. Check the work, then confirm and close.'
              : 'The assigned people report the work done. An admin confirms and closes.'}
        </p>
        {o.status === 'open' && unreported > 0 && (
          <p className="mt-1 text-sm text-[var(--ink-2)]">
            {unreportedSummary}
          </p>
        )}
        {closeError && !confirmClose && <p role="alert" className="mt-2 text-sm font-semibold text-[var(--clay-ink)]">{closeError}</p>}
        {o.status === 'open' ? (
          <button type="button" disabled={closing} onClick={() => setConfirmClose(true)} className={`${btn.primary} mt-2 min-h-11 px-4 text-[15px]`}>
            Confirm and close
          </button>
        ) : o.status === 'closed' ? (
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" disabled={closing} onClick={() => void changeStatus('reopen')} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
              {closing && <Loader2 size={16} aria-hidden className="animate-spin" />}
              Reopen
            </button>
            <button type="button" onClick={() => setConfirmDelete(true)} className={`${btn.secondary} min-h-11 px-4 text-[15px] text-[var(--clay-ink)]`}>
              Delete for good
            </button>
          </div>
        ) : null}
      </section>
      {editing && (
        <EditOrderSheet
          order={o}
          onClose={() => setEditing(false)}
          onSaved={() => { setEditing(false); onChanged(); }}
        />
      )}
      {confirmClose && o.status === 'open' && (
        <Confirm
          open
          onClose={() => { setCloseError(null); setConfirmClose(false); }}
          title={`Close work order #${o.id}?`}
          description={`${unreportedSummary} Closing the order removes it from volunteer lists.`}
          confirmLabel={closing ? 'Closing' : 'Close work order'}
          busy={closing}
          error={closeError}
          onConfirm={() => void changeStatus('close')}
        />
      )}
      {confirmDelete && (
        <Confirm
          open
          onClose={() => { if (!deleting) setConfirmDelete(false); }}
          title={`Delete work order #${o.id}?`}
          description="This removes the order from the lists for good. Its recorded volunteer hours stay in the reports."
          confirmLabel={deleting ? 'Deleting' : 'Delete for good'}
          busy={deleting}
          error={deleteError}
          onConfirm={() => void remove()}
        />
      )}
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
            {c.resolvedPhotoUrl && (
              <a href={c.resolvedPhotoUrl} target="_blank" rel="noreferrer" className="ml-2 font-semibold underline">
                After photo
              </a>
            )}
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
  const saveButton = useRef<HTMLButtonElement>(null);
  const focusSave = useRef(false);

  const sites = useApi('sites', api.sites);
  const assets = useApi(!standing && site ? `site-assets:${site}` : null, () => api.siteAssets(site));
  const conditions = useApi(!standing && site ? `org-conditions:${site}::` : null, () => api.conditions({ site }));
  // Only an unresolved condition that is not in another order can be linked.
  const open = (conditions.data ?? []).filter((c) => c.status !== 'resolved' && c.workOrderId === null);
  const conditionsLoaded = conditions.data !== undefined && !conditions.error;
  // A cached list stays on screen while it refreshes, but Save and the unavailable check wait for the fresh one.
  const conditionsReady = conditionsLoaded && !conditions.refreshing;
  const unavailable = conditionsReady ? linked.filter((id) => !open.some((condition) => condition.id === id)) : [];
  const selectionUnavailable = !standing && linked.length > 0 && (!conditionsReady || unavailable.length > 0);

  // After "Remove unavailable selections" unmounts its button, move focus to Save once it is enabled.
  useEffect(() => {
    if (focusSave.current && saveButton.current && !saveButton.current.disabled) {
      focusSave.current = false;
      saveButton.current.focus();
    }
  });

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
    if (selectionUnavailable) return;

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
            conditionIds: linked,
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
        // A condition that was linked or resolved meanwhile is refused with 400 or 409. Reload the list so it is named.
        if (!standing && linked.length > 0 && err instanceof ApiError && (err.status === 400 || err.status === 409)) {
          invalidate('org-conditions');
        }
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
            {unavailable.length > 0 && (
              <div className="mb-2 space-y-2">
                <p role="alert" className="text-sm text-[var(--clay-ink)]">
                  These conditions are no longer available to link: {unavailable.map((id) => `#${id}`).join(', ')}.
                </p>
                <button type="button" className={btn.secondary}
                  onClick={() => {
                    focusSave.current = true;
                    setLinked((current) => current.filter((id) => !unavailable.includes(id)));
                  }}>
                  Remove unavailable selections
                </button>
              </div>
            )}
            {!site ? (
              <p className="text-sm text-[var(--ink-2)]">Choose a site to see its conditions.</p>
            ) : conditions.error ? (
              <ErrorState title="Conditions did not load" error={conditions.error} onRetry={conditions.refetch} />
            ) : !conditionsLoaded ? (
              <p role="status" className="text-sm text-[var(--ink-2)]">Loading conditions.</p>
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
        <button ref={saveButton} type="submit" disabled={busy || selectionUnavailable} className={btn.primary}>
          {busy ? 'Saving' : 'Save work order'}
        </button>
      </form>
    </section>
  );
}
