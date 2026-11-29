import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SiteConditions from '@/app/v2/_components/site/SiteConditions';
import { api } from '@/lib/api/v1/client';
import type { SiteCondition } from '@/lib/api/v1/types';

const mockPins: { element: HTMLElement; lngLat?: number[] }[] = [];
jest.mock('maplibre-gl', () => ({
  Map: class {
    container: HTMLElement;
    fitBounds = jest.fn();
    remove = jest.fn();
    constructor({ container }: { container: HTMLElement }) {
      this.container = container;
    }
  },
  LngLatBounds: class {
    extend() {
      return this;
    }
  },
  Marker: class {
    private pin: { element: HTMLElement; lngLat?: number[] };
    constructor({ element }: { element: HTMLElement }) {
      this.pin = { element };
      mockPins.push(this.pin);
    }
    setLngLat(lngLat: number[]) {
      this.pin.lngLat = lngLat;
      return this;
    }
    addTo(map: { container: HTMLElement }) {
      map.container.append(this.pin.element);
      return this;
    }
  },
}), { virtual: true });
jest.mock('@/app/v2/_components/map/mapStyle', () => ({ STYLE_URL: 'style.json', C: { land: '#eee' } }));

const mockInvalidate = jest.fn();
const mockData: Record<string, unknown> = {};
jest.mock('@/app/v2/_lib/useApi', () => ({
  invalidate: (...args: unknown[]) => mockInvalidate(...args),
  useApi: (key: string | null) => ({ data: key ? mockData[key.split(':')[0]] : undefined, error: null }),
}));
jest.mock('@/lib/api/v1/client', () => ({
  api: { siteConditions: jest.fn(), siteAssets: jest.fn(), me: jest.fn(), uploadConditionPhoto: jest.fn(), reportCondition: jest.fn() },
}));

const condition = (id: number, extra: Partial<SiteCondition> = {}): SiteCondition => ({
  id, siteId: 1, siteSlug: 'Riverlot 56', siteName: 'Riverlot 56', assetId: null, category: 'missing_sign', description: '',
  severity: null, status: 'reported', latitude: 53.5, longitude: -113.5, photoUrl: null, resolvedPhotoUrl: null, reporterName: 'Ana',
  observedAt: '2026-11-02T18:00:00Z', inspectionOrderId: null, workOrderId: null, ...extra,
});
const photo = new File(['x'], 'gate.jpg', { type: 'image/jpeg' });

function fillAndSend({ withPhoto = true } = {}) {
  fireEvent.click(screen.getByRole('button', { name: /Report a condition/ }));
  fireEvent.change(screen.getByLabelText(/What is the problem/), { target: { value: 'missing_sign' } });
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Only two signs' } });
  fireEvent.change(screen.getByLabelText('Severity'), { target: { value: 'medium' } });
  fireEvent.change(screen.getByLabelText('Asset it is about'), { target: { value: '3' } });
  fireEvent.change(screen.getByLabelText('Inspection order number'), { target: { value: '9' } });
  fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '53.5' } });
  fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-113.5' } });
  if (withPhoto) fireEvent.change(screen.getByLabelText('Photo'), { target: { files: [photo] } });
  fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPins.length = 0;
  mockData['site-conditions'] = [];
  mockData['site-assets'] = [{ id: 3, name: 'Gate', kind: 'gate' }];
  mockData.me = { person: { id: 1, name: 'Ana' } };
});

describe('(US 10.0.2) report a condition', () => {
  it('(AT1) uploads the photo, then sends the report with the pin, severity, asset and inspection order', async () => {
    (api.uploadConditionPhoto as jest.Mock).mockResolvedValue('user-1/abc.jpg');
    (api.reportCondition as jest.Mock).mockResolvedValue(condition(1));
    render(<SiteConditions slug="Riverlot 56" />);
    expect(screen.getByLabelText('Photo')).toHaveAttribute('capture', 'environment');
    expect(screen.getByLabelText('Your name')).toHaveValue('Ana');

    fillAndSend();

    expect(await screen.findByText('Your report was saved.')).toBeInTheDocument();
    expect(api.uploadConditionPhoto).toHaveBeenCalledWith('Riverlot 56', photo);
    expect(api.reportCondition).toHaveBeenCalledWith('Riverlot 56', expect.objectContaining({
      category: 'missing_sign', description: 'Only two signs', severity: 'medium', assetId: 3, inspectionOrderId: 9,
      latitude: 53.5, longitude: -113.5, photoPath: 'user-1/abc.jpg', reporterName: 'Ana',
    }));
    expect((api.uploadConditionPhoto as jest.Mock).mock.invocationCallOrder[0]).toBeLessThan(
      (api.reportCondition as jest.Mock).mock.invocationCallOrder[0]
    );
    expect(mockInvalidate).toHaveBeenCalledWith('site-conditions:Riverlot 56');
  });

  it('(AT1) fills the pin from the device location', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (ok: (p: unknown) => void) => ok({ coords: { latitude: 53.51234567, longitude: -113.4 } }) },
    });
    render(<SiteConditions slug="Riverlot 56" />);
    fireEvent.click(screen.getByRole('button', { name: /Report a condition/ }));
    fireEvent.click(screen.getByRole('button', { name: /Use my location/ }));
    await waitFor(() => expect(screen.getByLabelText('Latitude')).toHaveValue('53.512346'));
    expect(screen.getByLabelText('Longitude')).toHaveValue('-113.400000');
  });

  it('(AT2, #679) keeps two named pins that focus their corresponding reports', async () => {
    mockData['site-conditions'] = [
      condition(2, { category: 'fallen_tree', latitude: 53.5005, longitude: -113.5, photoUrl: 'https://signed/tree' }),
      condition(1),
    ];
    const user = userEvent.setup();
    render(<SiteConditions slug="Riverlot 56" />);

    await waitFor(() => expect(mockPins).toHaveLength(2));
    expect(mockPins.map(({ element }) => element.getAttribute('aria-label'))).toEqual([
      expect.stringMatching(/^Fallen tree pin/), expect.stringMatching(/^Missing sign pin/),
    ]);
    expect(mockPins.map((p) => p.lngLat)).toEqual([[-113.5, 53.5005], [-113.5, 53.5]]);
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveAccessibleName('Fallen tree');
    expect(within(rows[0]).getByText('Fallen tree')).toBeInTheDocument();
    expect(within(rows[0]).getByRole('img', { name: 'Photo of fallen tree' })).toHaveAttribute('src', 'https://signed/tree');
    expect(screen.getAllByText(/^Reported/)).toHaveLength(2);

    const map = within(screen.getByRole('group', { name: 'Map of reported conditions' }));
    const fallenTree = map.getByRole('button', { name: /^Fallen tree pin/ });
    expect(fallenTree).toHaveAttribute('aria-controls', rows[0].id);
    fallenTree.focus();
    await user.keyboard('{Enter}');
    expect(rows[0]).toHaveFocus();
    await user.click(map.getByRole('button', { name: /^Missing sign pin/ }));
    expect(rows[1]).toHaveFocus();
  });

  it('(1.0.7 MA-connect) names the reporting person with the member number, and nothing when there is none', async () => {
    mockData['site-conditions'] = [condition(2, { reportedBy: 'Frank Potter · SAPAA-000123' }), condition(1, { reportedBy: null })];
    render(<SiteConditions slug="Riverlot 56" />);

    const rows = screen.getAllByRole('listitem');
    expect(within(rows[0]).getByText(/^Reported by Frank Potter · SAPAA-000123/)).toBeInTheDocument();
    expect(within(rows[1]).getByText(/^Reported ·/)).toBeInTheDocument();
  });

  it('(AT3) says the photo did not save and does not send the report when the upload fails', async () => {
    (api.uploadConditionPhoto as jest.Mock).mockRejectedValue(new Error('network'));
    render(<SiteConditions slug="Riverlot 56" />);

    fillAndSend();

    expect(await screen.findByRole('alert')).toHaveTextContent('The photo did not save');
    expect(api.reportCondition).not.toHaveBeenCalled();
    expect(screen.queryByText('Your report was saved.')).not.toBeInTheDocument();
    expect(mockInvalidate).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Description')).toHaveValue('Only two signs');
  });

  it('(#679) announces an invalid pin, describes both fields and keeps the report unsent', async () => {
    render(<SiteConditions slug="Riverlot 56" />);
    fireEvent.click(screen.getByRole('button', { name: /Report a condition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    expect(await screen.findByText('Choose what the problem is.')).toBeInTheDocument();
    const pinError = screen.getByRole('alert');
    expect(pinError).toHaveTextContent('Use your location, or enter a latitude and longitude.');
    for (const label of ['Latitude', 'Longitude']) {
      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(pinError.textContent);
      expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true');
    }
    expect(api.uploadConditionPhoto).not.toHaveBeenCalled();
    expect(api.reportCondition).not.toHaveBeenCalled();
  });

  it('shows the server message when the report is refused after the photo saved', async () => {
    (api.uploadConditionPhoto as jest.Mock).mockResolvedValue('user-1/abc.jpg');
    (api.reportCondition as jest.Mock).mockRejectedValue(new Error('That asset is not on this site.'));
    render(<SiteConditions slug="Riverlot 56" />);
    fillAndSend();
    expect(await screen.findByRole('alert')).toHaveTextContent('That asset is not on this site.');
    expect(screen.queryByText('Your report was saved.')).not.toBeInTheDocument();
  });
});
