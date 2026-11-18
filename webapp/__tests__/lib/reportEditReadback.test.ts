/** @jest-environment node */
import { getInspectionHistory } from '@/lib/api/v1/server/history';
import { getReport, listReports } from '@/lib/api/v1/server/reports';
import { getSiteDetail } from '@/lib/api/v1/server/sites';
import { fetchReportData } from '@/lib/pdf/pdfDataFetcher';
import type { PdfOptions } from '@/lib/pdf/types';
import { EMPTY_SITE_ABOUT } from '@/lib/sapaa/siteInfo';
import { getAllSiteReports, getFormResponsesBySite, updateSiteInspectionAnswers } from '@/utils/supabase/reports';
import { getSiteByName } from '@/utils/supabase/sites';
import { createClient, createServerSupabase } from '@/utils/supabase/server';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));
jest.mock('@/lib/s3/client', () => ({ s3Client: {} }));

const caller = { userId: 'report-owner', email: null, isAdmin: false };
const site = { id: 7, namesite: 'Duck Lake', is_active: true, archived_at: null, ab_counties: null };
const questions = [
  { id: 31, 'question key': 'Q31_Naturalness', form_question: 'Naturalness', question_type: 'text' },
  { id: 32, 'question key': 'Q32_Natural_Comm', form_question: 'Naturalness details', question_type: 'text' },
];

function answers(score: string, notes: string) {
  return [score, notes].map((value, index) => ({
    question_id: questions[index].id,
    obs_value: value,
    obs_comm: null,
    is_hidden: false,
  }));
}

function joinAnswers(rows: ReturnType<typeof answers>) {
  return rows.map((row) => ({
    ...row,
    response_id: 42,
    questions: { ...questions.find((question) => question.id === row.question_id), section_id: 1, form_sections: { id: 1, title: 'Site observations' } },
  }));
}

const options: PdfOptions = {
  includeImages: false, maxImagesPerInspection: 5, includeEmptyAnswers: false,
  includeCoverPage: false, includeNaturalnessSummary: true, selectedSections: 'all',
  hiddenQuestionIds: [], sortOrder: 'newest', pageSize: 'LETTER',
};

it.each([true, false])('reads site content, report date and answers (4.0.4 AT4, #332, F006 AT4), report edit succeeds: %s', async (succeeds) => {
  const aboutArea = succeeds ? { ...EMPTY_SITE_ABOUT, summary: 'Saved site description' } : null;
  let report = {
    id: 42, site_id: site.id, user_id: caller.userId, is_active: true, archived_at: null,
    inspection_no: '2026-042', created_at: '2026-09-20T12:00:00Z', inspection_date: '2026-09-12',
    sites_pa: site, answers: joinAnswers(answers('2 - Fair', 'Before correction')),
  };
  const rpc = jest.fn(async (_name: string, update: {
    p_response_id: number; p_inspection_date: string; p_answers: ReturnType<typeof answers>;
  }) => {
    if (!succeeds) return { data: null, error: { message: 'Edit failed' } };
    report = { ...report, inspection_date: update.p_inspection_date, answers: joinAnswers(update.p_answers) };
    return { data: null, error: null };
  });
  const from = jest.fn((table: string) => {
    let single = false;
    let prefix = '';
    let columns = '';
    const query = {
      select: (selection = '') => { columns = selection; return query; },
      eq: () => query, is: () => query, in: () => query, not: () => query,
      or: () => query, order: () => query, range: () => query, limit: () => query,
      like: (_column: string, pattern: string) => { prefix = pattern.slice(0, -1); return query; },
      single: () => { single = true; return query; },
      maybeSingle: () => query.single(),
      then(resolve: (value: unknown) => unknown) {
        const selectsAboutArea = table === 'sites_pa' && columns.split(',').some((column) => column.trim() === 'about_area');
        const tables: Record<string, unknown[]> = {
          sites_pa: [{ ...site, latest_dated: [report], ...(selectsAboutArea ? { about_area: aboutArea } : {}) }],
          form_responses: [report],
          answers: report.answers,
          questions: questions.filter((question) => question['question key'].startsWith(prefix)),
          people: [],
          site_page_fields: [],
        };
        const rows = tables[table] ?? [];
        return Promise.resolve({ data: single ? rows[0] ?? null : rows, count: rows.length, error: null }).then(resolve);
      },
    };
    return query;
  });
  jest.mocked(createClient).mockResolvedValue({
    from,
    auth: { getUser: async () => ({ data: { user: { id: caller.userId, app_metadata: { authenticated: true, role: 'steward' } } }, error: null }) },
  } as unknown as Awaited<ReturnType<typeof createClient>>);
  jest.mocked(createServerSupabase).mockReturnValue({ rpc, from } as unknown as ReturnType<typeof createServerSupabase>);

  const changes = answers('3 - Good', 'After correction');
  const save = updateSiteInspectionAnswers(42, changes, '2026-09-15');
  if (succeeds) await expect(save).resolves.toBeNull();
  else await expect(save).rejects.toThrow('Edit failed');
  expect(rpc).toHaveBeenCalledWith('replace_report_answers', {
    p_response_id: 42, p_inspection_date: '2026-09-15', p_answers: changes,
  });

  const date = succeeds ? '2026-09-15' : '2026-09-12';
  const score = succeeds ? '3 - Good' : '2 - Fair';
  const notes = succeeds ? 'After correction' : 'Before correction';
  const expected = { id: 42, inspection_date: date, naturalness_score: score, naturalness_details: notes };

  expect(await getFormResponsesBySite(site.namesite)).toEqual([expect.objectContaining(expected)]);
  expect(await getSiteByName(site.namesite)).toEqual([expect.objectContaining({ inspectdate: date })]);
  expect(await getAllSiteReports()).toEqual([expect.objectContaining({ id: 42, inspectionDate: date })]);
  expect(await listReports(caller)).toEqual([
    expect.objectContaining({ id: 42, date, naturalness: { score: succeeds ? 3 : 2, label: score } }),
  ]);
  expect(await listReports(caller, { siteSlug: site.namesite, withAnswers: true })).toEqual([
    expect.objectContaining({ id: 42, date, answers: expect.arrayContaining([expect.objectContaining({ value: notes })]) }),
  ]);
  from.mockClear();
  expect(await getSiteDetail(site.namesite, false, caller)).toMatchObject({
    aboutArea,
    naturalnessTrend: [{ date, score: succeeds ? 3 : 2 }],
  });
  expect(from.mock.calls.filter(([table]) => table === 'sites_pa')).toHaveLength(1);
  expect(await getReport(caller, '42')).toMatchObject({ date, answers: expect.arrayContaining([expect.objectContaining({ value: notes })]) });
  expect((await getInspectionHistory(caller, null, null)).items).toEqual([expect.objectContaining({ id: 42, date })]);

  const exports = await Promise.all([
    fetchReportData({ mode: 'single', responseId: 42, options }),
    fetchReportData({ mode: 'site', siteName: site.namesite, options }),
    fetchReportData({ mode: 'multi-site', siteNames: [site.namesite], options }),
  ]);
  for (const pdf of exports) {
    expect(pdf.sites[0].responses).toEqual([expect.objectContaining(expected)]);
  }

  // A date filter follows the saved visit date, not created_at (4.0.4 AT4, #332).
  // The row was created on 2026-09-20. Only the saved visit date decides the range.
  const dated = await fetchReportData({
    mode: 'site',
    siteName: site.namesite,
    options: { ...options, dateFrom: '2026-09-15', dateTo: '2026-09-15' },
  });
  expect(dated.sites.flatMap((site) => site.responses)).toHaveLength(succeeds ? 1 : 0);
});
