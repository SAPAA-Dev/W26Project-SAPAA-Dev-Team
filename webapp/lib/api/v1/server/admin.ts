import type { AdminInbox } from '../types';
import { HttpError, type Caller } from './auth';
import { db } from './db';
import { listReports } from './reports';
import { listSites } from './sites';

export async function getAdminInbox(caller: Caller, pendingOnly = false): Promise<AdminInbox | Pick<AdminInbox, 'pendingUsers'>> {
  if (!caller.isAdmin) throw new HttpError(403, 'Only admins can view the inbox.');

  const [users, details] = await Promise.all([
    // ponytail: one page of 1000 auth users; page through listUsers if the project grows past that.
    db().auth.admin.listUsers({ perPage: 1000 }),
    pendingOnly ? null : Promise.all([listReports(caller), listSites()]),
  ]);
  if (users.error) throw new Error(users.error.message);

  const pendingUsers = users.data.users
    .filter((u) => u.app_metadata?.authenticated !== true && u.app_metadata?.access_rejected !== true)
    .map((u) => ({ id: u.id, email: u.email ?? null, createdAt: u.created_at }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!details) return { pendingUsers };

  const [reports, sites] = details;
  return {
    pendingUsers,
    recentReports: reports.slice(0, 10),
    overdueSites: sites
      .filter((s) => s.status === 'overdue')
      .sort((a, b) => (b.daysSince ?? 0) - (a.daysSince ?? 0)),
  };
}
