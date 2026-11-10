import { route } from '@/lib/api/v1/server/auth';
import { listOpenWorkOrders } from '@/lib/api/v1/server/workClock';

export const GET = route((caller) => listOpenWorkOrders(caller));
