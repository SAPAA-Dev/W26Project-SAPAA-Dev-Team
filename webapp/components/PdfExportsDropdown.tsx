'use client';
import React, { useEffect, useState } from 'react';
import { formatDate } from '@/lib/dates';
import { X, Clock } from 'lucide-react';
import PdfOpenLink from '@/components/PdfOpenLink';

interface PdfJobRow {
  id: string;
  mode: string;
  status: string;
  error: string | null;
  created_at: string;
  request_payload: { siteName?: string; siteNames?: string[]; responseId?: number };
}

export default function PdfExportsDropdown({ onClose }: { onClose: () => void }) {
  const [jobs, setJobs] = useState<PdfJobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const response = await fetch('/api/pdf', { cache: 'no-store' });
        if (!response.ok) throw new Error('Exports could not be read');
        const { jobs: data }: { jobs: PdfJobRow[] } = await response.json();
        if (stopped) return;
        setJobs(data);
        setFailed(false);
        if (data.some((job) => job.status === 'pending' || job.status === 'processing')) timer = setTimeout(load, 3000);
      } catch {
        if (!stopped) setFailed(true);
      } finally {
        if (!stopped) setLoading(false);
      }
    };
    void load();
    return () => { stopped = true; clearTimeout(timer); };
  }, []);

  return (
    <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border-2 border-border-soft overflow-hidden z-20 max-h-96 overflow-y-auto">
      <div className="px-4 py-3 border-b border-border-soft flex items-center justify-between sticky top-0 bg-white">
        <h3 className="text-sm font-bold text-brand-deep flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand-primary" />
          Recent Exports
        </h3>
        <button onClick={onClose} aria-label="Close recent exports">
          <X className="w-4 h-4 text-text-muted" />
        </button>
      </div>
      {failed ? (
        <p role="alert" className="p-4 text-sm text-error">Exports could not be read. Close this and try again.</p>
      ) : loading ? (
        <p className="p-4 text-sm text-text-muted">Loading...</p>
      ) : jobs.length === 0 ? (
        <p className="p-4 text-sm text-text-muted">No exports yet.</p>
      ) : (
        jobs.map((job) => (
          <div key={job.id} className="px-4 py-3 border-b border-export-divider flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-brand-deep capitalize">
                {job.mode === 'site' && job.request_payload?.siteName
                  ? job.request_payload.siteName
                  : `${job.mode} export`}
              </p>
              <p className="text-xs text-text-muted">{formatDate(job.created_at, 'medium', { includeTime: true })}</p>
            </div>
            {job.status === 'complete' && (
              <PdfOpenLink jobId={job.id} className="inline-flex min-h-11 max-w-[60%] items-center text-sm font-semibold text-brand-primary underline" />
            )}
            {job.status === 'failed' && (
              <span className="max-w-[60%] text-xs text-error">
                <span className="block font-semibold">Failed</span>
                {job.error ?? 'The export failed. Try again.'}
              </span>
            )}
            {(job.status === 'pending' || job.status === 'processing') && (
              <span className="text-xs text-text-muted">Processing…</span>
            )}
          </div>
        ))
      )}
    </div>
  );
}
