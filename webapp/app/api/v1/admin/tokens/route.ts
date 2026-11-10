import { NextResponse } from 'next/server';
import { HttpError, route } from '@/lib/api/v1/server/auth';
import { createApiToken, listApiTokens } from '@/lib/api/v1/server/apiTokens';

export const GET = route((caller) => listApiTokens(caller));

export const POST = route(async (caller, request) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  // The only response that carries a plaintext token, so no cache may keep it.
  return NextResponse.json(await createApiToken(caller, body), { headers: { 'Cache-Control': 'no-store' } });
});
