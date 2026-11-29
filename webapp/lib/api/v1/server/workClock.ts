import type {
  ClockedWorkOrder,
  WorkOrderAssignment,
  WorkOrderAudience,
  WorkOrderClockEntry,
  WorkOrderParticipant,
  WorkOrderTask,
} from '../types';
import { HttpError, type Caller } from './auth';
import { signPhotoUrls } from './conditions';
import { db, fetchAll, fetchAllByIds } from './db';
import { personIdOf } from './workOrders';

// US 11.0.3: a volunteer clocks in and out of an open work order. An entry is keyed to the user and
// the order, with no role, so two roles on a work party count once. One open entry per user and
// order is also a unique partial index in the migration.

const ORDER_COLUMNS = 'id, kind, title, location_note, target_date, status, audience';
const ENTRY_COLUMNS = 'id, work_order_id, clocked_in_at, clocked_out_at';
const ASSIGNMENT_COLUMNS =
  'id, work_order_id, person_id, assigned_by, status, completed_condition_ids, report_note, photo_path, reported_at, confirmed_at, people!inner(member_no, display_name)';

function visibleWorkOrders<Columns extends string>(columns: Columns) {
  return db()
    .from('work_orders')
    // The inner join also excludes the order when its site is hidden.
    .select(`${columns}, sites_pa!inner(namesite)`)
    .is('deleted_at', null)
    .is('sites_pa.archived_at', null)
    .or('is_active.eq.true,is_active.is.null', { referencedTable: 'sites_pa' });
}

interface OrderRow {
  id: number;
  kind: ClockedWorkOrder['kind'];
  title: string;
  location_note: string;
  target_date: string | null;
  status: string;
  audience?: WorkOrderAudience;
  sites_pa: { namesite: string } | null;
}

interface AssignmentRow {
  id: number;
  work_order_id: number;
  person_id: number;
  assigned_by: string | null;
  status: WorkOrderAssignment['status'];
  completed_condition_ids: number[] | null;
  report_note: string | null;
  photo_path: string | null;
  reported_at: string | null;
  confirmed_at: string | null;
  people: { member_no: string; display_name: string } | null;
}

interface EntryRow {
  id: number;
  work_order_id: number;
  clocked_in_at: string;
  clocked_out_at: string | null;
}

function minutesOf(row: EntryRow): number {
  if (!row.clocked_out_at) return 0;
  return Math.max(0, Math.round((Date.parse(row.clocked_out_at) - Date.parse(row.clocked_in_at)) / 60_000));
}

function toEntry(row: EntryRow): WorkOrderClockEntry {
  return {
    id: row.id,
    workOrderId: row.work_order_id,
    clockedInAt: row.clocked_in_at,
    clockedOutAt: row.clocked_out_at,
    minutes: row.clocked_out_at ? minutesOf(row) : null,
  };
}

function parseId(value: string): number {
  const id = /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'The work order id is not valid.');
  return id;
}

async function findOpenEntry(caller: Caller, workOrderId: number): Promise<EntryRow | null> {
  const { data, error } = await db()
    .from('work_order_time_entries')
    .select(ENTRY_COLUMNS)
    .eq('work_order_id', workOrderId)
    .eq('user_id', caller.userId)
    .is('clocked_out_at', null)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as EntryRow | null) ?? null;
}

/**
 * The open orders the caller may work on: every order open to everyone, plus the assigned-only
 * orders that name the caller's person.
 */
export async function listOpenWorkOrders(caller: Caller): Promise<ClockedWorkOrder[]> {
  const allRows = await fetchAll<OrderRow>((from, to) =>
    visibleWorkOrders(ORDER_COLUMNS).eq('status', 'open').order('id', { ascending: false }).range(from, to),
  );
  if (!allRows.length) return [];

  const personId = await personIdOf(caller.userId);
  const orderIds = allRows.map((row) => row.id);

  // Visibility needs only the caller's own rows, so this read stays small as orders grow.
  const myOrderIds = new Set<number>();
  if (personId !== null) {
    const mine = await fetchAllByIds<{ work_order_id: number }>(orderIds, (ids, from, to) =>
      db()
        .from('work_order_assignments')
        .select('work_order_id')
        .eq('person_id', personId)
        .in('work_order_id', ids)
        .order('work_order_id')
        .order('id')
        .range(from, to),
    );
    for (const row of mine) myOrderIds.add(row.work_order_id);
  }

  // The caller keeps clock-out after an admin removes their assignment: a running entry keeps
  // the order in the list.
  const entries = await fetchAllByIds<EntryRow>(orderIds, (ids, from, to) =>
    db()
      .from('work_order_time_entries')
      .select(ENTRY_COLUMNS)
      .eq('user_id', caller.userId)
      .in('work_order_id', ids)
      .order('clocked_in_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to),
  );
  const byOrder = new Map<number, EntryRow[]>();
  for (const entry of entries) {
    const orderEntries = byOrder.get(entry.work_order_id) ?? [];
    orderEntries.push(entry);
    byOrder.set(entry.work_order_id, orderEntries);
  }

  const rows = allRows.filter((row) =>
    (row.audience ?? 'everyone') === 'everyone' ||
    myOrderIds.has(row.id) ||
    (byOrder.get(row.id) ?? []).some((entry) => entry.clocked_out_at === null),
  );
  if (!rows.length) return [];
  const visibleIds = rows.map((row) => row.id);

  // Other people on the order show as names only. Report notes, member numbers and signed photo
  // URLs stay in the caller's own assignment and the admin response. Read the names only for the
  // orders that are shown, and every page, so a large system cannot drop the caller's own row.
  const assignmentRows = await fetchAllByIds<AssignmentRow>(visibleIds, (ids, from, to) =>
    db()
      .from('work_order_assignments')
      .select(ASSIGNMENT_COLUMNS)
      .in('work_order_id', ids)
      .order('assigned_at')
      .order('id')
      .range(from, to),
  );
  const myAssignmentRows = assignmentRows.filter(
    (row) => personId !== null && row.person_id === personId,
  );
  const photos = await signPhotoUrls(myAssignmentRows.map((row) => row.photo_path));
  const participantsByOrder = new Map<number, WorkOrderParticipant[]>();
  const myAssignmentByOrder = new Map<number, WorkOrderAssignment>();
  for (const row of assignmentRows) {
    participantsByOrder.set(row.work_order_id, [
      ...(participantsByOrder.get(row.work_order_id) ?? []),
      { personId: row.person_id, displayName: row.people?.display_name ?? 'A member' },
    ]);
    if (personId !== null && row.person_id === personId) {
      myAssignmentByOrder.set(row.work_order_id, {
        id: row.id,
        personId: row.person_id,
        memberNo: row.people?.member_no ?? '',
        displayName: row.people?.display_name ?? 'A member',
        assignedBy: row.assigned_by,
        status: row.status,
        completedConditionIds: row.completed_condition_ids ?? [],
        reportNote: row.report_note,
        photoUrl: row.photo_path ? photos.get(row.photo_path) ?? null : null,
        reportedAt: row.reported_at,
        confirmedAt: row.confirmed_at,
      });
    }
  }

  const tasks = await fetchAllByIds<{
    id: number; work_order_id: number; category: WorkOrderTask['category']; description: string;
  }>(visibleIds, (ids, from, to) =>
    db()
      .from('site_conditions')
      .select('id, work_order_id, category, description')
      .in('work_order_id', ids)
      .order('id')
      .range(from, to),
  );
  const tasksByOrder = new Map<number, WorkOrderTask[]>();
  for (const task of tasks) {
    const orderTasks = tasksByOrder.get(task.work_order_id) ?? [];
    orderTasks.push({ id: task.id, category: task.category, description: task.description });
    tasksByOrder.set(task.work_order_id, orderTasks);
  }

  return rows.map((row) => {
    const mine = byOrder.get(row.id) ?? [];
    const running = mine.find((entry) => entry.clocked_out_at === null) ?? null;
    const slug = row.sites_pa?.namesite ?? '';
    return {
      id: row.id,
      siteSlug: slug,
      siteName: slug,
      kind: row.kind,
      title: row.title,
      locationNote: row.location_note,
      targetDate: row.target_date,
      runningEntry: running ? toEntry(running) : null,
      totalMinutes: mine.reduce((sum, entry) => sum + minutesOf(entry), 0),
      audience: row.audience ?? 'everyone',
      tasks: tasksByOrder.get(row.id) ?? [],
      assignments: participantsByOrder.get(row.id) ?? [],
      myAssignment: myAssignmentByOrder.get(row.id) ?? null,
    };
  });
}

/**
 * Starts the caller's clock. The clock keeps the server time. A second press returns the running
 * entry instead of a second one, and so does a lost race on the unique index.
 */
export async function clockIn(caller: Caller, rawId: string, now = new Date()): Promise<WorkOrderClockEntry> {
  const orderId = parseId(rawId);
  const { data: order, error } = await visibleWorkOrders('id, status, audience').eq('id', orderId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!order) throw new HttpError(404, 'Work order not found.');
  if ((order as { status: string }).status !== 'open') throw new HttpError(409, 'The work order is not open.');

  const personId = await personIdOf(caller.userId);
  if (personId === null) {
    if ((order as { audience?: string }).audience === 'assigned') throw new HttpError(404, 'Work order not found.');
    throw new HttpError(403, 'Your account is not linked to a person. Ask an admin.');
  } else {
    const { data: assignment, error: assignmentError } = await db()
      .from('work_order_assignments')
      .select('status')
      .eq('work_order_id', orderId)
      .eq('person_id', personId)
      .maybeSingle();
    if (assignmentError) throw new Error(assignmentError.message);
    const status = (assignment as { status?: string } | null)?.status;
    if ((order as { audience?: string }).audience === 'assigned' && !assignment) {
      throw new HttpError(404, 'Work order not found.');
    }
    if (status === 'reported_done') {
      throw new HttpError(409, 'You reported this work done. An admin must reopen it before you can clock in again.');
    }
    if (status === 'confirmed') throw new HttpError(409, 'An admin completed this work order.');
  }

  const existing = await findOpenEntry(caller, orderId);
  if (existing) return toEntry(existing);

  const { data, error: insertError } = await db()
    .from('work_order_time_entries')
    .insert({ work_order_id: orderId, user_id: caller.userId, clocked_in_at: now.toISOString() })
    .select(ENTRY_COLUMNS)
    .single();
  if (insertError) {
    // Another press of the same button won the unique index. Its entry is the one to show.
    if ((insertError as { code?: string }).code === '23505') {
      const running = await findOpenEntry(caller, orderId);
      if (running) return toEntry(running);
    }
    // A close held the order lock first, so the trigger refused this clock-in.
    if (insertError.code === 'PT409') throw new HttpError(409, insertError.message);
    throw new Error(insertError.message);
  }
  return toEntry(data as EntryRow);
}

/** Stops the caller's clock and returns the entry with its whole minutes. */
export async function clockOut(caller: Caller, rawId: string, now = new Date()): Promise<WorkOrderClockEntry> {
  const orderId = parseId(rawId);
  const running = await findOpenEntry(caller, orderId);
  if (!running) throw new HttpError(409, 'You are not clocked in on this work order.');

  // A server clock that moves back must not break the end-after-start check; it gives 0 minutes.
  const closedAt = new Date(Math.max(now.getTime(), Date.parse(running.clocked_in_at))).toISOString();
  const { data, error } = await db()
    .from('work_order_time_entries')
    .update({ clocked_out_at: closedAt })
    .eq('id', running.id)
    .is('clocked_out_at', null)
    .select(ENTRY_COLUMNS)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new HttpError(409, 'The clock is not running. Reload and try again.');
  return toEntry(data as EntryRow);
}
