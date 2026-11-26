'use server';

import { createServerSupabase, createClient } from './server';
import {
  mapTrackCache,
  MAP_TRACK_CACHE_LIMIT,
  parseGpxTrackFile,
  thinMapTrack,
  type GpxTrackForMap,
  type GpxTrackPoint,
} from '../../lib/map/gpxTrack';

// The bucket that 20261020000000_create_gpx_tracks.sql creates.
const GPX_TRACKS_BUCKET = 'gpx-tracks';

const GPX_READ_DENIED = 'Only approved stewards and admins can view GPX tracks.';

// The gpx_tracks RLS policies allow only approved stewards and admins, and
// these reads run with the service role, which bypasses RLS. requireApprovedCaller
// checks only the approval flag, so the role is checked separately here.
async function requireApprovedTrackReader(): Promise<{ isAdmin: boolean; userId: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  const user = data.user;
  const role = user?.app_metadata?.role;
  if (
    error !== null
    || !user
    || user.app_metadata?.authenticated !== true
    || (role !== 'steward' && role !== 'admin')
  ) {
    throw new Error(GPX_READ_DENIED);
  }
  return { isAdmin: role === 'admin', userId: user.id };
}

// A site id comes from the browser, so the shared visit action applies the same
// visibility rule as the API: not archived, and active unless the caller is an admin.
async function requireVisibleSite(siteId: number, isAdmin: boolean): Promise<void> {
  let query = createServerSupabase()
    .from('sites_pa')
    .select('id')
    .eq('id', siteId)
    .is('archived_at', null);
  if (!isAdmin) query = query.or('is_active.eq.true,is_active.is.null');
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Site not found');
}

// Archived reports are admin-only (20261010000000_form_responses_select_policy.sql).
// The service role bypasses that policy, so the visit details are dropped here.
function showVisit<T extends { archived_at: string | null }>(
  visit: T | null | undefined,
  isAdmin: boolean
): visit is T {
  return visit !== null && visit !== undefined && (isAdmin || visit.archived_at === null);
}

export interface GpxTrackVisit {
  id: number;
  inspectionNo: string | null;
  inspectionDate: string | null;
  createdAt: string;
}

export interface GpxTrackSummary {
  id: number;
  originalFileName: string;
  trackPointCount: number;
  createdAt: string;
  visit: GpxTrackVisit | null;
}

interface GpxTrackRow {
  id: number;
  original_file_name: string;
  track_point_count: number;
  created_at: string;
  form_responses: {
    id: number;
    inspection_no: string | null;
    inspection_date: string | null;
    created_at: string;
    archived_at: string | null;
  } | null;
}

export async function getGpxTracksBySite(siteId: number): Promise<GpxTrackSummary[]> {
  const caller = await requireApprovedTrackReader();
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('gpx_tracks')
    .select(`
      id, original_file_name, track_point_count, created_at,
      form_responses (id, inspection_no, inspection_date, created_at, archived_at)
    `)
    .eq('site_id', siteId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message || 'Failed to load the GPX tracks of a site');
  return ((data ?? []) as unknown as GpxTrackRow[]).map((row) => {
    const visit = row.form_responses;
    return {
      id: row.id,
      originalFileName: row.original_file_name,
      trackPointCount: row.track_point_count,
      createdAt: row.created_at,
      visit: showVisit(visit, caller.isAdmin) ? {
        id: visit.id,
        inspectionNo: visit.inspection_no,
        inspectionDate: visit.inspection_date,
        createdAt: visit.created_at,
      } : null,
    };
  });
}

// The visits a steward may tie a track to: current, active inspection reports
// of the site. #334.
export async function getSiteVisits(siteId: number): Promise<GpxTrackVisit[]> {
  const caller = await requireApprovedTrackReader();
  await requireVisibleSite(siteId, caller.isAdmin);
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('form_responses')
    .select('id, inspection_no, inspection_date, created_at')
    .eq('site_id', siteId)
    .eq('is_active', true)
    .is('archived_at', null)
    .order('inspection_date', { ascending: false, nullsFirst: false });

  if (error) throw new Error(error.message || 'Failed to load the visits of a site');
  return (data ?? []).map((row) => ({
    id: row.id,
    inspectionNo: row.inspection_no,
    inspectionDate: row.inspection_date,
    createdAt: row.created_at,
  }));
}

export async function getGpxTrackPoints(trackId: number): Promise<GpxTrackPoint[]> {
  await requireApprovedTrackReader();
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('gpx_tracks')
    .select('id, storage_path')
    .eq('id', trackId)
    .single();

  if (error !== null || data === null) {
    throw new Error('The GPX track could not be found.');
  }

  const { data: file, error: downloadError } = await supabase.storage
    .from(GPX_TRACKS_BUCKET)
    .download(data.storage_path);

  if (downloadError !== null || file === null) {
    throw new Error('The stored GPX file could not be read.');
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    return parseGpxTrackFile(bytes);
  } catch (parseError) {
    console.error('Failed to parse a stored GPX track', parseError);
    throw new Error('The stored GPX file is not a valid track.');
  }
}

// A GPX file can be 50 MB, so only a few are downloaded and parsed at the same time.
const MAP_TRACK_READ_CONCURRENCY = 4;

async function mapWithConcurrency<Item, Result>(
  items: Item[],
  limit: number,
  read: (item: Item) => Promise<Result>
): Promise<Result[]> {
  const results: Result[] = new Array(items.length);
  let nextIndex = 0;
  const worker = async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await read(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// One unreadable file must not hide the other tracks, so it is skipped, not thrown.
export async function getGpxTracksForMap(): Promise<GpxTrackForMap[]> {
  await requireApprovedTrackReader();
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('gpx_tracks')
    .select('id, original_file_name, storage_path')
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message || 'Failed to load the GPX tracks');

  const loaded = await mapWithConcurrency(
    data ?? [],
    MAP_TRACK_READ_CONCURRENCY,
    async (row): Promise<GpxTrackForMap | null> => {
      try {
        const cached = mapTrackCache.get(row.storage_path);
        if (cached !== undefined) {
          return { id: row.id, originalFileName: row.original_file_name, points: cached };
        }
        const { data: file, error: downloadError } = await supabase.storage
          .from(GPX_TRACKS_BUCKET)
          .download(row.storage_path);
        if (downloadError !== null || file === null) {
          throw new Error('The stored GPX file could not be read.');
        }
        const points = thinMapTrack(parseGpxTrackFile(new Uint8Array(await file.arrayBuffer())));
        if (mapTrackCache.size >= MAP_TRACK_CACHE_LIMIT) {
          mapTrackCache.delete(mapTrackCache.keys().next().value as string);
        }
        mapTrackCache.set(row.storage_path, points);
        return { id: row.id, originalFileName: row.original_file_name, points };
      } catch (readError) {
        console.error('Failed to read a stored GPX track', readError);
        return null;
      }
    }
  );

  return loaded.filter((track): track is GpxTrackForMap => track !== null);
}
