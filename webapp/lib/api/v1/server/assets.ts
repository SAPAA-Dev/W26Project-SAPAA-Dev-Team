import type { AssetKind, AssetOwnership, LockStatus, NewAssetInput, SiteAsset } from '../types';
import { HttpError, type Caller } from './auth';
import { db } from './db';
import { findSite } from './sites';

// The same lists as the check constraints in 20261102000000_create_poc_sites_assets_conditions.sql.
const KINDS: readonly AssetKind[] = ['gate', 'sign', 'shelter', 'outhouse', 'trail', 'building', 'other'];
const OWNERSHIPS: readonly AssetOwnership[] = ['owned', 'on_loan', 'on_site_not_owned'];
const LOCKS: readonly LockStatus[] = ['locked', 'unlocked', 'missing'];
const COLUMNS = 'id, parent_asset_id, kind, name, ownership, lock_status, latitude, longitude, notes, created_at';
const MAX_NAME = 200;
const MAX_NOTES = 2000;

interface AssetRow {
  id: number;
  parent_asset_id: number | null;
  kind: AssetKind;
  name: string;
  ownership: AssetOwnership;
  lock_status: LockStatus | null;
  latitude: number | null;
  longitude: number | null;
  notes: string;
  created_at: string;
}

const toAsset = (r: AssetRow): SiteAsset => ({
  id: r.id,
  parentId: r.parent_asset_id,
  kind: r.kind,
  name: r.name,
  ownership: r.ownership,
  lockStatus: r.lock_status,
  latitude: r.latitude,
  longitude: r.longitude,
  notes: r.notes,
  createdAt: r.created_at,
});

/** Every asset of a site, oldest first. Any approved account reads it: volunteers check what should be there. */
export async function listSiteAssets(caller: Caller, slug: string): Promise<SiteAsset[]> {
  const site = await findSite(slug, caller.isAdmin);
  const { data, error } = await db().from('site_assets').select(COLUMNS).eq('site_id', site.id).order('created_at');
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as AssetRow[]).map(toAsset);
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], message: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) throw new HttpError(400, message);
  return value as T;
}

function text(value: unknown, field: string, max: number): string {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new HttpError(400, `${field} must be text.`);
  if (value.length > max) throw new HttpError(400, `${field} can be up to ${max} characters.`);
  return value.trim();
}

function coordinate(value: unknown, field: string, limit: number): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > limit) {
    throw new HttpError(400, `${field} must be a number between -${limit} and ${limit}.`);
  }
  return value;
}

function parseAssetInput(body: unknown, partial = false): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Invalid asset.');
  const input = body as Partial<Record<keyof NewAssetInput, unknown>>;
  const fields: Record<string, unknown> = {};
  if (partial) {
    const allowed = ['kind', 'name', 'parentId', 'ownership', 'lockStatus', 'latitude', 'longitude', 'notes'];
    const fieldsToChange = Object.keys(input);
    if (!fieldsToChange.length) throw new HttpError(400, 'Send at least one field to change.');
    if (fieldsToChange.some((key) => !allowed.includes(key))) {
      throw new HttpError(400, 'Send only the asset fields to change.');
    }
  }

  if (!partial || input.kind !== undefined) fields.kind = oneOf(input.kind, KINDS, 'Choose an asset type.');
  if (!partial || input.name !== undefined) fields.name = text(input.name, 'Name', MAX_NAME);
  if (!partial || input.notes !== undefined) fields.notes = text(input.notes, 'Notes', MAX_NOTES);
  if (!partial || input.ownership !== undefined) {
    fields.ownership = input.ownership == null && !partial
      ? 'owned'
      : oneOf(input.ownership, OWNERSHIPS, 'Choose owned, on loan, or on site but not owned.');
  }
  if (!partial || input.lockStatus !== undefined) {
    fields.lock_status = input.lockStatus == null
      ? null
      : oneOf(input.lockStatus, LOCKS, 'Choose locked, unlocked, or missing.');
  }
  if (!partial || input.latitude !== undefined) fields.latitude = coordinate(input.latitude, 'Latitude', 90);
  if (!partial || input.longitude !== undefined) fields.longitude = coordinate(input.longitude, 'Longitude', 180);
  if ((!partial || ('latitude' in fields && 'longitude' in fields)) &&
      (fields.latitude === null) !== (fields.longitude === null)) {
    throw new HttpError(400, 'Give both latitude and longitude, or neither.');
  }
  if (!partial || input.parentId !== undefined) {
    const parentId = input.parentId ?? null;
    if (parentId !== null && (typeof parentId !== 'number' || !Number.isSafeInteger(parentId) || parentId < 1)) {
      throw new HttpError(400, 'Invalid parent asset.');
    }
    fields.parent_asset_id = parentId;
  }
  return fields;
}

export async function createSiteAsset(caller: Caller, slug: string, body: unknown): Promise<SiteAsset> {
  if (!caller.isAdmin) throw new HttpError(403, 'Only admins can record site assets.');
  const fields = parseAssetInput(body);
  const parentId = fields.parent_asset_id;

  const site = await findSite(slug, true);
  if (parentId !== null) {
    const { data, error } = await db().from('site_assets').select('id').eq('id', parentId).eq('site_id', site.id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new HttpError(400, 'The parent must be an asset of this site.');
  }

  const { data, error } = await db()
    .from('site_assets')
    .insert({
      site_id: site.id,
      ...fields,
      created_by: caller.userId,
    })
    .select(COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  return toAsset(data as unknown as AssetRow);
}

export async function updateSiteAsset(caller: Caller, slug: string, rawId: string, body: unknown): Promise<SiteAsset> {
  if (!caller.isAdmin) throw new HttpError(403, 'Only admins can edit site assets.');
  const assetId = /^\d+$/.test(rawId) ? Number(rawId) : NaN;
  if (!Number.isSafeInteger(assetId) || assetId < 1) throw new HttpError(400, 'The asset id is not valid.');
  const fields = parseAssetInput(body, true);
  const site = await findSite(slug, true);
  // The database checks the parent and merges supplied fields under one site lock. Separate
  // read and update requests could let two admins make each asset the parent of the other.
  const { data, error } = await db().rpc('update_site_asset', {
    asset_site_id: site.id,
    target_asset_id: assetId,
    asset_patch: fields,
  }).select(COLUMNS).single();
  if (error?.code === 'PT400') throw new HttpError(400, error.message);
  if (error?.code === 'PT404') throw new HttpError(404, 'Asset not found at this site.');
  if (error) throw new Error(error.message);
  return toAsset(data as unknown as AssetRow);
}
