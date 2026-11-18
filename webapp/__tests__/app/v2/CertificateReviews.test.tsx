import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Certificates, CertificateReviewModal } from '@/app/v2/_components/people/Certificates';
import CertificateReviewsPage from '@/app/v2/admin/certificates/page';
import { api } from '@/lib/api/v1/client';
import type { CertificateEntry, CertificateReviewResult } from '@/lib/api/v1/types';

jest.mock('@/lib/api/v1/client', () => ({ ApiError: class extends Error {}, api: {
  certificates: jest.fn(), certificateOptions: jest.fn(), previewCertificate: jest.fn(),
  certificateReviews: jest.fn(), reviewCertificate: jest.fn(),
} }));

const pending: CertificateEntry = {
  id: 3, typeId: 7, typeName: 'Chainsaw Level 3', organizationId: 1, organizationName: 'Riverlot 56',
  expiryRequired: true, issuer: 'Training Board', issueDate: '2026-01-01', expiryDate: '2027-01-01',
  status: 'pending', canReview: true, originalFileName: 'chainsaw.pdf', createdAt: '2026-11-14',
  reviewedBy: null, reviewerName: null, reviewedAt: null, reviewNotes: null,
};
const approved: CertificateEntry = {
  ...pending, status: 'approved', canReview: false, reviewedBy: 'admin', reviewerName: 'Alissa Admin',
  reviewedAt: '2026-11-14T18:00:00Z', reviewNotes: 'Document checked.',
};
const receipt: CertificateReviewResult = {
  id: approved.id, typeId: approved.typeId, issuer: approved.issuer, issueDate: approved.issueDate,
  expiryDate: approved.expiryDate, status: approved.status, originalFileName: approved.originalFileName,
  createdAt: approved.createdAt, canReview: false, reviewedBy: approved.reviewedBy,
  reviewerName: approved.reviewerName, reviewedAt: approved.reviewedAt, reviewNotes: approved.reviewNotes,
};

beforeEach(() => {
  jest.resetAllMocks();
  URL.createObjectURL = jest.fn(() => 'blob:review');
  URL.revokeObjectURL = jest.fn();
  (api.certificates as jest.Mock).mockResolvedValue([pending]);
  (api.certificateOptions as jest.Mock).mockResolvedValue([]);
  (api.previewCertificate as jest.Mock).mockResolvedValue(new File(['%PDF-1.7'], 'chainsaw.pdf', { type: 'application/pdf' }));
  (api.certificateReviews as jest.Mock).mockResolvedValue([{ ...pending, memberName: 'Taylor Volunteer' }]);
  (api.reviewCertificate as jest.Mock).mockResolvedValue(receipt);
});

it('(9.0.7 AT1) opens a pending profile status by keyboard and shows preview and approval controls', async () => {
  render(<Certificates personId={9} />);
  const status = await screen.findByRole('button', { name: 'Waiting for review: Chainsaw Level 3' });
  status.focus();
  await userEvent.keyboard('{Enter}');
  const dialog = screen.getByRole('dialog', { name: 'Certificate review' });
  expect(await within(dialog).findByTitle('chainsaw.pdf preview')).toHaveAttribute('src', 'blob:review#page=1&toolbar=1&navpanes=0&view=FitH');
  fireEvent.change(within(dialog).getByLabelText('Review notes'), { target: { value: 'Document checked.' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Approve' }));
  expect(await within(dialog).findByRole('status')).toHaveTextContent('Certificate approved.');
  expect(api.reviewCertificate).toHaveBeenCalledWith(3, { status: 'approved', notes: 'Document checked.' });
  expect(within(dialog).getByText('Alissa Admin')).toBeVisible();
  expect(within(dialog).getByText('Document checked.')).toBeVisible();
  expect(dialog).toHaveTextContent('Chainsaw Level 3 · Riverlot 56');
  expect(dialog.querySelector('time')).toHaveAttribute('datetime', approved.reviewedAt);
  expect(dialog).toHaveTextContent('Jan 1, 2027');
  expect(screen.getByRole('button', { name: 'Approved: Chainsaw Level 3' })).toBeVisible();
  expect(within(dialog).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
  await waitFor(() => expect(status).toHaveFocus());
});

it('(9.0.7 AT1) leaves a volunteer’s pending status as plain text', async () => {
  (api.certificates as jest.Mock).mockResolvedValue([{ ...pending, canReview: false }]);
  render(<Certificates />);
  expect(await screen.findByText('Waiting for review')).toBeVisible();
  expect(screen.queryByRole('button', { name: /Waiting for review:/ })).not.toBeInTheDocument();
  expect(api.reviewCertificate).not.toHaveBeenCalled();
});

it('(9.0.7 AT1) opens the same review dialog from the condensed admin list and removes a saved entry', async () => {
  render(<CertificateReviewsPage />);
  const row = await screen.findByRole('button', { name: /Chainsaw Level 3 Taylor Volunteer Riverlot 56/ });
  expect(screen.queryByTitle('chainsaw.pdf preview')).not.toBeInTheDocument();
  fireEvent.click(row);
  const dialog = screen.getByRole('dialog', { name: 'Certificate review' });
  expect(within(dialog).getByText('Taylor Volunteer')).toBeVisible();
  await within(dialog).findByTitle('chainsaw.pdf preview');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Approve' }));
  await within(dialog).findByText('Alissa Admin');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
  expect(screen.getByText('No certificates are waiting for review.')).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent('Certificate review saved.');
  await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:review');
});

it('(9.0.7 AT1) returns focus to the pending row when a review is cancelled', async () => {
  render(<CertificateReviewsPage />);
  const row = await screen.findByRole('button', { name: /Taylor Volunteer/ });
  fireEvent.click(row);
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { bubbles: false, cancelable: true }));
  await waitFor(() => expect(row).toHaveFocus());
  expect(api.reviewCertificate).not.toHaveBeenCalled();
});

it('(9.0.7 AT1) shows list load failure and allows retry', async () => {
  (api.certificateReviews as jest.Mock).mockRejectedValueOnce(new Error('No network.'));
  render(<CertificateReviewsPage />);
  expect(await screen.findByRole('alert')).toHaveTextContent('No network.');
  fireEvent.click(screen.getByRole('button', { name: /Try again/i }));
  expect(await screen.findByText('Taylor Volunteer')).toBeVisible();
});

it('(9.0.7 AT1) keeps a failed decision in the dialog with notes and permits retry', async () => {
  (api.reviewCertificate as jest.Mock).mockRejectedValueOnce(new Error('The review was not saved. Try again.'));
  const onReviewed = jest.fn();
  render(<CertificateReviewModal entry={pending} onClose={jest.fn()} onReviewed={onReviewed} />);
  fireEvent.change(screen.getByLabelText('Review notes'), { target: { value: 'Document checked.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('not saved');
  expect(screen.getByLabelText('Review notes')).toHaveValue('Document checked.');
  expect(onReviewed).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  await waitFor(() => expect(onReviewed).toHaveBeenCalledWith(approved));
});

it('(9.0.7 AT1) blocks repeated decisions and dismissal while saving', async () => {
  let resolve!: (entry: CertificateEntry) => void;
  (api.reviewCertificate as jest.Mock).mockImplementation(() => new Promise((done) => { resolve = done; }));
  const onClose = jest.fn();
  render(<CertificateReviewModal entry={pending} onClose={onClose} onReviewed={jest.fn()} />);
  const approve = screen.getByRole('button', { name: 'Approve' });
  fireEvent.click(approve);
  fireEvent.click(approve);
  expect(screen.getByRole('button', { name: 'Approving…' })).toBeDisabled();
  expect(screen.queryByText('Certificate approved.')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { bubbles: false, cancelable: true }));
  expect(api.reviewCertificate).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled();
  expect(onClose).not.toHaveBeenCalled();
  resolve(approved);
  await screen.findByText('Alissa Admin');
});

it('(9.0.7 AT2) requires a rejection reason and then shows the saved reason and reviewer', async () => {
  const rejected = { ...approved, status: 'rejected' as const, reviewNotes: 'The file shows Level 1.' };
  (api.reviewCertificate as jest.Mock).mockResolvedValue(rejected);
  const onReviewed = jest.fn();
  render(<CertificateReviewModal entry={pending} onClose={jest.fn()} onReviewed={onReviewed} />);
  fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Enter a reason for rejection.');
  expect(api.reviewCertificate).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Review notes'), { target: { value: '  The file shows Level 1.  ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
  await waitFor(() => expect(onReviewed).toHaveBeenCalledWith(rejected));
  expect(screen.getByText('The file shows Level 1.')).toBeVisible();
  expect(api.reviewCertificate).toHaveBeenCalledWith(3, { status: 'rejected', notes: 'The file shows Level 1.' });
  expect(onReviewed).toHaveBeenCalledWith(rejected);
});

it.each(['approved', 'rejected'] as const)('(9.0.7 AT2) lets the owner read %s details without review controls', async (status) => {
  (api.certificates as jest.Mock).mockResolvedValue([{ ...approved, status, reviewNotes: 'Visible to the owner.' }]);
  render(<Certificates />);
  fireEvent.click(await screen.findByRole('button', { name: `${status === 'approved' ? 'Approved' : 'Rejected'}: Chainsaw Level 3` }));
  const dialog = screen.getByRole('dialog', { name: 'Certificate review' });
  expect(within(dialog).getByText('Visible to the owner.')).toBeVisible();
  expect(within(dialog).getByText('Alissa Admin')).toBeVisible();
  expect(within(dialog).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
  await within(dialog).findByTitle('chainsaw.pdf preview');
});

it('(9.0.7 AT3) names missing expiry and blocks approval but still permits rejection', async () => {
  render(<CertificateReviewModal entry={{ ...pending, expiryDate: null }} onClose={jest.fn()} onReviewed={jest.fn()} />);
  expect(screen.getByText(/The owner must upload/)).toHaveTextContent('Expiry date is required. Approval is blocked.');
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Expiry date is required.');
  expect(api.reviewCertificate).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Review notes'), { target: { value: 'Missing expiry date' } });
  fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
  await waitFor(() => expect(api.reviewCertificate).toHaveBeenCalledWith(3, { status: 'rejected', notes: 'Missing expiry date' }));
});

it('(9.0.7 AT3) permits approval without expiry for an optional type', async () => {
  const onReviewed = jest.fn();
  (api.reviewCertificate as jest.Mock).mockResolvedValue({ ...receipt, expiryDate: null });
  render(<CertificateReviewModal entry={{ ...pending, expiryRequired: false, expiryDate: null }} onClose={jest.fn()} onReviewed={onReviewed} />);
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  await waitFor(() => expect(onReviewed).toHaveBeenCalledWith({ ...approved, expiryRequired: false, expiryDate: null }));
  expect(api.reviewCertificate).toHaveBeenCalledWith(3, { status: 'approved', notes: '' });
});

it('(9.0.7 AT1) reports a preview failure and retries without submitting a decision', async () => {
  (api.previewCertificate as jest.Mock).mockRejectedValueOnce(new Error('Storage offline'));
  render(<CertificateReviewModal entry={approved} onClose={jest.fn()} onReviewed={jest.fn()} />);
  expect(await screen.findByText(/Preview unavailable/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Retry preview' }));
  expect(await screen.findByTitle('chainsaw.pdf preview')).toBeVisible();
  expect(api.reviewCertificate).not.toHaveBeenCalled();
});
