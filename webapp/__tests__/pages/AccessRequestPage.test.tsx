import { render, screen } from '@testing-library/react';
import AccessRequestPage from '@/app/access-request/page';
import { createAnonSupabase, createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';

jest.mock('next/navigation', () => ({ redirect: jest.fn() }));
jest.mock('@/hooks/useSignOut', () => ({ useSignOut: () => ({ signOut: jest.fn(), error: null }) }));
jest.mock('@/utils/supabase/server', () => ({
  createAnonSupabase: jest.fn(),
  createClient: jest.fn(),
}));
jest.mock('@/app/access-request/AccessRequestClient', () =>
  function MockAccessRequestClient({ terms }: { terms: { termOne: string; termTwo: string } | null }) {
    return <div>{terms ? `${terms.termOne} ${terms.termTwo}` : 'Terms unavailable'}</div>;
  }
);

const activeTerms = {
  data: [{ version: 3, term_one: 'Active first term', term_two: 'Active second term' }],
  error: null,
};
const rpc = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  (createAnonSupabase as jest.Mock).mockReturnValue({ rpc });
  (createClient as jest.Mock).mockResolvedValue({
    auth: { getUser: async () => ({ data: { user: {
      id: 'applicant', email: 'applicant@example.com',
      app_metadata: { authenticated: false }, user_metadata: {},
    } } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }),
  });
  rpc.mockResolvedValue(activeTerms);
});

it('(5.0.8 AT9) shows the active terms on OAuth onboarding', async () => {
  render(await AccessRequestPage());
  expect(screen.getByText('Active first term Active second term')).toBeInTheDocument();
  expect(rpc).toHaveBeenCalledWith('get_active_access_terms');
});

it('(5.0.8 AT9) does not show old terms when the active read fails', async () => {
  rpc.mockResolvedValue({ data: null, error: { message: 'unavailable' } });
  render(await AccessRequestPage());
  expect(screen.getByText('Terms unavailable')).toBeInTheDocument();
});

describe('after version 2 replaces version 1 (5.0.8 AT5)', () => {
  const versionTwo = {
    data: [{ version: 2, term_one: 'Version 2 first term', term_two: 'Version 2 second term' }],
    error: null,
  };
  const acceptedVersionOne = { status: 'approved', created_at: '2026-11-01T12:00:00.000Z', terms_version: 1 };

  beforeEach(() => {
    rpc.mockResolvedValue(versionTwo);
    (redirect as unknown as jest.Mock).mockImplementation((path: string) => { throw new Error(`redirect:${path}`); });
  });

  it('(5.0.8 AT5) lets an approved user who accepted version 1 continue without the new terms', async () => {
    const from = jest.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: acceptedVersionOne }) }) }) }));
    (createClient as jest.Mock).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: {
        id: 'approved-user', email: 'member@example.com',
        app_metadata: { authenticated: true }, user_metadata: {},
      } } }) },
      from,
    });

    await expect(AccessRequestPage()).rejects.toThrow('redirect:/sites');
    expect(rpc).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
  });

  it('(5.0.8 AT5) asks a new applicant to accept version 2', async () => {
    render(await AccessRequestPage());
    expect(redirect).not.toHaveBeenCalled();
    expect(screen.getByText('Version 2 first term Version 2 second term')).toBeInTheDocument();
  });
});
