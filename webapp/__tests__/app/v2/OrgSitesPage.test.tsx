import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import OrgPage from '@/app/v2/org/page';
import OrgSitesPage from '@/app/v2/org/sites/page';
import { invalidate } from '@/app/v2/_lib/useApi';

const mockApi = { organizations: jest.fn(), orgSites: jest.fn(), createOrgSite: jest.fn() };
jest.mock('@/lib/api/v1/client', () => ({
  api: {
    organizations: () => mockApi.organizations(),
    orgSites: (...a: unknown[]) => mockApi.orgSites(...a),
    createOrgSite: (...a: unknown[]) => mockApi.createOrgSite(...a),
  },
  ApiError: class extends Error {},
  freshReads: jest.fn(),
}));

const bunchberry = { id: 9, slug: 'Bunchberry Meadows', name: 'Bunchberry Meadows', organizationId: 1, hasBoundary: false };

beforeEach(() => {
  jest.clearAllMocks();
  invalidate(''); // useApi keeps answers for 30 s between tests
  mockApi.organizations.mockResolvedValue([{ id: 1, name: 'Edmonton Area Land Trust' }, { id: 2, name: 'Riverlot 56 Natural Area Society' }]);
  mockApi.orgSites.mockResolvedValue([]);
  mockApi.createOrgSite.mockResolvedValue(bunchberry);
});

it('(#690 AT4) directs boundary and asset work to the site page', () => {
  render(<OrgPage />);
  expect(screen.getByRole('link', { name: /Organization sites Add an organization site\. Open the site page to add its boundary and assets\./ }))
    .toHaveAttribute('href', '/v2/org/sites');
});

describe('Organization sites page (US 8.0.2)', () => {
  it('(F023 AT2) shows an empty state after the last organization is removed', async () => {
    mockApi.organizations.mockResolvedValue([]);
    render(<OrgSitesPage />);
    expect(await screen.findByText('There are no organizations to link to a site.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add site' })).not.toBeInTheDocument();
    expect(mockApi.orgSites).not.toHaveBeenCalled();
  });

  it('(US 8.0.2) saves a site with a name and the organization, and it shows in the list with a link (AT1)', async () => {
    render(<OrgSitesPage />);
    await screen.findByRole('option', { name: 'Edmonton Area Land Trust' });
    await screen.findByText('No sites yet.');
    mockApi.orgSites.mockResolvedValue([bunchberry]);
    fireEvent.change(screen.getByLabelText(/Site name/), { target: { value: '  Bunchberry Meadows ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add site' }));
    expect(await screen.findByText('Bunchberry Meadows was added.')).toBeInTheDocument();
    expect(mockApi.createOrgSite).toHaveBeenCalledWith({ name: 'Bunchberry Meadows', organizationId: 1 });
    const link = await screen.findByRole('link', { name: /Bunchberry Meadows/ });
    expect(link).toHaveAttribute('href', '/v2/sites/Bunchberry%20Meadows');
    expect(link).toHaveTextContent('No boundary yet');
  });

  it('(US 8.0.2) lists the sites of the picked organization (AT1)', async () => {
    render(<OrgSitesPage />);
    await screen.findByRole('option', { name: 'Riverlot 56 Natural Area Society' });
    fireEvent.change(screen.getByLabelText('Organization'), { target: { value: '2' } });
    await waitFor(() => expect(mockApi.orgSites).toHaveBeenCalledWith(2));
  });

  it('(US 8.0.2) marks the name field and creates nothing when the name is empty (AT3)', async () => {
    render(<OrgSitesPage />);
    await screen.findByRole('option', { name: 'Edmonton Area Land Trust' });
    fireEvent.click(screen.getByRole('button', { name: 'Add site' }));
    const input = screen.getByLabelText(/Site name/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Enter the site name.')).toBeInTheDocument();
    expect(mockApi.createOrgSite).not.toHaveBeenCalled();
  });

  it.each([
    ['a duplicate site name', 'A site with this name already exists.', 'true', null],
    ['a database ID conflict', 'The site could not be saved because of a database ID conflict. Ask a developer to resync the site ID counter.', null, 'alert'],
  ])('(US 8.0.2 AT1, #634) gives the correct feedback for %s', async (_conflict, message, invalidName, messageRole) => {
    mockApi.createOrgSite.mockRejectedValue(new Error(message));
    render(<OrgSitesPage />);
    await screen.findByRole('option', { name: 'Edmonton Area Land Trust' });
    const name = screen.getByLabelText(/Site name/);
    fireEvent.change(name, { target: { value: 'Alder' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add site' }));
    expect((await screen.findByText(message)).getAttribute('role')).toBe(messageRole);
    expect(name.getAttribute('aria-invalid')).toBe(invalidName);
    expect(name).toHaveAccessibleDescription(invalidName ? message : 'For land that is not in the provincial data.');
    expect(name).toHaveValue('Alder');
  });
});
