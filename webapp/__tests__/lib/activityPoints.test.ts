import {
  buildActivityPoints,
  RECENT_ACTIVITY_POINT_LIMIT,
  type ActivityPointPhoto,
  type ActivityPointReport,
} from '@/lib/activityPoints';

function report(
  id: number,
  site: ActivityPointReport['sites_pa'],
  overrides: Partial<ActivityPointReport> = {},
): ActivityPointReport {
  return {
    id,
    inspection_date: `2026-09-${String(10 + id).padStart(2, '0')}`,
    created_at: `2026-09-${String(10 + id).padStart(2, '0')}T12:00:00.000Z`,
    inspection_no: `2026-${String(id).padStart(3, '0')}`,
    sites_pa: site,
    ...overrides,
  };
}

function photo(
  id: number,
  site: ActivityPointPhoto['sites_pa'],
  overrides: Partial<ActivityPointPhoto> = {},
): ActivityPointPhoto {
  return {
    id,
    created_at: `2026-09-${String(10 + id).padStart(2, '0')}T12:00:00.000Z`,
    date: `2026-09-${String(10 + id).padStart(2, '0')}`,
    sites_pa: site,
    ...overrides,
  };
}

const duck = { id: 1, namesite: 'Quackberry Duck Park', sir_points: 5 };
const elk = { id: 2, namesite: 'Elk Island Sample', sir_points: 8 };
const bison = { id: 4, namesite: 'Bison Ridge Sample', sir_points: 0 };

describe('buildActivityPoints', () => {
  it('adds the site SIR value to the total (1.0.5 AT1)', () => {
    const points = buildActivityPoints([report(1, duck)], []);

    expect(points.total).toBe(5);
    expect(points.recent).toEqual([
      expect.objectContaining({ action: 'sir', siteName: 'Quackberry Duck Park', points: 5 }),
    ]);
  });

  it('uses the value of each site, not one global value (1.0.5 AT1)', () => {
    const points = buildActivityPoints(
      [
        report(1, duck),
        report(2, elk),
      ],
      [],
    );

    expect(points.total).toBe(13);
    expect(points.recent.map((award) => award.points)).toEqual([8, 5]);
  });

  it('earns nothing for a report with no site (1.0.5 AT1 failure)', () => {
    const points = buildActivityPoints([report(1, null)], []);

    expect(points.total).toBe(0);
    expect(points.recent).toEqual([]);
  });

  it('earns nothing for a report at a zero-point site (1.0.5 AT1 failure)', () => {
    const points = buildActivityPoints(
      [report(1, bison)],
      [],
    );

    expect(points.total).toBe(0);
    expect(points.recent).toEqual([]);
  });

  it('awards a completed report without answer data (1.0.5 AT1)', () => {
    expect(buildActivityPoints([report(1, duck)], []).total).toBe(5);
  });

  it.each([{ is_active: false }, { archived_at: '2026-09-20T00:00:00Z' }])(
    'excludes reports and photos at an unavailable site (%j, 1.0.5 AT1, AT2 failure)',
    (siteStatus) => {
      const site = { ...duck, ...siteStatus };
      expect(buildActivityPoints([report(1, site)], [photo(1, site)]))
        .toEqual({ total: 0, recent: [] });
    },
  );

  it('dates late evening awards in Edmonton and keeps date-only fallbacks (1.0.5 AT3)', () => {
    const points = buildActivityPoints(
      [report(1, duck, { created_at: '2026-11-07T01:00:00.000Z' })],
      [photo(1, elk, { created_at: '2026-11-07T07:00:00.000Z' }), photo(2, elk, { created_at: null, date: '2026-11-05' })],
    );

    expect(points.recent.map(({ date }) => date)).toEqual(['2026-11-07', '2026-11-06', '2026-11-05']);
  });

  it('adds two points for a direct photo (1.0.5 AT2)', () => {
    const points = buildActivityPoints([], [photo(1, duck)]);

    expect(points.total).toBe(2);
    expect(points.recent).toEqual([
      expect.objectContaining({ action: 'photo', siteName: 'Quackberry Duck Park', points: 2 }),
    ]);
  });

  it('uses the photo value, separately from the SIR value (1.0.5 AT2)', () => {
    const points = buildActivityPoints(
      [report(1, duck)],
      [photo(2, elk)],
    );

    expect(points.total).toBe(7);
    expect(points.recent).toEqual([
      expect.objectContaining({ action: 'photo', points: 2 }),
      expect.objectContaining({ action: 'sir', points: 5 }),
    ]);
  });

  it('earns nothing for a photo with no site (1.0.5 AT2 failure)', () => {
    const points = buildActivityPoints([], [photo(1, null)]);

    expect(points.total).toBe(0);
    expect(points.recent).toEqual([]);
  });

  it('gives two points per photo regardless of the site’s report value (1.0.5 AT2)', () => {
    const points = buildActivityPoints(
      [],
      [photo(1, bison), photo(2, elk)],
    );

    expect(points.total).toBe(4);
    expect(points.recent.map((award) => award.points)).toEqual([2, 2]);
  });

  it('shows the total and how each point was earned (1.0.5 AT3)', () => {
    const points = buildActivityPoints(
      [report(1, duck)],
      [photo(2, elk)],
    );

    expect(points.total).toBe(7);
    expect(points.recent).toHaveLength(2);
    expect(points.recent[0]).toMatchObject({ action: 'photo', siteName: 'Elk Island Sample', points: 2 });
    expect(points.recent[1]).toMatchObject({
      action: 'sir',
      siteName: 'Quackberry Duck Park',
      points: 5,
      inspectionNo: '2026-001',
    });
  });

  it('shows a zero total and no awards when there is no activity (1.0.5 AT3 failure)', () => {
    expect(buildActivityPoints([], [])).toEqual({ total: 0, recent: [] });
  });

  it('keeps the total and award dates after report and photo edits (1.0.5 AT3)', () => {
    const before = buildActivityPoints([report(1, duck)], [photo(2, elk)]);
    const after = buildActivityPoints(
      [report(1, duck, { inspection_date: '2026-10-01' })],
      [photo(2, elk, { date: '2026-10-01' })],
    );

    expect(after).toEqual(before);
  });

  it('puts the newest awards first and keeps only the recent limit (1.0.5 AT3)', () => {
    const reports = Array.from({ length: RECENT_ACTIVITY_POINT_LIMIT + 2 }, (_, index) =>
      report(index + 1, duck),
    );
    const points = buildActivityPoints(reports, []);

    expect(points.total).toBe((RECENT_ACTIVITY_POINT_LIMIT + 2) * 5);
    expect(points.recent).toHaveLength(RECENT_ACTIVITY_POINT_LIMIT);
    expect(points.recent.map((award) => award.key)).toEqual([
      'sir-7',
      'sir-6',
      'sir-5',
      'sir-4',
      'sir-3',
    ]);
  });
});
