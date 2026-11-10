/**
 * Whether a report falls in an export's date range (both ends included, YYYY-MM-DD).
 * Uses the inspection date, as the admin reads it on the report, and the submission day only when
 * an older report has no inspection date (F013).
 */
export function inDateRange(
  report: { inspection_date?: string | null; created_at?: string | null },
  from?: string,
  to?: string
): boolean {
  if (!from && !to) return true;
  const day = report.inspection_date?.slice(0, 10) ?? report.created_at?.slice(0, 10);
  if (!day) return false;
  return (!from || day >= from) && (!to || day <= to);
}
