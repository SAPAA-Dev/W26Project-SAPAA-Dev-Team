export interface RoleCertificationRequirement {
  id: number;
  name: string;
  expiryRequired: boolean;
}

export interface VolunteerCertificate {
  typeId: number;
  status: 'pending' | 'approved' | 'rejected';
  issueDate: string;
  expiryDate: string | null;
}

export type RoleCertificationResult =
  | { eligible: true; missingCertifications: [] }
  | { eligible: false; missingCertifications: string[]; error?: string };

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function checkRoleCertifications(
  requirements: RoleCertificationRequirement[],
  certificates: VolunteerCertificate[],
  workPartyDate: string
): RoleCertificationResult {
  if (!isCalendarDate(workPartyDate)) return { eligible: false, missingCertifications: [], error: 'The work party date is invalid.' };

  const missingCertifications = requirements
    .filter((requirement) => !certificates.some((certificate) => {
      // US 9.0.4 gives each named level its own type ID; levels are not ranks of one type.
      if (certificate.typeId !== requirement.id || certificate.status !== 'approved') return false;
      if (!isCalendarDate(certificate.issueDate) || certificate.issueDate > workPartyDate) return false;
      if (certificate.expiryDate === null) return !requirement.expiryRequired;
      return isCalendarDate(certificate.expiryDate)
        && certificate.expiryDate >= certificate.issueDate
        && certificate.expiryDate >= workPartyDate;
    }))
    .map((requirement) => requirement.name);
  return missingCertifications.length
    ? { eligible: false, missingCertifications: [...new Set(missingCertifications)] }
    : { eligible: true, missingCertifications: [] };
}
