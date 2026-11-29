import { route } from '@/lib/api/v1/server/auth';
import { getAdminInbox } from '@/lib/api/v1/server/admin';

export const GET = route((caller, request) =>
  getAdminInbox(caller, new URL(request.url).searchParams.get('pendingOnly') === '1'),
);
