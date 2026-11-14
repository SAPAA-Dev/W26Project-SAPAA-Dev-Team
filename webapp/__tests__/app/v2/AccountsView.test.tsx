import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AccountsView from '@/app/v2/_components/admin/AccountsView';
import { updateUser, type User } from '@/utils/admin-actions';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => '/v2/admin/accounts',
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock('@/utils/admin-actions', () => ({
  addUser: jest.fn(),
  deleteUser: jest.fn(),
  getAllUsers: jest.fn(),
  updateUser: jest.fn(),
}));

const applicant: User = { id: 'applicant', email: 'applicant@example.test', role: 'steward', authenticated: false };
let mockUsers: User[];
jest.mock('@/app/v2/_lib/useApi', () => ({
  invalidate: jest.fn(),
  useApi: (key: string | null) => ({
    data: key === 'me' ? { role: 'admin', userId: 'admin' } : mockUsers,
    refetch: jest.fn(),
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
