import React from 'react';
import { render, screen } from '@testing-library/react';
import YouPage from '@/app/v2/me/page';

let mockMemberNo: string | null = 'SAPAA-000123';
jest.mock('@/app/v2/_components/people/Certificates', () => ({ Certificates: () => null }));
jest.mock('next/navigation', () => ({ useRouter: () => ({ back: jest.fn() }), usePathname: () => '/v2/me', useSearchParams: () => new URLSearchParams() }));
jest.mock('@/utils/person-actions', () => ({ getMyProfile: jest.fn(), acceptTermsThisYear: jest.fn() }));
jest.mock('@/app/v2/me/EditProfileSheet', () => ({ EditProfileSheet: () => null }));
jest.mock('@/app/v2/_components/sites/PhotoHero', () => ({ __esModule: true, default: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
jest.mock('@/app/v2/_lib/useApi', () => ({
  invalidate: jest.fn(),
  useApi: (key: string | null) => ({
    data: key === 'me' ? { email: 'owner@example.test', role: 'steward', memberNo: mockMemberNo, person: { id: 1, name: 'Owner' }, stats: { reports: 0, sites: 0 }, assignedSiteIds: [] } : key?.startsWith('profile:history:') ? { items: [], page: 1, pageSize: 10, total: 0 } : key && key !== 'profile:me' && key !== 'my-person' ? [] : undefined,
    error: key === 'profile:me' ? new Error('Unavailable') : null,
    refetch: jest.fn(),
  }),
}));
beforeEach(() => { mockMemberNo = 'SAPAA-000123'; });

it('(1.0.7 AT8) shows your SAPAA member number on your own profile', () => {
  render(<YouPage />);
  expect(screen.getByText(/SAPAA member number/)).toHaveTextContent('SAPAA member number SAPAA-000123');
});

it('(1.0.7 AT8) shows no member number line when the account has none yet', () => {
  mockMemberNo = null;
  render(<YouPage />);
  expect(screen.queryByText(/SAPAA member number/)).not.toBeInTheDocument();
});
