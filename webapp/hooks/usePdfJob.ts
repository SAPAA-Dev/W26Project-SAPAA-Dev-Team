'use client';

import { useEffect, useState } from 'react';

const POLL_INTERVAL_MS = 2500;
const MAX_POLL_MS = 370000;

type PdfJobState = { status: 'idle' | 'pending' | 'complete' } | { status: 'failed'; error: string };

export function usePdfJob(jobId: string | null): PdfJobState {
  const [result, setResult] = useState<{ jobId: string; state: PdfJobState } | null>(null);

  useEffect(() => {
    if (!jobId) return;
    const currentJobId = jobId;
    const statusUrl = `/api/pdf/status/${encodeURIComponent(currentJobId)}`;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = setTimeout(() => {
      controller.abort();
      clearTimeout(timer);
      finish({ status: 'failed', error: 'The PDF export timed out. Try again later.' });
    }, MAX_POLL_MS);
    function finish(state: PdfJobState) {
      clearTimeout(deadline);
      setResult({ jobId: currentJobId, state });
    }

    async function poll() {
      try {
        const response = await fetch(statusUrl, { signal: controller.signal });
        const body = await response.json().catch(() => ({}));
        if (controller.signal.aborted) return;
        if (!response.ok || body.status === 'failed' || !body.status) {
          finish({ status: 'failed', error: body.error || 'The PDF export failed. Try again.' });
          return;
        }
        if (body.status === 'complete') {
          finish({ status: 'complete' });
          return;
        }
      } catch {
        if (controller.signal.aborted) return;
      }

      timer = setTimeout(poll, POLL_INTERVAL_MS);
    }

    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
      clearTimeout(deadline);
    };
  }, [jobId]);

  if (!jobId) return { status: 'idle' };
  return result?.jobId === jobId ? result.state : { status: 'pending' };
}
