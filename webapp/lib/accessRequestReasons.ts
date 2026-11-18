export const ACCESS_REASONS = [
  'Current SAPAA Member',
  'Invited Guest by the SAPAA Board',
  'Former Government Steward who has Reclaimed past Inspections',
  'Ministry Official',
  'Other',
] as const;

export function isAccessReason(value: string): value is typeof ACCESS_REASONS[number] {
  return ACCESS_REASONS.some((reason) => reason === value);
}

export type SavedSignupRequest = {
  fullName: string;
  reason: string;
  otherDetails: string;
  termsVersion: number;
};

export function readSavedSignupRequest(metadata: unknown): SavedSignupRequest | null {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return null;
  const saved = (metadata as Record<string, unknown>).access_request;
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  const value = saved as Record<string, unknown>;
  const text = (key: string) => (typeof value[key] === 'string' ? (value[key] as string) : '');
  const termsVersion = value.termsVersion;
  if (typeof termsVersion !== 'number' || !Number.isSafeInteger(termsVersion) || termsVersion < 1) return null;
  return {
    fullName: text('fullName'),
    reason: text('reason'),
    otherDetails: text('otherDetails'),
    termsVersion,
  };
}

export type AccessRequestInput = SavedSignupRequest & {
  acceptedTermOne: boolean;
  acceptedTermTwo: boolean;
};

function textField(value: unknown, label: string, maximum: number, required: boolean): string {
  if (value !== undefined && value !== null && typeof value !== 'string') {
    throw new Error(`${label} must be text.`);
  }
  const result = typeof value === 'string' ? value.trim() : '';
  if (required && !result) throw new Error(`${label} is required.`);
  if (result.length > maximum) throw new Error(`${label} must be ${maximum} characters or fewer.`);
  return result;
}

export function validateAccessRequest(value: unknown): SavedSignupRequest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid access request.');
  }
  const input = value as Record<string, unknown>;
  const fullName = textField(input.fullName, 'Full name', 200, true);
  const reason = textField(input.reason, 'Reason for access', 2000, true);
  const otherDetails = textField(input.otherDetails, 'Other details', 2000, false);
  if (!isAccessReason(reason)) throw new Error('Choose a valid reason for access.');
  if (reason === 'Other' && !otherDetails) throw new Error('Enter other details for your reason for access.');
  if (input.acceptedTermOne !== true || input.acceptedTermTwo !== true) {
    throw new Error('Accept both terms to continue.');
  }
  const termsVersion = input.termsVersion;
  if (typeof termsVersion !== 'number' || !Number.isSafeInteger(termsVersion) || termsVersion < 1) {
    throw new Error('Reload and accept the current terms.');
  }
  return { fullName, reason, otherDetails, termsVersion };
}
