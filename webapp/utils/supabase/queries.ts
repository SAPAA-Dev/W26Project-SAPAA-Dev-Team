'use server';

import { createServerSupabase, createClient } from './server';
import { edmontonToday, isIsoDate } from '@/lib/dates';
import { requireApprovedAdmin, requireApprovedCaller } from '../auth-checks';
import { refreshProtectedAreaLinks } from './siteLinks';
import { deleteObjectsByKeys } from '../media/s3Delete';
import { isAllowedStorageKey } from '../media/storageKeys';
import {
  normalizeBoundaryColor,
  toBoundaryFeatureCollection,
  type BoundaryFeatureCollection,
  type ProtectedAreaBoundaryRow,
} from '../../lib/map/boundaries';
import {
  mapTrackCache,
  MAP_TRACK_CACHE_LIMIT,
  parseGpxTrackFile,
  thinMapTrack,
  type GpxTrackForMap,
  type GpxTrackPoint,
} from '../../lib/map/gpxTrack';

import { SITE_PAGE_FIELDS } from '@/lib/sitePageFields';
import { validateSiteAbout, type SiteAbout } from '@/lib/sapaa/siteAbout';
import { fetchAll, questionIds } from '@/lib/api/v1/server/db';
import { readReportPage, visibleReportRows } from '@/lib/api/v1/server/reportList';
import { visibleAnswers } from '@/lib/api/v1/server/visibility';
import { hasReportFilters, positiveReportNumber, readReportList, type ReportPage } from '@/lib/reportList';
import { computeAverageNaturalness } from '@/components/site-detail/siteDetailHelpers';
import {
  getAttachmentsByResponseId,
  getReportQuestionKeyMap,
  reduceAnswers,
  type FormResponseRow,
} from '@/lib/pdf/reportQueries';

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

export interface InspectionDetail {
  id: number;
  namesite: string;
  _type: string | null;
  county: string | null;
  _naregion: string | null;
  inspectdate: string | null;
  naturalness_score: string | null;
  naturalness_details: string | null;
  notes: string | null;
  steward: string | null;
}

export interface InspectionForm {
  id: number;
  namesite: string;
  questions: Array<question> | null;
  sections: Array<string>
  inspectdate: string | null;
}

export interface question {
  id: number;
  section: number;
  title: string | null;
  text: string | null;
  question_type: string;
  is_required: boolean | null;
  answers: Array<string>;
  formorder?: number | null; 
  sectionTitle?: string | null;
  sectionDescription?: string | null;
  sectionHeader?: string | null;
}

interface SupabaseAnswer {
  response_id: number; 
  question_id: number;
  obs_value: string | null;
  obs_comm: string | null;
  is_hidden?: boolean;
}

export interface FormResponse {
  id: number;
  user_id: string | null;
  created_at: string | null;
  inspection_date: string | null;
  inspection_no: string | null;
  naturalness_score: string | null;
  naturalness_details: string | null;  
  steward: string | null;
  naturalness_hidden?: boolean;
  naturalness_details_hidden?: boolean;
  steward_hidden?: boolean;
  answers: FormAnswer[];
}

export interface ArchivedSiteInspectionReport {
  id: number;
  inspectionNo: string | null;
  inspectionDate: string | null;
  createdAt: string | null;
  isActive: boolean;
  archivedAt: string;
  siteId: number | null;
  siteName: string | null;
  submitterId: number | null;
  submitterName: string | null;
}

export interface FormAnswer {
  question_id: number;
  question_text: string;
  obs_value: string | null;
  obs_comm: string | null;
  section_id: number | null;
  section_title: string | null;
  is_hidden?: boolean;
}

// One row of the all-reports page. siteName is null when the site was permanently
// deleted, siteArchived marks reports whose site is hidden from the app, and siteInactive
// marks reports whose site is deactivated, so its page cannot be opened.
export interface SiteReportSummary {
  id: number;
  inspectionNo: string | null;
  inspectionDate: string | null;
  createdAt: string | null;
  siteId: number | null;
  siteName: string | null;
  siteArchived: boolean;
  siteInactive: boolean;
  submitterId: number | null;
  submitterName: string | null;
}

export interface SirSummaryCount {
  label: string;
  count: number;
}

export interface SirSummary {
  totalActiveSirs: number;
  activeSiteCount: number;
  lastInspectionDate: string | null;
  lastRecordDate: string | null;
  bySite: SirSummaryCount[];
  bySteward: SirSummaryCount[];
  byVisitReason: SirSummaryCount[];
  naturalnessSpread: SirSummaryCount[];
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

export async function uploadSiteInspectionAnswers(batchArray: SupabaseAnswer[]) {
  for (const responseId of new Set(batchArray.map((answer) => answer.response_id))) {
    await requireReportWriter(responseId);
  }
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from('answers')
    .insert(batchArray);

  if (error) {
    throw new Error(error.message || 'Failed to add site inspection answers');
  }
  return data;
}

export async function getQuestionResponseType() {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('questions')
    .select('id, obs_value, obs_comm')
    .eq('is_active', true);

  if (error) {
    throw new Error(error.message || 'Failed to fetch question response types');
  }

  return (data ?? []).map((q) => ({
    question_id: q.id,
    obs_value: q.obs_value,
    obs_comm: q.obs_comm,
  }));
}

// Not exported: only completeSiteInspectionSubmission calls it, after its caller check.
async function getNextFormInspectionNumber(inspectionDate: string) {
  const supabase = createServerSupabase();
  const visitYear = Number(inspectionDate.slice(0, 4));
  // The database compares the numbers, so "2026-1000" follows "2026-999" and the
  // 1000-row response limit cannot hide the highest one. An empty year returns 0.
  const { data, error } = await supabase.rpc('get_max_inspection_number', {
    p_year: visitYear,
  });

  // A report saved without a number cannot be numbered later, so fail the submission.
  if (error) throw new Error(error.message || 'Failed to get the next inspection number');

  const nextNum = Number(data ?? 0) + 1;
  const paddedNum = nextNum.toString().padStart(3, "0");
  return `${visitYear}-${paddedNum}`;
}

export async function addSiteInspectionReport(siteId: number, inspectionDate: string) {
  // The report belongs to the signed-in user, never to an id the browser sends.
  const caller = await requireApprovedCaller('Only approved users can submit reports.');
  if (!isIsoDate(inspectionDate)) throw new Error('The date of visit must be YYYY-MM-DD.');
  if (inspectionDate > edmontonToday()) throw new Error('The date of visit cannot be in the future.');
  const supabase = createServerSupabase();

  // The page hides deactivated and archived sites, but this action is callable directly.
  const { data: site, error: siteError } = await supabase
    .from('sites_pa')
    .select('id')
    .eq('id', siteId)
    .is('archived_at', null)
    .or('is_active.eq.true,is_active.is.null')
    .maybeSingle();

  if (siteError) throw new Error(siteError.message || 'Failed to check the site');
  if (!site) throw new Error('This site is not accepting new reports.');

  const { data, error } = await supabase
    .from('form_responses')
    .insert({
      site_id: siteId,
      user_id: caller.userId,
      inspection_date: inspectionDate,
      // The caller needs an ID for S3 paths before the submission is ready to publish.
      is_active: false,
    })
    .select('id')
    .single();
  
  if (error) {
    throw new Error(error.message || 'Failed to add site inspection report');
  }
  return data;
}

const REPORT_WRITE_DENIED = 'You are not allowed to change this report.';
// queries.ts is 'use server', so the browser can call each exported read with any arguments.
const READ_DENIED = 'Only approved users can view this data.';
const REPORT_VIEW_DENIED = 'You are not allowed to view this report.';

export async function completeSiteInspectionSubmission(responseId: number) {
  const caller = await requireApprovedCaller(REPORT_WRITE_DENIED);
  validateResponseId(responseId);
  const supabase = createServerSupabase();
  const { data: draft, error: draftError } = await supabase
    .from('form_responses')
    .select('inspection_date')
    .eq('id', responseId)
    .eq('user_id', caller.userId)
    .eq('is_active', false)
    .is('inspection_no', null)
    .is('archived_at', null)
    .maybeSingle();

  if (draftError) throw new Error(draftError.message || 'Failed to read the inspection date');
  if (!draft) throw new Error(REPORT_WRITE_DENIED);
  const inspectionDate = draft.inspection_date;
  if (!isIsoDate(inspectionDate)) throw new Error('The date of visit must be YYYY-MM-DD.');

  const inspectionNo = await getNextFormInspectionNumber(inspectionDate);
  const { data, error } = await supabase
    .from('form_responses')
    .update({ inspection_no: inspectionNo, is_active: true })
    .eq('id', responseId)
    .eq('user_id', caller.userId)
    .eq('is_active', false)
    .eq('inspection_date', inspectionDate)
    .is('inspection_no', null)
    .is('archived_at', null)
    .select('inspection_no')
    .maybeSingle();

  if (error) throw new Error(error.message || 'Failed to submit site inspection report');
  if (!data?.inspection_no) throw new Error(REPORT_WRITE_DENIED);
  return { inspectionNo: data.inspection_no };
}

// Report writes run with the service role, so each one checks the caller first.
// Only the report owner or an approved admin may change a report, and an archived
// report changes only through the admin archive actions.
export async function requireReportWriter(responseId: number, errorMessage = REPORT_WRITE_DENIED): Promise<{
  isAdmin: boolean;
  userId: string;
  siteId: number;
  createdAt: string | null;
  inspectionDate: string | null;
  inspectionNo: string | null;
}> {
  const caller = await requireApprovedCaller(errorMessage);
  validateResponseId(responseId);

  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from('form_responses')
    .select('user_id, site_id, created_at, inspection_date, inspection_no')
    .eq('id', responseId)
    .is('archived_at', null)
    .maybeSingle();

  if (error) throw new Error(error.message || 'Failed to check the report owner');
  if (!data || (!caller.isAdmin && data.user_id !== caller.userId)) {
    throw new Error(errorMessage);
  }
  return { ...caller, siteId: data.site_id, createdAt: data.created_at ?? null, inspectionDate: data.inspection_date ?? null, inspectionNo: data.inspection_no ?? null };
}

// The new-report page rolls back a report when its answers or photos fail to save.
// Photo uploads happen in between, so the window allows for a slow connection.
const ROLLBACK_WINDOW_MS = 30 * 60 * 1000;

export async function rollbackSiteInspectionSubmission(responseId: number) {
  const report = await requireReportWriter(responseId);
  const createdAt = report.createdAt ? new Date(report.createdAt).getTime() : NaN;
  // Only a submission that just failed can be undone. Older reports are removed
  // through the admin archive and delete flow (US 7.0.8), which asks to confirm.
  if (report.inspectionNo !== null || !(Date.now() - createdAt <= ROLLBACK_WINDOW_MS)) {
    throw new Error(REPORT_WRITE_DENIED);
  }

  const supabase = createServerSupabase();

  const attachments = await getAttachmentsByResponseId(responseId);
  const storageKeys = attachments.map((attachment) => attachment.storage_key);

  const { error: attachmentsError } = await supabase
    .from('attachments')
    .delete()
    .eq('response_id', responseId);

  if (attachmentsError) {
    throw new Error(attachmentsError.message || 'Failed to remove inspection attachments');
  }

  const { error: answersError } = await supabase
    .from('answers')
    .delete()
    .eq('response_id', responseId);

  if (answersError) {
    throw new Error(answersError.message || 'Failed to remove inspection answers');
  }

  const { error: responseError } = await supabase
    .from('form_responses')
    .delete()
    .eq('id', responseId);

  if (responseError) {
    throw new Error(responseError.message || 'Failed to remove site inspection report');
  }

  await deleteObjectsByKeys(storageKeys);
}

export async function setFormResponseActive(responseId: number, isActive: boolean) {
  await requireApprovedAdmin();
  const supabase = createServerSupabase();

  // An archived report cannot be changed from the normal report page.
  const { error } = await supabase
    .from('form_responses')
    .update({ is_active: isActive })
    .eq('id', responseId)
    .is('archived_at', null);

  if (error) {
    throw new Error(error.message || 'Failed to update form response status');
  }
}

export async function getCurrentUserUid() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  return user?.id;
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

export async function getQuestionsOnline(): Promise<question[]> {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('questions')
    .select(`
      id,
      subtext,
      question_type,
      is_required,
      section_id,
      form_question,
      autofill_key,
      question_options (
        option_text
      ),
      formorder,
      form_sections!questions_section_id_fkey (
        title,
        description,
        header
      )
    `)
    .eq('is_active', true)
    .eq('question_options.is_active', true)
    .order('position', { referencedTable: 'question_options', ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to fetch questions');
  }

  interface QuestionOnlineRow {
    id: number;
    subtext: string | null;
    question_type: string;
    is_required: boolean | null;
    section_id: number;
    form_question: string | null;
    autofill_key: string | null;
    question_options: Array<{ option_text: string }> | null;
    formorder: number | null;
    form_sections: { title: string | null; description: string | null; header: string | null } | null;
  }

  // The untyped client types a many-to-one embed as an array; at runtime it is one object.
  return ((data ?? []) as unknown as QuestionOnlineRow[]).map((q) => ({
    id: q.id,
    text: q.subtext,
    title: q.form_question,
    question_type: q.question_type,
    is_required: q.is_required ?? null,
    section: q.section_id,
    autofill_key: q.autofill_key ?? null,
    // question.answers is declared non-null, but a question without options still yields null here.
    answers: (q.question_options?.map((opt) => opt.option_text) ?? null) as string[],
    formorder: q.formorder ?? null,
    sectionTitle: q.form_sections?.title ?? null,
    sectionDescription: q.form_sections?.description ?? null,
    sectionHeader: q.form_sections?.header ?? null,
  }));
}

// Checks only the signed-in user, so the browser cannot test other email addresses.
export async function isSteward(): Promise<boolean> {
  const caller = await requireApprovedCaller(READ_DENIED);
  if (!caller.email) return false;
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from('luperson')
    .select('id')
    .eq('email', caller.email)
    .maybeSingle();

  if (error) throw error;
  return !!data;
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
    if ((error.message ?? '').includes('protected_area')) {
      return new Error('That protected area is already linked to a site.');
    }
    return new Error('A site with this name already exists.');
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
): Promise<SiteDeleteImpact> {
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

  return data as SiteDeleteImpact;
}

function validateResponseId(responseId: number): void {
  if (!Number.isSafeInteger(responseId) || responseId <= 0) {
    throw new Error('A valid report ID is required.');
  }
}

export async function getSiteInspectionReportDeleteImpact(
  responseId: number
): Promise<SiteInspectionReportDeleteImpact> {
  // Check the signed-in user before reading protected archive details.
  await requireApprovedAdmin('Only approved admins can manage reports.');
  validateResponseId(responseId);

  const supabase = createServerSupabase();
  const { data, error } = await supabase.rpc(
    'get_site_inspection_report_delete_impact',
    { p_response_id: responseId }
  );

  if (error) {
    throw new Error(error.message || 'Failed to get report deletion details');
  }
  if (!data) {
    throw new Error('Site Inspection Report not found.');
  }

  return data as SiteInspectionReportDeleteImpact;
}

export async function archiveSiteInspectionReport(
  responseId: number
): Promise<SiteInspectionReportArchiveResult> {
  // Check the signed-in user before changing a report.
  await requireApprovedAdmin('Only approved admins can manage reports.');
  validateResponseId(responseId);

  const supabase = createServerSupabase();
  const { data, error } = await supabase.rpc(
    'archive_site_inspection_report',
    { p_response_id: responseId }
  );

  if (error) {
    throw new Error(error.message || 'Failed to archive Site Inspection Report');
  }
  if (!data) {
    throw new Error('The database did not return an archive result.');
  }

  return data as SiteInspectionReportArchiveResult;
}

export async function restoreSiteInspectionReport(
  responseId: number
): Promise<SiteInspectionReportRestoreResult> {
  // Check the signed-in user before changing a report.
  await requireApprovedAdmin('Only approved admins can manage reports.');
  validateResponseId(responseId);

  const supabase = createServerSupabase();
  const { data, error } = await supabase.rpc(
    'restore_site_inspection_report',
    { p_response_id: responseId }
  );

  if (error) {
    throw new Error(error.message || 'Failed to restore Site Inspection Report');
  }
  if (!data) {
    throw new Error('The database did not return a restore result.');
  }

  return data as SiteInspectionReportRestoreResult;
}

export async function permanentlyDeleteSiteInspectionReport(
  responseId: number
): Promise<SiteInspectionReportDeleteOutcome> {
  // Check the signed-in user before deleting saved data.
  await requireApprovedAdmin('Only approved admins can manage reports.');
  validateResponseId(responseId);

  const supabase = createServerSupabase();
  // Delete the saved data first. If this step fails, the image files stay in storage.
  const { data, error } = await supabase.rpc(
    'permanently_delete_site_inspection_report',
    { p_response_id: responseId }
  );

  if (error) {
    throw new Error(error.message || 'Failed to permanently delete Site Inspection Report');
  }
  if (!data) {
    throw new Error('The database did not return a deletion result.');
  }

  const result = data as SiteInspectionReportDeleteDatabaseResult;
  const storageKeys = Array.isArray(result.storageKeys)
    ? result.storageKeys.filter((key): key is string => typeof key === 'string')
    : [];
  const impact: SiteInspectionReportDeleteImpact = {
    responseId: result.responseId,
    inspectionNo: result.inspectionNo,
    inspectionDate: result.inspectionDate,
    siteName: result.siteName,
    answerCount: result.answerCount,
    attachmentCount: result.attachmentCount,
  };
  let storageCleanupComplete = true;

  try {
    await deleteObjectsByKeys(storageKeys);
  } catch (storageError) {
    // The saved data is already gone, so report the image cleanup problem separately.
    storageCleanupComplete = false;
    console.error('SIR S3 cleanup failed after database deletion.', {
      responseId,
      storageKeys,
      error: storageError,
    });
  }

  return { impact, storageCleanupComplete };
}

export async function getArchivedSiteInspectionReports(): Promise<ArchivedSiteInspectionReport[]> {
  // Archived reports are private admin records.
  await requireApprovedAdmin('Only approved admins can manage reports.');
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('form_responses')
    .select(`
      id, user_id, inspection_no, inspection_date, created_at, is_active,
      archived_at, site_id,
      sites_pa (id, namesite)
    `)
    .not('archived_at', 'is', null)
    .order('archived_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to fetch archived Site Inspection Reports');
  }

  interface ArchivedReportRow {
    id: number;
    user_id: string | null;
    inspection_no: string | null;
    inspection_date: string | null;
    created_at: string | null;
    is_active: boolean;
    archived_at: string;
    site_id: number | null;
    sites_pa: { id: number; namesite: string } | null;
  }

  const rows = (data ?? []) as unknown as ArchivedReportRow[];
  // Load all submitter names together instead of making one request for each report.
  const userIds = [...new Set(
    rows.map((row) => row.user_id).filter((id): id is string => Boolean(id))
  )];
  let peopleByAuthId = new Map<string, { id: number; displayName: string }>();

  if (userIds.length > 0) {
    // Through the login link, so a report from a merged-in login shows the kept person (1.0.7).
    const { data: people, error: peopleError } = await supabase
      .from('person_logins')
      .select('auth_user_id, people(id, display_name)')
      .in('auth_user_id', userIds);

    if (peopleError) {
      throw new Error(peopleError.message || 'Failed to fetch report submitters');
    }

    peopleByAuthId = new Map(
      ((people ?? []) as unknown as Array<{
        auth_user_id: string;
        people: { id: number; display_name: string };
      }>).map((login) => [
        login.auth_user_id,
        { id: login.people.id, displayName: login.people.display_name },
      ])
    );
  }

  return rows.map((row) => {
    const submitter = row.user_id ? peopleByAuthId.get(row.user_id) : undefined;
    return {
      id: row.id,
      inspectionNo: row.inspection_no,
      inspectionDate: row.inspection_date,
      createdAt: row.created_at,
      isActive: row.is_active,
      archivedAt: row.archived_at,
      siteId: row.site_id,
      siteName: row.sites_pa?.namesite ?? null,
      submitterId: submitter?.id ?? null,
      submitterName: submitter?.displayName ?? null,
    };
  });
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

// The bucket that 20261020000000_create_gpx_tracks.sql creates.
const GPX_TRACKS_BUCKET = 'gpx-tracks';
const GPX_READ_DENIED = 'Only approved stewards and admins can view GPX tracks.';

// The gpx_tracks RLS policies allow only approved stewards and admins, and
// these reads run with the service role, which bypasses RLS. requireApprovedCaller
// checks only the approval flag, so the role is checked separately here.
async function requireApprovedTrackReader(): Promise<void> {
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
}

export interface GpxTrackSummary {
  id: number;
  originalFileName: string;
  trackPointCount: number;
  createdAt: string;
}

export async function getGpxTracksBySite(siteId: number): Promise<GpxTrackSummary[]> {
  await requireApprovedTrackReader();
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('gpx_tracks')
    .select('id, original_file_name, track_point_count, created_at')
    .eq('site_id', siteId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message || 'Failed to load the GPX tracks of a site');
  return (data ?? []).map((row) => ({
    id: row.id,
    originalFileName: row.original_file_name,
    trackPointCount: row.track_point_count,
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

// One unreadable file must not hide the other tracks, so it is skipped, not thrown.
export async function getGpxTracksForMap(): Promise<GpxTrackForMap[]> {
  await requireApprovedTrackReader();
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('gpx_tracks')
    .select('id, original_file_name, storage_path')
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message || 'Failed to load the GPX tracks');

  const loaded = await Promise.all(
    (data ?? []).map(async (row): Promise<GpxTrackForMap | null> => {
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
    })
  );

  return loaded.filter((track): track is GpxTrackForMap => track !== null);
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

export interface SiteInspectionReportDeleteImpact {
  responseId: number;
  inspectionNo: string | null;
  inspectionDate: string | null;
  siteName: string | null;
  answerCount: number;
  attachmentCount: number;
}

export interface SiteInspectionReportArchiveResult {
  responseId: number;
  archivedAt: string;
}

export interface SiteInspectionReportRestoreResult {
  responseId: number;
}

interface SiteInspectionReportDeleteDatabaseResult
  extends SiteInspectionReportDeleteImpact {
  storageKeys: unknown;
}

export interface SiteInspectionReportDeleteOutcome {
  impact: SiteInspectionReportDeleteImpact;
  storageCleanupComplete: boolean;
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

export async function getInspectionDetailsOnline(namesite: string): Promise<InspectionDetail[]> {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('sites_detail_fnr_test')
    .select('namesite, _type, county, _naregion, inspectdate, naturalness_score, naturalness_details, notes')
    .eq('namesite', namesite)
    .order('inspectdate', { ascending: false });

  if (error) throw new Error(error.message || 'Failed to fetch inspection details');

  return ((data ?? []) as unknown as Omit<InspectionDetail, 'id'>[]).map((insp, i) => ({
    id: i + 1,
    namesite: insp.namesite,
    _type: insp._type,
    county: insp.county,
    _naregion: insp._naregion,
    inspectdate: insp.inspectdate,
    naturalness_score: insp.naturalness_score,
    naturalness_details: insp.naturalness_details,
    notes: insp.notes,
    steward: insp.steward,
  }));
}


export async function insertInspectionAttachments(rows: Array<{
  response_id: number | null;
  question_id: number;
  site_id?: number | null;
  storage_key: string; 
  filename?: string | null;
  content_type?: string | null;
  file_size_bytes?: number | null;
  caption?: string | null;
  description?: string | null;
  photographer?: string | null;
  identifier?: string | null;
  date?: string | null;
  
}>) {
  const siteIds = new Map<number, number>();
  for (const responseId of new Set(rows.map((row) => row.response_id))) {
    if (responseId === null) throw new Error(REPORT_WRITE_DENIED);
    siteIds.set(responseId, (await requireReportWriter(responseId)).siteId);
  }
  // Each photo must sit in its own report's folder, the one the presign route made.
  for (const row of rows) {
    const siteId = siteIds.get(row.response_id!);
    const keyMatches = isAllowedStorageKey(row.storage_key, 'inspections', siteId!, row.response_id!, row.question_id);
    if (!keyMatches || (row.site_id != null && row.site_id !== siteId)) {
      throw new Error('The photo storage key is not valid.');
    }
  }
  const supabase = createServerSupabase();  

  const { data, error } = await supabase
    .from('attachments')
    .insert(rows);

  if (error) {
    throw new Error(error.message || 'Failed to insert attachments');
  }

  return data;
}

export async function insertHomepageImageUpload(rows: Array<{
  storage_key: string; 
  filename?: string | null;
  content_type?: string | null;
  file_size_bytes?: number | null;
  site_id: number;
  date: Date;
  photographer: string | null;
  identifier: string | null;
  caption: string | null;
  created_at: string | null;
}>) {
  // The uploader is the signed-in user, never an id the browser sends.
  const caller = await requireApprovedCaller('Only approved users can upload images.');
  if (!rows.every((row) => isAllowedStorageKey(row.storage_key, 'homepage-image-uploads', row.site_id, caller.userId))) {
    throw new Error('The photo storage key is not valid.');
  }
  const supabase = createServerSupabase();  

  const { data, error } = await supabase
    .from('homepage_image_uploads')
    .insert(rows.map((row) => ({ ...row, user_id: caller.userId })));

  if (error) {
    throw new Error(error.message || 'Failed to insert homepage attachments');
  }

  return data;
}

// Admin viewing for sites, difference is the is_active flag so that admin can see all reports
export async function getFormResponsesBySiteAdmin(siteName: string): Promise<(FormResponse & { is_active: boolean })[]> {
  await requireApprovedAdmin();
  const supabase = createServerSupabase();

  const { data: siteData, error: siteError } = await supabase
    .from('sites_pa')
    .select('id')
    .eq('namesite', siteName)
    .single();

  if (siteError || !siteData) throw new Error('Site not found');

  const keyMap = await getReportQuestionKeyMap();
  const ids = {
    naturalnessId: Number(keyMap['Q31_Naturalness']),
    naturalnessDetailsId: Number(keyMap['Q32_Natural_Comm']),
    stewardId: Number(keyMap['Q13_FirstandLastNameForGuests']),
  };

  const data = await fetchAll<FormResponseRow & { is_active: boolean | null }>((from, to) =>
    supabase
      .from('form_responses')
      .select(`
        id, user_id, created_at, inspection_date, inspection_no, is_active,
        answers (
          question_id, obs_value, obs_comm, is_hidden,
          questions ( id, form_question, section_id,
            form_sections!questions_section_id_fkey ( id, title ) )
        )
      `)
      .eq('site_id', siteData.id)
      .is('archived_at', null)
      .order('inspection_date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to)
  );

  return data.map((r) => {
    const {
      answers,
      naturalness,
      naturalnessDetails,
      steward,
      naturalnessHidden,
      naturalnessDetailsHidden,
      stewardHidden,
    } = reduceAnswers(r.answers, ids);
    return {
      id: r.id,
      user_id: r.user_id ?? null,
      created_at: r.created_at,
      inspection_date: r.inspection_date ?? null,
      inspection_no: r.inspection_no,
      naturalness_score: naturalness,
      naturalness_details: naturalnessDetails,
      steward,
      naturalness_hidden: naturalnessHidden,
      naturalness_details_hidden: naturalnessDetailsHidden,
      steward_hidden: stewardHidden,
      is_active: r.is_active ?? true,
      answers,
    };
  });
}

// User viewing for sites, uses is_active flag to prevent users from viewing disabled responses
export async function getFormResponsesBySite(siteName: string): Promise<FormResponse[]> {
  const caller = await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();

  const { data: siteData, error: siteError } = await supabase
    .from('sites_pa')
    .select('id')
    .eq('namesite', siteName)
    .single();

  if (siteError || !siteData) throw new Error('Site not found');

  // Page past the PostgREST max_rows limit (1000) so older reports are not cut off.
  const PAGE_SIZE = 1000;
  const data: FormResponseRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data: page, error } = await supabase
      .from('form_responses')
      .select(`
        id, user_id, created_at, inspection_date, inspection_no,
        answers (
          question_id, obs_value, obs_comm, is_hidden,
          questions ( id, form_question, section_id,
            form_sections!questions_section_id_fkey ( id, title ) )
        )
      `)
      .eq('site_id', siteData.id)
      .eq('is_active', true)
      .is('archived_at', null)
      .order('inspection_date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw new Error(error.message || 'Failed to fetch form responses');
    data.push(...((page ?? []) as unknown as FormResponseRow[]));
    if (!page || page.length < PAGE_SIZE) break;
  }

  return formatSiteResponses(data, caller);
}

const SITE_REPORT_SELECTION = `
  id, user_id, created_at, inspection_date, inspection_no, sites_pa!inner(),
  answers (
    question_id, obs_value, obs_comm, is_hidden,
    questions (id, form_question, section_id, form_sections!questions_section_id_fkey(id, title))
  )
`;

async function formatSiteResponses(rows: FormResponseRow[], caller: Awaited<ReturnType<typeof requireApprovedCaller>>) {
  const keyMap = await getReportQuestionKeyMap();
  const ids = {
    naturalnessId: Number(keyMap['Q31_Naturalness']),
    naturalnessDetailsId: Number(keyMap['Q32_Natural_Comm']),
    stewardId: Number(keyMap['Q13_FirstandLastNameForGuests']),
  };
  return rows.map((r): FormResponse => {
    const rawAnswers = visibleAnswers(r.answers, caller, r.user_id);
    const {
      answers,
      naturalness,
      naturalnessDetails,
      steward,
      naturalnessHidden,
      naturalnessDetailsHidden,
      stewardHidden,
    } = reduceAnswers(rawAnswers, ids);
    return {
      id: r.id,
      user_id: r.user_id ?? null,
      created_at: r.created_at,
      inspection_date: r.inspection_date ?? null,
      inspection_no: r.inspection_no,
      naturalness_score: naturalness,
      naturalness_details: naturalnessDetails,
      steward,
      naturalness_hidden: naturalnessHidden,
      naturalness_details_hidden: naturalnessDetailsHidden,
      steward_hidden: stewardHidden,
      answers,
    };
  });
}

export async function getSiteReportPage(siteId: number, search: string): Promise<ReportPage<FormResponse> & { linkedReport: FormResponse | null }> {
  const caller = await requireApprovedCaller(READ_DENIED);
  if (!Number.isSafeInteger(siteId) || siteId <= 0) throw new Error('Site not found');
  const params = new URLSearchParams(search);
  const filter = readReportList(params, 'site');
  const stewardIds = filter.steward ? await questionIds('Q13') : [];
  const scope = { view: 'classic-site', siteId } as const;
  const page = await readReportPage<FormResponseRow>(
    caller, scope, SITE_REPORT_SELECTION, filter, stewardIds,
  );

  // A classic link can point to a report beyond the first page. Keep it accessible on a direct visit.
  const target = positiveReportNumber(params.get('report'));
  const linked = target && filter.page === 1 && !hasReportFilters(filter) && !page.items.some(({ id }) => id === target)
    ? await visibleReportRows(SITE_REPORT_SELECTION, scope).eq('id', target).maybeSingle()
    : null;
  if (linked?.error) throw new Error(linked.error.message);
  const rows = await formatSiteResponses(page.items, caller);
  const [linkedReport] = linked?.data
    ? await formatSiteResponses([linked.data as unknown as FormResponseRow], caller)
    : [];
  return { ...page, items: rows, linkedReport: linkedReport ?? null };
}

export async function getSiteReportStats(siteId: number) {
  const caller = await requireApprovedCaller(READ_DENIED);
  if (!Number.isSafeInteger(siteId) || siteId <= 0) throw new Error('Site not found');
  const scope = { view: 'classic-site', siteId } as const;
  const keyMap = await getReportQuestionKeyMap();
  const naturalnessId = keyMap['Q31_Naturalness'];
  const [total, scores] = await Promise.all([
    visibleReportRows('id, sites_pa!inner()', scope, { count: 'exact', head: true }),
    naturalnessId
      ? fetchAll<Pick<FormResponseRow, 'user_id' | 'answers'>>((from, to) =>
          visibleReportRows('user_id, sites_pa!inner(), answers!inner(question_id, obs_value, obs_comm, is_hidden)', scope)
            .eq('answers.question_id', naturalnessId).order('id').range(from, to))
      : [],
  ]);
  if (total.error) throw new Error(total.error.message);
  const summary = computeAverageNaturalness(scores.map(({ user_id, answers }) => ({
    naturalness_score: reduceAnswers(visibleAnswers(answers, caller, user_id), {
      naturalnessId, naturalnessDetailsId: -1, stewardId: -1,
    }).naturalness,
  })));
  return { ...summary, reportCount: total.count ?? 0 };
}

const ALL_REPORT_SELECTION = `
  id, user_id, inspection_no, inspection_date, created_at, site_id,
  sites_pa (id, namesite, archived_at, is_active)
`;

interface SiteReportRow {
  id: number;
  user_id: string | null;
  inspection_no: string | null;
  inspection_date: string | null;
  created_at: string | null;
  site_id: number | null;
  sites_pa: { id: number; namesite: string; archived_at: string | null; is_active: boolean | null } | null;
}

export async function getAllSiteReportsPage(search: string): Promise<ReportPage<SiteReportSummary>> {
  const caller = await requireApprovedCaller('Sign in to view inspection reports.');
  const filter = readReportList(new URLSearchParams(search), 'all');
  const stewardIds = filter.steward || filter.q ? await questionIds('Q13') : [];
  const page = await readReportPage<SiteReportRow>(caller, { view: 'classic' }, ALL_REPORT_SELECTION, filter, stewardIds);
  return { ...page, items: await formatSiteReportSummaries(page.items) };
}

// Any signed-in user can see current reports, but archived reports are admin-only.
export async function getAllSiteReports(): Promise<SiteReportSummary[]> {
  await requireApprovedCaller('Sign in to view inspection reports.');

  const PAGE_SIZE = 1000;
  const data: unknown[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data: page, error } = await visibleReportRows(ALL_REPORT_SELECTION, { view: 'classic' })
      .order('inspection_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw new Error(error.message || 'Failed to fetch inspection reports');
    data.push(...(page ?? []));
    if (!page || page.length < PAGE_SIZE) break;
  }

  return formatSiteReportSummaries(data as SiteReportRow[]);
}

async function formatSiteReportSummaries(rows: SiteReportRow[]): Promise<SiteReportSummary[]> {
  // Resolve submitter display names in one query instead of one lookup per report.
  const userIds = [...new Set(rows.map((row) => row.user_id).filter((id): id is string => Boolean(id)))];
  let peopleByAuthId = new Map<string, { id: number; displayName: string }>();
  if (userIds.length > 0) {
    // Through the login link, so a report from a merged-in login shows the kept person (1.0.7).
    const { data: people, error: peopleError } = await createServerSupabase()
      .from('person_logins')
      .select('auth_user_id, people(id, display_name)')
      .in('auth_user_id', userIds);

    if (peopleError) throw new Error(peopleError.message || 'Failed to fetch inspection submitters');

    peopleByAuthId = new Map(
      ((people ?? []) as unknown as Array<{ auth_user_id: string; people: { id: number; display_name: string } }>).map((login) => [
        login.auth_user_id,
        { id: login.people.id, displayName: login.people.display_name },
      ])
    );
  }

  return rows.map((row) => {
    const submitter = row.user_id ? peopleByAuthId.get(row.user_id) : undefined;
    return {
      id: row.id,
      inspectionNo: row.inspection_no ?? null,
      inspectionDate: row.inspection_date ?? null,
      createdAt: row.created_at ?? null,
      siteId: row.site_id ?? null,
      siteName: row.sites_pa?.namesite ?? null,
      siteArchived: row.sites_pa?.archived_at != null,
      siteInactive: row.sites_pa?.is_active === false,
      submitterId: submitter?.id ?? null,
      submitterName: submitter?.displayName ?? null,
    };
  });
}

// Returns raw answers for a single response shaped as Record<questionId, value>
// ready to drop straight into the form's `responses` state.
export async function getFormResponseById(responseId: number): Promise<Record<string | number, string | string[]>> {
  // The answers go only to the owner or an admin, and never for an archived report.
  const report = await requireReportWriter(responseId, REPORT_VIEW_DENIED);
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('answers')
    .select(`
      question_id,
      obs_value,
      obs_comm,
      questions (
        question_type
      )
    `)
    .eq('response_id', responseId);

  if (error) throw new Error(error.message || 'Failed to fetch response answers');

  const map: Record<string | number, string | string[]> = {}; // 2. Update local map type

  for (const row of data ?? []) {
    const qid: number = row.question_id;
    const questionType: string = (row as unknown as { questions: { question_type: string } | null }).questions?.question_type ?? '';

    if (row.obs_value === 'Other' && row.obs_comm) {
      if (!map[qid]) map[qid] = [];
      if (Array.isArray(map[qid]) && !map[qid].includes('Other')) {
        map[qid].push('Other');
      }
      // 3. Fix: Use backticks for template literals
      map[`${qid}_comm`] = row.obs_comm; 
      
    } else if (row.obs_value) {
        if (questionType === 'checkbox' || questionType === 'multi' || questionType === 'selectall') {
          if (!map[qid]) map[qid] = [];
          (map[qid] as string[]).push(row.obs_value);
        } else {
          map[qid] = row.obs_value;
        }
    } else if (row.obs_comm) {
      map[qid] = row.obs_comm;
    }
  }

  if (report.inspectionDate) {
    const visitQuestionId = await getDateOfVisitQuestionId();
    if (!map[visitQuestionId]) map[visitQuestionId] = report.inspectionDate.slice(0, 10);
  }
  return map;
}

export async function getHiddenQuestionIdsByResponseId(responseId: number): Promise<number[]> {
  await requireReportWriter(responseId, REPORT_VIEW_DENIED);
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('answers')
    .select('question_id')
    .eq('response_id', responseId)
    .eq('is_hidden', true);

  if (error) throw new Error(error.message || 'Failed to fetch hidden answers');
  return [...new Set((data ?? []).map((answer) => Number(answer.question_id)))];
}


// Updates caption and identifier for an existing attachments row
export async function updateAttachmentMetadata(
  attachmentId: number,
  fields: { caption?: string | null; identifier?: string | null }
) {
  // Check the caller before the service-role read below.
  await requireApprovedCaller(REPORT_WRITE_DENIED);
  const supabase = createServerSupabase();

  // Only the owner of the attachment's report, or an admin, may change it.
  const { data: attachment, error: readError } = await supabase
    .from('attachments')
    .select('response_id')
    .eq('id', attachmentId)
    .maybeSingle();

  if (readError) throw new Error(readError.message || 'Failed to read attachment');
  if (!attachment?.response_id) throw new Error(REPORT_WRITE_DENIED);
  await requireReportWriter(attachment.response_id);

  const { error } = await supabase
    .from('attachments')
    .update({ caption: fields.caption, identifier: fields.identifier })
    .eq('id', attachmentId);

  if (error) throw new Error(error.message || 'Failed to update attachment metadata');
}

// Replaces all answers for an existing response in one transaction (replace_report_answers),
// keeping the same response_id. A failed insert leaves the old answers in place.
export async function updateSiteInspectionAnswers(
  responseId: number,
  batchArray: Omit<SupabaseAnswer, 'response_id'>[],
  inspectionDate: string | undefined,
) {
  const report = await requireReportWriter(responseId);
  const supabase = createServerSupabase();

  if (!report.isAdmin) {
    const { data: requiredQuestions, error: requiredQuestionsError } = await supabase
      .from('questions')
      .select('id, form_question, question_type')
      .eq('is_active', true)
      .eq('is_required', true);

    if (requiredQuestionsError) {
      throw new Error(requiredQuestionsError.message || 'Failed to validate required questions');
    }

    const missingRequiredQuestions = ((requiredQuestions ?? []) as Array<{
      id: number;
      form_question: string | null;
      question_type: string;
    }>).filter((question) => {
      // Images are attachments, not answer rows. The edit page validates required
      // image questions before it sends the answer update.
      if (question.question_type.trim() === 'image') return false;

      return !batchArray.some((answer) =>
        answer.question_id === question.id &&
        Boolean(answer.obs_value?.trim() || answer.obs_comm?.trim())
      );
    });

    if (missingRequiredQuestions.length > 0) {
      const labels = missingRequiredQuestions.map((question) =>
        question.form_question?.trim() || `Question ${question.id}`
      );
      throw new Error(`Required questions are missing: ${labels.join(', ')}`);
    }

  }

  // #411: the date update, the delete and the insert are one database transaction. A failed
  // insert no longer leaves the report with no answers.
  const { data, error: saveError } = await supabase.rpc('replace_report_answers', {
    p_response_id: responseId,
    p_inspection_date: inspectionDate?.trim() || report.inspectionDate,
    p_answers: batchArray,
  });

  if (saveError) throw new Error(saveError.message || 'Failed to save the report answers');

  return data;
}

export async function getResponseOwnerId(responseId: number): Promise<string | null> {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('form_responses')
    .select('user_id')
    .eq('id', responseId)
    .is('archived_at', null)
    .single();

  if (error || !data) return null;
  return data.user_id;
}

export async function getSiteIdForResponse(responseId: number): Promise<number | null> {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from('form_responses')
    .select('site_id')
    .eq('id', responseId)
    .is('archived_at', null)
    .single();
  if (error || !data) return null;
  return data.site_id ?? null;
}

export async function getTotalInspectionCount(): Promise<number> {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();
  // The site lists and dashboard share this total. It includes inactive and unlinked reports.
  const { count, error } = await supabase
    .from('form_responses')
    .select('*', { count: 'exact', head: true })
    .is('archived_at', null);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function getLastInspectionDate(): Promise<string | null> {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from('form_responses')
    .select('created_at')
    .is('archived_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
  if (error || !data) return null;
  return data.created_at;
}

const SIR_SUMMARY_PAGE_SIZE = 1000;
const SIR_SUMMARY_RESPONSE_BATCH_SIZE = 100;
const SIR_SUMMARY_DENIED = 'Only approved admins can view the active SIR summary.';

interface SirSummaryResponseRow {
  id: number;
  inspection_date: string | null;
  created_at: string | null;
  sites_pa: { namesite: string } | null;
}

interface SirSummaryAnswerRow {
  id: number;
  response_id: number;
  question_id: number;
  obs_value: string | null;
  obs_comm: string | null;
}

function validateSirSummaryDate(value: string | undefined, label: string): string | null {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`The ${label} date is not valid.`);
  }

  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`The ${label} date is not valid.`);
  }
  return value;
}

function countSirSummaryValue(counts: Map<string, number>, value: string) {
  counts.set(value, (counts.get(value) ?? 0) + 1);
}

function toSirSummaryCounts(counts: Map<string, number>): SirSummaryCount[] {
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label));
}

function emptySirSummary(): SirSummary {
  return {
    totalActiveSirs: 0,
    activeSiteCount: 0,
    lastInspectionDate: null,
    lastRecordDate: null,
    bySite: [],
    bySteward: [],
    byVisitReason: [],
    naturalnessSpread: [],
  };
}

export async function getSirSummary(
  fromDate?: string,
  toDate?: string
): Promise<SirSummary> {
  await requireApprovedAdmin(SIR_SUMMARY_DENIED);

  const validFromDate = validateSirSummaryDate(fromDate, 'start');
  const validToDate = validateSirSummaryDate(toDate, 'end');
  if (validFromDate && validToDate && validFromDate > validToDate) {
    throw new Error('The start date must not be after the end date.');
  }

  const supabase = createServerSupabase();
  const responseRows: SirSummaryResponseRow[] = [];

  for (let from = 0; ; from += SIR_SUMMARY_PAGE_SIZE) {
    let query = supabase
      .from('form_responses')
      .select(`
        id, inspection_date, created_at,
        sites_pa (namesite)
      `)
      .eq('is_active', true)
      .is('archived_at', null)
      .order('id', { ascending: true });

    if (validFromDate) query = query.gte('inspection_date', validFromDate);
    if (validToDate) query = query.lte('inspection_date', validToDate);

    const { data, error } = await query.range(from, from + SIR_SUMMARY_PAGE_SIZE - 1);
    if (error) throw new Error(error.message || 'Failed to fetch active SIRs');

    responseRows.push(...((data ?? []) as unknown as SirSummaryResponseRow[]));
    if (!data || data.length < SIR_SUMMARY_PAGE_SIZE) break;
  }

  if (responseRows.length === 0) return emptySirSummary();

  const { data: questionRows, error: questionError } = await supabase
    .from('questions')
    .select('id, "question key"');
  if (questionError) throw new Error(questionError.message || 'Failed to fetch SIR question keys');

  const questionIds = {
    naturalness: new Set<number>(),
    steward: new Set<number>(),
    visitReason: new Set<number>(),
  };

  for (const question of (questionRows ?? []) as Array<{ id: number; 'question key': string }>) {
    const questionKey = question['question key'];
    if (questionKey === 'Q31_Naturalness') questionIds.naturalness.add(question.id);
    if (questionKey === 'Q13_FirstandLastNameForGuests') questionIds.steward.add(question.id);
    if (/^Q42(?:_|$)/.test(questionKey)) questionIds.visitReason.add(question.id);
  }

  if (questionIds.naturalness.size === 0) throw new Error('The Q31 naturalness question is missing.');
  if (questionIds.steward.size === 0) throw new Error('The steward-name question is missing.');
  if (questionIds.visitReason.size === 0) throw new Error('The Q42 visit-reason question is missing.');

  const requestedQuestionIds = [
    ...questionIds.naturalness,
    ...questionIds.steward,
    ...questionIds.visitReason,
  ];
  const responseIds = responseRows.map((response) => response.id);
  const answerRows: SirSummaryAnswerRow[] = [];

  for (let batchStart = 0; batchStart < responseIds.length; batchStart += SIR_SUMMARY_RESPONSE_BATCH_SIZE) {
    const responseIdBatch = responseIds.slice(
      batchStart,
      batchStart + SIR_SUMMARY_RESPONSE_BATCH_SIZE
    );

    for (let from = 0; ; from += SIR_SUMMARY_PAGE_SIZE) {
      const { data, error } = await supabase
        .from('answers')
        .select('id, response_id, question_id, obs_value, obs_comm')
        .in('response_id', responseIdBatch)
        .in('question_id', requestedQuestionIds)
        .order('id', { ascending: true })
        .range(from, from + SIR_SUMMARY_PAGE_SIZE - 1);

      if (error) throw new Error(error.message || 'Failed to fetch active SIR summary answers');
      answerRows.push(...((data ?? []) as SirSummaryAnswerRow[]));
      if (!data || data.length < SIR_SUMMARY_PAGE_SIZE) break;
    }
  }

  const answersByResponse = new Map<number, SirSummaryAnswerRow[]>();
  for (const answer of answerRows) {
    const responseAnswers = answersByResponse.get(answer.response_id) ?? [];
    responseAnswers.push(answer);
    answersByResponse.set(answer.response_id, responseAnswers);
  }

  const siteCounts = new Map<string, number>();
  const stewardCounts = new Map<string, number>();
  const visitReasonCounts = new Map<string, number>();
  const naturalnessCounts = new Map<string, number>();

  for (const response of responseRows) {
    countSirSummaryValue(siteCounts, response.sites_pa?.namesite?.trim() || 'Unknown Site');

    const stewardNames = new Set<string>();
    const visitReasons = new Set<string>();
    const naturalnessScores = new Set<string>();

    for (const answer of answersByResponse.get(response.id) ?? []) {
      if (questionIds.steward.has(answer.question_id)) {
        const stewardName = answer.obs_comm?.trim() || answer.obs_value?.trim();
        if (stewardName) stewardNames.add(stewardName);
      }
      if (questionIds.visitReason.has(answer.question_id)) {
        const visitReason = answer.obs_value?.trim() || answer.obs_comm?.trim();
        if (visitReason) visitReasons.add(visitReason);
      }
      if (questionIds.naturalness.has(answer.question_id)) {
        const naturalnessScore = answer.obs_value?.trim();
        if (naturalnessScore) naturalnessScores.add(naturalnessScore);
      }
    }

    if (stewardNames.size === 0) stewardNames.add('No steward name');
    if (visitReasons.size === 0) visitReasons.add('No Q42 answer');
    if (naturalnessScores.size === 0) naturalnessScores.add('No Q31 score');

    for (const stewardName of stewardNames) countSirSummaryValue(stewardCounts, stewardName);
    for (const visitReason of visitReasons) countSirSummaryValue(visitReasonCounts, visitReason);
    for (const naturalnessScore of naturalnessScores) {
      countSirSummaryValue(naturalnessCounts, naturalnessScore);
    }
  }

  const inspectionDates = responseRows
    .map((response) => response.inspection_date)
    .filter((date): date is string => Boolean(date))
    .sort((left, right) => right.localeCompare(left));

  const recordDates = responseRows
    .map((response) => response.created_at)
    .filter((date): date is string => Boolean(date))
    .sort((left, right) => Date.parse(right) - Date.parse(left));

  return {
    totalActiveSirs: responseRows.length,
    activeSiteCount: new Set(
      responseRows
        .map((response) => response.sites_pa?.namesite?.trim())
        .filter((siteName): siteName is string => Boolean(siteName))
    ).size,
    lastInspectionDate: inspectionDates[0] ?? null,
    lastRecordDate: recordDates[0] ?? null,
    bySite: toSirSummaryCounts(siteCounts),
    bySteward: toSirSummaryCounts(stewardCounts),
    byVisitReason: toSirSummaryCounts(visitReasonCounts),
    naturalnessSpread: toSirSummaryCounts(naturalnessCounts),
  };
}

export async function getDateOfVisitQuestionId() {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from('questions')
    .select('id')
    .eq('question key', "Q21_Date_Of_Visit")
    .single();
  if (error || !data) return null;
  return data.id;
}
export async function getNaturalnessDistribution(): Promise<{ naturalness_score: string; count: number }[]> {
  await requireApprovedAdmin();
  const supabase = createServerSupabase();
  const { data, error } = await supabase.rpc('get_naturalness_distribution');
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: { naturalness_score: string; count: number | string }) => ({
    naturalness_score: r.naturalness_score,
    count: Number(r.count),
  }));
}

export async function getTopSitesDistribution(): Promise<{ namesite: string; count: number }[]> {
  await requireApprovedAdmin();
  const supabase = createServerSupabase();
  const { data, error } = await supabase.rpc('get_top_sites_distribution');
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: { namesite: string; count: number | string }) => ({
    namesite: r.namesite,
    count: Number(r.count),
  }));
}
