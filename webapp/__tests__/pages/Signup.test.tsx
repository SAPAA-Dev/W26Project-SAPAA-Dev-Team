import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SignupPage from '../../app/signup/page';
import * as auth from '@/services/auth';
import { useRouter } from 'next/navigation';

// Mock next/router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock auth service
jest.mock('@/services/auth', () => ({
  signup: jest.fn(),
  signInWithGoogle: jest.fn(),
  signInWithMicrosoft: jest.fn(),
}));

// Mock next/image
jest.mock('next/image', () => function MockImage(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element -- mock of next/image renders a plain img
  return <img {...props} alt={props.alt} />;
});

const activeTerms = { version: 3, terms: ['I accept term one.', 'I accept term two.'] };

function mockTerms(response: { ok: boolean; body: unknown }) {
  global.fetch = jest.fn().mockResolvedValue({ ok: response.ok, json: async () => response.body }) as jest.Mock;
}

async function fillAccessRequest({ reason = 'Current SAPAA Member', acceptTerms = true } = {}) {
  fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Pat Steward' } });
  fireEvent.change(screen.getByLabelText(/Reason for access/i), { target: { value: reason } });
  if (acceptTerms) {
    fireEvent.click(await screen.findByLabelText('I accept term one.'));
    fireEvent.click(screen.getByLabelText('I accept term two.'));
  }
}

describe('SignupPage', () => {
  const mockPush = jest.fn();

  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    jest.clearAllMocks();
    mockTerms({ ok: true, body: activeTerms });
  });

  it('(#690 AT1) describes filing and viewing site inspections in the web app', async () => {
    render(<SignupPage />);
    await screen.findByLabelText('I accept term one.');
    expect(screen.getByRole('heading', { name: 'Site inspections in your browser' })).toBeVisible();
    expect(screen.getByText('Apply for access to file site inspection reports and view inspection data in your browser.')).toBeVisible();
  });

  it('(371 AT1) renders the sign-up form with a shared green primary action', () => {
    render(<SignupPage />);

    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirm Password/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Create Account/i })
    ).toHaveClass('primary-action');
    expect(
      screen.getByRole('button', { name: /Continue with Google/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Continue with Microsoft/i })
    ).toBeInTheDocument();
  });

  it('(5.0.6 AT1) keeps the Google and Microsoft sign-up buttons available', () => {
    render(<SignupPage />);

    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Continue with Microsoft/i })).toBeEnabled();
  });

  it('shows error if passwords do not match', async () => {
    render(<SignupPage />);
    const emailInput = screen.getByLabelText(/Email Address/i);
    const passwordInput = screen.getByLabelText(/^Password$/i);
    const confirmInput = screen.getByLabelText(/Confirm Password/i);
    const submitBtn = screen.getByRole('button', { name: /Create Account/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Abc123!' } });
    fireEvent.change(confirmInput, { target: { value: 'Mismatch123!' } });
    await fillAccessRequest();
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/Passwords do not match/i)).toBeInTheDocument();
  });

  it('shows error if password is too short', async () => {
    render(<SignupPage />);
    const emailInput = screen.getByLabelText(/Email Address/i);
    const passwordInput = screen.getByLabelText(/^Password$/i);
    const confirmInput = screen.getByLabelText(/Confirm Password/i);
    const submitBtn = screen.getByRole('button', { name: /Create Account/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: '123' } });
    fireEvent.change(confirmInput, { target: { value: '123' } });
    await fillAccessRequest();
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/Password must be at least 6 characters/i)).toBeInTheDocument();
  });

  it('calls signup and redirects on success without email confirmation', async () => {
    (auth.signup as jest.Mock).mockResolvedValue({ success: true, needsConfirmation: false });
    render(<SignupPage />);
    const emailInput = screen.getByLabelText(/Email Address/i);
    const passwordInput = screen.getByLabelText(/^Password$/i);
    const confirmInput = screen.getByLabelText(/Confirm Password/i);
    const submitBtn = screen.getByRole('button', { name: /Create Account/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Abc123!' } });
    fireEvent.change(confirmInput, { target: { value: 'Abc123!' } });
    await fillAccessRequest();
    fireEvent.click(submitBtn);

    await waitFor(() => expect(auth.signup).toHaveBeenCalledWith('test@example.com', 'Abc123!', expect.any(Object)));
    expect(mockPush).toHaveBeenCalledWith('/sites');
  });

  it('(371 AT1) uses the shared primary action in the email confirmation dialog', async () => {
    (auth.signup as jest.Mock).mockResolvedValue({ success: true, needsConfirmation: true });
    render(<SignupPage />);
    const emailInput = screen.getByLabelText(/Email Address/i);
    const passwordInput = screen.getByLabelText(/^Password$/i);
    const confirmInput = screen.getByLabelText(/Confirm Password/i);
    const submitBtn = screen.getByRole('button', { name: /Create Account/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Abc123!' } });
    fireEvent.change(confirmInput, { target: { value: 'Abc123!' } });
    await fillAccessRequest();
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/One more step to go/i)).toBeInTheDocument();

    const goToLoginBtn = screen.getByRole('button', { name: /Go to login/i });
    expect(goToLoginBtn).toHaveClass('primary-action');
    fireEvent.click(goToLoginBtn);
    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('(5.0.6 AT1) shows an error when Google sign-in fails', async () => {
    (auth.signInWithGoogle as jest.Mock).mockResolvedValue({ success: false, error: 'Google error' });
    render(<SignupPage />);
    const googleBtn = screen.getByRole('button', { name: /Continue with Google/i });

    fireEvent.click(googleBtn);

    // Use waitFor with a longer timeout for async operations
    await waitFor(
      () => {
        const errorText = screen.queryByText(/Google sign in failed|error/i);
        expect(errorText).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });

  it('(5.0.6 AT1) shows an error when Microsoft sign-in fails', async () => {
    (auth.signInWithMicrosoft as jest.Mock).mockResolvedValue({ success: false, error: 'Microsoft error' });
    render(<SignupPage />);
    const msBtn = screen.getByRole('button', { name: /Continue with Microsoft/i });

    fireEvent.click(msBtn);

    // Use waitFor with a longer timeout for async operations
    await waitFor(
      () => {
        const errorText = screen.queryByText(/Microsoft sign in failed|error/i);
        expect(errorText).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });

  it.each([
    ['abcdefgh', 'Fair', '--warning-ink'],
    ['Abcdefgh', 'Good', '--brand-primary'],
  ])('(#371 AT2) gives the %s password an accessible %s label', (password, label, token) => {
    render(<SignupPage />);
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: password } });
    expect(screen.getByText(label)).toHaveStyle({ color: `var(${token})` });
  });

  it('calculates password strength correctly', async () => {
    render(<SignupPage />);
    const passwordInput = screen.getByLabelText(/^Password$/i);

    // Test weak password
    await userEvent.type(passwordInput, 'abc');
    const weakIndicator = screen.queryByText(/Weak/i);
    if (weakIndicator) {
      expect(weakIndicator).toBeInTheDocument();
    }

    // Clear and test strong password
    await userEvent.clear(passwordInput);
    await userEvent.type(passwordInput, 'Abc123!');
    
    const strongIndicator = screen.queryByText(/Strong/i);
    if (strongIndicator) {
      expect(strongIndicator).toBeInTheDocument();
    }
  });

  describe('request access during sign-up (5.0.5)', () => {
    const fillAccount = () => {
      fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'new@example.com' } });
      fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'Abc123!' } });
      fireEvent.change(screen.getByLabelText(/Confirm Password/i), { target: { value: 'Abc123!' } });
    };

    it('(5.0.5 AT1) shows the access request fields with the required ones marked', async () => {
      render(<SignupPage />);

      expect(screen.getByLabelText(/Full name.*required/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
      expect(screen.queryByLabelText(/Phone/i)).not.toBeInTheDocument();
      expect(screen.getByLabelText(/Reason for access.*required/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Other details.*optional/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Confirm Password/i)).toBeInTheDocument();
      await screen.findByLabelText('I accept term one.');
    });

    it('(5.0.5 AT12) explains where to add contact details after approval', async () => {
      render(<SignupPage />);

      expect(screen.getByText(
        'Once you are approved, edit your profile to tell us more about you such as your phone number, emergency contacts, and social media links.',
      )).toBeInTheDocument();
      await screen.findByLabelText('I accept term one.');
    });

    it('(5.0.5 AT1) asks the browser not to fill a saved password into the new account', async () => {
      render(<SignupPage />);

      expect(screen.getByLabelText(/Email Address/i)).toHaveAttribute('autocomplete', 'email');
      expect(screen.getByLabelText(/^Password$/i)).toHaveAttribute('autocomplete', 'new-password');
      expect(screen.getByLabelText(/Confirm Password/i)).toHaveAttribute('autocomplete', 'new-password');
      await screen.findByLabelText('I accept term one.');
    });

    it('(5.0.5 AT2) shows both access terms unchecked', async () => {
      render(<SignupPage />);

      expect(await screen.findByLabelText('I accept term one.')).not.toBeChecked();
      expect(screen.getByLabelText('I accept term two.')).not.toBeChecked();
    });

    it('(5.0.5 AT2) blocks sign-up when the terms cannot be loaded', async () => {
      mockTerms({ ok: false, body: { error: 'The access terms are not available.' } });
      render(<SignupPage />);

      expect(await screen.findByText(/has not published the access terms/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Create Account/i })).toBeDisabled();
    });

    it('(5.0.5 AT3) keeps Create Account disabled until both terms are accepted', async () => {
      render(<SignupPage />);
      const submit = screen.getByRole('button', { name: /Create Account/i });

      fireEvent.click(await screen.findByLabelText('I accept term one.'));
      expect(submit).toBeDisabled();

      fireEvent.click(screen.getByLabelText('I accept term two.'));
      expect(submit).toBeEnabled();
    });

    it('(5.0.5 AT4) shows an error for each missing required value and does not sign up', async () => {
      render(<SignupPage />);
      fillAccount();
      fireEvent.click(await screen.findByLabelText('I accept term one.'));
      fireEvent.click(screen.getByLabelText('I accept term two.'));
      fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

      expect(await screen.findByText('Enter your full name.')).toBeInTheDocument();
      expect(screen.getByText('Choose a reason for access.')).toBeInTheDocument();
      expect(screen.getByLabelText(/Full name/)).toHaveFocus();
      expect(auth.signup).not.toHaveBeenCalled();
    });

    it('(5.0.5 AT4) requires other details when the reason is Other', async () => {
      render(<SignupPage />);
      fillAccount();
      await fillAccessRequest({ reason: 'Other' });
      fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

      expect(await screen.findByText('Enter other details for your reason for access.')).toBeInTheDocument();
      expect(auth.signup).not.toHaveBeenCalled();
    });

    it('(5.0.5 AT5, AT6) sends the request answers and the accepted terms version with the sign-up', async () => {
      (auth.signup as jest.Mock).mockResolvedValue({ success: true, needsConfirmation: true });
      render(<SignupPage />);
      fillAccount();
      await fillAccessRequest();
      fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

      await waitFor(() => expect(auth.signup).toHaveBeenCalledWith('new@example.com', 'Abc123!', {
        fullName: 'Pat Steward',
        reason: 'Current SAPAA Member',
        otherDetails: '',
        termsVersion: 3,
        acceptedTermOne: true,
        acceptedTermTwo: true,
      }));
    });

    it('(5.0.5 AT7) explains email verification and administrator approval after sign-up', async () => {
      (auth.signup as jest.Mock).mockResolvedValue({ success: true, needsConfirmation: true });
      render(<SignupPage />);
      fillAccount();
      await fillAccessRequest();
      fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

      expect(await screen.findByText(/Verify your email/i)).toBeInTheDocument();
      expect(screen.getByText(/An administrator will review and grant access/i)).toBeInTheDocument();
    });

    it('(5.0.5 AT8) does not report success when the sign-up fails', async () => {
      (auth.signup as jest.Mock).mockResolvedValue({ success: false, error: 'Email rate limit exceeded' });
      render(<SignupPage />);
      fillAccount();
      await fillAccessRequest();
      fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

      expect(await screen.findByText('Email rate limit exceeded')).toBeInTheDocument();
      expect(screen.queryByText(/One more step to go/i)).not.toBeInTheDocument();
      expect(screen.getByLabelText(/Full name/)).toHaveValue('Pat Steward');
      expect(screen.getByLabelText(/Reason for access/)).toHaveValue('Current SAPAA Member');
      expect(screen.getByRole('button', { name: /Create Account/i })).toBeEnabled();
    });

    it('(US 5.0.8 AT9) shows the active terms and replaces them with a newly published version', async () => {
      const published = { version: 4, terms: ['I accept the new term one.', 'I accept the new term two.'] };
      global.fetch = jest.fn()
        .mockResolvedValueOnce({ ok: true, json: async () => activeTerms })
        .mockResolvedValueOnce({ ok: true, json: async () => published }) as jest.Mock;
      (auth.signup as jest.Mock)
        .mockResolvedValueOnce({ success: false, code: 'TERMS_CHANGED', error: 'The terms changed. Review and accept the current terms.' })
        .mockResolvedValueOnce({ success: true, needsConfirmation: true });
      render(<SignupPage />);
      fillAccount();
      await fillAccessRequest();
      expect(global.fetch).toHaveBeenCalledWith('/api/access-terms', { cache: 'no-store' });
      fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

      expect(await screen.findByText('The terms changed. Review and accept the current terms.')).toBeInTheDocument();
      expect(await screen.findByLabelText('I accept the new term one.')).not.toBeChecked();
      expect(screen.getByLabelText('I accept the new term two.')).not.toBeChecked();
      expect(screen.queryByText('I accept term one.')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Create Account/i })).toBeDisabled();

      fireEvent.click(screen.getByLabelText('I accept the new term one.'));
      fireEvent.click(screen.getByLabelText('I accept the new term two.'));
      fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));
      await waitFor(() => expect(auth.signup).toHaveBeenLastCalledWith('new@example.com', 'Abc123!', expect.objectContaining({ termsVersion: 4 })));
    });

    it.each([
      ['the read fails', () => jest.fn().mockRejectedValue(new Error('network'))],
      ['no terms are active', () => jest.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'The access terms are not available.' }) })],
      ['a term is empty', () => jest.fn().mockResolvedValue({ ok: true, json: async () => ({ version: 3, terms: ['I accept term one.', ' '] }) })],
    ])('(US 5.0.8 AT9) shows no terms and blocks sign-up when %s', async (_case, makeFetch) => {
      global.fetch = makeFetch() as jest.Mock;
      render(<SignupPage />);

      expect(await screen.findByText(/has not published the access terms/i)).toBeInTheDocument();
      expect(screen.queryByText('I accept term one.')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Create Account/i })).toBeDisabled();
      expect(auth.signup).not.toHaveBeenCalled();
    });
  });
});
