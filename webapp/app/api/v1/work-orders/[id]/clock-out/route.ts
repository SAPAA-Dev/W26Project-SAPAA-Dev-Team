import { route } from '@/lib/api/v1/server/auth';
import { clockOut } from '@/lib/api/v1/server/workClock';

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (caller, _request, { params }) => clockOut(caller, (await params).id));
