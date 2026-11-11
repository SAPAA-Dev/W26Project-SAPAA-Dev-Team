export type AccessTerms = [string, string];

export const ACCESS_TERM_MAX_LENGTH = 20_000;

export function accessTermError(term: string, ordinal: 'first' | 'second'): string | null {
  if (!term.trim()) return `Enter the ${ordinal} access term.`;
  if (term.trim().length > ACCESS_TERM_MAX_LENGTH) {
    return `The ${ordinal} access term must be ${ACCESS_TERM_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export interface AccessTermsVersion {
  version: number;
  terms: AccessTerms;
  updatedBy: string | null;
  updatedAt: string;
}

export type SaveAccessTermsResult =
  | { success: true; version: number }
  | { success: false; error: string; reloadRequired?: boolean };
