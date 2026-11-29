import type { SiteAbout } from '@/lib/sapaa/siteAbout';

// Contract for the UI-agnostic API (/api/v1). Any frontend can render from these shapes.

export type InspectionStatus = 'recent' | 'due' | 'overdue' | 'never';

/** recent: inspected in the last year; due: 1-2 years; overdue: over 2 years; never: no report. */
export function statusForDays(days: number | null): InspectionStatus {
  if (days === null) return 'never';
  if (days <= 365) return 'recent';
  if (days <= 730) return 'due';
  return 'overdue';
}

export interface PersonRef {
  id: number;
  name: string;
}

export interface SiteSummary {
  id: number;
  /** namesite, used in URLs (encodeURIComponent). */
  slug: string;
  name: string;
  county: string | null;
  isActive: boolean;
  lastInspection: string | null; // ISO date
  daysSince: number | null;
  status: InspectionStatus;
  reportCount: number;
  /** Average naturalness, 1 (poor) to 4 (excellent). */
  avgNaturalness: number | null;
  steward: PersonRef | null;
  areaType: string | null; // e.g. Natural Area, Ecological Reserve
  hectares: number | null;
  /** [lng, lat] of the linked boundary, if any. */
  center: [number, number] | null;
}

export interface SiteLink {
  key: string;
  label: string;
  url: string;
}

export interface SiteDetail extends SiteSummary {
  links: SiteLink[];
  aboutArea: SiteAbout | null;
  /** Naturalness score per report, oldest to newest. */
  naturalnessTrend: { date: string; score: number }[];
}

export interface ReportAnswer {
  section: string;
  question: string;
  value: string | null;
  comment: string | null;
  /** True when the report owner hid this answer from other stewards. Only the owner and admins receive hidden answers. */
  hidden?: boolean;
}

export interface Report {
  id: number;
  inspectionNo: string | null;
  date: string | null;
  siteId: number;
  siteSlug: string;
  siteName: string;
  submittedBy: PersonRef | null;
  /** Name typed in the report's steward-name answer; use when submittedBy is null. */
  stewardName: string | null;
  naturalness: { score: number; label: string } | null;
  /** True when the naturalness / steward-name answer above is hidden from other stewards (you may read it). */
  naturalnessHidden?: boolean;
  stewardNameHidden?: boolean;
  isOwn: boolean;
  /** False for a disabled report. Only admins who ask with ?includeInactive=1 receive those. */
  isActive?: boolean;
  /** True on an admin's read when the report's site is inactive (#524). */
  siteInactive?: boolean;
  answers?: ReportAnswer[];
}

export interface Photo {
  id: number;
  kind: 'attachments' | 'homepage_image_uploads';
  canEdit?: boolean;
  url: string;
  caption: string | null;
  identifier: string | null;
  photographer: string | null;
  date: string | null;
  siteId: number | null;
  siteName: string | null;
  /** True when the report owner hid this photo's answer; only that owner and admins receive it. */
  isHidden?: boolean;
}

export interface BoundaryProperties {
  details?: import('@/lib/map/boundaries').BoundaryProperties;
  areaId: number;
  name: string;
  areaType: string | null;
  siteId: number | null;
  siteSlug: string | null;
  status: InspectionStatus | null; // null when no site is linked
  /** Admin-chosen outline colour as #rrggbb; null means the map default. */
  color?: string | null;
}

export interface BoundaryCollection {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    id: number;
    properties: BoundaryProperties;
    geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: unknown };
  }[];
  /** Server-verified: true only for an approved admin. The colour control is drawn from this, never from the session. */
  canEditColors?: boolean;
}

export interface Me {
  userId: string;
  email: string | null;
  role: 'steward' | 'admin';
  approved: boolean;
  person: PersonRef | null;
  /** The person's permanent member number (1.0.7 AT1), for example SAPAA-000123. */
  memberNo: string | null;
  stats: { reports: number; sites: number };
  assignedSiteIds: number[];
}

export type QuestionType = 'option' | 'selectall' | 'text' | 'date' | 'image' | 'agreement' | 'site_select';

export interface FormQuestion {
  id: number;
  key: string;
  title: string;
  subtext: string | null;
  type: QuestionType;
  required: boolean;
  autofill: string | null;
  options: { id: number; text: string }[];
}

export interface FormSection {
  id: number;
  title: string;
  description: string | null;
  questions: FormQuestion[];
}

export interface NewReportInput {
  siteSlug: string;
  /** question id -> answer. selectall answers are arrays. */
  answers: Record<number, string | string[]>;
  /** question id -> free text for "Other" (stored as obs_comm, like the legacy <id>_comm keys). */
  comments?: Record<number, string>;
  /** Question ids whose answer is hidden from other stewards (US 1.0.3). */
  hidden?: number[];
}

export interface AdminInbox {
  pendingUsers: { id: string; email: string | null; createdAt: string }[];
  recentReports: Report[];
  overdueSites: SiteSummary[];
}

// ---- Reports and profile history (sprint 3) ----

/** PUT /reports/:id: the owner or an admin replaces every answer, as the old edit-report page does. */
export type ReportUpdateInput = Omit<NewReportInput, 'siteSlug'>;

/** GET /reports/:id/answers: a report's stored answers in the shape of NewReportInput, for the edit form. */
export interface ReportAnswersForEdit {
  /** question id -> answer. A pick-one answer of "Other" arrives as ["Other"]. */
  answers: Record<number, string | string[]>;
  /** question id -> the text typed with "Other". */
  comments: Record<number, string>;
  /** Question ids hidden from other stewards (image questions included). */
  hidden: number[];
}

export interface InspectionHistoryItem {
  id: number;
  siteId: number;
  siteSlug: string;
  siteName: string;
  /** Hidden from the app by an admin. The report is listed but not opened. */
  siteArchived: boolean;
  /** Deactivated by an admin. The report is listed but not opened. */
  siteInactive: boolean;
  date: string | null;
  /** False when the site is archived or deactivated. */
  canOpen: boolean;
}

/** GET /me/history: one page (10) of a steward's active reports, newest first. */
export interface InspectionHistory {
  items: InspectionHistoryItem[];
  page: number;
  pageSize: number;
  total: number;
}

// ---- Map: GPX tracks and boundary colours (US 2.0.9, US 2.0.1)

/** One LineString per uploaded GPX file, as the map draws them. */
export interface TrackCollection {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    properties: { trackId: number; fileName: string };
    geometry: { type: 'LineString'; coordinates: number[][] };
  }[];
}

/** A saved track of one site. canDelete: the uploader or an admin, as the table's delete policy says. */
export interface SiteVisit {
  id: number;
  inspectionNo: string | null;
  inspectionDate: string | null;
  createdAt: string;
}

export interface SiteTrack {
  id: number;
  fileName: string;
  pointCount: number;
  createdAt: string;
  /** The visit this track records (#334). Null for a track saved before the link existed. */
  visit: SiteVisit | null;
  /** The uploader as "Display Name · SAPAA-000123" (1.0.7). Null when the login has no person. */
  uploadedBy: string | null;
  canDelete: boolean;
}

/** Step 1 of an upload: the browser PUTs the file to signedUrl, then saves the track with `path`. */
export interface TrackUpload {
  path: string;
  signedUrl: string;
}

/** Colour change: one area, or every area of one type. */
export type BoundaryColorInput =
  | { scope: 'site'; areaId: number; color: string }
  | { scope: 'type'; areaType: string; color: string };

// ---- v4.0 proof of concept: organizations, assets, site conditions, work orders ----

export interface Organization {
  id: number;
  name: string;
}

export interface OrganizationDetail extends Organization {
  createdAt: string;
  sites: { id: number; name: string; archived: boolean }[];
  canManage: boolean;
}

export interface CertificationType {
  id: number;
  organizationId: number;
  name: string;
  description: string;
  issuer: string;
  /** A certificate of this type must have an expiry date. */
  expiryRequired: boolean;
}

export interface OrganizationCertificationTypes extends Organization {
  types: CertificationType[];
}

export interface CertificateEntry {
  id: number;
  typeId: number;
  typeName: string;
  organizationName: string;
  organizationId: number;
  expiryRequired: boolean;
  issuer: string;
  issueDate: string;
  expiryDate: string | null;
  status: 'pending' | 'approved' | 'rejected';
  originalFileName: string;
  createdAt: string;
  canReview: boolean;
  reviewedBy: string | null;
  reviewerName: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
}

export interface CertificateReviewEntry extends CertificateEntry {
  memberName: string;
}

export interface CertificateReviewInput {
  status: 'approved' | 'rejected';
  notes: string;
}

export type CertificateReviewResult = Omit<CertificateEntry, 'typeName' | 'organizationName' | 'organizationId' | 'expiryRequired'>;

export interface NewCertificateInput {
  typeId: number;
  issuer: string;
  issueDate: string;
  expiryDate: string | null;
  path: string;
  originalFileName: string;
}

export interface NewCertificationTypeInput {
  organizationId: number;
  name: string;
  description: string;
  issuer: string;
  /** Omit to keep the database default (true). */
  expiryRequired?: boolean;
}

export interface EditCertificationTypeInput {
  organizationId: number;
  description: string;
  issuer: string;
  /** Omit to keep the saved value. */
  expiryRequired?: boolean;
}

/** US 8.0.2: a site added by hand for an organization. hasBoundary: a polygon was uploaded (US 8.0.3). */
export interface OrgSite {
  id: number;
  slug: string;
  name: string;
  organizationId: number;
  hasBoundary: boolean;
}

export interface NewOrgSiteInput {
  name: string;
  organizationId: number;
}

/** US 8.0.3: the polygon the browser parsed from a GeoJSON or KML file and showed as a preview. */
export interface BoundaryInput {
  fileName: string;
  geometry: { type: 'MultiPolygon'; coordinates: number[][][][] };
}

export type AssetKind = 'gate' | 'sign' | 'shelter' | 'outhouse' | 'trail' | 'building' | 'other';
export type AssetOwnership = 'owned' | 'on_loan' | 'on_site_not_owned';
export type LockStatus = 'locked' | 'unlocked' | 'missing';

/** US 8.0.6: a fixed asset. A sign on a gate has the gate as parentId, so the gate lists its signs. */
export interface SiteAsset {
  id: number;
  parentId: number | null;
  kind: AssetKind;
  name: string;
  ownership: AssetOwnership;
  lockStatus: LockStatus | null;
  latitude: number | null;
  longitude: number | null;
  notes: string;
  createdAt: string;
}

export interface NewAssetInput {
  kind: AssetKind;
  name?: string;
  parentId?: number | null;
  ownership?: AssetOwnership;
  lockStatus?: LockStatus | null;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string;
}

export type UpdateAssetInput = Partial<NewAssetInput>;

export type ConditionCategory =
  | 'fallen_tree'
  | 'missing_sign'
  | 'damaged_asset'
  | 'flooding'
  | 'trail_erosion'
  | 'litter'
  | 'suspicious_activity'
  | 'other';
export type ConditionSeverity = 'low' | 'medium' | 'high';
/** In this order. A condition never moves back (see lib/poc/conditionStatus.ts). */
export type ConditionStatus = 'reported' | 'reviewed' | 'in_work_order' | 'resolved';

/** US 10.0.2: a problem with a pin. photoUrl: a short-lived signed URL, or null when there is no photo. */
export interface SiteCondition {
  id: number;
  siteId: number;
  siteSlug: string;
  siteName: string;
  assetId: number | null;
  category: ConditionCategory;
  description: string;
  severity: ConditionSeverity | null;
  status: ConditionStatus;
  latitude: number;
  longitude: number;
  photoUrl: string | null;
  /** The after photo from the report that closed the linked work order (US 11.0.4). */
  resolvedPhotoUrl: string | null;
  reporterName: string;
  /** The reporting login as "Display Name · SAPAA-000123" (1.0.7). Set by the site list only. */
  reportedBy?: string | null;
  observedAt: string;
  inspectionOrderId: number | null;
  workOrderId: number | null;
}

export interface NewConditionInput {
  category: ConditionCategory;
  description?: string;
  severity?: ConditionSeverity | null;
  latitude: number;
  longitude: number;
  assetId?: number | null;
  /** From conditionPhotoUpload, after the browser put the photo in the bucket. */
  photoPath?: string | null;
  inspectionOrderId?: number | null;
  reporterName?: string;
  reporterPhone?: string;
}

/** Step 1 of a condition photo upload: the browser PUTs the photo to signedUrl, then sends `path`. */
export interface PhotoUpload {
  path: string;
  signedUrl: string;
}

export interface ConditionFilter {
  site?: string;
  severity?: ConditionSeverity;
  status?: ConditionStatus;
}

/** US 10.0.3: what an admin may change on review. */
export interface ConditionReviewInput {
  severity?: ConditionSeverity | null;
  status?: Exclude<ConditionStatus, 'in_work_order'>;
}

export type WorkOrderKind = 'repair' | 'standing' | 'education';
export type WorkOrderStatus = 'open' | 'closed' | 'combined';

/** Who sees an open order: every approved user, or only the people assigned to it. */
export type WorkOrderAudience = 'everyone' | 'assigned';

/** The person reports the work done, then an admin confirms it and closes the order. */
export type WorkOrderAssignmentStatus = 'assigned' | 'reported_done' | 'confirmed';

export interface WorkOrderAssignment {
  id: number;
  personId: number;
  memberNo: string;
  displayName: string;
  /** Null when the person picked the order up themselves; the admin id when an admin assigned them. */
  assignedBy: string | null;
  status: WorkOrderAssignmentStatus;
  completedConditionIds: number[];
  reportNote: string | null;
  photoUrl: string | null;
  reportedAt: string | null;
  confirmedAt: string | null;
}

/** One condition linked to the order, for the person's report-done checklist. */
export interface WorkOrderTask {
  id: number;
  category: ConditionCategory;
  description: string;
}

/** US 10.0.1: one condition logged during an inspection visit on a standing order. */
export interface WorkOrderInspectionVisit {
  id: number;
  observedAt: string;
  category: ConditionCategory;
}

/** US 10.0.4: one job at one site, with the conditions it fixes. */
export interface WorkOrder {
  id: number;
  siteId: number;
  siteSlug: string;
  siteName: string;
  assetId: number | null;
  kind: WorkOrderKind;
  title: string;
  locationNote: string;
  targetDate: string | null;
  estimatedHours: number | null;
  skillsNeeded: string[];
  status: WorkOrderStatus;
  audience: WorkOrderAudience;
  conditionIds: number[];
  /** The people the admin assigned to this order, with their completion reports. */
  assignments: WorkOrderAssignment[];
  /** US 10.0.1: visits logged on a standing inspection order, newest first. Empty for other kinds. */
  inspectionVisits: WorkOrderInspectionVisit[];
  createdAt: string;
}

export interface NewWorkOrderInput {
  siteSlug: string;
  title: string;
  kind?: WorkOrderKind;
  assetId?: number | null;
  locationNote?: string;
  /** YYYY-MM-DD; required for a repair order, and not in the past. */
  targetDate?: string | null;
  estimatedHours?: number | null;
  skillsNeeded?: string[];
  conditionIds?: number[];
}

/** The site, order type and linked tasks do not change after creation. */
export interface UpdateWorkOrderInput {
  title: string;
  locationNote?: string;
  targetDate?: string | null;
  estimatedHours?: number | null;
  skillsNeeded?: string[];
  assetId?: number | null;
}

export type WorkPartyRoleKey = 'leader' | 'first_aider' | 'chainsaw_operator' | 'general_labourer';

export type WorkPartyCertificate = Pick<CertificationType, 'id' | 'name'>;

export interface WorkParty {
  id: number;
  workOrderId: number;
  startsAt: string;
  endsAt: string;
  meetingPoint: string;
  hazardBriefing: string;
  roles: {
    role: WorkPartyRoleKey;
    /** The scheduled spots minus the sign-ups (US 11.0.2). */
    openSpots: number;
    /** True when the caller holds this role. */
    signedUp?: boolean;
    certificates: WorkPartyCertificate[];
  }[];
}

export interface WorkPartySignUp {
  partyId: number;
  role: WorkPartyRoleKey;
  signedUp: true;
}

export interface OrganizationWorkParties {
  schedulableOrderIds: number[];
  parties: WorkParty[];
  hasOrganizationAdminAccess?: boolean;
}

export interface WorkPartyScheduleOptions {
  title: string;
  siteName: string;
  certificates: WorkPartyCertificate[];
}

export interface NewWorkPartyInput {
  startsAtLocal: string;
  endsAtLocal: string;
  meetingPoint: string;
  hazardBriefing: string;
  roles: { role: WorkPartyRoleKey; spots: number; certificateTypeIds: number[] }[];
}

/** Another person on an open order. The volunteer list does not send their report details. */
export interface WorkOrderParticipant {
  personId: number;
  displayName: string;
}

/** US 11.0.3: one clock-in and clock-out by one user on one work order. */
export interface WorkOrderClockEntry {
  id: number;
  workOrderId: number;
  clockedInAt: string;
  clockedOutAt: string | null;
  /** Rounded whole minutes; null while the clock runs. */
  minutes: number | null;
}

/** US 11.0.3: an open work order with the caller's own time on it. */
export interface ClockedWorkOrder {
  id: number;
  siteSlug: string;
  siteName: string;
  kind: WorkOrderKind;
  title: string;
  locationNote: string;
  targetDate: string | null;
  /** The caller's open entry on this order, or null. */
  runningEntry: WorkOrderClockEntry | null;
  /** The caller's completed minutes on this order. */
  totalMinutes: number;
  audience: WorkOrderAudience;
  /** The conditions linked to the order, for the report-done checklist. */
  tasks: WorkOrderTask[];
  /** Everyone who picked up or was assigned to the order. Only their names are sent to a volunteer. */
  assignments: WorkOrderParticipant[];
  /** The caller's own assignment, with their report details, or null. */
  myAssignment: WorkOrderAssignment | null;
}

export interface ReportWorkOrderDoneInput {
  completedConditionIds?: number[];
  note?: string;
  /** From uploadConditionPhoto, after the browser put the photo in the bucket. */
  photoPath?: string | null;
}

interface VolunteerHoursContribution {
  userId: string;
  personName: string;
  workOrderId: number;
  workOrderTitle: string;
  siteName: string | null;
}

export interface VolunteerHoursReport {
  startDate: string;
  endDate: string;
  totalMinutes: number;
  completed: Array<VolunteerHoursContribution & { minutes: number }>;
  running: Array<VolunteerHoursContribution & { clockedInAt: string; elapsedMinutes: number }>;
}

/** US 6.0.2: a personal access token as an Admin sees it. The token itself is never returned again. */
export interface ApiToken {
  id: number;
  name: string;
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

/** US 6.0.2: expiresAt is a calendar date (YYYY-MM-DD); the token expires at the end of that day, Edmonton time. */
export interface NewApiTokenInput {
  name: string;
  expiresAt: string;
}

/** US 6.0.2: the only response that carries the token. */
export interface CreatedApiToken {
  token: string;
  apiToken: ApiToken;
}

/** US 6.0.2: GET /api/v1/data. token is null for a signed-in Admin. */
export interface DataIndex {
  token: { name: string; expiresAt: string } | null;
  datasets: string[];
}

/** US 6.0.2: one JSON page of GET /api/v1/data/{dataset}. nextAfter is null on the last page. */
export interface DataPage {
  dataset: string;
  rows: Record<string, unknown>[];
  nextAfter: number | null;
}
