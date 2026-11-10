'use client';
import React, { useEffect, useState } from 'react';
import { formatDate } from '@/lib/dates';
import { X, Clock } from 'lucide-react';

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

  const download = async (jobId: string) => {
    const res = await fetch(`/api/pdf/status/${jobId}`);
    const { downloadUrl } = await res.json();
    if (downloadUrl) window.open(downloadUrl, '_blank');
  };

  return (
    <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border-2 border-[#E4EBE4] overflow-hidden z-20 max-h-96 overflow-y-auto">
      <div className="px-4 py-3 border-b border-[#E4EBE4] flex items-center justify-between sticky top-0 bg-white">
        <h3 className="text-sm font-bold text-[#254431] flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#356B43]" />
          Recent Exports
        </h3>
        <button onClick={onClose} aria-label="Close recent exports">
          <X className="w-4 h-4 text-[#5B655D]" />
        </button>
      </div>
      {failed ? (
        <p role="alert" className="p-4 text-sm text-[#B91C1C]">Exports could not be read. Close this and try again.</p>
      ) : loading ? (
        <p className="p-4 text-sm text-[#5B655D]">Loading...</p>
      ) : jobs.length === 0 ? (
        <p className="p-4 text-sm text-[#5B655D]">No exports yet.</p>
      ) : (
        jobs.map((job) => (
          <div key={job.id} className="px-4 py-3 border-b border-[#F0EDE8] flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#254431] capitalize">
                {job.mode === 'site' && job.request_payload?.siteName
                  ? job.request_payload.siteName
                  : `${job.mode} export`}
              </p>
              <p className="text-xs text-[#5B655D]">{formatDate(job.created_at, 'medium', { includeTime: true })}</p>
            </div>
            {job.status === 'complete' && (
              <button onClick={() => download(job.id)} className="text-xs font-semibold text-[#356B43] underline">
                Download
              </button>
            )}
            {job.status === 'failed' && (
              <span className="max-w-[60%] text-xs text-[#B91C1C]">
                <span className="block font-semibold">Failed</span>
                {job.error ?? 'The export failed. Try again.'}
              </span>
            )}
            {(job.status === 'pending' || job.status === 'processing') && (
              <span className="text-xs text-[#5B655D]">Processing…</span>
            )}
          </div>
        ))
      )}
    </div>
  );
}
