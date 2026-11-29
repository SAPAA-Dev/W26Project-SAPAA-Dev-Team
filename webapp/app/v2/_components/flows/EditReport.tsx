'use client';

import { freshReads } from '@/lib/api/v1/client';

type ReportToEdit = { id: number; siteName: string };

/** ?from=v2 tells the classic editor to return to a v2 page. ?returnTo carries the exact page and its flags. */
export function editReportHref(report: ReportToEdit, returnTo?: string): string {
  const href = `/detail/${encodeURIComponent(report.siteName)}/edit-report/${report.id}?from=v2`;
  return returnTo ? `${href}&returnTo=${encodeURIComponent(returnTo)}` : href;
}

export function openReportEditor(report: ReportToEdit, returnTo: string) {
  freshReads();
  window.location.assign(editReportHref(report, returnTo));
}
