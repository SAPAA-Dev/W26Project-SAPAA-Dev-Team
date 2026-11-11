import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import MyMembership from '@/app/v2/me/MyMembership';
import { invalidate } from '@/app/v2/_lib/useApi';
import * as actions from '@/utils/person-actions';
import * as membershipActions from '@/utils/membership-actions';
import type { PersonProfile } from '@/lib/personTypes';

jest.mock('@/utils/person-actions', () => ({
  getMyProfile: jest.fn(),
  acceptTermsThisYear: jest.fn(),
  updateMyProfile: jest.fn(),
  setMyEmails: jest.fn(),
  setMyPhones: jest.fn(),
  setMyPhoto: jest.fn(),
  removeMyPhoto: jest.fn(),
}));
jest.mock('@/utils/membership-actions', () => ({ getMyGroups: jest.fn(), getMyFieldValues: jest.fn(), setMyFieldValues: jest.fn() }));
let mockGroups = true;
jest.mock('@/lib/membershipFeatures', () => ({ get GROUPS_ENABLED() { return mockGroups; } }));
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
const m = actions as unknown as Record<keyof typeof actions, jest.Mock>;
const ma = membershipActions as unknown as Record<string, jest.Mock>;

const profile = (more: Partial<PersonProfile> = {}): PersonProfile => ({
  personType: 'individual', firstName: 'Ann', lastName: 'Lee', otherNames: null, nickname: null, pronouns: 'she/her', preferredLogin: 'google',
  emails: [{ id: 1, email: 'ann@x.test', label: null, isPrimary: true }], phones: [{ id: 1, number: '780 555 0100', kind: 'mobile', isPrimary: true }],
  address: { street: null, city: 'Edmonton', province: 'AB', postalCode: null, country: 'Canada' }, nearestLeapYear: 1996, biography: 'Fens and bogs.', photoUrl: null,
  emergencyContact: { name: null, relationship: null, phone: null, notes: null },
  membership: { type: 'paid_annual', nextPayDue: '2027-03-01', waived: false, state: 'current' },
  termsAcceptances: [], acceptedTermsThisYear: false, shareContactWithMembers: false, sirRole: 'member', branchedFrom: null, branches: [], ...more,
});
const mine = (more: Partial<PersonProfile> = {}) => ({ personId: 1, memberNo: 'SAPAA-000123', displayName: 'Ann Lee', profile: profile(more) });

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('');
  mockGroups = true;
  m.getMyProfile.mockResolvedValue(mine());
  ma.getMyGroups.mockResolvedValue([]);
  ma.getMyFieldValues.mockResolvedValue([]);
});

describe('(1.0.7 F016f) the membership card', () => {
  it('(1.0.7 F016f) shows the member number, type, membership state and expiry date', async () => {
    render(<MyMembership />);
    const card = await screen.findByRole('article', { name: 'Membership card for Ann Lee' });
    expect(within(card).getByText('SAPAA-000123')).toHaveClass('font-mono');
    expect(card).toHaveTextContent('Individual');
    expect(card).toHaveTextContent('Paid annual');
    expect(card).toHaveTextContent('Current');
    expect(card).toHaveTextContent('Membership expires');
    expect(card).toHaveTextContent('2027');
  });

  it('(1.0.7 F016f) says waived, lifetime and none in words', async () => {
    m.getMyProfile.mockResolvedValue(mine({ membership: { type: 'in_kind_annual', nextPayDue: null, waived: true, state: 'waived' } }));
    const { unmount } = render(<MyMembership />);
    expect(await screen.findByText('Waived. No expiry date applies.')).toBeInTheDocument();
    unmount();
    invalidate('');
    m.getMyProfile.mockResolvedValue(mine({ membership: { type: 'lifetime', nextPayDue: null, waived: false, state: 'lifetime' } }));
    const second = render(<MyMembership />);
    expect(await screen.findByText('Lifetime member. Nothing to pay.')).toBeInTheDocument();
    second.unmount();
    invalidate('');
    m.getMyProfile.mockResolvedValue(mine({ membership: { type: null, nextPayDue: null, waived: false, state: 'none' } }));
    render(<MyMembership />);
    expect(await screen.findByText('No membership recorded yet.')).toBeInTheDocument();
    expect(screen.getByText('No membership')).toBeInTheDocument();
  });

  it('(1.0.7 F016f) links to the members roster, and shows nothing when no person is linked', async () => {
    const { unmount } = render(<MyMembership />);
    expect(await screen.findByRole('link', { name: /^Members/ })).toHaveAttribute('href', '/v2/members');
    unmount();
    invalidate('');
    m.getMyProfile.mockResolvedValue(null);
    const { container } = render(<MyMembership />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('(1.0.7 F016f) shows an error with a retry when the membership does not load', async () => {
    m.getMyProfile.mockRejectedValueOnce(new Error('Database down')).mockResolvedValue(mine());
    render(<MyMembership />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Your membership did not load');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('article', { name: /Membership card/ })).toBeInTheDocument();
  });
});

describe('(1.0.7 F016g) this year’s terms', () => {
  it('(1.0.7 F016g) shows the banner until the terms are accepted, then clears it', async () => {
    m.acceptTermsThisYear.mockImplementation(async () => {
      m.getMyProfile.mockResolvedValue(mine({ acceptedTermsThisYear: true }));
      return { success: true };
    });
    render(<MyMembership />);
    expect(await screen.findByText('Accept this year’s terms')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Read the terms' })).toHaveAttribute('href', expect.stringContaining('/terms'));
    fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
    await waitFor(() => expect(m.acceptTermsThisYear).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByText('Accept this year’s terms')).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('terms are accepted');
  });

  it('(1.0.7 F016g) keeps the banner and shows the error when accepting fails', async () => {
    m.acceptTermsThisYear.mockResolvedValue({ success: false, error: 'Sign in again to accept the terms.' });
    render(<MyMembership />);
    fireEvent.click(await screen.findByRole('button', { name: 'Accept' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign in again to accept the terms.');
    expect(screen.getByText('Accept this year’s terms')).toBeInTheDocument();
  });

  it('(1.0.7 R-edmonton) names the Edmonton year while UTC is already in the next one', async () => {
    // 03:00 UTC on Jan 1, 2027 is still Dec 31, 2026 in Edmonton, at UTC-7 or UTC-6. Only Date is faked; timers stay real.
    pretendNow('2027-01-01T03:00:00Z');
    try {
      m.acceptTermsThisYear.mockResolvedValue({ success: true });
      render(<MyMembership />);
      expect(await screen.findByText(/first, then accept for 2026\./)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('The 2026 terms are accepted.'));
    } finally {
      realNow();
    }
  });

  it('(1.0.7 F016g) shows no banner once the year is accepted', async () => {
    m.getMyProfile.mockResolvedValue(mine({ acceptedTermsThisYear: true }));
    render(<MyMembership />);
    await screen.findByRole('article', { name: /Membership card/ });
    expect(screen.queryByText('Accept this year’s terms')).not.toBeInTheDocument();
  });
});

describe('(1.0.7 F016d) Edit my details', () => {
  const open = async () => {
    render(<MyMembership />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit my details' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit my details' });
    await within(dialog).findByLabelText('Pronouns');
    return dialog;
  };

  it('(1.0.7 F016d) shows the member-editable fields and none of the admin-only ones', async () => {
    const dialog = await open();
    for (const label of ['Pronouns', 'Nickname', 'Email 1', 'Phone 1', 'Street address', 'City', 'Nearest leap year', 'Biography', 'Emergency contact name', 'Upload photo']) {
      expect(within(dialog).getByLabelText(label)).toBeInTheDocument();
    }
    expect(within(dialog).queryByRole('switch')).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/Show my emails and phones/)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Name shown')).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Type of Person')).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Membership type')).not.toBeInTheDocument();
    expect(within(dialog).getByLabelText('Pronouns')).toHaveValue('she/her');
    expect(within(dialog).getByLabelText('Nearest leap year')).toHaveValue('1996');
  });

  it('(1.0.7 F016d) saves my details and my phones, never my type or a share switch', async () => {
    m.updateMyProfile.mockResolvedValue({ success: true });
    m.setMyPhones.mockResolvedValue({ success: true });
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('Pronouns'), { target: { value: 'they/them' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add a phone number' }));
    fireEvent.change(within(dialog).getByLabelText('Phone 2'), { target: { value: '780 555 0199' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(m.setMyPhones).toHaveBeenCalled());
    expect(m.updateMyProfile).toHaveBeenCalledWith(expect.objectContaining({ pronouns: 'they/them' }));
    expect(m.updateMyProfile.mock.calls[0][0]).not.toHaveProperty('personType');
    expect(m.updateMyProfile.mock.calls[0][0]).not.toHaveProperty('shareContactWithMembers');
    expect(m.updateMyProfile.mock.calls[0][0]).not.toHaveProperty('displayName');
    expect(m.setMyPhones).toHaveBeenCalledWith([
      { number: '780 555 0100', kind: 'mobile', isPrimary: true },
      { number: '780 555 0199', kind: 'mobile', isPrimary: false },
    ]);
    expect(m.setMyEmails).not.toHaveBeenCalled();
    expect(await screen.findByText('Your details were saved.')).toBeInTheDocument();
  });

  it('(1.0.7 F016d) shows a refused save and keeps the sheet open', async () => {
    m.updateMyProfile.mockResolvedValue({ success: false, error: 'The biography must be 500 characters or fewer.' });
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('Biography'), { target: { value: 'Hello' } });
    expect(within(dialog).getByText('5/500')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('The biography must be 500 characters or fewer.');
    expect(dialog).toHaveAttribute('open');
  });

  it('(1.0.7 F016d) uploads my photo through my own action', async () => {
    m.setMyPhoto.mockResolvedValue({ success: true, data: { photoUrl: 'https://img.test/me.jpg' } });
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('Upload photo'), { target: { files: [new File(['x'], 'me.webp', { type: 'image/webp' })] } });
    await waitFor(() => expect(m.setMyPhoto).toHaveBeenCalledWith(expect.any(FormData)));
    expect(await within(dialog).findByRole('button', { name: 'Remove photo' })).toBeInTheDocument();
  });
});

describe('(1.0.7 MA-me) level colour, groups and member-editable fields', () => {
  const fieldDef = (id: number, label: string, more: Partial<import('@/lib/personTypes').CustomFieldDefinition> = {}): import('@/lib/personTypes').CustomFieldDefinition => ({
    id, key: label.toLowerCase().replace(/\W+/g, '_'), label, helpText: null, fieldType: 'text', options: [], required: false, visibility: 'member', memberEditable: true, allowOther: false, appliesTo: null, sortOrder: id, archived: false, ...more,
  });

  it('(1.0.7 MA-me) shows the level name with its colour, the groups with roles, and member since on the card', async () => {
    m.getMyProfile.mockResolvedValue(mine({ membership: { type: 'student', nextPayDue: '2027-03-01', waived: false, state: 'current', levelName: 'Student', levelColour: 'sky', memberSince: '2024-03-15', levelChangedAt: null } }));
    ma.getMyGroups.mockResolvedValue([
      { groupId: 7, name: 'Fen Committee', kind: 'committee', role: 'Chair', joinedAt: '2026-01-01' },
      { groupId: 8, name: 'Bird Team', kind: 'team', role: null, joinedAt: '2026-02-01' },
    ]);
    render(<MyMembership />);
    const card = await screen.findByRole('article', { name: 'Membership card for Ann Lee' });
    expect(card).toHaveTextContent('Student');
    expect(card).toHaveTextContent('Member since March 2024');
    const groups = await within(card).findByRole('list', { name: 'Groups' });
    expect(groups).toHaveTextContent('Fen Committee · Chair');
    expect(groups).toHaveTextContent('Bird Team');
  });

  it('(1.0.7 MA-me) shows the card without groups when they do not load', async () => {
    ma.getMyGroups.mockRejectedValue(new Error('Timed out'));
    render(<MyMembership />);
    const card = await screen.findByRole('article', { name: 'Membership card for Ann Lee' });
    expect(within(card).queryByRole('list', { name: 'Groups' })).not.toBeInTheDocument();
    expect(card).toHaveTextContent('Paid annual');
  });

  const open = async () => {
    render(<MyMembership />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit my details' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit my details' });
    await within(dialog).findByLabelText('Pronouns');
    return dialog;
  };

  it('(1.0.7 MA-me) edits only the member-editable custom fields and saves them', async () => {
    ma.getMyFieldValues.mockResolvedValue([
      { field: fieldDef(1, 'Preferred region', { fieldType: 'select', options: ['North', 'South'] }), value: 'North', updatedAt: null },
      { field: fieldDef(2, 'Membership notes', { memberEditable: false }), value: 'Set by SAPAA', updatedAt: null },
      { field: fieldDef(3, 'Boat licence', { fieldType: 'checkbox' }), value: false, updatedAt: null },
    ]);
    ma.setMyFieldValues.mockResolvedValue({ success: true });
    const dialog = await open();
    const form = await within(dialog).findByRole('form', { name: 'More details' });
    expect(within(form).getByLabelText('Preferred region')).toHaveValue('North');
    expect(within(dialog).queryByLabelText('Membership notes')).not.toBeInTheDocument();
    fireEvent.change(within(form).getByLabelText('Preferred region'), { target: { value: 'South' } });
    fireEvent.click(within(form).getByRole('checkbox', { name: 'Boat licence' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Save details' }));
    await waitFor(() =>
      expect(ma.setMyFieldValues).toHaveBeenCalledWith([
        { fieldId: 1, value: 'South' },
        { fieldId: 3, value: true },
      ]),
    );
    expect(await screen.findByText('Your details were saved.')).toBeInTheDocument();
  });

  it('(1.0.7 MA-me) shows a refused save, a required field left empty, and no section when nothing is editable', async () => {
    ma.getMyFieldValues.mockResolvedValue([{ field: fieldDef(1, 'Licence number', { required: true }), value: null, updatedAt: null }]);
    ma.setMyFieldValues.mockResolvedValue({ success: false, error: 'Licence number is too long.' });
    let dialog = await open();
    const form = await within(dialog).findByRole('form', { name: 'More details' });
    fireEvent.click(within(form).getByRole('button', { name: 'Save details' }));
    expect(await within(form).findByText('Licence number is required.')).toBeInTheDocument();
    expect(ma.setMyFieldValues).not.toHaveBeenCalled();
    fireEvent.change(within(form).getByLabelText(/^Licence number/), { target: { value: 'x'.repeat(50) } });
    fireEvent.click(within(form).getByRole('button', { name: 'Save details' }));
    expect(await within(form).findByText('Licence number is too long.')).toBeInTheDocument();
    expect(dialog).toHaveAttribute('open');

    cleanup();
    invalidate('');
    ma.getMyFieldValues.mockResolvedValue([{ field: fieldDef(2, 'Admin only note', { memberEditable: false }), value: 'x', updatedAt: null }]);
    dialog = await open();
    expect(within(dialog).queryByRole('form', { name: 'More details' })).not.toBeInTheDocument();
  });

  it('(1.0.7 MA-me) says so when the custom fields do not load', async () => {
    ma.getMyFieldValues.mockRejectedValue(new Error('Timed out'));
    const dialog = await open();
    expect(await within(dialog).findByText('More details didn’t load')).toBeInTheDocument();
  });
});

describe('(1.0.7 FA-8) profile incomplete on my page', () => {
  it('(1.0.7 FA-8) lists what is missing and opens Edit my details from the banner', async () => {
    m.getMyProfile.mockResolvedValue({ ...mine(), missingRequired: ['Street address', 'Terms accepted this year'] });
    render(<MyMembership />);
    const banner = await screen.findByRole('region', { name: /Your profile is missing/ });
    expect(banner).toHaveTextContent('Your profile is missing: Street address, Terms accepted this year');
    fireEvent.click(within(banner).getByRole('button', { name: 'Edit my details' }));
    expect(await screen.findByRole('dialog', { name: 'Edit my details' })).toBeInTheDocument();
  });

  it('(1.0.7 FA-8) shows no banner when nothing is missing', async () => {
    m.getMyProfile.mockResolvedValue({ ...mine(), missingRequired: [] });
    render(<MyMembership />);
    await screen.findByRole('article', { name: /Membership card/ });
    expect(screen.queryByRole('region', { name: /Your profile is missing/ })).not.toBeInTheDocument();
  });

  it('(1.0.7 FA-8) shows the server refusal when a required detail would be cleared', async () => {
    m.getMyProfile.mockResolvedValue({ ...mine(), missingRequired: [] });
    m.setMyEmails.mockResolvedValue({ success: false, error: 'Email is required.' });
    m.updateMyProfile.mockResolvedValue({ success: true });
    render(<MyMembership />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit my details' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit my details' });
    fireEvent.click(await within(dialog).findByRole('button', { name: 'Remove email 1' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Email is required.');
    expect(dialog).toHaveAttribute('open');
  });
});

describe('(1.0.7 FA-9) groups are hidden on my page while they are switched off', () => {
  it('(1.0.7 FA-9) does not ask for or show my groups', async () => {
    mockGroups = false;
    ma.getMyGroups.mockResolvedValue([{ groupId: 7, name: 'Fen Committee', kind: 'committee', role: 'Chair', joinedAt: '2026-01-01' }]);
    render(<MyMembership />);
    const card = await screen.findByRole('article', { name: 'Membership card for Ann Lee' });
    expect(within(card).queryByRole('list', { name: 'Groups' })).not.toBeInTheDocument();
    expect(ma.getMyGroups).not.toHaveBeenCalled();
  });
});

describe('(1.0.7 FA-5) a pending membership on my page', () => {
  it('(1.0.7 FA-5) shows Pending and says an admin must approve it', async () => {
    m.getMyProfile.mockResolvedValue(mine({ membership: { type: 'paid_annual', nextPayDue: null, waived: false, state: 'pending', approvedAt: null } }));
    render(<MyMembership />);
    const card = await screen.findByRole('article', { name: 'Membership card for Ann Lee' });
    expect(card).toHaveTextContent('Pending');
    expect(card).toHaveTextContent('Waiting for an admin to approve this membership.');
  });
});

describe('(1.0.7 FA-6) the Other answer in Edit my details', () => {
  const sel = { id: 9, key: 'volunteer_interests', label: 'Volunteer interests', helpText: null, fieldType: 'multi_select' as const, options: ['Newsletter', 'Field trips'], required: false, visibility: 'member' as const, memberEditable: true, allowOther: true, appliesTo: null, sortOrder: 9, archived: false };

  it('(1.0.7 FA-6) saves a ticked option and an Other answer as "Other: text"', async () => {
    ma.getMyFieldValues.mockResolvedValue([{ field: sel, value: [], updatedAt: null }]);
    ma.setMyFieldValues.mockResolvedValue({ success: true });
    render(<MyMembership />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit my details' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit my details' });
    const form = await within(dialog).findByRole('form', { name: 'More details' });
    fireEvent.click(within(form).getByRole('checkbox', { name: 'Field trips' }));
    fireEvent.click(within(form).getByRole('checkbox', { name: 'Other' }));
    fireEvent.change(within(form).getByLabelText('Volunteer interests: describe your other answer'), { target: { value: 'Seed collecting' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Save details' }));
    await waitFor(() => expect(ma.setMyFieldValues).toHaveBeenCalledWith([{ fieldId: 9, value: ['Field trips', 'Other: Seed collecting'] }]));
  });

  it('(1.0.7 FA-6) shows a saved Other answer, and the server refusal for a bad one', async () => {
    ma.getMyFieldValues.mockResolvedValue([{ field: sel, value: ['Other: Seed collecting'], updatedAt: null }]);
    ma.setMyFieldValues.mockResolvedValue({ success: false, error: 'Volunteer interests: the other answer must be 80 characters or fewer.' });
    render(<MyMembership />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit my details' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit my details' });
    const form = await within(dialog).findByRole('form', { name: 'More details' });
    expect(within(form).getByRole('checkbox', { name: 'Other' })).toBeChecked();
    const other = within(form).getByLabelText('Volunteer interests: describe your other answer');
    expect(other).toHaveValue('Seed collecting');
    fireEvent.change(other, { target: { value: 'Seed collecting in the spring' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Save details' }));
    expect(await within(form).findByRole('alert')).toHaveTextContent('the other answer must be 80 characters or fewer');
    fireEvent.change(other, { target: { value: '' } });
    expect(within(form).getByText(/An empty Other is not saved/)).toBeInTheDocument();
  });
});
