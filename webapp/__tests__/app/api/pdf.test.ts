import { POST } from '@/app/api/pdf/route';
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import { processPdfJob } from '@/lib/pdf/processPdfJob';
import { after, NextRequest } from 'next/server';

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body, init) => ({
      status: init?.status ?? 200,
      json: async () => body,
    })),
  },
  after: jest.fn((cb: () => void) => cb()), // run immediately in tests
}));

jest.mock('@/utils/supabase/server', () => ({
  createClient: jest.fn(),
  createServerSupabase: jest.fn(),
}));

jest.mock('@/lib/pdf/processPdfJob', () => ({
  processPdfJob: jest.fn(),
}));

function makeRequest(body: unknown): NextRequest {
  return {
    json: jest.fn().mockResolvedValue(body),
  } as unknown as NextRequest;
}

describe('POST /api/pdf', () => {
  const mockGetUser = jest.fn();
  const mockJobSingle = jest.fn();
  const mockJobSelect = jest.fn(() => ({ single: mockJobSingle }));
  const mockJobInsert = jest.fn(() => ({ select: mockJobSelect }));
  const mockSessionFrom = jest.fn();
  const mockResponseMaybeSingle = jest.fn();
  const mockResponseEq = jest.fn(() => ({ maybeSingle: mockResponseMaybeSingle }));
  const mockSelectedLimit = jest.fn();
  const mockSelectedIs = jest.fn(() => ({ limit: mockSelectedLimit }));
  const mockSelectedIn = jest.fn(() => ({ is: mockSelectedIs }));
  const mockResponseSelect = jest.fn(() => ({ eq: mockResponseEq, in: mockSelectedIn }));
  const mockServiceFrom = jest.fn((table: string) => table === 'S26_pdf_jobs'
    ? { insert: mockJobInsert } : { select: mockResponseSelect });

  const stewardUser = { id: 'u1', app_metadata: { role: 'steward', authenticated: true } };

  beforeEach(() => {
    jest.clearAllMocks();

    (createClient as jest.Mock).mockResolvedValue({
      auth: { getUser: mockGetUser },
      from: mockSessionFrom,
    });

    (createServerSupabase as jest.Mock).mockReturnValue({
      from: mockServiceFrom,
    });

    mockJobSingle.mockResolvedValue({
      data: { id: 'job-123' },
      error: null,
    });

    mockResponseMaybeSingle.mockResolvedValue({
      data: { user_id: 'u1' },
      error: null,
    });
    mockSelectedLimit.mockResolvedValue({ data: [{ id: 13 }], error: null });

    (processPdfJob as jest.Mock).mockResolvedValue(undefined);
  });

  it.each(['complete', 'fail'])('(7.0.6 AT1, AT4; #358) after tracks the job until it can %s', async (outcome) => {
    let callback!: () => Promise<void>;
    (after as jest.Mock).mockImplementationOnce((work) => { callback = work; });
    let finish!: () => void;
    let fail!: (error: Error) => void;
    const processing = new Promise<void>((resolve, reject) => { finish = resolve; fail = reject; });
    (processPdfJob as jest.Mock).mockReturnValueOnce(processing);
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1', app_metadata: { role: 'admin', authenticated: true } } } });
    const logging = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const response = await POST(makeRequest({ mode: 'multi-site', siteNames: ['Elk Island'] }));
      expect(response.status).toBe(202);
      expect(processPdfJob).not.toHaveBeenCalled();
      const work = callback();
      expect(work).toBeInstanceOf(Promise);
      const settled = jest.fn();
      void work.then(settled);
      await Promise.resolve();
      expect(settled).not.toHaveBeenCalled();
      if (outcome === 'complete') finish();
      else fail(new Error('Render failed'));
      await work;
      expect(settled).toHaveBeenCalledTimes(1);
    } finally {
      logging.mockRestore();
    }
  });

  it.each([[''], [null], [42], [{}]])('(7.0.6 AT1; #358) refuses an invalid site name: %j', async (siteName) => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1', app_metadata: { role: 'admin', authenticated: true } } } });
    const logging = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect((await POST(makeRequest({ mode: 'multi-site', siteNames: [siteName] }))).status).toBe(400);
      expect(mockJobInsert).not.toHaveBeenCalled();
      expect(processPdfJob).not.toHaveBeenCalled();
    } finally {
      logging.mockRestore();
    }
  });

  // ── Auth Tests ──

  it('returns 401 if user is not authenticated', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const res = await POST(makeRequest({ mode: 'site', siteName: 'Test' }));
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body).toEqual({ error: 'Unauthorized' });
  });

  it('returns 401 if auth throws an error', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'Auth failed' },
    });

    const res = await POST(makeRequest({ mode: 'site', siteName: 'Test' }));
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body).toEqual({ error: 'Unauthorized' });
  });

  it('returns 403 if user is not admin (7.0.6 AT3, 7.0.7 AT4)', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'user' } } },
      error: null,
    });

    const res = await POST(makeRequest({ mode: 'site', siteName: 'Test' }));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/admin/i);
  });

  it('returns 403 for an admin whose approval was revoked', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: false } } },
      error: null,
    });

    const res = await POST(makeRequest({ mode: 'site', siteName: 'Test' }));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/admin/i);
    expect(mockSessionFrom).not.toHaveBeenCalled();
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(#685) returns 400 if request body has no mode', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    const res = await POST(makeRequest({}));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toMatch(/mode/i);
  });

  it('(#685) returns 400 for single mode without responseId', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    const res = await POST(makeRequest({ mode: 'single' }));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toMatch(/responseId/i);
  });

  it('(#685) returns 400 for site mode without siteName', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    const res = await POST(makeRequest({ mode: 'site' }));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toMatch(/siteName/i);
  });

  it('(#685) returns 400 for multi-site mode without siteNames', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    const res = await POST(makeRequest({ mode: 'multi-site' }));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toMatch(/siteNames/i);
  });

  it('(#685) returns 400 for multi-site mode with empty siteNames array', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    const res = await POST(makeRequest({ mode: 'multi-site', siteNames: [] }));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toMatch(/siteNames/i);
  });

  it('(#685) returns 400 for invalid mode', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    const res = await POST(makeRequest({ mode: 'invalid' }));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toMatch(/invalid mode/i);
  });

  it('(#685) rejects invalid JSON before a job is created', async () => {
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });
    const request = new Request('https://app.test/api/pdf', { method: 'POST', body: '{' });

    const response = await POST(request as NextRequest);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'The body must be JSON.' });
    expect(createServerSupabase).not.toHaveBeenCalled();
    expect(mockJobInsert).not.toHaveBeenCalled();
  });

  it.each([-1, 1.5])('(#685) rejects an invalid report id %s before a job is created', async (responseId) => {
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });
    const response = await POST(makeRequest({ mode: 'single', responseId }));
    expect(response.status).toBe(400);
    expect(createServerSupabase).not.toHaveBeenCalled();
    expect(mockJobInsert).not.toHaveBeenCalled();
  });

  // ── Job Creation Tests (replaces the old "returns PDF" tests) ──

  it('(7.0.1 AT1) creates a pending job with the service role for an approved admin', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    const res = await POST(makeRequest({ mode: 'single', responseId: 42 }));
    const body = await res.json();

    expect(res.status).toBe(202);
    expect(body).toEqual({ jobId: 'job-123' });
    expect(mockServiceFrom).toHaveBeenCalledWith('S26_pdf_jobs');
    expect(mockSessionFrom).not.toHaveBeenCalled();
    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'pending',
        mode: 'single',
        created_by: 'u1',
        request_payload: expect.objectContaining({ mode: 'single', responseId: 42 }),
      })
    );
  });

  it('creates a job for valid site mode request', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    const res = await POST(makeRequest({ mode: 'site', siteName: 'Elk Island' }));
    const body = await res.json();

    expect(res.status).toBe(202);
    expect(body).toEqual({ jobId: 'job-123' });
    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'site',
        request_payload: expect.objectContaining({ siteName: 'Elk Island' }),
      })
    );
  });

  it.each(['steward', 'admin'])('(7.0.1 AT1, AT2) ignores client job fields for an approved %s', async (role) => {
    mockGetUser.mockResolvedValue({ data: { user: {
      id: 'u1', app_metadata: { role, authenticated: true },
    } } });

    const response = await POST(makeRequest({
      mode: 'single', responseId: 42, created_by: 'other-user', status: 'complete',
      storage_path: 'inspections/hidden/photo.jpg', error: 'client message',
    }));

    expect(response.status).toBe(202);
    expect(mockSessionFrom).not.toHaveBeenCalled();
    expect(mockServiceFrom).toHaveBeenCalledWith('S26_pdf_jobs');
    expect(mockJobInsert).toHaveBeenCalledWith({
      status: 'pending', mode: 'single', created_by: 'u1',
      request_payload: { mode: 'single', responseId: 42, options: expect.any(Object) },
    });
  });

  it('(7.0.6 AT1, AT3) creates a job for a valid Admin multi-site request', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    const res = await POST(
      makeRequest({ mode: 'multi-site', siteNames: ['Site A', 'Site B'] })
    );
    const body = await res.json();

    expect(res.status).toBe(202);
    expect(body).toEqual({ jobId: 'job-123' });
    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'multi-site',
        request_payload: expect.objectContaining({ siteNames: ['Site A', 'Site B'] }),
      })
    );
  });

  it('US 7.0.6 AT1: accepts an admin multi-site export of more than 50 sites', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'admin-1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });
    const siteNames = Array.from({ length: 60 }, (_, i) => `Site ${i}`);

    const res = await POST(makeRequest({ mode: 'multi-site', siteNames }));

    expect(res.status).toBe(202);
    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({ request_payload: expect.objectContaining({ siteNames }) })
    );
  });

  it('(F006 AT2) accepts an explicit report selection and passes it to the job', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1', app_metadata: { role: 'admin', authenticated: true } } } });
    const res = await POST(makeRequest({ mode: 'site', siteName: 'Elk Island', options: { selectedResponseIds: [13] } }));
    expect(res.status).toBe(202);
    expect(mockResponseSelect).toHaveBeenCalledWith('id');
    expect(mockSelectedIn).toHaveBeenCalledWith('id', [13]);
    expect(mockJobInsert).toHaveBeenCalledWith(expect.objectContaining({
      request_payload: expect.objectContaining({ options: expect.objectContaining({ selectedResponseIds: [13] }) }),
    }));
  });

  it.each([[[]], [[0]], [['13']], [null]])('(F006 AT2) refuses a bad report selection %j before queuing', async (selectedResponseIds) => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1', app_metadata: { role: 'admin', authenticated: true } } } });
    const res = await POST(makeRequest({ mode: 'site', siteName: 'Elk Island', options: { selectedResponseIds } }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Select at least one valid inspection.' });
    expect(mockServiceFrom).not.toHaveBeenCalled();
    expect(mockJobInsert).not.toHaveBeenCalled();
    expect(processPdfJob).not.toHaveBeenCalled();
  });

  it('(F006 AT2, S5-PDF-13) rejects a selection of unknown IDs before queuing', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1', app_metadata: { role: 'admin', authenticated: true } } } });
    mockSelectedLimit.mockResolvedValueOnce({ data: [], error: null });

    const res = await POST(makeRequest({ mode: 'multi-site', siteNames: ['Elk Island'], options: { selectedResponseIds: [999] } }));

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Select at least one valid inspection.' });
    expect(mockJobInsert).not.toHaveBeenCalled();
    expect(processPdfJob).not.toHaveBeenCalled();
  });

  it('(F006 AT2, S5-PDF-13) refuses an archived-only selection before queuing', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1', app_metadata: { role: 'admin', authenticated: true } } } });
    mockSelectedIs.mockImplementationOnce(() => ({
      limit: jest.fn().mockResolvedValue({ data: [], error: null }),
    }));

    const response = await POST(makeRequest({ mode: 'multi-site', siteNames: ['Elk Island'], options: { selectedResponseIds: [13] } }));

    expect(mockSelectedIn).toHaveBeenCalledWith('id', [13]);
    expect(mockSelectedIs).toHaveBeenCalledWith('archived_at', null);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Select at least one valid inspection.' });
    expect(mockJobInsert).not.toHaveBeenCalled();
    expect(after).not.toHaveBeenCalled();
  });

  it('(F004a AT2, S5-PDF-07) accepts an existing disabled report in a large mixed selection', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1', app_metadata: { role: 'admin', authenticated: true } } } });
    const missingIds = Array.from({ length: 100 }, (_, index) => 1000 + index);
    const selectedResponseIds = [...missingIds, 13];
    mockSelectedLimit.mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [{ id: 13, is_active: false }], error: null });

    const res = await POST(makeRequest({ mode: 'multi-site', siteNames: ['Elk Island'], options: { selectedResponseIds } }));

    expect(res.status).toBe(202);
    expect(mockSelectedIn.mock.calls).toEqual([['id', missingIds], ['id', [13]]]);
    expect(mockJobInsert).toHaveBeenCalledWith(expect.objectContaining({
      request_payload: expect.objectContaining({ options: expect.objectContaining({ selectedResponseIds }) }),
    }));
  });

  it('(F006 AT2, S5-PDF-13) returns a retryable error without queuing when the selection read fails', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1', app_metadata: { role: 'admin', authenticated: true } } } });
    mockSelectedLimit.mockResolvedValueOnce({ data: null, error: { message: 'Database unavailable' } });
    const logging = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const res = await POST(makeRequest({ mode: 'site', siteName: 'Elk Island', options: { selectedResponseIds: [13] } }));

      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({ error: 'Could not check selected inspections. Try again.' });
      expect(mockJobInsert).not.toHaveBeenCalled();
      expect(processPdfJob).not.toHaveBeenCalled();
    } finally {
      logging.mockRestore();
    }
  });

  it('US 7.0.6 AT3: refuses a steward bulk export of more than 50 reports and creates no job', async () => {
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });
    const siteNames = Array.from({ length: 60 }, (_, i) => `Site ${i}`);
    const selectedResponseIds = Array.from({ length: 60 }, (_, i) => i + 1);

    const multiSite = await POST(makeRequest({ mode: 'multi-site', siteNames }));
    const site = await POST(
      makeRequest({ mode: 'site', siteName: 'Elk Island', options: { selectedResponseIds } })
    );

    expect(multiSite.status).toBe(403);
    expect(site.status).toBe(403);
    expect(mockJobInsert).not.toHaveBeenCalled();
    expect(processPdfJob).not.toHaveBeenCalled();
  });

  it('kicks off processPdfJob with the created jobId', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    await POST(makeRequest({ mode: 'site', siteName: 'Elk Island' }));

    expect(processPdfJob).toHaveBeenCalledWith('job-123');
  });

  // ── Steward Access Tests ──

  it('allows an approved steward to export a SIR they submitted (7.0.1 AT1)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });
    mockResponseMaybeSingle.mockResolvedValue({ data: { user_id: 'u1' }, error: null });

    const res = await POST(makeRequest({ mode: 'single', responseId: 42 }));
    const body = await res.json();

    expect(res.status).toBe(202);
    expect(body).toEqual({ jobId: 'job-123' });
    expect(mockServiceFrom).toHaveBeenCalledWith('form_responses');
    expect(mockResponseEq).toHaveBeenCalledWith('id', 42);
    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'pending',
        mode: 'single',
        created_by: 'u1',
        request_payload: expect.objectContaining({ mode: 'single', responseId: 42 }),
      })
    );
    expect(processPdfJob).toHaveBeenCalledWith('job-123');
  });

  it('(F004a AT1 failure) refuses a steward export of a disabled report', async () => {
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });
    mockResponseMaybeSingle.mockResolvedValue({ data: { user_id: 'u1', is_active: false }, error: null });

    const res = await POST(makeRequest({ mode: 'single', responseId: 42 }));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/only admins can export a disabled report/i);
    expect(mockJobInsert).not.toHaveBeenCalled();
  });

  it('returns 403 when a steward requests a SIR submitted by someone else (7.0.1 AT2)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });
    mockResponseMaybeSingle.mockResolvedValue({ data: { user_id: 'other-user' }, error: null });

    const res = await POST(makeRequest({ mode: 'single', responseId: 42 }));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/only export reports you submitted/i);
    expect(mockJobInsert).not.toHaveBeenCalled();
    expect(processPdfJob).not.toHaveBeenCalled();
  });

  it('returns 403 when a steward requests a SIR that does not exist (7.0.1 AT2)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });
    mockResponseMaybeSingle.mockResolvedValue({ data: null, error: null });

    const res = await POST(makeRequest({ mode: 'single', responseId: 999 }));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/only export reports you submitted/i);
    expect(mockJobInsert).not.toHaveBeenCalled();
  });

  it('US 7.0.7 AT4: returns 403 when a steward export hides fields', async () => {
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });

    const res = await POST(
      makeRequest({ mode: 'single', responseId: 42, options: { hiddenQuestionIds: [3] } })
    );
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/only admins can hide fields/i);
    expect(mockJobInsert).not.toHaveBeenCalled();
    expect(processPdfJob).not.toHaveBeenCalled();
  });

  it('returns 403 when a steward requests site mode (7.0.1 AT2, 7.0.6 AT3)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });

    const res = await POST(makeRequest({ mode: 'site', siteName: 'Elk Island' }));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/only export their own reports/i);
    expect(mockJobInsert).not.toHaveBeenCalled();
    expect(mockServiceFrom).not.toHaveBeenCalled();
  });

  it('returns 403 when a steward requests multi-site mode (7.0.1 AT2, 7.0.6 AT3)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });

    const res = await POST(makeRequest({ mode: 'multi-site', siteNames: ['Site A', 'Site B'] }));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/only export their own reports/i);
    expect(mockJobInsert).not.toHaveBeenCalled();
  });

  it('returns 403 for a steward whose approval was revoked (7.0.1 AT2)', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'steward', authenticated: false } } },
      error: null,
    });

    const res = await POST(makeRequest({ mode: 'single', responseId: 42 }));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/steward or admin/i);
    expect(mockSessionFrom).not.toHaveBeenCalled();
    expect(mockServiceFrom).not.toHaveBeenCalled();
  });

  // ── Options Validation Tests (unchanged logic, still checked via request_payload) ──

  it('applies default options when none provided', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    await POST(makeRequest({ mode: 'site', siteName: 'Test' }));

    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        request_payload: expect.objectContaining({
          options: expect.objectContaining({
            includeImages: false,
            includeCoverPage: true,
            includeNaturalnessSummary: true,
            sortOrder: 'newest',
            pageSize: 'LETTER',
            maxImagesPerInspection: 5,
          }),
        }),
      })
    );
  });

  it('clamps invalid maxImagesPerInspection to default', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    await POST(
      makeRequest({
        mode: 'site',
        siteName: 'Test',
        options: { maxImagesPerInspection: 999 },
      })
    );

    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        request_payload: expect.objectContaining({
          options: expect.objectContaining({ maxImagesPerInspection: 5 }),
        }),
      })
    );
  });

  it('resets invalid pageSize to LETTER', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    await POST(
      makeRequest({
        mode: 'site',
        siteName: 'Test',
        options: { pageSize: 'LEGAL' },
      })
    );

    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        request_payload: expect.objectContaining({
          options: expect.objectContaining({ pageSize: 'LETTER' }),
        }),
      })
    );
  });

  it('resets invalid sortOrder to newest', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    await POST(
      makeRequest({
        mode: 'site',
        siteName: 'Test',
        options: { sortOrder: 'random' },
      })
    );

    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        request_payload: expect.objectContaining({
          options: expect.objectContaining({ sortOrder: 'newest' }),
        }),
      })
    );
  });

  it('merges user options with defaults', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    await POST(
      makeRequest({
        mode: 'site',
        siteName: 'Test',
        options: {
          includeImages: true,
          pageSize: 'A4',
          sortOrder: 'oldest',
          includeEmptyAnswers: true,
        },
      })
    );

    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        request_payload: expect.objectContaining({
          options: expect.objectContaining({
            includeImages: true,
            pageSize: 'A4',
            sortOrder: 'oldest',
            includeEmptyAnswers: true,
            includeCoverPage: true,
            includeNaturalnessSummary: true,
            hiddenQuestionIds: [],
          }),
        }),
      })
    );
  });

  it('drops hidden question ids that are not integers (7.0.7 AT2)', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });

    await POST(
      makeRequest({
        mode: 'multi-site',
        siteNames: ['A'],
        options: { hiddenQuestionIds: [2, 'email', 3.5, 4] },
      })
    );

    expect(mockJobInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        request_payload: expect.objectContaining({
          options: expect.objectContaining({
            hiddenQuestionIds: [2, 4],
          }),
        }),
      })
    );
  });

  // ── Error Handling ──

  it('returns 500 when job insert fails', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } },
      error: null,
    });
    mockJobSingle.mockResolvedValue({ data: null, error: { message: 'Insert failed' } });

    const res = await POST(makeRequest({ mode: 'site', siteName: 'Test' }));
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body.error).toMatch(/failed to create export job/i);
  });
});
