import { fireEvent, render, screen } from '@testing-library/react';
import AdminSiteTools from '@/app/v2/_components/admin/AdminSiteTools';
import type { SiteSummary } from '@/lib/api/v1/types';

const rows = [
  { id: 42, inspection_date: '2026-10-03', created_at: null, inspection_no: 'INS-9', naturalness_score: null, naturalness_details: null, answers: [], is_active: true },
  { id: 43, inspection_date: '2026-09-01', created_at: null, inspection_no: 'INS-8', naturalness_score: null, naturalness_details: null, answers: [], is_active: false },
];
jest.mock('next/navigation', () => ({ usePathname: () => '/v2/sites', useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }));
jest.mock('@/app/v2/_lib/useApi', () => ({
  useApi: (key: string | null) => ({ data: key?.startsWith('admin:responses:') ? rows : key === 'me' ? { role: 'admin' } : undefined }),
  prefetch: jest.fn(),
  invalidate: jest.fn(),
}));
jest.mock('@/utils/steward-actions', () => ({ searchStewards: jest.fn(), assignSiteSteward: jest.fn() }));
jest.mock('@/utils/supabase/sites', () => ({}));
jest.mock('@/utils/supabase/reports', () => ({}));
jest.mock('@/app/v2/_components/admin/SiteSheet', () => ({ SiteSheet: () => null }));
jest.mock('@/app/v2/_components/admin/BoundaryColorSheet', () => ({ BoundaryColorSheet: () => null }));
jest.mock('@/app/v2/_components/admin/pdf', () => ({ PdfSheet: () => null }));
jest.mock('@/app/v2/_components/flows/ui', () => ({
  btn: {}, inputCls: '', ErrorState: () => null,
  Sheet: ({ open, children, title }: { open: boolean; children: React.ReactNode; title: string }) =>
    open ? <div role="dialog" aria-label={title}>{children}</div> : null,
}));
jest.mock('@/app/v2/_components/admin/shared', () => ({
  useIsAdmin: () => true, refreshSite: jest.fn(), toast: jest.fn(), plural: () => '', downloadFile: jest.fn(),
  errMsg: (error: Error) => error.message, Confirm: () => null, MenuRule: () => null, Toggle: () => null, ImpactList: () => null,
  MenuRow: ({ label, onClick }: { label: string; onClick: () => void }) => <button onClick={onClick}>{label}</button>,
}));

const site = { id: 7, name: 'Sheep Creek', steward: null, isActive: true } as unknown as SiteSummary;

it('(F006a) links each report in the data-quality list to that report', () => {
  render(<AdminSiteTools slug="Sheep-Creek" site={site} />);
  fireEvent.click(screen.getByRole('button', { name: /Manage/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Data quality' }));
  const link = screen.getByRole('link', { name: /INS-9/ });
  expect(link).toHaveAttribute('href', '/v2/reports/42');
});

it('(F006a) opens a disabled report with includeInactive, which only an admin read honours', () => {
  render(<AdminSiteTools slug="Sheep-Creek" site={site} />);
  fireEvent.click(screen.getByRole('button', { name: /Manage/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Data quality' }));
  expect(screen.getByRole('link', { name: /INS-8/ })).toHaveAttribute('href', '/v2/reports/43?includeInactive=1');
});

it('(F006a) opens an active report of an inactive site with includeInactive too', () => {
  render(<AdminSiteTools slug="Sheep-Creek" site={{ ...site, isActive: false } as SiteSummary} />);
  fireEvent.click(screen.getByRole('button', { name: /Manage/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Data quality' }));
  expect(screen.getByRole('link', { name: /INS-9/ })).toHaveAttribute('href', '/v2/reports/42?includeInactive=1');
});
