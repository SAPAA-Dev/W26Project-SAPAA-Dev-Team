import { fireEvent, render, screen } from '@testing-library/react';
import AccessTermsPage from '@/app/admin/access-terms/page';
import { getAdminAccessTerms, saveAccessTerms } from '@/utils/access-terms-actions';
import { formatDate } from '@/lib/dates';

jest.mock('@/app/admin/AdminNavBar', () => function MockAdminNavBar() { return <nav>Admin navigation</nav>; });
jest.mock('@/utils/access-terms-actions', () => ({
  getAdminAccessTerms: jest.fn(),
  saveAccessTerms: jest.fn(),
}));

beforeEach(() => jest.clearAllMocks());

it('(5.0.8 AT1) shows the current terms in the admin editor', async () => {
  (getAdminAccessTerms as jest.Mock).mockResolvedValue({
    version: 3, terms: ['First term', 'Second term'], updatedBy: 'admin', updatedAt: '2026-11-06T12:00:00Z',
  });
  render(await AccessTermsPage());
  expect(screen.getByLabelText('Access term 1')).toHaveValue('First term');
  expect(screen.getByLabelText('Access term 2')).toHaveValue('Second term');
  expect(saveAccessTerms).not.toHaveBeenCalled();
});

it('(5.0.8 AT7) does not render the editor when the server refuses the read', async () => {
  (getAdminAccessTerms as jest.Mock).mockRejectedValue(new Error('Only approved admins'));
  render(await AccessTermsPage());
  expect(screen.queryByLabelText('Access term 1')).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('The access terms did not load.');
});

it('(5.0.8 AT6) shows the editor name and the publication time in Edmonton time', async () => {
  (getAdminAccessTerms as jest.Mock).mockResolvedValue({
    version: 3, terms: ['First', 'Second'], updatedBy: 'Previous Admin', updatedAt: '2026-11-06T12:00:00Z',
  });
  render(await AccessTermsPage());
  expect(screen.getByText('Previous Admin')).toBeInTheDocument();
  expect(screen.getByText(formatDate('2026-11-06T12:00:00Z', 'long', { includeTime: true }))).toHaveAttribute('datetime', '2026-11-06T12:00:00Z');
});

it('(5.0.8 AT6) refreshes the audit details after a successful save', async () => {
  (getAdminAccessTerms as jest.Mock)
    .mockResolvedValueOnce({ version: 3, terms: ['First', 'Second'], updatedBy: 'Previous Admin', updatedAt: '2026-11-06T12:00:00Z' })
    .mockResolvedValueOnce({ version: 4, terms: ['New first', 'Second'], updatedBy: 'Current Admin', updatedAt: '2026-11-10T18:30:00Z' });
  (saveAccessTerms as jest.Mock).mockResolvedValue({ success: true, version: 4 });
  const view = render(await AccessTermsPage());

  fireEvent.change(screen.getByLabelText('Access term 1'), { target: { value: 'New first' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save terms' }));
  expect(await screen.findByRole('status')).toHaveTextContent('The terms were saved.');
  expect(saveAccessTerms).toHaveBeenCalledWith(3, ['New first', 'Second']);

  // saveAccessTerms revalidates /admin/access-terms, so Next renders this server page again.
  view.rerender(await AccessTermsPage());
  expect(screen.getByText('Current Admin')).toBeInTheDocument();
  expect(screen.getByText(formatDate('2026-11-10T18:30:00Z', 'long', { includeTime: true }))).toHaveAttribute('datetime', '2026-11-10T18:30:00Z');
  expect(screen.queryByText('Previous Admin')).not.toBeInTheDocument();
});
