import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ForgotPasswordPage from '../../app/forgot-password/page';

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href, ...properties }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...properties}>{children}</a>
  ),
}));

jest.mock('next/navigation', () => {
  const push = jest.fn();
  return { useRouter: () => ({ push }), __push: push };
});
const navigate = jest.requireMock('next/navigation') as { __push: jest.Mock };

const fetchMock = jest.fn();
global.fetch = fetchMock as unknown as typeof fetch;

function jsonResponse(body: unknown, ok = true) {
  return { ok, status: ok ? 200 : 400, json: async () => body };
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('5.0.2 AT1: renders the email form and a link back to login', () => {
    render(<ForgotPasswordPage />);

    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send verification code/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Login/i })).toHaveAttribute('href', '/login');
  });

  it('5.0.2 AT1, AT4: requests a code and moves to the code step', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ sent: true, message: 'If an account exists, a code is on its way.' }));

    render(<ForgotPasswordPage />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'user@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Send verification code/i }));

    expect(await screen.findByLabelText(/Verification Code/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/auth/password-reset/request-code',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('5.0.2 AT2, AT4: takes the user to the reset password page when the code is correct', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ sent: true }))
      .mockResolvedValueOnce(jsonResponse({ verified: true }));

    render(<ForgotPasswordPage />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'user@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Send verification code/i }));

    fireEvent.change(await screen.findByLabelText(/Verification Code/i), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: /Verify code/i }));

    await waitFor(() => expect(navigate.__push).toHaveBeenCalledWith('/reset-password'));
    expect(screen.queryByText(/invalid or has expired/i)).not.toBeInTheDocument();
  });

  it('5.0.2 AT2: shows an error when the code is rejected', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ sent: true }))
      .mockResolvedValueOnce(jsonResponse({ error: 'That code is invalid or has expired.' }, false));

    render(<ForgotPasswordPage />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'user@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Send verification code/i }));

    fireEvent.change(await screen.findByLabelText(/Verification Code/i), { target: { value: '000000' } });
    fireEvent.click(screen.getByRole('button', { name: /Verify code/i }));

    expect(await screen.findByText(/invalid or has expired/i)).toBeInTheDocument();
  });
});
