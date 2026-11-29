/** @jest-environment node */

import { editReportHref, openReportEditor } from '@/app/v2/_components/flows/EditReport';
import { freshReads } from '@/lib/api/v1/client';

jest.mock('@/lib/api/v1/client', () => ({ freshReads: jest.fn() }));

it('(F52 AT1) clears cached reads before starting full editor navigation', () => {
  const assign = jest.fn();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { location: { assign } },
  });

  try {
    openReportEditor({ id: 42, siteName: 'Northwest' }, '/v2/reports/42?includeInactive=1');
    expect(freshReads).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledWith('/detail/Northwest/edit-report/42?from=v2&returnTo=%2Fv2%2Freports%2F42%3FincludeInactive%3D1');
    expect(jest.mocked(freshReads).mock.invocationCallOrder[0]).toBeLessThan(assign.mock.invocationCallOrder[0]);
  } finally {
    Reflect.deleteProperty(globalThis, 'window');
  }
});

describe('v2 edit report link (#363)', () => {
  it('(#363 AC1) opens the classic editor with the flag that returns to the v2 report page', () => {
    expect(editReportHref({ id: 42, siteName: 'Riverlot 56 (NA)' })).toBe(
      '/detail/Riverlot%2056%20(NA)/edit-report/42?from=v2'
    );
  });

  it('(#363 AC2) encodes a site name that is not URL-safe', () => {
    expect(editReportHref({ id: 7, siteName: 'A/B & C' })).toBe(
      '/detail/A%2FB%20%26%20C/edit-report/7?from=v2'
    );
  });

  it('(#363 AC1, AC2) carries the exact v2 return page and its flags through the editor', () => {
    expect(editReportHref({ id: 42, siteName: 'Riverlot 56 (NA)' }, '/v2/reports/42?includeInactive=1')).toBe(
      '/detail/Riverlot%2056%20(NA)/edit-report/42?from=v2&returnTo=%2Fv2%2Freports%2F42%3FincludeInactive%3D1'
    );
    expect(editReportHref({ id: 42, siteName: 'Riverlot 56 (NA)' }, '/v2/sites/Riverlot 56 (NA)')).toBe(
      '/detail/Riverlot%2056%20(NA)/edit-report/42?from=v2&returnTo=%2Fv2%2Fsites%2FRiverlot%2056%20(NA)'
    );
  });
});
