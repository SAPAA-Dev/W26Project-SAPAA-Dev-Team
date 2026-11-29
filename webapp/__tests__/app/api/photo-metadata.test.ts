jest.mock('next/server', () => ({ NextResponse: { json: (body: unknown, init?: { status: number }) => ({ status: init?.status ?? 200, json: async () => body }) } }));
jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));
import { PATCH } from '@/app/api/site-images/route';
import { createClient, createServerSupabase } from '@/utils/supabase/server';

let mockUser: { id: string; app_metadata: { authenticated: boolean; role: string } } | null;
let mockPhoto: Record<string, unknown> | null;
let mockReport: { user_id: string; site_id: number } | null;
let mockReportError: { message: string } | null;
let mockWriteError: object | null;
const mockUpdate = jest.fn();
const mockFrom = jest.fn();
const request = (body: unknown, kind = 'homepage_image_uploads', id = '1') => new Request(`https://app.test/api/site-images?id=${id}&kind=${kind}`, { method: 'PATCH', body: JSON.stringify(body) });
beforeEach(() => {
  jest.clearAllMocks(); mockUser = { id: 'owner', app_metadata: { authenticated: true, role: 'steward' } }; mockPhoto = { id: 1, user_id: 'owner', response_id: 41 }; mockWriteError = null;
  mockReport = { user_id: 'owner', site_id: 7 };
  mockReportError = null;
  (createClient as jest.Mock).mockImplementation(async () => ({ auth: { getUser: async () => ({ data: { user: mockUser }, error: null }) } }));
  mockFrom.mockImplementation((table: string) => {
    const query = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      update: mockUpdate,
      maybeSingle: async () => table === 'form_responses'
        ? { data: mockReport, error: mockReportError }
        : { data: mockPhoto, error: null },
      single: async () => ({ data: { id: 1 }, error: mockWriteError }),
    };
    mockUpdate.mockReturnValue(query);
    return query;
  });
  (createServerSupabase as jest.Mock).mockReturnValue({ from: mockFrom });
});
it.each(['steward', 'admin'])('(V3-12 AT1) saves allowed photo fields for the %s owner', async (role) => {
  mockUser!.app_metadata.role = role;
  expect((await PATCH(request({ caption: ' Pond ', date: '2023-07-23', photographer: 'Ann', identifier: 'P1' }))).status).toBe(200);
  expect(mockUpdate).toHaveBeenCalledWith({ caption: 'Pond', date: '2023-07-23', photographer: 'Ann', identifier: 'P1' });
});
it('(V3-12 AT1) lets an admin edit another uploader’s image', async () => {
  mockUser!.app_metadata.role = 'admin'; mockPhoto!.user_id = 'other';
  expect((await PATCH(request({ caption: 'Pond' }))).status).toBe(200);
});
it('(V3-12 AT2) refuses another steward and writes nothing', async () => {
  mockPhoto!.user_id = 'other'; expect((await PATCH(request({ caption: 'Pond' }))).status).toBe(403); expect(mockUpdate).not.toHaveBeenCalled();
});
it('(V3-12 AT2) applies the report writer check to attachments', async () => {
  expect((await PATCH(request({ caption: 'Pond' }, 'attachments'))).status).toBe(200);
  expect(mockFrom).toHaveBeenCalledWith('form_responses');
  mockReport!.user_id = 'another-steward';
  mockUpdate.mockClear();
  expect((await PATCH(request({ caption: 'Pond' }, 'attachments'))).status).toBe(403); expect(mockUpdate).not.toHaveBeenCalled();
});
it.each([['admin', 404], ['steward', 403]])('(#685) reports a missing attachment report to a %s as %s', async (role, status) => {
  mockUser!.app_metadata.role = role;
  mockReport = null;
  const response = await PATCH(request({ caption: 'Pond' }, 'attachments'));
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error: role === 'admin' ? 'Report not found.' : 'Forbidden' });
  expect(mockUpdate).not.toHaveBeenCalled();
});
it.each([['admin', 404], ['steward', 403]])('(#685) refuses an attachment with no report id for a %s', async (role, status) => {
  mockUser!.app_metadata.role = role;
  mockPhoto!.response_id = null;
  const response = await PATCH(request({ caption: 'Pond' }, 'attachments'));
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error: role === 'admin' ? 'Report not found.' : 'Forbidden' });
  expect(mockFrom).not.toHaveBeenCalledWith('form_responses');
  expect(mockUpdate).not.toHaveBeenCalled();
});
it('(#685) returns 500 for a report lookup failure and does not update the attachment', async () => {
  mockReportError = { message: 'Database unavailable' };
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const response = await PATCH(request({ caption: 'Pond' }, 'attachments'));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Photo details were not saved. Try again.' });
    expect(mockUpdate).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});
it.each([null, false])('(V3-12 AT2) refuses a signed-out or unapproved caller: %s', async (approved) => {
  if (approved === null) mockUser = null; else mockUser!.app_metadata.authenticated = approved;
  expect((await PATCH(request({ caption: 'Pond' }))).status).toBe(approved === null ? 401 : 403); expect(mockFrom).not.toHaveBeenCalled();
});
it.each<unknown>([{ storage_key: 'other' }, { constructor: 'invalid' }, { date: '2023-02-31' }, { date: 'bad' }, { caption: 1 }, { caption: 'x'.repeat(10001) }, {}])('(V3-12 AT2) rejects invalid or unapproved fields: %j', async (body) => {
  expect((await PATCH(request(body))).status).toBe(400); expect(mockUpdate).not.toHaveBeenCalled();
});
it('(V3-12 AT2) rejects invalid table names and ids', async () => {
  expect((await PATCH(request({ caption: 'Pond' }, 'users'))).status).toBe(400);
  expect((await PATCH(request({ caption: 'Pond' }, 'attachments', '-1'))).status).toBe(400);
});
it('(V3-12 AT2) reports missing photos and save failures', async () => {
  mockPhoto = null; expect((await PATCH(request({ caption: 'Pond' }))).status).toBe(404);
  mockPhoto = { user_id: 'owner' }; mockWriteError = { message: 'failed' };
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  expect((await PATCH(request({ caption: 'Pond' }))).status).toBe(500); error.mockRestore();
});
