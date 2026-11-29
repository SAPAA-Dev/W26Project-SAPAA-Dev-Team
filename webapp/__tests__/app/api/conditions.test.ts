import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { createConditionPhotoUpload, createSiteCondition, listSiteConditions } from '@/lib/api/v1/server/conditions';
import { db } from '@/lib/api/v1/server/db';
import { getPersonLabels } from '@/lib/personLabels';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));
jest.mock('@/lib/api/v1/server/db', () => ({ db: jest.fn() }));
jest.mock('@/lib/personLabels', () => ({ getPersonLabels: jest.fn() }));
jest.mock('@/lib/api/v1/server/sites', () => ({ findSite: jest.fn(async () => ({ id: 7, namesite: 'Riverlot 56' })) }));

const caller: Caller = { userId: 'user-1', email: null, isAdmin: false };
const KEY = 'user-1/0b9b3e0e-5a3c-4c53-9c1f-3f6b2a1d7e10.jpg';
const base = { category: 'missing_sign', severity: 'medium', latitude: 53.5, longitude: -113.5 };

/** A chainable stand-in for a PostgREST query: every builder method returns itself, awaiting gives `result`. */
function query(result: { data: unknown; error: { message: string } | null }) {
  const q: Record<string, jest.Mock> & { then?: unknown } = {};
  for (const m of ['select', 'eq', 'order', 'insert']) q[m] = jest.fn(() => q);
  q.maybeSingle = jest.fn(async () => result);
  q.single = jest.fn(async () => result);
  q.then = (resolve: (r: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return q;
}

const row = (id: number, extra = {}) => ({
  id, site_id: 7, asset_id: null, category: 'missing_sign', description: '', severity: null, status: 'reported',
  latitude: 53.5, longitude: -113.5, photo_path: null, reporter_name: 'Ana', observed_at: '2026-11-02T18:00:00Z',
  inspection_order_id: null, work_order_id: null, sites_pa: { namesite: 'Riverlot 56' }, ...extra,
});

function setup(
  tables: Record<string, ReturnType<typeof query>>,
  storage: Record<string, jest.Mock> = {},
  rpc: jest.Mock = jest.fn(async () => ({ data: true, error: null })),
) {
  (db as jest.Mock).mockReturnValue({
    from: (t: string) => tables[t],
    rpc,
    storage: { from: () => storage },
  });
}
const ok = { data: { id: 1 }, error: null };
const fail = (message = 'x') => ({ data: null, error: { message } });
const status = async (p: Promise<unknown>) => p.then(() => 0, (e: HttpError) => e.status);

beforeEach(() => {
  jest.clearAllMocks();
  (getPersonLabels as jest.Mock).mockResolvedValue(new Map());
});

describe('(US 10.0.2) report a site condition', () => {
  it('(AT1) saves a missing-sign report linked to the asset and the inspection order, with its photo', async () => {
    const conditions = query({ data: row(1, { asset_id: 3, inspection_order_id: 9, photo_path: KEY, severity: 'medium' }), error: null });
    const createSignedUrl = jest.fn(async () => ({ data: { signedUrl: 'https://signed/photo' }, error: null }));
    setup({ site_conditions: conditions, site_assets: query(ok), work_orders: query(ok) }, { createSignedUrl });

    const saved = await createSiteCondition(caller, 'Riverlot 56', {
      ...base, description: 'Only two signs', assetId: 3, inspectionOrderId: 9, photoPath: KEY, reporterName: 'Ana', reporterPhone: '780',
    });

    expect(conditions.insert).toHaveBeenCalledWith(expect.objectContaining({
      site_id: 7, asset_id: 3, inspection_order_id: 9, category: 'missing_sign', severity: 'medium', status: 'reported',
      photo_path: KEY, reporter_user_id: 'user-1', latitude: 53.5, longitude: -113.5, reporter_name: 'Ana',
    }));
    expect(saved).toMatchObject({ category: 'missing_sign', status: 'reported', assetId: 3, inspectionOrderId: 9, photoUrl: 'https://signed/photo', siteSlug: 'Riverlot 56' });
  });

  it('(AT1) accepts a report with no photo, severity or links', async () => {
    const conditions = query({ data: row(2), error: null });
    setup({ site_conditions: conditions });
    const saved = await createSiteCondition(caller, 'Riverlot 56', { category: 'fallen_tree', latitude: 1, longitude: 2 });
    expect(conditions.insert).toHaveBeenCalledWith(expect.objectContaining({ severity: null, photo_path: null, asset_id: null }));
    expect(saved.photoUrl).toBeNull();
  });

  it('(AT2) lists two reports of one visit as separate pins, newest first, with all photos signed in one call', async () => {
    const rows = [
      row(2, { category: 'fallen_tree', latitude: 53.5005, longitude: -113.5, photo_path: 'user-1/b.jpg' }),
      row(1, { latitude: 53.5, longitude: -113.5, photo_path: 'user-1/a.jpg' }),
    ];
    const conditions = query({ data: rows, error: null });
    const createSignedUrls = jest.fn(async () => ({
      data: [{ path: 'user-1/a.jpg', signedUrl: 'u-a' }, { path: 'user-1/b.jpg', signedUrl: 'u-b' }], error: null,
    }));
    setup({ site_conditions: conditions }, { createSignedUrls });

    const list = await listSiteConditions(caller, 'Riverlot 56');

    expect(conditions.order).toHaveBeenCalledWith('observed_at', { ascending: false });
    expect(createSignedUrls).toHaveBeenCalledTimes(1);
    expect(list.map((c) => [c.category, c.latitude, c.photoUrl])).toEqual([['fallen_tree', 53.5005, 'u-b'], ['missing_sign', 53.5, 'u-a']]);
  });

  it('(US 11.0.4 AT2) signs the after photo of a resolved condition', async () => {
    const rows = [row(2, { status: 'resolved', resolved_photo_path: 'user-1/after.jpg' })];
    setup(
      { site_conditions: query({ data: rows, error: null }) },
      { createSignedUrls: jest.fn(async () => ({ data: [{ path: 'user-1/after.jpg', signedUrl: 'u-after' }], error: null })) },
    );

    const list = await listSiteConditions(caller, 'Riverlot 56');

    expect(list[0]).toMatchObject({ status: 'resolved', resolvedPhotoUrl: 'u-after' });
  });

  it('(1.0.7 MA-connect) lists the reporter as the person, and null for a login with no person or a failed lookup', async () => {
    const rows = [row(2, { reporter_user_id: 'user-1' }), row(1, { reporter_user_id: 'user-9' }), row(3)];
    setup({ site_conditions: query({ data: rows, error: null }) }, { createSignedUrls: jest.fn(async () => ({ data: [], error: null })) });
    (getPersonLabels as jest.Mock).mockResolvedValue(new Map([['user-1', { label: 'Frank Potter · SAPAA-000123' }]]));

    const list = await listSiteConditions(caller, 'Riverlot 56');

    expect(getPersonLabels).toHaveBeenCalledWith(['user-1', 'user-9', undefined]);
    expect(list.map((c) => c.reportedBy)).toEqual(['Frank Potter · SAPAA-000123', null, null]);
    // The typed name stays: it is what the reporter wrote.
    expect(list[0].reporterName).toBe('Ana');
  });

  it('(AT3) saves nothing when the photo is not in the bucket', async () => {
    const conditions = query({ data: row(3), error: null });
    const createSignedUrl = jest.fn(async () => ({ data: null, error: { message: 'Object not found' } }));
    setup({ site_conditions: conditions }, { createSignedUrl });
    await expect(createSiteCondition(caller, 'Riverlot 56', { ...base, photoPath: KEY })).rejects.toMatchObject({
      status: 400, message: 'The photo did not save. Try again.',
    });
    expect(conditions.insert).not.toHaveBeenCalled();
  });

  it.each([
    ['a photo in another account folder', { photoPath: 'user-2/0b9b3e0e-5a3c-4c53-9c1f-3f6b2a1d7e10.jpg' }],
    ['a photo path that climbs out of the folder', { photoPath: 'user-1/../user-2/x.jpg' }],
    ['a photo path that is not a key', { photoPath: 'user-1/anything.jpg' }],
    ['a photo path that is not text', { photoPath: 5 }],
  ])('(AT3) refuses %s', async (_name, extra) => {
    const conditions = query({ data: row(3), error: null });
    setup({ site_conditions: conditions });
    expect(await status(createSiteCondition(caller, 'Riverlot 56', { ...base, ...extra }))).toBe(400);
    expect(conditions.insert).not.toHaveBeenCalled();
  });

  it.each([
    ['an unknown category', { category: 'bear' }, 'Choose what the problem is.'],
    ['no category', { category: undefined }, 'Choose what the problem is.'],
    ['a latitude out of range', { latitude: 91 }, 'Drop a pin'],
    ['a longitude that is not a number', { longitude: '12' }, 'Drop a pin'],
    ['a missing pin', { latitude: undefined, longitude: undefined }, 'Drop a pin'],
    ['an unknown severity', { severity: 'extreme' }, 'Severity'],
    ['an over-long description', { description: 'x'.repeat(2001) }, 'description'],
    ['a fractional asset id', { assetId: 1.5 }, 'asset'],
  ])('refuses %s', async (_name, extra, message) => {
    const conditions = query({ data: row(3), error: null });
    setup({ site_conditions: conditions });
    await expect(createSiteCondition(caller, 'Riverlot 56', { ...base, ...extra })).rejects.toMatchObject({
      status: 400, message: expect.stringContaining(message),
    });
    expect(conditions.insert).not.toHaveBeenCalled();
  });

  it('refuses an asset or inspection order that is not on this site', async () => {
    const conditions = query({ data: row(3), error: null });
    setup({ site_conditions: conditions, site_assets: query({ data: null, error: null }), work_orders: query(ok) });
    expect(await status(createSiteCondition(caller, 'Riverlot 56', { ...base, assetId: 99 }))).toBe(400);

    const orders = query({ data: null, error: null });
    setup({ site_conditions: conditions, site_assets: query(ok), work_orders: orders });
    expect(await status(createSiteCondition(caller, 'Riverlot 56', { ...base, inspectionOrderId: 4 }))).toBe(400);
    expect(orders.eq).toHaveBeenCalledWith('kind', 'standing');
    expect(orders.eq).toHaveBeenCalledWith('site_id', 7);
    expect(conditions.insert).not.toHaveBeenCalled();
  });

  it('refuses a body that is not an object', async () => {
    setup({});
    expect(await status(createSiteCondition(caller, 'Riverlot 56', null))).toBe(400);
    expect(await status(createSiteCondition(caller, 'Riverlot 56', [1]))).toBe(400);
  });

  it('throws a server error when the insert fails', async () => {
    setup({ site_conditions: query(fail('boom')) });
    await expect(createSiteCondition(caller, 'Riverlot 56', base)).rejects.toThrow('boom');
  });

  it('(#681) removes the uploaded photo when the report is refused after the upload', async () => {
    const remove = jest.fn(async () => ({ data: [], error: null }));
    const rpc = jest.fn(async () => ({ data: false, error: null }));
    const missing = query({ data: null, error: null });
    setup({ site_conditions: query(fail('boom')), site_assets: missing, work_orders: missing }, { remove }, rpc);
    const refusals = [{ category: 'bear' }, { latitude: 91 }, { severity: 'extreme' }, { assetId: 99 }, { inspectionOrderId: 4 }];
    for (const extra of refusals) {
      expect(await status(createSiteCondition(caller, 'Riverlot 56', { ...base, ...extra, photoPath: KEY }))).toBe(400);
    }
    expect(rpc).toHaveBeenCalledWith('is_site_delete_photo_referenced', { p_photo_path: KEY });
    expect(remove.mock.calls).toEqual(Array(refusals.length).fill([[KEY]]));
  });

  it('(#681) keeps a refused photo that a row uses, that is in another folder, or that cannot be checked', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const remove = jest.fn(async () => ({ data: [], error: null }));
    const refuse = (photoPath: string) => createSiteCondition(caller, 'Riverlot 56', { ...base, category: 'bear', photoPath });
    setup({}, { remove });
    await expect(refuse(KEY)).rejects.toMatchObject({ status: 400, message: 'Choose what the problem is.' });
    setup({}, { remove }, jest.fn(async () => ({ data: null, error: { message: 'down' } })));
    await expect(refuse(KEY)).rejects.toMatchObject({ status: 400 });
    const rpc = jest.fn(async () => ({ data: false, error: null }));
    setup({}, { remove }, rpc);
    await expect(refuse('user-2/0b9b3e0e-5a3c-4c53-9c1f-3f6b2a1d7e10.jpg')).rejects.toMatchObject({ status: 400 });
    expect(rpc).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();

    remove.mockRejectedValue(new Error('Storage down'));
    await expect(refuse(KEY)).rejects.toMatchObject({ status: 400, message: 'Choose what the problem is.' });
    expect(remove).toHaveBeenCalledWith([KEY]);
  });
});

describe('(US 10.0.2) condition photo upload', () => {
  it('(AT1) hands out a signed upload URL for a key in the caller folder', async () => {
    const createSignedUploadUrl = jest.fn(async (path: string) => ({ data: { path, signedUrl: 'https://upload' }, error: null }));
    setup({}, { createSignedUploadUrl });
    const out = await createConditionPhotoUpload(caller, 'Riverlot 56', { contentType: 'image/heic' });
    expect(out.signedUrl).toBe('https://upload');
    expect(out.path).toMatch(/^user-1\/[0-9a-f-]{36}\.heic$/);
  });

  it('refuses a file type that is not a photo', async () => {
    setup({}, { createSignedUploadUrl: jest.fn() });
    expect(await status(createConditionPhotoUpload(caller, 'Riverlot 56', { contentType: 'application/pdf' }))).toBe(400);
    expect(await status(createConditionPhotoUpload(caller, 'Riverlot 56', {}))).toBe(400);
  });

  it('(AT3) fails the step when no upload URL can be made', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    setup({}, { createSignedUploadUrl: jest.fn(async () => ({ data: null, error: { message: 'no' } })) });
    await expect(createConditionPhotoUpload(caller, 'Riverlot 56', { contentType: 'image/png' })).rejects.toThrow('Could not prepare');
  });
});

describe('(US 10.0.1) log a visit on a standing order', () => {
  it('(US 10.0.1 AT1) saves a visit on a standing inspection order of the same site', async () => {
    const conditions = query({ data: row(1, { inspection_order_id: 5 }), error: null });
    setup({ site_conditions: conditions, work_orders: query(ok) });

    const saved = await createSiteCondition(caller, 'Riverlot 56', { ...base, inspectionOrderId: 5 });

    expect(conditions.insert).toHaveBeenCalledWith(expect.objectContaining({ inspection_order_id: 5 }));
    expect(saved.inspectionOrderId).toBe(5);
  });

  it('(US 10.0.1 AT1) refuses a visit on an order that is not a standing order', async () => {
    const conditions = query({ data: row(1), error: null });
    const orders = query({ data: null, error: null });
    setup({ site_conditions: conditions, work_orders: orders });

    await expect(createSiteCondition(caller, 'Riverlot 56', { ...base, inspectionOrderId: 5 })).rejects.toMatchObject({
      status: 400,
      message: 'That inspection order is not on this site.',
    });
    expect(orders.eq).toHaveBeenCalledWith('kind', 'standing');
    expect(conditions.insert).not.toHaveBeenCalled();
  });
});
