import { createServerSupabase } from '@/utils/supabase/server';
import { renderToBuffer, type DocumentProps } from '@react-pdf/renderer';
import React from 'react';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { s3Client } from '@/lib/s3/client';
import { InspectionReportDocument } from './inspectionReport';
import { fetchReportData } from './pdfDataFetcher';
import { PdfRequest } from './types';
import { writeJobStatus } from '@/lib/export/jobStatus';

const BUCKET = process.env.AWS_S3_BUCKET_NAME!;

export async function processPdfJob(jobId: string) {
  const supabase = createServerSupabase();

  const { data: job, error: jobError } = await supabase
    .from('S26_pdf_jobs')
    .select('*')
    .eq('id', jobId)
    .single();
  if (jobError || !job) throw new Error('Job not found');

  let claimed = false;
  let stage = 'starting the job';
  let storagePath: string | undefined;
  try {
    claimed = await writeJobStatus(supabase, 'S26_pdf_jobs', jobId, ['pending'], { status: 'processing' });
    if (!claimed) return;

    const request = job.request_payload as PdfRequest;
    stage = 'reading the reports';
    const reportData = await fetchReportData(request);

    stage = 'making the PDF';
    const element = React.createElement(InspectionReportDocument, { data: reportData });
    const buffer = await renderToBuffer(element as unknown as React.ReactElement<DocumentProps>);

    const dateStr = new Date().toISOString().split('T')[0];
    const filename =
      request.mode === 'single' ? `SAPAA_Inspection_${request.responseId}_${dateStr}.pdf`
      : request.mode === 'site' ? `SAPAA_${request.siteName.replace(/[^a-zA-Z0-9]/g, '_')}_${dateStr}.pdf`
      : `SAPAA_MultiSite_Report_${dateStr}.pdf`;

    const key = `pdf-exports/${job.created_by}/${jobId}/${filename}`;
    storagePath = key;

    stage = 'saving the PDF file';
    await s3Client.send(new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: 'application/pdf',
    }));

    stage = 'saving the job status';
    const completed = await writeJobStatus(supabase, 'S26_pdf_jobs', jobId, ['processing'], {
      status: 'complete', storage_path: key, error: null,
    });
    if (!completed) throw new Error('PDF job is no longer processing');
  } catch (err) {
    console.error('PDF job failed', { jobId, stage, storagePath, error: err });
    try {
      await writeJobStatus(supabase, 'S26_pdf_jobs', jobId, claimed ? ['processing'] : ['pending'], {
        status: 'failed', error: `The export failed while ${stage}. Try again.`,
      });
    } catch (failureError) {
      console.error('PDF job failure status could not be saved', { jobId, error: failureError });
      throw failureError;
    }
    throw err;
  }
}
