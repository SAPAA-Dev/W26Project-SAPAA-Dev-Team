'use client';

import { useState } from 'react';
import { retrySitePhotoCleanup } from '@/utils/supabase/sites';

export default function SitePhotoCleanupButton({ onComplete }: { onComplete?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const retry = async () => {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const result = await retrySitePhotoCleanup();
      setMessage(result.pending > 0
        ? `${result.removed} photos cleaned up. ${result.pending} still pending. Retry to continue.`
        : 'Photo cleanup is complete.');
      if (result.pending === 0) onComplete?.();
    } catch {
      setError('Photo cleanup could not finish. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="my-4 space-y-2">
      <button type="button" onClick={retry} disabled={busy}
        className="min-h-11 rounded-lg border border-current px-4 py-2 text-sm font-semibold disabled:opacity-50">
        {busy ? 'Cleaning up photos...' : 'Retry photo cleanup'}
      </button>
      <p className="text-sm">Retry photos left after a permanent site delete.</p>
      {message && <p role="status" className="text-sm">{message}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
