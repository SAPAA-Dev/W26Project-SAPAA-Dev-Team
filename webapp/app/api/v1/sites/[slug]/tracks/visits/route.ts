import { route } from '@/lib/api/v1/server/auth';
import { listSiteVisits } from '@/lib/api/v1/server/tracks';

type Ctx = { params: Promise<{ slug: string }> };

/** The current visits of a site, newest first, for the GPX upload selector (#334). */
export const GET = route<Ctx>(async (caller, _req, { params }) =>
  listSiteVisits(caller, (await params).slug)
);
