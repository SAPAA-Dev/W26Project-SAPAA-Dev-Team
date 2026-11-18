import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { isRateLimited } from '@/lib/rateLimit';
import { db } from './db';

// The same rule as middleware and requireApprovedCaller in utils/auth-checks.ts:
// a signed-in user whose app_metadata.authenticated is true. Every /api/v1
// handler runs this before it touches the service-role client.

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export interface Caller {
  userId: string;
  email: string | null;
  isAdmin: boolean;
  /** Set when the caller came in with a personal access token (US 6.0.2). Such a caller is a read-only Admin. */
  token?: { id: number; name: string; expiresAt: string };
}

export function requireAdmin(caller: Caller): void {
  if (!caller.isAdmin) throw new HttpError(403, 'Only an organization admin can do this.');
}

export const TOKEN_PREFIX = 'sapaa_pat_';
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const REFUSED_TOKEN = 'The token is expired or revoked.';

/** Token requests allowed per minute, per token and per client address. A CLI export pages well under this. */
export const TOKEN_REQUESTS_PER_MINUTE = 600;

async function callerFromToken(header: string, request: Request): Promise<Caller> {
  const token = /^Bearer +(\S+)$/i.exec(header)?.[1];
  if (!token?.startsWith(TOKEN_PREFIX)) throw new HttpError(401, REFUSED_TOKEN);
  // Before any database call, so a flood of made-up tokens costs nothing either.
  const address = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  if (
    // The address first, so a limited address adds no counter for each made-up token it sends.
    isRateLimited(`api-token-address:${address}`, TOKEN_REQUESTS_PER_MINUTE, 60_000)
    || isRateLimited(`api-token:${hashToken(token)}`, TOKEN_REQUESTS_PER_MINUTE, 60_000)
  ) {
    throw new HttpError(429, 'Too many requests. Wait a minute and try again.');
  }
  const { data: row, error } = await db()
    .from('api_tokens')
    .select('id, name, created_by, expires_at, revoked_at')
    .eq('token_hash', hashToken(token))
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row || row.revoked_at || new Date(row.expires_at).getTime() <= Date.now()) {
    throw new HttpError(401, REFUSED_TOKEN);
  }
  // A token is an Admin only while its creator still is one.
  const { data: creator, error: creatorError } = await db().auth.admin.getUserById(row.created_by);
  // An Auth outage is a 500, not "expired or revoked", so the CLI does not send a valid user to log in again.
  if (creatorError && creatorError.status !== 404) throw new Error(creatorError.message);
  const metadata = creator?.user?.app_metadata;
  if (metadata?.role !== 'admin' || metadata?.authenticated !== true) throw new HttpError(401, REFUSED_TOKEN);
  // After the checks above and before the write below, so a refused request leaves no trace.
  refuseTokenRequest(request);
  const { error: updateError } = await db()
    .from('api_tokens')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', row.id);
  if (updateError) throw new Error(updateError.message);
  return {
    userId: row.created_by,
    email: null,
    isAdmin: true,
    token: { id: row.id, name: row.name, expiresAt: row.expires_at },
  };
}

export async function requireCaller(request?: Request): Promise<Caller> {
  // A request with an Authorization header is judged by the token alone; its cookies are ignored.
  const authorization = request?.headers.get('authorization');
  if (request && authorization !== null && authorization !== undefined) return callerFromToken(authorization, request);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  const user = data.user;
  if (error || !user) throw new HttpError(401, 'Sign in required.');
  if (user.app_metadata?.authenticated !== true) {
    throw new HttpError(403, 'Your account is awaiting admin approval.');
  }
  return { userId: user.id, email: user.email ?? null, isAdmin: user.app_metadata?.role === 'admin' };
}

/** Admins may ask for inactive sites and disabled reports with ?includeInactive=1; anyone else gets the default. */
export function wantsInactive(caller: Caller, request: Request): boolean {
  return caller.isAdmin && new URL(request.url).searchParams.get('includeInactive') === '1';
}

/**
 * Safe reads may come from the browser's own cache for 30 s (then stale for 5 min while it refetches).
 * Vary: Cookie keeps one account's copy from another on a shared browser. The client reads past this
 * cache after any write it makes (see freshReads in client.ts). Admins change data through server
 * actions that cannot clear a browser cache, so their reads are never cached.
 */
const BROWSER_CACHE = { 'Cache-Control': 'private, max-age=30, stale-while-revalidate=300', Vary: 'Cookie' };

/** A token reads data and nothing else: no write, no account pages, no token management. */
function refuseTokenRequest(request: Request) {
  if (request.method !== 'GET') throw new HttpError(403, 'A token can only read data.');
  // Decoded too, and repeated slashes collapsed, so an encoded or doubled path cannot slip past the check.
  const raw = new URL(request.url).pathname;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    throw new HttpError(403, 'A token cannot read account pages.');
  }
  const paths = [raw, decoded].map((path) => path.replace(/\/{2,}/g, '/'));
  if (paths.some((path) => /^\/api\/v1\/me(\/|$)/i.test(path))) {
    throw new HttpError(403, 'A token cannot read account pages.');
  }
  if (paths.some((path) => /^\/api\/v1\/admin\/tokens(\/|$)/i.test(path))) {
    throw new HttpError(403, 'Only a signed-in Admin can manage tokens.');
  }
  // An allowlist, so a route added later (or the admin inbox, with the emails of new accounts) is closed to tokens.
  // Matched on the raw path, so a site name with an encoded slash (%2F) still counts as one segment.
  if (!TOKEN_READABLE.test(paths[0])) {
    throw new HttpError(403, 'A token cannot read this route.');
  }
}

const TOKEN_READABLE =
  /^\/api\/v1\/(data(\/[^/]+)?|sites(\/[^/]+(\/reports)?)?|reports(\/\d+)?|form|map\/boundaries)\/?$/;

// Until Frank approves sharing personal data, a token sees none: these keys are nulled wherever they appear.
const PERSONAL_KEYS = new Set([
  'steward',
  'submittedBy',
  'stewardName',
  'reporterName',
  'reporterPhone',
  'photographer',
  'email',
  'phone',
]);

function redactPersonal(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactPersonal);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, PERSONAL_KEYS.has(key) ? null : redactPersonal(inner)])
    );
  }
  return value;
}

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Wraps a handler: checks the caller, returns its result as JSON, maps errors to {error}. */
export function route<Ctx>(
  handler: (caller: Caller, request: Request, ctx: Ctx) => Promise<unknown>,
  opts: { cache?: boolean } = {}
) {
  return async (request: Request, ctx: Ctx) => {
    // A request that carries an Authorization header is judged as a token request, so its errors are not cached either.
    const tokenHeaders = request.headers.has('authorization') ? NO_STORE : undefined;
    try {
      const caller = await requireCaller(request);
      const result = await handler(caller, request, ctx);
      // A handler that builds its own Response (the CSV export) is sent as it is.
      if (result instanceof Response) return result;
      if (caller.token) return NextResponse.json(redactPersonal(result), { headers: NO_STORE });
      return NextResponse.json(result, { headers: opts.cache && !caller.isAdmin ? BROWSER_CACHE : undefined });
    } catch (error) {
      if (error instanceof HttpError) {
        return NextResponse.json({ error: error.message }, { status: error.status, headers: tokenHeaders });
      }
      console.error('[api/v1]', error);
      return NextResponse.json({ error: 'Something went wrong.' }, { status: 500, headers: tokenHeaders });
    }
  };
}
