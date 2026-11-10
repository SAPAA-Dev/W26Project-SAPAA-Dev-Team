import { createServerSupabase } from '@/utils/supabase/server';
import { EXPORT_JOB_STALE_AFTER_MS, EXPORT_TIMEOUT_MESSAGE, reconcileJob, writeJobStatus } from '@/lib/export/jobStatus';

jest.mock('@/utils/supabase/server', () => ({ createServerSupabase: jest.fn() }));

function builder(result: unknown) {
  const query: Record<string, jest.Mock> = {};
  for (const method of ['update', 'select', 'eq', 'in', 'lt']) query[method] = jest.fn(() => query);
  query.maybeSingle = jest.fn().mockResolvedValue(result);
  query.single = jest.fn().mockResolvedValue(result);
  return query;
}

const now = Date.parse('2026-11-08T18:00:00Z');
const job = {
  id: 'job-1', created_by: 'owner-1', created_at: new Date(now - EXPORT_JOB_STALE_AFTER_MS - 1).toISOString(),
  status: 'processing', storage_path: null, error: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'info').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

it.each(['S26_pdf_jobs', 'export_jobs'] as const)('(7.0.6 AT1, AT4; 3.0.3 AT1; #358) persists expiry in %s', async (table) => {
  const expired = { ...job, status: 'failed', error: EXPORT_TIMEOUT_MESSAGE };
  const query = builder({ data: expired, error: null });
  const from = jest.fn(() => query);
  (createServerSupabase as jest.Mock).mockReturnValue({ from });
  expect(await reconcileJob(table, job, now)).toEqual(expired);
  expect(from).toHaveBeenCalledWith(table);
  expect(query.eq).toHaveBeenCalledWith('id', job.id);
  expect(query.eq).toHaveBeenCalledWith('created_by', job.created_by);
  expect(query.in).toHaveBeenCalledWith('status', ['pending', 'processing']);
  expect(query.lt).toHaveBeenCalledWith('created_at', new Date(now - EXPORT_JOB_STALE_AFTER_MS).toISOString());
  expect(query.update).toHaveBeenCalledWith({
    status: 'failed', error: EXPORT_TIMEOUT_MESSAGE,
    ...(table === 'export_jobs' ? { finished_at: new Date(now).toISOString() } : {}),
  });
});

it.each([
  { ...job, status: 'pending', created_at: new Date(now - EXPORT_JOB_STALE_AFTER_MS).toISOString() },
  { ...job, created_at: new Date(now).toISOString() },
  { ...job, status: 'complete', storage_path: 'existing.pdf' },
  { ...job, status: 'failed', error: 'Existing failure' },
])('(7.0.6 AT1, AT4; #358) preserves a job at the boundary or in a terminal state: %j', async (row) => {
  expect(await reconcileJob('S26_pdf_jobs', row, now)).toBe(row);
  expect(createServerSupabase).not.toHaveBeenCalled();
});

it('(7.0.6 AT1; #358) expires an abandoned pending job', async () => {
  const query = builder({ data: { ...job, status: 'failed' }, error: null });
  (createServerSupabase as jest.Mock).mockReturnValue({ from: () => query });
  expect((await reconcileJob('S26_pdf_jobs', { ...job, status: 'pending' }, now)).status).toBe('failed');
});

it('(7.0.6 AT1; #358) reads the completed result when the worker wins the race', async () => {
  const update = builder({ data: null, error: null });
  const complete = { ...job, status: 'complete', storage_path: 'existing.pdf' };
  const read = builder({ data: complete, error: null });
  const from = jest.fn().mockReturnValueOnce(update).mockReturnValueOnce(read);
  (createServerSupabase as jest.Mock).mockReturnValue({ from });
  expect(await reconcileJob('S26_pdf_jobs', job, now)).toEqual(complete);
  expect(read.eq).toHaveBeenCalledWith('created_by', job.created_by);
});

it('(7.0.6 AT4; #358) does not report a saved failure when the database rejects expiry', async () => {
  const failure = { message: 'Database unavailable' };
  const query = builder({ data: null, error: failure });
  (createServerSupabase as jest.Mock).mockReturnValue({ from: () => query });
  await expect(reconcileJob('S26_pdf_jobs', job, now)).rejects.toEqual(failure);
});

it('(7.0.6 AT1, AT4; #358) reports a lost status race without an unconditional write', async () => {
  const query = builder({ data: null, error: null });
  const supabase = { from: jest.fn(() => query) };
  expect(await writeJobStatus(supabase as never, 'S26_pdf_jobs', job.id, ['processing'], { status: 'complete' })).toBe(false);
  expect(query.in).toHaveBeenCalledWith('status', ['processing']);
  expect(query.update).toHaveBeenCalledTimes(1);
});
