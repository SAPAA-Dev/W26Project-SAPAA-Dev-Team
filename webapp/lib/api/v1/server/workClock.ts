import type { ClockedWorkOrder, WorkOrderClockEntry } from '../types';
import { HttpError, type Caller } from './auth';
import { db, fetchAll } from './db';

// US 11.0.3: a volunteer clocks in and out of an open work order. An entry is keyed to the user and
// the order, with no role, so two roles on a work party count once. One open entry per user and
// order is also a unique partial index in the migration.

const ORDER_COLUMNS = 'id, kind, title, location_note, target_date, status';
const ENTRY_COLUMNS = 'id, work_order_id, clocked_in_at, clocked_out_at';

function visibleWorkOrders<Columns extends string>(columns: Columns) {
  return db()
    .from('work_orders')
    // The inner join also excludes the order when its site is hidden.
    .select(`${columns}, sites_pa!inner(namesite)`)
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
  sites_pa: { namesite: string } | null;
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

/** The open orders any approved user may work on, with the caller's own running entry and minutes. */
export async function listOpenWorkOrders(caller: Caller): Promise<ClockedWorkOrder[]> {
  const { data, error } = await visibleWorkOrders(ORDER_COLUMNS)
    .eq('status', 'open')
    .order('id', { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as OrderRow[];
  if (!rows.length) return [];

  const entries = await fetchAll<EntryRow>((from, to) =>
    db()
      .from('work_order_time_entries')
      .select(ENTRY_COLUMNS)
      .eq('user_id', caller.userId)
      .in('work_order_id', rows.map((row) => row.id))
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
    };
  });
}

/**
 * Starts the caller's clock. The clock keeps the server time. A second press returns the running
 * entry instead of a second one, and so does a lost race on the unique index.
 */
export async function clockIn(caller: Caller, rawId: string, now = new Date()): Promise<WorkOrderClockEntry> {
  const orderId = parseId(rawId);
  const { data: order, error } = await visibleWorkOrders('id, status').eq('id', orderId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!order) throw new HttpError(404, 'Work order not found.');
  if ((order as { status: string }).status !== 'open') throw new HttpError(409, 'The work order is not open.');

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
