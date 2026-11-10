import type { ConditionStatus } from '@/lib/api/v1/types';

/** US 10.0.3: the order a condition moves through. It may skip a step but never go back. */
export const CONDITION_STATUSES: readonly ConditionStatus[] = ['reported', 'reviewed', 'in_work_order', 'resolved'];

export function isConditionStatus(value: unknown): value is ConditionStatus {
  return typeof value === 'string' && (CONDITION_STATUSES as readonly string[]).includes(value);
}

export function canMoveCondition(from: ConditionStatus, to: ConditionStatus): boolean {
  return CONDITION_STATUSES.indexOf(to) >= CONDITION_STATUSES.indexOf(from);
}
