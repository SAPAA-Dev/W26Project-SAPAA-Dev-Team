import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import WorkOrdersPage from '@/app/v2/org/work-orders/page';
import { prefetch } from '@/app/v2/_lib/useApi';
import { ApiError, api } from '@/lib/api/v1/client';
import type { WorkOrder, WorkParty } from '@/lib/api/v1/types';

let mockParams = new URLSearchParams();
jest.mock('next/navigation', () => ({ usePathname: () => '/v2/org/work-orders', useSearchParams: () => mockParams }));
const mockInvalidate = jest.fn();
jest.mock('@/app/v2/_lib/useApi', () => ({
  ...jest.requireActual('@/app/v2/_lib/useApi'),
  invalidate: (...a: unknown[]) => mockInvalidate(...a),
}));
jest.mock('@/utils/person-actions', () => ({ listPeople: jest.fn(() => Promise.resolve([])) }));
jest.mock('@/lib/api/v1/client', () => ({
  ApiError: class ApiError extends Error {
    constructor(public status: number, message: string) {
      super(message);
    }
  },
  api: {
    sites: jest.fn(), siteAssets: jest.fn(), conditions: jest.fn(),
    workOrders: jest.fn(), createWorkOrder: jest.fn(), updateWorkOrder: jest.fn(), organizationWorkParties: jest.fn(),
    closeWorkOrder: jest.fn(), reopenWorkOrder: jest.fn(),
  },
}));

const order = (over: Partial<WorkOrder> = {}): WorkOrder => ({
  id: 5,
  siteId: 7,
  siteSlug: 'Riverlot 56',
  siteName: 'Riverlot 56',
  assetId: 3,
  kind: 'repair',
  title: 'Replace the gate sign',
  locationNote: 'North gate',
  targetDate: '2026-11-20',
  estimatedHours: 4.5,
  skillsNeeded: ['carpentry', 'ladder'],
  status: 'open',
  audience: 'everyone',
  conditionIds: [],
  assignments: [],
  inspectionVisits: [],
  createdAt: '2026-11-02T00:00:00Z',
  ...over,
});
const openCondition = { id: 11, siteSlug: 'Riverlot 56', category: 'missing_sign', status: 'reported', workOrderId: null };

beforeEach(() => {
  jest.requireActual('@/app/v2/_lib/useApi').invalidate('');
  jest.clearAllMocks();
  mockParams = new URLSearchParams();
  (api.sites as jest.Mock).mockResolvedValue([{ id: 7, slug: 'Riverlot 56', name: 'Riverlot 56' }]);
  (api.siteAssets as jest.Mock).mockResolvedValue([{ id: 3, name: 'North gate', kind: 'gate' }]);
  (api.conditions as jest.Mock).mockResolvedValue([
    openCondition,
    { ...openCondition, id: 12, status: 'resolved' },
    { ...openCondition, id: 13, workOrderId: 2 },
  ]);
  (api.workOrders as jest.Mock).mockResolvedValue([order()]);
  (api.organizationWorkParties as jest.Mock).mockResolvedValue({ schedulableOrderIds: [], parties: [] });
});

it('(#690 AT3) labels the back link Organization on Work orders', async () => {
  render(<WorkOrdersPage />);
  await screen.findByText('Replace the gate sign');
  expect(screen.getByRole('link', { name: 'Organization' })).toHaveAttribute('href', '/v2/org');
});

it('(#690 AT5) calls the assignment search Search people', async () => {
  render(<WorkOrdersPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Assign people' }));
  const sheet = screen.getByRole('dialog', { name: 'Assign people to #5' });
  expect(within(sheet).getByRole('searchbox', { name: 'Search people' })).toBeVisible();
});

it('filters by status and by whether a person picked the order up', async () => {
  const picked = order({
    id: 5,
    assignments: [{
      id: 41,
      personId: 9,
      memberNo: 'M-1',
      displayName: 'Pat Steward',
      assignedBy: null,
      status: 'assigned',
      completedConditionIds: [],
      reportNote: null,
      photoUrl: null,
      reportedAt: null,
      confirmedAt: null,
    }],
  });
  const completed = order({ id: 6, title: 'Old repair', status: 'closed' });
  (api.workOrders as jest.Mock).mockResolvedValue([picked, completed]);
  render(<WorkOrdersPage />);
  await screen.findByText('Replace the gate sign');

  const statusGroup = screen.getByRole('group', { name: 'Filter by status' });
  fireEvent.click(within(statusGroup).getByRole('button', { name: 'Completed' }));
  expect(screen.queryByText('Replace the gate sign')).not.toBeInTheDocument();
  expect(screen.getByText('Old repair')).toBeInTheDocument();

  fireEvent.click(within(statusGroup).getByRole('button', { name: 'All' }));
  const pickupGroup = screen.getByRole('group', { name: 'Filter by pickup' });
  fireEvent.click(within(pickupGroup).getByRole('button', { name: 'Picked up' }));
  expect(screen.getByText('Replace the gate sign')).toBeInTheDocument();
  expect(screen.queryByText('Old repair')).not.toBeInTheDocument();

  fireEvent.click(within(pickupGroup).getByRole('button', { name: 'Not picked up' }));
  expect(screen.queryByText('Replace the gate sign')).not.toBeInTheDocument();
  expect(screen.getByText('Old repair')).toBeInTheDocument();
});

it('(11.0.1 AT1) links a schedulable order to its form and shows the saved party on return', async () => {
  const party: WorkParty = {
    id: 23, workOrderId: 5, startsAt: '2026-11-28T15:00:00Z', endsAt: '2026-11-28T18:00:00Z',
    meetingPoint: 'West trailhead', hazardBriefing: 'Watch for loose branches.',
    roles: [{ role: 'first_aider', openSpots: 1, certificates: [{ id: 1, name: 'Standard First Aid' }] }],
  };
  mockParams = new URLSearchParams({ scheduled: '23' });
  (api.workOrders as jest.Mock).mockResolvedValue([
    order(),
    order({ id: 6, siteId: 8, siteSlug: 'West trail', siteName: 'West trail', title: 'Repair another gate' }),
  ]);
  (api.organizationWorkParties as jest.Mock).mockResolvedValue({
    schedulableOrderIds: [5], parties: [party], hasOrganizationAdminAccess: true,
  });
  render(<WorkOrdersPage />);
  const link = await screen.findByRole('link', { name: 'Schedule a work party' });
  expect(link).toHaveAttribute('href', '/v2/org/work-orders/5/schedule');
  expect(screen.getByText('Repair another gate')).toBeVisible();
  expect(screen.queryByText(/your login does not manage an organization/i)).not.toBeInTheDocument();
  const notice = screen.getByText('Work party scheduled.');
  expect(notice).toHaveFocus();
  expect(screen.getByText('West trailhead').closest('details')).toHaveAttribute('open');
  expect(screen.getByText('Watch for loose branches.')).toBeVisible();
});

it.each([true, undefined])('(#677, 11.0.1 AT1) omits the action and hint for access flag %s and no schedulable orders', async (hasOrganizationAdminAccess) => {
  (api.organizationWorkParties as jest.Mock).mockResolvedValue({
    schedulableOrderIds: [], parties: [], hasOrganizationAdminAccess,
  });
  render(<WorkOrdersPage />);

  expect(await screen.findByText('Replace the gate sign')).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Schedule a work party' })).not.toBeInTheDocument();
  expect(screen.queryByText(/your login does not manage an organization/i)).not.toBeInTheDocument();
});

it('(#677, 11.0.1 AT1) explains missing organization access beside open repair orders', async () => {
  (api.workOrders as jest.Mock).mockResolvedValue([order(), order({ id: 6, title: 'Old repair', status: 'closed' })]);
  (api.organizationWorkParties as jest.Mock).mockResolvedValue({
    schedulableOrderIds: [], parties: [], hasOrganizationAdminAccess: false,
  });
  render(<WorkOrdersPage />);

  const hint = await screen.findByText(/your login does not manage an organization/i);
  expect(hint.closest('[role="status"]')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Schedule a work party' })).not.toBeInTheDocument();

  const statusFilters = screen.getByRole('group', { name: 'Filter by status' });
  fireEvent.click(within(statusFilters).getByRole('button', { name: 'Completed' }));
  expect(screen.getByText('Old repair')).toBeVisible();
  expect(hint).not.toBeInTheDocument();
});

async function fill(over: { date?: string } = {}) {
  await screen.findByRole('option', { name: 'Riverlot 56' });
  fireEvent.change(screen.getByLabelText(/^Site/), { target: { value: 'Riverlot 56' } });
  await screen.findByRole('option', { name: 'North gate' });
  fireEvent.change(screen.getByLabelText('Asset'), { target: { value: '3' } });
  fireEvent.change(screen.getByLabelText(/^What to do/), { target: { value: 'Replace the gate sign' } });
  fireEvent.change(screen.getByLabelText('Where'), { target: { value: 'North gate' } });
  fireEvent.change(screen.getByLabelText(/^Target date/), { target: { value: over.date ?? '2026-11-20' } });
  fireEvent.change(screen.getByLabelText('Estimated hours'), { target: { value: '4.5' } });
  fireEvent.change(screen.getByLabelText('Skills needed'), { target: { value: 'carpentry, ladder,, ' } });
}

it('(US 10.0.4) saves a work order with what, where, date, hours and skills, and lists it (AT1)', async () => {
  (api.createWorkOrder as jest.Mock).mockResolvedValue(order());
  render(<WorkOrdersPage />);
  await fill();
  fireEvent.click(screen.getByRole('button', { name: 'Save work order' }));

  await waitFor(() =>
    expect(api.createWorkOrder).toHaveBeenCalledWith({
      siteSlug: 'Riverlot 56',
      title: 'Replace the gate sign',
      locationNote: 'North gate',
      assetId: 3,
      targetDate: '2026-11-20',
      estimatedHours: 4.5,
      skillsNeeded: ['carpentry', 'ladder'],
      conditionIds: [],
    }),
  );
  expect(await screen.findByText('Work order #5 saved.')).toBeInTheDocument();
  expect(mockInvalidate).toHaveBeenCalledWith('org-work-orders');
  // The listed order shows the details.
  expect(screen.getByText('Replace the gate sign', { selector: 'p' })).toBeInTheDocument();
  expect(screen.getByText('carpentry, ladder')).toBeInTheDocument();
  expect(screen.getByText('4.5')).toBeInTheDocument();
  expect(screen.getByText(/Nov 20, 2026/)).toBeInTheDocument();
  expect(await screen.findByText(/North gate · North gate/)).toBeInTheDocument(); // asset name, then where
});

it('(10.0.4 AT2) keeps valid selections and asks before removing an unavailable condition', async () => {
  mockParams = new URLSearchParams('site=Riverlot 56&conditions=11,12');
  (api.createWorkOrder as jest.Mock).mockResolvedValue(order({ conditionIds: [11] }));
  render(<WorkOrdersPage />);

  const box = await screen.findByRole('checkbox', { name: /Condition 11/ });
  expect(box).toBeChecked();
  expect(screen.queryByRole('checkbox', { name: /Condition 12/ })).not.toBeInTheDocument(); // resolved
  expect(screen.queryByRole('checkbox', { name: /Condition 13/ })).not.toBeInTheDocument(); // already in an order
  expect(screen.getByLabelText(/^Site/)).toHaveValue('Riverlot 56');

  fireEvent.change(screen.getByLabelText(/^What to do/), { target: { value: 'Replace sign' } });
  fireEvent.change(screen.getByLabelText(/^Target date/), { target: { value: '2026-11-20' } });
  const save = screen.getByRole('button', { name: 'Save work order' });
  expect(screen.getByRole('alert')).toHaveTextContent('These conditions are no longer available to link: #12.');
  expect(save).toBeDisabled();
  fireEvent.submit(save.closest('form')!);
  expect(api.createWorkOrder).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Remove unavailable selections' }));
  expect(box).toBeChecked();
  expect(save).toBeEnabled();
  expect(save).toHaveFocus();
  fireEvent.click(save);

  await waitFor(() => expect(api.createWorkOrder).toHaveBeenCalledWith(expect.objectContaining({ conditionIds: [11] })));
  expect(mockInvalidate).toHaveBeenCalledWith('org-conditions');
});

it('(US 10.0.4) shows the linked condition ids on the order (AT2)', async () => {
  (api.workOrders as jest.Mock).mockResolvedValue([order({ conditionIds: [11, 14] })]);
  render(<WorkOrdersPage />);
  expect(await screen.findByText('#11, #14')).toBeInTheDocument();
});

describe('Selected work-order conditions (#426 F43)', () => {
  async function fillSelectedOrder() {
    await screen.findByRole('option', { name: 'Riverlot 56' });
    fireEvent.change(screen.getByLabelText(/^What to do/), { target: { value: 'Repair both problems' } });
    fireEvent.change(screen.getByLabelText(/^Target date/), { target: { value: '2026-11-20' } });
  }

  it('(10.0.4 AT2, 10.0.5 AT1 and AT2) waits for an expired conditions list and a retry before saving', async () => {
    mockParams = new URLSearchParams('site=Riverlot 56&conditions=11,14');
    const selections = [openCondition, { ...openCondition, id: 14 }];
    let now = Date.now();
    const clock = jest.spyOn(Date, 'now').mockImplementation(() => now);
    try {
      await act(async () => prefetch('org-conditions:Riverlot 56::', async () => selections));
      now += 30_001;
      let rejectRefresh!: (error: Error) => void;
      let finishRetry!: (conditions: typeof selections) => void;
      (api.conditions as jest.Mock)
        .mockReturnValueOnce(new Promise((_, reject) => { rejectRefresh = reject; }))
        .mockReturnValueOnce(new Promise((resolve) => { finishRetry = resolve; }));
      (api.createWorkOrder as jest.Mock).mockResolvedValue(order({ conditionIds: [11, 14] }));
      render(<WorkOrdersPage />);
      await fillSelectedOrder();

      const save = screen.getByRole('button', { name: 'Save work order' });
      expect(save).toBeDisabled();
      // The expired list stays on screen while it refreshes; only Save waits.
      expect(screen.getByRole('checkbox', { name: /Condition 11:/ })).toBeChecked();
      expect(screen.queryByText('Loading conditions.')).not.toBeInTheDocument();
      fireEvent.submit(save.closest('form')!);
      expect(api.createWorkOrder).not.toHaveBeenCalled();

      await act(async () => rejectRefresh(new Error('Could not refresh conditions.')));
      expect(screen.getByRole('alert')).toHaveTextContent('Could not refresh conditions.');
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
      expect(save).toBeDisabled();
      fireEvent.submit(save.closest('form')!);
      expect(api.createWorkOrder).not.toHaveBeenCalled();

      await act(async () => finishRetry(selections));
      expect(screen.getByRole('checkbox', { name: /Condition 11:/ })).toBeChecked();
      expect(screen.getByRole('checkbox', { name: /Condition 14:/ })).toBeChecked();
      expect(screen.getByLabelText(/^What to do/)).toHaveValue('Repair both problems');
      expect(save).toBeEnabled();
      fireEvent.click(save);
      expect(await screen.findByText('Work order #5 saved.')).toBeVisible();
      expect(api.createWorkOrder).toHaveBeenCalledTimes(1);
      expect(api.createWorkOrder).toHaveBeenCalledWith(expect.objectContaining({ conditionIds: [11, 14] }));
    } finally {
      clock.mockRestore();
    }
  });

  it('(10.0.4 AT2 failure and success, 10.0.5 AT1, AT2) waits for the selected conditions and then saves both links once', async () => {
    mockParams = new URLSearchParams('site=Riverlot 56&conditions=11,14');
    let finishRead!: (conditions: typeof openCondition[]) => void;
    (api.conditions as jest.Mock).mockReturnValue(new Promise((resolve) => { finishRead = resolve; }));
    (api.createWorkOrder as jest.Mock).mockResolvedValue(order({ conditionIds: [11, 14] }));
    render(<WorkOrdersPage />);
    await fillSelectedOrder();

    const save = screen.getByRole('button', { name: 'Save work order' });
    expect(save).toBeDisabled();
    expect(screen.getByText('Loading conditions.')).toHaveAttribute('role', 'status');
    expect(screen.queryByText('No unlinked conditions at this site.')).not.toBeInTheDocument();
    fireEvent.submit(save.closest('form')!);
    expect(api.createWorkOrder).not.toHaveBeenCalled();
    expect(mockInvalidate).not.toHaveBeenCalled();

    await act(async () => { finishRead([openCondition, { ...openCondition, id: 14 }]); });
    expect(await screen.findByRole('checkbox', { name: /Condition 11:/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Condition 14:/ })).toBeChecked();
    expect(screen.getByLabelText(/^What to do/)).toHaveValue('Repair both problems');
    expect(save).toBeEnabled();
    fireEvent.click(save);

    expect(await screen.findByText('Work order #5 saved.')).toBeInTheDocument();
    expect(api.createWorkOrder).toHaveBeenCalledTimes(1);
    expect(api.createWorkOrder).toHaveBeenCalledWith(expect.objectContaining({ conditionIds: [11, 14] }));
  });

  it('(10.0.4 AT2 failure and success, 10.0.5 AT1, AT2) keeps both selections and the draft after a read failure and retries without losing a link', async () => {
    mockParams = new URLSearchParams('site=Riverlot 56&conditions=11,14');
    (api.conditions as jest.Mock).mockRejectedValueOnce(new Error('Condition store unavailable.'))
      .mockResolvedValue([openCondition, { ...openCondition, id: 14 }]);
    (api.createWorkOrder as jest.Mock).mockResolvedValue(order({ conditionIds: [11, 14] }));
    render(<WorkOrdersPage />);
    await fillSelectedOrder();

    expect(await screen.findByText('Conditions did not load')).toBeInTheDocument();
    expect(screen.getByText('Condition store unavailable.')).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Save work order' });
    expect(save).toBeDisabled();
    fireEvent.submit(save.closest('form')!);
    expect(api.createWorkOrder).not.toHaveBeenCalled();
    expect(mockInvalidate).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^What to do/)).toHaveValue('Repair both problems');
    expect(screen.getByLabelText(/^Target date/)).toHaveValue('2026-11-20');
    expect(screen.queryByText('No unlinked conditions at this site.')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('checkbox', { name: /Condition 11:/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Condition 14:/ })).toBeChecked();
    fireEvent.click(save);
    expect(await screen.findByText('Work order #5 saved.')).toBeInTheDocument();
    expect(api.createWorkOrder).toHaveBeenCalledTimes(1);
    expect(api.createWorkOrder).toHaveBeenCalledWith(expect.objectContaining({ conditionIds: [11, 14] }));
  });

  it('(10.0.5 AT2 failure) reloads the conditions when the server refuses a selected condition', async () => {
    mockParams = new URLSearchParams('site=Riverlot 56&conditions=11,14');
    (api.conditions as jest.Mock).mockResolvedValue([openCondition, { ...openCondition, id: 14 }]);
    (api.createWorkOrder as jest.Mock).mockRejectedValue(
      new ApiError(409, 'A condition changed while saving the work order. Nothing was saved.'),
    );
    render(<WorkOrdersPage />);
    await fillSelectedOrder();
    await screen.findByRole('checkbox', { name: /Condition 14:/ });

    fireEvent.click(screen.getByRole('button', { name: 'Save work order' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('A condition changed while saving the work order.');
    expect(mockInvalidate).toHaveBeenCalledWith('org-conditions');
  });

  it('(10.0.4 AT1 success) still permits an order without selected conditions when the optional list fails', async () => {
    (api.conditions as jest.Mock).mockRejectedValue(new Error('Condition store unavailable.'));
    (api.createWorkOrder as jest.Mock).mockResolvedValue(order());
    render(<WorkOrdersPage />);
    await fill();
    expect(await screen.findByText('Conditions did not load')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save work order' }));
    expect(await screen.findByText('Work order #5 saved.')).toBeInTheDocument();
    expect(api.createWorkOrder).toHaveBeenCalledWith(expect.objectContaining({ conditionIds: [] }));
  });
});

it('(US 10.0.4) shows the refusal of a past target date and keeps what was typed (AT3)', async () => {
  (api.createWorkOrder as jest.Mock).mockRejectedValue(new Error('The target date is in the past.'));
  render(<WorkOrdersPage />);
  await fill({ date: '2020-01-01' });
  fireEvent.click(screen.getByRole('button', { name: 'Save work order' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('The target date is in the past.');
  expect(screen.getByLabelText(/^What to do/)).toHaveValue('Replace the gate sign');
  expect(screen.queryByText(/saved\./)).not.toBeInTheDocument();
  expect(mockInvalidate).not.toHaveBeenCalled();
});

it('(US 10.0.4) shows an empty state before the first order', async () => {
  (api.workOrders as jest.Mock).mockResolvedValue([]);
  render(<WorkOrdersPage />);
  expect(await screen.findByText('No work orders yet')).toBeInTheDocument();
});

it('(US 10.0.5) shows each task of a combined order with its photo and pin (AT1, AT2)', async () => {
  (api.workOrders as jest.Mock).mockResolvedValue([order({ conditionIds: [21, 22] })]);
  (api.conditions as jest.Mock).mockResolvedValue([
    { ...openCondition, id: 21, status: 'in_work_order', workOrderId: 5, latitude: 53.61, longitude: -113.32, photoUrl: 'https://s/sign.jpg' },
    { ...openCondition, id: 22, category: 'fallen_tree', status: 'in_work_order', workOrderId: 5, latitude: 53.6105, longitude: -113.3195, photoUrl: null },
    { ...openCondition, id: 23, workOrderId: null, latitude: 0, longitude: 0, photoUrl: null },
  ]);
  render(<WorkOrdersPage />);

  const tasks = await screen.findByRole('list', { name: 'Tasks of work order 5' });
  expect(tasks).toHaveTextContent('#21 Missing sign');
  expect(tasks).toHaveTextContent('#22 Fallen tree');
  expect(tasks).not.toHaveTextContent('#23');
  expect(screen.getByRole('img', { name: 'Photo of condition 21' })).toHaveAttribute('src', 'https://s/sign.jpg');
  expect(screen.getByRole('link', { name: 'Pin 53.61050, -113.31950' })).toHaveAttribute(
    'href',
    'https://www.openstreetmap.org/?mlat=53.6105&mlon=-113.3195#map=18/53.6105/-113.3195',
  );
  expect(api.conditions).toHaveBeenCalledWith({ site: 'Riverlot 56' });
});

describe('(US 10.0.1) standing inspection orders', () => {
  it('(US 10.0.1) creates a standing order without target date, asset, hours, skills or conditions (AT1)', async () => {
    (api.createWorkOrder as jest.Mock).mockResolvedValue(order({ id: 8, kind: 'standing', targetDate: null }));
    render(<WorkOrdersPage />);
    await screen.findByRole('option', { name: 'Riverlot 56' });
    fireEvent.change(screen.getByLabelText('Order type'), { target: { value: 'standing' } });
    fireEvent.change(screen.getByLabelText(/^Site/), { target: { value: 'Riverlot 56' } });
    fireEvent.change(screen.getByLabelText(/^What to do/), { target: { value: 'Monthly trail inspection' } });

    expect(screen.queryByLabelText('Asset')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^Target date/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Estimated hours')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Skills needed')).not.toBeInTheDocument();
    expect(screen.queryByText('Conditions to link')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save work order' }));

    await waitFor(() =>
      expect(api.createWorkOrder).toHaveBeenCalledWith({
        siteSlug: 'Riverlot 56',
        title: 'Monthly trail inspection',
        locationNote: '',
        kind: 'standing',
      }),
    );
    expect(await screen.findByText('Standing inspection order #8 saved.')).toBeInTheDocument();
    expect(mockInvalidate).toHaveBeenCalledWith('org-work-orders');
  });

  it('(US 10.0.1) marks the title field and creates nothing when the title is empty (AT1)', async () => {
    render(<WorkOrdersPage />);
    await screen.findByRole('option', { name: 'Riverlot 56' });
    fireEvent.change(screen.getByLabelText('Order type'), { target: { value: 'standing' } });
    fireEvent.change(screen.getByLabelText(/^Site/), { target: { value: 'Riverlot 56' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save work order' }));

    expect(screen.getByLabelText(/^What to do/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Enter what to do.')).toBeInTheDocument();
    expect(api.createWorkOrder).not.toHaveBeenCalled();
  });

  it('(US 10.0.1) lists two visits on different days on the open standing order (AT2)', async () => {
    (api.workOrders as jest.Mock).mockResolvedValue([
      order({
        id: 7,
        kind: 'standing',
        targetDate: null,
        status: 'open',
        inspectionVisits: [
          { id: 21, observedAt: '2026-11-02T12:00:00Z', category: 'missing_sign' },
          { id: 20, observedAt: '2026-11-01T12:00:00Z', category: 'fallen_tree' },
        ],
      }),
    ]);
    render(<WorkOrdersPage />);

    const visits = await screen.findByRole('list', { name: 'Inspection visits of work order 7' });
    expect(visits).toHaveTextContent('#21 Missing sign');
    expect(visits).toHaveTextContent('#20 Fallen tree');
    expect(visits).toHaveTextContent(/Nov 2, 2026/);
    expect(visits).toHaveTextContent(/Nov 1, 2026/);
    expect(screen.getByText('#7')).toBeInTheDocument();
    expect(screen.getByText('Standing inspection', { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText('No end date')).toBeInTheDocument();
    expect(screen.getByText('Open', { selector: 'dd' })).toBeInTheDocument();
  });

  it('(US 10.0.1) says a standing order has no visits yet (AT2)', async () => {
    (api.workOrders as jest.Mock).mockResolvedValue([order({ kind: 'standing', targetDate: null })]);
    render(<WorkOrdersPage />);

    expect(await screen.findByText('No visits logged yet.')).toBeInTheDocument();
  });

  it('(US 10.0.1) marks the site field and creates nothing when no site is chosen (AT3)', async () => {
    render(<WorkOrdersPage />);
    await screen.findByRole('option', { name: 'Riverlot 56' });
    fireEvent.change(screen.getByLabelText('Order type'), { target: { value: 'standing' } });
    fireEvent.change(screen.getByLabelText(/^What to do/), { target: { value: 'Monthly trail inspection' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save work order' }));

    const site = screen.getByLabelText(/^Site/);
    expect(site).toHaveAttribute('aria-invalid', 'true');
    expect(site).toHaveFocus();
    expect(screen.getByText('Choose a site.')).toBeInTheDocument();
    expect(api.createWorkOrder).not.toHaveBeenCalled();
  });

  it('(US 10.0.1) marks the site field when the server cannot find the site (AT3)', async () => {
    (api.createWorkOrder as jest.Mock).mockRejectedValue(new ApiError(404, 'Site not found.'));
    render(<WorkOrdersPage />);
    await screen.findByRole('option', { name: 'Riverlot 56' });
    fireEvent.change(screen.getByLabelText('Order type'), { target: { value: 'standing' } });
    fireEvent.change(screen.getByLabelText(/^Site/), { target: { value: 'Riverlot 56' } });
    fireEvent.change(screen.getByLabelText(/^What to do/), { target: { value: 'Monthly trail inspection' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save work order' }));

    expect(await screen.findByText('Site not found.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Site/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/^Site/)).toHaveFocus();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('(US 10.0.4) repair form validation', () => {
  it('(US 10.0.4) marks the target date when it is empty (AT3)', async () => {
    render(<WorkOrdersPage />);
    await screen.findByRole('option', { name: 'Riverlot 56' });
    fireEvent.change(screen.getByLabelText(/^Site/), { target: { value: 'Riverlot 56' } });
    fireEvent.change(screen.getByLabelText(/^What to do/), { target: { value: 'Replace the gate sign' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save work order' }));

    expect(screen.getByLabelText(/^Target date/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Choose a target date.')).toBeInTheDocument();
    expect(api.createWorkOrder).not.toHaveBeenCalled();
  });

  it('(US 10.0.4) marks the hours field when it is negative (AT1)', async () => {
    render(<WorkOrdersPage />);
    await fill();
    fireEvent.change(screen.getByLabelText('Estimated hours'), { target: { value: '-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save work order' }));

    expect(screen.getByLabelText('Estimated hours')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Enter 0 or more hours.')).toBeInTheDocument();
    expect(api.createWorkOrder).not.toHaveBeenCalled();
  });
});

it('(#686, US 10.0.4 AT1) saves an education work order edit with a blank target date', async () => {
  jest.mocked(api.workOrders).mockResolvedValue([order({ kind: 'education', targetDate: null })]);
  jest.mocked(api.updateWorkOrder).mockResolvedValue({ id: 5, updated: true });
  render(<WorkOrdersPage />);

  fireEvent.click(await screen.findByRole('button', { name: 'Edit work order' }));
  const dialog = screen.getByRole('dialog', { name: 'Edit work order #5' });
  expect(within(dialog).getByLabelText('Target date')).not.toBeRequired();
  fireEvent.change(within(dialog).getByLabelText(/^What to do/), { target: { value: 'New class title' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save work order' }));

  await waitFor(() => expect(api.updateWorkOrder).toHaveBeenCalledWith(5, expect.objectContaining({
    title: 'New class title',
    targetDate: null,
  })));
  expect(screen.queryByRole('dialog', { name: 'Edit work order #5' })).not.toBeInTheDocument();
});

describe('issue #365 work order status', () => {
  it('(#684, US 11.0.4 AT2) shows the unreported count before closing and allows cancellation', async () => {
    const waiting = {
      id: 41, personId: 9, memberNo: 'M-1', displayName: 'Pat Steward', assignedBy: 'admin',
      status: 'assigned' as const, completedConditionIds: [], reportNote: null, photoUrl: null,
      reportedAt: null, confirmedAt: null,
    };
    (api.workOrders as jest.Mock).mockResolvedValue([order({ assignments: [
      waiting,
      { ...waiting, id: 42, personId: 10, displayName: 'River Volunteer', status: 'reported_done' },
    ] })]);
    render(<WorkOrdersPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Confirm and close' }));

    expect(api.closeWorkOrder).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog', { name: 'Close work order #5?' });
    expect(dialog).toHaveAccessibleDescription(/1 assigned person has not reported yet/);
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    expect(cancel).toHaveFocus();
    fireEvent.click(cancel);
    expect(dialog).not.toBeInTheDocument();
    expect(api.closeWorkOrder).not.toHaveBeenCalled();
  });

  it.each([['open', 'Open'], ['closed', 'Completed'], ['combined', 'Combined']] as const)(
    '(#365 AT3) shows %s as %s on the card', async (status, label) => {
      (api.workOrders as jest.Mock).mockResolvedValue([order({ status })]);
      render(<WorkOrdersPage />);
      const title = await screen.findByText('Replace the gate sign');
      const card = within(title.closest('li')!);
      expect(card.getByText('Status').nextElementSibling).toHaveTextContent(label);
      expect(card.queryByText(status, { selector: 'dd', exact: true })).not.toBeInTheDocument();
    },
  );

  it.each([
    ['close', 'open', 'closed', 'Confirm and close', 'Completed'],
    ['reopen', 'closed', 'open', 'Reopen', 'Open'],
  ] as const)('(#365 AT2 AT4) refreshes the card and affected views after %s', async (action, before, after, button, label) => {
    const mutate = action === 'close' ? api.closeWorkOrder : api.reopenWorkOrder;
    (mutate as jest.Mock).mockResolvedValue({ id: 5, status: after });
    (api.workOrders as jest.Mock).mockResolvedValue([order({ status: before })]);
    render(<WorkOrdersPage />);
    await screen.findByText('Replace the gate sign');
    (api.workOrders as jest.Mock).mockResolvedValue([order({ status: after })]);
    fireEvent.click(screen.getByRole('button', { name: button }));
    if (action === 'close') {
      const dialog = screen.getByRole('dialog', { name: 'Close work order #5?' });
      expect(dialog).toHaveAccessibleDescription(/0 assigned people have not reported yet/);
      fireEvent.click(within(dialog).getByRole('button', { name: 'Close work order' }));
      await waitFor(() => expect(dialog).not.toBeInTheDocument());
    }
    await waitFor(() => expect(mutate).toHaveBeenCalledWith(5));
    await waitFor(() => expect(screen.getByText('Status', { selector: 'dt' }).nextElementSibling).toHaveTextContent(label));
    // Both organization and volunteer party lists must refresh when an order opens or closes.
    // The work-parties: prefix matches work-parties:organization and work-parties:volunteer.
    for (const prefix of ['org-work-orders', 'org-conditions', 'site-conditions:Riverlot 56', 'work-orders:open', 'work-parties:']) {
      expect(mockInvalidate).toHaveBeenCalledWith(prefix);
    }
  });

  it.each([
    ['open', 'Confirm and close', 'Still clocked in: Pat Steward. Clock out first.', 'Open'],
    ['closed', 'Reopen', 'The order changed. Reload and try again.', 'Completed'],
  ] as const)('(#365 AT2 AT4) keeps %s and shows a refused status change', async (status, button, message, label) => {
    const mutate = status === 'open' ? api.closeWorkOrder : api.reopenWorkOrder;
    (mutate as jest.Mock).mockRejectedValue(new ApiError(409, message));
    (api.workOrders as jest.Mock).mockResolvedValue([order({ status })]);
    render(<WorkOrdersPage />);
    fireEvent.click(await screen.findByRole('button', { name: button }));
    const scope = status === 'open' ? within(screen.getByRole('dialog', { name: 'Close work order #5?' })) : screen;
    const mutationButton = scope.getByRole('button', { name: status === 'open' ? 'Close work order' : button });
    if (status === 'open') fireEvent.click(mutationButton);
    expect(await scope.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByText('Status', { selector: 'dt' }).nextElementSibling).toHaveTextContent(label);
    expect(mockInvalidate).not.toHaveBeenCalled();
    expect(mutationButton).toBeEnabled();
  });
});
