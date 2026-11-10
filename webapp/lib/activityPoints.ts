export const RECENT_ACTIVITY_POINT_LIMIT = 5;
const DIRECT_PHOTO_POINTS = 2;
const EDMONTON_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Edmonton', year: 'numeric', month: '2-digit', day: '2-digit',
});

type AwardSite = { id: number; namesite: string; is_active?: boolean | null; archived_at?: string | null };

export type ActivityPointAction = 'sir' | 'photo';

export type ActivityPointAward = {
  key: string;
  action: ActivityPointAction;
  siteId: number;
  siteName: string;
  points: number;
  date: string | null;
  inspectionId?: number;
  inspectionNo?: string | null;
};

export type ActivityPointReport = {
  id: number;
  inspection_date: string | null;
  created_at: string | null;
  inspection_no: string | null;
  sites_pa: (AwardSite & { sir_points?: number }) | null;
};

export type ActivityPointPhoto = {
  id: number;
  created_at: string | null;
  date: string | null;
  sites_pa: AwardSite | null;
};

export type ActivityPoints = {
  total: number;
  recent: ActivityPointAward[];
};

function awardDate(value: string | null) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = EDMONTON_DATE.formatToParts(date);
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
}

// The caller loads only active, unarchived reports. New submissions become active after saving.
export function buildActivityPoints(
  reports: ActivityPointReport[],
  photos: ActivityPointPhoto[],
): ActivityPoints {
  const awards: Array<{ award: ActivityPointAward; sortDate: string; sourceId: number }> = [];

  for (const report of reports) {
    const site = report.sites_pa;
    const points = site?.sir_points ?? 0;
    if (!site || site.is_active === false || site.archived_at != null || points <= 0) continue;
    const reportedAt = report.created_at ?? report.inspection_date;
    awards.push({
      award: {
        key: `sir-${report.id}`,
        action: 'sir',
        siteId: site.id,
        siteName: site.namesite,
        points,
        date: awardDate(reportedAt),
        inspectionId: report.id,
        inspectionNo: report.inspection_no,
      },
      sortDate: reportedAt ?? '',
      sourceId: report.id,
    });
  }

  for (const photo of photos) {
    const site = photo.sites_pa;
    if (!site || site.is_active === false || site.archived_at != null) continue;
    const uploadedAt = photo.created_at ?? photo.date;
    awards.push({
      award: {
        key: `photo-${photo.id}`,
        action: 'photo',
        siteId: site.id,
        siteName: site.namesite,
        points: DIRECT_PHOTO_POINTS,
        date: awardDate(uploadedAt),
      },
      sortDate: uploadedAt ?? '',
      sourceId: photo.id,
    });
  }

  awards.sort((left, right) =>
    right.sortDate.localeCompare(left.sortDate) ||
    right.sourceId - left.sourceId ||
    left.award.action.localeCompare(right.award.action),
  );

  return {
    total: awards.reduce((sum, { award }) => sum + award.points, 0),
    recent: awards.slice(0, RECENT_ACTIVITY_POINT_LIMIT).map(({ award }) => award),
  };
}
