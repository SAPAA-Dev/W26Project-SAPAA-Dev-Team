import { formatDate } from '@/lib/dates';
import type { ArchivedSiteInspectionReport } from '@/utils/supabase/reports';

export default function ReportArchiveReason({ note }: { note: ArchivedSiteInspectionReport['archiveNote'] }) {
  if (!note) return null;

  return (
    <div className="mt-3 space-y-1 text-sm text-[var(--ink)]">
      <p className="font-semibold">Reason for archive</p>
      <p className="whitespace-pre-wrap break-words">{note.reason}</p>
      <p>
        Recorded by {note.authorName} on{' '}
        <time dateTime={note.archivedAt}>
          {formatDate(note.archivedAt, 'medium', { includeTime: true })}
        </time>
      </p>
    </div>
  );
}
