import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WorkOrdersPage from '@/app/v2/work-orders/page';
import { api } from '@/lib/api/v1/client';
import type { ClockedWorkOrder, WorkOrderClockEntry, WorkParty } from '@/lib/api/v1/types';
import { invalidate, prefetch } from '@/app/v2/_lib/useApi';

let mockParams = new URLSearchParams();
jest.mock('next/navigation', () => ({ usePathname: () => '/v2/work-orders', useSearchParams: () => mockParams }));
const mockInvalidate = jest.fn();
jest.mock('@/app/v2/_lib/useApi', () => {
  const actual = jest.requireActual('@/app/v2/_lib/useApi');
  return {
    ...actual,
    invalidate: (prefix: string) => {
      mockInvalidate(prefix);
      actual.invalidate(prefix);
    },
  };
});
jest.mock('@/lib/api/v1/client', () => ({
  freshReads: jest.fn(),
  ApiError: class ApiError extends Error {
    constructor(public status: number, message: string) {
      super(message);
    }
  },
  api: {
    openWorkOrders: jest.fn(),
    clockIn: jest.fn(),
    clockOut: jest.fn(),
    volunteerWorkParties: jest.fn(),
    uploadConditionPhoto: jest.fn(),
    reportWorkOrderDone: jest.fn(),
  },
}));

const order = (over: Partial<ClockedWorkOrder> = {}): ClockedWorkOrder => ({
  id: 5,
  siteSlug: 'Riverlot 56',
  siteName: 'Riverlot 56',
  kind: 'repair',
  title: 'Replace the gate sign',
  locationNote: 'North gate',
  targetDate: '2026-11-20',
  runningEntry: null,
  totalMinutes: 0,
  audience: 'everyone',
  tasks: [],
  assignments: [],
  myAssignment: null,
  ...over,
});

const entry = (over: Partial<WorkOrderClockEntry> = {}): WorkOrderClockEntry => ({
  id: 31,
  workOrderId: 5,
  clockedInAt: '2026-11-06T17:15:00.000Z',
  clockedOutAt: null,
  minutes: null,
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('work-orders');
  invalidate('work-parties:');
  mockInvalidate.mockClear();
  mockParams = new URLSearchParams();
  (api.openWorkOrders as jest.Mock).mockReset().mockResolvedValue([order()]);
  (api.clockIn as jest.Mock).mockReset();
  (api.clockOut as jest.Mock).mockReset();
  (api.volunteerWorkParties as jest.Mock).mockReset().mockResolvedValue([]);
});

it('(11.0.1 AT2) shows open spots and certificate names on the right work order, within the site filter', async () => {
  const party: WorkParty = {
    id: 23, workOrderId: 5, startsAt: '2026-11-28T15:00:00Z', endsAt: '2026-11-28T18:00:00Z',
    meetingPoint: 'West trailhead', hazardBriefing: 'Watch for loose branches.',
    roles: [
      { role: 'leader', openSpots: 1, certificates: [] },
      { role: 'first_aider', openSpots: 1, certificates: [{ id: 1, name: 'Standard First Aid' }] },
      { role: 'chainsaw_operator', openSpots: 2, certificates: [{ id: 2, name: 'Chainsaw Level 3' }] },
      { role: 'general_labourer', openSpots: 4, certificates: [] },
    ],
  };
  mockParams = new URLSearchParams({ site: 'Riverlot 56' });
  (api.openWorkOrders as jest.Mock).mockResolvedValue([order(), order({ id: 7, siteSlug: 'Other site', title: 'Other order' })]);
  (api.volunteerWorkParties as jest.Mock).mockResolvedValue([party, { ...party, id: 24, workOrderId: 7, meetingPoint: 'Other trailhead' }]);
  render(<WorkOrdersPage />);
  const region = await screen.findByRole('region', { name: 'Work parties for work order 5' });
  fireEvent.click(within(region).getByText('· 8 open'));
  expect(within(region).getByText('West trailhead')).toBeVisible();
  expect(within(region).getByText('Watch for loose branches.')).toBeVisible();
  expect(within(region).getByText('Start and end (Edmonton time)')).toBeVisible();
  expect(within(region).getAllByText(/9:00 a\.m\./i)).toHaveLength(2);
  expect(within(region).getByText(/12:00 p\.m\./i)).toBeVisible();
  expect(within(region).getByText('Standard First Aid')).toBeVisible();
  expect(within(region).getByText('Chainsaw Level 3')).toBeVisible();
  expect(within(region).getByText('4 open')).toBeVisible();
  expect(screen.queryByText('Other trailhead')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Clock in' })).toBeEnabled();
});

it('(11.0.1 AT2) shows a retry for a failed party read and still lets the volunteer clock in', async () => {
  (api.volunteerWorkParties as jest.Mock).mockRejectedValue(new Error('No network'));
  render(<WorkOrdersPage />);
  expect(await screen.findByText('Work parties did not load')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Clock in' })).toBeEnabled();
});

it('(US 11.0.4 AT1, #679) exposes keyboard focus on the required after-photo picker', async () => {
  const myAssignment = {
    id: 41,
    personId: 9,
    memberNo: 'M-1',
    displayName: 'Pat Steward',
    assignedBy: null,
    status: 'assigned' as const,
    completedConditionIds: [],
    reportNote: '',
    photoUrl: null,
    reportedAt: null,
    confirmedAt: null,
  };
  (api.openWorkOrders as jest.Mock).mockResolvedValue([
    order({ myAssignment, assignments: [{ personId: 9, displayName: 'Pat Steward' }] }),
  ]);

  render(<WorkOrdersPage />);
  const user = userEvent.setup();
  fireEvent.click(await screen.findByRole('button', { name: 'Report done' }));
  const dialog = await screen.findByRole('dialog');
  const photo = within(dialog).getByLabelText('Choose a photo');
  within(dialog).getByRole('textbox', { name: 'Note' }).focus();
  await user.tab();
  expect(photo).toHaveFocus();
  expect(photo.closest('label')).toHaveClass('focus-control');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Report done' }));

  expect(await within(dialog).findByText('Add an after photo before you report the work done.')).toBeVisible();
  expect(api.reportWorkOrderDone).not.toHaveBeenCalled();
});

it('(US 11.0.4) hides clock-in after the person reports the work done', async () => {
  const myAssignment = {
    id: 41,
    personId: 9,
    memberNo: 'M-1',
    displayName: 'Pat Steward',
    assignedBy: null,
    status: 'reported_done' as const,
    completedConditionIds: [],
    reportNote: 'Gate fixed.',
    photoUrl: null,
    reportedAt: '2026-11-06T18:00:00.000Z',
    confirmedAt: null,
  };
  (api.openWorkOrders as jest.Mock).mockResolvedValue([
    order({ myAssignment, assignments: [{ personId: myAssignment.personId, displayName: myAssignment.displayName }] }),
  ]);

  render(<WorkOrdersPage />);

  expect(await screen.findByText(/You reported this done/)).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Clock in' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Report done' })).not.toBeInTheDocument();
});

afterEach(() => {
  jest.useRealTimers();
});

it('(US 11.0.3 AT1) clocks in and shows the running clock, then clocks out and shows the saved 90 minutes', async () => {
  (api.openWorkOrders as jest.Mock)
    .mockResolvedValueOnce([order()])
    .mockResolvedValueOnce([order({ runningEntry: entry() })])
    .mockResolvedValue([order({ totalMinutes: 90 })]);
  (api.clockIn as jest.Mock).mockResolvedValue(entry());
  (api.clockOut as jest.Mock).mockResolvedValue(
    entry({ clockedOutAt: '2026-11-06T18:45:00.000Z', minutes: 90 }),
  );
  render(<WorkOrdersPage />);

  fireEvent.click(await screen.findByRole('button', { name: 'Clock in' }));

  expect(await screen.findByText(/Clocked in since/)).toBeInTheDocument();
  expect(api.clockIn).toHaveBeenCalledWith(5);
  expect(screen.getByRole('button', { name: 'Clock out' })).toBeInTheDocument();
  expect(mockInvalidate).toHaveBeenCalledWith('work-orders');
  await waitFor(() => expect(api.openWorkOrders).toHaveBeenCalledTimes(2));

  fireEvent.click(screen.getByRole('button', { name: 'Clock out' }));

  expect(await screen.findByText('Your time was saved: 90 minutes.')).toBeInTheDocument();
  await waitFor(() => expect(api.openWorkOrders).toHaveBeenCalledTimes(3));
  expect(api.clockOut).toHaveBeenCalledWith(5);
  expect(screen.getByText(/Your time on this order:/)).toHaveTextContent('1 h 30 min');
  expect(screen.getByRole('button', { name: 'Clock in' })).toBeInTheDocument();
  expect(screen.queryByText(/Clocked in since/)).not.toBeInTheDocument();
});

it('(US 11.0.3 AT1) shows an empty state when there is no open work order', async () => {
  (api.openWorkOrders as jest.Mock).mockResolvedValue([]);
  render(<WorkOrdersPage />);
  expect(await screen.findByText('No open work orders')).toBeInTheDocument();
});

it('(US 11.0.3 AT1) filters the open orders to the site in the link', async () => {
  mockParams = new URLSearchParams('site=Bunchberry Meadows');
  render(<WorkOrdersPage />);
  expect(await screen.findByText('No open work orders at this site')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Show all work orders' })).toHaveAttribute('href', '/v2/work-orders');
});

it('(US 11.0.3 AT3) shows the running clock and no Clock in button when the caller is already clocked in', async () => {
  (api.openWorkOrders as jest.Mock).mockResolvedValue([order({ runningEntry: entry() })]);
  render(<WorkOrdersPage />);

  expect(await screen.findByText(/Clocked in since/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Clock out' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clock in' })).not.toBeInTheDocument();
});

it('(US 11.0.3 AT3) shows the running entry that a second clock-in returns, not a second clock', async () => {
  (api.openWorkOrders as jest.Mock)
    .mockResolvedValueOnce([order()])
    .mockResolvedValue([order({ runningEntry: entry() })]);
  (api.clockIn as jest.Mock).mockResolvedValue(entry());
  render(<WorkOrdersPage />);

  fireEvent.click(await screen.findByRole('button', { name: 'Clock in' }));

  expect(await screen.findByText(/Clocked in since/)).toBeInTheDocument();
  expect(api.clockIn).toHaveBeenCalledTimes(1);
  expect(screen.getAllByRole('button', { name: /Clock (in|out)/ })).toHaveLength(1);
});

it('(US 11.0.3 AT3) shows a running entry from fresh data after the cached entry expires', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2026-11-06T18:45:00.000Z'));
  let finishRead: (orders: ClockedWorkOrder[]) => void = () => {};
  const freshRead = new Promise<ClockedWorkOrder[]>((resolve) => { finishRead = resolve; });
  (api.openWorkOrders as jest.Mock)
    .mockResolvedValueOnce([order()])
    .mockReturnValueOnce(freshRead);
  await act(async () => { prefetch('work-orders:open', api.openWorkOrders); });
  jest.advanceTimersByTime(31_000);

  render(<WorkOrdersPage />);
  screen.getByRole('button', { name: 'Clock in' }).focus();
  await act(async () => { finishRead([order({ title: 'Fresh work order', runningEntry: entry() })]); });

  expect(screen.getByText('Fresh work order')).toBeInTheDocument();
  expect(api.openWorkOrders).toHaveBeenCalledTimes(2);
  expect(screen.getByRole('button', { name: 'Clock out' })).toHaveFocus();
  expect(screen.getByText(/Clocked in since/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clock in' })).not.toBeInTheDocument();
});

it('(US 11.0.3 AT1) replaces a cached running clock with the fresh saved total', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2026-11-06T18:45:00.000Z'));
  (api.openWorkOrders as jest.Mock)
    .mockResolvedValueOnce([order({ runningEntry: entry() })])
    .mockResolvedValue([order({ title: 'Fresh work order', totalMinutes: 90 })]);
  await act(async () => { prefetch('work-orders:open', api.openWorkOrders); });
  jest.advanceTimersByTime(31_000);

  await act(async () => { render(<WorkOrdersPage />); });

  expect(screen.getByText('Fresh work order')).toBeInTheDocument();
  expect(api.openWorkOrders).toHaveBeenCalledTimes(2);
  expect(screen.getByRole('button', { name: 'Clock in' })).toBeInTheDocument();
  expect(screen.getByText(/Your time on this order:/)).toHaveTextContent('1 h 30 min');
  expect(screen.queryByText(/Clocked in since/)).not.toBeInTheDocument();
});

it('(US 11.0.3 AT4) says "The time was not saved." and keeps the running clock when clock-out fails', async () => {
  (api.openWorkOrders as jest.Mock).mockResolvedValue([order({ runningEntry: entry(), totalMinutes: 30 })]);
  (api.clockOut as jest.Mock).mockRejectedValue(new Error('The server is busy.'));
  render(<WorkOrdersPage />);

  fireEvent.click(await screen.findByRole('button', { name: 'Clock out' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('The time was not saved.');
  expect(screen.getByText(/Clocked in since/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Clock out' })).toBeInTheDocument();
  expect(mockInvalidate).not.toHaveBeenCalled();
});

it('(US 11.0.3) shows the clock-in error and starts nothing when the server refuses', async () => {
  (api.clockIn as jest.Mock).mockRejectedValue(new Error('The work order is not open.'));
  render(<WorkOrdersPage />);

  fireEvent.click(await screen.findByRole('button', { name: 'Clock in' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('The clock did not start. The work order is not open.');
  expect(screen.getByRole('button', { name: 'Clock in' })).toBeInTheDocument();
  expect(mockInvalidate).not.toHaveBeenCalled();
});

it('(US 11.0.3) shows the site, order number and target date', async () => {
  render(<WorkOrdersPage />);
  await waitFor(() => expect(screen.getByText(/Riverlot 56/)).toBeInTheDocument());
  expect(screen.getByText(/#5/)).toBeInTheDocument();
  expect(screen.getByText(/Target Nov 20, 2026/)).toBeInTheDocument();
});
