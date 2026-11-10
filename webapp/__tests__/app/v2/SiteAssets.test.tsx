import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import SiteAssets from '@/app/v2/_components/site/SiteAssets';
import { api } from '@/lib/api/v1/client';
import { invalidate } from '@/app/v2/_lib/useApi';
import type { SiteAsset } from '@/lib/api/v1/types';

jest.mock('@/lib/api/v1/client', () => ({
  ...jest.requireActual('@/lib/api/v1/client'),
  api: { siteAssets: jest.fn(), createAsset: jest.fn() },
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
