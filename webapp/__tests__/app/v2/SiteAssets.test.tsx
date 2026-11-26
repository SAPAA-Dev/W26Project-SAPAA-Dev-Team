import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import SiteAssets from '@/app/v2/_components/site/SiteAssets';
import { api } from '@/lib/api/v1/client';
import { invalidate } from '@/app/v2/_lib/useApi';
import type { SiteAsset } from '@/lib/api/v1/types';

jest.mock('@/lib/api/v1/client', () => ({
  ...jest.requireActual('@/lib/api/v1/client'),
  api: { siteAssets: jest.fn(), createAsset: jest.fn(), updateAsset: jest.fn() },
}));

const asset = (over: Partial<SiteAsset>): SiteAsset => ({
  id: 1,
  parentId: null,
  kind: 'gate',
  name: 'Riverlot 56 gate',
  ownership: 'owned',
  lockStatus: 'locked',
  latitude: null,
  longitude: null,
  notes: '',
  createdAt: '2026-11-02T00:00:00Z',
  ...over,
});
const gate = asset({});
const signs = [2, 3, 4].map((id) => asset({ id, parentId: 1, kind: 'sign', name: `Sign ${id - 1}`, lockStatus: null }));

const siteAssets = api.siteAssets as jest.Mock;
const createAsset = api.createAsset as jest.Mock;
const updateAsset = api.updateAsset as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('site-assets');
  siteAssets.mockResolvedValue([gate, ...signs]);
});

describe('SiteAssets (US 8.0.6)', () => {
  it('(US 8.0.6) a gate shows its three signs and its lock to a volunteer, with no add form (AT2)', async () => {
    render(<SiteAssets slug="Riverlot 56" isAdmin={false} />);
    expect(await screen.findByText(/Gate · 3 signs · locked/)).toBeInTheDocument();
    expect(screen.getByText('Sign 1')).toBeInTheDocument();
    expect(screen.getByText('Sign 3')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Add asset/ })).not.toBeInTheDocument();
  });

  it('(US 8.0.6) shows a message when the site has no assets', async () => {
    siteAssets.mockResolvedValue([]);
    render(<SiteAssets slug="Empty" isAdmin={false} />);
    expect(await screen.findByText('No assets recorded yet.')).toBeInTheDocument();
  });

  it('(US 8.0.6) an admin adds a trail with its type and location, and the list is read again (AT1)', async () => {
    siteAssets.mockResolvedValue([]);
    createAsset.mockResolvedValue(asset({ id: 9, kind: 'trail', name: 'River trail' }));
    render(<SiteAssets slug="Pembina" isAdmin />);
    await screen.findByText('No assets recorded yet.');
    fireEvent.click(screen.getByRole('button', { name: /Add asset/ }));
    fireEvent.change(screen.getByLabelText(/^Type/), { target: { value: 'trail' } });
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'River trail' } });
    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '53.5' } });
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-113.4' } });
    siteAssets.mockResolvedValue([asset({ id: 9, kind: 'trail', name: 'River trail', lockStatus: null, latitude: 53.5, longitude: -113.4 })]);
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    await waitFor(() =>
      expect(createAsset).toHaveBeenCalledWith(
        'Pembina',
        expect.objectContaining({ kind: 'trail', name: 'River trail', latitude: 53.5, longitude: -113.4, parentId: null, lockStatus: null })
      )
    );
    expect(await screen.findByText(/Trail · Owned · 53\.50000, -113\.40000/)).toBeInTheDocument();
  });

  it('(US 8.0.6) an admin records a sign on the gate and the gate lock (AT2)', async () => {
    createAsset.mockResolvedValue(asset({ id: 10, parentId: 1, kind: 'sign' }));
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    await screen.findByText(/Gate · 3 signs/);
    fireEvent.click(screen.getByRole('button', { name: /Add asset/ }));
    expect(within(screen.getByLabelText('Belongs to')).queryByRole('option', { name: /Sign 1/ })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Type/), { target: { value: 'sign' } });
    expect(screen.queryByLabelText('Lock')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Belongs to'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    await waitFor(() => expect(createAsset).toHaveBeenCalledWith('Riverlot 56', expect.objectContaining({ kind: 'sign', parentId: 1 })));

    fireEvent.click(screen.getByRole('button', { name: /Add asset/ }));
    fireEvent.change(screen.getByLabelText(/^Type/), { target: { value: 'gate' } });
    fireEvent.change(screen.getByLabelText('Lock'), { target: { value: 'unlocked' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    await waitFor(() => expect(createAsset).toHaveBeenLastCalledWith('Riverlot 56', expect.objectContaining({ kind: 'gate', lockStatus: 'unlocked' })));
  });

  it('(US 8.0.6) saving with no type marks the type field and sends nothing (AT3)', async () => {
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    await screen.findByText(/Gate · 3 signs/);
    fireEvent.click(screen.getByRole('button', { name: /Add asset/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    const type = screen.getByLabelText(/^Type/);
    expect(type).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Choose an asset type.')).toBeInTheDocument();
    expect(createAsset).not.toHaveBeenCalled();
  });

  it('(US 8.0.6) a latitude without a longitude is refused before anything is sent', async () => {
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    await screen.findByText(/Gate · 3 signs/);
    fireEvent.click(screen.getByRole('button', { name: /Add asset/ }));
    fireEvent.change(screen.getByLabelText(/^Type/), { target: { value: 'gate' } });
    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '53' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    expect(screen.getByText('Give both latitude and longitude, or neither.')).toBeInTheDocument();
    expect(createAsset).not.toHaveBeenCalled();
  });

  it('(US 8.0.6) "Use my location" fills the latitude and longitude', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (ok: (p: unknown) => void) => ok({ coords: { latitude: 53.5461, longitude: -113.4938 } }) },
    });
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    await screen.findByText(/Gate · 3 signs/);
    fireEvent.click(screen.getByRole('button', { name: /Add asset/ }));
    fireEvent.click(screen.getByRole('button', { name: /Use my location/ }));
    expect(screen.getByLabelText('Latitude')).toHaveValue('53.546100');
    expect(screen.getByLabelText('Longitude')).toHaveValue('-113.493800');
  });

  it('(US 8.0.6) a refusal from the server is shown and the form stays open', async () => {
    createAsset.mockRejectedValue(new Error('Choose an asset type.'));
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    await screen.findByText(/Gate · 3 signs/);
    fireEvent.click(screen.getByRole('button', { name: /Add asset/ }));
    fireEvent.change(screen.getByLabelText(/^Type/), { target: { value: 'gate' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose an asset type.');
    expect(screen.getByRole('form', { name: 'Add asset' })).toBeInTheDocument();
  });
});

describe('issue #365 asset editing', () => {
  it.each(['unchanged', 'reverted', 'formatting only'])(
    '(#365 AT1) shows a neutral message for an edit that is %s', async (scenario) => {
      siteAssets.mockResolvedValue([asset({ latitude: 53, longitude: -113 })]);
      render(<SiteAssets slug="Riverlot 56" isAdmin />);
      const edit = await screen.findByRole('button', { name: 'Edit Riverlot 56 gate' });
      fireEvent.click(edit);
      if (scenario === 'reverted') {
        fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Temporary name' } });
        fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Riverlot 56 gate' } });
      }
      if (scenario === 'formatting only') {
        fireEvent.change(screen.getByLabelText('Name'), { target: { value: ' Riverlot 56 gate ' } });
        fireEvent.change(screen.getByLabelText('Notes'), { target: { value: '  ' } });
        fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '53.0' } });
        fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-113.000' } });
      }
      fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
      expect(screen.getByRole('status')).toHaveTextContent('No changes to save.');
      expect(screen.queryByText('Asset saved.')).not.toBeInTheDocument();
      expect(screen.getByRole('form', { name: 'Edit asset' })).toBeInTheDocument();
      expect(updateAsset).not.toHaveBeenCalled();
      expect(createAsset).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(edit).toHaveFocus();
    },
  );

  it('(#365 AT1) fills the edit form, saves changed fields and refreshes the list', async () => {
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    const edit = await screen.findByRole('button', { name: 'Edit Riverlot 56 gate' });
    fireEvent.click(edit);
    expect(screen.getByRole('form', { name: 'Edit asset' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Type/)).toHaveFocus();
    expect(screen.getByLabelText('Name')).toHaveValue('Riverlot 56 gate');
    expect(screen.getByLabelText('Lock')).toHaveValue('locked');
    const updated = asset({ name: 'West gate', lockStatus: 'unlocked', notes: 'New hinges' });
    updateAsset.mockResolvedValue(updated);
    siteAssets.mockResolvedValue([updated, ...signs]);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'West gate' } });
    fireEvent.change(screen.getByLabelText('Lock'), { target: { value: 'unlocked' } });
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'New hinges' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    await waitFor(() => expect(updateAsset).toHaveBeenCalledWith('Riverlot 56', 1, {
      name: 'West gate', lockStatus: 'unlocked', notes: 'New hinges',
    }));
    expect(await screen.findByText('West gate')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Asset saved.');
    expect(screen.getByRole('button', { name: 'Edit West gate' })).toHaveFocus();
    expect(createAsset).not.toHaveBeenCalled();
  });

  it('(#365 AT1) edits a child and can clear its parent, name and location', async () => {
    const child = asset({ id: 2, parentId: 1, kind: 'sign', name: 'Sign 1', lockStatus: null, latitude: 53, longitude: -113 });
    siteAssets.mockResolvedValue([gate, child]);
    const updated = { ...child, parentId: null, name: '', latitude: null, longitude: null };
    updateAsset.mockResolvedValue(updated);
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Sign 1' }));
    expect(screen.getByLabelText('Belongs to')).toHaveValue('1');
    siteAssets.mockResolvedValue([gate, updated]);
    fireEvent.change(screen.getByLabelText('Belongs to'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    await waitFor(() => expect(updateAsset).toHaveBeenCalledWith('Riverlot 56', 2, {
      parentId: null, name: '', latitude: null, longitude: null,
    }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit Sign' })).toHaveFocus());
  });

  it('(#365 AT1) excludes the asset and all descendants from parent choices', async () => {
    siteAssets.mockResolvedValue([gate, asset({ id: 2, parentId: 1, kind: 'building', name: 'Child building' }),
      asset({ id: 3, parentId: 2, kind: 'trail', name: 'Child trail' }),
      asset({ id: 4, kind: 'building', name: 'Other building' })]);
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Riverlot 56 gate' }));
    const parents = within(screen.getByLabelText('Belongs to'));
    expect(parents.queryByRole('option', { name: /Riverlot|Child/ })).not.toBeInTheDocument();
    expect(parents.getByRole('option', { name: /Other building/ })).toBeInTheDocument();
  });

  it('(#365 AT1) cancels an edit and opens a clean add form', async () => {
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    const edit = await screen.findByRole('button', { name: 'Edit Riverlot 56 gate' });
    fireEvent.click(edit);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Discard this' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(edit).toHaveFocus();
    expect(updateAsset).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Add asset/ }));
    expect(screen.getByLabelText('Name')).toHaveValue('');
    expect(screen.getByLabelText(/^Type/)).toHaveValue('');
  });

  it('(#365 AT1) keeps input and shows the error when an edit fails', async () => {
    updateAsset.mockRejectedValue(new Error('Asset not found at this site.'));
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Sign 1' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'New sign' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Asset not found at this site.');
    expect(screen.getByLabelText('Name')).toHaveValue('New sign');
    expect(screen.getByRole('form', { name: 'Edit asset' })).toBeInTheDocument();
  });

  it('(#365 AT1) validates an edited location before saving', async () => {
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Sign 1' }));
    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '53' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    expect(screen.getByLabelText('Latitude')).toHaveAttribute('aria-invalid', 'true');
    expect(updateAsset).not.toHaveBeenCalled();
  });

  it('(#365 AT1) blocks duplicate saves while a request is pending', async () => {
    let finish!: (value: SiteAsset) => void;
    updateAsset.mockImplementation(() => new Promise<SiteAsset>((resolve) => { finish = resolve; }));
    render(<SiteAssets slug="Riverlot 56" isAdmin />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Sign 1' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Updated sign' } });
    fireEvent.submit(screen.getByRole('form', { name: 'Edit asset' }));
    fireEvent.submit(screen.getByRole('form', { name: 'Edit asset' }));
    expect(updateAsset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await act(async () => finish(asset({ id: 2, name: 'Updated sign' })));
  });

  it('(#365 AT1) hides all edit actions from a volunteer', async () => {
    render(<SiteAssets slug="Riverlot 56" isAdmin={false} />);
    await screen.findByText('Sign 1');
    expect(screen.queryByRole('button', { name: /^Edit / })).not.toBeInTheDocument();
  });
});

it('(#365 AT1) preserves a saved lock on another asset kind when editing its name', async () => {
  siteAssets.mockResolvedValue([asset({ kind: 'building', name: 'Shed', lockStatus: 'locked' })]);
  updateAsset.mockResolvedValue(asset({ kind: 'building', name: 'Tool shed' }));
  render(<SiteAssets slug="Riverlot 56" isAdmin />);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Shed' }));
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Tool shed' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
  await waitFor(() => expect(updateAsset).toHaveBeenCalledWith('Riverlot 56', 1, { name: 'Tool shed' }));
});

it('(#365 AT1) returns keyboard focus to Add asset after cancelling a new asset', async () => {
  render(<SiteAssets slug="Riverlot 56" isAdmin />);
  await screen.findByText('Sign 1');
  const add = screen.getByRole('button', { name: /Add asset/ });
  fireEvent.click(add);
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(add).toHaveFocus();
});
