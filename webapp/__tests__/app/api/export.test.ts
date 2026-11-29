/** @jest-environment node */
const mockAfter = jest.fn((callback: () => void) => callback());
jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body, init) => ({ status: init?.status ?? 200, json: async () => body })),
  },
  after: (callback: () => void) => mockAfter(callback),
}));

import { POST } from '@/app/api/export/route';
import { GET } from '@/app/api/export/status/[jobId]/route';
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import { processExportJob } from '@/lib/export/processExportJob';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));
jest.mock('@/lib/export/processExportJob', () => ({ processExportJob: jest.fn() }));
jest.mock('@/lib/s3/client', () => ({ s3Client: {} }));
jest.mock('@aws-sdk/client-s3', () => ({ GetObjectCommand: jest.fn((input) => ({ input })) }));
const mockGetSignedUrl = jest.fn();
jest.mock('@aws-sdk/s3-request-presigner', () => ({ getSignedUrl: (...args: unknown[]) => mockGetSignedUrl(...args) }));

const ADMIN = { id: 'admin-1', app_metadata: { role: 'admin', authenticated: true } };
const STEWARD = { id: 'steward-1', app_metadata: { role: 'steward', authenticated: true } };

// Every method returns the builder; awaiting it gives `result`.
function builder(result: unknown) {
  const b: Record<string, jest.Mock> & { then?: unknown } = {};
  for (const m of ['select', 'update', 'eq', 'in', 'lt', 'gte', 'limit', 'order', 'insert', 'single', 'maybeSingle']) b[m] = jest.fn(() => b);
  b.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return b;
}

function signIn(user: unknown) {
  (createClient as jest.Mock).mockResolvedValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }) },
  });
}

describe('POST /api/export (3.0.3)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (processExportJob as jest.Mock).mockResolvedValue(undefined);
  });

  it.each(['complete', 'fail'])('(3.0.3 AT1, AT2; #358) after tracks the job until it can %s', async (outcome) => {
    signIn(ADMIN);
    const from = jest.fn()
      .mockReturnValueOnce(builder({ data: [], error: null }))
      .mockReturnValueOnce(builder({ data: { id: 'job-1' }, error: null }));
    (createServerSupabase as jest.Mock).mockReturnValue({ from });
    let callback!: () => Promise<void>;
    mockAfter.mockImplementationOnce((work) => { callback = work as () => Promise<void>; });
    let finish!: () => void;
    let fail!: (error: Error) => void;
    (processExportJob as jest.Mock).mockReturnValueOnce(new Promise<void>((resolve, reject) => { finish = resolve; fail = reject; }));
    const logging = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect((await POST()).status).toBe(202);
      expect(processExportJob).not.toHaveBeenCalled();
      const work = callback();
      expect(work).toBeInstanceOf(Promise);
      const settled = jest.fn();
      void work.then(settled);
      await Promise.resolve();
      expect(settled).not.toHaveBeenCalled();
      if (outcome === 'complete') finish();
      else fail(new Error('Upload failed'));
      await work;
      expect(settled).toHaveBeenCalledTimes(1);
    } finally {
      logging.mockRestore();
    }
  });

  it('answers 401 when nobody is signed in', async () => {
    signIn(null);
    expect((await POST()).status).toBe(401);
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(3.0.3 AT1, AT2; #358) expires an abandoned job before allowing a new export', async () => {
    signIn(ADMIN);
    const old = { id: 'old', created_by: ADMIN.id, status: 'processing', created_at: '2026-01-01' };
    const expired = builder({ data: { ...old, status: 'failed' }, error: null });
    const insert = builder({ data: { id: 'new' }, error: null });
    const from = jest.fn().mockReturnValueOnce(builder({ data: [old], error: null }))
      .mockReturnValueOnce(expired).mockReturnValueOnce(insert);
    (createServerSupabase as jest.Mock).mockReturnValue({ from });
    expect((await POST()).status).toBe(202);
    expect(expired.update).toHaveBeenCalledWith(expect.objectContaining({ status: 'failed', finished_at: expect.any(String) }));
    expect(expired.eq).toHaveBeenCalledWith('created_by', ADMIN.id);
    expect(processExportJob).toHaveBeenCalledWith('new');
  });

  it.each([
    ['a steward', STEWARD],
    ['an admin whose approval was revoked', { ...ADMIN, app_metadata: { role: 'admin', authenticated: false } }],
  ])('answers 403 for %s and makes no job', async (_name, user) => {
    signIn(user);
    expect((await POST()).status).toBe(403);
    expect(createServerSupabase).not.toHaveBeenCalled();
    expect(processExportJob).not.toHaveBeenCalled();
  });

  it('makes a job for an admin, answers 202 and starts the zip job', async () => {
    signIn(ADMIN);
    const running = builder({ data: [], error: null });
    const insert = builder({ data: { id: 'job-1' }, error: null });
    const from = jest.fn().mockReturnValueOnce(running).mockReturnValueOnce(insert);
    (createServerSupabase as jest.Mock).mockReturnValue({ from });

    const response = await POST();

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ jobId: 'job-1' });
    expect(insert.insert).toHaveBeenCalledWith({ created_by: 'admin-1', status: 'pending' });
    expect(processExportJob).toHaveBeenCalledWith('job-1');
  });

  it('answers 409 and starts nothing while an export of this admin is running', async () => {
    signIn(ADMIN);
    const from = jest.fn().mockReturnValueOnce(builder({ data: [{ id: 'job-0', status: 'processing', created_at: new Date().toISOString() }], error: null }));
    (createServerSupabase as jest.Mock).mockReturnValue({ from });

    const response = await POST();

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'An export is already running.', jobId: 'job-0' });
    expect(from).toHaveBeenCalledTimes(1);
    expect(processExportJob).not.toHaveBeenCalled();
  });

  it('answers 500 when the job row cannot be saved', async () => {
    signIn(ADMIN);
    const from = jest.fn()
      .mockReturnValueOnce(builder({ data: [], error: null }))
      .mockReturnValueOnce(builder({ data: null, error: { message: 'boom' } }));
    (createServerSupabase as jest.Mock).mockReturnValue({ from });

    expect((await POST()).status).toBe(500);
    expect(processExportJob).not.toHaveBeenCalled();
  });
});

describe('GET /api/export/status/[jobId] (3.0.3)', () => {
  const jobId = '9b2d7c1e-3f4a-4b5c-8d6e-7f8091a2b3c4';
  const jobFolder = `exports/admin-1/${jobId}`;
  const params = (jobId: string) => ({ params: Promise.resolve({ jobId }) });

  function jobRow(row: unknown) {
    (createServerSupabase as jest.Mock).mockReturnValue({ from: jest.fn(() => builder({ data: row, error: null })) });
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSignedUrl.mockResolvedValue('https://s3.example.com/zip');
  });

  it('answers 401 when nobody is signed in', async () => {
    signIn(null);
    expect((await GET({} as Request, params(jobId))).status).toBe(401);
  });

  it('answers 404 for a job that does not exist', async () => {
    signIn(ADMIN);
    jobRow(null);
    expect((await GET({} as Request, params(jobId))).status).toBe(404);
  });

  it('(#685) rejects an invalid job ID before reading export jobs', async () => {
    signIn(ADMIN);
    jobRow(null);
    const response = await GET(new Request('http://localhost/api/export/status/invalid-id'), params('invalid-id'));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Enter a valid export job ID.' });
    expect(createServerSupabase).not.toHaveBeenCalled();
    expect(mockGetSignedUrl).not.toHaveBeenCalled();
  });

  it('(#685) answers 500 for a database failure without signing a download', async () => {
    signIn(ADMIN);
    (createServerSupabase as jest.Mock).mockReturnValue({
      from: jest.fn(() => builder({ data: null, error: { message: 'Database unavailable' } })),
    });
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const response = await GET({} as Request, params(jobId));
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: 'The export status could not be read. Try again.' });
      expect(mockGetSignedUrl).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it.each([
    ['did not start the job', 'steward-1'],
    ['started the job as an Admin and is now a steward', 'admin-1'],
  ])('(3.0.3 AT1) answers 403 with no read and no link for an approved steward who %s', async (_case, id) => {
    signIn({ ...STEWARD, id });
    jobRow({ status: 'complete', storage_path: `${jobFolder}/x.zip`, error: null, created_by: 'admin-1' });

    const response = await GET({} as Request, params(jobId));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Forbidden' });
    expect(createServerSupabase).not.toHaveBeenCalled();
    expect(mockGetSignedUrl).not.toHaveBeenCalled();
  });

  it('(3.0.3 AT1; upload-audit AT2) gives an admin a ZIP attachment URL for a finished job', async () => {
    signIn({ ...ADMIN, id: 'admin-2' });
    jobRow({ id: jobId, status: 'complete', storage_path: `${jobFolder}/x.zip`, error: null, created_by: 'admin-1' });

    const body = await (await GET({} as Request, params(jobId))).json();

    expect(body).toEqual({ status: 'complete', downloadUrl: 'https://s3.example.com/zip' });
    expect(mockGetSignedUrl).toHaveBeenCalledWith(expect.anything(),
      expect.objectContaining({ input: expect.objectContaining({
        Key: `${jobFolder}/x.zip`,
        ResponseContentType: 'application/zip', ResponseContentDisposition: 'attachment',
      }) }),
      { expiresIn: 3600 });
  });

  it.each([
    'inspections/hidden/photo.jpg',
    `pdf-exports/admin-1/${jobId}/report.pdf`,
    `exports/admin-2/${jobId}/x.zip`,
    'exports/admin-1/job-2/x.zip',
    `${jobFolder}-other/x.zip`,
    `${jobFolder}/../job-2/x.zip`,
    `${jobFolder}/%2e%2e%2fx.zip`,
    `${jobFolder}/x\\other.zip`,
    `${jobFolder}/`,
  ])('(3.0.3 AT1, AT2) refuses a completed export with key %s', async (storagePath) => {
    signIn(ADMIN);
    jobRow({ id: jobId, status: 'complete', storage_path: storagePath, created_by: ADMIN.id });
    const response = await GET({} as Request, params(jobId));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Forbidden' });
    expect(mockGetSignedUrl).not.toHaveBeenCalled();
  });

  it.each([
    { role: 'admin', authenticated: false },
    { role: 'steward', authenticated: false },
    { role: 'unknown', authenticated: true },
  ])('(3.0.3 AT1) refuses a creator without approved access: %j', async (metadata) => {
    signIn({ id: ADMIN.id, app_metadata: metadata });
    const response = await GET({} as Request, params(jobId));
    expect(response.status).toBe(403);
    expect(createServerSupabase).not.toHaveBeenCalled();
    expect(mockGetSignedUrl).not.toHaveBeenCalled();
  });

  it('shows the reason when the job failed, with no link', async () => {
    signIn(ADMIN);
    jobRow({ status: 'failed', storage_path: null, error: 'These files could not be read: images/a.jpg.', created_by: 'admin-1' });

    expect(await (await GET({} as Request, params(jobId))).json()).toEqual({
      status: 'failed',
      error: 'These files could not be read: images/a.jpg.',
    });
    expect(mockGetSignedUrl).not.toHaveBeenCalled();
  });
});
