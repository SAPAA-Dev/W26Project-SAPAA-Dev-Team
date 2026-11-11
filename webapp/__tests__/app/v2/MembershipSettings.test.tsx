import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import MembershipSettings from '@/app/v2/_components/admin/MembershipSettings';
import { invalidate } from '@/app/v2/_lib/useApi';
import { toast } from '@/app/v2/_components/admin/shared';
import * as membershipActions from '@/utils/membership-actions';
import * as personActions from '@/utils/person-actions';
import type { CustomFieldDefinition, MembershipLevel, PersonGroup } from '@/lib/personTypes';

let mockRole = 'admin';
// These tests cover the Groups tab, so groups are switched on here; the hidden state is tested in personFrankAnswers.test.tsx.
jest.mock('@/lib/membershipFeatures', () => ({ GROUPS_ENABLED: true }));
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }), usePathname: () => '/v2/admin/membership', useSearchParams: () => new URLSearchParams() }));
jest.mock('@/app/v2/_components/sites/PhotoHero', () => ({ __esModule: true, default: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
jest.mock('@/lib/api/v1/client', () => ({ ...jest.requireActual('@/lib/api/v1/client'), api: { me: () => Promise.resolve({ userId: 'u0', role: mockRole }) } }));
jest.mock('@/app/v2/_components/admin/shared', () => ({ ...jest.requireActual('@/app/v2/_components/admin/shared'), toast: jest.fn() }));
jest.mock('@/utils/person-actions', () => ({ listPeople: jest.fn() }));
jest.mock('@/utils/membership-actions', () =>
  Object.fromEntries(
    ['listLevels', 'saveLevel', 'reorderLevels', 'deleteLevel', 'listFieldDefinitions', 'saveFieldDefinition', 'reorderFieldDefinitions', 'archiveFieldDefinition', 'listGroups', 'saveGroup', 'archiveGroup', 'setGroupMembership', 'listGroupMembers']
      .map((n) => [n, jest.fn()]),
  ),
);
const ma = membershipActions as unknown as Record<string, jest.Mock>;
const pa = personActions as unknown as Record<string, jest.Mock>;

const level = (code: string, name: string, more: Partial<MembershipLevel> = {}): MembershipLevel => ({
  code, name, description: null, renewalMode: 'months', renewalMonths: 12, graceDays: 30, requiresApproval: false, active: true, shownInRoster: true, colour: 'forest', sortOrder: 0, memberCount: 0, ...more,
});
const levels = [
  level('paid_annual', 'Paid annual', { description: 'The usual membership.', memberCount: 5, colour: 'honey' }),
  level('lifetime', 'Lifetime', { renewalMode: 'never', renewalMonths: null, colour: 'sky' }),
  level('retired', 'Retired', { active: false, shownInRoster: false, requiresApproval: true, graceDays: 90 }),
];
const field = (id: number, label: string, more: Partial<CustomFieldDefinition> = {}): CustomFieldDefinition => ({
  id, key: label.toLowerCase().replace(/\W+/g, '_'), label, helpText: null, fieldType: 'text', options: [], required: false, visibility: 'admin', memberEditable: false, allowOther: false, appliesTo: null, sortOrder: id, archived: false, ...more,
});
const fields = [
  field(1, 'Internal code'),
  field(2, 'Region', { fieldType: 'select', options: ['North', 'South'], visibility: 'member', memberEditable: true, required: true }),
  field(3, 'Interests', { fieldType: 'multi_select', options: ['Birds'], visibility: 'roster', appliesTo: ['individual'] }),
  field(4, 'Notes line', { visibility: 'member' }),
];
const group = (id: number, name: string, more: Partial<PersonGroup> = {}): PersonGroup => ({ id, name, description: null, kind: 'committee', visibleToMembers: true, archived: false, memberCount: 2, ...more });
const groups = [group(1, 'Fen Committee', { description: 'Surveys fens.' }), group(2, 'Private Team', { kind: 'team', visibleToMembers: false }), group(3, 'Old Club', { archived: true })];

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('');
  mockRole = 'admin';
  ma.listLevels.mockResolvedValue(levels);
  ma.listFieldDefinitions.mockResolvedValue(fields);
  ma.listGroups.mockResolvedValue(groups);
  ma.listGroupMembers.mockResolvedValue([{ personId: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee', role: 'Chair', joinedAt: '2026-01-01' }]);
  pa.listPeople.mockResolvedValue([
    { id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee', mergedInto: null },
    { id: 2, memberNo: 'SAPAA-000002', displayName: 'Bob Ng', mergedInto: null },
  ]);
});

const gotoTab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));
const open = async () => {
  render(<MembershipSettings />);
  await screen.findByRole('tab', { name: 'Levels' });
};

describe('(1.0.7 MA-levels) membership settings: levels', () => {
  it('(1.0.7 MA-levels) lists the levels with renewal, grace, approval, roster and member count, and refuses a non-admin', async () => {
    await open();
    const rows = (await screen.findAllByRole('listitem')).filter((li) => /Paid annual|Lifetime|Retired/.test(li.textContent ?? ''));
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent('Renews every year');
    expect(rows[0]).toHaveTextContent('30 days of grace');
    expect(rows[0]).toHaveTextContent('5 people');
    expect(rows[1]).toHaveTextContent('Never expires');
    expect(rows[2]).toHaveTextContent('Needs approval');
    expect(rows[2]).toHaveTextContent('Not in the roster');
    expect(rows[2]).toHaveTextContent('Inactive');
    expect(screen.getByRole('link', { name: 'Back to settings' })).toHaveAttribute('href', '/v2/me/settings');
  });

  it('(1.0.7 MA-levels) refuses a non-admin and loads nothing', async () => {
    mockRole = 'steward';
    render(<MembershipSettings />);
    expect(await screen.findByText('Only admins change membership settings')).toBeInTheDocument();
    expect(ma.listLevels).not.toHaveBeenCalled();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('(1.0.7 MA-levels) tabs work with the arrow keys and name their panel', async () => {
    await open();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['Levels', 'Custom fields', 'Groups']);
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', tabs[1].id);
    fireEvent.keyDown(tabs[1], { key: 'End' });
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('Groups and committees')).toBeInTheDocument();
  });

  it('(1.0.7 MA-levels) creates a level: the code follows the name, the preview updates, and Save sends every setting', async () => {
    ma.saveLevel.mockResolvedValue({ success: true, data: { code: 'student' } });
    await open();
    fireEvent.click(await screen.findByRole('button', { name: 'New level' }));
    const dialog = screen.getByRole('dialog', { name: 'New level' });
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Student' } });
    expect(within(dialog).getByLabelText(/^Code/)).toHaveValue('student');
    expect(within(dialog).getByRole('group', { name: 'Preview' })).toHaveTextContent('Student');
    fireEvent.click(within(dialog).getByRole('radio', { name: /Sky/ }));
    fireEvent.click(within(dialog).getByRole('radio', { name: /Every N months/ }));
    fireEvent.change(within(dialog).getByLabelText(/Renews every/), { target: { value: '6' } });
    fireEvent.change(within(dialog).getByLabelText(/Grace period/), { target: { value: '14' } });
    expect(within(dialog).getByRole('group', { name: 'Preview' })).toHaveTextContent('Renews every 6 months, then 14 days of grace');
    fireEvent.click(within(dialog).getByRole('switch', { name: /Needs approval/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save level' }));
    await waitFor(() =>
      expect(ma.saveLevel).toHaveBeenCalledWith({
        code: 'student', name: 'Student', description: null, renewalMode: 'months', renewalMonths: 6, graceDays: 14, requiresApproval: true, active: true, shownInRoster: true, colour: 'sky',
      }),
    );
    expect(toast).toHaveBeenCalledWith('Student added.');
  });

  it('(1.0.7 MA-levels) checks the name, code and numbers before saving, and shows a server refusal', async () => {
    ma.saveLevel.mockResolvedValue({ success: false, error: 'A level with this code already exists.' });
    await open();
    fireEvent.click(await screen.findByRole('button', { name: 'New level' }));
    const dialog = screen.getByRole('dialog', { name: 'New level' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save level' }));
    expect(await within(dialog).findByText('Enter a name.')).toBeInTheDocument();
    expect(within(dialog).getByText(/Use 2 to 40 lowercase letters/)).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Student' } });
    fireEvent.click(within(dialog).getByRole('radio', { name: /Every N months/ }));
    fireEvent.change(within(dialog).getByLabelText(/Renews every/), { target: { value: '0' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save level' }));
    expect(await within(dialog).findByText('Enter a whole number of months from 1 to 120.')).toBeInTheDocument();
    expect(ma.saveLevel).not.toHaveBeenCalled();
    fireEvent.change(within(dialog).getByLabelText(/Renews every/), { target: { value: '12' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save level' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('A level with this code already exists.');
  });

  it('(1.0.7 MA-levels) edits a level, with the code locked, and a lifetime level hides renewal numbers', async () => {
    ma.saveLevel.mockResolvedValue({ success: true, data: { code: 'paid_annual' } });
    await open();
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Paid annual' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Paid annual' });
    expect(within(dialog).getByLabelText(/^Code/)).toHaveAttribute('readonly');
    fireEvent.click(within(dialog).getByRole('radio', { name: /Never expires/ }));
    expect(within(dialog).queryByLabelText(/Renews every/)).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save level' }));
    await waitFor(() => expect(ma.saveLevel).toHaveBeenCalledWith(expect.objectContaining({ code: 'paid_annual', renewalMode: 'never', renewalMonths: null, colour: 'honey' })));
  });

  it('(1.0.7 MA-levels) moves a level up and shows a failed move', async () => {
    ma.reorderLevels.mockResolvedValueOnce({ success: true }).mockResolvedValueOnce({ success: false, error: 'Only admins can do this.' });
    await open();
    expect(await screen.findByRole('button', { name: 'Move Paid annual up' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Move Lifetime up' }));
    await waitFor(() => expect(ma.reorderLevels).toHaveBeenCalledWith(['lifetime', 'paid_annual', 'retired']));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Move Lifetime down' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Move Lifetime down' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only admins can do this.');
  });

  it('(1.0.7 MA-levels) deletes an unused level, and shows why a level in use cannot be deleted', async () => {
    ma.deleteLevel.mockResolvedValueOnce({ success: false, error: '5 people have this level. Make it inactive instead.' }).mockResolvedValue({ success: true });
    await open();
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Paid annual' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Paid annual' }));
    let confirm = screen.getByRole('dialog', { name: 'Delete Paid annual?' });
    expect(confirm).toHaveTextContent('5 people have this level. Make it inactive instead.');
    fireEvent.click(within(confirm).getByRole('button', { name: 'Delete level' }));
    expect(await within(confirm).findByRole('alert')).toHaveTextContent('5 people have this level. Make it inactive instead.');
    expect(toast).not.toHaveBeenCalled();
    fireEvent.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Edit Retired' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Retired' }));
    confirm = screen.getByRole('dialog', { name: 'Delete Retired?' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Delete level' }));
    await waitFor(() => expect(ma.deleteLevel).toHaveBeenLastCalledWith('retired'));
    expect(toast).toHaveBeenCalledWith('Retired deleted.');
  });

  it('(1.0.7 MA-levels) shows an error with a retry when levels do not load', async () => {
    ma.listLevels.mockRejectedValueOnce(new Error('Database down')).mockResolvedValue(levels);
    await open();
    expect(await screen.findByText('Levels didn’t load')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Lifetime')).toBeInTheDocument();
  });
});

describe('(1.0.7 MA-fields) membership settings: custom fields', () => {
  const fieldsTab = async () => {
    await open();
    gotoTab('Custom fields');
    await screen.findByText('Internal code');
  };

  it('(1.0.7 MA-fields) groups fields by who sees them, with type, required, member-editable and applies-to tags', async () => {
    await fieldsTab();
    const admin = screen.getByRole('group', { name: 'Admin only' });
    const member = screen.getByRole('group', { name: 'The person and admins' });
    const roster = screen.getByRole('group', { name: 'Every member' });
    expect(within(admin).getByText('Internal code')).toBeInTheDocument();
    expect(within(member).getByText('Region')).toBeInTheDocument();
    expect(member).toHaveTextContent('Single choice');
    expect(member).toHaveTextContent('Required');
    expect(member).toHaveTextContent('Member can edit');
    expect(roster).toHaveTextContent('Multiple choice');
    expect(roster).toHaveTextContent('Individual only');
  });

  it('(1.0.7 MA-fields) the preview shows the input for the chosen type, with options, and the key follows the label', async () => {
    ma.saveFieldDefinition.mockResolvedValue({ success: true, data: { id: 9 } });
    await fieldsTab();
    fireEvent.click(screen.getByRole('button', { name: 'New field' }));
    const dialog = screen.getByRole('dialog', { name: 'New custom field' });
    const preview = within(dialog).getByRole('group', { name: 'Preview' });
    fireEvent.change(within(dialog).getByLabelText(/^Label/), { target: { value: 'Canoe skill' } });
    expect(within(dialog).getByLabelText(/^Key/)).toHaveValue('canoe_skill');
    expect(within(preview).getByLabelText('Canoe skill')).toHaveAttribute('type', 'text');
    fireEvent.change(within(dialog).getByLabelText('Type of answer'), { target: { value: 'select' } });
    fireEvent.change(within(dialog).getByLabelText('Option 1'), { target: { value: 'Beginner' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add an option' }));
    fireEvent.change(within(dialog).getByLabelText('Option 2'), { target: { value: 'Expert' } });
    expect(within(preview).getByRole('option', { name: 'Expert' })).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText('Type of answer'), { target: { value: 'checkbox' } });
    expect(within(preview).getByRole('checkbox', { name: 'Canoe skill' })).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText('Type of answer'), { target: { value: 'multi_select' } });
    expect(within(preview).getByRole('checkbox', { name: 'Beginner' })).toBeInTheDocument();
    fireEvent.click(within(preview).getByRole('checkbox', { name: 'Beginner' }));
    expect(within(preview).getByRole('checkbox', { name: 'Beginner' })).toBeChecked();
    fireEvent.change(within(dialog).getByLabelText('Type of answer'), { target: { value: 'date' } });
    expect(within(preview).getByLabelText('Canoe skill')).toHaveAttribute('type', 'date');
  });

  it('(1.0.7 MA-fields) saves a field with visibility, member-editable, required and applies-to', async () => {
    ma.saveFieldDefinition.mockResolvedValue({ success: true, data: { id: 9 } });
    await fieldsTab();
    fireEvent.click(screen.getByRole('button', { name: 'New field' }));
    const dialog = screen.getByRole('dialog', { name: 'New custom field' });
    fireEvent.change(within(dialog).getByLabelText(/^Label/), { target: { value: 'Canoe skill' } });
    fireEvent.change(within(dialog).getByLabelText('Type of answer'), { target: { value: 'select' } });
    fireEvent.change(within(dialog).getByLabelText('Option 1'), { target: { value: 'Beginner' } });
    expect(within(dialog).getByRole('switch', { name: /Members can edit it/ })).toBeDisabled();
    fireEvent.click(within(dialog).getByRole('radio', { name: /The person and admins/ }));
    fireEvent.click(within(dialog).getByRole('switch', { name: /Members can edit it/ }));
    fireEvent.click(within(dialog).getByRole('switch', { name: /^Required/ }));
    fireEvent.click(within(dialog).getByRole('switch', { name: /Applies to every kind of person/ }));
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Household' }));
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Organization' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save field' }));
    await waitFor(() =>
      expect(ma.saveFieldDefinition).toHaveBeenCalledWith({
        key: 'canoe_skill', label: 'Canoe skill', helpText: null, fieldType: 'select', options: ['Beginner'], required: true, visibility: 'member', memberEditable: true, allowOther: false, appliesTo: ['individual'],
      }),
    );
    expect(toast).toHaveBeenCalledWith('Canoe skill added.');
  });

  it('(1.0.7 MA-fields) checks the label, key and options, and shows a server refusal', async () => {
    ma.saveFieldDefinition.mockResolvedValue({ success: false, error: 'A field with this key already exists.' });
    await fieldsTab();
    fireEvent.click(screen.getByRole('button', { name: 'New field' }));
    const dialog = screen.getByRole('dialog', { name: 'New custom field' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save field' }));
    expect(await within(dialog).findByText('Enter a label.')).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/^Label/), { target: { value: 'Pick one' } });
    fireEvent.change(within(dialog).getByLabelText('Type of answer'), { target: { value: 'select' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save field' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Add at least one option.');
    expect(ma.saveFieldDefinition).not.toHaveBeenCalled();
    fireEvent.change(within(dialog).getByLabelText('Option 1'), { target: { value: 'A' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save field' }));
    await waitFor(() => expect(within(dialog).getByRole('alert')).toHaveTextContent('A field with this key already exists.'));
  });

  it('(1.0.7 MA-fields) archives and restores a field, moves one, and shows a failure', async () => {
    ma.archiveFieldDefinition.mockResolvedValueOnce({ success: true }).mockResolvedValueOnce({ success: false, error: 'Only admins can do this.' });
    ma.reorderFieldDefinitions.mockResolvedValue({ success: true });
    await fieldsTab();
    fireEvent.click(screen.getByRole('button', { name: 'Archive Internal code' }));
    await waitFor(() => expect(ma.archiveFieldDefinition).toHaveBeenCalledWith(1, true));
    expect(toast).toHaveBeenCalledWith('Internal code archived.');
    fireEvent.click(screen.getByRole('button', { name: 'Move Region down' }));
    await waitFor(() => expect(ma.reorderFieldDefinitions).toHaveBeenCalledWith([1, 4, 3, 2]));
    fireEvent.click(await screen.findByRole('button', { name: 'Archive Interests' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only admins can do this.');
  });

  it('(1.0.7 MA-fields) shows archived fields on request and restores one', async () => {
    ma.listFieldDefinitions.mockImplementation(async (archived?: boolean) => (archived ? [...fields, field(5, 'Old field', { archived: true })] : fields));
    ma.archiveFieldDefinition.mockResolvedValue({ success: true });
    await fieldsTab();
    expect(screen.queryByText('Old field')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: /Show archived fields/ }));
    expect(await screen.findByText('Old field')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Restore Old field' }));
    await waitFor(() => expect(ma.archiveFieldDefinition).toHaveBeenCalledWith(5, false));
  });

  it('(1.0.7 MA-fields) shows an empty state and a load error', async () => {
    ma.listFieldDefinitions.mockRejectedValueOnce(new Error('Timed out')).mockResolvedValue([]);
    await open();
    gotoTab('Custom fields');
    expect(await screen.findByText('Fields didn’t load')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No custom fields yet')).toBeInTheDocument();
  });
});

describe('(1.0.7 MA-groups) membership settings: groups', () => {
  const groupsTab = async () => {
    await open();
    gotoTab('Groups');
    await screen.findByText('Fen Committee');
  };

  it('(1.0.7 MA-groups) lists groups with kind, member count, hidden and archived', async () => {
    await groupsTab();
    const rows = screen.getAllByRole('listitem').filter((li) => /Fen Committee|Private Team|Old Club/.test(li.textContent ?? ''));
    expect(rows[0]).toHaveTextContent('Committee');
    expect(rows[0]).toHaveTextContent('2 members');
    expect(rows[1]).toHaveTextContent('Hidden from members');
    expect(within(screen.getByRole('group', { name: 'Archived groups' })).getByText('Old Club')).toBeInTheDocument();
  });

  it('(1.0.7 MA-groups) creates a group, and shows a refusal', async () => {
    ma.saveGroup.mockResolvedValueOnce({ success: false, error: 'A group with this name already exists.' }).mockResolvedValue({ success: true, data: { id: 4 } });
    await groupsTab();
    fireEvent.click(screen.getByRole('button', { name: 'New group' }));
    const dialog = screen.getByRole('dialog', { name: 'New group' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save group' }));
    expect(await within(dialog).findByText('Enter a name.')).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Bird Team' } });
    fireEvent.change(within(dialog).getByLabelText('Kind of group'), { target: { value: 'team' } });
    fireEvent.click(within(dialog).getByRole('switch', { name: /Visible to members/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save group' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('A group with this name already exists.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save group' }));
    await waitFor(() => expect(ma.saveGroup).toHaveBeenLastCalledWith({ name: 'Bird Team', description: null, kind: 'team', visibleToMembers: false }));
    expect(toast).toHaveBeenCalledWith('Bird Team added.');
  });

  it('(1.0.7 MA-groups) archives and restores a group', async () => {
    ma.archiveGroup.mockResolvedValue({ success: true });
    await groupsTab();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Fen Committee' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Edit Fen Committee' })).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(ma.archiveGroup).toHaveBeenCalledWith(1, true));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Old Club' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Edit Old Club' })).getByRole('button', { name: 'Restore' }));
    await waitFor(() => expect(ma.archiveGroup).toHaveBeenLastCalledWith(3, false));
  });

  it('(1.0.7 MA-groups) opens a group, adds a member with a role, changes a role and removes a member', async () => {
    ma.setGroupMembership.mockResolvedValue({ success: true });
    await groupsTab();
    fireEvent.click(screen.getByRole('button', { name: 'Members of Fen Committee' }));
    const dialog = screen.getByRole('dialog', { name: 'Fen Committee' });
    expect(await within(dialog).findByText(/SAPAA-000001, joined/)).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText('Find a person to add'), { target: { value: 'bob' } });
    expect(within(dialog).queryByRole('button', { name: 'Add Ann Lee to Fen Committee' })).not.toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText('Role'), { target: { value: 'Treasurer' } });
    fireEvent.click(await within(dialog).findByRole('button', { name: 'Add Bob Ng to Fen Committee' }));
    await waitFor(() => expect(ma.setGroupMembership).toHaveBeenCalledWith(1, 2, true, 'Treasurer'));

    fireEvent.change(within(dialog).getByLabelText('Role for Ann Lee'), { target: { value: 'Vice chair' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save role for Ann Lee' }));
    await waitFor(() => expect(ma.setGroupMembership).toHaveBeenLastCalledWith(1, 1, true, 'Vice chair'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove Ann Lee from the group' }));
    await waitFor(() => expect(ma.setGroupMembership).toHaveBeenLastCalledWith(1, 1, false, null));
    expect(toast).toHaveBeenCalledWith('Ann Lee removed from Fen Committee.');
  });

  it('(1.0.7 MA-groups) shows a failed membership change and a members load error', async () => {
    ma.setGroupMembership.mockResolvedValue({ success: false, error: 'This person is already in the group.' });
    ma.listGroupMembers.mockRejectedValueOnce(new Error('Timed out')).mockResolvedValue([{ personId: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee', role: null, joinedAt: '2026-01-01' }]);
    await groupsTab();
    fireEvent.click(screen.getByRole('button', { name: 'Members of Fen Committee' }));
    const dialog = screen.getByRole('dialog', { name: 'Fen Committee' });
    expect(await within(dialog).findByText('Members didn’t load')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Try again' }));
    fireEvent.click(await within(dialog).findByRole('button', { name: 'Remove Ann Lee from the group' }));
    expect(await within(dialog).findByText('This person is already in the group.')).toBeInTheDocument();
  });
});
