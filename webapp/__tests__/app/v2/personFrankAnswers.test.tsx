import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import PeopleView from '@/app/v2/_components/admin/PeopleView';
import MembershipSettings from '@/app/v2/_components/admin/MembershipSettings';
import { CustomFieldInput } from '@/app/v2/_components/people/CustomFields';
import { renewTarget } from '@/app/v2/_components/people/renewal';
import { invalidate } from '@/app/v2/_lib/useApi';
import { toast } from '@/app/v2/_components/admin/shared';
import { DEFAULT_LEVELS } from '@/app/v2/_components/people/levels';
import * as actions from '@/utils/person-actions';
import * as membershipActions from '@/utils/membership-actions';
import type { CustomFieldDefinition, CustomFieldScalar, MembershipDashboard, MembershipLevel, PersonDetail, PersonProfile, PersonSummary } from '@/lib/personTypes';

/* US 1.0.7, Frank's answers (Nov 9): the screens for FA-1 to FA-10. Groups are switched off here, as in production. */

let mockRole = 'admin';
jest.mock('@/app/v2/_components/people/Certificates', () => ({ Certificates: () => null }));
let mockGroups = false;
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }), usePathname: () => '/v2/admin/people', useSearchParams: () => new URLSearchParams() }));
jest.mock('@/app/v2/_components/sites/PhotoHero', () => ({ __esModule: true, default: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
jest.mock('@/lib/api/v1/client', () => ({ ...jest.requireActual('@/lib/api/v1/client'), api: { me: () => Promise.resolve({ userId: 'u0', role: mockRole }) } }));
jest.mock('@/lib/membershipFeatures', () => ({ get GROUPS_ENABLED() { return mockGroups; } }));
jest.mock('@/app/v2/_components/admin/shared', () => ({ ...jest.requireActual('@/app/v2/_components/admin/shared'), toast: jest.fn(), downloadFile: jest.fn() }));
// T01: People also lists logins waiting for approval; none here.
jest.mock('@/utils/admin-actions', () => ({ getAllUsers: async () => [], decideAccessRequest: jest.fn() }));
jest.mock('@/utils/person-actions', () =>
  Object.fromEntries(
    [
      'listPeople', 'getPerson', 'findDuplicates', 'getSuperUserAccess', 'getMergePreview', 'mergePeople', 'setSuperUser', 'approveMembership', 'setMembership',
      'undoIdentityAction', 'recordTermsAcceptance', 'updatePersonProfile', 'setPersonEmails', 'setPersonPhones', 'setPersonPhoto', 'removePersonPhoto', 'exportRosterCsv',
    ].map((n) => [n, jest.fn()]),
  ),
);
jest.mock('@/utils/membership-actions', () =>
  Object.fromEntries(
    [
      'listLevels', 'saveLevel', 'reorderLevels', 'deleteLevel', 'listFieldDefinitions', 'saveFieldDefinition', 'reorderFieldDefinitions', 'archiveFieldDefinition',
      'getMembershipDashboard', 'listGroups', 'listGroupMembers', 'getPersonGroups', 'getPersonFieldValues', 'setPersonFieldValues', 'listNotes', 'renewMembership',
      'bulkAction', 'exportPeopleCsv', 'previewImport', 'commitImport',
    ].map((n) => [n, jest.fn()]),
  ),
);
const m = actions as unknown as Record<string, jest.Mock>;
const ma = membershipActions as unknown as Record<string, jest.Mock>;

const login = (id: string, email: string, role: 'admin' | 'steward' = 'steward') => ({ authUserId: id, email, approved: true, role, primary: true, lastSignInAt: '2026-10-01T10:00:00Z' });
const person = (id: number, displayName: string, extra: Partial<PersonSummary> = {}): PersonSummary => ({
  id, memberNo: `SAPAA-00000${id}`, displayName, logins: [login(`u${id}`, `${displayName.split(' ')[0].toLowerCase()}@x.test`)], contactEmail: null, stewardSiteCount: 1, reportCount: 3,
  activityPoints: 5, mergedInto: null, createdAt: '2026-01-01', personType: 'individual', membership: { type: null, nextPayDue: null, waived: false, state: 'none' },
  isSuperUser: false, missingRequired: [], ...extra,
});
const ann = person(1, 'Ann Lee', { isSuperUser: true, membership: { type: 'paid_annual', nextPayDue: '2026-12-31', waived: false, state: 'current', levelName: 'Paid annual', levelColour: 'forest', approvedAt: '2026-01-02T00:00:00Z' } });
const bob = person(2, 'Bob Ng', { missingRequired: ['Street address', 'City'] });
const cy = person(3, 'Cy Roy', { membership: { type: 'paid_annual', nextPayDue: null, waived: false, state: 'pending', levelName: 'Paid annual', levelColour: 'forest', approvedAt: null } });
const everyone = [ann, bob, cy];

const profile = (p: PersonSummary, more: Partial<PersonProfile> = {}): PersonProfile => ({
  personType: p.personType, firstName: null, lastName: null, otherNames: null, nickname: null, pronouns: null, preferredLogin: null, emails: [], phones: [],
  address: { street: null, city: null, province: null, postalCode: null, country: null }, nearestLeapYear: null, biography: null, photoUrl: null,
  emergencyContact: { name: null, relationship: null, phone: null, notes: null }, membership: p.membership, termsAcceptances: [], acceptedTermsThisYear: false,
  shareContactWithMembers: false, sirRole: 'member', branchedFrom: null, branches: [], ...more,
});
const detail = (p: PersonSummary, extra: Partial<PersonDetail> = {}, more: Partial<PersonProfile> = {}): PersonDetail => ({
  ...p, skills: [], focusAreas: [], stewardSites: [], mergedFrom: [], history: [], profile: profile(p, more), ...extra,
});
const dashboard = (more: Partial<MembershipDashboard> = {}): MembershipDashboard => ({
  totalActive: 3, byLevel: [], byState: { current: 1, due_soon: 0, overdue: 0, lapsed: 0, waived: 0, lifetime: 0, none: 1, pending: 1 }, newThisMonth: 0, newThisYear: 0,
  dueSoon: [], lapsed: [], pendingList: [{ id: 3, memberNo: 'SAPAA-000003', displayName: 'Cy Roy', nextPayDue: '', email: 'cy@x.test', memberSince: null, levelChangedAt: null }],
  termsNotAcceptedThisYear: 0, noLogin: 0, groups: [], ...more,
});
const level = (code: string, name: string, more: Partial<MembershipLevel> = {}): MembershipLevel => ({ ...DEFAULT_LEVELS[0], code, name, ...more });

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('');
  localStorage.clear();
  mockRole = 'admin';
  mockGroups = false;
  m.listPeople.mockResolvedValue(everyone);
  m.findDuplicates.mockResolvedValue([]);
  m.getSuperUserAccess.mockResolvedValue({ isSuperUser: true, bootstrap: false });
  m.getMergePreview.mockResolvedValue({ groups: [], reports: [] });
  m.getPerson.mockImplementation(async (id: number) => detail(everyone.find((p) => p.id === id)!));
  ma.listLevels.mockResolvedValue(DEFAULT_LEVELS);
  ma.getMembershipDashboard.mockResolvedValue(dashboard());
  ma.listGroups.mockResolvedValue([{ id: 7, name: 'Fen Committee', description: null, kind: 'committee', visibleToMembers: true, archived: false, memberCount: 1 }]);
  ma.listGroupMembers.mockResolvedValue([]);
  ma.getPersonGroups.mockResolvedValue([{ groupId: 7, name: 'Fen Committee', kind: 'committee', role: 'Chair', joinedAt: '2026-01-01' }]);
  ma.getPersonFieldValues.mockResolvedValue([]);
  ma.listNotes.mockResolvedValue([]);
  ma.listFieldDefinitions.mockResolvedValue([]);
});

const openPerson = async (name: RegExp) => {
  render(<PeopleView />);
  fireEvent.click(await screen.findByRole('button', { name }));
  return screen.findByRole('dialog', { name: /./ });
};
const gotoTab = async (sheet: HTMLElement, name: string) => fireEvent.click(await within(sheet).findByRole('tab', { name }));
const reason = (dialog: HTMLElement, text: string) => fireEvent.change(within(dialog).getByLabelText(/^Reason/), { target: { value: text } });

/* ------------------------------------------------------------------ FA-1 */

describe('(1.0.7 FA-1) the merge dialog lets the admin pick each differing field', () => {
  const preview = {
    groups: [
      { group: 'name', label: 'Name', survivor: 'Ann Lee', loser: 'Annie Lee' },
      { group: 'address', label: 'Address', survivor: '1 Elm St, Edmonton', loser: '9 Oak Ave, Calgary' },
    ],
    reports: [],
  };
  const openMerge = async () => {
    m.getMergePreview.mockResolvedValue(preview);
    render(<PeopleView />);
    fireEvent.click(await screen.findByRole('button', { name: /Ann Lee SAPAA-000001/ }));
    const sheet = await screen.findByRole('dialog', { name: /./ });
    await gotoTab(sheet, 'Logins & access');
    fireEvent.click(await within(sheet).findByRole('button', { name: /Merge another person into this one/ }));
    fireEvent.change(await screen.findByLabelText('Find the other person'), { target: { value: 'bob@' } });
    fireEvent.click(screen.getByRole('button', { name: /Bob Ng \(SAPAA-000002\)/ }));
    const dialog = screen.getByRole('dialog', { name: 'Merge Bob Ng into Ann Lee?' });
    await within(dialog).findByRole('group', { name: 'Name' });
    return dialog;
  };

  it('(1.0.7 FA-1) shows both values side by side, defaults to the kept person and sends the choices', async () => {
    m.mergePeople.mockResolvedValue({ success: true, data: { logId: 10 } });
    const dialog = await openMerge();
    expect(m.getMergePreview).toHaveBeenCalledWith(1, 2);
    const name = within(dialog).getByRole('group', { name: 'Name' });
    const keepAnn = within(name).getByRole('radio', { name: 'Name: keep Ann Lee’s value, Ann Lee' });
    const keepBob = within(name).getByRole('radio', { name: 'Name: keep Bob Ng’s value, Annie Lee' });
    expect(keepAnn).toBeChecked();
    expect(keepBob).not.toBeChecked();
    expect(within(dialog).getByText('Every detail stays as it is on Ann Lee.')).toBeInTheDocument();

    fireEvent.click(keepBob);
    expect(keepBob).toBeChecked();
    expect(within(dialog).getByText(/becomes Annie Lee, instead of Ann Lee\./)).toBeInTheDocument();
    expect(within(dialog).queryByText(/Address.*becomes/)).not.toBeInTheDocument();

    reason(dialog, 'Same person');
    fireEvent.change(within(dialog).getByLabelText(/Type MERGE/), { target: { value: 'MERGE' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Merge' }));
    await waitFor(() => expect(m.mergePeople).toHaveBeenCalledWith(1, 2, 'Same person', { name: 'loser', address: 'survivor' }));
    expect(toast).toHaveBeenCalledWith('Bob Ng (SAPAA-000002) merged into Ann Lee (SAPAA-000001).');
  });

  it('(1.0.7 FA-1) can keep or take everything with one button, and resets when the other person is kept instead', async () => {
    const dialog = await openMerge();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Take all of Bob Ng' }));
    expect(within(dialog).getAllByRole('radio', { checked: true }).map((r) => r.getAttribute('aria-label'))).toEqual([
      'Name: keep Bob Ng’s value, Annie Lee',
      'Address: keep Bob Ng’s value, 9 Oak Ave, Calgary',
    ]);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep all of Ann Lee' }));
    expect(within(dialog).getByText('Every detail stays as it is on Ann Lee.')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Take all of Bob Ng' }));
    m.getMergePreview.mockResolvedValue({ groups: [{ group: 'name', label: 'Name', survivor: 'Annie Lee', loser: 'Ann Lee' }], reports: [] });
    fireEvent.click(within(dialog).getByRole('button', { name: /Keep Bob Ng \(SAPAA-000002\) instead/ }));
    expect(await within(dialog).findByRole('radio', { name: 'Name: keep Bob Ng’s value, Annie Lee' })).toBeChecked();
    expect(m.getMergePreview).toHaveBeenLastCalledWith(2, 1);
  });

  it('(1.0.7 FA-1) says when nothing differs, and refuses to merge before the comparison has loaded', async () => {
    let release: (v: unknown) => void = () => {};
    m.getMergePreview.mockReturnValue(new Promise((r) => (release = r)));
    render(<PeopleView />);
    fireEvent.click(await screen.findByRole('button', { name: /Ann Lee SAPAA-000001/ }));
    const sheet = await screen.findByRole('dialog', { name: /./ });
    await gotoTab(sheet, 'Logins & access');
    fireEvent.click(await within(sheet).findByRole('button', { name: /Merge another person into this one/ }));
    fireEvent.change(await screen.findByLabelText('Find the other person'), { target: { value: 'bob@' } });
    fireEvent.click(screen.getByRole('button', { name: /Bob Ng \(SAPAA-000002\)/ }));
    const dialog = screen.getByRole('dialog', { name: 'Merge Bob Ng into Ann Lee?' });
    expect(within(dialog).getByRole('status')).toHaveTextContent('Comparing the two records');
    reason(dialog, 'Same');
    fireEvent.change(within(dialog).getByLabelText(/Type MERGE/), { target: { value: 'MERGE' } });
    expect(within(dialog).getByRole('button', { name: 'Merge' })).toBeDisabled();
    release({ groups: [], reports: [] });
    expect(await within(dialog).findByText(/no different details/)).toBeInTheDocument();
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Merge' })).toBeEnabled());
  });

  it('(1.0.7 FA-1) shows a failed comparison with a retry, and the refusal when the merge is not allowed', async () => {
    m.getMergePreview.mockRejectedValueOnce(new Error('Database down')).mockResolvedValue(preview);
    m.mergePeople.mockResolvedValue({ success: false, error: 'Only a Super-User can merge people.' });
    render(<PeopleView />);
    fireEvent.click(await screen.findByRole('button', { name: /Ann Lee SAPAA-000001/ }));
    const sheet = await screen.findByRole('dialog', { name: /./ });
    await gotoTab(sheet, 'Logins & access');
    fireEvent.click(await within(sheet).findByRole('button', { name: /Merge another person into this one/ }));
    fireEvent.change(await screen.findByLabelText('Find the other person'), { target: { value: 'bob@' } });
    fireEvent.click(screen.getByRole('button', { name: /Bob Ng \(SAPAA-000002\)/ }));
    const dialog = screen.getByRole('dialog', { name: 'Merge Bob Ng into Ann Lee?' });
    expect(await within(dialog).findByText('Database down')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Compare again' }));
    await within(dialog).findByRole('group', { name: 'Name' });
    reason(dialog, 'Same');
    fireEvent.change(within(dialog).getByLabelText(/Type MERGE/), { target: { value: 'MERGE' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Merge' }));
    expect(await within(dialog).findByText('Only a Super-User can merge people.')).toBeInTheDocument();
    expect(toast).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ FA-2 */

describe('(1.0.7 FA-2) Super-User', () => {
  const openLogins = async (name: RegExp) => {
    const sheet = await openPerson(name);
    await gotoTab(sheet, 'Logins & access');
    return sheet;
  };

  it('(1.0.7 FA-2) marks a Super-User in the list and names the role Member, Administrator or Super-User', async () => {
    m.listPeople.mockResolvedValue(everyone);
    m.getPerson.mockImplementation(async (id: number) =>
      id === 1 ? detail(ann, {}, { sirRole: 'super_user' }) : id === 2 ? detail(bob, {}, { sirRole: 'administrator' }) : detail(cy),
    );
    render(<PeopleView />);
    const row = await screen.findByRole('button', { name: /Ann Lee SAPAA-000001/ });
    expect(within(row).getByText('Super-User')).toBeInTheDocument();
    fireEvent.click(row);
    let sheet = await screen.findByRole('dialog', { name: /./ });
    await gotoTab(sheet, 'Logins & access');
    expect(await within(sheet).findByText('Super-User', { selector: 'span' })).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }));
    fireEvent.click(await screen.findByRole('button', { name: /Bob Ng SAPAA-000002/ }));
    sheet = await screen.findByRole('dialog', { name: /./ });
    await gotoTab(sheet, 'Logins & access');
    expect(await within(sheet).findByText('Administrator', { selector: 'span' })).toBeInTheDocument();
  });

  it('(1.0.7 FA-2) a Super-User makes another person a Super-User with a reason, and removes one', async () => {
    m.setSuperUser.mockResolvedValue({ success: true });
    const sheet = await openLogins(/Bob Ng SAPAA-000002/);
    fireEvent.click(await within(sheet).findByRole('button', { name: 'Make Super-User' }));
    const dialog = screen.getByRole('dialog', { name: 'Make Bob Ng a Super-User?' });
    const go = within(dialog).getByRole('button', { name: 'Make Super-User' });
    expect(go).toBeDisabled();
    expect(within(dialog).getByText(/no approved administrator login yet/)).toBeInTheDocument();
    reason(dialog, 'Board decision');
    fireEvent.click(go);
    await waitFor(() => expect(m.setSuperUser).toHaveBeenCalledWith(2, true, 'Board decision'));
    expect(toast).toHaveBeenCalledWith('Bob Ng is now a Super-User.');
  });

  it('(1.0.7 FA-2) removes a Super-User, and shows the refusal from the server', async () => {
    m.getPerson.mockImplementation(async (id: number) => detail(everyone.find((p) => p.id === id)!));
    m.setSuperUser.mockResolvedValue({ success: false, error: 'Only a Super-User can make or remove a Super-User.' });
    const sheet = await openLogins(/Ann Lee SAPAA-000001/);
    fireEvent.click(await within(sheet).findByRole('button', { name: 'Remove Super-User' }));
    const dialog = screen.getByRole('dialog', { name: 'Remove Super-User from Ann Lee?' });
    reason(dialog, 'Stepped down');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove Super-User' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Only a Super-User can make or remove a Super-User.');
    expect(m.setSuperUser).toHaveBeenCalledWith(1, false, 'Stepped down');
  });

  it('(1.0.7 FA-2) during bootstrap any admin can make the first Super-User but cannot remove one', async () => {
    m.getSuperUserAccess.mockResolvedValue({ isSuperUser: false, bootstrap: true });
    m.listPeople.mockResolvedValue([{ ...ann, isSuperUser: false }, bob, cy]);
    const sheet = await openLogins(/Bob Ng SAPAA-000002/);
    expect(await within(sheet).findByRole('button', { name: 'Make Super-User' })).toBeInTheDocument();
    expect(within(sheet).getByText(/No one is a Super-User yet/)).toBeInTheDocument();
    expect(within(sheet).queryByRole('button', { name: /Merge another person/ })).not.toBeInTheDocument();
  });

  it('(1.0.7 FA-2) an admin who is not a Super-User cannot merge, undo a merge, or change Super-Users', async () => {
    m.getSuperUserAccess.mockResolvedValue({ isSuperUser: false, bootstrap: false });
    m.findDuplicates.mockResolvedValue([{ a: bob, b: cy, reasons: ['Same name'] }]);
    const undoable = { id: 9, action: 'merge' as const, person: ann, otherPerson: bob, undoes: null, summary: '1 login', reason: 'Same person', actorEmail: 'a@x.test', actorLabel: null, createdAt: '2026-11-01T10:00:00Z', undoneAt: null, canUndo: true };
    m.getPerson.mockImplementation(async (id: number) => detail(everyone.find((p) => p.id === id)!, id === 1 ? { history: [undoable] } : {}));
    render(<PeopleView />);
    expect(await screen.findByText('A Super-User can merge these')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Review / })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: /Ann Lee SAPAA-000001/ }));
    const sheet = await screen.findByRole('dialog', { name: /./ });
    await gotoTab(sheet, 'Logins & access');
    expect(await within(sheet).findByText('Only a Super-User can merge people.')).toBeInTheDocument();
    expect(within(sheet).getByText('Only a Super-User can make or remove a Super-User.')).toBeInTheDocument();
    expect(within(sheet).queryByRole('button', { name: /Super-User$/ })).not.toBeInTheDocument();
    await gotoTab(sheet, 'History');
    expect(await within(sheet).findByText('Only a Super-User can undo a merge.')).toBeInTheDocument();
    expect(within(sheet).queryByRole('button', { name: /^Undo/ })).not.toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ FA-3 and FA-4 */

describe('(1.0.7 FA-3, FA-4) Membership expires and Renew', () => {
  const openMembership = async (name: RegExp) => {
    const sheet = await openPerson(name);
    await gotoTab(sheet, 'Membership');
    await within(sheet).findByLabelText('Membership type');
    return sheet;
  };

  it('(1.0.7 FA-3) says "Membership expires", takes any date and an optional reason, and shows Waived', async () => {
    m.setMembership.mockResolvedValue({ success: true });
    const sheet = await openMembership(/Ann Lee SAPAA-000001/);
    expect(sheet).not.toHaveTextContent(/Next pay/i);
    const date = within(sheet).getByLabelText('Membership expires');
    expect(date).toHaveAttribute('type', 'date');
    expect(within(sheet).queryByLabelText('Reason')).not.toBeInTheDocument();
    fireEvent.change(date, { target: { value: '2028-06-30' } });
    fireEvent.change(within(sheet).getByLabelText('Reason'), { target: { value: 'Board approved pro bono year' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save membership' }));
    await waitFor(() => expect(m.setMembership).toHaveBeenCalledWith(1, { type: 'paid_annual', nextPayDue: '2028-06-30', waived: false }, 'Board approved pro bono year'));
    expect(toast).toHaveBeenCalledWith('Membership saved.');

    fireEvent.click(within(sheet).getByRole('switch', { name: /^Waived/ }));
    expect(within(sheet).getByLabelText('Membership expires')).toBeDisabled();
  });

  it('(1.0.7 FA-3) shows the refusal when the membership cannot be saved', async () => {
    m.setMembership.mockResolvedValue({ success: false, error: 'The reason must be 500 characters or fewer.' });
    const sheet = await openMembership(/Ann Lee SAPAA-000001/);
    fireEvent.change(within(sheet).getByLabelText('Membership expires'), { target: { value: '2028-06-30' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save membership' }));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('The reason must be 500 characters or fewer.');
  });

  it('(1.0.7 FA-3) lists a membership change in History without an Undo button', async () => {
    const entry = { id: 5, action: 'membership' as const, person: ann, otherPerson: null, undoes: null, summary: 'Expiry 2026-12-31 to 2028-06-30', reason: 'Pro bono', actorEmail: 'a@x.test', actorLabel: null, createdAt: '2026-11-01T10:00:00Z', undoneAt: null, canUndo: false };
    m.getPerson.mockResolvedValue(detail(ann, { history: [entry] }));
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'History');
    expect(await within(sheet).findByText('Changed the membership')).toBeInTheDocument();
    expect(within(sheet).getByText('Expiry 2026-12-31 to 2028-06-30')).toBeInTheDocument();
    expect(within(sheet).getByText(/Cannot be undone/)).toBeInTheDocument();
    expect(within(sheet).queryByRole('button', { name: /^Undo/ })).not.toBeInTheDocument();
  });

  it('(1.0.7 FA-4) computes the Renew date on the Edmonton calendar for each renewal mode', () => {
    const cal = { renewalMode: 'calendar_year' as const, renewalMonths: null, graceDays: 30 };
    // still open: the end of next year
    expect(renewTarget(cal, { nextPayDue: '2026-12-31' }, '2026-11-09')).toBe('2027-12-31');
    // inside the 30 grace days: still open
    expect(renewTarget(cal, { nextPayDue: '2026-10-20' }, '2026-11-09')).toBe('2027-12-31');
    // lapsed or new, before July 1: this year; on or after July 1: next year
    expect(renewTarget(cal, { nextPayDue: '2025-12-31' }, '2026-06-30')).toBe('2026-12-31');
    expect(renewTarget(cal, { nextPayDue: null }, '2026-07-01')).toBe('2027-12-31');
    // months: counted from today or the expiry, whichever is later
    const months = { renewalMode: 'months' as const, renewalMonths: 6, graceDays: 30 };
    expect(renewTarget(months, { nextPayDue: '2026-12-31' }, '2026-11-09')).toBe('2027-06-30');
    expect(renewTarget(months, { nextPayDue: null }, '2026-08-31')).toBe('2027-02-28');
    // never: nothing to renew
    expect(renewTarget({ renewalMode: 'never', renewalMonths: null, graceDays: 30 }, { nextPayDue: null }, '2026-11-09')).toBeNull();
  });

  it('(1.0.7 FA-4) puts the target date on the Renew button, and renews', async () => {
    ma.renewMembership.mockResolvedValue({ success: true, data: { nextPayDue: '2027-12-31' } });
    const sheet = await openMembership(/Ann Lee SAPAA-000001/);
    const button = within(sheet).getByRole('button', { name: 'Renew to Dec 31, 2027' });
    expect(within(sheet).getByText(/Renew ends the membership on Dec 31/)).toBeInTheDocument();
    fireEvent.click(button);
    await waitFor(() => expect(ma.renewMembership).toHaveBeenCalledWith(1));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.stringMatching(/^Renewed\. Membership now expires .*2027/)));
  });

  it('(1.0.7 FA-4) offers no Renew for a level that never expires', async () => {
    ma.listLevels.mockResolvedValue([level('lifetime', 'Lifetime', { renewalMode: 'never', renewalMonths: null })]);
    m.getPerson.mockResolvedValue(detail(person(4, 'Dee Fox', { membership: { type: 'lifetime', nextPayDue: null, waived: false, state: 'lifetime' } })));
    m.listPeople.mockResolvedValue([ann, person(4, 'Dee Fox')]);
    const sheet = await openMembership(/Dee Fox SAPAA-000004/);
    expect(within(sheet).queryByRole('button', { name: /^Renew/ })).not.toBeInTheDocument();
    expect(within(sheet).getByText('Lifetime never expires, so there is no expiry date.')).toBeInTheDocument();
  });

  it('(1.0.7 FA-4) the level editor offers Calendar year, Every N months and Never, and saves the mode', async () => {
    ma.saveLevel.mockResolvedValue({ success: true, data: { code: 'student' } });
    render(<MembershipSettings />);
    fireEvent.click(await screen.findByRole('button', { name: 'New level' }));
    const dialog = screen.getByRole('dialog', { name: 'New level' });
    const calendar = within(dialog).getByRole('radio', { name: /Calendar year/ });
    expect(calendar).toBeChecked();
    expect(within(dialog).queryByLabelText(/Renews every/)).not.toBeInTheDocument();
    expect(within(dialog).getByRole('group', { name: 'Preview' })).toHaveTextContent('Ends every Dec 31');
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Student' } });
    fireEvent.click(within(dialog).getByRole('radio', { name: /Every N months/ }));
    fireEvent.change(within(dialog).getByLabelText(/Renews every/), { target: { value: '0' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save level' }));
    expect(await within(dialog).findByText('Enter a whole number of months from 1 to 120.')).toBeInTheDocument();
    expect(ma.saveLevel).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('radio', { name: /Calendar year/ }));
    expect(within(dialog).queryByLabelText(/Renews every/)).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save level' }));
    await waitFor(() => expect(ma.saveLevel).toHaveBeenCalledWith(expect.objectContaining({ code: 'student', renewalMode: 'calendar_year', renewalMonths: null, graceDays: 30 })));
  });

  it('(1.0.7 FA-4) shows a refused level save', async () => {
    ma.saveLevel.mockResolvedValue({ success: false, error: 'A level with this code already exists.' });
    render(<MembershipSettings />);
    fireEvent.click(await screen.findByRole('button', { name: 'New level' }));
    const dialog = screen.getByRole('dialog', { name: 'New level' });
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Student' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save level' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('A level with this code already exists.');
  });

  it('(1.0.7 FA-5) groups Invited guest and GoA staff under "GoA and Guest" in the level picker', async () => {
    const sheet = await openMembership(/Bob Ng SAPAA-000002/);
    const group = within(sheet).getByRole('group', { name: 'GoA and Guest' });
    expect(within(group).getAllByRole('option').map((o) => o.textContent)).toEqual(['Invited guest', 'GoA staff']);
  });
});

/* ------------------------------------------------------------------ FA-5 */

describe('(1.0.7 FA-5) Pending membership', () => {
  it('(1.0.7 FA-5) shows a Pending chip in the list and a Pending tile that filters, then the Pending follow-up tab', async () => {
    render(<PeopleView />);
    const tile = await screen.findByRole('button', { name: 'Pending approval: 1' });
    const cyRow = screen.getByRole('button', { name: /Cy Roy SAPAA-000003/ });
    expect(within(cyRow).getByText('Pending')).toBeInTheDocument();
    fireEvent.click(tile);
    expect(tile).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Membership')).toHaveValue('pending');
    await waitFor(() => expect(screen.queryByRole('button', { name: /Ann Lee SAPAA-000001/ })).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Pending (1)' }));
    const list = screen.getByRole('list', { name: 'Pending' });
    expect(list).toHaveTextContent('Cy Roy');
    expect(list).toHaveTextContent('cy@x.test, no expiry date yet');
  });

  it('(1.0.7 FA-5) approves a pending membership with an optional note', async () => {
    m.approveMembership.mockResolvedValue({ success: true });
    const sheet = await openPerson(/Cy Roy SAPAA-000003/);
    await gotoTab(sheet, 'Membership');
    const region = await within(sheet).findByRole('region', { name: 'Pending' });
    fireEvent.change(within(region).getByLabelText('Note'), { target: { value: 'Welcome' } });
    fireEvent.click(within(region).getByRole('button', { name: 'Approve membership' }));
    await waitFor(() => expect(m.approveMembership).toHaveBeenCalledWith(3, 'Welcome'));
    expect(toast).toHaveBeenCalledWith('Membership approved.');
  });

  it('(1.0.7 FA-5) shows the refusal inline when the terms are missing', async () => {
    m.approveMembership.mockResolvedValue({ success: false, error: 'Record this year’s terms before approving.' });
    const sheet = await openPerson(/Cy Roy SAPAA-000003/);
    await gotoTab(sheet, 'Membership');
    fireEvent.click(await within(sheet).findByRole('button', { name: 'Approve membership' }));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('Record this year’s terms before approving.');
    expect(toast).not.toHaveBeenCalled();
    expect(m.approveMembership).toHaveBeenCalledWith(3);
  });

  it('(1.0.7 FA-5) offers no approval for a membership that is not pending', async () => {
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Membership');
    await within(sheet).findByLabelText('Membership type');
    expect(within(sheet).queryByRole('button', { name: 'Approve membership' })).not.toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ FA-6 */

describe('(1.0.7 FA-6) the Other option', () => {
  const field = (more: Partial<CustomFieldDefinition> = {}): CustomFieldDefinition => ({
    id: 4, key: 'important', label: 'Important to me', helpText: null, fieldType: 'multi_select', options: ['Grazing', 'Vandalism'], required: false, visibility: 'member',
    memberEditable: true, allowOther: true, appliesTo: null, sortOrder: 4, archived: false, ...more,
  });
  function Harness({ def, start }: { def: CustomFieldDefinition; start: CustomFieldScalar }) {
    const [value, setValue] = React.useState<CustomFieldScalar>(start);
    return (
      <>
        <CustomFieldInput def={def} value={value} onChange={setValue} />
        <output aria-label="value">{JSON.stringify(value)}</output>
      </>
    );
  }

  it('(1.0.7 FA-6) a multiple-choice field keeps ticked options and adds one "Other: text"', () => {
    render(<Harness def={field()} start={['Grazing']} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Other' }));
    const text = screen.getByLabelText('Important to me: describe your other answer');
    expect(screen.getByText(/An empty Other is not saved/)).toBeInTheDocument();
    fireEvent.change(text, { target: { value: 'Beaver dams' } });
    expect(screen.getByLabelText('value')).toHaveTextContent('["Grazing","Other: Beaver dams"]');
    expect(text).toHaveAttribute('maxlength', '80');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Other' }));
    expect(screen.getByLabelText('value')).toHaveTextContent('["Grazing"]');
    expect(screen.queryByLabelText('Important to me: describe your other answer')).not.toBeInTheDocument();
  });

  it('(1.0.7 FA-6) a single-choice field offers Other in the list and stores "Other: text"', () => {
    render(<Harness def={field({ fieldType: 'select' })} start="" />);
    const select = screen.getByLabelText('Important to me');
    fireEvent.change(select, { target: { value: '__other__' } });
    fireEvent.change(screen.getByLabelText('Important to me: describe your other answer'), { target: { value: 'Wetlands' } });
    expect(screen.getByLabelText('value')).toHaveTextContent('"Other: Wetlands"');
    fireEvent.change(select, { target: { value: 'Vandalism' } });
    expect(screen.getByLabelText('value')).toHaveTextContent('"Vandalism"');
    expect(screen.queryByLabelText('Important to me: describe your other answer')).not.toBeInTheDocument();
  });

  it('(1.0.7 FA-6) a field that does not allow Other shows no Other choice, and an empty Other saves nothing', () => {
    const { unmount } = render(<Harness def={field({ allowOther: false })} start={[]} />);
    expect(screen.queryByRole('checkbox', { name: 'Other' })).not.toBeInTheDocument();
    unmount();
    render(<Harness def={field()} start={[]} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Other' }));
    expect(screen.getByLabelText('value')).toHaveTextContent('[]');
  });

  it('(1.0.7 R-F14) choosing Other with no text refuses the save and keeps the stored single-choice answer', async () => {
    ma.getPersonFieldValues.mockResolvedValue([{ field: field({ fieldType: 'select' }), value: 'Grazing', updatedAt: null }]);
    ma.setPersonFieldValues.mockResolvedValue({ success: true });
    const sheet = await openPerson(/Bob Ng SAPAA-000002/);
    await gotoTab(sheet, 'Profile');
    const form = await within(sheet).findByRole('form', { name: 'More details' });
    fireEvent.change(within(form).getByLabelText('Important to me'), { target: { value: '__other__' } });
    expect(within(form).getByLabelText('Important to me: describe your other answer')).toHaveValue('');
    fireEvent.click(within(form).getByRole('button', { name: 'Save details' }));
    expect(await within(form).findByRole('alert')).toHaveTextContent('Type your Other answer, up to 80 characters.');
    expect(ma.setPersonFieldValues).not.toHaveBeenCalled();
    // Not chosen is still the explicit way to clear an optional answer.
    fireEvent.change(within(form).getByLabelText('Important to me'), { target: { value: '' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Save details' }));
    await waitFor(() => expect(ma.setPersonFieldValues).toHaveBeenCalledWith(2, [{ fieldId: 4, value: null }]));
  });

  it('(1.0.7 FA-6) the person sheet saves an Other answer, and shows the server refusal', async () => {
    ma.getPersonFieldValues.mockResolvedValue([{ field: field(), value: ['Other: Beaver dams'], updatedAt: null }]);
    ma.setPersonFieldValues.mockResolvedValue({ success: false, error: 'Important to me: the other answer must be 80 characters or fewer.' });
    const sheet = await openPerson(/Bob Ng SAPAA-000002/);
    await gotoTab(sheet, 'Profile');
    const form = await within(sheet).findByRole('form', { name: 'More details' });
    expect(within(form).getByRole('checkbox', { name: 'Other' })).toBeChecked();
    fireEvent.click(within(form).getByRole('checkbox', { name: 'Grazing' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Save details' }));
    expect(await within(form).findByRole('alert')).toHaveTextContent('Important to me: the other answer must be 80 characters or fewer.');
    expect(ma.setPersonFieldValues).toHaveBeenCalledWith(2, [{ fieldId: 4, value: ['Other: Beaver dams', 'Grazing'] }]);
  });

  it('(1.0.7 FA-6) the field editor has an Allow Other switch that the live preview follows, and saves it', async () => {
    ma.listFieldDefinitions.mockResolvedValue([field({ allowOther: false })]);
    ma.saveFieldDefinition.mockResolvedValue({ success: true, data: { id: 4 } });
    render(<MembershipSettings />);
    fireEvent.click(await screen.findByRole('tab', { name: 'Custom fields' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Important to me' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Important to me' });
    const preview = within(dialog).getByRole('group', { name: 'Preview' });
    expect(within(preview).queryByRole('checkbox', { name: 'Other' })).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('switch', { name: /Let people answer “Other”/ }));
    expect(within(preview).getByRole('checkbox', { name: 'Other' })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save field' }));
    await waitFor(() => expect(ma.saveFieldDefinition).toHaveBeenCalledWith(expect.objectContaining({ id: 4, allowOther: true })));
  });
});

/* ------------------------------------------------------------------ FA-7 */

describe('(1.0.7 FA-7) the share toggle is gone', () => {
  it('(1.0.7 FA-7) the admin Profile tab has no roster sharing switch', async () => {
    const sheet = await openPerson(/Bob Ng SAPAA-000002/);
    await gotoTab(sheet, 'Profile');
    await within(sheet).findByLabelText('Nickname');
    expect(within(sheet).queryByText(/Show my emails and phones/)).not.toBeInTheDocument();
    expect(within(sheet).queryByRole('switch')).not.toBeInTheDocument();
    expect(within(sheet).getByText(/Approved members see your emails and phones/)).toBeInTheDocument();
  });

  it('(1.0.7 FA-7) saving a profile never sends the share flag', async () => {
    m.updatePersonProfile.mockResolvedValue({ success: true });
    const sheet = await openPerson(/Bob Ng SAPAA-000002/);
    await gotoTab(sheet, 'Profile');
    fireEvent.change(await within(sheet).findByLabelText('Nickname'), { target: { value: 'Bobby' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(m.updatePersonProfile).toHaveBeenCalled());
    expect(m.updatePersonProfile.mock.calls[0][1]).not.toHaveProperty('shareContactWithMembers');
  });
});

/* ------------------------------------------------------------------ FA-8 */

describe('(1.0.7 FA-8) Profile incomplete', () => {
  it('(1.0.7 FA-8) puts a chip on rows with a missing detail, and a filter that shows only those', async () => {
    render(<PeopleView />);
    const bobRow = await screen.findByRole('button', { name: /Bob Ng SAPAA-000002/ });
    expect(within(bobRow).getByText('Profile incomplete')).toBeInTheDocument();
    expect(within(screen.getByRole('button', { name: /Ann Lee SAPAA-000001/ })).queryByText('Profile incomplete')).not.toBeInTheDocument();
    const filter = screen.getByRole('button', { name: 'Profile incomplete', pressed: false });
    fireEvent.click(filter);
    expect(filter).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(screen.queryByRole('button', { name: /Ann Lee SAPAA-000001/ })).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: /Bob Ng SAPAA-000002/ })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Showing 1 of 3');
    fireEvent.click(filter);
    expect(await screen.findByRole('button', { name: /Ann Lee SAPAA-000001/ })).toBeInTheDocument();
  });

  it('(1.0.7 FA-8) the dashboard counts them and the tile applies the same filter', async () => {
    render(<PeopleView />);
    const tile = await screen.findByRole('button', { name: 'Profile incomplete: 1' });
    fireEvent.click(tile);
    expect(tile).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(screen.queryByRole('button', { name: /Ann Lee SAPAA-000001/ })).not.toBeInTheDocument());
  });

  it('(1.0.7 FA-8) the person sheet names what is missing and links to the tabs, and shows nothing when complete', async () => {
    const sheet = await openPerson(/Bob Ng SAPAA-000002/);
    const banner = await within(sheet).findByRole('region', { name: 'Profile incomplete' });
    expect(banner).toHaveTextContent('Missing: Street address, City.');
    fireEvent.click(within(banner).getByRole('button', { name: 'Open Profile' }));
    expect(within(sheet).getByRole('tab', { name: 'Profile' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }));
    fireEvent.click(await screen.findByRole('button', { name: /Ann Lee SAPAA-000001/ }));
    const complete = await screen.findByRole('dialog', { name: /./ });
    await within(complete).findByRole('tab', { name: 'Overview' });
    expect(within(complete).queryByRole('region', { name: 'Profile incomplete' })).not.toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ FA-9 */

describe('(1.0.7 FA-9) groups are hidden while they are switched off', () => {
  it('(1.0.7 FA-9) People has no group filter, no group bulk actions and no groups on the person sheet', async () => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee SAPAA-000001/ });
    expect(screen.queryByLabelText('Group')).not.toBeInTheDocument();
    expect(ma.listGroups).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Ann Lee SAPAA-000001' }));
    const bar = screen.getByRole('region', { name: 'Actions for selected people' });
    expect(within(bar).getByRole('button', { name: 'Set level' })).toBeEnabled();
    expect(within(bar).queryByRole('button', { name: 'Add to group' })).not.toBeInTheDocument();
    expect(within(bar).queryByRole('button', { name: 'Remove from group' })).not.toBeInTheDocument();
    expect(ma.getPersonGroups).not.toHaveBeenCalled();
  });

  it('(1.0.7 FA-9) the person Overview shows no Groups row', async () => {
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await within(sheet).findByText('SIR-SAPAA role');
    expect(within(sheet).queryByText('Groups')).not.toBeInTheDocument();
  });

  it('(1.0.7 FA-9) Membership settings has no Groups tab', async () => {
    render(<MembershipSettings />);
    await screen.findByRole('tab', { name: 'Levels' });
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Levels', 'Custom fields']);
  });

  it('(1.0.7 FA-9) turning groups on brings the filter and the tab back', async () => {
    mockGroups = true;
    render(<PeopleView />);
    expect(await screen.findByLabelText('Group')).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ FA-10 */

describe('(1.0.7 FA-10) the mailing-list import', () => {
  const csv = 'LAST NAME,FIRST NAME,E-MAIL,AREA/ORG,2025,Comments,2026\nLee,Ann,ann@x.test,Elk Island,y,Board member,(Board)\n';
  const file = () => {
    const f = new File([csv], 'mailing.csv', { type: 'text/csv' });
    Object.defineProperty(f, 'text', { value: async () => csv });
    return f;
  };
  const columns = ['LAST NAME', 'FIRST NAME', 'E-MAIL', 'AREA/ORG', '2025', 'Comments', '2026'];
  const auto = { 0: 'last_name', 1: 'first_name', 2: 'email', 3: 'field:area_org', 4: 'membership_year:2025', 5: 'note', 6: 'membership_year:2026' };
  const open = async () => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.click(screen.getByRole('button', { name: 'Import CSV' }));
    const dialog = screen.getByRole('dialog', { name: 'Import people from CSV' });
    fireEvent.change(within(dialog).getByLabelText('CSV file'), { target: { files: [file()] } });
    await within(dialog).findByRole('heading', { name: 'Match the columns' });
    return dialog;
  };

  it('(1.0.7 FA-10) offers the new targets and shows the detected year columns, then each row’s effects', async () => {
    ma.previewImport.mockResolvedValueOnce({ success: true, data: { columns, mapping: auto, rows: [], totalRows: 1 } }).mockResolvedValueOnce({
      success: true,
      data: {
        columns, mapping: auto, totalRows: 1,
        rows: [{
          row: 1, values: { last_name: 'Lee', first_name: 'Ann', email: 'ann@x.test', 'field:area_org': 'Elk Island', 'membership_year:2025': 'y', note: 'Board member', 'membership_year:2026': '(Board)' },
          errors: [], duplicates: [], suggested: 'create',
          effects: ['Membership expires 2026-12-31', 'Level Paid annual', 'Note: 2026: (Board)', 'Note: Imported comment: Board member'],
        }],
      },
    });
    const dialog = await open();
    const year = within(dialog).getByLabelText('2025 goes to');
    expect(year).toHaveValue('membership_year:2025');
    expect(within(year).getByRole('option', { name: 'Membership year 2025' })).toBeInTheDocument();
    expect(within(dialog).getByLabelText('AREA/ORG goes to')).toHaveValue('field:area_org');
    expect(within(within(dialog).getByLabelText('Comments goes to')).getByRole('option', { name: 'Comment (saved as a private note)' })).toBeInTheDocument();
    expect(within(dialog).getAllByText('Detected')).toHaveLength(7);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Preview rows' }));
    await within(dialog).findByRole('heading', { name: 'Check the rows' });
    const effects = within(dialog).getByRole('list', { name: 'What importing row 1 will do' });
    expect(within(effects).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Membership expires 2026-12-31', 'Level Paid annual', 'Note: 2026: (Board)', 'Note: Imported comment: Board member',
    ]);
    expect(within(dialog).getByText('Membership year 2025')).toBeInTheDocument();
    expect(within(dialog).getByText('Area or organization')).toBeInTheDocument();
  });

  it('(1.0.7 FA-10) shows no effects for a row with a problem, and a refused preview', async () => {
    ma.previewImport.mockResolvedValueOnce({ success: true, data: { columns, mapping: auto, rows: [], totalRows: 1 } }).mockResolvedValueOnce({
      success: true,
      data: { columns, mapping: auto, totalRows: 1, rows: [{ row: 1, values: { last_name: 'Lee' }, errors: ['Enter a first or last name.'], duplicates: [], suggested: 'skip', effects: ['Membership expires 2026-12-31'] }] },
    });
    const dialog = await open();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Preview rows' }));
    await within(dialog).findByRole('heading', { name: 'Check the rows' });
    expect(within(dialog).getByText('Enter a first or last name.')).toBeInTheDocument();
    expect(within(dialog).queryByRole('list', { name: /What importing row 1 will do/ })).not.toBeInTheDocument();

    ma.previewImport.mockResolvedValue({ success: false, error: 'Column 5: a year must be between 2000 and 2100.' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Back' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Preview rows' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('a year must be between 2000 and 2100.');
  });
});
