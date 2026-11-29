import React from 'react';
jest.mock('@/app/v2/_components/people/Certificates', () => ({ Certificates: () => null }));
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import PeopleView from '@/app/v2/_components/admin/PeopleView';
import { invalidate } from '@/app/v2/_lib/useApi';
import { toast } from '@/app/v2/_components/admin/shared';
import * as actions from '@/utils/person-actions';
import * as membershipActions from '@/utils/membership-actions';
import * as adminActions from '@/utils/admin-actions';
import { DEFAULT_LEVELS } from '@/app/v2/_components/people/levels';
import type { PersonDetail, PersonProfile, PersonSummary } from '@/lib/personTypes';

let mockRole = 'admin';
let mockSearch = '';
const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => '/v2/admin/people',
  useSearchParams: () => new URLSearchParams(mockSearch),
}));
jest.mock('@/app/v2/_components/sites/PhotoHero', () => ({ __esModule: true, default: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
jest.mock('@/lib/api/v1/client', () => ({ ...jest.requireActual('@/lib/api/v1/client'), api: { me: () => Promise.resolve({ userId: 'u0', role: mockRole }) } }));
jest.mock('@/app/v2/_components/admin/shared', () => ({ ...jest.requireActual('@/app/v2/_components/admin/shared'), toast: jest.fn() }));
jest.mock(
  '@/utils/person-actions',
  () => ({
    listPeople: jest.fn(),
    getPerson: jest.fn(),
    findDuplicates: jest.fn(),
    getSuperUserAccess: jest.fn(),
    getMergePreview: jest.fn(),
    approveMembership: jest.fn(),
    setSuperUser: jest.fn(),
    mergePeople: jest.fn(),
    detachLogin: jest.fn(),
    countReportsByEmail: jest.fn(),
    assignReportsByEmail: jest.fn(),
    undoIdentityAction: jest.fn(),
    checkNewPerson: jest.fn(),
    createPerson: jest.fn(),
    branchPerson: jest.fn(),
    updatePersonProfile: jest.fn(),
    setPersonEmails: jest.fn(),
    setPersonPhones: jest.fn(),
    setMembership: jest.fn(),
    recordTermsAcceptance: jest.fn(),
    countReportsByName: jest.fn(),
    assignReportsByName: jest.fn(),
    setPersonPhoto: jest.fn(),
    removePersonPhoto: jest.fn(),
    exportRosterCsv: jest.fn(),
  }),
);
const m = actions as unknown as Record<keyof typeof actions, jest.Mock>;
jest.mock('@/utils/admin-actions', () => ({ getAllUsers: jest.fn(), decideAccessRequest: jest.fn() }));
const aa = adminActions as unknown as Record<'getAllUsers' | 'decideAccessRequest', jest.Mock>;
jest.mock('@/utils/membership-actions', () =>
  Object.fromEntries(
    ['listLevels', 'getMembershipDashboard', 'listGroups', 'listGroupMembers', 'getPersonGroups', 'getPersonFieldValues', 'setPersonFieldValues', 'listNotes', 'renewMembership', 'bulkAction', 'exportPeopleCsv', 'previewImport', 'commitImport', 'listFieldDefinitions', 'addNote', 'updateNote', 'deleteNote']
      .map((n) => [n, jest.fn()]),
  ),
);
const ma = membershipActions as unknown as Record<string, jest.Mock>;

const login = (authUserId: string, email: string, approved = true, primary = true) => ({ authUserId, email, approved, role: 'steward' as const, primary, lastSignInAt: '2026-10-01T10:00:00Z' });
const person = (id: number, displayName: string, logins: PersonSummary['logins'], extra: Partial<PersonSummary> = {}): PersonSummary => ({
  id, memberNo: `SAPAA-00000${id}`, displayName, logins, contactEmail: null, stewardSiteCount: 1, reportCount: 3, activityPoints: 5, mergedInto: null, createdAt: '2026-01-01',
  personType: 'individual', membership: { type: null, nextPayDue: null, waived: false, state: 'none' }, isSuperUser: false, missingRequired: [], ...extra,
});
const emptyProfile = (p: PersonSummary, more: Partial<PersonProfile> = {}): PersonProfile => ({
  personType: p.personType, firstName: null, lastName: null, otherNames: null, nickname: null, pronouns: null, preferredLogin: null, emails: [], phones: [],
  address: { street: null, city: null, province: null, postalCode: null, country: null }, nearestLeapYear: null, biography: null, photoUrl: null,
  emergencyContact: { name: null, relationship: null, phone: null, notes: null }, membership: p.membership, termsAcceptances: [], acceptedTermsThisYear: false,
  shareContactWithMembers: false, sirRole: 'member', branchedFrom: null, branches: [], ...more,
});
const ann = person(1, 'Ann Lee', [login('u1', 'ann@x.test'), login('u2', 'ann.old@x.test', false, false)], { reportCount: 4 });
const bob = person(2, 'Bob Lee', [login('u3', 'bob@x.test')], { stewardSiteCount: 2 });
const bobJr = person(3, 'Bob Lee', [login('u4', 'bobjr@x.test')]);
const oldAnn = person(4, 'Old Ann', [], { mergedInto: { id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee' } });
const undoable = { id: 9, action: 'merge' as const, person: ann, otherPerson: oldAnn, undoes: null, summary: '1 login, 3 reports', reason: 'Same person', actorEmail: 'admin@x.test', actorLabel: null, createdAt: '2026-11-01T10:00:00Z', undoneAt: null, canUndo: true };
const detail = (p: PersonSummary, more: Partial<PersonDetail> = {}): PersonDetail => ({ ...p, skills: ['Botany'], focusAreas: [], stewardSites: [{ siteId: 5, name: 'Park' }], mergedFrom: [], history: [], profile: emptyProfile(p), ...more });

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('');
  mockRole = 'admin';
  mockSearch = '';
  ma.listLevels.mockResolvedValue(DEFAULT_LEVELS);
  ma.getMembershipDashboard.mockResolvedValue(null);
  ma.listGroups.mockResolvedValue([]);
  ma.listGroupMembers.mockResolvedValue([]);
  ma.getPersonGroups.mockResolvedValue([]);
  ma.getPersonFieldValues.mockResolvedValue([]);
  ma.listNotes.mockResolvedValue([]);
  ma.listFieldDefinitions.mockResolvedValue([]);
  m.listPeople.mockImplementation(async (_q?: string, merged?: boolean) => (merged ? [ann, bob, bobJr, oldAnn] : [ann, bob, bobJr]));
  m.findDuplicates.mockResolvedValue([{ a: bob, b: bobJr, reasons: ['Same name'] }]);
  m.getSuperUserAccess.mockResolvedValue({ isSuperUser: true, bootstrap: false });
  m.getMergePreview.mockResolvedValue({ groups: [], reports: [] });
  m.getPerson.mockImplementation(async (id: number) => (id === 1 ? detail(ann, { history: [undoable] }) : detail([bob, bobJr].find((p) => p.id === id)!)));
  aa.getAllUsers.mockResolvedValue([]);
});

const openPerson = async (name: RegExp) => {
  render(<PeopleView />);
  fireEvent.click(await screen.findByRole('button', { name }));
  return screen.findByRole('dialog');
};
const gotoTab = async (sheet: HTMLElement, name: string) => fireEvent.click(await within(sheet).findByRole('tab', { name }));
const reason = (dialog: HTMLElement, text: string) => fireEvent.change(within(dialog).getByLabelText(/^Reason/), { target: { value: text } });

describe('US 1.0.7 person management', () => {
  it('(1.0.7 AT1) shows each member number in the list and in the person sheet', async () => {
    render(<PeopleView />);
    expect(await screen.findByText('SAPAA-000001')).toBeInTheDocument();
    expect(screen.getByText('SAPAA-000002')).toBeInTheDocument();
    expect(screen.getByText('ann.old@x.test')).toBeInTheDocument();
    expect(screen.getAllByText('Waiting for approval')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Search by name, email or member number'), { target: { value: '000003' } });
    expect(screen.queryByText('SAPAA-000001')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Bob Lee SAPAA-000003/ }));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('SAPAA member number SAPAA-000003')).toBeInTheDocument();
  });

  it('(1.0.7 AT1) shows merged people dimmed with who they were merged into, and a load failure', async () => {
    render(<PeopleView />);
    await screen.findByText('SAPAA-000001');
    expect(screen.queryByText('Old Ann')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: /Show merged/ }));
    expect(await screen.findByText('Merged into Ann Lee (SAPAA-000001)')).toBeInTheDocument();
    expect(m.listPeople).toHaveBeenLastCalledWith(undefined, true);

    m.listPeople.mockRejectedValue(new Error('Database down'));
    invalidate('admin:people');
    expect(await screen.findByText('People didn’t load')).toBeInTheDocument();
  });

  it('(1.0.7 AT2) merges only after a reason and typing MERGE, and shows what moves', async () => {
    m.mergePeople.mockResolvedValue({ success: true, data: { logId: 10 } });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Logins & access');
    fireEvent.click(await screen.findByRole('button', { name: /Merge another person into this one/ }));
    fireEvent.change(await screen.findByLabelText('Find the other person'), { target: { value: 'bob@' } });
    fireEvent.click(screen.getByRole('button', { name: /Bob Lee \(SAPAA-000002\)/ }));

    const dialog = screen.getByRole('dialog', { name: 'Merge Bob Lee into Ann Lee?' });
    expect(within(dialog).getByText('What moves from Bob Lee (SAPAA-000002)')).toBeInTheDocument();
    expect(within(dialog).getByRole('list', { name: 'Logins that move' })).toHaveTextContent('bob@x.test');
    expect(within(dialog).getByText('Steward sites').nextSibling).toHaveTextContent('2');
    const go = within(dialog).getByRole('button', { name: 'Merge' });
    expect(go).toBeDisabled();
    reason(dialog, 'Same person, two emails');
    expect(go).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText(/Type MERGE/), { target: { value: 'merge' } });
    expect(go).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText(/Type MERGE/), { target: { value: 'MERGE' } });
    await waitFor(() => expect(go).toBeEnabled());
    fireEvent.click(go);
    await waitFor(() => expect(m.mergePeople).toHaveBeenCalledWith(1, 2, 'Same person, two emails', {}));
    expect(toast).toHaveBeenCalledWith('Bob Lee (SAPAA-000002) merged into Ann Lee (SAPAA-000001).');
  });

  it('(1.0.7 AT2) shows the server error and does not close when a merge is refused', async () => {
    m.mergePeople.mockResolvedValue({ success: false, error: 'A person who was already merged cannot be merged again.' });
    render(<PeopleView />);
    fireEvent.click(await screen.findByRole('button', { name: 'Review Bob Lee and Bob Lee' }));
    const dialog = screen.getByRole('dialog', { name: 'Merge Bob Lee into Bob Lee?' });
    await within(dialog).findByText(/no different details/);
    reason(dialog, 'Same');
    fireEvent.change(within(dialog).getByLabelText(/Type MERGE/), { target: { value: 'MERGE' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Merge' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('A person who was already merged cannot be merged again.');
    expect(toast).not.toHaveBeenCalled();
  });

  it('(1.0.7 AT3) lists possible duplicates with reasons, merges nothing on its own, and lets a same-name pair be left alone', async () => {
    render(<PeopleView />);
    expect(await screen.findByText('Bob Lee (SAPAA-000002) and Bob Lee (SAPAA-000003)')).toBeInTheDocument();
    expect(screen.getByText('Same name')).toBeInTheDocument();
    expect(screen.getByText(/never merges people on its own/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Review Bob Lee and Bob Lee' }));
    const dialog = screen.getByRole('dialog', { name: 'Merge Bob Lee into Bob Lee?' });
    expect(within(dialog).getByText('What moves from Bob Lee (SAPAA-000003)')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep Bob Lee (SAPAA-000003) instead' }));
    expect(within(dialog).getByText('What moves from Bob Lee (SAPAA-000002)')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(m.mergePeople).not.toHaveBeenCalled();
  });

  it('(F010g #503) lists the inspection number of each report that moves, with the report id when it has none', async () => {
    m.getMergePreview.mockResolvedValue({ groups: [], reports: [{ id: 11, inspectionNo: '2026-0042' }, { id: 123, inspectionNo: null }] });
    render(<PeopleView />);
    fireEvent.click(await screen.findByRole('button', { name: 'Review Bob Lee and Bob Lee' }));
    const dialog = screen.getByRole('dialog', { name: 'Merge Bob Lee into Bob Lee?' });
    const list = await within(dialog).findByRole('list', { name: 'Reports that move' });
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Report 2026-0042', 'Report #123 (no inspection number)']);
    // The count agrees with the list, not with the older summary count.
    expect(within(dialog).getByText('Reports').nextSibling).toHaveTextContent('2');
  });

  it('(F010g #503) shows no report rows when the person has no reports', async () => {
    render(<PeopleView />);
    fireEvent.click(await screen.findByRole('button', { name: 'Review Bob Lee and Bob Lee' }));
    const dialog = screen.getByRole('dialog', { name: 'Merge Bob Lee into Bob Lee?' });
    await within(dialog).findByText(/no different details/);
    expect(within(dialog).queryByRole('list', { name: 'Reports that move' })).not.toBeInTheDocument();
    expect(within(dialog).getByText('Reports').nextSibling).toHaveTextContent('0');
  });

  it('(F010b #500) filters possible duplicates by the People search, keeps them on Enter and restores them when cleared', async () => {
    const annDupe = person(5, 'Ann Lee', [login('u5', 'ann2@x.test')]);
    m.findDuplicates.mockResolvedValue([
      { a: bob, b: bobJr, reasons: ['Same name'] },
      { a: ann, b: annDupe, reasons: ['Same name'] },
    ]);
    render(<PeopleView />);
    const bobPair = 'Bob Lee (SAPAA-000002) and Bob Lee (SAPAA-000003)';
    const annPair = 'Ann Lee (SAPAA-000001) and Ann Lee (SAPAA-000005)';
    expect(await screen.findByText(bobPair)).toBeInTheDocument();
    expect(screen.getByText(annPair)).toBeInTheDocument();
    const search = screen.getByLabelText('Search by name, email or member number');

    fireEvent.change(search, { target: { value: 'bobjr@x' } }); // email of only one person in the pair
    expect(screen.getByText(bobPair)).toBeInTheDocument();
    expect(screen.queryByText(annPair)).not.toBeInTheDocument();
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(screen.getByText(bobPair)).toBeInTheDocument();
    expect(screen.queryByText(annPair)).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'SAPAA-000005' } });
    expect(screen.getByText(annPair)).toBeInTheDocument();
    expect(screen.queryByText(bobPair)).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'nobody' } });
    expect(screen.getByText('No possible duplicates match this search.')).toBeInTheDocument();
    expect(screen.queryByText(bobPair)).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: '' } });
    expect(screen.getByText(bobPair)).toBeInTheDocument();
    expect(screen.getByText(annPair)).toBeInTheDocument();
    expect(screen.queryByText('No possible duplicates match this search.')).not.toBeInTheDocument();
  });

  it('(1.0.7 AT3) shows an error when duplicates do not load', async () => {
    m.findDuplicates.mockRejectedValue(new Error('Timed out'));
    render(<PeopleView />);
    expect(await screen.findByText('Possible duplicates didn’t load')).toBeInTheDocument();
    expect(await screen.findByText('SAPAA-000001')).toBeInTheDocument();
  });

  it('(1.0.7 AT4) undoes a change from History with a reason', async () => {
    m.undoIdentityAction.mockResolvedValue({ success: true, data: { logId: 11 } });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'History');
    await within(sheet).findByText('Reason: Same person');
    fireEvent.click(within(sheet).getByRole('button', { name: /^Undo: Merged people/ }));
    const dialog = screen.getByRole('dialog', { name: 'Undo this change?' });
    const go = within(dialog).getByRole('button', { name: 'Undo change' });
    expect(go).toBeDisabled();
    reason(dialog, 'Wrong merge');
    fireEvent.click(go);
    await waitFor(() => expect(m.undoIdentityAction).toHaveBeenCalledWith(9, 'Wrong merge'));
    expect(toast).toHaveBeenCalledWith('Change undone.');
  });

  it('(1.0.7 AT4) shows the refusal when a later change must be undone first', async () => {
    m.undoIdentityAction.mockResolvedValue({ success: false, error: 'A later change to these people must be undone first.' });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'History');
    fireEvent.click(await within(sheet).findByRole('button', { name: /^Undo: Merged people/ }));
    const dialog = screen.getByRole('dialog', { name: 'Undo this change?' });
    reason(dialog, 'Wrong merge');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Undo change' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('A later change to these people must be undone first.');
    expect(toast).not.toHaveBeenCalled();
  });

  it('(1.0.7 AT5) moves one of two logins to a new person with a name and a reason', async () => {
    m.detachLogin.mockResolvedValue({ success: true, data: { logId: 12, newPersonId: 7 } });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Logins & access');
    fireEvent.click(await within(sheet).findByRole('button', { name: 'Move ann.old@x.test to a new person' }));
    const dialog = screen.getByRole('dialog', { name: 'Move ann.old@x.test to a new person?' });
    const go = within(dialog).getByRole('button', { name: 'Move login' });
    fireEvent.change(within(dialog).getByLabelText(/New person’s name/), { target: { value: 'Ann Old' } });
    expect(go).toBeDisabled();
    reason(dialog, 'Two different people');
    fireEvent.click(go);
    await waitFor(() => expect(m.detachLogin).toHaveBeenCalledWith('u2', 'Ann Old', 'Two different people'));
    expect(toast).toHaveBeenCalledWith('ann.old@x.test moved to Ann Old.');
  });

  it('(1.0.7 AT5) hides Move for a single-login person and shows a refused detach', async () => {
    m.detachLogin.mockResolvedValue({ success: false, error: 'This person has only one login. There is nothing to detach.' });
    const view = await openPerson(/Bob Lee SAPAA-000002/);
    await gotoTab(view, 'Logins & access');
    await within(view).findByText('bob@x.test');
    expect(within(view).queryByRole('button', { name: /to a new person/ })).not.toBeInTheDocument();
    fireEvent.click(within(view).getByRole('button', { name: 'Close' }));

    fireEvent.click(screen.getByRole('button', { name: /Ann Lee SAPAA-000001/ }));
    await gotoTab(await screen.findByRole('dialog'), 'Logins & access');
    fireEvent.click(await screen.findByRole('button', { name: 'Move ann.old@x.test to a new person' }));
    const dialog = screen.getByRole('dialog', { name: 'Move ann.old@x.test to a new person?' });
    fireEvent.change(within(dialog).getByLabelText(/New person’s name/), { target: { value: 'Ann Old' } });
    reason(dialog, 'Split');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Move login' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('This person has only one login.');
  });

  it('(1.0.7 AT6) counts, then gives old reports by typed email', async () => {
    m.countReportsByEmail.mockResolvedValue({ success: true, data: { count: 2 } });
    m.assignReportsByEmail.mockResolvedValue({ success: true, data: { logId: 13, count: 2 } });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Logins & access');
    fireEvent.click(await within(sheet).findByRole('button', { name: /Give reports by typed email/ }));
    const dialog = screen.getByRole('dialog', { name: 'Give reports by typed email' });
    expect(dialog).toHaveTextContent('question 11');
    fireEvent.change(within(dialog).getByLabelText(/Email typed on the reports/), { target: { value: 'old@x.test' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Check' }));
    expect(await within(dialog).findByText('2 reports have this email and no account.')).toBeInTheDocument();
    const go = within(dialog).getByRole('button', { name: 'Give 2 reports' });
    expect(go).toBeDisabled();
    reason(dialog, 'Old paper reports');
    fireEvent.click(go);
    await waitFor(() => expect(m.assignReportsByEmail).toHaveBeenCalledWith(1, 'old@x.test', 'Old paper reports'));
    expect(m.countReportsByEmail).toHaveBeenCalledWith('old@x.test');
    expect(toast).toHaveBeenCalledWith('2 reports given to Ann Lee.');
  });

  it('(1.0.7 AT6) stops on zero matching reports and shows a count error', async () => {
    m.countReportsByEmail.mockResolvedValueOnce({ success: true, data: { count: 0 } }).mockResolvedValueOnce({ success: false, error: 'Only admins can do this.' });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Logins & access');
    fireEvent.click(await within(sheet).findByRole('button', { name: /Give reports by typed email/ }));
    const dialog = screen.getByRole('dialog', { name: 'Give reports by typed email' });
    fireEvent.change(within(dialog).getByLabelText(/Email typed on the reports/), { target: { value: 'none@x.test' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Check' }));
    expect(await within(dialog).findByText('No report without an account has this email.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Give reports' })).toBeDisabled();
    expect(within(dialog).queryByLabelText(/^Reason/)).not.toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/Email typed on the reports/), { target: { value: 'other@x.test' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Check' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Only admins can do this.');
    expect(m.assignReportsByEmail).not.toHaveBeenCalled();
  });

  it('(1.0.7 AT7) refuses a non-admin and loads no people', async () => {
    mockRole = 'steward';
    render(<PeopleView />);
    expect(await screen.findByText('Only admins manage people')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(m.listPeople).not.toHaveBeenCalled();
    expect(m.findDuplicates).not.toHaveBeenCalled();
    expect(aa.getAllUsers).not.toHaveBeenCalled();
  });

  it('(1.0.7 AT7) shows an admin the list and no refusal', async () => {
    render(<PeopleView />);
    expect(await screen.findByText('SAPAA-000001')).toBeInTheDocument();
    expect(screen.queryByText('Only admins manage people')).not.toBeInTheDocument();
  });
});

describe('T01: one place to approve a new login', () => {
  const waiting = {
    id: 'u2', email: 'ann.old@x.test', role: 'steward', authenticated: false, personId: 1,
    request: { fullName: 'Ann Lee', email: 'ann.old@x.test', phone: null, reason: 'Steward at Park', otherDetails: null, status: 'pending' as const, termsVersion: 1, terms: null, acceptedAt: '2026-11-01T10:00:00Z', createdAt: '2026-11-01T10:00:00Z', decidedBy: null, decidedAt: null },
  };
  const others = [
    { id: 'u1', email: 'ann@x.test', role: 'steward', authenticated: true, personId: 1 },
    { id: 'u9', email: 'no@x.test', role: 'steward', authenticated: false, accessRejected: true },
  ];
  const section = () => screen.findByRole('region', { name: 'Logins waiting for approval' });

  it('lists only waiting logins, keeps membership approval separate, and links to Accounts', async () => {
    aa.getAllUsers.mockResolvedValue([waiting, ...others]);
    render(<PeopleView />);
    const s = await section();
    expect(within(s).getByText('ann.old@x.test')).toBeInTheDocument();
    expect(within(s).getByText('Ann Lee · Steward at Park')).toBeInTheDocument();
    expect(within(s).queryByText('ann@x.test')).not.toBeInTheDocument();
    expect(within(s).queryByText('no@x.test')).not.toBeInTheDocument();
    expect(s).toHaveTextContent('It does not approve a membership.');
    expect(within(s).getByRole('link', { name: 'Accounts' })).toHaveAttribute('href', '/v2/admin/accounts?show=pending');
  });

  it('shows nothing when no login is waiting', async () => {
    aa.getAllUsers.mockResolvedValue(others);
    render(<PeopleView />);
    await screen.findByText('SAPAA-000001');
    expect(screen.queryByRole('region', { name: 'Logins waiting for approval' })).not.toBeInTheDocument();
  });

  it('approves a login with the Accounts server action and refreshes', async () => {
    aa.getAllUsers.mockResolvedValueOnce([waiting, ...others]).mockResolvedValue(others);
    aa.decideAccessRequest.mockResolvedValue({ success: true, alreadyDecided: false });
    render(<PeopleView />);
    fireEvent.click(within(await section()).getByRole('button', { name: 'Approve login ann.old@x.test' }));
    await waitFor(() => expect(aa.decideAccessRequest).toHaveBeenCalledWith('u2', 'approved'));
    expect(toast).toHaveBeenCalledWith('ann.old@x.test approved. If they have not verified their email yet, they need the link from their inbox first.');
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Logins waiting for approval' })).not.toBeInTheDocument());
    expect(m.listPeople.mock.calls.length).toBeGreaterThan(1);
  });

  it('shows the server refusal and keeps the login waiting', async () => {
    aa.getAllUsers.mockResolvedValue([waiting]);
    aa.decideAccessRequest.mockResolvedValue({ success: false, error: 'Only admins can do this.' });
    render(<PeopleView />);
    fireEvent.click(within(await section()).getByRole('button', { name: 'Approve login ann.old@x.test' }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith('Only admins can do this.', 'error'));
    expect(within(await section()).getByRole('button', { name: 'Approve login ann.old@x.test' })).toBeEnabled();
  });

  it('(#679) opens the linked person with an accessible name that includes the visible label', async () => {
    aa.getAllUsers.mockResolvedValue([waiting]);
    render(<PeopleView />);
    const openPerson = within(await section()).getByRole('button', { name: 'Open person for ann.old@x.test' });
    expect(openPerson).toHaveTextContent('Open person');
    fireEvent.click(openPerson);
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('SAPAA member number SAPAA-000001')).toBeInTheDocument();
  });

  it('shows a load failure with a retry', async () => {
    aa.getAllUsers.mockRejectedValue(new Error('Auth down'));
    render(<PeopleView />);
    expect(await screen.findByText('Logins waiting for approval didn’t load')).toBeInTheDocument();
  });
});

describe('F010d #528 edit a person opened from Accounts', () => {
  it('(F010d #528) opens the person sheet from ?person= and an admin saves a profile change', async () => {
    mockSearch = 'person=1';
    m.updatePersonProfile.mockResolvedValue({ success: true });
    render(<PeopleView />);
    const sheet = await screen.findByRole('dialog');
    expect(await within(sheet).findByText('SAPAA member number SAPAA-000001')).toBeInTheDocument();
    await gotoTab(sheet, 'Profile');
    fireEvent.change(await within(sheet).findByLabelText('Nickname'), { target: { value: 'Annie' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(m.updatePersonProfile).toHaveBeenCalledWith(1, expect.objectContaining({ nickname: 'Annie' })));
    expect(toast).toHaveBeenCalledWith('Profile saved.');
  });

  it('(F010d #528 failure) opens no sheet and reads no person for a steward', async () => {
    mockRole = 'steward';
    mockSearch = 'person=1';
    render(<PeopleView />);
    expect(await screen.findByText('Only admins manage people')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(m.getPerson).not.toHaveBeenCalled();
  });

  it('(F010d #528 failure) shows the server refusal when a save is refused', async () => {
    mockSearch = 'person=1';
    m.updatePersonProfile.mockResolvedValue({ success: false, error: 'Only approved admins can do this.' });
    render(<PeopleView />);
    const sheet = await screen.findByRole('dialog');
    await gotoTab(sheet, 'Profile');
    fireEvent.change(await within(sheet).findByLabelText('Nickname'), { target: { value: 'Annie' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save changes' }));
    expect(await within(sheet).findByText('Only approved admins can do this.')).toBeInTheDocument();
    expect(toast).not.toHaveBeenCalledWith('Profile saved.');
  });
});

describe('#629 person sheet URL', () => {
  it.each([
    ['/v2/admin/people?person=1', '/v2/admin/people'],
    ['/v2/admin/people?filter=active&person=1&tag=one&tag=two#results', '/v2/admin/people?filter=active&tag=one&tag=two#results'],
  ])('(#629 AT1) closes the sheet and replaces %s with %s', async (initialUrl, expectedUrl) => {
    const originalUrl = window.location.href;
    window.history.replaceState(null, '', initialUrl);
    mockSearch = window.location.search;
    try {
      render(<PeopleView />);
      const sheet = await screen.findByRole('dialog');
      expect(await within(sheet).findByText('SAPAA member number SAPAA-000001')).toBeInTheDocument();
      fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(mockReplace).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith(expectedUrl, { scroll: false });
      expect(mockPush).not.toHaveBeenCalled();
    } finally {
      window.history.replaceState(null, '', originalUrl);
    }
  });

  it('(#629 AT1) returns focus without changing the URL when opened from the list', async () => {
    render(<PeopleView />);
    const opener = await screen.findByRole('button', { name: /Ann Lee SAPAA-000001/ });
    fireEvent.click(opener);
    const sheet = await screen.findByRole('dialog');
    await within(sheet).findByText('SAPAA member number SAPAA-000001');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }));

    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
    await waitFor(() => expect(opener).toHaveFocus());
  });
});
