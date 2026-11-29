import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AccountsView from '@/app/v2/_components/admin/AccountsView';
import { addUser, decideAccessRequest, deleteUser, updateUser, type User } from '@/utils/admin-actions';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => '/v2/admin/accounts',
  useSearchParams: () => mockSearchParams,
}));
jest.mock('@/utils/admin-actions', () => ({
  addUser: jest.fn(),
  decideAccessRequest: jest.fn(),
  deleteUser: jest.fn(),
  getAllUsers: jest.fn(),
  updateUser: jest.fn(),
}));

const applicant: User = { id: 'applicant', email: 'applicant@example.test', role: 'steward', authenticated: false };
const linkedAccounts: User[] = [
  { ...applicant, authenticated: true, personId: 42, memberNo: 'SAPAA-000042' },
  { ...applicant, id: 'other', email: 'other@example.test', personId: 87, memberNo: 'SAPAA-000087' },
];
let mockUsers: User[];
let mockSearchParams: URLSearchParams;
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
  mockSearchParams = new URLSearchParams();
  jest.mocked(updateUser).mockResolvedValue({
    success: true,
    data: {
      user: { id: applicant.id, app_metadata: {}, user_metadata: {}, aud: 'authenticated', created_at: '2026-11-07T00:00:00Z' },
    },
  });
});

it('(#671, 5.0.7 AT4) disables the Approved switch on the signed-in admin’s own account', () => {
  mockUsers = [{ id: 'admin', email: 'admin@example.test', role: 'admin', authenticated: true }];
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /admin@example.test/ }));

  const approved = screen.getByRole('switch', { name: /^Approved/ });
  expect(approved).toBeDisabled();
  expect(approved).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByText('You cannot remove approval from your own account.')).toBeVisible();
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

it('(F010 #475, F010d #528) opens the linked person on the People page, where an admin can edit the profile', () => {
  mockUsers = [{ ...applicant, authenticated: true, personId: 42 }];
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));

  expect(screen.getByRole('link', { name: 'Open person profile' })).toHaveAttribute('href', '/v2/admin/people?person=42');
  expect(screen.getByText('Opens the linked person on the People page, where an admin can edit the profile.')).toBeVisible();
});

it('(F010 #475 failure) says when the account has no linked person', () => {
  mockUsers = [{ ...applicant, authenticated: true }];
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));

  expect(screen.getByText('This account has no linked person.')).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Open person profile' })).not.toBeInTheDocument();
});

it('(F010h AT1, AT2 and F010 #475) reports an unavailable lookup in the list and account sheet', () => {
  mockUsers = [{ ...applicant, authenticated: true, personLinkUnavailable: true }];
  render(<AccountsView />);
  const row = screen.getByRole('button', { name: /applicant@example.test/ });
  expect(within(row).getByText('Member number unavailable')).toBeVisible();
  expect(within(row).queryByText('No member number')).not.toBeInTheDocument();
  fireEvent.click(row);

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

it('(F010h AT1) shows the member number in the email search result', () => {
  mockSearchParams.set('q', applicant.email);
  mockUsers = linkedAccounts;
  render(<AccountsView />);

  const row = screen.getByRole('button', { name: /applicant@example.test/ });
  expect(within(row).getByText('Member number: SAPAA-000042')).toBeVisible();
  expect(screen.queryByText(/SAPAA-000087/)).not.toBeInTheDocument();
});

it('(F010h AT1) shows each account’s own member number in the unfiltered list', () => {
  mockUsers = linkedAccounts;
  render(<AccountsView />);

  const applicantRow = within(screen.getByRole('button', { name: /applicant@example.test/ }));
  const otherRow = within(screen.getByRole('button', { name: /other@example.test/ }));
  expect(applicantRow.getByText('Member number: SAPAA-000042')).toBeVisible();
  expect(applicantRow.queryByText(/SAPAA-000087/)).not.toBeInTheDocument();
  expect(otherRow.getByText('Member number: SAPAA-000087')).toBeVisible();
  expect(otherRow.queryByText(/SAPAA-000042/)).not.toBeInTheDocument();
});

it('(F010h AT2) shows a clear empty state for accounts without a member number', () => {
  mockUsers = [applicant, { ...applicant, id: 'linked', email: 'linked@example.test', personId: 42 }];
  render(<AccountsView />);

  for (const email of [/applicant@example.test/, /linked@example.test/]) {
    const row = screen.getByRole('button', { name: email });
    expect(within(row).getByText('No member number')).toBeVisible();
  }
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

it('(S5-PM-27) disables deletion when the admin opens their own account', () => {
  mockUsers = [{ id: 'admin', email: 'admin@example.test', role: 'admin', authenticated: true }];
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /admin@example.test/ }));

  expect(screen.getByRole('button', { name: 'You can’t delete your own account' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Delete account' })).not.toBeInTheDocument();
});

it('(#669, S5-PM-27) lists what a delete removes before asking the admin to confirm', () => {
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));

  const dialog = screen.getByRole('dialog', { name: 'Delete applicant@example.test?' });
  expect(dialog).toHaveTextContent('If deletion succeeds, this login stops working');
  expect(dialog).toHaveTextContent('volunteer hours, GPX track records, work party sign-ups, organization admin links');
  expect(dialog).toHaveTextContent('PDF and file export jobs');
  expect(dialog).toHaveTextContent('Inspection reports filed with it stay on their sites.');
  expect(deleteUser).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(dialog).not.toBeInTheDocument();
  expect(deleteUser).not.toHaveBeenCalled();
});

it('(#670) explains a refused deletion and keeps the account dialog open', async () => {
  const message = 'This account could not be deleted. Reload Accounts before trying again.';
  jest.mocked(deleteUser).mockResolvedValue({ success: false, error: message });
  render(<AccountsView />);
  fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));

  const dialog = screen.getByRole('dialog', { name: 'Delete applicant@example.test?' });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Delete account' }));

  expect(await within(dialog).findByRole('alert')).toHaveTextContent(message);
  expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeEnabled();
  expect(deleteUser).toHaveBeenCalledWith(applicant.id);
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
    expect(await screen.findByText('applicant@example.test approved. If they have not verified their email yet, they need the link from their inbox first.')).toBeInTheDocument();
  });

  it('(5.0.7 AT10) reports a failed decision and reloads the real state', async () => {
    mockUsers = [waiting];
    jest.mocked(decideAccessRequest).mockResolvedValue({ success: false, error: 'The decision was not saved. Reload and try again.' });
    render(<AccountsView />);

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    expect(await screen.findByText('The decision was not saved. Reload and try again.')).toBeInTheDocument();
    expect(mockRefetch).toHaveBeenCalled();
    expect(screen.queryByText(/approved. If they have not verified/)).not.toBeInTheDocument();
  });

  it('(5.0.7 AT11) lists a legacy account without request data and lets the admin open it', () => {
    mockUsers = [applicant];
    render(<AccountsView />);

    fireEvent.click(screen.getByRole('button', { name: /applicant@example.test/ }));

    expect(screen.queryByRole('region', { name: 'Access request' })).not.toBeInTheDocument();
    expect(screen.getByRole('switch', { name: /^Approved/ })).toBeInTheDocument();
  });
});

describe('F010c (#502) verification email for an Admin-created account', () => {
  const addNewAccount = () => {
    render(<AccountsView />);
    fireEvent.click(screen.getByRole('button', { name: 'Add person' }));
    fireEvent.change(document.getElementById('acct-email')!, { target: { value: 'new@example.test' } });
    fireEvent.change(document.getElementById('acct-password')!, { target: { value: 'secret123' } });
    fireEvent.change(document.getElementById('acct-confirm')!, { target: { value: 'secret123' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add person' }).at(-1)!);
  };

  it('says the verification email is on its way when dispatch is accepted', async () => {
    jest.mocked(addUser).mockResolvedValue({ success: true });
    addNewAccount();

    expect(await screen.findByText('new@example.test added and approved. A verification email is on its way to them.')).toBeInTheDocument();
  });

  it('(failure) says the account was added but the email was not sent', async () => {
    jest.mocked(addUser).mockResolvedValue({ success: true, emailError: 'Email rate limit exceeded' });
    addNewAccount();

    expect(
      await screen.findByText('new@example.test was added, but the verification email was not sent: Email rate limit exceeded'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/on its way/)).not.toBeInTheDocument();
  });

  it('(F010c #502 failure) closes the form and checks for a saved account when dispatch is unconfirmed', async () => {
    const emailDispatchWarning = 'SAPAA could not confirm whether the verification email was sent. Ask the recipient to check their inbox and spam folder.';
    jest.mocked(addUser).mockResolvedValue({ success: true, emailDispatchWarning });
    addNewAccount();

    expect(await screen.findByText(`new@example.test was added. ${emailDispatchWarning}`)).toBeInTheDocument();
    expect(screen.queryByText(/not sent|on its way/)).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Add person' })).toHaveLength(1);
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });
});
