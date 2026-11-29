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
(#344) and the proof of concept (POC) of #356. Later on November 3,
[PR #355](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/355) merged into `main`.
The [go-live corrections](#go-live-report-corrections-november-1-2026) below record that change.

Sprint 5 update (November 27, 2026). The [Authentication](#authentication), [Quick start](#quick-start),
[Middleware](#middleware), [Swagger](#swagger), [API routes](#1-api-routes) and
[REST API v1](#1a-rest-api-v1-apiv1) sections were checked against `sprint-5` at `8db87e42`. Each
route has a request example and a response example. The values in the examples are placeholders.
The field names, the enum values and the error messages come from the code.

Route coverage check (November 27, 2026, [#564](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/564)),
on `sprint-5` at `a1b9c2ec`. No route file changed between `8db87e42` and `a1b9c2ec`
(`git diff --stat 8db87e42 a1b9c2ec -- webapp/app/api webapp/app/auth webapp/app/signup webapp/lib/api`
is empty). A script listed every `route.ts` under `webapp/app` and the HTTP methods that it exports:
79 route files and 99 route and method pairs, 73 of them under `/api/v1`. It then searched this
page for each method and path, with `{param}` for a dynamic segment. All 99 pairs are documented.
The OpenAPI document behind `/api-docs` is still incomplete; see [Swagger](#swagger) and
[#693](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/693).

## API Documentation From Fall 2026

### Authentication

The web app has three types of caller. Each route accepts one or more of them.

| Caller | How the caller authenticates | Routes |
|---|---|---|
| Public | No credentials. | `GET /api/access-terms`, `POST /signup/request`, `GET /auth/callback`, `GET /auth/confirm`, `POST /auth/password-reset/request-code`, `POST /auth/password-reset/verify-code` and `GET /cli/sapaa.mjs`. |
| Session cookie | Sign in to the web app at `/login`. Supabase Auth writes the session cookies `sb-<project ref>-auth-token` (a long value is split into `.0`, `.1` and more parts). The browser sends them with each request to the same origin. | All other `/api/*` routes and all `/api/v1/*` routes. |
| Personal access token (US 6.0.2) | Send the header `Authorization: Bearer sapaa_pat_<token>`. | `GET` only, on the token routes in [Common rules](#common-rules). |

#### Session cookie

- The [middleware](#middleware) reads the session with `supabase.auth.getUser()` on each request. It can rotate the cookies. Keep the cookies that a response sets.
- An account is approved when `app_metadata.authenticated` is `true` (see [Approval rule](#approval-rule)).
- An account is an admin when `app_metadata.role` is `admin` (see [Admin rule](#admin-rule)). Every other approved account has the steward rules. The GPX track routes and the PDF routes also accept `role: steward` only, so an approved account with no role cannot use them.
- The middleware redirects requests with no session to `/login`. The typed JSON client (`webapp/lib/api/v1/client.ts`) maps a same-origin redirect to that page to `ApiError(401, "Your session expired. Sign in again.")`. It preserves the HTTP status of other non-JSON responses, including gateway errors.
- A request from an account that is not approved gets 403 `{"error": "Your account is awaiting admin approval."}` from the middleware on `/api/*`, except on `/api/access-request` and `GET /api/access-terms`.

#### Personal access token

The code is in `webapp/lib/api/v1/server/auth.ts` and `webapp/lib/api/v1/server/apiTokens.ts`. The table is
`api_tokens`. It has RLS on and no policies, so only the service role reads it.

| Rule | What the code does |
|---|---|
| Who can create a token | An approved admin with a session cookie. A token cannot create, list or revoke a token. |
| Format | `sapaa_pat_` and 32 random bytes in base64url (43 characters). |
| Storage | Only the SHA-256 hex hash of the token is stored (`api_tokens.token_hash`). The plain token is in the create response only. That response has `Cache-Control: no-store`. |
| Expiry | `expiresAt` is a `YYYY-MM-DD` date 1 to 366 days after today in Edmonton. The token works until 23:59:59.999 Edmonton time on that date. |
| Revocation | `DELETE /api/v1/admin/tokens/{id}` sets `revoked_at`. The next request with that token gets 401. A revoke cannot be undone. |
| Ownership | An admin lists and revokes only the tokens that the admin made (`created_by` is the caller). The list does not show the tokens of other admins. A revoke of the token of another admin returns 404 `Token not found.` and changes nothing. The select and the update both filter on `created_by` (#668). |
| Creator check | A token works only while its creator is an approved admin. When the creator loses the admin role or approval, the token gets 401. |
| Header | The header must match `Bearer <token>` (the word `Bearer` in any letter case, then one or more spaces). A request to `/api/v1/*` that has any `Authorization` header is judged by that header only. Its cookies are ignored. |
| Methods | `GET` only. The middleware returns 403 `A token can only read data.` for any other method on `/api/v1/*`. |
| Rate limit | 600 requests per minute for each client address (the first `X-Forwarded-For` value) and 600 per minute for each token. The counters are in the memory of one server instance. |
| Last use | `last_used_at` is set after the request passes every check. |
| Personal data | The response has `Cache-Control: no-store`. The keys `steward`, `submittedBy`, `stewardName`, `reporterName`, `reporterPhone`, `photographer`, `email` and `phone` are `null`. Hidden answers and the answers to the personal questions `Q02`, `Q11`, `Q12`, `Q13`, `Q14` and `Q83` are removed. |

Token errors:

| Status | Body | When |
|---|---|---|
| 401 | `The token is expired or revoked.` | The header has the wrong form, the token does not start with `sapaa_pat_`, no hash matches, the token is revoked or expired, or the creator is not an approved admin. |
| 403 | `A token can only read data.` | The method is not `GET`. |
| 403 | `A token cannot read account pages.` | The path is `/api/v1/me` or below it. |
| 403 | `Only a signed-in Admin can manage tokens.` | The path is `/api/v1/admin/tokens` or below it. |
| 403 | `A token cannot read this route.` | The path is not a token route. |
| 403 | `Sign in to use the report list filters.` | The request has `paged=1` on a report list. |
| 429 | `Too many requests. Wait a minute and try again.` | The rate limit is reached. |
| 500 | `Something went wrong.` | The database or Supabase Auth failed while the token was checked. |

### Quick start

1. Set the base address. Use `http://localhost:3000` for a local server.

   ```bash
   BASE=http://localhost:3000
   ```

2. Sign in at `$BASE/login` in a browser. Then make a first call from the browser console on the same origin. The browser sends the session cookies.

   ```js
   await fetch('/api/v1/me').then((response) => response.json());
   ```

   ```json
   {"userId": "6f1c...", "email": "admin@example.org", "role": "admin", "approved": true,
    "person": {"id": 12, "name": "Jane Doe"}, "memberNo": "SAPAA-000012",
    "stats": {"reports": 14, "sites": 5}, "assignedSiteIds": [44]}
   ```

3. To use `curl` with a session, copy the `Cookie` header of a signed-in request from the browser developer tools. Keep this value secret.

   ```bash
   COOKIE='sb-<project ref>-auth-token=base64-...'
   curl -H "Cookie: $COOKIE" "$BASE/api/v1/me"
   ```

4. Create a personal access token as a signed-in admin. You can also use **Manage → API tokens** in the web app (see the [Data Access Guide](user-guide/data-access.md)).

   ```bash
   curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
     -d '{"name": "Visualization group", "expiresAt": "2027-03-31"}' \
     "$BASE/api/v1/admin/tokens"
   ```

   ```json
   {"token": "sapaa_pat_Q2x...", "apiToken": {"id": 7, "name": "Visualization group",
    "createdAt": "2026-11-27T17:02:11.120Z", "expiresAt": "2027-04-01T05:59:59.999Z",
    "lastUsedAt": null, "revokedAt": null}}
   ```

   Copy `token` now. The server cannot show it again.

5. Make a first call with the token.

   ```bash
   SAPAA_TOKEN='sapaa_pat_Q2x...'
   curl -H "Authorization: Bearer $SAPAA_TOKEN" "$BASE/api/v1/data"
   ```

   ```json
   {"token": {"name": "Visualization group", "expiresAt": "2027-04-01T05:59:59.999Z"},
    "datasets": ["sites", "counties", "protected_areas", "form_sections", "questions", "question_options",
     "inspections", "answers", "photos", "homepage_photos", "gpx_tracks", "organizations",
     "site_assets", "site_conditions", "work_orders", "work_order_time_entries"]}
   ```

6. Read a dataset page by page. Send the `nextAfter` value as `after`. Stop when `nextAfter` is `null`.

   ```bash
   curl -H "Authorization: Bearer $SAPAA_TOKEN" "$BASE/api/v1/data/sites?after=0&limit=1000"
   ```

7. Revoke the token when you do not need it.

   ```bash
   curl -X DELETE -H "Cookie: $COOKIE" "$BASE/api/v1/admin/tokens/7"
   ```

The command-line tool `GET /cli/sapaa.mjs` (US 6.0.3) uses the same token routes. See the
[Data Access Guide](user-guide/data-access.md).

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
| Personal access token (US 6.0.2) | `GET /api/v1/*` with `Authorization: Bearer sapaa_pat_...` | Allowed with no cookie check. `route()` checks the token (see [Personal access token](#personal-access-token)). |
| Personal access token (US 6.0.2) | Any other method on `/api/v1/*` with that header | 403 `{"error": "A token can only read data."}`, with no Supabase call. |
| Anyone | `GET /cli/sapaa.mjs` | Allowed. The command-line tool of US 6.0.3 is a public file. |
| Any caller | `GET /api/access-terms` | Allowed. It returns only the active terms and version. |
| Any caller | `GET /terms` | Allowed. Opens the public Terms and Conditions page. Other methods and paths keep the usual access checks. |
| No session | `GET /api/user-gallery/sir-upload`, `GET /api/user-gallery/homepage-upload` | Allowed. The route returns 401 JSON, so the gallery client gets JSON and not a sign-in page (#369). |
| No session | Paths other than the public terms read, the two user galleries, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/*` or `/error` | Redirect to `/login`. An API call also gets the redirect, not JSON. A request with a token on a path outside `/api/v1/*`, or with another `Authorization` value, is judged as a request with no session. |
| Signed in, not approved | `GET /sites` | Show account status on the same page. A pending or new account sees "Awaiting Admin Approval". A rejection replaces that message. **Check status** refreshes it. |
| Signed in, not approved | `GET /access-request`, any method on `/api/access-request` | Allowed. The OAuth form creates the caller's access request (US 5.0.6). |
| Signed in, not approved | Any other `GET` page | Redirect to `/sites`. |
| Signed in, not approved | `/api/*` other than the public terms read, or any non-`GET` request (this includes a server action `POST`) | 403 `{"error": "Your account is awaiting admin approval."}` |
| Signed in, approved | `GET /sites` | Redirect to `/v2/sites`, the current site list. |
| Signed in, approved | Any other path | Allowed. The route or action makes its own check. |

The middleware does not check a request to `/login`, `/signup`, `/forgot-password`,
`/reset-password`, `/auth/*` or `/error`. So each route and action must still check the caller
itself. The 401 and 403 rows in the tables below are those checks. An action that has "No caller
check" depends on the middleware only.

#### Swagger

`/api-docs` shows the OpenAPI 3.0.3 document in `webapp/lib/swagger.ts` (version `1.1.0`), served by
`GET /api/openapi`. The document is not complete. Use the [API routes](#1-api-routes) and
[REST API v1](#1a-rest-api-v1-apiv1) sections below as the maintained reference.

| In the OpenAPI document | Not in the OpenAPI document |
|---|---|
| `GET /api/gallery`, `GET` and `DELETE /api/site-images`, `GET /api/sites/{siteId}/gallery`, `GET /api/homepage-images`, `GET /api/homepage-images/{siteId}`, `POST /api/s3/presign`, `POST /api/s3/presign-homepage-images`, `GET /api/user-gallery/homepage-upload`, `GET /api/user-gallery/sir-upload`, `POST /api/pdf`, `GET /api/pdf/status/{jobId}`, `GET` and `PATCH /api/profile`, `GET` and `POST /api/v1/admin/tokens`, `DELETE /api/v1/admin/tokens/{id}`, `GET /api/v1/data`, `GET /api/v1/data/{dataset}`, `GET /api/openapi` | `PATCH /api/site-images`, `GET /api/pdf`, `POST /api/export`, `GET /api/export/status/{jobId}`, `POST /api/access-request`, `GET /api/access-terms`, the `/auth/*` and `/signup/request` routes, and every other `/api/v1/*` route |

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
| `GET /api/access-terms` | None (public) | Anon key | [Active access terms](#get-apiaccess-terms) |
| `POST /signup/request` | None (public) | Anon key, then service role | [Email sign-up](#post-signuprequest) |
| `GET /auth/callback` | None (sign-in step) | Signed-in and service role | [OAuth callback](#get-authcallback) |
| `GET /auth/confirm` | None (sign-in step) | Signed-in | [Email confirmation](#get-authconfirm) |
| `POST /auth/password-reset/request-code` | None (no session needed) | Anon key | [Request a reset code](#post-authpassword-resetrequest-code) |
| `POST /auth/password-reset/verify-code` | None (no session needed) | Signed-in (sets the session) | [Verify a reset code](#post-authpassword-resetverify-code) |
| `/api/v1/*` | Approved user or personal access token, plus the rule of each route | Service role after the check, or signed-in | [REST API v1](#1a-rest-api-v1-apiv1) |

Every error body is `{"error": "<message>"}`, except where a section says otherwise (`POST /signup/request`
adds `success: false`, and `GET /api/pdf/status/{jobId}?open=1` returns plain text). The examples use
`$BASE` and `$COOKIE` from the [Quick start](#quick-start).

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

**Example request:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/profile?personId=12&page=1"
```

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

**Example:**

```bash
curl -X PATCH -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"displayName": "Jane Doe", "skills": ["Botany"], "focusAreas": ["Wetlands"]}' "$BASE/api/profile"
```

```json
{"profile": {"id": 12, "displayName": "Jane Doe", "skills": ["Botany"], "focusAreas": ["Wetlands"]}}
```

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
| `reason` | Yes | One of the five reasons in issue #306: `Current SAPAA Member`, `Invited Guest by the SAPAA Board`, `Former Government Steward who has Reclaimed past Inspections`, `Ministry Official` or `Other`. |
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

**Example:**

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"fullName": "Jane Doe", "reason": "Current SAPAA Member", "otherDetails": "", "acceptedTermOne": true, "acceptedTermTwo": true, "termsVersion": 3}' \
  "$BASE/api/access-request"
```

```json
{"request": {"status": "pending", "createdAt": "2026-11-06T12:00:00Z"}, "alreadySubmitted": false}
```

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

**Example:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/site-images?siteid=44"
```

```json
{"items": [{"id": 88, "response_id": 301, "question_id": 40, "storage_key": "inspections/44/301/40/IMG-1.jpg",
  "filename": "IMG-1.jpg", "content_type": "image/jpeg", "file_size_bytes": 482113, "caption": "North gate",
  "identifier": "IMG-1", "site_id": 44, "imageUrl": "https://<bucket>.s3...&X-Amz-Expires=3600..."}]}
```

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

**Example:**

```bash
curl -X DELETE -H "Cookie: $COOKIE" "$BASE/api/site-images?id=88&kind=attachments"
```

```json
{"deleted": true, "storageCleanupComplete": true}
```

For `PATCH /api/site-images`, see [V3 photo metadata](#v3-photo-metadata-and-historic-report-corrections).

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
| 400 | `The body must be JSON.` | The request body cannot be read as JSON. |
| 400 | `Missing mode in request body`, `Invalid mode.`, or a missing or invalid `responseId`, `siteName` or `siteNames` message | The JSON body lacks a valid mode or one of the fields for that mode. |
| 401 | `Unauthorized` | No signed-in user. |
| 403 | `Forbidden - steward or admin access required` | The caller is not an approved admin or an approved steward. |
| 403 | `Forbidden - stewards can only export their own reports` | A steward sent `mode` `site` or `multi-site`. |
| 403 | `Forbidden - only admins can hide fields on export` | A steward sent a `hiddenQuestionIds` list that is not empty (US 7.0.7 AT4). |
| 403 | `Forbidden - you can only export reports you submitted` | A steward asked for a report that does not exist or that another user submitted. The route reads `form_responses.user_id` with the service-role client. |
| 403 | `Only admins can export a disabled report.` | A steward asked for their own report, and the report is disabled. |
| 500 | `Failed to create export job` | The job insert failed. |
| 500 | `Failed to start PDF export` | An unexpected server error stopped the request. |
| 503 | `Could not check selected inspections. Try again.` | The Admin selection lookup failed. The route creates no job. |

**Caller rule:** an approved admin can use every mode and option. An approved steward can export
one report that they submitted, with no hidden fields.

**Example:**

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"mode": "single", "responseId": 301, "options": {"includeImages": true, "pageSize": "LETTER", "sortOrder": "newest"}}' \
  "$BASE/api/pdf"
```

```json
{"jobId": "3f0c6f9e-6a4e-4d0a-9d3e-2b7f1c8a9e10"}
```

The status is 202.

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

A job `status` is `pending`, `processing`, `complete` or `failed`.

**Example:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/pdf"
```

```json
{"jobs": [{"id": "3f0c6f9e-6a4e-4d0a-9d3e-2b7f1c8a9e10", "mode": "single", "status": "complete",
  "created_at": "2026-11-27T18:20:00Z", "request_payload": {"mode": "single", "responseId": 301, "options": {}},
  "error": null, "created_by": "6f1c..."}]}
```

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

**Example:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/pdf/status/3f0c6f9e-6a4e-4d0a-9d3e-2b7f1c8a9e10"
```

```json
{"status": "complete", "downloadUrl": "https://<bucket>.s3...pdf-exports/6f1c.../3f0c.../<file>.pdf?X-Amz-Expires=3600..."}
```

#### GET /api/gallery

Returns the report images (JPEG, PNG and WebP) for the admin gallery, newest first, each with
`site_name` and a one-hour presigned `imageUrl`. Images of archived reports are left out. An image
whose URL could not be signed is left out. A hidden image has `is_hidden: true` for the admin.

**Response:** `{"items": [{id, response_id, question_id, caption, identifier, date, storage_key,
content_type, file_size_bytes, filename, site_id, site_name, is_hidden?, imageUrl}]}`.

`?count=1` returns `{"count": number}` for the dashboard using the same report and
image-type filters. It counts records without reading photo metadata or signing URLs.

**Errors:** 401 `Unauthorized`. 403 `Forbidden` (not an approved admin). 500 `Failed to load gallery`
(a database error; the server logs the details).

**Example:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/gallery"
```

```json
{"items": [{"id": 88, "response_id": 301, "question_id": 40, "caption": "North gate", "identifier": "IMG-1",
  "date": "2026-09-30", "storage_key": "inspections/44/301/40/IMG-1.jpg", "content_type": "image/jpeg",
  "file_size_bytes": 482113, "filename": "IMG-1.jpg", "site_id": 44, "site_name": "Elk Island",
  "imageUrl": "https://<bucket>.s3..."}]}
```

#### GET /api/sites/{siteId}/gallery

Returns the report images of one site for the site page, newest first. Images of archived and of
deactivated reports are left out. Hidden images are left out for other stewards. The owner and an
admin receive the image with `is_hidden: true`.

**Response:** `{"items": [{id, caption, identifier, filename, file_size_bytes, site_name,
response_id, is_hidden?, imageUrl}]}`.

**Errors:** 400 `Invalid site id` (the ID is not a number). 401 `Unauthorized`. 403 `Forbidden` (user
is not approved). 500 `Failed to load gallery`.

**Caller rule:** an approved user. The route checks the session before its service-role read and
filters hidden photos before it creates signed URLs.

**Example:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/sites/44/gallery"
```

```json
{"items": [{"id": 88, "caption": "North gate", "identifier": "IMG-1", "filename": "IMG-1.jpg",
  "file_size_bytes": 482113, "site_name": "Elk Island", "response_id": 301, "imageUrl": "https://<bucket>.s3..."}]}
```

#### GET /api/homepage-images

Returns up to 50 homepage image uploads per request for the admin gallery. Undated uploads come
first, then dated uploads from newest to oldest. Within the same date, the highest image ID comes
first.

**Response:** `{"items": [{id, site_id, site_name, date, photographer, caption, identifier,
filename, file_size_bytes, storage_key, imageUrl}]}`.

Omit `cursor` on the first request. If the response has an `X-Next-Cursor` header, pass its
URL-encoded value as `?cursor=…` on the next request. Continue while the header is present, even if an
image URL failed to sign and the page has fewer than 50 items. The route signs at most eight URLs
at a time.

`?count=1` returns `{"count": number}` for the dashboard without loading or signing images.

**Errors:** 400 `Invalid photo cursor`. 401 `Unauthorized`. 403 `Forbidden` (not an approved admin).
500 `Failed to load images`.

**Example:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/homepage-images"
```

```json
{"items": [{"id": 9, "site_id": 44, "site_name": "Elk Island", "date": "2026-10-01", "photographer": "Jane Doe",
  "caption": "Spring view", "identifier": "HP-1", "filename": "HP-1.jpg", "file_size_bytes": 391220,
  "storage_key": "homepage-image-uploads/44/6f1c.../HP-1.jpg", "imageUrl": "https://<bucket>.s3..."}]}
```

#### GET /api/homepage-images/{siteId}

Returns the homepage image uploads of one site, newest `date` first, with the same item shape as
`GET /api/homepage-images`.

**Errors:** 400 `Invalid site id` (the ID is not a number). 401 `Unauthorized`. 500 `Failed to load
images`.

**Caller rule:** any signed-in user. The handler has no admin check. RLS limits the rows to
approved users.

**Example request:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/homepage-images/44"
```

The response has the shape of the `GET /api/homepage-images` example.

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

**Example:**

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"filename": "gate.jpg", "contentType": "image/jpeg", "fileSize": 482113, "siteId": 44, "responseId": 301, "questionId": 40, "siteName": "Elk Island", "date": "2026-09-30", "identifier": "IMG-1"}' \
  "$BASE/api/s3/presign"
```

```json
{"uploadUrl": "https://<bucket>.s3...&X-Amz-Expires=180...", "key": "inspections/44/301/40/<file>", "generatedFilename": "<file>"}
```

Then send the file with `PUT` to `uploadUrl`, with the same `Content-Type` and size.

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

**Example:**

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"contentType": "image/jpeg", "fileSize": 391220, "siteId": 44, "siteName": "Elk Island", "date": "2026-10-01", "photographer": "Jane Doe", "identifier": "HP-1"}' \
  "$BASE/api/s3/presign-homepage-images"
```

```json
{"uploadUrl": "https://<bucket>.s3...&X-Amz-Expires=180...", "key": "homepage-image-uploads/44/6f1c.../<file>"}
```

#### GET /api/user-gallery/sir-upload

Returns up to 50 report images (JPEG, PNG and WebP) per request for the gallery of a signed-in user,
highest image ID first. Each page uses the same report and photo filters.
Images of archived and of deactivated reports are left out. Hidden images are left out for other
stewards. The owner and an admin receive the image with `is_hidden: true`. The items do not have
`storage_key`.

**Response:** `{"items": [{id, response_id, question_id, caption, identifier, date, content_type,
file_size_bytes, filename, site_id, site_name, is_hidden?, imageUrl}]}`.

Omit `cursor` on the first request. Pass the `X-Next-Cursor` header as `?cursor=…` on the
next request, if present. A page may have no signed images and still provide a cursor. The route
signs at most eight URLs at a time.

**Errors:** 400 `Invalid photo cursor`. 401 `Unauthorized`. 403 `Forbidden` (user is not approved).
500 `Failed to load gallery`.

**Caller rule:** only a signed-in approved user. A steward receives the images of the reports that
they submitted; an admin receives the images of every report. A signed-out caller gets 401 and an
unapproved caller gets 403.

**Example:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/user-gallery/sir-upload"
```

```json
{"items": [{"id": 88, "response_id": 301, "question_id": 40, "caption": "North gate", "identifier": "IMG-1",
  "date": "2026-09-30", "content_type": "image/jpeg", "file_size_bytes": 482113, "filename": "IMG-1.jpg",
  "site_id": 44, "site_name": "Elk Island", "imageUrl": "https://<bucket>.s3..."}]}
```

#### GET /api/user-gallery/homepage-upload

Returns all homepage image uploads for the gallery of a signed-in user, newest `date` first. The
items do not have `storage_key`.

**Response:** `{"items": [{id, site_id, site_name, date, photographer, caption, identifier,
filename, file_size_bytes, imageUrl}]}`.

**Errors:** 401 `Unauthorized`. 403 `Forbidden` (user is not approved). 500 `Failed to load images`.

**Caller rule:** only a signed-in approved user. A steward receives only their own uploads; an admin
receives every upload. A signed-out caller gets 401 and an unapproved caller gets 403.

**Example:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/user-gallery/homepage-upload"
```

```json
{"items": [{"id": 9, "site_id": 44, "site_name": "Elk Island", "date": "2026-10-01", "photographer": "Jane Doe",
  "caption": "Spring view", "identifier": "HP-1", "filename": "HP-1.jpg", "file_size_bytes": 391220,
  "imageUrl": "https://<bucket>.s3..."}]}
```

#### GET /api/openapi

Returns the OpenAPI 3.0 document in `webapp/lib/swagger.ts`. `/api-docs` reads it. The handler has
no check. The middleware requires an approved session.

**Example:**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/openapi"
```

```json
{"openapi": "3.0.3", "info": {"version": "1.1.0", ...}, "paths": {"/api/gallery": {...}, ...}}
```

#### Sign-in, sign-up and approval

The sequence is in [Software Design](software-design.md#sign-in-sign-up-and-admin-approval).

- **Sign-up:** `signup(email, password, accessRequest)` sends the email form to
  `POST /signup/request`. The route validates the registration fields and both consent flags, then
  reads the active terms version before it calls Supabase Auth. For a new login, the signup
  request stores the answers in `user_metadata.access_request` and the server acceptance time and
  version in `app_metadata.signup_access_consent`. The email confirmation link opens `/auth/confirm`.
- **Login:** The page at `webapp/app/login/page.tsx` uses the browser helpers in `webapp/services/auth.ts`.
  `login(email, password)` calls `signInWithPassword`. `signInWithGoogle` and
  `signInWithMicrosoft` start OAuth and direct the provider back to `/auth/callback`.
- **Approval:** An admin sets `authenticated: true` and the role on the Account Management
  page. Before approval, a new email applicant with saved answers and an OAuth applicant with no
  request use `/access-request`. Applicants with a request can check its status.
- **Sign-out (US 5.0.4):** `logout()` calls `supabase.auth.signOut()` and returns
  `{success, error?}`. The shared hook `webapp/hooks/useSignOut.ts` calls
  it from `HeaderDropdown`, `AdminNavBar` and `ProtectedRoute`. On success it goes to `/login`.
  On failure the user stays on the page and sees `Sign-out failed. Check your connection and try
  again.`

#### GET /api/access-terms

This public, uncached read returns `{version, terms: [first, second]}` from the
`get_active_access_terms` function. It does not return editor details or older versions. A missing,
invalid or failed read returns 503 with `The access terms are not available.` The function is in
`20261110020000_manage_access_terms.sql` (see the [access-terms contract](proposed-access-terms-contract.md)).
The OAuth access-request page and the email sign-up form use the same active version.

**Example:**

```bash
curl "$BASE/api/access-terms"
```

```json
{"version": 3, "terms": ["<first term text>", "<second term text>"]}
```

#### POST /signup/request

This public route accepts JSON with `email`, `password` and `accessRequest`. The request fields
are `fullName`, `reason`, `otherDetails`, `termsVersion`, `acceptedTermOne` and
`acceptedTermTwo`, with the rules of [POST /api/access-request](#post-apiaccess-request). The email
is trimmed and changed to lower case. A successful response gives `success` and `needsConfirmation`.
An error body is `{"success": false, "error": "<message>", "code"?: "TERMS_CHANGED"}`.

| Status | Body `error` | When |
|---|---|---|
| 400 | `Invalid sign-up.` | The body is not a JSON object. |
| 400 | `Please enter a valid email` or `Password must be at least 6 characters` | The email has no `@` or is longer than 320 characters, or the password is shorter than 6 characters. |
| 400 | A field rule, for example `Choose a valid reason for access.`, `Enter other details for your reason for access.`, `Accept both terms to continue.` or `Reload and accept the current terms.` | `accessRequest` breaks a rule. |
| 400 or 429 | The Supabase Auth message | Supabase Auth refused the sign-up. 429 is its rate limit. |
| 409 | `The terms changed. Review and accept the current terms.` with `code: "TERMS_CHANGED"` | `termsVersion` is not the active version. |
| 415 | `Send the sign-up as JSON.` | The `Content-Type` is not `application/json`. |
| 503 | `The access terms are not available. Try again later.`, `Sign-up failed. Try again.`, `Check your email for the verification link. Then sign in and accept the current terms to send your request.` or `Sign-up could not be confirmed. Check your email before you try again.` | The terms read, the user creation or the consent record failed. |
If the displayed terms are stale, the route returns 409 with `TERMS_CHANGED`. The page loads the
active version and clears both checkboxes. A failure to store sign-up consent returns 503.
If the account exists and the verification email arrives, the applicant can verify the address and
accept the terms on the access-request form.

**Example:**

```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{"email": "jane@example.org", "password": "<password>", "accessRequest": {"fullName": "Jane Doe", "reason": "Current SAPAA Member", "otherDetails": "", "termsVersion": 3, "acceptedTermOne": true, "acceptedTermTwo": true}}' \
  "$BASE/signup/request"
```

```json
{"success": true, "needsConfirmation": true}
```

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

**Example:** the OAuth provider sends the browser to this route.

```bash
curl -i "$BASE/auth/callback?code=<code>&next=%2Fv2%2Fsites"
```

```text
HTTP/1.1 307 Temporary Redirect
location: https://<host>/v2/sites
```

#### GET /auth/confirm

This route exchanges the email confirmation `code` for a session. Success redirects to `/sites`.
A failed exchange redirects to `/login?confirmation=retry` with a fixed recovery notice.
A request without a code redirects to `/auth/auth-code-error`.

**Example:**

```bash
curl -i "$BASE/auth/confirm?code=<code>"
```

```text
HTTP/1.1 307 Temporary Redirect
location: https://<host>/sites
```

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

**Example:**

```bash
curl -X POST -H "Content-Type: application/json" -d '{"email": "jane@example.org"}' \
  "$BASE/auth/password-reset/request-code"
```

```json
{"sent": true, "message": "If an account exists for that email, a verification code is on its way."}
```

#### POST /auth/password-reset/verify-code

Checks the six-digit code with `verifyOtp` (`type: 'email'`). On success it writes the session
cookies, so the `/reset-password` page can set a new password for the signed-in user.

**Request body:** `{"email": "<address>", "code": "<6 digits>"}`.

**Response:** 200 `{"verified": true}`.

**Errors:** 400 `Invalid request.` (the body is not JSON). 400 `Enter the six-digit code from your
email.` (bad address or code format). 400 `That code is invalid or has expired. Request a new code
and try again.` 429 `Too many attempts. Try again in a few minutes.` when an address tries more than
5 times, or one client IP address tries more than 20 times, in 10 minutes (in the memory of one
server instance). 429 `Too many attempts right now. Try again in a few minutes.` when Supabase Auth
limits the request.

**Example:**

```bash
curl -i -X POST -H "Content-Type: application/json" -d '{"email": "jane@example.org", "code": "123456"}' \
  "$BASE/auth/password-reset/verify-code"
```

```json
{"verified": true}
```

The response also sets the session cookies.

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
`Failed to start the export`. `GET /api/export/status/{jobId}`: 400 `Enter a valid export job ID.`
(the ID is not a UUID), 401 `Unauthorized`, 404 `Job not found` (no job), 403 `Forbidden`
(the caller lacks approved admin access, or the download key fails
the folder check), 500 `The export status could not be read. Try again.` when the database read
fails, and 503 `The export status could not be saved. Try again.` when
recovery cannot save the failed status. Recovery follows the
same 360-second rule as PDF jobs and sets `finished_at`. Only a current approved Admin can read a
job or get its link, so a demoted Admin loses access to the ZIP. The ZIP size limit and the memory upload method are unchanged.

**Example:**

```bash
curl -X POST -H "Cookie: $COOKIE" "$BASE/api/export"
curl -H "Cookie: $COOKIE" "$BASE/api/export/status/9b2d7c1e-3f4a-4b5c-8d6e-7f8091a2b3c4"
```

```text
{"jobId": "9b2d7c1e-3f4a-4b5c-8d6e-7f8091a2b3c4"}
{"status": "complete", "downloadUrl": "https://<bucket>.s3...exports/6f1c.../9b2d.../<file>.zip?X-Amz-Expires=3600..."}
```

The first response has status 202. Before the job is complete, the status response is
`{"status": "processing", "error": null}`. The status responses have `Cache-Control: private, no-store`.

---

### 1a. REST API v1 (`/api/v1`)

The v2 pages (`webapp/app/v2/**`) read and write through this API. Each route file in
`webapp/app/api/v1/**/route.ts` is a few lines. The work is in `webapp/lib/api/v1/server/*.ts`.
The typed browser client is `webapp/lib/api/v1/client.ts`. The request and response types are in
`webapp/lib/api/v1/types.ts`. The v2 admin tools still call some server actions and the routes in
[API routes](#1-api-routes), for example `updateUser`, `assignSiteSteward`, the KML import and
`PATCH /api/site-images`.

The examples use `$BASE`, `$COOKIE` and `$SAPAA_TOKEN` from the [Quick start](#quick-start). The
values in the examples are placeholders. The field names and the enum values are the real ones.

#### Common rules

- **Caller.** `route()` in `lib/api/v1/server/auth.ts` runs `requireCaller()` before each handler.
  The caller must have a session (else 401 `Sign in required.`) and must be approved (else 403
  `Your account is awaiting admin approval.`). The caller is an admin when `app_metadata.role` is
  `admin`. Any other approved caller has the steward rules. The middleware refuses a signed-out
  caller (redirect to `/login`) and an unapproved caller (the same 403) first.
- **Admin check.** Many handlers call `requireAdmin()`. Its message is `Only an organization admin
  can do this.` unless the table gives another message.
- **Personal access token (US 6.0.2).** See [Personal access token](#personal-access-token). A
  token is a read-only admin. These routes allow a token: `/data`, `/data/{dataset}`, `/sites`,
  `/sites/{slug}`, `/sites/{slug}/reports`, `/reports`, `/reports/{id}`, `/form` and
  `/map/boundaries`. Every other route gets 403 `A token cannot read this route.`. Because a token
  is an admin, it can use `includeInactive=1`. Without that parameter, a token cannot open an
  active report on a deactivated site through `/reports/{id}`.
- **Client.** After the check, most handlers use the service-role client (`db()` in
  `lib/api/v1/server/db.ts`). The GPX track delete uses the signed-in client, so the `gpx_tracks`
  policies and the bucket policies apply. The GPX track list uses the service role after the role
  and site checks.
- **Errors.** A known error is `{"error": "<message>"}` with its status. Any other error is logged
  and returns 500 `Something went wrong.`. A body that is not JSON gets 400 `The body must be JSON.`
  (the certificate delete route uses `Confirm permanent certificate deletion.`). A method that a
  route does not export gets 405 from Next.js.
- **IDs in the path.** A path ID must be a positive whole number. The table gives the status for a
  bad ID: most routes return 400, the report and token routes return 404.
- **Site slug.** `{slug}` is `sites_pa.namesite`, URL encoded. A site is found only when it is not
  archived and is active (`is_active` true or null). Otherwise the route returns 404 `Site not
  found.`. Where the table says "admin: inactive too", an admin also finds a deactivated site.
- **`includeInactive=1`.** On `GET /sites`, `/sites/{slug}`, `/sites/{slug}/reports`,
  `/sites/{slug}/photos` and `/reports/{id}`, an admin can add deactivated sites and disabled
  reports. Archived rows never show. Other callers get the default.
- **Hidden answers.** A hidden answer (`answers.is_hidden`, US 1.0.3) and the photos of a hidden
  photo question go only to an admin or to the report owner. A hidden naturalness answer counts
  toward a site average or trend only for those callers.
- **Browser cache.** A "cached" route sends `Cache-Control: private, max-age=30,
  stale-while-revalidate=300` and `Vary: Cookie` to a caller who is not an admin. An admin read is
  never cached. A token read always has `Cache-Control: no-store`.
- **Row limits.** PostgREST returns at most 1000 rows for one query. A route that the table marks
  "one page" returns at most 1000 rows. The other list routes read every page.

#### Account and history

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/me` (cached) | Approved user. Not a token. | None | `Me`: `{userId, email, role: "admin" or "steward", approved: true, person: {id, name} or null, memberNo, stats: {reports, sites}, assignedSiteIds}`. `memberNo` is the person's permanent member number, for example `SAPAA-000123`, or `null` for a login with no person (US 1.0.7). `stats` counts the active, unarchived reports that still have a site, of every login of the person and of the reports credited to the person. | None. |
| `GET /api/v1/me/history?person=&page=` (cached) | Approved user. Not a token. | `person`: a `people.id` (optional; the default is the caller). `page`: a whole number from 1. A value that is not a positive number reads page 1. A value above 100,000 reads page 100,000. | `{items: [{id, siteId, siteSlug, siteName, siteArchived, siteInactive, date, canOpen}], page, pageSize: 10, total}`. Newest first. `canOpen` is false for a report on an archived or deactivated site. The list has the reports of every login of the person and the reports credited to the person (`person_report_credits`), with the same sort and count as `GET /api/profile` (US 1.0.7). A person with no login and no credited reports gets an empty list. | 404 `Profile not found.` (`person` is not a whole number, is larger than the largest `bigint`, or does not exist). |

**Examples**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/me/history?page=2"
```

```json
{"items": [{"id": 301, "siteId": 44, "siteSlug": "Elk Island", "siteName": "Elk Island",
  "siteArchived": false, "siteInactive": false, "date": "2026-09-30", "canOpen": true}],
 "page": 2, "pageSize": 10, "total": 14}
```

For `GET /api/v1/me`, see step 2 of the [Quick start](#quick-start).

#### Form

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/form` (cached) | Approved user or token | None | The active questions by section, in form order: `[{id, title, description, questions: [{id, key, title, subtext, type, required, autofill, options: [{id, text}]}]}]`. `type` is `option`, `selectall`, `text`, `date`, `image`, `agreement` or `site_select`. | None. |

```bash
curl -H "Authorization: Bearer $SAPAA_TOKEN" "$BASE/api/v1/form"
```

```json
[{"id": 1, "title": "Visit details", "description": null,
  "questions": [{"id": 21, "key": "Q21_Date_Of_Visit", "title": "Date of visit", "subtext": null,
    "type": "date", "required": true, "autofill": null, "options": []}]}]
```

#### Reports

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/reports` (cached) | Approved user or token | None | `Report[]` without answers: active, unarchived reports on visible sites, newest first. All pages are read. `Report` is `{id, inspectionNo, date, siteId, siteSlug, siteName, submittedBy: {id, name} or null, stewardName, naturalness: {score, label} or null, naturalnessHidden?, stewardNameHidden?, isOwn, isActive, siteInactive?, answers?}`. `siteInactive` is `true` only for an admin, on a report whose site is inactive (#524). | None. |
| `GET /api/v1/reports?paged=1` (cached) | Approved browser session | `page`, `sort`, `q`, `site`, `steward`, `from`, `to`, `who`, and `inactiveSites=1` (admin only: add reports on inactive sites, #524). See the paging rules below. | `{items: Report[], page, pageSize: 20, total}`. Items omit answers. | 400 `Too many people or sites match. Type more of the name.`. 403 `Sign in to use the report list filters.` for a token. |
| `POST /api/v1/reports` | Approved user. Not a token. The server actions check the session again (`addSiteInspectionReport`). | `{siteSlug, answers: {"<questionId>": text or [text]}, comments?: {"<questionId>": text}, hidden?: [questionId]}`. Each answer and comment is at most 5000 characters. | `{id, inspectionNo}`. It saves the answers against an inactive report, then publishes the report. It rolls back the unfinished report if a save fails. | 400 `Invalid report.`, `siteSlug is required.`, `answers must be an object.`, `Unknown question: <id>`, `Image answers are not supported: <id>`, `Answer to question <id> must be text up to 5000 characters.`, `Question <id> takes one answer.` (a list for a question that is not `selectall`), `"<value>" is not an option for question <id>.`, `Question <id> needs a date (YYYY-MM-DD).`, `comments must be an object.`, `Comment on question <id> must be text up to 5000 characters.`, `hidden must be a list of question ids.`, `Required: <questions>`, `The date of visit is required.`, `The date of visit cannot be in the future.`. 404 `Site not found.`. 500 `Something went wrong.` when a server action fails. |
| `GET /api/v1/reports/{id}` (cached) | Approved user or token | `includeInactive=1` lets an admin read a disabled report or a report on a deactivated site (F006a). | One `Report` with `answers: [{section, question, value, comment, hidden?}]`. An approved browser session can read an active report on a deactivated site (US 2.0.3 AT4). Without `includeInactive=1`, a token reads only active reports on visible sites. Archived reports and reports on archived sites are excluded. | 404 `Report not found.` (also for an ID that is not a positive whole number). |
| `PUT /api/v1/reports/{id}` | Report owner or approved admin (`requireReportWriter`). Archived reports must be restored before editing. | `{answers, comments?, hidden?}`. Supplied answers follow the same validation as `POST /api/v1/reports`. Approved admins may omit required answers, including the date of visit ([PR #355](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/355)). | `{id}`. It replaces the answers with `updateSiteInspectionAnswers`, in one transaction (`replace_report_answers`, #411). Answers to questions that are no longer on the form stay. | 400 `Invalid report.`, the validation messages above, or the `Required questions are missing...` message of the server action. 403 `You are not allowed to change this report.`. 404 `Report not found.` |
| `GET /api/v1/reports/{id}/answers` (not cached) | Report owner or approved admin. Not a token. | None | `{answers: {"<questionId>": value}, comments: {"<questionId>": text}, hidden: [questionId]}`, for the edit form. | 403 `You are not allowed to view this report.`. 404 `Report not found.` |

`Report.naturalness.score` and `SiteSummary.avgNaturalness` read every stored score format: a bare
`1` to `4`, a word (`Poor`, `Fair`, `Good`, `Excellent`, or the older `Great` for 4), or a score and
a word joined by `-`, `–`, `—`, `=` or `:` (F012, #476). A number must use a separator and agree
with the word: `4 = Great` is valid, and `4Great` and `2 = Great` are not. A word may carry a note,
and text may come before the word (`Very good`). `naturalness.label` is the scale word for a bare
number, or the stored text for a worded answer. A missing or invalid answer gives `null`.

**Paging rules (`paged=1`).** The code is in `lib/reportList.ts` and
`lib/api/v1/server/reportList.ts`.

| Parameter | Rule |
|---|---|
| `page` | A whole number from 1 to 100,000. The default is 1. A page past the end opens the last page. |
| `sort` | `newest` (default) or `oldest`. Reports without an inspection date use their creation time in UTC. Report ID breaks a tie. |
| `q` | Matches the site, the inspection number or the steward. Not used on a site list. |
| `site` | Matches part of the site name, in any letter case. Not used on a site list. |
| `steward` | Matches the linked person's name or the Q13 answer (its comment when present, else its value). Only an owner or an admin can match a hidden steward answer. |
| `from`, `to` | Inclusive `YYYY-MM-DD` limits. An invalid limit is ignored. A reversed range returns zero reports. |
| `who` | On `/reports`: `mine` (default) or `all`. A site list always uses `all`. |
| Text length | Each text filter is trimmed and cut to 100 characters. |
| Name and site match | The database matches the names and the site (#621). The report query embeds `report_people()` (the person of the report's login and the person credited with the report) and `report_site()`, from `20261127010000_search_reports_in_sql.sql`. The URL carries only the search text, never a list of matching IDs. |
| URL guard | Each search term is in the URL several times. A URL longer than 8,000 bytes, for example a long non-ASCII `q` and `steward` together, is not sent (`REPORT_URL_BUDGET`). The route returns 400 `Too many people or sites match. Type more of the name.`. |

Without `paged=1` the endpoints return their full arrays. The site array includes answers for the
By question view and other full-history readers.

**Examples**

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/reports?paged=1&who=all&site=elk&from=2026-01-01&sort=newest"
```

```json
{"items": [{"id": 301, "inspectionNo": "2026-014", "date": "2026-09-30", "siteId": 44,
  "siteSlug": "Elk Island", "siteName": "Elk Island", "submittedBy": {"id": 12, "name": "Jane Doe"},
  "stewardName": "Jane Doe", "naturalness": {"score": 3, "label": "Good"}, "isOwn": true, "isActive": true}],
 "page": 1, "pageSize": 20, "total": 1}
```

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"siteSlug": "Elk Island", "answers": {"21": "2026-11-20", "31": "Good"}, "hidden": []}' \
  "$BASE/api/v1/reports"
```

```json
{"id": 512, "inspectionNo": "2026-022"}
```

```bash
curl -H "Authorization: Bearer $SAPAA_TOKEN" "$BASE/api/v1/reports/301"
```

```json
{"id": 301, "inspectionNo": "2026-014", "date": "2026-09-30", "siteId": 44, "siteSlug": "Elk Island",
 "siteName": "Elk Island", "submittedBy": null, "stewardName": null,
 "naturalness": {"score": 3, "label": "Good"}, "isOwn": false, "isActive": true,
 "answers": [{"section": "Visit details", "question": "Date of visit", "value": "2026-09-30", "comment": null}]}
```

```bash
curl -X PUT -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"answers": {"21": "2026-09-30", "31": "Excellent"}, "comments": {}, "hidden": [31]}' \
  "$BASE/api/v1/reports/301"
```

```json
{"id": 301}
```

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/reports/301/answers"
```

```json
{"answers": {"21": "2026-09-30", "31": "Excellent"}, "comments": {}, "hidden": [31]}
```

#### Photos

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/photos` (cached) | Approved user. Not a token. | None | `Photo[]`: JPEG, PNG and WebP report photos of active, unarchived reports, and homepage photos, on visible sites, newest first. `Photo` is `{id, kind: "attachments" or "homepage_image_uploads", url, caption, identifier, photographer, date, canEdit, siteId, siteName, isHidden?}`. `url` is a presigned S3 `GET` URL for one hour. `canEdit` is true for an admin and for the report owner or uploader. A photo that cannot be signed is left out. | None. |
| `GET /api/v1/sites/{slug}/photos` (cached) | Approved user. Not a token. Admin: inactive too with `includeInactive=1`. | None | `Photo[]` of the site. | 404 `Site not found.` |

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/sites/Elk%20Island/photos"
```

```json
[{"id": 88, "kind": "attachments", "url": "https://<bucket>.s3...&X-Amz-Expires=3600...",
  "caption": "North gate", "identifier": "IMG-1", "photographer": "Jane Doe", "date": "2026-09-30",
  "canEdit": true, "siteId": 44, "siteName": "Elk Island"}]
```

#### Admin inbox

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/admin/inbox` (not cached) | Approved admin. Not a token. | `pendingOnly=1` returns only pending users. | `{pendingUsers: [{id, email, createdAt}], recentReports: Report[] (10), overdueSites: SiteSummary[]}`. A pending user is not approved and not rejected (`access_rejected`). The list is newest first. It reads one page of 1000 Auth users. `overdueSites` has the sites with status `overdue`, longest wait first. With `pendingOnly=1`, it returns `{pendingUsers}` without reading reports or sites. Manage uses this option. | 403 `Only admins can view the inbox.` |

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/admin/inbox?pendingOnly=1"
```

```json
{"pendingUsers": [{"id": "0b6e...", "email": "new.user@example.org", "createdAt": "2026-11-26T19:40:00Z"}]}
```

#### Sites

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/sites` (cached) | Approved user or token | `includeInactive=1` (admin) | `SiteSummary[]` by name: `{id, slug, name, county, isActive, lastInspection, daysSince, status, reportCount, avgNaturalness, steward: {id, name} or null, areaType, hectares, center: [lon, lat] or null}`. `center` is the middle of the boundary's bounding box, read from the generated `protected_areas.centre_longitude` and `centre_latitude` columns, so the list does not load the boundary geometry (#602). `status` is `never`, `recent` (365 days or less), `due` (730 days or less) or `overdue`. | None. |
| `GET /api/v1/sites/{slug}` (cached) | Approved user or token | `includeInactive=1` (admin) | `SiteDetail`: a `SiteSummary` plus `links: [{key, label, url}]` (`sapaa_website`, `inaturalist`, only when set), `naturalnessTrend: [{date, score}]` and `aboutArea` (or `null`). | 404 `Site not found.` |
| `GET /api/v1/sites/{slug}/reports` (cached) | Approved user or token | `includeInactive=1` (admin) | `Report[]` of the site, with answers. | 404 `Site not found.` |
| `GET /api/v1/sites/{slug}/reports?paged=1` (cached) | Approved browser session | `page`, `sort`, `steward`, `from`, `to`, `includeInactive=1` (admin). See the paging rules. | `{items: Report[], page, pageSize: 20, total}` for the site. Open a report to read its answers. | 400 `Too many people or sites match. Type more of the name.`. 403 `Sign in to use the report list filters.` for a token. 404 `Site not found.` |

```bash
curl -H "Authorization: Bearer $SAPAA_TOKEN" "$BASE/api/v1/sites"
```

```json
[{"id": 44, "slug": "Elk Island", "name": "Elk Island", "county": "Strathcona County", "isActive": true,
  "lastInspection": "2026-09-30", "daysSince": 58, "status": "recent", "reportCount": 14,
  "avgNaturalness": 3.2, "steward": null, "areaType": "Natural Area", "hectares": 120.5,
  "center": [-112.86, 53.6]}]
```

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/sites/Elk%20Island"
```

```json
{"id": 44, "slug": "Elk Island", "name": "Elk Island", "status": "recent", "reportCount": 14,
 "links": [{"key": "inaturalist", "label": "iNaturalist", "url": "https://www.inaturalist.org/places/..."}],
 "naturalnessTrend": [{"date": "2026-09-30", "score": 3}], "aboutArea": null}
```

The site detail example shows only some `SiteSummary` fields.

#### Map

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/map/boundaries` (cached) | Approved user or token | None | A GeoJSON `FeatureCollection` with `canEditColors` (true for an admin). Each feature has `id` (the area id), `geometry` (`Polygon` or `MultiPolygon`) and `properties: {areaId, name, areaType, siteId, siteSlug, status, color, details}`. `status` is `null` when no site is linked. Uploaded organization boundaries keep their saved coordinate precision. A caller who is not an admin does not get the area of a deactivated site. | None. |
| `PUT /api/v1/map/boundaries/color` | Approved admin | `{scope: "site", areaId: number, color}` or `{scope: "type", areaType: text, color}`. `color` is `#rrggbb`. | `{ok: true}`. It calls `setSiteBoundaryColor` or `setSiteTypeBoundaryColor`. | 403 `Only admins can change boundary colors.`. 400 `Invalid colour change.`, `color is required.`, `areaId must be a number.`, `areaType must be text.`, `scope must be 'site' or 'type'.`, or the message of the server action (bad colour or unknown area). |
| `GET /api/v1/map/tracks` (cached) | Approved user with role `steward` or `admin`. Not a token. | None | A GeoJSON `FeatureCollection` of `LineString` features with `properties: {trackId, fileName}` (`getGpxTracksForMap`). Each line is read from `gpx_tracks.map_line`, so no file is downloaded. A track saved before #636 is read from its file once and its line is stored. A file that cannot be read is left out. | 403 `Only approved stewards and admins can use GPX tracks.` |

```bash
curl -X PUT -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"scope": "type", "areaType": "Natural Area", "color": "#2e7d32"}' \
  "$BASE/api/v1/map/boundaries/color"
```

```json
{"ok": true}
```

```bash
curl -H "Authorization: Bearer $SAPAA_TOKEN" "$BASE/api/v1/map/boundaries"
```

```json
{"type": "FeatureCollection", "canEditColors": true,
 "features": [{"type": "Feature", "id": 9, "geometry": {"type": "MultiPolygon", "coordinates": [...]},
   "properties": {"areaId": 9, "name": "Elk Island", "areaType": "Natural Area", "siteId": 44,
     "siteSlug": "Elk Island", "status": "recent", "color": null, "details": {...}}}]}
```

#### GPX tracks

The GPX track routes need role `steward` or `admin` (`requireTrackRole` in
`lib/api/v1/server/tracks.ts`). Otherwise they return 403 `Only approved stewards and admins can
use GPX tracks.`. A token cannot use them. An admin also finds a deactivated site.

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/sites/{slug}/tracks` | Steward or admin | None | `SiteTrack[]`, newest first: `{id, fileName, pointCount, createdAt, visit, uploadedBy, canDelete}`. `visit` is `{id, inspectionNo, inspectionDate, createdAt}` or null for a track saved before #334. A steward gets `visit: null` when the linked report is archived; an admin still gets the visit. The site page shows the latest five by default. `uploadedBy` is "Display Name · SAPAA-000123" (1.0.7), or null when the login has no person. `canDelete` is true for the uploader and an admin. | 403. 404 `Site not found.` |
| `GET /api/v1/sites/{slug}/tracks/visits` | Steward or admin | None | `SiteVisit[]`: `[{id, inspectionNo, inspectionDate, createdAt}]` of the current, active and unarchived visits of the site, newest inspection date first (#334). The upload sheet uses it for the required visit choice. | 403. 404 `Site not found.` |
| `POST /api/v1/sites/{slug}/tracks/upload-url` | Steward or admin | None | `{path, signedUrl}`: a one-use signed upload URL in the private bucket `gpx-tracks`, key `<userId>/<uuid>/track.gpx`. The browser sends the file (at most 50 MiB, the bucket limit) straight to the bucket. | 403. 404 `Site not found.`. 500 `Something went wrong.` when the URL cannot be made. |
| `POST /api/v1/sites/{slug}/tracks` | Steward or admin | `{path, fileName, formResponseId}` from step 1. `formResponseId` is a positive whole number. | `{id, pointCount}`. `saveGpxTrack` reads the staged file, checks the name, size and content, checks that `formResponseId` is a current active report of this site, saves the `gpx_tracks` row, and removes a refused file (#334). When `formResponseId` is missing or invalid, the server also removes the staged file before it returns 400 (#624). | 400 `Invalid track.`, `path is required.`, `fileName is required.`, `Choose the visit this track belongs to.`, or the `saveGpxTrack` message (default `The track could not be saved.`). 403. 404 `Site not found.` |
| `DELETE /api/v1/sites/{slug}/tracks/{trackId}` | Uploader or approved admin (RLS on `gpx_tracks` and the bucket). Signed-in client. | `trackId`: 1 to 15 digits. | `{ok: true}`. It deletes the row, then the file. A failed file delete is only logged. | 400 `Invalid track id.`. 403. 404 `Site not found.`, or `Track not found, or you cannot delete it.` (also when RLS hides the row). |

Upload a track in three steps:

```bash
curl -X POST -H "Cookie: $COOKIE" "$BASE/api/v1/sites/Elk%20Island/tracks/upload-url"
```

```json
{"path": "6f1c.../0c9d.../track.gpx", "signedUrl": "https://<project>.supabase.co/storage/v1/object/upload/sign/gpx-tracks/...?token=..."}
```

Send the file to `signedUrl` as multipart form data, as `uploadTrack` in `client.ts` does:

```js
const body = new FormData();
body.append('cacheControl', '3600');
body.append('', new Blob([file], { type: 'application/gpx+xml' }), 'track.gpx');
await fetch(signedUrl, { method: 'PUT', body, headers: { 'x-upsert': 'false', apikey: publishableKey } });
```

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"path": "6f1c.../0c9d.../track.gpx", "fileName": "walk.gpx", "formResponseId": 301}' \
  "$BASE/api/v1/sites/Elk%20Island/tracks"
```

```json
{"id": 57, "pointCount": 1834}
```

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/sites/Elk%20Island/tracks"
```

```json
[{"id": 57, "fileName": "walk.gpx", "pointCount": 1834, "createdAt": "2026-11-20T18:02:00Z",
  "visit": {"id": 301, "inspectionNo": "2026-014", "inspectionDate": "2026-09-30", "createdAt": "2026-09-30T20:00:00Z"},
  "uploadedBy": "Jane Doe · SAPAA-000012", "canDelete": true}]
```

```bash
curl -X DELETE -H "Cookie: $COOKIE" "$BASE/api/v1/sites/Elk%20Island/tracks/57"
```

```json
{"ok": true}
```

#### Data access: tokens and datasets (US 6.0.2, Sprint 4)

The code is in `lib/api/v1/server/apiTokens.ts` and `lib/api/v1/server/data.ts`. The table is
`api_tokens` (`20261107000100_create_api_tokens.sql`). The token rules are in
[Personal access token](#personal-access-token). The guide for the people who use a token is
[Data Access Guide](user-guide/data-access.md).

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/admin/tokens` (not cached) | Approved admin with a session (not a token) | None | `ApiToken[]` newest first: `{id, name, createdAt, expiresAt, lastUsedAt, revokedAt}`. Only the tokens that the caller made. No hash. | 403 `Only an Admin can manage tokens.` (steward), 403 `Only a signed-in Admin can manage tokens.` (token). |
| `POST /api/v1/admin/tokens` | As above | `{name, expiresAt}`. `name` is trimmed, 1 to 100 characters. `expiresAt` is `YYYY-MM-DD`, 1 to 366 days after today in Edmonton. | `{token, apiToken}`, with `Cache-Control: no-store`. The token is in this response only. It expires at the end of `expiresAt`, Edmonton time. | 400 `Give the token a name.`, `Pick an expiry date within the next year.`, `The body must be JSON.`. 403 as above. |
| `DELETE /api/v1/admin/tokens/{id}` | As above. Only the admin who made the token. | None | `{id}`. Sets `revoked_at`. A second revoke changes nothing and returns `{id}`. | 404 `Token not found.` (also for an ID that is not a whole number, and for a token of another admin). 403 as above. |
| `GET /api/v1/data` (not cached) | Approved admin or token | None | `{token: {name, expiresAt} or null, datasets: [name]}` | 403 `Only an Admin can read the data.` |
| `GET /api/v1/data/{dataset}?after=&limit=&format=` (not cached) | Approved admin or token | `after`: a whole number, default 0. `limit`: 1 to 1000, default 1000. `format`: `json` (default) or `csv`. | The rows with `id > after`, by `id`. JSON: `{dataset, rows, nextAfter}`, where `nextAfter` is the last id of a full page, else `null`. CSV: `text/csv; charset=utf-8`, a header row and RFC 4180 rows, with `Cache-Control: no-store`, and `X-Next-After` on a full page. An empty CSV page is an empty body. Each dataset returns only its listed columns (`COLUMNS` in `lib/api/v1/server/data.ts`): no account ids, names, phone numbers, storage paths or file names. `answers` has only rows with `is_hidden` false and no answers to the personal questions `Q02`, `Q11`, `Q12`, `Q13`, `Q14` and `Q83`. A CSV text value that starts with `=`, `+`, `-`, `@`, a tab or a CR gets a leading `'`. | 404 `Unknown dataset.`. 404 `This dataset is not available on this server yet.` when the table is not in the database. 400 `Check the after, limit and format values.`. 403 as above. |

The datasets and their tables: `sites` (`sites_pa`), `counties` (`ab_counties`), `protected_areas`,
`form_sections`, `questions`, `question_options`, `inspections` (`form_responses`), `answers`,
`photos` (`attachments`), `homepage_photos` (`homepage_image_uploads`), `gpx_tracks`,
`organizations`, `site_assets`, `site_conditions`, `work_orders` and `work_order_time_entries`.
`people`, `site_stewards`, `socials` and the Auth tables are not datasets until Frank approves
sharing personal data.

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/admin/tokens"
```

```json
[{"id": 7, "name": "Visualization group", "createdAt": "2026-11-27T17:02:11.120Z",
  "expiresAt": "2027-04-01T05:59:59.999Z", "lastUsedAt": "2026-11-27T17:05:40.002Z", "revokedAt": null}]
```

```bash
curl -X DELETE -H "Cookie: $COOKIE" "$BASE/api/v1/admin/tokens/7"
```

```json
{"id": 7}
```

```bash
curl -H "Authorization: Bearer $SAPAA_TOKEN" "$BASE/api/v1/data/counties?limit=2"
curl -i -H "Authorization: Bearer $SAPAA_TOKEN" "$BASE/api/v1/data/counties?limit=2&format=csv"
```

```json
{"dataset": "counties", "rows": [{"id": 1, "county": "Athabasca County"}, {"id": 2, "county": "Barrhead County"}], "nextAfter": 2}
```

The CSV response has the header `X-Next-After: 2` and this body:

```text
id,county
1,Athabasca County
2,Barrhead County
```

For the token create example, see step 4 of the [Quick start](#quick-start).

#### Proof of concept: organizations, assets, conditions and work orders (Sprint 4)

These routes came with #356 (US 8.0.2, 8.0.3, 8.0.6, 10.0.2, 10.0.3, 10.0.4 and 10.0.5). The tables
are in `20261102000000_create_poc_sites_assets_conditions.sql`. US 11.0.3 adds
`work_order_time_entries` in `20261106010000_create_work_order_time_entries.sql`. RLS is on and has
no policies, so only the service role reads and writes them, after the caller check. For the original
routes, an organization admin is an approved app admin. The certification-type and work-party
routes also require a matching organization-admin membership. Their schema is the
[PoC migration](proposed-certification-schema.md) `20261110010000_create_certification_types.sql`.

PR #496 adds `work_orders.audience` and `work_order_assignments`
in `20261113010000_work_order_assignments.sql`, then `work_orders.deleted_at` in
`20261113020000_work_order_soft_delete.sql`. `20261113030000_close_work_order_atomically.sql` adds
`site_conditions.resolved_photo_path`, the `close_work_order` function and the clock-in trigger.
`20261113040000_delete_work_order_atomically.sql` adds the `delete_work_order` function, which
hides a closed order and returns its linked conditions to reviewed in one transaction.
`20261128100000_reopen_and_create_work_order_atomically.sql` (#682) adds `reopen_work_order` and
`create_work_order`, so a reopen and a create with linked conditions also commit all their writes or none.
All five migrations are for the proof of concept project only. They add admin assignments,
self-pickup, completion reports, admin confirmation and a soft delete. The close function locks the
order row and writes the order, conditions and assignments in one transaction. The clock-in trigger
takes the same lock, so a clock-in and a close cannot both pass.

Issue #365 adds `update_site_asset` in `20261120200000_update_site_asset.sql`. Apply it by hand
to the PoC database before deploying asset editing, after `20261102000000_create_poc_sites_assets_conditions.sql`.
Only the service role can execute it. It merges the supplied fields into the current row while
holding a site lock, checks the resulting location and parent chain, and returns the saved asset.
The [Sprint 5 draft release notes](sprint-5-release.md#migration-prerequisite) record the
apply-before-deploy step and the missing-function failure. The UI labels work order statuses
**Open**, **Completed** and **Combined** (`open`, `closed` and `combined`). Close and reopen
refresh the order, condition and volunteer views through the existing endpoints.

#### Organizations and organization sites

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/org/organizations` | Approved admin | None | `[{id, name}]` by name. All pages are read. | 403 `Only organization admins can do this.` |
| `GET /api/v1/org/organizations/{id}` | Approved admin | Organization ID in the path. | `{id, name, createdAt, sites: [{id, name, archived}], canManage}`. The response includes archived sites and has `Cache-Control: private, no-store`. `canManage` is true for a Super-User (`actor_is_super_user`). If that function is unavailable, `canManage` is false. | 400 `Enter a valid organization ID.`. 403 `Only an organization admin can do this.`. 404 `Organization not found.` |
| `PATCH /api/v1/org/organizations/{id}` | Super-User with an approved admin session (not a token) | `{name}`, 1 to 200 characters after trimming. | The updated `{id, name}`. The ID and site links stay in place. | 400 `Enter a valid organization ID.`, `Enter an organization name.`, `Use 200 characters or fewer for the organization name.`, or the message of the database function. 403 `Only a Super-User can change an organization.`. 404 `Organization not found.`. 409 `An organization with that name already exists.` (any letter case). 503 `Organization renaming is unavailable on this server.` |
| `DELETE /api/v1/org/organizations/{id}` | Super-User with an approved admin session (not a token) | Organization ID in the path. | `{id}` after removal. | 400 `Enter a valid organization ID.`. 403 `Only a Super-User can change an organization.`. 404 `Organization not found.`. 409 with the database message while linked sites, administrators, certification types or work parties exist. 503 `Organization removal is unavailable on this server.` |
| `GET /api/v1/org/sites?organization=` | Approved admin | `organization`: an organization id, 1 to 15 digits (optional) | `[{id, slug, name, organizationId, hasBoundary}]` by name, then ID: the unarchived sites that have an organization, active and inactive. Government sites are not in the list. All pages are read. | 403 `Only organization admins can do this.`. 400 `organization must be a number.` |
| `POST /api/v1/org/sites` | Approved admin | `{name, organizationId}`. `name` is 1 to 200 characters after trim. | The new site in the shape above. It is active and has no county and no protected area (US 8.0.2). | 403 as above. 400 `Invalid site.`, `The name field is required.`, `The name field must be at most 200 characters.`, `The organizationId field must be an organization id.`, `That organization does not exist.`. 409 `A site with this name already exists.` for a name conflict or `The site could not be saved because of a database ID conflict. Ask a developer to resync the site ID counter.` for an ID conflict. |
| `PUT /api/v1/sites/{slug}/boundary` | Approved admin. Inactive sites too. | `{geometry}`: a GeoJSON `MultiPolygon` in WGS84 longitude and latitude. Each ring has at least 4 points. The v2 site page reads a `.geojson`, `.json` or `.kml` file in the browser (`lib/poc/boundaryFile.ts`) and sends the geometry. | `{protectedAreaId}`. It upserts a `protected_areas` row (`folder` `Organization uploads`, `fid` the site id, `area_type` `Organization site`), then links the site to it. A failure leaves the old boundary (US 8.0.3). | 403 `Only organization admins can do this.`. 400 `Invalid boundary.`, a geometry message (for example `The boundary must be a MultiPolygon.`), `Only a site that an organization added can take an uploaded boundary.`. 404 `Site not found.` |

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"name": "Beaver Creek Woodlot", "organizationId": 3}' "$BASE/api/v1/org/sites"
```

```json
{"id": 913, "slug": "Beaver Creek Woodlot", "name": "Beaver Creek Woodlot", "organizationId": 3, "hasBoundary": false}
```

```bash
curl -X PUT -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"geometry": {"type": "MultiPolygon", "coordinates": [[[[-113.5, 53.5], [-113.4, 53.5], [-113.4, 53.6], [-113.5, 53.5]]]]}}' \
  "$BASE/api/v1/sites/Beaver%20Creek%20Woodlot/boundary"
```

```json
{"protectedAreaId": 1204}
```

```bash
curl -X PATCH -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"name": "Beaver Hills Land Trust"}' "$BASE/api/v1/org/organizations/3"
```

```json
{"id": 3, "name": "Beaver Hills Land Trust"}
```

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/org/organizations/3"
```

```json
{"id": 3, "name": "Beaver Hills Land Trust", "createdAt": "2026-11-02T16:00:00Z",
 "sites": [{"id": 913, "name": "Beaver Creek Woodlot", "archived": false}], "canManage": true}
```

#### Assets

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/sites/{slug}/assets` | Approved user. Not a token. Admin: inactive too. | None | `[{id, parentId, kind, name, ownership, lockStatus, latitude, longitude, notes, createdAt}]`, oldest first (US 8.0.6). | 404 `Site not found.` |
| `POST /api/v1/sites/{slug}/assets` | Approved admin. Inactive sites too. | `{kind, name?, ownership?, lockStatus?, latitude?, longitude?, notes?, parentId?}`. `kind`: `gate`, `sign`, `shelter`, `outhouse`, `trail`, `building` or `other`. `ownership`: `owned` (default), `on_loan` or `on_site_not_owned`. `lockStatus`: `locked`, `unlocked`, `missing` or null. `name` at most 200 and `notes` at most 2000 characters. `latitude` from -90 to 90 and `longitude` from -180 to 180. Send both coordinates or neither. `parentId` must be an asset of the same site. | The new asset. | 403 `Only admins can record site assets.`. 400 `Invalid asset.`, `Choose an asset type.`, `Choose owned, on loan, or on site but not owned.`, `Choose locked, unlocked, or missing.`, `Name must be text.`, `Name can be up to 200 characters.`, `Notes can be up to 2000 characters.`, `Latitude must be a number between -90 and 90.`, `Longitude must be a number between -180 and 180.`, `Give both latitude and longitude, or neither.`, `Invalid parent asset.`, `The parent must be an asset of this site.`. 404 `Site not found.` |
| `PATCH /api/v1/sites/{slug}/assets/{id}` | Approved admin. Inactive sites too. | A nonempty subset of the POST fields. Omitted fields keep their saved values. Clear text with `""`, or clear `parentId`, `lockStatus` and both coordinates with `null`. | The saved asset in the GET shape. The asset must belong to this site. Parent validation and the update run under one site lock (`update_site_asset`), so concurrent edits cannot create a parent cycle. | 400 `The asset id is not valid.`, `Send at least one field to change.`, `Send only the asset fields to change.`, a field message from the POST row, or the database message for a parent cycle or an incomplete saved coordinate pair. A zero-length body gets `The body must be JSON.`. 403 `Only admins can edit site assets.`. 404 `Site not found.` or `Asset not found at this site.`. 500 if the function is missing or the save fails. |

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"kind": "gate", "name": "North gate", "lockStatus": "locked", "latitude": 53.6, "longitude": -112.86}' \
  "$BASE/api/v1/sites/Elk%20Island/assets"
```

```json
{"id": 31, "parentId": null, "kind": "gate", "name": "North gate", "ownership": "owned", "lockStatus": "locked",
 "latitude": 53.6, "longitude": -112.86, "notes": "", "createdAt": "2026-11-27T17:30:00Z"}
```

```bash
curl -X PATCH -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"lockStatus": "missing"}' "$BASE/api/v1/sites/Elk%20Island/assets/31"
```

The response is the saved asset, with `"lockStatus": "missing"`.

#### Conditions

Condition `category` is `fallen_tree`, `missing_sign`, `damaged_asset`, `flooding`,
`trail_erosion`, `litter`, `suspicious_activity` or `other`. `severity` is `low`, `medium`, `high`
or null. `status` is `reported`, `reviewed`, `in_work_order` or `resolved`, in that order. A status
can skip a step but cannot move back.

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/sites/{slug}/conditions` | Approved user. Not a token. Admin: inactive too. | None | `SiteCondition[]`, newest `observedAt` first: `{id, siteId, siteSlug, siteName, assetId, category, description, severity, status, latitude, longitude, photoUrl, resolvedPhotoUrl, reporterName, reportedBy, observedAt, inspectionOrderId, workOrderId}`. `photoUrl` is a signed URL for one hour, or null. `resolvedPhotoUrl` is the signed after photo from the work order that resolved the condition (US 11.0.4), or null. `reportedBy` is the reporting login as "Display Name · SAPAA-000123" (1.0.7), or null. The reporter phone is not returned. | 404 `Site not found.` |
| `POST /api/v1/sites/{slug}/conditions/photo-url` | Approved user. Admin: inactive too. | `{contentType}`: `image/jpeg`, `image/png`, `image/webp`, `image/heic` or `image/heif` | `{path, signedUrl}`: a one-use signed upload URL in the private bucket `site-condition-photos` (15 MiB), key `<userId>/<uuid>.<ext>`. | 400 `Invalid report.`, `Choose a JPEG, PNG, WebP or HEIC photo.`. 404 `Site not found.`. 500 `Something went wrong.` when the URL cannot be made. |
| `POST /api/v1/sites/{slug}/conditions` | Approved user. Admin: inactive too. | `{category, latitude, longitude, severity?, description?, reporterName?, reporterPhone?, assetId?, inspectionOrderId?, photoPath?}`. Text limits: description 2000, name 120, phone 40. `assetId` must be an asset of the site. `inspectionOrderId` must be a `standing` work order of the site. `photoPath` must be a key from the photo URL step in the folder of the caller, and the file must exist. | The new condition with status `reported` (US 10.0.2). It does not make a work order. | 400 `Invalid report.`, `Choose what the problem is.`, `Drop a pin on the map, or enter a latitude and longitude.`, `Severity must be low, medium or high.`, `The description must be text of at most 2000 characters.`, `The name must be text of at most 120 characters.`, `The phone number must be text of at most 40 characters.`, `The asset is not valid.`, `The inspection order is not valid.`, `That asset is not on this site.`, `That inspection order is not on this site.`, `The photo did not save. Try again.`, `This photo belongs to a deleted site. Upload a new photo.`. 404 `Site not found.`. 409 with the database message when a photo write conflict occurs. |
| `GET /api/v1/org/conditions?site=&severity=&status=` | Approved admin | All filters optional. `site` is a slug of an active site. | `SiteCondition[]` of every site, newest observation first, with ID as the tie-break. All pages are read (US 10.0.3). | 403 `Only an organization admin can do this.`. 400 `The severity must be low, medium or high.` or `The status is not one of the condition statuses.`. 404 `Site not found.` |
| `PATCH /api/v1/org/conditions/{id}` | Approved admin | `{severity?, status?}`, at least one. `status` cannot be `in_work_order`: linking the condition to a work order sets it. | The updated condition. It sets `reviewed_by` and `reviewed_at`. | 403 as above. 400 `The condition id is not valid.`, `The body must be an object.`, `Send a severity or a status.`, `The severity must be low, medium, high or null.`, `The status is not one of the condition statuses.`, `Link this condition to a work order to set its status to In work order.`. 404 `Condition not found.`. 409 `A <from> condition cannot move back to <to>.`, or `The condition changed while you were reviewing it. Reload and try again.` |

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"contentType": "image/jpeg"}' "$BASE/api/v1/sites/Elk%20Island/conditions/photo-url"
```

```json
{"path": "6f1c.../4b1e2a7c-0d6b-4c55-9a51-2f3c8d9e1a77.jpg", "signedUrl": "https://<project>.supabase.co/storage/v1/object/upload/sign/site-condition-photos/..."}
```

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"category": "fallen_tree", "latitude": 53.61, "longitude": -112.85, "severity": "high", "description": "Tree across the trail", "photoPath": "6f1c.../4b1e2a7c-0d6b-4c55-9a51-2f3c8d9e1a77.jpg"}' \
  "$BASE/api/v1/sites/Elk%20Island/conditions"
```

```json
{"id": 140, "siteId": 44, "siteSlug": "Elk Island", "siteName": "Elk Island", "assetId": null,
 "category": "fallen_tree", "description": "Tree across the trail", "severity": "high", "status": "reported",
 "latitude": 53.61, "longitude": -112.85, "photoUrl": "https://...", "resolvedPhotoUrl": null,
 "reporterName": "", "observedAt": "2026-11-27T17:40:00Z", "inspectionOrderId": null, "workOrderId": null}
```

```bash
curl -X PATCH -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"status": "reviewed", "severity": "medium"}' "$BASE/api/v1/org/conditions/140"
```

The response is the updated condition, with `"status": "reviewed"` and `"severity": "medium"`.

#### Work orders (admin)

Work order `kind` is `repair`, `standing` or `education`. `status` is `open`, `closed` or
`combined`. `audience` is `everyone` or `assigned`. An assignment `status` is `assigned`,
`reported_done` or `confirmed`. All routes in this table return 403 `Only an organization admin
can do this.` for a caller who is not an admin, and 400 `The work order id is not valid.` for a bad
path ID.

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/org/work-orders?site=` | Approved admin | `site` (optional slug of an active site) | `WorkOrder[]`, newest first: `{id, siteId, siteSlug, siteName, assetId, kind, title, locationNote, targetDate, estimatedHours, skillsNeeded, status, audience, conditionIds, assignments, inspectionVisits, createdAt}`. `inspectionVisits` is `[{id, observedAt, category}]`, newest first, for a `standing` order; it is `[]` for other kinds (US 10.0.1). `assignments` is `[{id, personId, memberNo, displayName, assignedBy, status, completedConditionIds, reportNote, photoUrl, reportedAt, confirmedAt}]`; `assignedBy` is null for a self-pick. Deleted orders are left out. All pages of orders, linked conditions, assignments and inspection visits are read. | 404 `Site not found.` |
| `POST /api/v1/org/work-orders` | Approved admin | `{siteSlug, title, locationNote?, kind?, targetDate?, estimatedHours?, skillsNeeded?, assetId?, conditionIds?}`. `title` is required. `title` and `locationNote` are at most 500 characters. `kind` defaults to `repair`. A `repair` order needs `targetDate` (`YYYY-MM-DD`), not before today in Edmonton. An `education` order may omit it. A `standing` order must not send a target date, asset, hours, skills or condition ids (US 10.0.1). `estimatedHours`: 0 to 9999. `skillsNeeded`: at most 20 items of 1 to 50 characters. `assetId` must be an asset of the site. `conditionIds`: at most 50; each one must be at the same site, not resolved and not in another order (US 10.0.4, 10.0.5). | The new `WorkOrder`. Each linked condition gets `work_order_id` and status `in_work_order`. `create_work_order` inserts the order and links the conditions in one transaction. If a condition was linked, resolved or moved meanwhile, the transaction rolls back and nothing is saved (#682). | 400 `The body must be an object.`, `Choose a site.`, `The what to do is required.`, `The what to do is longer than 500 characters.`, `The location must be text.`, `The kind must be repair, standing or education.`, `A standing inspection order has no target date, asset, hours, skills or linked conditions.`, `The target date must be a date like 2026-11-20.`, `A repair order needs a target date.`, `The target date is in the past.`, `The estimated hours must be a number from 0 to 9999.`, `The skills needed must be a list of at most 20.`, `Each skill must be 1 to 50 characters.`, `The asset id is not valid.`, `That asset does not belong to the site.`, `The conditions must be a list of at most 50 ids.`, `Condition #<id> was not found.`, `Condition #<id> is at another site. One work order covers one site, so make one order per site.`, `Condition #<id> is already resolved.`, `Condition #<id> is already in work order #<n>.`. 404 `Site not found.`. 409 `A condition changed while saving the work order. Nothing was saved.`. |
| `PATCH /api/v1/org/work-orders/{id}` with `{audience}` | Approved admin | `{audience: "everyone" or "assigned"}`. A body that has the key `audience` takes this path. | `{audience}` | 400 `Choose everyone or assigned.`. 404 `Work order not found.` (unknown or deleted). |
| `PATCH /api/v1/org/work-orders/{id}` (edit) | Approved admin | `{title, locationNote?, targetDate?, estimatedHours?, skillsNeeded?, assetId?}` for an open order. `title` is required. A `repair` order requires `targetDate`. An `education` order keeps its saved date if the field is omitted. Send `null` or an empty string to clear it. A changed date cannot be in the past in Edmonton. A `standing` order refuses repair fields. The site, kind and linked conditions do not change. | `{id, updated: true}` | 400 the field messages of the POST row, or `A standing inspection order has no target date, asset, hours or skills.`. 404 `Work order not found.`. 409 `Reopen the work order before you edit it.` or `The work order changed while you edited it. Reload and try again.` |
| `DELETE /api/v1/org/work-orders/{id}` | Approved admin | None. Only a closed order. | `{id, deleted: true}`. `delete_work_order` unlinks the conditions and sets them to `reviewed`, clears `resolved_photo_path`, then sets `deleted_at`. The row, assignments, work parties and time entries stay, so the volunteer-hours report still shows the recorded time. | 404 `Work order not found.`. 409 `Close the work order before you delete it.`, or the database message. |
| `POST /api/v1/org/work-orders/{id}/close` | Approved admin | None | `{id, status: "closed"}`. In one transaction `close_work_order` sets the order closed, sets every linked condition resolved with `resolved_photo_path`, and sets each `reported_done` assignment confirmed. The close needs a report with a stored after photo and every linked task checked. | 404 `Work order not found.`. 409 `The work order is already closed.`, `The work order is not open.`, `Still clocked in: <names>. Clock out first.`, `A volunteer is still clocked in. Clock out first.`, `A person must report the work done with an after photo before you close the order.`, `Check every linked task before you close the order. Not done: #<ids>.`, `A completion report with an after photo is needed before you close the order.` or `The after photo is missing. Ask the person to report the work again.`. 400 when the database close function refuses the evidence. |
| `POST /api/v1/org/work-orders/{id}/reopen` | Approved admin | None | `{id, status: "open"}`. In one transaction `reopen_work_order` locks the order, sets confirmed assignments back to `assigned` and clears `closed_at` (#682). Conditions stay resolved. | 404 `Work order not found.`. 409 `The work order is not closed.` |
| `GET /api/v1/org/work-orders/{id}/assignments` | Approved admin | None | `WorkOrderAssignment[]` in the shape above, oldest assignment first. An unknown ID returns `[]`. | None. |
| `POST /api/v1/org/work-orders/{id}/assignments` | Approved admin | `{personId}`. The person must exist and must not be merged. | The updated assignment list. A second add of the same person changes nothing. | 400 `Choose a person.`. 404 `Work order not found.` or `Person not found.`. 409 `The work order is not open.` |
| `DELETE /api/v1/org/work-orders/{id}/assignments?personId=` | Approved admin | `personId` in the query. | The updated assignment list. | 400 `Choose a person.`. 404 `Work order not found.`. 409 `The work order is not open.` |

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"siteSlug": "Elk Island", "title": "Clear the fallen tree", "kind": "repair", "targetDate": "2026-12-05", "estimatedHours": 3, "skillsNeeded": ["Chainsaw"], "conditionIds": [140]}' \
  "$BASE/api/v1/org/work-orders"
```

```json
{"id": 77, "siteId": 44, "siteSlug": "Elk Island", "siteName": "Elk Island", "assetId": null, "kind": "repair",
 "title": "Clear the fallen tree", "locationNote": "", "targetDate": "2026-12-05", "estimatedHours": 3,
 "skillsNeeded": ["Chainsaw"], "status": "open", "audience": "everyone", "conditionIds": [140],
 "assignments": [], "inspectionVisits": [], "createdAt": "2026-11-27T17:50:00Z"}
```

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" -d '{"personId": 12}' \
  "$BASE/api/v1/org/work-orders/77/assignments"
```

```json
[{"id": 5, "personId": 12, "memberNo": "SAPAA-000012", "displayName": "Jane Doe", "assignedBy": "6f1c...",
  "status": "assigned", "completedConditionIds": [], "reportNote": null, "photoUrl": null,
  "reportedAt": null, "confirmedAt": null}]
```

```bash
curl -X PATCH -H "Cookie: $COOKIE" -H "Content-Type: application/json" -d '{"audience": "assigned"}' \
  "$BASE/api/v1/org/work-orders/77"
curl -X POST -H "Cookie: $COOKIE" "$BASE/api/v1/org/work-orders/77/close"
```

```text
{"audience": "assigned"}
{"id": 77, "status": "closed"}
```

#### Work orders (volunteer) and volunteer hours

These routes need a session. A token cannot use them.
A caller who loses their person link can still stop their own running clock.

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/work-orders` | Approved user (steward or admin) | None | `ClockedWorkOrder[]`, newest first: `{id, siteSlug, siteName, kind, title, locationNote, targetDate, runningEntry, totalMinutes, audience, tasks, assignments, myAssignment}`. Only `status = open` and not deleted, at an active, unarchived site. An `assigned` order is returned when the caller's person is on it, or when the caller still has a running clock on it. `runningEntry` is the caller's open `WorkOrderClockEntry` or null. `totalMinutes` is the caller's completed minutes on the order. `tasks` is `[{id, category, description}]` from the linked conditions. `assignments` is `[{personId, displayName}]` only. `myAssignment` is the caller's own full assignment row or null (US 11.0.3). All pages of orders, linked tasks, assignments and the caller's time entries are read. | None. |
| `POST /api/v1/work-orders/{id}/pick` | Approved user | None | `{id, status, alreadyPicked}`, where `id` is the assignment id. Adds the caller's person to an order with `audience = everyone`; several people can pick one order. A second pick returns the existing row. | 400 `The work order id is not valid.`. 403 `Your account is not linked to a person. Ask an admin.` or `This work order is only for the people an admin assigned.`. 404 `Work order not found.` (also on an archived or inactive site). 409 `The work order is not open.` |
| `POST /api/v1/work-orders/{id}/report-done` | Approved user who is assigned or picked the order | `{completedConditionIds?, note?, photoPath}`. Each condition id must be linked to the order. The note is at most 2000 characters. `photoPath` is required. It must be a key from the condition photo URL step in the caller's folder in `site-condition-photos`, and the file must exist. | `{id, status: "reported_done"}`. The order stays open; only an admin can close it. | 400 `The work order id is not valid.`, `A task is not part of this work order.`, `The note is longer than 2000 characters.`, `Add an after photo before you report the work done.`, `The photo did not save. Try again.`. 403 `Your account is not linked to a person. Ask an admin.` or `You are not assigned to this work order.`. 404 `Work order not found.`. 409 `The work order is not open.`, `The admin already confirmed this work order.` or `The work order changed while you reported it. Reload and try again.` |
| `POST /api/v1/work-orders/{id}/clock-in` | Approved user with a linked person | None | `WorkOrderClockEntry`: `{id, workOrderId, clockedInAt, clockedOutAt, minutes}`. The server keeps the time and `minutes` is null while the clock runs. A caller with a linked person who still has access to the open order gets the same running entry on a second press (US 11.0.3). | 400 `The work order id is not valid.`. 403 `Your account is not linked to a person. Ask an admin.` for an open order available to everyone. 404 `Work order not found.` for an unknown order, an archived or inactive site, or an assigned-only order the caller is not on. 409 `The work order is not open.`, `You reported this work done. An admin must reopen it before you can clock in again.`, `An admin completed this work order.`, or the trigger message when a close holds the order lock. |
| `POST /api/v1/work-orders/{id}/clock-out` | Approved user | None | The updated entry with `clockedOutAt` and `minutes`, rounded to the nearest whole minute and at least 0 (US 11.0.3). A clock can still be stopped after its site is archived or made inactive. | 400 `The work order id is not valid.`. 409 `You are not clocked in on this work order.` or `The clock is not running. Reload and try again.`. 500, which the page shows as `The time was not saved.` |
| `GET /api/v1/org/volunteer-hours?start=&end=` | Approved admin | `start` and `end` are required `YYYY-MM-DD` dates. Both are inclusive in Edmonton. The report puts each shift on its clock-in date and counts its full duration if completed. | `{startDate, endDate, totalMinutes, completed, running}`. Both lists have `userId` (the volunteer's Auth UUID), `personName` (`Unknown volunteer` when no person matches), `workOrderId`, `workOrderTitle` and `siteName`. Completed rows group shifts by linked person and work order and have `minutes`. The first completed shift supplies the row’s `userId`. Unlinked logins keep separate rows. Running rows have `clockedInAt` and `elapsedMinutes` for open clocks that started in the range. Only completed rows count toward `totalMinutes` (US 13.0.1). All pages are read. | 400 `The start date must be YYYY-MM-DD.`, `The end date must be YYYY-MM-DD.` or `The end date cannot be before the start date.`. 403 `Only an organization admin can do this.` |

```bash
curl -X POST -H "Cookie: $COOKIE" "$BASE/api/v1/work-orders/77/clock-in"
```

```json
{"id": 210, "workOrderId": 77, "clockedInAt": "2026-11-28T16:00:00.000Z", "clockedOutAt": null, "minutes": null}
```

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"completedConditionIds": [140], "note": "Tree cut and moved", "photoPath": "6f1c.../9a7d0c1e-1b2f-4c3d-8e9f-0a1b2c3d4e5f.jpg"}' \
  "$BASE/api/v1/work-orders/77/report-done"
```

```json
{"id": 5, "status": "reported_done"}
```

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/org/volunteer-hours?start=2026-11-01&end=2026-11-30"
```

```json
{"startDate": "2026-11-01", "endDate": "2026-11-30", "totalMinutes": 185,
 "completed": [{"userId": "6f1c...", "personName": "Jane Doe", "workOrderId": 77,
   "workOrderTitle": "Clear the fallen tree", "siteName": "Elk Island", "minutes": 185}],
 "running": []}
```

#### Work parties (US 11.0.1, US 11.0.2)

These routes use the [PoC work party migration](proposed-work-party-schema.md). An organization
admin must be an approved app admin with a membership (`organization_admins`) for the work order's
site organization. The separate work-order management routes require the approved app admin role.

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/org/work-parties` | Approved admin | None | `{schedulableOrderIds, parties, hasOrganizationAdminAccess?}`. The IDs are open repair orders at active, unarchived sites of the caller's organizations. The parties include past parties of the caller's organizations. `hasOrganizationAdminAccess` is `false` with two empty lists when a membership lookup finds no rows and the work party table is available, and `true` when the list loads for an admin with membership. A missing membership or work party table returns two empty lists without the flag. The route also omits the flag if a check for the work party table fails after an empty membership lookup. | 403 `Only an organization admin can do this.` |
| `GET /api/v1/org/work-orders/{id}/work-parties` | Organization admin | None | `{title, siteName, certificates: [{id, name}]}` for a schedulable order. Each certificate type belongs to the order's organization. | 400 `The work order id is not valid.`. 403 `This work order has no organization.` or `You do not manage this organization.`. 404 `Work order not found.`. 409 `Only open repair orders at active sites can have a work party.` |
| `POST /api/v1/org/work-orders/{id}/work-parties` | Organization admin | `{startsAtLocal, endsAtLocal, meetingPoint, hazardBriefing, roles: [{role, spots, certificateTypeIds}]}`. See the rules below. | `{id}` of the saved party. The party, roles and certificate links save in one transaction (`schedule_work_party`). | The errors of the GET row. 400 with the input message (below) or `Choose certificate types from this organization.`. 409 `This work order already has a work party on that Edmonton date.` |
| `GET /api/v1/work-parties` | Approved user | None | `WorkParty[]` that have not ended, on open repair orders at active, unarchived sites, sorted by start time, then ID. The route returns an empty list before the work party table is available. | None. |
| `POST /api/v1/work-parties/{id}/sign-up` | Approved user (session only) | `{role}`: `leader`, `first_aider`, `chainsaw_operator` or `general_labourer`. | `{partyId, role, signedUp: true}`. The `sign_up_for_work_party_role` function locks the role, checks that the party is still open, checks the caller's approved certificates on the party's Edmonton date with the same rules as `checkRoleCertifications`, and checks the open spots. A repeated sign-up returns success and adds no row (US 11.0.2). | 400 `The work party id is not valid.` or `Choose a work party role.`. 403 `This work order is only for the people an admin assigned.` (assigned-only order and the caller's person is not on it), `You need an approved certificate that is valid on the work party date: <names>.`, or another database refusal. 404 `Work party role not found.`. 409 for a full role or a closed party (database message). |

A party has `{id, workOrderId, startsAt, endsAt, meetingPoint, hazardBriefing, roles}`. The start
and end are ISO timestamps. Each role has `{role, openSpots, signedUp, certificates: [{id, name}]}`.
`openSpots` is the scheduled spots minus the sign-ups, never below 0. `signedUp` is true for a role
the caller holds. Other volunteers' IDs are not returned.

Schedule input rules (`lib/poc/workParties.ts`):

- `startsAtLocal` and `endsAtLocal` have the form `YYYY-MM-DDTHH:mm` in Edmonton. The time must
  occur once in Edmonton. The end must be after the start.
- `meetingPoint` is required, at most 240 characters. `hazardBriefing` is required, at most 1000
  characters.
- `roles` has 1 to 4 entries. Use each role key at most once. The list must include `first_aider`.
- Each role has 1 to 9999 `spots` and up to 50 distinct `certificateTypeIds`. The `first_aider`
  role needs at least one certificate type.
- Input messages: `Enter the work party details.`, `Enter the start date and time.`, `Enter a
  valid start time that occurs once in Edmonton.`, `The end time must be after the start time.`,
  `Enter the meeting point.`, `Use at most 240 characters for the meeting point.`, `Add at least
  one First Aider spot.`, `Choose a valid work party role.`, `Add each role only once.`, `Enter a
  whole number from 1 to 9999.`, `Choose up to 50 distinct certificate types.` and `Choose a
  certificate type for the First Aider.`

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"startsAtLocal": "2026-12-05T09:00", "endsAtLocal": "2026-12-05T13:00", "meetingPoint": "North gate", "hazardBriefing": "Chainsaw work. Wear boots.", "roles": [{"role": "first_aider", "spots": 1, "certificateTypeIds": [4]}, {"role": "general_labourer", "spots": 6, "certificateTypeIds": []}]}' \
  "$BASE/api/v1/org/work-orders/77/work-parties"
```

```json
{"id": 15}
```

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" -d '{"role": "general_labourer"}' \
  "$BASE/api/v1/work-parties/15/sign-up"
```

```json
{"partyId": 15, "role": "general_labourer", "signedUp": true}
```

```bash
curl -H "Cookie: $COOKIE" "$BASE/api/v1/work-parties"
```

```json
[{"id": 15, "workOrderId": 77, "startsAt": "2026-12-05T16:00:00.000Z", "endsAt": "2026-12-05T20:00:00.000Z",
  "meetingPoint": "North gate", "hazardBriefing": "Chainsaw work. Wear boots.",
  "roles": [{"role": "first_aider", "openSpots": 1, "signedUp": false, "certificates": [{"id": 4, "name": "Standard First Aid"}]},
            {"role": "general_labourer", "openSpots": 5, "signedUp": true, "certificates": []}]}]
```

#### Certification types

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/org/certification-types` | Approved admin | None | The organizations the caller manages, by name, each with its `types`: `[{id, name, types: [{id, organizationId, name, description, issuer, expiryRequired}]}]`. `expiryRequired` is `true` when a certificate of the type must have an expiry date. The response has `Cache-Control: private, no-store`. All membership and type pages are read. An admin with no membership gets `[]`. | 403 `Only an organization admin can do this.` |
| `POST /api/v1/org/certification-types` | Approved admin of the selected organization | `{organizationId, name, description, issuer, expiryRequired?}`. `name` is required, at most 200 characters. `description` is at most 4000 and `issuer` at most 200. Text is trimmed. Send strings for `description` and `issuer`, including `""` for an empty value. `expiryRequired` is an optional boolean; the default is `true`. | The saved `CertificationType`. | 400 `Invalid certification type.`, `Organization must be a valid id.`, `Name must be text.`, `Name is required.`, `Name must be at most 200 characters.`, `Description must be text.`, `Description must be at most 4000 characters.`, `Issuer must be text.`, `Issuer must be at most 200 characters.`, `Expiry required must be true or false.`. 403 `You do not manage this organization.`. 409 `This organization already has a certification type with that name.` (any letter case). |
| `PATCH /api/v1/org/certification-types/{id}` | Approved admin of the selected organization | `{organizationId, description, issuer, expiryRequired?}`. Omit `expiryRequired` to keep the saved value. The type name does not change. | The saved `CertificationType`. | 400 `Certification type must be a valid id.` and the field messages above. 403 `You do not manage this organization.`. 404 `Certification type not found.` (not in that organization). |

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"organizationId": 3, "name": "Standard First Aid", "description": "Two-day course", "issuer": "Red Cross", "expiryRequired": true}' \
  "$BASE/api/v1/org/certification-types"
```

```json
{"id": 4, "organizationId": 3, "name": "Standard First Aid", "description": "Two-day course",
 "issuer": "Red Cross", "expiryRequired": true}
```

#### Certificates (US 9.0.6, US 9.0.7)

These routes use `certificateRoute()`, so every response has `Cache-Control: private, no-store`.
A token cannot use them. The details are in [Certificate uploads](#certificate-uploads-us-906) and
[Certificate review](#certificate-review-us-907).

| Method and path | Caller | Request | Response | Errors (more than the common ones) |
|---|---|---|---|---|
| `GET /api/v1/me/certificates/types` | Approved user | None | Every certification type, by name: `[{id, organizationId, name, description, issuer, expiryRequired, organizationName}]`. | None. |
| `GET /api/v1/me/certificates?person=` | Approved user; `person` needs an admin | `person`: a `people.id` (optional). | `CertificateEntry[]`, newest first: `{id, typeId, typeName, organizationName, organizationId, expiryRequired, issuer, issueDate, expiryDate, status, originalFileName, createdAt, canReview, reviewedBy, reviewerName, reviewedAt, reviewNotes}`. `status` is `pending`, `approved` or `rejected`. The list covers every login of the person. | 400 `Invalid person.`. 403 `Only admins can read another person’s certificates.` |
| `POST /api/v1/me/certificates/upload-url` | Approved user | `{contentType, size}`. `contentType` is `application/pdf`, `image/jpeg`, `image/png` or `image/webp`. `size` is 1 byte to 15 MiB. | `{path, signedUrl}`: a one-use upload URL, key `<userId>/<uuid>.<ext>` in the private bucket `volunteer-certificates`. | 400 `Invalid certificate.`, `Choose a PDF, JPEG, PNG or WebP file.`, `Choose a non-empty file of at most 15 MiB.`. 500 `Something went wrong.` when the URL cannot be made. |
| `POST /api/v1/me/certificates` | Approved user | `{typeId, issuer, issueDate, expiryDate, path, originalFileName}`. `issuer` is 1 to 200 characters. Dates are `YYYY-MM-DD`. `expiryDate` can be null only when the type allows it, and must be on or after `issueDate`. `originalFileName` is at most 200 characters, with no control characters or slashes, and its extension must match the file. | A new pending `CertificateEntry`. An earlier entry never changes. | 400 `Invalid certificate.`, `Choose a valid certificate type or entry.`, `The uploaded file must belong to your account.`, `Enter a valid file name of at most 200 characters.`, `This certificate type is no longer available.`, `Enter an issuer of 1 to 200 characters.`, `Enter a valid issue date.`, `This certificate type requires an expiry date.`, `Enter a valid expiry date.`, `The expiry date must be on or after the issue date.`, `The uploaded file could not be read. Upload it again.`, `Choose a non-empty file of at most 15 MiB.`, `The file must contain a PDF, JPEG, PNG or WebP that matches its file name.`, `The certificate dates were refused. Check the type’s expiry rule and submit again.`. 409 `This file is already submitted. Upload a new file for a renewal.` |
| `GET /api/v1/me/certificates/{id}/file` | Owner or admin | `preview=1` (optional) | Default: 303 redirect to a signed download URL that is valid for 60 seconds. With `preview=1`: the file bytes, with `Content-Disposition: inline` and `X-Content-Type-Options: nosniff`. | 400 `Choose a valid certificate type or entry.`. 403 `You cannot read this certificate.`. 404 `Certificate not found.`. 415 `This certificate file cannot be previewed.`. 502 `The certificate preview could not be loaded. Try again.`. 500 when the URL cannot be signed. |
| `DELETE /api/v1/me/certificates/{id}` | Owner or admin | `{confirmed: true}` | `{id}`. It removes the stored file first, then the row. | 400 `Confirm permanent certificate deletion.` or `Choose a valid certificate type or entry.`. 403 `You cannot read this certificate.`. 404 `Certificate not found.`. 502 `The certificate file could not be deleted. Nothing was removed from your profile. Try again.`. 503 `The file was removed, but the certificate record could not be deleted. Try Delete again.` |
| `GET /api/v1/org/certificates` | Approved admin | None | `CertificateReviewEntry[]`: pending entries of the organizations that the caller manages, oldest first, each with `memberName`. An admin with no organization link gets `[]`. | 403 `Only an organization admin can do this.`. 500 when a member name cannot be read. |
| `POST /api/v1/org/certificates/{id}/review` | Approved admin linked to the type's organization | `{status: "approved" or "rejected", notes}`. `notes` is at most 4000 characters after trim. A rejection needs a reason. | `CertificateReviewResult`: the certificate fields and review audit, with `canReview: false`, and without `typeName`, `organizationName`, `organizationId` and `expiryRequired`. | 400 `Invalid certificate.`, `Choose a valid certificate type or entry.`, `Choose Approve or Reject.`, `Enter review notes of at most 4000 characters.`, `Enter a reason for rejection.`, or the database message for a missing required expiry date. 403 (database message: wrong role or organization). 404 (database message: no entry). 409 (database message: already reviewed). 500 `Something went wrong.` for another failure. |

Upload and save a certificate:

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"contentType": "application/pdf", "size": 182044}' "$BASE/api/v1/me/certificates/upload-url"
```

```json
{"path": "6f1c.../2f6a9c1d-7e4b-4a2f-9c3d-1b2e3f4a5b6c.pdf", "signedUrl": "https://<project>.supabase.co/storage/v1/object/upload/sign/volunteer-certificates/..."}
```

Send the file to `signedUrl` as multipart form data, as `uploadCertificate` in `client.ts` does
(`cacheControl` is `0`, no upsert). Then save the details:

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"typeId": 4, "issuer": "Red Cross", "issueDate": "2026-05-01", "expiryDate": "2029-05-01", "path": "6f1c.../2f6a9c1d-7e4b-4a2f-9c3d-1b2e3f4a5b6c.pdf", "originalFileName": "first-aid.pdf"}' \
  "$BASE/api/v1/me/certificates"
```

```json
{"id": 21, "typeId": 4, "typeName": "Standard First Aid", "organizationName": "Beaver Hills Land Trust",
 "organizationId": 3, "expiryRequired": true, "issuer": "Red Cross", "issueDate": "2026-05-01",
 "expiryDate": "2029-05-01", "status": "pending", "originalFileName": "first-aid.pdf",
 "createdAt": "2026-11-27T18:10:00Z", "canReview": true, "reviewedBy": null, "reviewerName": null,
 "reviewedAt": null, "reviewNotes": null}
```

```bash
curl -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"status": "approved", "notes": ""}' "$BASE/api/v1/org/certificates/21/review"
curl -X DELETE -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"confirmed": true}' "$BASE/api/v1/me/certificates/21"
```

```text
{"id": 21, "typeId": 4, "issuer": "Red Cross", "issueDate": "2026-05-01", "expiryDate": "2029-05-01",
 "status": "approved", "originalFileName": "first-aid.pdf", "createdAt": "2026-11-27T18:10:00Z",
 "canReview": false, "reviewedBy": "6f1c...", "reviewerName": "Jane Doe",
 "reviewedAt": "2026-11-27T18:12:00Z", "reviewNotes": ""}
{"id": 21}
```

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
| `getAllSiteReportsPage` | `requireApprovedCaller` | URL query string with optional `page`, `sort`, `q`, `site`, `steward`, `from`, and `to`. | `{items: SiteReportSummary[], page, pageSize: 20, total}` for active, unarchived reports across all sites. Returns `{searchTooBroad: true}` when the search exceeds the report query limit. | `Sign in to view inspection reports.` or a database error. |
| `getSiteReportPage` | `requireApprovedCaller` | Positive integer `siteId` and URL query string with optional `page`, `sort`, `steward`, `from`, `to`, and `report`. | `{items: FormResponse[], page, pageSize: 20, total, linkedReport: FormResponse or null}`. Only the owner or an admin receives hidden answers. Returns `{searchTooBroad: true}` when the steward search exceeds the report query limit. | `Only approved users can view this data.`, `Site not found` for an invalid ID, or a database error. |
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
| `createSite` | `requireApprovedAdmin` | `namesite` (1 to 200 characters after trim), `ab_county`, `protectedAreaId` (default `null`), optional `aboutArea` | `{ok}` or `{ok: false, error}`. Inserts an active site with the trimmed name. | Invalid fields, duplicate site, unavailable county or protected area, or a refused save. |
| `updateSite` | `requireApprovedAdmin` | `id`, `namesite` (same limit as create for a new name), `ab_county`, `protectedAreaId` (default `null`), optional `{isActive, aboutArea}` | `{ok}` or `{ok: false, error}`. Updates one unarchived site. An unchanged longer name remains in place. | The same as `createSite`, plus an invalid, missing, or archived site. |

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

`addUser` requires at least 6 characters, including a non-whitespace character. It sends a
valid password to Auth as entered. When editing an existing account, `updateUser` keeps the
current password if none is supplied.

| Action | Caller check | Input | Returns | Errors |
|---|---|---|---|---|
| `getAllUsers` | `requireApprovedAdmin`. Other callers get `[]`. | None | `{id, email, role, authenticated, accessRejected?, request?, personId?, personLinkUnavailable?, displayName?, memberNo?}[]` read from `app_metadata`, `access_requests`, `person_logins` and the linked `people` row. It calls `auth.admin.listUsers` page by page, 1000 users a page, until a page is not full. `request` (US 5.0.7) is `{fullName, email, phone, reason, otherDetails, status, termsVersion, terms, acceptedAt, createdAt, decidedBy, decidedAt}`. `terms` holds the two accepted terms of that version. `decidedBy` is the deciding admin's email, or `A removed admin` when the login no longer exists. `personId` is the person linked to that login, for the account sheet link (F010, #475). `displayName` and `memberNo` are the linked person's name and permanent member number, when the person has them (F014a, #530). A login with no person has neither field. | Returns `[]` when any user page fails, so the page never shows a part of the list. Throws `Access requests could not load. Try again.` when the `access_requests` read fails. A failed `person_logins` read leaves the person fields out and sets `personLinkUnavailable`. |
| `addUser` | `requireApprovedAdmin` | `{email, password, role?, authenticated?}`, where role is `admin` or `steward` and a supplied approval value must be a boolean. | `{success: true}` or `{success: false, error}`. Writes `role` (default `steward`) and `authenticated` (default `false`) to `app_metadata`. | `Only admins can manage user accounts.`, `Choose Admin or Steward.`, `Invalid account approval value.`, or the auth message. |
| `updateUser` | `requireApprovedAdmin` | `{id, email, password?, role, authenticated, accessRejected?}`, where role is `admin` or `steward`. | First saves the decision (approved, rejected or pending) with `decide_access_request`, then saves the email, role and password in Auth. Approval clears account rejection. Other metadata keys are preserved. | Refuses invalid roles or approval values, conflicting decisions and self-rejection. An admin cannot remove their own approval. A failed decision returns `The decision was not saved. Reload and try again.` and changes nothing. When only the Auth update fails after a changed decision, it returns `The access decision was saved, but the other changes were not: <message>`. |
| `decideAccessRequest` | `requireApprovedAdmin`. The admin ID comes from the session. | `userId` (UUID), `decision` (`approved` or `rejected`) | `{success: true, alreadyDecided}` from `decide_access_request`. `alreadyDecided` is true when the request and the account already had this decision, so nothing changed. | `Only admins can manage user accounts.`, `User not found.` (bad UUID or `P0002`), `Choose approve or reject.`, `You cannot reject your own account.`, or `The decision was not saved. Reload and try again.` |
| `deleteUser` | `requireApprovedAdmin` | `userId` (UUID) | `{success: true}` or `{success: false, error}` | Refuses an invalid ID, a caller without approved admin access, or a self-delete. Reports a confirmed missing account, an Auth authorization or server failure, or another refusal. If a transport error leaves the result unconfirmed, the message asks the admin to reload Accounts and check. The server records only the error category, valid HTTP status and recognized Auth code when available. |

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
| `permanently_delete_site` | `p_site_id bigint` | The `get_site_delete_impact` result from before the delete. It raises `P0002` when the site does not exist and an error when the site is not archived. It sets `site_id` to `null` on `form_responses`, `attachments` and `homepage_image_uploads`, then deletes the site and queues unreferenced photo paths and the site's GPX files (bucket `gpx-tracks`, #630) in the same transaction. It takes the site delete advisory lock first (#637). | `service_role` only. | `permanentlyDeleteSite` |
| `site_delete_photos_referenced` | `p_photo_paths text[]` | `text[]`: the given paths that a condition or assignment still references. One call for a cleanup batch (#622). | `service_role` only. | Photo cleanup worker. |
| `site_delete_gpx_referenced` | `p_photo_paths text[]` | `text[]`: the given GPX paths that a `gpx_tracks` row still uses (#630). | `service_role` only. | Photo cleanup worker. |
| `complete_site_photo_cleanup` | `p_bucket text, p_photo_paths text[]` | `void`. Marks the pending jobs of one bucket complete. The paths go in the request body, so a batch of 100 does not pass the URL limit (#622). | `service_role` only. | Photo cleanup worker. |
| `get_site_delete_photo_paths` | `p_site_id bigint` | `setof text`: original condition, resolution and assignment photo paths. Kept on the server. | `service_role` only. | Impact and permanent-delete functions. |
| `is_site_delete_photo_referenced` | `p_photo_path text, p_excluded_site_id bigint default null` | `boolean`: whether a condition or assignment still references the path, optionally excluding one site. | `service_role` only. | Impact, permanent delete and photo cleanup worker. |
| `guard_site_delete_photo_reuse` | None (trigger) | `trigger`: rejects queued/completed paths with `23514`; a running permanent delete of the site returns `PT409` without waiting. Archive, restore and rename do not conflict (#637). `security invoker`, empty search path. | `service_role` only; browser writes to the two photo tables must stay revoked. | Photo writes to `site_conditions` and `work_order_assignments`. |

The service-role-only helpers `get_site_delete_photo_paths(bigint)` and
`is_site_delete_photo_referenced(text, bigint default null)` read original condition photos,
resolved condition photos and work order assignment photos. Paths are not part of the browser
impact result. `site_photo_cleanup` has RLS with no browser policies. A row is queued only when
no reference survives the delete. The worker checks references again before using the Storage
API on `site-condition-photos`. Referenced photos are retained and their jobs are marked
completed, so they do not keep the queue pending forever. Mixed batches mark both retained
and removed jobs complete after the storage request succeeds. A failed reference check,
storage request or progress write leaves the jobs of that bucket pending for retry. The other
bucket of the batch still saves its progress. A permanent delete also queues the site's GPX
files with the bucket `gpx-tracks`. The worker keeps a GPX file that a `gpx_tracks` row still
uses (`site_delete_gpx_referenced`) and removes the others (#630). The worker loads up to 100
pending jobs for each bucket, so a bucket that keeps failing does not hold back the other one.
A job of another bucket stays pending. Completed jobs
retain their paths as tombstones. Photo-write triggers take the site and path
locks and reject reuse of a queued or completed path. This prevents a late report from linking
to a file that cleanup removes. The trigger stays `security invoker`: all photo-table writes
must use the service role after API authorization. Status-only updates with unchanged photo
paths and links need no new lock. For a changed photo or link, the trigger tries the shared site delete
advisory lock and does not wait (#637). Only `permanently_delete_site` takes that lock in
exclusive mode, so archive, restore and rename do not block a photo write. A conflict aborts that write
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
| `gpx_tracks` | None | None | Read all, only with role `steward` or `admin`. No browser insert: `saveGpxTrack` uses the service role after the visit check. The service role also stores `map_line` (#636). | Delete own rows | Delete | All | `20261020000000`, `20261024020000`, `20261120190000` (`form_response_id`, insert policy dropped, #334) |
| Storage bucket `gpx-tracks` (private, 50 MiB) | None | None | Read all and upload `.gpx` into the own folder (`<user id>/...`), only with role `steward` or `admin` | Delete in the own folder | Delete | All | `20261020000000` |
| `export_jobs` | None (revoked) | Read own jobs | Read own jobs | Same | None. `POST /api/export` writes with the service role. | All | `20261024010000` |
| `organizations`, `site_assets`, `work_orders`, `site_conditions` (POC) | None | None | None | None | None. The `/api/v1` routes use the service role after the caller check. | All | `20261102000000` |
| `work_order_time_entries` (POC) | None | None | None | None | None. The `/api/v1` routes use the service role after the caller check. | All | `20261106010000` |
| Storage bucket `site-condition-photos` (private, 15 MiB, POC) | None | None | None | None | None. The API makes one-use signed upload and read URLs. | All | `20261102000000` |
| `access_terms` | None (revoked) | Read all | Read all | None | None. US 5.0.8 adds the edit policy. | All | `20261106000000` |
| `access_requests` | None (revoked) | Read own `id`, `user_id`, `status`, `created_at`. Insert one own pending row with their own email. | Same read columns on own row | Same | Same read columns on own row. Admins review requests through `getAllUsers` and decide through `decide_access_request` (US 5.0.7), both with the service role after `requireApprovedAdmin`. | All | `20261106000000`, `20261106030000`, `20261107010000`, `20261113000000` |
| `site_photo_cleanup` | None (revoked) | None (revoked) | None (revoked) | None | None. Approved admins use server actions. | Select, insert and update. No delete grant; completed paths remain as tombstones. | `20261120180000`, `20261127000000` |
| `organization_history` (#546) | None (revoked) | None (revoked) | None (revoked) | None | None. Only `rename_organization` and `remove_unlinked_organization` write a row, in the same transaction as the change. | Select only. | `20261127020000` |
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
Unchanged fields can be omitted. A successful update returns `{ "updated": true }`. The 400
messages are `Provide a valid image id and kind.`, `Provide photo fields only.` (an empty body, a
body that is not an object, or an unknown field), `Invalid <field>.` (not text, or too long) and
`Enter a valid date.`.

```bash
curl -X PATCH -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d '{"caption": "North gate, after repair", "date": "2026-10-02"}' \
  "$BASE/api/site-images?id=88&kind=attachments"
```

```json
{"updated": true}
```

The caller must have an approved session. For an attachment, the report writer check admits
only the report owner or an approved admin and rejects archived reports. For a standalone
homepage image, the uploader or an approved admin can edit it. A signed-out caller gets 401;
an unapproved or unauthorized caller gets 403 `Forbidden`. An absent photo gets 404 `Photo not
found.`. Only an approved admin gets 404 `Report not found.` for an absent or archived attachment
report. The same request from a steward gets 403. A database failure gets 500
`Photo details were not saved. Try again.`. Delete permissions remain admin-only. The v1 photo response supplies `canEdit` for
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
Every response uses `Cache-Control: private, no-store`. The route table with every error and the
examples is in [Certificates](#certificates-us-906-us-907). The migration `20261114020000_create_volunteer_certificates.sql` creates the table and private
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
