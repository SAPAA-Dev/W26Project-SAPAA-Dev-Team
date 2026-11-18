import { certificateDownload, certificateRoute } from '@/lib/api/v1/server/certificates';

export const GET = certificateRoute<{ params: Promise<{ id: string }> }>(async (caller, request, { params }) =>
  certificateDownload(caller, Number((await params).id), new URL(request.url).searchParams.get('preview') === '1'));
