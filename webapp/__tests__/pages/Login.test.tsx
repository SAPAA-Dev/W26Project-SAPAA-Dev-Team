import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginPage from '../../app/login/page';
import * as auth from '@/services/auth';
import { useRouter } from 'next/navigation';

// Mock next/router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock auth service
jest.mock('@/services/auth', () => ({
  login: jest.fn(),
  signInWithGoogle: jest.fn(),
  signInWithMicrosoft: jest.fn(),
}));

// Mock session
jest.mock('@/utils/supabase/client', () => ({
  createClient: jest.fn(() => ({
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
    },
  })),
}));

// Mock next/image
jest.mock('next/image', () => function MockImage(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element -- mock of next/image renders a plain img
  return <img {...props} alt={props.alt} />;
});

describe('LoginPage', () => {
  const mockPush = jest.fn();

  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    jest.clearAllMocks();
  });

  it('renders email, password inputs and sign in buttons', () => {
    render(<LoginPage />);
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue with Microsoft/i })).toBeInTheDocument();
    expect(screen.queryByText(/Your email may already be confirmed/)).not.toBeInTheDocument();
  });

  it('(#605 F44) renders the recovery notice and lets the member sign in', async () => {
    const originalUrl = window.location.href;
    window.history.replaceState(null, '', '/login?confirmation=retry&detail=Synthetic+exchange+error');
    jest.mocked(auth.login).mockResolvedValue({ success: true });

    try {
      render(<LoginPage />);
      const notice = await screen.findByRole('status');
      expect(notice).toHaveTextContent('Your email may already be confirmed. Sign in.');
      expect(notice).toHaveTextContent('Resend confirmation');
      expect(screen.queryByText(/Synthetic exchange error/)).not.toBeInTheDocument();
      expect(auth.login).not.toHaveBeenCalled();
      expect(mockPush).not.toHaveBeenCalled();

      fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'member@example.test' } });
      fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'Mock password' } });
      fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
      await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/sites'));
    } finally {
      window.history.replaceState(null, '', originalUrl);
    }
  });

  it('(#605 F44) ignores an unrecognized recovery marker', () => {
    const originalUrl = window.location.href;
    window.history.replaceState(null, '', '/login?confirmation=unexpected-notice');
    try {
      render(<LoginPage />);
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(screen.queryByText(/unexpected-notice/)).not.toBeInTheDocument();
    } finally {
      window.history.replaceState(null, '', originalUrl);
    }
  });

  it('5.0.2 AT1: links to the password reset page', () => {
    render(<LoginPage />);
    expect(screen.getByRole('link', { name: /Forgot password\?/i })).toHaveAttribute('href', '/forgot-password');
  });

  it('(5.0.6 AT1) keeps the Google and Microsoft sign-in buttons available', () => {
    render(<LoginPage />);
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Continue with Microsoft/i })).toBeEnabled();
  });

  it('shows error on failed login', async () => {
    (auth.login as jest.Mock).mockResolvedValue({ success: false, error: 'Invalid credentials' });

    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText(/Invalid credentials/i)).toBeInTheDocument();
  });

  it('redirects to /sites on successful login', async () => {
    (auth.login as jest.Mock).mockResolvedValue({ success: true });

    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'user@test.com' } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'Abc123!' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/sites'));
  });

  it('(5.0.6 AT1) shows an error when Google sign-in fails', async () => {
    (auth.signInWithGoogle as jest.Mock).mockResolvedValue({ success: false, error: 'Google sign in failed' });

    render(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/i }));

    expect(await screen.findByText(/Google sign in failed/i)).toBeInTheDocument();
  });

  it('(5.0.6 AT1) shows an error when Microsoft sign-in fails', async () => {
    (auth.signInWithMicrosoft as jest.Mock).mockResolvedValue({ success: false, error: 'Microsoft sign in failed' });

    render(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /Continue with Microsoft/i }));

    expect(await screen.findByText(/Microsoft sign in failed/i)).toBeInTheDocument();
  });

  it('toggles password visibility', () => {
    render(<LoginPage />);
    const passwordInput = screen.getByLabelText(/^Password$/i);
    const toggleBtn = screen.getByRole('button', { name: 'Show password' });

    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(toggleBtn).toHaveAccessibleName('Hide password');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('disables buttons when busy', async () => {
    (auth.login as jest.Mock).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ success: true }), 100))
    );

    render(<LoginPage />);
    const signInBtn = screen.getByRole('button', { name: /Sign In/i });
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'user@test.com' } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'Abc123!' } });
    fireEvent.click(signInBtn);

    expect(signInBtn).toBeDisabled();
  });

  it('submits form on Enter key press', async () => {
    (auth.login as jest.Mock).mockResolvedValue({ success: true });

    render(<LoginPage />);
    const passwordInput = screen.getByLabelText(/^Password$/i);

    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'user@test.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Abc123!' } });
    fireEvent.keyPress(passwordInput, { key: 'Enter', code: 'Enter', charCode: 13 });

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/sites'));
  });
});
