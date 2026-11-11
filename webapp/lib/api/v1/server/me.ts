import type { Me } from '../types';
import type { Caller } from './auth';
import { db, fetchAll } from './db';

interface LinkedPerson {
  id: number;
  display_name: string;
  member_no: string;
  site_stewards: { site_id: number }[];
  person_logins: { auth_user_id: string }[];
  person_report_credits: { response_id: number }[];
}

export async function getMe(caller: Caller): Promise<Me> {
  // The person comes through the login link, so every login of a merged person sees the same one (1.0.7 AT8).
  const { data: link, error } = await db()
    .from('person_logins')
    .select('people(id, display_name, member_no, site_stewards(site_id), person_logins(auth_user_id), person_report_credits(response_id))')
    .eq('auth_user_id', caller.userId)
    .order('site_id', { referencedTable: 'people.site_stewards' })
    .maybeSingle();
  if (error) throw new Error(error.message);
  const person = (link?.people ?? null) as unknown as LinkedPerson | null;
  const logins = person ? person.person_logins.map((login) => login.auth_user_id) : [caller.userId];

  // F016: reports credited to the person (person_report_credits) count with the ones they own.
  const creditIds = (person?.person_report_credits ?? []).map((credit) => credit.response_id);
  const reports = await fetchAll<{ site_id: number | null }>((from, to) =>
    db()
      .from('form_responses')
      .select('site_id')
      .in('user_id', logins)
      .eq('is_active', true)
      // A report whose site was deleted has no site; profile history leaves it out (app/api/profile).
      .not('site_id', 'is', null)
      .is('archived_at', null)
      .order('id')
      .range(from, to)
  );
  if (creditIds.length) {
    reports.push(
      ...(await fetchAll<{ site_id: number | null }>((from, to) =>
        db()
          .from('form_responses')
          .select('site_id')
          .in('id', creditIds)
          .eq('is_active', true)
          .not('site_id', 'is', null)
          .is('archived_at', null)
          .order('id')
          .range(from, to)
      ))
    );
  }

  return {
    userId: caller.userId,
    email: caller.email,
    role: caller.isAdmin ? 'admin' : 'steward',
    approved: true, // requireCaller already refused unapproved users
    person: person ? { id: person.id, name: person.display_name } : null,
    memberNo: person?.member_no ?? null,
    stats: {
      reports: reports.length,
      sites: new Set(reports.map((r) => r.site_id).filter((id) => id !== null)).size,
    },
    assignedSiteIds: (person?.site_stewards ?? []).map((row) => row.site_id),
  };
}
