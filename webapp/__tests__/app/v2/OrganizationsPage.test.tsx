import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import OrganizationsPage from '@/app/v2/org/organizations/page';
import OrganizationDetailPage from '@/app/v2/org/organizations/[id]/page';
import { invalidate } from '@/app/v2/_lib/useApi';
import { ApiError } from '@/lib/api/v1/client';

const mockReplace = jest.fn();
const mockToast = jest.fn();
const mockApi = { organizations: jest.fn(), organization: jest.fn(), renameOrganization: jest.fn(), removeOrganization: jest.fn() };

jest.mock('next/navigation', () => ({
  useParams: () => ({ id: '42' }),
  useRouter: () => ({ replace: mockReplace }),
}));
jest.mock('@/app/v2/_components/admin/shared', () => ({
  ...jest.requireActual('@/app/v2/_components/admin/shared'),
  toast: (...args: unknown[]) => mockToast(...args),
}));
jest.mock('@/lib/api/v1/client', () => ({
  api: {
    organizations: () => mockApi.organizations(),
    organization: (id: string) => mockApi.organization(id),
    renameOrganization: (id: number, name: string) => mockApi.renameOrganization(id, name),
    removeOrganization: (id: number) => mockApi.removeOrganization(id),
  },
  ApiError: class extends Error {
    constructor(public status: number, message: string) { super(message); }
  },
}));

const organization = { id: 42, name: 'Demo Land Trust', createdAt: '2026-11-01T12:00:00Z', canManage: true, sites: [] };
const editName = () => fireEvent.click(screen.getByRole('button', { name: 'Edit name' }));
const showRemoval = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Remove organization' }));
  return within(screen.getByRole('dialog', { name: 'Remove Demo Land Trust?' }));
};

beforeEach(() => {
  jest.resetAllMocks();
  invalidate('org:organization');
  mockApi.organizations.mockResolvedValue([{ id: 42, name: organization.name }, { id: 64, name: 'Riverlot Society' }]);
  mockApi.organization.mockResolvedValue(organization);
});

it('(F023 AT1) finds an organization by partial name and shows an empty search result', async () => {
  render(<OrganizationsPage />);
  await screen.findByRole('link', { name: 'Demo Land Trust' });
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search organizations' }), { target: { value: ' LAND ' } });
  expect(screen.getByRole('link', { name: 'Demo Land Trust' })).toHaveAttribute('href', '/v2/org/organizations/42');
  expect(screen.queryByRole('link', { name: 'Riverlot Society' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Missing name' } });
  expect(screen.getByRole('status')).toHaveTextContent('No organizations match your search.');
});

it('(F023 AT1, AT4) shows linked sites and hides actions for a read-only admin', async () => {
  mockApi.organization.mockResolvedValue({
    ...organization,
    canManage: false,
    sites: [{ id: 1, name: 'Demo Meadow', archived: false }, { id: 2, name: 'Old Meadow', archived: true }],
  });
  render(<OrganizationDetailPage />);
  expect(await screen.findByRole('heading', { name: 'Demo Land Trust' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Demo Meadow' })).toHaveAttribute('href', '/v2/sites/Demo%20Meadow');
  expect(screen.getByText('Archived')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Edit name' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Remove organization' })).not.toBeInTheDocument();
});

it('(F023 AT2) updates the details and organization list after a rename', async () => {
  render(<><OrganizationsPage /><OrganizationDetailPage /></>);
  await screen.findByRole('button', { name: 'Edit name' });
  editName();
  const input = screen.getByRole('textbox', { name: /Organization name/ });
  fireEvent.change(input, { target: { value: '   ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }));
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(mockApi.renameOrganization).not.toHaveBeenCalled();
  mockApi.renameOrganization.mockImplementation(async () => {
    mockApi.organization.mockResolvedValue({ ...organization, name: 'Renamed Trust' });
    mockApi.organizations.mockResolvedValue([{ id: 42, name: 'Renamed Trust' }]);
    return { id: 42, name: 'Renamed Trust' };
  });
  fireEvent.change(input, { target: { value: ' Renamed Trust ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }));
  expect(await screen.findByRole('heading', { name: 'Renamed Trust' })).toBeInTheDocument();
  expect(await screen.findByRole('link', { name: 'Renamed Trust' })).toBeInTheDocument();
  expect(mockApi.renameOrganization).toHaveBeenCalledWith(42, 'Renamed Trust');
});

it('(F023 AT2) shows a duplicate name on the name field and keeps the editor open', async () => {
  mockApi.renameOrganization.mockRejectedValue(new ApiError(409, 'An organization with that name already exists.'));
  render(<OrganizationDetailPage />);
  await screen.findByRole('button', { name: 'Edit name' });
  editName();
  const input = screen.getByRole('textbox', { name: /Organization name/ });
  fireEvent.change(input, { target: { value: 'Riverlot Society' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }));
  expect(await screen.findByText('An organization with that name already exists.')).toBeInTheDocument();
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('button', { name: 'Save name' })).toBeInTheDocument();
});

it('(F023 AT2) blocks confirmation for a linked site and returns focus on cancel', async () => {
  mockApi.organization.mockResolvedValue({ ...organization, sites: [{ id: 1, name: 'Old Meadow', archived: true }] });
  render(<OrganizationDetailPage />);
  const removeButton = await screen.findByRole('button', { name: 'Remove organization' });
  removeButton.focus();
  const dialog = showRemoval();
  expect(dialog.getByText(/still has linked sites/)).toBeInTheDocument();
  expect(dialog.getByRole('button', { name: 'Remove organization' })).toBeDisabled();
  expect(dialog.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
  expect(removeButton).toHaveFocus();
  expect(mockApi.removeOrganization).not.toHaveBeenCalled();
});

it('(F023 AT2) keeps the detail open on refusal and clears it without refetching on success', async () => {
  mockApi.removeOrganization.mockRejectedValueOnce(new Error('This organization still has linked administrators.'))
    .mockImplementationOnce(async () => {
      mockApi.organization.mockRejectedValue(new Error('Organization not found.'));
      return { id: 42 };
    });
  const page = render(<OrganizationDetailPage />);
  await screen.findByRole('button', { name: 'Remove organization' });
  const dialog = showRemoval();
  expect(dialog.getByText(/the server checks for linked sites, administrators, certification types, and work parties/i)).toBeInTheDocument();
  fireEvent.click(dialog.getByRole('button', { name: 'Remove organization' }));
  expect(await dialog.findByRole('alert')).toHaveTextContent('linked administrators');
  expect(mockReplace).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByRole('button', { name: 'Remove organization' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/v2/org/organizations'));
  expect(mockToast).toHaveBeenCalledWith('Demo Land Trust was removed.');
  expect(mockApi.organization).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('The organization did not load')).not.toBeInTheDocument();

  page.unmount();
  render(<OrganizationDetailPage />);
  expect(await screen.findByText('Organization not found.')).toBeInTheDocument();
  expect(mockApi.organization).toHaveBeenCalledTimes(2);
});
