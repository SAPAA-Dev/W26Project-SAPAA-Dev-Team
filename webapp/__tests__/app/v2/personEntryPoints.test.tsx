import React from 'react';
import { render, screen } from '@testing-library/react';
import AdminSettingsLinks from '@/app/v2/_components/admin/AdminSettingsLinks';
import AdminPeopleCard from '@/app/v2/_components/admin/AdminPeopleCard';
import { useIsAdmin } from '@/app/v2/_components/admin/shared';

let mockDupes: unknown[] = [];
jest.mock('@/utils/person-actions', () => ({ findDuplicates: jest.fn() }));
jest.mock('@/app/v2/_components/admin/shared', () => ({ ...jest.requireActual('@/app/v2/_components/admin/shared'), useIsAdmin: jest.fn() }));
jest.mock('@/app/v2/_lib/useApi', () => ({
  useApi: (key: string | null) => ({ data: key === 'admin:people-dupes' ? mockDupes : key === 'admin-inbox' ? { pendingUsers: [] } : undefined, error: null, refetch: jest.fn() }),
}));
beforeEach(() => {
  mockDupes = [];
  (useIsAdmin as jest.Mock).mockReturnValue(true);
});

it('(1.0.7 AT1) Settings lists People for an admin, next to Accounts', () => {
  render(<AdminSettingsLinks />);
  const link = screen.getByRole('link', { name: /^People/ });
  expect(link).toHaveAttribute('href', '/v2/admin/people');
  expect(link).toHaveTextContent('Member numbers, merge duplicates');
});

it('(1.0.7 MA-entry) Settings lists Membership settings for an admin', () => {
  render(<AdminSettingsLinks />);
  const link = screen.getByRole('link', { name: /^Membership settings/ });
  expect(link).toHaveAttribute('href', '/v2/admin/membership');
  expect(link).toHaveTextContent('Levels, custom fields and groups');
});

it('(1.0.7 MA-entry) Settings shows no Membership settings row to a steward', () => {
  (useIsAdmin as jest.Mock).mockReturnValue(false);
  render(<AdminSettingsLinks />);
  expect(screen.queryByRole('link', { name: /^Membership settings/ })).not.toBeInTheDocument();
});

it('(1.0.7 AT7) Settings shows no People row to a steward', () => {
  (useIsAdmin as jest.Mock).mockReturnValue(false);
  render(<AdminSettingsLinks />);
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
