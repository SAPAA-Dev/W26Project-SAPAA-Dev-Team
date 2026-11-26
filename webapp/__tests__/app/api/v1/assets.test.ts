/** @jest-environment node */
const mockFindSite = jest.fn();
const mockResult = jest.fn();
const mockInsert = jest.fn();
const mockRpc = jest.fn();
const mockEqs: [string, unknown][] = [];

// One chainable stand-in for the query builder: every step returns it, awaiting it (or single/maybeSingle) gives mockResult().
const chain: Record<string, unknown> = {};
for (const m of ['select', 'order']) chain[m] = () => chain;
chain.eq = (column: string, value: unknown) => (mockEqs.push([column, value]), chain);
chain.insert = (row: unknown) => (mockInsert(row), chain);
chain.single = () => mockResult();
chain.maybeSingle = () => mockResult();
chain.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(mockResult()).then(resolve, reject);

jest.mock('@/lib/api/v1/server/db', () => ({ db: () => ({ from: () => chain, rpc: (...args: unknown[]) => (mockRpc(...args), chain) }) }));
jest.mock('@/lib/api/v1/server/sites', () => ({ findSite: (...a: unknown[]) => mockFindSite(...a) }));

import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { createSiteAsset, listSiteAssets, updateSiteAsset } from '@/lib/api/v1/server/assets';

const volunteer: Caller = { userId: 'u1', email: 'v@x.ca', isAdmin: false };
const admin: Caller = { userId: 'a1', email: 'a@x.ca', isAdmin: true };

const row = (over: Record<string, unknown> = {}) => ({
  id: 1,
  parent_asset_id: null,
  kind: 'gate',
  name: 'Riverlot 56 gate',
  ownership: 'owned',
  lock_status: 'locked',
  latitude: null,
  longitude: null,
  notes: '',
  created_at: '2026-11-02T00:00:00Z',
  ...over,
});

const refusal = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e instanceof HttpError ? { status: e.status, message: e.message } : e;
  }
  return null;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockEqs.length = 0;
  mockFindSite.mockResolvedValue({ id: 7, namesite: 'Riverlot 56' });
});

describe('site assets: list (US 8.0.6)', () => {
  it('(US 8.0.6) a volunteer reads the site assets as camelCase, including the gate lock and its signs (AT1, AT2)', async () => {
    mockResult.mockResolvedValue({
      data: [row(), row({ id: 2, parent_asset_id: 1, kind: 'sign', name: 'Sign 1', lock_status: null })],
      error: null,
    });
    const assets = await listSiteAssets(volunteer, 'Riverlot 56');
    expect(assets).toHaveLength(2);
    expect(assets[0]).toMatchObject({ id: 1, kind: 'gate', lockStatus: 'locked', parentId: null });
    expect(assets[1]).toMatchObject({ kind: 'sign', parentId: 1, lockStatus: null });
    expect(mockEqs).toContainEqual(['site_id', 7]);
  });

  it('(US 8.0.6) a database error is not hidden', async () => {
    mockResult.mockResolvedValue({ data: null, error: { message: 'boom' } });
    await expect(listSiteAssets(volunteer, 'Riverlot 56')).rejects.toThrow('boom');
  });
});

describe('site assets: create (US 8.0.6)', () => {
  it('(US 8.0.6) an admin adds a gate with its type and location, and it comes back (AT1)', async () => {
    mockResult.mockResolvedValue({ data: row({ latitude: 53.5, longitude: -113.4 }), error: null });
    const created = await createSiteAsset(admin, 'Riverlot 56', {
      kind: 'gate',
      name: ' Riverlot 56 gate ',
      latitude: 53.5,
      longitude: -113.4,
      lockStatus: 'locked',
    });
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ site_id: 7, kind: 'gate', name: 'Riverlot 56 gate', ownership: 'owned', latitude: 53.5, longitude: -113.4, created_by: 'a1' })
    );
    expect(created).toMatchObject({ kind: 'gate', latitude: 53.5, longitude: -113.4 });
  });

  it.each(['gate', 'sign', 'shelter', 'outhouse', 'trail'])('(US 8.0.6) accepts the type %s (AT1)', async (kind) => {
    mockResult.mockResolvedValue({ data: row({ kind }), error: null });
    await expect(createSiteAsset(admin, 'Riverlot 56', { kind })).resolves.toMatchObject({ kind });
  });

  it('(US 8.0.6) a sign records the gate as its parent, and the lock status is stored on the gate (AT2)', async () => {
    mockResult
      .mockResolvedValueOnce({ data: { id: 1 }, error: null }) // the parent lookup
      .mockResolvedValueOnce({ data: row({ id: 2, parent_asset_id: 1, kind: 'sign' }), error: null });
    await createSiteAsset(admin, 'Riverlot 56', { kind: 'sign', parentId: 1 });
    expect(mockEqs).toEqual(expect.arrayContaining([['id', 1], ['site_id', 7]]));
    expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({ parent_asset_id: 1, kind: 'sign' }));
  });

  it('(US 8.0.6) a parent from another site is refused (AT2)', async () => {
    mockResult.mockResolvedValueOnce({ data: null, error: null });
    expect(await refusal(createSiteAsset(admin, 'Riverlot 56', { kind: 'sign', parentId: 99 }))).toMatchObject({ status: 400 });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it.each([undefined, '', 'tree', 5, null])('(US 8.0.6) kind %p is refused with "Choose an asset type." and nothing is saved (AT3)', async (kind) => {
    expect(await refusal(createSiteAsset(admin, 'Riverlot 56', { kind }))).toEqual({ status: 400, message: 'Choose an asset type.' });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('(US 8.0.6) a volunteer cannot add an asset (403)', async () => {
    expect(await refusal(createSiteAsset(volunteer, 'Riverlot 56', { kind: 'gate' }))).toMatchObject({ status: 403 });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it.each([
    ['ownership', { ownership: 'rented' }],
    ['lock status', { lockStatus: 'jammed' }],
    ['only a latitude', { latitude: 53 }],
    ['only a longitude', { longitude: -113 }],
    ['latitude out of range', { latitude: 91, longitude: 0 }],
    ['longitude out of range', { latitude: 0, longitude: 181 }],
    ['a text latitude', { latitude: '53', longitude: 0 }],
    ['a long name', { name: 'x'.repeat(201) }],
    ['long notes', { notes: 'x'.repeat(2001) }],
    ['a text parent id', { parentId: '1' }],
  ])('(US 8.0.6) refuses %s with a 400', async (_label, extra) => {
    expect(await refusal(createSiteAsset(admin, 'Riverlot 56', { kind: 'gate', ...extra }))).toMatchObject({ status: 400 });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it.each([null, 'gate', [], 7])('(US 8.0.6) refuses a body that is not an object (%p)', async (body) => {
    expect(await refusal(createSiteAsset(admin, 'Riverlot 56', body))).toMatchObject({ status: 400 });
  });

  it('(US 8.0.6) the three ownership values are accepted', async () => {
    for (const ownership of ['owned', 'on_loan', 'on_site_not_owned']) {
      mockResult.mockResolvedValueOnce({ data: row({ ownership }), error: null });
      await expect(createSiteAsset(admin, 'Riverlot 56', { kind: 'gate', ownership })).resolves.toMatchObject({ ownership });
    }
  });
});

describe('issue #365 asset editing (AT1)', () => {
  beforeEach(() => mockResult.mockReset());

  it('(#365 AT1) updates only supplied fields and returns the saved asset', async () => {
    mockResult.mockResolvedValue({ data: row({ name: 'West gate', notes: 'New hinges' }), error: null });
    expect(await updateSiteAsset(admin, 'Riverlot 56', '1', { name: ' West gate ', notes: 'New hinges' }))
      .toMatchObject({ id: 1, name: 'West gate', lockStatus: 'locked', notes: 'New hinges' });
    expect(mockFindSite).toHaveBeenCalledWith('Riverlot 56', true);
    expect(mockRpc).toHaveBeenCalledWith('update_site_asset', {
      asset_site_id: 7, target_asset_id: 1, asset_patch: { name: 'West gate', notes: 'New hinges' },
    });
  });

  it('(#365 AT1) clears optional values explicitly', async () => {
    mockResult.mockResolvedValue({ data: row({ lock_status: null, parent_asset_id: null }), error: null });
    await updateSiteAsset(admin, 'Riverlot 56', '1', {
      name: '', notes: '', parentId: null, lockStatus: null, latitude: null, longitude: null,
    });
    expect(mockRpc).toHaveBeenCalledWith('update_site_asset', expect.objectContaining({
      asset_patch: { name: '', notes: '', parent_asset_id: null, lock_status: null, latitude: null, longitude: null },
    }));
  });

  it('(#365 AT1) rejects a steward before any site or database access', async () => {
    await expect(updateSiteAsset(volunteer, 'Riverlot 56', '1', { name: 'Gate' })).rejects.toMatchObject({ status: 403 });
    expect(mockFindSite).not.toHaveBeenCalled();
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it.each(['0', '-1', '1.5', 'abc', '9007199254740992'])(
    '(#365 AT1) rejects an invalid asset id %s', async (id) => {
      await expect(updateSiteAsset(admin, 'Riverlot 56', id, { name: 'Gate' })).rejects.toMatchObject({ status: 400 });
      expect(mockRpc).not.toHaveBeenCalled();
    },
  );

  it.each([
    null, [], 'gate', {}, { kind: null }, { kind: 'tree' }, { ownership: null }, { ownership: 'rented' },
    { parentId: 0 }, { parentId: '2' }, { lockStatus: 'jammed' }, { name: 'x'.repeat(201) },
    { notes: 'x'.repeat(2001) }, { name: 7 }, { latitude: 91 }, { longitude: NaN },
    { latitude: null, longitude: 10 }, { latitude: '53' }, { site_id: 99 }, { id: 99 },
  ])('(#365 AT1) rejects invalid or immutable fields %p', async (body) => {
    await expect(updateSiteAsset(admin, 'Riverlot 56', '1', body)).rejects.toMatchObject({ status: 400 });
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it('(#365 AT1) lets the transaction check a coordinate against the saved other coordinate', async () => {
    mockResult.mockResolvedValue({ data: row({ latitude: 54, longitude: -113 }), error: null });
    await updateSiteAsset(admin, 'Riverlot 56', '1', { latitude: 54 });
    expect(mockRpc).toHaveBeenCalledWith('update_site_asset', expect.objectContaining({ asset_patch: { latitude: 54 } }));
  });

  it.each([
    ['PT400', 'The parent must be an asset of this site.', 400],
    ['PT400', 'An asset cannot belong to itself or one of its children.', 400],
    ['PT404', 'Asset not found at this site.', 404],
  ])('(#365 AT1) returns database validation %s / %s', async (code, message, status) => {
    mockResult.mockResolvedValue({ data: null, error: { code, message } });
    await expect(updateSiteAsset(admin, 'Riverlot 56', '1', { parentId: 2 })).rejects.toMatchObject({ status, message });
  });

  it('(#365 AT1) stops when the site is missing', async () => {
    mockFindSite.mockRejectedValue(new HttpError(404, 'Site not found.'));
    await expect(updateSiteAsset(admin, 'Missing', '1', { name: 'Gate' })).rejects.toMatchObject({ status: 404 });
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it('(#365 AT1) reports a failed save', async () => {
    mockResult.mockResolvedValue({ data: null, error: { message: 'Asset store unavailable.' } });
    await expect(updateSiteAsset(admin, 'Riverlot 56', '1', { name: 'Gate' })).rejects.toThrow('Asset store unavailable.');
  });
});
