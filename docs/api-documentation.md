# API Documentation

*The Fall 2026 section is the reference for every route handler, server action and database
function of the web app. It describes `main` at `ceb5188`, the Sprint 2 release, merged in
[#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284) on October 13, 2026. It was
checked on October 11 and 12 against the Sprint 2 fix branches that #284 brought into `main`. The
caller checks of `queries.ts` were checked again on `main` at `ceb5188`. The Winter 2026 section is
inherited. The Fall 2025 routes are now in the Fall 2026 section.*

Sprint 3 additions are labelled below and describe the sprint branch, not the Sprint 2 tag.

Sprint 4 update (November 3, 2026). The route table, the middleware table, the
[REST API v1](#1a-rest-api-v1-apiv1) section, the helper table and the access matrix were checked
against `sprint-4` at `7225deef`. That branch has the Sprint 3 release, the V3 production updates
(#344) and the proof of concept (POC) of #356. The go-live fixes of PR #355 are in review and are
not part of this check.

## API Documentation From Fall 2026

### Access rules

#### Admin rule

An action or route that is "admin only" reads the signed-in session on the server. It allows the
call only when `app_metadata.role` is `admin` and `app_metadata.authenticated` is `true`. It never
reads `user_metadata` and never trusts a value that the caller sends. Only the server can write
`app_metadata` (PR #144, closes #71).

#### Approval rule

An account is approved when `app_metadata.authenticated` is `true`. An admin sets it on the
Account Management page (`updateUser`). A new account starts unapproved (see
[Sign-in and approval](#sign-in-sign-up-and-approval)). An unapproved OAuth user first completes
the access request at `/access-request` (US 5.0.6).

#### Middleware

`webapp/middleware.ts` runs before every page, route handler and server action, except static
files and images. It reads the session with `supabase.auth.getUser()`.

| Caller | Path | Result |
|---|---|---|
| Personal access token (US 6.0.2) | `GET /api/v1/*` with `Authorization: Bearer sapaa_pat_...` | Allowed with no cookie check. `route()` checks the token (see [REST API v1](#1a-rest-api-v1-apiv1)). |
| Personal access token (US 6.0.2) | Any other method on `/api/v1/*` with that header | 403 `{"error": "A token can only read data."}`, with no Supabase call. |
| Anyone | `GET /cli/sapaa.mjs` | Allowed. The command-line tool of US 6.0.3 is a public file. |
| Any caller | `GET /api/access-terms` | Allowed. It returns only the active terms and version. |
| No session | Paths other than the public terms read, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/*` or `/error` | Redirect to `/login`. An API call also gets the redirect, not JSON. |
| Signed in, not approved | `GET /sites` | Show account status on the same page. A pending or new account sees "Awaiting Admin Approval". A rejection replaces that message. **Check status** refreshes it. |
| Signed in, not approved | `GET /access-request`, `POST /api/access-request` | Allowed. The OAuth form creates the caller's access request (US 5.0.6). |
| Signed in, not approved | Any other `GET` page | Redirect to `/sites`. |
| Signed in, not approved | `/api/*` other than the public terms read, or any non-`GET` request (this includes a server action `POST`) | 403 `{"error": "Your account is awaiting admin approval."}` |
| Signed in, approved | `GET /sites` | Redirect to `/v2/sites`, the current site list. |
| Signed in, approved | Any other path | Allowed. The route or action makes its own check. |

The middleware does not check a request to `/login`, `/signup`, `/forgot-password`,
`/reset-password`, `/auth/*` or `/error`. So each route and action must still check the caller
itself. The 401 and 403 rows in the tables below are those checks. An action that has "No caller
check" depends on the middleware only.

#### Swagger

`/api-docs` shows `webapp/lib/swagger.ts`, served by `GET /api/openapi`. It lists the 13 route
paths of the table in [API routes](#1-api-routes) from `/api/gallery` to `/api/openapi`. It does
not list `/api/export`, `PATCH /api/site-images` or any `/api/v1` route. This page is the only
reference for them. The `/auth` routes are browser redirects or sign-in steps and are only on this
page.

---

### 1. API routes

Each route handler is in `webapp/app/api/<path>/route.ts`, or `webapp/app/auth/<path>/route.ts`.
"Signed-in client" means the route calls Supabase with the session of the caller, so row level
security applies (see [Access matrix](#4-access-matrix)). "Service-role client" means it bypasses
row level security.

| Method and path | Caller rule | Client | Section |
|---|---|---|---|
| `GET /api/profile` | Approved user | Service role | [Get a profile](#get-apiprofile) |
| `PATCH /api/profile` | Signed-in user, own profile | Signed-in | [Edit your own profile](#patch-apiprofile) |
| `POST /api/access-request` | Signed-in applicant, own request | Service role after the caller check | [Request access](#post-apiaccess-request) |
| `GET /api/site-images` | Approved user. Hidden photos and photos from deactivated reports require the report owner or an approved admin. | Service role after the check | [List report images](#get-apisite-images) |
| `DELETE /api/site-images` | Admin | Signed-in | [Delete an image](#delete-apisite-images) |
| `PATCH /api/site-images` | Approved user: report owner or admin for a report photo, uploader or admin for a homepage photo | Service role after the check | [Photo metadata](#v3-photo-metadata-and-historic-report-corrections) |
| `POST /api/pdf` | Admin, or steward for own report | Signed-in and service role | [Start a PDF export](#post-apipdf) |
| `GET /api/pdf` | Approved steward or admin, own jobs only | Signed-in, service role only for recovery | [Recent PDF jobs](#get-apipdf) |
| `GET /api/pdf/status/{jobId}` | Approved steward or admin who created the job | Signed-in | [PDF job status](#get-apipdfstatusjobid) |
| `GET /api/gallery` | Admin | Signed-in | [Admin report gallery](#get-apigallery) |
| `GET /api/sites/{siteId}/gallery` | Approved user; hidden photos only for owner/admin | Signed-in | [Site report gallery](#get-apisitessiteidgallery) |
| `GET /api/homepage-images` | Admin | Signed-in | [Admin homepage gallery](#get-apihomepage-images) |
| `GET /api/homepage-images/{siteId}` | Signed-in user (RLS) | Signed-in | [Site homepage images](#get-apihomepage-imagessiteid) |
| `POST /api/s3/presign` | Report owner or admin | None | [Presign a report photo](#post-apis3presign) |
| `POST /api/s3/presign-homepage-images` | Approved user | None | [Presign a homepage photo](#post-apis3presign-homepage-images) |
| `GET /api/user-gallery/sir-upload` | Approved user; hidden photos only for owner/admin | Signed-in | [User report gallery](#get-apiuser-gallerysir-upload) |
| `GET /api/user-gallery/homepage-upload` | Signed-in user (RLS) | Signed-in | [User homepage gallery](#get-apiuser-galleryhomepage-upload) |
| `GET /api/openapi` | No check in the handler | None | [OpenAPI document](#get-apiopenapi) |
| `POST /api/export` | Approved admin | Signed-in, then service role | [File export](#file-export-sprint-3) |
| `GET /api/export/status/{jobId}` | Approved admin | Service role after the check | [File export](#file-export-sprint-3) |
| `GET /auth/callback` | None (sign-in step) | Signed-in and service role | [OAuth callback](#get-authcallback) |
| `GET /auth/confirm` | None (sign-in step) | Signed-in | [Email confirmation](#get-authconfirm) |
| `POST /auth/password-reset/request-code` | None (no session needed) | Anon key | [Request a reset code](#post-authpassword-resetrequest-code) |
| `POST /auth/password-reset/verify-code` | None (no session needed) | Signed-in (sets the session) | [Verify a reset code](#post-authpassword-resetverify-code) |
| `/api/v1/*` | Approved user, plus the rule of each route | Service role after the check, or signed-in | [REST API v1](#1a-rest-api-v1-apiv1) |

Every error body is `{"error": "<message>"}`.

#### GET /api/profile

Returns a profile, its contact details, its inspection counts and one page of its inspection
history (#138, #142). It also returns activity points to the profile owner (US 1.0.5).
See [User Model](user-model.md).

**Query parameters:**

- `personId` (optional): the `people.id` of the profile. Without it, the route returns the profile
  of the caller.
- `page` (optional): the page of the history. A page has 10 reports. A value that is not a
  positive number reads page 1. A value above 100,000 reads page 100,000. A page after the last
  report returns 200 with `history: []`, the requested `page` and the real `total`: PostgREST
  refuses that offset with `PGRST103`, so the route counts the reports in a second query. The
  profile page shows the history with Previous and Next buttons.

**Example response:**

```json
{
  "profile": {
    "id": 12,
    "displayName": "Jane Doe",
    "skills": ["Botany"],
    "focusAreas": ["Wetlands"],
    "socials": {
      "email": "jane@example.org", "phone": null, "website": "https://example.org",
      "instagram": null, "facebook": null, "x": null, "linkedin": null
    },
    "role": "Steward"
  },
  "isOwner": true,
  "stats": { "inspectionCount": 14, "distinctSiteCount": 5 },
  "activityPoints": {
    "total": 72,
    "recent": [
      {
        "key": "photo-302",
        "action": "photo",
        "siteId": 44,
        "siteName": "Elk Island Provincial Park",
        "points": 2,
        "date": "2026-10-01"
      }
    ]
  },
  "history": [
    {
      "id": 301,
      "siteId": 44,
      "siteName": "Elk Island Provincial Park",
      "siteArchived": false,
      "siteInactive": false,
      "inspectionDate": "2026-09-30"
    }
  ],
  "pagination": { "page": 1, "pageSize": 10, "total": 14 }
}
```

- `role` is `Admin` or `Steward`, read from `app_metadata` of the linked login. It is for display
  only and never authorizes a request.
- The history and `inspectionCount` include only active reports that are not archived and still
  have a site (`is_active` is true, `archived_at` is null and `site_id` is not null). `distinctSiteCount` comes from
  `get_distinct_inspected_site_count`, with the same filter.
- `siteArchived` is true when the site of the report is archived. `siteInactive` is true when the
  site is deactivated. The profile page darkens the row, labels the state and does not link to the
  report. A report whose site was permanently deleted is not in the history or counts.
- `inspectionDate` is the inspection date, or the creation time when the report has no date.
- `activityPoints` is present only for the owner. `total` sums all eligible contributions.
  `recent` lists up to five, newest first, with the type (`sir` or `photo`), site, points and date.
  The date is the record creation date in Alberta, or the visit or photo date if creation time is absent.
  Reports also have `inspectionId` and `inspectionNo`. An owner with no eligible contributions
  gets a total of 0 and an empty list. See the [point rules](user-model.md#point-rules).
- A person with no linked login gets `role: "Steward"`, zero counts and an empty history.

**Errors:**

| Status | Body | When |
|---|---|---|
| 401 | `Sign in to view profiles.` | No signed-in user. |
| 403 | `Your account is waiting for admin approval.` | The caller is not approved. The route reads with the service role, so it repeats the approval check of the RLS policy on `people` (`20261010000100_require_approval_for_people_reads.sql`). |
| 404 | `Profile not found.` | `personId` is not a whole number, is larger than the largest `bigint`, or no person has that id. Also when the caller has no person record. |
| 500 | `Unable to load this profile.`, `Unable to load inspection history.` or `Unable to load profile activity.` | A database error. |
| 503 | `Profile data is being prepared. Please try again after the profile migration is applied.` | The `people` table does not exist. |

#### PATCH /api/profile

Updates the profile of the caller (#138, #142). The route writes with the signed-in client, so the
row level security and the column grants on `people` and `socials` stop any other write. The route
does not check approval. The `people` update policy allows the owner of the row.

**Request body:**

| Field | Required | Rule |
|---|---|---|
| `displayName` | Yes | 1 to 29 characters after trim. |
| `skills` | Yes | A list of at most 12 text tags. Each tag is 1 to 40 characters after trim. Duplicates are removed. |
| `focusAreas` | Yes | The same rule as `skills`. |
| `socials` | No | An object with `email`, `phone`, `website`, `instagram`, `facebook`, `x`, `linkedin`. Blank fields become `null`. When `socials` is sent, `email` is required and must be a valid address (at most 254 characters). `phone` is at most 30 characters. Links must start with `https://` (at most 300 characters). Without `socials`, the stored contact details do not change. |

**Example response:** `{"profile": {"id": 12, "displayName": "Jane Doe", "skills": ["Botany"],
"focusAreas": ["Wetlands"], "socials": {...}}}`. `socials` is in the response only when the
request sent it.

**Errors:**

| Status | Body | When |
|---|---|---|
| 400 | `Invalid profile update.` | The body is not JSON. |
| 400 | The rule that failed, for example `Display name must be between 1 and 29 characters.`, `Skills must contain no more than 12 entries.`, `Email is required.` or `Website must be a link that starts with https://` | A field breaks a rule above. |
| 401 | `Sign in to edit your profile.` | No signed-in user. |
| 404 | `Profile not found.` | The caller has no person record. |
| 500 | `Unable to save your profile.` | The `people` update failed. Nothing is saved. |
| 500 | `Your name, skills and focus areas were saved, but your contact details were not. Try again.` | The `people` update worked and the `socials` upsert failed. The body also has `profile` with the saved name, skills and focus areas. |
| 503 | `Profile data is being prepared. Please try again after the profile migration is applied.` | The `people` table does not exist. |

#### Access-request status page

`GET /sites` and `GET /access-request` read the signed-in applicant's status. An account
rejection in `app_metadata.access_rejected` takes priority over a request row. Otherwise the
server selects `status` and `created_at` from `access_requests`, with the session user ID
and row level security. The Sites status screen has no form or terms. The access-request form reads
the terms only when there is no saved request or account rejection. If the request table is
missing (`42P01` or `PGRST205`), both pages show **Awaiting Admin Approval** and skip the form.
Other status read errors show a retry message. **Check status** refreshes either page.

**Edit account** and the **Approve** button save the decision through `decide_access_request`
(US 5.0.7). The function writes the request `status` and the account flags
`app_metadata.authenticated` and `app_metadata.access_rejected` in one transaction. An approval or a
rejection records the admin in `decided_by` and the time in `decided_at`. Pending moves the request
back to `pending` and clears `decided_by` and `decided_at`. An account without a submitted request
has no row, so only its flags change.

An account with `app_metadata.authenticated = true` enters the application before any request or
terms query. A signed-out visitor goes to `/login`. If a request row is approved before the account
flag changes, the page shows that access is still being set up. The account flag controls access
to protected pages.

#### POST /api/access-request

Creates the access request of the caller (US 5.0.6). It also answers when the caller already has a
request, so a second submit does not make a duplicate. The route verifies the signed-in user and
calls `submit_access_request` with the service role. The database function checks the active terms
version and saves the request in one transaction. The function is in
`20261110020000_manage_access_terms.sql` (see the [access-terms contract](proposed-access-terms-contract.md)).
`20261112000000_save_access_request_name.sql` replaces it, so the transaction also writes the
submitted name to the person linked to the caller's login (F005, #474).

**Request body:**

| Field | Required | Rule |
|---|---|---|
| `fullName` | Yes | 1 to 200 characters after trim. The first 29 characters become the person's display name. |
| `reason` | Yes | One of the five reasons in issue #306. |
| `otherDetails` | For Other | At most 2000 characters after trim. An empty value is stored as `null`. |
| `acceptedTermOne` | Yes | Must be `true`. |
| `acceptedTermTwo` | Yes | Must be `true`. |
| `termsVersion` | Yes | Positive integer version that the form showed. |

The email is the address of the signed-in account. The body cannot set it. Registration no longer
has a `phone` field (F005, #474); an old client value is ignored and the stored phone is `null`.
The route stores the version that the applicant saw. A changed version makes the route refuse the request; the form
loads the new terms and clears both checkboxes. The request keeps the terms that the applicant
accepted (US 5.0.8 AT4). The approval flag stays in `app_metadata` under admin control.

**Example response:** `{"request": {"status": "pending", "createdAt": "2026-11-06T12:00:00Z"}, "alreadySubmitted": false}`
with status 201. When a request already exists, the status is 200 and the body also has
`"alreadySubmitted": true`.

**Errors:**

| Status | Body | When |
|---|---|---|
| 400 | `Invalid access request.` | The body is not a JSON object. |
| 400 | The rule that failed, for example `Full name is required.`, `Reason for access is required.` or `Accept both terms to continue.` | A field breaks a rule above. |
| 400 | `Your sign-in provider did not give a valid email address.` | The account has no valid email. |
| 401 | `Sign in to request access.` | No signed-in user. |
| 403 | `Your request was rejected. Contact SAPAA if you think this is a mistake.` | An admin rejected the account in **Edit account**. |
| 409 | `Your account is already approved.` | The caller is approved and does not need a request. |
| 409 | `The terms changed. Review and accept the current terms.` and `code: "TERMS_CHANGED"` | The active version changed before the request was saved. |
| 503 | `The request could not be confirmed. Try again.` | The function is not available or its result cannot be confirmed. |

For a request that uses consent from email sign-up, the client also sends `useSignupConsent: true`.
The server checks the verified account, the email and the version in the server-written consent
record. It calls `submit_email_access_request` with the server timestamp. A missing or invalid
record returns 409 with `SIGNUP_CONSENT_UNAVAILABLE` unless the request already exists.
The migration `20261116180000_record_email_access_request_consent.sql` provides this function.
Apply it before deploying the email sign-up flow. After a confirmed write, the server clears
the saved answers and the sign-up consent record.

#### GET /api/site-images

Returns the report images of a site or of one report, each with a presigned S3 `GET` URL that is
valid for one hour.

**Query parameters:** `siteid` and `responseid`. At least one is required. Both filters apply when
both are sent.

**Response:** `{"items": [{id, response_id, question_id, storage_key, filename, content_type,
file_size_bytes, caption, identifier, site_id, is_hidden?, imageUrl}]}`. The response excludes
photos from archived reports. Only the report owner or an approved admin can receive hidden
photos or photos from deactivated reports. A photo linked to a hidden answer has
`is_hidden: true`. The route signs only keys in the allowed image folders. If no photos are
visible to the caller, the route returns `200` with `{"items": []}`.

**Errors:** 401 `Unauthorized` (no signed-in user). 403 `Forbidden` (user is not approved). 400
`Provide at least one of: siteid, responseid`. 500 `Failed to fetch site images` (database or S3 error).

**Caller rule:** an approved user. The route checks the session before its service-role read. It
applies the photo visibility rules before it creates signed URLs.

#### DELETE /api/site-images

Deletes one image row and then its S3 object (#148, closes #65, US 7.0.5).

**Query parameters:** `id` (required, numeric) and `kind` (optional): `attachments` (default) or
`homepage_image_uploads`.

**Response:** `{"deleted": true, "storageCleanupComplete": true}`. When the S3 delete fails after
the row is deleted, the route logs the error and returns 200 with `storageCleanupComplete: false`.
A retry would get 404, because the row is gone.

**Errors:**

| Status | Body | When |
|---|---|---|
| 400 | `Provide a valid image kind` | `kind` is not one of the two values. |
| 400 | `Provide a numeric attachment id` | `id` is missing or not a number. |
| 401 | `Unauthorized` | No signed-in user. |
| 403 | `Forbidden` | The caller is not an approved admin. |
| 404 | `Attachment not found` or `Homepage image not found` | No row has that id. |
| 422 | `This image is stored outside the image folders and cannot be deleted here` | The `storage_key` of the row is not in `inspections/` or `homepage-image-uploads/`. Nothing is deleted. |
| 500 | `Failed to delete site image` | The database delete failed. |

**Caller rule:** admin only (see [Admin rule](#admin-rule)). The signed-in client deletes the row,
so the admin delete policies on `attachments` and `homepage_image_uploads` also apply.

#### POST /api/pdf

Starts a PDF export job and returns at once. `processPdfJob` makes the file after the response
(`after()` in Next.js). Fall 2026 added `options.hiddenQuestionIds` (#146) and the steward rule
(US 7.0.1, #68, closed by PR #155).

Issue #358 returns the job promise to `after()`. Both PDF and ZIP job routes set `maxDuration`
to 300 seconds. The owner confirmed a further 60 seconds before status recovery. A job that is
still pending or processing more than 360 seconds after `created_at` is marked failed when an
authorized caller reads its status or list. Recovery preserves the row and any stored file.
See [the recovery procedure](sapaa-dev-production-deployment.md#export-job-recovery-issue-358).

**Request body:** `mode` is `single` (with `responseId`, a number), `site` (with `siteName`) or
`multi-site` (with `siteNames`, a list of non-empty strings). `options` is optional. See `PdfOptions`
in Swagger. A bad `maxImagesPerInspection`, `pageSize` or `sortOrder` gets its default value.
`hiddenQuestionIds` keeps only whole numbers.

If `options.selectedResponseIds` is present, it must contain positive whole-number inspection
IDs. For an Admin request, at least one selected ID must refer to an unarchived inspection before
the server creates a job. Disabled, unarchived inspections are eligible. A single-report
or single-site job fails before rendering if none of the selected inspections match its filters.
A multi-site job with eligible selected IDs that match none of its filters produces the
empty-result PDF. If the field is absent, the export uses all inspections that match the filters.

The `options.dateFrom` and `options.dateTo` filters include both ends of the range. The export
uses the saved inspection date. For an older report without an inspection date, it uses the
UTC date of `created_at`.

A `site` export includes the active reports in the selection. A disabled report or a report
that is not published yet is included only when an admin selects its id. A `multi-site` export
uses active reports by default; a disabled or unpublished report is included only when an admin
supplies its inspection ID in `selectedResponseIds`. A `single` export includes a disabled
report only for an admin; a steward gets 403 for a disabled report. An archived report stays
out in every mode (#525).

The worker includes sites that have at least one inspection after the date and inspection
selection filters. The cover count and site list use the same sites as the report pages.
A valid multi-site request with zero matches produces one page with “No inspections match your
selection.” The rule also applies when the cover option is off (#472).

**Response:** 202 `{"jobId": "<uuid>"}`. After the approval, role and report ownership checks,
the route inserts a pending job in `S26_pdf_jobs` with the service role. The server sets
`created_by`, `status` and `request_payload`. Client job fields cannot set the S3 key or status.
Migration `20261116000000_restrict_pdf_job_inserts.sql` removes direct client inserts,
updates and deletes, including separate column grants. A human applies this migration in production after the
server change is deployed.

**Errors:**

| Status | Body | When |
|---|---|---|
| 400 | `Select at least one valid inspection.` | `selectedResponseIds` is empty or invalid, or no selected ID in an Admin request refers to an existing, unarchived inspection. The route creates no job. |
| 401 | `Unauthorized` | No signed-in user. |
| 403 | `Forbidden - steward or admin access required` | The caller is not an approved admin or an approved steward. |
| 403 | `Forbidden - stewards can only export their own reports` | A steward sent `mode` `site` or `multi-site`. |
| 403 | `Forbidden - only admins can hide fields on export` | A steward sent a `hiddenQuestionIds` list that is not empty (US 7.0.7 AT4). |
| 403 | `Forbidden - you can only export reports you submitted` | A steward asked for a report that does not exist or that another user submitted. The route reads `form_responses.user_id` with the service-role client. |
| 500 | The parse message, for example `Missing mode in request body` or `Missing or invalid responseId for single mode` | The body is not valid. The route returns 500, not 400. |
| 500 | `Failed to create export job` | The job insert failed. |
| 503 | `Could not check selected inspections. Try again.` | The Admin selection lookup failed. The route creates no job. |

**Caller rule:** an approved admin can use every mode and option. An approved steward can export
one report that they submitted, with no hidden fields.

#### GET /api/pdf

Returns `{"jobs": [...]}` for the signed-in caller's last 20 PDF jobs, newest first. The server
filters by `created_by` and recovers expired jobs before returning them. Recent exports in both
interfaces use this route. An Admin still reads only their own PDF jobs.
The response has `Cache-Control: private, no-store`. A signed-out caller gets 401. A caller
without approved steward or admin access gets 403 before the read, as on the status route. A failed
read or recovery write gets 503 with a general error message, not an empty job list.

Every row has the same fields: `id`, `mode`, `status`, `created_at`, `request_payload`, `error`
and `created_by`. Storage keys and extra database columns are omitted after recovery as well
as on normal reads. The export dialog and single-report button check their current job
through the status route while they are open.

#### GET /api/pdf/status/{jobId}

Returns the status of a PDF job. When the status is `complete`, the response has a presigned S3
`downloadUrl` that is valid for one hour. The key must be one file in
`pdf-exports/<caller id>/<job id>/`. A key outside this folder, or with path or URL escapes,
returns 403 and is not signed.

**Response:** `{"status": "complete", "downloadUrl": "..."}`, or `{"status": "<status>", "error":
<text or null>}` for any other status.

**Errors:** 401 `Unauthorized`. 404 `Job not found` (no job, or RLS hides it). 403 `Forbidden`
(the caller lacks approved steward or admin access, the job belongs to another user, or the
key fails the folder check). The folder check uses the stored job ID, so the letter case of the
route ID does not matter. 503 when an expired status cannot be saved. A failed job
has no download URL. New PDF failures name the failed step; database and storage details stay
in the server log with the job ID. Completion and expiry writes check the current status, so
neither can overwrite a terminal state that another request saved.

**Caller rule:** only an approved steward or admin who created the job. RLS on `S26_pdf_jobs` allows a user to read
only their own jobs, and the route checks `created_by` again. An admin cannot read the job of
another user.

**Open in a browser tab (#473).** Add `?open=1` to the status URL. The route checks the same
caller and job, verifies the file key and storage object, and returns a 303 redirect to a fresh
signed URL with inline PDF headers. A file key must belong to the job owner's export folder for
that job. Error responses are plain text with instructions for the new tab. A job still being
made returns 409. A missing file, a storage access denial, or a failed export returns 404
with instructions to start a new export. Other storage or signing errors return 503. The
redirect and errors have `Cache-Control: private, no-store`.

#### GET /api/gallery

Returns all report images (JPEG, PNG and WebP) for the admin gallery, newest first, each with
`site_name` and a one-hour presigned `imageUrl`. Images of archived reports are left out. An image
whose URL could not be signed is left out. A hidden image has `is_hidden: true` for the admin.

**Response:** `{"items": [{id, response_id, question_id, caption, identifier, date, storage_key,
content_type, file_size_bytes, filename, site_id, site_name, is_hidden?, imageUrl}]}`.

**Errors:** 401 `Unauthorized`. 403 `Forbidden` (not an approved admin). 500 with the database
message, or `Failed to load gallery`.

#### GET /api/sites/{siteId}/gallery

Returns the report images of one site for the site page, newest first. Images of archived and of
deactivated reports are left out. Hidden images are left out for other stewards. The owner and an
admin receive the image with `is_hidden: true`.

**Response:** `{"items": [{id, caption, identifier, filename, file_size_bytes, site_name,
response_id, is_hidden?, imageUrl}]}`.

**Errors:** 400 `Invalid site id`. 401 `Unauthorized`. 403 `Forbidden` (user is not approved). 500
with the database message, or `Failed to load gallery`.

**Caller rule:** an approved user. The route checks the session before its service-role read and
filters hidden photos before it creates signed URLs.

#### GET /api/homepage-images

Returns all homepage image uploads for the admin gallery, newest `date` first.

**Response:** `{"items": [{id, site_id, site_name, date, photographer, caption, identifier,
filename, file_size_bytes, storage_key, imageUrl}]}`.

**Errors:** 401 `Unauthorized`. 403 `Forbidden` (not an approved admin). 500 with the database
message, or `Failed to load images`.

#### GET /api/homepage-images/{siteId}

Returns the homepage image uploads of one site, newest `date` first, with the same item shape as
`GET /api/homepage-images`.

**Errors:** 400 `Invalid site id`. 401 `Unauthorized`. 500 with the database message, or `Failed to
load images`.

**Caller rule:** any signed-in user. The handler has no admin check. RLS limits the rows to
approved users.

#### POST /api/s3/presign

Returns a presigned S3 `PUT` URL for one report photo. The URL is valid for 180 seconds. The
signature pins the `Content-Length`, so S3 refuses a body of a different size. The route checks
the type before it signs. The browser sends the `Content-Type` header so S3 stores the correct
object type.

**Request body:** `filename`, `contentType` (`image/jpeg`, `image/png` or `image/webp`),
`fileSize` (a positive whole number, at most 10 MB), `siteId`, `responseId` and `questionId`
(positive whole numbers), `siteName`, `date`, `photographer` (optional; the default is
`user_metadata.full_name` or `UnknownUser`) and `identifier` (optional).

**Response:** `{"uploadUrl": "...", "key": "inspections/<siteId>/<responseId>/<questionId>/<file>",
"generatedFilename": "<file>"}`.

**Errors:**

| Status | Body | When |
|---|---|---|
| 400 | `Invalid file data` | `filename` or `contentType` is missing, or `fileSize` is not a positive whole number. |
| 400 | `Missing ids` / `Invalid ids` | An id is missing, or is not a positive whole number. |
| 400 | `Missing image metadata` | `siteName` or `date` is missing. |
| 400 | `Unsupported file type` / `File too large` | The type or the size breaks the rule. |
| 400 | `Invalid image metadata` | The made key is not in the folder of that site, report and question. |
| 401 | `Unauthorized` | No signed-in user. |
| 403 | `Forbidden` | The report does not exist, or the caller is not its owner and is not an approved admin. |
| 500 | `Failed to generate upload URL` | The body is not JSON, the owner check failed, or signing failed. |

**Caller rule:** only the report owner or an approved admin. The route reads
`form_responses.user_id` for `responseId` and refuses any other caller with 403, so no one can
upload into another user's report folder. `insertInspectionAttachments` checks the owner and the
key again before it saves the row.

#### POST /api/s3/presign-homepage-images

Returns a presigned S3 `PUT` URL for one homepage photo. The URL is valid for 180 seconds.

**Request body:** `contentType` (`image/jpeg`, `image/png` or `image/webp`), `fileSize`
(a positive safe integer, at most 10 MiB), `siteId` (a positive safe integer), `siteName`,
`date`, `photographer` and `identifier`. All are required. Metadata fields must be non-empty
strings. The generated key must match `homepage-image-uploads/<siteId>/<callerId>/<file>`.

The photo form sends the optional `checksumCRC32` field. It contains the canonical base64
encoding of the four-byte CRC32 in network byte order. The route validates the value and
includes it in the signed URL. The browser sends the same file bytes. The URL carries the
checksum, so the PUT needs no additional checksum header. When the field is absent, the
shared S3 client omits the checksum.

**Response:** `{"uploadUrl": "...", "key": "homepage-image-uploads/<siteId>/<userId>/<file>"}`.
`<userId>` is the id of the caller.

**Errors:** 400 `Invalid file data` (invalid body, missing type or invalid size), `Missing siteId`,
`Invalid siteId`, `Missing metadata`, `Invalid image metadata`, `Unsupported file type` or
`File too large`. A supplied checksum that fails validation returns 400 `Invalid photo checksum`.
401 `Unauthorized`. 403 `Forbidden` for an unapproved caller.
500 `Failed to generate upload URL`.

**Caller rule:** the approval flag in `app_metadata.authenticated` must be `true` before signing.
`insertHomepageImageUpload` also checks approval and the key before it saves the row.

The PUT command includes `ContentLength: fileSize` and `ContentType`. S3 checks the signed
length. The SDK leaves the PUT Content-Type unsigned. All eight browser image URL paths
(the homepage, site, user and admin galleries, site images and REST v1 photos) therefore
set signed GET response headers. A stored type of JPEG, PNG or WebP is served with that
image type and `inline`. Any other or missing type is served as `application/octet-stream`
with `attachment`. These response overrides do not trust the S3 object Content-Type.
PDF and ZIP job URLs also set their response type and use `attachment`. See the
[AWS GetObject reference](https://docs.aws.amazon.com/AmazonS3/latest/API/API_GetObject.html).

This fix does not inspect file bytes, check objects at row insert, remove existing objects,
or add orphan cleanup. URLs issued before the fix keep their previous settings until expiry.

#### GET /api/user-gallery/sir-upload

Returns the report images (JPEG, PNG and WebP) for the gallery of a signed-in user, newest first.
Images of archived and of deactivated reports are left out. Hidden images are left out for other
stewards. The owner and an admin receive the image with `is_hidden: true`. The items do not have
`storage_key`.

**Response:** `{"items": [{id, response_id, question_id, caption, identifier, date, content_type,
file_size_bytes, filename, site_id, site_name, is_hidden?, imageUrl}]}`.

**Errors:** 401 `Unauthorized`. 403 `Forbidden` (user is not approved). 500 with the database
message, or `Failed to load gallery`.

**Caller rule:** only a signed-in approved user. A steward receives the images of the reports that
they submitted; an admin receives the images of every report. A signed-out caller gets 401 and an
unapproved caller gets 403.

#### GET /api/user-gallery/homepage-upload

Returns all homepage image uploads for the gallery of a signed-in user, newest `date` first. The
items do not have `storage_key`.

**Response:** `{"items": [{id, site_id, site_name, date, photographer, caption, identifier,
filename, file_size_bytes, imageUrl}]}`.

**Errors:** 401 `Unauthorized`. 403 `Forbidden` (user is not approved). 500 with the database
message, or `Failed to load images`.

**Caller rule:** only a signed-in approved user. A steward receives only their own uploads; an admin
receives every upload. A signed-out caller gets 401 and an unapproved caller gets 403.

#### GET /api/openapi

Returns the OpenAPI 3.0 document in `webapp/lib/swagger.ts`. `/api-docs` reads it. The handler has
no check. The middleware requires an approved session.

#### Sign-in, sign-up and approval

The sequence is in [Software Design](software-design.md#sign-in-sign-up-and-admin-approval).

- **Sign-up:** `signup(email, password, accessRequest)` sends the email form to
  `POST /signup/request`. The route validates the registration fields and both consent flags, then
  reads the active terms version before it calls Supabase Auth. The Auth confirmation link opens
  `/auth/confirm`. The route saves the answers in `user_metadata.access_request` and the server
  acceptance time and version in `app_metadata.signup_access_consent` for the new login.
- **Login:** `login(email, password)` calls `signInWithPassword`. `signInWithGoogle` and
  `signInWithMicrosoft` call `signInWithOAuth` with `redirectTo` set to `/auth/callback`.
- **Approval:** An admin sets `authenticated: true` and the role on the Account Management
  page. Before approval, a new email applicant with saved answers and an OAuth applicant with no
  request use `/access-request`. Applicants with a request can check its status.
- **Sign-out (US 5.0.4):** `logout()` calls `supabase.auth.signOut()` and returns
  `{success, error?}`. The shared hook `webapp/hooks/useSignOut.ts` calls
  it from `HeaderDropdown`, `AdminNavBar` and `ProtectedRoute`. On success it goes to `/login`.
  On failure the user stays on the page and sees `Sign-out failed. Check your connection and try
  again.`

`webapp/app/login/actions.ts` has the server actions `login(formData)` and `loginGithub()`. No
page imports them.

#### GET /api/access-terms

This public, uncached read returns `{version, terms: [first, second]}` from the
`get_active_access_terms` function. It does not return editor details or older versions. A missing,
invalid or failed read returns 503 with `The access terms are not available.` The function is in
`20261110020000_manage_access_terms.sql` (see the [access-terms contract](proposed-access-terms-contract.md)).
The OAuth access-request page and the email sign-up form use the same active version.

#### POST /signup/request

This public route accepts JSON with `email`, `password` and `accessRequest`. The request fields
are `fullName`, `reason`, `otherDetails`, `termsVersion`, `acceptedTermOne` and
`acceptedTermTwo`. A successful response gives `success` and `needsConfirmation`.
If the displayed terms are stale, the route returns 409 with `TERMS_CHANGED`. The page loads the
active version and clears both checkboxes. A failure to store sign-up consent returns 503.
If the account exists and the verification email arrives, the applicant can verify the address and
accept the terms on the access-request form.

#### GET /auth/callback

The OAuth redirect target. It exchanges `code` for a session with the signed-in client.

- When the user was created less than 10 seconds ago and has no `app_metadata.authenticated`, the
  route uses the service-role client to set `authenticated: false` and `role` (the existing role,
  or `steward`).
- When `app_metadata.authenticated` is not `true`, the route redirects to `/access-request` and
  ignores `next` (US 5.0.6 AT2). The access-request page shows the form, or the status of an
  existing request. A failed or cancelled OAuth sign-in creates no request.
- Otherwise it redirects to `next` when `next` is a path on the same site (it starts with `/`, not
  `//`, and has no `\`). Otherwise it redirects to `/sites`. `requestOrigin` in
  `webapp/utils/requestOrigin.ts` gives the host. Outside development it uses `SITE_URL` when it
  is set, then the `x-forwarded-host` header when it is a plain host name, then the URL of the
  request.
- With no `code`, or when the exchange fails, it redirects to `/auth/auth-code-error`.

#### GET /auth/confirm

The email confirmation link target. It exchanges `code` for a session and redirects to `/sites`.
With no `code`, or when the exchange fails, it redirects to `/auth/auth-code-error`.

#### POST /auth/password-reset/request-code

Sends a six-digit sign-in code to an email address (US 5.0.2). The `/forgot-password` page calls
it. The route calls `signInWithOtp` with `shouldCreateUser: false` and the anon key.

**Request body:** `{"email": "<address>"}`. The route trims the address and changes it to lower case.

**Response:** 200 `{"sent": true, "message": "If an account exists for that email, a verification
code is on its way."}`. The response is the same for every valid address, so it does not show
which addresses have an account. The route ignores the result of `signInWithOtp` for the same reason.

**Errors:** 400 `Invalid request.` (the body is not JSON). 400 `Enter a valid email address.`. 429
`Too many requests. Try again in a few minutes.` when an address asks more than 3 times, or one
client IP address asks more than 20 times, in 10 minutes (`webapp/lib/rateLimit.ts`, in the memory
of one server instance).

#### POST /auth/password-reset/verify-code

Checks the six-digit code with `verifyOtp` (`type: 'email'`). On success it writes the session
cookies, so the `/reset-password` page can set a new password for the signed-in user.

**Request body:** `{"email": "<address>", "code": "<6 digits>"}`.

**Response:** 200 `{"verified": true}`.

**Errors:** 400 `Invalid request.` (the body is not JSON). 400 `Enter the six-digit code from your
email.` (bad address or code format). 400 `That code is invalid or has expired. Request a new code
and try again.`

---

#### File export (Sprint 3)

| Route | Caller and result |
|---|---|
| `POST /api/export` | Approved Admin only. Returns 202 and `jobId`; 409 when that Admin already has a recent pending or processing job. The server reads the file catalogs in pages of 1000. |
| `GET /api/export/status/{jobId}` | Approved Admin only. A creator who is no longer an approved Admin gets 403 before the job is read. Returns the job state and, when complete, a one-hour signed download link. |

The job includes inspection images, homepage images, GPX objects and completed PDF exports.
PDF keys are included only when they name one file in `pdf-exports/<PDF creator id>/<PDF job id>/`.
The ZIP download key must name one file in `exports/<job creator id>/<job id>/`, even when
another Admin reads the job. Path and URL escapes are refused. An invalid download key returns 403.
It stops above 500 MiB of source files and fails if a stored object cannot be read. The ZIP is
held in memory. The processor and status route use the shared S3 client. Each state write checks
its error; if the failed state cannot be saved, the processor rejects to the existing background
error handler. The app does not claim success for an unrecorded completed job.

**Errors:** `POST /api/export`: 401 `Unauthorized`, 403 `Forbidden - admin access required`, 409
`An export is already running.` (with that `jobId`; expired jobs are marked failed before this check), 500
`Failed to start the export`. `GET /api/export/status/{jobId}`: 401 `Unauthorized`, 404 `Job not
found`, 403 `Forbidden`, 503 when recovery cannot save the failed status. Recovery follows the
same 360-second rule as PDF jobs and sets `finished_at`. Only a current approved Admin can read a
job or get its link, so a demoted Admin loses access to the ZIP. The ZIP size limit and the memory upload method are unchanged.

---

### 1a. REST API v1 (`/api/v1`)

The v2 pages (`webapp/app/v2/**`) read and write through this API. Each route file in
`webapp/app/api/v1/**/route.ts` is a few lines. The work is in `webapp/lib/api/v1/server/*.ts`.
The typed browser client is `webapp/lib/api/v1/client.ts`. The request and response types are in
`webapp/lib/api/v1/types.ts`. The v2 admin tools still call some server actions and the routes in
[API routes](#1-api-routes), for example `updateUser`, `assignSiteSteward`, the KML import and
`PATCH /api/site-images`.

#### Common rules

- **Caller.** `route()` in `lib/api/v1/server/auth.ts` runs `requireCaller()` before each handler.
  The caller must have a session (else 401 `Sign in required.`) and must be approved (else 403
  `Your account is awaiting admin approval.`). The caller is an admin when `app_metadata.role` is
  `admin`. Any other approved caller has the steward rules. The middleware refuses an unapproved
  caller first, with the same 403 message.
- **Personal access token (US 6.0.2).** A request with an `Authorization` header is judged by the
  token alone, and its cookies are ignored. The token must be `Bearer sapaa_pat_...`, its SHA-256
  hash must be in `api_tokens`, it must not be revoked or expired, and its creator must still be an
  approved admin. Otherwise 401 `The token is expired or revoked.` (an Auth error while the creator
  is read is a 500). The caller is then a read-only admin with no personal data:
  - Any method but `GET` gets 403 `A token can only read data.`. `/api/v1/me*` gets 403 `A token
    cannot read account pages.`, and `/api/v1/admin/tokens*` gets 403 `Only a signed-in Admin can
    manage tokens.`.
  - Only these routes allow a token: `/data`, `/data/{dataset}`, `/sites`, `/sites/{slug}`,
    `/sites/{slug}/reports`, `/reports`, `/reports/{id}`, `/form` and `/map/boundaries`. Any other
    route gets 403 `A token cannot read this route.`.
  - The response has `Cache-Control: no-store`. The fields `steward`, `submittedBy`, `stewardName`,
    `reporterName`, `reporterPhone`, `photographer`, `email` and `phone` are `null`, and hidden
    answers follow the steward rule (`canReadHidden` is false for a token).
  - These checks run before `last_used_at` is set.
- **Client.** After the check, most handlers use the service-role client (`db()` in
  `lib/api/v1/server/db.ts`). The GPX track list and delete use the signed-in client, so the
  `gpx_tracks` policies apply.
- **Errors.** A known error is `{"error": "<message>"}` with its status. Any other error is logged
  and returns 500 `Something went wrong.`. A body that is not JSON gets 400 `The body must be JSON.`.
- **Site slug.** `{slug}` is `sites_pa.namesite`, URL encoded. A site is found only when it is not
  archived and is active (`is_active` true or null). Otherwise the route returns 404 `Site not
  found.`. Where the table says "admin: inactive too", an admin also finds a deactivated site.
- **`includeInactive=1`.** On `GET /sites`, `/sites/{slug}`, `/sites/{slug}/reports` and
  `/sites/{slug}/photos`, an admin can add deactivated sites and disabled reports. Archived rows
  never show. Other callers get the default.
- **Hidden answers.** A hidden answer (`answers.is_hidden`, US 1.0.3) and the photos of a hidden
  photo question go only to an admin or to the report owner. A hidden naturalness answer counts
  toward a site average or trend only for those callers.
- **Browser cache.** A "cached" route sends `Cache-Control: private, max-age=30,
  stale-while-revalidate=300` and `Vary: Cookie` to a caller who is not an admin. An admin read is
  never cached.

#### Account, form, reports and photos

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/me` (cached) | Approved user | None | `{userId, email, role: "admin" or "steward", approved: true, person: {id, name} or null, memberNo, stats: {reports, sites}, assignedSiteIds}`. `memberNo` is the person's permanent member number, for example `SAPAA-000123`, or `null` for a login with no person (US 1.0.7). `stats` counts active, unarchived reports that still have a site. | None. |
| `GET /api/v1/me/history?person=&page=` (cached) | Approved user | `person`: a `people.id` (optional; the default is the caller). `page`: 1 or more, at most 100,000. | `{items: [{id, siteId, siteSlug, siteName, siteArchived, siteInactive, date, canOpen}], page, pageSize: 10, total}`. Newest first. `canOpen` is false for a report on an archived or deactivated site. The list has the reports of every login of the person and the reports credited to the person (`person_report_credits`), with the same sort and count as `GET /api/profile` (US 1.0.7). A person with no login and no credited reports gets an empty list. | 404 `Profile not found.` |
| `GET /api/v1/form` (cached) | Approved user | None | The active questions by section: `[{id, title, description, questions: [{id, key, title, subtext, type, required, autofill, options: [{id, text}]}]}]`. | None. |
| `GET /api/v1/reports` (cached) | Approved user | None | `Report[]` without answers: active, unarchived reports on visible sites, newest first. `Report` is `{id, inspectionNo, date, siteId, siteSlug, siteName, submittedBy: {id, name} or null, stewardName, naturalness: {score, label} or null, naturalnessHidden?, stewardNameHidden?, isOwn, isActive, siteInactive?, answers?}`. `siteInactive` is `true` only for an admin, on a report whose site is inactive (#524). | None. |
| `POST /api/v1/reports` | Approved user (`addSiteInspectionReport`) | `{siteSlug, answers: {"<questionId>": text or [text]}, comments?: {"<questionId>": text}, hidden?: [questionId]}` | `{id, inspectionNo}`. It saves answers against an inactive report, then publishes the report. It rolls back the unfinished report if a save fails. | 400 `Invalid report.`, `siteSlug is required.`, `answers must be an object.`, `Unknown question: <id>`, `Image answers are not supported: <id>`, a text longer than 5000 characters, more than one answer for a question that is not `selectall`, an answer that is not an option, a date that is not `YYYY-MM-DD`, `Required: <questions>`, `The date of visit is required.`. 404 `Site not found.` |
| `GET /api/v1/reports?paged=1` | Approved browser session | `page`, `sort`, `q`, `site`, `steward`, `from`, `to`, `who` | `{items: Report[], page, pageSize: 20, total}`. Items omit answers. | 403 for a personal access token. |
| `GET /api/v1/reports/{id}` (cached) | Approved user | Optional `includeInactive=1` lets an admin read a disabled report or a report on a deactivated site (F006a). | One `Report` with `answers: [{section, question, value, comment, hidden?}]`. An approved browser session can read an active report on a deactivated site (US 2.0.3 AT4). By default, a personal access token reads only active reports on visible sites. Archived reports and reports on archived sites are excluded. | 404 `Report not found.` |
| `PUT /api/v1/reports/{id}` | Report owner or approved admin (`requireReportWriter`). Not an archived report. | `{answers, comments?, hidden?}`, with the same checks as `POST /api/v1/reports`. | `{id}`. It replaces the answers with `updateSiteInspectionAnswers`, in one transaction (`replace_report_answers`, #411). Answers to questions that are no longer on the form stay. | 403 `You are not allowed to change this report.`, 404 `Report not found.`, 400 as for `POST`. The admin rule for required answers changes in PR #355 (in review). |
| `GET /api/v1/reports/{id}/answers` (not cached) | Report owner or approved admin | None | `{answers: {"<questionId>": value}, comments: {"<questionId>": text}, hidden: [questionId]}`, for the edit form. | 403 `You are not allowed to view this report.`, 404 `Report not found.` |
| `GET /api/v1/photos` (cached) | Approved user | None | `Photo[]`: report photos of active, unarchived reports and homepage photos, on visible sites, newest first. `Photo` is `{id, kind: "attachments" or "homepage_image_uploads", url, caption, identifier, photographer, date, canEdit, siteId, siteName, isHidden?}`. `url` is a presigned S3 `GET` URL for one hour. `canEdit` is true for an admin and the report owner or uploader. A photo that cannot be signed is left out. | None. |
| `GET /api/v1/admin/inbox` (not cached) | Approved admin | None | `{pendingUsers: [{id, email, createdAt}], recentReports: Report[] (10), overdueSites: SiteSummary[]}`. It reads one page of 1000 Auth users. | 403 `Only admins can view the inbox.` |

`Report.naturalness.score` and `SiteSummary.avgNaturalness` read every stored score format: a bare
`1` to `4`, a word (`Poor`, `Fair`, `Good`, `Excellent`, or the older `Great` for 4), or a score and
a word joined by `-`, `–`, `—`, `=` or `:` (F012, #476). A number must use a separator and agree
with the word: `4 = Great` is valid, and `4Great` and `2 = Great` are not. A word may carry a note,
and text may come before the word (`Very good`). `naturalness.label` is the scale word for a bare
number, or the stored text for a worded answer. A missing or invalid answer gives `null`.

#### Sites, map and GPX tracks

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/sites` (cached) | Approved user | `includeInactive=1` (admin) | `SiteSummary[]` by name: `{id, slug, name, county, isActive, lastInspection, daysSince, status, reportCount, avgNaturalness, steward: {id, name} or null, areaType, hectares, center: [lon, lat] or null}`. `status` is `never`, `recent` (365 days or less), `due` (730 days or less) or `overdue`. | None. |
| `GET /api/v1/sites/{slug}` (cached) | Approved user | `includeInactive=1` (admin) | `SiteDetail`: a `SiteSummary` plus `links: [{key, label, url}]`, `naturalnessTrend: [{date, score}]`, and `aboutArea`. | 404 `Site not found.` |
| `GET /api/v1/sites/{slug}/reports` (cached) | Approved user | `includeInactive=1` (admin) | `Report[]` of the site, with answers. | 404 `Site not found.` |
| `GET /api/v1/sites/{slug}/reports?paged=1` | Approved browser session | `page`, `sort`, `steward`, `from`, `to`, `includeInactive=1` (admin) | `{items: Report[], page, pageSize: 20, total}` for the fixed site. Open a report to read its answers. | 403 for a personal access token. 404 for a site that the caller cannot open. |
| `GET /api/v1/sites/{slug}/photos` (cached) | Approved user | `includeInactive=1` (admin) | `Photo[]` of the site. | 404 `Site not found.` |
| `GET /api/v1/map/boundaries` (cached) | Approved user | None | A GeoJSON `FeatureCollection` with `canEditColors` (true for an admin). Each feature has `properties: {areaId, name, areaType, siteId, siteSlug, status, color, details}`. Uploaded organization boundaries retain their saved coordinate precision so small outlines stay visible on zoom. A caller who is not an admin does not get the area of a deactivated site. | None. |
| `PUT /api/v1/map/boundaries/color` | Approved admin | `{scope: "site", areaId: number, color}` or `{scope: "type", areaType: text, color}` | `{ok: true}`. It calls `setSiteBoundaryColor` or `setSiteTypeBoundaryColor`. | 403 `Only admins can change boundary colors.`. 400 `Invalid colour change.`, `color is required.`, `areaId must be a number.`, `areaType must be text.`, `scope must be 'site' or 'type'.`, or the message of the server action. |
| `GET /api/v1/map/tracks` (cached) | Approved user with role `steward` or `admin` | None | Every saved GPX track as a GeoJSON line (`getGpxTracksForMap`). A file that cannot be read is left out. | 403 `Only approved stewards and admins can use GPX tracks.` |
| `GET /api/v1/sites/{slug}/tracks` | Role `steward` or `admin`. Admin: inactive too. Signed-in client. | None | `[{id, fileName, pointCount, createdAt, visit, uploadedBy, canDelete}]`, newest first. `visit` is `{id, inspectionNo, inspectionDate, createdAt}` or null for a track saved before #334. A steward gets `visit: null` when the linked report is archived, because archived reports are admin-only; an admin still gets the visit. The site page shows the latest five by default. `uploadedBy` is "Display Name · SAPAA-000123" (1.0.7), or null when the login has no person. `canDelete` is true for the uploader and an admin. | 403 as above. 404 `Site not found.` |
| `GET /api/v1/sites/{slug}/tracks/visits` | Role `steward` or `admin`. Admin: inactive too. | None | `[{id, inspectionNo, inspectionDate, createdAt}]` of the current, active and unarchived visits of the site, newest inspection date first (#334). The upload sheet uses it for the required visit choice. `getSiteVisits` applies the same site visibility rule as the route, so a site id from the browser cannot read visits of an archived or inactive site. | 403 as above. 404 `Site not found.` |
| `POST /api/v1/sites/{slug}/tracks/upload-url` | Role `steward` or `admin`. Admin: inactive too. | None | `{path, signedUrl}`: a one-use signed upload URL in the private bucket `gpx-tracks`, key `<userId>/<uuid>/track.gpx`. The browser sends the file (at most 50 MiB) straight to the bucket. | 403 as above. 404. 500 when the URL cannot be made. |
| `POST /api/v1/sites/{slug}/tracks` | Role `steward` or `admin`. Admin: inactive too. | `{path, fileName, formResponseId}` from step 1 | `{id, pointCount}`. `saveGpxTrack` reads the staged file, checks the name, size and content, checks that the site is visible to the caller and that `formResponseId` is a current active report of this site, saves the `gpx_tracks` row, and removes a refused file (#334). | 400 `Invalid track.`, `path is required.`, `fileName is required.`, `formResponseId is required.`, or the `saveGpxTrack` message. 403, 404. |
| `DELETE /api/v1/sites/{slug}/tracks/{trackId}` | Uploader or approved admin (RLS on `gpx_tracks` and the bucket). Signed-in client. | None | `{ok: true}`. It deletes the row, then the file. A failed file delete is only logged. | 400 `Invalid track id.`. 404 `Track not found, or you cannot delete it.` (also when RLS hides the row). |

For `paged=1`, `page` defaults to 1. A valid page past the end opens the last page. The default
sort is `newest`. Use `sort=oldest` to reverse it. Reports without an inspection date use their
creation time in UTC. Report ID breaks a tie in the sort value. `from` and `to` are inclusive
`YYYY-MM-DD` limits. Invalid limits are ignored. A reversed range returns zero reports. `q`
matches the site, inspection number or steward. The site and steward filters match part of a
name without regard to case. Steward matches use the linked person's name or the Q13 answer.
The answer uses its comment when present, or its stored value. The all-reports v2 list defaults to `who=mine`. Use `who=all` for all
visible reports. The count includes only reports the caller can see and uses the same filters
as the page. Only an owner or an admin can match a hidden steward answer.

Without `paged=1` the endpoints return their existing arrays. The site array includes answers
for By question and other full-history consumers.

#### Data access: tokens and datasets (US 6.0.2, Sprint 4)

The code is in `lib/api/v1/server/apiTokens.ts` and `lib/api/v1/server/data.ts`. The table is
`api_tokens` (`20261107000100_create_api_tokens.sql`): RLS on, no policies, so only the service
role reads it. A token is `sapaa_pat_` plus 32 random bytes (base64url). Only its SHA-256 hash is
stored. The guide for the people who use a token is [Data Access Guide](user-guide/data-access.md).

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/admin/tokens` (not cached) | Approved admin with a session (not a token) | None | `ApiToken[]` newest first: `{id, name, createdAt, expiresAt, lastUsedAt, revokedAt}`. No hash. | 403 `Only an Admin can manage tokens.` (steward), 403 `Only a signed-in Admin can manage tokens.` (token). |
| `POST /api/v1/admin/tokens` | As above | `{name, expiresAt}`. `name` is trimmed, 1 to 100 characters. `expiresAt` is `YYYY-MM-DD`, after today and at most 366 days ahead. | `{token, apiToken}`, with `Cache-Control: no-store`. The token is in this response only. It expires at the end of `expiresAt`, Edmonton time. | 400 `Give the token a name.`, `Pick an expiry date within the next year.`, `The body must be JSON.`. 403 as above. |
| `DELETE /api/v1/admin/tokens/{id}` | As above | None | `{id}`. Sets `revoked_at`. A second revoke changes nothing and returns `{id}`. | 404 `Token not found.`. 403 as above. |
| `GET /api/v1/data` (not cached) | Approved admin or token | None | `{token: {name, expiresAt} or null, datasets: [name]}` | 403 `Only an Admin can read the data.` |
| `GET /api/v1/data/{dataset}?after=&limit=&format=` (not cached) | Approved admin or token | `after`: an id, default 0. `limit`: 1 to 1000, default 1000. `format`: `json` (default) or `csv`. | The rows with `id > after`, by `id`. JSON: `{dataset, rows, nextAfter}`, where `nextAfter` is the last id of a full page, else `null`. CSV: a header row and RFC 4180 rows, with `Cache-Control: no-store`, and `X-Next-After` on a full page. An admin read is never cached either way. Each dataset returns only its listed columns (`COLUMNS` in `lib/api/v1/server/data.ts`): no account ids, names, phone numbers, storage paths or file names. `answers` has only rows with `is_hidden` false. A CSV text value that starts with `=`, `+`, `-`, `@`, a tab or a CR gets a leading `'`. | 404 `Unknown dataset.`. 404 `This dataset is not available on this server yet.` when the table is not in the database. 400 `Check the after, limit and format values.`. 403 as above. |

The datasets and their tables: `sites` (`sites_pa`), `counties` (`ab_counties`), `protected_areas`,
`form_sections`, `questions`, `question_options`, `inspections` (`form_responses`), `answers`,
`photos` (`attachments`), `homepage_photos` (`homepage_image_uploads`), `gpx_tracks`,
`organizations`, `site_assets`, `site_conditions`, `work_orders` and `work_order_time_entries`.
`people`, `site_stewards`, `socials` and the Auth tables are not datasets until Frank approves
sharing personal data.

#### Proof of concept: organizations, assets, conditions and work orders (Sprint 4)

These routes came with #356 (US 8.0.2, 8.0.3, 8.0.6, 10.0.2, 10.0.3, 10.0.4 and 10.0.5). The tables
are in `20261102000000_create_poc_sites_assets_conditions.sql`. US 11.0.3 adds
`work_order_time_entries` in `20261106010000_create_work_order_time_entries.sql`. RLS is on and has
no policies, so only the service role reads and writes them, after the caller check. For the original
routes, an organization admin is an approved app admin. The certification-type routes also require
a matching organization-admin membership. Their schema is the [PoC migration](proposed-certification-schema.md) `20261110010000_create_certification_types.sql`.

PR #496 adds `work_orders.audience` and `work_order_assignments`
in `20261113010000_work_order_assignments.sql`, then `work_orders.deleted_at` in
`20261113020000_work_order_soft_delete.sql`. `20261113030000_close_work_order_atomically.sql` adds
`site_conditions.resolved_photo_path`, the `close_work_order` function and the clock-in trigger.
`20261113040000_delete_work_order_atomically.sql` adds the `delete_work_order` function, which
hides a closed order and returns its linked conditions to reviewed in one transaction.
All four migrations are for the proof of concept project only. They add admin assignments,
self-pickup, completion reports, admin confirmation and a soft delete. The close function locks the
order row and writes the order, conditions and assignments in one transaction. The clock-in trigger
takes the same lock, so a clock-in and a close cannot both pass.

Issue #365 adds `update_site_asset` in `20261120200000_update_site_asset.sql`. Apply it by hand
to the PoC database before deploying asset editing, after `20261102000000_create_poc_sites_assets_conditions.sql`.
Only the service role can execute it. It merges the supplied fields into the current row while
holding a site lock, checks the resulting location and parent chain, and returns the saved asset.
The [Sprint 5 draft release notes](sprint-5-release.md#migration-prerequisite) record the
apply-before-deploy step and the missing-function failure. An empty JSON object `{}` returns 400 with
**Send at least one field to change**. A zero-length body returns 400 with **The body must be JSON**.
The UI labels work order statuses **Open**, **Completed** and **Combined**. Close and reopen refresh
the order, condition and volunteer views through the existing endpoints.

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/org/certification-types` | Approved admin | None | Organizations the caller manages, each with its `types`: `{id, name, types: [{id, organizationId, name, description, issuer, expiryRequired}]}`. `expiryRequired` is `true` when a certificate of the type must have an expiry date. The response is not cached. All membership and type pages are read. | 403 for a non-admin. An admin with no membership gets an empty list. |
| `POST /api/v1/org/certification-types` | Approved admin of the selected organization | `{organizationId, name, description, issuer, expiryRequired?}`. `expiryRequired` is an optional boolean; the default is `true`. Name is required and at most 200 characters; description is at most 4000 and issuer at most 200. Text is trimmed. Send strings for description and issuer, including `''` for an empty value. | The saved certification type. | 400 for invalid input, 403 without membership, 409 for a duplicate name in the organization, ignoring letter case. The server checks for the name before the insert, and maps a unique-index conflict to the same 409. |
| `PATCH /api/v1/org/certification-types/{id}` | Approved admin of the selected organization | `{organizationId, description, issuer, expiryRequired?}`. Omit `expiryRequired` to keep the saved value. The type name does not change. | The saved certification type. | 400 for invalid input, 403 without membership, 404 when the type is not in that organization. |
| `GET /api/v1/org/organizations` | Approved admin | None | `[{id, name}]` by name. The server reads the database rows in pages. | 403 `Only organization admins can do this.` |
| `GET /api/v1/org/organizations/{id}` | Approved admin | Organization ID in the path. | `{id, name, createdAt, sites: [{id, name, archived}], canManage}`. The response includes archived sites and is private with no cache. If the Super-User function is unavailable, `canManage` is false. | 400 for an invalid ID, 403 for a non-admin, 404 for a missing organization. |
| `PATCH /api/v1/org/organizations/{id}` | Super-User with an approved admin login | `{name}`, 1 to 200 characters after trimming. | The updated `{id, name}`. The ID and site links stay in place. | 400 for invalid input, 403 without Super-User access, 404 for a missing organization, 409 for an occupied name, ignoring case, 503 if the rename function is unavailable. |
| `DELETE /api/v1/org/organizations/{id}` | Super-User with an approved admin login | Organization ID in the path. | `{id}` after removal. | 400 for an invalid ID, 403 without Super-User access, 404 for a missing organization, 409 while linked sites, administrators, certification types or work parties exist, 503 if the removal function is unavailable. |
| `GET /api/v1/org/sites?organization=` | Approved admin | `organization`: an organization id (optional) | `[{id, slug, name, organizationId, hasBoundary}]` by name: the unarchived sites that have an organization, active and inactive. Government sites are not in the list. | 403 as above. 400 `organization must be a number.` |
| `POST /api/v1/org/sites` | Approved admin | `{name, organizationId}`. `name` is 1 to 200 characters after trim. | The new site as above. It is active and has no county and no protected area (US 8.0.2). | 403 as above. 400 `Invalid site.`, `The name field is required.`, `The name field must be at most 200 characters.`, `The organizationId field must be an organization id.`, `That organization does not exist.`. 409 `A site named "<name>" already exists.` |
| `PUT /api/v1/sites/{slug}/boundary` | Approved admin. Inactive sites too. | `{geometry}`: a GeoJSON `MultiPolygon` in WGS84 longitude and latitude. Each ring has at least 4 points. The v2 site page reads a `.geojson`, `.json` or `.kml` file in the browser (`lib/poc/boundaryFile.ts`) and sends the geometry. | `{protectedAreaId}`. It upserts a `protected_areas` row (`folder` `Organization uploads`, `fid` the site id, `area_type` `Organization site`), then links the site to it. A failure leaves the old boundary (US 8.0.3). | 403 as above. 400 `Invalid boundary.`, a geometry message (for example `The boundary must be a MultiPolygon.`), `Only a site that an organization added can take an uploaded boundary.`. 404. |
| `GET /api/v1/sites/{slug}/assets` | Approved user. Admin: inactive too. | None | `[{id, parentId, kind, name, ownership, lockStatus, latitude, longitude, notes, createdAt}]`, oldest first (US 8.0.6). | 404. |
| `POST /api/v1/sites/{slug}/assets` | Approved admin. Inactive sites too. | `{kind, name?, ownership?, lockStatus?, latitude?, longitude?, notes?, parentId?}`. `kind`: `gate`, `sign`, `shelter`, `outhouse`, `trail`, `building` or `other`. `ownership`: `owned` (default), `on_loan` or `on_site_not_owned`. `lockStatus`: `locked`, `unlocked`, `missing` or null. `name` at most 200 and `notes` at most 2000 characters. Send both coordinates or neither. `parentId` must be an asset of the same site. | The new asset. | 403 `Only admins can record site assets.`. 400 `Invalid asset.`, `Choose an asset type.`, the ownership or lock message, a length or coordinate message, `Give both latitude and longitude, or neither.`, `Invalid parent asset.`, `The parent must be an asset of this site.`. 404. |
| `PATCH /api/v1/sites/{slug}/assets/{id}` | Approved admin. Inactive sites too. | A nonempty subset of the POST fields. Omitted fields keep their saved values. Clear text with `""`, or clear `parentId`, `lockStatus` and both coordinates with `null`. Unknown and immutable fields are refused. | The saved asset in the GET shape. The asset must belong to this site. Parent validation and the update run under one site lock, so concurrent edits cannot create a parent cycle. | 400 for an invalid id, field, parent, cycle or incomplete saved coordinate pair. 403 for a non-admin. 404 for a missing site or an asset outside it. 500 if the save fails. |
| `GET /api/v1/sites/{slug}/conditions` | Approved user. Admin: inactive too. | None | `SiteCondition[]`, newest `observedAt` first: `{id, siteId, siteSlug, siteName, assetId, category, description, severity, status, latitude, longitude, photoUrl, resolvedPhotoUrl, reporterName, reportedBy, observedAt, inspectionOrderId, workOrderId}`. `photoUrl` is a signed URL for one hour, or null. `resolvedPhotoUrl` is the signed after photo from the work order that resolved the condition (US 11.0.4), or null. `reportedBy` is the reporting login as "Display Name · SAPAA-000123" (1.0.7), or null. The reporter phone is not returned. | 404. |
| `POST /api/v1/sites/{slug}/conditions/photo-url` | Approved user. Admin: inactive too. | `{contentType}`: `image/jpeg`, `image/png`, `image/webp`, `image/heic` or `image/heif` | `{path, signedUrl}`: a one-use signed upload URL in the private bucket `site-condition-photos` (15 MiB), key `<userId>/<uuid>.<ext>`. | 400 `Invalid report.`, `Choose a JPEG, PNG, WebP or HEIC photo.`. 404. 500 when the URL cannot be made. |
| `POST /api/v1/sites/{slug}/conditions` | Approved user. Admin: inactive too. | `{category, latitude, longitude, severity?, description?, reporterName?, reporterPhone?, assetId?, inspectionOrderId?, photoPath?}`. `category`: `fallen_tree`, `missing_sign`, `damaged_asset`, `flooding`, `trail_erosion`, `litter`, `suspicious_activity` or `other`. `severity`: `low`, `medium`, `high` or null. Text limits: description 2000, name 120, phone 40. `assetId` must be an asset of the site. `inspectionOrderId` must be a `standing` work order of the site. `photoPath` must be a key in the folder of the caller, and the file must exist. | The new condition with status `reported` (US 10.0.2). It does not make a work order. | 400 `Invalid report.`, `Choose what the problem is.`, `Drop a pin on the map, or enter a latitude and longitude.`, `Severity must be low, medium or high.`, a length message, `The asset is not valid.`, `That asset is not on this site.`, `That inspection order is not on this site.`, `The photo did not save. Try again.`. 404. |
| `GET /api/v1/org/conditions?site=&severity=&status=` | Approved admin | All filters optional. `site` is a slug. | `SiteCondition[]` of every site, newest first. One page of at most 1000 rows (US 10.0.3). | 403 `Only an organization admin can do this.`. 400 for an unknown severity or status. 404 for an unknown site. |
| `PATCH /api/v1/org/conditions/{id}` | Approved admin | `{severity?, status?}`, at least one. `severity`: `low`, `medium`, `high` or null. `status`: `reported`, `reviewed`, `in_work_order` or `resolved`. A status can skip a step but cannot go back. | The updated condition. It sets `reviewed_by` and `reviewed_at`. | 403 as above. 400 `The condition id is not valid.`, `The body must be an object.`, `Send a severity or a status.`, a value message. 404 `Condition not found.`. 409 `A <from> condition cannot move back to <to>.`, or `The condition changed while you were reviewing it. Reload and try again.` |
| `GET /api/v1/org/work-orders?site=` | Approved admin | `site` (optional slug) | `WorkOrder[]`, newest first: `{id, siteId, siteSlug, siteName, assetId, kind, title, locationNote, targetDate, estimatedHours, skillsNeeded, status, audience, conditionIds, assignments, inspectionVisits, createdAt}`. `inspectionVisits` is `[{id, observedAt, category}]`, newest first, for a `standing` order; it is `[]` for other kinds (US 10.0.1). `assignments` is `[{id, personId, memberNo, displayName, assignedBy, status, completedConditionIds, reportNote, photoUrl, reportedAt, confirmedAt}]`; `assignedBy` is null for a self-pick. Deleted orders are left out. One page of at most 1000 rows. | 403 as above. 404 for an unknown site. |
| `POST /api/v1/org/work-orders` | Approved admin | `{siteSlug, title, locationNote?, kind?, targetDate?, estimatedHours?, skillsNeeded?, assetId?, conditionIds?}`. `title` is required. `title` and `locationNote` are at most 500 characters. `kind`: `repair` (default), `standing` or `education`. A `repair` order needs `targetDate` (`YYYY-MM-DD`), not before today in Edmonton. A `standing` order has no end date, so `targetDate` may be omitted. It must not send a target date, asset, hours, skills or condition ids (US 10.0.1). `estimatedHours`: 0 to 9999. `skillsNeeded`: at most 20 items of 1 to 50 characters. `assetId` must be an asset of the site. `conditionIds`: at most 50; each one must be at the same site, not resolved and not in another order (US 10.0.4, 10.0.5). | The new order. Each linked condition gets `work_order_id` and status `in_work_order`. When a link fails, the route deletes the order and puts back the old statuses. | 403 as above. 400 `Choose a site.`, `A standing inspection order has no target date, asset, hours, skills or linked conditions.`, a field message, `Condition #<id> was not found.`, `Condition #<id> is at another site. ...`, `Condition #<id> is already resolved.`, `Condition #<id> is already in work order #<n>.`. 404 for an unknown site. 409 `A condition was linked to another order meanwhile. Nothing was saved.` |
| `PATCH /api/v1/org/work-orders/{id}` | Approved admin | `{audience}` sets `everyone` or `assigned`. Any other body edits an open order: `{title, locationNote?, targetDate?, estimatedHours?, skillsNeeded?, assetId?}`. `title` is required; `targetDate` is required for a repair or education order and cannot be in the past in Edmonton. The site, kind and linked conditions do not change. | `{audience}` or `{id, updated: true}`. | 400 for invalid input. 403. 404 for an unknown or deleted order. 409 `Reopen the work order before you edit it.` or `The work order is not open.` |
| `DELETE /api/v1/org/work-orders/{id}` | Approved admin | None. Only a completed order. | `{id, deleted: true}`. It unlinks the conditions and sets them to `reviewed`, clears `resolved_photo_path`, then sets `deleted_at`. The row, assignments, work parties and time entries stay, so the volunteer-hours report still shows the recorded time. | 403. 404. 409 `Close the work order before you delete it.` |
| `POST /api/v1/org/work-orders/{id}/close` | Approved admin | None. | `{id, status: 'closed'}`. In one transaction it sets the order closed, sets every linked condition resolved with `resolved_photo_path`, and sets each `reported_done` assignment confirmed. The close needs a report with a stored after photo and every linked task checked. | 403. 404. 409 `The work order is already closed.`, `The work order is not open.`, `Still clocked in: <names>. Clock out first.`, `A person must report the work done with an after photo before you close the order.`, `Check every linked task before you close the order. Not done: #<ids>.`, `A completion report with an after photo is needed before you close the order.` or `The after photo is missing. Ask the person to report the work again.`. 400 when the database close function refuses the evidence. |
| `POST /api/v1/org/work-orders/{id}/reopen` | Approved admin | None. | `{id, status: 'open'}`. Clears `closed_at` and sets confirmed assignments back to `assigned`. Conditions stay resolved. | 403. 404. 409 `The work order is not closed.` |
| `GET /api/v1/org/work-orders/{id}/assignments` | Approved admin | None. | `WorkOrderAssignment[]`: `{id, personId, memberNo, displayName, assignedBy, status, completedConditionIds, reportNote, photoUrl, reportedAt, confirmedAt}`. `assignedBy` is null for a self-pick. | 403. 404. |
| `POST /api/v1/org/work-orders/{id}/assignments` | Approved admin | `{personId}`. The person must exist and must not be merged. | The updated assignment list. A second add of the same person changes nothing. | 400 `Choose a person.`. 403. 404 `Person not found.` or the order. 409 for a completed order. |
| `DELETE /api/v1/org/work-orders/{id}/assignments?personId=` | Approved admin | `personId` in the query. | The updated assignment list. | 400 `Choose a person.`. 403. 404. 409 for a completed order. |
| `POST /api/v1/work-orders/{id}/pick` | Approved user | None. | `{id, status, alreadyPicked}`. Adds the caller's person to an order with `audience = 'everyone'`; several people can pick one order. An `assigned` order is refused. | 403 `Your account is not linked to a person. Ask an admin.` or `This work order is only for the people an admin assigned.`. 404. 409 `The work order is not open.` |
| `POST /api/v1/work-orders/{id}/report-done` | Approved user who is assigned or picked the order | `{completedConditionIds?, note?, photoPath}`. Each condition id must belong to the order. The note is at most 2000 characters. `photoPath` is required, must be in the caller's folder in `site-condition-photos`, and must name a file in the bucket. | `{id, status: 'reported_done'}`. The order stays open; only an admin can close it. | 400 `A task is not part of this work order.`, `Add an after photo before you report the work done.`, or a note or photo message. 403 `Your account is not linked to a person. Ask an admin.` or `You are not assigned to this work order.`. 404. 409 `The work order is not open.` or `The admin already confirmed this work order.` |
| `GET /api/v1/work-orders` | Approved user (steward or admin) | None | `ClockedWorkOrder[]`, newest first: `{id, siteSlug, siteName, kind, title, locationNote, targetDate, runningEntry, totalMinutes, audience, tasks, assignments, myAssignment}`. Only `status = 'open'` and not deleted, at an active, unarchived site (`is_active` true or null). An `assigned` order is returned when the caller's person is on it, or when the caller still has a running clock on it. `runningEntry` is the caller's open `WorkOrderClockEntry` or null. `totalMinutes` is the caller's completed minutes on the order. `tasks` is `[{id, category, description}]` from the linked conditions. `assignments` is `[{personId, displayName}]` only: other people's notes, member numbers, signed photos and the assigning account id are not returned. `myAssignment` is the caller's own full row or null. No admin fields (US 11.0.3, `feat/org-work`). One page of at most 1000 orders. The API reads all pages of the caller's time entries before it calculates totals, finds running entries and decides which orders to return. | 401, 403. |
| `POST /api/v1/work-orders/{id}/clock-in` | Approved user | None | `WorkOrderClockEntry`: `{id, workOrderId, clockedInAt, clockedOutAt, minutes}`. The server keeps the time and `minutes` is null while the clock runs. It is idempotent: an existing open entry is returned and no row is inserted (US 11.0.3). | 400 `The work order id is not valid.`. 404 `Work order not found.` for an unknown order, an archived or inactive site, or an assigned-only order the caller is not on. 409 `The work order is not open.`, `You reported this work done. An admin must reopen it before you can clock in again.` or `An admin completed this work order.`. 500. |
| `POST /api/v1/work-orders/{id}/clock-out` | Approved user | None | The updated entry with `clockedOutAt` and `minutes`, rounded to the nearest whole minute and at least 0 (US 11.0.3). An existing clock can still be stopped if its site is archived or made inactive. | 400 `The work order id is not valid.`. 409 `You are not clocked in on this work order.` or `The clock is not running. Reload and try again.`. 500, which the page shows as `The time was not saved.` |
| `GET /api/v1/org/volunteer-hours?start=&end=` | Approved admin | Required ISO dates (`YYYY-MM-DD`), with end on or after start. Both dates are inclusive in Edmonton. The report assigns each shift to its clock-in date and counts its full duration if completed. | `{startDate, endDate, totalMinutes, completed, running}`. Both lists include `userId` (the volunteer's Auth UUID from `work_order_time_entries.user_id`), `personName`, `workOrderId`, `workOrderTitle` and `siteName`. Completed rows group shifts by `userId` and work order and include `minutes`. Running rows include `clockedInAt` and `elapsedMinutes` for open clocks that started in the selected range. Only completed rows contribute to `totalMinutes` (US 13.0.1). | 400 for a missing, invalid or reversed date. 401 without a session. 403 for an unapproved or non-admin account. 500 `Something went wrong.` if a time entry or volunteer name query fails. |

#### Work parties (US 11.0.1)

These routes use the [PoC work party migration](proposed-work-party-schema.md). An organization admin
must be an approved app admin with a membership for the work order's site organization.

| Method and path | Caller | Result |
|---|---|---|
| `GET /api/v1/org/work-parties` | Approved admin | `{schedulableOrderIds, parties}`. The IDs are open repair orders at active, unarchived sites of the caller's organizations. The parties include past parties of the caller's organizations. The route returns two empty lists before the organization membership or work party table is available, or if the admin has no organization. |
| `GET /api/v1/org/work-orders/{id}/work-parties` | Organization admin | `{title, siteName, certificates: [{id, name}]}` for a schedulable order. Each certificate type belongs to the order's organization. |
| `POST /api/v1/org/work-orders/{id}/work-parties` | Organization admin | `{id}` of the saved party. The party, roles and certificate links save in one transaction. |
| `GET /api/v1/work-parties` | Approved user | Parties that have not ended on open repair orders at active, unarchived sites. The parties are sorted by start time, then ID. The route returns an empty list before the work party table is available. |
| `POST /api/v1/work-parties/{id}/sign-up` | Approved user (session only, not a personal access token) | Body `{role}`. Returns `{partyId, role, signedUp: true}`. The `sign_up_for_work_party_role` database function locks the role, checks that the party is still open, checks the caller's approved certificates on the party's Edmonton date with the same rules as `checkRoleCertifications`, and checks the open spots. It also refuses an assigned-only work order when the caller's person is not on its assignment list: 403 `This work order is only for the people an admin assigned.`. A missing certificate gives 403 and names it. A full role or a closed party gives 409. An unknown role gives 404. A repeated sign-up returns success and adds no row (US 11.0.2). |

A party has `{id, workOrderId, startsAt, endsAt, meetingPoint, hazardBriefing, roles}`.
The start and end are ISO timestamps. Each role has `{role, openSpots, signedUp, certificates: [{id, name}]}`.
`openSpots` is the scheduled spots minus the sign-ups, never below 0. `signedUp` is true for a role
the caller holds. Other volunteers' IDs are not returned.

Send `{startsAtLocal, endsAtLocal, meetingPoint, hazardBriefing, roles}` to schedule. Each local
time has the form `YYYY-MM-DDTHH:mm` in Edmonton. The end must be after the start. The meeting
point and hazard briefing are required and limited to 240 and 1000 characters. Each role has
`{role, spots, certificateTypeIds}`. Use each role key at most once from `leader`, `first_aider`,
`chainsaw_operator`, and `general_labourer`. Each role has 1 to 9999 spots and up to 50 distinct
certificate type IDs. The First Aider role requires at least one certificate type.

Invalid input and certificate types from another organization return 400. Missing approval or
membership returns 403 and an unknown order returns 404. An order that cannot host a party, or
a second party for the same order and Edmonton start date, returns 409.

### 2. Server actions

Issue #379 moves the query functions into domain modules in `webapp/utils/supabase/`.
`queries.ts` keeps the same function and type exports for one sprint after merge.
The webapp callers and their test mocks import the domain modules directly. The tables below
keep the temporary public import path for other branches. The function bodies are in these files:

| Module | Functions |
|---|---|
| `sites.ts` | Site reads and writes, counties, protected areas, boundaries and site page fields |
| `reports.ts` | Reports, answers, report ownership, archive and delete |
| `media.ts` | `insertInspectionAttachments`, `insertHomepageImageUpload`, `updateAttachmentMetadata` |
| `forms.ts` | `getQuestionResponseType`, `getQuestionsOnline`, `getDateOfVisitQuestionId` |
| `tracks.ts` | `getGpxTracksBySite`, `getGpxTrackPoints`, `getGpxTracksForMap`, `getSiteVisits` |
| `users.ts` | `getCurrentUserUid`, `isSteward` |
| `statistics.ts` | `getTotalInspectionCount`, `getLastInspectionDate`, `getSirSummary`, `getNaturalnessDistribution`, `getTopSitesDistribution` |

Each domain module declares its server actions with `'use server'`. The re-export module has no
`'use server'` directive. Caller checks, arguments, results and error messages stay the same.
See [Query modules](software-design.md#query-modules-379).

A server action is an exported function in a `'use server'` file. The page calls it directly, but
it is still a public HTTP endpoint, so the caller check must run on the server. The helpers below
read the caller with `supabase.auth.getUser()`, never from an argument. On `sprint-4` the two
general helpers are in one server-only file, `utils/auth-checks.ts`, and the action files import
them. The older copies `isApprovedAdmin()` and `getAdminUserId()` are gone. An action in
`admin-actions.ts`, `steward-actions.ts` or `kml-import-actions.ts` catches the thrown message and
returns its error object or an empty list, as before.

| Helper | File | Rule | On failure |
|---|---|---|---|
| `requireApprovedAdmin(message)` | `utils/auth-checks.ts` | Approved admin. Returns `{userId}`. | Throws the message. The default is `Only admins can edit sites.`. `form-actions.ts` passes `Only admins can edit the form.`. |
| `requireApprovedCaller(message)` | `utils/auth-checks.ts` | Approved user. Returns `{userId, isAdmin, email}`. | Throws the message. The default is `You must be signed in to view site boundaries.`. The read actions pass `Only approved users can view this data.`. |
| `requireReportWriter(responseId, message)` | `utils/supabase/reports.ts` | Approved user who owns the report, or an approved admin. The report must not be archived. Returns `{userId, isAdmin, email, siteId, createdAt}`. | Throws the message, or `A valid report ID is required.`. The default message is `You are not allowed to change this report.`. `getFormResponseById` passes `You are not allowed to view this report.`. |
| `requireApprovedTrackReader()` | `utils/supabase/tracks.ts` (not exported) | Approved user with role `steward` or `admin`. Returns `{isAdmin, userId}`. Used by the GPX track reads. It drops the visit details of an archived report for a steward, because archived reports are admin-only. | Throws. |
| `getCaller()` | `utils/site-priority-actions.ts` (not exported) | Approved user. Returns `{id, isAdmin}`. | Returns `null`. `saveSitePriorityScores` then returns `Only an Admin can change the scores.`. |
| `requireCaller()` | `lib/api/v1/server/auth.ts` | Approved user, for every `/api/v1` route. See [REST API v1](#1a-rest-api-v1-apiv1). | Throws an `HttpError` (401 or 403). |

`getAdminAccessTerms` and `saveAccessTerms` in `utils/access-terms-actions.ts` check for an
approved admin before using the service role. The save calls the atomic
`publish_access_terms` function with the version the editor read and the authenticated admin's
ID. The API and editor use `version`, the integer version rather than a row ID. The action trims each term and refuses text longer than 20,000 characters. A term that the database refuses for length gets the same length message. The editor page shows the name or email of the editor (from `auth.admin.getUserById` after the admin check, or "Unknown administrator" when the lookup fails) and the publication time in Edmonton time. A successful save revalidates `/admin/access-terms`, so the page shows the new editor and time. A conflicting edit asks the admin to reload. A network error can leave the result unknown;
the editor asks for a reload rather than claiming that the save failed.

`submitAccessRequest` in `lib/accessRequestSubmission.ts` is a server-only helper for the pending
access-request route. It checks the applicant's session, requires both terms and the version the
form showed, and calls the `submit_access_request` transaction. The transaction also refuses an
email that is not the email of the account. It returns
`TERMS_CHANGED` when the active version differs. The route and OAuth form use it.
It accepts only the five access reasons in issue #306 and requires details for Other. It needs a
signed-in applicant; the email sign-up flow still needs its own integration.

"No caller check" means that the action has no check of its own. Only the
[middleware](#middleware) stands in front of it. GitHub issue #251 listed 13 read actions in
`queries.ts` with no caller check. [PR #259](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/259)
added a check to each of them, changed `isSteward` and `getFormResponseById`, and deleted
`addSiteInspection`. Issue #251 is closed, and the fix is on `main` since #284. `getSitesOnline`
was not on the #251 list but the browser calls it, so it checks the caller too.
[PR #279](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/279) (issue #268) moved the
PDF-only reads out of `queries.ts` into `webapp/lib/pdf/reportQueries.ts`, a server-only module
that is not a server action (see
[Server-only report reads](#server-only-report-reads-webapplibpdfreportqueriests)), and made
`getNextFormInspectionNumber` private. No exported function in `queries.ts` on `main` reads data
without a caller check: each one calls `requireApprovedAdmin`, `requireApprovedCaller` or
`requireReportWriter` first, or reads with the signed-in client under RLS (`getCurrentUserUid`,
`getSitePageFields` and `getSiteLinks`). Unless the table says otherwise, an action throws an
`Error` with the database message when a query fails.

#### Site inspection reports (`webapp/utils/supabase/queries.ts`)

| Action | Caller check | Input | Returns | Errors |
|---|---|---|---|---|
| `addSiteInspectionReport` | `requireApprovedCaller` | `siteId`, `inspectionDate` in `YYYY-MM-DD`, no later than today in Edmonton | `{id}` of the new inactive `form_responses` row. `user_id` is the caller. The ID lets the form save answers and files before publication. | `Only approved users can submit reports.`, `This site is not accepting new reports.` (archived or deactivated site), and invalid or future visit dates. |
| `completeSiteInspectionSubmission` | `requireApprovedCaller`, report owner | `responseId` | Publishes the owner's inactive, unnumbered, unarchived submission. Returns `{inspectionNo}`. The number uses the saved visit year and the next number for that year from `get_max_inspection_number`. | `You are not allowed to change this report.` when the caller cannot publish that submission. A missing or invalid visit date also blocks publication. |
| `uploadSiteInspectionAnswers` | `requireReportWriter` for each `response_id` | A list of `{response_id, question_id, obs_value, obs_comm, is_hidden}` | The insert result. | `You are not allowed to change this report.` |
| `insertInspectionAttachments` | `requireReportWriter` for each `response_id` | A list of attachment rows | The insert result. | `You are not allowed to change this report.` (also for a `null` `response_id`), `The photo storage key is not valid.` (the key is not in the folder of that site, report and question, or `site_id` does not match the report). |
| `rollbackSiteInspectionSubmission` | `requireReportWriter` | `responseId` | Nothing. Deletes the attachments, answers and unfinished report, then the S3 objects of the attachments. | `You are not allowed to change this report.` after publication or when the report is more than 30 minutes old. |
| `updateSiteInspectionAnswers` | `requireReportWriter` | `responseId`, a list of answers, `inspectionDate` | The inserted rows. One call to `replace_report_answers` sets the date, deletes the old answers and inserts the new ones in one transaction (#411). | `You are not allowed to change this report.` |
| `updateAttachmentMetadata` | `requireApprovedCaller`, then `requireReportWriter` on the report of the attachment | `attachmentId`, `{caption?, identifier?}` | Nothing. | `You are not allowed to change this report.` |
| `setFormResponseActive` | `requireApprovedAdmin` | `responseId`, `isActive` | Nothing. Archived reports do not change. | `Only admins can edit sites.` |
| `getSiteInspectionReportDeleteImpact` | `requireApprovedAdmin` | `responseId` | `{responseId, inspectionNo, inspectionDate, siteName, answerCount, attachmentCount}` | `Only approved admins can manage reports.`, `A valid report ID is required.`, `Site Inspection Report not found.` |
| `archiveSiteInspectionReport` | `requireApprovedAdmin` | `responseId` | `{responseId, archivedAt}`. Hides the report. Its answers and images stay. | The same first two messages, or the database message (no report, or already archived). |
| `restoreSiteInspectionReport` | `requireApprovedAdmin` | `responseId` | `{responseId}` | The same first two messages, or the database message (no report, or not archived). |
| `permanentlyDeleteSiteInspectionReport` | `requireApprovedAdmin` | `responseId` | `{impact, storageCleanupComplete}`. The database delete runs first, then the S3 delete. An S3 failure is logged and gives `storageCleanupComplete: false`. | The same first two messages, or the database message (no report, or not archived). |
| `getArchivedSiteInspectionReports` | `requireApprovedAdmin` | None | A list of `{id, inspectionNo, inspectionDate, createdAt, isActive, archivedAt, siteId, siteName, submitterId, submitterName}`, newest archive first. | `Only approved admins can manage reports.` |
| `getFormResponsesBySiteAdmin` | `requireApprovedAdmin` | `siteName` | The reports of the site that are not archived, active and inactive, with `is_active`. | `Only admins can edit sites.`, `Site not found`. |
| `getAllSiteReports` | `requireApprovedCaller` | None | A list of `SiteReportSummary`: active reports that are not archived, with site and submitter. It reads in pages of 1000 rows until a short page, so no report past the first 1000 is cut off. | `Sign in to view inspection reports.` |
| `getAllSiteReportsPage` | `requireApprovedCaller` | URL query string with optional `page`, `sort`, `q`, `site`, `steward`, `from`, and `to`. | `{items: SiteReportSummary[], page, pageSize: 20, total}` for the classic all-reports page. Includes active, unarchived reports across all sites. | `Sign in to view inspection reports.` or a database error. |
| `getSiteReportPage` | `requireApprovedCaller` | Positive integer `siteId` and URL query string with optional `page`, `sort`, `steward`, `from`, `to`, and `report`. | `{items: FormResponse[], page, pageSize: 20, total, linkedReport: FormResponse or null}` for the classic site page. Only the owner or an admin receives hidden answers. | `Only approved users can view this data.`, `Site not found` for an invalid ID, or a database error. |
| `getSiteReportStats` | `requireApprovedCaller` | Positive integer `siteId`. | `{reportCount, average: number or null, text}`. Counts active, unarchived reports on the visible site. The average uses naturalness scores that the caller can see. | `Only approved users can view this data.`, `Site not found` for an invalid ID, or a database error. |
| `getFormResponsesBySite` | `requireApprovedCaller` | `siteName`, and an optional `{includeInactive}` | The active reports of the site that are not archived. `includeInactive: true` is admin-only and returns the disabled and unpublished reports; a steward who sends it gets `Only approved users can view this data.` A PDF export sets this flag on the server from the caller's role (#525). Owners and admins receive all answers. Other approved stewards do not receive answers with `is_hidden: true`. | `Only approved users can view this data.`, `Site not found` |
| `getFormResponseById` | `requireReportWriter`: the owner of the report or an approved admin, never an archived report | `responseId` | The answers of the report as `{questionId: value}`. | `You are not allowed to view this report.` (signed out, not approved, another user's report, archived or missing report), `A valid report ID is required.` |
| `getHiddenQuestionIdsByResponseId` | `requireReportWriter`: the owner of the report or an approved admin, never an archived report | `responseId` | The unique question ids whose answers have `is_hidden: true`. | `You are not allowed to view this report.`, `A valid report ID is required.` |
| `getResponseOwnerId` | `requireApprovedCaller` | `responseId` | The `user_id` of a report that is not archived, or `null`. | `Only approved users can view this data.` |
| `getSiteIdForResponse` | `requireApprovedCaller` | `responseId` | The `site_id` of a report that is not archived, or `null`. | `Only approved users can view this data.` |
| `getQuestionResponseType` | `requireApprovedCaller` | None | `{question_id, obs_value, obs_comm}` for each active question. | `Only approved users can view this data.` |
| `getQuestionsOnline` | `requireApprovedCaller` | None | The active questions with their options and sections. | `Only approved users can view this data.` |
| `getDateOfVisitQuestionId` | `requireApprovedCaller` | None | The id of `Q21_Date_Of_Visit`, or `null`. | `Only approved users can view this data.` |
| `getTotalInspectionCount` | `requireApprovedCaller` | None | The count of reports that are not archived. | `Only approved users can view this data.` |
| `getLastInspectionDate` | `requireApprovedCaller` | None | The newest `created_at` of a report that is not archived, or `null`. | `Only approved users can view this data.` |
| `getSirSummary` | `requireApprovedAdmin` | Optional ISO `fromDate` and `toDate`. Both boundaries use `inspection_date` and are inclusive. | `{totalActiveSirs, activeSiteCount, lastInspectionDate, bySite, bySteward, byVisitReason, naturalnessSpread}`. It pages active, unarchived SIRs and their answers. The groups use the Site name, the stored SIR steward name, Q42 for visit reason and Q31 for naturalness. A missing answer has an explicit group. | `Only approved admins can view the active SIR summary.`, invalid or reversed date messages, missing Q31, Q42 or steward-name question messages, or the database message. |
| `getInspectionDetailsOnline` | `requireApprovedCaller` | `namesite` | Rows of the legacy view `sites_detail_fnr_test`. | `Only approved users can view this data.` |

`getSirSummary` also returns `lastRecordDate`, the newest `created_at` timestamp among the matching
active, unarchived SIRs, or `null`. The retained dashboard overview uses one unfiltered result for
its total, latest record, naturalness distribution and top five Sites. The date-filtered summary
below it uses separate results. The overview stays visible for an empty or failed date request.

The action reads answers in sequential batches of 100 report IDs, with up to 1,000 answer rows per
page. An unfiltered load or Clear dates can need dozens of database requests for several thousand
SIRs. If this makes the dashboard slow, consider a database function that uses `GROUP BY` and
keeps the same Admin check and filters.

`addSiteInspection` is deleted. It had no caller and wrote the legacy table `sites_list_fnr` with
the service role.

#### Server-only report reads (`webapp/lib/pdf/reportQueries.ts`)

Server-only module, not a server action. The file starts with `import 'server-only';`, so a build
fails if a client file imports it, and it has no `'use server'`, so Next.js never gives the browser an
action id for these functions. They read with the service role and do not check the caller. The
caller of the module checks first: `POST /api/pdf` allows an approved admin, or an approved steward
who exports one report they submitted, and `queries.ts` calls them only after its own check. Issue #268 moved them here from `queries.ts`.

| Function | Used by | Input | Returns | Errors |
|---|---|---|---|---|
| `getSitesByNames` | `lib/pdf/pdfDataFetcher.ts` | `siteNames` | `{id, namesite, ab_county, ab_counties}[]` | The database message. |
| `getFormResponsesForSiteIds` | `lib/pdf/pdfDataFetcher.ts` | `siteIds`, `keyMap` | Active reports that are not archived, by site. It reads in pages of 1000 rows. | The database message. |
| `getAttachmentsForResponseIds` | `lib/pdf/pdfDataFetcher.ts` | `responseIds` | The attachment rows of the reports, read in chunks of 300 ids and pages of 1000 rows. | The database message. |
| `getAttachmentsByResponseId` | `lib/pdf/pdfDataFetcher.ts`, `rollbackSiteInspectionSubmission` (after `requireReportWriter`) | `responseId` | The attachment rows of the report, with `storage_key`. | The database message. |
| `getReportQuestionKeyMap` | `lib/pdf/pdfDataFetcher.ts`, `getFormResponsesBySite`, `getFormResponsesBySiteAdmin` | None | The ids of `Q31_Naturalness`, `Q32_Natural_Comm` and `Q13_FirstandLastNameForGuests`. The result is cached for the life of the server. A failed lookup is not cached, so the next call tries again. | The database message. |
| `reduceAnswers` | `getFormResponsesForSiteIds`, `getFormResponsesBySite`, `getFormResponsesBySiteAdmin` | The answer rows of one report, the key map ids | The grouped answers, special values, and their hidden flags. Not async, no database read. | None. |

The PDF job calls read actions inside `after()`, when the response is already sent. When the access
token refreshes there, `createClient` in `utils/supabase/server.ts` cannot write the new cookies.
Its `setAll` now skips the write in that case, as in the Supabase SSR template, and the middleware
refreshes the session on the next request.

#### Sites (`webapp/utils/supabase/queries.ts`)

PRs [#160](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/160),
[#162](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/162),
[#163](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/163),
[#167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167). `createSite`, `updateSite`
and `updateSitePageFields` return `{ok: true}` or `{ok: false, error}` instead of throwing, because
a production build of Next.js hides the message of a thrown error.

| Action | Caller check | Input | Returns | Errors |
|---|---|---|---|---|
| `createSite` | `requireApprovedAdmin` | `namesite`, `ab_county`, `protectedAreaId` (default `null`), optional `aboutArea` | `{ok}` or `{ok: false, error}`. Inserts an active site with the trimmed name. | Invalid fields, duplicate site, unavailable county or protected area, or a refused save. |
| `updateSite` | `requireApprovedAdmin` | `id`, `namesite`, `ab_county`, `protectedAreaId` (default `null`), optional `{isActive, aboutArea}` | `{ok}` or `{ok: false, error}`. Updates one unarchived site. | The same as `createSite`, plus an invalid, missing, or archived site. |

`aboutArea` is `{summary, highlights: [{kind, text}], sourceName, sourceUrl, lastChecked}`. A
`null` value in the site detail response uses the bundled content. An empty `summary` in a
saved object hides the description. Highlights use `area`, `habitat`, `wildlife`, `access`,
or `history`. The source link accepts HTTP and HTTPS. The check date is empty or `YYYY-MM-DD`.
| `toggleSiteActive` | `requireApprovedAdmin` | `id`, `is_active` | Nothing. | `Only admins can edit sites.` |
| `getAllSites` | `requireApprovedAdmin` | None | `SiteSummary[]` of the sites that are not archived, active and inactive. | `Only admins can edit sites.` |
| `getSiteByNameAdmin` | `requireApprovedAdmin` | `namesite` | `SiteSummary[]` (0 or 1), archived and inactive sites too. | `Only admins can edit sites.` |
| `findSitesWithName` | `requireApprovedAdmin` | `namesite` | The existing names (archived too) that equal the name, contain it, or are in it, ignoring case. A contained name has at least 4 characters. `[]` for a blank name. | `Only admins can edit sites.` |
| `getSiteSuggestions` | `requireApprovedAdmin` | None | `{name, category}` for each protected area whose name is not a site name, sorted. `category` is `protected_areas.folder`. | `Only admins can edit sites.` |
| `getCounties` | `requireApprovedAdmin` | None | `{id, county}[]` sorted by county. | `Only admins can edit sites.` |
| `getProtectedAreaChoices` | `requireApprovedAdmin` | None | `{id, name, fid, area_type}[]` sorted by name. | `Only admins can edit sites.` |
| `getProtectedAreaBoundaries` | `requireApprovedCaller` | None | A GeoJSON `FeatureCollection` with the county and site status of each area. It reads `protected_areas` with the signed-in client. A user who is not an admin does not get an area whose linked site is inactive. | `You must be signed in to view site boundaries.` |
| `getSiteDeleteImpact` | `requireApprovedAdmin` | `siteId` | `SiteDeleteImpact`, including all counts listed in the site-delete RPC below. | `A valid site ID is required.`, `Site not found.` |
| `archiveSite` | `requireApprovedAdmin` | `siteId` | `{siteId, siteName, archivedAt}`. Hides the site. Nothing else changes. | `A valid site ID is required.`, or the database message (no site, or already archived). |
| `restoreSite` | `requireApprovedAdmin` | `siteId` | `{siteId, siteName}` | `A valid site ID is required.`, or the database message (no site, or not archived). |
| `permanentlyDeleteSite` | `requireApprovedAdmin` | `siteId` | The delete-impact counts from before the delete, plus `photoCleanupPending`. Storage failure leaves retryable jobs and does not report a failed database delete. See [Delete behavior](#delete-behavior). | `A valid site ID is required.`, or the database message (no site, or not archived). |
| `retrySitePhotoCleanup` | `requireApprovedAdmin` | None | `{removed, pending}`. Retries up to 100 queued photos, even after the site is gone. | A queue, reference-check or storage error. |
| `getArchivedSites` | `requireApprovedAdmin` | None | `SiteSummary[]` of the archived sites, newest archive first. | `Only admins can edit sites.` |
| `updateSitePageFields` | `requireApprovedAdmin` | `siteId`, `fields: {fieldKey, value, isVisible}[]` | `{ok}` or `{ok: false, error}`. Upserts one row for each field on `(site_id, field_key)` with `updated_by`. A link field keeps its value. Any other field stores `null`. | `A valid site ID is required.`, `The site page fields are not valid.`, `Unknown site page field: <key>`, `Site page field listed twice: <key>`, `Visibility must be true or false: <key>`, `Links must start with http:// or https://` |
| `getSitePageFields` | No check in the action. It reads with the signed-in client (RLS on `site_page_fields`). | `siteId` | `{fieldKey, value, isVisible}[]` | The database message. |
| `getSiteLinks` | The same as `getSitePageFields`. | `siteId` | `{sapaaWebsiteUrl, iNaturalistUrl}`. A hidden link is `null`. A field with no row gets its default link. | The database message. |
| `getSitesOnline` | `requireApprovedCaller`: approved users only. `/sites` and `UploadImages` call it from the browser. | None | `SiteSummary[]` of the active sites that are not archived. `inspectdate` comes from two embedded reads that each return one row: the newest dated report and the newest undated report of the site, not every report. | The database message. |
| `getSiteByName` | `requireApprovedCaller` | `namesite` | `SiteSummary[]` (0 or 1) of a site that is not archived. | `Only approved users can view this data.`, or the database message. |
| `getCurrentSiteId` | `requireApprovedCaller` | `siteName` | The id of an active site that is not archived. | `Only approved users can view this data.`, or the database message (also when no site matches). |
| `getNaturalnessDistribution` | `requireApprovedAdmin` | None | `{naturalness_score, count}[]` from `get_naturalness_distribution`. | `Only admins can edit sites.` |
| `getTopSitesDistribution` | `requireApprovedAdmin` | None | The five sites with the most reports, `{namesite, count}[]`. | `Only admins can edit sites.` |

#### Other actions in `queries.ts`

| Action | Caller check | Input | Returns | Errors |
|---|---|---|---|---|
| `insertHomepageImageUpload` | `requireApprovedCaller` | A list of homepage image rows | The insert result. `user_id` is the caller. | `Only approved users can upload images.`, `The photo storage key is not valid.` (the key is not `homepage-image-uploads/<site_id>/<caller>/...`). |
| `getCurrentUserUid` | Reads the session of the caller only. | None | The id of the caller, or `undefined`. | The auth message. |
| `isSteward` | `requireApprovedCaller`. It takes no argument and reads the email of the signed-in user, so a caller cannot test other email addresses. | None | `true` when `luperson` has the email of the caller. `false` when the caller has no email. | `Only approved users can view this data.`, or the database error. |

#### Site stewards (`webapp/utils/steward-actions.ts`, #133, US 3.0.2)

| Action | Caller check | Input | Returns | Errors |
|---|---|---|---|---|
| `searchStewards` | `requireApprovedAdmin`. Other callers get `[]`. | `query` | Up to 10 `{id, displayName}` from `people` whose name contains the query. `*` is removed and `%`, `_`, `\` are escaped. | The database message. |
| `assignSiteSteward` | `requireApprovedAdmin` | `siteId`, `personId` | `{success: true}` or `{success: false, error}`. Upserts `site_stewards` with the service-role client. A new assignment replaces the old one. | `Only admins can assign a steward.`, `Invalid site or person.`, `The steward was not assigned. Try again.` (database error; the database message goes to the server log). |
| `getSiteSteward` | No check in the action. Signed-in client: RLS allows approved users only. | `siteId` | `{id, displayName}` or `null` | The database message. |
| `getSitesForSteward` | No check in the action. Signed-in client: RLS allows approved users only. | `personId` | `{siteId, namesite, isActive}[]`. Archived sites are left out. `isActive` is false for a deactivated site. | The database message. |
| `getPersonByAuthUserId` | No check in the action. Signed-in client: RLS allows approved users, and the owner for their own row. | `authUserId` | `{id, displayName}` or `null` | The database message. |

#### User accounts (`webapp/utils/admin-actions.ts`, #144)

Each action uses `supabaseAdmin` (the service role) after `requireApprovedAdmin`.

| Action | Caller check | Input | Returns | Errors |
|---|---|---|---|---|
| `getAllUsers` | `requireApprovedAdmin`. Other callers get `[]`. | None | `{id, email, role, authenticated, accessRejected?, request?, personId?, personLinkUnavailable?, displayName?, memberNo?}[]` read from `app_metadata`, `access_requests`, `person_logins` and the linked `people` row. It calls `auth.admin.listUsers` page by page, 1000 users a page, until a page is not full. `request` (US 5.0.7) is `{fullName, email, phone, reason, otherDetails, status, termsVersion, terms, acceptedAt, createdAt, decidedBy, decidedAt}`. `terms` holds the two accepted terms of that version. `decidedBy` is the deciding admin's email, or `A removed admin` when the login no longer exists. `personId` is the person linked to that login, for the account sheet link (F010, #475). `displayName` and `memberNo` are the linked person's name and permanent member number, when the person has them (F014a, #530). A login with no person has neither field. | Returns `[]` when any user page fails, so the page never shows a part of the list. Throws `Access requests could not load. Try again.` when the `access_requests` read fails. A failed `person_logins` read leaves the person fields out and sets `personLinkUnavailable`. |
| `addUser` | `requireApprovedAdmin` | `{email, password, role?, authenticated?}` | `{success: true}` or `{success: false, error}`. Writes `role` (default `steward`) and `authenticated` (default `false`) to `app_metadata`. | `Only admins can manage user accounts.` or the auth message. |
| `updateUser` | `requireApprovedAdmin` | `{id, email, password?, role, authenticated, accessRejected?}` | First saves the decision (approved, rejected or pending) with `decide_access_request`, then saves the email, role and password in Auth. Approval clears account rejection. Other metadata keys are preserved. | Returns an error for a non-admin, conflicting decisions, self-rejection or a failed decision (`The decision was not saved. Reload and try again.`), and then changes nothing. When only the Auth update fails after a changed decision, it returns `The access decision was saved, but the other changes were not: <message>`. |
| `decideAccessRequest` | `requireApprovedAdmin`. The admin ID comes from the session. | `userId` (UUID), `decision` (`approved` or `rejected`) | `{success: true, alreadyDecided}` from `decide_access_request`. `alreadyDecided` is true when the request and the account already had this decision, so nothing changed. | `Only admins can manage user accounts.`, `User not found.` (bad UUID or `P0002`), `Choose approve or reject.`, `You cannot reject your own account.`, or `The decision was not saved. Reload and try again.` |
| `deleteUser` | `requireApprovedAdmin` | `userId` | `{success: true}` or `{success: false, error}` | `Only admins can manage user accounts.` or the auth message. |

#### Form editor (`webapp/utils/form-actions.ts`)

Each action calls `requireApprovedAdmin` and throws `Only admins can edit the form.` for any other
caller. Then it uses the service-role client. `saveQuestion` and `addQuestion` return their errors
instead of throwing them, because Next.js hides the message of an error thrown by a server action
in production.

The form editor page (`app/admin/form-editor/page.tsx`) calls `fetchFormSections` and
`fetchFormQuestions` once when it opens. Only the newest `fetchFormQuestions` call may set the
questions, so a late response cannot undo a newer change, for example an active toggle.

| Action | Input | Returns | Errors |
|---|---|---|---|
| `fetchFormSections` | None | `{id, title, description, header}[]` | `Failed to load sections: <message>` |
| `fetchFormQuestions` | None | All questions with their active options, by `formorder`. | `Failed to load questions: <message>` |
| `getMaxFormOrder` | None | The highest `formorder`, or 0. | None. A database error gives 0. |
| `saveQuestion` | A `FormQuestion` | `{success: true}` or `{success: false, error}`. Updates the question, then sets removed options inactive, then updates or inserts the other options with their position (these writes run in parallel). Every write is checked, and a failure is logged with `console.error`. The writes are not one transaction, so a failure can leave some options saved. | `The question was not saved. Try again.` (question update) or `Some answer options were not saved. Try again.` (any option write). The form editor shows the message and keeps the editor open. |
| `toggleQuestionActive` | `questionId`, `currentState` | Nothing. Sets `is_active` to the opposite value. | `Failed to update question status: <message>` |
| `addQuestion` | `sectionId`, `{form_question, subtext, question_type, is_required, options, question_key}` | `{success: true}` or `{success: false, error}`. Calls `add_question_atomically`, which inserts the `question_keys` row, the `questions` row at the end of the form, and the options of an `option` or `selectall` question in one transaction. A failure leaves no row behind, so the admin can try again with the same key. | `This question key or one of its options already exists.` (Postgres `23505`) or `The question was not added. Try again.` The form editor shows the message. |
| `reorderQuestions` | `{questionId, questionName, newOrder}[]` | Nothing. | `Failed to update question <id>: <message>` |

#### Protected areas (`webapp/utils/kml-import-actions.ts`, #152, US 6.0.1)

| Action | Caller check | Input | Returns | Errors |
|---|---|---|---|---|
| `importProtectedAreasFromStorage` | `requireApprovedAdmin` | `storagePath`: a `.kml` or `.kmz` file in the `kml-imports` bucket, as `kml-imports/<uploadId>/<file>` | `{success, error?, upserted?, skipped?, warnings?}`. Upserts `protected_areas` on `(folder, fid)` in chunks of 50 with the service-role client. It always removes the staged file and old staged files (more than 24 hours). | `Only admins can import protected areas.`, `The import path is not valid.`, `The uploaded file could not be read from the staging bucket.`, `The file is larger than 50 MB.`, `The file holds no protected areas.`, `The import stopped after <n> of <total> rows.`, a parser message, or `The import failed. Try again, or check the file.` |

#### Login (`webapp/app/login/actions.ts`)

| Action | Caller check | Input | Returns | Errors |
|---|---|---|---|---|
| `login` | None (sign-in) | `FormData` with `email` and `password` | Redirects to `/`. | Redirects to `/error`. |
| `loginGithub` | None (sign-in) | None | Redirects to the GitHub OAuth URL. | Redirects to `/error`. |

No page imports these two actions. The login page uses `webapp/services/auth.ts` in the browser.

#### Delete behavior

A site has two levels of delete (US 2.0.4, [#160](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/160)). `archiveSite` is the default. A site must be archived before `permanentlyDeleteSite` accepts it. A report has the same two levels (US 7.0.8, [#165](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/165)). See [Software Design](software-design.md#delete-archive-by-default-and-an-admin-hard-delete) for the reason.

| Level | Site | Report |
|---|---|---|
| Archive | Sets `sites_pa.archived_at`. The site is hidden from the app. Reports, answers, images and the steward assignment are not changed. `restoreSite` clears it. | Sets `form_responses.archived_at`. The report is hidden and leaves the totals. Answers and images stay. `restoreSiteInspectionReport` clears it. |
| Permanent delete | Deletes the `sites_pa` row, steward assignments, page fields and GPX track rows. In the PoC project, it also deletes site assets, work orders, reported conditions, work order time entries, assignments, work parties, roles, role certificate requirements and sign-ups. Reports, attachments and homepage images stay with `site_id` set to `null`. Answers stay linked to their reports. Steward profiles and all map boundaries stay. After commit, the server removes unshared condition and completion photos. SIR, homepage and GPX storage objects stay. | Deletes the attachments, answers and report in one transaction. Then the server deletes the S3 objects. |

---

### 3. Database RPC functions

A server action or route calls these functions with `supabase.rpc`, using the service-role client
from `createServerSupabase`. Every function is `security invoker`, so it runs with the rights of its
caller, except `decide_access_request` (see Access requests below). The service role bypasses row level security, so the caller must be checked first. The
migrations are the source of truth for the SQL. A person with database access runs each migration
file in the Supabase dashboard for production. Each file is safe to run twice.

"`service_role` only" means that the migration revokes execute from `public`, `anon` and
`authenticated`, so a browser cannot call the function.

**Site delete and archive** (`20261008164223_delete_site.sql`, `20261025000000_fix_site_delete_impact.sql`, `20261111010000_count_poc_site_delete_impact.sql`, and `20261120180000_complete_site_delete_impact.sql`, with `set search_path = ''`).

| Function | Parameters | Returns | Grants | Caller |
|---|---|---|---|---|
| `get_site_delete_impact` | `p_site_id bigint` | `jsonb` with `siteId`, `siteName`, `inspectionCount`, `answerCount`, `attachmentCount`, `homepageImageCount`, `siteStewardCount`, `gpxTrackCount`, `sitePageFieldCount`, `siteAssetCount`, `workOrderCount`, `siteConditionCount`, `workOrderTimeEntryCount`, `workOrderAssignmentCount`, `workPartyCount`, `workPartyRoleCount`, `workPartyRoleCertificateCount`, `workPartyRoleSignupCount`, and `conditionPhotoCount`. Photo counts are distinct paths with no reference outside the site. A missing PoC table gives a count of zero. A missing site gives `null`. `stable`. | `service_role` only. | `getSiteDeleteImpact`. `permanently_delete_site` also calls it. |
| `archive_site` | `p_site_id bigint` | `jsonb` `{siteId, siteName, archivedAt}`. It locks the site row. It raises `P0002` when the site does not exist and an error when the site is already archived. | `service_role` only. | `archiveSite` |
| `restore_site` | `p_site_id bigint` | `jsonb` `{siteId, siteName}`. It raises `P0002` when the site does not exist and an error when the site is not archived. | `service_role` only. | `restoreSite` |
| `permanently_delete_site` | `p_site_id bigint` | The `get_site_delete_impact` result from before the delete. It raises `P0002` when the site does not exist and an error when the site is not archived. It sets `site_id` to `null` on `form_responses`, `attachments` and `homepage_image_uploads`, then deletes the site and queues unreferenced photo paths in the same transaction. | `service_role` only. | `permanentlyDeleteSite` |
| `get_site_delete_photo_paths` | `p_site_id bigint` | `setof text`: original condition, resolution and assignment photo paths. Kept on the server. | `service_role` only. | Impact and permanent-delete functions. |
| `is_site_delete_photo_referenced` | `p_photo_path text, p_excluded_site_id bigint default null` | `boolean`: whether a condition or assignment still references the path, optionally excluding one site. | `service_role` only. | Impact, permanent delete and photo cleanup worker. |
| `guard_site_delete_photo_reuse` | None (trigger) | `trigger`: rejects queued/completed paths with `23514`; a conflicting site lock returns `PT409` without waiting. `security invoker`, empty search path. | `service_role` only; browser writes to the two photo tables must stay revoked. | Photo writes to `site_conditions` and `work_order_assignments`. |

The service-role-only helpers `get_site_delete_photo_paths(bigint)` and
`is_site_delete_photo_referenced(text, bigint default null)` read original condition photos,
resolved condition photos and work order assignment photos. Paths are not part of the browser
impact result. `site_photo_cleanup` has RLS with no browser policies. A row is queued only when
no reference survives the delete. The worker checks references again before using the Storage
API on `site-condition-photos`. Referenced photos are retained and their jobs are marked
completed, so they do not keep the queue pending forever. Mixed batches mark both retained
and removed jobs complete after the storage request succeeds. A failed reference check,
storage request or progress write leaves the affected batch pending for retry. Completed jobs
retain their paths as tombstones. Photo-write triggers take the site and path
locks and reject reuse of a queued or completed path. This prevents a late report from linking
to a file that cleanup removes. The trigger stays `security invoker`: all photo-table writes
must use the service role after API authorization. Status-only updates with unchanged photo
paths and links need no new lock. For a changed photo or link, `FOR KEY SHARE NOWAIT` avoids
waiting behind a site delete while the caller holds a child row. A conflict aborts that write
with `PT409`; close/delete RPCs and the photo writers return HTTP 409 so the caller can retry.
`createSiteCondition` and `reportWorkOrderDone` map the specific photo-reuse `23514` message to
HTTP 400: **This photo belongs to a deleted site. Upload a new photo.** Other check violations
remain server errors. Linking conditions in `createWorkOrder` uses the same error mapping:
a site-lock conflict returns 409 after the just-created work order is removed. Cleanup
failures after a committed delete are logged with the site ID
and original error, while the result still reports pending cleanup. All archive operations
keep photos and create no jobs.

**Site inspection report archive and delete** (`20261009000000_archive_site_inspection_reports.sql`,
`set search_path = ''`).

| Function | Parameters | Returns | Grants | Caller |
|---|---|---|---|---|
| `get_site_inspection_report_delete_impact` | `p_response_id bigint` | `jsonb` `{responseId, inspectionNo, inspectionDate, siteName, answerCount, attachmentCount}`. `null` when the report does not exist. `stable`. | `service_role` only. | `getSiteInspectionReportDeleteImpact`. `permanently_delete_site_inspection_report` also calls it. |
| `archive_site_inspection_report` | `p_response_id bigint` | `jsonb` `{responseId, archivedAt}`. It raises `P0002` when the report does not exist and an error when the report is already archived. | `service_role` only. | `archiveSiteInspectionReport` |
| `restore_site_inspection_report` | `p_response_id bigint` | `jsonb` `{responseId}`. It raises `P0002` when the report does not exist and an error when the report is not archived. | `service_role` only. | `restoreSiteInspectionReport` |
| `permanently_delete_site_inspection_report` | `p_response_id bigint` | The delete-impact object plus `storageKeys`, the S3 keys of the deleted attachments. It raises `P0002` when the report does not exist and an error when the report is not archived. All deletes run in one transaction. | `service_role` only. | `permanentlyDeleteSiteInspectionReport`, which then calls `deleteObjectsByKeys` |

**Form editor** (`20261012000000_add_question_atomically.sql`, `set search_path = ''`, #273).

| Function | Parameters | Returns | Grants | Caller |
|---|---|---|---|---|
| `add_question_atomically` | `p_section_id bigint, p_form_question text, p_subtext text, p_question_type text, p_is_required boolean, p_question_key text, p_category text, p_comment boolean, p_obs_value boolean, p_obs_comm boolean, p_options text[]` | `bigint`: the new `questions.id`. Inserts the `question_keys` row (`definition` null), the `questions` row (`is_active` true, `autofill_key` null, `formorder` the highest plus 1) and one `question_options` row for each entry of `p_options`, with its 0-based index as `position`. All three inserts run in one transaction. `addQuestion` works out the other values: `p_category` is the first digit of the `(Q<n>)` number in the title, `p_comment` is true for a `text` or `image` question, `p_obs_value` and `p_obs_comm` are true for the answer columns that the type uses (both for `option` and `selectall`) and null otherwise, and `p_options` is empty unless the type is `option` or `selectall`. | `service_role` only. | `addQuestion` |

**Report edits** (`20261106020000_replace_report_answers_atomically.sql`, `set search_path = ''`, #411).

| Function | Parameters | Returns | Grants | Caller |
|---|---|---|---|---|
| `replace_report_answers` | `p_response_id bigint, p_inspection_date date, p_answers jsonb` | `setof answers`: the inserted rows. It sets the report date, deletes its answers and inserts `p_answers` in one transaction. It raises `P0002` when the report is missing or archived. | `service_role` only. | `updateSiteInspectionAnswers` |

**Access requests** (`20261113000000_decide_access_requests.sql`, `set search_path = ''`, US 5.0.7).
`decide_access_request` is `security definer`, because it must update `auth.users`, which the service
role cannot write with plain SQL. Every object in it is schema qualified, and only `service_role`
can execute it.

| Function | Parameters | Returns | Grants | Caller |
|---|---|---|---|---|
| `decide_access_request` | `target_user_id uuid, decision text, admin_user_id uuid` | A table of `(request_status text, decided_at timestamptz, already_decided boolean, has_request boolean)`. `decision` is `approved`, `rejected` or `pending`. It locks the account and the request, then sets the request `status` and the `authenticated` and `access_rejected` flags in one transaction. A changed approval or rejection sets `decided_by` and `decided_at`; the same status keeps the first values. `pending` clears both. It returns early with `already_decided` only when the request and the flags already match. It raises `22023` for another decision or a null admin, `42501` when `admin_user_id` is not an approved admin, and `P0002` when the account does not exist. | `service_role` only. | `decideAccessRequest`, `updateUser` |

**Totals and numbers** (`set search_path = public`). The report archive migration redefines the
first three functions so that archived reports are not counted.

| Function | Parameters | Returns | Grants | Caller |
|---|---|---|---|---|
| `get_naturalness_distribution` | None | A table of `(naturalness_score text, count bigint)`, from the answers to `Q31_Naturalness` of active reports that are not archived. `stable`. | `authenticated` and `service_role`. `20261011010000_revoke_public_execute_on_dashboard_functions.sql` revokes execute from `public` and `anon`. `authenticated` keeps it, because the StewardLog admin dashboard calls the function with the anon key client after sign-in. | `getNaturalnessDistribution`; StewardLog `DashboardScreen.tsx` and `AnalyticsScreen.tsx` |
| `get_top_sites_distribution` | None | A table of `(namesite text, count bigint)`: the five sites with the most active reports that are not archived. `stable`. | The same as `get_naturalness_distribution` (`20261011010000_revoke_public_execute_on_dashboard_functions.sql`). | `getTopSitesDistribution`; StewardLog `DashboardScreen.tsx` and `AnalyticsScreen.tsx` |
| `get_distinct_inspected_site_count` | `p_user_id uuid` | `bigint`: the number of distinct sites in the active reports of the user that are not archived. `stable`. First made by `20261005000000_profile_distinct_site_count.sql`. | `service_role` only. `20261011000000_revoke_public_execute_on_report_functions.sql` revokes execute from `public`, `anon` and `authenticated`. | `GET /api/profile` (see [User Model](user-model.md#inspection-counts)) |
| `get_max_inspection_number` | `p_year integer` | `integer`: the highest number after `<year>-` in `form_responses.inspection_no`, compared as a number. 0 when the year has no report. Archived reports count, so a number is never used twice. `stable`. Made by `20261009130000_get_max_inspection_number.sql`. | `service_role` only, by the same `20261011000000` migration. | `getNextFormInspectionNumber` |

`get_naturalness_distribution` and `get_top_sites_distribution` are `security invoker`, so row
level security still applies to an `authenticated` caller.

**Triggers.** `create_person_for_new_user()` (`security definer`, `set search_path = ''`) runs after
an insert on `auth.users` and adds a `people` row. `set_updated_at()` sets `updated_at` on `people`
and `socials`. Execute on `create_person_for_new_user()` is revoked from `public`, `anon` and
`authenticated`.

---

### 4. Access matrix

This matrix shows who can read and write each table and bucket through Supabase. It is built from
the policies and grants in `webapp/supabase/migrations/`. Read it with the
[middleware](#middleware) and the [server action checks](#2-server-actions): the app gives an
unapproved user no page and no action, but a direct call to the Supabase REST API with the user's
token is limited only by this matrix.

Roles:

- **anon:** a request with no session.
- **Unapproved:** signed in, `app_metadata.authenticated` is not `true`.
- **Approved:** signed in and approved, any role.
- **Owner:** the user that the row belongs to (`auth_user_id`, `person_id`, `user_id` or `created_by`).
- **Admin:** approved and `app_metadata.role` is `admin`.
- **Service role:** the server with `SUPABASE_SECRET`. It bypasses row level security. Only server
  code uses it.

Every table below has row level security on. "None" means no policy allows it.

| Table or bucket | anon | Unapproved | Approved | Owner (extra) | Admin (extra) | Service role | Source |
|---|---|---|---|---|---|---|---|
| `people` | None (revoked) | Read own row | Read all | Update own row: `display_name`, `skills`, `focus_areas` only. An unapproved owner can also do this. | None | All | `20261004000000`, `20261010000100` |
| `socials` | None (revoked) | Read own row | Read all | Insert and update own row (not `updated_at`) | None | All | `20261005010000`, `20261010000100` |
| `site_stewards` | None (revoked) | None | Read all | None | None. `assignSiteSteward` writes with the service role. | All | `20261004000000`, `20261010000100` |
| `form_responses` | None | None | Read rows that are not archived | None | Read archived rows | All. Every write goes through a server action. | `20261010000000` |
| `answers` | None | None | None | None | None | All | `20260925000000`, `20261022000000` (`is_hidden`) |
| `attachments` | None | None | Read all | None | Delete | All | `20261005020000` |
| `homepage_image_uploads` | None | None | Read all | None | Delete | All | `20261005020000` |
| `sites_pa` | None | None | Read all (archived and inactive too; the app filters them) | None | None | All | `20261005020000` |
| `site_page_fields` | None | Read all | Read all | None | None. `updateSitePageFields` writes with the service role. | All | `20261008000000` |
| `protected_areas` | None (revoked) | Read all | Read all | None | None. The KML import writes with the service role. | All | `20261004010000` |
| `ab_counties`, `questions`, `question_options`, `question_keys`, `form_sections` | None | None | None | None | None | All | `20260925000000` |
| `S26_pdf_jobs` | None | Read own jobs | Read own jobs | None | None. `POST /api/pdf` inserts with the service role after the caller checks. | All | `20260925000000` (local read policy), `20261116000000` (client insert, update and delete revoked) |
| `luperson` | None | None | None | None | None | All | `20260925000000` (local only) |
| Storage bucket `kml-imports` (private, 50 MiB) | None | None | None | None | Upload `.kml`/`.kmz`, read, delete | All | `20261006000000` |
| `gpx_tracks` | None | None | Read all, only with role `steward` or `admin`. No browser insert: `saveGpxTrack` uses the service role after the visit check. | Delete own rows | Delete | All | `20261020000000`, `20261024020000`, `20261120190000` (`form_response_id`, insert policy dropped, #334) |
| Storage bucket `gpx-tracks` (private, 50 MiB) | None | None | Read all and upload `.gpx` into the own folder (`<user id>/...`), only with role `steward` or `admin` | Delete in the own folder | Delete | All | `20261020000000` |
| `export_jobs` | None (revoked) | Read own jobs | Read own jobs | Same | None. `POST /api/export` writes with the service role. | All | `20261024010000` |
| `organizations`, `site_assets`, `work_orders`, `site_conditions` (POC) | None | None | None | None | None. The `/api/v1` routes use the service role after the caller check. | All | `20261102000000` |
| `work_order_time_entries` (POC) | None | None | None | None | None. The `/api/v1` routes use the service role after the caller check. | All | `20261106010000` |
| Storage bucket `site-condition-photos` (private, 15 MiB, POC) | None | None | None | None | None. The API makes one-use signed upload and read URLs. | All | `20261102000000` |
| `access_terms` | None (revoked) | Read all | Read all | None | None. US 5.0.8 adds the edit policy. | All | `20261106000000` |
| `access_requests` | None (revoked) | Read own `id`, `user_id`, `status`, `created_at`. Insert one own pending row with their own email. | Same read columns on own row | Same | Same read columns on own row. Admins review requests through `getAllUsers` and decide through `decide_access_request` (US 5.0.7), both with the service role after `requireApprovedAdmin`. | All | `20261106000000`, `20261106030000`, `20261107010000`, `20261113000000` |
| `site_photo_cleanup` | None (revoked) | None (revoked) | None (revoked) | None | None. Approved admins use server actions. | Select, insert and update. No delete grant; completed paths remain as tombstones. | `20261120180000` |
| RPC functions | See [Database RPC functions](#3-database-rpc-functions) | | | | | | |

Limits of this matrix:

- `20260925000000_local_app_schema.sql` builds the legacy and inherited tables for a local database
  only. Production made these tables before the migrations existed, so production can have
  policies or grants for `answers`, `questions`, `ab_counties`, `luperson`, `S26_pdf_jobs` and the
  legacy views that are not in the repository. Check `pg_policies` in production before you depend
  on a row of this matrix for those tables.
- The mobile app (StewardLog) and the deployed Google Sheets script use the legacy tables with
  their own keys. This matrix does not cover them.
- An unapproved user can read `protected_areas`, `site_page_fields`, their own PDF jobs,
  `access_terms` and the permitted columns of their own request through the REST API. The
  request column grants keep review fields such as `decided_by` and `decided_at` private.

---

## Sprint 5 updates

### F019a: Optional report archive reason

An approved Admin can enter an optional archive reason and read it in Archived reports.
These changes extend the report archive actions and RPCs above.
Apply `20261123000000_add_report_archive_notes.sql` before deploying this code. Database
application and Frank's retest remain pending.

| Server action | Caller check | Parameters | Result | Errors |
| --- | --- | --- | --- | --- |
| `archiveSiteInspectionReport` | `requireApprovedAdmin` | `responseId`, optional `reason` (text or null, at most 2,000 characters) | `{responseId, archivedAt}`. Hides the report. Its answers and images stay. Blank text becomes null. The verified caller ID and reason go to one archive RPC. | `Only approved admins can manage reports.`, `A valid report ID is required.`, an invalid reason message, or the database message (no report, or already archived). |
| `getArchivedSiteInspectionReports` | `requireApprovedAdmin` | None | A list of `{id, inspectionNo, inspectionDate, createdAt, isActive, archivedAt, archiveNote, siteId, siteName, submitterId, submitterName}`, newest archive first. `archiveNote` is null or `{reason, authorName, archivedAt}` for the current archive only. | `Only approved admins can manage reports.`, or the database message. |

| Database function | Parameters | Result | Grants | Caller |
| --- | --- | --- | --- | --- |
| `archive_site_inspection_report` (F019a) | `p_response_id bigint, p_reason text, p_archived_by uuid` | `jsonb` `{responseId, archivedAt}`. Checks the author's Admin role and approval in `auth.users`. Calls the one-argument function and saves a nonblank reason, author and archive time in one transaction. A failed note insert rolls back the archive. | `service_role` only; empty search path. | Updated `archiveSiteInspectionReport` |

## API Documentation From Winter 2026

Interactive API documentation is available through Swagger.

**Swagger (Local)**: http://localhost:3000/api-docs

You can explore the API, view request/response formats, and test endpoints directly from the browser.

For a detailed explanation of the API endpoints, see:

[Media Storage Architecture](aws-architecture.md)

---

## API Documentation From Fall 2025

The Fall 2025 routes `GET /auth/callback` and `GET /auth/confirm` are now in the
[route reference](#1-api-routes) above, corrected to match the code on `main`. `GET /api/geocode`
and `GET /api/heatmap` are gone from the code and from this document.

## V3 photo metadata and historic report corrections

`PATCH /api/site-images?id=<positive integer>&kind=attachments|homepage_image_uploads`
updates the existing photo row. It does not replace, rename, or delete its S3 object. The JSON
body accepts only `caption` (up to 10,000 characters), `identifier` and `photographer` (up to
200 characters each), and `date` (a valid `YYYY-MM-DD` calendar date). Values may be null.
Unknown fields, invalid IDs/kinds, invalid types, and impossible dates return 400. Unchanged
fields can be omitted. A successful update returns `{ "updated": true }`.

The caller must have an approved session. For an attachment, the report writer check admits
only the report owner or an approved admin and rejects archived reports. For a standalone
homepage image, the uploader or an approved admin can edit it. A signed-out caller gets 401;
an unapproved or unauthorized caller gets 403; an absent photo gets 404; a database failure
gets 500. Delete permissions remain admin-only. The v1 photo response supplies `canEdit` for
display, but PATCH checks permission again on the server. The UI invalidates both gallery
caches after success and preserves the form after a failed save.

`updateSiteInspectionAnswers` retains its server owner/admin/approval check. Approved admins
can correct historic reports without supplying all fields required by the current form.
Steward owner edits retain required-field validation. New report validation is unchanged.
A missing visit answer is loaded from `form_responses.inspection_date` when available. Editing
does not autofill profile values or today's date; a blank update date retains the saved header
date. No table change is required; the atomic save adds the `replace_report_answers` function (#411).


## Go-live report corrections — November 1, 2026

`PUT /api/v1/reports/:id` uses the same admin exception as the shared edit page.
The server obtains the caller through `requireReportWriter`; a request body cannot grant
admin rights. An approved admin may omit required historic answers, including the visit
answer. A blank or absent visit answer retains the stored header date. Supplied dates,
answer types, options, comments, and hidden IDs still have validation. Steward edits and
new reports retain required-field validation. Questions no longer on the active form keep
their stored answers.

`reassignReportOwner(responseId, userId)` in `utils/admin-actions.ts` is a server action.
It requires an approved admin before reading the target account or the report. The report
ID must be a positive safe integer and the target must be a UUID for an existing approved
admin or steward account. The action updates only `form_responses.user_id` for an unarchived
report. An absent or archived report, an invalid target, and a database error fail the action.
It does not change answers, Q11, dates, inspection numbers, or account email addresses.
The UI refreshes report and profile caches after success.

Admin route: main navigation → Manage → Accounts.
Site route: site details → Assign steward / Change steward → search by name → Assign.
Report route: report Manage → Change report owner → select an approved account by email →
Save report owner. The menu is available on site report history and report details.

Changing Q11 edits the contact email recorded in a report. It does not reassign that report.
Changing an account email also retains that account's ID; it does not transfer reports
between accounts. To transfer a report, use Change report owner. The target gains owner
access, including hidden answers and photos; the previous owner loses owner access.
No bulk transfer, account merge, or change to the named production examples is performed.
No schema change or deployment is part of this fix.


## Certificate uploads (US 9.0.6)

These routes need an approved signed-in session. Personal access tokens cannot use them.
Every response uses `Cache-Control: private, no-store`. The migration `20261114020000_create_volunteer_certificates.sql` creates the table and private
Storage bucket. Schema review confirmation must be recorded in [#183](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/183). Apply it in the PoC
project before use. See the [migration order](contributing.md#order).

| Route | Request | Result and access |
| --- | --- | --- |
| `GET /api/v1/me/certificates/types` | None | Organization types with names, organization, issuer, description and `expiryRequired`; any approved session |
| `GET /api/v1/me/certificates` | Optional `?person=<people.id>` | Own entries through current login links; another person's entries require an admin |
| `POST /api/v1/me/certificates/upload-url` | JSON `{contentType, size}` | One-use upload URL and UUID path in the caller's folder; PDF, JPEG, PNG or WebP, 1 byte to 15 MiB |
| `POST /api/v1/me/certificates` | JSON `{typeId, issuer, issueDate, expiryDate, path, originalFileName}` | A new pending entry for the caller; never changes an earlier entry |
| `GET /api/v1/me/certificates/{id}/file` | Entry ID; optional `?preview=1` | Owner or admin only; default redirects to a download URL valid for 60 seconds. Preview returns checked PDF or image bytes with no-store headers |
| `DELETE /api/v1/me/certificates/{id}` | JSON `{confirmed: true}` | Owner or admin only; hard deletes the stored file and certificate row, then returns `{id}` |

Upload the file with `PUT` to the signed upload URL. Use multipart form data, as for condition
photos, and no upsert. Then finalize with the returned path and the certificate details.
The issuer must have 1 to 200 characters after trimming. Dates use `YYYY-MM-DD`.
The issue date is required. `expiryDate` can be null only when the saved type permits it.
A supplied expiry must be on or after the issue date. The server reads the type again and
checks the stored file size, MIME type, extension and signature. No text extraction is made.

Finalization returns `400` for invalid details or files and `409` if the storage path already
has an entry. Unknown certificate files return `404`; a different member gets `403`. A
signed-out or unapproved caller gets `401` or `403`. Failed reads do not return a partial list.
Files and storage paths are not added to the public profile API or member roster. Uploads do
not change the existing Certificates custom field and do not approve a role.


Certificate preview follow-up: `?preview=1` checks the same session and ownership as download,
then reads the private stored file. It checks size, allowed MIME type and file signature before
returning bytes. The response has `Content-Disposition: inline`, `X-Content-Type-Options:
nosniff`, and `Cache-Control: private, no-store`. A missing row gives `404`, a failed Storage
read gives `502`, and an unsupported or invalid file gives `415`. Preview does not create a
public URL or change the bucket policies. The browser client reads a Blob, creates a temporary
object URL for the preview, and releases it when the preview is replaced or removed. A list
card and its large viewer use the same loaded file. The selected upload file is previewed
locally before submission. No schema change is needed for these previews.


`20261114040000_allow_certificate_deletion.sql` makes server DELETE permission explicit after the table
migration. A database can already have this permission through its defaults. The server checks the confirmation and current owner/admin access before it removes
anything. Direct client table deletion stays forbidden. Wrong or missing confirmation gives
400. A signed-out or unapproved caller gets 401 or 403; a different member gets 403. A missing
entry gives 404. Storage removal happens first: a failure gives 502 and keeps the row. If the
file is removed but row deletion fails, 503 names that partial result and the UI permits a
retry. A retry can finish when Storage reports that the file is already absent. The matching
row is deleted by ID, original uploader and storage path. The operation is not a distributed
transaction. A 200 response means both removals succeeded. All responses use private no-store
headers. The endpoint does not remove the organization type or work-party requirements.

## Certificate review (US 9.0.7)

Apply `20261114030000_review_volunteer_certificates.sql` with the review app code.
Schema review confirmation must be recorded in [#183](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/183).
This migration adds fields that the certificate list and save responses now read. All routes
require an approved session and return `Cache-Control: private, no-store`. Personal access
tokens cannot use them.

| Route | Request | Result and access |
| --- | --- | --- |
| `GET /api/v1/org/certificates` | None | Pending entries for the organizations managed by the caller; approved app admins only. Each entry includes `memberName`. An admin with no organization link gets an empty list. |
| `POST /api/v1/org/certificates/{id}/review` | JSON `{status: "approved" or "rejected", notes: string}` | Saved certificate record and review audit; the caller must be an approved app admin linked to the certificate type's organization. Self-review is allowed. |

Review notes are trimmed and limited to 4000 characters. Rejection needs a non-empty reason;
approval permits an empty string. Missing or invalid fields return 400. The server ignores any
supplied actor, name or review time. It calls `review_volunteer_certificate` with the trusted
actor ID. This service-only function checks the current trusted role and organization link,
locks the relevant rows, and writes the decision and audit together. It returns 403 for a wrong
role or organization, 404 for a missing entry, 409 for an entry already reviewed, and 400 when
required expiry is absent. The missing-date message names Expiry date. Other failures return
500; the UI keeps the dialog and notes for retry. Signed-out callers receive 401.

The write uses one database function call, with no certificate or organization query before it
and no read after the save. The function performs the access checks before changing the row.
The response is `CertificateReviewResult`: certificate fields and review audit, with
`canReview: false`. It omits `typeName`, `organizationName`, `organizationId` and `expiryRequired`.
The browser combines this saved result with the already loaded type labels and expiry rule.
No database migration is needed for this response and latency fix.

Certificate entries now include `organizationId`, `expiryRequired`, `canReview`, `reviewedBy`,
`reviewerName`, `reviewedAt` and `reviewNotes`. `canReview` is a display hint computed from the
server role, organization links and pending state; the write function checks access again.
Owners see the saved review details through their existing private certificate list. Other
members cannot use the person query to read them. Files and notes remain absent from the public
roster. Existing admins retain their profile read access across organizations.

The compact review list uses the type's organization, because no volunteer organization
membership link exists. Names come from current person/login links; an account without a
linked person uses its account email or ID. A list read fails as a whole if required reads fail.
A decision does not edit a type, work-party requirement or another upload. Rejected records do
not pass `checkRoleCertifications` or the sign-up check of US 11.0.2.
