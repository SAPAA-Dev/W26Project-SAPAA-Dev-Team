import { route } from '@/lib/api/v1/server/auth';
import { getDataIndex } from '@/lib/api/v1/server/data';

export const GET = route((caller) => getDataIndex(caller));
