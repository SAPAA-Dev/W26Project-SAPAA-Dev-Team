import { render, screen, fireEvent } from '@testing-library/react';
import GpxTracks from '@/app/v2/_components/site/GpxTracks';
import type { SiteTrack } from '@/lib/api/v1/types';

const mockData: Record<string, unknown> = {};
jest.mock('@/app/v2/_lib/useApi', () => ({
  invalidate: jest.fn(),
  useApi: (key: string) => ({ data: mockData[key.split(':')[0]], error: null, refetch: jest.fn() }),
}));
jest.mock('@/lib/api/v1/client', () => ({
  api: { siteTracks: jest.fn(), uploadTrack: jest.fn(), deleteTrack: jest.fn() },
  ApiError: class extends Error {},
}));

const track = (id: number, extra: Partial<SiteTrack> = {}): SiteTrack => ({
  id, fileName: `walk-${id}.gpx`, pointCount: 120, createdAt: '2026-11-02T18:00:00Z', uploadedBy: null, canDelete: false, ...extra,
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
