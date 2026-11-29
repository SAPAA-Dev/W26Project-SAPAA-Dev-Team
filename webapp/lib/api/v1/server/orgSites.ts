import { BoundaryFileError, validateMultiPolygon } from '@/lib/poc/boundaryFile';
import { ORGANIZATION_BOUNDARY_FOLDER } from '@/lib/map/boundaries';
import { MAX_SITE_NAME_LENGTH } from '@/lib/sites/name';
import { siteWriteError } from '@/utils/supabase/queryErrors';
import type { NewOrgSiteInput, Organization, OrgSite } from '../types';
import { HttpError, type Caller } from './auth';
import { db, fetchAll } from './db';
import { findSite } from './sites';

const ADMIN_ONLY = 'Only organization admins can do this.';

function requireAdmin(caller: Caller) {
  if (!caller.isAdmin) throw new HttpError(403, ADMIN_ONLY);
}

const object = (body: unknown, what: string) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, `Invalid ${what}.`);
  return body as Record<string, unknown>;
};

export async function listOrganizations(caller: Caller): Promise<Organization[]> {
  requireAdmin(caller);
  return fetchAll<Organization>((from, to) =>
    db().from('organizations').select('id, name').order('name').range(from, to),
  );
}

interface SiteRow {
  id: number;
  namesite: string;
  organization_id: number;
  protected_area_id: number | null;
}
const toOrgSite = (row: SiteRow): OrgSite => ({
  id: row.id,
  slug: row.namesite,
  name: row.namesite,
  organizationId: row.organization_id,
  hasBoundary: row.protected_area_id !== null,
});

/** The sites of one organization (or of every organization), newest last by name. Government sites have none. */
export async function listOrgSites(caller: Caller, request: Request): Promise<OrgSite[]> {
  requireAdmin(caller);
  const raw = new URL(request.url).searchParams.get('organization');
  if (raw !== null && !/^\d{1,15}$/.test(raw)) throw new HttpError(400, 'organization must be a number.');
  const rows = await fetchAll<SiteRow>((from, to) => {
    let query = db()
      .from('sites_pa')
      .select('id, namesite, organization_id, protected_area_id')
      .not('organization_id', 'is', null)
      .is('archived_at', null);
    if (raw !== null) query = query.eq('organization_id', Number(raw));
    return query.order('namesite').order('id').range(from, to);
  });
  return rows.map(toOrgSite);
}

/** US 8.0.2: a site added by hand. It has no protected area, so no government ID. */
export async function createOrgSite(caller: Caller, body: unknown): Promise<OrgSite> {
  requireAdmin(caller);
  const input = object(body, 'site') as Partial<Record<keyof NewOrgSiteInput, unknown>>;
  if (typeof input.name !== 'string' || !input.name.trim()) throw new HttpError(400, 'The name field is required.');
  const name = input.name.trim();
  if (name.length > MAX_SITE_NAME_LENGTH) throw new HttpError(400, `The name field must be at most ${MAX_SITE_NAME_LENGTH} characters.`);
  if (typeof input.organizationId !== 'number' || !Number.isInteger(input.organizationId) || input.organizationId < 1) {
    throw new HttpError(400, 'The organizationId field must be an organization id.');
  }

  const { data: org, error: orgError } = await db().from('organizations').select('id').eq('id', input.organizationId).maybeSingle();
  if (orgError) throw new Error(orgError.message);
  if (!org) throw new HttpError(400, 'That organization does not exist.');

  const { data, error } = await db()
    .from('sites_pa')
    .insert({ namesite: name, is_active: true, organization_id: input.organizationId, ab_county: null, protected_area_id: null })
    .select('id, namesite, organization_id, protected_area_id')
    .single();
  if (error) {
    if (error.code === '23505') {
      throw new HttpError(409, siteWriteError(error, 'Failed to create site').message);
    }
    throw new Error(error.message);
  }
  return toOrgSite(data as SiteRow);
}

/**
 * US 8.0.3: saves the polygon as the site's protected area. The row is written first and the site is
 * pointed at it last, so a failure anywhere leaves the old boundary in place.
 */
export async function saveSiteBoundary(caller: Caller, slug: string, body: unknown): Promise<{ protectedAreaId: number }> {
  requireAdmin(caller);
  const input = object(body, 'boundary');
  let geometry;
  try {
    geometry = validateMultiPolygon(input.geometry);
  } catch (e) {
    if (e instanceof BoundaryFileError) throw new HttpError(400, e.message);
    throw e;
  }
  const site = await findSite(slug, true);
  // A government site keeps the boundary from the provincial data; only a site an organization added takes an upload.
  const { data: owner, error: ownerError } = await db()
    .from('sites_pa')
    .select('organization_id')
    .eq('id', site.id)
    .maybeSingle();
  if (ownerError) throw new Error(ownerError.message);
  if (owner?.organization_id == null) {
    throw new HttpError(400, 'Only a site that an organization added can take an uploaded boundary.');
  }

  const { data, error } = await db()
    .from('protected_areas')
    .upsert(
      { folder: ORGANIZATION_BOUNDARY_FOLDER, fid: site.id, name: site.namesite, area_type: 'Organization site', geometry, updated_at: new Date().toISOString() },
      { onConflict: 'folder,fid' }
    )
    .select('id')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'The boundary was not saved.');

  const { error: linkError } = await db().from('sites_pa').update({ protected_area_id: data.id }).eq('id', site.id);
  if (linkError) throw new Error(linkError.message);
  return { protectedAreaId: data.id };
}
