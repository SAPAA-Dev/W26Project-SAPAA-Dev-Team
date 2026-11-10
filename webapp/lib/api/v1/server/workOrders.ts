import type { NewWorkOrderInput, WorkOrder, WorkOrderInspectionVisit, WorkOrderKind } from '../types';
import { edmontonToday } from '@/lib/dates';
import { HttpError, type Caller } from './auth';
import { db, fetchAll } from './db';
import { requireAdmin } from './orgConditions';
import { findSite } from './sites';

// US 10.0.4: an admin creates a work order for one repair and may link reported conditions to it.
// US 10.0.1: a standing inspection order lists the conditions volunteers logged as visits.

const KINDS: readonly WorkOrderKind[] = ['repair', 'standing', 'education'];
const MAX_SKILLS = 20;
const MAX_SKILL_LENGTH = 50;
const MAX_CONDITIONS = 50;
const MAX_TEXT = 500;
const COLUMNS =
  'id, site_id, asset_id, kind, title, location_note, target_date, estimated_hours, skills_needed, status, created_at, sites_pa(namesite)';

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
  created_at: string;
  sites_pa: { namesite: string } | null;
}

interface VisitRow {
  id: number;
  inspection_order_id: number;
  observed_at: string;
  category: WorkOrderInspectionVisit['category'];
}

function toOrder(
  row: Row,
  conditionIds: number[],
  inspectionVisits: WorkOrderInspectionVisit[] = [],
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
    conditionIds,
    inspectionVisits,
    createdAt: row.created_at,
  };
}

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

export async function listWorkOrders(caller: Caller, request: Request): Promise<WorkOrder[]> {
  requireAdmin(caller);
  const slug = new URL(request.url).searchParams.get('site');
  const site = slug ? await findSite(slug) : null;

  // ponytail: one PostgREST page (1000 rows) for the orders and their linked conditions; add a
  // cursor if an organization ever outgrows it. The inspection visits use fetchAll below.
  let query = db().from('work_orders').select(COLUMNS);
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
  return rows.map((row) => toOrder(row, byOrder.get(row.id) ?? [], visitsByOrder.get(row.id) ?? []));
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
      if (linkError) throw new Error(linkError.message);
      throw new HttpError(409, 'A condition was linked to another order meanwhile. Nothing was saved.');
    }
  }
  return toOrder(order, conditionIds);
}
