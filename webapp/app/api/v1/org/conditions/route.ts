import { route } from '@/lib/api/v1/server/auth';
import { listConditions } from '@/lib/api/v1/server/orgConditions';

export const GET = route((caller, request) => listConditions(caller, request));
