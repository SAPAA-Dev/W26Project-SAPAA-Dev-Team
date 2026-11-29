'use server';

import { createServerSupabase } from './supabase/server';
import { approvedGpxCaller, findVisibleGpxSite, selectCurrentGpxVisits } from '@/lib/gpxAccess';
import { GpxTrackError, parseGpxTrackFile, toMapLine } from '@/lib/map/gpxTrack';

export interface SaveGpxTrackResult {
  success: boolean;
  trackId?: number;
  trackPointCount?: number;
  error?: string;
}

// Matches the bucket that 20261020000000_create_gpx_tracks.sql creates.
const BUCKET = 'gpx-tracks';
const activeSavesByPath = new Map<string, number>();
// The key has no bucket-name prefix: the insert policy pins ownership on the first folder.
const STORAGE_PATH_PATTERN = /^([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\.gpx$/i;
// Matches the file_size_limit of the bucket. Checked again here so the parser
// does not run on an object that the bucket limit did not catch.
const MAX_FILE_BYTES = 50 * 1024 * 1024;
// The unique index that 20261125000000_unique_gpx_track_storage_path.sql creates.
const STORAGE_PATH_INDEX = 'gpx_tracks_storage_path_key';
// The upload control filters but sets no cap, and a server action cannot trust its arguments.
const MAX_FILE_NAME_LENGTH = 200;
// The marker keeps the .gpx tail on a cut name.
const TRUNCATION_MARKER = '___.gpx';

const NOT_APPROVED_ERROR = 'Sign in with an approved steward or admin account to upload a GPX track.';
const NOT_OWNED_ERROR = 'The uploaded file does not belong to your account.';
const INVALID_PATH_ERROR = 'The upload path is not valid.';
const EXTENSION_ERROR = 'Only .gpx files are accepted.';
const SIZE_ERROR = 'The file is larger than 50 MB.';
const SAVE_FAILED_ERROR = 'The track could not be saved. Try again.';
const DOWNLOAD_FAILED_ERROR = 'The uploaded file could not be read. Upload it again.';
const CHOOSE_VISIT_ERROR = 'Choose the visit this track belongs to.';
const SITE_NOT_FOUND_ERROR = 'The selected site was not found.';
const VISIT_NOT_FOUND_ERROR = 'The selected visit was not found on this site. Choose another visit.';

export async function saveGpxTrack(
  siteId: number,
  storagePath: string,
  originalFileName: string,
  formResponseId: number
): Promise<SaveGpxTrackResult> {
  const uploader = await approvedGpxCaller();
  if (uploader === null) {
    return { success: false, error: NOT_APPROVED_ERROR };
  }

  // A non-string would throw below, before the try block that removes the staged object.
  if (typeof originalFileName !== 'string') {
    return { success: false, error: EXTENSION_ERROR };
  }
  if (typeof storagePath !== 'string') {
    return { success: false, error: INVALID_PATH_ERROR };
  }

  if (!originalFileName.toLowerCase().endsWith('.gpx')) {
    return { success: false, error: EXTENSION_ERROR };
  }

  const sanitizedFileName = originalFileName.replace(/[^A-Za-z0-9._-]/g, '_');
  const safeOriginalFileName = sanitizedFileName.length <= MAX_FILE_NAME_LENGTH
    ? sanitizedFileName
    : sanitizedFileName.slice(0, MAX_FILE_NAME_LENGTH - TRUNCATION_MARKER.length) + TRUNCATION_MARKER;

  const normalizedPath = storagePath.replace(/\\/g, '/');
  const pathMatch = STORAGE_PATH_PATTERN.exec(normalizedPath);
  // Only a whole '.' or '..' segment moves the path; visit..gpx is a normal name.
  if (
    pathMatch === null
    || normalizedPath.split('/').some((segment) => segment === '.' || segment === '..')
  ) {
    return { success: false, error: INVALID_PATH_ERROR };
  }

  if (pathMatch[1] !== uploader.id) {
    return { success: false, error: NOT_OWNED_ERROR };
  }

  const supabase = createServerSupabase();
  let saved = false;
  activeSavesByPath.set(normalizedPath, (activeSavesByPath.get(normalizedPath) ?? 0) + 1);

  try {
    if (!Number.isSafeInteger(formResponseId) || formResponseId <= 0) {
      return { success: false, error: CHOOSE_VISIT_ERROR };
    }

    // The site id comes from the browser. Same rule as getSiteVisits: not archived,
    // and active unless the caller is an admin.
    const { data: site, error: siteError } = await findVisibleGpxSite(supabase, siteId, uploader.isAdmin);
    if (siteError !== null) {
      console.error('Failed to check the GPX site', siteError);
      return { success: false, error: SAVE_FAILED_ERROR };
    }
    if (site === null) {
      return { success: false, error: SITE_NOT_FOUND_ERROR };
    }

    // The service role bypasses RLS, so the visit is checked here: it must be an
    // active report of this site, not a report another site or user names.
    const { data: visit, error: visitError } = await selectCurrentGpxVisits(supabase, siteId, 'id')
      .eq('id', formResponseId)
      .maybeSingle();

    if (visitError !== null) {
      console.error('Failed to check the GPX visit', visitError);
      return { success: false, error: SAVE_FAILED_ERROR };
    }
    if (visit === null) {
      return { success: false, error: VISIT_NOT_FOUND_ERROR };
    }

    const { data, error } = await supabase.storage.from(BUCKET).download(normalizedPath);
    if (error !== null || data === null) {
      return { success: false, error: DOWNLOAD_FAILED_ERROR };
    }

    const bytes = new Uint8Array(await data.arrayBuffer());
    if (bytes.length > MAX_FILE_BYTES) {
      return { success: false, error: SIZE_ERROR };
    }

    const points = parseGpxTrackFile(bytes);

    const { data: inserted, error: insertError } = await supabase
      .from('gpx_tracks')
      .insert({
        site_id: siteId,
        user_id: uploader.id,
        form_response_id: formResponseId,
        storage_path: normalizedPath,
        original_file_name: safeOriginalFileName,
        track_point_count: points.length,
        // #636: the map reads this line, so it never downloads the file.
        map_line: toMapLine(points),
      })
      .select('id')
      .single();

    // A retried save of the same file: the first call saved the row, so that row is the result.
    if (insertError?.code === '23505' && insertError.message?.includes(STORAGE_PATH_INDEX)) {
      // The saved row points at this file, so it must stay even if the read below fails.
      saved = true;
      const { data: existing, error: existingError } = await supabase
        .from('gpx_tracks')
        .select('id, track_point_count, site_id, form_response_id')
        .eq('storage_path', normalizedPath)
        .single();
      if (existingError !== null || existing === null) {
        console.error('Failed to read the saved GPX track', existingError);
        return { success: false, error: SAVE_FAILED_ERROR };
      }
      // #624: the file is already saved for another site or visit, so this save did not happen.
      if (existing.site_id !== siteId || existing.form_response_id !== formResponseId) {
        return { success: false, error: SAVE_FAILED_ERROR };
      }
      return { success: true, trackId: existing.id, trackPointCount: existing.track_point_count };
    }

    if (insertError !== null || inserted === null) {
      // The database text can name tables and constraints, so it stays in the log.
      console.error('Failed to save the GPX track', insertError);
      return { success: false, error: SAVE_FAILED_ERROR };
    }

    saved = true;
    return { success: true, trackId: inserted.id, trackPointCount: points.length };
  } catch (error) {
    console.error('Failed to save the GPX track', error);
    return {
      success: false,
      error: error instanceof GpxTrackError ? error.message : SAVE_FAILED_ERROR,
    };
  } finally {
    // A saved file stays in the bucket for read-back.
    // #624: keep the file while another save for this path is in progress or after a row is saved.
    const remainingSaves = (activeSavesByPath.get(normalizedPath) ?? 1) - 1;
    if (remainingSaves <= 0) activeSavesByPath.delete(normalizedPath);
    else activeSavesByPath.set(normalizedPath, remainingSaves);
    if (!saved && remainingSaves <= 0) {
      try {
        const { count: savedRows, error: savedRowsError } = await supabase
          .from('gpx_tracks')
          .select('id', { count: 'exact', head: true })
          .eq('storage_path', normalizedPath);
        if (savedRowsError !== null) {
          console.error('Failed to check for a saved GPX track', savedRowsError);
        } else if (savedRows === 0) {
          const { error: removeError } = await supabase.storage.from(BUCKET).remove([normalizedPath]);
          if (removeError !== null) {
            console.error('Failed to remove the refused GPX file', removeError);
          }
        }
      } catch (cleanupError) {
        console.error('Failed to clean up the refused GPX file', cleanupError);
      }
    }
  }
}
