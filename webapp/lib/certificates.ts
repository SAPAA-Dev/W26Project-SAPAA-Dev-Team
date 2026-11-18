import { isIsoDate } from '@/lib/dates';
import type { CertificateReviewInput } from '@/lib/api/v1/types';

export function certificateReviewInput(value: Record<string, unknown>): CertificateReviewInput {
  if (value.status !== 'approved' && value.status !== 'rejected') throw new Error('Choose Approve or Reject.');
  if (typeof value.notes !== 'string' || value.notes.trim().length > 4000) throw new Error('Enter review notes of at most 4000 characters.');
  const notes = value.notes.trim();
  if (value.status === 'rejected' && !notes) throw new Error('Enter a reason for rejection.');
  return { status: value.status, notes };
}

export const CERTIFICATE_MAX_BYTES = 15 * 1024 * 1024;
export const CERTIFICATE_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function certificateExtension(contentType: unknown): string | undefined {
  return typeof contentType === 'string' && Object.hasOwn(CERTIFICATE_EXTENSIONS, contentType) ? CERTIFICATE_EXTENSIONS[contentType] : undefined;
}

export interface CertificateDetails {
  issuer: string;
  issueDate: string;
  expiryDate: string | null;
}

export function certificateDetails(value: Record<string, unknown>, expiryRequired: boolean): CertificateDetails {
  if (typeof value.issuer !== 'string' || !value.issuer.trim() || value.issuer.trim().length > 200) {
    throw new Error('Enter an issuer of 1 to 200 characters.');
  }
  if (!isIsoDate(value.issueDate)) throw new Error('Enter a valid issue date.');
  const expiryDate = value.expiryDate === '' || value.expiryDate === null ? null : value.expiryDate;
  if (expiryDate === null && expiryRequired) throw new Error('This certificate type requires an expiry date.');
  if (expiryDate !== null && !isIsoDate(expiryDate)) throw new Error('Enter a valid expiry date.');
  if (expiryDate !== null && expiryDate < value.issueDate) throw new Error('The expiry date must be on or after the issue date.');
  return { issuer: value.issuer.trim(), issueDate: value.issueDate, expiryDate };
}

export function certificateContentType(bytes: Uint8Array): string | null {
  const starts = (...signature: number[]) => signature.every((value, index) => bytes[index] === value);
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return 'application/pdf';
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}
