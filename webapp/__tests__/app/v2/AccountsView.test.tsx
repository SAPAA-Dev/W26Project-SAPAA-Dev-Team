import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AccountsView from '@/app/v2/_components/admin/AccountsView';
import { decideAccessRequest, updateUser, type User } from '@/utils/admin-actions';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => '/v2/admin/accounts',
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock('@/utils/admin-actions', () => ({
  addUser: jest.fn(),
  decideAccessRequest: jest.fn(),
  deleteUser: jest.fn(),
  getAllUsers: jest.fn(),
  updateUser: jest.fn(),
}));

const applicant: User = { id: 'applicant', email: 'applicant@example.test', role: 'steward', authenticated: false };
let mockUsers: User[];
const mockRefetch = jest.fn();
jest.mock('@/app/v2/_lib/useApi', () => ({
  invalidate: jest.fn(),
  useApi: (key: string | null) => ({
    data: key === 'me' ? { role: 'admin', userId: 'admin' } : mockUsers,
    refetch: mockRefetch,
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockUsers = [applicant];
  jest.mocked(updateUser).mockResolvedValue({
    success: true,
    data: {
      user: { id: applicant.id, app_metadata: {}, user_metadata: {}, aud: 'authenticated', created_at: '2026-11-07T00:00:00Z' },
    },
  });
});

it('saves rejection from the switch under Approved (5.0.9 AT2)', async () => {
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));
  const approved = screen.getByRole('switch', { name: /^Approved/ });
  const rejected = screen.getByRole('switch', { name: /^Rejected/ });
  expect(screen.getByText('Can sign in to check their status. Access requires approval.')).toBeVisible();

  fireEvent.click(approved);
  fireEvent.click(rejected);
  expect(approved).toHaveAttribute('aria-checked', 'false');
  expect(rejected).toHaveAttribute('aria-checked', 'true');
  expect(updateUser).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Save account' }));

  await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ ...applicant, accessRejected: true }));
});

it('(F010 #475) opens the person profile linked to the account', () => {
  mockUsers = [{ ...applicant, authenticated: true, personId: 42 }];
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));

  expect(screen.getByRole('link', { name: 'Open person profile' })).toHaveAttribute('href', '/v2/me?person=42');
  expect(screen.getByText('Shows the current saved profile of the person linked to this account.')).toBeVisible();
});

it('(F010 #475 failure) says when the account has no linked person', () => {
  mockUsers = [{ ...applicant, authenticated: true }];
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));

  expect(screen.getByText('This account has no linked person.')).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Open person profile' })).not.toBeInTheDocument();
});

it('(F010 #475 failure) says when the person link could not be read', () => {
  mockUsers = [{ ...applicant, authenticated: true, personLinkUnavailable: true }];
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));

  expect(screen.getByText('Could not load the person link.')).toBeVisible();
  expect(screen.queryByText('This account has no linked person.')).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Open person profile' })).not.toBeInTheDocument();
});

it('clears the Rejected switch when the admin selects Approved (5.0.9 AT3)', async () => {
  mockUsers = [{ ...applicant, accessRejected: true }];
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /applicant@example.test.*Rejected/ }));
  const rejected = screen.getByRole('switch', { name: /^Rejected/ });
  expect(rejected).toHaveAttribute('aria-checked', 'true');

  fireEvent.click(screen.getByRole('switch', { name: /^Approved/ }));
  expect(rejected).toHaveAttribute('aria-checked', 'false');
  fireEvent.click(screen.getByRole('button', { name: 'Save account' }));

  await waitFor(() => expect(updateUser).toHaveBeenCalledWith({
    ...applicant, authenticated: true, accessRejected: false,
  }));
});

it('(#368 AT1) keeps the selected account filter marker during keyboard focus', async () => {
  const user = userEvent.setup();
  render(<AccountsView />);
  const selected = screen.getByRole('button', { name: /People/, pressed: true });
  const unselected = screen.getByRole('button', { name: /Waiting/, pressed: false });

  screen.getByRole('searchbox', { name: 'Search by email' }).focus();
  await user.tab();
  expect(selected).toHaveFocus();
  expect(selected.closest('[aria-label="Show"]')).toHaveClass('focus-inset');
  expect(selected).toHaveClass('after:bottom-1', 'after:bg-[var(--accent)]');
  await user.tab();
  expect(unselected).toHaveFocus();
  expect(unselected).not.toHaveClass('after:bg-[var(--accent)]');
});

describe('access request review (5.0.7)', () => {
  const request: NonNullable<User['request']> = {
    fullName: 'Pat Steward',
    email: 'applicant@example.test',
    phone: '780-555-0100',
    reason: 'Other',
    otherDetails: 'Former board member',
    status: 'pending',
    termsVersion: 2,
    terms: ['Term one text', 'Term two text'],
    acceptedAt: '2026-11-10T18:00:00.000Z',
    createdAt: '2026-11-10T18:05:00.000Z',
    decidedBy: null,
    decidedAt: null,
  };
  const waiting: User = { ...applicant, request };
  const rejected: User = { id: 'rejected', email: 'rejected@example.test', role: 'steward', authenticated: false, accessRejected: true };
  const approved: User = { id: 'approved', email: 'approved@example.test', role: 'steward', authenticated: true };

  it('(5.0.7 AT1) counts waiting, approved and rejected accounts separately', () => {
    mockUsers = [waiting, rejected, approved];
    render(<AccountsView />);

    expect(screen.getByRole('button', { name: /1\s*Waiting/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /1\s*Approved/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /1\s*Rejected/ })).toBeInTheDocument();
  });

  it('(5.0.7 AT2) shows the name and reason in the list and every request detail in the account', () => {
    mockUsers = [waiting];
    render(<AccountsView />);
    expect(screen.getByText('Pat Steward · Other')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));

    const details = screen.getByRole('region', { name: 'Access request' });
    for (const text of ['Pat Steward', '780-555-0100', 'Other', 'Former board member', 'Term one text', 'Term two text', 'Waiting for a decision']) {
      expect(details).toHaveTextContent(text);
    }
    expect(details).toHaveTextContent('Terms accepted (version 2)');
    expect(details).toHaveTextContent('Requested');
  });

  it('(5.0.7 AT2) leaves out the phone and other details when they were not given', () => {
    mockUsers = [{ ...waiting, request: { ...request, phone: null, otherDetails: null } }];
    render(<AccountsView />);
    fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));

    const details = screen.getByRole('region', { name: 'Access request' });
    expect(details).not.toHaveTextContent('Phone');
    expect(details).not.toHaveTextContent('Other details');
  });

  it('(5.0.7 AT7) shows who decided and when', () => {
    mockUsers = [{ ...waiting, authenticated: true, request: { ...request, status: 'approved', decidedBy: 'admin@example.test', decidedAt: '2026-11-11T16:00:00.000Z' } }];
    render(<AccountsView />);
    fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));

    expect(screen.getByRole('region', { name: 'Access request' })).toHaveTextContent(/Approved by admin@example.test on/);
  });

  it('(5.0.7 AT3, AT4) approves a waiting request through the decision action', async () => {
    mockUsers = [waiting];
    jest.mocked(decideAccessRequest).mockResolvedValue({ success: true, alreadyDecided: false });
    render(<AccountsView />);

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    await waitFor(() => expect(decideAccessRequest).toHaveBeenCalledWith('applicant', 'approved'));
    expect(updateUser).not.toHaveBeenCalled();
    expect(await screen.findByText('applicant@example.test approved. They can sign in now.')).toBeInTheDocument();
  });

  it('(5.0.7 AT10) reports a failed decision and reloads the real state', async () => {
    mockUsers = [waiting];
    jest.mocked(decideAccessRequest).mockResolvedValue({ success: false, error: 'The decision was not saved. Reload and try again.' });
    render(<AccountsView />);

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    expect(await screen.findByText('The decision was not saved. Reload and try again.')).toBeInTheDocument();
    expect(mockRefetch).toHaveBeenCalled();
    expect(screen.queryByText(/approved. They can sign in now/)).not.toBeInTheDocument();
  });

  it('(5.0.7 AT11) lists a legacy account without request data and lets the admin open it', () => {
    mockUsers = [applicant];
    render(<AccountsView />);

    fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));

    expect(screen.queryByRole('region', { name: 'Access request' })).not.toBeInTheDocument();
    expect(screen.getByRole('switch', { name: /^Approved/ })).toBeInTheDocument();
  });
});
