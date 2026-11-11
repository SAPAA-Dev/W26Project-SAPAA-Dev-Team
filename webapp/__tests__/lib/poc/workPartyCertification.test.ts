import { checkRoleCertifications, type VolunteerCertificate } from '@/lib/poc/workPartyCertification';

const chainsawLevelThree = { id: 3, name: 'Chainsaw Level 3', expiryRequired: true };
const approved: VolunteerCertificate = {
  typeId: 3,
  status: 'approved',
  issueDate: '2025-01-01',
  expiryDate: '2026-11-20',
};
const workPartyDate = '2026-11-20';

describe('US 11.0.2 eligibility helper; no role sign-up', () => {
  it('(11.0.2 eligibility helper) accepts an approved certificate that is valid on the work party date', () => {
    expect(checkRoleCertifications([chainsawLevelThree], [approved], workPartyDate)).toEqual({ eligible: true, missingCertifications: [] });
  });

  it('(11.0.2 eligibility helper) refuses a certificate issued after the work party date', () => {
    const certificate = { ...approved, issueDate: '2026-11-21', expiryDate: '2027-01-01' };
    expect(checkRoleCertifications([chainsawLevelThree], [certificate], workPartyDate)).toEqual({ eligible: false, missingCertifications: ['Chainsaw Level 3'] });
  });

  it.each<[string, VolunteerCertificate]>([
    ['a lower level', { ...approved, typeId: 1 }],
    ['an expired certificate', { ...approved, expiryDate: '2026-11-19' }],
    ['a pending certificate', { ...approved, status: 'pending' }],
    ['a rejected certificate', { ...approved, status: 'rejected' }],
    ['a certificate with no required expiry date', { ...approved, expiryDate: null }],
    ['a certificate with an invalid expiry date', { ...approved, expiryDate: '2026-02-30' }],
    ['a certificate with an invalid issue date', { ...approved, issueDate: '2025-02-29' }],
    ['a certificate expiring before issue', { ...approved, issueDate: '2026-11-20', expiryDate: '2026-11-19' }],
  ])('(11.0.2 eligibility helper) names the required certificate for %s', (_label, certificate) => {
    expect(checkRoleCertifications([chainsawLevelThree], [certificate], workPartyDate)).toEqual({ eligible: false, missingCertifications: ['Chainsaw Level 3'] });
  });

  it('(11.0.2 eligibility helper) names missing First Aid and ATV certificates', () => {
    const requirements = [
      { id: 4, name: 'Standard First Aid', expiryRequired: true },
      { id: 5, name: 'ATV Operator', expiryRequired: true },
    ];
    expect(checkRoleCertifications(requirements, [approved], workPartyDate)).toEqual({ eligible: false, missingCertifications: ['Standard First Aid', 'ATV Operator'] });
  });

  it('(11.0.2 eligibility helper) accepts a valid renewal even when an older certificate expired', () => {
    const oldCertificate = { ...approved, expiryDate: '2025-12-31' };
    expect(checkRoleCertifications([chainsawLevelThree], [oldCertificate, approved], workPartyDate)).toEqual({ eligible: true, missingCertifications: [] });
  });

  it('(11.0.2 eligibility helper) accepts no expiry only when the certification type does not require one', () => {
    const requirement = { ...chainsawLevelThree, expiryRequired: false };
    expect(checkRoleCertifications([requirement], [{ ...approved, expiryDate: null }], workPartyDate)).toEqual({ eligible: true, missingCertifications: [] });
    expect(checkRoleCertifications([chainsawLevelThree], [{ ...approved, expiryDate: null }], workPartyDate)).toEqual({ eligible: false, missingCertifications: ['Chainsaw Level 3'] });
  });

  it('(11.0.2 eligibility helper) refuses an invalid work party date', () => {
    expect(checkRoleCertifications([chainsawLevelThree], [approved], '2026-02-29')).toEqual({
      eligible: false, missingCertifications: [], error: 'The work party date is invalid.',
    });
  });

  it('(11.0.2 eligibility helper) checks each role against its own requirements', () => {
    const firstAid = { id: 4, name: 'Standard First Aid', expiryRequired: true };
    const firstAidCertificate = { ...approved, typeId: 4 };
    expect(checkRoleCertifications([chainsawLevelThree], [approved, firstAidCertificate], workPartyDate)).toEqual({ eligible: true, missingCertifications: [] });
    expect(checkRoleCertifications([firstAid], [approved, firstAidCertificate], workPartyDate)).toEqual({ eligible: true, missingCertifications: [] });
    expect(checkRoleCertifications([firstAid], [approved], workPartyDate)).toEqual({ eligible: false, missingCertifications: ['Standard First Aid'] });
  });

  it('(11.0.2 eligibility helper) names a duplicated missing requirement once', () => {
    expect(checkRoleCertifications([chainsawLevelThree, chainsawLevelThree], [], workPartyDate))
      .toEqual({ eligible: false, missingCertifications: ['Chainsaw Level 3'] });
  });

  it('(11.0.2 eligibility helper) accepts a duplicated requirement when the certificate is valid', () => {
    expect(checkRoleCertifications([chainsawLevelThree, chainsawLevelThree], [approved], workPartyDate))
      .toEqual({ eligible: true, missingCertifications: [] });
  });
});
