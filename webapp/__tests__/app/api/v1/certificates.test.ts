/** @jest-environment node */
import { Blob } from 'node:buffer';

const mockGetUser = jest.fn();
const mockDownload = jest.fn();
const mockSign = jest.fn();
const mockUpload = jest.fn();
const mockRemove = jest.fn();
const operations: { table: string; name: string; value?: unknown }[] = [];
let tables: Record<string, Record<string, unknown>[]>;
let insertError: { code?: string; message: string } | null;
let readError: { message: string } | null;
let deleteError: { message: string } | null;

function chain(table: string) {
  let rows = [...(tables[table] ?? [])];
  let inserting = false;
  let deleting = false;
  const query = {
    select: () => query,
    eq: (field: string, value: unknown) => { rows = rows.filter((row) => row[field] === value); return query; },
    in: (field: string, values: unknown[]) => { rows = rows.filter((row) => values.includes(row[field])); return query; },
    order: () => query,
    range: (from: number, to: number) => { rows = rows.slice(from, to + 1); return query; },
    insert: (value: Record<string, unknown>) => {
      inserting = true;
      operations.push({ table, name: 'insert', value });
      rows = [{ ...value, id: 20, created_at: '2026-11-14T12:00:00Z', certification_types: tables.certification_types.find((type) => type.id === value.certification_type_id) }];
      if (!insertError) tables[table].push(rows[0]);
      return query;
    },
    delete: () => { deleting = true; operations.push({ table, name: 'delete' }); return query; },
    maybeSingle: async () => ({ data: rows[0] ?? null, error: readError }),
    single: async () => ({ data: insertError ? null : rows[0], error: insertError }),
    then: (resolve: (value: unknown) => unknown) => {
      if (deleting) {
        if (!deleteError) tables[table] = tables[table].filter((row) => !rows.includes(row));
        return resolve({ data: null, error: deleteError });
      }
      return resolve({ data: rows, error: inserting ? insertError : readError });
    },
  };
  operations.push({ table, name: 'read' });
  return query;
}

jest.mock('@/lib/api/v1/server/db', () => ({
  ...jest.requireActual('@/lib/api/v1/server/db'),
  db: () => ({ from: chain, storage: { from: () => ({ download: mockDownload, createSignedUrl: mockSign, createSignedUploadUrl: mockUpload, remove: mockRemove }) } }),
}));
jest.mock('@/utils/supabase/server', () => ({ createClient: async () => ({ auth: { getUser: mockGetUser } }) }));

import { certificateDownload, createCertificateUpload, deleteCertificate, listCertificates, saveCertificate } from '@/lib/api/v1/server/certificates';
import type { Caller } from '@/lib/api/v1/server/auth';
import { GET, POST } from '@/app/api/v1/me/certificates/route';
import { GET as TYPES } from '@/app/api/v1/me/certificates/types/route';
import { POST as UPLOAD } from '@/app/api/v1/me/certificates/upload-url/route';
import { GET as FILE } from '@/app/api/v1/me/certificates/[id]/file/route';
import { DELETE } from '@/app/api/v1/me/certificates/[id]/route';

const owner: Caller = { userId: 'owner', email: null, isAdmin: false };
const admin: Caller = { userId: 'admin', email: null, isAdmin: true };
const path = 'owner/12345678-1234-1234-1234-123456789abc.pdf';
const input = { typeId: 1, issuer: 'Training Board', issueDate: '2026-01-01', expiryDate: '2027-01-01', path, originalFileName: 'first-aid.pdf' };
const old = {
  id: 3, user_id: 'owner', certification_type_id: 1, issuer: 'Old Board', issue_date: '2025-01-01', expiry_date: '2026-11-20',
  status: 'approved', approved_by: 'admin', approved_at: '2025-01-10', storage_path: 'old.pdf', original_file_name: 'old.pdf', created_at: '2025-01-01',
  certification_types: { name: 'First Aid', organizations: { name: 'SAPAA' } },
};
const request = (body: unknown) => new Request('http://localhost/api/v1/me/certificates', { method: 'POST', body: JSON.stringify(body) });
const deleteRequest = (body: unknown) => new Request('http://localhost/api/v1/me/certificates/3', { method: 'DELETE', body: JSON.stringify(body) });

beforeEach(() => {
  jest.clearAllMocks();
  operations.length = 0;
  insertError = null;
  readError = null;
  deleteError = null;
  tables = {
    certification_types: [{ id: 1, organization_id: 5, name: 'First Aid', description: '', issuer: '', expiry_required: true, organizations: { name: 'SAPAA' } }],
    volunteer_certificates: [],
    person_logins: [{ auth_user_id: 'owner', person_id: 7 }, { auth_user_id: 'other-login', person_id: 7 }],
  };
  mockGetUser.mockResolvedValue({ data: { user: { id: 'owner', app_metadata: { authenticated: true, role: 'steward' } } }, error: null });
  mockDownload.mockResolvedValue({ data: new Blob(['%PDF-1.7 test'], { type: 'application/pdf' }), error: null });
  mockSign.mockResolvedValue({ data: { signedUrl: 'https://storage.example/file' }, error: null });
  mockUpload.mockImplementation(async (storagePath: string) => ({ data: { path: storagePath, signedUrl: 'https://storage.example/upload' }, error: null }));
  mockRemove.mockImplementation(async (paths) => { operations.push({ table: 'Storage', name: 'remove', value: paths }); return { data: [], error: null }; });
});

it('(9.0.6 AT1) saves a PDF as pending and lists it on the owner profile', async () => {
  const response = await POST(request({ ...input, status: 'approved', user_id: 'someone-else' }), undefined);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ status: 'pending', issuer: input.issuer, issueDate: input.issueDate, expiryDate: input.expiryDate });
  const result = await GET(new Request('http://localhost/api/v1/me/certificates'), undefined);
  expect(await result.json()).toEqual([expect.objectContaining({ status: 'pending', typeName: 'First Aid' })]);
  expect(result.headers.get('cache-control')).toBe('private, no-store');
  expect(tables.volunteer_certificates[0].user_id).toBe('owner');
});

it('(9.0.7 AT1) shows self-review access on a new admin upload and reads that access before saving', async () => {
  tables.organization_admins = [{ organization_id: 5, user_id: 'owner' }];
  const result = await saveCertificate({ ...owner, isAdmin: true }, input);
  expect(result).toMatchObject({ status: 'pending', canReview: true, organizationId: 5, expiryRequired: true });
  const organizationRead = operations.findIndex((operation) => operation.table === 'organization_admins');
  const insert = operations.findIndex((operation) => operation.name === 'insert');
  expect(organizationRead).toBeGreaterThan(-1);
  expect(organizationRead).toBeLessThan(insert);
  expect(operations.slice(insert + 1)).toEqual([]);
});

it.each([
  ['image/jpeg', 'jpg', [0xff, 0xd8, 0xff, 0x00]],
  ['image/png', 'png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  ['image/webp', 'webp', [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]],
])('(9.0.6 AT1) saves a %s image', async (contentType, extension, signature) => {
  mockDownload.mockResolvedValue({ data: new Blob([new Uint8Array(signature)], { type: contentType }), error: null });
  expect(await saveCertificate(owner, { ...input, path: path.replace('.pdf', `.${extension}`), originalFileName: `certificate.${extension}` })).toMatchObject({ status: 'pending' });
});

it.each([
  { issuer: '' }, { issuer: ' '.repeat(5) }, { issuer: 'a'.repeat(201) }, { issueDate: '' },
  { issueDate: '2026-02-30' }, { expiryDate: null }, { expiryDate: '2027-02-29' },
  { typeId: 999 }, { path: path.replace('owner/', 'stranger/') }, { originalFileName: '../certificate.pdf' },
])('(9.0.6 AT1) refuses invalid metadata %j before it reads a file', async (patch) => {
  await expect(saveCertificate(owner, { ...input, ...patch })).rejects.toMatchObject({ status: 400 });
  expect(mockDownload).not.toHaveBeenCalled();
  expect(tables.volunteer_certificates).toEqual([]);
});

it('(9.0.6 AT1) refuses a renamed or mismatched file and a file above the limit', async () => {
  for (const file of [new Blob(['<html>renamed</html>'], { type: 'application/pdf' }), new Blob(['%PDF-test'], { type: 'image/png' }), new Blob([])]) {
    mockDownload.mockResolvedValue({ data: file, error: null });
    await expect(saveCertificate(owner, input)).rejects.toMatchObject({ status: 400 });
  }
  mockDownload.mockResolvedValue({ data: { size: 15 * 1024 * 1024 + 1 }, error: null });
  await expect(saveCertificate(owner, input)).rejects.toMatchObject({ status: 400 });
  expect(tables.volunteer_certificates).toEqual([]);
});

it('(9.0.6 AT1) refuses signed-out and unapproved callers on every certificate route', async () => {
  for (const user of [null, { id: 'owner', app_metadata: { authenticated: false, role: 'steward' } }]) {
    mockGetUser.mockResolvedValue({ data: { user }, error: null });
    const responses = await Promise.all([
      GET(new Request('http://localhost/api/v1/me/certificates'), undefined), POST(request(input), undefined),
      TYPES(new Request('http://localhost/api/v1/me/certificates/types'), undefined), UPLOAD(request({ contentType: 'application/pdf', size: 10 }), undefined),
      FILE(new Request('http://localhost/api/v1/me/certificates/3/file'), { params: Promise.resolve({ id: '3' }) }),
      FILE(new Request('http://localhost/api/v1/me/certificates/3/file?preview=1'), { params: Promise.resolve({ id: '3' }) }),
      DELETE(deleteRequest({ confirmed: true }), { params: Promise.resolve({ id: '3' }) }),
    ]);
    expect(responses.map((response) => response.status)).toEqual(Array(7).fill(user ? 403 : 401));
    expect(responses.every((response) => response.headers.get('cache-control') === 'private, no-store')).toBe(true);
  }
  expect(operations).toEqual([]);
});

it('(9.0.6 AT1) serves a private PDF preview to the owner, linked logins and admins', async () => {
  tables.volunteer_certificates = [structuredClone(old)];
  for (const caller of [owner, admin, { ...owner, userId: 'other-login' }]) {
    const response = await certificateDownload(caller, 3, true);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('content-disposition')).toBe('inline');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await response.text()).toBe('%PDF-1.7 test');
  }
  expect(mockSign).not.toHaveBeenCalled();
});

it('(9.0.6 AT1) refuses another member before reading preview bytes', async () => {
  tables.volunteer_certificates = [structuredClone(old)];
  mockGetUser.mockResolvedValue({ data: { user: { id: 'stranger', app_metadata: { authenticated: true, role: 'steward' } } }, error: null });
  const response = await FILE(new Request('http://localhost/api/v1/me/certificates/3/file?preview=1'), { params: Promise.resolve({ id: '3' }) });
  expect(response.status).toBe(403);
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(mockDownload).not.toHaveBeenCalled();
});

it('(9.0.6 AT1) reports a missing file or unsafe content without sending preview bytes', async () => {
  tables.volunteer_certificates = [structuredClone(old)];
  await expect(certificateDownload(owner, 999, true)).rejects.toMatchObject({ status: 404 });
  mockDownload.mockResolvedValueOnce({ data: null, error: { message: 'Storage offline' } });
  await expect(certificateDownload(owner, 3, true)).rejects.toMatchObject({ status: 502 });
  for (const file of [new Blob(['<script>test</script>'], { type: 'text/html' }), new Blob(['not a pdf'], { type: 'application/pdf' }), new Blob([])]) {
    mockDownload.mockResolvedValueOnce({ data: file, error: null });
    await expect(certificateDownload(owner, 3, true)).rejects.toMatchObject({ status: 415 });
  }
});

it('(9.0.6 AT1) lists all organization types for an approved volunteer', async () => {
  const response = await TYPES(new Request('http://localhost/api/v1/me/certificates/types'), undefined);
  expect(await response.json()).toEqual([expect.objectContaining({ id: 1, expiryRequired: true, organizationName: 'SAPAA' })]);
});

it('(9.0.6 AT1) limits another profile to admins and downloads to owner logins or admins', async () => {
  tables.volunteer_certificates = [structuredClone(old)];
  await expect(listCertificates(owner, 7)).rejects.toMatchObject({ status: 403 });
  expect(await listCertificates(admin, 7)).toHaveLength(1);
  for (const caller of [owner, admin, { ...owner, userId: 'other-login' }]) {
    const response = await certificateDownload(caller, 3);
    expect(response.status).toBe(303);
    expect(mockSign).toHaveBeenCalledWith('old.pdf', 60, { download: 'old.pdf' });
  }
  mockSign.mockClear();
  await expect(certificateDownload({ ...owner, userId: 'stranger' }, 3)).rejects.toMatchObject({ status: 403 });
  expect(mockSign).not.toHaveBeenCalled();
});

it('(9.0.6 AT1) creates a fresh one-use path and refuses unsupported files', async () => {
  const first = await createCertificateUpload(owner, { contentType: 'application/pdf', size: 10 });
  const second = await createCertificateUpload(owner, { contentType: 'application/pdf', size: 10 });
  expect(first.path).toMatch(/^owner\/[0-9a-f-]+\.pdf$/);
  expect(second.path).not.toBe(first.path);
  for (const value of [{ contentType: 'image/svg+xml', size: 10 }, { contentType: 'toString', size: 10 }, { contentType: '__proto__', size: 10 }, { contentType: 'application/pdf', size: 0 }, { contentType: 'application/pdf', size: 15 * 1024 * 1024 + 1 }]) {
    await expect(createCertificateUpload(owner, value)).rejects.toMatchObject({ status: 400 });
  }
});

it('(9.0.6 AT2) inserts a renewal and keeps the old entry and approval unchanged', async () => {
  tables.volunteer_certificates = [structuredClone(old)];
  await saveCertificate(owner, input);
  expect(tables.volunteer_certificates).toHaveLength(2);
  expect(tables.volunteer_certificates[0]).toEqual(old);
  expect(tables.volunteer_certificates[1].status).toBe('pending');
  expect(operations.filter((operation) => operation.name === 'insert')).toHaveLength(1);
});

it('(9.0.6 AT2) keeps the old approval when a renewal fails or reuses a file', async () => {
  for (const code of ['23505', 'XX000']) {
    tables.volunteer_certificates = [structuredClone(old)];
    insertError = { code, message: 'Insert failed' };
    await expect(saveCertificate(owner, input)).rejects.toThrow(code === '23505' ? 'already submitted' : 'not saved');
    expect(tables.volunteer_certificates).toEqual([old]);
  }
});

it('(#681) removes the uploaded file when the save is refused after the upload', async () => {
  mockDownload.mockResolvedValueOnce({ data: null, error: { message: 'Object not found' } });
  await expect(saveCertificate(owner, input)).rejects.toThrow('could not be read');
  mockDownload.mockResolvedValueOnce({ data: new Blob(['<html>renamed</html>'], { type: 'application/pdf' }), error: null });
  await expect(saveCertificate(owner, input)).rejects.toThrow('must contain a PDF');
  insertError = { code: 'XX000', message: 'Insert failed' };
  await expect(saveCertificate(owner, input)).rejects.toThrow('not saved');
  expect(mockRemove.mock.calls).toEqual([[[path]], [[path]], [[path]]]);
  expect(tables.volunteer_certificates).toEqual([]);
});

it('(#681) keeps a refused file that a saved row uses or that is outside the caller folder', async () => {
  tables.volunteer_certificates = [{ ...structuredClone(old), storage_path: path }];
  insertError = { code: '23505', message: 'duplicate key' };
  await expect(saveCertificate(owner, input)).rejects.toThrow('already submitted');
  await expect(saveCertificate(owner, { ...input, path: path.replace('owner/', 'stranger/') })).rejects.toMatchObject({ status: 400 });
  expect(mockRemove).not.toHaveBeenCalled();
});

it('(#681) keeps the refusal when removing the file fails', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockDownload.mockResolvedValue({ data: null, error: { message: 'Object not found' } });
  mockRemove.mockResolvedValue({ data: null, error: { message: 'Storage down' } });
  await expect(saveCertificate(owner, input)).rejects.toMatchObject({ status: 400, message: 'The uploaded file could not be read. Upload it again.' });
  expect(mockRemove).toHaveBeenCalledWith([path]);
});

it('(9.0.6 AT3) refuses expiry before issue and permits equal or later dates', async () => {
  await expect(saveCertificate(owner, { ...input, expiryDate: '2025-12-31' })).rejects.toMatchObject({ status: 400, message: 'The expiry date must be on or after the issue date.' });
  expect(mockDownload).not.toHaveBeenCalled();
  expect(tables.volunteer_certificates).toEqual([]);
  for (const expiryDate of ['2026-01-01', '2027-01-01']) {
    expect(await saveCertificate(owner, { ...input, expiryDate })).toMatchObject({ expiryDate });
  }
});

it('(9.0.6 AT3) permits no expiry only when the saved type makes it optional', async () => {
  tables.certification_types[0].expiry_required = false;
  expect(await saveCertificate(owner, { ...input, expiryDate: null })).toMatchObject({ expiryDate: null });
  tables.certification_types[0].expiry_required = true;
  await expect(saveCertificate(owner, { ...input, expiryDate: null, expiryRequired: false })).rejects.toMatchObject({ status: 400 });
});

it('(9.0.6 AT1) reports read, storage and JSON failures without a new entry', async () => {
  const response = await POST(new Request('http://localhost/api/v1/me/certificates', { method: 'POST', body: '{' }), undefined);
  expect(response.status).toBe(400);
  mockDownload.mockResolvedValue({ data: null, error: { message: 'Storage offline' } });
  await expect(saveCertificate(owner, input)).rejects.toMatchObject({ status: 400 });
  readError = { message: 'Database offline' };
  await expect(listCertificates(owner)).rejects.toThrow('Database offline');
  expect(tables.volunteer_certificates).toEqual([]);
});

it('(9.0.6 AT1 deletion) permanently removes only the selected certificate and its stored file', async () => {
  const other = { ...old, id: 4, user_id: 'stranger', storage_path: 'other.pdf' };
  tables.volunteer_certificates = [structuredClone(old), other];
  const response = await DELETE(deleteRequest({ confirmed: true }), { params: Promise.resolve({ id: '3' }) });
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(await response.json()).toEqual({ id: 3 });
  expect(mockRemove).toHaveBeenCalledWith(['old.pdf']);
  expect(tables.volunteer_certificates).toEqual([other]);
  expect(operations.findIndex((operation) => operation.name === 'remove')).toBeLessThan(operations.findIndex((operation) => operation.name === 'delete'));
});

it('(9.0.6 AT1 deletion) permits the owner’s linked logins and admins to delete', async () => {
  for (const caller of [{ ...owner, userId: 'other-login' }, admin]) {
    tables.volunteer_certificates = [structuredClone(old)];
    expect(await deleteCertificate(caller, 3, { confirmed: true })).toEqual({ id: 3 });
    expect(tables.volunteer_certificates).toEqual([]);
  }
});

it.each([{}, { confirmed: false }, { confirmed: 'true' }, null, []])(
  '(9.0.6 AT1 deletion) refuses unconfirmed or invalid requests before accessing data: %j', async (body) => {
    const response = await DELETE(deleteRequest(body), { params: Promise.resolve({ id: '3' }) });
    expect(response.status).toBe(400);
    expect(operations).toEqual([]);
    expect(mockRemove).not.toHaveBeenCalled();
  },
);

it('(9.0.6 AT1 deletion) refuses a different member even when the body or user metadata claims admin access', async () => {
  tables.volunteer_certificates = [structuredClone(old)];
  mockGetUser.mockResolvedValue({ data: { user: { id: 'stranger', app_metadata: { authenticated: true, role: 'steward' }, user_metadata: { role: 'admin' } } }, error: null });
  const response = await DELETE(deleteRequest({ confirmed: true, isAdmin: true, userId: 'owner' }), { params: Promise.resolve({ id: '3' }) });
  expect(response.status).toBe(403);
  expect(mockRemove).not.toHaveBeenCalled();
  expect(operations.some((operation) => operation.name === 'delete')).toBe(false);
  expect(tables.volunteer_certificates).toEqual([old]);
});

it('(9.0.6 AT1 deletion) keeps the record when file removal fails', async () => {
  tables.volunteer_certificates = [structuredClone(old)];
  mockRemove.mockResolvedValueOnce({ data: null, error: { message: 'Storage offline' } });
  await expect(deleteCertificate(owner, 3, { confirmed: true })).rejects.toMatchObject({ status: 502 });
  expect(operations.some((operation) => operation.name === 'delete')).toBe(false);
  expect(tables.volunteer_certificates).toEqual([old]);
});

it('(9.0.6 AT1 deletion) reports partial failure and can retry when the file is already removed', async () => {
  tables.volunteer_certificates = [structuredClone(old)];
  deleteError = { message: 'Database offline' };
  await expect(deleteCertificate(owner, 3, { confirmed: true })).rejects.toMatchObject({ status: 503, message: expect.stringContaining('file was removed') });
  expect(tables.volunteer_certificates).toEqual([old]);
  deleteError = null;
  expect(await deleteCertificate(owner, 3, { confirmed: true })).toEqual({ id: 3 });
  expect(mockRemove).toHaveBeenCalledTimes(2);
  expect(tables.volunteer_certificates).toEqual([]);
});

it('(9.0.6 AT1 deletion) refuses a missing certificate, invalid id or malformed confirmation without removing a file', async () => {
  await expect(deleteCertificate(owner, 999, { confirmed: true })).rejects.toMatchObject({ status: 404 });
  await expect(deleteCertificate(owner, NaN, { confirmed: true })).rejects.toMatchObject({ status: 400 });
  const response = await DELETE(new Request('http://localhost/api/v1/me/certificates/3', { method: 'DELETE', body: '{' }), { params: Promise.resolve({ id: '3' }) });
  expect(response.status).toBe(400);
  expect(mockRemove).not.toHaveBeenCalled();
});
