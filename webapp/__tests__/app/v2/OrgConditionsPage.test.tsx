import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import OrgConditionsPage from '@/app/v2/org/conditions/page';
import { api } from '@/lib/api/v1/client';
import type { SiteCondition } from '@/lib/api/v1/types';

let mockParams = new URLSearchParams();
jest.mock('next/navigation', () => ({ usePathname: () => '/v2/org/conditions', useSearchParams: () => mockParams }));
const mockInvalidate = jest.fn();
jest.mock('@/app/v2/_lib/useApi', () => ({
  invalidate: (...a: unknown[]) => mockInvalidate(...a),
  useApi: (key: string | null, fetcher: () => Promise<unknown>) => {
    const { useEffect, useState } = jest.requireActual('react');
    const [data, setData] = useState();
    useEffect(() => {
      if (key) void fetcher().then(setData);
    }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
    return { data, error: null, loading: !data, refetch: jest.fn() };
  },
}));
jest.mock('@/lib/api/v1/client', () => ({
  ApiError: class extends Error {},
  api: { sites: jest.fn(), conditions: jest.fn(), reviewCondition: jest.fn() },
}));

const condition = (over: Partial<SiteCondition> = {}): SiteCondition => ({
  id: 1,
  siteId: 7,
  siteSlug: 'Riverlot 56',
  siteName: 'Riverlot 56',
  assetId: null,
  category: 'fallen_tree',
  description: 'Across the trail',
  severity: null,
  status: 'reported',
  latitude: 53.5,
  longitude: -113.5,
  photoUrl: 'https://s/a.jpg',
  resolvedPhotoUrl: null,
  reporterName: 'Ann',
  observedAt: '2026-10-30T12:00:00Z',
  inspectionOrderId: null,
  workOrderId: null,
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = new URLSearchParams();
  jest.spyOn(window.history, 'replaceState').mockImplementation(() => {});
  (api.sites as jest.Mock).mockResolvedValue([{ id: 7, slug: 'Riverlot 56', name: 'Riverlot 56' }]);
  (api.conditions as jest.Mock).mockResolvedValue([condition()]);
});

it('(#690 AT3) labels the back link Organization on Site conditions', async () => {
  render(<OrgConditionsPage />);
  await screen.findByText('Fallen tree');
  expect(screen.getByRole('link', { name: 'Organization' })).toHaveAttribute('href', '/v2/org');
});

it('(US 10.0.3) shows the matching conditions with pin, photo and status for the filters in the URL (AT1)', async () => {
  mockParams = new URLSearchParams('site=Riverlot 56&severity=high&status=reviewed');
  (api.conditions as jest.Mock).mockResolvedValue([condition({ id: 2, severity: 'high', status: 'reviewed' })]);
  render(<OrgConditionsPage />);

  expect(await screen.findByText('Fallen tree')).toBeInTheDocument();
  expect(api.conditions).toHaveBeenCalledWith({ site: 'Riverlot 56', severity: 'high', status: 'reviewed' });
  expect(screen.getByRole('combobox', { name: 'Severity' })).toHaveValue('high');
  expect(screen.getByRole('img', { name: 'Photo of condition 2' })).toHaveAttribute('src', 'https://s/a.jpg');
  expect(screen.getByText('Status: Reviewed')).toBeInTheDocument();
  expect(screen.getByText('Severity: High')).toBeInTheDocument();
  expect(screen.getByText('53.50000, -113.50000')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Open in a map' })).toHaveAttribute('href', expect.stringContaining('mlat=53.5&mlon=-113.5'));
});

it('(US 11.0.4 AT2) links the after photo of a resolved condition', async () => {
  (api.conditions as jest.Mock).mockResolvedValue([
    condition({ id: 3, status: 'resolved', resolvedPhotoUrl: 'https://s/after' }),
  ]);
  render(<OrgConditionsPage />);

  expect(await screen.findByRole('link', { name: 'See the after photo' })).toHaveAttribute('href', 'https://s/after');
});

it('(US 10.0.3) puts a changed filter in the URL (AT1)', async () => {
  render(<OrgConditionsPage />);
  await screen.findByText('Fallen tree');
  fireEvent.change(screen.getByRole('combobox', { name: 'Status' }), { target: { value: 'resolved' } });
  expect(window.history.replaceState).toHaveBeenCalledWith(null, '', '/v2/org/conditions?status=resolved');
});

it('(US 10.0.3) sets the severity and marks a new condition reviewed (AT2)', async () => {
  (api.reviewCondition as jest.Mock).mockResolvedValue(condition({ severity: 'high', status: 'reviewed' }));
  render(<OrgConditionsPage />);
  await screen.findByText('Fallen tree');

  fireEvent.change(screen.getByRole('combobox', { name: 'Severity for condition 1' }), { target: { value: 'high' } });
  fireEvent.click(screen.getByRole('button', { name: 'Mark reviewed' }));

  await waitFor(() => expect(api.reviewCondition).toHaveBeenCalledWith(1, { severity: 'high', status: 'reviewed' }));
  expect(mockInvalidate).toHaveBeenCalledWith('org-conditions');
});

it('(US 10.0.3 AT1–2, #605 F64) shows the work order status and saves severity without changing it', async () => {
  mockParams = new URLSearchParams('status=in_work_order');
  const linked = condition({ status: 'in_work_order', workOrderId: 9 });
  (api.conditions as jest.Mock).mockResolvedValue([linked]);
  (api.reviewCondition as jest.Mock).mockResolvedValue({ ...linked, severity: 'high' });
  render(<OrgConditionsPage />);

  expect(await screen.findByText('Status: In work order')).toBeInTheDocument();
  expect(screen.getByText('Work order #9')).toBeInTheDocument();
  const statusFilter = screen.getByRole('combobox', { name: 'Status' });
  expect(statusFilter).toHaveValue('in_work_order');
  expect(screen.getAllByRole('option', { name: 'In work order' })).toEqual([
    within(statusFilter).getByRole('option', { name: 'In work order' }),
  ]);

  fireEvent.change(screen.getByRole('combobox', { name: 'Severity for condition 1' }), { target: { value: 'high' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save severity' }));

  await waitFor(() => expect(api.reviewCondition).toHaveBeenCalledWith(1, { severity: 'high' }));
});

it('(US 10.0.3) shows the refusal and keeps the card when the server refuses a move (AT3)', async () => {
  (api.reviewCondition as jest.Mock).mockRejectedValue(new Error('A resolved condition cannot move back to reported.'));
  render(<OrgConditionsPage />);
  await screen.findByText('Fallen tree');
  fireEvent.click(screen.getByRole('button', { name: 'Mark reviewed' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('A resolved condition cannot move back to reported.');
  expect(screen.getByText('Status: Reported')).toBeInTheDocument();
  expect(mockInvalidate).not.toHaveBeenCalled();
});

it('(US 10.0.3) offers no way back for a resolved condition (AT3)', async () => {
  (api.conditions as jest.Mock).mockResolvedValue([condition({ status: 'resolved', severity: 'low' })]);
  render(<OrgConditionsPage />);
  await screen.findByText('Status: Resolved');
  expect(screen.queryByRole('button', { name: 'Mark reviewed' })).not.toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: 'Severity for condition 1' })).toBeDisabled();
  expect(screen.getByRole('checkbox', { name: 'Select condition 1' })).toBeDisabled();
});

it('(US 10.0.4) sends the selected conditions of one site to the work order form (AT2)', async () => {
  (api.conditions as jest.Mock).mockResolvedValue([
    condition({ id: 1 }),
    condition({ id: 2, status: 'reviewed' }),
    condition({ id: 3, siteSlug: 'Pembina', siteName: 'Pembina' }),
    condition({ id: 4, status: 'in_work_order', workOrderId: 9 }),
  ]);
  render(<OrgConditionsPage />);
  await screen.findAllByText('Fallen tree');
  expect(screen.getByRole('button', { name: 'Create work order' })).toBeDisabled();
  expect(screen.getByRole('checkbox', { name: 'Select condition 4' })).toBeDisabled();

  fireEvent.click(screen.getByRole('checkbox', { name: 'Select condition 1' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select condition 2' }));
  const link = screen.getByRole('link', { name: 'Create work order (2)' });
  expect(link).toHaveAttribute('href', '/v2/org/work-orders?site=Riverlot%2056&conditions=1,2');
});

it('(US 10.0.5) blocks a condition of another site and says why (AT3)', async () => {
  (api.conditions as jest.Mock).mockResolvedValue([
    condition({ id: 1 }),
    condition({ id: 3, siteSlug: 'Pembina', siteName: 'Pembina' }),
  ]);
  render(<OrgConditionsPage />);
  await screen.findAllByText('Fallen tree');

  fireEvent.click(screen.getByRole('checkbox', { name: 'Select condition 1' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select condition 3' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Pembina is a different site from Riverlot 56. One work order covers one site');
  expect(screen.getByRole('checkbox', { name: 'Select condition 3' })).not.toBeChecked();
  expect(screen.getByRole('link', { name: 'Create work order (1)' })).toHaveAttribute(
    'href',
    '/v2/org/work-orders?site=Riverlot%2056&conditions=1',
  );
});

it('(US 10.0.3) shows an empty state when nothing matches (AT1)', async () => {
  (api.conditions as jest.Mock).mockResolvedValue([]);
  render(<OrgConditionsPage />);
  expect(await screen.findByText('No conditions match')).toBeInTheDocument();
  expect(within(screen.getByRole('main')).queryByRole('listitem')).not.toBeInTheDocument();
});
