/**
 * @jest-environment node
 */
// #411: replace_report_answers must update the date, delete the old answers and insert the new
// rows in one transaction. Runs on a REAL local Supabase, not mocks. Skipped unless
// SUPABASE_LOCAL_URL is set. Run with `npm run test:db -- --runInBand` after `supabase start`
// and after 20261106020000_replace_report_answers_atomically.sql is applied.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const localUrl = process.env.SUPABASE_LOCAL_URL;
const describeDb = localUrl ? describe : describe.skip;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const runId = Date.now();

describeDb('replace_report_answers', () => {
  let service: SupabaseClient;
  let siteId: number;
  let questionId: number;
  let responseId = 0;
  let reportCount = 0;

  beforeAll(async () => {
    const out = execFileSync('node', [path.join(__dirname, '../../scripts/e2e_seed.js')], { encoding: 'utf8' });
    const seed = Object.fromEntries(
      out.trim().split('\n').map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
    );
    expect(seed.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, '')).toBe(localUrl!.replace(/\/$/, ''));
    service = createClient(seed.NEXT_PUBLIC_SUPABASE_URL, seed.SUPABASE_SECRET, options);

    const { data: site, error: siteError } = await service.from('sites_pa').select('id').limit(1).single();
    if (siteError) throw siteError;
    siteId = site!.id;

    const { data: question, error: questionError } = await service
      .from('questions')
      .select('id')
      .eq('is_active', true)
      .limit(1)
      .single();
    if (questionError) throw questionError;
    questionId = question!.id;
  }, 60_000);

  afterEach(async () => {
    if (responseId) {
      await service.from('form_responses').delete().eq('id', responseId);
      responseId = 0;
    }
  });

  async function seedReport(date = '2026-10-01') {
    reportCount += 1;
    const { data, error } = await service
      .from('form_responses')
      .insert({
        site_id: siteId,
        inspection_no: `DBTEST-${runId}-${reportCount}`,
        inspection_date: date,
      })
      .select('id')
      .single();
    if (error) throw error;
    responseId = data!.id;

    const { error: answerError } = await service.from('answers').insert({
      response_id: responseId,
      question_id: questionId,
      obs_value: 'old',
      obs_comm: null,
      is_hidden: false,
    });
    if (answerError) throw answerError;
  }

  it('replaces the date and the answers in one call', async () => {
    await seedReport('2026-10-01');
    const { data, error } = await service.rpc('replace_report_answers', {
      p_response_id: responseId,
      p_inspection_date: '2026-11-01',
      p_answers: [{ question_id: questionId, obs_value: 'new', obs_comm: null, is_hidden: false }],
    });

    expect(error).toBeNull();
    expect(data).toHaveLength(1);

    const { data: report, error: reportError } = await service
      .from('form_responses')
      .select('inspection_date')
      .eq('id', responseId)
      .single();
    expect(reportError).toBeNull();
    expect(report!.inspection_date).toBe('2026-11-01');

    const { data: rows, error: rowsError } = await service
      .from('answers')
      .select('obs_value')
      .eq('response_id', responseId);
    expect(rowsError).toBeNull();
    expect(rows).toEqual([{ obs_value: 'new' }]);
  });

  it('keeps the old date and answers when the insert fails', async () => {
    await seedReport('2026-10-01');
    const { error } = await service.rpc('replace_report_answers', {
      p_response_id: responseId,
      p_inspection_date: '2026-11-01',
      p_answers: [{ question_id: 999_999_999, obs_value: 'bad', obs_comm: null, is_hidden: false }],
    });

    expect(error).not.toBeNull();

    const { data: report, error: reportError } = await service
      .from('form_responses')
      .select('inspection_date')
      .eq('id', responseId)
      .single();
    expect(reportError).toBeNull();
    expect(report!.inspection_date).toBe('2026-10-01');

    const { data: rows, error: rowsError } = await service
      .from('answers')
      .select('obs_value')
      .eq('response_id', responseId);
    expect(rowsError).toBeNull();
    expect(rows).toEqual([{ obs_value: 'old' }]);
  });
});
