import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Certificates } from '@/app/v2/_components/people/Certificates';
import { api, ApiError } from '@/lib/api/v1/client';

jest.mock('@/lib/api/v1/client', () => ({ ApiError: class extends Error {
  constructor(public status: number, message: string) { super(message); }
}, api: {
  certificates: jest.fn(), certificateOptions: jest.fn(), uploadCertificate: jest.fn(), submitCertificate: jest.fn(), previewCertificate: jest.fn(), deleteCertificate: jest.fn(),
} }));

const entry = {
  id: 1, typeId: 2, typeName: 'First Aid', organizationName: 'SAPAA', issuer: 'Training Board',
  issueDate: '2026-01-01', expiryDate: '2027-01-01', status: 'pending', originalFileName: 'certificate.pdf', createdAt: '2026-11-14',
};
const file = new File(['%PDF-1.7'], 'certificate.pdf', { type: 'application/pdf' });

beforeEach(() => {
  jest.resetAllMocks();
  let objectCount = 0;
  URL.createObjectURL = jest.fn(() => `blob:certificate-${++objectCount}`);
  URL.revokeObjectURL = jest.fn();
  (api.certificates as jest.Mock).mockResolvedValue([]);
  (api.certificateOptions as jest.Mock).mockResolvedValue([
    { id: 2, organizationId: 1, organizationName: 'SAPAA', name: 'First Aid', issuer: '', description: '', expiryRequired: true },
    { id: 3, organizationId: 1, organizationName: 'SAPAA', name: 'Boat Safety', issuer: '', description: '', expiryRequired: false },
  ]);
  (api.uploadCertificate as jest.Mock).mockResolvedValue('owner/new.pdf');
  (api.submitCertificate as jest.Mock).mockResolvedValue(entry);
  (api.previewCertificate as jest.Mock).mockResolvedValue(file);
  (api.deleteCertificate as jest.Mock).mockResolvedValue({ id: entry.id });
});

async function fill() {
  fireEvent.click(await screen.findByRole('button', { name: 'Add certificate' }));
  await screen.findByRole('dialog', { name: 'Add certificate' });
  fireEvent.change(screen.getByLabelText(/Certificate type/), { target: { value: '2' } });
  fireEvent.change(screen.getByLabelText(/^Issuer/), { target: { value: 'Training Board' } });
  fireEvent.change(screen.getByLabelText(/^Issue date/), { target: { value: '2026-01-01' } });
  fireEvent.change(screen.getByLabelText(/^Expiry date/), { target: { value: '2027-01-01' } });
  fireEvent.change(screen.getByLabelText(/Certificate file/), { target: { files: [file] } });
}

it('(9.0.6 AT1) uploads a file with required details and shows waiting status and a private download', async () => {
  render(<Certificates />);
  await fill();
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  expect(await screen.findByText('Certificate submitted. Waiting for review.')).toBeInTheDocument();
  expect(screen.queryByRole('dialog', { name: 'Add certificate' })).not.toBeInTheDocument();
  expect(api.submitCertificate).toHaveBeenCalledWith({ typeId: 2, issuer: 'Training Board', issueDate: '2026-01-01', expiryDate: '2027-01-01', path: 'owner/new.pdf', originalFileName: 'certificate.pdf' });
  expect(screen.getByRole('link', { name: 'Download certificate.pdf' })).toHaveAttribute('href', '/api/v1/me/certificates/1/file');
});

it('(9.0.6 AT1) reports upload failure, keeps the form values and permits a retry', async () => {
  (api.uploadCertificate as jest.Mock).mockRejectedValueOnce(new Error('No network. Try again.'));
  render(<Certificates />);
  await fill();
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('No network. Try again.');
  expect(screen.getByLabelText(/^Issuer/)).toHaveValue('Training Board');
  expect(api.submitCertificate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  expect(await screen.findByText('Certificate submitted. Waiting for review.')).toBeInTheDocument();
});

it('(9.0.6 AT1) refuses empty issuer, issue date and unsupported files before upload', async () => {
  render(<Certificates />);
  await fill();
  for (const [label, value, message] of [
    [/^Issuer/, '', /Enter an issuer/], [/^Issue date/, '', /Enter a valid issue date/],
  ] as const) {
    const control = screen.getByLabelText(label);
    const previous = (control as HTMLInputElement).value;
    fireEvent.change(control, { target: { value } });
    fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    fireEvent.change(control, { target: { value: previous } });
  }
  fireEvent.change(screen.getByLabelText(/Certificate file/), { target: { files: [new File(['text'], 'certificate.txt', { type: 'text/plain' })] } });
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Choose a PDF, JPEG, PNG or WebP file.');
  expect(api.uploadCertificate).not.toHaveBeenCalled();
});

it('(9.0.6 AT2) keeps an approved entry visible when a renewal succeeds', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([{ ...entry, id: 9, status: 'approved', originalFileName: 'old.pdf' }]);
  render(<Certificates />);
  await fill();
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  await screen.findByText('Certificate submitted. Waiting for review.');
  expect(screen.getByText('Approved')).toBeVisible();
  expect(screen.getByText('Waiting for review')).toBeVisible();
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
});

it('(9.0.6 AT2) keeps the old approval when the renewal cannot be saved', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([{ ...entry, id: 9, status: 'approved' }]);
  (api.submitCertificate as jest.Mock).mockRejectedValue(new Error('The certificate was not saved. Try again.'));
  render(<Certificates />);
  await fill();
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('not saved');
  expect(screen.getByText('Approved')).toBeVisible();
  expect(screen.getAllByRole('listitem')).toHaveLength(1);
});

it('(9.0.6 AT3) refuses expiry before issue and permits correction to the same day', async () => {
  render(<Certificates />);
  await fill();
  fireEvent.change(screen.getByLabelText(/^Expiry date/), { target: { value: '2025-12-31' } });
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('on or after the issue date');
  expect(api.uploadCertificate).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(/^Expiry date/), { target: { value: '2026-01-01' } });
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  await screen.findByText('Certificate submitted. Waiting for review.');
});

it('(9.0.6 AT3) changes the expiry requirement with the selected certificate type', async () => {
  render(<Certificates />);
  await fill();
  fireEvent.change(screen.getByLabelText(/^Expiry date/), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('requires an expiry date');
  fireEvent.change(screen.getByLabelText(/Certificate type/), { target: { value: '3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  await screen.findByText('Certificate submitted. Waiting for review.');
  expect(api.submitCertificate).toHaveBeenCalledWith(expect.objectContaining({ typeId: 3, expiryDate: null }));
});

it('(9.0.6 AT1) gives admins a read-only list on another person profile', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([entry]);
  render(<Certificates personId={7} />);
  expect(await screen.findByText('Waiting for review')).toBeVisible();
  expect(api.certificates).toHaveBeenCalledWith(7);
  expect(api.certificateOptions).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Add certificate' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Upload certificate' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Add certificate' })).not.toBeInTheDocument();
});

it('(9.0.6 AT1) keeps the form in a modal and releases the selected preview on cancel', async () => {
  render(<Certificates />);
  await screen.findByRole('button', { name: 'Add certificate' });
  expect(screen.queryByLabelText(/Certificate type/)).not.toBeInTheDocument();
  await fill();
  const dialog = screen.getByRole('dialog', { name: 'Add certificate' });
  const preview = within(dialog).getByTitle('certificate.pdf preview');
  expect(preview).toHaveAttribute('src', 'blob:certificate-1#page=1&toolbar=1&navpanes=0&view=FitH');
  expect(within(dialog).getByRole('link', { name: 'Open file in a new tab' })).toHaveAttribute('href', 'blob:certificate-1');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:certificate-1');
  expect(api.uploadCertificate).not.toHaveBeenCalled();
});

it('(9.0.6 AT1) replaces a selected PDF preview with an image and releases the old object URL', async () => {
  render(<Certificates />);
  await fill();
  const image = new File(['image'], 'certificate.png', { type: 'image/png' });
  fireEvent.change(screen.getByLabelText(/Certificate file/), { target: { files: [image] } });
  expect(screen.queryByTitle('certificate.pdf preview')).not.toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'certificate.png' })).toHaveAttribute('src', 'blob:certificate-2');
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:certificate-1');
});

it('(9.0.6 AT1) enlarges a saved PDF from its thumbnail and returns keyboard focus on close', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([entry]);
  render(<Certificates />);
  const thumbnail = await screen.findByRole('button', { name: 'View certificate.pdf' });
  await waitFor(() => expect(thumbnail).toBeEnabled());
  expect(screen.getByTitle('certificate.pdf thumbnail')).toHaveAttribute('tabindex', '-1');
  thumbnail.focus();
  await userEvent.keyboard('{Enter}');
  const viewer = screen.getByRole('dialog', { name: 'First Aid' });
  expect(within(viewer).getByTitle('certificate.pdf preview')).toHaveAttribute('src', 'blob:certificate-1#page=1&toolbar=1&navpanes=0&view=FitH');
  fireEvent(viewer, new Event('cancel', { bubbles: false, cancelable: true }));
  expect(screen.queryByRole('dialog', { name: 'First Aid' })).not.toBeInTheDocument();
  expect(thumbnail).toHaveFocus();
});

it('(9.0.6 AT1) puts saved details before the right-side image and opens an enlarged image', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([{ ...entry, originalFileName: 'certificate.png' }]);
  (api.previewCertificate as jest.Mock).mockResolvedValue(new File(['image'], 'certificate.png', { type: 'image/png' }));
  render(<Certificates />);
  const thumbnail = await screen.findByRole('button', { name: 'View certificate.png' });
  await waitFor(() => expect(thumbnail).toBeEnabled());
  const row = screen.getByRole('listitem');
  expect(row.firstElementChild).toHaveTextContent('Training Board');
  expect(row.lastElementChild).toContainElement(thumbnail);
  fireEvent.click(thumbnail);
  const viewer = screen.getByRole('dialog', { name: 'First Aid' });
  expect(within(viewer).getByRole('img', { name: 'certificate.png' })).toHaveAttribute('src', 'blob:certificate-1');
  fireEvent.click(within(viewer).getByRole('button', { name: 'Close certificate preview' }));
  expect(thumbnail).toHaveFocus();
});

it('(9.0.6 AT1) keeps the download available after a preview failure and permits a retry', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([entry]);
  (api.previewCertificate as jest.Mock).mockRejectedValueOnce(new Error('No network'));
  render(<Certificates />);
  await screen.findByText('Preview unavailable');
  expect(screen.getByRole('link', { name: 'Download certificate.pdf' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Retry preview of certificate.pdf' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'View certificate.pdf' })).toBeEnabled());
  expect(api.previewCertificate).toHaveBeenCalledTimes(2);
});

it('(9.0.6 AT1) stops a pending preview read and releases a loaded preview on unmount', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([entry]);
  const view = render(<Certificates />);
  await waitFor(() => expect(screen.getByRole('button', { name: 'View certificate.pdf' })).toBeEnabled());
  const signal = (api.previewCertificate as jest.Mock).mock.calls[0][1] as AbortSignal;
  view.unmount();
  expect(signal.aborted).toBe(true);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:certificate-1');
});

it('(9.0.6 AT1) reports loading failure and retries; no types prevents upload', async () => {
  (api.certificates as jest.Mock).mockRejectedValueOnce(new Error('Offline'));
  (api.certificateOptions as jest.Mock).mockResolvedValue([]);
  render(<Certificates />);
  await screen.findByText('Certificates did not load');
  fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
  expect(await screen.findByText('No certificate types are available. Ask an admin to add a type.')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Upload certificate' })).not.toBeInTheDocument();
});

it('(9.0.6 AT1) ignores repeat submits while the upload is in progress', async () => {
  let finish: (path: string) => void = () => undefined;
  (api.uploadCertificate as jest.Mock).mockReturnValue(new Promise<string>((resolve) => { finish = resolve; }));
  render(<Certificates />);
  await fill();
  fireEvent.click(screen.getByRole('button', { name: 'Upload certificate' }));
  fireEvent.click(screen.getByRole('button', { name: 'Uploading…' }));
  expect(api.uploadCertificate).toHaveBeenCalledTimes(1);
  finish('owner/new.pdf');
  await waitFor(() => expect(api.submitCertificate).toHaveBeenCalledTimes(1));
});

it('(9.0.6 AT1 deletion) names the selected entry, starts on Cancel and makes no request after cancellation', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([entry]);
  render(<Certificates />);
  const remove = await screen.findByRole('button', { name: 'Delete certificate.pdf' });
  fireEvent.click(remove);
  const confirmation = screen.getByRole('dialog', { name: 'Delete certificate?' });
  expect(within(confirmation).getByText('File: certificate.pdf')).toBeVisible();
  expect(within(confirmation).getByText('Issuer: Training Board')).toBeVisible();
  expect(within(confirmation).getByText(/cannot be undone/)).toBeVisible();
  const cancel = within(confirmation).getByRole('button', { name: 'Cancel' });
  expect(cancel).toHaveFocus();
  expect(api.deleteCertificate).not.toHaveBeenCalled();
  fireEvent.click(cancel);
  expect(screen.queryByRole('dialog', { name: 'Delete certificate?' })).not.toBeInTheDocument();
  expect(screen.getByRole('listitem')).toBeVisible();
  expect(api.deleteCertificate).not.toHaveBeenCalled();
  await waitFor(() => expect(remove).toHaveFocus());
});

it('(9.0.6 AT1 deletion) removes only the confirmed card and releases its preview after success', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([entry, { ...entry, id: 9, status: 'approved', originalFileName: 'old.pdf' }]);
  render(<Certificates />);
  await waitFor(() => expect(screen.getByRole('button', { name: 'View certificate.pdf' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Delete certificate.pdf' }));
  const confirmation = screen.getByRole('dialog', { name: 'Delete certificate?' });
  fireEvent.click(within(confirmation).getByRole('button', { name: 'Delete permanently' }));
  expect(await screen.findByText('Certificate permanently deleted.')).toBeVisible();
  expect(api.deleteCertificate).toHaveBeenCalledWith(1);
  expect(screen.queryByRole('button', { name: 'Delete certificate.pdf' })).not.toBeInTheDocument();
  expect(screen.getByText('Approved')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Download old.pdf' })).toBeVisible();
  expect(screen.getAllByRole('listitem')).toHaveLength(1);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:certificate-1');
});

it('(9.0.6 AT1 deletion) keeps the card and confirmation on failure and allows a retry', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([entry]);
  (api.deleteCertificate as jest.Mock).mockRejectedValueOnce(new Error('The certificate file could not be deleted. Try again.'));
  render(<Certificates />);
  fireEvent.click(await screen.findByRole('button', { name: 'Delete certificate.pdf' }));
  const confirmation = screen.getByRole('dialog', { name: 'Delete certificate?' });
  fireEvent.click(within(confirmation).getByRole('button', { name: 'Delete permanently' }));
  expect(await within(confirmation).findByRole('alert')).toHaveTextContent('could not be deleted');
  expect(screen.getByRole('listitem')).toBeInTheDocument();
  expect(screen.queryByText('Certificate permanently deleted.')).not.toBeInTheDocument();
  fireEvent.click(within(confirmation).getByRole('button', { name: 'Delete permanently' }));
  expect(await screen.findByText('Certificate permanently deleted.')).toBeVisible();
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
});

it('(9.0.6 AT1 deletion) ignores repeat confirmation and prevents closing while deletion is in progress', async () => {
  let finish: (value: { id: number }) => void = () => undefined;
  (api.certificates as jest.Mock).mockResolvedValue([entry]);
  (api.deleteCertificate as jest.Mock).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  render(<Certificates />);
  fireEvent.click(await screen.findByRole('button', { name: 'Delete certificate.pdf' }));
  const confirmation = screen.getByRole('dialog', { name: 'Delete certificate?' });
  fireEvent.click(within(confirmation).getByRole('button', { name: 'Delete permanently' }));
  expect(within(confirmation).getByRole('button', { name: 'Cancel' })).toBeDisabled();
  fireEvent.click(within(confirmation).getByRole('button', { name: 'Deleting…' }));
  fireEvent(confirmation, new Event('cancel', { cancelable: true }));
  fireEvent.click(within(confirmation).getByRole('button', { name: 'Close' }));
  expect(confirmation).toHaveAttribute('open');
  expect(api.deleteCertificate).toHaveBeenCalledTimes(1);
  finish({ id: 1 });
  expect(await screen.findByText('Certificate permanently deleted.')).toBeVisible();
});

it('(9.0.6 AT1 deletion) allows an admin to delete from another person profile', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([entry]);
  render(<Certificates personId={7} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Delete certificate.pdf' }));
  fireEvent.click(within(screen.getByRole('dialog', { name: 'Delete certificate?' })).getByRole('button', { name: 'Delete permanently' }));
  expect(await screen.findByText('Certificate permanently deleted.')).toBeVisible();
  expect(api.deleteCertificate).toHaveBeenCalledWith(1);
});

it('(9.0.6 AT1 deletion) clears an entry that another session already deleted', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([entry]);
  (api.deleteCertificate as jest.Mock).mockRejectedValue(new ApiError(404, 'Certificate not found.'));
  render(<Certificates />);
  fireEvent.click(await screen.findByRole('button', { name: 'Delete certificate.pdf' }));
  fireEvent.click(within(screen.getByRole('dialog', { name: 'Delete certificate?' })).getByRole('button', { name: 'Delete permanently' }));
  expect(await screen.findByText('Certificate permanently deleted.')).toBeVisible();
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
});
