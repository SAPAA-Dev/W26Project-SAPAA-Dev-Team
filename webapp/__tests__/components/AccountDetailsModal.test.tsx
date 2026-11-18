import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import AccountDetailsModal from '@/app/admin/account-management/components/AccountDetailsModal';
import type { User } from '@/utils/admin-actions';

const request: NonNullable<User['request']> = {
  fullName: 'Pat Steward',
  email: 'pat@example.com',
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
const applicant: User = { id: 'u1', email: 'pat@example.com', role: 'steward', authenticated: false, request };

function renderModal(user: User) {
  const onSave = jest.fn();
  render(<AccountDetailsModal visible user={user} onClose={jest.fn()} onSave={onSave} />);
  return onSave;
}

describe('AccountDetailsModal access request (5.0.7)', () => {
  it('(5.0.7 AT2) shows every request detail and both accepted terms', () => {
    renderModal(applicant);

    const details = screen.getByRole('region', { name: 'Access request' });
    for (const text of ['Pat Steward', 'pat@example.com', '780-555-0100', 'Other', 'Former board member', 'Term one text', 'Term two text', 'Waiting for a decision']) {
      expect(details).toHaveTextContent(text);
    }
    expect(details).toHaveTextContent('Terms accepted (version 2)');
  });

  it('(5.0.7 AT3) saves an approval', () => {
    const onSave = renderModal(applicant);

    fireEvent.click(screen.getByRole('button', { name: /Approved/ }));
    fireEvent.click(screen.getByRole('button', { name: /Save/ }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ authenticated: true, accessRejected: false }));
  });

  it('(5.0.7 AT5) saves a rejection', () => {
    const onSave = renderModal(applicant);

    fireEvent.click(screen.getByRole('button', { name: /Rejected/ }));
    fireEvent.click(screen.getByRole('button', { name: /Save/ }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ authenticated: false, accessRejected: true }));
  });

  it('(5.0.7 AT7) shows who decided and when', () => {
    renderModal({ ...applicant, authenticated: true, request: { ...request, status: 'approved', decidedBy: 'admin@example.com', decidedAt: '2026-11-11T16:00:00.000Z' } });

    expect(screen.getByRole('region', { name: 'Access request' })).toHaveTextContent(/Approved by admin@example.com on/);
  });

  it('(5.0.7 AT11) opens a legacy account without a request section', () => {
    renderModal({ id: 'u2', email: 'old@example.com', role: 'steward', authenticated: true });

    expect(screen.queryByRole('region', { name: 'Access request' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Approved/ })).toBeInTheDocument();
  });

  it('asks the browser not to fill a saved password into the account form', () => {
    const { container } = render(<AccountDetailsModal visible user={applicant} onClose={jest.fn()} onSave={jest.fn()} />);

    const passwords = container.querySelectorAll('input[type="password"]');
    expect(passwords.length).toBeGreaterThan(0);
    passwords.forEach((input) => expect(input).toHaveAttribute('autocomplete', 'new-password'));
  });
});
