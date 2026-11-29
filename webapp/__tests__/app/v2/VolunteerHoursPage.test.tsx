import { fireEvent, render, screen, within } from '@testing-library/react';
import VolunteerHoursPage from '@/app/v2/org/volunteer-hours/page';
import { ApiError, api } from '@/lib/api/v1/client';
import type { VolunteerHoursReport } from '@/lib/api/v1/types';

jest.mock('@/lib/api/v1/client', () => ({
  ...jest.requireActual('@/lib/api/v1/client'),
  api: { volunteerHours: jest.fn() },
  freshReads: jest.fn(),
}));

const runningVolunteer = { userId: 'u3', personName: 'Sam Chen', workOrderId: 6, workOrderTitle: 'Clear trail', siteName: 'Riverside' };
const report: VolunteerHoursReport = {
  startDate: '2026-11-01',
  endDate: '2026-11-07',
  totalMinutes: 120,
  completed: [
    { userId: 'u1', personName: 'Jamie Rivera', workOrderId: 5, workOrderTitle: 'Replace gate sign', siteName: 'Riverlot 56', minutes: 90 },
    { userId: 'u2', personName: 'Alex Kim', workOrderId: 6, workOrderTitle: 'Clear trail', siteName: 'Riverside', minutes: 30 },
  ],
  running: [{ ...runningVolunteer, clockedInAt: '2026-11-06T16:00:00.000Z', elapsedMinutes: 15 }],
};

beforeEach(() => {
  jest.mocked(api.volunteerHours).mockReset().mockResolvedValue(report);
});

function setRange(start: string, end: string) {
  fireEvent.change(screen.getByLabelText('Start date'), { target: { value: start } });
  fireEvent.change(screen.getByLabelText('End date'), { target: { value: end } });
}

const runReport = () => fireEvent.click(screen.getByRole('button', { name: 'Run report' }));

it('(#690 AT3) labels the back link Organization on Volunteer hours', () => {
  render(<VolunteerHoursPage />);
  expect(screen.getByRole('link', { name: 'Organization' })).toHaveAttribute('href', '/v2/org');
});

it('(13.0.1 AT1, AT2) shows two hours with separate person, order, and running rows', async () => {
  render(<VolunteerHoursPage />);
  setRange(report.startDate, report.endDate);
  expect(api.volunteerHours).not.toHaveBeenCalled();
  runReport();

  const completed = await screen.findByRole('region', { name: 'Completed time: 2 hours' });
  const [first, second] = within(completed).getAllByRole('listitem');
  expect(first).toHaveTextContent(/Jamie Rivera.*Replace gate sign.*Riverlot 56.*1 hour 30 minutes/);
  expect(second).toHaveTextContent(/Alex Kim.*Clear trail.*30 minutes/);
  expect(completed).not.toHaveTextContent('Sam Chen');
  expect(screen.getByRole('region', { name: 'Still clocked in' })).toHaveTextContent(/Sam Chen.*15 minutes elapsed/);
  expect(api.volunteerHours).toHaveBeenCalledWith(report.startDate, report.endDate);
});

it('(13.0.1 AT3) blocks a reversed or incomplete range and accepts a corrected range', async () => {
  render(<VolunteerHoursPage />);
  setRange('2026-11-07', '2026-11-01');

  expect(screen.getByRole('alert')).toHaveTextContent('The end date cannot be before the start date.');
  expect(screen.getByRole('button', { name: 'Run report' })).toBeDisabled();
  fireEvent.submit(screen.getByRole('form', { name: 'Hours report date range' }));
  expect(api.volunteerHours).not.toHaveBeenCalled();
  setRange('', '2026-11-07');
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a start date and an end date.');
  expect(screen.getByRole('button', { name: 'Run report' })).toBeDisabled();
  setRange(report.startDate, report.endDate);
  runReport();
  expect(await screen.findByText('Completed time: 2 hours')).toBeInTheDocument();
  expect(api.volunteerHours).toHaveBeenCalledTimes(1);
});

it('(13.0.1 AT1, AT2) explains when no completed or running time exists', async () => {
  jest.mocked(api.volunteerHours).mockResolvedValue({ ...report, totalMinutes: 0, completed: [], running: [] });
  render(<VolunteerHoursPage />);
  setRange(report.startDate, report.endDate);
  runReport();

  expect(await screen.findByText('No completed volunteer time in this range.')).toBeInTheDocument();
  expect(screen.getByText('No volunteer is clocked in for this range.')).toBeInTheDocument();
});

it('(13.0.1 AT2) refreshes the same range after a volunteer clocks out', async () => {
  jest.mocked(api.volunteerHours).mockResolvedValueOnce(report).mockResolvedValueOnce({
    ...report,
    totalMinutes: 150,
    completed: [...report.completed, { ...runningVolunteer, minutes: 30 }],
    running: [],
  });
  render(<VolunteerHoursPage />);
  setRange(report.startDate, report.endDate);
  runReport();
  expect(await screen.findByText('Completed time: 2 hours')).toBeInTheDocument();
  runReport();
  expect(await screen.findByText('Completed time: 2 hours 30 minutes')).toBeInTheDocument();
  expect(screen.getByText('No volunteer is clocked in for this range.')).toBeInTheDocument();
  expect(api.volunteerHours).toHaveBeenCalledTimes(2);
});

it.each([
  [403, 'Only an organization admin can do this.'],
  [500, 'Something went wrong.'],
] as const)('(13.0.1 AT2 failure) shows a %i and hides stale results until retry succeeds', async (status, message) => {
  jest.mocked(api.volunteerHours).mockResolvedValueOnce(report)
    .mockRejectedValueOnce(new ApiError(status, message))
    .mockResolvedValueOnce(report);
  render(<VolunteerHoursPage />);
  setRange(report.startDate, report.endDate);
  runReport();
  expect(await screen.findByRole('region', { name: 'Still clocked in' })).toBeInTheDocument();

  runReport();
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('Volunteer hours did not load');
  expect(alert).toHaveTextContent(message);
  expect(screen.queryByRole('region', { name: 'Still clocked in' })).not.toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Completed time: 2 hours' })).not.toBeInTheDocument();

  fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('region', { name: 'Still clocked in' })).toHaveTextContent('Sam Chen');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
