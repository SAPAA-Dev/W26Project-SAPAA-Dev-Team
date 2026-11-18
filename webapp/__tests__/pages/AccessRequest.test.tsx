import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AccessRequestClient from '@/app/access-request/AccessRequestClient';

const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn(), refresh: mockRefresh })),
}));

jest.mock('@/hooks/useSignOut', () => ({
  useSignOut: jest.fn(() => ({ signOut: jest.fn(async () => true), error: null })),
}));

const terms = {
  version: 1,
  termOne: 'I accept the Terms and Conditions.',
  termTwo: 'I accept the privacy statement.',
};

const baseProps: React.ComponentProps<typeof AccessRequestClient> = {
  userId: '11111111-1111-1111-1111-111111111111',
  email: 'applicant@example.com',
  initialFullName: 'Jamie Rivera',
  providerLabel: 'Google',
  terms,
  existingRequest: null,
};

function renderPage(overrides: Partial<React.ComponentProps<typeof AccessRequestClient>> = {}) {
  return render(<AccessRequestClient {...baseProps} {...overrides} />);
}

describe('Access-request page (US 5.0.6)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    global.fetch = jest.fn();
    mockRefresh.mockClear();
  });

  it('(5.0.6 AT2) shows the access-request form when there is no request', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Request access' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send access request/ })).toBeInTheDocument();
    expect(screen.queryByText('Your request is waiting for review')).not.toBeInTheDocument();
  });

  it('(5.0.9 AT7 failure) shows both terms to an unapproved applicant opening the request form', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Request access' })).toBeVisible();
    expect(screen.getByRole('checkbox', { name: terms.termOne })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: terms.termTwo })).not.toBeChecked();
  });

  it('(5.0.6 AT3) uses the provider name and email', () => {
    renderPage();

    expect(screen.getByText(/Signed in with Google/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email$/)).toHaveValue('applicant@example.com');
    expect(screen.getByLabelText(/Full name/)).toHaveValue('Jamie Rivera');
  });

  it('(5.0.6 AT3) still shows the email when the provider name is unknown', () => {
    renderPage({ providerLabel: null, initialFullName: '' });

    expect(screen.queryByText(/Signed in with/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Email$/)).toHaveValue('applicant@example.com');
  });

  it('(5.0.6 AT4) does not send a request with no reason and no terms', () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));

    expect(screen.getByText('Choose a reason for access.')).toBeInTheDocument();
    expect(screen.getByText('Accept both terms to continue.')).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT4) does not send a request when only one term is accepted', () => {
    renderPage();

    const [termOne] = screen.getAllByRole('checkbox');
    fireEvent.click(termOne);
    fireEvent.change(screen.getByLabelText(/Reason for access/), {
      target: { value: 'Current SAPAA Member' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));

    expect(screen.getByText('Accept both terms to continue.')).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT4) sends a request when the reason and both terms are present', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ request: { status: 'pending', createdAt: '2026-11-06T12:00:00.000Z' } }),
    });
    renderPage();

    fireEvent.change(screen.getByLabelText(/Reason for access/), {
      target: { value: 'Current SAPAA Member' },
    });
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));

    await screen.findByText('Your request is waiting for review');
    expect(global.fetch).toHaveBeenCalledWith('/api/access-request', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Jamie Rivera',
        reason: 'Current SAPAA Member',
        otherDetails: '',
        acceptedTermOne: true,
        acceptedTermTwo: true,
        termsVersion: 1,
      }),
    }));
  });

  it('(5.0.5 AT11) shows the client confidentiality terms and sends the accepted version', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ request: { status: 'pending', createdAt: '2026-11-17T12:00:00.000Z' } }),
    });
    const clientTerms = {
      version: 2,
      termOne:
        "By accessing SIR-SAPAA, I acknowledge and agree that I may have access to confidential, private, or protected information within the SIR-SAPAA application. I will not disclose, share, or distribute any information obtained through SIR-SAPAA without prior written authorization from the Stewards of Alberta's Protected Areas Association (SAPAA).",
      termTwo:
        "I will use information contained within SIR-SAPAA only for purposes consistent with SAPAA's mission and objectives. I will not use information obtained through SIR-SAPAA for commercial purposes or for activities that are inconsistent with, or detrimental to, the objectives of SAPAA.",
    };
    renderPage({ terms: clientTerms });

    expect(screen.getByRole('checkbox', { name: clientTerms.termOne })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: clientTerms.termTwo })).not.toBeChecked();

    fireEvent.change(screen.getByLabelText(/Reason for access/), {
      target: { value: 'Current SAPAA Member' },
    });
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));

    await screen.findByText('Your request is waiting for review');
    expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body)).toMatchObject({
      acceptedTermOne: true,
      acceptedTermTwo: true,
      termsVersion: 2,
    });
  });

  it('(5.0.5 AT11 failure) does not send a request when only one client term is accepted', () => {
    const clientTerms = {
      version: 2,
      termOne: 'I accept the confidentiality and disclosure terms.',
      termTwo: 'I accept the purposes and commercial-use terms.',
    };
    renderPage({ terms: clientTerms });

    fireEvent.change(screen.getByLabelText(/Reason for access/), {
      target: { value: 'Current SAPAA Member' },
    });
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));

    expect(screen.getByText('Accept both terms to continue.')).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('(5.0.5 AT1) does not show or require a phone number', () => {
    renderPage();

    expect(screen.queryByLabelText(/Phone/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Other details/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Other details/).closest('div')).toHaveTextContent('(optional)');
  });

  it('(5.0.5 AT12) tells the applicant to add contact details to the profile after approval', () => {
    renderPage();

    expect(screen.getByText(
      'Once you are approved, edit your profile to tell us more about you such as your phone number, emergency contacts, and social media links.'
    )).toBeVisible();
  });

  it('(5.0.5 AT12 failure) leaves the profile guidance off the status card for an existing request', () => {
    renderPage({ existingRequest: { status: 'pending', createdAt: '2026-11-06T12:00:00.000Z' } });

    expect(screen.queryByText(/Once you are approved, edit your profile/)).not.toBeInTheDocument();
  });

  it('(5.0.6 AT7) restores the draft when the applicant comes back and ignores an old phone value', async () => {
    window.localStorage.setItem(
      `sapaa-access-request-draft:${baseProps.userId}`,
      JSON.stringify({ fullName: 'Jamie Rivera', phone: '780-555-0100', reason: 'Current SAPAA Member', otherDetails: 'Saved details' })
    );

    renderPage();

    expect(await screen.findByDisplayValue('Current SAPAA Member')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Saved details')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('780-555-0100')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Phone/)).not.toBeInTheDocument();
  });

  it('(5.0.6 AT7) preserves a legacy free-text reason under Other without restoring consent', async () => {
    window.localStorage.setItem(`sapaa-access-request-draft:${baseProps.userId}`, JSON.stringify({
      fullName: 'Jamie Rivera', phone: '', reason: 'I monitor a site in my county.', otherDetails: 'Saved details',
      acceptedTermOne: true, acceptedTermTwo: true,
    }));
    renderPage();
    expect(await screen.findByDisplayValue('Other')).toBeInTheDocument();
    expect(screen.getByLabelText(/Other details/)).toHaveValue('I monitor a site in my county.\nSaved details');
    screen.getAllByRole('checkbox').forEach((checkbox) => expect(checkbox).not.toBeChecked());
  });

  it('(5.0.6 AT9) shows the status and no form for an existing request', () => {
    renderPage({
      existingRequest: { status: 'pending', createdAt: '2026-11-06T12:00:00.000Z' },
    });

    expect(screen.getByText('Your request is waiting for review')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Send access request/ })).not.toBeInTheDocument();
  });

  it('shows a pending-review message and no form (5.0.9 AT1)', () => {
    renderPage({
      existingRequest: { status: 'pending', createdAt: '2026-11-07T01:00:00.000Z' },
    });

    expect(screen.getByText('Your request is waiting for review')).toBeInTheDocument();
    expect(screen.getByText('Request sent: November 6, 2026')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Send access request/ })).not.toBeInTheDocument();
  });

  it('(5.0.6 AT9) shows an existing rejected request unchanged', () => {
    renderPage({
      existingRequest: { status: 'rejected', createdAt: '2026-11-06T12:00:00.000Z' },
    });

    expect(screen.getByText('Your request was rejected')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Send access request/ })).not.toBeInTheDocument();
  });

  it('shows a rejected status instead of the pending message (5.0.9 AT2)', () => {
    renderPage({
      existingRequest: { status: 'rejected', createdAt: '2026-11-06T12:00:00.000Z' },
    });

    expect(screen.getByText('Your request was rejected')).toBeInTheDocument();
    expect(screen.queryByText('Your request is waiting for review')).not.toBeInTheDocument();
  });

  it('shows a new decision when the applicant checks their status (5.0.9 AT2)', () => {
    const pending = { status: 'pending', createdAt: '2026-11-06T12:00:00.000Z' } as const;
    const view = renderPage({ existingRequest: pending });
    fireEvent.click(screen.getByRole('button', { name: 'Check status' }));
    expect(mockRefresh).toHaveBeenCalledTimes(1);

    view.rerender(<AccessRequestClient {...baseProps} existingRequest={{ ...pending, status: 'rejected' }} />);
    expect(screen.getByRole('heading', { name: 'Your request was rejected' })).toBeInTheDocument();
    expect(screen.queryByText('Your request is waiting for review')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('shows the retry action and hides stale status and terms after a read error (5.0.9 AT1, AT2 failure)', () => {
    renderPage({
      existingRequest: { status: 'pending', createdAt: '2026-11-06T12:00:00.000Z' },
      statusUnavailable: true,
    });
    expect(screen.getByRole('heading', { name: 'Your request status could not load' })).toBeInTheDocument();
    expect(screen.queryByText('Your request is waiting for review')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Check status' }));
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it('shows the approved decision while application access is still being set up (5.0.9 AT3 failure)', () => {
    renderPage({ existingRequest: { status: 'approved', createdAt: '2026-11-06T12:00:00.000Z' } });
    expect(screen.getByRole('heading', { name: 'Your request was approved' })).toBeInTheDocument();
    expect(screen.getByText(/application access is still being set up/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Go to the application' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('(5.0.6 AT2) shows an unavailable message when no terms are active', () => {
    renderPage({ terms: null });

    expect(screen.getByText('Access requests are not available yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Send access request/ })).not.toBeInTheDocument();
  });

  it('keeps the values when the server refuses the request', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Unable to save your access request. Try again.' }),
    });
    renderPage();

    fireEvent.change(screen.getByLabelText(/Reason for access/), {
      target: { value: 'Current SAPAA Member' },
    });
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));

    await waitFor(() => {
      expect(screen.getByText('Unable to save your access request. Try again.')).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/Reason for access/)).toHaveValue('Current SAPAA Member');
  });

  it('(5.0.6 AT4) requires details when the applicant selects Other', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText(/Reason for access/), { target: { value: 'Other' } });
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));

    expect(screen.getByText('Enter other details for your reason for access.')).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('(5.0.8 AT4) loads new terms and clears consent after a version conflict', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({ status: 409, ok: false, json: async () => ({ code: 'TERMS_CHANGED' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ version: 2, terms: ['New term one', 'New term two'] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ request: { status: 'pending', createdAt: '2026-11-06T12:00:00Z' } }) });
    renderPage();
    fireEvent.change(screen.getByLabelText(/Reason for access/), { target: { value: 'Current SAPAA Member' } });
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));

    expect(await screen.findByText('New term one')).toBeInTheDocument();
    screen.getAllByRole('checkbox').forEach((checkbox) => expect(checkbox).not.toBeChecked());
    expect(screen.getByText('The terms changed. Review and accept the current terms.')).toBeInTheDocument();

    const newCheckboxes = screen.getAllByRole('checkbox');
    fireEvent.click(newCheckboxes[0]);
    fireEvent.click(newCheckboxes[1]);
    fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));
    await screen.findByText('Your request is waiting for review');
    const secondPost = (global.fetch as jest.Mock).mock.calls[2];
    expect(JSON.parse(secondPost[1].body)).toMatchObject({ termsVersion: 2 });
  });

  it('(5.0.8 AT9) hides old terms if the new version cannot be loaded', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({ status: 409, ok: false, json: async () => ({ code: 'TERMS_CHANGED' }) })
      .mockRejectedValueOnce(new Error('No network'));
    renderPage();
    fireEvent.change(screen.getByLabelText(/Reason for access/), { target: { value: 'Current SAPAA Member' } });
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));

    expect(await screen.findByText('Access requests are not available yet')).toBeInTheDocument();
    expect(screen.queryByText('I accept the Terms and Conditions.')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Send access request/ })).not.toBeInTheDocument();
  });

  describe('saved sign-up answers (5.0.5)', () => {
    const saved = {
      fullName: 'Pat Steward',
      reason: 'Current SAPAA Member',
      otherDetails: '',
      termsVersion: 1,
    };

    it('(5.0.5 AT5, AT6) sends the saved request with the accepted terms version after sign-in', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ request: { status: 'pending', createdAt: '2026-11-10T18:05:00.000Z' } }),
      });
      renderPage({ savedSignupRequest: saved, signupConsentVersion: 1, providerLabel: null });

      await screen.findByText('Your request is waiting for review');
      expect(global.fetch).toHaveBeenCalledTimes(1);
      expect(global.fetch).toHaveBeenCalledWith('/api/access-request', expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          fullName: 'Pat Steward',
          reason: 'Current SAPAA Member',
          otherDetails: '',
          acceptedTermOne: true,
          acceptedTermTwo: true,
          termsVersion: 1,
          useSignupConsent: true,
        }),
      }));
    });

    it('(5.0.5 AT8) keeps the saved answers in the form to retry when the request fails', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({ error: 'The request could not be confirmed. Try again.' }),
      });
      renderPage({ savedSignupRequest: saved, signupConsentVersion: 1, providerLabel: null });

      expect(await screen.findByText('The request could not be confirmed. Try again.')).toBeInTheDocument();
      expect(screen.getByLabelText(/Full name/)).toHaveValue('Pat Steward');
      expect(screen.getByLabelText(/Reason for access/)).toHaveValue('Current SAPAA Member');
      expect(screen.getByRole('button', { name: /Send access request/ })).toBeEnabled();
      expect(screen.queryByText('Your request is waiting for review')).not.toBeInTheDocument();
    });

    it('(5.0.5 AT8) restores corrected details after a failed send and reload', async () => {
      const submit = (global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: false, status: 503, json: async () => ({ error: 'Try again later.' }),
        })
        .mockResolvedValueOnce({
          ok: true, json: async () => ({ request: { status: 'pending', createdAt: '2026-11-11T18:00:00.000Z' } }),
        });
      const props = { savedSignupRequest: saved, signupConsentVersion: 1, providerLabel: null };
      const firstVisit = renderPage(props);
      await screen.findByText('Try again later.');
      fireEvent.change(screen.getByLabelText(/Other details/), { target: { value: 'Corrected details' } });
      firstVisit.unmount();

      renderPage(props);

      expect(screen.getByLabelText(/Other details/)).toHaveValue('Corrected details');
      expect(submit).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByRole('button', { name: /Send access request/ }));
      await screen.findByText('Your request is waiting for review');
      expect(JSON.parse(submit.mock.calls[1][1].body)).toMatchObject({
        otherDetails: 'Corrected details', useSignupConsent: true,
      });
      expect(window.localStorage.getItem(`sapaa-access-request-draft:${baseProps.userId}`)).toBeNull();
    });

    it('(5.0.5 AT6) prefills editable answers without treating them as consent', () => {
      renderPage({ savedSignupRequest: saved });

      expect(screen.getByLabelText(/Full name/)).toHaveValue('Pat Steward');
      expect(screen.getAllByRole('checkbox')).toHaveLength(2);
      screen.getAllByRole('checkbox').forEach((checkbox) => expect(checkbox).not.toBeChecked());
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('(5.0.5 AT6) asks for the terms again when they changed after sign-up', () => {
      renderPage({ savedSignupRequest: { ...saved, termsVersion: 2 }, providerLabel: null });

      expect(screen.getByText('The terms changed after you signed up. Review and accept the current terms.')).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: terms.termOne })).not.toBeChecked();
      expect(screen.getByRole('checkbox', { name: terms.termTwo })).not.toBeChecked();
      expect(screen.getByLabelText(/Full name/)).toHaveValue('Pat Steward');
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('(5.0.5 AT10) does not send anything for an account without saved answers', () => {
      renderPage();

      expect(global.fetch).not.toHaveBeenCalled();
    });
  });
});
