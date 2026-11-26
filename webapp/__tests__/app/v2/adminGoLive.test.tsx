import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BottomNav from '@/app/v2/_components/BottomNav';
import AdminSiteTools from '@/app/v2/_components/admin/AdminSiteTools';
import AdminSitesBar from '@/app/v2/_components/admin/AdminSitesBar';
import AdminReportActions from '@/app/v2/_components/admin/AdminReportActions';
import { getAllUsers, reassignReportOwner } from '@/utils/admin-actions';
import { assignSiteSteward, searchStewards } from '@/utils/steward-actions';
import type { SiteSummary, Report } from '@/lib/api/v1/types';

let mockRole = 'admin';
jest.mock('next/navigation', () => ({ usePathname: () => '/v2/sites', useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }));
jest.mock('@/app/v2/_lib/useApi', () => ({ useApi: (key: string) => ({ data: key === 'me' ? { role: mockRole } : undefined }), prefetch: jest.fn(), invalidate: jest.fn() }));
jest.mock('@/app/v2/_components/sites/useSites', () => ({ whenIdle: () => () => {} }));
jest.mock('@/utils/admin-actions', () => ({ getAllUsers: jest.fn(), reassignReportOwner: jest.fn() }));
jest.mock('@/utils/steward-actions', () => ({ searchStewards: jest.fn(), assignSiteSteward: jest.fn() }));
jest.mock('@/utils/supabase/sites', () => ({}));
jest.mock('@/utils/supabase/reports', () => ({}));
jest.mock('@/app/v2/_components/admin/SiteSheet', () => ({ SiteSheet: () => null, useArchivedSites: () => ({ data: [] }) }));
jest.mock('@/app/v2/_components/admin/BoundaryColorSheet', () => ({ BoundaryColorSheet: () => null }));
jest.mock('@/app/v2/_components/admin/pdf', () => ({ PdfSheet: () => null }));
jest.mock('@/app/v2/_components/flows/EditReport', () => ({ EditReportSheet: () => null }));
jest.mock('@/app/v2/_components/flows/ui', () => ({
  chip: jest.requireActual('@/app/v2/_components/flows/ui').chip,
  btn: {}, inputCls: '', ErrorState: () => null,
  Sheet: ({ open, children, title, description, onClose }: { open: boolean; children: React.ReactNode; title: string; description?: string; onClose: () => void }) => open ? <div role="dialog" aria-label={title}><p>{description}</p><button onClick={onClose}>Close dialog</button>{children}</div> : null,
}));
jest.mock('@/app/v2/_components/admin/shared', () => ({
  useIsAdmin: () => mockRole === 'admin', refreshSite: jest.fn(), toast: jest.fn(), plural: () => '',
  errMsg: (error: Error) => error.message, Confirm: () => null, MenuRule: () => null,
  MenuRow: ({ label, onClick }: { label: string; onClick: () => void }) => <button onClick={onClick}>{label}</button>,
}));

const site = { id: 7, name: 'Northwest', steward: null, isActive: true } as unknown as SiteSummary;
const report = { id: 42, siteSlug: 'Northwest', siteName: 'Northwest', date: '2023-07-23' } as Report;
const account = { id: '11111111-1111-4111-8111-111111111111', email: 'owner@example.com', role: 'steward', authenticated: true };
beforeEach(() => { jest.clearAllMocks(); mockRole = 'admin'; });

it('(v2 contrast AT1) keeps all six admin buttons inside the inset-focus toolbar in Tab order', async () => {
  const user = userEvent.setup();
  render(<AdminSitesBar sites={[site]} />);
  const toolbar = screen.getByRole('toolbar', { name: 'Admin' });
  expect(toolbar).toHaveClass('focus-inset', 'overflow-x-auto');
  const buttons = Array.from(toolbar.querySelectorAll('button'));
  expect(buttons).toHaveLength(6);
  expect(buttons[4]).toHaveTextContent('Upload KML/KMZ');
  for (const button of buttons) {
    expect(button).toHaveClass('rounded-full');
    await user.tab();
    expect(button).toHaveFocus();
  }
  await user.tab();
  expect(toolbar).not.toContainElement(document.activeElement as HTMLElement);
});

it('(GL-10 AT1) shows Manage in main navigation only for admins', () => {
  const view = render(<BottomNav />);
  expect(screen.getByRole('link', { name: 'Manage' })).toHaveAttribute('href', '/v2/manage');
  expect(screen.getByRole('link', { name: 'Sites' })).toHaveAttribute('href', '/v2/sites');
  expect(screen.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/v2/work-orders');
  mockRole = 'steward'; view.rerender(<BottomNav />);
  expect(screen.queryByRole('link', { name: 'Manage' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/v2/work-orders');
});

it('(GL-11S AT1) opens steward search directly and assigns the selected person', async () => {
  (searchStewards as jest.Mock).mockResolvedValue([{ id: 9, displayName: 'Hubert' }]);
  (assignSiteSteward as jest.Mock).mockResolvedValue({ success: true });
  render(<AdminSiteTools slug="Northwest" site={site} />);
  fireEvent.click(screen.getByRole('button', { name: 'Assign steward' }));
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Hubert' } });
  fireEvent.click(await screen.findByRole('button', { name: /Hubert/ }));
  await waitFor(() => expect(assignSiteSteward).toHaveBeenCalledWith(7, 9));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Steward' })).not.toBeInTheDocument());
});

it('(GL-11S AT1) retains search and shows an assignment error', async () => {
  (searchStewards as jest.Mock).mockResolvedValue([{ id: 9, displayName: 'Hubert' }]);
  (assignSiteSteward as jest.Mock).mockResolvedValue({ success: false, error: 'Save failed' });
  render(<AdminSiteTools slug="Northwest" site={site} />);
  fireEvent.click(screen.getByRole('button', { name: 'Assign steward' }));
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Hubert' } });
  fireEvent.click(await screen.findByRole('button', { name: /Hubert/ }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Save failed');
  expect(screen.getByRole('searchbox')).toHaveValue('Hubert');
});

it('(GL-11S AT1) returns focus to the most recent site control', async () => {
  render(<AdminSiteTools slug="Northwest" site={site} />);
  const assign = screen.getByRole('button', { name: 'Assign steward' });
  fireEvent.click(assign);
  fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
  await waitFor(() => expect(assign).toHaveFocus());
  const manage = screen.getByRole('button', { name: 'Manage' });
  fireEvent.click(manage);
  fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
  await waitFor(() => expect(manage).toHaveFocus());
});

async function openOwner() {
  (getAllUsers as jest.Mock).mockResolvedValue([account, { ...account, id: 'pending', authenticated: false }]);
  render(<AdminReportActions report={report} />);
  fireEvent.click(screen.getByRole('button', { name: /Manage report/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Change report owner' }));
  await screen.findByRole('option', { name: account.email });
}

it('(GL-11 AT1) requires an explicit approved account before changing only this report owner', async () => {
  (reassignReportOwner as jest.Mock).mockResolvedValue(undefined);
  await openOwner();
  expect(screen.getByText('Q11 is a contact email. Changing it does not change the report owner.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save report owner' })).toBeDisabled();
  expect(screen.getAllByRole('option')).toHaveLength(2);
  fireEvent.change(screen.getByRole('combobox', { name: 'New report owner' }), { target: { value: account.id } });
  fireEvent.click(screen.getByRole('button', { name: 'Save report owner' }));
  await waitFor(() => expect(reassignReportOwner).toHaveBeenCalledWith(42, account.id));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

it('(GL-11 AT1) keeps the selection and reports a failed owner update', async () => {
  (reassignReportOwner as jest.Mock).mockRejectedValue(new Error('Save failed'));
  await openOwner();
  fireEvent.change(screen.getByRole('combobox'), { target: { value: account.id } });
  fireEvent.click(screen.getByRole('button', { name: 'Save report owner' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Save failed');
  expect(screen.getByRole('combobox')).toHaveValue(account.id);
});

async function openOwnerWith(accounts: unknown[]) {
  (getAllUsers as jest.Mock).mockResolvedValue(accounts);
  render(<AdminReportActions report={report} />);
  fireEvent.click(screen.getByRole('button', { name: /Manage report/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Change report owner' }));
  return screen.findByRole('combobox', { name: 'New report owner' });
}

it('(F014a AT1) shows the display name, member number and email in an owner option', async () => {
  await openOwnerWith([{ ...account, displayName: 'Amy Bell', memberNo: 'SAPAA-000011' }]);

  expect(
    await screen.findByRole('option', { name: 'Amy Bell · SAPAA-000011 · owner@example.com' }),
  ).toBeInTheDocument();
});

it('(F014a AT1 failure) shows only the email when the login has no display name or member number', async () => {
  await openOwnerWith([account]);

  expect(await screen.findByRole('option', { name: 'owner@example.com' })).toBeInTheDocument();
  expect(screen.queryByText(/SAPAA-000/)).not.toBeInTheDocument();
});

it('(F014a AT2) sorts the owner options by display name and tells same-name people apart', async () => {
  await openOwnerWith([
    { id: 'u-zed', email: 'zed@example.com', role: 'steward', authenticated: true, displayName: 'Zed Able', memberNo: 'SAPAA-000003' },
    { id: 'u-alex-b', email: 'alex.b@example.com', role: 'steward', authenticated: true, displayName: 'Alex Kim', memberNo: 'SAPAA-000002' },
    { id: 'u-alex-a', email: 'alex.a@example.com', role: 'steward', authenticated: true, displayName: 'Alex Kim', memberNo: 'SAPAA-000001' },
    // No person link: the email sorts first, but the login must still come after the named people.
    { id: 'u-noname', email: 'aaa@example.com', role: 'steward', authenticated: true },
  ]);

  await screen.findByRole('option', { name: 'Alex Kim · SAPAA-000001 · alex.a@example.com' });
  expect(screen.getAllByRole('option').slice(1).map((option) => option.textContent)).toEqual([
    'Alex Kim · SAPAA-000001 · alex.a@example.com',
    'Alex Kim · SAPAA-000002 · alex.b@example.com',
    'Zed Able · SAPAA-000003 · zed@example.com',
    'aaa@example.com',
  ]);
});

it('(F014a AT3) assigns the report to a login with no display name or member number', async () => {
  (reassignReportOwner as jest.Mock).mockResolvedValue(undefined);
  const select = await openOwnerWith([account]);

  await screen.findByRole('option', { name: 'owner@example.com' });
  fireEvent.change(select, { target: { value: account.id } });
  fireEvent.click(screen.getByRole('button', { name: 'Save report owner' }));

  await waitFor(() => expect(reassignReportOwner).toHaveBeenCalledWith(42, account.id));
});

it('(F014a AT3 failure) keeps the login selected and shows the error when the assignment fails', async () => {
  (reassignReportOwner as jest.Mock).mockRejectedValue(new Error('Owner save failed'));
  const select = await openOwnerWith([{ ...account, displayName: 'Amy Bell', memberNo: 'SAPAA-000011' }]);

  await screen.findByRole('option', { name: /Amy Bell/ });
  fireEvent.change(select, { target: { value: account.id } });
  fireEvent.click(screen.getByRole('button', { name: 'Save report owner' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Owner save failed');
  expect(select).toHaveValue(account.id);
});

it('(GL-11S AT1, GL-11 AT1) hides assignment tools from stewards', () => {
  mockRole = 'steward';
  const { container } = render(<><AdminSiteTools slug="Northwest" site={site} /><AdminReportActions report={report} /></>);
  expect(container).toBeEmptyDOMElement();
  expect(getAllUsers).not.toHaveBeenCalled();
});
