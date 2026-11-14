import { Suspense } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ScheduleWorkPartyPage from '@/app/v2/org/work-orders/[id]/schedule/page';
import { ApiError, api } from '@/lib/api/v1/client';
import { invalidate } from '@/app/v2/_lib/useApi';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/lib/api/v1/client', () => ({
  ApiError: class ApiError extends Error {
    constructor(public status: number, message: string) { super(message); }
  },
  api: { workPartyScheduleOptions: jest.fn(), scheduleWorkParty: jest.fn() },
}));

const params = Promise.resolve({ id: '42' });
const schedulePage = () => act(async () => {
  render(<Suspense fallback={null}><ScheduleWorkPartyPage params={params} /></Suspense>);
});
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Schedule work party' }));
const start = () => screen.getByLabelText(/^Start/);
const end = () => screen.getByLabelText(/^End/);
const firstAid = () => screen.getByRole('checkbox', { name: 'Standard First Aid', hidden: true });

async function fill(endTime = '2026-11-28T12:00') {
  await screen.findByText('Clear the west trail · Wagner Natural Area');
  fireEvent.change(start(), { target: { value: '2026-11-28T09:00' } });
  fireEvent.change(end(), { target: { value: endTime } });
  fireEvent.change(screen.getByLabelText(/^Meeting point/), { target: { value: 'West trailhead' } });
  fireEvent.change(screen.getByLabelText(/^Hazard briefing/), { target: { value: 'Stay outside the marked cutting area.' } });
}

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('work-party-options:');
  (api.workPartyScheduleOptions as jest.Mock).mockResolvedValue({
    title: 'Clear the west trail', siteName: 'Wagner Natural Area',
    certificates: [{ id: 10, name: 'Standard First Aid' }, { id: 12, name: 'Chainsaw Level 3' }],
  });
  (api.scheduleWorkParty as jest.Mock).mockReset().mockResolvedValue({ id: 23 });
});

it('(11.0.1 AT1, AT2, AT3) saves the form and returns to the same order', async () => {
  await schedulePage();
  await fill();
  fireEvent.click(screen.getByText('Certificates · 0 selected'));
  fireEvent.click(firstAid());
  fireEvent.change(screen.getByLabelText('Role to add'), { target: { value: 'chainsaw_operator' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add role' }));
  const spots = screen.getByLabelText(/^Spots for Chainsaw Operator/);
  await waitFor(() => expect(spots).toHaveFocus());
  fireEvent.change(spots, { target: { value: '2' } });
  save();
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/v2/org/work-orders?scheduled=23#work-order-42'));
  expect(api.scheduleWorkParty).toHaveBeenCalledWith(42, {
    startsAtLocal: '2026-11-28T09:00', endsAtLocal: '2026-11-28T12:00',
    meetingPoint: 'West trailhead', hazardBriefing: 'Stay outside the marked cutting area.',
    roles: [
      { role: 'first_aider', spots: 1, certificateTypeIds: [10] },
      { role: 'chainsaw_operator', spots: 2, certificateTypeIds: [] },
    ],
  });
});

it('(11.0.1 AT2) opens the certificate picker and focuses it when First Aid has no certificate', async () => {
  await schedulePage();
  await fill();
  save();
  expect(screen.getByText('Choose a certificate type for the First Aider.')).toBeVisible();
  await waitFor(() => expect(firstAid()).toHaveFocus());
  expect(firstAid().closest('details')).toHaveAttribute('open');
  expect(api.scheduleWorkParty).not.toHaveBeenCalled();
});

it('(11.0.1 AT3) refuses an early end and focuses the end field without clearing the form', async () => {
  await schedulePage();
  await fill('2026-11-28T08:00');
  save();
  await waitFor(() => expect(end()).toHaveFocus());
  expect(end()).toHaveAccessibleDescription('The end time must be after the start time.');
  expect(end()).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByLabelText(/^Meeting point/)).toHaveValue('West trailhead');
  expect(api.scheduleWorkParty).not.toHaveBeenCalled();
});

it('(11.0.1 AT1) keeps the form values when the server refuses a second party for the date', async () => {
  (api.scheduleWorkParty as jest.Mock).mockRejectedValue(
    new ApiError(409, 'This work order already has a work party on that Edmonton date.'),
  );
  await schedulePage();
  await fill();
  fireEvent.click(screen.getByText('Certificates · 0 selected'));
  fireEvent.click(firstAid());
  save();
  expect(await screen.findByRole('alert')).toHaveTextContent('already has a work party');
  expect(start()).toHaveValue('2026-11-28T09:00');
  expect(firstAid()).toBeChecked();
  expect(mockPush).not.toHaveBeenCalled();
});
