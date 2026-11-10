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

/** Adds an asset to a site. Admins only. */
export async function createSiteAsset(caller: Caller, slug: string, body: unknown): Promise<SiteAsset> {
  if (!caller.isAdmin) throw new HttpError(403, 'Only admins can record site assets.');
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Invalid asset.');
  const input = body as Partial<Record<keyof NewAssetInput, unknown>>;

  const kind = oneOf(input.kind, KINDS, 'Choose an asset type.');
  const ownership =
    input.ownership === undefined || input.ownership === null
      ? 'owned'
      : oneOf(input.ownership, OWNERSHIPS, 'Choose owned, on loan, or on site but not owned.');
  const lockStatus =
    input.lockStatus === undefined || input.lockStatus === null
      ? null
      : oneOf(input.lockStatus, LOCKS, 'Choose locked, unlocked, or missing.');
  const name = text(input.name, 'Name', MAX_NAME);
  const notes = text(input.notes, 'Notes', MAX_NOTES);
  const latitude = coordinate(input.latitude, 'Latitude', 90);
  const longitude = coordinate(input.longitude, 'Longitude', 180);
  if ((latitude === null) !== (longitude === null)) throw new HttpError(400, 'Give both latitude and longitude, or neither.');

  const parentId = input.parentId ?? null;
  if (parentId !== null && (typeof parentId !== 'number' || !Number.isSafeInteger(parentId))) {
    throw new HttpError(400, 'Invalid parent asset.');
  }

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
      parent_asset_id: parentId,
      kind,
      name,
      ownership,
      lock_status: lockStatus,
      latitude,
      longitude,
      notes,
      created_by: caller.userId,
    })
    .select(COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  return toAsset(data as unknown as AssetRow);
}
