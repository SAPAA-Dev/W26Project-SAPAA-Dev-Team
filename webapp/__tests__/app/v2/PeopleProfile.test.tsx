import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import PeopleView from '@/app/v2/_components/admin/PeopleView';
import { invalidate } from '@/app/v2/_lib/useApi';
import { downloadFile, toast } from '@/app/v2/_components/admin/shared';
import { leapYears } from '@/app/v2/_components/people/ProfileEditor';
import * as actions from '@/utils/person-actions';
import * as membershipActions from '@/utils/membership-actions';
import { DEFAULT_LEVELS } from '@/app/v2/_components/people/levels';
import { edmontonToday } from '@/lib/dates';
import type { PersonDetail, PersonProfile, PersonSummary } from '@/lib/personTypes';

let mockRole = 'admin';
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }), usePathname: () => '/v2/admin/people', useSearchParams: () => new URLSearchParams() }));
jest.mock('@/app/v2/_components/people/Certificates', () => ({ Certificates: () => null }));
jest.mock('@/app/v2/_components/sites/PhotoHero', () => ({ __esModule: true, default: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
jest.mock('@/lib/api/v1/client', () => ({ ...jest.requireActual('@/lib/api/v1/client'), api: { me: () => Promise.resolve({ userId: 'u0', role: mockRole }) } }));
jest.mock('@/app/v2/_components/admin/shared', () => ({ ...jest.requireActual('@/app/v2/_components/admin/shared'), toast: jest.fn(), downloadFile: jest.fn() }));
// T01: People also lists logins waiting for approval; none here.
jest.mock('@/utils/admin-actions', () => ({ getAllUsers: async () => [], decideAccessRequest: jest.fn() }));
jest.mock('@/utils/person-actions', () => {
  const names = [
    'listPeople', 'getPerson', 'findDuplicates', 'getSuperUserAccess', 'getMergePreview', 'approveMembership', 'setSuperUser', 'mergePeople', 'detachLogin', 'countReportsByEmail', 'assignReportsByEmail', 'undoIdentityAction',
    'checkNewPerson', 'createPerson', 'branchPerson', 'updatePersonProfile', 'setPersonEmails', 'setPersonPhones', 'setMembership', 'recordTermsAcceptance',
    'countReportsByName', 'assignReportsByName', 'setPersonPhoto', 'removePersonPhoto', 'exportRosterCsv',
  ];
  return Object.fromEntries(names.map((n) => [n, jest.fn()]));
});
const m = actions as unknown as Record<keyof typeof actions, jest.Mock>;
jest.mock('@/utils/membership-actions', () =>
  Object.fromEntries(
    ['listLevels', 'getMembershipDashboard', 'listGroups', 'listGroupMembers', 'getPersonGroups', 'getPersonFieldValues', 'setPersonFieldValues', 'listNotes', 'renewMembership', 'bulkAction', 'exportPeopleCsv', 'previewImport', 'commitImport', 'listFieldDefinitions', 'addNote', 'updateNote', 'deleteNote']
      .map((n) => [n, jest.fn()]),
  ),
);
const ma = membershipActions as unknown as Record<string, jest.Mock>;

const login = (authUserId: string, email: string, approved = true, primary = true, role: 'admin' | 'steward' = 'steward') => ({ authUserId, email, approved, role, primary, lastSignInAt: '2026-10-01T10:00:00Z' });
const person = (id: number, displayName: string, logins: PersonSummary['logins'], extra: Partial<PersonSummary> = {}): PersonSummary => ({
  id, memberNo: `SAPAA-00000${id}`, displayName, logins, contactEmail: null, stewardSiteCount: 1, reportCount: 3, activityPoints: 5, mergedInto: null, createdAt: '2026-01-01',
  personType: 'individual', membership: { type: null, nextPayDue: null, waived: false, state: 'none' }, isSuperUser: false, missingRequired: [], ...extra,
});
const profile = (p: PersonSummary, more: Partial<PersonProfile> = {}): PersonProfile => ({
  personType: p.personType, firstName: null, lastName: null, otherNames: null, nickname: null, pronouns: null, preferredLogin: null,
  emails: [{ id: 1, email: 'ann@x.test', label: null, isPrimary: true }], phones: [],
  address: { street: null, city: null, province: null, postalCode: null, country: null }, nearestLeapYear: null, biography: null, photoUrl: null,
  emergencyContact: { name: null, relationship: null, phone: null, notes: null }, membership: p.membership, termsAcceptances: [], acceptedTermsThisYear: false,
  shareContactWithMembers: false, sirRole: 'member', branchedFrom: null, branches: [], ...more,
});
const ann = person(1, 'Ann Lee', [login('u1', 'ann@x.test'), login('u2', 'ann.old@x.test', false, false)], { reportCount: 4 });
const mo = person(5, 'Moved Mo', [], { reportCount: 0 });
const acme = person(6, 'Acme Club', [login('u6', 'acme@x.test')], { personType: 'organization', membership: { type: 'paid_annual', nextPayDue: '2026-01-01', waived: false, state: 'overdue' } });
const home = person(7, 'Wong Household', [login('u7', 'wong@x.test')], { personType: 'household', membership: { type: 'lifetime', nextPayDue: null, waived: false, state: 'lifetime' } });
const everyone = [ann, mo, acme, home];
const detail = (p: PersonSummary, more: Partial<PersonProfile> = {}, extra: Partial<PersonDetail> = {}): PersonDetail => ({
  ...p, skills: ['Botany'], focusAreas: [], stewardSites: [{ siteId: 5, name: 'Park' }], mergedFrom: [], history: [], profile: profile(p, more), ...extra,
});
const fresh = person(9, 'Ann Jr', [], {});

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('');
  mockRole = 'admin';
  ma.listLevels.mockResolvedValue(DEFAULT_LEVELS);
  ma.getMembershipDashboard.mockResolvedValue(null);
  ma.listGroups.mockResolvedValue([]);
  ma.listGroupMembers.mockResolvedValue([]);
  ma.getPersonGroups.mockResolvedValue([]);
  ma.getPersonFieldValues.mockResolvedValue([]);
  ma.listNotes.mockResolvedValue([]);
  ma.listFieldDefinitions.mockResolvedValue([]);
  m.listPeople.mockResolvedValue(everyone);
  m.findDuplicates.mockResolvedValue([]);
  m.getSuperUserAccess.mockResolvedValue({ isSuperUser: true, bootstrap: false });
  m.getMergePreview.mockResolvedValue({ groups: [] });
  m.getPerson.mockImplementation(async (id: number) => {
    const p = [...everyone, fresh].find((x) => x.id === id);
    return p ? detail(p) : null;
  });
});

const openPerson = async (name: RegExp) => {
  render(<PeopleView />);
  fireEvent.click(await screen.findByRole('button', { name }));
  return screen.findByRole('dialog', { name: /./ });
};
const gotoTab = async (sheet: HTMLElement, name: string) => fireEvent.click(await within(sheet).findByRole('tab', { name }));
const reason = (dialog: HTMLElement, text: string) => fireEvent.change(within(dialog).getByLabelText(/^Reason/), { target: { value: text } });
const alertText = async (root: HTMLElement) => (await within(root).findByRole('alert')).textContent;

describe('(1.0.7 F016a) person type, badges and filters', () => {
  it('(1.0.7 F016a) shows a type badge and a membership chip on every row, and filters by them', async () => {
    render(<PeopleView />);
    const acmeRow = await screen.findByRole('button', { name: /Acme Club/ });
    expect(within(acmeRow).getByText('Organization')).toBeInTheDocument();
    expect(within(acmeRow).getByText('Overdue')).toBeInTheDocument();
    expect(within(screen.getByRole('button', { name: /Wong Household/ })).getByText('Lifetime', { selector: 'span' })).toBeInTheDocument();
    expect(within(screen.getByRole('button', { name: /Ann Lee/ })).getByText('No membership')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'organization' } });
    expect(screen.getByRole('button', { name: /Acme Club/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ann Lee/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    fireEvent.change(screen.getByLabelText('Membership'), { target: { value: 'lifetime' } });
    expect(screen.queryByRole('button', { name: /Acme Club/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Wong Household/ })).toBeInTheDocument();
  });

  it('(1.0.7 F016a) filters to people with no login, and says when nothing matches', async () => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.click(screen.getByRole('button', { name: 'No login' }));
    expect(screen.getByRole('button', { name: /Moved Mo/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ann Lee/ })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Showing 1 of 4');
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'household' } });
    expect(await screen.findByText('No one matches these filters')).toBeInTheDocument();
  });
});

describe('(1.0.7 F016c) new person with a duplicate check', () => {
  const fill = (dialog: HTMLElement, name: string, why = 'Moved to Ontario in 2019') => {
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: name } });
    reason(dialog, why);
  };
  const open = async () => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.click(screen.getByRole('button', { name: 'New person' }));
    return screen.getByRole('dialog', { name: 'New person' });
  };

  it('(1.0.7 F016c) creates a person with no login when nothing looks like a duplicate', async () => {
    m.checkNewPerson.mockResolvedValue([]);
    m.createPerson.mockResolvedValue({ success: true, data: { id: 9, memberNo: 'SAPAA-000009' } });
    const dialog = await open();
    expect(dialog).toHaveTextContent('someone who moved away or has died');
    expect(within(dialog).getByRole('button', { name: 'Create person' })).toBeDisabled();
    fireEvent.click(within(dialog).getByRole('radio', { name: /Household/ }));
    fill(dialog, 'Ann Jr');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create person' }));
    await waitFor(() => expect(m.createPerson).toHaveBeenCalledWith({ displayName: 'Ann Jr', personType: 'household', reason: 'Moved to Ontario in 2019' }));
    expect(m.checkNewPerson).toHaveBeenCalledWith({ displayName: 'Ann Jr' });
    expect(toast).toHaveBeenCalledWith('Ann Jr created with member number SAPAA-000009.');
    expect(await screen.findByText('SAPAA member number SAPAA-000009')).toBeInTheDocument();
  });

  it('(1.0.7 F016c) shows likely duplicates before creating, and creates only after "Create anyway"', async () => {
    m.checkNewPerson.mockResolvedValue([ann]);
    m.createPerson.mockResolvedValue({ success: true, data: { id: 9, memberNo: 'SAPAA-000009' } });
    const dialog = await open();
    fill(dialog, 'Ann Lee');
    fireEvent.change(within(dialog).getByLabelText('Email'), { target: { value: 'ann@x.test' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create person' }));
    expect(await within(dialog).findByText('This may already be someone on the list')).toBeInTheDocument();
    expect(within(dialog).getByText('Ann Lee (SAPAA-000001)')).toBeInTheDocument();
    expect(m.checkNewPerson).toHaveBeenCalledWith({ displayName: 'Ann Lee', email: 'ann@x.test' });
    expect(m.createPerson).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create anyway' }));
    await waitFor(() => expect(m.createPerson).toHaveBeenCalledWith(expect.objectContaining({ displayName: 'Ann Lee', email: 'ann@x.test', personType: 'individual' })));
  });

  it('(1.0.7 F016c) lets an admin open the matching person instead', async () => {
    m.checkNewPerson.mockResolvedValue([ann]);
    const dialog = await open();
    fill(dialog, 'Ann Lee');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create person' }));
    fireEvent.click(await within(dialog).findByRole('button', { name: 'Open Ann Lee (SAPAA-000001)' }));
    expect(await screen.findByText('SAPAA member number SAPAA-000001')).toBeInTheDocument();
    expect(m.createPerson).not.toHaveBeenCalled();
  });

  it('(1.0.7 F016c) shows the server refusal and a failed duplicate check', async () => {
    m.checkNewPerson.mockRejectedValueOnce(new Error('Only admins can do this.')).mockResolvedValue([]);
    m.createPerson.mockResolvedValue({ success: false, error: 'A person with this email already exists.' });
    const dialog = await open();
    fill(dialog, 'Zed Zee');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create person' }));
    expect(await alertText(dialog)).toBe('Only admins can do this.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create person' }));
    await waitFor(() => expect(alertText(dialog)).resolves.toBe('A person with this email already exists.'));
    expect(toast).not.toHaveBeenCalled();
  });
});

describe('(1.0.7 F016b) branching a new Person', () => {
  const openBranch = async () => {
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Branches');
    fireEvent.click(await within(sheet).findByRole('button', { name: /Branch a new Person/ }));
    return screen.getByRole('dialog', { name: 'Branch a new Person from Ann Lee' });
  };

  it('(1.0.7 F016b) branches a new person with a login picker and a reason', async () => {
    m.branchPerson.mockResolvedValue({ success: true, data: { id: 9, memberNo: 'SAPAA-000009' } });
    const dialog = await openBranch();
    const go = within(dialog).getByRole('button', { name: 'Branch new Person' });
    expect(go).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText(/New Person’s name/), { target: { value: 'Ann Jr' } });
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'ann.old@x.test' }));
    reason(dialog, 'Ann’s daughter has her own membership');
    fireEvent.click(go);
    await waitFor(() =>
      expect(m.branchPerson).toHaveBeenCalledWith(1, { displayName: 'Ann Jr', personType: 'individual', loginIds: ['u2'], reason: 'Ann’s daughter has her own membership' }),
    );
    expect(toast).toHaveBeenCalledWith('Ann Jr branched from Ann Lee with member number SAPAA-000009.');
    expect(await screen.findByText('SAPAA member number SAPAA-000009')).toBeInTheDocument();
  });

  it('(1.0.7 F016b) shows the refusal from the server', async () => {
    m.branchPerson.mockResolvedValue({ success: false, error: 'A merged person cannot be branched.' });
    const dialog = await openBranch();
    fireEvent.change(within(dialog).getByLabelText(/New Person’s name/), { target: { value: 'Ann Jr' } });
    reason(dialog, 'Own membership');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Branch new Person' }));
    expect(await alertText(dialog)).toBe('A merged person cannot be branched.');
    expect(toast).not.toHaveBeenCalled();
  });

  it('(1.0.7 F016b) lists where a person branched from and who branched from them', async () => {
    m.getPerson.mockResolvedValue(
      detail(ann, { branchedFrom: { id: 7, memberNo: 'SAPAA-000007', displayName: 'Wong Household' }, branches: [{ id: 9, memberNo: 'SAPAA-000009', displayName: 'Ann Jr' }] }),
    );
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Branches');
    expect(await within(sheet).findByRole('button', { name: 'Open Wong Household (SAPAA-000007)' })).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: 'Open Ann Jr (SAPAA-000009)' })).toBeInTheDocument();
  });
});

describe('(1.0.7 F016d) the Profile tab edits every Annex attribute', () => {
  const openProfile = async () => {
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Profile');
    await within(sheet).findByLabelText('Nickname');
    return sheet;
  };

  it('(1.0.7 F016d) saves details, a second primary email and a phone', async () => {
    m.updatePersonProfile.mockResolvedValue({ success: true });
    m.setPersonEmails.mockResolvedValue({ success: true });
    m.setPersonPhones.mockResolvedValue({ success: true });
    const sheet = await openProfile();
    expect(within(sheet).getByRole('button', { name: 'Save changes' })).toBeDisabled();
    fireEvent.change(within(sheet).getByLabelText('Nickname'), { target: { value: 'Annie' } });
    fireEvent.change(within(sheet).getByLabelText('Nearest leap year'), { target: { value: '1996' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add an email' }));
    fireEvent.change(within(sheet).getByLabelText('Email 2'), { target: { value: 'annie@x.test' } });
    fireEvent.click(within(sheet).getByRole('radio', { name: 'Primary email 2' }));
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add a phone number' }));
    fireEvent.change(within(sheet).getByLabelText('Phone 1'), { target: { value: '780 555 0123' } });
    fireEvent.change(within(sheet).getByLabelText('Kind of phone 1'), { target: { value: 'work' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(m.setPersonPhones).toHaveBeenCalled());
    expect(m.updatePersonProfile).toHaveBeenCalledWith(1, expect.objectContaining({ displayName: 'Ann Lee', nickname: 'Annie', nearestLeapYear: 1996, personType: 'individual' }));
    expect(m.setPersonEmails).toHaveBeenCalledWith(1, [
      { email: 'ann@x.test', label: null, isPrimary: false },
      { email: 'annie@x.test', label: null, isPrimary: true },
    ]);
    expect(m.setPersonPhones).toHaveBeenCalledWith(1, [{ number: '780 555 0123', kind: 'work', isPrimary: true }]);
    expect(toast).toHaveBeenCalledWith('Profile saved.');
  });

  it('(1.0.7 F016d) removing the primary email makes the next one primary', async () => {
    m.getPerson.mockResolvedValue(
      detail(ann, { emails: [{ id: 1, email: 'ann@x.test', label: null, isPrimary: true }, { id: 2, email: 'b@x.test', label: 'Work', isPrimary: false }] }),
    );
    m.updatePersonProfile.mockResolvedValue({ success: true });
    m.setPersonEmails.mockResolvedValue({ success: true });
    const sheet = await openProfile();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Remove email 1' }));
    fireEvent.change(within(sheet).getByLabelText('Nickname'), { target: { value: 'A' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(m.setPersonEmails).toHaveBeenCalledWith(1, [{ email: 'b@x.test', label: 'Work', isPrimary: true }]));
  });

  it('(1.0.7 F016d) offers leap years from 1904 to this year only, and counts the biography live', async () => {
    const sheet = await openProfile();
    const years = within(within(sheet).getByLabelText('Nearest leap year')).getAllByRole('option').map((o) => o.textContent).slice(1).map(Number);
    expect(years[years.length - 1]).toBe(1904);
    expect(years.every((y) => y % 4 === 0 && y <= new Date().getFullYear())).toBe(true);
    expect(years).toEqual(leapYears());
    expect(years).not.toContain(1900);
    expect(within(sheet).getByText('0/500')).toBeInTheDocument();
    fireEvent.change(within(sheet).getByLabelText('Biography'), { target: { value: 'I love fens.' } });
    expect(within(sheet).getByText('12/500')).toBeInTheDocument();
    expect(within(sheet).getByLabelText('Biography')).toHaveAttribute('maxLength', '500');
  });

  it('(1.0.7 F016d) shows a refused save and an invalid email without saving the rest', async () => {
    m.updatePersonProfile.mockResolvedValue({ success: false, error: 'Nickname must be 100 characters or fewer.' });
    const sheet = await openProfile();
    fireEvent.change(within(sheet).getByLabelText('Nickname'), { target: { value: 'A' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save changes' }));
    expect(await alertText(sheet)).toBe('Nickname must be 100 characters or fewer.');
    expect(m.setPersonEmails).not.toHaveBeenCalled();
    expect(toast).not.toHaveBeenCalled();

    m.updatePersonProfile.mockClear();
    fireEvent.change(within(sheet).getByLabelText('Email 1'), { target: { value: 'not-an-email' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save changes' }));
    expect(await alertText(sheet)).toContain('not a valid email');
    expect(m.updatePersonProfile).not.toHaveBeenCalled();
  });

  it('(1.0.7 F016d) says the details were saved when only the emails failed', async () => {
    m.updatePersonProfile.mockResolvedValue({ success: true });
    m.setPersonEmails.mockResolvedValue({ success: false, error: 'b@x.test belongs to another person.' });
    const sheet = await openProfile();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add an email' }));
    fireEvent.change(within(sheet).getByLabelText('Email 2'), { target: { value: 'b@x.test' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save changes' }));
    expect(await alertText(sheet)).toBe('Your other details were saved, but the emails were not: b@x.test belongs to another person.');
  });

  it('(1.0.7 F016d) uploads and removes a photo, and refuses a wrong file type', async () => {
    m.setPersonPhoto.mockResolvedValue({ success: true, data: { photoUrl: 'https://img.test/a.jpg' } });
    m.removePersonPhoto.mockResolvedValue({ success: true });
    const sheet = await openProfile();
    const input = within(sheet).getByLabelText('Upload photo');
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.gif', { type: 'image/gif' })] } });
    expect(await alertText(sheet)).toBe('Choose a JPEG, PNG or WebP photo.');
    expect(m.setPersonPhoto).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] } });
    await waitFor(() => expect(m.setPersonPhoto).toHaveBeenCalledWith(1, expect.any(FormData)));
    expect((m.setPersonPhoto.mock.calls[0][1] as FormData).get('photo')).toBeInstanceOf(File);
    fireEvent.click(await within(sheet).findByRole('button', { name: 'Remove photo' }));
    await waitFor(() => expect(m.removePersonPhoto).toHaveBeenCalledWith(1));
    await waitFor(() => expect(within(sheet).queryByRole('button', { name: 'Remove photo' })).not.toBeInTheDocument());
  });

  it('(1.0.7 F016d) shows a failed photo upload', async () => {
    m.setPersonPhoto.mockResolvedValue({ success: false, error: 'The photo must be 5 MB or smaller.' });
    const sheet = await openProfile();
    fireEvent.change(within(sheet).getByLabelText('Upload photo'), { target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] } });
    expect(await alertText(sheet)).toBe('The photo must be 5 MB or smaller.');
  });
});

describe('(1.0.7 F016e) logins and access', () => {
  it('(1.0.7 F016e) shows whether any login is approved and the derived SIR role', async () => {
    m.getPerson.mockResolvedValue(detail(ann, { sirRole: 'administrator' }));
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Logins & access');
    expect(await within(sheet).findByText('Has an approved login')).toBeInTheDocument();
    expect(within(sheet).getByText('Administrator')).toBeInTheDocument();
    expect(within(sheet).getByText('ann.old@x.test')).toBeInTheDocument();
  });

  it('(1.0.7 F016e) says a person with no login cannot sign in', async () => {
    const sheet = await openPerson(/Moved Mo SAPAA-000005/);
    await gotoTab(sheet, 'Logins & access');
    expect(await within(sheet).findByText('No login')).toBeInTheDocument();
    expect(within(sheet).getByText('Member')).toBeInTheDocument();
    expect(within(sheet).getByText('This person cannot sign in. Their older reports can still be credited to them.')).toBeInTheDocument();
  });

  it('(1.0.7 F016e) counts, then gives reports by typed name to a person with no login', async () => {
    m.countReportsByName.mockResolvedValue({ success: true, data: { count: 3 } });
    m.assignReportsByName.mockResolvedValue({ success: true, data: { logId: 20, count: 3 } });
    const sheet = await openPerson(/Moved Mo SAPAA-000005/);
    await gotoTab(sheet, 'Logins & access');
    fireEvent.click(await within(sheet).findByRole('button', { name: /Give reports by typed name/ }));
    const dialog = screen.getByRole('dialog', { name: 'Give reports by typed name' });
    expect(dialog).toHaveTextContent('question 12');
    expect(dialog).toHaveTextContent('credited to them');
    fireEvent.change(within(dialog).getByLabelText(/Steward name typed on the reports/), { target: { value: 'M. Mo' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Check' }));
    expect(await within(dialog).findByText('3 reports have this name and no account.')).toBeInTheDocument();
    reason(dialog, 'Old paper reports');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Give 3 reports' }));
    await waitFor(() => expect(m.assignReportsByName).toHaveBeenCalledWith(5, 'M. Mo', 'Old paper reports'));
    expect(m.countReportsByName).toHaveBeenCalledWith('M. Mo');
    expect(toast).toHaveBeenCalledWith('3 reports given to Moved Mo.');
  });

  it('(1.0.7 F016e) shows a name count that finds nothing, and a server refusal', async () => {
    m.countReportsByName.mockResolvedValueOnce({ success: true, data: { count: 0 } }).mockResolvedValueOnce({ success: false, error: 'Only admins can do this.' });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Logins & access');
    fireEvent.click(await within(sheet).findByRole('button', { name: /Give reports by typed name/ }));
    const dialog = screen.getByRole('dialog', { name: 'Give reports by typed name' });
    fireEvent.change(within(dialog).getByLabelText(/Steward name typed/), { target: { value: 'Nobody' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Check' }));
    expect(await within(dialog).findByText('No report without an account has this name.')).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/Steward name typed/), { target: { value: 'Other' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Check' }));
    expect(await alertText(dialog)).toBe('Only admins can do this.');
    expect(m.assignReportsByName).not.toHaveBeenCalled();
  });
});

describe('(1.0.7 F016f) membership', () => {
  const openMembership = async () => {
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Membership');
    await within(sheet).findByLabelText('Membership type');
    return sheet;
  };

  it('(1.0.7 F016f) sets a membership type and expiry date, or waives it', async () => {
    m.setMembership.mockResolvedValue({ success: true });
    const sheet = await openMembership();
    expect(within(sheet).getByRole('button', { name: 'Save membership' })).toBeDisabled();
    fireEvent.change(within(sheet).getByLabelText('Membership type'), { target: { value: 'invited_guest' } });
    fireEvent.change(within(sheet).getByLabelText('Membership expires'), { target: { value: '2027-01-31' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save membership' }));
    await waitFor(() => expect(m.setMembership).toHaveBeenCalledWith(1, { type: 'invited_guest', nextPayDue: '2027-01-31', waived: false }));
    expect(toast).toHaveBeenCalledWith('Membership saved.');

    fireEvent.click(within(sheet).getByRole('switch', { name: /^Waived/ }));
    expect(within(sheet).getByLabelText('Membership expires')).toBeDisabled();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save membership' }));
    await waitFor(() => expect(m.setMembership).toHaveBeenLastCalledWith(1, { type: 'invited_guest', nextPayDue: null, waived: true }));
  });

  it('(1.0.7 F016f) hides the expiry date for a lifetime member and shows a refusal', async () => {
    m.setMembership.mockResolvedValue({ success: false, error: 'Choose a membership type first.' });
    const sheet = await openMembership();
    fireEvent.change(within(sheet).getByLabelText('Membership type'), { target: { value: 'lifetime' } });
    expect(within(sheet).queryByLabelText('Membership expires')).not.toBeInTheDocument();
    expect(within(sheet).getByText('Lifetime never expires, so there is no expiry date.')).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save membership' }));
    await waitFor(() => expect(m.setMembership).toHaveBeenCalledWith(1, { type: 'lifetime', nextPayDue: null, waived: false }));
    expect(await alertText(sheet)).toBe('Choose a membership type first.');
  });
});

describe('(1.0.7 F016g) what hangs on a person', () => {
  it('(1.0.7 F016g) shows the member card and the reports, sites, points and terms on the Overview', async () => {
    m.getPerson.mockResolvedValue(
      detail(acme, { termsAcceptances: [{ year: 2025, acceptedAt: '2025-03-01T10:00:00Z', recordedByEmail: 'admin@x.test' }], acceptedTermsThisYear: false }),
    );
    const sheet = await openPerson(/Acme Club SAPAA-000006/);
    const card = await within(sheet).findByRole('article', { name: 'Membership card for Acme Club' });
    expect(card).toHaveTextContent('SAPAA-000006');
    expect(card).toHaveTextContent('Overdue');
    expect(card).toHaveTextContent('Paid annual');
    expect(within(sheet).getByText('Steward sites').previousSibling).toHaveTextContent('1');
    expect(within(sheet).getByText('Terms accepted').previousSibling).toHaveTextContent('1');
    expect(within(sheet).getByText('This year: not yet')).toBeInTheDocument();
  });

  it('(1.0.7 R-AT19) shows an error and no counts when the person does not load, then the counts after a retry', async () => {
    m.getPerson.mockRejectedValueOnce(new Error('Database down'));
    const sheet = await openPerson(/Acme Club SAPAA-000006/);
    expect(await within(sheet).findByText('This person didn’t load')).toBeInTheDocument();
    expect(within(sheet).queryByText('Reports')).not.toBeInTheDocument();
    expect(within(sheet).queryByText('Activity points')).not.toBeInTheDocument();
    expect(within(sheet).queryByRole('article', { name: /Membership card/ })).not.toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Try again' }));
    expect(await within(sheet).findByText('Activity points')).toBeInTheDocument();
    expect(within(sheet).getByText('Steward sites').previousSibling).toHaveTextContent('1');
  });

  it('(1.0.7 F016g) records this year’s terms acceptance, and shows a refusal', async () => {
    m.recordTermsAcceptance.mockResolvedValueOnce({ success: false, error: 'Terms were already accepted for this year.' }).mockResolvedValue({ success: true });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Membership');
    const year = Number(edmontonToday().slice(0, 4));
    fireEvent.click(await within(sheet).findByRole('button', { name: `Record acceptance for ${year}` }));
    expect(await alertText(sheet)).toBe('Terms were already accepted for this year.');
    fireEvent.click(within(sheet).getByRole('button', { name: `Record acceptance for ${year}` }));
    await waitFor(() => expect(m.recordTermsAcceptance).toHaveBeenLastCalledWith(1, year));
    expect(toast).toHaveBeenCalledWith(`Terms for ${year} recorded.`);
  });
});

describe('(1.0.7 F016-annex) tabs, merged people and the roster export', () => {
  it('(1.0.7 F016-annex) tabs are reachable by keyboard and name their panel', async () => {
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    const tabs = await within(sheet).findAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['Overview', 'Profile', 'Membership', 'Notes', 'Logins & access', 'Branches', 'History']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(within(sheet).getByRole('tabpanel')).toHaveAttribute('aria-labelledby', tabs[1].id);
    fireEvent.keyDown(tabs[1], { key: 'End' });
    expect(tabs[6]).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(tabs[6], { key: 'ArrowRight' });
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('(1.0.7 F016-annex) a merged person cannot be edited', async () => {
    const merged = person(4, 'Old Ann', [], { mergedInto: { id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee' } });
    m.listPeople.mockResolvedValue([...everyone, merged]);
    m.getPerson.mockResolvedValue(detail(merged));
    render(<PeopleView />);
    fireEvent.click(await screen.findByRole('switch', { name: /Show merged/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Old Ann/ }));
    const sheet = await screen.findByRole('dialog', { name: /./ });
    await gotoTab(sheet, 'Profile');
    expect(await within(sheet).findByText(/was merged, so it cannot be edited/)).toBeInTheDocument();
    expect(within(sheet).queryByLabelText('Nickname')).not.toBeInTheDocument();
  });

  it('(1.0.7 F016-annex) exports the roster as a CSV file', async () => {
    m.exportRosterCsv.mockResolvedValue({ success: true, data: { filename: 'sapaa-roster-2026-11-08.csv', csv: 'Member no,Name\r\nSAPAA-000001,Ann Lee\r\n' } });
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.click(screen.getByRole('button', { name: 'Export roster CSV' }));
    await waitFor(() =>
      expect(downloadFile).toHaveBeenCalledWith('sapaa-roster-2026-11-08.csv', 'Member no,Name\r\nSAPAA-000001,Ann Lee\r\n', 'text/csv;charset=utf-8'),
    );
    expect(toast).toHaveBeenCalledWith('Roster exported as sapaa-roster-2026-11-08.csv.');
  });

  it('(1.0.7 F016-annex) shows a failed export and downloads nothing', async () => {
    m.exportRosterCsv.mockResolvedValue({ success: false, error: 'Only admins can export the roster.' });
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.click(screen.getByRole('button', { name: 'Export roster CSV' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only admins can export the roster.');
    expect(downloadFile).not.toHaveBeenCalled();
  });
});
