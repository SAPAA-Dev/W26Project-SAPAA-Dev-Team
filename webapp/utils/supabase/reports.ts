'use server';

import { createServerSupabase } from './server';
import { edmontonToday, isIsoDate } from '@/lib/dates';
import { requireApprovedAdmin, requireApprovedCaller } from '../auth-checks';
import { deleteObjectsByKeys } from '../media/s3Delete';
import { READ_DENIED, REPORT_WRITE_DENIED, REPORT_VIEW_DENIED } from './queryErrors';
import { getDateOfVisitQuestionId } from './forms';
import { fetchAll, questionIds } from '@/lib/api/v1/server/db';
import { HttpError } from '@/lib/api/v1/server/auth';
import { readReportPage, visibleReportRows } from '@/lib/api/v1/server/reportList';
import { visibleAnswers } from '@/lib/api/v1/server/visibility';
import { hasReportFilters, positiveReportNumber, readReportList, REPORT_SEARCH_TOO_BROAD, type ReportPage, type ReportSearchTooBroad } from '@/lib/reportList';
import { computeAverageNaturalness } from '@/components/site-detail/siteDetailHelpers';
import {
  getAttachmentsByResponseId,
  getReportQuestionKeyMap,
  reduceAnswers,
  type FormResponseRow,
} from '@/lib/pdf/reportQueries';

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
  archiveNote: {
    reason: string;
    authorName: string;
    archivedAt: string;
  } | null;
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
  if (!data && caller.isAdmin) throw new HttpError(404, errorMessage);
  if (!data || (!caller.isAdmin && data.user_id !== caller.userId)) {
    throw new HttpError(403, errorMessage);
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
  responseId: number,
  reason?: string | null,
): Promise<SiteInspectionReportArchiveResult> {
  // Check the signed-in user before changing a report.
  const caller = await requireApprovedAdmin('Only approved admins can manage reports.');
  validateResponseId(responseId);
  if (reason != null && typeof reason !== 'string') {
    throw new Error('The archive reason must be text.');
  }
  // Count characters like the database does, not UTF-16 units.
  if (reason && [...reason].length > 2000) {
    throw new Error('The archive reason must have 2000 characters or fewer.');
  }

  const supabase = createServerSupabase();
  const { data, error } = await supabase.rpc(
    'archive_site_inspection_report',
    {
      p_response_id: responseId,
      p_reason: reason?.trim() || null,
      p_archived_by: caller.userId,
    }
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

  // #631: read every page; one request stops at PostgREST's 1,000 rows without an error.
  const data = await fetchAll((from, to) => supabase
    .from('form_responses')
    .select(`
      id, user_id, inspection_no, inspection_date, created_at, is_active,
      archived_at, site_id,
      sites_pa (id, namesite),
      report_archive_notes (reason, author_name, archived_at)
    `)
    .not('archived_at', 'is', null)
    .order('archived_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, to));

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
    report_archive_notes: Array<{ reason: string; author_name: string; archived_at: string }>;
  }

  const rows = (data ?? []) as unknown as ArchivedReportRow[];
  const userIds = [...new Set(
    rows.map((row) => row.user_id).filter((id): id is string => Boolean(id))
  )];
  const peopleByAuthId = new Map<string, { id: number; displayName: string }>();

  // Bound each URL when the archived reports have many distinct submitters.
  const batchSize = 100;
  for (let from = 0; from < userIds.length; from += batchSize) {
    // Through the login link, so a report from a merged-in login shows the kept person (1.0.7).
    const { data: people, error: peopleError } = await supabase
      .from('person_logins')
      .select('auth_user_id, people(id, display_name)')
      .in('auth_user_id', userIds.slice(from, from + batchSize));

    if (peopleError) {
      throw new Error(peopleError.message || 'Failed to fetch report submitters');
    }

    const logins = (people ?? []) as unknown as Array<{
      auth_user_id: string;
      people: { id: number; display_name: string };
    }>;
    for (const login of logins) {
      peopleByAuthId.set(login.auth_user_id, { id: login.people.id, displayName: login.people.display_name });
    }
  }

  return rows.map((row) => {
    const submitter = row.user_id ? peopleByAuthId.get(row.user_id) : undefined;
    // A reason from an earlier archive must not describe a later archive without a reason.
    const note = row.report_archive_notes?.find((entry) => entry.archived_at === row.archived_at);
    return {
      id: row.id,
      inspectionNo: row.inspection_no,
      inspectionDate: row.inspection_date,
      createdAt: row.created_at,
      isActive: row.is_active,
      archivedAt: row.archived_at,
      archiveNote: note ? {
        reason: note.reason,
        authorName: note.author_name,
        archivedAt: note.archived_at,
      } : null,
      siteId: row.site_id,
      siteName: row.sites_pa?.namesite ?? null,
      submitterId: submitter?.id ?? null,
      submitterName: submitter?.displayName ?? null,
    };
  });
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

// User viewing for sites, uses is_active flag to prevent users from viewing disabled responses.
// A PDF export passes includeInactive, because the site picker lists those reports (#525).
export async function getFormResponsesBySite(
  siteName: string,
  { includeInactive = false }: { includeInactive?: boolean } = {},
): Promise<FormResponse[]> {
  const caller = await requireApprovedCaller(READ_DENIED);
  // A disabled report is admin-only. The PDF export sets this flag on the server for an admin.
  if (includeInactive && !caller.isAdmin) throw new Error(READ_DENIED);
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
    let query = supabase
      .from('form_responses')
      .select(`
        id, user_id, created_at, inspection_date, inspection_no,
        answers (
          question_id, obs_value, obs_comm, is_hidden,
          questions ( id, form_question, section_id,
            form_sections!questions_section_id_fkey ( id, title ) )
        )
      `)
      .eq('site_id', siteData.id);
    if (!includeInactive) query = query.eq('is_active', true);

    const { data: page, error } = await query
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

function handleReportSearchError(error: unknown): ReportSearchTooBroad {
  if (error instanceof HttpError && error.status === 400 && error.message === REPORT_SEARCH_TOO_BROAD) {
    return { searchTooBroad: true };
  }
  throw error;
}

export async function getSiteReportPage(siteId: number, search: string): Promise<
  (ReportPage<FormResponse> & { linkedReport: FormResponse | null }) | ReportSearchTooBroad
> {
  const caller = await requireApprovedCaller(READ_DENIED);
  if (!Number.isSafeInteger(siteId) || siteId <= 0) throw new Error('Site not found');
  const params = new URLSearchParams(search);
  const filter = readReportList(params, 'site');
  const stewardIds = filter.steward ? await questionIds('Q13') : [];
  const scope = { view: 'classic-site', siteId } as const;
  const page = await readReportPage<FormResponseRow>(
    caller, scope, SITE_REPORT_SELECTION, filter, stewardIds,
  ).catch(handleReportSearchError);
  if ('searchTooBroad' in page) return page;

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

export async function getAllSiteReportsPage(search: string): Promise<ReportPage<SiteReportSummary> | ReportSearchTooBroad> {
  const caller = await requireApprovedCaller('Sign in to view inspection reports.');
  const filter = readReportList(new URLSearchParams(search), 'all');
  const stewardIds = filter.steward || filter.q ? await questionIds('Q13') : [];
  const page = await readReportPage<SiteReportRow>(caller, { view: 'classic' }, ALL_REPORT_SELECTION, filter, stewardIds)
    .catch(handleReportSearchError);
  if ('searchTooBroad' in page) return page;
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
