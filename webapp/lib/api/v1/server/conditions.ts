import { randomUUID } from 'node:crypto';
import { getPersonLabels } from '@/lib/personLabels';
import type { ConditionCategory, ConditionSeverity, ConditionStatus, PhotoUpload, SiteCondition } from '../types';
import { HttpError, type Caller } from './auth';
import { db } from './db';
import { findSite } from './sites';

// The private bucket 20261102000000_create_poc_sites_assets_conditions.sql creates.
const BUCKET = 'site-condition-photos';
const READ_SECONDS = 60 * 60;
export const PHOTO_FAILED = 'The photo did not save. Try again.';
export const DELETED_SITE_PHOTO = 'This photo belongs to a deleted site. Upload a new photo.';

export function photoWriteError(error: { code?: string; message: string }): Error {
  if (error.code === '23514' && error.message === DELETED_SITE_PHOTO) {
    return new HttpError(400, DELETED_SITE_PHOTO);
  }
  if (error.code === 'PT409') return new HttpError(409, error.message);
  return new Error(error.message);
}


export const CATEGORIES: readonly ConditionCategory[] = [
  'fallen_tree',
  'missing_sign',
  'damaged_asset',
  'flooding',
  'trail_erosion',
  'litter',
  'suspicious_activity',
  'other',
];
const SEVERITIES: readonly ConditionSeverity[] = ['low', 'medium', 'high'];
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};
export const KEY_TAIL = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|heic|heif)$/;

/** A site_conditions row with the site's name joined in: select(CONDITION_COLUMNS). */
export const CONDITION_COLUMNS = '*, sites_pa(namesite)';
export interface ConditionRow {
  id: number;
  site_id: number;
  asset_id: number | null;
  category: ConditionCategory;
  description: string;
  severity: ConditionSeverity | null;
  status: ConditionStatus;
  latitude: number;
  longitude: number;
  photo_path: string | null;
  resolved_photo_path?: string | null;
  reporter_name: string;
  reporter_user_id?: string | null;
  observed_at: string;
  inspection_order_id: number | null;
  work_order_id: number | null;
  sites_pa: { namesite: string } | null;
}

export function toSiteCondition(
  row: ConditionRow,
  signedPhotoUrl: string | null,
  resolvedPhotoUrl: string | null = null,
): SiteCondition {
  const name = row.sites_pa?.namesite ?? '';
  return {
    id: row.id,
    siteId: row.site_id,
    siteSlug: name,
    siteName: name,
    assetId: row.asset_id,
    category: row.category,
    description: row.description,
    severity: row.severity,
    status: row.status,
    latitude: row.latitude,
    longitude: row.longitude,
    photoUrl: signedPhotoUrl,
    resolvedPhotoUrl,
    reporterName: row.reporter_name,
    observedAt: row.observed_at,
    inspectionOrderId: row.inspection_order_id,
    workOrderId: row.work_order_id,
  };
}

/** One call for every photo. A path that cannot be signed (file missing) is left out of the map. */
export async function signPhotoUrls(paths: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  const urls = new Map<string, string>();
  if (!unique.length) return urls;
  const { data, error } = await db().storage.from(BUCKET).createSignedUrls(unique, READ_SECONDS);
  if (error) {
    console.error('[api/v1] could not sign condition photos', error);
    return urls;
  }
  for (const item of data ?? []) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  return urls;
}

export async function listSiteConditions(caller: Caller, slug: string): Promise<SiteCondition[]> {
  const site = await findSite(slug, caller.isAdmin);
  const { data, error } = await db()
    .from('site_conditions')
    .select(CONDITION_COLUMNS)
    .eq('site_id', site.id)
    .order('observed_at', { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as ConditionRow[];
  const urls = await signPhotoUrls([
    ...rows.map((r) => r.photo_path),
    ...rows.map((r) => r.resolved_photo_path ?? null),
  ]);
  const people = await getPersonLabels(rows.map((r) => r.reporter_user_id)); // 1.0.7 MA-connect
  return rows.map((r) => ({
    ...toSiteCondition(
      r,
      (r.photo_path && urls.get(r.photo_path)) || null,
      (r.resolved_photo_path && urls.get(r.resolved_photo_path)) || null,
    ),
    reportedBy: (r.reporter_user_id && people.get(r.reporter_user_id)?.label) || null,
  }));
}

/** Step 1 of a photo: a one-use signed upload URL for a new key in the caller's own folder. */
export async function createConditionPhotoUpload(caller: Caller, slug: string, body: unknown): Promise<PhotoUpload> {
  const input = asObject(body);
  const ext = typeof input.contentType === 'string' ? EXTENSIONS[input.contentType] : undefined;
  if (!ext) throw new HttpError(400, 'Choose a JPEG, PNG, WebP or HEIC photo.');
  await findSite(slug, caller.isAdmin);
  const { data, error } = await db().storage.from(BUCKET).createSignedUploadUrl(`${caller.userId}/${randomUUID()}.${ext}`);
  if (error || !data) {
    console.error('[api/v1] signed upload URL error', error);
    throw new Error('Could not prepare the upload.');
  }
  return { path: data.path, signedUrl: data.signedUrl };
}

function asObject(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Invalid report.');
  return body as Record<string, unknown>;
}

function text(value: unknown, max: number, label: string): string {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string' || value.length > max) throw new HttpError(400, `${label} must be text of at most ${max} characters.`);
  return value.trim();
}

function id(value: unknown, label: string): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) throw new HttpError(400, `${label} is not valid.`);
  return value;
}

/** True when `path` is a photo key in the caller's own folder. */
export function ownPhotoPath(caller: Caller, path: unknown): path is string {
  return typeof path === 'string' && path.startsWith(`${caller.userId}/`) && KEY_TAIL.test(path.slice(caller.userId.length + 1));
}

/**
 * #681: the client uploads before the server saves, so a refused save leaves its photo behind.
 * Removes the caller's photo unless a saved row uses it. Never throws: the refusal stays the error.
 */
export async function removeRefusedPhoto(caller: Caller, path: unknown): Promise<void> {
  if (!ownPhotoPath(caller, path)) return;
  try {
    const { data: referenced, error } = await db().rpc('is_site_delete_photo_referenced', { p_photo_path: path });
    // An unknown answer must never authorize storage deletion.
    if (error || referenced !== false) return;
    const { error: removeError } = await db().storage.from(BUCKET).remove([path]);
    if (removeError) console.error('[api/v1] could not remove a refused photo', removeError);
  } catch (error) {
    console.error('[api/v1] could not remove a refused photo', error);
  }
}

export async function createSiteCondition(caller: Caller, slug: string, body: unknown): Promise<SiteCondition> {
  try {
    return await saveSiteCondition(caller, slug, body);
  } catch (error) {
    await removeRefusedPhoto(caller, (body as { photoPath?: unknown } | null)?.photoPath);
    throw error;
  }
}

async function saveSiteCondition(caller: Caller, slug: string, body: unknown): Promise<SiteCondition> {
  const input = asObject(body);
  if (!CATEGORIES.includes(input.category as ConditionCategory)) throw new HttpError(400, 'Choose what the problem is.');
  const { latitude, longitude } = input;
  if (
    typeof latitude !== 'number' || typeof longitude !== 'number' ||
    !(latitude >= -90 && latitude <= 90) || !(longitude >= -180 && longitude <= 180)
  ) {
    throw new HttpError(400, 'Drop a pin on the map, or enter a latitude and longitude.');
  }
  const severity = input.severity ?? null;
  if (severity !== null && !SEVERITIES.includes(severity as ConditionSeverity)) {
    throw new HttpError(400, 'Severity must be low, medium or high.');
  }
  const description = text(input.description, 2000, 'The description');
  const reporterName = text(input.reporterName, 120, 'The name');
  const reporterPhone = text(input.reporterPhone, 40, 'The phone number');
  const assetId = id(input.assetId, 'The asset');
  const inspectionOrderId = id(input.inspectionOrderId, 'The inspection order');
  const photoPath = input.photoPath ?? null;
  if (photoPath !== null && !ownPhotoPath(caller, photoPath)) throw new HttpError(400, PHOTO_FAILED);

  const site = await findSite(slug, caller.isAdmin);
  const supabase = db();
  if (assetId !== null) {
    const { data, error } = await supabase.from('site_assets').select('id').eq('id', assetId).eq('site_id', site.id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new HttpError(400, 'That asset is not on this site.');
  }
  if (inspectionOrderId !== null) {
    const { data, error } = await supabase
      .from('work_orders')
      .select('id')
      .eq('id', inspectionOrderId)
      .eq('site_id', site.id)
      .eq('kind', 'standing')
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new HttpError(400, 'That inspection order is not on this site.');
  }
  // Signing also proves the file is in the bucket: a report that points at a missing photo is not saved.
  let signedPhotoUrl: string | null = null;
  if (photoPath !== null) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(photoPath, READ_SECONDS);
    if (error || !data) throw new HttpError(400, PHOTO_FAILED);
    signedPhotoUrl = data.signedUrl;
  }

  const { data, error } = await supabase
    .from('site_conditions')
    .insert({
      site_id: site.id,
      asset_id: assetId,
      category: input.category,
      description,
      severity,
      status: 'reported',
      latitude,
      longitude,
      photo_path: photoPath,
      reporter_user_id: caller.userId,
      reporter_name: reporterName,
      reporter_phone: reporterPhone,
      inspection_order_id: inspectionOrderId,
    })
    .select(CONDITION_COLUMNS)
    .single();
  if (error) throw photoWriteError(error);
  return toSiteCondition(data as unknown as ConditionRow, signedPhotoUrl);
}
