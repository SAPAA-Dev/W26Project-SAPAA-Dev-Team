import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MyMembership from '@/app/v2/me/MyMembership';
import { invalidate } from '@/app/v2/_lib/useApi';
import * as actions from '@/utils/person-actions';
import * as membershipActions from '@/utils/membership-actions';
import type { CustomFieldValue, PersonProfile, PersonProfileInput } from '@/lib/personTypes';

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

afterEach(realNow);

describe('US 9.0.1 contact and emergency details', () => {
  const shirt = (value: string | null): CustomFieldValue => ({
    field: { id: 12, key: 'tshirt_size', label: 'T-shirt size', helpText: null, fieldType: 'select', options: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'], required: false, visibility: 'member', memberEditable: true, allowOther: false, appliesTo: null, sortOrder: 12, archived: false },
    value, updatedAt: null,
  });
  const open = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Edit my details' }));
    return screen.getByRole('dialog', { name: 'Edit my details' });
  };

  it('(9.0.1 AT1) shows saved name, emails, phones, T-shirt size and emergency contact on the profile', async () => {
    m.getMyProfile.mockResolvedValue(mine({ emergencyContact: { name: 'Pat Lee', relationship: 'Partner', phone: '780 555 0199', notes: 'Call first' } }));
    ma.getMyFieldValues.mockResolvedValue([shirt('M')]);
    render(<MyMembership />);
    const contact = await screen.findByRole('region', { name: 'Contact details' });
    expect(contact).toHaveTextContent('Ann Lee');
    expect(contact).toHaveTextContent('ann@x.test (primary)');
    expect(contact).toHaveTextContent('780 555 0100 (mobile, primary)');
    await waitFor(() => expect(contact).toHaveTextContent('T-shirt sizeM'));
    const emergency = screen.getByRole('region', { name: 'Emergency contact' });
    for (const value of ['Pat Lee', 'Partner', '780 555 0199', 'Call first']) expect(emergency).toHaveTextContent(value);
  });

  it('(9.0.1 AT1) saves contact details and a custom T-shirt size and reads them after a new page opens', async () => {
    let saved = mine();
    let size = shirt(null);
    m.getMyProfile.mockImplementation(async () => saved);
    ma.getMyFieldValues.mockImplementation(async () => [size]);
    m.updateMyProfile.mockImplementation(async (patch) => {
      saved = { ...saved, profile: { ...saved.profile, emergencyContact: patch.emergencyContact } };
      return { success: true };
    });
    m.setMyEmails.mockImplementation(async (emails) => {
      saved = { ...saved, profile: { ...saved.profile, emails: emails.map((email: object, index: number) => ({ ...email, id: index + 1 })) } };
      return { success: true };
    });
    m.setMyPhones.mockImplementation(async (phones) => {
      saved = { ...saved, profile: { ...saved.profile, phones: phones.map((phone: object, index: number) => ({ ...phone, id: index + 1 })) } };
      return { success: true };
    });
    ma.setMyFieldValues.mockImplementation(async ([entry]) => { size = shirt(entry.value); return { success: true }; });
    render(<MyMembership />);
    let dialog = await open();
    for (const [label, value] of [['Email 1', 'new@example.test'], ['Phone 1', '780 555 0111'], ['Emergency contact name', 'Pat Lee'], ['Emergency contact phone', '780 555 0199'], ['Emergency contact relationship', 'Partner']]) {
      fireEvent.change(within(dialog).getByLabelText(new RegExp(`^${label}`)), { target: { value } });
    }
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    dialog = await open();
    fireEvent.change(await within(dialog).findByLabelText('T-shirt size'), { target: { value: 'L' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save details' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    cleanup();
    invalidate('');
    render(<MyMembership />);
    const contact = await screen.findByRole('region', { name: 'Contact details' });
    for (const value of ['Ann Lee', 'new@example.test', '780 555 0111']) expect(contact).toHaveTextContent(value);
    await waitFor(() => expect(contact).toHaveTextContent('T-shirt sizeL'));
    expect(screen.getByRole('region', { name: 'Emergency contact' })).toHaveTextContent('Pat LeeRelationshipPartnerPhone780 555 0199');
    expect(ma.setMyFieldValues).toHaveBeenCalledWith([{ fieldId: 12, value: 'L' }]);
  });

  it('(9.0.1 AT1) keeps the saved profile when a save fails and marks empty details as not set', async () => {
    m.updateMyProfile.mockResolvedValue({ success: false, error: 'The change could not be saved.' });
    render(<MyMembership />);
    const emergency = await screen.findByRole('region', { name: 'Emergency contact' });
    expect(within(emergency).getAllByText('Not set')).toHaveLength(4);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('Emergency contact name'), { target: { value: 'Pat' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('The change could not be saved.');
    expect(emergency).not.toHaveTextContent('Pat');
    expect(m.setMyEmails).not.toHaveBeenCalled();
    expect(m.setMyPhones).not.toHaveBeenCalled();
  });

  it('(9.0.1 AT1) offers the seven T-shirt sizes and keeps the stored size after a failed save', async () => {
    ma.getMyFieldValues.mockResolvedValue([shirt('M')]);
    ma.setMyFieldValues.mockResolvedValue({ success: false, error: 'No network.' });
    render(<MyMembership />);
    const dialog = await open();
    const select = await within(dialog).findByRole('combobox', { name: 'T-shirt size' });
    expect(within(select).getAllByRole('option').map((option) => option.textContent)).toEqual(['Not chosen', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']);
    fireEvent.change(select, { target: { value: 'L' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save details' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('No network.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('region', { name: 'Contact details' })).toHaveTextContent('T-shirt sizeM');
    const reopened = await open();
    expect(await within(reopened).findByRole('combobox', { name: 'T-shirt size' })).toHaveValue('M');
  });

  it.each([true, false])('(9.0.1 AT2) reopens the profile with the stored emergency phone after save success=%s', async (success) => {
    let saved = mine({ emergencyContact: { name: 'Pat', relationship: 'Partner', phone: '780 555 0100', notes: null } });
    m.getMyProfile.mockImplementation(async () => saved);
    m.updateMyProfile.mockImplementation(async (patch) => {
      if (!success) return { success: false, error: 'No network.' };
      saved = { ...saved, profile: { ...saved.profile, emergencyContact: patch.emergencyContact } };
      return { success: true };
    });
    render(<MyMembership />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('Emergency contact phone'), { target: { value: '780 555 0199' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    if (success) await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    else expect(await within(dialog).findByRole('alert')).toHaveTextContent('No network.');
    cleanup();
    invalidate('');
    render(<MyMembership />);
    const emergency = await screen.findByRole('region', { name: 'Emergency contact' });
    expect(emergency).toHaveTextContent(success ? '780 555 0199' : '780 555 0100');
    const reopened = await open();
    expect(within(reopened).getByLabelText('Emergency contact phone')).toHaveValue(success ? '780 555 0199' : '780 555 0100');
  });

  it('(9.0.1 AT3) refuses an email with no @, marks the field and permits a corrected address', async () => {
    m.updateMyProfile.mockResolvedValue({ success: true });
    m.setMyEmails.mockResolvedValue({ success: true });
    render(<MyMembership />);
    const dialog = await open();
    const email = within(dialog).getByLabelText('Email 1');
    fireEvent.change(email, { target: { value: 'wrong.example.test' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('not a valid email');
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('Enter a valid email address, like name@example.com.');
    expect(m.updateMyProfile).not.toHaveBeenCalled();
    expect(m.setMyEmails).not.toHaveBeenCalled();
    fireEvent.change(email, { target: { value: 'valid@example.test' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(m.setMyEmails).toHaveBeenCalledWith([{ email: 'valid@example.test', label: null, isPrimary: true }]);
  });
});

describe('(1.0.7 AT14, 9.0.1 AT2) saved details after reopening the editor', () => {
  const open = async () => {
    const buttons = await screen.findAllByRole('button', { name: 'Edit my details' });
    await waitFor(() => buttons.forEach((button) => expect(button).toBeEnabled()));
    await act(async () => fireEvent.click(buttons[0]));
    return screen.getByRole('dialog', { name: 'Edit my details' });
  };

  it.each([
    ['Biography', 'Updated biography. Final character: Z', false],
    ['Biography', 'Updated biography. Final character: Z', true],
    ['Emergency contact phone', '780 555 0199', false],
  ] as const)('(1.0.7 AT14, 9.0.1 AT2) waits for the saved %s "%s" before reopening; Tab first: %s', async (label, value, tabFirst) => {
    const user = userEvent.setup();
    let stored = { ...mine(), missingRequired: ['Street address'] };
    let finishRead: (value: typeof stored) => void = () => {};
    const pendingRead = new Promise<typeof stored>((resolve) => { finishRead = resolve; });
    m.getMyProfile.mockImplementation(async () => stored).mockResolvedValueOnce(stored).mockReturnValueOnce(pendingRead);
    m.updateMyProfile.mockImplementation(async (patch: PersonProfileInput) => {
      stored = { ...stored, profile: {
        ...stored.profile, biography: patch.biography ?? null, nickname: patch.nickname ?? null,
        emergencyContact: { ...stored.profile.emergencyContact, ...patch.emergencyContact },
      } };
      return { success: true };
    });
    render(<MyMembership />);
    const dialog = await open();
    const field = within(dialog).getByLabelText(label);
    await user.clear(field);
    await user.type(field, value);
    if (tabFirst) await user.tab();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(m.getMyProfile).toHaveBeenCalledTimes(2);
    const buttons = screen.getAllByRole('button', { name: 'Edit my details' });
    expect(buttons).toHaveLength(2);
    buttons.forEach((button) => {
      expect(button).toBeDisabled();
      fireEvent.click(button);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Profile update' })).toHaveTextContent('Loading saved details');
    await act(async () => finishRead(stored));
    const reopened = await open();
    expect(within(reopened).getByLabelText(label)).toHaveValue(value);
    fireEvent.change(within(reopened).getByLabelText('Nickname'), { target: { value: 'Annie' } });
    fireEvent.click(within(reopened).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(m.updateMyProfile).toHaveBeenCalledTimes(2));
    expect(label === 'Biography' ? stored.profile.biography : stored.profile.emergencyContact.phone).toBe(value);
  });

  it.each(['refused', 'network'] as const)('(1.0.7 AT14, 9.0.1 AT2) retains typed text and permits retry after a %s save failure', async (failure) => {
    m.updateMyProfile.mockResolvedValue({ success: true });
    if (failure === 'refused') m.updateMyProfile.mockResolvedValueOnce({ success: false, error: 'The change could not be saved.' });
    else m.updateMyProfile.mockRejectedValueOnce(new Error('No network.'));
    render(<MyMembership />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('Biography'), { target: { value: 'Updated biography.' } });
    fireEvent.change(within(dialog).getByLabelText('Emergency contact phone'), { target: { value: '780 555 0199' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(failure === 'refused' ? 'The change could not be saved.' : 'No network.');
    expect(dialog).toHaveAttribute('open');
    expect(within(dialog).getByLabelText('Biography')).toHaveValue('Updated biography.');
    expect(within(dialog).getByLabelText('Emergency contact phone')).toHaveValue('780 555 0199');
    expect(m.getMyProfile).toHaveBeenCalledTimes(1);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(m.updateMyProfile).toHaveBeenLastCalledWith(expect.objectContaining({ biography: 'Updated biography.', emergencyContact: expect.objectContaining({ phone: '780 555 0199' }) }));
  });

  it('(1.0.7 AT14, 9.0.1 AT2) retries a failed profile refresh before it permits editing', async () => {
    const saved = mine({ biography: 'Updated biography.' });
    m.getMyProfile.mockResolvedValueOnce(mine()).mockRejectedValueOnce(new Error('No network.')).mockResolvedValue(saved);
    m.updateMyProfile.mockResolvedValue({ success: true });
    render(<MyMembership />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('Biography'), { target: { value: 'Updated biography.' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Your membership did not load')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit my details' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
    expect(within(await open()).getByLabelText('Biography')).toHaveValue('Updated biography.');
  });

  it('(1.0.7 AT14) waits for the saved custom fields before it permits editing', async () => {
    let finishRead: (value: CustomFieldValue[]) => void = () => {};
    const pendingRead = new Promise<CustomFieldValue[]>((resolve) => { finishRead = resolve; });
    ma.getMyFieldValues.mockResolvedValueOnce([]).mockReturnValueOnce(pendingRead);
    m.updateMyProfile.mockResolvedValue({ success: true });
    render(<MyMembership />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('Biography'), { target: { value: 'Updated biography.' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(screen.getByRole('button', { name: 'Edit my details' })).toBeDisabled();
    await act(async () => finishRead([]));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit my details' })).toBeEnabled());
  });

  it('(1.0.7 AT14) retains an open draft while the profile refreshes after a photo upload', async () => {
    m.getMyProfile.mockResolvedValueOnce(mine()).mockResolvedValue(mine({ photoUrl: 'https://img.test/me.jpg' }));
    m.setMyPhoto.mockResolvedValue({ success: true, data: { photoUrl: 'https://img.test/me.jpg' } });
    render(<MyMembership />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('Biography'), { target: { value: 'Unsaved biography.' } });
    fireEvent.change(within(dialog).getByLabelText('Upload photo'), { target: { files: [new File(['photo'], 'me.webp', { type: 'image/webp' })] } });
    await waitFor(() => expect(m.getMyProfile).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByRole('status', { name: 'Profile update' })).toBeEmptyDOMElement());
    expect(screen.getByRole('dialog', { name: 'Edit my details' })).toBe(dialog);
    expect(dialog).toHaveAttribute('open');
    expect(within(dialog).getByLabelText('Biography')).toHaveValue('Unsaved biography.');
    expect(m.updateMyProfile).not.toHaveBeenCalled();
  });

  it('(1.0.7 AT14, 9.0.1 AT2) retains an open draft through failed photo refreshes and a successful retry', async () => {
    const user = userEvent.setup();
    const refreshed = mine({ photoUrl: 'https://img.test/me.jpg' });
    let finishRead: (value: typeof refreshed) => void = () => {};
    const pendingRead = new Promise<typeof refreshed>((resolve) => { finishRead = resolve; });
    m.getMyProfile.mockResolvedValueOnce(mine())
      .mockRejectedValueOnce(new Error('No network.'))
      .mockRejectedValueOnce(new Error('Still no network.'))
      .mockReturnValueOnce(pendingRead);
    m.setMyPhoto.mockResolvedValue({ success: true, data: { photoUrl: refreshed.profile.photoUrl } });
    render(<MyMembership />);
    const dialog = await open();
    const biography = within(dialog).getByLabelText('Biography');
    const emergencyPhone = within(dialog).getByLabelText('Emergency contact phone');
    fireEvent.change(biography, { target: { value: 'Unsaved biography.' } });
    fireEvent.change(emergencyPhone, { target: { value: '780 555 0199' } });
    await user.upload(within(dialog).getByLabelText('Upload photo'), new File(['photo'], 'me.webp', { type: 'image/webp' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('No network.');
    expect(screen.getByRole('dialog', { name: 'Edit my details' })).toBe(dialog);
    expect(biography).toHaveValue('Unsaved biography.');
    expect(emergencyPhone).toHaveValue('780 555 0199');
    expect(within(dialog).getByRole('button', { name: 'Remove photo' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Try again' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Still no network.');
    expect(screen.getByRole('dialog', { name: 'Edit my details' })).toBe(dialog);
    expect(biography).toHaveValue('Unsaved biography.');
    expect(emergencyPhone).toHaveValue('780 555 0199');

    await user.click(within(dialog).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(m.getMyProfile).toHaveBeenCalledTimes(4));
    expect(screen.getByRole('dialog', { name: 'Edit my details' })).toBe(dialog);
    expect(biography).toHaveValue('Unsaved biography.');
    fireEvent.change(biography, { target: { value: 'Unsaved biography. Still editing.' } });
    await act(async () => finishRead(refreshed));
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Edit my details' })).toBe(dialog);
    expect(within(dialog).getByLabelText('Biography')).toBe(biography);
    expect(biography).toHaveValue('Unsaved biography. Still editing.');
    expect(emergencyPhone).toHaveValue('780 555 0199');
    expect(m.setMyPhoto).toHaveBeenCalledTimes(1);
    expect(m.updateMyProfile).not.toHaveBeenCalled();
    expect(m.setMyEmails).not.toHaveBeenCalled();
    expect(m.setMyPhones).not.toHaveBeenCalled();
    expect(ma.setMyFieldValues).not.toHaveBeenCalled();
  });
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
  it('(#526 AT1) replaces the Accept button with a persistent status after acceptance', async () => {
    const year = Number(jest.requireActual('@/lib/dates').edmontonToday().slice(0, 4));
    m.acceptTermsThisYear.mockImplementation(async () => {
      m.getMyProfile.mockResolvedValue(mine({
        acceptedTermsThisYear: true,
        termsAcceptances: [{ year, acceptedAt: '2026-11-20T12:00:00Z', recordedByEmail: null }],
      }));
      return { success: true };
    });
    const { unmount } = render(<MyMembership />);
    expect(await screen.findByText('Accept this year’s terms')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Read the terms' })).toHaveAttribute('href', expect.stringContaining('/terms'));
    const button = screen.getByRole('button', { name: 'Accept' });
    button.focus();
    fireEvent.click(button);
    await waitFor(() => expect(m.acceptTermsThisYear).toHaveBeenCalledTimes(1));
    const terms = screen.getByRole('region', { name: 'Membership terms' });
    const statusHeading = await within(terms).findByRole('heading', { name: /membership terms accepted/i });
    await waitFor(() => expect(statusHeading).toHaveFocus());
    expect(within(terms).queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument();
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent('terms are accepted');
    unmount();
    invalidate('my-person');
    render(<MyMembership />);
    expect(await screen.findByRole('heading', { name: /membership terms accepted/i })).toBeInTheDocument();
  });

  it('(#526 AT1) keeps Accept enabled and shows the error when accepting fails', async () => {
    m.acceptTermsThisYear.mockResolvedValue({ success: false, error: 'Sign in again to accept the terms.' });
    render(<MyMembership />);
    fireEvent.click(await screen.findByRole('button', { name: 'Accept' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign in again to accept the terms.');
    expect(screen.getByRole('button', { name: 'Accept' })).toBeEnabled();
    expect(screen.getByText('Accept this year’s terms')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /membership terms accepted/i })).not.toBeInTheDocument();
  });

  it('(1.0.7 R-edmonton) names the Edmonton year while UTC is already in the next one', async () => {
    // 03:00 UTC on Jan 1, 2027 is still Dec 31, 2026 in Edmonton, at UTC-7 or UTC-6. Only Date is faked; timers stay real.
    pretendNow('2027-01-01T03:00:00Z');
    try {
      m.acceptTermsThisYear.mockResolvedValue({ success: true });
      render(<MyMembership />);
      expect(await screen.findByText(/Accept the 2026 membership terms after reading them\./)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
      await waitFor(() => expect(screen.getByRole('status', { name: '' })).toHaveTextContent('Your membership terms are accepted.'));
    } finally {
      realNow();
    }
  });

  it('(#526 AT2) explains re-acceptance when the next Edmonton calendar year begins', async () => {
    pretendNow('2027-01-01T03:00:00Z');
    const saved = { year: 2026, acceptedAt: '2026-11-20T12:00:00Z', recordedByEmail: null };
    m.getMyProfile.mockResolvedValue(mine({ acceptedTermsThisYear: true, termsAcceptances: [saved] }));
    const { unmount } = render(<MyMembership />);
    const terms = await screen.findByRole('region', { name: 'Membership terms' });
    expect(within(terms).getByRole('heading')).toHaveTextContent('2026 membership terms accepted');
    expect(terms).toHaveTextContent('Accept again when 2027 begins in Edmonton.');
    expect(within(terms).getByRole('link', { name: 'Read the terms' })).toHaveAttribute('href', expect.stringContaining('/terms'));
    expect(within(terms).queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument();
    realNow();
    pretendNow('2027-01-01T08:00:00Z');
    // #626: in 2027 the server, by its own clock, no longer counts the 2026 acceptance.
    m.getMyProfile.mockResolvedValue(mine({ acceptedTermsThisYear: false, termsAcceptances: [saved] }));
    unmount();
    invalidate('my-person');
    render(<MyMembership />);
    expect(await screen.findByRole('button', { name: 'Accept' })).toBeEnabled();
    expect(screen.getByRole('region', { name: 'Membership terms' })).toHaveTextContent('Accept the 2027 membership terms');
    expect(screen.queryByRole('heading', { name: /membership terms accepted/i })).not.toBeInTheDocument();
  });

  it('(#526 AT2, #626) trusts the server flag and server year over the device clock', async () => {
    // The device is already in 2027 in Edmonton and only a 2026 acceptance is listed, but the server says accepted.
    pretendNow('2027-01-01T08:00:00Z');
    const saved = { year: 2026, acceptedAt: '2026-11-20T12:00:00Z', recordedByEmail: null };
    m.getMyProfile.mockResolvedValue(mine({ acceptedTermsThisYear: true, termsYear: 2026, termsAcceptances: [saved] }));
    render(<MyMembership />);
    const terms = await screen.findByRole('region', { name: 'Membership terms' });
    expect(within(terms).getByRole('heading')).toHaveTextContent('2026 membership terms accepted');
    expect(terms).toHaveTextContent('Accept again when 2027 begins in Edmonton.');
    expect(within(terms).queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument();
  });

  it('(#526 AT2, #626) offers Accept when the server says not accepted, whatever the device year lists', async () => {
    const year = Number(jest.requireActual('@/lib/dates').edmontonToday().slice(0, 4));
    const saved = { year, acceptedAt: '2026-11-20T12:00:00Z', recordedByEmail: null };
    m.getMyProfile.mockResolvedValue(mine({ acceptedTermsThisYear: false, termsAcceptances: [saved] }));
    render(<MyMembership />);
    expect(await screen.findByRole('button', { name: 'Accept' })).toBeEnabled();
    expect(screen.queryByRole('heading', { name: /membership terms accepted/i })).not.toBeInTheDocument();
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

  it('(#501) shows my first and last name to edit, not other names, and does not say an admin manages my name', async () => {
    const dialog = await open();
    expect(within(dialog).getByLabelText('First name')).toHaveValue('Ann');
    expect(within(dialog).getByLabelText('Last name')).toHaveValue('Lee');
    expect(within(dialog).queryByLabelText('Other names')).not.toBeInTheDocument();
    expect(dialog).toHaveTextContent('Your membership and sign-in details are managed by an admin.');
  });

  it('(#501) saves my first and last name through my own action', async () => {
    m.updateMyProfile.mockResolvedValue({ success: true });
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('First name'), { target: { value: ' Annabel ' } });
    fireEvent.change(within(dialog).getByLabelText('Last name'), { target: { value: 'Leigh' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(m.updateMyProfile).toHaveBeenCalledWith(expect.objectContaining({ firstName: 'Annabel', lastName: 'Leigh' })));
    expect(m.updateMyProfile.mock.calls[0][0]).not.toHaveProperty('otherNames');
    expect(await screen.findByText('Your details were saved.')).toBeInTheDocument();
  });

  it('(#501) shows a refused name change and keeps the sheet open', async () => {
    m.updateMyProfile.mockResolvedValue({ success: false, error: 'First name is required.' });
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText('First name'), { target: { value: '' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('First name is required.');
    expect(m.updateMyProfile).toHaveBeenCalledWith(expect.objectContaining({ firstName: null }));
    expect(dialog).toHaveAttribute('open');
    expect(screen.queryByText('Your details were saved.')).not.toBeInTheDocument();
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

describe('Membership terms year rollover', () => {
  const saved = { year: 2025, acceptedAt: '2025-11-20T12:00:00Z', recordedByEmail: null };
  const oldYear = mine({ acceptedTermsThisYear: true, termsAcceptances: [saved] });
  const newYear = mine({ acceptedTermsThisYear: false, termsAcceptances: [saved] });

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2025-12-31T23:59:00Z') });
    m.getMyProfile.mockResolvedValueOnce(oldYear).mockResolvedValue(newYear);
  });

  afterEach(() => jest.useRealTimers());

  it('(#526 AT2, #626) refreshes an open profile when the Edmonton year changes', async () => {
    await act(async () => { render(<MyMembership />); });
    const terms = screen.getByRole('region', { name: 'Membership terms' });
    expect(terms).toHaveTextContent('2025 membership terms accepted');

    await act(async () => { await jest.advanceTimersByTimeAsync(60_000); });
    expect(terms).toHaveTextContent('2025 membership terms accepted');
    expect(m.getMyProfile).toHaveBeenCalledTimes(1);

    await act(async () => { await jest.advanceTimersByTimeAsync(7 * 60 * 60_000 - 1); });
    expect(terms).toHaveTextContent('2025 membership terms accepted');
    expect(m.getMyProfile).toHaveBeenCalledTimes(1);

    await act(async () => { await jest.advanceTimersByTimeAsync(1); });
    expect(terms).toHaveTextContent('Accept the 2026 membership terms');
    expect(within(terms).getByRole('button', { name: 'Accept' })).toBeEnabled();
    expect(m.getMyProfile).toHaveBeenCalledTimes(2);
    expect(m.acceptTermsThisYear).not.toHaveBeenCalled();
  });

  it('(#526 AT2, #626) checks the year on return to the tab and lets the member retry a failed read', async () => {
    const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    try {
      await act(async () => { render(<MyMembership />); });
      jest.setSystemTime(new Date('2026-01-01T07:00:00Z'));
      m.getMyProfile.mockRejectedValueOnce(new Error('No connection.'));
      await act(async () => { fireEvent(document, new Event('visibilitychange')); });
      expect(m.getMyProfile).toHaveBeenCalledTimes(1);

      visibility.mockReturnValue('visible');
      await act(async () => { fireEvent(document, new Event('visibilitychange')); });
      expect(screen.getByText('Your membership did not load')).toBeInTheDocument();
      expect(screen.getByText('No connection.')).toBeInTheDocument();
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Try again' })); });
      expect(screen.getByRole('region', { name: 'Membership terms' })).toHaveTextContent('Accept the 2026 membership terms');
      expect(m.getMyProfile).toHaveBeenCalledTimes(3);
      expect(m.acceptTermsThisYear).not.toHaveBeenCalled();
    } finally {
      visibility.mockRestore();
    }
  });
});