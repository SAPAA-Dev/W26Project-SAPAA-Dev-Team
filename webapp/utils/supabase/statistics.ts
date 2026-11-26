'use server';

import { createServerSupabase } from './server';
import { requireApprovedAdmin, requireApprovedCaller } from '../auth-checks';
import { READ_DENIED } from './queryErrors';

export interface SirSummaryCount {
  label: string;
  count: number;
}

export interface SirSummary {
  totalActiveSirs: number;
  /** #524: part of totalActiveSirs on an inactive site. Reports > All leaves these out. */
  inactiveSiteSirs: number;
  /** #524: part of totalActiveSirs with no site or an archived site. Reports > All leaves these out. */
  unlistedSiteSirs: number;
  activeSiteCount: number;
  lastInspectionDate: string | null;
  lastRecordDate: string | null;
  bySite: SirSummaryCount[];
  bySteward: SirSummaryCount[];
  byVisitReason: SirSummaryCount[];
  naturalnessSpread: SirSummaryCount[];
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
  sites_pa: { namesite: string; is_active?: boolean | null; archived_at?: string | null } | null;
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
    inactiveSiteSirs: 0,
    unlistedSiteSirs: 0,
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
        sites_pa (namesite, is_active, archived_at)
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
    inactiveSiteSirs: responseRows.filter(({ sites_pa: site }) => site && !site.archived_at && site.is_active === false).length,
    unlistedSiteSirs: responseRows.filter(({ sites_pa: site }) => !site || site.archived_at).length,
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
