const mockGetUser = jest.fn();
const mockService = jest.fn();
const mockRpc = jest.fn();

jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: () => mockGetUser() } }),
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
  mockService.mockReturnValue({ rpc: mockRpc });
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
