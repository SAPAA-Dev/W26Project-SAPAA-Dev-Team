# Software Design

This page is the architecture document of the SAPAA system. It gives the context and the goals,
the high-level design, the key decisions and trade-offs, the data flow and the integration points,
the data model, and the list of sequence diagrams. The diagrams are in `docs/assets/` (Mermaid
source) and `docs/images/` (SVG). This page links to them and does not copy them. The diagrams mark
the parts that are proposed. A proposed part does not exist in the code. It is a design proposal for
a user story, not a decision.

Review history:

- October 13, 2026: checked against `main` at ceb5188, the Sprint 2 release, merged in
  [#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284).
- November 3, 2026 (Sprint 4): the architecture text, [Interfaces](#interfaces),
  [Web app structure](#web-app-structure) and the [technologies](#list-of-technologies-used) were
  checked against `sprint-4` at `7225deef`. That branch has the Sprint 3 release, the V3 production
  updates (#344) and the proof of concept (#356).
- November 27, 2026 (Sprint 5): the architecture text and diagram, the data model, the storage
  buckets, the integration points and the sequence diagram list were checked against `sprint-5` at
  `ee41c02f`, with the 74 files in `webapp/supabase/migrations/`.

---

## Context and goals

SAPAA (Stewards of Alberta's Protected Areas Association) stewards are volunteers. They visit about
270 protected areas in Alberta and file a Site Inspection Report (SIR) after each visit. The SAPAA
Stewards web application (SIR-SAPAA, `webapp/`) keeps the reports, the sites and the volunteer
records in one place. The StewardLog mobile app (`FNR/`) shows site data and keeps an offline copy of
it. The organization tools of the v4.0 proof of concept (`/v2/org`) add organizations, site assets,
site conditions, work orders, work parties, certificates and volunteer hours. They run on a separate
proof of concept database (see the [README](https://github.com/UAlberta-CMPUT401/F26project-SAPAA#readme)).

The users and their access:

| User | How the code identifies the user | What the user can do |
| --- | --- | --- |
| Applicant | Signed in, `app_metadata.authenticated` is not true | Send an access request and see its status (US 5.0.5 to 5.0.9). The middleware blocks every other page and API. |
| Steward or volunteer | Signed in and approved (`app_metadata.authenticated = true`) | See sites and the map, file and edit their own reports, upload photos and GPX tracks, report site conditions, pick up and clock in on work orders, upload certificates, sign up for work party roles. |
| Admin | Approved, and `app_metadata.role = 'admin'` | All steward actions, and manage sites, reports, accounts, people, memberships, access terms, API tokens, work orders and volunteer hours. |
| Organization admin | Admin with a row in `organization_admins` | Review certificates and schedule work parties for that organization. |
| API token holder | `Authorization: Bearer sapaa_pat_...` | Read-only access to selected `/api/v1` data, with personal fields removed (US 6.0.2, 6.0.3). |

The roles in detail are in
[User Model: Roles and permissions as implemented](user-model.md#roles-and-permissions-as-implemented).

Goals:

- Keep the inspection data that the client owns. A delete archives data first. A permanent delete
  needs an archived item and a confirmation (see [Key decisions](#key-decisions-and-trade-offs)).
- Check the caller on the server before each read and write. Do not trust the browser.
- Support work in the field with a weak network: offline map tiles (US 4.0.2) and the offline copy
  in the mobile app.
- Keep the running cost low: Vercel, one Supabase project and one S3 bucket.
- Let SAPAA read its data with scripts and a command-line tool (US 6.0.2, 6.0.3).

Constraints:

- Production has one Supabase project and no staging database. A person applies each new migration
  by hand in the Supabase dashboard.
- All GitHub Actions jobs run on one self-hosted runner on the team's Cybera instance.
- The StewardLog mobile app and its legacy tables come from earlier teams. The web app reads only
  `luperson` from the legacy tables.

---

## High-level design

The system has five layers: client, application, data and storage, external services, and build
tooling. The [architecture diagram](#architecture-diagram) shows them. The other diagrams are:

| Diagram | Mermaid source | What it shows |
| --- | --- | --- |
| Architecture | [Architecture.mmd](assets/Architecture.mmd) | All parts of the system and the connections between them |
| ER diagram, web app | [ER_Diagram.mmd](assets/ER_Diagram.mmd) | Each table, column and foreign key that the migrations make |
| ER diagram, legacy | [ER_Diagram_Legacy.mmd](assets/ER_Diagram_Legacy.mmd) | The legacy tables of the mobile app that the code reads |
| ER diagram, proposed | [ER_Diagram_Proposed_User_Stories.mmd](assets/ER_Diagram_Proposed_User_Stories.mmd) | The tables and columns that the user stories proposed. Some exist now. |
| UML class diagram, services | [UML_Class_Diagram.mmd](assets/UML_Class_Diagram.mmd) | Server actions, route handlers and `/api/v1` modules |
| UML class diagram, data models | [UML_Class_Diagram_Models.mmd](assets/UML_Class_Diagram_Models.mmd) | One class for each table |
| Sequence diagrams | See [Sequence diagrams](#sequence-diagrams) | The calls of each key flow |

### Architecture diagram

The diagram shows all the parts of the system and how they connect. Use it to find which part owns a feature before you change the code. The Winter 2026 diagram (`images/Architecture.png`) is not correct. It shows Prisma, Cybera RAC, and a React server that the mobile app calls. The code does not use them.

[Mermaid source](assets/Architecture.mmd)

![SAPAA architecture diagram](images/Architecture.svg)

[Open the diagram at full size](images/Architecture.svg)

The legend in the diagram explains the shapes. A rectangle is a component in this repository. A cylinder is a data store. A hexagon is an external service. A dashed shape or a dashed arrow is proposed. An arrow label tells the data or the call.

The system has five layers:

1. **Client layer.** Admins and stewards use the web app in a browser. Stewards use the StewardLog mobile app (`FNR/`). The mobile app keeps an offline copy of site data in expo-sqlite (`FNR/src/services/database.ts`). A script or the command-line tool `sapaa` (`webapp/public/cli/sapaa.mjs`, US 6.0.3) reads `/api/v1` with a personal access token. The Google Sheets script (`googleSheets/code.gs`) was removed from the repository in c7f7cb4 (#118).
2. **Application layer.** The Next.js web app (`webapp/`) runs on Vercel. `webapp/middleware.ts` refreshes the session and sends a signed-out user to `/login`. It also blocks a user that an admin has not approved: that user can load only `/sites`, which shows the "Awaiting Admin Approval" screen. Other pages redirect to `/sites`, and an API call or a server action gets 403 (#238, #240). An approved user who opens `/sites` goes to `/v2/sites`, the current user interface. A `/api/v1/` request with an `Authorization: Bearer sapaa_pat_` header skips the session check in the middleware if it is a `GET`. Any other method gets 403. The route then checks the token (US 6.0.2). See [API Documentation: Middleware](api-documentation.md#middleware). The v2 pages (`webapp/app/v2/`) read and write through the REST API in `webapp/app/api/v1/` (see [Web app structure](#web-app-structure)). The older pages and the admin tools call server actions in `webapp/utils/`, which call Supabase with supabase-js (`webapp/utils/supabase/`). The server actions include the steward assignment (`webapp/utils/steward-actions.ts`), the KML import (`webapp/utils/kml-import-actions.ts`), the person and membership records (`webapp/utils/person-actions.ts`, `webapp/utils/membership-actions.ts`) and the access terms (`webapp/utils/access-terms-actions.ts`). The other API route handlers (`webapp/app/api/`) make presigned S3 URLs, list, edit and delete images, return the profile data, start the PDF job (`webapp/lib/pdf/processPdfJob.ts`) and the export of all files (`webapp/lib/export/processExportJob.ts`). The web app does not call the OpenCage API. The mobile app has no server of its own. It calls Supabase directly.
3. **Data and storage layer.** One Supabase project holds the PostgreSQL database, Supabase Auth, five private Storage buckets, and three Edge Functions (`get-users`, `add-user`, `delete-user`) that the mobile admin screens call (`FNR/src/services/adminAuth.ts`). The buckets are `kml-imports` (KML uploads), `gpx-tracks` (GPX files, US 2.0.9), `site-condition-photos` (condition photos and work order after photos), `person-photos` (person photos) and `volunteer-certificates` (certificate files, US 9.0.6). The source of the Edge Functions is not in this repository. An AWS S3 bucket holds inspection photos, homepage photos, PDF files and the ZIP files of the export of all files. The browser uploads a photo directly to S3 with a presigned URL. See [Media Storage Architecture](aws-architecture.md).
4. **External services.** The web login page (`webapp/app/login/page.tsx`) uses the Supabase browser helpers in `webapp/services/auth.ts` for email and password, Google, and Microsoft sign-in. The mobile app uses `FNR/src/services/auth.ts`. Supabase Auth sends the six-digit code for a password reset (US 5.0.2). The mobile app gets coordinates from the OpenCage Geocoding API. The web maps (`webapp/components/map/SiteMap.tsx` and `webapp/app/v2/_components/map/`) use MapLibre GL with a Protomaps basemap style from `api.protomaps.com`. The Protomaps key is in `NEXT_PUBLIC_PROTOMAPS_API_KEY`. The admin dashboard has no heat map on `sprint-5`, and no web app file imports Leaflet. The mobile map shows a Google My Maps embed. The site page shows an iNaturalist link that an admin can edit (`webapp/lib/sitePageFields.ts`). The web app does not call the iNaturalist API. The API is proposed for US 4.0.5 and US 4.0.7.
5. **Build and documentation tooling.** GitHub Actions runs the Jest tests, the hook tests, and the MkDocs build on each push (`.github/workflows/ci.yaml`). On each pull request, it runs the PR checks, the labeler, the reviewer gate, the diagram update (`.github/workflows/diagrams.yaml`) and the diagram SVG check (`diagram-svg-check.yaml`). On a pull request to `main` or `release`, and by hand, it runs the Cypress tests against a local Supabase (`e2e.yaml`). On a push to `main`, it publishes this site to GitHub Pages (`.github/workflows/gh-pages.yaml`). After CI passes on course `prod`, `sapaa-dev-release.yaml` copies the release to the SAPAA-Dev repository, which Vercel builds. Every job runs on the self-hosted runner named **CI** on the team's Cybera instance (`runs-on: self-hosted`). See [SAPAA Dev production deployment](sapaa-dev-production-deployment.md).

### How the diagrams are generated

Each diagram has a Mermaid source in `docs/assets/` and a rendered SVG in `docs/images/`. Run `npm run diagrams` from the repository root to update them. The tool in `tools/diagrams/` does these steps:

1. It makes the current schema from the migrations in `webapp/supabase/migrations/` and writes the generated part of the ER diagram and of the data model diagram.
2. It reads the exported functions and route handlers of the web app and writes the generated part of the services diagram.
3. It warns when a hand-written diagram names a table or a column that a migration removed.
4. It renders each source that changed to SVG.

The tool changes only the text between the `%% BEGIN GENERATED` and `%% END GENERATED` markers. All other text in a source is hand-written. On each pull request to `main` or `release`, a workflow runs the tool and commits the changes to the pull request branch. See [Contributing: Diagrams](contributing.md#diagrams).

### Web app structure

This section describes `webapp/` on `sprint-5` at `ee41c02f`.

#### Folders

| Folder | What it holds |
| --- | --- |
| `app/v2/` | The current user interface ("v2"). Pages: `sites`, `sites/[slug]`, `sites/[slug]/inspect`, `reports`, `reports/[id]`, `photos`, `work-orders`, `members`, `me`, `me/settings`, `manage`, the admin pages `admin/accounts`, `admin/people`, `admin/membership`, `admin/certificates`, `admin/api-tokens`, and the organization pages `org`, `org/sites`, `org/conditions`, `org/work-orders`, `org/work-orders/[id]/schedule`, `org/organizations`, `org/organizations/[id]`, `org/certification-types`, `org/volunteer-hours`. Shared parts are in `app/v2/_components/` and `app/v2/_lib/`. |
| `app/admin/`, `app/detail/`, `app/sites/`, `app/profile/`, `app/gallery/`, `app/reports/`, `app/people/` | The older pages. The admin dashboard, the form editor and the older site and report pages are still here. |
| `app/login/`, `app/signup/`, `app/forgot-password/`, `app/reset-password/`, `app/auth/` | Sign-in, sign-up, password reset and the auth route handlers. |
| `app/api/v1/` | The REST API that the v2 pages use. Each `route.ts` only calls a function in `lib/api/v1/server/`. |
| `app/api/` (other folders) | The older route handlers: profile, image lists and edits, S3 presign, PDF export, export of all files, OpenAPI. |
| `lib/api/v1/` | `server/` (the handlers, the caller and token check in `auth.ts`, the service-role client in `db.ts`, and one module for each domain, for example `workOrders.ts`, `workClock.ts`, `workParties.ts`, `certificates.ts`, `apiTokens.ts`, `data.ts` and `volunteerHours.ts`), `client.ts` (the typed browser client) and `types.ts` (the request and response types). |
| `lib/map/` | Boundary, GPX and KML parsing, the Protomaps style (`basemap.ts`) and the offline tile cache (`offline/`). |
| `lib/pdf/`, `lib/export/`, `lib/s3/` | The PDF job, the export of all files and the shared S3 client. |
| `lib/poc/` | Proof of concept helpers: boundary file parsing and the condition status order. |
| `utils/` | Server actions (`admin-actions.ts`, `steward-actions.ts`, `form-actions.ts`, `kml-import-actions.ts`, `gpx-track-actions.ts`, `site-priority-actions.ts`, `person-actions.ts`, `membership-actions.ts`, `access-terms-actions.ts`), the query modules in `supabase/` (see [Query modules](#query-modules-379)) and the shared caller checks (`auth-checks.ts`). |
| `components/` | Components that the older pages use, and the shared map parts (`components/map/`), for example the offline tile protocol. |
| `public/cli/` | The command-line tool `sapaa.mjs` (US 6.0.3). The middleware serves it with no session. |
| `supabase/migrations/` | The schema. A person runs each new file in the Supabase dashboard for production. |

#### v2 user interface

The v2 pages are a mobile-first interface with a bottom tab bar: Sites, Reports, Work, Photos and
You, and Manage for an admin (`app/v2/_components/BottomNav.tsx`). The layout (`app/v2/layout.tsx`) starts the reads of
`/api/v1/me` and `/api/v1/sites` while the page scripts load. The middleware sends an approved
user from `/sites` to `/v2/sites`. The v2 pages use the REST API v1 for their data. The admin parts
of v2 still call some server actions, for example `updateUser`, `assignSiteSteward` and the KML
import, and some older routes, for example `PATCH /api/site-images` and `/api/pdf`.

#### REST API v1 layer

Each `/api/v1` handler is wrapped by `route()` in `lib/api/v1/server/auth.ts`. `route()` checks that
the caller is signed in and approved, runs the handler, returns JSON, and maps an `HttpError` to its
status. The handler then makes the admin or owner check of that route, and reads with the
service-role client. The GPX track list and delete use the signed-in client, so RLS decides. The
report writes reuse the server actions of the older pages (`addSiteInspectionReport`,
`uploadSiteInspectionAnswers`, `updateSiteInspectionAnswers`, `requireReportWriter`), so both
interfaces have the same rules. A report edit calls `replace_report_answers` once, so the date
update, the delete of the old answers and the insert of the new answers commit together (#411).
Safe reads can stay in the browser cache for 30 seconds for a
caller who is not an admin. When a request has an `Authorization` header, `requireCaller()` checks a
personal access token and ignores the cookies. A token caller is a read-only admin: it can send
only `GET` to `data`, `sites`, `reports`, `form` and `map/boundaries`, and `redactPersonal()` sets
the personal fields of the response to null. The full list of routes is in
[REST API v1](api-documentation.md#1a-rest-api-v1-apiv1).

#### Query modules (#379)

The query functions are in one module for each domain in `webapp/utils/supabase/`.
Each domain module starts with `'use server'`. The function bodies, caller checks, database
calls, arguments and return types stay the same.

| Module | Domain |
|---|---|
| `sites.ts` | Sites, counties, protected area boundaries and site page fields |
| `reports.ts` | Inspection reports, answers, report ownership, archive and delete |
| `media.ts` | Inspection attachments, homepage image uploads and attachment metadata |
| `forms.ts` | Form questions, response types and the date-of-visit question |
| `tracks.ts` | GPX track reads and map track loading |
| `users.ts` | Current user ID and steward lookup |
| `statistics.ts` | Inspection counts, dates, SIR summaries and chart data |

`queries.ts` re-exports the existing functions and types. It has no query code and no
`'use server'` directive. Next.js uses the server actions declared in the domain modules.
The webapp callers and their test mocks import the domain modules directly. The module split
test still imports `queries.ts` to check that its exports match the domain exports.
Old imports on other branches keep working during the first sprint after the split merges.
New query code goes in the domain module. Remove the re-exports in a later PR, after the teams
have moved their open branches and all old imports.

`queryErrors.ts` holds the shared error text. It exports no server action.
Media writes import `requireReportWriter` from `reports.ts`. Report editing imports
`getDateOfVisitQuestionId` from `forms.ts`. Domain modules do not import `queries.ts`.
The PDF read helpers stay in the server-only `lib/pdf/reportQueries.ts` module.

See the [merge plan](project-management.md#query-module-split-379) and the
[acceptance checks](traceability-matrix.md#query-module-split-379).

### Interfaces

The system has four kinds of interface. The v2 pages (`webapp/app/v2/`) call the REST API in `webapp/app/api/v1/` through the typed client `webapp/lib/api/v1/client.ts`. Each route checks that the caller is approved, then makes the admin or owner check of that route, then uses the service-role client (see [REST API v1](api-documentation.md#1a-rest-api-v1-apiv1)). The text below describes the older pages and the admin tools. Each older page of the web app calls a server action in `webapp/utils/` for most reads and writes. An admin server action checks the caller on the server before it creates the service-role client. The report write actions check that the caller owns the report or is an admin. The read actions in `queries.ts` check for an approved caller (GitHub #251), so no exported read in `queries.ts` is left without a caller check. The service-role reads that only the PDF job needs live in `webapp/lib/pdf/reportQueries.ts`, a server-only module that is not a server action, so the browser cannot call them (GitHub #268, see [API Documentation](api-documentation.md#2-server-actions)). An action calls Supabase with supabase-js. Some actions call a SQL function with `supabase.rpc`, so that a count or a change runs in one transaction. An API route handler in `webapp/app/api/` serves the calls that a server action does not fit: the profile, the image lists and the image delete, the PDF job and the presigned S3 URLs. The browser then sends a photo straight to S3 with the presigned URL. The mobile app skips this layer and calls Supabase directly.

| Interface | Where it is documented |
| --- | --- |
| API routes and server actions, with inputs, outputs, errors and the caller check of each | [API Documentation](api-documentation.md) |
| REST API v1 for the v2 pages and the proof of concept | [REST API v1](api-documentation.md#1a-rest-api-v1-apiv1) |
| Roles and permissions, by role | [User Model: Roles and permissions as implemented](user-model.md#roles-and-permissions-as-implemented) |
| Who can read and write each table and bucket (row level security, by role) | [Access matrix](api-documentation.md#4-access-matrix) |
| SQL functions (RPC), with parameters, return value, security and grants | [Database RPC functions](api-documentation.md#3-database-rpc-functions) |
| Tables, columns and row level security of profiles, stewards and contact details | [User Model](user-model.md) |
| Interactive OpenAPI reference for selected routes | `/api-docs` (Swagger), from `webapp/lib/swagger.ts` via `GET /api/openapi`. Includes the API v1 token and data routes. See [Swagger coverage](api-documentation.md#swagger). |
| Images and PDF files in S3 | [Media Storage Architecture](aws-architecture.md) |

The [UML class diagram](#uml-class-diagram) lists the exported server actions that the generator finds in the code.

<a id="proof-of-concept-sprint-4"></a>

### Proof of concept and Sprint 5 features

The proof of concept follows the client's v4.0 document (`docs/poc-backlog-polished.md`,
`docs/poc-backlog-review.md`). It adds these parts. #356 merged the first parts into `sprint-4`. The work order assignments,
certificates, work parties and API tokens were merged in Sprint 5.

- An organization admin adds a site that is not in the government data, and uploads its boundary as
  GeoJSON or KML (US 8.0.2, 8.0.3). The boundary is saved as a `protected_areas` row in the folder
  `Organization uploads`.
- An admin records the fixed assets of a site, for example a gate and its signs (US 8.0.6).
  Issue #365 adds partial edits through `PATCH /api/v1/sites/{slug}/assets/{id}`. The server checks
  the approved admin role and resolves the site before calling `update_site_asset`. Migration
  `20261120200000_update_site_asset.sql` defines this service-role-only function. It takes a
  `FOR NO KEY UPDATE` lock on the site row, reads the latest asset, merges supplied fields, and
  checks the parent chain before updating. This site lock permits foreign-key checks for new
  records linked to the site. Concurrent parent changes at one site use the same lock. Asset IDs, site links,
  creation metadata and omitted fields retain their saved values.
- A volunteer reports a site condition with a map pin and an optional photo (US 10.0.2).
- An organization admin filters and reviews the conditions (US 10.0.3). A status moves forward only:
  `reported`, `reviewed`, `in_work_order`, `resolved`.
- An organization admin makes a work order and links open conditions of the same site to it
  (US 10.0.4, 10.0.5).
- An organization admin makes a standing trail-inspection order with no target date (US 10.0.1).
  A volunteer logs a condition under it through the inspection order number. The order lists
  those visits through `site_conditions.inspection_order_id`.
- An admin who manages the site's organization schedules a work party on an open repair order
  (US 11.0.1). The API checks the order and writes the party, roles and required certificates in
  one transaction. The database stores the Edmonton start date and checks that one order has
  only one party on each date. The volunteer work order page reads parties separately from
  the clock data. If the work party table is absent, the party lists return empty results.
  An approved user can see the details and open spots while the order is open, the site is
  active and unarchived, and the party has not ended.
- A volunteer clocks in and out of an open work order and sees the running clock (US 11.0.3). The
  API records the server time in `work_order_time_entries` once for the caller, whatever roles the
  caller holds. A partial unique index on `(work_order_id, user_id) where clocked_out_at is null`
  stops a second running clock for the same user on the same order. The API reads all pages of
  time entries, ordered by start time and entry id, so a total or a running clock is not limited
  to the first 1000 entries. A failed page read returns an error instead of a partial total.
  The order list and clock-in query use an inner join to exclude archived and inactive sites.
  Clock-out still checks the caller's own entry, so hiding a site does not block that API call.
- An admin assigns one or more people to an open order, or a volunteer picks up an order that is
  open to everyone (US 10.0.4 and US 11.0.4, migrations `20261113010000` to `20261113040000`). The
  volunteer list returns every open order with `audience = 'everyone'`, plus the `assigned` orders
  that name the caller's person, plus an order where the caller still has a running clock. It sends
  other people's display names only; the caller's own assignment keeps the report details. The
  assigned person reports the work done with a task checklist, a note and a required after photo;
  the order stays open. The report is refused when the photo is not in the bucket. An admin
  confirms and closes the order; the close needs a report with a stored photo and every linked task
  checked, and it resolves the conditions with that photo. The order, conditions and assignments
  change in one database transaction, and the clock-in trigger takes the same order row lock.
  Reopen clears the closed state and sets confirmed rows back to `assigned` in one transaction
  (`reopen_work_order`). Delete sets
  `deleted_at`, clears the resolved photo link and returns the conditions to `reviewed`: the order
  leaves the lists, but its time entries and volunteer-hours rows stay. Clock-in is refused after a
  report until an admin reopens the order.
- An organization admin runs the volunteer-hours report for a date range (US 13.0.1). The server
  reads every page of `work_order_time_entries` with a clock-in date in the range in Edmonton.
  It uses `person_logins` to group completed entries by person and work order, with the site name.
  An entry without a linked person keeps its own login group. The report counts the full
  shift if it starts in range, including a shift that ends after the last report day. It excludes
  shifts that start before the range. It returns elapsed time on open clocks in a separate list.
  The PoC report has no maximum range or index on `clocked_in_at`. Wide ranges can require a scan
  of the time entries and more pages.
- An admin of an organization adds certification types (US 9.0.4). A volunteer uploads a
  certificate file and its dates (US 9.0.6). An admin of the type's organization approves or
  rejects it (US 9.0.7). The file goes to the `volunteer-certificates` bucket with a one-use signed
  upload URL. `review_volunteer_certificate` locks the row and checks the organization membership
  before it writes the decision.
- A volunteer signs up for a work party role (US 11.0.2). `sign_up_for_work_party_role` checks
  approval, an open party, an approved certificate that is valid on the party date and a free
  spot, in one transaction.
- An admin creates, lists and revokes personal access tokens (US 6.0.2). The command-line tool
  reads datasets, sites and reports with a token (US 6.0.3).

The original PoC routes treat an approved app admin as an organization admin. The certification
type and admin work party routes also check membership in `organization_admins`. See
[User Model: Roles and permissions as implemented](user-model.md#roles-and-permissions-as-implemented).

### UML class diagram

The class diagrams show the main code modules and data models, and the calls between them. They show where a user story adds a class or a member, before the code exists. The class diagram is in two parts. Part 1 shows the services of the web app and the mobile app, and the external systems that they call. Part 2 shows the data models. The class lists between the GENERATED markers come from the code and the migrations. A class with a `<<new x.y.z>>` stereotype is proposed. A member with the tag `[NEW x.y.z]` or `[CHANGE x.y.z]` is a proposed change for that user story. All other items exist in the code today.

#### Part 1: Services

[Mermaid source](assets/UML_Class_Diagram.mmd)

![UML class diagram, services](images/UML_Class_Diagram.svg)

[Open the diagram at full size](images/UML_Class_Diagram.svg)

#### Part 2: Data models

[Mermaid source](assets/UML_Class_Diagram_Models.mmd)

![UML class diagram, data models](images/UML_Class_Diagram_Models.svg)

[Open the diagram at full size](images/UML_Class_Diagram_Models.svg)

---

<a id="design-decisions"></a>

## Key decisions and trade-offs

The [Architecture Decision Log](architecture-decisions.md) records each decision: the date, who
decided, the alternatives and the reason. This section does not repeat that rationale. It gives
only the design detail and the trade-off that apply to the current code, with a link to the
decision record.

| Design topic in this section | Decision record |
| --- | --- |
| Delete: archive by default and an admin hard delete | [ADR-021](architecture-decisions.md#adr-021-archive-first-then-an-admin-hard-delete), [ADR-023](architecture-decisions.md#adr-023-a-photo-cleanup-queue-for-permanent-site-delete) |
| Check the caller on the server, then use the service-role client | [ADR-012](architecture-decisions.md#adr-012-layered-authorization-checks) |
| One database transaction for a change to several rows | [ADR-013](architecture-decisions.md#adr-013-atomic-sql-functions-for-multi-step-writes) |
| Direct uploads with signed URLs | [ADR-003](architecture-decisions.md#adr-003-aws-s3-for-report-photos-with-presigned-uploads), [ADR-004](architecture-decisions.md#adr-004-supabase-storage-for-new-file-types) |
| Read-only personal access tokens | [ADR-016](architecture-decisions.md#adr-016-read-only-personal-access-tokens-and-the-sapaa-cli) |
| Report archive reason in a separate table | [ADR-022](architecture-decisions.md#adr-022-an-optional-reason-when-a-report-is-archived) |
| Two file stores: AWS S3 and Supabase Storage | [ADR-003](architecture-decisions.md#adr-003-aws-s3-for-report-photos-with-presigned-uploads), [ADR-004](architecture-decisions.md#adr-004-supabase-storage-for-new-file-types) |

### Delete: archive by default and an admin hard delete

Deleting a site (US 2.0.4) archives it. `archiveSite` sets `sites_pa.archived_at`. An admin can bring the site back with `restoreSite`. Its linked records stay. An admin can also delete an archived site for good with `permanentlyDeleteSite`. Reports, attachments and homepage images stay in the database with no site. Answers stay linked to their reports. The database deletes the site, steward assignments, page fields and GPX track rows. In the PoC project, the cascade also removes site assets, work orders, reported conditions, time entries, assignments, work parties, roles, role certificate requirements and sign-ups. Original and completion photos with no surviving reference enter `site_photo_cleanup` in the same transaction. After commit, the server removes them through the Storage API. Failed jobs remain pending; either archived-sites interface can retry them. A photo that still has a reference is kept and its cleanup job is completed. A mixed batch completes both retained and removed jobs after storage succeeds, so a shared file cannot keep later deletes marked pending forever. The classic archive notice clears after a retry reports zero pending jobs; failed or partial retries keep it. Completed paths stay as tombstones, and photo-write triggers prevent reuse. Changed photo references take a non-waiting site lock; a conflict aborts the writer with a retryable 409 instead of forming a site/order lock cycle. Two-session PostgreSQL tests cover site deletion against both close and delete work order. The API returns the reuse guidance as 400 in both photo writers, and cleanup failures are logged without undoing a committed site delete. The queue and helpers are service role only. Archive keeps all photos. Government and organization-uploaded map boundaries retain their documented behavior. Both delete dialogs show the counts before confirmation. The server action and RPC details are in [API Documentation](api-documentation.md#delete-behavior).

Why two levels, the advice from the TA and the client, and the rejected suppress level: see
[ADR-021](architecture-decisions.md#adr-021-archive-first-then-an-admin-hard-delete). The photo
cleanup queue: see [ADR-023](architecture-decisions.md#adr-023-a-photo-cleanup-queue-for-permanent-site-delete).

- Trade-off: every site query must filter `archived_at`. A storage failure after the commit does not
  undo the delete, so an admin must retry the pending cleanup jobs.

### Check the caller on the server, then use the service-role client

Every `/api/v1` handler runs `route()`, which checks the session or the token before the handler
runs. The handler then makes the admin, owner or organization check and uses the service-role
client (`lib/api/v1/server/db.ts`). Most Sprint 4 and Sprint 5 tables have RLS on and no policy for
`anon` or `authenticated`, so a browser session cannot read or write them directly. The older tables
(for example `form_responses`, `gpx_tracks`, `people`) keep their RLS policies, and some reads use
the signed-in client so that RLS decides.

- Benefit: the access rules are in TypeScript that the unit tests cover, and one rule applies to the
  v2 pages, the older pages and the token clients.
- Cost: the database does not stop a server bug that skips a check. A new handler must call the
  correct check. Reviews and the [access matrix](api-documentation.md#4-access-matrix) are the
  control.

### One database transaction for a change to several rows

A change that writes more than one table runs in one SQL function that the server calls with
`supabase.rpc`. Examples: `close_work_order`, `reopen_work_order` and `delete_work_order` (order,
conditions and assignments), `create_work_order` (order and linked conditions), `replace_report_answers` (report edit), `archive_site_inspection_report` with a reason,
`permanently_delete_site` (site cascade and photo cleanup queue), `review_volunteer_certificate`,
`sign_up_for_work_party_role` and `update_site_asset`. These functions lock the parent row, so two
requests cannot both pass a check. Only the service role can run them.

- Benefit: a failed step changes nothing, and a race (for example a clock-in during a close) gets a
  clear 409.
- Cost: the rules are in two places (TypeScript and SQL). A person must apply each new migration in
  the Supabase dashboard before the code that calls it.

### Direct uploads with signed URLs

The browser sends each file straight to storage. The server gives a presigned S3 `PUT` URL for
report and homepage photos, and a one-use signed upload URL in the caller's own folder for the
Supabase buckets (`gpx-tracks`, `site-condition-photos`, `volunteer-certificates`). The server then
checks the stored file (size, content, owner folder) before it saves the database row.

- Benefit: large files do not pass through the Vercel functions.
- Cost: a refused or abandoned upload can leave a file with no row. `saveGpxTrack` and the KML
  import remove a file that they refuse, and a failed report submission removes its S3 photos.
  A refused certificate, condition photo or work order after photo is also removed when the path
  is in the caller's folder and no row uses it (#681). An abandoned upload with no save call
  stays in its bucket. A concurrent save of the same path by the same caller is an accepted limit: one
  request can remove the file that the other request saves. The upload URL routes make a new UUID path
  for each upload, so the web client does not send the same path twice.

### Read-only personal access tokens

A token is `sapaa_pat_` and 32 random bytes. The database keeps only its sha256 hash
(`api_tokens.token_hash`). A token acts as its creator while the creator is still an approved admin.
It can read only an allowlist of routes, it gets no personal fields, and it has a rate limit for each
address and each token.

- Benefit: a lost token cannot change data or read personal data, and an admin can revoke it at
  once.
- Cost: the rate limit (`lib/rateLimit.ts`) is in the memory of one server instance, so it is not a
  global limit on Vercel.

<a id="sprint-5-updates"></a>

### Report archive reason in a separate table

November 23, 2026. The archive action accepts an optional reason. Both archive views show a note
for the report's current archive time. Migration `20261123000000_add_report_archive_notes.sql`
adds `report_archive_notes` with reason text, author ID, saved author name and archive time
outside the directly readable report row. A service-only function calls the existing archive
function and inserts the note in one transaction. Only approved Admin server actions read or
submit notes.

- Benefit: `form_responses` has a select policy for signed-in users. A reason in that row would be
  visible to them. The separate table has no grant for `anon` or `authenticated`.
- Cost: each archive view reads a second table, and the note matches the report only while its
  `archived_at` is the same as the report's current archive time.

### Two file stores: AWS S3 and Supabase Storage

Inspection photos, homepage photos, PDF files and export ZIP files are in AWS S3, as in the
inherited design. The files that later stories added (KML, GPX, condition photos, person photos,
certificates) are in private Supabase Storage buckets.

- Benefit: the new buckets use the same project, the same service-role client and Storage policies,
  with no new AWS keys.
- Cost: each store has its own access rules and keys. The export of all files
  (`processExportJob`) reads S3 and the `gpx-tracks` bucket.

### Won't Have: audio recordings on a SIR (US 7.0.9)

US 7.0.9 (record audio during a site inspection and play it back) is Won't Have for Fall 2026 (see [Project Management](project-management.md)). It has no design in this document and no table, route or diagram. If a later team builds it, the existing photo flow is the nearest pattern: a presigned S3 upload in a folder of the report, a row that links the file to `form_responses`, the owner-or-admin check of `requireReportWriter`, and the S3 cleanup on report rollback and permanent delete.

---

## Data flow and integration points

Each integration below was checked in the code and in the environment variables that the code
reads (`process.env`).

| Integration | Where in the code | Data that flows | Environment variables |
| --- | --- | --- | --- |
| Supabase Auth | `middleware.ts`, `utils/supabase/server.ts`, `services/auth.ts`, `lib/api/v1/server/auth.ts` | Sessions in cookies, email and password sign-in, Google and Microsoft (`azure`) OAuth, password reset codes. The role and the approval flag are in `app_metadata`. The token check reads the token creator with the Admin API. | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET` |
| Supabase PostgreSQL and RLS | `utils/supabase/*.ts`, `utils/*-actions.ts`, `lib/api/v1/server/*.ts` | Queries and RPC calls with supabase-js. Signed-in client reads go through RLS. The service-role client writes after the server caller check. | Same as above |
| Supabase Storage | `utils/kml-import-actions.ts`, `utils/gpx-track-actions.ts`, `utils/person-actions.ts`, `lib/api/v1/server/tracks.ts`, `conditions.ts`, `certificates.ts`, `lib/export/processExportJob.ts` | Files in five private buckets. See [File storage](#file-storage). | Same as above |
| AWS S3 | `app/api/s3/*`, `app/api/site-images`, `app/api/pdf/*`, `app/api/export/*`, `lib/s3/`, `utils/media/s3Delete.ts` | Report photos, homepage photos, PDF files and export ZIP files. Presigned `PUT` and `GET` URLs. See [Media Storage Architecture](aws-architecture.md). | `AWS_S3_BUCKET_NAME`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` |
| Protomaps basemap | `lib/map/basemap.ts`, `components/map/`, `app/v2/_components/map/` | Style, vector tiles, fonts and sprites from `api.protomaps.com`. The offline cache keeps a copy (see [Offline map tiles](#offline-map-tiles-us-402)). | `NEXT_PUBLIC_PROTOMAPS_API_KEY` |
| iNaturalist | `lib/sitePageFields.ts`, `components/SiteLinks.tsx` | A link on the site page only. No API call. The API is proposed for US 4.0.5 and US 4.0.7. | None |
| Personal access tokens | `middleware.ts`, `lib/api/v1/server/auth.ts`, `apiTokens.ts`, `data.ts`, `public/cli/sapaa.mjs` | Read-only JSON or CSV from `/api/v1` for a script or the CLI. | None in the web app. The CLI reads `SAPAA_TOKEN` and `SAPAA_URL`. |
| OpenCage Geocoding API | `FNR/src/services/openCage.ts` | Coordinates for the mobile app | Mobile app configuration |
| Supabase Edge Functions | `FNR/src/services/adminAuth.ts` | `get-users`, `add-user`, `delete-user` for the mobile admin screens. The source is not in this repository. | Mobile app configuration |
| Google My Maps | `FNR/` | Map embed in the mobile app | None |

The main flows:

1. **Read a page in v2.** The browser loads a `/v2` page. The page calls `/api/v1` through
   `lib/api/v1/client.ts`. `route()` checks the caller. The handler reads with the service-role client
   and returns JSON.
2. **Write from an older page.** The page calls a server action in `utils/`. The action checks the
   caller (`utils/auth-checks.ts`) and writes with supabase-js, or with an RPC for a multi-row change.
3. **Upload a file.** The page asks for a signed URL, sends the file straight to S3 or to a Supabase
   bucket, and then sends the key. The server checks the stored file and saves the row.
4. **Background job.** `POST /api/pdf` or `POST /api/export` saves a job row and starts the job with
   `after()`. The job reads the data, writes the file to S3 and updates the row. The page polls the
   status route.
5. **Token read.** A script sends `GET /api/v1/...` with a bearer token. The middleware lets it pass,
   `route()` checks the token, and the response has no personal fields.

The sequence diagrams in [Sequence diagrams](#sequence-diagrams) show these flows step by step.

### AWS architecture

For details about how images are stored and retrieved, see the
[Media Storage Architecture](aws-architecture.md).

### File storage

| Store | Bucket or prefix | Files | How a file gets there |
| --- | --- | --- | --- |
| AWS S3 | `inspections/<siteId>/<responseId>/<questionId>/` | Report photos | Presigned `PUT` URL from `POST /api/s3/presign`. |
| AWS S3 | `homepage-image-uploads/<siteId>/<userId>/` | Homepage photos | Presigned `PUT` URL from `POST /api/s3/presign-homepage-images`. |
| AWS S3 | PDF job keys | PDF exports | The PDF job writes them. |
| AWS S3 | `exports/<userId>/<jobId>/` | ZIP files of the export of all files (US 3.0.3) | `processExportJob` writes them. |
| Supabase Storage | `kml-imports` (private, 50 MiB) | Staged KML and KMZ files | The admin uploads, then the import removes the file. |
| Supabase Storage | `gpx-tracks` (private, 50 MiB) | GPX tracks (US 2.0.9) | One-use signed upload URL from `POST /api/v1/sites/{slug}/tracks/upload-url`. |
| Supabase Storage | `site-condition-photos` (private, 15 MiB) | Proof of concept condition photos and work order after photos | One-use signed upload URL from `POST /api/v1/sites/{slug}/conditions/photo-url`. |
| Supabase Storage | `person-photos` (private, 5 MiB) | Person photos (US 1.0.7) | The server uploads the file with the service role (`setPersonPhoto` in `utils/person-actions.ts`). No browser session can read or write the bucket. |
| Supabase Storage | `volunteer-certificates` (private, 15 MiB) | Certificate files (US 9.0.6) | One-use signed upload URL from `POST /api/v1/me/certificates/upload-url`. |

### GPX tracks (US 2.0.9, US 2.0.1)

A steward or an admin uploads a `.gpx` file in two steps. Step 1 gets a one-use signed upload URL in
the caller's own folder of `gpx-tracks`, and the browser sends the file straight to the bucket.
Step 2 sends the key, the file name and the visit (`formResponseId`). `saveGpxTrack`
(`utils/gpx-track-actions.ts`) reads the file, checks the name, the size and the content, checks
that the site is visible to the caller and that the visit is a current active report of that site, and saves a `gpx_tracks` row with
`form_response_id`. It removes a file that it refuses. The site page lists the latest five tracks
by default and shows the rest on request (#334). Each row names its visit, or says that no visit is
recorded for an older row. The map draws all tracks as lines (`GET /api/v1/map/tracks`,
`lib/map/gpxTrack.ts`). The uploader or an admin can delete a track. The `gpx_tracks` policies and
the bucket policies need `role` to be `steward` or `admin`. Migration `20261120190000` adds the
nullable column and its index, and drops the old authenticated insert policy so the service-role
path is the only insert. A human applies it in the Supabase dashboard.

The API and classic GPX actions use the same approved-session check. The visit picker and upload
share the site check and only accept current, active visits of that site. An admin can choose an
inactive site, and archived sites stay out of both flows. When a saved track refers to an archived
visit, only an admin sees that visit's details. Both track lists use the same rule (`lib/gpxAccess.ts`).
The map reads each line from `gpx_tracks.map_line`: at most 2,000 `[longitude, latitude]` positions
that `saveGpxTrack` stores with the row (#636). A track saved before `20261128120000_store_gpx_map_line.sql`
has no line; the first map load reads its file once, stores the line and draws it.

### Offline map tiles (US 4.0.2)

A user can save the map of an area for use with no network (`components/map/OfflineSavePanel.tsx`).
`lib/map/offline/tileCache.ts` downloads the Protomaps style, fonts, sprites and tiles for the area
(zoom 5 to 14, at most 4000 tiles) into the browser Cache Storage `protomaps-tiles-v1`. It keeps the
list of saved areas in `localStorage` (`sapaa-offline-regions-v1`). When the browser is offline,
`components/map/offlineProtocol.ts` sends each Protomaps request through the `sapaa-offline://`
MapLibre protocol, which reads the cache. A tile that is not in the cache shows a "Not in offline
cache" mark. The older site map and the v2 map (`app/v2/_components/map/`) both use it.

### Deployment

The production web app is the SAPAA Dev project on Vercel. Course `main` goes to course `prod`.
When CI passes on `prod`, `sapaa-dev-release.yaml` copies the commit to the `main` branch of the
SAPAA-Dev repository. Vercel builds it as a staged production deployment, and the client promotes
it. All GitHub Actions jobs run on the self-hosted runner on the team's Cybera instance. Production
has one Supabase project and no staging database. The steps and the release record are in
[SAPAA Dev production deployment](sapaa-dev-production-deployment.md).

---

## Data model

The data model is in one Supabase PostgreSQL database. The migrations in
`webapp/supabase/migrations/` (applied in filename order) are the source of truth. The
[ER diagram](#current-schema-web-app) is generated from them, and the
[data model class diagram](#part-2-data-models) shows the same tables as classes.

### Supabase schema split

PDF job access fix (November 12, 2026): `POST /api/pdf` inserts through the service role after
it checks approval, role and report ownership. Migration `20261116000000` removes client
insert, update and delete grants on `S26_pdf_jobs`. The PDF and ZIP status routes sign only a file in the job's
creator and job folder. The ZIP worker also checks each completed PDF key against its row
before it adds that PDF to the archive.

One Supabase database holds these groups of tables:

- **Web app tables.** `form_responses`, `answers`, `questions`, `question_options`, `form_sections`,
  `attachments`, `homepage_image_uploads`, `sites_pa`, `site_page_fields`, `protected_areas`,
  `people`, `site_stewards`, `socials`, `gpx_tracks`, `export_jobs`, `S26_pdf_jobs`. Sprint 3 added
  `gpx_tracks`, `export_jobs`, `protected_areas.boundary_color` and the priority score columns on
  `sites_pa`. Issue #334 adds `gpx_tracks.form_response_id`, a nullable link to the visit
  (`form_responses`) the track records. Issue #602 adds the generated columns
  `protected_areas.centre_longitude` and `centre_latitude`: the middle of the bounding box of the
  geometry, so the sites list reads a site centre without the boundary.
- **Access terms.** PR #405 added an `access_terms` row for each version. The
  [save and read functions](proposed-access-terms-contract.md) are in
  `20261110020000_manage_access_terms.sql`. A trigger keeps the text of a published version.
- **Proof of concept tables (Sprint 4).** `organizations`, `site_assets`, `work_orders`,
  `site_conditions` and `work_order_time_entries`, and the column `sites_pa.organization_id`
  (`20261102000000_create_poc_sites_assets_conditions.sql`, and
  `20261106010000_create_work_order_time_entries.sql` for the time entries). RLS is on with no
  policies, so only the server reads and writes them, after the caller check.
  `organization_admins` and `certification_types` are in `20261110010000_create_certification_types.sql` ([notes](proposed-certification-schema.md)).
  The [work party migration](proposed-work-party-schema.md) links each party to a work order,
  each role to a party, and each required certificate type to a role.
  **Work order assignments (Sprint 5).** `20261113010000_work_order_assignments.sql`
  adds `work_orders.audience` (`everyone` or `assigned`) and `work_order_assignments`: one row for
  each person on an order, with `assigned_by` null for a self-pick, a status (`assigned`,
  `reported_done`, `confirmed`), the completed condition ids, the report note and photo, and the
  report and confirmation times. `20261113020000_work_order_soft_delete.sql` adds
  `work_orders.deleted_at`. `20261113030000_close_work_order_atomically.sql` adds
  `site_conditions.resolved_photo_path`, the `close_work_order` function and a before-insert trigger
  on `work_order_time_entries`. The function locks the order row and writes the order, conditions and
  assignments in one transaction. The trigger takes the same lock, so a clock-in and a close cannot
  both pass. `20261113040000_delete_work_order_atomically.sql` adds the `delete_work_order`
  function, which hides a closed order and returns its linked conditions to reviewed in one
  transaction. `20261128100000_reopen_and_create_work_order_atomically.sql` adds `reopen_work_order`
  and `create_work_order` (#682). RLS is on with no policies, so only the server reads and writes them.
- **Sprint 5 tables.** `volunteer_certificates` (US 9.0.6, 9.0.7, with the expiry trigger
  `check_certificate_expiry` and the function `review_volunteer_certificate`),
  `work_party_role_signups` (US 11.0.2, written only by `sign_up_for_work_party_role`),
  `api_tokens` (US 6.0.2, the sha256 hash of each token), `report_archive_notes` (F019a) and
  `site_photo_cleanup` (the photo and GPX cleanup queue of a site delete, #533, #630) and
  `organization_history` (one row for each organization rename or removal, #546). RLS is on with
  no client policy, so only the service role reads and writes them.
- **Person tables (US 1.0.7).** `person_logins` links each login to one person. `person_identity_log`,
  `person_emails`, `person_phones`, `person_terms_acceptances`, `person_report_credits`,
  `membership_levels`, `person_field_definitions`, `person_field_values`, `person_groups`,
  `person_group_members` and `person_notes` hold the profile and membership data
  (`20261108000000` to `20261110000000`). These tables have RLS policies that let a user read the
  rows of their own person. A column grant limits the `people` columns that a signed-in user can
  read. See [Person management](person-management.md).
- **Access-request tables (US 5.0.6).** `access_terms` holds one row for each version of the two
  terms. `access_requests` holds one row for each applicant, with the accepted terms version and
  the pending, approved or rejected status
  (`20261106000000_create_access_requests.sql`). RLS limits an applicant to their own request, and
  an insert must be pending, undecided, on the active terms version and with the caller's own
  email (`20261106030000_bind_access_request_email.sql`, #427). US 5.0.5, 5.0.7, 5.0.8
  and 5.0.9 add their code to the same tables.
- **Legacy tables.** The StewardLog mobile app uses its own tables. The web app reads only
  `luperson`. See [Database schema](#database-schema-er-diagrams).

### Database schema (ER diagrams)

The ER diagrams show the tables, the columns, and the relations in the database. They show which data each app owns, and where the two inspection systems do not share data. This is important before a change to a query or to the schema.

One Supabase database holds two inspection systems. The web app uses its own tables (for example `form_responses`, `sites_pa`, and `S26_pdf_jobs`). Sprint 2 added the user model (`people`, `site_stewards`, `socials`) and `protected_areas` for the KML import. The migration `20261003000000_remove_w26_prefix.sql` removed the `W26_` prefix from the table names. The mobile app (StewardLog) uses the legacy tables. The web app and the mobile app both read two legacy tables. The web app reads `luperson` to find if the email of the signed-in user belongs to a steward. The two apps also call the same database functions for the dashboard charts (`get_naturalness_distribution` and `get_top_sites_distribution`). `luperson` is the only table that both apps use. Except for these shared tables and functions, inspection data that one system writes does not show in the other system.

The web app diagram is generated from `webapp/supabase/migrations/`. It shows each table and column that the migrations make. On November 27, 2026 it has 48 web app tables and `luperson`. The generator shows unique constraints, but not unique indexes, for example the unique index on `gpx_tracks.storage_path` (`20261125000000`). The comments of the Mermaid source list them. The legacy diagram shows only the tables and columns that the code reads or writes. A column type is "unknown" when the code does not show it.

#### Current schema: web app

[Mermaid source](assets/ER_Diagram.mmd)

![Current schema, web app](images/ER_Diagram_mermaid.svg)

[Open the diagram at full size](images/ER_Diagram_mermaid.svg)

#### Current schema: mobile app (legacy)

The Google Apps Script also used these tables until it was removed in c7f7cb4.

[Mermaid source](assets/ER_Diagram_Legacy.mmd)

![Current schema, legacy](images/ER_Diagram_Legacy_mermaid.svg)

[Open the diagram at full size](images/ER_Diagram_Legacy_mermaid.svg)

#### Proposed schema for the user stories

This diagram shows the web app tables after the user stories on the [User Stories](user-stories.md) page. Each table is marked EXISTING or NEW. Each new table and column names the user story that needs it. The proposed items are a design proposal, not a decision. The open questions are in the comments of the Mermaid source.

[Mermaid source](assets/ER_Diagram_Proposed_User_Stories.mmd)

![Proposed schema](images/ER_Diagram_Proposed_User_Stories.svg)

[Open the diagram at full size](images/ER_Diagram_Proposed_User_Stories.svg)

---

## Sequence diagrams

The sequence diagrams show the key interaction scenarios: the order of the calls between the user, the apps, Supabase, S3, and the external services. This makes clear which part does each step, and what each story adds to the code. Each diagram names the user stories that it covers. A step with "(proposed)" does not exist in the code today. The diagrams show the server-side permission checks that the user stories need. Some of these checks are not in the code today.

Sprint 5 coverage (November 27, 2026):

- Site archive, permanent delete and the photo cleanup queue (`site_photo_cleanup`, `retrySitePhotoCleanup`): [US 2.0.4](#us-204-delete-a-site).
- Report archive with an optional reason (`report_archive_notes`): [US 7.0.8](#us-708-delete-a-site-inspection-report).
- Personal access tokens: [US 6.0.2, 6.0.3](#us-602-603-create-use-and-revoke-a-personal-access-token).
- Certificates: [US 9.0.6, 9.0.7](#us-906-907-upload-my-certificate-approve-a-certificate).
- Work orders: [US 10.0.4, 11.0.3, 11.0.4](#us-1004-1103-1104-work-order-lifecycle).
- No diagram yet: work party scheduling and sign-up (US 11.0.1, 11.0.2), the volunteer-hours report (US 13.0.1), the access-request decision (US 5.0.7) and the admin inbox. The [REST API v1](api-documentation.md#1a-rest-api-v1-apiv1) page describes their routes.

The new Sprint 5 diagrams link only to their Mermaid source. The Diagrams workflow (`npm run diagrams`) renders their SVG files into `docs/images/` on the pull request.

### Sign-in, sign-up and admin approval

Purpose: This diagram shows how a user signs up or signs in with a password or OAuth, how the middleware holds an unapproved user, and how an admin approves the account. Stories: the inherited sign-in flow, with the approval gate of #238 and #240.

The OAuth callback sends a new unapproved user to `/access-request`. An email applicant enters the
answers and accepts both terms during sign-up. The sign-up route saves a server timestamp with the
accepted version on the new Auth account. After verification, `/sites` sends the applicant to
`/access-request`. The form sends the saved answers when that server record matches the active terms.
It restores an edited draft for manual retry after a failure.

`POST /api/access-request` saves one pending row with the active version. For verified sign-up consent,
the `submit_email_access_request` function records the sign-up time in the same transaction.
The approval flag stays false until an admin approves the account.

[Mermaid source](assets/Sequence_Auth_Sign_In_Sign_Up_and_Admin_Approval.mmd)

![Sign-in, sign-up and admin approval sequence diagram](images/Sequence_Auth_Sign_In_Sign_Up_and_Admin_Approval.svg)

[Open the diagram at full size](images/Sequence_Auth_Sign_In_Sign_Up_and_Admin_Approval.svg)

### Submit a Site Inspection Report with photos

Purpose: This diagram shows how the new-report page saves a SIR, its answers and its photos, which server check each step makes, and how a failed step rolls the report back. Stories: the inherited SIR submission, with the caller checks of #242 and the S3 cleanup of #148.

[Mermaid source](assets/Sequence_SIR_Submission_With_Photos.mmd)

![Submit a Site Inspection Report with photos sequence diagram](images/Sequence_SIR_Submission_With_Photos.svg)

[Open the diagram at full size](images/Sequence_SIR_Submission_With_Photos.svg)

### US 1.0.1, 1.0.3, 1.0.4: Add User Profiles / Show history of Site Inspections on a Steward's Profile / Aggregate User Activity and Contributions on a user's profile

Purpose: This diagram shows how a Steward opens a profile, and how the server gets the details, SIR history, and totals again on each load. Stories: US 1.0.1 – Add User Profiles, US 1.0.3 – Show history of Site Inspections on a Steward's Profile, US 1.0.4 – Aggregate User Activity and Contributions on a user's profile.

[Mermaid source](assets/Sequence_US_1_0_1_1_0_3_1_0_4_View_Steward_Profile.mmd)

![US 1.0.1, 1.0.3, 1.0.4: Add User Profiles / Show history of Site Inspections on a Steward's Profile / Aggregate User Activity and Contributions on a user's profile sequence diagram](images/Sequence_US_1_0_1_1_0_3_1_0_4_View_Steward_Profile.svg)

[Open the diagram at full size](images/Sequence_US_1_0_1_1_0_3_1_0_4_View_Steward_Profile.svg)

### US 1.0.2: Allow Editing Own Profile

Purpose: This diagram shows how a Steward saves profile changes, and how the server checks the fields and changes only the profile of the signed-in user. Stories: US 1.0.2 – Allow Editing Own Profile.

[Mermaid source](assets/Sequence_US_1_0_2_Edit_Own_Profile.mmd)

![US 1.0.2: Allow Editing Own Profile sequence diagram](images/Sequence_US_1_0_2_Edit_Own_Profile.svg)

[Open the diagram at full size](images/Sequence_US_1_0_2_Edit_Own_Profile.svg)

### US 1.0.5: Earn Points for Inspection Activity

The profile route calculates the owner's total and recent points from active inspection reports
and direct photo uploads. It reads the report point value from the site. See the [point rules](user-model.md#point-rules).

[Mermaid source](assets/Sequence_US_1_0_5_Activity_Points.mmd)

![US 1.0.5: Earn Points for Inspection Activity sequence diagram](images/Sequence_US_1_0_5_Activity_Points.svg)

[Open the diagram at full size](images/Sequence_US_1_0_5_Activity_Points.svg)

### US 2.0.1, 2.0.6: View Sites and Past Visits on an Interactive Map / Search and Filter Sites by County on the Map

Purpose: This diagram shows how the map draws each active Site from its stored boundary, and how a Steward filters and searches Sites in the browser. Stories: US 2.0.1 – View Sites and Past Visits on an Interactive Map, US 2.0.6 – Search and Filter Sites by County on the Map.

[Mermaid source](assets/Sequence_US_2_0_1_2_0_6_Site_Map_Search_and_Filter.mmd)

![US 2.0.1, 2.0.6: View Sites and Past Visits on an Interactive Map / Search and Filter Sites by County on the Map sequence diagram](images/Sequence_US_2_0_1_2_0_6_Site_Map_Search_and_Filter.svg)

[Open the diagram at full size](images/Sequence_US_2_0_1_2_0_6_Site_Map_Search_and_Filter.svg)

### US 2.0.2: Allow Admins to Add New Sites

Purpose: This diagram shows how an Admin adds a Site with a boundary, and the checks for duplicate names, empty fields, and the Admin role. Stories: US 2.0.2 – Allow Admins to Add New Sites.

[Mermaid source](assets/Sequence_US_2_0_2_Add_Site.mmd)

![US 2.0.2: Allow Admins to Add New Sites sequence diagram](images/Sequence_US_2_0_2_Add_Site.svg)

[Open the diagram at full size](images/Sequence_US_2_0_2_Add_Site.svg)

### US 2.0.3, 2.0.5: Deactivate and Reactivate a Site / Update a Site

Purpose: This diagram shows how an Admin deactivates or reactivates a Site, and how an Admin edits a Site page and hides fields on it. Stories: US 2.0.3 – Deactivate and Reactivate a Site, US 2.0.5 – Update a Site.

[Mermaid source](assets/Sequence_US_2_0_3_2_0_5_Update_and_Deactivate_Site.mmd)

![US 2.0.3, 2.0.5: Deactivate and Reactivate a Site / Update a Site sequence diagram](images/Sequence_US_2_0_3_2_0_5_Update_and_Deactivate_Site.svg)

[Open the diagram at full size](images/Sequence_US_2_0_3_2_0_5_Update_and_Deactivate_Site.svg)

### US 2.0.4: Delete a Site

Purpose: This diagram shows how an Admin confirms and deletes a Site, and how one transaction keeps the data unchanged if a step fails. Stories: US 2.0.4 – Delete a Site.

[Mermaid source](assets/Sequence_US_2_0_4_Delete_Site.mmd)

![US 2.0.4: Delete a Site sequence diagram](images/Sequence_US_2_0_4_Delete_Site.svg)

[Open the diagram at full size](images/Sequence_US_2_0_4_Delete_Site.svg)

### US 2.0.8, 2.0.10: View a Site's Details From the Map / Add links to Site Page

Purpose: This diagram shows how the map and the Site page get the same Site details, and how the external links open in a new tab. Stories: US 2.0.8 – View a Site's Details From the Map, US 2.0.10 – Add links to Site Page.

[Mermaid source](assets/Sequence_US_2_0_8_2_0_10_Site_Details_From_Map.mmd)

![US 2.0.8, 2.0.10: View a Site's Details From the Map / Add links to Site Page sequence diagram](images/Sequence_US_2_0_8_2_0_10_Site_Details_From_Map.svg)

[Open the diagram at full size](images/Sequence_US_2_0_8_2_0_10_Site_Details_From_Map.svg)

### US 2.0.9: Upload a GPX Track of a Site Visit

Purpose: This diagram shows how a Steward uploads a GPX file, and how the server checks the track and saves it only if it is valid. Stories: US 2.0.9 – Upload a GPX Track of a Site Visit.

[Mermaid source](assets/Sequence_US_2_0_9_GPX_Track_Upload.mmd)

![US 2.0.9: Upload a GPX Track of a Site Visit sequence diagram](images/Sequence_US_2_0_9_GPX_Track_Upload.svg)

[Open the diagram at full size](images/Sequence_US_2_0_9_GPX_Track_Upload.svg)

### US 2.0.11: Show Safety Information for a Site

Purpose: This diagram shows how a Steward sees the safety information of a Site, and how the server lets only an Admin change it. Stories: US 2.0.11 – Show Safety Information for a Site.

[Mermaid source](assets/Sequence_US_2_0_11_Site_Safety_Information.mmd)

![US 2.0.11: Show Safety Information for a Site sequence diagram](images/Sequence_US_2_0_11_Site_Safety_Information.svg)

[Open the diagram at full size](images/Sequence_US_2_0_11_Site_Safety_Information.svg)

### US 2.0.12, 2.0.13: Score a Site for To-Visit Priority / Flag Site Points That Are a Year Old

Purpose: This diagram shows how an Admin saves the three scores, and how the server calculates the priority and gives the one-year reminder only to Admins. Stories: US 2.0.12 – Score a Site for To-Visit Priority, US 2.0.13 – Flag Site Points That Are a Year Old.

[Mermaid source](assets/Sequence_US_2_0_12_2_0_13_Site_Priority_Score.mmd)

![US 2.0.12, 2.0.13: Score a Site for To-Visit Priority / Flag Site Points That Are a Year Old sequence diagram](images/Sequence_US_2_0_12_2_0_13_Site_Priority_Score.svg)

[Open the diagram at full size](images/Sequence_US_2_0_12_2_0_13_Site_Priority_Score.svg)

### US 3.0.2: Steward Designation

Purpose: This diagram shows how an Admin finds and assigns a Steward to a Site, and how the Site page and the profile show the assignment. Stories: US 3.0.2 – Steward Designation.

[Mermaid source](assets/Sequence_US_3_0_2_Steward_Designation.mmd)

![US 3.0.2: Steward Designation sequence diagram](images/Sequence_US_3_0_2_Steward_Designation.svg)

[Open the diagram at full size](images/Sequence_US_3_0_2_Steward_Designation.svg)

### US 3.0.3: Export all digital files from SIR-SAPAA

Purpose: This diagram shows how an Admin starts a background job that puts all images and other stored files in one ZIP file for download. Stories: US 3.0.3 – Export all digital files from SIR-SAPAA.

[Mermaid source](assets/Sequence_US_3_0_3_Export_All_Digital_Files.mmd)

![US 3.0.3: Export all digital files from SIR-SAPAA sequence diagram](images/Sequence_US_3_0_3_Export_All_Digital_Files.svg)

[Open the diagram at full size](images/Sequence_US_3_0_3_Export_All_Digital_Files.svg)

### US 4.0.2: Offline and Online Map Layers

Purpose: This diagram shows how the web map downloads tiles for an area, and when it uses live tiles, cached tiles, or a "not downloaded" mark. Stories: US 4.0.2 – Offline and Online Map Layers.

[Mermaid source](assets/Sequence_US_4_0_2_Offline_and_Online_Map_Layers.mmd)

![US 4.0.2: Offline and Online Map Layers sequence diagram](images/Sequence_US_4_0_2_Offline_and_Online_Map_Layers.svg)

[Open the diagram at full size](images/Sequence_US_4_0_2_Offline_and_Online_Map_Layers.svg)

### US 4.0.4: Edit My Previous Inspections

Purpose: This diagram shows how a Steward changes the answers of their own SIR, and how the system refuses other users and empty required answers. Stories: US 4.0.4 – Edit My Previous Inspections.

[Mermaid source](assets/Sequence_US_4_0_4_Edit_My_Previous_Inspections.mmd)

![US 4.0.4: Edit My Previous Inspections sequence diagram](images/Sequence_US_4_0_4_Edit_My_Previous_Inspections.svg)

[Open the diagram at full size](images/Sequence_US_4_0_4_Edit_My_Previous_Inspections.svg)

### US 4.0.5: iNaturalist integration

Purpose: This diagram shows how a Steward adds iNaturalist photos to a SIR, and how the app fills the Identifier and copies each photo to S3. Stories: US 4.0.5 – iNaturalist integration.

[Mermaid source](assets/Sequence_US_4_0_5_iNaturalist_Photo_Import.mmd)

![US 4.0.5: iNaturalist integration sequence diagram](images/Sequence_US_4_0_5_iNaturalist_Photo_Import.svg)

[Open the diagram at full size](images/Sequence_US_4_0_5_iNaturalist_Photo_Import.svg)

### US 4.0.6: Demote Photo Identifier to optional field

Purpose: This diagram shows how a Steward submits a SIR photo with no Identifier, and the checks that require it in the code today. Stories: US 4.0.6 – Demote Photo Identifier to optional field.

[Mermaid source](assets/Sequence_US_4_0_6_Photo_Identifier_Optional.mmd)

![US 4.0.6: Demote Photo Identifier to optional field sequence diagram](images/Sequence_US_4_0_6_Photo_Identifier_Optional.svg)

[Open the diagram at full size](images/Sequence_US_4_0_6_Photo_Identifier_Optional.svg)

### US 4.0.7: Show the Top iNaturalist Observations for a Site

Purpose: This diagram shows how the Site page gets at most 5 popular iNaturalist observations for the area of the Site, with no iNaturalist account. Stories: US 4.0.7 – Show the Top iNaturalist Observations for a Site.

[Mermaid source](assets/Sequence_US_4_0_7_Top_iNaturalist_Observations.mmd)

![US 4.0.7: Show the Top iNaturalist Observations for a Site sequence diagram](images/Sequence_US_4_0_7_Top_iNaturalist_Observations.svg)

[Open the diagram at full size](images/Sequence_US_4_0_7_Top_iNaturalist_Observations.svg)

### US 5.0.2, 5.0.4: Reset a Forgotten Password / Sign Out Properly

Purpose: This diagram shows how a user resets a password with an email code and no Admin, and how sign-out ends the session on the server. Stories: US 5.0.2 – Reset a Forgotten Password, US 5.0.4 – Sign Out Properly.

[Mermaid source](assets/Sequence_US_5_0_2_5_0_4_Password_Reset_and_Sign_Out.mmd)

![US 5.0.2, 5.0.4: Reset a Forgotten Password / Sign Out Properly sequence diagram](images/Sequence_US_5_0_2_5_0_4_Password_Reset_and_Sign_Out.svg)

[Open the diagram at full size](images/Sequence_US_5_0_2_5_0_4_Password_Reset_and_Sign_Out.svg)

### US 6.0.1: Store Each Site's Geometry From the Shared Source

Purpose: This diagram shows how a load job copies the Site boundaries from the shared Alberta KML, and lists the Sites with no boundary for an Admin. Stories: US 6.0.1 – Store Each Site's Geometry From the Shared Source.

[Mermaid source](assets/Sequence_US_6_0_1_Site_Geometry_Load.mmd)

![US 6.0.1: Store Each Site's Geometry From the Shared Source sequence diagram](images/Sequence_US_6_0_1_Site_Geometry_Load.svg)

[Open the diagram at full size](images/Sequence_US_6_0_1_Site_Geometry_Load.svg)

### US 6.0.2, 6.0.3: Create, Use and Revoke a Personal Access Token

Purpose: This diagram shows how an Admin creates a token, how a script or the CLI reads data with it, which checks refuse a write, an expired or revoked token and personal fields, and how the Admin revokes it. Stories: US 6.0.2 – Read SAPAA Data Through the API With a Personal Access Token, US 6.0.3 – Read SAPAA Data From a Command-Line Tool.

[Mermaid source](assets/Sequence_US_6_0_2_6_0_3_API_Token_Create_Use_Revoke.mmd). `npm run diagrams` makes the SVG.

### US 7.0.1: Let Stewards Export Their Own Reports

Purpose: This diagram shows how a Steward exports their own SIR as a PDF with photos, and how the server refuses the SIRs of other users. Stories: US 7.0.1 – Let Stewards Export Their Own Reports.

[Mermaid source](assets/Sequence_US_7_0_1_Steward_PDF_Export.mmd)

![US 7.0.1: Let Stewards Export Their Own Reports sequence diagram](images/Sequence_US_7_0_1_Steward_PDF_Export.svg)

[Open the diagram at full size](images/Sequence_US_7_0_1_Steward_PDF_Export.svg)

### US 7.0.3, 7.0.4: See All Inspections in One View / Compare One Question Across Years

Purpose: This diagram shows how an Admin gets SIR totals for a date range, and how a Steward compares the answers to one question across years. Stories: US 7.0.3 – See All Inspections in One View, US 7.0.4 – Compare One Question Across Years.

[Mermaid source](assets/Sequence_US_7_0_3_7_0_4_Inspection_Summaries.mmd)

![US 7.0.3, 7.0.4: See All Inspections in One View / Compare One Question Across Years sequence diagram](images/Sequence_US_7_0_3_7_0_4_Inspection_Summaries.svg)

[Open the diagram at full size](images/Sequence_US_7_0_3_7_0_4_Inspection_Summaries.svg)

### US 7.0.5: Delete an Image and Clean Up After It

Purpose: This diagram shows how an Admin deletes an image and its S3 file, and how SIR deactivation keeps the files but a rollback removes them. Stories: US 7.0.5 – Delete an Image and Clean Up After It.

[Mermaid source](assets/Sequence_US_7_0_5_Image_Delete_and_Cleanup.mmd)

![US 7.0.5: Delete an Image and Clean Up After It sequence diagram](images/Sequence_US_7_0_5_Image_Delete_and_Cleanup.svg)

[Open the diagram at full size](images/Sequence_US_7_0_5_Image_Delete_and_Cleanup.svg)

### US 7.0.6, 7.0.7: Export More Than 50 Site Inspection Reports / Hide Fields on a SIR Before Export

Purpose: This diagram shows how a background job exports more than 50 SIRs for an Admin, removes the hidden fields, and keeps the stored SIRs unchanged. Stories: US 7.0.6 – Export More Than 50 Site Inspection Reports, US 7.0.7 – Hide Fields on a SIR Before Export.

[Mermaid source](assets/Sequence_US_7_0_6_7_0_7_Bulk_SIR_Export_With_Hidden_Fields.mmd)

![US 7.0.6, 7.0.7: Export More Than 50 Site Inspection Reports / Hide Fields on a SIR Before Export sequence diagram](images/Sequence_US_7_0_6_7_0_7_Bulk_SIR_Export_With_Hidden_Fields.svg)

[Open the diagram at full size](images/Sequence_US_7_0_6_7_0_7_Bulk_SIR_Export_With_Hidden_Fields.svg)

### US 7.0.8: Delete a Site Inspection Report

Purpose: This diagram shows how an Admin deletes a SIR in one transaction that changes nothing on failure, and how the server then deletes its images. Stories: US 7.0.8 – Delete a Site Inspection Report.

[Mermaid source](assets/Sequence_US_7_0_8_Delete_SIR.mmd)

![US 7.0.8: Delete a Site Inspection Report sequence diagram](images/Sequence_US_7_0_8_Delete_SIR.svg)

[Open the diagram at full size](images/Sequence_US_7_0_8_Delete_SIR.svg)

### US 9.0.6, 9.0.7: Upload My Certificate / Approve a Certificate

Purpose: This diagram shows how a volunteer uploads a certificate file with a signed URL, how the server checks the file before it saves a pending row, and how an admin of the type's organization approves or rejects it in one locked transaction. Stories: US 9.0.6 – Upload my certificate, US 9.0.7 – Approve a certificate.

[Mermaid source](assets/Sequence_US_9_0_6_9_0_7_Certificate_Upload_and_Review.mmd). `npm run diagrams` makes the SVG.

### US 10.0.4, 11.0.3, 11.0.4: Work Order Lifecycle

Purpose: This diagram shows how an Admin creates and assigns a work order, how a volunteer picks it up, clocks in and out and reports the work done with an after photo, and how an Admin closes, reopens or deletes it. Stories: US 10.0.4 – Create a work order, US 11.0.3 – Clock in and out on a work order, US 11.0.4 – Close a work order with an after photo.

[Mermaid source](assets/Sequence_US_10_0_4_11_0_3_11_0_4_Work_Order_Lifecycle.mmd). `npm run diagrams` makes the SVG.

---

## Low-fidelity user interface

The wireframes show the Fall 2026 screens and the navigation between them. They let the client check the layout and the flow before we write the code. The final design can change.

### Fall 2026 wireframe

![Fall 2026 low-fidelity wireframe](wireframe-F26.png)

### Interactive wireframe

The [interactive wireframe](interactive-wireframe/index.md) lets you click through the Fall 2026 screens in a browser.

### Winter 2026 (inherited)

The Winter 2026 team made these wireframes. They do not show the Fall 2026 user stories. See them [on Figma](https://www.figma.com/design/8WLN54CokqHyoJHdGFY6kd/SAPAA-UI?node-id=0-1&p=f&t=dd9Or2IMUNQLwult-0).

![Winter 2026 (inherited) low-fidelity UI for the web app](<images/WEBAPP UI.jpg>)

![Winter 2026 (inherited) low-fidelity UI for the mobile app](<images/MOBILEAPP UI.jpg>)

---

## List of technologies used

The versions are the major versions in `webapp/package.json` and `FNR/package.json`.

### Web app (`webapp/`)

| Technology | What we use it for | Link |
| --- | --- | --- |
| Next.js 16 (App Router) | Web app framework: pages, server actions, API route handlers, middleware | [nextjs.org](https://nextjs.org/docs) |
| React 19 | User interface components | [react.dev](https://react.dev/) |
| TypeScript 5 | Typed JavaScript for the web app and the mobile app | [typescriptlang.org](https://www.typescriptlang.org/docs/) |
| MUI 7 and Emotion | In `webapp/package.json`, but no file in `app/`, `components/`, `lib/`, `utils/` or `hooks/` imports them on `sprint-5` | [mui.com](https://mui.com/material-ui/) |
| Tailwind CSS 4 | Utility CSS classes | [tailwindcss.com](https://tailwindcss.com/docs) |
| Motion 14 | Animations of the v2 pages (`app/v2/_lib/MotionProvider.tsx`) | [motion.dev](https://motion.dev/) |
| MapLibre GL 6 | Site maps with the protected area boundaries, the GPX tracks and the offline tile protocol (`webapp/components/map/`, `webapp/app/v2/_components/map/`, #159) | [maplibre.org](https://maplibre.org/maplibre-gl-js/docs/) |
| Browser Cache Storage | Offline copy of the Protomaps style and tiles (`lib/map/offline/tileCache.ts`, US 4.0.2) | [MDN Cache](https://developer.mozilla.org/en-US/docs/Web/API/Cache) |
| @xmldom/xmldom, @mapbox/togeojson, fflate | Read GPX, KML and KMZ files on the server and in the browser; make the ZIP of the export of all files | [xmldom](https://github.com/xmldom/xmldom), [togeojson](https://github.com/mapbox/togeojson), [fflate](https://github.com/101arrowz/fflate) |
| validator | Check email addresses in the password reset routes | [validator.js](https://github.com/validatorjs/validator.js) |
| axios | In `webapp/package.json`, but no web app file imports it on `sprint-5` | [Axios documentation](https://axios-http.com/docs/intro) |
| Chart.js 4 and react-chartjs-2 | Charts on the admin dashboard | [chartjs.org](https://www.chartjs.org/docs/) |
| @react-pdf/renderer 4 | PDF export of site inspection reports | [react-pdf.org](https://react-pdf.org/) |
| supabase-js 2 and @supabase/ssr | Database queries and sign-in with session cookies | [supabase.com/docs/reference/javascript](https://supabase.com/docs/reference/javascript/introduction) |
| AWS SDK for JavaScript 3 (client-s3, s3-request-presigner) | Presigned URLs to upload and show photos and PDF files | [AWS SDK v3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/) |
| dnd-kit | Drag and drop to sort items | [dndkit.com](https://dndkit.com/) |
| React Joyride 2 | Guided tour of the user interface | [react-joyride.com](https://react-joyride.com/) |
| react-markdown 10, remark-gfm, rehype-raw | Show Markdown text | [react-markdown](https://github.com/remarkjs/react-markdown) |
| next-swagger-doc and swagger-ui-react 5 | OpenAPI page for the API routes (`/api-docs`) | [swagger.io](https://swagger.io/tools/swagger-ui/) |
| lucide-react, react-icons | Icons | [lucide.dev](https://lucide.dev/), [react-icons](https://react-icons.github.io/react-icons/) |

### Mobile app StewardLog (`FNR/`)

The Fall 2025 team built the mobile app. The Winter 2026 team made small changes to it, for example to the sign-in code in `FNR/src/services/auth.ts`.

| Technology | What we use it for | Link |
| --- | --- | --- |
| Expo 54 | Build and run the React Native app | [docs.expo.dev](https://docs.expo.dev/) |
| React Native 0.81 | Mobile user interface for iOS and Android | [reactnative.dev](https://reactnative.dev/docs/getting-started) |
| React Navigation 7 | Screen navigation (stack and bottom tabs) | [reactnavigation.org](https://reactnavigation.org/) |
| React Native Paper 5 | User interface components | [reactnativepaper.com](https://reactnativepaper.com/) |
| expo-sqlite 16 | Offline copy of site and inspection data | [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) |
| supabase-js 2 | Database queries and sign-in | [supabase.com/docs](https://supabase.com/docs/reference/javascript/introduction) |
| expo-auth-session, expo-web-browser | OAuth sign-in in the browser | [expo-auth-session](https://docs.expo.dev/versions/latest/sdk/auth-session/) |
| expo-secure-store, AsyncStorage | Store the session and settings on the device | [expo-secure-store](https://docs.expo.dev/versions/latest/sdk/securestore/) |
| @react-native-community/netinfo | Find if the device is online | [netinfo](https://github.com/react-native-netinfo/react-native-netinfo) |
| react-native-maps | Map of sites on the dashboard | [react-native-maps](https://github.com/react-native-maps/react-native-maps) |
| react-native-webview 13 | Show the Google My Maps embed and PDF.js | [react-native-webview](https://github.com/react-native-webview/react-native-webview) |
| PDF.js (from cdnjs) | Show PDF reports in the app | [mozilla.github.io/pdf.js](https://mozilla.github.io/pdf.js/) |
| expo-print, expo-sharing | Make and share PDF reports | [expo-print](https://docs.expo.dev/versions/latest/sdk/print/) |
| react-native-chart-kit 6 | Charts on the analytics screen | [react-native-chart-kit](https://github.com/indiespirit/react-native-chart-kit) |

### Backend, data, and hosting

| Technology | What we use it for | Link |
| --- | --- | --- |
| Supabase | Hosted PostgreSQL, Auth, Storage (`kml-imports`, `gpx-tracks`, `site-condition-photos`, `person-photos`, `volunteer-certificates`), REST API, and Edge Functions | [supabase.com/docs](https://supabase.com/docs) |
| PostgreSQL | Relational database for all app data | [postgresql.org/docs](https://www.postgresql.org/docs/) |
| Amazon S3 | Storage for inspection photos, homepage photos, PDF files and export ZIP files | [Amazon S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html) |
| AWS IAM | Access keys and policies for the S3 bucket | [AWS IAM](https://docs.aws.amazon.com/iam/) |
| AWS Budgets | Cost alerts for the AWS account | [AWS Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html) |
| Vercel | Hosts the web app. Production is the SAPAA Dev project. See [SAPAA Dev production deployment](sapaa-dev-production-deployment.md) and the [Deployment Manual](Deployment-manual.md). | [vercel.com/docs](https://vercel.com/docs) |
| Cybera | Hosts the self-hosted GitHub Actions runner named **CI**. It does not host the web app. | [cybera.ca](https://www.cybera.ca/) |

### External APIs

| Service | What we use it for | Link |
| --- | --- | --- |
| OpenCage Geocoding API | Coordinates for the mobile app from an address or a site name | [opencagedata.com/api](https://opencagedata.com/api) |
| Protomaps | Basemap style and tiles of the site map. It needs an API key in `NEXT_PUBLIC_PROTOMAPS_API_KEY`. | [protomaps.com](https://docs.protomaps.com/) |
| Google My Maps | Map embed in the mobile app | [Google My Maps](https://www.google.com/maps/about/mymaps/) |
| Supabase Auth OAuth providers | Sign-in with Google and Microsoft Azure | [Supabase social login](https://supabase.com/docs/guides/auth/social-login) |
| iNaturalist API (proposed) | Photo import and top observations for US 4.0.5 and US 4.0.7. Not in the code today. The site page has only a link to iNaturalist. | [api.inaturalist.org](https://api.inaturalist.org/v1/docs/) |

### Development, testing, and documentation tools

| Tool | What we use it for | Link |
| --- | --- | --- |
| Git and GitHub | Source control, pull requests, and issues | [docs.github.com](https://docs.github.com/) |
| Git hooks (`.githooks/`) | Check commit messages and branch names | [Contributing](contributing.md) |
| GitHub Actions | Run the Jest tests, the hook tests, and the MkDocs build on each push. Run the PR checks and the diagram update on each pull request. Publish the docs from `main`. Copy a checked `prod` release to SAPAA-Dev. All jobs run on the self-hosted runner on Cybera. | [GitHub Actions](https://docs.github.com/en/actions) |
| GitHub Pages | Hosts this documentation site | [GitHub Pages](https://docs.github.com/en/pages) |
| Jest 30, Testing Library, jest-expo | Unit and component tests in the web app and the mobile app | [jestjs.io](https://jestjs.io/) |
| Cypress 15 | End-to-end tests of the web app. `e2e.yaml` runs them against a local Supabase on a pull request to `main` or `release`, and by hand. | [docs.cypress.io](https://docs.cypress.io/) |
| ESLint 9 (eslint-config-next) | Lint the web app | [eslint.org](https://eslint.org/docs/latest/) |
| Supabase CLI 2 | Run a local Supabase for development (`npm run dev` in `webapp/`) and hold migrations (`webapp/supabase/`) | [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) |
| MkDocs with Material for MkDocs | Build this documentation site | [squidfunk.github.io/mkdocs-material](https://squidfunk.github.io/mkdocs-material/) |
| Mermaid and mermaid-cli | Diagram sources (`docs/assets/*.mmd`) and SVG files | [mermaid.js.org](https://mermaid.js.org/) |
| libpg-query and ts-morph | Read the migrations and the TypeScript code to generate the diagrams (`tools/diagrams/`) | [libpg-query](https://github.com/launchql/libpg-query-node), [ts-morph](https://ts-morph.com/) |

### Not used

The Winter 2026 architecture diagram shows Prisma and Cybera RAC. The code does not use Prisma. Cybera does not host the web app. Since PR #347 (October 31, 2026), a Cybera instance runs the self-hosted GitHub Actions runner only.
