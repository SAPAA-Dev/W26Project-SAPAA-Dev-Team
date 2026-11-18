import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import CertificationTypesPage from '@/app/v2/org/certification-types/page';
import { api, ApiError } from '@/lib/api/v1/client';

jest.mock('@/lib/api/v1/client', () => ({
  ApiError: class extends Error {
    constructor(public status: number, message: string) { super(message); }
  },
  api: { certificationTypes: jest.fn(), createCertificationType: jest.fn(), editCertificationType: jest.fn() },
}));

const names = ['Chainsaw Level 1', 'Chainsaw Level 2', 'Chainsaw Level 3', 'Standard First Aid', 'ATV Operator'];
const types = names.map((name, index) => ({ id: index + 1, organizationId: 1, name, description: '', issuer: '', expiryRequired: true }));

beforeEach(() => {
  jest.clearAllMocks();
  (api.certificationTypes as jest.Mock).mockResolvedValue([{ id: 1, name: 'Riverlot', types }]);
});

it('(9.0.6 AT1) lets an admin make expiry optional and keeps the setting when an edit fails', async () => {
  (api.editCertificationType as jest.Mock).mockResolvedValueOnce({ ...types[0], expiryRequired: false });
  render(<CertificationTypesPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Chainsaw Level 1' }));
  const toggle = screen.getByRole('checkbox', { name: 'Expiry date required' });
  expect(toggle).toBeChecked();
  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  await waitFor(() => expect(api.editCertificationType).toHaveBeenCalledWith(1, expect.objectContaining({ expiryRequired: false })));
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Chainsaw Level 1' }));
  expect(screen.getByRole('checkbox', { name: 'Expiry date required' })).not.toBeChecked();
  (api.editCertificationType as jest.Mock).mockRejectedValueOnce(new Error('Save failed'));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Expiry date required' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Save failed');
  expect(screen.getAllByText('Expiry date: Optional')).toHaveLength(1);
});

it('(9.0.4 AT1) shows the separate certification types of the admin organization', async () => {
  render(<CertificationTypesPage />);
  const list = await screen.findByRole('list');
  for (const name of names) expect(within(list).getByText(name)).toBeInTheDocument();
  expect(screen.getByLabelText('Organization')).toHaveValue('1');
});

it('(9.0.4 AT1) cannot add a type when no organization is assigned', async () => {
  (api.certificationTypes as jest.Mock).mockResolvedValue([]);
  render(<CertificationTypesPage />);
  expect(await screen.findByText('No organization is assigned to your admin account.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Add type' })).not.toBeInTheDocument();
});

it('(9.0.4 AT1) adds a type with its description and issuer', async () => {
  (api.createCertificationType as jest.Mock).mockResolvedValue({
    id: 6, organizationId: 1, name: 'Boat Safety', description: 'Water safety', issuer: 'Trainer', expiryRequired: true,
  });
  render(<CertificationTypesPage />);
  await screen.findByLabelText('Organization');
  fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'Boat Safety' } });
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Water safety' } });
  fireEvent.change(screen.getByLabelText('Issuer'), { target: { value: 'Trainer' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add type' }));
  await waitFor(() => expect(api.createCertificationType).toHaveBeenCalledWith({
    organizationId: 1, name: 'Boat Safety', description: 'Water safety', issuer: 'Trainer', expiryRequired: true,
  }));
  expect(await screen.findByText('Boat Safety was saved.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Edit Boat Safety' })).toBeInTheDocument();
});

it('(9.0.4 AT2) edits the description and issuer and shows the saved values', async () => {
  (api.editCertificationType as jest.Mock).mockResolvedValue({ ...types[0], description: 'Updated description', issuer: 'New issuer' });
  render(<CertificationTypesPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Chainsaw Level 1' }));
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Updated description' } });
  fireEvent.change(screen.getByLabelText('Issuer'), { target: { value: 'New issuer' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  await waitFor(() => expect(api.editCertificationType).toHaveBeenCalledWith(1, {
    organizationId: 1, description: 'Updated description', issuer: 'New issuer', expiryRequired: true,
  }));
  expect(await screen.findByText('Updated description')).toBeInTheDocument();
  expect(screen.getByText('Issuer: New issuer')).toBeInTheDocument();
});

it('(9.0.4 AT2) keeps the previous values visible when an edit fails', async () => {
  (api.editCertificationType as jest.Mock).mockRejectedValue(new Error('The type was not saved.'));
  render(<CertificationTypesPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Chainsaw Level 1' }));
  fireEvent.change(screen.getByLabelText('Issuer'), { target: { value: 'New issuer' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('The type was not saved.');
  expect(screen.queryByText('Issuer: New issuer')).not.toBeInTheDocument();
});

it('(9.0.4 AT3) reports a duplicate and does not add it to the list', async () => {
  (api.createCertificationType as jest.Mock).mockRejectedValue(new ApiError(409, 'This organization already has a certification type with that name.'));
  render(<CertificationTypesPage />);
  await screen.findByLabelText('Organization');
  fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'chainsaw level 1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add type' }));
  expect(await screen.findByText(/already has a certification type/)).toBeInTheDocument();
  const nameInput = screen.getByLabelText(/Name/);
  expect(nameInput).toHaveAttribute('aria-invalid', 'true');
  expect(nameInput).toHaveFocus();
  expect(nameInput.className).not.toContain('!border-');
  fireEvent.change(nameInput, { target: { value: 'Different name' } });
  expect(nameInput).not.toHaveAttribute('aria-invalid');
  expect(within(screen.getByRole('list')).getAllByText('Chainsaw Level 1')).toHaveLength(1);
});

it('(9.0.4 AT3) accepts another name and refuses an empty name', async () => {
  (api.createCertificationType as jest.Mock).mockResolvedValue({ ...types[0], id: 6, name: 'Other type' });
  render(<CertificationTypesPage />);
  await screen.findByLabelText('Organization');
  fireEvent.click(screen.getByRole('button', { name: 'Add type' }));
  expect(screen.getByText('Enter the certification type name.')).toBeInTheDocument();
  expect(screen.getByLabelText(/Name/)).toHaveFocus();
  expect(api.createCertificationType).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'Other type' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add type' }));
  expect(await screen.findByText('Other type was saved.')).toBeInTheDocument();
});

it('(9.0.4 AT3) moves focus to Name on every empty submit', async () => {
  render(<CertificationTypesPage />);
  await screen.findByLabelText('Organization');
  const nameInput = screen.getByLabelText(/Name/);
  fireEvent.click(screen.getByRole('button', { name: 'Add type' }));
  expect(nameInput).toHaveFocus();
  screen.getByLabelText('Issuer').focus();
  fireEvent.click(screen.getByRole('button', { name: 'Add type' }));
  expect(nameInput).toHaveFocus();
  expect(api.createCertificationType).not.toHaveBeenCalled();
});

it('(9.0.4 AT1) keeps focus in the form while it saves and ignores a second submit', async () => {
  let finish: (value: unknown) => void = () => undefined;
  (api.createCertificationType as jest.Mock).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  render(<CertificationTypesPage />);
  await screen.findByLabelText('Organization');
  const nameInput = screen.getByLabelText(/Name/);
  fireEvent.change(nameInput, { target: { value: 'Boat Safety' } });
  nameInput.focus();
  fireEvent.submit(nameInput.closest('form')!);
  const button = await screen.findByRole('button', { name: 'Saving…' });
  expect(nameInput).toHaveFocus();
  expect(nameInput).toHaveAttribute('readonly');
  expect(nameInput).not.toBeDisabled();
  expect(screen.getByLabelText('Description')).toHaveAttribute('readonly');
  expect(screen.getByLabelText('Issuer')).toHaveAttribute('readonly');
  expect(button).toHaveAttribute('aria-disabled', 'true');
  expect(button).not.toBeDisabled();
  fireEvent.click(button);
  expect(api.createCertificationType).toHaveBeenCalledTimes(1);
  finish({ ...types[0], id: 6, name: 'Boat Safety' });
  expect(await screen.findByText('Boat Safety was saved.')).toBeInTheDocument();
  expect(nameInput).not.toHaveAttribute('readonly');
});
