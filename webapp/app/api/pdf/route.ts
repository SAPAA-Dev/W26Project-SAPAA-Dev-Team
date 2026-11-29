import { NextRequest, NextResponse } from 'next/server';
import { after } from 'next/server';
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import { PdfRequest, PdfOptions } from '@/lib/pdf/types';
import { processPdfJob } from '@/lib/pdf/processPdfJob';
import { reconcileJob, type JobStatusRow } from '@/lib/export/jobStatus';
import { HttpError } from '@/lib/api/v1/server/auth';

export const maxDuration = 300;

type PdfJobListRow = JobStatusRow & { mode: PdfRequest['mode']; request_payload: PdfRequest };

const DEFAULT_OPTIONS: PdfOptions = {
  includeImages: false,
  maxImagesPerInspection: 5,
  includeEmptyAnswers: false,
  includeCoverPage: true,
  includeNaturalnessSummary: true,
  selectedSections: 'all',
  hiddenQuestionIds: [],
  sortOrder: 'newest',
  pageSize: 'LETTER',
};

function parseHiddenQuestionIds(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((id): id is number => typeof id === 'number' && Number.isInteger(id));
}

function parseRequest(value: unknown): PdfRequest {
  const body = typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
  if (!body || !body.mode) {
    throw new HttpError(400, 'Missing mode in request body');
  }

  const options: PdfOptions = {
    ...DEFAULT_OPTIONS,
    ...(body.options as Partial<PdfOptions> | undefined),
  };

  if (options.maxImagesPerInspection < 0 || options.maxImagesPerInspection > 20) {
    options.maxImagesPerInspection = 5;
  }
  if (!['LETTER', 'A4'].includes(options.pageSize)) {
    options.pageSize = 'LETTER';
  }
  if (!['newest', 'oldest'].includes(options.sortOrder)) {
    options.sortOrder = 'newest';
  }
  options.hiddenQuestionIds = parseHiddenQuestionIds(options.hiddenQuestionIds);

  switch (body.mode) {
    case 'single':
      if (typeof body.responseId !== 'number' || !Number.isSafeInteger(body.responseId) || body.responseId < 1) {
        throw new HttpError(400, 'Missing or invalid responseId for single mode');
      }
      return { mode: 'single', responseId: body.responseId, options };

    case 'site':
      if (typeof body.siteName !== 'string' || !body.siteName.trim()) {
        throw new HttpError(400, 'Missing or invalid siteName for site mode');
      }
      return { mode: 'site', siteName: body.siteName, options };

    case 'multi-site':
      if (!Array.isArray(body.siteNames) || body.siteNames.length === 0
        || body.siteNames.some((name) => typeof name !== 'string' || !name.trim())) {
        throw new HttpError(400, 'Missing or invalid siteNames for multi-site mode');
      }
      return { mode: 'multi-site', siteNames: body.siteNames, options };

    default:
      throw new HttpError(400, 'Invalid mode.');
  }
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.app_metadata?.authenticated !== true
    || !['steward', 'admin'].includes(user.app_metadata?.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { data, error } = await supabase.from('S26_pdf_jobs')
    .select('id, mode, status, created_at, request_payload, error, created_by')
    .eq('created_by', user.id).order('created_at', { ascending: false }).limit(20);
  if (error) return NextResponse.json({ error: 'Exports could not be read. Try again.' }, { status: 503 });
  try {
    const jobs = await Promise.all((data ?? []).map((job: PdfJobListRow) => reconcileJob('S26_pdf_jobs', job)));
    return NextResponse.json({
      jobs: jobs.map((job) => ({
        id: job.id, mode: job.mode, status: job.status, created_at: job.created_at,
        request_payload: job.request_payload, error: job.error ?? null, created_by: job.created_by,
      })),
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('PDF job status recovery failed', error);
    return NextResponse.json({ error: 'Exports could not be read. Try again.' }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = user.app_metadata?.role;
    const approved = user.app_metadata?.authenticated === true;
    const isAdmin = role === 'admin' && approved;
    const isSteward = role === 'steward' && approved;
    if (!isAdmin && !isSteward) {
      return NextResponse.json({ error: 'Forbidden - steward or admin access required' }, { status: 403 });
    }

    const body = await req.json().catch(() => { throw new HttpError(400, 'The body must be JSON.'); });
    const request = parseRequest(body);
    // The server decides this value. A client field with the same name is overwritten.
    request.options.includeInactiveReports = isAdmin;

    if (!isAdmin) {
      // Stewards may only export a single report, and only one they submitted.
      if (request.mode !== 'single') {
        return NextResponse.json(
          { error: 'Forbidden - stewards can only export their own reports' },
          { status: 403 }
        );
      }
      // Hiding fields is an admin export option (US 7.0.7 AT4).
      if (request.options.hiddenQuestionIds.length > 0) {
        return NextResponse.json(
          { error: 'Forbidden - only admins can hide fields on export' },
          { status: 403 }
        );
      }
      // The service-role client bypasses RLS, so the ownership check must run here.
      const admin = createServerSupabase();
      const { data: response, error: responseError } = await admin
        .from('form_responses')
        .select('user_id, is_active')
        .eq('id', request.responseId)
        .maybeSingle();

      if (responseError || !response || response.user_id !== user.id) {
        return NextResponse.json(
          { error: 'Forbidden - you can only export reports you submitted' },
          { status: 403 }
        );
      }
      if (response.is_active === false) {
        return NextResponse.json(
          { error: 'Only admins can export a disabled report.' },
          { status: 403 }
        );
      }
    }

    const selection = request.options.selectedResponseIds;
    if (selection !== undefined && (
      !Array.isArray(selection) || selection.length === 0 ||
      selection.some((id) => !Number.isSafeInteger(id) || id <= 0)
    )) {
      return NextResponse.json({ error: 'Select at least one valid inspection.' }, { status: 400 });
    }

    const service = createServerSupabase();
    if (isAdmin && selection !== undefined) {
      const selectedIds = [...new Set(selection)];
      let found = false;
      // Keep the PostgREST query URL bounded for large selections.
      for (let offset = 0; offset < selectedIds.length && !found; offset += 100) {
        const { data, error } = await service.from('form_responses')
          .select('id')
          .in('id', selectedIds.slice(offset, offset + 100))
          .is('archived_at', null)
          .limit(1);
        if (error) {
          console.error('PDF report selection check failed', error);
          return NextResponse.json({ error: 'Could not check selected inspections. Try again.' }, { status: 503 });
        }
        found = Boolean(data?.length);
      }
      if (!found) {
        return NextResponse.json({ error: 'Select at least one valid inspection.' }, { status: 400 });
      }
    }

    const { data: job, error: insertError } = await service
      .from('S26_pdf_jobs')
      .insert({
        status: 'pending',
        mode: request.mode,
        request_payload: request,
        created_by: user.id,
      })
      .select('id')
      .single();

    if (insertError || !job) {
      return NextResponse.json({ error: 'Failed to create export job' }, { status: 500 });
    }

    after(() =>
      processPdfJob(job.id).catch((err) => {
        console.error('PDF job processing error:', { jobId: job.id, error: err });
      })
    );

    return NextResponse.json({ jobId: job.id }, { status: 202 });
  } catch (err) {
    if (err instanceof HttpError && err.status === 400) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error('PDF export start error:', err);
    return NextResponse.json({ error: 'Failed to start PDF export' }, { status: 500 });
  }
}
