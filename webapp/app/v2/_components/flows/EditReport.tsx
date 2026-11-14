'use client';

import { useEffect } from 'react';
import { freshReads } from '@/lib/api/v1/client';

interface Props {
  open: boolean;
  onClose: () => void;
  report: { id: number; date: string | null; siteName: string };
  title: string;
  onSaved: () => void;
  /** The v2 page to open after a save or a cancel, with its query flags. */
  returnTo: string;
}

/** ?from=v2 tells the classic editor to return to a v2 page. ?returnTo carries the exact page and its flags. */
export function editReportHref(report: { id: number; siteName: string }, returnTo?: string): string {
  const href = `/detail/${encodeURIComponent(report.siteName)}/edit-report/${report.id}?from=v2`;
  return returnTo ? `${href}&returnTo=${encodeURIComponent(returnTo)}` : href;
}

export function EditReportSheet({ open, report, returnTo }: Props) {
  const href = editReportHref(report, returnTo);
  useEffect(() => {
    if (open) {
      freshReads();
      window.location.assign(href);
    }
  }, [open, href]);
  return open ? <a href={href}>Edit report</a> : null;
}
