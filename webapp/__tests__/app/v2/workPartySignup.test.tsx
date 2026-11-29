import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import WorkPartyDetails from '@/app/v2/_components/flows/WorkPartyDetails';
import { api } from '@/lib/api/v1/client';
import type { WorkParty } from '@/lib/api/v1/types';

jest.mock('@/lib/api/v1/client', () => ({ api: { signUpForWorkPartyRole: jest.fn() } }));

const party: WorkParty = {
  id: 23, workOrderId: 5, startsAt: '2026-11-28T15:00:00Z', endsAt: '2026-11-28T18:00:00Z',
  meetingPoint: 'West trailhead', hazardBriefing: 'Watch for loose branches.',
  roles: [
    { role: 'first_aider', openSpots: 1, signedUp: true, certificates: [{ id: 1, name: 'Standard First Aid' }] },
    { role: 'chainsaw_operator', openSpots: 2, signedUp: false, certificates: [{ id: 2, name: 'Chainsaw Level 3' }] },
    { role: 'general_labourer', openSpots: 0, signedUp: false, certificates: [] },
  ],
};
const signUp = api.signUpForWorkPartyRole as jest.Mock;
const chainsawButton = () => screen.getByRole('button', { name: 'Sign up as Chainsaw Operator' });

beforeEach(() => signUp.mockReset());

it('(US 11.0.2 AT1 success) signs up from the role button and confirms it', async () => {
  signUp.mockResolvedValue({ partyId: 23, role: 'chainsaw_operator', signedUp: true });
  render(<WorkPartyDetails party={party} open canSignUp />);
  fireEvent.click(chainsawButton());
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('You signed up as Chainsaw Operator.'));
  // The button is replaced after the refetch, so focus moves to the confirmation.
  expect(screen.getByRole('status')).toHaveFocus();
  expect(signUp).toHaveBeenCalledWith(23, 'chainsaw_operator');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('(US 11.0.2 AT2 failure, #679) shows the missing certificate with readable text on the sunken panel', async () => {
  signUp.mockRejectedValue(new Error('You need an approved certificate that is valid on the work party date: Chainsaw Level 3.'));
  render(<WorkPartyDetails party={party} open canSignUp />);
  fireEvent.click(chainsawButton());
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(
    'You were not signed up as Chainsaw Operator. You need an approved certificate that is valid on the work party date: Chainsaw Level 3.',
  );
  expect(alert.closest('details')).toHaveClass('bg-[var(--bg-sunken)]');
  expect(alert).toHaveClass('text-[var(--ink)]');
});

it('(US 11.0.2 AT3 success) shows a held role instead of its button', () => {
  render(<WorkPartyDetails party={party} open canSignUp />);
  expect(screen.getByText('You hold this role')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Sign up as First Aider' })).not.toBeInTheDocument();
});

it('(US 11.0.2 AT4 failure) disables a full role and shows the refusal when the list was out of date', async () => {
  signUp.mockRejectedValue(new Error('This role is full.'));
  render(<WorkPartyDetails party={party} open canSignUp />);
  expect(screen.getByRole('button', { name: 'Sign up as General Labourer' })).toBeDisabled();
  fireEvent.click(chainsawButton());
  expect(await screen.findByRole('alert')).toHaveTextContent('This role is full.');
});

it('(US 11.0.2) shows no sign-up button in the admin view', () => {
  render(<WorkPartyDetails party={party} open />);
  expect(screen.queryByRole('button', { name: /^Sign up/ })).not.toBeInTheDocument();
});
