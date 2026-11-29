import 'server-only';

import { randomUUID } from 'node:crypto';
import { CERTIFICATE_MAX_BYTES, certificateContentType, certificateDetails, certificateExtension, certificateReviewInput } from '@/lib/certificates';
import type { CertificateEntry, CertificateReviewEntry, CertificateReviewResult, CertificationType, PhotoUpload } from '../types';
import { HttpError, requireAdmin, route, type Caller } from './auth';
import { db, fetchAll } from './db';

const BUCKET = 'volunteer-certificates';
const COLUMNS = 'id, user_id, certification_type_id, issuer, issue_date, expiry_date, status, original_file_name, storage_path, created_at, reviewed_by, reviewer_name, reviewed_at, review_notes, certification_types!inner(name, organization_id, expiry_required, organizations(name))';

export function certificateRoute<Context>(handler: (caller: Caller, request: Request, context: Context) => Promise<unknown>) {
  const wrapped = route(handler);
  return async (request: Request, context: Context) => {
    const response = await wrapped(request, context);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  };
}

interface CertificateRow {
  id: number;
  user_id: string;
  certification_type_id: number;
  issuer: string;
  issue_date: string;
  expiry_date: string | null;
  status: CertificateEntry['status'];
  original_file_name: string;
  storage_path: string;
  created_at: string;
  reviewed_by: string | null;
  reviewer_name: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  certification_types: { name: string; organization_id: number; expiry_required: boolean; organizations: { name: string } };
}

function toReviewResult(row: Omit<CertificateRow, 'certification_types'>): CertificateReviewResult {
  return {
    id: row.id, typeId: row.certification_type_id,
    issuer: row.issuer, issueDate: row.issue_date, expiryDate: row.expiry_date, status: row.status,
    originalFileName: row.original_file_name, createdAt: row.created_at,
    canReview: false,
    reviewedBy: row.reviewed_by ?? null, reviewerName: row.reviewer_name ?? null,
    reviewedAt: row.reviewed_at ?? null, reviewNotes: row.review_notes ?? null,
  };
}

function toEntry(row: CertificateRow, organizations: number[] = []): CertificateEntry {
  return {
    ...toReviewResult(row), typeName: row.certification_types.name,
    organizationName: row.certification_types.organizations.name,
    organizationId: row.certification_types.organization_id,
    expiryRequired: row.certification_types.expiry_required,
    canReview: row.status === 'pending' && organizations.includes(row.certification_types.organization_id),
  };
}

async function reviewOrganizationIds(caller: Caller): Promise<number[]> {
  if (!caller.isAdmin) return [];
  const rows = await fetchAll<{ organization_id: number }>((from, to) => db().from('organization_admins')
    .select('organization_id').eq('user_id', caller.userId).order('organization_id').range(from, to));
  return rows.map((row) => row.organization_id);
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Invalid certificate.');
  return value as Record<string, unknown>;
}

function positiveId(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) throw new HttpError(400, 'Choose a valid certificate type or entry.');
  return value;
}

// Resolve all current login links, as the profile does, so merged people keep their certificates.
async function loginIds(caller: Caller, personId?: number): Promise<string[]> {
  if (personId !== undefined && !caller.isAdmin) throw new HttpError(403, 'Only admins can read another person’s certificates.');
  let target = personId;
  if (target === undefined) {
    const { data, error } = await db().from('person_logins').select('person_id').eq('auth_user_id', caller.userId).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return [caller.userId];
    target = data.person_id;
  }
  positiveId(target);
  const rows = await fetchAll<{ auth_user_id: string }>((from, to) => db().from('person_logins')
    .select('auth_user_id').eq('person_id', target).order('auth_user_id').range(from, to));
  return rows.map((row) => row.auth_user_id);
}

export async function listCertificateOptions(): Promise<(CertificationType & { organizationName: string })[]> {
  const rows = await fetchAll<{
    id: number; organization_id: number; name: string; description: string; issuer: string;
    expiry_required: boolean; organizations: { name: string };
  }>((from, to) => db().from('certification_types')
    .select('id, organization_id, name, description, issuer, expiry_required, organizations(name)')
    .order('name').order('id').range(from, to));
  return rows.map((row) => ({
    id: row.id, organizationId: row.organization_id, name: row.name, description: row.description,
    issuer: row.issuer, expiryRequired: row.expiry_required, organizationName: row.organizations.name,
  }));
}

export async function listCertificates(caller: Caller, personId?: number): Promise<CertificateEntry[]> {
  const identifiers = await loginIds(caller, personId);
  if (!identifiers.length) return [];
  const rows = await fetchAll<CertificateRow>((from, to) => db().from('volunteer_certificates')
    .select(COLUMNS).in('user_id', identifiers).order('id', { ascending: false }).range(from, to));
  const organizations = await reviewOrganizationIds(caller);
  return rows.map((row) => toEntry(row, organizations));
}

export async function listCertificateReviews(caller: Caller): Promise<CertificateReviewEntry[]> {
  requireAdmin(caller);
  const organizations = await reviewOrganizationIds(caller);
  if (!organizations.length) return [];
  const rows = await fetchAll<CertificateRow>((from, to) => db().from('volunteer_certificates')
    .select(COLUMNS).eq('status', 'pending').in('certification_types.organization_id', organizations)
    .order('id').range(from, to));
  if (!rows.length) return [];
  const identifiers = [...new Set(rows.map((row) => row.user_id))];
  const profiles = await fetchAll<{ auth_user_id: string; people: { display_name: string } | null }>((from, to) => db().from('person_logins')
    .select('auth_user_id, people(display_name)').in('auth_user_id', identifiers).order('auth_user_id').range(from, to));
  const names = new Map(profiles.filter((profile) => profile.people?.display_name).map((profile) => [profile.auth_user_id, profile.people!.display_name]));
  for (const userId of identifiers.filter((identifier) => !names.has(identifier))) {
    const { data, error } = await db().auth.admin.getUserById(userId);
    if (error) throw new Error('The certificate member could not be loaded. Try again.');
    names.set(userId, data.user?.email || `Member ${userId}`);
  }
  return rows.map((row) => ({ ...toEntry(row, organizations), memberName: names.get(row.user_id)! }));
}

export async function reviewCertificate(caller: Caller, id: number, value: unknown): Promise<CertificateReviewResult> {
  requireAdmin(caller);
  positiveId(id);
  let input;
  try { input = certificateReviewInput(object(value)); }
  catch (error) { throw new HttpError(400, (error as Error).message); }
  // The service-only function checks organization access under its locks before it writes.
  // Its saved row supplies the receipt without extra reads before or after the decision.
  const { data, error } = await db().rpc('review_volunteer_certificate', {
    p_certificate: id, p_actor: caller.userId, p_status: input.status, p_notes: input.notes,
  });
  if (error) {
    const statuses: Record<string, number> = { P0002: 404, '42501': 403, '55000': 409, '23514': 400, '22023': 400 };
    if (statuses[error.code]) throw new HttpError(statuses[error.code], error.message);
    throw new Error('The review was not saved. Try again.');
  }
  if (!data) throw new Error('The review was not saved. Try again.');
  return toReviewResult(data as Omit<CertificateRow, 'certification_types'>);
}

export async function createCertificateUpload(caller: Caller, value: unknown): Promise<PhotoUpload> {
  const input = object(value);
  const extension = certificateExtension(input.contentType);
  if (!extension) throw new HttpError(400, 'Choose a PDF, JPEG, PNG or WebP file.');
  if (typeof input.size !== 'number' || !Number.isSafeInteger(input.size) || input.size < 1 || input.size > CERTIFICATE_MAX_BYTES) {
    throw new HttpError(400, 'Choose a non-empty file of at most 15 MiB.');
  }
  const { data, error } = await db().storage.from(BUCKET).createSignedUploadUrl(`${caller.userId}/${randomUUID()}.${extension}`);
  if (error || !data) throw new Error('The certificate upload could not be prepared.');
  return { path: data.path, signedUrl: data.signedUrl };
}

function ownCertificatePath(caller: Caller, path: unknown): path is string {
  return typeof path === 'string' && path.startsWith(`${caller.userId}/`)
    && /^[^/]+\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp)$/.test(path);
}

// #681: the client uploads before this save, so a refused save would leave a file that can hold
// personal data. Remove the caller's file unless a row uses it. Never throws: the refusal stays the error.
async function removeRefusedCertificate(caller: Caller, path: unknown): Promise<void> {
  if (!ownCertificatePath(caller, path)) return;
  try {
    const { data, error } = await db().from('volunteer_certificates').select('id').eq('storage_path', path).maybeSingle();
    if (error || data) return;
    const { error: removeError } = await db().storage.from(BUCKET).remove([path]);
    if (removeError) console.error('[api/v1] could not remove a refused certificate file', removeError);
  } catch (error) {
    console.error('[api/v1] could not remove a refused certificate file', error);
  }
}

export async function saveCertificate(caller: Caller, value: unknown): Promise<CertificateEntry> {
  try {
    return await insertCertificate(caller, value);
  } catch (error) {
    await removeRefusedCertificate(caller, (value as { path?: unknown } | null)?.path);
    throw error;
  }
}

async function insertCertificate(caller: Caller, value: unknown): Promise<CertificateEntry> {
  const input = object(value);
  const typeId = positiveId(input.typeId);
  if (!ownCertificatePath(caller, input.path)) throw new HttpError(400, 'The uploaded file must belong to your account.');
  if (typeof input.originalFileName !== 'string' || !input.originalFileName.trim() || input.originalFileName.length > 200
    || /[\x00-\x1f\x7f/\\]/.test(input.originalFileName)) throw new HttpError(400, 'Enter a valid file name of at most 200 characters.');
  const { data: type, error: typeError } = await db().from('certification_types').select('expiry_required').eq('id', typeId).maybeSingle();
  if (typeError) throw new Error(typeError.message);
  if (!type) throw new HttpError(400, 'This certificate type is no longer available.');
  let details;
  try { details = certificateDetails(input, type.expiry_required); }
  catch (error) { throw new HttpError(400, (error as Error).message); }

  const { data: file, error: fileError } = await db().storage.from(BUCKET).download(input.path);
  if (fileError || !file) throw new HttpError(400, 'The uploaded file could not be read. Upload it again.');
  if (!file.size || file.size > CERTIFICATE_MAX_BYTES) throw new HttpError(400, 'Choose a non-empty file of at most 15 MiB.');
  const contentType = certificateContentType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  const extension = certificateExtension(contentType);
  if (!extension || !input.path.endsWith(`.${extension}`) || file.type !== contentType
    || !(new RegExp(`\\.${extension === 'jpg' ? 'jpe?g' : extension}$`, 'i')).test(input.originalFileName)) {
    throw new HttpError(400, 'The file must contain a PDF, JPEG, PNG or WebP that matches its file name.');
  }
  const organizations = await reviewOrganizationIds(caller);
  // Insert only: a renewal must never change an older entry or its approval.
  const { data, error } = await db().from('volunteer_certificates').insert({
    user_id: caller.userId, certification_type_id: typeId, issuer: details.issuer,
    issue_date: details.issueDate, expiry_date: details.expiryDate, status: 'pending',
    original_file_name: input.originalFileName.trim(), storage_path: input.path, content_type: contentType, file_size: file.size,
  }).select(COLUMNS).single();
  if (error?.code === '23505') throw new HttpError(409, 'This file is already submitted. Upload a new file for a renewal.');
  if (error?.code === '23514') throw new HttpError(400, 'The certificate dates were refused. Check the type’s expiry rule and submit again.');
  if (error || !data) throw new Error('The certificate was not saved. Try again.');
  return toEntry(data as unknown as CertificateRow, organizations);
}

async function requireCertificate(caller: Caller, id: number) {
  positiveId(id);
  const { data, error } = await db().from('volunteer_certificates')
    .select('user_id, storage_path, original_file_name').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new HttpError(404, 'Certificate not found.');
  if (!caller.isAdmin && !(await loginIds(caller)).includes(data.user_id)) throw new HttpError(403, 'You cannot read this certificate.');
  return data;
}

export async function deleteCertificate(caller: Caller, id: number, value: unknown): Promise<{ id: number }> {
  if (object(value).confirmed !== true) throw new HttpError(400, 'Confirm permanent certificate deletion.');
  const certificate = await requireCertificate(caller, id);
  // Keep the row if Storage refuses removal, so a retry still has its path and owner.
  const { error: fileError } = await db().storage.from(BUCKET).remove([certificate.storage_path]);
  if (fileError) throw new HttpError(502, 'The certificate file could not be deleted. Nothing was removed from your profile. Try again.');
  const { error } = await db().from('volunteer_certificates').delete()
    .eq('id', id).eq('user_id', certificate.user_id).eq('storage_path', certificate.storage_path);
  if (error) throw new HttpError(503, 'The file was removed, but the certificate record could not be deleted. Try Delete again.');
  return { id };
}

export async function certificateDownload(caller: Caller, id: number, preview = false): Promise<Response> {
  const data = await requireCertificate(caller, id);
  if (preview) {
    const { data: file, error: fileError } = await db().storage.from(BUCKET).download(data.storage_path);
    if (fileError || !file) throw new HttpError(502, 'The certificate preview could not be loaded. Try again.');
    if (!file.size || file.size > CERTIFICATE_MAX_BYTES || !certificateExtension(file.type)
      || certificateContentType(new Uint8Array(await file.slice(0, 12).arrayBuffer())) !== file.type) {
      throw new HttpError(415, 'This certificate file cannot be previewed.');
    }
    return new Response(file, { headers: {
      'Content-Type': file.type, 'Content-Disposition': 'inline', 'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "frame-ancestors 'self'", 'Referrer-Policy': 'no-referrer',
    } });
  }
  const { data: signed, error: signError } = await db().storage.from(BUCKET)
    .createSignedUrl(data.storage_path, 60, { download: data.original_file_name });
  if (signError || !signed) throw new Error('The certificate file could not be read.');
  return new Response(null, { status: 303, headers: { Location: signed.signedUrl, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
}
