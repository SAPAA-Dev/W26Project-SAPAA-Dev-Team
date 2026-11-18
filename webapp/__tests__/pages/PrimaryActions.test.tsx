import { fireEvent, render, screen } from '@testing-library/react';
import AuthCodeErrorPage from '@/app/auth/auth-code-error/page';
import AccountDetailsModal from '@/app/admin/account-management/components/AccountDetailsModal';
import type { User } from '@/utils/admin-actions';
import StickyFooter from '@/app/detail/[namesite]/new-report/Footer';

const account = { id: 'example-account', email: 'member@example.com', role: 'steward', authenticated: false } as User;

it('(#371 AT1) gives Review & Submit the shared style and keeps submission disabled until allowed', () => {
  const submit = jest.fn();
  const questions = [{ id: 1, text: 'Visit', question_type: 'text', section: 1, answers: [] }];
  const view = render(<StickyFooter questions={questions} onSubmit={submit} isSubmitEnabled={false} />);
  const button = screen.getByRole('button', { name: 'Review & Submit' });
  expect(button).toHaveClass('primary-action');
  expect(button.className).not.toMatch(/bg-brand-deep|hover:bg-/);
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(submit).not.toHaveBeenCalled();
  view.rerender(<StickyFooter questions={questions} onSubmit={submit} isSubmitEnabled />);
  expect(button).toBeEnabled();
  fireEvent.click(button);
  expect(submit).toHaveBeenCalledTimes(1);
});

it('(371 AT1) gives the authentication retry link the shared primary style', () => {
  render(<AuthCodeErrorPage />);
  const retry = screen.getByRole('link', { name: 'Try Signing Up Again' });
  expect(retry).toHaveAttribute('href', '/signup');
  expect(retry).toHaveClass('primary-action');
  expect(retry.className).not.toMatch(/blue|orange/);
  expect(screen.getByRole('link', { name: 'Back to Login' })).not.toHaveClass('primary-action');
});

it('(371 AT1) uses the same green selected style for both role and approval choices', () => {
  const save = jest.fn();
  render(<AccountDetailsModal visible user={account} onClose={jest.fn()} onSave={save} />);
  const steward = screen.getByRole('button', { name: 'Steward' });
  const admin = screen.getByRole('button', { name: 'Admin' });
  const approved = screen.getByRole('button', { name: /Approved/ });
  const pending = screen.getByRole('button', { name: /Pending/ });
  for (const selected of [steward, pending]) {
    expect(selected).toHaveClass('choice-selected');
    expect(selected).toHaveAttribute('aria-pressed', 'true');
  }
  for (const unselected of [admin, approved]) {
    expect(unselected).not.toHaveClass('choice-selected');
    expect(unselected).toHaveAttribute('aria-pressed', 'false');
  }
  fireEvent.click(admin);
  fireEvent.click(approved);
  expect(admin).toHaveClass('choice-selected');
  expect(approved).toHaveClass('choice-selected');
  expect(steward).not.toHaveClass('choice-selected');
  expect(pending).not.toHaveClass('choice-selected');
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  expect(save).toHaveBeenCalledWith({ email: account.email, role: 'admin', authenticated: true, accessRejected: false });
});

it('(371 AT1) keeps invalid account data from saving after a style change', () => {
  const save = jest.fn();
  const alert = jest.spyOn(window, 'alert').mockImplementation(() => {});
  try {
    render(<AccountDetailsModal visible user={null} onClose={jest.fn()} onSave={save} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(alert).toHaveBeenCalledWith('Email is required.');
    expect(save).not.toHaveBeenCalled();
  } finally {
    alert.mockRestore();
  }
});
