import type {
  NewWorkOrderInput,
  ReportWorkOrderDoneInput,
  UpdateWorkOrderInput,
  WorkOrder,
  WorkOrderAssignment,
  WorkOrderAudience,
  WorkOrderInspectionVisit,
  WorkOrderKind,
} from '../types';
import { edmontonToday } from '@/lib/dates';
import { getPersonLabels } from '@/lib/personLabels';
import { HttpError, type Caller } from './auth';
import { KEY_TAIL, PHOTO_FAILED, photoWriteError, signPhotoUrls } from './conditions';
import { db, fetchAll } from './db';
import { requireAdmin } from './orgConditions';
import { findSite } from './sites';

// US 10.0.4: an admin creates a work order for one repair and may link reported conditions to it.
// US 10.0.1: a standing inspection order lists the conditions volunteers logged as visits.

const KINDS: readonly WorkOrderKind[] = ['repair', 'standing', 'education'];
const AUDIENCES: readonly WorkOrderAudience[] = ['everyone', 'assigned'];
const MAX_SKILLS = 20;
const MAX_SKILL_LENGTH = 50;
const MAX_CONDITIONS = 50;
const MAX_TEXT = 500;
const MAX_NOTE = 2000;
const COLUMNS =
  'id, site_id, asset_id, kind, title, location_note, target_date, estimated_hours, skills_needed, status, audience, created_at, sites_pa(namesite)';
const ASSIGNMENT_COLUMNS =
  'id, work_order_id, person_id, assigned_by, status, completed_condition_ids, report_note, photo_path, reported_at, confirmed_at, people!inner(member_no, display_name)';

interface Row {
  id: number;
  site_id: number;
  asset_id: number | null;
  kind: WorkOrderKind;
  title: string;
  location_note: string;
  target_date: string | null;
  estimated_hours: number | string | null;
  skills_needed: string[];
  status: WorkOrder['status'];
  audience?: WorkOrderAudience;
  created_at: string;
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

interface VisitRow {
  id: number;
  inspection_order_id: number;
  observed_at: string;
  category: WorkOrderInspectionVisit['category'];
}

interface ReportRow {
  id: number;
  status: WorkOrderAssignment['status'];
  completed_condition_ids: number[] | null;
  photo_path: string | null;
  reported_at: string | null;
}

function toOrder(
  row: Row,
  conditionIds: number[],
  inspectionVisits: WorkOrderInspectionVisit[] = [],
  assignments: WorkOrderAssignment[] = [],
): WorkOrder {
  const slug = row.sites_pa?.namesite ?? '';
  return {
    id: row.id,
    siteId: row.site_id,
    siteSlug: slug,
    siteName: slug,
    assetId: row.asset_id,
    kind: row.kind,
    title: row.title,
    locationNote: row.location_note,
    targetDate: row.target_date,
    estimatedHours: row.estimated_hours === null ? null : Number(row.estimated_hours),
    skillsNeeded: row.skills_needed ?? [],
    status: row.status,
    audience: row.audience ?? 'everyone',
    conditionIds,
    assignments,
    inspectionVisits,
    createdAt: row.created_at,
  };
}

async function readAssignments(orderIds: number[]): Promise<Map<number, WorkOrderAssignment[]>> {
  const byOrder = new Map<number, WorkOrderAssignment[]>();
  if (!orderIds.length) return byOrder;
  const { data, error } = await db()
    .from('work_order_assignments')
    .select(ASSIGNMENT_COLUMNS)
    .in('work_order_id', orderIds)
    .order('assigned_at');
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as AssignmentRow[];
  const photos = await signPhotoUrls(rows.map((row) => row.photo_path));
  for (const row of rows) {
    byOrder.set(row.work_order_id, [
      ...(byOrder.get(row.work_order_id) ?? []),
      {
        id: row.id,
        personId: row.person_id,
        memberNo: row.people?.member_no ?? '',
        displayName: row.people?.display_name ?? 'Unknown person',
        assignedBy: row.assigned_by,
        status: row.status,
        completedConditionIds: row.completed_condition_ids ?? [],
        reportNote: row.report_note,
        photoUrl: row.photo_path ? photos.get(row.photo_path) ?? null : null,
        reportedAt: row.reported_at,
        confirmedAt: row.confirmed_at,
      },
    ]);
  }
  return byOrder;
}

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

export async function listWorkOrders(caller: Caller, request: Request): Promise<WorkOrder[]> {
  requireAdmin(caller);
  const slug = new URL(request.url).searchParams.get('site');
  const site = slug ? await findSite(slug) : null;

  // ponytail: one PostgREST page (1000 rows) for the orders and their linked conditions; add a
  // cursor if an organization ever outgrows it. The inspection visits use fetchAll below.
  let query = db().from('work_orders').select(COLUMNS).is('deleted_at', null);
  if (site) query = query.eq('site_id', site.id);
  const { data, error } = await query.order('id', { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as Row[];
  if (!rows.length) return [];

  const linked = await db()
    .from('site_conditions')
    .select('id, work_order_id')
    .in('work_order_id', rows.map((row) => row.id))
    .order('id');
  if (linked.error) throw new Error(linked.error.message);
  const byOrder = new Map<number, number[]>();
  for (const c of (linked.data ?? []) as { id: number; work_order_id: number }[]) {
    byOrder.set(c.work_order_id, [...(byOrder.get(c.work_order_id) ?? []), c.id]);
  }
  const assignmentsByOrder = await readAssignments(rows.map((row) => row.id));

  // US 10.0.1: the conditions that volunteers logged as visits on each standing order.
  const standingIds = rows.filter((row) => row.kind === 'standing').map((row) => row.id);
  const visitsByOrder = new Map<number, WorkOrderInspectionVisit[]>();
  if (standingIds.length) {
    const visits = await fetchAll<VisitRow>((from, to) =>
      db()
        .from('site_conditions')
        .select('id, inspection_order_id, observed_at, category')
        .in('inspection_order_id', standingIds)
        .order('observed_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to),
    );
    for (const visit of visits) {
      visitsByOrder.set(visit.inspection_order_id, [
        ...(visitsByOrder.get(visit.inspection_order_id) ?? []),
        { id: visit.id, observedAt: visit.observed_at, category: visit.category },
      ]);
    }
  }
  return rows.map((row) =>
    toOrder(row, byOrder.get(row.id) ?? [], visitsByOrder.get(row.id) ?? [], assignmentsByOrder.get(row.id) ?? []),
  );
}

const text = (value: unknown, name: string, required = false): string => {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw new HttpError(400, `The ${name} must be text.`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new HttpError(400, `The ${name} is required.`);
  if (trimmed.length > MAX_TEXT) throw new HttpError(400, `The ${name} is longer than ${MAX_TEXT} characters.`);
  return trimmed;
};

export async function createWorkOrder(caller: Caller, body: unknown): Promise<WorkOrder> {
  requireAdmin(caller);
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new HttpError(400, 'The body must be an object.');
  const input = body as Partial<Record<keyof NewWorkOrderInput, unknown>>;

  if (typeof input.siteSlug !== 'string' || !input.siteSlug) throw new HttpError(400, 'Choose a site.');
  const site = await findSite(input.siteSlug);
  const title = text(input.title, 'what to do', true);
  const locationNote = text(input.locationNote, 'location');

  const kind = input.kind ?? 'repair';
  if (!KINDS.includes(kind as WorkOrderKind)) throw new HttpError(400, 'The kind must be repair, standing or education.');

  // US 10.0.1: a standing inspection order has no end date and no repair fields. Refusing them
  // keeps an end date and linked conditions from being saved where the card cannot show them.
  if (kind === 'standing') {
    const hasRepairField =
      (input.targetDate !== undefined && input.targetDate !== null && input.targetDate !== '') ||
      (input.estimatedHours !== undefined && input.estimatedHours !== null) ||
      (Array.isArray(input.skillsNeeded) && input.skillsNeeded.length > 0) ||
      (input.assetId !== undefined && input.assetId !== null) ||
      (Array.isArray(input.conditionIds) && input.conditionIds.length > 0);
    if (hasRepairField) {
      throw new HttpError(400, 'A standing inspection order has no target date, asset, hours, skills or linked conditions.');
    }
  }

  let targetDate: string | null = null;
  if (input.targetDate !== undefined && input.targetDate !== null && input.targetDate !== '') {
    if (typeof input.targetDate !== 'string' || !isDate(input.targetDate)) {
      throw new HttpError(400, 'The target date must be a date like 2026-11-20.');
    }
    targetDate = input.targetDate;
  }
  if (kind === 'repair' && !targetDate) throw new HttpError(400, 'A repair order needs a target date.');
  if (targetDate && targetDate < edmontonToday()) throw new HttpError(400, 'The target date is in the past.');

  let estimatedHours: number | null = null;
  if (input.estimatedHours !== undefined && input.estimatedHours !== null) {
    const hours = input.estimatedHours;
    if (typeof hours !== 'number' || !Number.isFinite(hours) || hours < 0 || hours > 9999) {
      throw new HttpError(400, 'The estimated hours must be a number from 0 to 9999.');
    }
    estimatedHours = hours;
  }

  const skills = input.skillsNeeded ?? [];
  if (!Array.isArray(skills) || skills.length > MAX_SKILLS) {
    throw new HttpError(400, `The skills needed must be a list of at most ${MAX_SKILLS}.`);
  }
  const skillsNeeded = skills.map((skill) => {
    const clean = typeof skill === 'string' ? skill.trim() : '';
    if (!clean || clean.length > MAX_SKILL_LENGTH) {
      throw new HttpError(400, `Each skill must be 1 to ${MAX_SKILL_LENGTH} characters.`);
    }
    return clean;
  });

  let assetId: number | null = null;
  if (input.assetId !== undefined && input.assetId !== null) {
    if (typeof input.assetId !== 'number' || !Number.isSafeInteger(input.assetId)) throw new HttpError(400, 'The asset id is not valid.');
    const { data, error } = await db().from('site_assets').select('id').eq('id', input.assetId).eq('site_id', site.id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new HttpError(400, 'That asset does not belong to the site.');
    assetId = input.assetId;
  }

  const rawIds = input.conditionIds ?? [];
  if (!Array.isArray(rawIds) || rawIds.length > MAX_CONDITIONS || rawIds.some((id) => !Number.isSafeInteger(id) || id < 1)) {
    throw new HttpError(400, `The conditions must be a list of at most ${MAX_CONDITIONS} ids.`);
  }
  const conditionIds = [...new Set(rawIds as number[])];
  const before = new Map<number, string>();
  if (conditionIds.length) {
    const { data, error } = await db().from('site_conditions').select('id, site_id, status, work_order_id').in('id', conditionIds);
    if (error) throw new Error(error.message);
    const found = (data ?? []) as { id: number; site_id: number; status: string; work_order_id: number | null }[];
    // US 10.0.5: one crew, one trip, so every condition must be at this site and still open.
    const missing = conditionIds.find((id) => !found.some((c) => c.id === id));
    if (missing !== undefined) throw new HttpError(400, `Condition #${missing} was not found.`);
    const elsewhere = found.find((c) => c.site_id !== site.id);
    if (elsewhere) {
      throw new HttpError(400, `Condition #${elsewhere.id} is at another site. One work order covers one site, so make one order per site.`);
    }
    const resolved = found.find((c) => c.status === 'resolved');
    if (resolved) throw new HttpError(400, `Condition #${resolved.id} is already resolved.`);
    const linked = found.find((c) => c.work_order_id !== null);
    if (linked) throw new HttpError(400, `Condition #${linked.id} is already in work order #${linked.work_order_id}.`);
    for (const c of found) before.set(c.id, c.status);
  }

  const { data: created, error } = await db()
    .from('work_orders')
    .insert({
      site_id: site.id,
      asset_id: assetId,
      kind,
      title,
      location_note: locationNote,
      target_date: targetDate,
      estimated_hours: estimatedHours,
      skills_needed: skillsNeeded,
      created_by: caller.userId,
    })
    .select(COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  const order = created as unknown as Row;

  if (conditionIds.length) {
    const { data: updated, error: linkError } = await db()
      .from('site_conditions')
      .update({ work_order_id: order.id, status: 'in_work_order' })
      .in('id', conditionIds)
      .is('work_order_id', null)
      .select('id');
    const done = (updated ?? []) as { id: number }[];
    if (linkError || done.length !== conditionIds.length) {
      // No half-done state: drop the order (the link on any condition clears itself) and give back the statuses.
      await db().from('work_orders').delete().eq('id', order.id);
      for (const { id } of done) await db().from('site_conditions').update({ status: before.get(id) }).eq('id', id);
      if (linkError) throw photoWriteError(linkError);
      throw new HttpError(409, 'A condition was linked to another order meanwhile. Nothing was saved.');
    }
  }
  return toOrder(order, conditionIds);
}

/** Edits an open order. The site, order type and linked tasks do not change after creation. */
export async function updateWorkOrder(caller: Caller, rawId: string, body: unknown) {
  requireAdmin(caller);
  const orderId = parseOrderId(rawId);
  const order = await findOrder(orderId);
  if (order.status !== 'open') throw new HttpError(409, 'Reopen the work order before you edit it.');
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new HttpError(400, 'The body must be an object.');
  const input = body as Partial<Record<keyof UpdateWorkOrderInput, unknown>>;

  const { data: current, error } = await db()
    .from('work_orders')
    .select('id, site_id, kind, target_date')
    .eq('id', orderId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!current) throw new HttpError(404, 'Work order not found.');
  const row = current as { id: number; site_id: number; kind: WorkOrderKind; target_date: string | null };

  const title = text(input.title, 'what to do', true);
  const locationNote = text(input.locationNote, 'location');

  if (row.kind === 'standing') {
    const hasRepairField =
      (input.targetDate !== undefined && input.targetDate !== null && input.targetDate !== '') ||
      (input.estimatedHours !== undefined && input.estimatedHours !== null) ||
      (Array.isArray(input.skillsNeeded) && input.skillsNeeded.length > 0) ||
      (input.assetId !== undefined && input.assetId !== null);
    if (hasRepairField) {
      throw new HttpError(400, 'A standing inspection order has no target date, asset, hours or skills.');
    }
  }

  let targetDate: string | null = null;
  if (row.kind !== 'standing') {
    if (typeof input.targetDate !== 'string' || !isDate(input.targetDate)) {
      throw new HttpError(400, 'The target date must be a date like 2026-11-20.');
    }
    targetDate = input.targetDate;
    // An overdue open order can keep its date while an admin edits another field.
    if (targetDate < edmontonToday() && targetDate !== row.target_date) {
      throw new HttpError(400, 'The target date is in the past.');
    }
  }

  let estimatedHours: number | null = null;
  if (row.kind !== 'standing' && input.estimatedHours !== undefined && input.estimatedHours !== null) {
    const hours = input.estimatedHours;
    if (typeof hours !== 'number' || !Number.isFinite(hours) || hours < 0 || hours > 9999) {
      throw new HttpError(400, 'The estimated hours must be a number from 0 to 9999.');
    }
    estimatedHours = hours;
  }

  const skills = row.kind === 'standing' ? [] : (input.skillsNeeded ?? []);
  if (!Array.isArray(skills) || skills.length > MAX_SKILLS) {
    throw new HttpError(400, `The skills needed must be a list of at most ${MAX_SKILLS}.`);
  }
  const skillsNeeded = skills.map((skill) => {
    const clean = typeof skill === 'string' ? skill.trim() : '';
    if (!clean || clean.length > MAX_SKILL_LENGTH) {
      throw new HttpError(400, `Each skill must be 1 to ${MAX_SKILL_LENGTH} characters.`);
    }
    return clean;
  });

  let assetId: number | null = null;
  if (row.kind !== 'standing' && input.assetId !== undefined && input.assetId !== null) {
    if (typeof input.assetId !== 'number' || !Number.isSafeInteger(input.assetId)) {
      throw new HttpError(400, 'The asset id is not valid.');
    }
    const { data, error: assetError } = await db()
      .from('site_assets')
      .select('id')
      .eq('id', input.assetId)
      .eq('site_id', row.site_id)
      .maybeSingle();
    if (assetError) throw new Error(assetError.message);
    if (!data) throw new HttpError(400, 'That asset does not belong to the site.');
    assetId = input.assetId;
  }

  const { data: updated, error: updateError } = await db()
    .from('work_orders')
    .update({
      title,
      location_note: locationNote,
      target_date: targetDate,
      estimated_hours: estimatedHours,
      skills_needed: skillsNeeded,
      asset_id: assetId,
    })
    .eq('id', orderId)
    .eq('status', 'open')
    .select('id')
    .maybeSingle();
  if (updateError) throw new Error(updateError.message);
  if (!updated) throw new HttpError(409, 'The work order changed while you edited it. Reload and try again.');
  return { id: orderId, updated: true as const };
}

const ORDER_CLOSED = 'The work order is not open.';

function parseOrderId(raw: string): number {
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'The work order id is not valid.');
  return id;
}

function positiveId(value: unknown, message: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) throw new HttpError(400, message);
  return value;
}

/** The person that the signed-in login belongs to (US 1.0.7). Null when the login has no person. */
export async function personIdOf(userId: string): Promise<number | null> {
  const { data, error } = await db()
    .from('person_logins')
    .select('person_id')
    .eq('auth_user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as { person_id: number } | null)?.person_id ?? null;
}

async function findOrder(orderId: number) {
  const { data, error } = await db()
    .from('work_orders')
    .select('id, status, audience, deleted_at')
    .eq('id', orderId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || (data as { deleted_at?: string | null }).deleted_at) {
    throw new HttpError(404, 'Work order not found.');
  }
  return data as { id: number; status: string; audience: WorkOrderAudience };
}

/** The volunteer lookup: an order on an archived or inactive site is hidden, as in the clock list. */
async function findVisibleOrder(orderId: number) {
  const { data, error } = await db()
    .from('work_orders')
    .select('id, status, audience, sites_pa!inner(is_active, archived_at)')
    .eq('id', orderId)
    .is('deleted_at', null)
    .is('sites_pa.archived_at', null)
    .or('is_active.eq.true,is_active.is.null', { referencedTable: 'sites_pa' })
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new HttpError(404, 'Work order not found.');
  return data as { id: number; status: string; audience: WorkOrderAudience };
}

export async function listAssignments(caller: Caller, rawId: string): Promise<WorkOrderAssignment[]> {
  requireAdmin(caller);
  const orderId = parseOrderId(rawId);
  return (await readAssignments([orderId])).get(orderId) ?? [];
}

export async function assignPerson(caller: Caller, rawId: string, body: unknown): Promise<WorkOrderAssignment[]> {
  requireAdmin(caller);
  const orderId = parseOrderId(rawId);
  const input = typeof body === 'object' && body !== null && !Array.isArray(body)
    ? body as Record<string, unknown>
    : {};
  const personId = positiveId(input.personId, 'Choose a person.');
  const order = await findOrder(orderId);
  if (order.status !== 'open') throw new HttpError(409, ORDER_CLOSED);

  const { data: person, error: personError } = await db()
    .from('people')
    .select('id, merged_into')
    .eq('id', personId)
    .maybeSingle();
  if (personError) throw new Error(personError.message);
  if (!person || (person as { merged_into: number | null }).merged_into !== null) {
    throw new HttpError(404, 'Person not found.');
  }

  const { error } = await db()
    .from('work_order_assignments')
    .insert({ work_order_id: orderId, person_id: personId, assigned_by: caller.userId });
  // A second add of the same person changes nothing.
  if (error && (error as { code?: string }).code !== '23505') throw new Error(error.message);
  return (await readAssignments([orderId])).get(orderId) ?? [];
}

export async function removeAssignment(caller: Caller, rawId: string, rawPersonId: string): Promise<WorkOrderAssignment[]> {
  requireAdmin(caller);
  const orderId = parseOrderId(rawId);
  const personId = positiveId(Number(rawPersonId), 'Choose a person.');
  const order = await findOrder(orderId);
  if (order.status !== 'open') throw new HttpError(409, ORDER_CLOSED);
  const { error } = await db()
    .from('work_order_assignments')
    .delete()
    .eq('work_order_id', orderId)
    .eq('person_id', personId);
  if (error) throw new Error(error.message);
  return (await readAssignments([orderId])).get(orderId) ?? [];
}

export async function setWorkOrderAudience(caller: Caller, rawId: string, body: unknown): Promise<{ audience: WorkOrderAudience }> {
  requireAdmin(caller);
  const orderId = parseOrderId(rawId);
  const input = typeof body === 'object' && body !== null && !Array.isArray(body)
    ? body as Record<string, unknown>
    : {};
  const audience = input.audience;
  if (!AUDIENCES.includes(audience as WorkOrderAudience)) throw new HttpError(400, 'Choose everyone or assigned.');
  await findOrder(orderId);
  const { error } = await db().from('work_orders').update({ audience }).eq('id', orderId);
  if (error) throw new Error(error.message);
  return { audience: audience as WorkOrderAudience };
}

/**
 * An admin confirms the work and closes the order. Linked conditions become resolved with the
 * after photo. The close needs a complete report, every linked task and a stored photo, and it
 * is refused while a volunteer is still clocked in (US 11.0.4 AT2 and AT3).
 */
export async function closeWorkOrder(caller: Caller, rawId: string) {
  requireAdmin(caller);
  const orderId = parseOrderId(rawId);
  const order = await findOrder(orderId);
  if (order.status === 'closed') throw new HttpError(409, 'The work order is already closed.');
  if (order.status !== 'open') throw new HttpError(409, ORDER_CLOSED);

  const { data: openEntries, error: entryError } = await db()
    .from('work_order_time_entries')
    .select('user_id')
    .eq('work_order_id', orderId)
    .is('clocked_out_at', null);
  if (entryError) throw new Error(entryError.message);
  if (openEntries?.length) {
    const labels = await getPersonLabels((openEntries as { user_id: string }[]).map((entry) => entry.user_id));
    const names = [...new Set([...labels.values()].map((label) => label.label))];
    throw new HttpError(409, names.length
      ? `Still clocked in: ${names.join(', ')}. Clock out first.`
      : 'A volunteer is still clocked in. Clock out first.');
  }

  const { data: reportRows, error: reportError } = await db()
    .from('work_order_assignments')
    .select('id, status, completed_condition_ids, photo_path, reported_at')
    .eq('work_order_id', orderId)
    .order('reported_at', { ascending: false })
    .order('id', { ascending: false });
  if (reportError) throw new Error(reportError.message);
  const reports = ((reportRows ?? []) as unknown as ReportRow[]).filter((row) => row.status === 'reported_done');
  if (!reports.length) {
    throw new HttpError(409, 'A person must report the work done with an after photo before you close the order.');
  }

  const completed = new Set(reports.flatMap((row) => row.completed_condition_ids ?? []));
  const { data: linked, error: linkedError } = await db()
    .from('site_conditions')
    .select('id')
    .eq('work_order_id', orderId);
  if (linkedError) throw new Error(linkedError.message);
  const missing = ((linked ?? []) as { id: number }[]).filter((condition) => !completed.has(condition.id));
  if (missing.length) {
    throw new HttpError(409, `Check every linked task before you close the order. Not done: ${missing.map((condition) => `#${condition.id}`).join(', ')}.`);
  }

  const photoPaths = [...new Set(reports.flatMap((row) => (row.photo_path ? [row.photo_path] : [])))];
  if (!photoPaths.length) {
    throw new HttpError(409, 'A completion report with an after photo is needed before you close the order.');
  }
  const photos = await signPhotoUrls(photoPaths);
  if (photoPaths.some((path) => !photos.has(path))) {
    throw new HttpError(409, 'The after photo is missing. Ask the person to report the work again.');
  }

  // The database function locks the order and writes the order, conditions and assignments in
  // one transaction. A clock-in takes the same lock, so the two requests cannot both pass.
  const { error: closeError } = await db().rpc('close_work_order', {
    close_order_id: orderId,
    actor_id: caller.userId,
  });
  if (closeError) {
    if (closeError.code === 'PT400') throw new HttpError(400, closeError.message);
    if (closeError.code === 'PT404') throw new HttpError(404, closeError.message);
    if (closeError.code === 'PT409') throw new HttpError(409, closeError.message);
    throw new Error(closeError.message);
  }

  return { id: orderId, status: 'closed' as const };
}

/** An admin reopens a closed order. Conditions stay resolved; the assigned people report again. */
export async function reopenWorkOrder(caller: Caller, rawId: string) {
  requireAdmin(caller);
  const orderId = parseOrderId(rawId);
  const order = await findOrder(orderId);
  if (order.status !== 'closed') throw new HttpError(409, 'The work order is not closed.');

  // Reset the people first. If the order update then fails, the order stays closed and the
  // people are assigned again, which is safe. The reverse order would leave an open order with
  // confirmed people who cannot clock in or report.
  const { error: assignmentError } = await db()
    .from('work_order_assignments')
    .update({ status: 'assigned', confirmed_at: null, confirmed_by: null })
    .eq('work_order_id', orderId)
    .eq('status', 'confirmed');
  if (assignmentError) throw new Error(assignmentError.message);

  const { data: reopened, error } = await db()
    .from('work_orders')
    .update({ status: 'open', closed_at: null })
    .eq('id', orderId)
    .eq('status', 'closed')
    .select('id, status')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!reopened) throw new HttpError(409, 'The work order changed while you reopened it. Reload and try again.');

  return { id: orderId, status: 'open' as const };
}

/**
 * An approved person picks up an order that is open to everyone. A second pick by the same
 * person returns the existing row, and several people can pick the same order.
 */
export async function pickWorkOrder(caller: Caller, rawId: string) {
  const orderId = parseOrderId(rawId);
  const order = await findVisibleOrder(orderId);
  if (order.status !== 'open') throw new HttpError(409, ORDER_CLOSED);

  const personId = await personIdOf(caller.userId);
  if (personId === null) throw new HttpError(403, 'Your account is not linked to a person. Ask an admin.');

  const { data: existing, error: existingError } = await db()
    .from('work_order_assignments')
    .select('id, status')
    .eq('work_order_id', orderId)
    .eq('person_id', personId)
    .maybeSingle();
  if (existingError) throw new Error(existingError.message);
  if (existing) return { id: (existing as { id: number }).id, status: (existing as { status: string }).status, alreadyPicked: true };

  if (order.audience === 'assigned') {
    throw new HttpError(403, 'This work order is only for the people an admin assigned.');
  }

  const { data: picked, error } = await db()
    .from('work_order_assignments')
    .insert({ work_order_id: orderId, person_id: personId, assigned_by: null })
    .select('id, status')
    .single();
  if (error) {
    // Another pick from the same person won the unique index.
    if ((error as { code?: string }).code === '23505') {
      const { data: raced } = await db()
        .from('work_order_assignments')
        .select('id, status')
        .eq('work_order_id', orderId)
        .eq('person_id', personId)
        .maybeSingle();
      if (raced) return { id: (raced as { id: number }).id, status: (raced as { status: string }).status, alreadyPicked: true };
    }
    throw new Error(error.message);
  }
  return { id: (picked as { id: number }).id, status: (picked as { status: string }).status, alreadyPicked: false };
}

/**
 * Removes a closed order from the lists for good. The row stays, so its recorded volunteer hours
 * and history stay in the reports. Linked conditions are unlinked and go back to reviewed in the
 * same transaction.
 */
export async function deleteWorkOrder(caller: Caller, rawId: string) {
  requireAdmin(caller);
  const orderId = parseOrderId(rawId);
  const order = await findOrder(orderId);
  if (order.status !== 'closed') throw new HttpError(409, 'Close the work order before you delete it.');

  const { error } = await db().rpc('delete_work_order', {
    delete_order_id: orderId,
    actor_id: caller.userId,
  });
  if (error) {
    if (error.code === 'PT400') throw new HttpError(400, error.message);
    if (error.code === 'PT404') throw new HttpError(404, error.message);
    if (error.code === 'PT409') throw new HttpError(409, error.message);
    throw new Error(error.message);
  }
  return { id: orderId, deleted: true as const };
}

/** The assigned person reports the work done. Only an admin can close the order after this. */
export async function reportWorkOrderDone(caller: Caller, rawId: string, body: unknown) {
  const orderId = parseOrderId(rawId);
  const order = await findVisibleOrder(orderId);
  if (order.status !== 'open') throw new HttpError(409, ORDER_CLOSED);

  const personId = await personIdOf(caller.userId);
  if (personId === null) throw new HttpError(403, 'Your account is not linked to a person. Ask an admin.');

  const { data: assignment, error: assignmentError } = await db()
    .from('work_order_assignments')
    .select('id, status')
    .eq('work_order_id', orderId)
    .eq('person_id', personId)
    .maybeSingle();
  if (assignmentError) throw new Error(assignmentError.message);
  if (!assignment) throw new HttpError(403, 'You are not assigned to this work order.');
  if ((assignment as { status: string }).status === 'confirmed') {
    throw new HttpError(409, 'The admin already confirmed this work order.');
  }

  const input = typeof body === 'object' && body !== null && !Array.isArray(body)
    ? body as ReportWorkOrderDoneInput
    : {};
  const completed = Array.isArray(input.completedConditionIds)
    ? [...new Set(input.completedConditionIds.filter((id): id is number => Number.isSafeInteger(id) && id > 0))]
    : [];
  if (completed.length) {
    const { data: linked, error: linkedError } = await db()
      .from('site_conditions')
      .select('id')
      .eq('work_order_id', orderId)
      .in('id', completed);
    if (linkedError) throw new Error(linkedError.message);
    if ((linked?.length ?? 0) !== completed.length) {
      throw new HttpError(400, 'A task is not part of this work order.');
    }
  }
  const note = typeof input.note === 'string' ? input.note.trim() : '';
  if (note.length > MAX_NOTE) throw new HttpError(400, `The note is longer than ${MAX_NOTE} characters.`);
  const photoPath = input.photoPath ?? null;
  if (photoPath === null) throw new HttpError(400, 'Add an after photo before you report the work done.');
  if (typeof photoPath !== 'string' || !photoPath.startsWith(`${caller.userId}/`) || !KEY_TAIL.test(photoPath.slice(caller.userId.length + 1))) {
    throw new HttpError(400, PHOTO_FAILED);
  }
  // Signing also proves the file is in the bucket: a report that points at a missing photo is not saved.
  const photos = await signPhotoUrls([photoPath]);
  if (!photos.has(photoPath)) throw new HttpError(400, PHOTO_FAILED);

  // A close can land after the read above. Matching on the open statuses keeps a late report
  // from overwriting a confirmed row, which would block the person after a reopen.
  const { data: reported, error: updateError } = await db()
    .from('work_order_assignments')
    .update({
      status: 'reported_done',
      completed_condition_ids: completed,
      report_note: note || null,
      photo_path: photoPath,
      reported_at: new Date().toISOString(),
    })
    .eq('id', (assignment as { id: number }).id)
    .in('status', ['assigned', 'reported_done'])
    .select('id')
    .maybeSingle();
  if (updateError) throw photoWriteError(updateError);
  if (!reported) throw new HttpError(409, 'The work order changed while you reported it. Reload and try again.');

  return { id: (assignment as { id: number }).id, status: 'reported_done' as const };
}
