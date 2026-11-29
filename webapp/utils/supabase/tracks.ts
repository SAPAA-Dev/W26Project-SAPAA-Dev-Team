'use server';

import { createServerSupabase } from './server';
import { fetchAll } from '@/lib/api/v1/server/db';
import { approvedGpxCaller, findVisibleGpxSite, selectCurrentGpxVisits, visibleGpxVisit, type GpxVisitRow } from '@/lib/gpxAccess';
import {
  mapLinePoints,
  parseGpxTrackFile,
  toMapLine,
  type GpxMapLine,
  type GpxTrackForMap,
  type GpxTrackPoint,
} from '../../lib/map/gpxTrack';

// The bucket that 20261020000000_create_gpx_tracks.sql creates.
const GPX_TRACKS_BUCKET = 'gpx-tracks';

const GPX_READ_DENIED = 'Only approved stewards and admins can view GPX tracks.';

// The gpx_tracks RLS policies allow only approved stewards and admins, and
// these reads run with the service role, which bypasses RLS. requireApprovedCaller
// checks only the approval flag, so the role is checked separately here.
async function requireApprovedTrackReader() {
  const caller = await approvedGpxCaller();
  if (!caller) throw new Error(GPX_READ_DENIED);
  return caller;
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
  form_responses: GpxVisitRow | null;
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
  return ((data ?? []) as unknown as GpxTrackRow[]).map((row) => ({
    id: row.id,
    originalFileName: row.original_file_name,
    trackPointCount: row.track_point_count,
    createdAt: row.created_at,
    visit: visibleGpxVisit(row.form_responses, caller.isAdmin),
  }));
}

// The visits a steward may tie a track to: current, active inspection reports
// of the site. #334.
export async function getSiteVisits(siteId: number): Promise<GpxTrackVisit[]> {
  const caller = await requireApprovedTrackReader();
  const supabase = createServerSupabase();
  const { data: site, error } = await findVisibleGpxSite(supabase, siteId, caller.isAdmin);
  if (error) throw new Error(error.message);
  if (!site) throw new Error('Site not found');

  // #631: read every page, so a site with more than 1,000 reports still offers its oldest visits.
  const data = await fetchAll<Omit<GpxVisitRow, 'archived_at'>>((from, to) =>
    selectCurrentGpxVisits(supabase, siteId, 'id, inspection_no, inspection_date, created_at')
      .order('inspection_date', { ascending: false, nullsFirst: false })
      .order('id', { ascending: false })
      .range(from, to),
  );
  return data.map((row) => ({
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

// A GPX file can be 50 MB, so only a few tracks without a stored line are downloaded and parsed at the same time.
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

interface MapTrackRow {
  id: number;
  original_file_name: string;
  storage_path: string;
  map_line: GpxMapLine | null;
}

// #636: a track saved before gpx_tracks.map_line existed is read from its file once, and its line
// is stored, so later map loads read only the row.
async function backfillMapLine(supabase: ReturnType<typeof createServerSupabase>, row: MapTrackRow): Promise<GpxMapLine> {
  const { data: file, error: downloadError } = await supabase.storage
    .from(GPX_TRACKS_BUCKET)
    .download(row.storage_path);
  if (downloadError !== null || file === null) {
    throw new Error('The stored GPX file could not be read.');
  }
  const line = toMapLine(parseGpxTrackFile(new Uint8Array(await file.arrayBuffer())));
  const { error: saveError } = await supabase
    .from('gpx_tracks')
    .update({ map_line: line })
    .eq('id', row.id)
    .is('map_line', null);
  // The line is still drawn now; the next load tries to store it again.
  if (saveError) console.error('Failed to store the map line of a GPX track', saveError);
  return line;
}

// One unreadable file must not hide the other tracks, so it is skipped, not thrown.
export async function getGpxTracksForMap(): Promise<GpxTrackForMap[]> {
  await requireApprovedTrackReader();
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('gpx_tracks')
    .select('id, original_file_name, storage_path, map_line')
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message || 'Failed to load the GPX tracks');

  const loaded = await mapWithConcurrency(
    (data ?? []) as MapTrackRow[],
    MAP_TRACK_READ_CONCURRENCY,
    async (row): Promise<GpxTrackForMap | null> => {
      try {
        const line = row.map_line ?? await backfillMapLine(supabase, row);
        return { id: row.id, originalFileName: row.original_file_name, points: mapLinePoints(line) };
      } catch (readError) {
        console.error('Failed to read a stored GPX track', readError);
        return null;
      }
    }
  );

  return loaded.filter((track): track is GpxTrackForMap => track !== null);
}
