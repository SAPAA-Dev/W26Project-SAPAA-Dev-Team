import { render, screen } from '@testing-library/react';
import ReportDetailPage from '@/app/v2/reports/[id]/page';

jest.mock('next/navigation', () => ({ useParams: () => ({ id: '42' }), useRouter: () => ({ back: jest.fn(), push: jest.fn() }), useSearchParams: () => new URLSearchParams() }));
jest.mock('@/app/v2/_lib/useApi', () => ({ useApi: (key: string) => ({ data: key === 'me' ? { role: 'steward' } : {
  id: 42, siteName: 'Northwest', siteSlug: 'Northwest', date: '2023-07-23',
  answers: [{ section: 'Visit', question: 'Q1 Notes', value: '[Site](https://example.com/site)', comment: '[More](https://example.com/notes)' },
    { section: 'Visit', question: 'Q2 Other', value: '[Unsafe](javascript:bad)' }],
} }) }));
jest.mock('@/app/v2/_components/admin/lazy', () => ({ AdminReportActions: () => null }));
jest.mock('@/app/v2/_components/flows/EditReport', () => ({ EditReportSheet: () => null }));
jest.mock('@/components/SirPdfExportButton', () => ({ __esModule: true, default: () => null }));
jest.mock('@/app/v2/_components/sites/PhotoHero', () => ({ __esModule: true, default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

it('(GL-08 AT1) renders report values and notes as safe external links and keeps internal site navigation', () => {
  render(<ReportDetailPage />);
  for (const [name, href] of [['Site', 'https://example.com/site'], ['More', 'https://example.com/notes']]) {
    const link = screen.getByRole('link', { name });
    expect(link).toHaveAttribute('href', href);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
  expect(screen.getByText('Unsafe')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Unsafe' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'View site page' })).toHaveAttribute('href', '/v2/sites/Northwest');
  expect(screen.getByRole('link', { name: 'View site page' })).not.toHaveAttribute('target');
});
