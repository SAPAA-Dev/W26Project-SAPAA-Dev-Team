import { cancelDestination, saveDestination } from '@/app/detail/[namesite]/edit-report/[responseId]/returnPath';

const site = 'Riverlot 56 (NA)';

describe('report edit return paths (#363)', () => {
  it('(#363 AC1) a save from the v2 report page returns to /v2/reports/[id]', () => {
    const destination = saveDestination({ fromV2: true, responseId: 42, namesite: site });

    expect(destination).toBe('/v2/reports/42');
    expect(destination).not.toContain('/detail/');
  });

  it('(#363 AC2) cancel from the v2 report page returns to the page that opened the editor', () => {
    expect(cancelDestination({ fromV2: true, responseId: 42, namesite: site })).toBe('/v2/reports/42');
  });

  it('(#363 AC1) a classic save still opens the report on the site detail page', () => {
    expect(saveDestination({ fromV2: false, responseId: 42, namesite: site })).toBe(
      `/detail/${encodeURIComponent(site)}?report=42`
    );
  });

  it('(#363 AC2) a classic cancel still returns to the site detail page', () => {
    expect(cancelDestination({ fromV2: false, responseId: 42, namesite: site })).toBe(
      `/detail/${encodeURIComponent(site)}`
    );
  });

  it('(#363 AC3) the v2 destination never opens the classic tutorial page', () => {
    for (const destination of [
      saveDestination({ fromV2: true, responseId: 7, namesite: site }),
      cancelDestination({ fromV2: true, responseId: 7, namesite: site }),
    ]) {
      expect(destination.startsWith('/v2/reports/')).toBe(true);
    }
  });

  it('(#363 AC1) a bad report id falls back to the classic site page', () => {
    expect(saveDestination({ fromV2: true, responseId: Number.NaN, namesite: site })).toBe(
      `/detail/${encodeURIComponent(site)}`
    );
    expect(cancelDestination({ fromV2: true, responseId: Number.NaN, namesite: site })).toBe(
      `/detail/${encodeURIComponent(site)}`
    );
  });

  it('(#363 AC1, AC2) keeps the admin-only includeInactive flag from the v2 report page', () => {
    const origin = {
      fromV2: true,
      responseId: 42,
      namesite: site,
      returnTo: '/v2/reports/42?includeInactive=1',
    };

    expect(saveDestination(origin)).toBe('/v2/reports/42?includeInactive=1');
    expect(cancelDestination(origin)).toBe('/v2/reports/42?includeInactive=1');
  });

  it('(#363 AC2) returns a save and a cancel to the v2 site timeline that opened the editor', () => {
    const origin = {
      fromV2: true,
      responseId: 42,
      namesite: site,
      returnTo: `/v2/sites/${encodeURIComponent(site)}`,
    };

    expect(saveDestination(origin)).toBe(`/v2/sites/${encodeURIComponent(site)}`);
    expect(cancelDestination(origin)).toBe(`/v2/sites/${encodeURIComponent(site)}`);
  });

  it('(#363 AC2) refuses a return path outside the v2 app', () => {
    for (const returnTo of ['https://evil.example/v2/reports/42', '//evil.example/v2/reports/42', '/detail/Site']) {
      const origin = { fromV2: true, responseId: 42, namesite: site, returnTo };

      expect(saveDestination(origin)).toBe('/v2/reports/42');
      expect(cancelDestination(origin)).toBe('/v2/reports/42');
    }
  });
});
