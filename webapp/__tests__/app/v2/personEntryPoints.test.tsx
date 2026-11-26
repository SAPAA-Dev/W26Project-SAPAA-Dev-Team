import React from 'react';
import { render, screen } from '@testing-library/react';
import ManageView from '@/app/v2/_components/admin/ManageView';
import AdminPeopleCard from '@/app/v2/_components/admin/AdminPeopleCard';
import { useIsAdmin } from '@/app/v2/_components/admin/shared';

let mockDupes: unknown[] = [];
let mockRole = 'admin';
let mockPending: unknown[] = [];
jest.mock('@/utils/person-actions', () => ({ findDuplicates: jest.fn() }));
jest.mock('@/app/v2/_components/admin/shared', () => ({ ...jest.requireActual('@/app/v2/_components/admin/shared'), useIsAdmin: jest.fn() }));
jest.mock('@/app/v2/_lib/useApi', () => ({
  useApi: (key: string | null) => ({
    data: key === 'me' ? { role: mockRole } : key === 'admin:people-dupes' ? mockDupes : key === 'admin-inbox' ? { pendingUsers: mockPending } : undefined,
    error: null,
    refetch: jest.fn(),
  }),
}));
beforeEach(() => {
  mockDupes = [];
  mockPending = [];
  mockRole = 'admin';
  (useIsAdmin as jest.Mock).mockReturnValue(true);
});

it('(1.0.7 AT1) Manage lists People for an admin, next to Accounts', () => {
  render(<ManageView />);
  const link = screen.getByRole('link', { name: /^People/ });
  expect(link).toHaveAttribute('href', '/v2/admin/people');
  expect(link).toHaveTextContent('Member numbers, merge duplicates');
});

it('(1.0.7 MA-entry) Manage lists Membership settings for an admin', () => {
  render(<ManageView />);
  const link = screen.getByRole('link', { name: /^Membership settings/ });
  expect(link).toHaveAttribute('href', '/v2/admin/membership');
  expect(link).toHaveTextContent('Levels, custom fields and groups');
});

it('(1.0.7 MA-entry) Manage shows no Membership settings row to a steward', () => {
  mockRole = 'steward';
  render(<ManageView />);
  expect(screen.queryByRole('link', { name: /^Membership settings/ })).not.toBeInTheDocument();
});

it('(1.0.7 AT7) Manage shows no People row to a steward', () => {
  mockRole = 'steward';
  render(<ManageView />);
  expect(screen.queryByRole('link', { name: /^People/ })).not.toBeInTheDocument();
});

it('(1.0.7 AT3) the landing card links an admin to People with the duplicate count', () => {
  mockDupes = [{}, {}];
  render(<AdminPeopleCard />);
  const link = screen.getByRole('link', { name: /People/ });
  expect(link).toHaveAttribute('href', '/v2/admin/people');
  expect(link).toHaveTextContent('Member numbers, logins, possible duplicates');
  expect(link).toHaveTextContent('2 possible duplicates to review');
});

it('(1.0.7 AT3) the landing card shows no count when there are no duplicates', () => {
  render(<AdminPeopleCard />);
  expect(screen.getByRole('link', { name: /People/ })).not.toHaveTextContent('to review');
});

it('(1.0.7 AT7) the landing card is hidden from a steward', () => {
  (useIsAdmin as jest.Mock).mockReturnValue(false);
  const { container } = render(<AdminPeopleCard />);
  expect(container).toBeEmptyDOMElement();
});

it('(T01) Manage sends an admin to People for logins waiting for approval', () => {
  mockPending = [{}, {}];
  render(<ManageView />);
  expect(screen.getByRole('link', { name: /^People/ })).toHaveTextContent('2 logins waiting for approval');
  const accounts = screen.getByRole('link', { name: /^Accounts/ });
  expect(accounts).toHaveAttribute('href', '/v2/admin/accounts');
  expect(accounts).not.toHaveTextContent('waiting for approval');
});
