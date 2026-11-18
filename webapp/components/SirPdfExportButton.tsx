'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { usePdfJob } from '@/hooks/usePdfJob';
import PdfOpenLink from '@/components/PdfOpenLink';

export default function SirPdfExportButton({ responseId }: { responseId: number }) {
  const [starting, setStarting] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const job = usePdfJob(jobId);
  const preparing = starting || job.status === 'pending';
  const errorMessage = startError ?? (job.status === 'failed' ? job.error : null);

  const handleExport = async () => {
    if (preparing) return;
    setStarting(true);
    setStartError(null);
    setJobId(null);

    try {
      const response = await fetch('/api/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'single',
          responseId,
          options: {
            includeImages: true,
            maxImagesPerInspection: 20,
            includeEmptyAnswers: false,
            includeCoverPage: true,
            includeNaturalnessSummary: true,
            selectedSections: 'all',
            hiddenQuestionIds: [],
            sortOrder: 'newest',
            pageSize: 'LETTER',
          },
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Failed to start export');
      if (typeof result.jobId !== 'string' || !result.jobId) {
        throw new Error('The server did not return a PDF job. Try again.');
      }
      setJobId(result.jobId);
    } catch (error) {
      setStartError(error instanceof Error ? error.message : 'Failed to start export');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="mx-4 flex flex-col">
      <button
        type="button"
        onClick={handleExport}
        disabled={preparing}
        className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-page-cream text-brand-deep hover:bg-border-soft transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        title="Export this report as a PDF"
        data-testid="export-pdf-button"
      >
        {preparing ? (
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
        ) : (
          <Download className="w-4 h-4" aria-hidden />
        )}
        {preparing ? 'Preparing…' : 'Export PDF'}
      </button>
      {preparing && (
        <p role="status" className="mt-2 text-sm text-brand-deep">
          Keep this report page open until your PDF is ready.
        </p>
      )}
      {errorMessage && (
        <span role="alert" className="text-xs text-error mt-1" data-testid="export-pdf-error">
          {errorMessage}
        </span>
      )}
      {job.status === 'complete' && jobId && (
        <div role="status" className="mt-2 text-sm text-brand-deep">
          <p>Your PDF is ready.</p>
          <PdfOpenLink jobId={jobId} className="inline-flex min-h-11 items-center font-semibold underline" />
        </div>
      )}
    </div>
  );
}
