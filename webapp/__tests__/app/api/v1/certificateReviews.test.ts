/** @jest-environment node */
import { GET } from '@/app/api/v1/org/certificates/route';
import { POST } from '@/app/api/v1/org/certificates/[id]/review/route';
import { GET as PROFILE } from '@/app/api/v1/me/certificates/route';
import { checkRoleCertifications } from '@/lib/poc/workPartyCertification';

const mockGetUser = jest.fn();
const mockRpc = jest.fn();
const mockAuthUser = jest.fn();
let tables: Record<string, Record<string, unknown>[]>;
let readError: { message: string } | null;
const reads: string[] = [];

function chain(table: string) {
  reads.push(table);
  let rows = [...(tables[table] ?? [])];
  const fieldValue = (row: Record<string, unknown>, field: string): unknown => field.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown>)?.[key], row);
  const query = {
    select: () => query,
    eq: (field: string, value: unknown) => { rows = rows.filter((row) => fieldValue(row, field) === value); return query; },
    in: (field: string, values: unknown[]) => { rows = rows.filter((row) => values.includes(fieldValue(row, field))); return query; },
    order: () => query,
    range: (from: number, to: number) => { rows = rows.slice(from, to + 1); return query; },
    maybeSingle: async () => ({ data: rows[0] ?? null, error: readError }),
    then: (resolve: (result: unknown) => unknown) => resolve({ data: rows, error: readError }),
  };
  return query;
}

jest.mock('@/utils/supabase/server', () => ({ createClient: async () => ({ auth: { getUser: mockGetUser } }) }));
jest.mock('@/lib/api/v1/server/db', () => ({
  ...jest.requireActual('@/lib/api/v1/server/db'),
  db: () => ({ from: chain, rpc: mockRpc, auth: { admin: { getUserById: mockAuthUser } } }),
}));

const certificate = {
  id: 3, user_id: 'owner', certification_type_id: 7, issuer: 'Training Board', issue_date: '2026-01-01',
  expiry_date: '2027-01-01', status: 'pending', original_file_name: 'chainsaw.pdf', storage_path: 'owner/file.pdf',
  created_at: '2026-11-14T10:00:00Z', reviewed_by: null, reviewer_name: null, reviewed_at: null, review_notes: null,
  certification_types: { name: 'Chainsaw Level 3', organization_id: 1, expiry_required: true, organizations: { name: 'Riverlot 56' } },
};
const review = (body: unknown = { status: 'approved', notes: '' }, id = '3') => POST(
  new Request(`http://localhost/api/v1/org/certificates/${id}/review`, { method: 'POST', body: JSON.stringify(body) }),
  { params: Promise.resolve({ id }) },
);
const inbox = () => GET(new Request('http://localhost/api/v1/org/certificates'), undefined);
function signedIn(role = 'admin', userId = 'admin') {
  mockGetUser.mockResolvedValue({ data: { user: { id: userId, email: 'admin@example.com', app_metadata: { authenticated: true, role } } }, error: null });
}
function decision(status = 'approved', notes = '') {
  return { ...certificate, status, reviewed_by: 'admin', reviewer_name: 'Alissa Admin', reviewed_at: '2026-11-14T12:34:56Z', review_notes: notes };
}

beforeEach(() => {
  jest.clearAllMocks();
  reads.length = 0;
  readError = null;
  tables = {
    volunteer_certificates: [structuredClone(certificate)],
    organization_admins: [{ user_id: 'admin', organization_id: 1 }],
    person_logins: [{ auth_user_id: 'owner', person_id: 9, people: { display_name: 'Taylor Volunteer' } }],
  };
  signedIn();
  mockRpc.mockResolvedValue({ data: decision(), error: null });
  mockAuthUser.mockResolvedValue({ data: { user: { email: 'member@example.com' } }, error: null });
});

it('(9.0.7 AT1) approves Chainsaw Level 3 with the server actor, time and expiry', async () => {
  const response = await review({ status: 'approved', notes: 'Checked the document.', reviewedBy: 'forged', reviewedAt: '1900-01-01' });
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(mockRpc).toHaveBeenCalledWith('review_volunteer_certificate', { p_certificate: 3, p_actor: 'admin', p_status: 'approved', p_notes: 'Checked the document.' });
  expect(await response.json()).toMatchObject({ status: 'approved', reviewedBy: 'admin', reviewerName: 'Alissa Admin', reviewedAt: '2026-11-14T12:34:56Z', expiryDate: '2027-01-01', canReview: false });
  expect(reads).toEqual([]);
  expect(mockRpc).toHaveBeenCalledTimes(1);
});

it('(9.0.7 AT1) lists only pending uploads for the admin’s organizations, with member names', async () => {
  tables.volunteer_certificates.push({ ...certificate, id: 4, status: 'approved' }, {
    ...certificate, id: 5, certification_types: { ...certificate.certification_types, organization_id: 2 },
  });
  const response = await inbox();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([expect.objectContaining({ id: 3, memberName: 'Taylor Volunteer', canReview: true })]);
  expect(mockAuthUser).not.toHaveBeenCalled();
});

it('(9.0.7 AT1) uses an account email when an upload has no linked person profile', async () => {
  tables.person_logins = [];
  expect(await (await inbox()).json()).toEqual([expect.objectContaining({ memberName: 'member@example.com' })]);
  expect(mockAuthUser).toHaveBeenCalledWith('owner');
});

it('(9.0.7 AT1) gives an admin without an organization an empty review list and refuses a review', async () => {
  tables.organization_admins = [];
  expect(await (await inbox()).json()).toEqual([]);
  expect(reads).not.toContain('volunteer_certificates');
  mockRpc.mockResolvedValueOnce({ data: null, error: { code: '42501', message: 'You do not manage this organization.' } });
  expect((await review()).status).toBe(403);
  expect(mockRpc).toHaveBeenCalledTimes(1);
  expect(reads).toEqual(['organization_admins']);
});

it('(9.0.7 AT1) permits an organization admin to review their own upload', async () => {
  tables.volunteer_certificates[0].user_id = 'admin';
  expect((await review()).status).toBe(200);
  expect(mockRpc).toHaveBeenCalledTimes(1);
});

it.each([null, { id: 'admin', app_metadata: { role: 'admin', authenticated: false } }, {
  id: 'owner', app_metadata: { role: 'steward', authenticated: true }, user_metadata: { role: 'admin' },
}])('(9.0.7 AT1) refuses signed-out, unapproved and non-admin callers: %j', async (user) => {
  mockGetUser.mockResolvedValue({ data: { user }, error: null });
  for (const response of [await inbox(), await review()]) {
    expect(response.status).toBe(user ? 403 : 401);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  }
  expect(reads).toEqual([]);
  expect(mockRpc).not.toHaveBeenCalled();
});

it('(9.0.7 AT1) refuses a second decision and preserves the first review', async () => {
  mockRpc.mockResolvedValue({ data: null, error: { code: '55000', message: 'This certificate has already been reviewed.' } });
  expect((await review()).status).toBe(409);
});

it('(9.0.7 AT1) reports database failure without claiming approval', async () => {
  mockRpc.mockResolvedValue({ data: null, error: { code: 'XX000', message: 'Database offline' } });
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  const response = await review();
  expect(response.status).toBe(500);
  consoleError.mockRestore();
});

it('(9.0.7 AT2) shows the saved rejection reason to the owner and excludes the certificate from roles', async () => {
  const rejected = decision('rejected', 'The level on the file is Level 1.');
  mockRpc.mockResolvedValue({ data: rejected, error: null });
  const response = await review({ status: 'rejected', notes: '  The level on the file is Level 1.  ' });
  const entry = await response.json();
  expect(entry).toMatchObject({ status: 'rejected', reviewNotes: 'The level on the file is Level 1.' });
  expect(checkRoleCertifications([{ id: 7, name: 'Chainsaw Level 3', expiryRequired: true }], [entry], '2026-11-20')).toEqual({ eligible: false, missingCertifications: ['Chainsaw Level 3'] });
  tables.volunteer_certificates = [rejected];
  signedIn('steward', 'owner');
  const profile = await PROFILE(new Request('http://localhost/api/v1/me/certificates'), undefined);
  expect(await profile.json()).toEqual([expect.objectContaining({ status: 'rejected', reviewNotes: rejected.review_notes, reviewerName: 'Alissa Admin' })]);
});

it.each(['', '  ', null, 5, 'x'.repeat(4001)])('(9.0.7 AT2) refuses rejection with an absent or invalid reason: %p', async (notes) => {
  expect((await review({ status: 'rejected', notes })).status).toBe(400);
  expect(mockRpc).not.toHaveBeenCalled();
});

it('(9.0.7 AT2) keeps review details private from another member', async () => {
  tables.volunteer_certificates = [decision('rejected', 'Private reason')];
  signedIn('steward', 'stranger');
  const response = await PROFILE(new Request('http://localhost/api/v1/me/certificates?person=9'), undefined);
  expect(response.status).toBe(403);
  expect(JSON.stringify(await response.json())).not.toContain('Private reason');
});

it('(9.0.7 AT3) returns the named missing expiry date from the database check', async () => {
  tables.volunteer_certificates[0].expiry_date = null;
  mockRpc.mockResolvedValue({ data: null, error: { code: '23514', message: 'Expiry date is required. Approval is blocked.' } });
  const response = await review();
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: 'Expiry date is required. Approval is blocked.' });
  expect(tables.volunteer_certificates[0].status).toBe('pending');
});

it('(9.0.7 AT3) permits approval without an expiry for an optional type, and rejection of missing required expiry', async () => {
  const optional = { ...decision(), expiry_date: null };
  tables.volunteer_certificates[0].certification_types = { ...certificate.certification_types, expiry_required: false };
  mockRpc.mockResolvedValue({ data: optional, error: null });
  expect((await review()).status).toBe(200);
  tables.volunteer_certificates[0].certification_types = certificate.certification_types;
  mockRpc.mockResolvedValue({ data: decision('rejected', 'Missing expiry date'), error: null });
  expect((await review({ status: 'rejected', notes: 'Missing expiry date' })).status).toBe(200);
});

it.each([{ status: 'pending', notes: '' }, { status: 'approved' }, null, []])('(9.0.7 AT1) refuses an invalid review body: %j', async (body) => {
  expect((await review(body)).status).toBe(400);
  expect(mockRpc).not.toHaveBeenCalled();
});

it('(9.0.7 AT1) refuses missing entries, invalid ids and malformed JSON', async () => {
  mockRpc.mockResolvedValueOnce({ data: null, error: { code: 'P0002', message: 'Certificate not found.' } });
  expect((await review(undefined, '999')).status).toBe(404);
  expect((await review(undefined, 'bad')).status).toBe(400);
  expect((await POST(new Request('http://localhost/api/v1/org/certificates/3/review', { method: 'POST', body: '{' }), { params: Promise.resolve({ id: '3' }) })).status).toBe(400);
  expect(mockRpc).toHaveBeenCalledTimes(1);
});
