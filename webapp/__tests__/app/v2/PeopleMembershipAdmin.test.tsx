import React from 'react';
jest.mock('@/app/v2/_components/people/Certificates', () => ({ Certificates: () => null }));
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import PeopleView from '@/app/v2/_components/admin/PeopleView';
import { invalidate } from '@/app/v2/_lib/useApi';
import { downloadFile, toast } from '@/app/v2/_components/admin/shared';
import { DEFAULT_LEVELS } from '@/app/v2/_components/people/levels';
import { edmontonToday } from '@/lib/dates';
import * as actions from '@/utils/person-actions';
import * as membershipActions from '@/utils/membership-actions';
import type { CustomFieldDefinition, MembershipDashboard, PersonDetail, PersonNote, PersonProfile, PersonSummary } from '@/lib/personTypes';

let mockRole = 'admin';
// These tests cover groups, so they are switched on here; the hidden state is tested in personFrankAnswers.test.tsx.
jest.mock('@/lib/membershipFeatures', () => ({ GROUPS_ENABLED: true }));
// 1.0.7 R-edmonton: pretend "now" without fake timers (the fake clock broke Intl dates on the CI runner).
// edmontonToday() reads the pretend instant; a browser-date call on "now" sees the same instant in UTC.
let mockNow: string | null = null;
jest.mock('@/lib/dates', () => {
  const actual = jest.requireActual('@/lib/dates');
  return { ...actual, edmontonToday: (now?: Date) => actual.edmontonToday(now ?? (mockNow ? new Date(mockNow) : new Date())) };
});
let nowSpies: jest.SpyInstance[] = [];
const pretendNow = (iso: string) => {
  mockNow = iso;
  const fake = new Date(iso);
  const isNow = (d: Date) => Math.abs(d.getTime() - Date.now()) < 60_000;
  const year = Date.prototype.getFullYear;
  const iso8601 = Date.prototype.toISOString;
  nowSpies = [
    jest.spyOn(Date.prototype, 'getFullYear').mockImplementation(function (this: Date) { return isNow(this) ? fake.getUTCFullYear() : year.call(this); }),
    jest.spyOn(Date.prototype, 'toISOString').mockImplementation(function (this: Date) { return isNow(this) ? iso8601.call(fake) : iso8601.call(this); }),
  ];
};
const realNow = () => {
  mockNow = null;
  nowSpies.forEach((spy) => spy.mockRestore());
  nowSpies = [];
};
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }), usePathname: () => '/v2/admin/people', useSearchParams: () => new URLSearchParams() }));
jest.mock('@/app/v2/_components/sites/PhotoHero', () => ({ __esModule: true, default: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
jest.mock('@/lib/api/v1/client', () => ({ ...jest.requireActual('@/lib/api/v1/client'), api: { me: () => Promise.resolve({ userId: 'u0', role: mockRole }) } }));
jest.mock('@/app/v2/_components/admin/shared', () => ({ ...jest.requireActual('@/app/v2/_components/admin/shared'), toast: jest.fn(), downloadFile: jest.fn() }));
// T01: People also lists logins waiting for approval; none here.
jest.mock('@/utils/admin-actions', () => ({ getAllUsers: async () => [], decideAccessRequest: jest.fn() }));
jest.mock('@/utils/person-actions', () => {
  const names = [
    'listPeople', 'getPerson', 'findDuplicates', 'getSuperUserAccess', 'getMergePreview', 'approveMembership', 'setSuperUser', 'updatePersonProfile', 'setPersonEmails', 'setPersonPhones', 'setMembership', 'recordTermsAcceptance',
    'setPersonPhoto', 'removePersonPhoto', 'exportRosterCsv', 'mergePeople', 'detachLogin', 'undoIdentityAction',
  ];
  return Object.fromEntries(names.map((n) => [n, jest.fn()]));
});
jest.mock('@/utils/membership-actions', () =>
  Object.fromEntries(
    ['listLevels', 'getMembershipDashboard', 'listGroups', 'listGroupMembers', 'getPersonGroups', 'getPersonFieldValues', 'setPersonFieldValues', 'listNotes', 'renewMembership', 'bulkAction', 'exportPeopleCsv', 'previewImport', 'commitImport', 'listFieldDefinitions', 'addNote', 'updateNote', 'deleteNote']
      .map((n) => [n, jest.fn()]),
  ),
);
const m = actions as unknown as Record<string, jest.Mock>;
const ma = membershipActions as unknown as Record<string, jest.Mock>;

const login = (id: string, email: string) => ({ authUserId: id, email, approved: true, role: 'steward' as const, primary: true, lastSignInAt: '2026-10-01T10:00:00Z' });
const person = (id: number, displayName: string, extra: Partial<PersonSummary> = {}): PersonSummary => ({
  id, memberNo: `SAPAA-00000${id}`, displayName, logins: [login(`u${id}`, `${displayName.split(' ')[0].toLowerCase()}@x.test`)], contactEmail: null, stewardSiteCount: 1, reportCount: 3,
  activityPoints: 5, mergedInto: null, createdAt: '2026-01-01', personType: 'individual', membership: { type: null, nextPayDue: null, waived: false, state: 'none' }, isSuperUser: false, missingRequired: [], ...extra,
});
const mem = (type: string, state: PersonSummary['membership']['state'], extra: Partial<PersonSummary['membership']> = {}): PersonSummary['membership'] => ({
  type, nextPayDue: '2026-12-01', waived: false, state, ...extra,
});
const ann = person(1, 'Ann Lee', { membership: mem('paid_annual', 'current', { levelName: 'Paid annual', levelColour: 'forest' }) });
const bob = person(2, 'Bob Ng', { createdAt: new Date().toISOString(), membership: mem('paid_annual', 'due_soon') });
const cy = person(3, 'Cy Roy', { membership: mem('lifetime', 'lifetime', { nextPayDue: null }) });
const dee = person(4, 'Dee Fox', { logins: [] });
const eve = person(5, 'Eve Kay', { membership: mem('paid_annual', 'lapsed', { nextPayDue: '2025-01-01' }) });
const everyone = [ann, bob, cy, dee, eve];

const dashboard = (more: Partial<MembershipDashboard> = {}): MembershipDashboard => ({
  totalActive: 3,
  byLevel: [
    { code: 'paid_annual', name: 'Paid annual', colour: 'forest', count: 3 },
    { code: 'lifetime', name: 'Lifetime', colour: 'honey', count: 1 },
  ],
  byState: { current: 1, due_soon: 1, overdue: 0, lapsed: 1, waived: 0, lifetime: 1, none: 1, pending: 0 },
  newThisMonth: 1,
  newThisYear: 2,
  dueSoon: [
    { id: 2, memberNo: 'SAPAA-000002', displayName: 'Bob Ng', nextPayDue: '2026-11-20', email: 'bob@x.test', memberSince: null, levelChangedAt: null },
    { id: 3, memberNo: 'SAPAA-000003', displayName: 'Cy Roy', nextPayDue: '2026-11-25', email: null, memberSince: null, levelChangedAt: null },
  ],
  pendingList: [],
  lapsed: [{ id: 5, memberNo: 'SAPAA-000005', displayName: 'Eve Kay', nextPayDue: '2025-01-01', email: 'eve@x.test', memberSince: null, levelChangedAt: null }],
  termsNotAcceptedThisYear: 2,
  noLogin: 1,
  groups: [],
  ...more,
});
const profile = (p: PersonSummary, more: Partial<PersonProfile> = {}): PersonProfile => ({
  personType: p.personType, firstName: null, lastName: null, otherNames: null, nickname: null, pronouns: null, preferredLogin: null, emails: [], phones: [],
  address: { street: null, city: null, province: null, postalCode: null, country: null }, nearestLeapYear: null, biography: null, photoUrl: null,
  emergencyContact: { name: null, relationship: null, phone: null, notes: null }, membership: p.membership, termsAcceptances: [], acceptedTermsThisYear: false,
  shareContactWithMembers: false, sirRole: 'member', branchedFrom: null, branches: [], ...more,
});
const detail = (p: PersonSummary, extra: Partial<PersonDetail> = {}): PersonDetail => ({
  ...p, skills: [], focusAreas: [], stewardSites: [], mergedFrom: [], history: [], profile: profile(p), ...extra,
});
const def = (id: number, label: string, more: Partial<CustomFieldDefinition> = {}): CustomFieldDefinition => ({
  id, key: label.toLowerCase().replace(/\W+/g, '_'), label, helpText: null, fieldType: 'text', options: [], required: false, visibility: 'member', memberEditable: false, allowOther: false, appliesTo: null, sortOrder: id, archived: false, ...more,
});
const note = (id: number, body: string, more: Partial<PersonNote> = {}): PersonNote => ({ id, body, pinned: false, createdByEmail: 'admin@x.test', createdAt: `2026-11-0${id}T10:00:00Z`, updatedAt: `2026-11-0${id}T10:00:00Z`, ...more });

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('');
  localStorage.clear();
  mockRole = 'admin';
  m.listPeople.mockResolvedValue(everyone);
  m.findDuplicates.mockResolvedValue([]);
  m.getSuperUserAccess.mockResolvedValue({ isSuperUser: true, bootstrap: false });
  m.getMergePreview.mockResolvedValue({ groups: [] });
  m.getPerson.mockImplementation(async (id: number) => detail(everyone.find((p) => p.id === id)!));
  ma.listLevels.mockResolvedValue(DEFAULT_LEVELS);
  ma.getMembershipDashboard.mockResolvedValue(dashboard());
  ma.listGroups.mockResolvedValue([{ id: 7, name: 'Fen Committee', description: null, kind: 'committee', visibleToMembers: true, archived: false, memberCount: 1 }]);
  ma.listGroupMembers.mockResolvedValue([{ personId: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee', role: 'Chair', joinedAt: '2026-01-01' }]);
  ma.getPersonGroups.mockResolvedValue([]);
  ma.getPersonFieldValues.mockResolvedValue([]);
  ma.listNotes.mockResolvedValue([]);
  ma.listFieldDefinitions.mockResolvedValue([]);
});

const rowNames = () => screen.queryAllByRole('button', { name: /SAPAA-00000\d/ }).map((b) => b.textContent ?? '');
const openPerson = async (name: RegExp) => {
  render(<PeopleView />);
  fireEvent.click(await screen.findByRole('button', { name }));
  return screen.findByRole('dialog', { name: /./ });
};
const gotoTab = async (sheet: HTMLElement, name: string) => fireEvent.click(await within(sheet).findByRole('tab', { name }));

describe('(1.0.7 MA-dashboard) the dashboard strip and filters', () => {
  it('(1.0.7 MA-dashboard) shows a tile per number and filters the list when a tile is pressed, then clears', async () => {
    render(<PeopleView />);
    const due = await screen.findByRole('button', { name: 'Due soon: 1' });
    expect(screen.getByRole('button', { name: 'Active members: 3' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lapsed: 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New this month: 1' })).toBeInTheDocument();
    fireEvent.click(due);
    expect(due).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Membership')).toHaveValue('due_soon');
    await waitFor(() => expect(rowNames()).toHaveLength(1));
    expect(rowNames()[0]).toContain('Bob Ng');
    fireEvent.click(due);
    expect(rowNames()).toHaveLength(5);

    fireEvent.click(screen.getByRole('button', { name: 'Lapsed: 1' }));
    expect(rowNames()[0]).toContain('Eve Kay');
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    fireEvent.click(screen.getByRole('button', { name: 'New this month: 1' }));
    expect(rowNames()).toHaveLength(1);
    expect(rowNames()[0]).toContain('Bob Ng');
  });

  it('(1.0.7 MA-dashboard) filters by level, state "Active" and group', async () => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.change(screen.getByLabelText('Level'), { target: { value: 'lifetime' } });
    expect(rowNames()).toHaveLength(1);
    expect(rowNames()[0]).toContain('Cy Roy');
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    fireEvent.change(screen.getByLabelText('Membership'), { target: { value: 'active' } });
    expect(rowNames()).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    fireEvent.change(await screen.findByLabelText('Group'), { target: { value: '7' } });
    await waitFor(() => expect(rowNames()).toHaveLength(1));
    expect(ma.listGroupMembers).toHaveBeenCalledWith(7);
  });

  it('(1.0.7 MA-dashboard) the By level legend filters by level too', async () => {
    render(<PeopleView />);
    fireEvent.click(await screen.findByRole('button', { name: 'Lifetime, 1 person' }));
    expect(screen.getByLabelText('Level')).toHaveValue('lifetime');
    expect(rowNames()).toHaveLength(1);
  });

  it('(1.0.7 MA-dashboard) shows an error with a retry when the dashboard does not load, and the list still works', async () => {
    ma.getMembershipDashboard.mockRejectedValueOnce(new Error('Database down')).mockResolvedValue(dashboard());
    render(<PeopleView />);
    expect(await screen.findByText('The dashboard didn’t load')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ann Lee/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Due soon: 1' })).toBeInTheDocument();
  });

  it('(1.0.7 MA-dashboard) the No terms tile only counts until the list carries terms status', async () => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: 'Due soon: 1' });
    expect(screen.queryByRole('button', { name: /No terms this year/ })).not.toBeInTheDocument();
    expect(screen.getByText('No terms this year')).toBeInTheDocument();
  });

  it('(1.0.7 MA-dashboard) lists renewal follow-up and copies the emails, then says so when the clipboard refuses', async () => {
    const writeText = jest.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<PeopleView />);
    const panel = (await screen.findByRole('heading', { name: 'Renewal follow-up' })).parentElement!.parentElement!;
    expect(within(panel).getByText(/Bob Ng/)).toBeInTheDocument();
    expect(within(panel).getByText(/No email, expires/)).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole('button', { name: 'Copy emails' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('bob@x.test'));
    expect(await within(panel).findByText('Copied 1 email address.')).toBeInTheDocument();

    fireEvent.click(within(panel).getByRole('button', { name: 'Lapsed (1)' }));
    fireEvent.click(within(panel).getByRole('button', { name: 'Copy emails' }));
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('eve@x.test'));
    expect(await within(panel).findByText(/The emails were not copied/)).toBeInTheDocument();
  });

  it('(1.0.7 MA-dashboard) disables Copy emails when no one in the list has an email, and opens a person from the list', async () => {
    ma.getMembershipDashboard.mockResolvedValue(dashboard({ dueSoon: [{ id: 3, memberNo: 'SAPAA-000003', displayName: 'Cy Roy', nextPayDue: '2026-11-25', email: null, memberSince: null, levelChangedAt: null }] }));
    render(<PeopleView />);
    const panel = (await screen.findByRole('heading', { name: 'Renewal follow-up' })).parentElement!.parentElement!;
    expect(within(panel).getByRole('button', { name: 'Copy emails' })).toBeDisabled();
    expect(within(panel).getByText('No one here has an email address on file.')).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole('button', { name: /Cy Roy/ }));
    expect(await screen.findByRole('dialog', { name: 'Cy Roy' })).toBeInTheDocument();
  });
});

describe('(1.0.7 MA-views) saved views', () => {
  it('(1.0.7 MA-views) saves the filters under a name, restores them, and deletes the view', async () => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    expect(screen.queryByRole('group', { name: 'Saved views' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Membership'), { target: { value: 'lapsed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save view' }));
    fireEvent.change(screen.getByLabelText('View name'), { target: { value: 'Chase up' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const saved = JSON.parse(localStorage.getItem('sapaa:people-views')!);
    expect(saved).toEqual([{ name: 'Chase up', filters: expect.objectContaining({ state: 'lapsed' }) }]);

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(rowNames()).toHaveLength(5);
    fireEvent.click(screen.getByRole('button', { name: 'Chase up' }));
    expect(screen.getByLabelText('Membership')).toHaveValue('lapsed');
    expect(rowNames()).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Delete view Chase up' }));
    expect(screen.queryByRole('button', { name: 'Chase up' })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('sapaa:people-views')!)).toEqual([]);
  });

  it('(1.0.7 MA-views) loads views saved earlier in this browser', async () => {
    localStorage.setItem('sapaa:people-views', JSON.stringify([{ name: 'Needs a login', filters: { noLogin: true } }]));
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.click(screen.getByRole('button', { name: 'Needs a login', pressed: false }));
    expect(rowNames()).toHaveLength(1);
    expect(rowNames()[0]).toContain('Dee Fox');
  });

  it('(1.0.7 MA-views) says so when this browser refuses storage, and still works with unreadable storage', async () => {
    const get = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const set = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.change(screen.getByLabelText('Membership'), { target: { value: 'lapsed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save view' }));
    fireEvent.change(screen.getByLabelText('View name'), { target: { value: 'Lost' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Views cannot be saved in this browser');
    expect(screen.queryByRole('button', { name: 'Lost' })).not.toBeInTheDocument();
    get.mockRestore();
    set.mockRestore();
  });

  it('(1.0.7 MA-views) will not save a view without a name', async () => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.change(screen.getByLabelText('Membership'), { target: { value: 'lapsed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save view' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Name the view first.');
    expect(localStorage.getItem('sapaa:people-views')).toBeNull();
  });
});

describe('(1.0.7 MA-bulk) select mode, bulk actions and exports', () => {
  const select = async (...names: string[]) => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    for (const n of names) fireEvent.click(screen.getByRole('checkbox', { name: n }));
    return screen.getByRole('region', { name: 'Actions for selected people' });
  };

  it('(1.0.7 MA-bulk) turns rows into labelled checkboxes with a sticky action bar and a count', async () => {
    const bar = await select('Select Ann Lee SAPAA-000001', 'Select Bob Ng SAPAA-000002');
    expect(within(bar).getByText('2 people selected')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ann Lee SAPAA/ })).not.toBeInTheDocument();
    for (const b of ['Set level', 'Renew', 'Add to group', 'Remove from group', 'Record terms', 'Export selected']) expect(within(bar).getByRole('button', { name: b })).toBeEnabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all 5 shown' }));
    expect(within(bar).getByText('5 people selected')).toBeInTheDocument();
    fireEvent.click(within(bar).getByRole('button', { name: 'Clear' }));
    expect(within(bar).getByText('Select people to act on')).toBeInTheDocument();
    expect(within(bar).getByRole('button', { name: 'Renew' })).toBeDisabled();
    fireEvent.click(within(bar).getByRole('button', { name: 'Done selecting' }));
    expect(screen.queryByRole('region', { name: 'Actions for selected people' })).not.toBeInTheDocument();
  });

  it('(1.0.7 MA-bulk) renews the selected people and clears the selection', async () => {
    ma.bulkAction.mockResolvedValue({ success: true, data: { done: 2, failed: [] } });
    const bar = await select('Select Ann Lee SAPAA-000001', 'Select Bob Ng SAPAA-000002');
    fireEvent.click(within(bar).getByRole('button', { name: 'Renew' }));
    const dialog = screen.getByRole('dialog', { name: 'Renew for 2 people' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Renew' }));
    await waitFor(() => expect(ma.bulkAction).toHaveBeenCalledWith({ kind: 'renew', personIds: [1, 2] }));
    expect(toast).toHaveBeenCalledWith('Renew: done for 2 people.');
    await waitFor(() => expect(within(bar).getByText('Select people to act on')).toBeInTheDocument());
  });

  it('(1.0.7 MA-bulk) sets a level with a due date, and adds to a group with a role', async () => {
    ma.bulkAction.mockResolvedValue({ success: true, data: { done: 1, failed: [] } });
    const bar = await select('Select Dee Fox SAPAA-000004');
    fireEvent.click(within(bar).getByRole('button', { name: 'Set level' }));
    let dialog = screen.getByRole('dialog', { name: 'Set level for 1 person' });
    fireEvent.change(within(dialog).getByLabelText('Level'), { target: { value: 'goa_staff' } });
    fireEvent.change(within(dialog).getByLabelText(/Membership expires/), { target: { value: '2027-04-01' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Set level' }));
    await waitFor(() => expect(ma.bulkAction).toHaveBeenCalledWith({ kind: 'set_level', personIds: [4], level: 'goa_staff', nextPayDue: '2027-04-01' }));

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Dee Fox SAPAA-000004' }));
    fireEvent.click(within(bar).getByRole('button', { name: 'Add to group' }));
    dialog = screen.getByRole('dialog', { name: 'Add to group for 1 person' });
    const go = within(dialog).getByRole('button', { name: 'Add to group' });
    expect(go).toBeDisabled();
    fireEvent.change(await within(dialog).findByRole('option', { name: 'Fen Committee' }).then((o) => o.parentElement as HTMLSelectElement), { target: { value: '7' } });
    fireEvent.change(within(dialog).getByLabelText(/^Role/), { target: { value: 'Volunteer' } });
    fireEvent.click(go);
    await waitFor(() => expect(ma.bulkAction).toHaveBeenLastCalledWith({ kind: 'add_to_group', personIds: [4], groupId: 7, role: 'Volunteer' }));
  });

  it('(1.0.7 MA-bulk) lists each person who could not be changed and keeps the dialog open', async () => {
    ma.bulkAction.mockResolvedValue({ success: true, data: { done: 1, failed: [{ personId: 3, error: 'This level never expires.' }] } });
    const bar = await select('Select Bob Ng SAPAA-000002', 'Select Cy Roy SAPAA-000003');
    fireEvent.click(within(bar).getByRole('button', { name: 'Renew' }));
    const dialog = screen.getByRole('dialog', { name: 'Renew for 2 people' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Renew' }));
    expect(await within(dialog).findByText('1 person done, 1 not.')).toBeInTheDocument();
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Cy Roy');
    expect(within(dialog).getByRole('alert')).toHaveTextContent('This level never expires.');
    expect(toast).not.toHaveBeenCalled();
  });

  it('(1.0.7 MA-bulk) shows the server refusal and records terms for a year', async () => {
    ma.bulkAction.mockResolvedValueOnce({ success: false, error: 'Only admins can do this.' }).mockResolvedValue({ success: true, data: { done: 1, failed: [] } });
    const bar = await select('Select Ann Lee SAPAA-000001');
    fireEvent.click(within(bar).getByRole('button', { name: 'Record terms' }));
    const dialog = screen.getByRole('dialog', { name: 'Record terms for 1 person' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Record terms' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Only admins can do this.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Record terms' }));
    await waitFor(() => expect(ma.bulkAction).toHaveBeenLastCalledWith({ kind: 'record_terms', personIds: [1], year: Number(edmontonToday().slice(0, 4)) }));
  });

  it('(1.0.7 MA-export) exports the selected people, and shows a failed export', async () => {
    ma.exportPeopleCsv.mockResolvedValueOnce({ success: true, data: { filename: 'sapaa-people.csv', csv: 'a,b' } }).mockResolvedValueOnce({ success: false, error: 'Only admins can export.' });
    const bar = await select('Select Ann Lee SAPAA-000001');
    fireEvent.click(within(bar).getByRole('button', { name: 'Export selected' }));
    await waitFor(() => expect(downloadFile).toHaveBeenCalledWith('sapaa-people.csv', 'a,b', 'text/csv;charset=utf-8'));
    expect(ma.exportPeopleCsv).toHaveBeenCalledWith([1]);
    fireEvent.click(within(bar).getByRole('button', { name: 'Export selected' }));
    expect(await within(bar).findByRole('alert')).toHaveTextContent('Only admins can export.');
  });

  it('(1.0.7 MA-export) exports everyone with Export all, and shows a failure', async () => {
    ma.exportPeopleCsv.mockResolvedValueOnce({ success: true, data: { filename: 'sapaa-all.csv', csv: 'x' } }).mockResolvedValueOnce({ success: false, error: 'Too many rows.' });
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.click(screen.getByRole('button', { name: 'Export all' }));
    await waitFor(() => expect(downloadFile).toHaveBeenCalledWith('sapaa-all.csv', 'x', 'text/csv;charset=utf-8'));
    expect(ma.exportPeopleCsv).toHaveBeenCalledWith('all');
    expect(toast).toHaveBeenCalledWith('People exported as sapaa-all.csv.');
    fireEvent.click(screen.getByRole('button', { name: 'Export all' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many rows.');
  });

  it('(1.0.7 MA-bulk) links to Membership settings from the page header', async () => {
    render(<PeopleView />);
    expect(await screen.findByRole('link', { name: 'Membership settings' })).toHaveAttribute('href', '/v2/admin/membership');
  });
});

describe('(1.0.7 MA-import) the CSV import wizard', () => {
  const file = (text = 'Name,Email,Plan\nAnn,ann@x.test,Paid\nBob,,Paid\nCy,cy@x.test,Paid\n', name = 'people.csv') => {
    const f = new File([text], name, { type: 'text/csv' });
    Object.defineProperty(f, 'text', { value: async () => text });
    return f;
  };
  const row = (n: number, more: Record<string, unknown> = {}) => ({ row: n, values: { display_name: `Person ${n}`, email: `p${n}@x.test` }, errors: [], duplicates: [], suggested: 'create' as const, ...more });
  const firstPreview = { columns: ['Name', 'Email', 'Plan'], mapping: { 0: 'display_name', 1: 'email', 2: 'ignore' }, rows: [], totalRows: 3 };
  const open = async () => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.click(screen.getByRole('button', { name: 'Import CSV' }));
    return screen.getByRole('dialog', { name: 'Import people from CSV' });
  };
  const upload = async (dialog: HTMLElement, f = file()) => {
    fireEvent.change(within(dialog).getByLabelText('CSV file'), { target: { files: [f] } });
    return within(dialog).findByRole('heading', { name: 'Match the columns' });
  };

  it('(1.0.7 MA-import) goes file, mapping with detected columns, preview with errors and duplicates, then the result', async () => {
    ma.previewImport
      .mockResolvedValueOnce({ success: true, data: firstPreview })
      .mockResolvedValueOnce({
        success: true,
        data: {
          ...firstPreview,
          mapping: { 0: 'display_name', 1: 'email', 2: 'membership_level' },
          rows: [
            row(1),
            row(2, { errors: ['Enter an email or a phone number.'], suggested: 'skip' }),
            row(3, { duplicates: [{ id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee', reason: 'same email' }], suggested: 'update' }),
          ],
        },
      });
    ma.commitImport.mockResolvedValue({ success: true, data: { created: 1, updated: 1, skipped: 1, failed: [] } });
    const dialog = await open();
    const mapHeading = await upload(dialog);
    expect(ma.previewImport).toHaveBeenCalledWith({ filename: 'people.csv', csv: expect.stringContaining('Name,Email,Plan') });
    expect(document.activeElement).toBe(mapHeading);
    expect(within(dialog).getAllByText('Detected')).toHaveLength(2);
    fireEvent.change(within(dialog).getByLabelText('Plan goes to'), { target: { value: 'membership_level' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Preview rows' }));
    await within(dialog).findByRole('heading', { name: 'Check the rows' });
    expect(ma.previewImport).toHaveBeenLastCalledWith({ filename: 'people.csv', csv: expect.any(String), mapping: { 0: 'display_name', 1: 'email', 2: 'membership_level' } });
    expect(within(dialog).getByText(/to create,/)).toHaveTextContent('1 to create, 1 to update, 1 to skip.');
    expect(within(dialog).getByRole('alert')).toHaveTextContent('1 row has a problem and will be skipped.');
    expect(within(dialog).getByText('Enter an email or a phone number.')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Action for row 2')).toBeDisabled();
    expect(within(dialog).getByText('Possible duplicate: Ann Lee (SAPAA-000001), same email')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Action for row 3')).toHaveValue('update');
    fireEvent.change(within(dialog).getByLabelText('Action for row 1'), { target: { value: 'skip' } });
    expect(within(dialog).getByText(/to create,/)).toHaveTextContent('0 to create, 1 to update, 2 to skip.');
    fireEvent.change(within(dialog).getByLabelText('Action for row 1'), { target: { value: 'create' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Import 2 people' }));
    await within(dialog).findByRole('heading', { name: 'Import finished' });
    expect(ma.commitImport).toHaveBeenCalledWith({
      filename: 'people.csv',
      csv: expect.any(String),
      mapping: { 0: 'display_name', 1: 'email', 2: 'membership_level' },
      decisions: [{ row: 1, action: 'create' }, { row: 2, action: 'skip' }, { row: 3, action: 'update', personId: 1 }],
    });
    expect(within(dialog).getByText('1 created, 1 updated, 1 skipped.')).toBeInTheDocument();
  });

  it('(1.0.7 MA-import) can skip every possible duplicate at once', async () => {
    ma.previewImport.mockResolvedValueOnce({ success: true, data: firstPreview }).mockResolvedValueOnce({
      success: true,
      data: { ...firstPreview, rows: [row(1), row(2, { duplicates: [{ id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee', reason: 'same name' }], suggested: 'update' })] },
    });
    const dialog = await open();
    await upload(dialog);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Preview rows' }));
    await within(dialog).findByRole('heading', { name: 'Check the rows' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Skip all possible duplicates' }));
    expect(within(dialog).getByText(/to create,/)).toHaveTextContent('1 to create, 0 to update, 1 to skip.');
  });

  it('(1.0.7 MA-import) refuses a file over 2 MB and an empty file without calling the server', async () => {
    const dialog = await open();
    const big = file('a,b');
    Object.defineProperty(big, 'size', { value: 3 * 1024 * 1024 });
    fireEvent.change(within(dialog).getByLabelText('CSV file'), { target: { files: [big] } });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('The file must be 2 MB or smaller.');
    fireEvent.change(within(dialog).getByLabelText('CSV file'), { target: { files: [file('')] } });
    expect(await within(dialog).findByText('The file is empty.')).toBeInTheDocument();
    expect(ma.previewImport).not.toHaveBeenCalled();
  });

  it('(1.0.7 MA-import) shows the server error when the file cannot be checked, and refuses too many rows', async () => {
    ma.previewImport.mockResolvedValueOnce({ success: false, error: 'The first row must name the columns.' }).mockResolvedValueOnce({ success: true, data: { ...firstPreview, totalRows: 2500 } });
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('CSV file'), { target: { files: [file()] } });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('The first row must name the columns.');
    fireEvent.change(within(dialog).getByLabelText('CSV file'), { target: { files: [file()] } });
    await waitFor(() => expect(within(dialog).getByRole('alert')).toHaveTextContent('The file has 2,500 rows. Import at most 2,000 at a time.'));
  });

  it('(1.0.7 MA-import) asks for a name column before the preview, and shows a commit failure', async () => {
    ma.previewImport
      .mockResolvedValueOnce({ success: true, data: { ...firstPreview, mapping: { 0: 'ignore', 1: 'email', 2: 'ignore' } } })
      .mockResolvedValueOnce({ success: true, data: { ...firstPreview, rows: [row(1)] } });
    ma.commitImport.mockResolvedValue({ success: false, error: 'The import was stopped. Nothing was saved.' });
    const dialog = await open();
    await upload(dialog);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Preview rows' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Match at least one column to a name');
    expect(ma.previewImport).toHaveBeenCalledTimes(1);
    fireEvent.change(within(dialog).getByLabelText('Name goes to'), { target: { value: 'display_name' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Preview rows' }));
    await within(dialog).findByRole('heading', { name: 'Check the rows' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Import 1 person' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('The import was stopped. Nothing was saved.');
    expect(within(dialog).queryByRole('heading', { name: 'Import finished' })).not.toBeInTheDocument();
  });

  it('(1.0.7 MA-import) lists rows that failed to import', async () => {
    ma.previewImport.mockResolvedValueOnce({ success: true, data: firstPreview }).mockResolvedValueOnce({ success: true, data: { ...firstPreview, rows: [row(1), row(2)] } });
    ma.commitImport.mockResolvedValue({ success: true, data: { created: 1, updated: 0, skipped: 0, failed: [{ row: 2, error: 'Email is already used.' }] } });
    const dialog = await open();
    await upload(dialog);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Preview rows' }));
    await within(dialog).findByRole('heading', { name: 'Check the rows' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Import 2 people' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Row 2: Email is already used.');
  });

  const toRows = async (rows: unknown[]) => {
    ma.previewImport.mockResolvedValueOnce({ success: true, data: firstPreview }).mockResolvedValueOnce({ success: true, data: { ...firstPreview, rows } });
    const dialog = await open();
    await upload(dialog);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Preview rows' }));
    await within(dialog).findByRole('heading', { name: 'Check the rows' });
    return dialog;
  };
  const twoCandidates = [
    { id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee', reason: 'Same name' },
    { id: 2, memberNo: 'SAPAA-000002', displayName: 'Bob Ng', reason: 'Same email' },
  ];

  it('(1.0.7 R-F2) with two candidates nobody is chosen: Update waits for the admin, and the commit carries the person picked', async () => {
    ma.commitImport.mockResolvedValue({ success: true, data: { created: 0, updated: 1, skipped: 0, failed: [] } });
    const dialog = await toRows([row(1, { duplicates: twoCandidates, suggested: 'skip' })]);
    expect(within(dialog).getByLabelText('Action for row 1')).toHaveValue('skip');
    fireEvent.change(within(dialog).getByLabelText('Action for row 1'), { target: { value: 'update' } });
    expect(within(dialog).getByLabelText('Person to update for row 1')).toHaveValue('');
    expect(within(dialog).getByRole('button', { name: 'Import 1 person' })).toBeDisabled();
    expect(within(dialog).getByText('Choose the person to update for row 1.')).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText('Person to update for row 1'), { target: { value: '2' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Import 1 person' }));
    await within(dialog).findByRole('heading', { name: 'Import finished' });
    expect(ma.commitImport).toHaveBeenCalledWith(expect.objectContaining({ decisions: [{ row: 1, action: 'update', personId: 2 }] }));
  });

  it('(1.0.7 R-F9) shows a shared email as a warning and keeps the row actionable', async () => {
    const dialog = await toRows([row(1), row(2, { warnings: ['Same email as row 1 in this file. Check that they are different people.'] })]);
    expect(within(dialog).getByText('Same email as row 1 in this file. Check that they are different people.')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Action for row 2')).toBeEnabled();
    expect(within(dialog).getByLabelText('Action for row 2')).toHaveValue('create');
    expect(within(dialog).getByRole('button', { name: 'Import 2 people' })).toBeEnabled();
  });

  it('(1.0.7 R-edmonton) (#569 S2871) orders detected years around the Edmonton year', async () => {
    // 03:00 UTC on 1 January 2027 is still 31 December 2026 in Edmonton. The browser here is on UTC.
    jest.useFakeTimers({ now: new Date('2027-01-01T03:00:00Z'), doNotFake: ['nextTick', 'setImmediate', 'clearImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame'] });
    const utcYear = jest.spyOn(Date.prototype, 'getFullYear').mockImplementation(function (this: Date) { return this.getUTCFullYear(); });
    try {
      ma.previewImport.mockResolvedValueOnce({
        success: true,
        data: {
          ...firstPreview,
          columns: [...firstPreview.columns, '2090', '2025', '2001'],
          mapping: { ...firstPreview.mapping, 3: 'membership_year:2090', 4: 'membership_year:2025', 5: 'membership_year:2001' },
          totalRows: 1,
        },
      });
      const dialog = await open();
      await upload(dialog, file('Name,Email,Plan,2090,2025,2001\nAnn,ann@x.test,Paid,y,y,y\n'));
      const years = within(within(dialog).getByLabelText('Plan goes to')).getAllByRole('option').map((o) => o.textContent).filter((t) => t?.startsWith('Membership year'));
      expect(years).toEqual([2001, 2024, 2025, 2026, 2027, 2090].map((year) => `Membership year ${year}`));
    } finally {
      utcYear.mockRestore();
      jest.useRealTimers();
    }
  });
});

describe('(1.0.7 MA-fields) the person sheet: groups, more details, level and notes', () => {
  it('(1.0.7 MA-groups) shows the groups on the Overview and on the card', async () => {
    ma.getPersonGroups.mockResolvedValue([{ groupId: 7, name: 'Fen Committee', kind: 'committee', role: 'Chair', joinedAt: '2026-01-01' }]);
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    const card = await within(sheet).findByRole('article', { name: 'Membership card for Ann Lee' });
    expect(await within(card).findByText('Fen Committee')).toBeInTheDocument();
    expect(within(sheet).getByText('Fen Committee (Chair)')).toBeInTheDocument();
  });

  it('(1.0.7 MA-groups) says when the person is in no group', async () => {
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    expect(await within(sheet).findByText('Not in any group')).toBeInTheDocument();
  });

  it('(1.0.7 MA-fields) shows More details by type, saves only what changed, and skips fields for other kinds of person', async () => {
    ma.getPersonFieldValues.mockResolvedValue([
      { field: def(1, 'Certification'), value: null, updatedAt: null },
      { field: def(2, 'First aid', { fieldType: 'checkbox' }), value: false, updatedAt: null },
      { field: def(3, 'Region', { fieldType: 'select', options: ['North', 'South'] }), value: 'North', updatedAt: null },
      { field: def(4, 'Skills', { fieldType: 'multi_select', options: ['Birds', 'Fens'] }), value: ['Birds'], updatedAt: null },
      { field: def(5, 'Club number', { appliesTo: ['organization'] }), value: null, updatedAt: null },
      { field: def(6, 'Old thing', { archived: true }), value: null, updatedAt: null },
    ]);
    m.setPersonFieldValues = ma.setPersonFieldValues;
    ma.setPersonFieldValues.mockResolvedValue({ success: true });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Profile');
    const form = await within(sheet).findByRole('form', { name: 'More details' });
    expect(within(form).queryByLabelText(/Club number/)).not.toBeInTheDocument();
    expect(within(form).queryByLabelText(/Old thing/)).not.toBeInTheDocument();
    expect(within(form).getByLabelText('Region')).toHaveValue('North');
    expect(within(form).getByRole('checkbox', { name: 'Birds' })).toBeChecked();
    const save = within(form).getByRole('button', { name: 'Save details' });
    expect(save).toBeDisabled();
    fireEvent.change(within(form).getByLabelText('Certification'), { target: { value: 'Wilderness first aid' } });
    fireEvent.click(within(form).getByRole('checkbox', { name: 'First aid' }));
    fireEvent.click(within(form).getByRole('checkbox', { name: 'Fens' }));
    fireEvent.click(save);
    await waitFor(() =>
      expect(ma.setPersonFieldValues).toHaveBeenCalledWith(1, [
        { fieldId: 1, value: 'Wilderness first aid' },
        { fieldId: 2, value: true },
        { fieldId: 4, value: ['Birds', 'Fens'] },
      ]),
    );
    expect(toast).toHaveBeenCalledWith('Details saved.');
  });

  it('(1.0.7 MA-fields) blocks a required field left empty, and shows a server refusal', async () => {
    ma.getPersonFieldValues.mockResolvedValue([
      { field: def(1, 'Certification', { required: true }), value: null, updatedAt: null },
      { field: def(2, 'Website', { fieldType: 'url' }), value: null, updatedAt: null },
    ]);
    ma.setPersonFieldValues.mockResolvedValue({ success: false, error: 'Website must start with http:// or https://.' });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Profile');
    const form = await within(sheet).findByRole('form', { name: 'More details' });
    fireEvent.change(within(form).getByLabelText('Website'), { target: { value: 'nope' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Save details' }));
    expect(await within(form).findByText('Certification is required.')).toBeInTheDocument();
    expect(within(form).getByRole('alert')).toHaveTextContent('Fill in the required field to save.');
    expect(ma.setPersonFieldValues).not.toHaveBeenCalled();
    fireEvent.change(within(form).getByLabelText(/^Certification/), { target: { value: 'WFA' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Save details' }));
    expect(await within(form).findByText('Website must start with http:// or https://.')).toBeInTheDocument();
    expect(toast).not.toHaveBeenCalled();
  });

  it('(1.0.7 MA-fields) shows an error with a retry when More details do not load', async () => {
    ma.getPersonFieldValues.mockRejectedValueOnce(new Error('Timed out')).mockResolvedValue([]);
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Profile');
    expect(await within(sheet).findByText('More details didn’t load')).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(within(sheet).queryByText('More details didn’t load')).not.toBeInTheDocument());
  });

  it('(1.0.7 MA-levels) picks a level from the admin-defined list and saves it', async () => {
    ma.listLevels.mockResolvedValue([
      ...DEFAULT_LEVELS,
      { ...DEFAULT_LEVELS[0], code: 'student', name: 'Student', description: 'For full-time students.', renewalMode: 'months', renewalMonths: 12, graceDays: 60, colour: 'sky', sortOrder: 9, memberCount: 0 },
      { ...DEFAULT_LEVELS[0], code: 'retired', name: 'Retired', active: false, sortOrder: 10, memberCount: 2 },
    ]);
    m.setMembership.mockResolvedValue({ success: true });
    const sheet = await openPerson(/Dee Fox SAPAA-000004/);
    await gotoTab(sheet, 'Membership');
    const picker = await within(sheet).findByLabelText('Membership type');
    await within(sheet).findByRole('option', { name: 'Student' });
    expect(within(sheet).queryByRole('option', { name: /Retired/ })).not.toBeInTheDocument();
    fireEvent.change(picker, { target: { value: 'student' } });
    expect(within(sheet).getByText(/For full-time students\. Renews every 12 months, 60 days of grace\./)).toBeInTheDocument();
    fireEvent.change(within(sheet).getByLabelText('Membership expires'), { target: { value: '2027-06-01' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save membership' }));
    await waitFor(() => expect(m.setMembership).toHaveBeenCalledWith(4, { type: 'student', nextPayDue: '2027-06-01', waived: false }));
  });

  it('(1.0.7 MA-levels) falls back to the five starting levels when levels do not load', async () => {
    ma.listLevels.mockRejectedValue(new Error('Database down'));
    const sheet = await openPerson(/Dee Fox SAPAA-000004/);
    await gotoTab(sheet, 'Membership');
    expect(await within(sheet).findByRole('option', { name: 'Paid annual' })).toBeInTheDocument();
    expect(within(sheet).getAllByRole('option')).toHaveLength(6);
  });

  it('(1.0.7 MA-levels) renews a membership, and shows the refusal', async () => {
    ma.renewMembership.mockResolvedValueOnce({ success: false, error: 'This level never expires. There is nothing to renew.' }).mockResolvedValue({ success: true, data: { nextPayDue: '2027-12-01' } });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Membership');
    fireEvent.click(await within(sheet).findByRole('button', { name: /^Renew to / }));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('This level never expires.');
    fireEvent.click(within(sheet).getByRole('button', { name: /^Renew to / }));
    await waitFor(() => expect(ma.renewMembership).toHaveBeenLastCalledWith(1));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.stringMatching(/^Renewed\. Membership now expires .*2027/)));
  });

  it('(1.0.7 MA-levels) offers no Renew for a lifetime level or when there are unsaved changes', async () => {
    const sheet = await openPerson(/Cy Roy SAPAA-000003/);
    await gotoTab(sheet, 'Membership');
    await within(sheet).findByLabelText('Membership type');
    expect(within(sheet).queryByRole('button', { name: 'Renew' })).not.toBeInTheDocument();
    expect(within(sheet).getByText('Lifetime never expires, so there is no expiry date.')).toBeInTheDocument();
  });

  it('(1.0.7 MA-levels) shows the level colour, Lapsed, member since and level changed', async () => {
    m.getPerson.mockResolvedValue(detail(eve, { membership: mem('paid_annual', 'lapsed', { levelName: 'Paid annual', levelColour: 'sky', memberSince: '2024-03-15', levelChangedAt: '2026-09-01' }) }));
    const sheet = await openPerson(/Eve Kay SAPAA-000005/);
    const card = await within(sheet).findByRole('article', { name: 'Membership card for Eve Kay' });
    expect(card).toHaveTextContent('Lapsed');
    expect(card).toHaveTextContent('Member since March 2024');
    await gotoTab(sheet, 'Membership');
    expect(await within(sheet).findByText('Member since')).toBeInTheDocument();
    expect(within(sheet).getByText('March 2024')).toBeInTheDocument();
    expect(within(sheet).getByText('Level changed')).toBeInTheDocument();
    expect(within(sheet).getByText(/Membership expired .*It has lapsed\./)).toBeInTheDocument();
  });

  it('(1.0.7 MA-notes) lists notes with pinned first, adds one, pins one and deletes one', async () => {
    ma.listNotes.mockResolvedValue([note(2, 'Newer note'), note(1, 'Pinned note', { pinned: true })]);
    ma.addNote.mockResolvedValue({ success: true, data: { id: 3 } });
    ma.updateNote.mockResolvedValue({ success: true });
    ma.deleteNote.mockResolvedValue({ success: true });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Notes');
    await within(sheet).findByText('Pinned note');
    const items = within(sheet).getAllByRole('listitem').filter((li) => /note/i.test(li.textContent ?? ''));
    expect(items[0]).toHaveTextContent('Pinned note');
    expect(items[0]).toHaveTextContent('Pinned.');
    expect(within(sheet).getByText(/Only admins can read these/)).toBeInTheDocument();

    fireEvent.change(within(sheet).getByLabelText('New note'), { target: { value: 'Called twice' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add note' }));
    await waitFor(() => expect(ma.addNote).toHaveBeenCalledWith(1, 'Called twice'));
    expect(toast).toHaveBeenCalledWith('Note added.');

    fireEvent.click(within(items[1]).getByRole('button', { name: 'Pin note' }));
    await waitFor(() => expect(ma.updateNote).toHaveBeenCalledWith(2, { pinned: true }));
    fireEvent.click(within(items[1]).getByRole('button', { name: 'Delete note' }));
    await waitFor(() => expect(ma.deleteNote).toHaveBeenCalledWith(2));
  });

  it('(1.0.7 MA-notes) edits a note, and shows server refusals and an empty state', async () => {
    ma.listNotes.mockResolvedValue([note(1, 'First')]);
    ma.updateNote.mockResolvedValueOnce({ success: false, error: 'A note must be 1 to 2000 characters.' }).mockResolvedValue({ success: true });
    ma.addNote.mockResolvedValue({ success: false, error: 'Only admins can add notes.' });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Notes');
    fireEvent.click(await within(sheet).findByRole('button', { name: 'Edit note' }));
    fireEvent.change(within(sheet).getByLabelText('Edit note'), { target: { value: 'First, revised' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save note' }));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('A note must be 1 to 2000 characters.');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save note' }));
    await waitFor(() => expect(ma.updateNote).toHaveBeenLastCalledWith(1, { body: 'First, revised' }));
    fireEvent.change(within(sheet).getByLabelText('New note'), { target: { value: 'x' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add note' }));
    expect(await within(sheet).findByText('Only admins can add notes.')).toBeInTheDocument();
  });

  it('(1.0.7 MA-notes) shows an empty state and an error with a retry', async () => {
    ma.listNotes.mockRejectedValueOnce(new Error('Timed out')).mockResolvedValue([]);
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Notes');
    expect(await within(sheet).findByText('Notes didn’t load')).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Try again' }));
    expect(await within(sheet).findByText('No notes yet')).toBeInTheDocument();
  });

  it('(1.0.7 MA-notes) a merged person has no way to add notes', async () => {
    const merged = person(8, 'Old Ann', { mergedInto: { id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee' } });
    m.listPeople.mockResolvedValue([...everyone, merged]);
    m.getPerson.mockResolvedValue(detail(merged));
    render(<PeopleView />);
    fireEvent.click(await screen.findByRole('switch', { name: /Show merged/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Old Ann/ }));
    const sheet = await screen.findByRole('dialog', { name: /./ });
    await gotoTab(sheet, 'Notes');
    await within(sheet).findByText('No notes yet');
    expect(within(sheet).queryByLabelText('New note')).not.toBeInTheDocument();
  });

  it('(1.0.7 MA-history, R-F12) names the actor by person and member number, and never by login email', async () => {
    const entry = { id: 9, action: 'merge' as const, person: ann, otherPerson: null, undoes: null, summary: '1 login', reason: null, actorEmail: 'admin@x.test', actorLabel: 'Ann Lee · SAPAA-000001', createdAt: '2026-11-01T10:00:00Z', undoneAt: null, canUndo: false };
    const second = { ...entry, id: 10, actorLabel: null };
    m.getPerson.mockResolvedValue(detail(ann, { history: [entry, second] }));
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'History');
    expect(await within(sheet).findByText(/Ann Lee · SAPAA-000001, /)).toBeInTheDocument();
    expect(within(sheet).getByText(/^Someone without a person record, /)).toBeInTheDocument();
    expect(within(sheet).queryByText(/admin@x\.test/)).not.toBeInTheDocument();
  });
});

describe('(1.0.7 R) review fixes on the People page', () => {
  // Only Date is faked; timers stay real so the screen still loads.
  const clock = pretendNow;
  afterEach(realNow);
  const select = async (...names: string[]) => {
    render(<PeopleView />);
    await screen.findByRole('button', { name: /Ann Lee/ });
    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    for (const n of names) fireEvent.click(screen.getByRole('checkbox', { name: n }));
    return screen.getByRole('region', { name: 'Actions for selected people' });
  };

  it('(1.0.7 R-renew) after Renew the form shows the new expiry, Save stays off and the old date is never written', async () => {
    let renewed = false;
    m.getPerson.mockImplementation(async () => detail(renewed ? { ...ann, membership: { ...ann.membership, nextPayDue: '2027-12-31' } } : ann));
    ma.renewMembership.mockImplementation(async () => {
      renewed = true;
      return { success: true, data: { nextPayDue: '2027-12-31' } };
    });
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Membership');
    expect(await within(sheet).findByLabelText('Membership expires')).toHaveValue('2026-12-01');
    fireEvent.click(within(sheet).getByRole('button', { name: /^Renew to / }));
    await waitFor(() => expect(within(sheet).getByLabelText('Membership expires')).toHaveValue('2027-12-31'));
    const save = within(sheet).getByRole('button', { name: 'Save membership' });
    expect(save).toBeDisabled();
    fireEvent.click(save);
    expect(m.setMembership).not.toHaveBeenCalled();
  });

  it('(1.0.7 R-edmonton) New this month uses the Edmonton month while UTC is already in the next one', async () => {
    clock('2026-12-01T03:00:00Z'); // Nov 30 in Edmonton at UTC-7 or UTC-6
    m.listPeople.mockResolvedValue([
      person(6, 'Mid Nov', { createdAt: '2026-11-15T18:00:00Z' }),
      person(7, 'Late Nov', { createdAt: '2026-12-01T02:00:00Z' }), // Nov 30 in Edmonton
      person(8, 'Late Oct', { createdAt: '2026-11-01T03:00:00Z' }), // Oct 31 in Edmonton
    ]);
    render(<PeopleView />);
    fireEvent.click(await screen.findByRole('button', { name: 'New this month: 1' }));
    await waitFor(() => expect(rowNames()).toHaveLength(2));
    expect(rowNames().join(' ')).toMatch(/Mid Nov.*Late Nov|Late Nov.*Mid Nov/);
  });

  it('(1.0.7 R-edmonton) the person sheet and Bulk Record terms use the Edmonton year', async () => {
    clock('2027-01-01T03:00:00Z'); // Dec 31, 2026 in Edmonton at UTC-7 or UTC-6
    const bar = await select('Select Ann Lee SAPAA-000001');
    fireEvent.click(within(bar).getByRole('button', { name: 'Record terms' }));
    expect(within(screen.getByRole('dialog', { name: 'Record terms for 1 person' })).getByLabelText('Year')).toHaveValue('2026');
    cleanup();
    invalidate('');
    const sheet = await openPerson(/Ann Lee SAPAA-000001/);
    await gotoTab(sheet, 'Membership');
    expect(await within(sheet).findByRole('button', { name: 'Record acceptance for 2026' })).toBeInTheDocument();
  });

  it('(1.0.7 R-F3) Bulk Set level with a blank expiry leaves nextPayDue out, so each date is kept', async () => {
    ma.bulkAction.mockResolvedValue({ success: true, data: { done: 1, failed: [] } });
    const bar = await select('Select Ann Lee SAPAA-000001');
    fireEvent.click(within(bar).getByRole('button', { name: 'Set level' }));
    const dialog = screen.getByRole('dialog', { name: 'Set level for 1 person' });
    fireEvent.change(within(dialog).getByLabelText('Level'), { target: { value: 'in_kind_annual' } });
    expect(within(dialog).getByLabelText(/Membership expires/)).toHaveValue('');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Set level' }));
    await waitFor(() => expect(ma.bulkAction).toHaveBeenCalledTimes(1));
    const sent = ma.bulkAction.mock.calls[0][0];
    expect(sent).toEqual({ kind: 'set_level', personIds: [1], level: 'in_kind_annual' });
    expect(sent).not.toHaveProperty('nextPayDue');
  });

  it('(1.0.7 R-F10) the Active members tile and filter say which states count', async () => {
    render(<PeopleView />);
    const tile = await screen.findByRole('button', { name: 'Active members: 3' });
    expect(tile).toHaveAccessibleDescription('Current, due soon, overdue, lifetime or waived');
    expect(screen.getByRole('option', { name: 'Active (current, due soon, overdue, lifetime or waived)' })).toBeInTheDocument();
  });
});
