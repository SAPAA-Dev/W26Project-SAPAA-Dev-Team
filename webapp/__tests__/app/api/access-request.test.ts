jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    })),
  },
}));

import { POST } from '@/app/api/access-request/route';
import { createClient, createServerSupabase } from '@/utils/supabase/server';

jest.mock('@/utils/supabase/server', () => ({
  createClient: jest.fn(),
  createServerSupabase: jest.fn(),
}));

const userId = '11111111-1111-1111-1111-111111111111';
const user = { id: userId, email: 'Applicant@Example.com', app_metadata: { authenticated: false } };
const saved = {
  request_id: 7,
  request_status: 'pending',
  request_created_at: '2026-11-06T12:00:00.000Z',
  already_submitted: false,
};

function validBody(overrides: Record<string, unknown> = {}) {
  return {
    fullName: '  Jamie Rivera  ',
    phone: '  780-555-0100  ',
    reason: 'Current SAPAA Member',
    otherDetails: '',
    acceptedTermOne: true,
    acceptedTermTwo: true,
    termsVersion: 1,
    ...overrides,
  };
}

function makeRequest(body?: unknown) {
  return {
    json: async () => {
      if (body === undefined) throw new Error('no body');
      return body;
    },
  } as unknown as Parameters<typeof POST>[0];
}

describe('/api/access-request (US 5.0.6)', () => {
  const getUser = jest.fn();
  const rpc = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (createClient as jest.Mock).mockResolvedValue({ auth: { getUser } });
    (createServerSupabase as jest.Mock).mockReturnValue({ rpc });
    getUser.mockResolvedValue({ data: { user }, error: null });
    rpc.mockResolvedValue({ data: [saved], error: null });
  });

  it('(5.0.6 AT4) saves the accepted version with the session identity', async () => {
    const response = await POST(makeRequest(validBody()));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      request: { status: 'pending', createdAt: saved.request_created_at },
      alreadySubmitted: false,
    });
    expect(rpc).toHaveBeenCalledWith('submit_access_request', {
      expected_version: 1,
      applicant_user_id: userId,
      applicant_email: 'applicant@example.com',
      applicant_full_name: 'Jamie Rivera',
      applicant_phone: null,
      applicant_reason: 'Current SAPAA Member',
      applicant_other_details: null,
    });
  });

  it('does not accept a form from an account the admin rejected (5.0.9 AT2)', async () => {
    getUser.mockResolvedValue({
      data: { user: { ...user, app_metadata: { ...user.app_metadata, access_rejected: true } } },
      error: null,
    });
    const response = await POST(makeRequest(validBody()));
    expect(response.status).toBe(403);
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    ['no reason', { reason: '' }],
    ['one term', { acceptedTermTwo: false }],
    ['no terms', { acceptedTermOne: false, acceptedTermTwo: false }],
    ['no displayed version', { termsVersion: undefined }],
    ['a long name', { fullName: 'a'.repeat(201) }],
    ['long other details', { otherDetails: 'a'.repeat(2001) }],
  ])('(5.0.6 AT4) refuses %s without a database write', async (_label, overrides) => {
    const response = await POST(makeRequest(validBody(overrides)));
    expect(response.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT5) accepts no other details', async () => {
    const response = await POST(makeRequest(validBody({ otherDetails: '' })));
    expect(response.status).toBe(201);
    expect(rpc).toHaveBeenCalledWith('submit_access_request', expect.objectContaining({
      applicant_other_details: null,
    }));
  });

  it('(5.0.5 AT1) drops a phone value sent by an old client', async () => {
    const response = await POST(makeRequest(validBody({ phone: '1'.repeat(41) })));
    expect(response.status).toBe(201);
    expect(rpc).toHaveBeenCalledWith('submit_access_request', expect.objectContaining({
      applicant_phone: null,
      applicant_full_name: 'Jamie Rivera',
    }));
  });

  it('(5.0.6 AT9) reports an existing request without another insert', async () => {
    rpc.mockResolvedValue({ data: [{ ...saved, already_submitted: true }], error: null });
    const response = await POST(makeRequest(validBody()));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ alreadySubmitted: true });
  });

  it('(5.0.6 AT6) refuses a request without a session', async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    const response = await POST(makeRequest(validBody()));
    expect(response.status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT3) refuses a provider account with no email before a database write', async () => {
    getUser.mockResolvedValue({ data: { user: { ...user, email: undefined } }, error: null });
    const response = await POST(makeRequest(validBody()));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'Your sign-in provider did not give a valid email address.' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT8) refuses an approved account', async () => {
    getUser.mockResolvedValue({ data: { user: { ...user, app_metadata: { authenticated: true } } }, error: null });
    const response = await POST(makeRequest(validBody()));
    expect(response.status).toBe(409);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT2) returns 503 when the request function is unavailable', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '42883' } });
    const response = await POST(makeRequest(validBody()));
    expect(response.status).toBe(503);
  });

  it('(5.0.8 AT4) refuses a stale terms version', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '40001' } });
    const response = await POST(makeRequest(validBody()));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: 'TERMS_CHANGED' });
  });

  it('(5.0.6 AT4) refuses a body that is not an object', async () => {
    const response = await POST(makeRequest('not an object'));
    expect(response.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
});
