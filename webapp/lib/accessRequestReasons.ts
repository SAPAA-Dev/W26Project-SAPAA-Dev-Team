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
