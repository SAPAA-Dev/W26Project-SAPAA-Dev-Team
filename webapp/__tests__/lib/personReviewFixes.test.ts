/**
 * @jest-environment node
 */
// US 1.0.7, review fixes of PR #443 in lib/personRequired.ts and lib/personServer.ts (pure parts).
import { missingRequired } from '@/lib/personRequired';
import { membershipOf, requiredOf, validDate, type PersonRow } from '@/lib/personServer';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));

const profile = {
  personType: 'individual' as const, firstName: 'Ann', lastName: 'Lee', emails: [{ email: 'a@x.test' }],
  address: { street: '1 Main', city: 'Edmonton' },
};

describe('(1.0.7 R-F13) the expiry is required by the level renewal mode, not the shown state', () => {
  it('asks a Pending lifetime member for nothing when every other detail is there', () => {
    const pending = { type: 'lifetime', nextPayDue: null, waived: false, state: 'pending' as const, renewalMode: 'never' as const };
    expect(missingRequired(profile, pending, true)).toEqual([]);
  });

  it('still asks a Pending member of a renewing level for the expiry', () => {
    const pending = { type: 'paid_annual', nextPayDue: null, waived: false, state: 'pending' as const, renewalMode: 'calendar_year' as const };
    expect(missingRequired(profile, pending, true)).toEqual(['Membership expiry']);
  });

  it('requiredOf passes the level renewal mode: a Pending lifetime row is complete', () => {
    const year = new Date().getFullYear();
    const row = {
      person_type: 'individual', first_name: 'Ann', last_name: 'Lee', address_street: '1 Main', address_city: 'Edmonton',
      person_emails: [{ id: 1, email: 'a@x.test', label: null, is_primary: true }],
      person_terms_acceptances: [{ year }, { year: year - 1 }, { year: year + 1 }],
      membership_type: 'lifetime', next_pay_due: null, next_pay_waived: false, membership_approved_at: null,
      member_since: null, level_changed_at: null,
      membership_levels: { name: 'Lifetime', colour: 'green', renewal_months: null, renewal_mode: 'never', grace_days: 30, requires_approval: true },
    } as unknown as PersonRow;
    const membership = membershipOf(row);
    expect(membership.state).toBe('pending');
    expect(requiredOf(row, membership)).toEqual([]);
  });
});

describe('(1.0.7 R-F15) validDate', () => {
  it('is false for an impossible date, without throwing', () => {
    expect(() => validDate('2026-13-01')).not.toThrow();
    expect(validDate('2026-13-01')).toBe(false);
    expect(validDate('2026-02-30')).toBe(false);
    expect(validDate('2026-00-10')).toBe(false);
    expect(validDate('2026-1-01')).toBe(false);
  });

  it('is true for a real date, including Feb 29 of a leap year', () => {
    expect(validDate('2026-12-31')).toBe(true);
    expect(validDate('2028-02-29')).toBe(true);
  });
});
