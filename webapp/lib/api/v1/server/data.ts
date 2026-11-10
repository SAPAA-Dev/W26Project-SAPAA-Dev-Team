import type { DataIndex, DataPage } from '../types';
import { HttpError, type Caller } from './auth';
import { db, personalQuestionIds } from './db';

/** Dataset name -> table. People data (people, site_stewards, socials, auth) stays out until Frank approves. */
const DATASETS: Record<string, string> = {
  sites: 'sites_pa',
  counties: 'ab_counties',
  protected_areas: 'protected_areas',
  form_sections: 'form_sections',
  questions: 'questions',
  question_options: 'question_options',
  inspections: 'form_responses',
  answers: 'answers',
  photos: 'attachments',
  homepage_photos: 'homepage_image_uploads',
  gpx_tracks: 'gpx_tracks',
  organizations: 'organizations',
  site_assets: 'site_assets',
  site_conditions: 'site_conditions',
  work_orders: 'work_orders',
  work_order_time_entries: 'work_order_time_entries',
};

/**
 * The columns each dataset returns. Every other column is dropped, so a column added later stays out
 * until someone lists it here. Left out on purpose: user ids (user_id, created_by, reviewed_by,
 * reporter_user_id, priority_saved_by), names and phone numbers (reporter_name, reporter_phone,
 * photographer, identifier), storage paths (storage_key, storage_path, photo_path), which start
 * with the uploader's user id, and file names (filename, original_file_name): a photo's generated name
 * holds the photographer and identifier, and an uploaded GPX file keeps the name its owner gave it.
 */
const COLUMNS: Record<string, string[]> = {
  sites: [
    'id', 'namesite', 'ab_county', 'is_active', 'archived_at', 'protected_area_id', 'organization_id',
    'centre_latitude', 'centre_longitude', 'priority_abuses', 'priority_biological', 'priority_time', 'priority_saved_at',
  ],
  counties: ['id', 'county'],
  protected_areas: [
    'id', 'name', 'oc_name', 'area_type', 'subtype', 'status', 'source', 'iucn', 'oc_no', 'acres', 'hectares',
    'area_ha', 'oc_date', 'date_est', 'date_res', 'notes', 'folder', 'fid', 'boundary_color', 'geometry',
    'created_at', 'updated_at',
  ],
  form_sections: ['id', 'title', 'description', 'header'],
  questions: [
    'id', 'question key', 'question_key_id', 'section_id', 'form_question', 'subtext', 'question_type',
    'is_required', 'is_active', 'autofill_key', 'formorder', 'obs_value', 'obs_comm',
  ],
  question_options: ['id', 'question_id', 'option_text', 'is_active', 'position'],
  inspections: ['id', 'site_id', 'inspection_no', 'inspection_date', 'created_at', 'is_active', 'archived_at'],
  answers: ['id', 'response_id', 'question_id', 'obs_value', 'obs_comm'],
  photos: ['id', 'response_id', 'question_id', 'site_id', 'content_type', 'file_size_bytes', 'caption', 'description', 'date', 'created_at'],
  homepage_photos: ['id', 'site_id', 'content_type', 'file_size_bytes', 'caption', 'date', 'created_at'],
  gpx_tracks: ['id', 'site_id', 'track_point_count', 'created_at'],
  organizations: ['id', 'name', 'created_at'],
  site_assets: ['id', 'site_id', 'parent_asset_id', 'kind', 'name', 'ownership', 'lock_status', 'latitude', 'longitude', 'notes', 'created_at'],
  site_conditions: [
    'id', 'site_id', 'asset_id', 'category', 'description', 'severity', 'status', 'latitude', 'longitude',
    'observed_at', 'inspection_order_id', 'work_order_id', 'reviewed_at', 'created_at',
  ],
  work_orders: [
    'id', 'site_id', 'asset_id', 'kind', 'title', 'location_note', 'target_date', 'estimated_hours',
    'skills_needed', 'status', 'created_at', 'closed_at',
  ],
  work_order_time_entries: ['id', 'work_order_id', 'clocked_in_at', 'clocked_out_at'],
};

const MAX_LIMIT = 1000; // PostgREST max_rows

function requireAdmin(caller: Caller) {
  if (!caller.isAdmin) throw new HttpError(403, 'Only an Admin can read the data.');
}

export async function getDataIndex(caller: Caller): Promise<DataIndex> {
  requireAdmin(caller);
  return {
    token: caller.token ? { name: caller.token.name, expiresAt: caller.token.expiresAt } : null,
    datasets: Object.keys(DATASETS),
  };
}

export const NOT_AVAILABLE = 'This dataset is not available on this server yet.';
const BAD_PARAMS = 'Check the after, limit and format values.';

function wholeNumber(value: string | null, fallback: number): number {
  if (value === null) return fallback;
  const number = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number)) throw new HttpError(400, BAD_PARAMS);
  return number;
}

function csvField(value: unknown): string {
  if (value === null || value === undefined) return '';
  const raw = typeof value === 'object' ? JSON.stringify(value) : String(value);
  // A spreadsheet runs a text cell that starts with one of these as a formula.
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${raw}` : raw;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const columns = Object.keys(rows[0]);
  const lines = [columns, ...rows.map((row) => columns.map((column) => row[column]))];
  return lines.map((line) => line.map(csvField).join(',')).join('\r\n') + '\r\n';
}

export async function readDataset(
  caller: Caller,
  dataset: string,
  params: URLSearchParams
): Promise<DataPage | Response> {
  requireAdmin(caller);
  if (!Object.hasOwn(DATASETS, dataset)) throw new HttpError(404, 'Unknown dataset.');
  const after = wholeNumber(params.get('after'), 0);
  const limit = wholeNumber(params.get('limit'), MAX_LIMIT);
  const format = params.get('format') ?? 'json';
  if (limit < 1 || limit > MAX_LIMIT || (format !== 'json' && format !== 'csv')) throw new HttpError(400, BAD_PARAMS);

  let query = db().from(DATASETS[dataset]).select('*').gt('id', after);
  // A steward can hide an answer; a token never reads one.
  if (dataset === 'answers') {
    query = query.eq('is_hidden', false);
    // Names, emails, phone numbers and non-public details (PERSONAL_QUESTIONS in db.ts).
    const personalIds = await personalQuestionIds();
    if (personalIds.length) query = query.not('question_id', 'in', `(${personalIds.join(',')})`);
  }
  const { data, error } = await query.order('id', { ascending: true }).limit(limit);
  // A dataset whose table this database does not have yet (the proof-of-concept tables are not in production).
  if (error && (error.code === 'PGRST205' || error.code === '42P01')) throw new HttpError(404, NOT_AVAILABLE);
  if (error) throw new Error(error.message);

  const fetched = (data ?? []) as Record<string, unknown>[];
  const columns = COLUMNS[dataset];
  const rows = fetched.map((row) => Object.fromEntries(columns.filter((column) => column in row).map((column) => [column, row[column]])));
  const nextAfter = rows.length === limit ? (fetched[fetched.length - 1].id as number) : null;

  if (format === 'json') return { dataset, rows, nextAfter };
  const headers: Record<string, string> = { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store' };
  if (nextAfter !== null) headers['X-Next-After'] = String(nextAfter);
  return new Response(toCsv(rows), { headers });
}
