import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client } from '@/lib/s3/client';
import { reconcileJob } from '@/lib/export/jobStatus';

const BUCKET = process.env.AWS_S3_BUCKET_NAME!;

export async function GET(_req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: storedJob, error } = await supabase
    .from('S26_pdf_jobs')
    .select('id, created_at, status, storage_path, error, created_by')
    .eq('id', jobId)
    .single();

  if (error || !storedJob) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  // RLS already limits reads to the owner's jobs; this check also holds if RLS changes.
  if (storedJob.created_by !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let job;
  try {
    job = await reconcileJob('S26_pdf_jobs', storedJob);
  } catch (error) {
    console.error('PDF job status recovery failed', { jobId, error });
    return NextResponse.json({ error: 'The export status could not be saved. Try again.' }, { status: 503 });
  }

  if (job.status === 'complete' && job.storage_path) {
    const downloadUrl = await getSignedUrl(
      s3Client,
      new GetObjectCommand({ Bucket: BUCKET, Key: job.storage_path }),
      { expiresIn: 3600 }
    );
    return NextResponse.json({ status: job.status, downloadUrl }, { headers: { 'Cache-Control': 'private, no-store' } });
  }

  return NextResponse.json({ status: job.status, error: job.error ?? null }, { headers: { 'Cache-Control': 'private, no-store' } });
}
