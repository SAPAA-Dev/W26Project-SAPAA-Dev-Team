import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BoundaryUpload from '@/app/v2/_components/site/BoundaryUpload';
import { invalidate } from '@/app/v2/_lib/useApi';

const mockApi = { me: jest.fn(), orgSites: jest.fn(), saveBoundary: jest.fn() };
jest.mock('@/lib/api/v1/client', () => ({
  api: {
    me: () => mockApi.me(),
    orgSites: () => mockApi.orgSites(),
    saveBoundary: (...a: unknown[]) => mockApi.saveBoundary(...a),
  },
  ApiError: class extends Error {},
  freshReads: jest.fn(),
}));

const ring = [[-113.5, 53.5], [-113.4, 53.5], [-113.4, 53.6], [-113.5, 53.5]];
const file = (name: string, text: string) => {
  const f = new File([text], name);
  Object.defineProperty(f, 'text', { value: () => Promise.resolve(text) });
  return f;
};
const pick = (f: File) => fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [f] } });
const valid = file('bunchberry.geojson', JSON.stringify({ type: 'Polygon', coordinates: [ring] }));

beforeEach(() => {
  jest.clearAllMocks();
  invalidate(''); // useApi keeps answers for 30 s between tests
  mockApi.me.mockResolvedValue({ role: 'admin' });
  mockApi.orgSites.mockResolvedValue([{ id: 9, slug: 'Bunchberry Meadows', name: 'Bunchberry Meadows', organizationId: 1, hasBoundary: true }]);
  mockApi.saveBoundary.mockResolvedValue({ protectedAreaId: 4 });
});

describe('BoundaryUpload (US 8.0.3)', () => {
  it('(v2 contrast AT3) reaches the file input with Tab inside the visible focus label', async () => {
    const user = userEvent.setup();
    render(<BoundaryUpload slug="Bunchberry Meadows" />);
    const input = await screen.findByLabelText('Choose a .geojson, .json or .kml file');
    const label = input.closest('label');
    expect(label).toHaveClass('file-picker');
    expect(label).toBeVisible();
    expect(label).not.toHaveAttribute('tabindex');
    await user.tab();
    expect(input).toHaveFocus();
    expect(mockApi.saveBoundary).not.toHaveBeenCalled();
    await user.tab();
    expect(input).not.toHaveFocus();
  });

  it('(US 8.0.3) shows a preview of a valid polygon and saves it (AT1)', async () => {
    render(<BoundaryUpload slug="Bunchberry Meadows" />);
    await screen.findByText(/A boundary is saved/);
    pick(valid);
    expect(await screen.findByRole('img', { name: /Preview of bunchberry.geojson/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save boundary' }));
    expect(await screen.findByText('The boundary was saved.')).toBeInTheDocument();
    expect(mockApi.saveBoundary).toHaveBeenCalledWith('Bunchberry Meadows', {
      fileName: 'bunchberry.geojson',
      geometry: { type: 'MultiPolygon', coordinates: [[ring]] },
    });
  });

  it('(US 8.0.3) refuses a file with no polygon, with the reason, and sends nothing (AT3)', async () => {
    render(<BoundaryUpload slug="Bunchberry Meadows" />);
    await screen.findByText(/A boundary is saved/);
    pick(file('points.geojson', JSON.stringify({ type: 'Point', coordinates: [1, 2] })));
    expect(await screen.findByRole('alert')).toHaveTextContent(/no polygon[\s\S]*saved boundary was not changed/);
    expect(screen.queryByRole('button', { name: 'Save boundary' })).toBeNull();
    expect(document.querySelector('input[type=file]')).toHaveAttribute('aria-invalid', 'true');
    expect(mockApi.saveBoundary).not.toHaveBeenCalled();
  });

  it('(US 8.0.3) refuses a file that is not GeoJSON or KML (AT3)', async () => {
    render(<BoundaryUpload slug="Bunchberry Meadows" />);
    await screen.findByText(/A boundary is saved/);
    pick(file('notes.geojson', 'hello'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not valid GeoJSON/);
    expect(mockApi.saveBoundary).not.toHaveBeenCalled();
  });

  it('(US 8.0.3) Cancel drops the preview and saves nothing (AT3)', async () => {
    render(<BoundaryUpload slug="Bunchberry Meadows" />);
    await screen.findByText(/A boundary is saved/);
    pick(valid);
    await screen.findByRole('img');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('img')).toBeNull();
    expect(mockApi.saveBoundary).not.toHaveBeenCalled();
  });

  it('(US 8.0.3) shows the server refusal and keeps the preview when the save fails (AT3)', async () => {
    mockApi.saveBoundary.mockRejectedValue(new Error('The coordinates must be longitude and latitude in WGS84.'));
    render(<BoundaryUpload slug="Bunchberry Meadows" />);
    await screen.findByText(/A boundary is saved/);
    pick(valid);
    fireEvent.click(await screen.findByRole('button', { name: 'Save boundary' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/WGS84/);
    expect(screen.getByRole('img')).toBeInTheDocument();
  });

  it('(US 8.0.3) shows nothing to a steward', async () => {
    mockApi.me.mockResolvedValue({ role: 'steward' });
    const { container } = render(<BoundaryUpload slug="Bunchberry Meadows" />);
    await waitFor(() => expect(mockApi.me).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
    expect(mockApi.orgSites).not.toHaveBeenCalled();
  });

  it('(#426 F66) shows nothing to an admin on a government site, which takes no uploaded boundary', async () => {
    const { container } = render(<BoundaryUpload slug="Riverlot 56" />);
    await waitFor(() => expect(mockApi.orgSites).toHaveBeenCalled());
    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(screen.queryByLabelText('Choose a .geojson, .json or .kml file')).toBeNull();
  });

  it('(#426 F66) shows the upload to an admin on a site that an organization added', async () => {
    render(<BoundaryUpload slug="Bunchberry Meadows" />);
    expect(await screen.findByLabelText('Choose a .geojson, .json or .kml file')).toBeInTheDocument();
  });
});
