type JobTable = 'S26_pdf_jobs' | 'export_jobs';

export function isJobStoragePath(
  table: JobTable,
  createdBy: string,
  jobId: string,
  storagePath: unknown,
): storagePath is string {
  if (typeof storagePath !== 'string' || !createdBy || !jobId) return false;
  const folder = table === 'S26_pdf_jobs' ? 'pdf-exports' : 'exports';
  const prefix = `${folder}/${createdBy}/${jobId}/`;
  if (!storagePath.startsWith(prefix)) return false;

  // Both workers write one file in the job folder. Exclude path and URL escapes.
  return /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(storagePath.slice(prefix.length));
}
