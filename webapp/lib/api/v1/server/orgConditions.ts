import { canMoveCondition, isConditionStatus } from '@/lib/poc/conditionStatus';
import type { ConditionFilter, ConditionSeverity, SiteCondition } from '../types';
import { HttpError, requireAdmin, type Caller } from './auth';
import { db, fetchAll } from './db';
import { findSite } from './sites';
import { signPhotoUrls, toSiteCondition, type ConditionRow } from './conditions';

// US 10.0.3: an admin reviews the conditions volunteers reported.

const SEVERITIES: readonly ConditionSeverity[] = ['low', 'medium', 'high'];
const COLUMNS =
  'id, site_id, asset_id, category, description, severity, status, latitude, longitude, photo_path, resolved_photo_path, reporter_name, observed_at, inspection_order_id, work_order_id, sites_pa(namesite)';

export { requireAdmin } from './auth';

const isSeverity = (value: unknown): value is ConditionSeverity => SEVERITIES.includes(value as ConditionSeverity);

/** Filters come from ?site=<slug>&severity=&status=; each one is checked, an unknown value is a 400. */
function parseFilter(request: Request): ConditionFilter {
  const params = new URL(request.url).searchParams;
  const severity = params.get('severity');
  const status = params.get('status');
  if (severity && !isSeverity(severity)) throw new HttpError(400, 'The severity must be low, medium or high.');
  if (status && !isConditionStatus(status)) throw new HttpError(400, 'The status is not one of the condition statuses.');
  return {
    site: params.get('site') || undefined,
    severity: (severity as ConditionSeverity) || undefined,
    status: status || undefined,
  } as ConditionFilter;
}

export async function listConditions(caller: Caller, request: Request): Promise<SiteCondition[]> {
  requireAdmin(caller);
  const filter = parseFilter(request);
  const site = filter.site ? await findSite(filter.site) : null;

  const rows = await fetchAll<ConditionRow>((from, to) => {
    let query = db().from('site_conditions').select(COLUMNS);
    if (site) query = query.eq('site_id', site.id);
    if (filter.severity) query = query.eq('severity', filter.severity);
    if (filter.status) query = query.eq('status', filter.status);
    return query.order('observed_at', { ascending: false }).order('id', { ascending: false }).range(from, to);
  });
  const photos = await signPhotoUrls([
    ...rows.map((row) => row.photo_path),
    ...rows.map((row) => row.resolved_photo_path ?? null),
  ]);
  return rows.map((row) => toSiteCondition(
    row,
    (row.photo_path && photos.get(row.photo_path)) || null,
    (row.resolved_photo_path && photos.get(row.resolved_photo_path)) || null,
  ));
}

/** Sets severity and/or status. The status only moves forward; a backwards move is refused and nothing changes. */
export async function reviewCondition(caller: Caller, id: string, body: unknown): Promise<SiteCondition> {
  requireAdmin(caller);
  const conditionId = /^\d+$/.test(id) ? Number(id) : NaN;
  if (!Number.isSafeInteger(conditionId) || conditionId < 1) throw new HttpError(400, 'The condition id is not valid.');
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new HttpError(400, 'The body must be an object.');
  const { severity, status } = body as Record<string, unknown>;
  if (severity === undefined && status === undefined) throw new HttpError(400, 'Send a severity or a status.');
  if (severity !== undefined && severity !== null && !isSeverity(severity)) {
    throw new HttpError(400, 'The severity must be low, medium, high or null.');
  }
  if (status !== undefined && !isConditionStatus(status)) {
    throw new HttpError(400, 'The status is not one of the condition statuses.');
  }
  if (status === 'in_work_order') {
    throw new HttpError(400, 'Link this condition to a work order to set its status to In work order.');
  }

  const { data: current, error } = await db().from('site_conditions').select('status').eq('id', conditionId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!current) throw new HttpError(404, 'Condition not found.');
  const from = current.status as SiteCondition['status'];
  if (status !== undefined && !canMoveCondition(from, status)) {
    throw new HttpError(409, `A ${from} condition cannot move back to ${status}.`);
  }

  const patch: Record<string, unknown> = { reviewed_by: caller.userId, reviewed_at: new Date().toISOString() };
  if (severity !== undefined) patch.severity = severity;
  if (status !== undefined) patch.status = status;
  // Matching on the status read above keeps a second admin's concurrent move from being undone.
  const { data: updated, error: updateError } = await db()
    .from('site_conditions')
    .update(patch)
    .eq('id', conditionId)
    .eq('status', from)
    .select(COLUMNS)
    .maybeSingle();
  if (updateError) throw new Error(updateError.message);
  if (!updated) throw new HttpError(409, 'The condition changed while you were reviewing it. Reload and try again.');

  const row = updated as unknown as ConditionRow;
  const photos = await signPhotoUrls([row.photo_path, row.resolved_photo_path ?? null]);
  return toSiteCondition(
    row,
    (row.photo_path && photos.get(row.photo_path)) || null,
    (row.resolved_photo_path && photos.get(row.resolved_photo_path)) || null,
  );
}
