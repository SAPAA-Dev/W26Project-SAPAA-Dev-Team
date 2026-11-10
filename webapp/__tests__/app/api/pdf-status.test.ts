import { GET } from '@/app/api/pdf/status/[jobId]/route';
import { GET as listJobs, maxDuration } from '@/app/api/pdf/route';
import { maxDuration as zipDuration } from '@/app/api/export/route';
import { EXPORT_JOB_DURATION_SECONDS, EXPORT_JOB_STALE_AFTER_MS, EXPORT_TIMEOUT_MESSAGE } from '@/lib/export/jobStatus';
import { createClient, createServerSupabase } from '@/utils/supabase/server';

jest.mock('@/lib/pdf/processPdfJob', () => ({ processPdfJob: jest.fn() }));
jest.mock('@/lib/export/processExportJob', () => ({ processExportJob: jest.fn() }));

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body, init) => ({
      status: init?.status ?? 200,
      json: async () => body,
    })),
  },
}));

jest.mock('@/utils/supabase/server', () => ({
  createClient: jest.fn(),
  createServerSupabase: jest.fn(),
}));

const mockGetSignedUrl = jest.fn();
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({})),
  GetObjectCommand: jest.fn().mockImplementation((input) => ({ input })),
}));
jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: (...args: unknown[]) => mockGetSignedUrl(...args),
}));

function makeParams(jobId: string) {
  return { params: Promise.resolve({ jobId }) };
}

describe('GET /api/pdf/status/[jobId]', () => {
  const mockGetUser = jest.fn();
  const mockSingle = jest.fn();
  const mockEq = jest.fn(() => ({ single: mockSingle }));
  const mockSelect = jest.fn(() => ({ eq: mockEq }));
  const mockFrom = jest.fn(() => ({ select: mockSelect }));

  beforeEach(() => {
    jest.clearAllMocks();

    (createClient as jest.Mock).mockResolvedValue({
      auth: { getUser: mockGetUser },
      from: mockFrom,
    });

    mockGetSignedUrl.mockResolvedValue('https://s3.example.com/signed-download-url');
  });

  it('returns 401 if user is not authenticated', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    const res = await GET({} as Request, makeParams('job-1'));
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body).toEqual({ error: 'Unauthorized' });
  });

  it('returns 404 if the job does not exist', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({ data: null, error: { message: 'not found' } });

    const res = await GET({} as Request, makeParams('missing-job'));
    const body = await res.json();

    expect(res.status).toBe(404);
    expect(body).toEqual({ error: 'Job not found' });
  });

  it('returns 403 when the job belongs to another user (7.0.1 AT2)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({
      data: { status: 'complete', storage_path: 'pdf-exports/u2/job-1/report.pdf', error: null, created_by: 'u2' },
      error: null,
    });

    const res = await GET({} as Request, makeParams('job-1'));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body).toEqual({ error: 'Forbidden' });
    expect(mockGetSignedUrl).not.toHaveBeenCalled();
  });

  it('returns a signed download URL when job is complete', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({
      data: { status: 'complete', storage_path: 'pdf-exports/u1/job-1/report.pdf', error: null, created_by: 'u1' },
      error: null,
    });

    const res = await GET({} as Request, makeParams('job-1'));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual({
      status: 'complete',
      downloadUrl: 'https://s3.example.com/signed-download-url',
    });
    expect(mockGetSignedUrl).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        input: expect.objectContaining({ Key: 'pdf-exports/u1/job-1/report.pdf' }),
      }),
      { expiresIn: 3600 }
    );
  });

  it('returns status without a download URL when job is pending', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({
      data: { status: 'pending', storage_path: null, error: null, created_by: 'u1' },
      error: null,
    });

    const res = await GET({} as Request, makeParams('job-1'));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual({ status: 'pending', error: null });
    expect(mockGetSignedUrl).not.toHaveBeenCalled();
  });

  it('returns status without a download URL when job is processing', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({
      data: { status: 'processing', storage_path: null, error: null, created_by: 'u1' },
      error: null,
    });

    const res = await GET({} as Request, makeParams('job-1'));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual({ status: 'processing', error: null });
  });

  it('returns the error message when job has failed', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({
      data: { status: 'failed', storage_path: null, error: 'Render failed', created_by: 'u1' },
      error: null,
    });

    const res = await GET({} as Request, makeParams('job-1'));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual({ status: 'failed', error: 'Render failed' });
  });

  it('does not attempt to sign a URL if status is complete but storage_path is missing', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({
      data: { status: 'complete', storage_path: null, error: null, created_by: 'u1' },
      error: null,
    });

    const res = await GET({} as Request, makeParams('job-1'));
    const body = await res.json();

    expect(mockGetSignedUrl).not.toHaveBeenCalled();
    expect(body).toEqual({ status: 'complete', error: null });
  });

  it('(7.0.6 AT1, AT4; #358) saves an abandoned job as failed before returning its status', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    const job = { id: 'job-1', created_at: new Date(Date.now() - EXPORT_JOB_STALE_AFTER_MS - 1000).toISOString(),
      status: 'processing', created_by: 'u1', storage_path: null, error: null };
    mockSingle.mockResolvedValue({ data: job, error: null });
    const update = recoveryBuilder({ data: { ...job, status: 'failed', error: EXPORT_TIMEOUT_MESSAGE }, error: null });
    (createServerSupabase as jest.Mock).mockReturnValue({ from: () => update });
    const response = await GET({} as Request, makeParams('job-1'));
    expect(await response.json()).toEqual({ status: 'failed', error: EXPORT_TIMEOUT_MESSAGE });
    expect(update.eq).toHaveBeenCalledWith('created_by', 'u1');
    expect(mockGetSignedUrl).not.toHaveBeenCalled();
  });

  it('(7.0.1 AT2; #358) does not reconcile an expired job of another user', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({ data: { id: 'job-2', created_by: 'u2', created_at: '2026-01-01', status: 'processing' }, error: null });
    expect((await GET({} as Request, makeParams('job-2'))).status).toBe(403);
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(7.0.6 AT4; #358) returns 503 when it cannot save a recovered status', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({ data: { id: 'job-1', created_by: 'u1', created_at: '2026-01-01', status: 'processing' }, error: null });
    (createServerSupabase as jest.Mock).mockReturnValue({ from: () => recoveryBuilder({ data: null, error: { message: 'private database details' } }) });
    const logging = jest.spyOn(console, 'error').mockImplementation(() => {});
    const response = await GET({} as Request, makeParams('job-1'));
    expect(response.status).toBe(503);
    expect(JSON.stringify(await response.json())).not.toContain('private database details');
    logging.mockRestore();
  });
});

function recoveryBuilder(result: unknown) {
  const query: Record<string, jest.Mock> & { then?: unknown } = {};
  for (const method of ['select', 'update', 'eq', 'in', 'lt', 'order', 'limit']) query[method] = jest.fn(() => query);
  query.maybeSingle = jest.fn().mockResolvedValue(result);
  query.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return query;
}

describe('GET /api/pdf (#358)', () => {
  beforeEach(() => jest.clearAllMocks());

  function session(user: unknown, result: unknown) {
    const query = recoveryBuilder(result);
    (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: async () => ({ data: { user }, error: null }) }, from: () => query });
    return query;
  }

  it('(7.0.6 AT1; #358) keeps both route durations equal to the recovery budget', () => {
    expect(maxDuration).toBe(EXPORT_JOB_DURATION_SECONDS);
    expect(zipDuration).toBe(EXPORT_JOB_DURATION_SECONDS);
  });

  it('(7.0.1 AT2; #358) refuses a signed-out list request before a privileged write', async () => {
    const query = session(null, { data: [], error: null });
    expect((await listJobs()).status).toBe(401);
    expect(query.select).not.toHaveBeenCalled();
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(7.0.1 AT2; 7.0.6 AT1; #358) limits the list to the caller and preserves a completed download', async () => {
    const expected = { id: 'finished', created_by: 'u1', created_at: '2026-01-01', status: 'complete', mode: 'single', request_payload: { responseId: 1 }, error: null };
    const completed = { ...expected, storage_path: 'existing.pdf' };
    const query = session({ id: 'u1' }, { data: [completed], error: null });
    expect(await (await listJobs()).json()).toEqual({ jobs: [expected] });
    expect(query.eq).toHaveBeenCalledWith('created_by', 'u1');
    expect(query.limit).toHaveBeenCalledWith(20);
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(7.0.6 AT1, AT4; #358) reconciles the list without a separate per-job status request', async () => {
    const pending = { id: 'old', created_by: 'u1', created_at: '2026-01-01', status: 'pending', mode: 'single', request_payload: { responseId: 1 } };
    session({ id: 'u1' }, { data: [pending], error: null });
    const expired = { ...pending, status: 'failed', error: EXPORT_TIMEOUT_MESSAGE };
    (createServerSupabase as jest.Mock).mockReturnValue({ from: () => recoveryBuilder({ data: { ...expired, storage_path: 'existing.pdf', finished_at: null }, error: null }) });
    expect(await (await listJobs()).json()).toEqual({ jobs: [expired] });
  });

  it('(7.0.6 AT4; #358) returns an error instead of an empty list when the read fails', async () => {
    session({ id: 'u1' }, { data: null, error: { message: 'Database unavailable' } });
    expect((await listJobs()).status).toBe(503);
  });
});
