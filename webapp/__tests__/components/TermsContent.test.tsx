import { fireEvent, render, screen } from '@testing-library/react';
import TermsContent from '@/app/terms/TermsContent';

const mockPush = jest.fn();
let mockFrom: string | undefined;
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => new URLSearchParams(mockFrom ? { from: mockFrom } : {}),
  usePathname: () => '/terms',
}));
jest.mock('@/services/auth', () => ({ logout: jest.fn() }));
jest.mock('@/utils/supabase/client', () => ({
  createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }) } }),
}));

describe('TermsContent', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockFrom = undefined;
  });

  it('has the user menu with sign-out in the header (5.0.4 AT3)', async () => {
    render(<TermsContent />);

    fireEvent.click(screen.getByTitle('Open menu'));
    expect(await screen.findByText('Logout')).toBeInTheDocument();
  });

  it.each([
    ['/v2/me/settings', '/v2/me/settings'],
    ['https://example.test/terms', '/sites'],
    [undefined, '/sites'],
  ])('(#675) keeps the return action inside SAPAA', async (from, destination) => {
    mockFrom = from;
    render(<TermsContent />);
    expect(await screen.findByRole('heading', { name: 'Terms & Conditions' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Return to application' }));
    expect(mockPush).toHaveBeenCalledWith(destination);
  });
});
