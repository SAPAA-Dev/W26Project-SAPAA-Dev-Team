import { route } from '@/lib/api/v1/server/auth';
import { revokeApiToken } from '@/lib/api/v1/server/apiTokens';

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = route<Ctx>(async (caller, _req, { params }) => revokeApiToken(caller, (await params).id));
