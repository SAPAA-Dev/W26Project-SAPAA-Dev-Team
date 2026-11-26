/** @jest-environment node */
const mockFindSite = jest.fn();
const results: Record<string, jest.Mock> = {};
const calls: { table: string; op: string; args: unknown[] }[] = [];

// A chainable stub: every method records itself and returns the chain; awaiting it (or single/maybeSingle) resolves the queued result.
function chain(table: string) {
  const op = { name: 'select' };
  const proxy: unknown = new Proxy(() => undefined, {
    get: (_t, prop: string) => {
      if (prop === 'then') return (res: (v: unknown) => void) => res(results[`${table}.${op.name}`]());
      return (...args: unknown[]) => {
        if (['select', 'insert', 'upsert', 'update'].includes(prop) && !(prop === 'select' && op.name !== 'select')) op.name = prop;
        calls.push({ table, op: prop, args });
        if (prop === 'single' || prop === 'maybeSingle') return Promise.resolve(results[`${table}.${op.name}`]());
        return proxy;
      };
    },
  });
  return proxy;
}
jest.mock('@/lib/api/v1/server/db', () => ({
  ...jest.requireActual('@/lib/api/v1/server/db'),
  db: () => ({ from: (t: string) => chain(t) }),
}));
jest.mock('@/lib/api/v1/server/sites', () => ({ findSite: (...a: unknown[]) => mockFindSite(...a) }));

import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { createOrgSite, listOrganizations, listOrgSites, saveSiteBoundary } from '@/lib/api/v1/server/orgSites';

const admin: Caller = { userId: 'a', email: 'a@x.ca', isAdmin: true };
const steward: Caller = { userId: 's', email: 's@x.ca', isAdmin: false };
const status = async (p: Promise<unknown>) => {
  try {
    await p;
    return 200;
  } catch (e) {
    return e instanceof HttpError ? e.status : 500;
  }
};
const on = (key: string, value: unknown) => (results[key] = jest.fn().mockReturnValue(value));
const sawWrite = (table: string, op: string) => calls.some((c) => c.table === table && c.op === op);

const ring = [[-113.5, 53.5], [-113.4, 53.5], [-113.4, 53.6], [-113.5, 53.5]];
const geometry = { type: 'MultiPolygon', coordinates: [[ring]] };

beforeEach(() => {
  calls.length = 0;
  for (const k of Object.keys(results)) delete results[k];
  mockFindSite.mockReset().mockResolvedValue({ id: 9, namesite: 'Bunchberry Meadows' });
});

describe('add a site by hand (US 8.0.2)', () => {
  it('(US 8.0.2) saves the site for the organization with no government ID and returns it (AT1, AT2)', async () => {
    on('organizations.select', { data: { id: 1 }, error: null });
    on('sites_pa.insert', { data: { id: 9, namesite: 'Bunchberry Meadows', organization_id: 1, protected_area_id: null }, error: null });
    const site = await createOrgSite(admin, { name: '  Bunchberry Meadows ', organizationId: 1 });
    expect(site).toEqual({ id: 9, slug: 'Bunchberry Meadows', name: 'Bunchberry Meadows', organizationId: 1, hasBoundary: false });
    const insert = calls.find((c) => c.op === 'insert')!.args[0];
    expect(insert).toEqual({ namesite: 'Bunchberry Meadows', is_active: true, organization_id: 1, ab_county: null, protected_area_id: null });
  });

  it('(US 8.0.2) lists the organization sites with whether each has a boundary (AT1)', async () => {
    on('sites_pa.select', {
      data: [{ id: 9, namesite: 'Bunchberry Meadows', organization_id: 1, protected_area_id: 4 }, { id: 10, namesite: 'Alder', organization_id: 1, protected_area_id: null }],
      error: null,
    });
    const sites = await listOrgSites(admin, new Request('http://x/api/v1/org/sites?organization=1'));
    expect(sites.map((s) => [s.slug, s.hasBoundary])).toEqual([['Bunchberry Meadows', true], ['Alder', false]]);
    expect(calls).toContainEqual({ table: 'sites_pa', op: 'eq', args: ['organization_id', 1] });
    expect(await status(listOrgSites(admin, new Request('http://x/a?organization=abc')))).toBe(400);
  });

  it.each([[{ name: '', organizationId: 1 }], [{ name: '   ', organizationId: 1 }], [{ organizationId: 1 }], [{ name: 5, organizationId: 1 }]])(
    '(US 8.0.2) creates nothing without a site name %j and names the field (AT3)',
    async (body) => {
      let message = '';
      try {
        await createOrgSite(admin, body);
      } catch (e) {
        expect((e as HttpError).status).toBe(400);
        message = (e as Error).message;
      }
      expect(message).toMatch(/name field/);
      expect(sawWrite('sites_pa', 'insert')).toBe(false);
    }
  );

  it('(US 8.0.2) refuses a bad organization, a duplicate name, a non-object body and non-admins', async () => {
    expect(await status(createOrgSite(admin, { name: 'A', organizationId: 'x' }))).toBe(400);
    on('organizations.select', { data: null, error: null });
    expect(await status(createOrgSite(admin, { name: 'A', organizationId: 99 }))).toBe(400);
    on('organizations.select', { data: { id: 1 }, error: null });
    on('sites_pa.insert', { data: null, error: { code: '23505', message: 'dup' } });
    expect(await status(createOrgSite(admin, { name: 'A', organizationId: 1 }))).toBe(409);
    expect(await status(createOrgSite(admin, [1]))).toBe(400);
    for (const call of [() => createOrgSite(steward, { name: 'A', organizationId: 1 }), () => listOrgSites(steward, new Request('http://x/a')), () => listOrganizations(steward)]) {
      expect(await status(call())).toBe(403);
    }
  });

  it('lists the organizations for an admin', async () => {
    on('organizations.select', { data: [{ id: 1, name: 'Edmonton Area Land Trust' }], error: null });
    expect(await listOrganizations(admin)).toEqual([{ id: 1, name: 'Edmonton Area Land Trust' }]);
  });
});

describe('save a site boundary (US 8.0.3)', () => {
  it('(US 8.0.3) writes the polygon as a protected area, then links the site to it (AT1, AT2)', async () => {
    on('sites_pa.select', { data: { organization_id: 1 }, error: null });
    on('protected_areas.upsert', { data: { id: 44 }, error: null });
    on('sites_pa.update', { error: null });
    expect(await saveSiteBoundary(admin, 'Bunchberry Meadows', { fileName: 'a.geojson', geometry })).toEqual({ protectedAreaId: 44 });
    const upsert = calls.find((c) => c.op === 'upsert')!;
    expect(upsert.args[0]).toMatchObject({ folder: 'Organization uploads', fid: 9, name: 'Bunchberry Meadows', area_type: 'Organization site', geometry });
    expect(upsert.args[1]).toEqual({ onConflict: 'folder,fid' });
    expect(calls.find((c) => c.table === 'sites_pa' && c.op === 'update')!.args[0]).toEqual({ protected_area_id: 44 });
  });

  it('(US 8.0.3) refuses a bad polygon with 400 and writes nothing, so the old boundary stays (AT3)', async () => {
    for (const bad of [null, {}, { geometry: null }, { geometry: { type: 'Polygon', coordinates: [[ring]] } }, { geometry: { type: 'MultiPolygon', coordinates: [] } },
      { geometry: { type: 'MultiPolygon', coordinates: [[[[999, 1], [1, 1], [1, 1], [1, 1]]]] } }]) {
      expect(await status(saveSiteBoundary(admin, 'S', bad))).toBe(400);
    }
    expect(calls).toHaveLength(0);
  });

  it('(US 8.0.3) keeps the old link when the polygon row fails to save (AT3)', async () => {
    on('sites_pa.select', { data: { organization_id: 1 }, error: null });
    on('protected_areas.upsert', { data: null, error: { message: 'boom' } });
    expect(await status(saveSiteBoundary(admin, 'S', { geometry }))).toBe(500);
    expect(sawWrite('sites_pa', 'update')).toBe(false);
  });

  it('(US 8.0.3) refuses a government site, which keeps its provincial boundary', async () => {
    on('sites_pa.select', { data: { organization_id: null }, error: null });
    expect(await status(saveSiteBoundary(admin, 'Elk Island', { geometry }))).toBe(400);
    expect(sawWrite('protected_areas', 'upsert')).toBe(false);
  });

  it('(US 8.0.3) is for admins only, and 404s for an unknown site', async () => {
    expect(await status(saveSiteBoundary(steward, 'S', { geometry }))).toBe(403);
    mockFindSite.mockRejectedValue(new HttpError(404, 'Site not found.'));
    expect(await status(saveSiteBoundary(admin, 'Nope', { geometry }))).toBe(404);
    expect(sawWrite('protected_areas', 'upsert')).toBe(false);
  });
});

describe('read back an organization site (US 8.0.2)', () => {
  const organizationSitesRequest = () => new Request('http://x/api/v1/org/sites?organization=1');

  it('(US 8.0.2) reads the saved site back without a government ID (AT2)', async () => {
    const row = { id: 9, namesite: 'Bunchberry Meadows', organization_id: 1, protected_area_id: null };
    on('organizations.select', { data: { id: 1 }, error: null });
    on('sites_pa.insert', { data: row, error: null });
    const saved = await createOrgSite(admin, { name: row.namesite, organizationId: 1 });

    on('sites_pa.select', { data: [row], error: null });
    const sites = await listOrgSites(admin, organizationSitesRequest());
    expect(sites).toEqual([saved]);
    expect(sites[0]).toMatchObject({ name: row.namesite, organizationId: 1, hasBoundary: false });
  });

  it('(US 8.0.2) surfaces a failed read instead of returning an empty organization list (AT2)', async () => {
    on('sites_pa.select', { data: null, error: { message: 'Sites unavailable' } });
    await expect(listOrgSites(admin, organizationSitesRequest())).rejects.toThrow('Sites unavailable');
  });
});

describe('Sprint 5 organization site names', () => {
  const maxLengthName = 'x'.repeat(200);

  it('(8.0.2 AT3, S5-ODOC-10) saves a 200-character name after trimming outside spaces', async () => {
    const name = maxLengthName;
    on('organizations.select', { data: { id: 1 }, error: null });
    on('sites_pa.insert', {
      data: { id: 9, namesite: name, organization_id: 1, protected_area_id: null },
      error: null,
    });

    await expect(createOrgSite(admin, { name: ` ${name} `, organizationId: 1 }))
      .resolves.toMatchObject({ name, organizationId: 1 });
    expect(calls).toContainEqual(expect.objectContaining({
      table: 'sites_pa', op: 'insert', args: [expect.objectContaining({ namesite: name })],
    }));
  });

  it.each([
    [`${maxLengthName}x`, 'The name field must be at most 200 characters.'],
    ['   ', 'The name field is required.'],
  ])('(8.0.2 AT3, S5-ODOC-10) rejects an invalid site name without writing to the database', async (name, message) => {
    await expect(createOrgSite(admin, { name, organizationId: 1 }))
      .rejects.toMatchObject({ status: 400, message });
    expect(calls).toHaveLength(0);
  });
});
