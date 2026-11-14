// Typed browser client for /api/v1. UI code calls these, never Supabase or server actions.
import { invalidate } from '@/app/v2/_lib/useApi';
import type { ReportPage } from '@/lib/reportList';
import { freshReads, readCache } from './readCache';

export { freshReads } from './readCache';

import type {
  AdminInbox,
  ApiToken,
  CreatedApiToken,
  NewApiTokenInput,
  BoundaryCollection,
  BoundaryColorInput,
  FormSection,
  InspectionHistory,
  Me,
  NewReportInput,
  Photo,
  Report,
  ReportAnswersForEdit,
  ReportUpdateInput,
  SiteDetail,
  SiteSummary,
  SiteTrack,
  TrackCollection,
  TrackUpload,
  BoundaryInput,
  ClockedWorkOrder,
  ConditionFilter,
  ConditionReviewInput,
  CertificationType,
  EditCertificationTypeInput,
  NewAssetInput,
  NewConditionInput,
  NewCertificationTypeInput,
  NewOrgSiteInput,
  NewWorkOrderInput,
  NewWorkPartyInput,
  Organization,
  OrganizationCertificationTypes,
  OrganizationWorkParties,
  OrgSite,
  PhotoUpload,
  SiteAsset,
  SiteCondition,
  WorkOrder,
  WorkOrderClockEntry,
  WorkParty,
  WorkPartyScheduleOptions,
  VolunteerHoursReport,
} from './types';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...(!init?.method && { cache: readCache() }),
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  // Middleware redirects signed-out calls to /login (HTML 200); treat that as 401.
  if (res.redirected || !res.headers.get('content-type')?.includes('application/json')) {
    throw new ApiError(401, 'Your session expired. Sign in again.');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? `Request failed (${res.status})`);
  return body as T;
}

const slug = (s: string) => encodeURIComponent(s);

/**
 * The server honours this for admins only: one site page then shows them an inactive site and its
 * disabled reports (Report.isActive false). Stewards get exactly the default response.
 */
const ALL = '?includeInactive=1';

export const api = {
  me: () => call<Me>('/me'),
  sites: (opts?: { includeInactive?: boolean }) => call<SiteSummary[]>(`/sites${opts?.includeInactive ? ALL : ''}`),
  site: (s: string) => call<SiteDetail>(`/sites/${slug(s)}${ALL}`),
  siteReportPage: (s: string, params: string) => call<ReportPage<Report>>(
    `/sites/${slug(s)}/reports?paged=1&includeInactive=1&${params}`,
  ),
  siteReports: (s: string) => call<Report[]>(`/sites/${slug(s)}/reports${ALL}`),
  sitePhotos: (s: string) => call<Photo[]>(`/sites/${slug(s)}/photos${ALL}`),
  boundaries: () => call<BoundaryCollection>('/map/boundaries'),
  form: () => call<FormSection[]>('/form'),
  reportPage: (params: string) => call<ReportPage<Report>>(`/reports?paged=1&${params}`),
  reports: () => call<Report[]>('/reports'),
  report: (id: number, includeInactive = false) => call<Report>(`/reports/${id}${includeInactive ? '?includeInactive=1' : ''}`),
  submitReport: async (input: NewReportInput) => {
    freshReads();
    const report = await call<{ id: number; inspectionNo: string }>('/reports', { method: 'POST', body: JSON.stringify(input) });
    invalidate('profile:me');
    return report;
  },
  photos: () => call<Photo[]>('/photos'),
  adminInbox: () => call<AdminInbox>('/admin/inbox'),

  // ---- US 6.0.2: personal access tokens (Admins) ----
  apiTokens: () => call<ApiToken[]>('/admin/tokens', { cache: 'no-store' }),
  createApiToken: (input: NewApiTokenInput) =>
    call<CreatedApiToken>('/admin/tokens', { method: 'POST', body: JSON.stringify(input) }),
  revokeApiToken: (id: number) => call<{ id: number }>(`/admin/tokens/${id}`, { method: 'DELETE' }),

  // ---- Reports and profile history (sprint 3) ----
  reportAnswers: (id: number) => call<ReportAnswersForEdit>(`/reports/${id}/answers`),
  updateReport: (id: number, input: ReportUpdateInput) => {
    freshReads();
    return call<{ id: number }>(`/reports/${id}`, { method: 'PUT', body: JSON.stringify(input) });
  },
  /** Another steward's history with person (people.id); your own without. */
  inspectionHistory: (opts: { person?: number | string | null; page?: number } = {}) => {
    const q = new URLSearchParams();
    if (opts.person) q.set('person', String(opts.person));
    if (opts.page && opts.page > 1) q.set('page', String(opts.page));
    return call<InspectionHistory>(`/me/history${q.size ? `?${q}` : ''}`);
  },

  // ---- Map: GPX tracks and boundary colours ----
  tracks: () => call<TrackCollection>('/map/tracks'),
  siteTracks: (s: string) => call<SiteTrack[]>(`/sites/${slug(s)}/tracks`),
  /** Three steps: a signed URL, the file straight to the bucket (up to 50 MB), then the server checks and saves it. */
  uploadTrack: async (s: string, file: File) => {
    freshReads();
    const { path, signedUrl } = await call<TrackUpload>(`/sites/${slug(s)}/tracks/upload-url`, { method: 'POST' });
    // The same multipart body supabase-js sends for a signed upload.
    const body = new FormData();
    body.append('cacheControl', '3600');
    body.append('', new Blob([file], { type: 'application/gpx+xml' }), 'track.gpx');
    // The token in the URL is the credential; the public key only addresses the project, as in supabase-js.
    const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const put = await fetch(signedUrl, { method: 'PUT', body, headers: { 'x-upsert': 'false', ...(apikey && { apikey }) } });
    if (!put.ok) throw new ApiError(put.status, 'The upload failed. Try again.');
    return call<{ id: number; pointCount: number }>(`/sites/${slug(s)}/tracks`, {
      method: 'POST',
      body: JSON.stringify({ path, fileName: file.name }),
    });
  },
  deleteTrack: (s: string, id: number) => {
    freshReads();
    return call<{ ok: true }>(`/sites/${slug(s)}/tracks/${id}`, { method: 'DELETE' });
  },
  setBoundaryColor: (input: BoundaryColorInput) => {
    freshReads();
    return call<{ ok: true }>('/map/boundaries/color', { method: 'PUT', body: JSON.stringify(input) });
  },

  // ---- v4.0 proof of concept ----
  certificationTypes: () => call<OrganizationCertificationTypes[]>('/org/certification-types', { cache: 'no-store' }),
  createCertificationType: (input: NewCertificationTypeInput) => {
    freshReads();
    return call<CertificationType>('/org/certification-types', { method: 'POST', body: JSON.stringify(input) });
  },
  editCertificationType: (id: number, input: EditCertificationTypeInput) => {
    freshReads();
    return call<CertificationType>(`/org/certification-types/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
  },
  organizations: () => call<Organization[]>('/org/organizations'),
  orgSites: (organizationId?: number) =>
    call<OrgSite[]>(`/org/sites${organizationId ? `?organization=${organizationId}` : ''}`),
  createOrgSite: (input: NewOrgSiteInput) => {
    freshReads();
    return call<OrgSite>('/org/sites', { method: 'POST', body: JSON.stringify(input) });
  },
  saveBoundary: (s: string, input: BoundaryInput) => {
    freshReads();
    return call<{ protectedAreaId: number }>(`/sites/${slug(s)}/boundary`, { method: 'PUT', body: JSON.stringify(input) });
  },
  siteAssets: (s: string) => call<SiteAsset[]>(`/sites/${slug(s)}/assets`),
  createAsset: (s: string, input: NewAssetInput) => {
    freshReads();
    return call<SiteAsset>(`/sites/${slug(s)}/assets`, { method: 'POST', body: JSON.stringify(input) });
  },
  siteConditions: (s: string) => call<SiteCondition[]>(`/sites/${slug(s)}/conditions`),
  /** Two steps: put the photo in the bucket through a signed URL, then send its path with the report. */
  uploadConditionPhoto: async (s: string, file: File): Promise<string> => {
    const { path, signedUrl } = await call<PhotoUpload>(`/sites/${slug(s)}/conditions/photo-url`, {
      method: 'POST',
      body: JSON.stringify({ contentType: file.type }),
    });
    const body = new FormData();
    body.append('cacheControl', '3600');
    body.append('', file, file.name);
    const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const put = await fetch(signedUrl, { method: 'PUT', body, headers: { 'x-upsert': 'false', ...(apikey && { apikey }) } });
    if (!put.ok) throw new ApiError(put.status, 'The photo did not save. Try again.');
    return path;
  },
  reportCondition: (s: string, input: NewConditionInput) => {
    freshReads();
    return call<SiteCondition>(`/sites/${slug(s)}/conditions`, { method: 'POST', body: JSON.stringify(input) });
  },
  conditions: (filter: ConditionFilter = {}) => {
    const q = new URLSearchParams(Object.entries(filter).filter(([, v]) => v) as [string, string][]);
    return call<SiteCondition[]>(`/org/conditions${q.size ? `?${q}` : ''}`);
  },
  reviewCondition: (id: number, input: ConditionReviewInput) => {
    freshReads();
    return call<SiteCondition>(`/org/conditions/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
  },
  workOrders: (site?: string) => call<WorkOrder[]>(`/org/work-orders${site ? `?site=${slug(site)}` : ''}`),
  createWorkOrder: (input: NewWorkOrderInput) => {
    freshReads();
    return call<WorkOrder>('/org/work-orders', { method: 'POST', body: JSON.stringify(input) });
  },
  organizationWorkParties: () => call<OrganizationWorkParties>('/org/work-parties', { cache: 'no-store' }),
  volunteerWorkParties: () => call<WorkParty[]>('/work-parties', { cache: 'no-store' }),
  workPartyScheduleOptions: (id: number) =>
    call<WorkPartyScheduleOptions>(`/org/work-orders/${id}/work-parties`, { cache: 'no-store' }),
  scheduleWorkParty: (id: number, input: NewWorkPartyInput) =>
    call<{ id: number }>(`/org/work-orders/${id}/work-parties`, { method: 'POST', body: JSON.stringify(input) }),

  // ---- US 11.0.3: clock in and out on an open work order ----
  openWorkOrders: () => call<ClockedWorkOrder[]>('/work-orders', { cache: 'no-store' }),
  clockIn: (id: number) => {
    freshReads();
    return call<WorkOrderClockEntry>(`/work-orders/${id}/clock-in`, { method: 'POST' });
  },
  clockOut: (id: number) => {
    freshReads();
    return call<WorkOrderClockEntry>(`/work-orders/${id}/clock-out`, { method: 'POST' });
  },
  volunteerHours: (start: string, end: string) =>
    call<VolunteerHoursReport>(`/org/volunteer-hours?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`),
};
