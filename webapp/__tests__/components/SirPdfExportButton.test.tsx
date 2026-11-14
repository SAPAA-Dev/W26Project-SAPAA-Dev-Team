import React from 'react';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SirPdfExportButton from '@/components/SirPdfExportButton';

jest.mock('lucide-react', () => {
  const icons = ['Download', 'Loader2'];
  const mocks: Record<string, React.FC<{ className?: string }>> = {};
  icons.forEach((name) => {
    mocks[name] = ({ className }: { className?: string }) =>
      React.createElement('span', { 'data-testid': `icon-${name}`, className });
  });
  return mocks;
});

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

function jsonResponse(body: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => body,
  } as Response;
}

describe('SirPdfExportButton (US 7.0.1)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders an Export PDF button (7.0.1 AT1)', () => {
    render(<SirPdfExportButton responseId={42} />);

    const button = screen.getByTestId('export-pdf-button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent('Export PDF');
    expect(button).not.toBeDisabled();
  });

  it('starts a single-report export and shows its open link (7.0.1 AT1, 7.0.1 AT3, F004 #473 AT1)', async () => {
    mockFetch
      .mockResolvedValueOnce(jsonResponse({ jobId: 'job-1' }, true, 202))
      .mockResolvedValueOnce(jsonResponse({ status: 'complete', downloadUrl: 'https://example.com/report.pdf' }));

    render(<SirPdfExportButton responseId={42} />);
    fireEvent.click(screen.getByTestId('export-pdf-button'));

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Open PDF (opens in a new tab)' })).toHaveAttribute('href', '/api/pdf/status/job-1?open=1');
    });

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe('/api/pdf');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({
      mode: 'single',
      responseId: 42,
      options: expect.objectContaining({
        includeImages: true,
        maxImagesPerInspection: 20,
        includeEmptyAnswers: false,
      }),
    });
    expect(mockFetch).toHaveBeenNthCalledWith(2, '/api/pdf/status/job-1', { signal: expect.any(AbortSignal) });
  });

  it('shows the server error when the export request is refused (7.0.1 AT2)', async () => {
    mockFetch.mockResolvedValueOnce(
      jsonResponse({ error: 'Forbidden - you can only export reports you submitted' }, false, 403)
    );

    render(<SirPdfExportButton responseId={42} />);
    fireEvent.click(screen.getByTestId('export-pdf-button'));

    await waitFor(() => {
      expect(screen.getByTestId('export-pdf-error')).toHaveTextContent(
        'Forbidden - you can only export reports you submitted'
      );
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('shows the job error when PDF generation fails (7.0.1 AT1)', async () => {
    mockFetch
      .mockResolvedValueOnce(jsonResponse({ jobId: 'job-1' }, true, 202))
      .mockResolvedValueOnce(jsonResponse({ status: 'failed', error: 'Render failed' }));

    render(<SirPdfExportButton responseId={42} />);
    fireEvent.click(screen.getByTestId('export-pdf-button'));

    await waitFor(() => {
      expect(screen.getByTestId('export-pdf-error')).toHaveTextContent('Render failed');
    });
  });

  it('US 7.0.1: stops polling and shows the error when the status check returns 404', async () => {
    mockFetch
      .mockResolvedValueOnce(jsonResponse({ jobId: 'job-1' }, true, 202))
      .mockResolvedValueOnce(jsonResponse({ error: 'Job not found' }, false, 404));

    render(<SirPdfExportButton responseId={42} />);
    fireEvent.click(screen.getByTestId('export-pdf-button'));

    await waitFor(() => {
      expect(screen.getByTestId('export-pdf-error')).toHaveTextContent('Job not found');
    });
    expect(screen.getByTestId('export-pdf-button')).not.toBeDisabled();
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('(F004 #473 AT4) stops a stalled status request and offers a retry', async () => {
    jest.useFakeTimers();
    try {
      mockFetch
        .mockResolvedValueOnce(jsonResponse({ jobId: 'job-1' }, true, 202))
        .mockReturnValueOnce(new Promise(() => {}));
      render(<SirPdfExportButton responseId={42} />);
      await act(async () => {
        fireEvent.click(screen.getByTestId('export-pdf-button'));
      });
      expect(screen.getByRole('status')).toHaveTextContent('Keep this report page open until your PDF is ready.');
      await act(async () => { await jest.advanceTimersByTimeAsync(370000); });
      expect(screen.getByTestId('export-pdf-error')).toHaveTextContent(/timed out/i);
      expect(screen.getByTestId('export-pdf-button')).toBeEnabled();
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(mockFetch.mock.calls[1][1].signal.aborted).toBe(true);
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });
});
