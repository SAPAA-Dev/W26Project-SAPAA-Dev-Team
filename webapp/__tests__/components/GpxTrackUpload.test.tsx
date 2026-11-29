import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import GpxTrackUpload, { canUploadGpxTracks } from '@/components/GpxTrackUpload';
import { saveGpxTrack } from '@/utils/gpx-track-actions';
import { getGpxTracksBySite, getSiteVisits } from '@/utils/supabase/tracks';

const mockUpload = jest.fn();
const mockGetUser = jest.fn();

jest.mock('@/utils/supabase/client', () => ({
  createClient: () => ({
    auth: { getUser: (...args: unknown[]) => mockGetUser(...args) },
    storage: { from: () => ({ upload: mockUpload }) },
  }),
}));

jest.mock('@/utils/gpx-track-actions', () => ({
  saveGpxTrack: jest.fn(),
}));

jest.mock('@/utils/supabase/tracks', () => ({
  getGpxTracksBySite: jest.fn(),
  getSiteVisits: jest.fn(),
}));

const mockSave = saveGpxTrack as jest.Mock;
const mockTracks = getGpxTracksBySite as jest.Mock;
const mockVisits = getSiteVisits as jest.Mock;
const visit = { id: 11, inspectionNo: 'SIR-11', inspectionDate: '2026-11-01', createdAt: '2026-11-01T12:00:00Z' };

function makeFile(name: string, sizeBytes = 100): File {
  const file = new File(['<?xml version="1.0"?><gpx/>'], name, { type: 'application/gpx+xml' });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
}

function openModal() {
  fireEvent.click(screen.getByTestId('gpx-upload-button'));
}

async function chooseVisit() {
  await screen.findByRole('option', { name: /SIR-11/ });
  fireEvent.change(screen.getByLabelText('Visit'), { target: { value: '11' } });
}

function chooseFiles(container: HTMLElement, files: File[]) {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files } });
}

function statusText(container: HTMLElement, index: number): string | null {
  return container.querySelector(`[data-testid="gpx-file-status-${index}"]`)?.textContent ?? null;
}

describe('canUploadGpxTracks (US 2.0.9)', () => {
  it('allows only a signed-in approved steward or admin', () => {
    expect(canUploadGpxTracks({ role: 'steward', approved: true })).toBe(true);
    expect(canUploadGpxTracks({ role: 'admin', approved: true })).toBe(true);

    expect(canUploadGpxTracks(null)).toBe(false);
    expect(canUploadGpxTracks({ role: 'steward', approved: false })).toBe(false);
    expect(canUploadGpxTracks({ role: 'admin', approved: false })).toBe(false);
    expect(canUploadGpxTracks({ role: 'viewer', approved: true })).toBe(false);
  });
});

describe('GpxTrackUpload (US 2.0.9)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-uuid' } }, error: null });
    mockUpload.mockResolvedValue({ error: null });
    mockSave.mockResolvedValue({ success: true, trackId: 42, trackPointCount: 5 });
    mockTracks.mockResolvedValue([]);
    mockVisits.mockResolvedValue([visit]);
  });

  afterEach(() => jest.restoreAllMocks());

  it('(US 2.0.9 AT1, #569 S2245) uploads a valid GPX file using the browser UUID', async () => {
    const folder = '6a8f154e-e0ca-4821-95fc-d319b41055af';
    const randomUUID = jest.spyOn(window.crypto, 'randomUUID').mockReturnValue(folder);
    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();
    chooseFiles(container, [makeFile('visit.gpx')]);

    await waitFor(() => expect(statusText(container, 0)).toContain('visit.gpx was saved.'));
    expect(randomUUID).toHaveBeenCalledTimes(1);
    expect(mockUpload).toHaveBeenCalledTimes(1);
    expect(mockSave).toHaveBeenCalledWith(
      7,
      `user-uuid/${folder}/visit.gpx`,
      'visit.gpx',
      11
    );
  });

  it('(US 2.0.9 AT1, #569 S2245) explains why the file cannot upload without Web Crypto', async () => {
    jest.spyOn(window, 'crypto', 'get').mockReturnValue({} as Crypto);
    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();
    chooseFiles(container, [makeFile('visit.gpx')]);

    await waitFor(() => expect(statusText(container, 0)).toContain('was refused: This browser cannot create a secure upload ID.'));
    expect(mockUpload).not.toHaveBeenCalled();
    expect(mockSave).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Choose GPX files' })).toBeEnabled();
  });

  it('refuses every file with a fixed message when the session is gone', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();
    chooseFiles(container, [makeFile('visit.gpx'), makeFile('second.gpx')]);

    await waitFor(() =>
      expect(statusText(container, 0)).toContain('was refused: Sign in again to upload a GPX track.')
    );
    await waitFor(() =>
      expect(statusText(container, 1)).toContain('was refused: Sign in again to upload a GPX track.')
    );
    expect(mockUpload).not.toHaveBeenCalled();
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('refuses a file without the .gpx extension with a message that only GPX is accepted (AT2)', async () => {
    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();
    chooseFiles(container, [makeFile('notes.txt')]);

    await waitFor(() =>
      expect(statusText(container, 0)).toContain('was refused: Only .gpx files are accepted.')
    );
    expect(mockUpload).not.toHaveBeenCalled();
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('refuses a file larger than 50 MB with a message that names the limit (AT5)', async () => {
    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();
    chooseFiles(container, [makeFile('huge.gpx', 50 * 1024 * 1024 + 1)]);

    await waitFor(() =>
      expect(statusText(container, 0)).toContain('was refused: The file is larger than 50 MB.')
    );
    expect(mockUpload).not.toHaveBeenCalled();
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('lists every file of a multi-file choice with its own result (AT6)', async () => {
    mockSave
      .mockResolvedValueOnce({ success: true, trackId: 41, trackPointCount: 3 })
      .mockResolvedValueOnce({ success: false, error: 'The file is not a valid GPX track.' });

    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();
    chooseFiles(container, [makeFile('morning.gpx'), makeFile('broken.gpx')]);

    await waitFor(() => expect(statusText(container, 0)).toContain('morning.gpx was saved.'));
    await waitFor(() =>
      expect(statusText(container, 1)).toContain('broken.gpx was refused: The file is not a valid GPX track.')
    );
    expect(mockUpload).toHaveBeenCalledTimes(2);
    expect(mockSave).toHaveBeenCalledTimes(2);
  });

  it('shows the reason when the server refuses a staged file (AT3, AT6)', async () => {
    mockSave.mockResolvedValue({ success: false, error: 'The GPX file has no track points.' });

    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();
    chooseFiles(container, [makeFile('empty.gpx')]);

    await waitFor(() =>
      expect(statusText(container, 0)).toContain('empty.gpx was refused: The GPX file has no track points.')
    );
  });

  it('shows a fixed message when the bucket upload itself fails', async () => {
    mockUpload.mockResolvedValue({ error: { message: 'bucket not reachable' } });

    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();
    chooseFiles(container, [makeFile('visit.gpx')]);

    await waitFor(() =>
      expect(statusText(container, 0)).toContain('visit.gpx was refused: The upload failed. Try again.')
    );
    expect(statusText(container, 0)).not.toContain('bucket not reachable');
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('opens a modal dialog with an accessible name and closes it with Escape', () => {
    render(<GpxTrackUpload siteId={7} />);
    openModal();

    const dialog = screen.getByRole('dialog', { name: 'Upload GPX Tracks' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Close upload dialog' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('(F004 #334 AT2 failure) clears the visit choice and the older-files list when Escape closes the dialog', async () => {
    mockTracks.mockResolvedValue(
      Array.from({ length: 7 }, (_, index) => ({
        id: index + 1,
        originalFileName: `walk-${index + 1}.gpx`,
        trackPointCount: 10,
        createdAt: '2026-10-20T12:00:00Z',
        visit: null,
      }))
    );

    render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();
    expect(screen.getByRole('button', { name: 'Choose GPX files' })).toBeEnabled();
    fireEvent.click(await screen.findByRole('button', { name: 'Show older files (2)' }));
    expect(screen.getByText(/walk-7\.gpx/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    openModal();
    await screen.findByRole('option', { name: /SIR-11/ });

    expect(screen.getByLabelText('Visit')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Choose GPX files' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Show older files (2)' })).toBeInTheDocument();
    expect(screen.queryByText(/walk-7\.gpx/)).not.toBeInTheDocument();
  });

  it('offers a visible button that opens the file picker for keyboard users', async () => {
    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const clickSpy = jest.spyOn(input, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Choose GPX files' }));

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('announces the file results to assistive technology', async () => {
    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await chooseVisit();
    chooseFiles(container, [makeFile('visit.gpx')]);

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('visit.gpx was saved.'));
  });

  it('lists the saved tracks of the site with their point counts (AT4)', async () => {
    mockTracks.mockResolvedValue([
      {
        id: 9,
        originalFileName: 'visit.gpx',
        trackPointCount: 12,
        createdAt: '2026-10-20T12:00:00Z',
        visit: null,
      },
    ]);

    render(<GpxTrackUpload siteId={7} />);
    openModal();

    expect(await screen.findByText(/1 saved track on this site/)).toBeInTheDocument();
    expect(screen.getByText(/visit\.gpx \(12 track points\)/)).toBeInTheDocument();
    expect(mockTracks).toHaveBeenCalledWith(7);
  });

  it('(F004 #334 AT2) refuses an upload until the visit is chosen', async () => {
    const { container } = render(<GpxTrackUpload siteId={7} />);
    openModal();
    await screen.findByRole('option', { name: /SIR-11/ });
    chooseFiles(container, [makeFile('visit.gpx')]);

    await waitFor(() =>
      expect(statusText(container, 0)).toContain('visit.gpx was refused: Choose the visit this track belongs to.')
    );
    expect(mockUpload).not.toHaveBeenCalled();
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('(F004 #334 AT3) shows only the latest five tracks and reveals older files on request', async () => {
    mockTracks.mockResolvedValue(
      Array.from({ length: 7 }, (_, index) => ({
        id: index + 1,
        originalFileName: `walk-${index + 1}.gpx`,
        trackPointCount: 10,
        createdAt: '2026-10-20T12:00:00Z',
        visit: index === 0 ? visit : null,
      }))
    );

    render(<GpxTrackUpload siteId={7} />);
    openModal();

    expect(await screen.findByText(/7 saved tracks on this site/)).toBeInTheDocument();
    expect(screen.getByText(/walk-5\.gpx/)).toBeInTheDocument();
    expect(screen.queryByText(/walk-6\.gpx/)).not.toBeInTheDocument();
    expect(screen.getByText(/Visit .*SIR-11/)).toBeInTheDocument();
    expect(screen.getAllByText(/No visit recorded/)).toHaveLength(4);

    fireEvent.click(screen.getByRole('button', { name: 'Show older files (2)' }));

    expect(screen.getByText(/walk-6\.gpx/)).toBeInTheDocument();
    expect(screen.getByText(/walk-7\.gpx/)).toBeInTheDocument();
  });

  it('says so when the site has no visits', async () => {
    mockVisits.mockResolvedValue([]);

    render(<GpxTrackUpload siteId={7} />);
    openModal();

    expect(await screen.findByText(/No visits are recorded for this site yet/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose GPX files' })).toBeDisabled();
  });
});
