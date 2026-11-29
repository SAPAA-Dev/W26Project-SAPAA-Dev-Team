# Architecture Decision Log

This page records the important technical and architecture decisions of the SAPAA project. It
covers the decisions that the Fall 2026 team made and the decisions that it inherited from the
earlier teams.

## How to read this log

An architecture decision record (ADR) is a short record of one decision. It tells you:

* the problem (Context),
* what the team chose (Decision),
* the other options (Alternatives considered),
* the reasons (Why),
* what the decision causes, good and bad (Consequences),
* where the facts come from (Evidence).

Read an ADR before you change the part of the system that it describes. If you want to change a
decision, write a new ADR. Do not edit the old one. Set the status of the old ADR to
"Superseded by ADR-NNN".

Each fact in this log comes from a source that the Evidence line names: a pull request (PR), an
issue, a commit, meeting minutes or a document in this repository. When a source does not give a
reason, an alternative or a person, the ADR says "Not recorded". The log does not guess.

"Decided by" names the people that the evidence names. A PR author is the person who proposed and
built the change. The reviewers and the client may also have approved it. "Client (Frank)" is
Frank Potter of SAPAA. "Winter 2026 team (inherited)" and "Fall 2025 team (inherited)" mean that
an earlier student team made the decision.

### Status values

| Status | Meaning |
| --- | --- |
| Accepted | The decision is in force. The code or the process follows it. |
| Superseded by ADR-NNN | A later decision replaced it. Read the later ADR. |
| Proposed | The decision is not final. It waits for the client or for more work. |

The [Software Design](software-design.md) page describes the current design. Its
[Design decisions](software-design.md#design-decisions) section gives more detail on the delete
decision (ADR-021).

## Index

| ID | Title | Date | Status | Decided by |
| --- | --- | --- | --- | --- |
| [ADR-001](#adr-001-nextjs-app-router-and-react-19-for-the-web-app) | Next.js App Router and React 19 for the web app | Before Jan 22, 2026 | Accepted | Fall 2025 team (inherited) |
| [ADR-002](#adr-002-supabase-as-the-backend) | Supabase as the backend | Before Jan 22, 2026 | Accepted | Fall 2025 team (inherited); kept by Winter 2026 team |
| [ADR-003](#adr-003-aws-s3-for-report-photos-with-presigned-uploads) | AWS S3 for report photos, with presigned uploads | Jan 30, 2026 | Accepted | Winter 2026 team (inherited) |
| [ADR-004](#adr-004-supabase-storage-for-new-file-types) | Supabase Storage for new file types | Oct 7, 2026 | Accepted | Abhinav Bhattarai, Chris Lamers, Saumya Patel |
| [ADR-005](#adr-005-pdf-and-zip-exports-run-as-background-jobs) | PDF and ZIP exports run as background jobs | Aug 1, 2026 | Accepted | Vishal Sivakumar (inherited); Saumya Patel |
| [ADR-006](#adr-006-no-primary-data-in-google-sheets) | No primary data in Google Sheets | Sep 25, 2026 | Accepted | Client (Frank) |
| [ADR-007](#adr-007-remove-the-w26_-prefix-and-hyphens-from-database-names) | Remove the `W26_` prefix and hyphens from database names | Oct 3, 2026 | Accepted | Client (Frank); Saumya Patel |
| [ADR-008](#adr-008-store-role-and-approval-in-app_metadata) | Store role and approval in `app_metadata` | Oct 6, 2026 | Accepted | Chris Lamers; Aaron |
| [ADR-009](#adr-009-a-people-table-with-its-own-id) | A `people` table with its own ID | Sep 30, 2026 | Accepted | Saumya Patel; Aaron, Chris Lamers |
| [ADR-010](#adr-010-person-identity-with-member-numbers-and-linked-logins) | Person identity with member numbers and linked logins | Nov 10, 2026 | Accepted | Client (Frank); Saumya Patel |
| [ADR-011](#adr-011-extend-our-own-model-instead-of-a-membership-product) | Extend our own model instead of a membership product | Nov 8, 2026 | Accepted | Saumya Patel |
| [ADR-012](#adr-012-layered-authorization-checks) | Layered authorization checks | Oct 12, 2026 | Accepted | Saumya Patel |
| [ADR-013](#adr-013-atomic-sql-functions-for-multi-step-writes) | Atomic SQL functions for multi-step writes | Oct 13, 2026 | Accepted | Not recorded as one decision |
| [ADR-014](#adr-014-the-v2-user-interface-next-to-the-classic-pages) | The v2 user interface next to the classic pages | Oct 30, 2026 | Accepted | Client (Frank); Saumya Patel |
| [ADR-015](#adr-015-a-rest-api-v1-for-the-v2-pages) | A REST API v1 for the v2 pages | Oct 17, 2026 | Accepted | Saumya Patel |
| [ADR-016](#adr-016-read-only-personal-access-tokens-and-the-sapaa-cli) | Read-only personal access tokens and the `sapaa` CLI | Nov 8, 2026 | Accepted | Saumya Patel |
| [ADR-017](#adr-017-protomaps-and-maplibre-for-the-web-map) | Protomaps and MapLibre for the web map | Oct 9, 2026 | Accepted | Fall 2026 team; Abhinav Bhattarai |
| [ADR-018](#adr-018-offline-map-tiles-in-the-browser) | Offline map tiles in the browser | Oct 23, 2026 | Accepted | Client (Frank); Chris Lamers |
| [ADR-019](#adr-019-government-boundaries-in-protected_areas-from-kml) | Government boundaries in `protected_areas`, from KML | Oct 4, 2026 | Accepted | Saumya Patel, Abhinav Bhattarai, Alissa Pepino; client (Frank) |
| [ADR-020](#adr-020-gpx-tracks-linked-to-a-visit) | GPX tracks, linked to a visit | Oct 21, 2026 | Accepted | Client (Frank); Chris Lamers, Saumya Patel, Abhinav Bhattarai |
| [ADR-021](#adr-021-archive-first-then-an-admin-hard-delete) | Archive first, then an admin hard delete | Oct 9, 2026 | Accepted | TA (Alex); client (Frank); Jayden Ngo |
| [ADR-022](#adr-022-an-optional-reason-when-a-report-is-archived) | An optional reason when a report is archived | Nov 25, 2026 | Accepted | Alissa Pepino |
| [ADR-023](#adr-023-a-photo-cleanup-queue-for-permanent-site-delete) | A photo cleanup queue for permanent site delete | Nov 25, 2026 | Accepted | Jayden Ngo |
| [ADR-024](#adr-024-read-past-the-postgrest-1000-row-limit) | Read past the PostgREST 1000-row limit | Oct 10, 2026 | Accepted | Saumya Patel |
| [ADR-025](#adr-025-keep-postgrest-request-urls-short) | Keep PostgREST request URLs short | Nov 27, 2026 | Accepted (interim) | Saumya Patel, Chris Lamers |
| [ADR-026](#adr-026-production-migrations-run-by-hand-in-a-fixed-order) | Production migrations run by hand, in a fixed order | Oct 12, 2026 | Accepted | Saumya Patel |
| [ADR-027](#adr-027-the-proof-of-concept-runs-in-a-separate-supabase-project) | The proof of concept runs in a separate Supabase project | Oct 30, 2026 | Accepted | Client (Frank); Saumya Patel |
| [ADR-028](#adr-028-the-proof-of-concept-data-model) | The proof of concept data model | Nov 3, 2026 | Accepted | Client (Frank); Saumya Patel, Chris Lamers, Jayden Ngo, Alissa Pepino |
| [ADR-029](#adr-029-access-requests-and-versioned-access-terms) | Access requests and versioned access terms | Nov 10, 2026 | Accepted | Client (Frank); Abhinav Bhattarai, Chris Lamers, Zanab Akbar |
| [ADR-030](#adr-030-site-priority-from-three-stored-scores) | Site priority from three stored scores | Oct 25, 2026 | Accepted (formula Proposed) | Saumya Patel |
| [ADR-031](#adr-031-keep-the-mobile-app-as-legacy-and-build-field-features-on-the-web) | Keep the mobile app as legacy, and build field features on the web | Oct 2, 2026 | Accepted | Client (Frank); Fall 2026 team |
| [ADR-032](#adr-032-branch-model-main-sprint-n-story-branch) | Branch model: `main`, `sprint-N`, story branch | Oct 26, 2026 | Accepted | Saumya Patel; TA feedback |
| [ADR-033](#adr-033-commit-and-branch-names-checked-by-a-hook-and-ci) | Commit and branch names checked by a hook and CI | Sep 22, 2026 | Accepted | Fall 2026 team; Saumya Patel |
| [ADR-034](#adr-034-a-reviewer-gate-and-written-reviews) | A reviewer gate and written reviews | Oct 2, 2026 | Accepted | Fall 2026 team; Saumya Patel |
| [ADR-035](#adr-035-release-through-a-release-branch) | Release through a `release` branch | Oct 2, 2026 | Superseded by ADR-036 | Saumya Patel |
| [ADR-036](#adr-036-sapaa-dev-release-pipeline-with-manual-promotion) | SAPAA Dev release pipeline with manual promotion | Oct 31, 2026 | Accepted | Owner; client (Frank); Saumya Patel |
| [ADR-037](#adr-037-ci-on-github-hosted-runners) | CI on GitHub-hosted runners | Sep 23, 2026 | Superseded by ADR-038 | Saumya Patel |
| [ADR-038](#adr-038-ci-on-the-self-hosted-runner-on-cybera) | CI on the self-hosted runner on Cybera | Oct 26, 2026 | Accepted | Chris Lamers |
| [ADR-039](#adr-039-test-strategy-jest-local-database-tests-and-cypress-in-ci) | Test strategy: Jest, local database tests and Cypress in CI | Oct 13, 2026 | Accepted | Saumya Patel, Chris Lamers |
| [ADR-040](#adr-040-a-local-development-stack) | A local development stack | Sep 26, 2026 | Accepted | Chris Lamers |
| [ADR-041](#adr-041-diagrams-generated-from-the-code) | Diagrams generated from the code | Oct 7, 2026 | Accepted | TA (Alex); Saumya Patel |
| [ADR-042](#adr-042-mkdocs-material-for-the-documentation) | MkDocs Material for the documentation | Before Jan 22, 2026 | Accepted | Fall 2025 team (inherited) |
| [ADR-043](#adr-043-asd-ste100-for-all-writing) | ASD-STE100 for all writing | Sep 26, 2026 | Accepted | Chris Lamers |
| [ADR-044](#adr-044-rules-for-ai-coding-agents) | Rules for AI coding agents | Sep 26, 2026 | Accepted | Fall 2026 team; Chris Lamers, Saumya Patel |
| [ADR-045](#adr-045-split-the-query-file-by-domain) | Split the query file by domain | Nov 17, 2026 | Accepted | Alissa Pepino; TA feedback |
| [ADR-046](#adr-046-an-email-provider-for-auth-email) | An email provider for Auth email | Oct 23, 2026 | Proposed | Not decided |

---

## Platform and stack

### ADR-001: Next.js App Router and React 19 for the web app

- Status: Accepted
- Date: Before January 22, 2026 (inherited). Upgrade to Next.js 16.4 on November 16, 2026.
- Decided by: Fall 2025 team (inherited). Upgrade: Abhinav Bhattarai.
- Context: SAPAA needed a web app for admins and stewards to replace Google Forms and the manual
  spreadsheet process.
- Decision: The web app in `webapp/` uses Next.js with the App Router, React 19 and TypeScript,
  with MUI and Tailwind. It is hosted on Vercel.
- Alternatives considered: Not recorded.
- Why: Not recorded. The code came into this repository on January 22, 2026 with Next.js 16.0.1
  and React 19.2.0.
- Consequences: Server actions and route handlers run on Vercel, so a long request can time out
  (see ADR-005). The team must keep Next.js patched. PR #495 moved to Next.js 16.4.6 because of a
  denial-of-service advisory for App Router server actions, and added a test that fails on an
  affected version. Next.js 16.4 warns that the `middleware` file convention is deprecated. That
  move is not done.
- Evidence: commit `ffc211d8` ("get old code in our repo"),
  [PR #495](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/495),
  [January 27, 2026 minutes](meeting-minutes.md#january-27-2026-meeting-4),
  [Software Design](software-design.md#architecture-diagram).

### ADR-002: Supabase as the backend

- Status: Accepted
- Date: Before January 22, 2026 (inherited). Kept by the Winter 2026 team in January and
  February 2026.
- Decided by: Fall 2025 team (inherited). Winter 2026 team kept it and refactored the schema
  (Raiyana Rahman, Zoe).
- Context: The app needs a database, sign-in and file storage, with a small budget and no
  dedicated server.
- Decision: One Supabase project holds the PostgreSQL database, Supabase Auth (email and password,
  Google and Microsoft) and Supabase Storage. The web app and the mobile app call it with
  supabase-js.
- Alternatives considered: The Winter 2026 task 1.0.21 asked the team to decide if the existing
  Supabase was suitable, or if it should modify it, rebuild it, or move to a different database
  system. The result was to keep it and refactor it.
- Why: The Winter 2026 requirements name Supabase as the system of record, with Auth and
  row-level security (RLS) "for secure CRUD without a custom API layer". The reason for the first
  choice is not recorded.
- Consequences: There is one production database and no staging database (see ADR-026 and
  ADR-027). PostgREST limits each read to 1000 rows (see ADR-024).
- Evidence: [Winter 2026 requirements: Open-source projects](index-WINTER2026.md#open-source-projects),
  [January 27, 2026 minutes](meeting-minutes.md#january-27-2026-meeting-4),
  [Software Design](software-design.md#architecture-diagram).

### ADR-003: AWS S3 for report photos, with presigned uploads

- Status: Accepted
- Date: January 30, 2026
- Decided by: Winter 2026 team (inherited)
- Context: Site inspection reports have many photos. The team needed cheap online storage. The
  budget was under CAD$50 a month.
- Decision: Report photos, homepage photos, PDF files and the ZIP files of the export are in one
  AWS S3 bucket. Their metadata is in Supabase. The browser uploads a file straight to S3 with a
  presigned URL.
- Alternatives considered: Google Drive and Supabase Storage.
- Why: "AWS S3 was preferred for scalability, cost-effectiveness, and available features"
  (January 30, 2026 minutes). Presigned URLs keep large files off the app server.
- Consequences: The system has two file stores (see ADR-004). The Fall 2026 team added a local S3
  for development ([PR #148](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/148)),
  put the size and content type into the signed upload so that S3 refuses a wrong file
  ([PR #291](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/291)), and limited
  storage keys to known folders ([PR #242](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/242)).
- Evidence: [January 30, 2026 minutes](meeting-minutes.md#january-30-2026-meeting-7),
  [Winter 2026 requirements: Cloud services](index-WINTER2026.md#cloud-services-infrastructure),
  [Media Storage Architecture](aws-architecture.md).

### ADR-004: Supabase Storage for new file types

- Status: Accepted
- Date: October 7, 2026 (first bucket). Later buckets on October 21 and November 3, 2026.
- Decided by: Abhinav Bhattarai (`kml-imports`), Chris Lamers (`gpx-tracks`), Saumya Patel
  (`site-condition-photos`)
- Context: The Fall 2026 team added new kinds of files: KML and KMZ boundary files, GPX tracks and
  proof of concept condition photos.
- Decision: Each new kind of file goes to a private Supabase Storage bucket, not to S3. The
  browser gets a one-use signed upload URL in the caller's own folder.
- Alternatives considered: Not recorded.
- Why: Not recorded.
- Consequences: Two file stores with different access rules. The export of all files reads from
  both. Storage policies must check the path shape: [PR #312](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/312)
  added a path check to the `gpx_tracks` insert policy after a review found a path that the
  export could unpack.
- Evidence: [PR #152](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/152),
  [PR #296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296),
  [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356),
  [Software Design: File storage](software-design.md#file-storage).

### ADR-005: PDF and ZIP exports run as background jobs

- Status: Accepted
- Date: August 1, 2026 (PDF jobs). October 26, 2026 (export of all files).
- Decided by: Vishal Sivakumar (inherited, PDF jobs). Saumya Patel (ZIP export).
- Context: A PDF of all sites took more than 60 seconds. Vercel stops a request after that time.
- Decision: A PDF request makes a row in `S26_pdf_jobs`, and the work runs as a job. The export of
  all files (US 3.0.3) "follows the PDF job pattern" with an `export_jobs` row and a status route.
  A finished job gives a download link that expires.
- Alternatives considered: Not recorded.
- Why: The commit says that the jobs let a user "download all sites pdf and not have vercel stop
  since downloads take beyond 60 seconds with all optimizations made".
- Consequences: The ZIP is built in memory and stops at 500 MB, so the host needs about 1 GB of
  free memory. A larger limit needs a multipart upload. Only the server writes job rows after its
  access checks ([PR #491](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/491)).
- Evidence: commit `c2c1b680`,
  [PR #309](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/309),
  [PR #491](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/491).

### ADR-006: No primary data in Google Sheets

- Status: Accepted
- Date: September 25, 2026
- Decided by: Client (Frank)
- Context: A Google Apps Script (`googleSheets/code.gs`) synced data between a Google Sheet and
  the database. The system also had two databases.
- Decision: Google Sheets must not hold primary data. The team removed the script from the
  repository.
- Alternatives considered: Not recorded.
- Why: Frank said: "Google sheets are dead. Do not store data in Google Sheets." He endorsed the
  removal of the Sheets wiring and of one of the two databases.
- Consequences: The script left the repository in
  [PR #118](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/118). A deployed copy of
  the script can still sync the legacy `luperson` table. The repository map in `AGENTS.md` still
  lists `googleSheets/`.
- Evidence: [September 25 minutes](meeting-minutes.md#september-25-2026-meeting-4-client-meeting-with-frank),
  [User Model: State before Sprint 2](user-model.md#state-before-sprint-2).

### ADR-007: Remove the W26_ prefix and hyphens from database names

- Status: Accepted
- Date: September 25, 2026 (request). October 3, 2026 (migration).
- Decided by: Client (Frank) asked for it. Saumya Patel made the change.
- Context: The Winter 2026 tables had a team prefix and hyphens, for example `W26_sites-pa`.
  Frank's visualization tool could not connect to names with hyphens.
- Decision: Rename the ten web app tables and their constraints, indexes and sequences. For
  example, `W26_sites-pa` became `sites_pa`.
- Alternatives considered: Not recorded.
- Why: Frank asked to remove all hyphens so that his visualization tool can connect.
- Consequences: The old code breaks after the rename and the new code breaks before it, so the
  production rename needs a maintenance window (see ADR-026). Frank was told that the rename took
  about five minutes.
- Evidence: [Issue #73](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/73),
  [PR #129](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/129),
  [September 25 minutes](meeting-minutes.md#september-25-2026-meeting-4-client-meeting-with-frank),
  [Contributing: Cutover window](contributing.md#cutover-window).

---

## Users, roles and authorization

### ADR-008: Store role and approval in app_metadata

- Status: Accepted
- Date: September 30, 2026 (approved in review). October 6, 2026 (all checks moved).
- Decided by: Approved in the review of PR #116 by Aaron and Chris Lamers. Chris Lamers moved the
  checks in PR #144.
- Context: Some checks read the role from `user_metadata`. A user can change their own
  `user_metadata`.
- Decision: The role (`admin` or `steward`) and the approval flag (`authenticated`) are in
  `auth.users.app_metadata`. Only the server can write it. A user is an admin only when `role` is
  `admin` and `authenticated` is `true`.
- Alternatives considered: Keep profile and role data in `user_metadata` (rejected).
- Why: "So the user can't elevate their role permissions" (PR #144).
- Consequences: An admin changes roles and approval through server actions. The profile may show
  the role, but it must never use it to authorize an action. Later roles add to this model: the
  Super-User flag is on the person (ADR-010), and organization admins are rows in
  `organization_admins` (ADR-028).
- Evidence: [PR #144](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/144),
  [Issue #71](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/71),
  [User Model: Decisions](user-model.md#decisions),
  [User Model: Roles and permissions](user-model.md#roles-and-permissions-as-implemented).

### ADR-009: A people table with its own ID

- Status: Accepted (extended by ADR-010)
- Date: September 30, 2026 (approved). October 4, 2026 (migration).
- Decided by: Saumya Patel proposed it. Aaron and Chris Lamers approved it in PR #116.
- Context: Profiles (US 1.0.1, 1.0.2) and steward designation (US 3.0.2) needed a place to keep a
  person. Legacy people were in `luperson`, which the mobile app and the Sheets script write.
- Decision: Option D. A new `people` table with its own ID. The link to a login
  (`auth_user_id`) is optional. A separate `site_stewards` table names one steward for each site.
- Alternatives considered: A: a `profiles` table keyed by the login ID. B: add columns to
  `luperson`. C: keep the data in `user_metadata`. All three were rejected.
- Why: Option A cannot hold a person without a login, so the legacy people can never move in. Option
  B touches clients that the team did not own, and the production columns were not known. Option C
  fails US 1.0.1 AT1, because other users cannot read it.
- Consequences: One steward for each site (`site_id` is the primary key). A sign-up trigger
  makes a `people` row for each new login.
- Evidence: [PR #116](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/116),
  [PR #130](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/130),
  [PR #131](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/131),
  [User Model: Options considered](user-model.md#options-considered),
  [October 2 minutes](meeting-minutes.md#october-2-2026-meeting-7-client-meeting-with-frank).

### ADR-010: Person identity with member numbers and linked logins

- Status: Accepted
- Date: November 10, 2026 (PR #443 merged). Frank's answers on November 9, 2026.
- Decided by: Client (Frank) gave the rule and the answers. Saumya Patel designed and built it.
- Context: One person signed in with several emails, so the reports and points of that person were
  split. Two people can have the same name. Old reports have no account (fault F016, F010).
- Decision: Option C. A person has a permanent member number (for example `SAPAA-000123`). A
  person can have several logins (`person_logins`). An admin merges people, and every change is
  written to `person_identity_log` and can be undone. Nothing is deleted. Approval and role stay on
  each login. Only a Super-User can merge, undo a merge or make another Super-User.
- Alternatives considered: A: email is the key (Wild Apricot). B: profile keyed by the login (the
  Supabase default). D: verified identity documents.
- Why: Frank's rule: "email is an attribute of a person, not an identifier". Option C is the only
  option that keeps one identifier when the email changes, keeps two people with the same name
  apart and lets an admin merge and split people. Frank rejected option D.
- Consequences: Code that went from a login to a profile now goes through `person_logins`.
  Reports keep their login ID and follow the person. Signed-in users read only the public columns
  of `people`.
- Evidence: [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443),
  [Person Management: Why](person-management.md#why),
  [Person Management: The four options considered](person-management.md#the-four-options-considered),
  [User Model: Decisions](user-model.md#decisions).

### ADR-011: Extend our own model instead of a membership product

- Status: Accepted
- Date: November 8, 2026
- Decided by: Saumya Patel (recommendation in PR #443)
- Context: Frank asked for membership management at the level of Wild Apricot. He asked if an
  open-source membership library could "just plug in".
- Decision: Extend the Supabase `people` model with membership levels, custom fields, groups and
  notes. Use Wild Apricot only as a list of features to check.
- Alternatives considered: Wild Apricot, CiviCRM, Twenty, Odoo Community (Members), Revel, and a
  Supabase or Next.js membership package (none found).
- Why: Each product keeps its own table of people. A plug-in gives two tables of people and a sync
  that must keep them equal. The person ID already reaches logins, reports, steward sites, GPX
  tracks and points. AGPL code copied into the app would make SAPAA publish the whole app under
  the AGPL. Wild Apricot costs from US$66 a month.
- Consequences: No new hosting. The team owns and maintains the membership code.
- Evidence: [Person Management: Build or reuse](person-management.md#build-or-reuse),
  [Compared with Wild Apricot](person-management.md#compared-with-wild-apricot),
  [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443).

### ADR-012: Layered authorization checks

- Status: Accepted
- Date: October 12, 2026 (middleware and server action checks). Later layers in Sprints 3 to 5.
- Decided by: Saumya Patel (PRs #238, #240 and #242, and the fix for issue #251).
- Context: Many server actions used the service-role key, which skips RLS. Any signed-in account
  could call them. An unapproved user could reach protected pages.
- Decision: Authorization has several layers. (1) `middleware.ts` sends a signed-out user to
  `/login` and gives an unapproved user only the status page, or 403 for an API call or a server
  action. (2) Each server action and API route checks the caller before it creates the
  service-role client (`requireApprovedAdmin`, `requireApprovedCaller`, `requireReportWriter`,
  `route()` in `/api/v1`). (3) RLS policies guard the tables that a client reads directly. The
  proof of concept tables have RLS on with no policies, so only the server reads and writes them.
- Alternatives considered: Not recorded.
- Why: The PRs fix found gaps: "Report write actions in `queries.ts` use the service role, so any
  signed-in account could call them" (PR #242). The service role skips RLS, so the server must
  check the caller first.
- Consequences: Authorization is not "RLS first" for the v2 pages. Most `/api/v1` reads use the
  service role after the code check. Every new server action or route must call a caller check.
  The GPX track list and delete use the signed-in client, so RLS decides there.
- Evidence: [PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240),
  [PR #242](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/242),
  [PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238),
  [Software Design: Interfaces](software-design.md#interfaces),
  [API Documentation: Access matrix](api-documentation.md#4-access-matrix).

### ADR-013: Atomic SQL functions for multi-step writes

- Status: Accepted
- Date: October 13, 2026 (first function, `add_question_atomically`). Used again in Sprints 4
  and 5.
- Decided by: Not recorded as one decision. The PRs that add these functions are by several
  members, for example Saumya Patel (#280), Zanab Akbar (#493), Jayden Ngo (#533) and Alissa
  Pepino (#556).
- Context: Some changes write to several rows or tables. A failure in the middle can leave the
  data half changed. Two admins can also change the same row at the same time.
- Decision: A multi-step write runs in one SQL function (RPC) that the server calls with
  `supabase.rpc`. The function locks the rows that it needs. Only the service role can call it.
  Examples: `add_question_atomically`, `replace_report_answers`, `decide_access_request`,
  `approve_person_membership`, `close_work_order`, `update_site_asset` and the archive function
  with a note.
- Alternatives considered: Not recorded.
- Why: "Some actions call a SQL function with `supabase.rpc`, so that a count or a change runs in
  one transaction" (Software Design). Issue #411: the date update, the delete of old answers and
  the insert of new answers must commit together.
- Consequences: Business rules live in SQL as well as in TypeScript. Each function needs a
  migration and a database test. Lock order needs care: PR #533 returns a retryable 409 instead of
  a lock cycle.
- Evidence: [Software Design: REST API v1 layer](software-design.md#rest-api-v1-layer),
  [Issue #411](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/411),
  [PR #280](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/280),
  [PR #493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493),
  [API Documentation: Database RPC functions](api-documentation.md#3-database-rpc-functions).

---

## Web app structure and APIs

### ADR-014: The v2 user interface next to the classic pages

- Status: Accepted
- Date: October 17, 2026 (first v2 commit). October 30, 2026 (client decision). October 31, 2026
  (merged into `main`).
- Decided by: Saumya Patel built it. Client (Frank) decided to put it in production. Chris Lamers
  explained it to Frank.
- Context: The classic pages were not made for a phone in the field. The new maps and the Sprint
  3 features were only on a pre-production instance.
- Decision: A new mobile-first interface lives at `/v2` (`webapp/app/v2/`), with a bottom tab bar
  and the "Boreal" colour tokens. The classic pages stay in the same app. The middleware sends an
  approved user from `/sites` to `/v2/sites`.
- Alternatives considered: Not recorded.
- Why: Chris told Frank that it is "a new design for mobile use in the field". It makes the site
  information and the start of an inspection easier to find. Both interfaces run in the same app,
  "so a user can go back to the old one if there is a problem". Frank said that production had
  almost no users, and decided to push it to production for his panel demo.
- Consequences: The app has two interfaces. Admin parts of v2 still call some server actions and
  older routes. The Cypress specs needed changes for v2 ([PR #615](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/615)).
  PRs #344 to #348 went straight into `main` and have a Copilot review only.
- Evidence: commit `bb8ed563`,
  [PR #344](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/344),
  [October 30 minutes](meeting-minutes.md#october-30-2026-meeting-12-client-meeting-with-frank),
  [Project Management: Go-live on SAPAA Dev](project-management.md#go-live-on-sapaa-dev-october-30-to-november-3-2026),
  [Software Design: v2 user interface](software-design.md#v2-user-interface),
  [Branch integration audit](branch-integration-audit.md).

### ADR-015: A REST API v1 for the v2 pages

- Status: Accepted
- Date: October 17, 2026 (first commit). October 31, 2026 (merged into `main` with #344).
- Decided by: Saumya Patel
- Context: The v2 pages needed data. The classic pages call server actions in `webapp/utils/`.
- Decision: The v2 pages read and write through a REST API at `/api/v1`, with a typed client
  (`lib/api/v1/client.ts`). Each route is wrapped by `route()`, which checks that the caller is
  signed in and approved. The handler then makes the admin or owner check and reads with the
  service-role client. The report writes reuse the server actions of the classic pages, so both
  interfaces have the same rules.
- Alternatives considered: Not recorded.
- Why: The commit calls it "a ui-agnostic /api/v1 layer". No other reason is recorded.
- Consequences: Two ways into the data: server actions and `/api/v1`. The API is also the base for
  personal access tokens (ADR-016) and the proof of concept routes. Safe reads can stay in the
  browser cache for 30 seconds for a caller who is not an admin.
- Evidence: commit `36ada11f`,
  [PR #344](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/344),
  [Software Design: REST API v1 layer](software-design.md#rest-api-v1-layer),
  [API Documentation: REST API v1](api-documentation.md#1a-rest-api-v1-apiv1).

### ADR-016: Read-only personal access tokens and the sapaa CLI

- Status: Accepted
- Date: November 8 to 9, 2026
- Decided by: Saumya Patel (US 6.0.2 and US 6.0.3), at Frank's request
- Context: Frank wants two people outside the team to read SAPAA data for visualizations, with no
  web app account and no access to the code.
- Decision: An admin gives each person a read-only personal access token. Only the SHA-256 hash is
  stored. A token can only `GET` an allowlist of `/api/v1` routes and a dataset export (JSON or
  CSV, pages of up to 1000 rows). Personal fields are set to null. A one-file CLI,
  `/cli/sapaa.mjs`, uses the token.
- Alternatives considered: Not recorded. On November 20 the team and Frank discussed the
  difference between current data through the API and a one-time ZIP.
- Why: The people outside the team need current data without an account. The repository is
  private, so the app serves the CLI file.
- Consequences: A token gets no personal data until Frank approves sharing. Free text is not
  filtered. CSV text that starts with `=`, `+`, `-` or `@` gets a leading `'`, so a spreadsheet
  does not run it as a formula. The `api_tokens` migration must be applied by hand
  ([#436](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/436)).
- Evidence: [PR #437](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/437),
  [PR #438](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/438),
  [Data Access Guide](user-guide/data-access.md),
  [November 20 minutes](meeting-minutes.md#november-20-2026-client-meeting-with-frank).

---

## Maps and field data

### ADR-017: Protomaps and MapLibre for the web map

- Status: Accepted
- Date: October 2, 2026 (recommendation). October 8, 2026 (PR #159). October 9, 2026 (reasons
  given to Frank).
- Decided by: Fall 2026 team (recommendation). Abhinav Bhattarai built the basemap. Frank asked
  for written reasons.
- Context: The inherited admin map was a Leaflet heat map, and search did not work. Frank wants
  site shapes on a map, and he wants offline use.
- Decision: The web maps use MapLibre GL with a Protomaps basemap. Protomaps data comes from
  OpenStreetMap. The old map was deleted in PR #320.
- Alternatives considered: Google Maps. Frank said: "It doesn't have to be Google Maps inside the
  application."
- Why: Google's terms do not allow its maps offline in a third-party app (Chris, October 2).
  Protomaps allows up to 1,000,000 tile requests a month, which the team expects to be enough
  (October 9).
- Consequences: The Protomaps key is in `NEXT_PUBLIC_PROTOMAPS_API_KEY` and is baked in at build
  time. Frank asked for the map decision in the project close summary.
- Evidence: [PR #159](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/159),
  [PR #320](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/320),
  [October 2 minutes](meeting-minutes.md#october-2-2026-meeting-7-client-meeting-with-frank),
  [October 9 minutes](meeting-minutes.md#october-9-2026-meeting-9-client-meeting-with-frank),
  [October 16 minutes](meeting-minutes.md#october-16-2026-meeting-10-client-meeting-with-frank).

### ADR-018: Offline map tiles in the browser

- Status: Accepted
- Date: September 25, 2026 (requirement). October 23, 2026 (PR #293).
- Decided by: Client (Frank) set the requirement. Chris Lamers built it.
- Context: Stewards visit sites with no network. Frank said: "I definitely need offline
  capability, but on the web app."
- Decision: A user saves the map of an area while online. The tiles, style, fonts and sprites go
  into the browser Cache Storage (zoom 5 to 14, at most 4000 tiles). When offline, a MapLibre
  protocol (`sapaa-offline://`) reads the cache.
- Alternatives considered: Not recorded. The TA suggested a progressive web app (PWA) on September
  23.
- Why: Frank's requirement. Offline layers are built for the web app only (October 2).
- Consequences: On November 20, Frank could see his saved areas but could not select one when he
  reopened the app offline. The limit and the handoff are in the
  [Winter Team Handoff](winter-handoff.md) ([PR #644](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/644)).
- Evidence: [PR #293](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/293),
  [September 25 minutes](meeting-minutes.md#september-25-2026-meeting-4-client-meeting-with-frank),
  [Software Design: Offline map tiles](software-design.md#offline-map-tiles-us-402).

### ADR-019: Government boundaries in protected_areas, from KML

- Status: Accepted
- Date: October 4, 2026 (table). October 7, 2026 (KML import). October 9, 2026 (matching advice).
- Decided by: Saumya Patel (table, from Beta's design). Abhinav Bhattarai (KML parser and import).
  Alissa Pepino (site links, PR #167). Client (Frank) gave the advice on matching.
- Context: The map must show where each natural area is. Frank said that the website and the app
  must use the same shapes: "the underlying shapes, have to come from the same source".
- Decision: The boundaries from Alberta Open Data KML files are in `protected_areas`. An admin
  uploads the KML. The import uses `global_id` to update a row instead of adding a new one. A site
  links to one protected area through `sites_pa.protected_area_id`, with automatic matching and a
  manual link.
- Alternatives considered: Not recorded.
- Why: Frank: the KML format is a system concern, not a user concern. Site names differ from
  area names, so only fuzzy matching is possible, and a manual link is needed.
- Consequences: The 2023 data set is missing one type of natural area. Frank holds the 2021 set,
  which the real release needs. Organization sites upload their own boundary (ADR-028).
- Evidence: [PR #132](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/132),
  [PR #137](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/137),
  [PR #152](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/152),
  [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167),
  [October 9 minutes](meeting-minutes.md#october-9-2026-meeting-9-client-meeting-with-frank).

### ADR-020: GPX tracks, linked to a visit

- Status: Accepted
- Date: September 25 and October 2, 2026 (requirement). October 21, 2026 (PR #296). October 23,
  2026 (visit rule). November 25, 2026 (PR #534).
- Decided by: Client (Frank) set the rules. Chris Lamers built the upload. Saumya Patel added the
  path policy. Abhinav Bhattarai linked tracks to visits.
- Context: Stewards record GPS tracks on a walk. The files come in many formats and can be dirty.
  A busy site can get hundreds of files a year.
- Decision: Accept GPX files only, with no phone tracking. Store them in the private `gpx-tracks`
  bucket with a `gpx_tracks` row. A new track must name a current active visit
  (`form_response_id`) of the same site. The site page shows the latest five tracks, and older
  tracks on request.
- Alternatives considered: KML and FIT files were left for a later team.
- Why: Frank: GPX first, and version 2 may accept only GPX. Display by count, not by time: "show
  the last 5 GPX files per site". Tie a track to a visit "to avoid clutter".
- Consequences: Older tracks have no visit and show "no visit recorded". Only `steward` or `admin`
  roles can read and upload tracks.
- Evidence: [PR #296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296),
  [PR #312](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/312),
  [PR #534](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/534),
  [October 23 minutes](meeting-minutes.md#october-23-2026-meeting-11-client-meeting-with-frank),
  [Software Design: GPX tracks](software-design.md#gpx-tracks-us-209-us-201).

---

## Data lifecycle and queries

### ADR-021: Archive first, then an admin hard delete

- Status: Accepted
- Date: September 30, 2026 (TA advice). October 9, 2026 (client approval and PR #160).
- Decided by: TA (Alex) gave the advice. Client (Frank) approved two levels. Jayden Ngo built site
  and report archive.
- Context: Admins must remove wrong or duplicate data (US 2.0.4). SAPAA must not lose data.
- Decision: Delete archives a site (`archived_at`). An admin can restore it. An admin can delete
  an archived site for good. Reports, answers, attachments and photos stay, with no site. A report
  must also be archived before it can be deleted.
- Alternatives considered: Frank asked for "suppress, archive, nuke". The team did not build a
  separate suppress level, because deactivating a site already hides it from stewards.
- Why: The TA advised to mark data as deleted and hide it. Frank asked for levels, and answered
  "Make it happen" when the team showed two levels.
- Consequences: Every site query must filter `archived_at`. The hard delete needs the delete
  impact counts and a photo cleanup (ADR-023).
- Evidence: [PR #160](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/160),
  [PR #165](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/165),
  [Software Design: Delete](software-design.md#delete-archive-by-default-and-an-admin-hard-delete),
  [September 30 minutes](meeting-minutes.md#september-30-2026-meeting-6-401-lab-meeting-with-ta),
  [October 9 minutes](meeting-minutes.md#october-9-2026-meeting-9-client-meeting-with-frank).

### ADR-022: An optional reason when a report is archived

- Status: Accepted
- Date: November 23 to 25, 2026
- Decided by: Alissa Pepino (fault F019a)
- Context: Admins archive reports. Later readers do not know why a report was archived.
- Decision: The archive action takes an optional reason of up to 2,000 characters. The note is in
  a separate table, `report_archive_notes`, with the author and the time. One service-only function
  archives the report and saves the note in one transaction.
- Alternatives considered: Not recorded.
- Why: Fault F019a in Frank's list ([issue #505](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/505)).
  The reason for a separate table is not recorded. Software Design says that the note is "outside
  the directly readable report row".
- Consequences: Only approved admin server actions read or write notes. The migration must be
  applied before the code, or the archived lists fail.
- Evidence: [PR #556](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/556),
  [Software Design: Sprint 5 updates](software-design.md#sprint-5-updates).

### ADR-023: A photo cleanup queue for permanent site delete

- Status: Accepted
- Date: November 25, 2026
- Decided by: Jayden Ngo
- Context: A permanent site delete removes proof of concept rows that point to photos in Supabase
  Storage. A storage call cannot be part of a database transaction.
- Decision: The delete transaction writes each photo with no other reference into
  `site_photo_cleanup`. After the commit, the server removes the files. A failed job stays pending,
  and an admin can retry it from either archived-sites page. A path that was queued or deleted
  cannot be used again.
- Alternatives considered: Not recorded.
- Why: Issue #418: the delete dialogs did not show the full impact, and files stayed with no row.
- Consequences: A storage failure does not undo the committed delete. A photo writer that meets a
  site lock gets a retryable 409, so it does not form a lock cycle with work order close or delete.
- Evidence: [PR #533](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/533),
  [Issue #418](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/418),
  [Software Design: Delete](software-design.md#delete-archive-by-default-and-an-admin-hard-delete).

### ADR-024: Read past the PostgREST 1000-row limit

- Status: Accepted
- Date: October 10, 2026 (export paging). October 31, 2026 (`fetchAll` in `/api/v1`).
- Decided by: Saumya Patel. Chris Lamers and Abhinav Bhattarai applied it to more reads in
  Sprint 5.
- Context: PostgREST returns at most 1000 rows for one request (`max_rows = 1000` in
  `webapp/supabase/config.toml`). It gives no error when it stops. Exports, time entries and
  archived lists can have more rows.
- Decision: A read that can return more than 1000 rows reads every page. `fetchAll` in
  `lib/api/v1/server/db.ts` reads pages of 1000 until a page is short. A failed page read throws an
  error instead of returning a partial result.
- Alternatives considered: Not recorded.
- Why: A total or an export that stops at the first 1000 rows is wrong without any error.
- Consequences: Each paged query needs a stable order with a tie-break (for example `id`). Some
  reads are still not paged, for example `getSitesByNames` (at most 1000 sites in one export).
  Issue #631 found the archived report list was not paged.
- Evidence: [PR #237](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/237),
  [Issue #631](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/631),
  [PR #664](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/664),
  [Software Design: Proof of concept](software-design.md#proof-of-concept-sprint-4).

### ADR-025: Keep PostgREST request URLs short

- Status: Accepted.
- Date: November 26, 2026 (issue). November 27, 2026 (PR #666, then the SQL match).
- Decided by: Saumya Patel wrote the issue. Chris Lamers made the interim fix.
- Context: A reports search put every matching login ID, report ID and site ID into the PostgREST
  `or=` filter. A one-letter search built a URL of 18 to 35 KB. The local gateway limit is 8,199
  characters, so the list failed with 414.
- Decision: The database matches the names and the site. Two computed relationships of
  `form_responses`, `report_people` and `report_site`
  (`20261127010000_search_reports_in_sql.sql`), are embedded in the report query with a name
  filter, so the URL carries only the search text. The URL size check (PR #666) stays: each
  term is in the URL several times, so two long non-ASCII filters can still pass 8,000 bytes.
- Alternatives considered: An RPC that returns the matching reports. It must also do the Q13
  steward answer match and its owner and admin rules, because a search is one `or` of all the
  matches. Require 3 or more characters and cap or chunk the ID lists.
- Why: The embeds keep the existing filters, sort, paging and steward answer rules. `report_site`
  has a name that is not `sites_pa`, so the site visibility filters stay on the inner embed
  (QA S5-PM-40).
- Consequences: A broad search loads. Each count and page read calls the two functions once for
  each candidate report.
- Evidence: [Issue #621](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/621),
  [PR #666](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/666).

### ADR-026: Production migrations run by hand, in a fixed order

- Status: Accepted
- Date: October 12, 2026
- Decided by: Saumya Patel (runbook in PR #246). Green reviews each schema change.
- Context: Production has one Supabase project and no staging. CI has no migration job. The `W26_`
  rename breaks the old code (ADR-007).
- Decision: A person runs each file in `webapp/supabase/migrations/` by hand in the Supabase SQL
  editor, in the order of the table in Contributing, before the code deploys. Each file says if it
  is safe to run twice. Never run `supabase db push` against production. A PR that merges late
  gives its migration a timestamp later than every file on `main`.
- Alternatives considered: Not recorded.
- Why: There is no staging database. "If the code is deployed before the SQL, every site and form
  query fails. So the SQL runs first."
- Consequences: The order table must be kept current. Two files were merged out of timestamp
  order. Two byte-identical link migrations are both kept, because databases can record either
  version. PR #321 hardened the migrations and the seed, so the seed cannot overwrite real reports.
- Evidence: [PR #246](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/246),
  [PR #321](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/321),
  [Contributing: Production database migrations](contributing.md#production-database-migrations),
  [Contributing: Sprint 3 migration review](contributing.md#sprint-3-migration-review),
  [Sprint 5 Migration Evidence](sprint-5-migration-evidence.md).

---

## Proof of concept and membership rules

### ADR-027: The proof of concept runs in a separate Supabase project

- Status: Accepted
- Date: October 30, 2026 (client). November 3, 2026 (PR #356).
- Decided by: Client (Frank). Saumya Patel applied it in PR #356.
- Context: Frank asked for a working proof of concept (PoC) for organizations by the end of the
  semester, for a panel of seven organizations.
- Decision: The PoC tables live in a separate Supabase project. Their migrations are marked "Never
  run this on production".
- Alternatives considered: Not recorded.
- Why: Frank said that security is not a priority for the PoC. The team can copy production into a
  separate PoC environment and relax the security rules there. Only the panel gets the link, and it
  expires on January 31. On November 20, Frank did not want the PoC in production without a test
  environment.
- Consequences: Two schemas to keep in step. The PoC tables have RLS on with no policies (ADR-012).
  The PoC state and the missing parts are in the [Winter Team Handoff](winter-handoff.md).
- Evidence: [October 30 minutes](meeting-minutes.md#october-30-2026-meeting-12-client-meeting-with-frank),
  [November 20 minutes](meeting-minutes.md#november-20-2026-client-meeting-with-frank),
  [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356),
  [PoC Backlog Review](poc-backlog-review.md).

### ADR-028: The proof of concept data model

- Status: Accepted (PoC only)
- Date: November 3, 2026 (first tables). Extended to November 25, 2026.
- Decided by: Client (Frank) gave the business processes. Saumya Patel (sites, assets, conditions,
  work orders, #356), Chris Lamers (certification types, #406), Jayden Ngo (work parties, #484,
  and organization management, #541), Alissa Pepino (certificate upload, #499).
- Context: Frank's version 4 moves from the individual steward to the organizational steward. He
  listed site assets, site conditions, work orders, volunteer hours, and skills and certificates.
- Decision: The model has `organizations`, `site_assets`, `site_conditions`, `work_orders`,
  `work_order_time_entries`, `organization_admins`, `certification_types`, work parties with roles
  and required certificates, and volunteer certificates. A condition status moves forward only
  (`reported`, `reviewed`, `in_work_order`, `resolved`). A work party role needs an exact
  certificate type match, with no level equivalence. Dates of work parties and hours use Edmonton
  time.
- Alternatives considered: Frank asked the team to say whether an existing work order tool could
  be bought instead of built. An answer is not recorded.
- Why: Frank's system design document and the October 30 meeting. Several nearby problems go into
  one work order, "so that one crew goes out and not three".
- Consequences: Work order assignments (`feat/org-work`) are not merged. Volunteer-hours reports
  have no maximum range and no index on `clocked_in_at`. Organization removal is blocked while
  anything links to it, until Frank decides.
- Evidence: [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356),
  [PR #406](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/406),
  [PR #408](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/408),
  [PR #484](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/484),
  [PR #541](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/541),
  [Certification schema](proposed-certification-schema.md),
  [Work party schema](proposed-work-party-schema.md),
  [Software Design: Proof of concept](software-design.md#proof-of-concept-sprint-4).

### ADR-029: Access requests and versioned access terms

- Status: Accepted. Frank's confirmation of the yearly repeat is pending.
- Date: October 23, 2026 (requirement). November 6, 2026 (PR #405). November 10, 2026 (PR #407).
- Decided by: Client (Frank) set the requirement. Abhinav Bhattarai (access requests), Chris
  Lamers (versioned terms and yearly status), Zanab Akbar (admin decision, PR #493).
- Context: Frank showed his terms page. A user must accept two terms (private information, no
  misuse) before the "please let me in" button.
- Decision: An applicant files an access request and accepts the active version of the terms.
  `access_terms` keeps one row for each version, and a trigger keeps the text of a published
  version. Each request stores the accepted version. An admin decides the request. Members accept
  the terms once for each calendar year in Edmonton time.
- Alternatives considered: Not recorded.
- Why: Frank's requirement (October 23). "A future team may add annual recertification." The
  later client source says that members must click to accept terms annually.
- Consequences: Old text stays readable, because an applicant may have accepted it. The status
  changes at the Edmonton year rollover (PR #665). Issue #526 holds the open policy question.
- Evidence: [October 23 minutes](meeting-minutes.md#october-23-2026-meeting-11-client-meeting-with-frank),
  [Client source addendum](meeting-minutes.md#client-source-addendum-recorded-november-16-2026-meeting-date-not-recorded),
  [PR #405](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/405),
  [PR #407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407),
  [PR #543](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/543),
  [Access-terms contract](proposed-access-terms-contract.md).

### ADR-030: Site priority from three stored scores

- Status: Accepted. The formula is Proposed until Frank confirms it.
- Date: October 25, 2026
- Decided by: Saumya Patel
- Context: Admins need to know which sites to visit first (US 2.0.12), and when a score is a year
  old (US 2.0.13).
- Decision: Three scores (0 to 5) are columns on `sites_pa`, with the save date and the admin. The
  server adds them to get the priority (0 to 15). The priority is not stored.
- Alternatives considered: An earlier diagram showed a separate `site_priority` table.
- Why: Not recorded.
- Consequences: "Time since the last visit" is a score that an admin types, not a value from the
  newest inspection. Frank has not confirmed the formula
  ([issue #333](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/333)).
- Evidence: [PR #307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307),
  [PR #652](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/652).

### ADR-031: Keep the mobile app as legacy, and build field features on the web

- Status: Accepted
- Date: September 25, 2026 (client). October 2, 2026 (mobile CI removed).
- Decided by: Client (Frank) put offline use on the web app. Saumya Patel removed the mobile CI
  job. Since September 2026, only three fixes changed `FNR/` code (PRs #26, #144 and #240). No
  feature was added.
- Context: The StewardLog mobile app (`FNR/`, Expo, React Native, expo-sqlite for an offline copy)
  came from the Fall 2025 team. The Winter 2026 team did no work on it.
- Decision: Keep `FNR/` as it is. Build the field features (maps, offline tiles, GPX, a
  mobile-first interface) in the web app.
- Alternatives considered: The TA suggested a progressive web app on September 23. Whether iOS
  supports it offline was an open question.
- Why: Frank: "I definitely need offline capability, but on the web app." The reason for removing
  the mobile CI job is not recorded.
- Consequences: The mobile app uses its own tables and calls Supabase directly. `FNR/` has about 50
  type errors. Native builds are never run by agents. The mobile app gets no new features.
- Evidence: [September 18 minutes](meeting-minutes.md#september-18-2026-meeting-1-handover-call-with-previous-teams),
  [September 25 minutes](meeting-minutes.md#september-25-2026-meeting-4-client-meeting-with-frank),
  [PR #119](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/119),
  [FNR User Manual](FNR-user-manual.md).

---

## Process, CI and releases

### ADR-032: Branch model: main, sprint-N, story branch

- Status: Accepted
- Date: October 2, 2026 (`main` and `release`). October 13, 2026 (first sprint branch,
  `sprint-2`). October 26, 2026 (one PR per story). November 20, 2026 (ruleset).
- Decided by: Saumya Patel wrote the model and the ruleset. The TA feedback after Sprint 2 caused
  the "one branch per story" rule.
- Context: In Sprint 2, many small PRs and branches went into `main`. The TA said that too many
  branches were made for small docs changes.
- Decision: `feature branch -> sprint-N -> main`. Each user story has one branch from `sprint-N`
  and one PR. Fixes, review changes and small docs changes are commits on that branch or on
  `sprint-N`. One PR merges `sprint-N` into `main` at the end of the sprint. A ruleset protects
  every `sprint-N` branch with 1 approval and the required checks.
- Alternatives considered: Not recorded.
- Why: The TA feedback. Before Sprint 3, 125 PRs targeted `main`.
- Consequences: Release PRs are squash-merged, so `main` is merged back into `sprint-N` with
  strategy `ours` after each one. The V3 work went straight into `main` at the owner's request
  (ADR-014).
- Evidence: [PR #125](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/125),
  [PR #284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284),
  [Contributing: Branch model](contributing.md#branch-model),
  [Project Management: Sprint 2 TA feedback](project-management.md#sprint-2-ta-feedback-and-revisions).

### ADR-033: Commit and branch names checked by a hook and CI

- Status: Accepted
- Date: September 19, 2026 (format). September 22, 2026 (hook).
- Decided by: Fall 2026 team (September 19 working session). Saumya Patel wrote the hook.
- Context: The team wanted the same commit and branch names from every member.
- Decision: Commit messages use `(<type>): <description>`. Branches use `<type>/<description>`.
  `.githooks/commit-msg` checks both. `npm install` sets `core.hooksPath`. The `conventions` CI
  check runs the same hook on the PR title, the branch and every commit.
- Alternatives considered: Husky and commitlint.
- Why: "Husky/commitlint were not present, and pulling them in for one regex was not worth the
  install" (PR #9).
- Consequences: A local hook can be skipped with `--no-verify`, so the CI check is the real gate.
- Evidence: [PR #9](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/9),
  [PR #26](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/26),
  [September 19 minutes](meeting-minutes.md#september-19-2026-meeting-2-sprint-1-working-session),
  [Contributing: Commit messages](contributing.md#commit-messages).

### ADR-034: A reviewer gate and written reviews

- Status: Accepted
- Date: October 2, 2026 (gate). November 10, 2026 (40-word minimum in `AGENTS.md`).
- Decided by: Fall 2026 team (September 19: the Scrum Master reviews first, then a second
  reviewer). Saumya Patel built the gate.
- Context: The TA said that too many PRs got only an "LGTM" review.
- Decision: The `reviewer-gate` check needs every assignee to approve on the current commit. An
  approval does not count when the review text and line comments have fewer than 40 words. A
  review checks the whole story against its acceptance tests.
- Alternatives considered: Not recorded.
- Why: The TA feedback. Code written with LLM help must be reviewed by a person (September 19).
- Consequences: The `main` and `release` rulesets required the `reviewers` check, which always
  passes, and not `reviewer-gate`. An admin must change this for the gate to block a merge.
- Evidence: [PR #124](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/124),
  [PR #154](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/154),
  [Contributing: How to review](contributing.md#how-to-review),
  [Project Management: Sprint 2 TA feedback](project-management.md#sprint-2-ta-feedback-and-revisions).

### ADR-035: Release through a release branch

- Status: Superseded by ADR-036 (for the SAPAA Dev app)
- Date: October 2, 2026
- Decided by: Saumya Patel (PR #125, closes #70)
- Context: Frank asked the team to recommend a release schedule. He prefers weekly or monthly
  releases. Merges into `main` must not go live at once.
- Decision: `main` merges into a `release` branch by PR, with 2 approvals and a merge commit.
  Production deploys from `release`. Each sprint is tagged on `main`.
- Alternatives considered: Not recorded.
- Why: Not recorded in the PR. The team's position on October 2: demo each release to Frank until
  he trusts the process, two reviewers on every change, and a code freeze two days before each
  sprint deadline.
- Consequences: The hosting production branch setting is not in the repository, so its owner must
  check it.
- Evidence: [PR #125](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/125),
  [October 2 minutes](meeting-minutes.md#october-2-2026-meeting-7-client-meeting-with-frank),
  [Contributing: Branch model](contributing.md#branch-model).

### ADR-036: SAPAA Dev release pipeline with manual promotion

- Status: Accepted
- Date: October 31, 2026
- Decided by: The owner approved the design. Client (Frank) promotes each release. Saumya Patel
  built it (PRs #345 to #347).
- Context: Frank wants one production link only. The production app is SAPAA Dev on Vercel, which
  builds from a separate SAPAA-Dev repository.
- Decision: Course `prod` -> successful CI -> the same commit copied to SAPAA-Dev `main` -> staged
  Vercel build -> Frank selects "Promote to Production". The sync uses a restricted GitHub App, not
  a personal token, and never rewrites history.
- Alternatives considered: The earlier `release` branch route (ADR-035).
- Why: Frank: one production link, with as many instances as needed behind it. The manual
  promotion keeps Frank in control of what goes live.
- Consequences: Merging a PR into `main` is not proof of a new release. Do not deploy from
  `feat/ui-prototypes`.
- Evidence: [PR #345](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/345),
  [PR #346](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/346),
  [PR #347](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/347),
  [Contributing: SAPAA Dev release flow](contributing.md#sapaa-dev-release-flow),
  [SAPAA Dev production deployment](sapaa-dev-production-deployment.md#6-set-up-and-use-the-release-pipeline),
  [October 30 minutes](meeting-minutes.md#october-30-2026-meeting-12-client-meeting-with-frank).

### ADR-037: CI on GitHub-hosted runners

- Status: Superseded by ADR-038
- Date: September 23, 2026
- Decided by: Saumya Patel (PR #26)
- Context: CI had not run all term. The workflows used a self-hosted runner of the previous team,
  and the repository had no runners, so every run stayed queued.
- Decision: Move CI to GitHub's runners, with the jobs `webapp-tests`, `docs-build` and
  `hook-tests`. Remove the old `deploy` job.
- Alternatives considered: Not recorded.
- Why: The old runner did not exist.
- Consequences: The TA later said that the team used too much GitHub Actions time.
- Evidence: [PR #26](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/26).

### ADR-038: CI on the self-hosted runner on Cybera

- Status: Accepted
- Date: October 26, 2026 (PR #316). October 31, 2026 (release jobs, PR #347).
- Decided by: Chris Lamers (PR #316). The owner selected the runner for the release jobs.
- Context: The TA said that the team used too much GitHub Actions time. On October 31 a hosted run
  was blocked by the course account's spending limit.
- Decision: Every workflow job runs on the self-hosted runner named **CI** on the team's Cybera
  instance (`runs-on: self-hosted`). The E2E job does not run on PRs into `sprint-*`.
- Alternatives considered: GitHub-hosted runners (ADR-037).
- Why: The TA feedback and the billing block.
- Consequences: One runner gives a shared queue. The runner must allow `sudo` for package setup.
  Three GitHub-managed workflows still ran on hosted machines. Push a set of commits together.
- Evidence: [PR #316](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/316),
  [PR #347](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/347),
  [Project Management: Sprint 2 TA feedback](project-management.md#sprint-2-ta-feedback-and-revisions),
  [Sprint 4 Review](sprint-4-review.md).

### ADR-039: Test strategy: Jest, local database tests and Cypress in CI

- Status: Accepted
- Date: September 26, 2026 (Cypress rule). October 13, 2026 (E2E job and coverage gate).
- Decided by: Chris Lamers (the "never run Cypress" rule in `AGENTS.md`). Saumya Patel (E2E job,
  coverage gate, test labels). Jest came from the Fall 2025 team. Cypress tests were started by
  the Winter 2026 team.
- Context: There is one production database. Some Cypress specs write to it.
- Decision: Unit and component tests use Jest with Supabase and S3 mocked. Database tests run
  against a local Supabase and skip when it is not there. Cypress runs only in the CI E2E job
  against a local Supabase. People and agents do not run Cypress by hand. CI enforces coverage
  thresholds, type check, lint with zero warnings and the build. Each test name carries the story
  and the acceptance test, for example `(2.0.9 AT2)`.
- Alternatives considered: Not recorded.
- Why: Cypress and native builds "write to production or need a human" (`AGENTS.md`).
- Consequences: Many UI stories have React Testing Library tests and a Cypress spec that is "written
  but not run". Browser checks on a deployed app stay a human task.
- Evidence: [PR #257](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/257),
  [PR #260](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/260),
  [PR #262](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/262),
  [PR #243](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/243),
  [Contributing: CI](contributing.md#ci), [Test Plan](test-plan.md).

### ADR-040: A local development stack

- Status: Accepted
- Date: September 26, 2026 (local Supabase). October 7, 2026 (local S3).
- Decided by: Chris Lamers
- Context: There was no staging environment. The previous team left it for this team.
- Decision: `npm run dev` starts a local Supabase with seed data, so a remote server is not needed.
  A local S3 bucket is used to test images.
- Alternatives considered: Not recorded. On October 2, Frank described other names for
  environments (sandbox, bronze, silver, gold).
- Why: "So a remote server isn't necessary" (PR #30). The local stack lets the team work offline
  (October 9).
- Consequences: The seed must never reach production. PR #321 made the seed stop when it finds
  real data.
- Evidence: [PR #30](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/30),
  [PR #148](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/148),
  [October 9 minutes](meeting-minutes.md#october-9-2026-meeting-9-client-meeting-with-frank),
  [Contributing: Local and CLI-managed databases](contributing.md#local-and-cli-managed-databases).

### ADR-041: Diagrams generated from the code

- Status: Accepted
- Date: October 7, 2026 (generator). October 26, 2026 (SVG check).
- Decided by: The TA (Alex) advised it. Saumya Patel built it.
- Context: The Winter 2026 architecture diagram was wrong. It showed parts that the code does not
  use.
- Decision: `npm run diagrams` builds the ER diagram from the migrations and the UML class
  diagrams from the TypeScript. It changes only the text between the `%% BEGIN GENERATED` and
  `%% END GENERATED` markers. A workflow updates the diagrams on each PR. A check fails a PR when
  an SVG does not match its Mermaid source.
- Alternatives considered: Not recorded.
- Why: The TA advised "Set up automated UML generation from the code base" (September 30).
- Consequences: The workflow needs a GitHub App to push to PR branches.
- Evidence: [PR #157](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/157),
  [PR #305](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/305),
  [September 30 minutes](meeting-minutes.md#september-30-2026-meeting-6-401-lab-meeting-with-ta),
  [Contributing: Diagrams](contributing.md#diagrams).

### ADR-042: MkDocs Material for the documentation

- Status: Accepted
- Date: Before January 22, 2026 (inherited)
- Decided by: Fall 2025 team (inherited)
- Context: The project needs a documentation site for the team, the client and the next team.
- Decision: The documents are Markdown files in `docs/`. MkDocs with the Material theme builds
  them. A workflow publishes the site to GitHub Pages from `main`.
- Alternatives considered: Not recorded.
- Why: Not recorded.
- Consequences: CI runs the docs build. A page must be in the `nav` of `mkdocs.yml` to appear in
  the menu.
- Evidence: commit `ffc211d8`, `mkdocs.yml`,
  [Software Design: Architecture diagram](software-design.md#architecture-diagram).

### ADR-043: ASD-STE100 for all writing

- Status: Accepted
- Date: September 26, 2026 (PR #28 merged)
- Decided by: Chris Lamers (draft `AGENTS.md`, PR #28)
- Context: Seven members and AI agents write the documents, PRs and commit messages. The readers
  include the client and a future team.
- Decision: All writing uses ASD-STE100 Simplified Technical English.
- Alternatives considered: Not recorded.
- Why: Not recorded.
- Consequences: Documents use short sentences, active voice and one meaning for each word. Code,
  comments, commits, PRs and docs contain no humor.
- Evidence: [PR #28](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/28), `AGENTS.md`.

### ADR-044: Rules for AI coding agents

- Status: Accepted
- Date: September 19, 2026 (review rule). September 26, 2026 (`AGENTS.md`).
- Decided by: Fall 2026 team (September 19). Chris Lamers (`AGENTS.md`). Saumya Patel added
  rules (PRs #47 and #50).
- Context: Members use AI coding agents. An agent can make wrong or risky changes.
- Decision: `AGENTS.md` gives the rules for agents: the language, the commands to run, the
  definition of done, and the review rules. An agent must not make a product, architecture,
  security or data decision. A guard hook (`.agents/hooks/guard.mjs`) blocks risky tool calls, for
  example bulk `git add`, `--no-verify`, Cypress runs and access to `.env` files. A person reviews
  all code written with LLM help.
- Alternatives considered: Not recorded.
- Why: "Code written with LLM assistance must be reviewed manually" (September 19). The other
  reasons are not recorded.
- Consequences: An AI-written review does not count as a review (ADR-034).
- Evidence: [PR #28](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/28),
  [PR #47](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/47),
  [PR #50](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/50),
  [September 19 minutes](meeting-minutes.md#september-19-2026-meeting-2-sprint-1-working-session).

### ADR-045: Split the query file by domain

- Status: Accepted
- Date: November 17, 2026
- Decided by: Alissa Pepino (issue #379, from TA feedback)
- Context: `webapp/utils/supabase/queries.ts` was very large. Many people edited it in the same
  sprint.
- Decision: The queries are in one module for each domain: `sites.ts`, `reports.ts`, `media.ts`,
  `forms.ts`, `tracks.ts`, `users.ts` and `statistics.ts`. `queries.ts` only re-exports them for
  one sprint.
- Alternatives considered: Not recorded.
- Why: "So related queries are easier to find and maintain" (PR #507).
- Consequences: New query code goes in the domain module. A later PR removes the re-exports after
  all open branches move.
- Evidence: [PR #507](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/507),
  [Software Design: Query modules](software-design.md#query-modules-379),
  [Project Management: Query module split](project-management.md#query-module-split-379).

### ADR-046: An email provider for Auth email

- Status: Proposed
- Date: October 23, 2026
- Decided by: Not decided
- Context: Supabase Auth sends the six-digit password reset code (US 5.0.2). The team tested it
  locally with Mailpit.
- Decision: Not made. On October 30, no external email provider was set up.
- Alternatives considered: Resend (about 100 emails a day) and Brevo (about 300 a day, one domain
  account). The team leaned toward Resend.
- Why: Not recorded.
- Consequences: Frank requires that the final report records the provider, the plan tier, where the
  credentials are and who holds the password. The code is built so that a provider can be changed
  with a small code change.
- Evidence: [October 23 minutes](meeting-minutes.md#october-23-2026-meeting-11-client-meeting-with-frank),
  [October 30 minutes](meeting-minutes.md#october-30-2026-meeting-12-client-meeting-with-frank).
