import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client } from '@/lib/s3/client';
import { reconcileJob } from '@/lib/export/jobStatus';

const BUCKET = process.env.AWS_S3_BUCKET_NAME!;
const privateHeaders = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const openPdf = new URL(request.url).searchParams.get('open') === '1';
  const failure = (message: string, status: number) => openPdf
    ? new Response(`${message} Close this tab to return to the app.`, {
        status,
        headers: { ...privateHeaders, 'Content-Type': 'text/plain; charset=utf-8' },
      })
    : NextResponse.json({ error: message }, { status, headers: privateHeaders });

  const { jobId } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return failure(openPdf ? 'Sign in to the app and open the PDF again.' : 'Unauthorized', 401);

  const { data: storedJob, error } = await supabase
    .from('S26_pdf_jobs')
    .select('id, created_at, status, storage_path, error, created_by')
    .eq('id', jobId)
    .single();

  if (error || !storedJob) return failure(openPdf ? 'This PDF export is unavailable. Check Recent exports or start a new export.' : 'Job not found', 404);

  // RLS already limits reads to the owner's jobs; this check also holds if RLS changes.
  if (storedJob.created_by !== user.id) {
    return failure(openPdf ? 'You do not have access to this PDF export.' : 'Forbidden', 403);
  }

  let job;
  try {
    job = await reconcileJob('S26_pdf_jobs', storedJob);
  } catch (error) {
    console.error('PDF job status recovery failed', { jobId, error });
    return failure('The export status could not be saved. Try again.', 503);
  }

  if (job.status === 'complete' && job.storage_path) {
    const prefix = `pdf-exports/${user.id}/${jobId}/`;
    // The job owner can insert rows, so the stored key must also belong to this job.
    if (!job.storage_path.startsWith(prefix) || !/^[A-Za-z0-9_-]+\.pdf$/.test(job.storage_path.slice(prefix.length))) {
      return failure('The PDF file is unavailable. Start a new export.', 404);
    }

    const object = { Bucket: BUCKET, Key: job.storage_path };
    try {
      if (openPdf) await s3Client.send(new HeadObjectCommand(object));
      const downloadUrl = await getSignedUrl(
        s3Client,
        new GetObjectCommand(openPdf
          ? { ...object, ResponseContentDisposition: 'inline', ResponseContentType: 'application/pdf' }
          : object),
        { expiresIn: 3600 },
      );
      if (openPdf) return NextResponse.redirect(downloadUrl, { status: 303, headers: privateHeaders });
      return NextResponse.json({ status: job.status, downloadUrl }, { headers: privateHeaders });
    } catch (error) {
      const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
      // S3 can return 403 for a missing object when the role lacks ListBucket.
      if (openPdf && (status === 403 || status === 404)) {
        return failure('The PDF file is unavailable. Start a new export.', 404);
      }
      console.error('PDF file could not be opened', { jobId, error });
      return failure('The PDF file could not be opened. Try again from the app.', 503);
    }
  }

  if (openPdf) {
    if (job.status === 'pending' || job.status === 'processing') {
      return failure('The PDF is still being prepared. Open it again when it is ready.', 409);
    }
    return failure('The PDF file is unavailable. Start a new export.', 404);
  }

  return NextResponse.json({ status: job.status, error: job.error ?? null }, { headers: privateHeaders });
}
