import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';
import { selectVisibleSites } from './api/v1/server/visibility';

export async function approvedGpxCaller(): Promise<{ id: string; isAdmin: boolean } | null> {
  const { data: { user }, error } = await (await createClient()).auth.getUser();
  const role = user?.app_metadata?.role;
  if (error !== null || user?.app_metadata?.authenticated !== true || (role !== 'steward' && role !== 'admin')) {
    return null;
  }
  return { id: user.id, isAdmin: role === 'admin' };
}

export function findVisibleGpxSite(client: SupabaseClient, siteId: number, isAdmin: boolean) {
  return selectVisibleSites(client, 'id', isAdmin).eq('id', siteId).maybeSingle();
}

export function selectCurrentGpxVisits(client: SupabaseClient, siteId: number, columns: string) {
  return client.from('form_responses')
    .select(columns)
    .eq('site_id', siteId)
    .eq('is_active', true)
    .is('archived_at', null);
}

export interface GpxVisitRow {
  id: number;
  inspection_no: string | null;
  inspection_date: string | null;
  created_at: string;
  archived_at: string | null;
}

export function visibleGpxVisit(visit: GpxVisitRow | null | undefined, isAdmin: boolean) {
  if (!visit || (!isAdmin && visit.archived_at !== null)) return null;
  return {
    id: visit.id,
    inspectionNo: visit.inspection_no,
    inspectionDate: visit.inspection_date,
    createdAt: visit.created_at,
  };
}
