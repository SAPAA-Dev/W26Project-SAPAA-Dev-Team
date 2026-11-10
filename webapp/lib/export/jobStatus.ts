import 'server-only';
import { createServerSupabase } from '@/utils/supabase/server';

export const EXPORT_JOB_DURATION_SECONDS = 300;
export const EXPORT_JOB_STALE_AFTER_MS = (EXPORT_JOB_DURATION_SECONDS + 60) * 1000;
export const EXPORT_TIMEOUT_MESSAGE = 'The export did not finish within 5 minutes. Start a new export. Contact an Admin if it fails again.';

type JobTable = 'S26_pdf_jobs' | 'export_jobs';
type ServerSupabase = ReturnType<typeof createServerSupabase>;

export interface JobStatusRow {
  id: string;
  created_by: string;
  created_at: string;
  status: string;
  storage_path?: string | null;
  error?: string | null;
}

export async function writeJobStatus(
  supabase: ServerSupabase,
  table: JobTable,
  jobId: string,
  expectedStatuses: string[],
  fields: Record<string, unknown>,
): Promise<boolean> {
  const { data, error } = await supabase.from(table)
    .update(fields).eq('id', jobId).in('status', expectedStatuses).select('id').maybeSingle();
  if (error) throw error;
  return data != null;
}

// Callers must check access before this service-role write. The conditional update
// prevents an expiry check from overwriting a job that completed after the read.
export async function reconcileJob<T extends JobStatusRow>(table: JobTable, job: T, now = Date.now()): Promise<T> {
  const createdAt = Date.parse(job.created_at);
  if (!['pending', 'processing'].includes(job.status) || !Number.isFinite(createdAt)
    || now - createdAt <= EXPORT_JOB_STALE_AFTER_MS) return job;

  const supabase = createServerSupabase();
  const { data, error } = await supabase.from(table)
    .update({
      status: 'failed',
      error: EXPORT_TIMEOUT_MESSAGE,
      ...(table === 'export_jobs' ? { finished_at: new Date(now).toISOString() } : {}),
    })
    .eq('id', job.id).eq('created_by', job.created_by)
    .in('status', ['pending', 'processing'])
    .lt('created_at', new Date(now - EXPORT_JOB_STALE_AFTER_MS).toISOString())
    .select('*').maybeSingle();
  if (error) throw error;
  if (data) {
    console.info('Export job expired', {
      table, jobId: job.id, createdBy: job.created_by, createdAt: job.created_at,
      previousStatus: job.status, storagePath: job.storage_path ?? null,
    });
    return data as T;
  }

  const { data: current, error: readError } = await supabase.from(table)
    .select('*').eq('id', job.id).eq('created_by', job.created_by).single();
  if (readError || !current) throw readError ?? new Error('Export job not found');
  return current as T;
}
