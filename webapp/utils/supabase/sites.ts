'use server';

import { createServerSupabase, createClient } from './server';
import { requireApprovedAdmin, requireApprovedCaller } from '../auth-checks';
import { refreshProtectedAreaLinks } from './siteLinks';
import { READ_DENIED } from './queryErrors';
import {
  normalizeBoundaryColor,
  toBoundaryFeatureCollection,
  type BoundaryFeatureCollection,
  type ProtectedAreaBoundaryRow,
} from '../../lib/map/boundaries';
import { processSitePhotoCleanup } from '@/lib/sites/photoCleanup';
import { SITE_PAGE_FIELDS } from '@/lib/sitePageFields';
import { validateSiteAbout, type SiteAbout } from '@/lib/sapaa/siteAbout';

export interface SiteSummary {
  id: number;
  namesite: string;
  county: string | null;
  ab_county: number | null;
  inspectdate: string | null;
  is_active: boolean;
  archived_at: string | null;
  protected_area_id?: number | null;
}

export interface ProtectedAreaChoice {
  id: number;
  name: string;
  fid: number;
  area_type: string;
}

export interface County {
  id: number;
  county: string;
}

// The untyped client types a many-to-one embed as an array; at runtime it is one object.
interface SiteRow {
  id: number;
  namesite: string;
  ab_county: number | null;
  is_active: boolean | null;
  archived_at: string | null;
  protected_area_id?: number | null;
  ab_counties: { county: string } | null;
  form_responses: Array<{ inspection_date: string | null; created_at: string | null; archived_at: string | null }> | null;
}

function getLatestInspectionDate(
  responses: Array<{
    inspection_date?: string | null;
    created_at?: string | null;
    archived_at?: string | null;
  }>
): string | null {
  // An archived report must not set the latest date shown for a site.
  const visibleResponses = responses.filter((response) => !response.archived_at);
  if (visibleResponses.length === 0) return null;

  const sortedResponses = [...visibleResponses].sort((a, b) => {
    const dateA = a.inspection_date ?? a.created_at ?? '';
    const dateB = b.inspection_date ?? b.created_at ?? '';
    return new Date(dateB).getTime() - new Date(dateA).getTime();
  });

  return sortedResponses[0]?.inspection_date ?? sortedResponses[0]?.created_at ?? null;
}

export async function getCurrentSiteId(siteName: string) {
  await requireApprovedCaller(READ_DENIED);
  const supabase = await createServerSupabase();

  const { data, error } = await supabase
    .from('sites_pa')
    .select('id')
    .eq('namesite', siteName)
    .is('archived_at', null)
    // A deactivated site takes no new reports, even when the URL is typed in.
    .or('is_active.eq.true,is_active.is.null')
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to get site ID');
  }
  return data?.id;
}

function sitesWithLatestReports() {
  const supabase = createServerSupabase();

  return supabase
    .from('sites_pa')
    .select(`
      id,
      namesite,
      ab_county,
      is_active,
      archived_at,
      ab_counties (
        county
      ),
      latest_dated:form_responses (
        inspection_date,
        created_at,
        archived_at
      ),
      latest_undated:form_responses (
        inspection_date,
        created_at,
        archived_at
      )
    `)
    .is('archived_at', null)
    // Only the newest report sets the date of a site. A report without an inspection date
    // uses its created_at, so fetch the newest report of each kind instead of every report.
    .is('latest_dated.archived_at', null)
    .not('latest_dated.inspection_date', 'is', null)
    .order('inspection_date', { referencedTable: 'latest_dated', ascending: false })
    .limit(1, { referencedTable: 'latest_dated' })
    .is('latest_undated.archived_at', null)
    .is('latest_undated.inspection_date', null)
    .order('created_at', { referencedTable: 'latest_undated', ascending: false })
    .limit(1, { referencedTable: 'latest_undated' });

}

export async function getSitesOnline(): Promise<SiteSummary[]> {
  await requireApprovedCaller(READ_DENIED);

  const { data, error } = await sitesWithLatestReports()
    .or('is_active.eq.true,is_active.is.null')
    .order('namesite', { ascending: true });

  if (error) throw new Error(error.message || 'Failed to fetch sites');

  return mapSitesWithLatestReports(data);
}

function mapSitesWithLatestReports(data: unknown) {
  type OnlineSiteRow = Omit<SiteRow, 'form_responses'> & {
    latest_dated: SiteRow['form_responses'];
    latest_undated: SiteRow['form_responses'];
  };
  return ((data ?? []) as OnlineSiteRow[]).map((site): SiteSummary => {
    const latestDate = getLatestInspectionDate([...(site.latest_dated ?? []), ...(site.latest_undated ?? [])]);

    return {
      id: site.id,
      namesite: site.namesite,
      county: site.ab_counties?.county ?? null,
      ab_county: site.ab_county ?? null,
      inspectdate: latestDate,
      is_active: site.is_active ?? true,
      archived_at: site.archived_at ?? null,
    };
  });
}

function countyFromEmbed(
  value: { county: string } | { county: string }[] | null
): string | null {
  if (value === null) return null;
  if (Array.isArray(value)) return value[0]?.county ?? null;
  return value.county ?? null;
}

interface ProtectedAreaLink {
  county: string | null;
  is_active: boolean | null;
  site_name: string | null;
  last_inspection_date: string | null;
}

interface SiteLinkResponseRow {
  inspection_date?: string | null;
  created_at?: string | null;
  archived_at?: string | null;
}

interface SiteLinkRow {
  protected_area_id: number | null;
  is_active: boolean | null;
  namesite: string | null;
  ab_counties: { county: string } | { county: string }[] | null;
  latest_dated: SiteLinkResponseRow[] | null;
  latest_undated: SiteLinkResponseRow[] | null;
}

// ab_counties has row level security and no select policy for signed-in users.
// The caller is already approved. This read returns only the link, the county, the status,
// the site name and the newest report of the linked site.
async function readProtectedAreaLinks(): Promise<Map<number, ProtectedAreaLink>> {
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from('sites_pa')
    .select(`
      protected_area_id,
      is_active,
      namesite,
      ab_counties (
        county
      ),
      latest_dated:form_responses (
        inspection_date,
        created_at,
        archived_at
      ),
      latest_undated:form_responses (
        inspection_date,
        created_at,
        archived_at
      )
    `)
    .not('protected_area_id', 'is', null)
    // An archived site is hidden from the app, so it must not give a map area a county or status.
    .is('archived_at', null)
    // The same newest-report rule as getSitesOnline, so the popup date matches the Site card.
    .is('latest_dated.archived_at', null)
    .not('latest_dated.inspection_date', 'is', null)
    .order('inspection_date', { referencedTable: 'latest_dated', ascending: false })
    .limit(1, { referencedTable: 'latest_dated' })
    .is('latest_undated.archived_at', null)
    .is('latest_undated.inspection_date', null)
    .order('created_at', { referencedTable: 'latest_undated', ascending: false })
    .limit(1, { referencedTable: 'latest_undated' });

  if (error) throw new Error(error.message || 'Failed to fetch site links');

  const links = new Map<number, ProtectedAreaLink>();
  for (const row of (data ?? []) as unknown as SiteLinkRow[]) {
    const areaId = row.protected_area_id;
    if (areaId === null || links.has(areaId)) continue;
    links.set(areaId, {
      county: countyFromEmbed(row.ab_counties),
      // A null is_active means active, the same as getSitesOnline and getAllSites.
      is_active: row.is_active ?? true,
      site_name: row.namesite ?? null,
      last_inspection_date: getLatestInspectionDate([
        ...(row.latest_dated ?? []),
        ...(row.latest_undated ?? []),
      ]),
    });
  }
  return links;
}

/**
 * Returns the boundaries the map draws, ready for MapLibre.
 *
 * The geometry column is jsonb that holds a GeoJSON MultiPolygon, so no conversion is
 * needed. The coordinates are rounded and the rings are simplified here, on the
 * server, to keep the payload small.
 */
export async function getProtectedAreaBoundaries(): Promise<BoundaryFeatureCollection> {
  const caller = await requireApprovedCaller();
  // The cookie client, not createServerSupabase. RLS grants select on protected_areas
  // to authenticated users, so the policy is the gate and the service-role key is not
  // needed for the geometry read.
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('protected_areas')
    .select(
      'id, name, fid, area_type, subtype, iucn, oc_no, acres, hectares, oc_date, date_est, oc_name, notes, geometry, boundary_color'
    );

  if (error) throw new Error(error.message || 'Failed to fetch protected area boundaries');

  const links = await readProtectedAreaLinks();
  const rows = ((data ?? []) as ProtectedAreaBoundaryRow[]).map((row) => {
    const link = links.get(row.id);
    return {
      ...row,
      county: link?.county ?? null,
      is_active: link ? link.is_active : null,
      site_name: link?.site_name ?? null,
      last_inspection_date: link?.last_inspection_date ?? null,
    };
  });

  const collection = toBoundaryFeatureCollection(rows);
  // The map shows the color control from this server-verified flag, not from the
  // client session. A steward always gets false, even if the browser holds a stale role.
  const can_edit_colors = caller.isAdmin;
  if (caller.isAdmin) return { ...collection, can_edit_colors };

  return {
    type: 'FeatureCollection',
    features: collection.features.filter((feature) => feature.properties.is_active !== false),
    can_edit_colors,
  };
}

export async function getAllSites(): Promise<SiteSummary[]> {
  await requireApprovedAdmin();
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('sites_pa')
    .select(`
      id,
      namesite,
      ab_county,
      is_active,
      archived_at,
      protected_area_id,
      ab_counties (
        county
      ),
      form_responses (
        inspection_date,
        created_at,
        archived_at
      )
    `)
    .is('archived_at', null)
    .order('namesite', { ascending: true });

  if (error) throw new Error(error.message || 'Failed to fetch sites');

  return ((data ?? []) as unknown as SiteRow[]).map((site) => {
    const responses = site.form_responses ?? [];
    const latestDate = getLatestInspectionDate(responses);

    return {
      id: site.id,
      namesite: site.namesite,
      county: site.ab_counties?.county ?? null,
      ab_county: site.ab_county ?? null,
      inspectdate: latestDate,
      is_active: site.is_active ?? true,
      archived_at: site.archived_at ?? null,
      protected_area_id: site.protected_area_id ?? null,
    };
  });
}

export async function getCounties(): Promise<County[]> {
  await requireApprovedAdmin();
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('ab_counties')
    .select('id, county')
    .order('county', { ascending: true });

  if (error) throw new Error(error.message || 'Failed to fetch counties');
  return data ?? [];
}

export async function getProtectedAreaChoices(): Promise<ProtectedAreaChoice[]> {
  await requireApprovedAdmin();
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('protected_areas')
    .select('id, name, fid, area_type')
    .order('name', { ascending: true });

  if (error) throw new Error(error.message || 'Failed to fetch protected areas');
  return data ?? [];
}

function siteWriteError(error: { code?: string; message?: string }, fallback: string): Error {
  if (error.code === '23505') {
    const message = error.message ?? '';
    if (message.includes('namesite')) return new Error('A site with this name already exists.');
    if (message.includes('protected_area')) return new Error('That protected area is already linked to a site.');
    // #553: a bulk import left the site ID counter behind, so a new name collided on the primary key.
    return new Error('The site could not be saved because of a database ID conflict. Ask a developer to resync the site ID counter.');
  }
  if (error.code === '23503') {
    if (/ab_county|ab_counties/i.test(error.message ?? '')) {
      return new Error('The selected county does not exist. Choose another county.');
    }
    return new Error('The selected protected area does not exist.');
  }
  return new Error(error.message || fallback);
}

function validateCountyId(countyId: number | null) {
  if (countyId !== null && (!Number.isSafeInteger(countyId) || countyId < 1)) {
    throw new Error('Choose a valid county.');
  }
}

function protectedAreaIdOrNull(value: number | null): number | null {
  if (value === null) return null;
  if (!Number.isInteger(value) || value < 1) {
    throw new Error('The protected area is not valid.');
  }
  return value;
}

export type SiteActionResult = { ok: true } | { ok: false; error: string };

// A production build of Next replaces the message of an error thrown by a server action
// with a generic one. These admin site actions return the message instead, so the admin
// still reads "A site with this name already exists." and similar errors.
async function siteActionResult(run: () => Promise<void>): Promise<SiteActionResult> {
  try {
    await run();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Failed to save the site.' };
  }
}

export async function updateSite(
  id: number,
  namesite: string,
  ab_county: number | null,
  protectedAreaId: number | null = null,
  details: { isActive?: boolean; aboutArea?: SiteAbout } = {},
): Promise<SiteActionResult> {
  return siteActionResult(() => updateSiteOrThrow(id, namesite, ab_county, protectedAreaId, details));
}

async function updateSiteOrThrow(
  id: number,
  namesite: string,
  ab_county: number | null,
  protectedAreaId: number | null,
  details: { isActive?: boolean; aboutArea?: SiteAbout },
): Promise<void> {
  await requireApprovedAdmin();
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('Choose a valid site.');
  validateCountyId(ab_county);
  // The same name rule as createSite: the name is the site's URL, so it cannot be blank.
  const name = namesite.trim();
  if (!name) throw new Error('Site name is required.');
  const protected_area_id = protectedAreaIdOrNull(protectedAreaId);
  const { isActive } = details;
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    throw new Error('The site status is not valid.');
  }
  const aboutArea = details.aboutArea === undefined ? undefined : validateSiteAbout(details.aboutArea);
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('sites_pa')
    .update({ namesite: name, ab_county, protected_area_id, is_active: isActive, about_area: aboutArea })
    .eq('id', id)
    .is('archived_at', null)
    .select('id')
    .maybeSingle();

  if (error) throw siteWriteError(error, 'Failed to update site');
  if (!data) throw new Error('This site is missing or archived.');

  // #181: a manual link or unlink changes the centre. shouldLink stays false so an
  // unlink is not undone by the strict name match. The helper logs a failed lookup;
  // the site write above already succeeded, so the action stays ok.
  await refreshProtectedAreaLinks(supabase, false);
}

export async function createSite(
  namesite: string,
  ab_county: number | null,
  protectedAreaId: number | null = null,
  aboutArea?: SiteAbout,
): Promise<SiteActionResult> {
  return siteActionResult(() => createSiteOrThrow(namesite, ab_county, protectedAreaId, aboutArea));
}

async function createSiteOrThrow(
  namesite: string,
  ab_county: number | null,
  protectedAreaId: number | null,
  aboutArea?: SiteAbout,
): Promise<void> {
  await requireApprovedAdmin();
  validateCountyId(ab_county);

  const name = namesite.trim();
  if (!name) throw new Error('Site name is required.');
  const protected_area_id = protectedAreaIdOrNull(protectedAreaId);
  const about_area = aboutArea === undefined ? undefined : validateSiteAbout(aboutArea);

  const supabase = createServerSupabase();
  const { error } = await supabase
    .from('sites_pa')
    .insert({ namesite: name, ab_county, is_active: true, protected_area_id, about_area });

  if (error) throw siteWriteError(error, 'Failed to create site');

  // #181: a new site whose exact name matches a KML area links here.
  await refreshProtectedAreaLinks(supabase);
}

// Boundary color writes run with the service role, so the admin check runs first.
export async function setSiteBoundaryColor(
  protectedAreaId: number,
  color: string
): Promise<SiteActionResult> {
  return siteActionResult(async () => {
    await requireApprovedAdmin('Only admins can change boundary colors.');
    if (!Number.isSafeInteger(protectedAreaId) || protectedAreaId <= 0) {
      throw new Error('The protected area is not valid.');
    }
    const normalized = normalizeBoundaryColor(color);
    if (normalized === null) throw new Error('The color is not valid.');

    const supabase = createServerSupabase();
    const { error, count } = await supabase
      .from('protected_areas')
      .update({ boundary_color: normalized }, { count: 'exact' })
      .eq('id', protectedAreaId);

    // A zero count means the id no longer exists, so the admin must not read a false success.
    if (error || count === 0) throw new Error('The color could not be saved.');
  });
}

// This writes every row of the type, so it also replaces individual colors of that type.
export async function setSiteTypeBoundaryColor(
  areaType: string,
  color: string
): Promise<SiteActionResult> {
  return siteActionResult(async () => {
    await requireApprovedAdmin('Only admins can change boundary colors.');
    const type = typeof areaType === 'string' ? areaType.trim() : '';
    if (type === '') throw new Error('A site type is required.');
    const normalized = normalizeBoundaryColor(color);
    if (normalized === null) throw new Error('The color is not valid.');

    const supabase = createServerSupabase();
    const { error, count } = await supabase
      .from('protected_areas')
      .update({ boundary_color: normalized }, { count: 'exact' })
      .eq('area_type', type);

    if (error || count === 0) throw new Error('The color could not be saved.');
  });
}

/**
 * Verifies the caller, validates the site ID, and requests the connected-record counts
 * that the Admin confirmation dialogs show before a site is archived or permanently deleted.
 */
export async function getSiteDeleteImpact(
  siteId: number
): Promise<SiteDeleteImpact> {
  // Authorization must run before creating the service-role client that bypasses RLS.
  await requireApprovedAdmin();

  // Server action arguments are untrusted even when the normal UI sends them.
  if (!Number.isSafeInteger(siteId) || siteId <= 0) {
    throw new Error('A valid site ID is required.');
  }

  // The database function returns all counts together so the dialog uses one snapshot.
  const supabase = createServerSupabase();
  const { data, error } = await supabase.rpc('get_site_delete_impact', {
    p_site_id: siteId,
  });

  // Keep the database message when available because it gives the most useful failure reason.
  if (error) {
    throw new Error(
      error.message || 'Failed to get site deletion details'
    );
  }

  // A successful RPC with no JSON result means the requested site was not found.
  if (!data) {
    throw new Error('Site not found.');
  }

  // The RPC returns the JSON shape defined by the SiteDeleteImpact interface.
  return data as SiteDeleteImpact;
}

/**
 * Verifies the caller, validates the site ID, and archives the site in one database
 * transaction. Archiving hides the site from the app; no report, answer, attachment,
 * homepage image, or steward assignment is deleted.
 */
export async function archiveSite(
  siteId: number
): Promise<SiteArchiveResult> {
  await requireApprovedAdmin();

  if (!Number.isSafeInteger(siteId) || siteId <= 0) {
    throw new Error('A valid site ID is required.');
  }

  const supabase = createServerSupabase();
  const { data, error } = await supabase.rpc('archive_site', {
    p_site_id: siteId,
  });

  if (error) {
    throw new Error(error.message || 'Failed to archive site');
  }

  if (!data) {
    throw new Error('The database did not return an archive result.');
  }

  return data as SiteArchiveResult;
}

/**
 * Verifies the caller, validates the site ID, and restores an archived site so it
 * is visible in the app again.
 */
export async function restoreSite(
  siteId: number
): Promise<SiteRestoreResult> {
  await requireApprovedAdmin();

  if (!Number.isSafeInteger(siteId) || siteId <= 0) {
    throw new Error('A valid site ID is required.');
  }

  const supabase = createServerSupabase();
  const { data, error } = await supabase.rpc('restore_site', {
    p_site_id: siteId,
  });

  if (error) {
    throw new Error(error.message || 'Failed to restore site');
  }

  if (!data) {
    throw new Error('The database did not return a restore result.');
  }

  return data as SiteRestoreResult;
}

/**
 * Verifies the caller, validates the site ID, and permanently deletes an archived
 * site. Its dependent records listed in the confirmation cascade with the site.
 * Reports, answers, attachments, and homepage images stay in the database.
 */
export async function permanentlyDeleteSite(
  siteId: number
): Promise<SiteDeleteImpact & { photoCleanupPending?: boolean }> {
  await requireApprovedAdmin();

  if (!Number.isSafeInteger(siteId) || siteId <= 0) {
    throw new Error('A valid site ID is required.');
  }

  const supabase = createServerSupabase();
  const { data, error } = await supabase.rpc('permanently_delete_site', {
    p_site_id: siteId,
  });

  if (error) {
    throw new Error(error.message || 'Failed to permanently delete site');
  }

  if (!data) {
    throw new Error('The database did not return a deletion result.');
  }

  let photoCleanupPending = false;
  try {
    const result = await processSitePhotoCleanup(supabase);
    photoCleanupPending = result.pending > 0;
  } catch (error) {
    // The delete has committed. Keep the job for retry without reporting a failed delete.
    console.error('[site-delete] Photo cleanup failed.', { siteId, error });
    photoCleanupPending = true;
  }
  return { ...data as SiteDeleteImpact, photoCleanupPending };
}

export async function retrySitePhotoCleanup() {
  await requireApprovedAdmin();
  return processSitePhotoCleanup(createServerSupabase());
}

/**
 * Returns the archived sites for the Admin archived sites page. Archived sites are
 * hidden from every other site list.
 */
export async function getArchivedSites(): Promise<SiteSummary[]> {
  await requireApprovedAdmin();
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('sites_pa')
    .select(`
      id,
      namesite,
      ab_county,
      is_active,
      archived_at,
      protected_area_id,
      ab_counties (
        county
      ),
      form_responses (
        inspection_date,
        created_at,
        archived_at
      )
    `)
    .not('archived_at', 'is', null)
    .order('archived_at', { ascending: false });

  if (error) throw new Error(error.message || 'Failed to fetch archived sites');

  return ((data ?? []) as unknown as SiteRow[]).map((site) => {
    const responses = site.form_responses ?? [];
    const latestDate = getLatestInspectionDate(responses);

    return {
      id: site.id,
      namesite: site.namesite,
      county: site.ab_counties?.county ?? null,
      ab_county: site.ab_county ?? null,
      inspectdate: latestDate,
      is_active: site.is_active ?? true,
      archived_at: site.archived_at ?? null,
      protected_area_id: site.protected_area_id ?? null,
    };
  });
}

// Containment on very short names (e.g. "Elk") would match many sites, so it needs a minimum length.
const MIN_CONTAINED_NAME_LENGTH = 4;

function isPossibleDuplicate(newName: string, existingName: string): boolean {
  if (newName === existingName) return true;
  const shorter = newName.length < existingName.length ? newName : existingName;
  const longer = shorter === newName ? existingName : newName;
  return shorter.length >= MIN_CONTAINED_NAME_LENGTH && longer.includes(shorter);
}

export async function findSitesWithName(namesite: string): Promise<string[]> {
  await requireApprovedAdmin();

  const name = namesite.trim().toLowerCase();
  if (!name) return [];

  const supabase = createServerSupabase();
  const { data, error } = await supabase.from('sites_pa').select('namesite');

  if (error) throw new Error(error.message || 'Failed to check for duplicate sites');
  return (data ?? [])
    .map((site) => site.namesite as string)
    .filter((existing) => isPossibleDuplicate(name, existing.toLowerCase()));
}

export interface SiteSuggestion {
  name: string;
  category: string;
}

export async function getSiteSuggestions(): Promise<SiteSuggestion[]> {
  await requireApprovedAdmin();
  const supabase = createServerSupabase();

  const [areas, sites] = await Promise.all([
    supabase.from('protected_areas').select('name, folder'),
    supabase.from('sites_pa').select('namesite'),
  ]);
  if (areas.error) throw new Error(areas.error.message || 'Failed to load the SAPAA map areas');
  if (sites.error) throw new Error(sites.error.message || 'Failed to load sites');

  const existingNames = new Set((sites.data ?? []).map((site) => (site.namesite as string).toLowerCase()));
  const suggestions = new Map<string, SiteSuggestion>();
  for (const area of areas.data ?? []) {
    const key = (area.name as string).toLowerCase();
    if (!existingNames.has(key) && !suggestions.has(key)) {
      suggestions.set(key, { name: area.name, category: area.folder });
    }
  }
  return [...suggestions.values()].sort((first, second) => first.name.localeCompare(second.name));
}

export async function toggleSiteActive(
  id: number,
  is_active: boolean
): Promise<void> {
  await requireApprovedAdmin();
  const supabase = createServerSupabase();

  const { error } = await supabase
    .from('sites_pa')
    .update({ is_active })
    .eq('id', id);

  if (error) throw new Error(error.message || 'Failed to update site status');
}

export async function getSiteByName(namesite: string): Promise<SiteSummary[]> {
  await requireApprovedCaller(READ_DENIED);

  const { data, error } = await sitesWithLatestReports().eq('namesite', namesite).limit(1);
  if (error) throw new Error(error.message || 'Failed to fetch site');

  return mapSitesWithLatestReports(data);
}

/**
 * Returns one site for an approved administrator, including inactive sites,
 * and calculates the date of its latest inspection.
 */
export async function getSiteByNameAdmin(
  namesite: string
): Promise<SiteSummary[]> {
  //Verify user before using client that bypasses RLS
  await requireApprovedAdmin();
  const supabase = createServerSupabase();

  //Do not filter by is_active since this is for admins to view
  const { data, error } = await supabase
    .from('sites_pa')
    .select(`
      id,
      namesite,
      ab_county,
      is_active,
      archived_at,
      ab_counties (
        county
      ),
      form_responses (
        inspection_date,
        created_at,
        archived_at
      )
    `)
    .eq('namesite', namesite)
    .limit(1);
  //Process termination if query fails
  if (error) {
    throw new Error(error.message || 'Failed to fetch site');
  }
  //Convert database row into the site summary used by the page
  return ((data ?? []) as unknown as SiteRow[]).map((site) => {
    const responses = site.form_responses ?? [];
    const latestDate = getLatestInspectionDate(responses);

    return {
      id: site.id,
      namesite: site.namesite,
      county: site.ab_counties?.county ?? null,
      ab_county: site.ab_county ?? null,
      inspectdate: latestDate,
      is_active: site.is_active ?? true,
      archived_at: site.archived_at ?? null,
    };
  });
}

export interface SitePageFieldValue {
  fieldKey: string;
  value: string | null;
  isVisible: boolean;
}

export async function getSitePageFields(siteId: number): Promise<SitePageFieldValue[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('site_page_fields')
    .select('field_key, value, is_visible')
    .eq('site_id', siteId);

  if (error) throw new Error(error.message || 'Failed to load site page fields');
  return (data ?? []).map((row) => ({
    fieldKey: row.field_key,
    value: row.value,
    isVisible: row.is_visible,
  }));
}

// Only http and https links are saved, so a link like "javascript:..." can never reach the page.
function cleanLink(value: string | null): string | null {
  const link = (value ?? '').trim();
  if (!link) return null;
  if (!/^https?:\/\/\S+$/i.test(link)) throw new Error('Links must start with http:// or https://');
  return link;
}

export async function updateSitePageFields(siteId: number, fields: SitePageFieldValue[]): Promise<SiteActionResult> {
  return siteActionResult(() => updateSitePageFieldsOrThrow(siteId, fields));
}

async function updateSitePageFieldsOrThrow(siteId: number, fields: SitePageFieldValue[]): Promise<void> {
  await requireApprovedAdmin();
  // Server action arguments are untrusted even when the normal UI sends them.
  if (!Number.isSafeInteger(siteId) || siteId <= 0) throw new Error('A valid site ID is required.');
  if (!Array.isArray(fields)) throw new Error('The site page fields are not valid.');
  const { data: { user } } = await (await createClient()).auth.getUser();

  const definitions = new Map(SITE_PAGE_FIELDS.map((definition) => [definition.key, definition]));
  const seenKeys = new Set<string>();
  const rows = fields.map((field) => {
    const definition = definitions.get(field.fieldKey);
    if (!definition) throw new Error(`Unknown site page field: ${field.fieldKey}`);
    // One upsert cannot change the same row twice, so a repeated key is refused here.
    if (seenKeys.has(field.fieldKey)) throw new Error(`Site page field listed twice: ${field.fieldKey}`);
    seenKeys.add(field.fieldKey);
    if (typeof field.isVisible !== 'boolean') throw new Error(`Visibility must be true or false: ${field.fieldKey}`);
    return {
      site_id: siteId,
      field_key: field.fieldKey,
      value: definition.kind === 'url' ? cleanLink(field.value) : null,
      is_visible: field.isVisible,
      updated_by: user?.id ?? null,
      updated_at: new Date().toISOString(),
    };
  });
  if (rows.length === 0) return;

  const { error } = await createServerSupabase()
    .from('site_page_fields')
    .upsert(rows, { onConflict: 'site_id,field_key' });
  if (error) throw new Error(error.message || 'Failed to save site page fields');
}

export interface SiteDeleteImpact {
  siteId: number;
  siteName: string;
  inspectionCount: number;
  answerCount: number;
  attachmentCount: number;
  homepageImageCount: number;
  siteStewardCount: number;
  gpxTrackCount: number;
  sitePageFieldCount: number;
  siteAssetCount: number;
  workOrderCount: number;
  siteConditionCount: number;
  workOrderTimeEntryCount: number;
  workOrderAssignmentCount: number;
  workPartyCount: number;
  workPartyRoleCount: number;
  workPartyRoleCertificateCount: number;
  workPartyRoleSignupCount: number;
  conditionPhotoCount: number;
}

export interface SiteArchiveResult {
  siteId: number;
  siteName: string;
  archivedAt: string;
}

export interface SiteRestoreResult {
  siteId: number;
  siteName: string;
}

export interface SiteLinks {
  sapaaWebsiteUrl: string | null;
  iNaturalistUrl: string | null;
}

export async function getSiteLinks(siteId: number): Promise<SiteLinks> {
  const fields = await getSitePageFields(siteId);
  const shownValue = (fieldKey: string) => {
    const field = fields.find((candidate) => candidate.fieldKey === fieldKey);
    // No saved row yet: show the default link, as every site did before admins could set one.
    if (!field) return SITE_PAGE_FIELDS.find((definition) => definition.key === fieldKey)?.defaultValue ?? null;
    return field.isVisible ? field.value : null;
  };
  return {
    sapaaWebsiteUrl: shownValue('sapaa_website'),
    iNaturalistUrl: shownValue('inaturalist'),
  };
}
