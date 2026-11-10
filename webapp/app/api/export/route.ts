import { NextResponse, after } from 'next/server';
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import { processExportJob } from '@/lib/export/processExportJob';
import { reconcileJob, type JobStatusRow } from '@/lib/export/jobStatus';

export const maxDuration = 300;

export async function POST() {
  const sessionClient = await createClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // The role comes from the signed-in session. The export reads every stored file with the service role.
  const isAdmin = user.app_metadata?.role === 'admin' && user.app_metadata?.authenticated === true;
  if (!isAdmin) return NextResponse.json({ error: 'Forbidden - admin access required' }, { status: 403 });

  const admin = createServerSupabase();
  const { data: running, error: runningError } = await admin
    .from('export_jobs')
    .select('id, created_by, created_at, status, storage_path, error')
    .eq('created_by', user.id)
    .in('status', ['pending', 'processing'])
    .order('created_at', { ascending: false });
  if (runningError) return NextResponse.json({ error: 'Failed to start the export' }, { status: 500 });
  try {
    const jobs = await Promise.all((running ?? []).map((job: JobStatusRow) => reconcileJob('export_jobs', job)));
    const active = jobs.find((job) => job.status === 'pending' || job.status === 'processing');
    if (active) return NextResponse.json({ error: 'An export is already running.', jobId: active.id }, { status: 409 });
  } catch (error) {
    console.error('Export job status recovery failed', error);
    return NextResponse.json({ error: 'Failed to start the export' }, { status: 500 });
  }

  const { data: job, error: insertError } = await admin
    .from('export_jobs')
    .insert({ created_by: user.id, status: 'pending' })
    .select('id')
    .single();
  if (insertError || !job) return NextResponse.json({ error: 'Failed to start the export' }, { status: 500 });

  after(() =>
    processExportJob(job.id).catch((error) => {
      console.error('Export job error:', { jobId: job.id, error });
    })
  );

  return NextResponse.json({ jobId: job.id }, { status: 202 });
}
