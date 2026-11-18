const mockAfter = jest.fn();
const mockMaybeSingle = jest.fn();
jest.mock('next/server', () => ({ after: (callback: () => Promise<void>) => mockAfter(callback) }));

const mockGetUser = jest.fn();
const mockService = jest.fn();
const mockRpc = jest.fn();
const mockUpdateUser = jest.fn();

jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: () => mockGetUser() },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => mockMaybeSingle() }) }) }),
  }),
  createServerSupabase: () => mockService(),
}));

import { submitAccessRequest } from '@/lib/accessRequestSubmission';

const applicant = { id: 'applicant-id', email: 'PERSON@example.com', app_metadata: { authenticated: false } };
const input = {
  fullName: '  A Person ', phone: '', reason: ' Current SAPAA Member ', otherDetails: '',
  acceptedTermOne: true, acceptedTermTwo: true, termsVersion: 3,
};
const saved = { request_id: 8, request_status: 'pending', request_created_at: '2026-11-06T12:00:00Z', already_submitted: false };

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUser.mockResolvedValue({ data: { user: applicant }, error: null });
  mockService.mockReturnValue({ rpc: mockRpc, auth: { admin: { updateUserById: mockUpdateUser } } });
  mockUpdateUser.mockResolvedValue({ error: null });
  mockMaybeSingle.mockResolvedValue({ data: null, error: null });
  mockRpc.mockResolvedValue({ data: [saved], error: null });
});

it('(5.0.8 AT4) sends the displayed version with the verified applicant details', async () => {
  const result = await submitAccessRequest({ ...input, userId: 'another-user', email: 'other@example.com' });
  expect(result).toEqual({ status: 201, request: { status: 'pending', createdAt: saved.request_created_at }, alreadySubmitted: false });
  expect(mockRpc).toHaveBeenCalledWith('submit_access_request', {
    expected_version: 3, applicant_user_id: 'applicant-id', applicant_email: 'person@example.com',
    applicant_full_name: 'A Person', applicant_phone: null, applicant_reason: 'Current SAPAA Member', applicant_other_details: null,
  });
});

it('(5.0.5 AT1) does not send a phone number from an old draft or client', async () => {
  expect(await submitAccessRequest({ ...input, phone: '780-555-0100' })).toMatchObject({ status: 201 });
  expect(mockRpc).toHaveBeenCalledWith('submit_access_request', expect.objectContaining({
    applicant_phone: null,
  }));
});

it.each([
  'Current SAPAA Member',
  'Invited Guest by the SAPAA Board',
  'Former Government Steward who has Reclaimed past Inspections',
  'Ministry Official',
  'Other',
])('(5.0.6 AT4) accepts the stated access reason %s', async (reason) => {
  const body = { ...input, reason, otherDetails: reason === 'Other' ? 'Invited by a partner.' : '' };
  expect(await submitAccessRequest(body)).toMatchObject({ status: 201 });
  expect(mockRpc).toHaveBeenCalledWith('submit_access_request', expect.objectContaining({
    applicant_reason: reason,
    applicant_other_details: reason === 'Other' ? 'Invited by a partner.' : null,
  }));
});

it('(5.0.8 AT4) asks for new acceptance when the database reports changed terms', async () => {
  mockRpc.mockResolvedValue({ data: null, error: { code: '40001', message: 'private database error' } });
  expect(await submitAccessRequest(input)).toEqual({
    status: 409, code: 'TERMS_CHANGED', error: 'The terms changed. Review and accept the current terms.',
  });
});

it.each([
  ['a missing version', { ...input, termsVersion: undefined }],
  ['an invalid version', { ...input, termsVersion: 0 }],
])('(5.0.8 AT4) refuses %s before creating the service client', async (_label, body) => {
  expect(await submitAccessRequest(body)).toMatchObject({ status: 400 });
  expect(mockService).not.toHaveBeenCalled();
});

it.each([
  ['the first term not accepted', { ...input, acceptedTermOne: false }],
  ['the second term not accepted', { ...input, acceptedTermTwo: false }],
  ['an empty name', { ...input, fullName: ' ' }],
  ['an empty reason', { ...input, reason: '' }],
  ['a free-text reason', { ...input, reason: 'Steward' }],
  ['Other without details', { ...input, reason: 'Other', otherDetails: ' ' }],
])('(5.0.6 AT4) refuses %s before creating the service client', async (_label, body) => {
  expect(await submitAccessRequest(body)).toMatchObject({ status: 400 });
  expect(mockService).not.toHaveBeenCalled();
});

it('(5.0.6 AT8) does not create a request for an approved account', async () => {
  mockGetUser.mockResolvedValue({ data: { user: { ...applicant, app_metadata: { authenticated: true } } }, error: null });
  expect(await submitAccessRequest(input)).toMatchObject({ status: 409 });
  expect(mockService).not.toHaveBeenCalled();
});

it('(5.0.6 AT6) rejects an unsigned request before creating the service client', async () => {
  mockGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'no session' } });
  expect(await submitAccessRequest(input)).toMatchObject({ status: 401 });
  expect(mockService).not.toHaveBeenCalled();
});

it('(5.0.6 AT6) does not write when the session check fails', async () => {
  mockGetUser.mockRejectedValue(new Error('authentication unavailable'));
  expect(await submitAccessRequest(input)).toMatchObject({ status: 503 });
  expect(mockService).not.toHaveBeenCalled();
});

it('(5.0.6 AT9) returns an existing request without creating a second one', async () => {
  mockRpc.mockResolvedValue({ data: [{ ...saved, already_submitted: true }], error: null });
  expect(await submitAccessRequest(input)).toMatchObject({ status: 200, alreadySubmitted: true });
});

it('(5.0.6 AT4) does not claim a request was saved when the response is malformed', async () => {
  mockRpc.mockResolvedValue({ data: [], error: null });
  expect(await submitAccessRequest(input)).toMatchObject({ status: 503 });
});

it('(5.0.6 AT4) does not reveal a database error', async () => {
  mockRpc.mockRejectedValue(new Error('private database information'));
  expect(await submitAccessRequest(input)).toEqual({ status: 503, error: 'The request could not be confirmed. Try again.' });
});

const signupAcceptanceTime = '2026-11-10T18:00:00.000Z';
const verifiedSignup = {
  ...applicant,
  email_confirmed_at: '2026-11-11T18:00:00.000Z',
  app_metadata: {
    ...applicant.app_metadata,
    signup_access_consent: { email: 'person@example.com', termsVersion: 3, acceptedAt: signupAcceptanceTime },
  },
  user_metadata: { access_request: { reason: 'Current SAPAA Member' } },
};

it('(5.0.5 AT6) sends the server acceptance time after verification a day later', async () => {
  mockGetUser.mockResolvedValue({ data: { user: verifiedSignup }, error: null });

  expect(await submitAccessRequest({ ...input, useSignupConsent: true, acceptedAt: verifiedSignup.email_confirmed_at }))
    .toMatchObject({ status: 201 });
  expect(mockRpc).toHaveBeenCalledWith('submit_email_access_request', expect.objectContaining({
    expected_version: 3, signup_accepted_at: signupAcceptanceTime,
  }));
  expect(mockUpdateUser).toHaveBeenCalledWith(applicant.id, {
    user_metadata: { access_request: null },
    app_metadata: { signup_access_consent: null },
  });
});

it.each([
  ['no verified email', { ...verifiedSignup, email_confirmed_at: undefined }],
  ['consent from another email', { ...verifiedSignup, email: 'other@example.com' }],
  ['only editable metadata', {
    ...verifiedSignup,
    app_metadata: applicant.app_metadata,
    user_metadata: { signup_access_consent: verifiedSignup.app_metadata.signup_access_consent },
  }],
])('(5.0.5 AT6) refuses saved consent with %s', async (_label, user) => {
  mockGetUser.mockResolvedValue({ data: { user }, error: null });

  expect(await submitAccessRequest({ ...input, useSignupConsent: true }))
    .toMatchObject({ status: 409, code: 'SIGNUP_CONSENT_UNAVAILABLE' });
  expect(mockRpc).not.toHaveBeenCalled();
});

it('(5.0.5 AT6) uses fresh acceptance for current terms when sign-up saved an older version', async () => {
  mockGetUser.mockResolvedValue({ data: { user: verifiedSignup }, error: null });

  expect(await submitAccessRequest({ ...input, termsVersion: 4, useSignupConsent: true }))
    .toMatchObject({ status: 409, code: 'SIGNUP_CONSENT_UNAVAILABLE' });
  expect(mockRpc).not.toHaveBeenCalled();
  expect(await submitAccessRequest({ ...input, termsVersion: 4 })).toMatchObject({ status: 201 });
  expect(mockRpc).toHaveBeenCalledWith('submit_access_request', expect.objectContaining({ expected_version: 4 }));
});

it('(5.0.5 AT9) retries cleanup without failing the response for an existing request', async () => {
  mockGetUser.mockResolvedValue({ data: { user: verifiedSignup }, error: null });
  mockRpc.mockResolvedValue({ data: [{ ...saved, already_submitted: true }], error: null });
  mockUpdateUser.mockResolvedValueOnce({ error: { message: 'temporarily unavailable' } });

  expect(await submitAccessRequest(input)).toMatchObject({ status: 200 });
  expect(mockUpdateUser).toHaveBeenCalledTimes(1);
  expect(mockAfter).toHaveBeenCalledTimes(1);
  await mockAfter.mock.calls[0][0]();
  expect(mockUpdateUser).toHaveBeenCalledTimes(2);
});

it('(5.0.5 AT8, AT9) keeps the answers when the request could not be saved', async () => {
  mockGetUser.mockResolvedValue({ data: { user: verifiedSignup }, error: null });
  mockRpc.mockResolvedValue({ data: null, error: { code: 'unavailable' } });

  expect(await submitAccessRequest(input)).toMatchObject({ status: 503 });
  expect(mockUpdateUser).not.toHaveBeenCalled();
  expect(mockAfter).not.toHaveBeenCalled();
});

it('(5.0.5 AT8) reports the existing request if another tab cleared the consent', async () => {
  mockMaybeSingle.mockResolvedValue({ data: { status: 'pending', created_at: saved.request_created_at }, error: null });

  expect(await submitAccessRequest({ ...input, useSignupConsent: true }))
    .toMatchObject({ status: 200, alreadySubmitted: true });
  expect(mockRpc).not.toHaveBeenCalled();
});
