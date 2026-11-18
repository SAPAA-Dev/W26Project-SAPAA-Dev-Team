import type { FormResponse } from '@/utils/supabase/reports';

type InspectionDates = Pick<FormResponse, 'inspection_date' | 'created_at'>;

export function pdfInspectionDate(response: InspectionDates): Date | null {
  const value = response.inspection_date ?? response.created_at;
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatPdfInspectionDate(response: InspectionDates, month: 'short' | 'long'): string | null {
  return pdfInspectionDate(response)?.toLocaleDateString('en-US', {
    year: 'numeric',
    month,
    day: 'numeric',
    // The export filter uses UTC days. A visit date is a calendar day.
    timeZone: 'UTC',
  }) ?? null;
}
