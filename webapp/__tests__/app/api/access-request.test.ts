jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    })),
  },
}));

import { POST } from '@/app/api/access-request/route';
import { createClient } from '@/utils/supabase/server';

jest.mock('@/utils/supabase/server', () => ({
  createClient: jest.fn(),
}));

type QueryResult = {
  data: unknown;
  error: { code?: string; message?: string } | null;
};

function makeQuery(result: QueryResult) {
  const query: Record<string, jest.Mock> = {};
  ['select', 'eq', 'insert'].forEach((method) => {
    query[method] = jest.fn(() => query);
  });
  query.maybeSingle = jest.fn(async () => result);
  query.single = jest.fn(async () => result);
  return query;
}

function makeRequest(body?: unknown) {
  return {
    json: async () => {
      if (body === undefined) throw new Error('no body');
      return body;
    },
  } as unknown as Parameters<typeof POST>[0];
}

const USER_ID = '11111111-1111-1111-1111-111111111111';
const USER = { id: USER_ID, email: 'Applicant@Example.com', app_metadata: { authenticated: false } };

function validBody(overrides: Record<string, unknown> = {}) {
  return {
    fullName: '  Jamie Rivera  ',
    phone: '  780-555-0100  ',
    reason: '  I monitor a site in my county.  ',
    otherDetails: '  I visit each month.  ',
    acceptedTermOne: true,
    acceptedTermTwo: true,
    ...overrides,
  };
}

describe('/api/access-request (US 5.0.6)', () => {
  const mockGetUser = jest.fn();
  const mockFrom = jest.fn();
  let termsQuery: ReturnType<typeof makeQuery>;
  let requestsQuery: ReturnType<typeof makeQuery>;

  beforeEach(() => {
    jest.clearAllMocks();
    termsQuery = makeQuery({ data: { version: 1 }, error: null });
    requestsQuery = makeQuery({
      data: { id: 7, status: 'pending', created_at: '2026-11-06T12:00:00.000Z' },
      error: null,
    });
    // The first requests read finds no row. The insert then returns the new row.
    requestsQuery.maybeSingle = jest.fn(async () => ({ data: null, error: null }));
    requestsQuery.single = jest.fn(async () => ({
      data: { id: 7, status: 'pending', created_at: '2026-11-06T12:00:00.000Z' },
      error: null,
    }));

    mockFrom.mockImplementation((table: string) =>
      table === 'access_terms' ? termsQuery : requestsQuery
    );
    (createClient as jest.Mock).mockResolvedValue({
      auth: { getUser: mockGetUser },
      from: mockFrom,
    });
    mockGetUser.mockResolvedValue({ data: { user: USER }, error: null });
  });

  it('(5.0.6 AT4) saves a valid request with the active terms and the session email', async () => {
    const response = await POST(makeRequest(validBody()));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toEqual({
      request: { status: 'pending', createdAt: '2026-11-06T12:00:00.000Z' },
    });
    expect(requestsQuery.insert).toHaveBeenCalledWith({
      user_id: USER_ID,
      full_name: 'Jamie Rivera',
      email: 'applicant@example.com',
      phone: '780-555-0100',
      reason: 'I monitor a site in my county.',
      other_details: 'I visit each month.',
      terms_version: 1,
    });
  });

  it('(5.0.6 AT4) refuses a request with no reason', async () => {
    const response = await POST(makeRequest(validBody({ reason: '   ' })));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe('Reason for access is required.');
    expect(requestsQuery.insert).not.toHaveBeenCalled();
  });

  it('does not accept a form from an account the admin rejected (5.0.9 AT2)', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { ...USER, app_metadata: { ...USER.app_metadata, access_rejected: true } } },
    });
    const response = await POST(makeRequest(validBody()));
    expect(response.status).toBe(403);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it.each([
    ['the first term only', { acceptedTermTwo: false }],
    ['both terms missing', { acceptedTermOne: false, acceptedTermTwo: false }],
  ])('(5.0.6 AT4) refuses a request that does not accept %s', async (_name, overrides) => {
    const response = await POST(makeRequest(validBody(overrides)));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe('Accept both terms to continue.');
    expect(requestsQuery.insert).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT5) accepts a request with no phone and no other details', async () => {
    const response = await POST(makeRequest(validBody({ phone: '', otherDetails: '' })));

    expect(response.status).toBe(201);
    expect(requestsQuery.insert).toHaveBeenCalledWith(
      expect.objectContaining({ phone: null, other_details: null })
    );
  });

  it('(5.0.6 AT9) reports an existing pending request and does not insert another one', async () => {
    requestsQuery.maybeSingle = jest.fn(async () => ({
      data: { status: 'pending', created_at: '2026-11-05T09:00:00.000Z' },
      error: null,
    }));

    const response = await POST(makeRequest(validBody()));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      request: { status: 'pending', createdAt: '2026-11-05T09:00:00.000Z' },
      alreadySubmitted: true,
    });
    expect(requestsQuery.insert).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT9) reports an existing approved request without changing it', async () => {
    requestsQuery.maybeSingle = jest.fn(async () => ({
      data: { status: 'approved', created_at: '2026-11-01T09:00:00.000Z' },
      error: null,
    }));

    const response = await POST(makeRequest(validBody()));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.request.status).toBe('approved');
    expect(requestsQuery.insert).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT6) refuses a request with no session', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const response = await POST(makeRequest(validBody()));
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe('Sign in to request access.');
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT8) refuses a request from an already approved user', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { ...USER, app_metadata: { authenticated: true } } },
      error: null,
    });

    const response = await POST(makeRequest(validBody()));
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe('Your account is already approved.');
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT2) answers 503 when no terms version is active', async () => {
    termsQuery.maybeSingle = jest.fn(async () => ({ data: null, error: null }));

    const response = await POST(makeRequest(validBody()));

    expect(response.status).toBe(503);
    expect(requestsQuery.insert).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT4) refuses a full name that is too long', async () => {
    const response = await POST(makeRequest(validBody({ fullName: 'a'.repeat(201) })));

    expect(response.status).toBe(400);
    expect(requestsQuery.insert).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT5) refuses a phone number that is too long', async () => {
    const response = await POST(makeRequest(validBody({ phone: '1'.repeat(41) })));

    expect(response.status).toBe(400);
    expect(requestsQuery.insert).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT5) refuses other details that are too long', async () => {
    const response = await POST(makeRequest(validBody({ otherDetails: 'a'.repeat(2001) })));

    expect(response.status).toBe(400);
    expect(requestsQuery.insert).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT4) refuses a body that is not an object', async () => {
    const response = await POST(makeRequest('not an object'));

    expect(response.status).toBe(400);
    expect(requestsQuery.insert).not.toHaveBeenCalled();
  });
});
