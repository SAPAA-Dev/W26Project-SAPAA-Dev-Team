import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import GpxTracks from '@/app/v2/_components/site/GpxTracks';
import { api } from '@/lib/api/v1/client';
import type { SiteTrack, SiteVisit } from '@/lib/api/v1/types';

const mockData: Record<string, unknown> = {};
jest.mock('@/app/v2/_lib/useApi', () => ({
  invalidate: jest.fn(),
  useApi: (key: string | null) => ({ data: key ? mockData[key.split(':')[0]] : undefined, error: null, refetch: jest.fn() }),
}));
jest.mock('@/lib/api/v1/client', () => ({
  api: { siteTracks: jest.fn(), siteVisits: jest.fn(), uploadTrack: jest.fn(), deleteTrack: jest.fn() },
  ApiError: class extends Error {},
}));

const track = (id: number, extra: Partial<SiteTrack> = {}): SiteTrack => ({
  id, fileName: `walk-${id}.gpx`, pointCount: 120, createdAt: '2026-11-02T18:00:00Z', visit: null, uploadedBy: null, canDelete: false, ...extra,
});
const visit: SiteVisit = { id: 9, inspectionNo: 'SIR-9', inspectionDate: '2026-11-01', createdAt: '2026-11-01T12:00:00Z' };

beforeEach(() => {
  jest.clearAllMocks();
  for (const key of Object.keys(mockData)) delete mockData[key];
  (api.uploadTrack as jest.Mock).mockResolvedValue({ id: 1, pointCount: 10 });
});

describe('(US 2.0.9) GPX tracks of a site: who uploaded (1.0.7 MA-connect)', () => {
  it('shows the uploader as the person with the member number, and nothing when there is none', () => {
    mockData['site-tracks'] = [track(1, { uploadedBy: 'Frank Potter · SAPAA-000123' }), track(2)];
    render(<GpxTracks slug="Riverlot 56" />);
    fireEvent.click(screen.getByRole('button', { name: /GPX tracks/ }));

    const row = (name: string) => screen.getByText(name).closest('li') as HTMLElement;
    expect(row('walk-1.gpx')).toHaveTextContent(/120 points · .* · Frank Potter · SAPAA-000123/);
    expect(row('walk-2.gpx')).not.toHaveTextContent('SAPAA-');
  });
});

describe('(F004 #334) GPX visits and the latest five tracks', () => {
  it('(F004 #334 AT1) shows the latest five tracks and reveals older files on request', () => {
    mockData['site-tracks'] = Array.from({ length: 7 }, (_, index) => track(index + 1));
    render(<GpxTracks slug="Riverlot 56" />);
    fireEvent.click(screen.getByRole('button', { name: /GPX tracks/ }));

    expect(screen.getByText('walk-1.gpx')).toBeInTheDocument();
    expect(screen.getByText('walk-5.gpx')).toBeInTheDocument();
    expect(screen.queryByText('walk-6.gpx')).not.toBeInTheDocument();
    expect(screen.queryByText('walk-7.gpx')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Show older files (2)' }));

    expect(screen.getByText('walk-6.gpx')).toBeInTheDocument();
    expect(screen.getByText('walk-7.gpx')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show only the latest 5' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('(F004 #334 AT3) names the visit of each track and says when none is recorded', () => {
    mockData['site-tracks'] = [track(1, { visit }), track(2)];
    render(<GpxTracks slug="Riverlot 56" />);
    fireEvent.click(screen.getByRole('button', { name: /GPX tracks/ }));

    const row = (name: string) => screen.getByText(name).closest('li') as HTMLElement;
    expect(row('walk-1.gpx')).toHaveTextContent(/Visit .* · SIR-9/);
    expect(row('walk-2.gpx')).toHaveTextContent('No visit recorded');
  });

  it('(F004 #334 AT2) requires a visit and sends it with the upload', async () => {
    mockData['site-tracks'] = [];
    mockData['site-visits'] = [visit];
    const { container } = render(<GpxTracks slug="Riverlot 56" />);
    fireEvent.click(screen.getByRole('button', { name: /GPX tracks/ }));

    const select = screen.getByLabelText('Visit');
    expect(select).toHaveValue('');
    const choose = screen.getByRole('button', { name: 'Choose .gpx files' });
    expect(choose).toBeDisabled();

    fireEvent.change(select, { target: { value: '9' } });
    expect(choose).toBeEnabled();

    const file = new File(['<gpx/>'], 'walk.gpx', { type: 'application/gpx+xml' });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => expect(api.uploadTrack).toHaveBeenCalledWith('Riverlot 56', file, 9));
  });
});

describe('GPX track delete', () => {
  it('(#426 F53) sends one delete for a double tap and shows no error', async () => {
    let finishDelete: () => void = () => {};
    (api.deleteTrack as jest.Mock).mockImplementation(() => new Promise<void>((resolve) => { finishDelete = resolve; }));
    mockData['site-tracks'] = [track(1, { canDelete: true })];
    render(<GpxTracks slug="Riverlot 56" />);
    fireEvent.click(screen.getByRole('button', { name: /GPX tracks/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete walk-1.gpx' }));

    const confirm = screen.getByRole('button', { name: 'Delete' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);

    expect(confirm).toBeDisabled();
    expect(api.deleteTrack).toHaveBeenCalledTimes(1);
    await act(async () => finishDelete());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
