import { randomBytes } from 'node:crypto';
import type { ApiToken, CreatedApiToken } from '../types';
import { HttpError, TOKEN_PREFIX, hashToken, type Caller } from './auth';
import { db } from './db';

const COLUMNS = 'id, name, created_at, expires_at, last_used_at, revoked_at';
const TIME_ZONE = 'America/Edmonton';
const MAX_DAYS_AHEAD = 366;
const DAY_MS = 86_400_000;

interface TokenRow {
  id: number;
  name: string;
  created_at: string;
  expires_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

const toApiToken = (row: TokenRow): ApiToken => ({
  id: row.id,
  name: row.name,
  createdAt: row.created_at,
  expiresAt: row.expires_at,
  lastUsedAt: row.last_used_at,
  revokedAt: row.revoked_at,
});

/** Only a signed-in Admin (a cookie session, never a token) may manage tokens, and only the tokens they made (#668). */
function requireSignedInAdmin(caller: Caller) {
  if (caller.token) throw new HttpError(403, 'Only a signed-in Admin can manage tokens.');
  if (!caller.isAdmin) throw new HttpError(403, 'Only an Admin can manage tokens.');
}

export const generateToken = () => TOKEN_PREFIX + randomBytes(32).toString('base64url');

/** Today's calendar date in Edmonton, as YYYY-MM-DD. */
const edmontonDate = (instant: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(instant);

/** The last millisecond of an Edmonton calendar day, as an ISO instant. */
function endOfEdmontonDay(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const guess = Date.UTC(year, month - 1, day, 23, 59, 59, 999);
  // The clock changes at 02:00, so the offset at this guess is the offset at 23:59 local time.
  const zone = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, timeZoneName: 'longOffset' })
    .formatToParts(new Date(guess))
    .find((part) => part.type === 'timeZoneName')?.value;
  const [, sign, hours, minutes] = /GMT([+-])(\d\d):(\d\d)/.exec(zone ?? '') ?? [];
  const offset = (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes)) * 60_000;
  return new Date(guess - offset).toISOString();
}

function validExpiryDate(value: unknown, now: Date): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return false;
  const today = edmontonDate(now);
  const daysAhead = (parsed.getTime() - new Date(`${today}T00:00:00Z`).getTime()) / DAY_MS;
  return daysAhead >= 1 && daysAhead <= MAX_DAYS_AHEAD;
}

export async function listApiTokens(caller: Caller): Promise<ApiToken[]> {
  requireSignedInAdmin(caller);
  const { data, error } = await db()
    .from('api_tokens')
    .select(COLUMNS)
    .eq('created_by', caller.userId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as TokenRow[]).map(toApiToken);
}

export async function createApiToken(caller: Caller, body: unknown, now = new Date()): Promise<CreatedApiToken> {
  requireSignedInAdmin(caller);
  const input = (body && typeof body === 'object' ? body : {}) as { name?: unknown; expiresAt?: unknown };
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (name.length < 1 || name.length > 100) throw new HttpError(400, 'Give the token a name.');
  if (!validExpiryDate(input.expiresAt, now)) throw new HttpError(400, 'Pick an expiry date within the next year.');

  const token = generateToken();
  const { data, error } = await db()
    .from('api_tokens')
    .insert({
      name,
      token_hash: hashToken(token),
      created_by: caller.userId,
      expires_at: endOfEdmontonDay(input.expiresAt),
    })
    .select(COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  return { token, apiToken: toApiToken(data as TokenRow) };
}

export async function revokeApiToken(caller: Caller, rawId: string): Promise<{ id: number }> {
  requireSignedInAdmin(caller);
  const id = Number(rawId);
  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(id)) throw new HttpError(404, 'Token not found.');
  // A token of another Admin is "not found", so its id tells the caller nothing (#668).
  const { data: row, error } = await db()
    .from('api_tokens')
    .select('id, revoked_at')
    .eq('id', id)
    .eq('created_by', caller.userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) throw new HttpError(404, 'Token not found.');
  if (row.revoked_at) return { id };
  const { error: updateError } = await db()
    .from('api_tokens')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', id)
    .eq('created_by', caller.userId)
    .is('revoked_at', null);
  if (updateError) throw new Error(updateError.message);
  return { id };
}
