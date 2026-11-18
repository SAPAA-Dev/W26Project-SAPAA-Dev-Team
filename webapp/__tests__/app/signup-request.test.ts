jest.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, { status = 200 } = {}) => ({ status, json: async () => body }),
  },
}));

jest.mock('@/utils/supabase/server', () => ({
  createAnonSupabase: jest.fn(),
  createClient: jest.fn(),
  createServerSupabase: jest.fn(),
}));

import { POST } from '@/app/signup/request/route';
import { createAnonSupabase, createClient, createServerSupabase } from '@/utils/supabase/server';

const accessRequest = {
  fullName: ' Pat Steward ',
  reason: 'Current SAPAA Member',
  otherDetails: ' Example detail ',
  acceptedTermOne: true,
  acceptedTermTwo: true,
  termsVersion: 3,
};
const registration = { email: 'PAT@example.com', password: 'test-password', accessRequest };
const rpc = jest.fn();
const signUp = jest.fn();
const updateUserById = jest.fn();

function submit(body: unknown = registration) {
  return POST({
    url: 'https://sapaa.example/signup/request',
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
  } as Parameters<typeof POST>[0]);
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: new Date('2026-11-10T18:00:00Z') });
  (createAnonSupabase as jest.Mock).mockReturnValue({ rpc });
  (createClient as jest.Mock).mockResolvedValue({ auth: { signUp } });
  (createServerSupabase as jest.Mock).mockReturnValue({ auth: { admin: { updateUserById } } });
  rpc.mockResolvedValue({ data: [{ version: 3 }], error: null });
  signUp.mockImplementation(async ({ options }) => ({
    error: null,
    data: {
      user: { id: 'new-applicant', user_metadata: options.data, identities: [{ provider: 'email' }] },
      session: null,
    },
  }));
  updateUserById.mockResolvedValue({ error: null });
});

afterEach(() => jest.useRealTimers());

it('(5.0.5 AT5, AT6) saves answers and records the server time for the new account', async () => {
  const response = await submit({ ...registration, accessRequest: { ...accessRequest, acceptedAt: '2020-01-01' } });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ success: true, needsConfirmation: true });
  expect(signUp).toHaveBeenCalledWith(expect.objectContaining({
    email: 'pat@example.com',
    options: {
      emailRedirectTo: 'https://sapaa.example/auth/confirm',
      data: { full_name: 'Pat Steward', access_request: {
        fullName: 'Pat Steward',
        reason: 'Current SAPAA Member',
        otherDetails: 'Example detail',
        termsVersion: 3,
        signupAttempt: expect.any(String),
      } },
    },
  }));
  expect(updateUserById).toHaveBeenCalledWith('new-applicant', {
    app_metadata: { signup_access_consent: {
      email: 'pat@example.com', termsVersion: 3, acceptedAt: '2026-11-10T18:00:00.000Z',
    } },
  });
});

it('(5.0.5 AT3) rejects a sign-up without both terms', async () => {
  expect((await submit({ ...registration, accessRequest: { ...accessRequest, acceptedTermTwo: false } })).status).toBe(400);
  expect(signUp).not.toHaveBeenCalled();
});

it('(5.0.5 AT6) refuses a stale terms version before creating an account', async () => {
  rpc.mockResolvedValue({ data: [{ version: 4 }], error: null });

  const response = await submit();

  expect(response.status).toBe(409);
  expect(await response.json()).toMatchObject({ code: 'TERMS_CHANGED' });
  expect(signUp).not.toHaveBeenCalled();
});

it('(5.0.5 AT10) does not write consent to an existing account or an obfuscated response', async () => {
  signUp.mockResolvedValueOnce({
    error: null, data: {
      user: { id: 'old-applicant', user_metadata: {}, identities: [{ provider: 'email' }] }, session: null,
    },
  }).mockImplementationOnce(async ({ options }) => ({
    error: null, data: { user: { id: 'fake-applicant', user_metadata: options.data, identities: [] }, session: null },
  }));

  expect((await submit()).status).toBe(200);
  expect((await submit()).status).toBe(200);
  expect(updateUserById).not.toHaveBeenCalled();
});

it('(5.0.5 AT8) tells the applicant how to continue if the consent record fails to save', async () => {
  updateUserById.mockResolvedValue({ error: { message: 'unavailable' } });

  const response = await submit();

  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ success: false, error: expect.stringContaining('Then sign in') });
});
