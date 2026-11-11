import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import MembersRoster from '@/app/v2/_components/people/MembersRoster';
import { invalidate } from '@/app/v2/_lib/useApi';
import * as actions from '@/utils/person-actions';
import type { RosterEntry } from '@/lib/personTypes';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }), usePathname: () => '/v2/members', useSearchParams: () => new URLSearchParams() }));
jest.mock('@/app/v2/_components/sites/PhotoHero', () => ({ __esModule: true, default: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
jest.mock('@/utils/person-actions', () => ({ listRoster: jest.fn() }));
let mockGroups = true;
jest.mock('@/lib/membershipFeatures', () => ({ get GROUPS_ENABLED() { return mockGroups; } }));
const m = actions as unknown as Record<keyof typeof actions, jest.Mock>;

const entry = (id: number, displayName: string, more: Partial<RosterEntry> = {}): RosterEntry => ({
  id, memberNo: `SAPAA-00000${id}`, displayName, personType: 'individual', membershipType: 'paid_annual', pronouns: null, biography: null, photoUrl: null, contact: { emails: [], phones: [] }, ...more,
});
const roster = [
  entry(1, 'Ann Lee', { pronouns: 'she/her', biography: 'I survey fens near Elk Island.', contact: { emails: ['ann@x.test'], phones: ['780 555 0100'] } }),
  entry(2, 'Bob Ng', { membershipType: 'lifetime', photoUrl: 'https://img.test/bob.jpg' }),
  entry(3, 'Acme Club', { personType: 'organization', membershipType: 'goa_staff', biography: 'A hiking club.' }),
];

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('');
  mockGroups = true;
  m.listRoster.mockResolvedValue(roster);
});

describe('(1.0.7 F016g) the members roster', () => {
  it('(1.0.7 F016g) shows a card for every member with number, type, pronouns and bio', async () => {
    render(<MembersRoster />);
    const ann = await screen.findByRole('article', { name: 'Ann Lee' });
    expect(ann).toHaveTextContent('SAPAA-000001');
    expect(ann).toHaveTextContent('Individual');
    expect(ann).toHaveTextContent('Paid annual');
    expect(ann).toHaveTextContent('she/her');
    expect(ann).toHaveTextContent('I survey fens near Elk Island.');
    expect(screen.getByRole('article', { name: 'Acme Club' })).toHaveTextContent('Organization');
    expect(screen.getByRole('article', { name: 'Acme Club' })).toHaveTextContent('GoA staff');
    expect(screen.getByText('3 members. Every approved member can read this list.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to your profile' })).toHaveAttribute('href', '/v2/me');
  });

  it('(1.0.7 FA-7) always shows the email and phone of a member, and says so when none is on file', async () => {
    render(<MembersRoster />);
    const ann = await screen.findByRole('article', { name: 'Ann Lee' });
    expect(within(ann).getByRole('link', { name: 'ann@x.test' })).toHaveAttribute('href', 'mailto:ann@x.test');
    expect(within(ann).getByRole('link', { name: '780 555 0100' })).toHaveAttribute('href', 'tel:7805550100');
    const bob = screen.getByRole('article', { name: 'Bob Ng' });
    expect(within(bob).queryByRole('link')).not.toBeInTheDocument();
    expect(bob).toHaveTextContent('No email or phone on file');
    expect(screen.queryByText(/not shared/i)).not.toBeInTheDocument();
  });

  it('(1.0.7 FA-7) searches by email and phone', async () => {
    render(<MembersRoster />);
    await screen.findByRole('article', { name: 'Ann Lee' });
    fireEvent.change(screen.getByLabelText('Search members'), { target: { value: 'ann@x' } });
    expect(screen.getByRole('article', { name: 'Ann Lee' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Bob Ng' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search members'), { target: { value: 'nobody@x' } });
    expect(screen.getByText('No member matches “nobody@x”')).toBeInTheDocument();
  });

  it('(1.0.7 FA-6) shows an Other answer of a roster field in words', async () => {
    m.listRoster.mockResolvedValue([entry(1, 'Ann Lee', { fields: [{ key: 'important', label: 'Important to me', type: 'multi_select', value: ['Grazing', 'Other: Beaver dams'] }] })]);
    render(<MembersRoster />);
    expect((await screen.findByText('Important to me')).nextSibling).toHaveTextContent('Grazing, Other: Beaver dams');
  });

  it('(1.0.7 FA-9) hides group chips and group filters while groups are switched off', async () => {
    mockGroups = false;
    m.listRoster.mockResolvedValue([entry(1, 'Ann Lee', { groups: [{ name: 'Fen Committee', role: 'Chair' }] })]);
    render(<MembersRoster />);
    const ann = await screen.findByRole('article', { name: 'Ann Lee' });
    expect(within(ann).queryByRole('list', { name: /Groups of/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Filter by group' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search members'), { target: { value: 'Fen Committee' } });
    expect(screen.getByText('No member matches “Fen Committee”')).toBeInTheDocument();
  });

  it('(1.0.7 F016g) searches by name, member number and bio, and says when nothing matches', async () => {
    render(<MembersRoster />);
    await screen.findByRole('article', { name: 'Ann Lee' });
    const search = screen.getByLabelText('Search members');
    fireEvent.change(search, { target: { value: 'hiking' } });
    expect(screen.getByRole('article', { name: 'Acme Club' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Ann Lee' })).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: '000002' } });
    expect(screen.getByRole('article', { name: 'Bob Ng' })).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.getByText('No member matches “zzz”')).toBeInTheDocument();
  });

  it('(1.0.7 F016g) shows a loading state, then an empty roster', async () => {
    m.listRoster.mockResolvedValue([]);
    render(<MembersRoster />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading members');
    expect(await screen.findByText('No members on the roster yet')).toBeInTheDocument();
  });

  it('(1.0.7 F016g) shows an error with a retry when the roster is refused', async () => {
    m.listRoster.mockRejectedValueOnce(new Error('Only approved members can read the roster.'));
    render(<MembersRoster />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Only approved members can read the roster.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('article', { name: 'Ann Lee' })).toBeInTheDocument();
  });
});

describe('(1.0.7 MA-roster) level colour, groups and roster custom fields', () => {
  const withExtras = [
    entry(1, 'Ann Lee', {
      levelName: 'Student', levelColour: 'sky',
      groups: [{ name: 'Fen Committee', role: 'Chair' }, { name: 'Bird Team', role: null }],
      fields: [
        { key: 'region', label: 'Region', type: 'select', value: 'North' },
        { key: 'site', label: 'Website', type: 'url', value: 'https://fens.example' },
        { key: 'boat', label: 'Boat licence', type: 'checkbox', value: true },
        { key: 'skills', label: 'Skills', type: 'multi_select', value: ['Birds', 'Fens'] },
      ],
    }),
    entry(2, 'Bob Ng', { levelName: 'Lifetime', levelColour: 'honey', groups: [{ name: 'Bird Team', role: 'Member' }] }),
    entry(3, 'Acme Club'),
  ];

  it('(1.0.7 MA-roster) shows the level name, the groups with roles and each roster field by type', async () => {
    m.listRoster.mockResolvedValue(withExtras);
    render(<MembersRoster />);
    const ann = await screen.findByRole('article', { name: 'Ann Lee' });
    expect(ann).toHaveTextContent('Student');
    const groups = within(ann).getByRole('list', { name: 'Groups of Ann Lee' });
    expect(groups).toHaveTextContent('Fen Committee · Chair');
    expect(groups).toHaveTextContent('Bird Team');
    expect(within(ann).getByText('Region').nextSibling).toHaveTextContent('North');
    expect(within(ann).getByRole('link', { name: 'https://fens.example' })).toHaveAttribute('href', 'https://fens.example');
    expect(within(ann).getByText('Boat licence').nextSibling).toHaveTextContent('Yes');
    expect(within(ann).getByText('Skills').nextSibling).toHaveTextContent('Birds, Fens');
    expect(within(screen.getByRole('article', { name: 'Acme Club' })).queryByRole('list', { name: /Groups of/ })).not.toBeInTheDocument();
  });

  it('(1.0.7 MA-roster) filters by group with chips, searches group names and field values, and says when a group is empty', async () => {
    m.listRoster.mockResolvedValue(withExtras);
    render(<MembersRoster />);
    await screen.findByRole('article', { name: 'Ann Lee' });
    const chips = screen.getByRole('group', { name: 'Filter by group' });
    expect(within(chips).getAllByRole('button').map((b) => b.textContent)).toEqual(['All members', 'Bird Team', 'Fen Committee']);
    fireEvent.click(within(chips).getByRole('button', { name: 'Fen Committee' }));
    expect(screen.getByRole('article', { name: 'Ann Lee' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Bob Ng' })).not.toBeInTheDocument();
    expect(within(chips).getByRole('button', { name: 'Fen Committee' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(within(chips).getByRole('button', { name: 'Bird Team' }));
    expect(screen.getByRole('article', { name: 'Bob Ng' })).toBeInTheDocument();
    fireEvent.click(within(chips).getByRole('button', { name: 'Bird Team' }));
    expect(screen.getByRole('article', { name: 'Acme Club' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Search members'), { target: { value: 'fens.example' } });
    expect(screen.getByRole('article', { name: 'Ann Lee' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Bob Ng' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search members'), { target: { value: '' } });
    fireEvent.click(within(chips).getByRole('button', { name: 'Fen Committee' }));
    fireEvent.change(screen.getByLabelText('Search members'), { target: { value: 'zzz' } });
    expect(screen.getByText('No member matches “zzz”')).toBeInTheDocument();
  });

  it('(1.0.7 MA-roster) shows no group chips when no member is in a group', async () => {
    render(<MembersRoster />);
    await screen.findByRole('article', { name: 'Ann Lee' });
    expect(screen.queryByRole('group', { name: 'Filter by group' })).not.toBeInTheDocument();
  });
});
