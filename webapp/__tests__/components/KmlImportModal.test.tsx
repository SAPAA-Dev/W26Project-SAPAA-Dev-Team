import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import KmlImportModal from '@/components/KmlImportModal';
import { importProtectedAreasFromStorage } from '@/utils/kml-import-actions';

const mockUpload = jest.fn();

jest.mock('@/utils/supabase/client', () => ({
  createClient: () => ({ storage: { from: () => ({ upload: mockUpload }) } }),
}));

jest.mock('@/utils/kml-import-actions', () => ({
  importProtectedAreasFromStorage: jest.fn(),
}));

const mockImport = importProtectedAreasFromStorage as jest.Mock;

function chooseFile(container: HTMLElement) {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  const file = new File(['<kml/>'], 'areas.kml', { type: 'application/vnd.google-earth.kml+xml' });
  fireEvent.change(input, { target: { files: [file] } });
}

describe('KmlImportModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUpload.mockResolvedValue({ error: null });
  });

  afterEach(() => jest.restoreAllMocks());

  it('(US 6.0.1, #569 S2245) imports a staged file using secure random bytes when randomUUID is unavailable', async () => {
    const getRandomValues = jest.fn((bytes: Uint8Array) => bytes.fill(0x1f));
    jest.spyOn(window, 'crypto', 'get').mockReturnValue({ getRandomValues } as unknown as Crypto);
    mockImport.mockResolvedValue({ success: true, upserted: 3, skipped: 0, warnings: [] });
    const onImported = jest.fn();
    const { container } = render(<KmlImportModal open onClose={jest.fn()} onImported={onImported} />);

    chooseFile(container);

    expect(await screen.findByText('Imported 3 protected areas.')).toBeInTheDocument();
    expect(getRandomValues).toHaveBeenCalledWith(expect.any(Uint8Array));
    const path = mockUpload.mock.calls[0][0];
    expect(path).toMatch(new RegExp(`^kml-imports/\\d+-${'1f'.repeat(16)}/areas\\.kml$`));
    expect(mockImport).toHaveBeenCalledWith(path);
    expect(onImported).toHaveBeenCalledTimes(1);
  });

  it('(US 6.0.1, #569 S2245) explains why staging is unavailable without Web Crypto', async () => {
    jest.spyOn(window, 'crypto', 'get').mockReturnValue({} as Crypto);
    mockImport.mockResolvedValue({ success: true, upserted: 1, skipped: 0 });
    const { container } = render(<KmlImportModal open onClose={jest.fn()} />);

    chooseFile(container);

    expect(await screen.findByText('This browser cannot create a secure upload ID.')).toBeInTheDocument();
    expect(mockUpload).not.toHaveBeenCalled();
    expect(mockImport).not.toHaveBeenCalled();
  });

  it('(6.0.1 AT3) lists the sites that have no boundary after an import', async () => {
    mockImport.mockResolvedValue({
      success: true,
      upserted: 1,
      skipped: 0,
      warnings: [],
      unlinkedSites: ['Alpha (NA)', 'Beta (WPP)'],
    });
    const { container } = render(<KmlImportModal open onClose={jest.fn()} />);

    chooseFile(container);

    const block = await screen.findByTestId('unlinked-sites');
    expect(within(block).getByText('2 sites have no boundary')).toBeInTheDocument();
    expect(within(block).getByText('Alpha (NA)')).toBeInTheDocument();
    expect(within(block).getByText('Beta (WPP)')).toBeInTheDocument();
  });

  it('(6.0.1 AT3) hides the boundary list when every site has a boundary', async () => {
    mockImport.mockResolvedValue({
      success: true,
      upserted: 1,
      skipped: 0,
      warnings: [],
      unlinkedSites: [],
    });
    const { container } = render(<KmlImportModal open onClose={jest.fn()} />);

    chooseFile(container);

    expect(await screen.findByText('Imported 1 protected areas.')).toBeInTheDocument();
    expect(screen.queryByTestId('unlinked-sites')).not.toBeInTheDocument();
  });

  it('does not tell the page when the import fails', async () => {
    mockImport.mockResolvedValue({ success: false, error: 'Bad file.' });
    const onImported = jest.fn();
    const { container } = render(<KmlImportModal open onClose={jest.fn()} onImported={onImported} />);

    chooseFile(container);

    expect(await screen.findByText('Bad file.')).toBeInTheDocument();
    expect(onImported).not.toHaveBeenCalled();
  });
});
