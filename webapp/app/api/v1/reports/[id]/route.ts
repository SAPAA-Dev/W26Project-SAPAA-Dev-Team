import { HttpError, route, wantsInactive } from '@/lib/api/v1/server/auth';
import { getReport, updateReport } from '@/lib/api/v1/server/reports';

type Ctx = { params: Promise<{ id: string }> };

// Approved browser sessions can open active reports on deactivated sites (2.0.3 AT4).
// An admin may also open a disabled report with ?includeInactive=1 (F006a).
export const GET = route<Ctx>(async (caller, req, { params }) => getReport(caller, (await params).id, wantsInactive(caller, req)), { cache: true });

// The report's owner or an admin replaces its answers (checked in updateReport).
export const PUT = route<Ctx>(async (_caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return updateReport((await params).id, body);
});
