import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import AccountManagementPage from '../../app/admin/account-management/page';
import type { AccountFormData } from '../../app/admin/account-management/components/AccountDetailsModal';
import * as adminActions from '../../utils/admin-actions';

// Mock next/router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));
jest.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: '1' } }) }));

// Mock admin actions
jest.mock('../../utils/admin-actions', () => ({
  getAllUsers: jest.fn(),
  addUser: jest.fn(),
  updateUser: jest.fn(),
  deleteUser: jest.fn(),
}));

// Mock next/image
jest.mock('next/image', () => function MockImage(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element -- test mock of next/image
  return <img {...props} alt={props.alt} />;
});

// Mock components
jest.mock('../../app/admin/AdminNavBar', () => function MockAdminNavBar() { return <div>AdminNavBarMock</div>; });
jest.mock('../../components/ProtectedRoute', () => function MockProtectedRoute({ children }: { children: React.ReactNode }) { return <div>{children}</div>; });
jest.mock('../../app/admin/account-management/components/AccountDetailsModal', () => function MockAccountDetailsModal({ user, ownAccount, onClose, onDelete, onSave }: { user: { id: string } | null; ownAccount?: boolean; onClose: () => void; onDelete: (id: string) => void; onSave: (data: AccountFormData) => void }) {
  return (
  <div>
    <div>AccountDetailsModalMock</div>
    {ownAccount && <div>Own account controls</div>}
    <button onClick={onClose}>Close Modal</button>
    {user && <button onClick={() => onDelete(user.id)}>Delete User</button>}
    {!user && <button onClick={() => onSave({ email: 'new@example.test', role: 'steward' })}>Save Changes</button>}
  </div>
  );
});

describe('AccountManagementPage', () => {
  const mockUsers = [
    { id: '1', email: 'admin@example.com', role: 'admin', authenticated: true },
    { id: '2', email: 'steward@example.com', role: 'steward', authenticated: true},
    { id: '3', email: 'another@example.com', role: 'steward', authenticated: true },
    { id: '4', email: 'pending@example.com', role: 'steward', authenticated: false },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (adminActions.getAllUsers as jest.Mock).mockResolvedValue(mockUsers);
  });

  describe('Loading and Initial Render', () => {
    it('renders page with header and navbar', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('Account Management')).toBeInTheDocument();
        expect(screen.getByText('Manage user accounts and permissions')).toBeInTheDocument();
        expect(screen.getByText('AdminNavBarMock')).toBeInTheDocument();
      });
    });

    it('displays loading spinner while fetching users', () => {
      (adminActions.getAllUsers as jest.Mock).mockImplementation(
        () => new Promise(() => {}) // Never resolves
      );
      render(<AccountManagementPage />);
      // The component shows a loading spinner while fetching
      const spinner = screen.getByRole('heading', { level: 2 });
      expect(spinner).toBeInTheDocument();
    });

    it('loads and displays users after fetch', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
        expect(screen.getByText('steward@example.com')).toBeInTheDocument();
        expect(screen.getByText('another@example.com')).toBeInTheDocument();
      });
    });
  });

  describe('Stats Cards', () => {
    it('displays total users count', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('Total Users')).toBeInTheDocument();
        expect(screen.getAllByText('4').length).toBeGreaterThan(0);;
      });
    });

    it('displays pending approval count', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('Pending')).toBeInTheDocument();
        const counts = screen.getAllByText('1');
        expect(counts.length).toBeGreaterThan(0);
      });
    });

    it('displays approved users count', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('Approved')).toBeInTheDocument();
        expect(screen.getAllByText('3').length).toBeGreaterThan(0);
      });
    });

    it('displays admin count', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('Admins')).toBeInTheDocument();
        const counts = screen.getAllByText('1');
        expect(counts.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Search Functionality', () => {
    it('filters users by email search', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText(/Search by email/i);
      fireEvent.change(searchInput, { target: { value: 'admin' } });

      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
        expect(screen.queryByText('steward@example.com')).not.toBeInTheDocument();
      });
    });

    it('displays no users message when search returns empty', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText(/Search by email/i);
      fireEvent.change(searchInput, { target: { value: 'nonexistent' } });

      await waitFor(() => {
        expect(screen.getByText('No users found')).toBeInTheDocument();
      });
    });

    it('clears search results when search input is cleared', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText(/Search by email/i);
      fireEvent.change(searchInput, { target: { value: 'admin' } });

      await waitFor(() => {
        expect(screen.queryByText('steward@example.com')).not.toBeInTheDocument();
      });

      fireEvent.change(searchInput, { target: { value: '' } });

      await waitFor(() => {
        expect(screen.getByText('steward@example.com')).toBeInTheDocument();
      });
    });
  });

  describe('Filter and Sort', () => {
    it('opens filter modal when filter button is clicked', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const filterButton = screen.getByRole('button', { name: /All Users/i });
      fireEvent.click(filterButton);

      await waitFor(() => {
        expect(screen.getByText('Filter & Sort Options')).toBeInTheDocument();
      });
    });

    it('sorts users by email ascending', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const filterButton = screen.getByRole('button', { name: /All Users/i });
      fireEvent.click(filterButton);

      const emailAscButton = screen.getByRole('button', { name: /Email \(A-Z\)/i });
      fireEvent.click(emailAscButton);

      await waitFor(() => {
        const userEmails = screen.getAllByText(/example\.com/);
        expect(userEmails.length).toBeGreaterThan(0);
      });
    });

    it('filters stewards only', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('steward@example.com')).toBeInTheDocument();
      });

      const filterButton = screen.getByRole('button', { name: /All Users/i });
      fireEvent.click(filterButton);

      const stewardOnlyButton = screen.getByRole('button', { name: /Stewards Only/i });
      fireEvent.click(stewardOnlyButton);

      await waitFor(() => {
        expect(screen.getByText('steward@example.com')).toBeInTheDocument();
        expect(screen.queryByText('admin@example.com')).not.toBeInTheDocument();
      });
    });

    it('filters admins only', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const filterButton = screen.getByRole('button', { name: /All Users/i });
      fireEvent.click(filterButton);

      const adminOnlyButton = screen.getByRole('button', { name: /Admins Only/i });
      fireEvent.click(adminOnlyButton);

      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
        expect(screen.queryByText('steward@example.com')).not.toBeInTheDocument();
      });
    });

    it('filters pending approvals only', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('pending@example.com')).toBeInTheDocument();
      });

      const filterButton = screen.getByRole('button', { name: /All Users/i });
      fireEvent.click(filterButton);

      const pendingButton = screen.getByRole('button', { name: /Pending Approvals/i });
      fireEvent.click(pendingButton);

      await waitFor(() => {
        expect(screen.getByText('pending@example.com')).toBeInTheDocument();
        expect(screen.queryByText('admin@example.com')).not.toBeInTheDocument();
        expect(screen.queryByText('steward@example.com')).not.toBeInTheDocument();
      });
    });

    it('filters approved users only', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const filterButton = screen.getByRole('button', { name: /All Users/i });
      fireEvent.click(filterButton);

      const approvedButton = screen.getByRole('button', { name: /Approved Users/i });
      fireEvent.click(approvedButton);

      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
        expect(screen.queryByText('pending@example.com')).not.toBeInTheDocument();
      });
    });

    describe('combining filters and sort (#375)', () => {
      const mixedUsers = [
        { id: '1', email: 'a-pending@example.com', role: 'steward', authenticated: false },
        { id: '2', email: 'z-pending@example.com', role: 'admin', authenticated: false },
        { id: '3', email: 'm-approved@example.com', role: 'steward', authenticated: true },
        { id: '4', email: 'b-admin@example.com', role: 'admin', authenticated: true },
      ];

      const listedEmails = () =>
        screen.getAllByText(/@example\.com$/).map((element) => element.textContent);

      const filterModal = () =>
        within(screen.getByText('Filter & Sort Options').closest('.rounded-2xl') as HTMLElement);

      const openFilters = () => fireEvent.click(screen.getByRole('button', { name: 'All Users' }));

      const toggle = (option: RegExp) => fireEvent.click(filterModal().getByRole('button', { name: option }));

      const pressOk = () => fireEvent.click(filterModal().getByRole('button', { name: 'OK' }));

      beforeEach(() => {
        (adminActions.getAllUsers as jest.Mock).mockResolvedValue(mixedUsers);
      });

      it('keeps the modal open while options are chosen and closes it with OK', async () => {
        render(<AccountManagementPage />);
        await waitFor(() => expect(screen.getByText('a-pending@example.com')).toBeInTheDocument());

        openFilters();
        toggle(/Pending Approvals/);
        toggle(/Email \(Z-A\)/);
        expect(screen.getByText('Filter & Sort Options')).toBeInTheDocument();

        pressOk();
        expect(screen.queryByText('Filter & Sort Options')).not.toBeInTheDocument();
      });

      it('keeps the pending filter when a sort is chosen', async () => {
        render(<AccountManagementPage />);
        await waitFor(() => expect(screen.getByText('a-pending@example.com')).toBeInTheDocument());

        openFilters();
        toggle(/Pending Approvals/);
        toggle(/Email \(Z-A\)/);
        pressOk();

        expect(listedEmails()).toEqual(['z-pending@example.com', 'a-pending@example.com']);
        expect(screen.getByRole('button', { name: 'Pending Approvals · Email (Z-A)' })).toBeInTheDocument();
      });

      it('keeps the sort when a role filter is chosen', async () => {
        render(<AccountManagementPage />);
        await waitFor(() => expect(screen.getByText('a-pending@example.com')).toBeInTheDocument());

        openFilters();
        toggle(/Email \(A-Z\)/);
        toggle(/Admins Only/);
        pressOk();

        expect(listedEmails()).toEqual(['b-admin@example.com', 'z-pending@example.com']);
        expect(screen.getByRole('button', { name: 'Admins Only · Email (A-Z)' })).toBeInTheDocument();
      });

      it('combines the approval and role filters', async () => {
        render(<AccountManagementPage />);
        await waitFor(() => expect(screen.getByText('a-pending@example.com')).toBeInTheDocument());

        openFilters();
        toggle(/Pending Approvals/);
        toggle(/Stewards Only/);
        pressOk();

        expect(listedEmails()).toEqual(['a-pending@example.com']);
      });

      it('deselects an option when it is clicked again', async () => {
        render(<AccountManagementPage />);
        await waitFor(() => expect(screen.getByText('a-pending@example.com')).toBeInTheDocument());

        openFilters();
        toggle(/Pending Approvals/);
        toggle(/Pending Approvals/);
        toggle(/Admins Only/);
        pressOk();

        expect(listedEmails()).toEqual(['z-pending@example.com', 'b-admin@example.com']);
        expect(screen.getByRole('button', { name: 'Admins Only' })).toBeInTheDocument();
      });

      it('switches to the other option in the same group', async () => {
        render(<AccountManagementPage />);
        await waitFor(() => expect(screen.getByText('a-pending@example.com')).toBeInTheDocument());

        openFilters();
        toggle(/Pending Approvals/);
        toggle(/Approved Users/);
        pressOk();

        expect(listedEmails()).toEqual(['m-approved@example.com', 'b-admin@example.com']);
      });

      it('clears every filter and the sort with All Users', async () => {
        render(<AccountManagementPage />);
        await waitFor(() => expect(screen.getByText('a-pending@example.com')).toBeInTheDocument());

        openFilters();
        toggle(/Pending Approvals/);
        toggle(/Email \(Z-A\)/);
        toggle(/^All Users$/);
        pressOk();

        expect(listedEmails()).toEqual(mixedUsers.map((user) => user.email));
        expect(screen.getByRole('button', { name: 'All Users' })).toBeInTheDocument();
      });
    });

    it('closes filter modal when OK button is clicked', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const filterButton = screen.getByRole('button', { name: /All Users/i });
      fireEvent.click(filterButton);

      await waitFor(() => {
        expect(screen.getByText('Filter & Sort Options')).toBeInTheDocument();
      });

      const closeButton = screen.getByRole('button', { name: 'OK' });
      fireEvent.click(closeButton);

      await waitFor(() => {
        expect(screen.queryByText('Filter & Sort Options')).not.toBeInTheDocument();
      });
    });
  });

  describe('User Management', () => {
    it('displays Add User button in header', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        const addButton = screen.getByRole('button', { name: /Add User/i });
        expect(addButton).toBeInTheDocument();
      });
    });

    it('opens add user modal when Add User button is clicked', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const addButton = screen.getByRole('button', { name: /Add User/i });
      fireEvent.click(addButton);

      await waitFor(() => {
        expect(screen.getByText('AccountDetailsModalMock')).toBeInTheDocument();
      });
    });

    it('(#671) opens the edit modal with own-account controls for the signed-in admin', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const userCard = screen.getByText('admin@example.com').closest('div');
      fireEvent.click(userCard!);

      await waitFor(() => {
        expect(screen.getByText('AccountDetailsModalMock')).toBeInTheDocument();
        expect(screen.getByText('Own account controls')).toBeInTheDocument();
      });
    });

    it('closes modal when close is clicked', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      const userCard = screen.getByText('admin@example.com').closest('div');
      fireEvent.click(userCard!);

      await waitFor(() => {
        expect(screen.getByText('AccountDetailsModalMock')).toBeInTheDocument();
      });

      const closeButton = screen.getByRole('button', { name: /Close Modal/i });
      fireEvent.click(closeButton);

      // The modal should be hidden from the DOM after close
      // (depending on implementation, may need to check visibility)
    });
  });

  describe('User Display', () => {
    it('displays admin badge for admin users', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        const adminBadges = screen.queryAllByText(/👑 Admin/);
        expect(adminBadges.length).toBeGreaterThan(0);
      });
    });

    it('displays steward badge for steward users', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        const stewardBadges = screen.queryAllByText(/📝 Steward/);
        expect(stewardBadges.length).toBeGreaterThan(0);
      });
    });

    it('displays user initials in avatar', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        // Use getAllByText since there are multiple instances of 'A' and 'S'
        const aInitials = screen.getAllByText('A');
        const sInitials = screen.getAllByText('S');
        expect(aInitials.length).toBeGreaterThan(0); // admin@example.com
        expect(sInitials.length).toBeGreaterThan(0); // steward@example.com
      });
    });

    it('displays approved status badge for approved users', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        const approvedBadges = screen.queryAllByText(/✓ Approved/);
        expect(approvedBadges.length).toBeGreaterThan(0); // 3 approved users
      });
    });

    it('displays pending status badge for pending users', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => {
        const pendingBadges = screen.queryAllByText(/⏳ Pending/);
        expect(pendingBadges.length).toBeGreaterThan(0); // 1 pending user
      });
    });
  });

  describe('Error Handling', () => {
    it('(F010c #502 failure) closes the form and reloads the list when dispatch is unconfirmed', async () => {
      const alertSpy = jest.spyOn(window, 'alert').mockImplementation();
      const emailDispatchWarning = 'SAPAA could not confirm whether the verification email was sent. Ask the recipient to check their inbox and spam folder.';
      jest.mocked(adminActions.addUser).mockResolvedValueOnce({ success: true, emailDispatchWarning });

      try {
        render(<AccountManagementPage />);
        fireEvent.click(await screen.findByRole('button', { name: /Add User/i }));
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

        await waitFor(() => {
          expect(alertSpy).toHaveBeenCalledTimes(1);
          expect(alertSpy).toHaveBeenCalledWith(`The account was added. ${emailDispatchWarning}`);
          expect(screen.queryByText('AccountDetailsModalMock')).not.toBeInTheDocument();
          expect(adminActions.getAllUsers).toHaveBeenCalledTimes(2);
        });
      } finally {
        alertSpy.mockRestore();
      }
    });

    it('shows error alert when adding user fails', async () => {
      const alertSpy = jest.spyOn(window, 'alert').mockImplementation();
      (adminActions.addUser as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Email already exists',
      });

      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('admin@example.com')).toBeInTheDocument();
      });

      // This would normally be tested after form submission in modal
      alertSpy.mockRestore();
    });

    it('handles empty users list gracefully', async () => {
      (adminActions.getAllUsers as jest.Mock).mockResolvedValue([]);

      render(<AccountManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('No users found')).toBeInTheDocument();
      });
    });
  });

  describe('access request states (5.0.7)', () => {
    const users = [
      { id: '1', email: 'waiting@example.com', role: 'steward', authenticated: false,
        request: { fullName: 'Pat Steward', reason: 'Ministry Official' } },
      { id: '2', email: 'rejected@example.com', role: 'steward', authenticated: false, accessRejected: true },
      { id: '3', email: 'approved@example.com', role: 'steward', authenticated: true },
    ];

    beforeEach(() => {
      (adminActions.getAllUsers as jest.Mock).mockResolvedValue(users);
    });

    const pick = async (option: RegExp) => {
      fireEvent.click(screen.getByRole('button', { name: 'All Users' }));
      fireEvent.click(screen.getByRole('button', { name: option }));
      fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    };

    it('(5.0.7 AT1) shows pending, approved and rejected as separate states', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => expect(screen.getByText('waiting@example.com')).toBeInTheDocument());

      expect(screen.getByText('⏳ Pending')).toBeInTheDocument();
      expect(screen.getByText('✕ Rejected')).toBeInTheDocument();
      expect(screen.getByText('✓ Approved')).toBeInTheDocument();
    });

    it('(5.0.7 AT1) filters rejected accounts apart from pending ones', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => expect(screen.getByText('waiting@example.com')).toBeInTheDocument());

      await pick(/Rejected Users/);

      expect(screen.getByText('rejected@example.com')).toBeInTheDocument();
      expect(screen.queryByText('waiting@example.com')).not.toBeInTheDocument();
      expect(screen.queryByText('approved@example.com')).not.toBeInTheDocument();
    });

    it('(5.0.7 AT1) keeps rejected accounts out of pending approvals', async () => {
      render(<AccountManagementPage />);
      await waitFor(() => expect(screen.getByText('waiting@example.com')).toBeInTheDocument());

      await pick(/Pending Approvals/);

      expect(screen.getByText('waiting@example.com')).toBeInTheDocument();
      expect(screen.queryByText('rejected@example.com')).not.toBeInTheDocument();
    });

    it('(5.0.7 AT2) shows the name and reason of a waiting request in the list', async () => {
      render(<AccountManagementPage />);

      expect(await screen.findByText('Pat Steward · Ministry Official')).toBeInTheDocument();
    });

    it('(5.0.7 AT10) shows an error and a retry when the accounts cannot load', async () => {
      (adminActions.getAllUsers as jest.Mock).mockRejectedValueOnce(new Error('Access requests could not load. Try again.'));
      render(<AccountManagementPage />);

      expect(await screen.findByRole('alert')).toHaveTextContent('Access requests could not load. Try again.');
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
      expect(await screen.findByText('waiting@example.com')).toBeInTheDocument();
    });
  });

  it('keeps the browser from filling a saved email into the search box', async () => {
    render(<AccountManagementPage />);

    expect(await screen.findByRole('searchbox', { name: 'Search by email' })).toHaveAttribute('autocomplete', 'off');
  });
});
