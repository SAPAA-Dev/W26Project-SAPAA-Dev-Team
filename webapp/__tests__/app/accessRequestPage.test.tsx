jest.mock('next/server', () => ({ after: jest.fn() }));

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import AccessRequestPage from '@/app/access-request/page';
import SitesLayout from '@/app/sites/layout';
import { createAnonSupabase, createClient } from '@/utils/supabase/server';

const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn() }),
}));
jest.mock('@/hooks/useSignOut', () => ({
  useSignOut: () => ({ signOut: jest.fn(), error: null }),
}));
jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createAnonSupabase: jest.fn() }));
jest.mock('@/app/access-request/AccessRequestClient', () => ({
  __esModule: true,
  default: ({ existingRequest, statusUnavailable }: { existingRequest: object | null; statusUnavailable: boolean }) => (
    <div data-testid="request-status">{statusUnavailable ? 'unavailable' : JSON.stringify(existingRequest)}</div>
  ),
}));

type QueryResult = { data: unknown; error?: { code: string } };

function query(result: QueryResult) {
  const builder: Record<string, jest.Mock> = {};
  builder.select = jest.fn(() => builder);
  builder.eq = jest.fn(() => builder);
  builder.maybeSingle = jest.fn(async () => result);
  return builder;
}

const applicant = {
  id: '11111111-1111-1111-1111-111111111111',
  email: 'applicant@example.com',
  app_metadata: { authenticated: false, provider: 'google' },
  user_metadata: { full_name: 'Jamie Rivera' },
};

describe('Access-request status page (US 5.0.9)', () => {
  const mockGetUser = jest.fn();
  const mockFrom = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: applicant } });
    (createClient as jest.Mock).mockResolvedValue({
      auth: { getUser: mockGetUser },
      from: mockFrom,
    });
  });

  function setRequest(status: 'pending' | 'rejected') {
    const termsQuery = query({ data: { version: 1, term_one: 'Term one', term_two: 'Term two' } });
    const requestQuery = query({ data: { status, created_at: '2026-11-06T12:00:00.000Z', decided_by: 'private-admin-id' } });
    mockFrom.mockImplementation((table: string) => table === 'access_terms' ? termsQuery : requestQuery);
    return { termsQuery, requestQuery };
  }

  it('shows the pending request status for the signed-in applicant (5.0.9 AT1)', async () => {
    setRequest('pending');

    render(await AccessRequestPage());

    expect(screen.getByTestId('request-status')).toHaveTextContent('pending');
  });

  it('shows the rejected request status for the signed-in applicant (5.0.9 AT2)', async () => {
    setRequest('rejected');

    render(await AccessRequestPage());

    expect(screen.getByTestId('request-status')).toHaveTextContent('rejected');
  });

  it('sends an approved applicant into the application without reading request data (5.0.9 AT3, AT7)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { ...applicant, app_metadata: { authenticated: true } } } });

    await expect(AccessRequestPage()).rejects.toThrow('redirect:/sites');

    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('reads only the signed-in applicant request and no administrator fields (5.0.9 AT4, AT5)', async () => {
    const { requestQuery } = setRequest('pending');

    render(await AccessRequestPage());

    expect(mockFrom).toHaveBeenCalledWith('access_requests');
    expect(requestQuery.select).toHaveBeenCalledWith('status, created_at');
    expect(requestQuery.eq).toHaveBeenCalledWith('user_id', applicant.id);
    expect(mockFrom).not.toHaveBeenCalledWith('access_terms');
    expect(screen.getByTestId('request-status').textContent).toBe(
      JSON.stringify({ status: 'pending', createdAt: '2026-11-06T12:00:00.000Z' }),
    );
  });

  it('reports a failed read instead of showing the application form (5.0.9 AT1, AT2 failure)', async () => {
    mockFrom.mockReturnValue(query({ data: null, error: { code: '57014' } }));
    render(await AccessRequestPage());
    expect(screen.getByTestId('request-status')).toHaveTextContent('unavailable');
    expect(mockFrom).not.toHaveBeenCalledWith('access_terms');
  });

  it('loads the active terms only when the applicant has no request (5.0.9 AT1 failure)', async () => {
    const { requestQuery } = setRequest('pending');
    requestQuery.maybeSingle.mockResolvedValue({ data: null });
    const rpc = jest.fn().mockResolvedValue({ data: [], error: null });
    (createAnonSupabase as jest.Mock).mockReturnValue({ rpc });
    render(await AccessRequestPage());
    expect(screen.getByTestId('request-status')).toHaveTextContent('null');
    expect(rpc).toHaveBeenCalledWith('get_active_access_terms');
  });

  it('allows a signed-in visitor to read their own status (5.0.9 AT6 success)', async () => {
    const { requestQuery } = setRequest('pending');

    render(await AccessRequestPage());

    expect(mockGetUser).toHaveBeenCalledTimes(1);
    expect(requestQuery.eq).toHaveBeenCalledWith('user_id', applicant.id);
    expect(screen.getByTestId('request-status')).toHaveTextContent('pending');
  });

  it('redirects a signed-out visitor before any request data is read (5.0.9 AT6 failure)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    await expect(AccessRequestPage()).rejects.toThrow('redirect:/login');

    expect(mockFrom).not.toHaveBeenCalled();
  });

  describe('sign-in status on /sites', () => {
    it('shows when to check again and no request form for a fresh account (5.0.9 AT1, #674)', async () => {
      const requestQuery = query({ data: null });
      mockFrom.mockReturnValue(requestQuery);

      render(await SitesLayout());

      expect(screen.getByRole('heading', { name: 'Awaiting Admin Approval' })).toBeInTheDocument();
      expect(screen.getByText('Your account has been created successfully, but an administrator needs to review and approve your access before you can use the application.')).toBeInTheDocument();
      expect(screen.getByText('Select Check status now, or sign in again later to see the decision.')).toBeInTheDocument();
      expect(screen.queryByText(/email notification|within 24 hours/i)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
      expect(mockFrom.mock.calls).toEqual([['access_requests']]);
      expect(requestQuery.eq).toHaveBeenCalledWith('user_id', applicant.id);
      fireEvent.click(screen.getByRole('button', { name: 'Check status' }));
      expect(mockRefresh).toHaveBeenCalledTimes(1);
    });

    it('replaces the pending message with rejection on the same screen (5.0.9 AT2, AT5)', async () => {
      const { requestQuery } = setRequest('pending');
      const view = render(await SitesLayout());
      expect(screen.getByRole('heading', { name: 'Awaiting Admin Approval' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Check status' }));
      requestQuery.maybeSingle.mockResolvedValue({
        data: { status: 'rejected', created_at: '2026-11-06T12:00:00.000Z', decided_by: 'private-admin-id' },
      });
      view.rerender(await SitesLayout());

      expect(screen.getByRole('heading', { name: 'Your request was rejected' })).toBeInTheDocument();
      expect(screen.queryByText('Awaiting Admin Approval')).not.toBeInTheDocument();
      expect(screen.queryByText(/sign in again later to see the decision/i)).not.toBeInTheDocument();
      expect(screen.queryByText('private-admin-id')).not.toBeInTheDocument();
      expect(mockFrom).not.toHaveBeenCalledWith('access_terms');
      expect(mockRefresh).toHaveBeenCalledTimes(1);
    });

    it('(5.0.5 AT5) sends a new email account with saved answers to finish its request', async () => {
      mockGetUser.mockResolvedValue({ data: { user: { ...applicant, user_metadata: {
        full_name: 'Pat Steward',
        access_request: { fullName: 'Pat Steward', reason: 'Current SAPAA Member', otherDetails: '', termsVersion: 1, acceptedAt: '2026-11-10T18:00:00.000Z' },
      } } } });
      mockFrom.mockReturnValue(query({ data: null }));

      await expect(SitesLayout()).rejects.toThrow('redirect:/access-request');
    });

    it('(5.0.5 AT10) does not redirect an account that already has a request', async () => {
      mockGetUser.mockResolvedValue({ data: { user: { ...applicant, user_metadata: {
        access_request: { fullName: 'Pat Steward', reason: 'Current SAPAA Member', termsVersion: 1 },
      } } } });
      setRequest('pending');

      render(await SitesLayout());

      expect(screen.getByRole('heading', { name: 'Awaiting Admin Approval' })).toBeInTheDocument();
    });

    it('shows a retry for a failed status read (5.0.9 AT1, AT2 failure)', async () => {
      mockFrom.mockReturnValue(query({ data: null, error: { code: '57014' } }));
      render(await SitesLayout());
      expect(screen.getByRole('heading', { name: 'Your request status could not load' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Check status' })).toBeInTheDocument();
    });

    it('shows an account rejection after refresh without requiring a request row (5.0.9 AT2)', async () => {
      mockFrom.mockReturnValue(query({ data: null }));
      const view = render(await SitesLayout());
      expect(screen.getByRole('heading', { name: 'Awaiting Admin Approval' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Check status' }));
      mockFrom.mockClear();
      mockGetUser.mockResolvedValue({
        data: { user: { ...applicant, app_metadata: { ...applicant.app_metadata, access_rejected: true } } },
      });

      view.rerender(await SitesLayout());

      expect(mockRefresh).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('heading', { name: 'Your request was rejected' })).toBeInTheDocument();
      expect(mockFrom).not.toHaveBeenCalled();
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    });

    it.each(['42P01', 'PGRST205'])(
      'shows the approval screen on both routes when the request table is missing (%s, 5.0.9 AT1 failure)',
      async (code) => {
        mockFrom.mockReturnValue(query({ data: null, error: { code } }));
        for (const loadPage of [SitesLayout, AccessRequestPage]) {
          const view = render(await loadPage());
          expect(screen.getByRole('heading', { name: 'Awaiting Admin Approval' })).toBeInTheDocument();
          expect(screen.getByRole('button', { name: 'Check status' })).toBeEnabled();
          expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
          view.unmount();
        }
        expect(mockFrom.mock.calls).toEqual([['access_requests'], ['access_requests']]);
      },
    );

    it('opens Sites after approval without reading status or terms (5.0.9 AT3, AT7)', async () => {
      mockGetUser.mockResolvedValue({ data: { user: { ...applicant, app_metadata: { authenticated: true } } } });
      await expect(SitesLayout()).rejects.toThrow('redirect:/v2/sites');
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it('refuses a signed-out status read (5.0.9 AT6 failure)', async () => {
      mockGetUser.mockResolvedValue({ data: { user: null } });
      await expect(SitesLayout()).rejects.toThrow('redirect:/login');
      expect(mockFrom).not.toHaveBeenCalled();
    });
  });
});
