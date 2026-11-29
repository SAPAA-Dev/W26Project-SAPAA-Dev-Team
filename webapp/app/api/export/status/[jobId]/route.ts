import { NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import { s3Client } from '@/lib/s3/client';
import { reconcileJob } from '@/lib/export/jobStatus';
import { isJobStoragePath } from '@/lib/export/jobStoragePath';

const BUCKET = process.env.AWS_S3_BUCKET_NAME!;
const JOB_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const sessionClient = await createClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  // The ZIP holds every report and photo, so only a current approved Admin may read it.
  // A creator who is no longer an Admin is refused before the service-role read.
  if (user.app_metadata?.role !== 'admin' || user.app_metadata?.authenticated !== true) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (jobId.length !== 36 || !JOB_ID.test(jobId)) {
    return NextResponse.json({ error: 'Enter a valid export job ID.' }, { status: 400 });
  }

  const { data: storedJob, error } = await createServerSupabase()
    .from('export_jobs')
    .select('id, created_at, status, storage_path, error, created_by')
    .eq('id', jobId)
    .maybeSingle();
  if (error) {
    console.error('Export job lookup failed', { jobId, error });
    return NextResponse.json({ error: 'The export status could not be read. Try again.' }, { status: 500 });
  }
  if (!storedJob) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  let job;
  try {
    job = await reconcileJob('export_jobs', storedJob);
  } catch (error) {
    console.error('Export job status recovery failed', { jobId, error });
    return NextResponse.json({ error: 'The export status could not be saved. Try again.' }, { status: 503 });
  }

  if (job.status === 'complete' && job.storage_path) {
    if (!isJobStoragePath('export_jobs', job.created_by, job.id, job.storage_path)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const downloadUrl = await getSignedUrl(
      s3Client,
      new GetObjectCommand({
        Bucket: BUCKET,
        Key: job.storage_path,
        ResponseContentType: 'application/zip',
        ResponseContentDisposition: 'attachment',
      }),
      { expiresIn: 3600 },
    );
    return NextResponse.json({ status: job.status, downloadUrl }, { headers: { 'Cache-Control': 'private, no-store' } });
  }

  return NextResponse.json({ status: job.status, error: job.error ?? null }, { headers: { 'Cache-Control': 'private, no-store' } });
}
