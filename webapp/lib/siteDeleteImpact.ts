import type { SiteDeleteImpact } from '@/utils/supabase/queries';

export const INCOMPLETE_SITE_DELETE_IMPACT = 'Deletion stopped. Ask an administrator to apply the site delete impact migration.';

export function getSiteDeleteRows(impact: SiteDeleteImpact | null, siteId: number | undefined) {
  if (!impact || impact.siteId !== siteId) return null;

  const kept: [string, number][] = [
    ['Inspection reports', impact.inspectionCount],
    ['Answers', impact.answerCount],
    ['Report attachments and homepage images', impact.attachmentCount + impact.homepageImageCount],
  ];
  const deleted: [string, number][] = [
    ['Steward assignments', impact.siteStewardCount],
    ['GPX tracks', impact.gpxTrackCount],
    ['Page fields', impact.sitePageFieldCount],
    ['Site assets', impact.siteAssetCount],
    ['Work orders', impact.workOrderCount],
    ['Reported conditions', impact.siteConditionCount],
    ['Work order time entries', impact.workOrderTimeEntryCount],
  ];
  const counts = [...kept, ...deleted].map(([, count]) => count);
  counts.push(impact.attachmentCount, impact.homepageImageCount);
  if (counts.some((count) => !Number.isSafeInteger(count) || count < 0)) return null;

  return { kept, deleted };
}
