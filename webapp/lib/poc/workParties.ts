import { edmontonMinuteToIso } from '@/lib/dates';
import type { NewWorkPartyInput, WorkParty, WorkPartyRoleKey } from '@/lib/api/v1/types';

export const workPartyRoleLabels: Record<WorkPartyRoleKey, string> = {
  leader: 'Leader',
  first_aider: 'First Aider',
  chainsaw_operator: 'Chainsaw Operator',
  general_labourer: 'General Labourer',
};

export const workPartyRoles = Object.keys(workPartyRoleLabels) as WorkPartyRoleKey[];
export const meetingPointLimit = 240;
export const hazardBriefingLimit = 1000;
export const workPartySpotLimit = 9999;
const certificateLimit = 50;

export function groupWorkParties(parties: WorkParty[] = []) {
  const byOrder = new Map<number, WorkParty[]>();
  for (const party of parties) {
    const group = byOrder.get(party.workOrderId);
    if (group) group.push(party);
    else byOrder.set(party.workOrderId, [party]);
  }
  return byOrder;
}

export class WorkPartyInputError extends Error {
  constructor(public field: string, message: string) {
    super(message);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function requiredText(value: unknown, field: string, label: string, limit: number): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw new WorkPartyInputError(field, `Enter the ${label}.`);
  if (text.length > limit) throw new WorkPartyInputError(field, `Use at most ${limit} characters for the ${label}.`);
  return text;
}

function localTime(value: unknown, field: string, label: string): string {
  if (!value) throw new WorkPartyInputError(field, `Enter the ${label} date and time.`);
  const instant = edmontonMinuteToIso(value);
  if (!instant) throw new WorkPartyInputError(field, `Enter a valid ${label} time that occurs once in Edmonton.`);
  return instant;
}

function parseRoles(value: unknown): NewWorkPartyInput['roles'] {
  if (!Array.isArray(value) || !value.length || value.length > workPartyRoles.length) {
    throw new WorkPartyInputError('roles', 'Add at least one First Aider spot.');
  }
  const used = new Set<WorkPartyRoleKey>();
  const roles = value.map((entry: unknown) => {
    if (!isRecord(entry) || !workPartyRoles.includes(entry.role as WorkPartyRoleKey)) {
      throw new WorkPartyInputError('roles', 'Choose a valid work party role.');
    }
    const role = entry.role as WorkPartyRoleKey;
    if (used.has(role)) throw new WorkPartyInputError('roles', 'Add each role only once.');
    used.add(role);
    const { spots, certificateTypeIds } = entry;
    if (typeof spots !== 'number' || !Number.isSafeInteger(spots) || spots < 1 || spots > workPartySpotLimit) {
      throw new WorkPartyInputError(`${role}-spots`, `Enter a whole number from 1 to ${workPartySpotLimit}.`);
    }
    if (!Array.isArray(certificateTypeIds) || certificateTypeIds.length > certificateLimit
        || certificateTypeIds.some((id) => !Number.isSafeInteger(id) || id < 1)
        || new Set(certificateTypeIds).size !== certificateTypeIds.length) {
      throw new WorkPartyInputError(`${role}-certificates`, 'Choose up to 50 distinct certificate types.');
    }
    if (role === 'first_aider' && certificateTypeIds.length === 0) {
      throw new WorkPartyInputError('first_aider-certificates', 'Choose a certificate type for the First Aider.');
    }
    return { role, spots, certificateTypeIds: certificateTypeIds as number[] };
  });
  if (!used.has('first_aider')) throw new WorkPartyInputError('roles', 'Add at least one First Aider spot.');
  return roles;
}

export function parseWorkPartyInput(value: unknown) {
  if (!isRecord(value)) throw new WorkPartyInputError('form', 'Enter the work party details.');
  const startsAt = localTime(value.startsAtLocal, 'start', 'start');
  const endsAt = localTime(value.endsAtLocal, 'end', 'end');
  if (Date.parse(endsAt) <= Date.parse(startsAt)) {
    throw new WorkPartyInputError('end', 'The end time must be after the start time.');
  }
  const meetingPoint = requiredText(value.meetingPoint, 'meeting', 'meeting point', meetingPointLimit);
  const hazardBriefing = requiredText(value.hazardBriefing, 'briefing', 'hazard briefing', hazardBriefingLimit);
  return { startsAt, endsAt, meetingPoint, hazardBriefing, roles: parseRoles(value.roles) };
}
