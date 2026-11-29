# Sprint 5 QA Test Plan

**Version:** 1.3
**Date:** 24 November 2026
**Branch under test:** `sprint-5`
**Owner:** QA team
**Status:** Ready for automated and manual execution
**Change:** 24 November 2026: add the automated commands, the test file paths and the agent
instructions in Section 6. Correct the deployment section reference in S5-PM-53 and S5-X-04.
State the date and the scope of the PR list, and name the Section 6.2 table in the references.

## 1. Purpose

This plan gives the manual test cases for Sprint 5. It covers each pull request that targets the
`sprint-5` branch.

A human tester runs each browser case. An agent can run the automated commands in Section 6.1 and
6.2 and record the result. This document gives the steps and the expected result. This document
does not contain test results. Put the results in the result table of each section, or in the test
record of the team.

## 2. Scope

The plan covers the 16 feature pull requests that were open against `sprint-5` on 24 November
2026 at 15:00 UTC. Each pull request is a separate section. The later PRs (#568, #570, #571,
#597, #606 to #612) are fixes and documentation. Add them to Section 7 if the team wants them in
the QA run.

| Section | PR | Branch | Feature | Story or issue |
| --- | --- | --- | --- | --- |
| 7.1 | #520 | `fix/person-management-follow-ups` | Person management fixes and login approval in People | F010b, F010c, F010e, F010g, T01, #528 |
| 7.2 | #533 | `fix/complete-site-delete-impact` | Complete site delete impact and photo cleanup | US 2.0.4 |
| 7.3 | #534 | `feat/gpx-track-visits` | GPX track visits and latest five tracks | #334, US 2.0.9 |
| 7.4 | #535 | `feat/issue-365-asset-edit` | Site asset editing and work order status labels | US 8.0.6, US 11.0.4, #365 |
| 7.5 | #536 | `fix/dashboard-counts-and-export` | Dashboard report totals and export move | F004b #524, F024 #531 |
| 7.6 | #537 | `feat/f014a-report-owner-picker` | Person name and member number in the report owner picker | F014a #530 |
| 7.7 | #538 | `fix/f004a-pdf-export-selected-reports` | Selected inactive reports in PDF exports | F004a #525 |
| 7.8 | #539 | `feat/f010h-admin-account-member-number` | Member numbers in Admin Accounts | F010h #529 |
| 7.9 | #540 | `docs/add-site-organization` | Organization site documentation | F023a #523, US 8.0.2 |
| 7.10 | #541 | `feat/521-organization-management` | Organization management | F023 #521 |
| 7.11 | #542 | `fix/retain-work-order-conditions` | Preserve work order conditions | US 10.0.4, US 10.0.5, US 8.0.3 |
| 7.12 | #543 | `fix/526-terms-acceptance-status` | Membership terms acceptance status | #526 |
| 7.13 | #550 | `fix/site-priority-form` | Site priority score form | US 2.0.12, US 2.0.13 |
| 7.14 | #556 | `feat/add-reason-for-archive` | Reason for archiving a report | F019a #505, US 7.0.8 |
| 7.15 | #557 | `fix/save-biography-edits-without-leaving-field` | Profile details save guard | US 1.0.7 AT14, US 9.0.1 AT2 |
| 7.16 | #544 | `docs/november-20-sapaa-meeting` | Week 12 client slides | Documentation only |

On 24 November 2026, the `sprint-5` branch has the `main` code and one meeting transcript. The
feature pull requests are open.

Use one of these test targets:

1. **Target A (recommended):** merge all the listed pull requests into a local copy of
   `sprint-5`, then test the merged application.
2. **Target B:** test each pull request head. Use the branch name in the table.

Record the target and the commit SHA for each test run. A test result is not valid when the
tester does not know the target.

Section 6.1 gives the exact test commands. Section 6.2 gives the test file paths for each section.
Section 6.3 gives the instructions and the report format for an agent.

Use synthetic records only. Do not use production data, production storage, or a production
database.

## 3. Test environment

| Item | Requirement |
| --- | --- |
| Application | Next.js web app in `webapp/` |
| Node.js | Version 22 |
| Database | Local Supabase or an isolated copy of the PoC database |
| Storage | Local storage or an isolated S3 bucket |
| Browser | Current Chrome and Firefox |
| Desktop size | 1280 × 720 |
| Phone size | 375 × 667 |
| Narrow size | 320 × 720 (Section 7.8 only) |
| Tools | Keyboard only; screen reader (NVDA or VoiceOver) for the accessibility cases |
| Test mailbox | A local or synthetic mailbox. Do not use a real user inbox. |

### 3.1 Database migrations

Apply these files to the test database before the test run. Apply them in this order.

| Order | Migration file | PR | Effect |
| --- | --- | --- | --- |
| 1 | `20261120173041_remove_unlinked_organization.sql` | #541 | Adds the Super-User removal function |
| 2 | `20261120180000_complete_site_delete_impact.sql` | #533 | Adds the photo cleanup queue and the delete-impact functions |
| 3 | `20261120183510_rename_organization.sql` | #541 | Adds the Super-User rename function |
| 4 | `20261120190000_link_gpx_tracks_to_visits.sql` | #534 | Adds the GPX visit link and removes the old insert policy |
| 5 | `20261120200000_update_site_asset.sql` | #535 | Adds the asset update function |
| 6 | `20261123000000_add_report_archive_notes.sql` | #556 | Adds the archive note table and function |

Rules for the migrations:

- Apply the files to a fresh copy of the database first.
- Apply each file one time. Record the result of each file.
- The site delete migration needs the work order, work party, sign-up and completion-photo
  tables. Apply those migrations first.
- Do not deploy the new application code before the migrations that it needs.
- A failed migration is a blocker. Stop the test run.

### 3.2 Test data reset

Reset the database and the storage bucket before Sections 7.2, 7.3, 7.4, 7.10, 7.11, 7.12, 7.14
and 7.15. These sections change or delete records.

Delete the test objects after each section. Do not let one section change the data of the next
section.

## 4. Test accounts

Create these synthetic accounts. Do not use the account of a real person.

| Code | Account | Role and state | Use |
| --- | --- | --- | --- |
| `SUPER` | Approved admin login with the Super-User flag | Approved admin, Super-User | Organization rename and removal; merge preview; archive |
| `ADMIN` | Approved admin login without the flag | Approved admin | General admin cases; PDF export; delete site; archive |
| `ADMIN2` | Approved admin login in a second organization | Approved admin | Organization isolation |
| `STEWARD` | Approved non-admin login | Approved steward | Refusal cases; own report cases |
| `MEMBER` | Approved login with a linked person | Member | Membership terms; own details |
| `PENDING` | Access request waiting for a decision | Pending login | T01 approval; refusal cases |
| `REJECTED` | Access request with a rejected state | Rejected login | Refusal cases |
| `UNAPPROVED` | Login with admin role but not approved | Unapproved admin | Refusal cases |
| `NOLINK` | Approved steward login with no linked person | Steward, no person | Report owner picker; member number empty state |
| `NONUM` | Approved admin login with a linked person that has no member number | Admin | Member number empty state |
| `NOBODY` | Signed-out browser session | Anonymous | Access refusal cases |

If the test database has a different role model, map each code to the equivalent account. Record
the mapping.

## 5. Test data

Create these records before the test run. Keep a list of each ID, member number, email and storage
path.

| Code | Record | Important properties |
| --- | --- | --- |
| `SITE-ACTIVE` | Active site | `is_active = true`; has a boundary; has reports, assets and conditions |
| `SITE-INACTIVE` | Inactive site | `is_active = false`; has at least one active report |
| `SITE-ARCHIVED` | Archived site | Archived; has at least one active report |
| `SITE-NULL` | Site with no active flag | `is_active = null` |
| `SITE-ORG1` | Organization site | Linked to `ORG-LINKED` in organization 1 |
| `SITE-ORG2` | Organization site | Linked to an organization in organization 2 |
| `SITE-DELETE` | Disposable site | Has work orders, work parties, roles, certificate requirements, sign-ups, conditions, completion photos, GPX tracks and reports |
| `SITE-NOBOUND` | Active site without a boundary | No boundary file |
| `R-ACTIVE` | Active report | `is_active = true`; not archived; inspection number present |
| `R-DISABLED` | Disabled report | `is_active = false`; inspection number present |
| `R-UNPUB` | Unpublished report | `is_active = false`; no inspection number |
| `R-ARCHIVED` | Archived report | `archived_at` is set |
| `R-INACTIVE-SITE` | Active report on `SITE-INACTIVE` | `siteInactive = true` |
| `R-NOSITE` | Active report with no site link | No current site |
| `R-PAST` | Report with a past visit date | Date before today |
| `ORG-LINKED` | Organization with links | Has a site, an admin, a certification type and a work party |
| `ORG-EMPTY` | Organization without links | No links |
| `ORG-DUP` | Second organization with the same name as `ORG-EMPTY` | Duplicate name case |
| `WO-COND` | Work order with two saved conditions | Conditions are available |
| `WO-CLOSED` | Closed work order | Has a completion photo |
| `WO-COMBINED` | Combined work order | Two conditions from one site |
| `ASSET-PARENT` | Parent asset | On `SITE-ACTIVE` |
| `ASSET-CHILD` | Child asset | Parent is `ASSET-PARENT` |
| `PHOTO-SHARED` | Photo used by two sites | Must stay after one site is deleted |
| `PHOTO-UNSHARED` | Photo used by `SITE-DELETE` only | Must be queued for cleanup |
| `GPX-NEW` | Valid GPX file | One track; small |
| `GPX-OLD` | GPX file with no visit | `form_response_id = null` |
| `GPX-ZERO` | GPX file with no track points | Empty file case |
| `GPX-LARGE` | Large GPX file | 51 MB (over the 50 MB limit) |
| `GPX-NEAR` | Near-limit GPX file | 49 MB |
| `KML-VALID` | Valid KML boundary | Polygon |
| `GEOJSON-VALID` | Valid GeoJSON boundary | Polygon |
| `KML-BAD` | Invalid boundary file | Not a polygon |
| `TERMS-CURRENT` | Terms accepted for the current Edmonton year | Acceptance row exists |
| `TERMS-OLD` | Cached acceptance from the previous Edmonton year | Previous year only |

## 6. How to record results

Use this table for each section.

| ID | Result | Actual result | Evidence | Defect | Tester | Date |
| --- | --- | --- | --- | --- | --- | --- |

Result values:

| Value | Meaning |
| --- | --- |
| Pass | The actual result agrees with the expected result |
| Fail | The actual result disagrees with the expected result. Make a defect. |
| Blocked | The tester cannot run the case. Record the cause. |
| N/A | The case does not apply to this target. Record the cause. |

Priority values:

| Value | Meaning |
| --- | --- |
| P0 | Blocker. The release must not go out with this defect. |
| P1 | Major. The feature does not work, or a permission is wrong. |
| P2 | Minor. The feature works, but a label, a layout or a secondary state is wrong. |

Record these items in each defect:

- The case ID.
- The target SHA and the environment.
- The steps that the tester used.
- The expected result and the actual result.
- A screenshot or a log. Remove secrets and personal data.
- The severity and the priority.

### 6.1 Automated test commands

A human runs the browser cases. An agent can run the automated commands in this section. The
automated result is evidence for the unit, route and database behavior only. It does not replace a
browser case.

Use Node.js 22. Run each command from the stated directory. Do not change the code to make a test
pass.

| Check | Command | Directory |
| --- | --- | --- |
| One Jest file | `npm test -- <file> --maxWorkers=50%` | `webapp/` |
| Several Jest files | `npm test -- <file> <file> --maxWorkers=50%` | `webapp/` |
| Full Jest suite | `npm test -- --maxWorkers=50%` | `webapp/` |
| CI Jest run | `npm run test:ci` | `webapp/` |
| Type check | `npx tsc --noEmit` | `webapp/` |
| Lint | `npx eslint <changed files> --max-warnings 0` | `webapp/` |
| Documentation build | `mkdocs build --clean` | repository root |
| Hook tests | `node --test .agents/hooks/guard.test.mjs` | repository root |

`npm run test:ci` writes coverage and is the slowest command. Use it only when the task asks for
coverage. For a normal result, use `npm test`.

The `<file>` value is a path from `webapp/`. Example:

```bash
cd webapp
npm test -- __tests__/app/v2/PeopleView.test.tsx --maxWorkers=50%
```

Rules for an agent:

- Add `--maxWorkers=50%` to every Jest command. The full suite uses much memory.
- Do not run `npx cypress run`, a native mobile build, or `googleSheets/code.gs`. AGENTS.md
  prohibits these commands. Record the browser case as Blocked and give the spec path.
- Do not use production data, production storage, or a production database.
- A database suite that skips is not a Pass. It is Blocked. Record the missing variable.
- Do not change the source code, a test, a fixture or a migration to get a green result.

#### 6.1.1 Database suite

The database files in Section 6.2 need a local Supabase. Use this sequence:

```bash
cd webapp
npx supabase start -x studio,postgres-meta,edge-runtime,logflare,vector,mailpit,realtime,supavisor
npx supabase status
export SUPABASE_LOCAL_URL='http://127.0.0.1:54321'
export SUPABASE_LOCAL_DB_URL='<Database URL from supabase status>'
npx jest __tests__/db/<file>.test.ts --runInBand
```

The default database URL is `postgresql://postgres:postgres@127.0.0.1:54322/postgres`. Use the
value from `supabase status` when it is different. Some suites need `psql` on the PATH. The GPX
seed needs the local Storage service.

When Docker, the Supabase CLI, the database or `psql` is absent, record the case as Blocked with
the missing item. Do not install a tool without the team's decision. `webapp/README.md` gives the
full local procedure.

#### 6.1.2 Seeded local accounts and data

The local seed is `webapp/scripts/e2e_seed.js`. It prints the account passwords. Do not put a
password in this plan, a commit or a defect.

| Plan code | Seed account | Email |
| --- | --- | --- |
| `ADMIN` | `ADMIN` | `e2e-admin@example.com` |
| `STEWARD` | `STEWARD` | `e2e-steward@example.com` |
| `MEMBER` | `PROFILE_USER_A` (use only if the seed links a person) | `e2e-profile-a@example.com` |
| `UNAPPROVED` | `UNAPPROVED` | `e2e-unapproved@example.com` |
| `REJECTED` | `REJECTED` | `e2e-rejected@example.com` |
| `PENDING` | `STATUS_PENDING` | `e2e-status-pending@example.com` |
| `SUPER`, `ADMIN2`, `NOLINK`, `NONUM`, `NOBODY` | not seeded | create the account with the role and state in Section 4 |

The Cypress account file is `webapp/cypress.env.example.json`. Copy it to `webapp/cypress.env.json`
(gitignored) for a browser run. An agent must not run Cypress.

The seed does not create the records in Section 5 with the same codes. For a manual run, create the
records and write the real slug, ID and member number next to each code in the working copy of this
plan. An automated test uses its own fixtures in the test file and needs no seed record.

### 6.2 Automated test files for each section

The files in this table are the test files that the pull request changes. They cover the section.
They do not map one-to-one to the case IDs. When a test fails, report the test name and the case
IDs that the test supports.

To run one row:

```bash
cd webapp
npm test -- <the files in the row> --maxWorkers=50%
```

| Section | Test files (paths from `webapp/`) | Database file (local Supabase) | Browser spec (do not run) |
| --- | --- | --- | --- |
| 7.1 PR #520 | `__tests__/app/v2/PeopleView.test.tsx`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx`, `__tests__/app/v2/PeopleProfile.test.tsx`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/app/v2/myMembership.test.tsx`, `__tests__/app/v2/personEntryPoints.test.tsx`, `__tests__/app/v2/personFrankAnswers.test.tsx`, `__tests__/lib/personFrankAnswers.test.ts`, `__tests__/lib/personProfileActions.test.ts`, `__tests__/lib/admin-actions.test.ts`, `__tests__/lib/reportList.test.ts` | none | none |
| 7.2 PR #533 | `__tests__/app/api/v1/sitePhotoWrites.test.ts`, `__tests__/app/v2/adminSitesBar.test.tsx`, `__tests__/components/SitePhotoCleanupButton.test.tsx`, `__tests__/components/queries.archive-site.test.ts`, `__tests__/components/queries.modules.test.ts`, `__tests__/lib/sitePhotoCleanup.test.ts`, `__tests__/pages/AdminSites.archive.test.tsx`, `__tests__/pages/AdminSites.archived.test.tsx` | `__tests__/db/site-delete-cleanup.test.ts` | none |
| 7.3 PR #534 | `__tests__/app/api/v1/tracks.test.ts`, `__tests__/app/v2/GpxTracks.test.tsx`, `__tests__/components/GpxTrackUpload.test.tsx`, `__tests__/components/queries.gpxTracks.test.ts`, `__tests__/components/queries.modules.test.ts`, `__tests__/lib/gpx-track-actions.test.ts` | none | none |
| 7.4 PR #535 | `__tests__/app/api/v1/assets.test.ts`, `__tests__/app/api/v1/assetsRoute.test.ts`, `__tests__/app/api/v1/orgConditions.test.ts`, `__tests__/app/api/v1/workOrderAssignments.test.ts`, `__tests__/app/v2/SiteAssets.test.tsx`, `__tests__/app/v2/WorkOrdersPage.test.tsx` | `__tests__/db/site-assets.test.ts` | `cypress/e2e/org_assets.cy.ts` |
| 7.5 PR #536 | `__tests__/app/v2/exportInSystemSettings.test.tsx`, `__tests__/app/v2/reportsInactiveSites.test.tsx`, `__tests__/components/queries.sir-summary.test.ts`, `__tests__/lib/reportCountsAgree.test.tsx`, `__tests__/lib/reportList.test.ts`, `__tests__/pages/AdminDashboard.test.tsx` | none | none |
| 7.6 PR #537 | `__tests__/app/v2/adminGoLive.test.tsx`, `__tests__/lib/admin-actions.test.ts` | none | none |
| 7.7 PR #538 | `__tests__/app/api/pdf.test.ts`, `__tests__/components/PdfExportModal.test.tsx`, `__tests__/components/queries.exportPaging.test.ts`, `__tests__/lib/pdfDataFetcher.test.ts` | none | none |
| 7.8 PR #539 | `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/lib/admin-actions.test.ts`, `__tests__/cypress/ciSpecUrls.test.ts` | none | `cypress/e2e/admin_account_member_number.cy.ts` |
| 7.9 PR #540 | none | none | none |
| 7.10 PR #541 | `__tests__/app/api/v1/orgSites.test.ts`, `__tests__/app/api/v1/organizations.test.ts`, `__tests__/app/v2/OrgSitesPage.test.tsx`, `__tests__/app/v2/OrganizationsPage.test.tsx`, `__tests__/cypress/ciSpecUrls.test.ts` | `__tests__/db/organization-management.test.ts` | `cypress/e2e/organizations.cy.ts` |
| 7.11 PR #542 | `__tests__/app/v2/WorkOrdersPage.test.tsx`, `__tests__/app/v2/siteEditing.test.tsx`, `__tests__/cypress/ciSpecUrls.test.ts` | none | `cypress/e2e/work_order_combine_conditions.cy.ts`, `cypress/e2e/map_filter.cy.ts`, `cypress/e2e/org_boundary_upload.cy.ts`, `cypress/e2e/v2_site_picker_scroll.cy.ts` |
| 7.12 PR #543 | `__tests__/app/v2/myMembership.test.tsx` | none | none |
| 7.13 PR #550 | `__tests__/components/SitePriority.test.tsx` | none | none |
| 7.14 PR #556 | `__tests__/app/v2/adminArchivedReports.test.tsx`, `__tests__/app/v2/adminSiteReportTools.test.tsx`, `__tests__/components/queries.archive-report.test.ts`, `__tests__/pages/AdminReports.archived.test.tsx`, `__tests__/pages/AdminSiteDetails.test.tsx`, `__tests__/pages/ArchiveReportModal.test.tsx` | none | none |
| 7.15 PR #557 | `__tests__/app/v2/myMembership.test.tsx`, `__tests__/app/v2/siteEditing.test.tsx`, `__tests__/app/v2/useApi.test.tsx` | none | none |
| 7.16 PR #544 | none | none | none |

The Cypress column names the spec that covers the section. An agent must not run it. Record the
browser case as Blocked and give the spec path to the QA owner.

### 6.3 Instructions for an agent

Use this order. Do not ask a question that this plan answers.

1. Read the section, the preconditions and the row in Section 6.2.
2. Run the Jest command for the row, or mark Jest as **N/A** when the Jest column is `none` (rows 7.9 and 7.16) and record `mkdocs build --clean` plus the manual doc checks instead. Record the command, the directory, the exit code and the
   pass, fail and skip counts.
3. If a test fails, report the first failing test name and its file path. Do not change the code.
4. A case is Blocked when it needs one of these items and the item is absent:
   - a browser, or a Cypress run;
   - a real mailbox;
   - a migration applied to a database;
   - a second account, a second organization or a specific role;
   - the local Supabase, Docker or `psql`.
   Name the missing item and the owner from Section 8.2. Do not guess or invent data.
5. A mocked Jest test is not evidence for a browser case. Record the browser case as Blocked.
6. Report each section in this form:

```text
Section:
Case IDs:
Command:
Directory:
Exit code:
Result: Pass / Fail / Blocked
Evidence: test names, counts, log path
Blocker: missing item and owner (Blocked only)
```

## 7. Test cases

Each section gives the preconditions, the routes, the roles and the cases.

Run the P0 cases first. Run the negative and permission cases in each section. Do not mark a
section as passed when a negative case is not run.

### 7.1 Person management follow-ups and login approval — PR #520

**Branch:** `fix/person-management-follow-ups`
**Routes:** `/v2/admin/people`, `/v2/admin/people?person=<id>`, `/v2/admin/accounts`, `/v2/admin/accounts?show=pending`, `/v2/me?edit=1`, `/v2/reports`, `/admin/account-management`
**Roles:** approved Admin; approved Steward and signed-out user for refusal cases
**Automated evidence:** Section 6.2, row 7.1. Jest covers the People, Accounts, membership and
report-list behavior. The real-mailbox cases (S5-PM-19 to S5-PM-26) and the token smoke test
(S5-PM-54) are Blocked for an agent.

**Preconditions:**

- Apply no migration for this section.
- Create two possible-duplicate people. Example: `Bob Lee (SAPAA-000002)` and `Bob Lee (SAPAA-000003)`.
- Create one person with no login and one report credit to that person.
- Create a merge pair with at least two reports. One report has an inspection number. One report has no inspection number.
- Create a pending login, a rejected login and an approved login.
- Create a person whose first and last names are set, and a membership of type `individual`.

#### Possible duplicates search (#500)

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PM-01 | P0 | Functional | As `ADMIN`, open **Manage > People**. Find **Possible duplicates**. Type the display name of one person in the pair. | The pair stays in the list. Other pairs that do not match are removed. The label reads **Bob Lee (SAPAA-000002) and Bob Lee (SAPAA-000003)**. |
| S5-PM-02 | P1 | Functional | Type the member number `SAPAA-000002`. | The pair stays. The match is case-insensitive and uses a substring. |
| S5-PM-03 | P1 | Functional | Type the contact email of one person. | The pair stays. |
| S5-PM-04 | P1 | Functional | Type the login email of one person. | The pair stays. |
| S5-PM-05 | P1 | Negative | Type `zzz-no-match`. | The message **No possible duplicates match this search.** shows. |
| S5-PM-06 | P1 | Functional | Press Enter in the search field. Then clear the field. | Enter does not submit or clear the list. Clearing the field restores all pairs. |
| S5-PM-07 | P1 | Negative | Block the duplicates request in DevTools. Reload People. | **Possible duplicates didn’t load** shows with a retry control. |
| S5-PM-08 | P0 | Permission | Log in as `STEWARD`. Open `/v2/admin/people`. | **Only admins manage people** shows. The body says **Ask a SAPAA admin if you need to change someone’s access.** No people or duplicate data loads. |

#### Edit my details (#501)

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PM-09 | P0 | Functional | Log in as `MEMBER`. Open `/v2/me`. Click **Edit my details**. | **First name** and **Last name** are present and editable. **Other names** is absent. The help text says that approved members see the contact details in the roster. |
| S5-PM-10 | P0 | Functional | Change the first and last names. Click **Save changes**. Reload the page. | **Your details were saved.** shows. The new names persist. Only the linked person of `MEMBER` changes. |
| S5-PM-11 | P1 | Negative | Enter 101 characters in **First name**. Save. Repeat for **Last name**. | The messages **First name can be up to 100 characters.** and **Last name can be up to 100 characters.** show. The sheet stays open. |
| S5-PM-12 | P1 | Negative | On the `individual` membership, clear **First name**. Save. Repeat for **Last name**. | **First name is required.** or **Last name is required.** shows. The sheet stays open. The saved value does not change. |
| S5-PM-13 | P1 | Data | Put spaces around a name. Save. | The name is trimmed. A name of only spaces becomes null, unless the required-name rule refuses it. |
| S5-PM-14 | P1 | Data | Use the network panel to repeat the save request with a different `id` or `personId` in the body. | The server ignores the planted ID. Only the linked person of the caller changes. |
| S5-PM-15 | P1 | Permission | Use the network panel to add `otherNames` to a member save request. | **Only an admin can change other names.** shows. No value is written. |
| S5-PM-16 | P1 | Permission | Use `UNAPPROVED`. Open `/v2/me` and try to save details. | **Sign in with an approved account to use this.** shows. No value is written. |
| S5-PM-17 | P1 | Negative | Set DevTools to Offline. Save a name change. | The sheet stays open with the entered values and shows the error. Restore the network and save again. The save succeeds. |
| S5-PM-18 | P2 | Regression | Upload a JPEG, PNG and WebP photo. Try a GIF and a file larger than 5 MB. | Valid photos save. The messages **Choose a JPEG, PNG or WebP photo.** and **The photo must be 5 MB or smaller.** show for the bad files. |

#### Admin-created account verification email (#502)

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PM-19 | P0 | Functional | As `ADMIN`, open **Manage > Accounts**. Click **Add person**. Enter a new email, the **Admin** role, the **Approved** state and a valid password. Submit. | The sheet shows **Add a person**. The toast reads **`<email>` added and approved. A verification email is on its way to them.** The test mailbox receives a verification email. The link verifies the account. |
| S5-PM-20 | P1 | Functional | Add a person with **Approved** off. | The toast reads **`<email>` added. A verification email is on its way to them.** The word **approved** is absent. |
| S5-PM-21 | P1 | Negative | Make the mail service refuse the request. Add a person. | The account is created. The error toast reads **`<email>` was added, but the verification email was not sent: `<message>`**. The text **on its way** is absent. |
| S5-PM-22 | P1 | Negative | Make account creation fail. Add a person. | The creation error shows. The app does not request an email. No account exists. |
| S5-PM-23 | P1 | Negative | Submit the Add person form with an empty email, a 5-character password, and two different passwords. | **Enter an email address.**, **Use at least 6 characters.** and **The passwords don’t match.** show. No account is created. |
| S5-PM-24 | P1 | Functional | Approve a waiting account. Read the toast. | The toast reads **`<email>` approved. If they have not verified their email yet, they need the link from their inbox first.** |
| S5-PM-25 | P1 | Negative | Make an approve or reject decision fail. | **The decision was not saved. Reload and try again.** shows. The account keeps its old state. |
| S5-PM-26 | P2 | Regression | On `/admin/account-management`, add an account while the mail service refuses the request. | The account is created. The browser alert reads **The account was added, but the verification email was not sent: `<message>`**. The new account is unapproved by default. |
| S5-PM-27 | P1 | Negative | As `ADMIN`, open your own account sheet. Try **Delete account**. | **You can’t delete your own account** shows. The control is disabled. |

#### Open person profile from Accounts (#528)

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PM-28 | P0 | Functional | Open an account with a linked person. Click **Open person profile**. Edit the profile. Click **Save changes**. | `/v2/admin/people?person=<id>` opens the editable person sheet. **Profile saved.** shows. The change persists. |
| S5-PM-29 | P1 | Functional | Read the helper text. Open an account with no linked person. | The text says that the link opens the person on the People page for an edit. The no-link case shows **This account has no linked person.** |
| S5-PM-30 | P1 | Negative | Block the person-link read. Open the account sheet. | **Could not load the person link.** shows. No wrong person opens. |
| S5-PM-31 | P1 | Negative | Open `/v2/admin/people?person=0`, `?person=abc` and `?person=-1`. | No person sheet opens. |
| S5-PM-32 | P0 | Permission | As `STEWARD`, open `/v2/admin/people?person=<id>` and try a profile save. | The admin guard shows. No person is read. The server refuses the save with **Only admins can manage people.** |

#### Merge preview inspection numbers (#503)

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PM-33 | P0 | Functional | As `SUPER`, open the merge dialog for the merge pair. Read **Reports**. | The count equals the number of report rows. Each row reads **Report `<inspectionNo>`**. |
| S5-PM-34 | P1 | Functional | Include a report with no inspection number. | The row reads **Report #`<id>` (no inspection number)**. The count includes it. |
| S5-PM-35 | P1 | Functional | Use a pair with zero reports. | The count is 0. No report list shows. |
| S5-PM-36 | P0 | Permission | As `ADMIN` (not a Super-User), open the same pair. | **A Super-User can merge these** shows. The **Review** button is absent. A direct `getMergePreview` call returns null. |
| S5-PM-37 | P1 | Negative | Make the preview request fail. Open the dialog. | **These two records cannot be compared. Close this and open the people again.** or the server message shows. A request failure shows **The two records could not be compared. Try again.** |
| S5-PM-38 | P2 | A11y | Use a screen reader on the report list. | The list has the label **Reports that move**. Each row has a clear name. |

#### Reports search for a credited person (#504)

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PM-39 | P0 | Functional | As `ADMIN`, open `/v2/reports`. Search for the display name of the person with no login and a report credit. | The credited report is found. The result is not limited to reports owned by a login. |
| S5-PM-40 | P1 | Data | Search for the same person. Apply **Steward name**, status, site and date filters. | The filters still constrain the result. Hidden, inactive and archived reports do not show. |
| S5-PM-41 | P1 | Data | Select the **Mine** filter for an admin with a credited report. | Credited reports are excluded. Only reports owned by the caller’s login show. |
| S5-PM-42 | P1 | Negative | Search by initials only. | Initials are not a supported term. The expected credited report is not found. |
| S5-PM-43 | P1 | Data | Search with leading and trailing spaces. Search with a term longer than 100 characters. | The term is trimmed. The term is capped at 100 characters. The search does not fail. |

#### Logins waiting for approval in People (T01)

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PM-44 | P0 | Functional | As `ADMIN`, open **Manage > People**. Read the top section. | **Logins waiting for approval** shows. Each row shows the email, the full name and reason when present, and the **Approve** button. **Open person** shows only when a link exists. |
| S5-PM-45 | P0 | Functional | Click **Approve** for the pending login. | A spinner shows on the row. All **Approve** buttons are disabled. The toast reads **`<email>` approved. If they have not verified their email yet, they need the link from their inbox first.** The row leaves the list. The login can sign in. |
| S5-PM-46 | P1 | Functional | Click **Open person** on a waiting login with a link. | The person sheet opens. The member number shows. |
| S5-PM-47 | P1 | Negative | Make the approval fail. Click **Approve**. | The server message shows, or **`<email>` was not approved. Try again.** The row stays. The button is enabled again. |
| S5-PM-48 | P1 | Negative | Block the waiting-login request. Open People. | **Logins waiting for approval didn’t load** shows with a retry control. |
| S5-PM-49 | P1 | Data | Remove all waiting logins. Reload People. | The section is absent. The Manage **People** subtitle reads **Member numbers, merge duplicates** with no waiting count. |
| S5-PM-50 | P0 | Permission | Log in as `STEWARD`. Open People and the waiting-login URL. | No waiting logins show. No user list is read. The admin guard shows. |
| S5-PM-51 | P0 | Data | Approve a pending login. Then open the person membership and the Accounts page. | The login is approved. The membership state does not change. Login approval and membership approval stay separate. |
| S5-PM-52 | P2 | Functional | Read the T01 paragraph and the **Accounts** link. | The paragraph says that approval lets the person sign in and does not approve a membership. The link opens `/v2/admin/accounts?show=pending`. |

#### Related documentation and infrastructure checks

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PM-53 | P2 | Docs | Read `docs/contributing.md` for the `sprint-*` ruleset. Read the G02 and G05–G07 rows in `docs/poc-client-requirements.md` (lines 111–116 and 159) and the owner row in `docs/project-management.md` (line 1944). Use section 11 of `docs/sapaa-dev-production-deployment.md` after PR #520 merges. | The ruleset text is present. The data location, organization isolation and backup checks are recorded. |
| S5-PM-54 | P2 | Infra | Run the Admin API-token smoke test on the isolated database. | Record the result for #436. Do not mark it Pass from the document alone. |

### 7.2 Site delete impact and photo cleanup — PR #533

**Branch:** `fix/complete-site-delete-impact`
**Routes:** `/v2/sites` (Archived), `/admin/sites/archived`, `/admin/sites/[id]`
**Roles:** approved Admin; approved Steward and signed-out user for refusal cases
**Automated evidence:** Section 6.2, row 7.2. Jest covers the dialogs, the cleanup retry and the
photo writers. The database file needs local Supabase. The storage, lock-race and browser cases
are Blocked for an agent.

**Preconditions:**

- Apply migration `20261120180000_complete_site_delete_impact.sql`.
- Archive `SITE-DELETE`. Attach every record type in the count list.
- `PHOTO-SHARED` is used by `SITE-DELETE` and by `SITE-ACTIVE`.
- `PHOTO-UNSHARED` is used only by `SITE-DELETE`.
- Record the row counts of each linked table before the test.

**Count labels (both dialogs):**

- **Records to delete:** **Steward assignments**, **GPX tracks**, **Page fields**, **Site assets**, **Work orders**, **Reported conditions**, **Work order time entries**, **Work order assignments**, **Work parties**, **Work party roles**, **Role certificate requirements**, **Work party sign-ups**, **Condition and completion photos**.
- **Records to keep:** **Inspection reports**, **Answers**, **Report attachments and homepage images**.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-DEL-01 | P0 | Functional | Open the v2 **Archived sites** sheet. Click **Delete for good** for `SITE-DELETE`. Read the dialog. | The title is **Delete `<site>` for good?**. All 13 delete labels and all 3 keep labels show. The counts are present. |
| S5-DEL-02 | P0 | Functional | Open the classic dialog at `/admin/sites/archived`. Compare the labels and counts with the v2 dialog. | Both dialogs show the same labels and counts. The classic title is **Permanently Delete Site**. |
| S5-DEL-03 | P1 | Data | Compare each count with the database rows that you recorded. | Each count agrees with the linked rows. The photo count counts distinct paths. It excludes paths that another site still uses. |
| S5-DEL-04 | P0 | Functional | Open each dialog. Click **Cancel**. Open again and click the close control. | The site stays archived. No row changes. No cleanup job is created. **Cancel** has focus first. |
| S5-DEL-05 | P0 | Functional | Open the dialog. Read the confirm button during the count read. | A skeleton shows. The screen reader status **Counting connected records** is present. The confirm button is disabled until all counts are present. |
| S5-DEL-06 | P0 | Data | Confirm the delete on the v2 dialog. Wait for the toast. | **`<name>` deleted for good.** shows. All dependent rows are gone. The site is gone. |
| S5-DEL-07 | P0 | Data | After the delete, open the reports and answers of `SITE-DELETE`. | The reports, answers, attachments and homepage images remain. The reports have no site link. The attachment rows keep their report link. |
| S5-DEL-08 | P0 | Data | After the delete, open `SITE-ACTIVE` and its photo. Open the storage bucket. | **`PHOTO-SHARED`** remains in storage and on `SITE-ACTIVE`. Its cleanup job is completed. |
| S5-DEL-09 | P0 | Data | After the delete, check the storage bucket for `PHOTO-UNSHARED`. | The unshared photo is removed. No other photo is removed. |
| S5-DEL-10 | P1 | Data | Stop the local storage service or deny the storage credentials. Confirm a delete. | The delete succeeds. The toast says that photo cleanup is pending. The pending job remains. The app does not report that the delete failed. The log names the site ID and the original error. |
| S5-DEL-11 | P1 | Data | Click **Retry photo cleanup** after a pending cleanup. | The button reads **Cleaning up photos...** during the request. **Photo cleanup is complete.** shows. The pending notice clears on the classic page. |
| S5-DEL-12 | P1 | Data | Queue more than 100 photos. Retry one time. | The first 100 are removed. The message `<removed> photos cleaned up. <pending> still pending. Retry to continue.` shows. The pending notice stays. A second retry completes the rest. |
| S5-DEL-13 | P1 | Negative | Make the retry fail. | **Photo cleanup could not finish. Try again.** shows. The jobs stay pending. The retry is available again. |
| S5-DEL-14 | P1 | Data | Use an isolated copy. Make the cleanup-job insert fail during delete. | The whole delete rolls back. The site and its rows remain. No storage object is removed. |
| S5-DEL-15 | P0 | Negative | Try to upload a new condition photo with a path that is queued or completed for cleanup. | The upload fails with 400 and **This photo belongs to a deleted site. Upload a new photo.** |
| S5-DEL-16 | P1 | Negative | Start a work order close or delete at the same time as a site delete, on the same site. | One operation gets 409 with **The site is being changed. Reload and try again.** The delete commits. The app does not deadlock. |
| S5-DEL-17 | P1 | Data | Apply the migration a second time on a copy with pending jobs. | The pending jobs remain. The table and functions stay valid. |
| S5-DEL-18 | P1 | Data | Use a database without the optional PoC tables. Open the delete dialog. | The missing optional counts show 0. The dialog still loads. |
| S5-DEL-19 | P1 | Negative | Use a database with an old impact shape (one count missing). Open the dialog. | The confirm button is disabled. **Deletion stopped. Ask an administrator to apply the site delete impact migration.** shows. No delete call happens. |
| S5-DEL-20 | P0 | Negative | Block the impact request. Open the dialog. | **The connected records didn’t load. Close and try again.** shows. The confirm button is disabled. |
| S5-DEL-21 | P1 | Data | Archive a site. Do not delete it. Check the cleanup queue and storage. | Archiving deletes nothing and creates no cleanup job. |
| S5-DEL-22 | P0 | Functional | Restore an archived site from both interfaces. | The site returns with its reports. The restore messages match the page. A failure shows **Failed to restore site**. |
| S5-DEL-23 | P0 | Permission | Log in as `STEWARD`. Open `/v2/sites` and `/admin/sites/archived`. Try a direct delete call. | The admin toolbar is absent on v2. The classic page shows **Access Denied** and **You need admin privileges to access this page.** The server refuses with **Only admins can edit sites.** |
| S5-DEL-24 | P1 | Permission | As a signed-in non-service role, read and write `site_photo_cleanup` through the browser client. | Both calls fail with **permission denied**. Only the service role can use the queue. |
| S5-DEL-25 | P2 | A11y | Use only the keyboard in both dialogs and on the retry control. | Focus stays in the dialog. **Cancel** is reachable. The count status is announced. The retry result is announced in a status or alert region. |
| S5-DEL-26 | P2 | Responsive | Open both dialogs at 375 px with long site names and large counts. | The content scrolls. The buttons are reachable. No horizontal page scroll. |
| S5-DEL-27 | P1 | Data | After the site delete, open the sites map. | The map boundary stays on the map as documented. The site row is gone. |
| S5-DEL-28 | P1 | Functional | Delete a site from the v2 sheet. Then retry from the classic page. Repeat with the other order. | The retry works from both interfaces. A completed retry clears the pending notice on the classic page. A failed or partial retry keeps it. |
| S5-DEL-29 | P1 | Functional | Open the archived list with zero archived sites. | **No archived sites** shows in both interfaces. **Retry photo cleanup** is still visible. The v2 empty text names the archive path. |
| S5-DEL-30 | P0 | Docs | Check the Green schema review, the manual migration record and the browser evidence. | The release is **Blocked** until the schema review, the manual migration and the human browser check are recorded. Do not mark the section Pass from unit tests only. |

### 7.3 GPX track visits — PR #534

**Branch:** `feat/gpx-track-visits`
**Routes:** `/v2/sites/<slug>`, `/detail/<namesite>`
**Roles:** approved Steward or Admin for upload and read; other roles for refusal cases
**Automated evidence:** Section 6.2, row 7.3. Jest covers the track API, the upload component and
the visit rules. The migration, the 49 MB and 51 MB files and the browser cases are Blocked for an
agent.

**Preconditions:**

- Apply migration `20261120190000_link_gpx_tracks_to_visits.sql`.
- `SITE-ACTIVE` has 7 tracks. Tracks 1–5 have a current active visit. Tracks 6–7 have no visit.
- One track is linked to an archived report.
- `SITE-ACTIVE` has one inactive report and one report from another site.
- Prepare GPX files: valid, non-GPX text, empty, zero track points, malformed, 49 MB, 51 MB.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-GPX-01 | P0 | Functional | Log in as `STEWARD`. Open `/v2/sites/<SITE-ACTIVE>`. Find the **GPX tracks** row. | The row shows **GPX tracks** and **`N` saved**. A site with no tracks shows **none yet**. |
| S5-GPX-02 | P0 | Functional | Open the **GPX tracks** sheet. Read the **Visit** list. | The visits load. The placeholder is **Choose the visit for these tracks**. Each option reads `<date> · <inspectionNo>` or only `<date>`. The list is newest first. Null dates are last. |
| S5-GPX-03 | P0 | Functional | Read the saved list. Click **Show older files (2)**. Then click **Show only the latest 5**. | The list first shows tracks 1–5 only. The control reveals 6–7. The control reads **Show only the latest 5** and has `aria-expanded=true`. The second click collapses the list. A site with exactly 5 tracks has no control. |
| S5-GPX-04 | P0 | Functional | Select the current active visit. Choose a valid GPX file. Wait for the status. | The track saves. The status reads **`<name>` was saved**. The map and list refresh. The new row names the visit and the inspection number. |
| S5-GPX-05 | P0 | Negative | Open the sheet. Do not select a visit. Read the upload button. | The upload button is disabled. A forced upload shows **`<name>` was refused: Choose the visit this track belongs to.** No file is uploaded. |
| S5-GPX-06 | P0 | Negative | Use the API or the network panel to send these visit IDs: missing, inactive, archived, from another site, fractional, negative and text. | Each call is refused with **The selected visit was not found on this site. Choose another visit.** or **Choose the visit this track belongs to.** No track is inserted. |
| S5-GPX-07 | P1 | Negative | Make the visit check fail in the database. Upload a track. | **The track could not be saved. Try again.** shows. No track is inserted. The staged file is removed. |
| S5-GPX-08 | P1 | Negative | Choose a `.txt` file and a file with no extension. | **Only .gpx files are accepted.** shows. No upload starts. |
| S5-GPX-09 | P1 | Negative | Choose a 51 MB `.gpx` file. Then choose a 49 MB file. | The 51 MB file is refused and no track row is created. The app shows **The file is larger than 50 MB.** or a clear storage size refusal. The 49 MB file saves. |
| S5-GPX-10 | P1 | Negative | Upload a text file with a `.gpx` name. | The status reads **`<name>` was refused: The file is not a valid GPX track.** No row is inserted. |
| S5-GPX-11 | P1 | Negative | Upload a GPX file with zero track points. | The status reads **`<name>` was refused: The GPX file has no track points.** No row is inserted. |
| S5-GPX-12 | P1 | Functional | Select three files. Make the middle file invalid. | Each file gets its own status. The valid files save. The invalid file is refused. The later file still processes. |
| S5-GPX-13 | P1 | Data | After an upload, open the map and the saved list without a manual reload. | The new track shows on the map. The list shows the new row. The visit link is present. |
| S5-GPX-14 | P0 | Permission | Log in as `MEMBER`, as `UNAPPROVED` and as a signed-out user. Open both site pages and call the track APIs. | The v2 row is hidden. The classic button is absent. The APIs return 403 with **Only approved stewards and admins can use GPX tracks.** or **Only approved stewards and admins can view GPX tracks.** |
| S5-GPX-15 | P0 | Data | Open a site with legacy tracks (`form_response_id = null`). | Each legacy track shows **No visit recorded**. The track is still readable and deletable. |
| S5-GPX-16 | P0 | Permission | Open the track linked to an archived report as `STEWARD` and then as `ADMIN`. | The steward sees the track and **No visit recorded**. The admin sees the visit date and inspection number. |
| S5-GPX-17 | P0 | Data | As `ADMIN`, delete the report linked to a track. Reload the site. | The track remains. Its visit link is cleared. The row shows **No visit recorded**. |
| S5-GPX-18 | P1 | Functional | On `/detail/<namesite>`, click **Upload a GPX Track**. Read the dialog and upload one file. | The title is **Upload GPX Tracks**. The drop zone reads **Drop .gpx files here**. **Choose GPX files** is disabled until a visit is chosen. The status and saved list match the v2 flow. |
| S5-GPX-19 | P1 | Functional | In the classic dialog, select a visit and a file. Press Escape. Reopen the dialog. Repeat while a file is saving. | Escape clears the visit, the file results and the older-files state. Escape does not close the dialog while a file is saving. |
| S5-GPX-20 | P1 | Functional | In the v2 sheet, select a visit and close the sheet by the X, the backdrop and Escape. Reopen it. | The visit is cleared. The file statuses and the older-files state are reset. |
| S5-GPX-21 | P1 | Negative | Block the visits request. Then use a site with no visits. | The first case shows **The visits did not load. Close this and try again.** The second shows **No visits are recorded for this site yet. Add an inspection report first.** |
| S5-GPX-22 | P1 | Negative | Block the track-list request. | **The tracks didn’t load** shows. The rest of the sheet stays usable. |
| S5-GPX-23 | P1 | Functional | Delete a track. Confirm with **Delete**. Repeat and click **Keep**. Then make the delete fail. | The first delete removes the row. **Keep** keeps it. A failure shows **The track was not deleted.** |
| S5-GPX-24 | P1 | Data | Upload files with 200-character and 201-character names. | The 200-character name is kept. The 201-character name is cut to 200 characters and keeps the `___.gpx` tail. The characters that are not letters, digits, dot, underscore or hyphen become `_`. |
| S5-GPX-25 | P1 | API | Call `POST .../tracks` with a path from another user and with an invalid path. | The calls return **The uploaded file does not belong to your account.** and **The upload path is not valid.** No row is inserted. |
| S5-GPX-26 | P0 | Data | Check the schema after the migration. Try a browser insert into `gpx_tracks` with no visit. | `gpx_tracks.form_response_id` exists with `on delete set null`. The index exists. The old insert policy is gone. A browser insert fails. A service-role insert succeeds only after the visit check. |
| S5-GPX-27 | P1 | API | Call `GET /api/v1/sites/{slug}/tracks/visits`. | The response lists current active, unarchived visits of the same site, newest first. An inactive or archived visit is absent. |
| S5-GPX-28 | P2 | A11y | Use only the keyboard and a screen reader in both upload interfaces. | The visit select, the file chooser, the saved list and the older-files control are reachable. The status changes are announced. The older-files control has an expanded state. |
| S5-GPX-29 | P2 | Responsive | Open the sheet at 375 px with long file names and many tracks. | The text wraps. The list and map stay usable. No horizontal page scroll. |
| S5-GPX-30 | P0 | Docs | Check the migration record and the human browser check. | The section is **Blocked** until a human applies the migration and runs the upload and read flows in a browser. The 12 database tests skipped in the branch do not replace this check. |

### 7.4 Site asset editing and work order status — PR #535

**Branch:** `feat/issue-365-asset-edit`
**Routes:** `/v2/sites/<slug>`, `/v2/org/work-orders`
**Roles:** approved Admin for edit and status changes; approved Steward for read-only cases
**Automated evidence:** Section 6.2, row 7.4. Jest covers the asset API, the site asset UI and the
work order labels. The database file needs local Supabase and `SUPABASE_LOCAL_DB_URL`. The Cypress
spec is Blocked for an agent.

**Preconditions:**

- Apply migration `20261120200000_update_site_asset.sql`.
- `SITE-ACTIVE` has `ASSET-PARENT` (gate) and `ASSET-CHILD` (sign, parent is the gate).
- `WO-COND` is open. `WO-CLOSED` is closed. `WO-COMBINED` is combined.
- `STEWARD` has a volunteer assignment on `WO-COND`.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-AST-01 | P0 | Functional | Open `/v2/sites/<SITE-ACTIVE>` as `ADMIN`. Find **Assets**. | The list shows the parent and the child. **Add asset** and **Edit** are present. |
| S5-AST-02 | P0 | Functional | Click **Edit** on the parent. Change **Name**, **Ownership**, **Lock** and **Notes**. Click **Save asset**. | The form closes. **Asset saved.** shows. The list reloads with the new values. A page reload keeps them. |
| S5-AST-03 | P1 | Functional | Edit the child. Change **Belongs to** to another valid parent. Save. | The child moves under the new parent. The old parent no longer shows it as a child. |
| S5-AST-04 | P1 | Functional | Edit an asset. Clear the **Name**, **Notes** and **Belongs to** values. Clear both coordinates. Save. | The optional values become null. The required **Type** stays. The list shows the asset without the cleared values. |
| S5-AST-05 | P1 | Negative | Open **Edit** and click **Save asset** with no change. Repeat after you change a value and change it back. | The form stays open. **No changes to save.** shows. No request is sent. |
| S5-AST-06 | P1 | Functional | Change several values. Click **Cancel**. Open **Add asset** and cancel it. | The edits are discarded. The list values do not change. The next **Add asset** form is clean. |
| S5-AST-07 | P1 | Negative | Save with no **Type**, a 201-character name and 2001-character notes. Then use an invalid ownership and lock value through the API. | **Choose an asset type.**, **Name can be up to 200 characters.**, **Notes can be up to 2000 characters.**, **Choose owned, on loan, or on site but not owned.** and **Choose locked, unlocked, or missing.** show. No value is saved. |
| S5-AST-08 | P1 | Negative | Enter only latitude. Enter 91 latitude and 181 longitude. Enter text in a coordinate field. | **Give both latitude and longitude, or neither.**, **Latitude must be a number between -90 and 90.**, **Longitude must be a number between -180 and 180.** and **Latitude is -90 to 90 and longitude is -180 to 180.** show. The field is marked invalid. |
| S5-AST-09 | P1 | Functional | Click **Use my location**. Allow the browser permission. Repeat and deny the permission. | The coordinates fill with six decimal places. A denial shows **Your location could not be read.** |
| S5-AST-10 | P1 | Data | Open **Belongs to** for the parent and for the child. | The options are gates, buildings, trails and the currently saved parent. The edited asset and all its descendants are absent. The default is **Nothing, it stands alone**. |
| S5-AST-11 | P0 | Negative | Set the parent of the gate to its own child. Save. Then run two edits that try to make each asset the parent of the other. | The first save is refused with **An asset cannot belong to itself or one of its children.** The two edits are serialized. No cycle exists. |
| S5-AST-12 | P1 | Negative | Use the API to set a parent from another site. Use an asset ID from another site. | **The parent must be an asset of this site.** and **Asset not found at this site.** show. No value changes. |
| S5-AST-13 | P1 | Negative | Set DevTools to Offline. Save an edit. | The form stays open with the entered values. An alert shows the error, or **The asset was not saved.** Restore the network and save again. |
| S5-AST-14 | P1 | Negative | Double-click **Save asset** quickly. | Only one request is sent. The buttons are disabled while the request is pending. |
| S5-AST-15 | P1 | A11y | Open **Add asset** and **Edit**. Press Cancel after a save and after a cancel. | Focus moves to **Type** on open. Focus returns to the opening **Edit** or **Add asset** button after a save or a cancel. A reparented child returns focus correctly. |
| S5-AST-16 | P1 | Data | Change **Type** of a non-gate asset. Open a gate. | The lock field shows only for a gate or when a lock was already saved. A type change resets the lock choice. |
| S5-AST-17 | P1 | Data | Change `53.0` to ` 53 ` in a coordinate field. Save. | The values are equal after formatting. **No changes to save.** shows. No request is sent. |
| S5-AST-18 | P1 | API | Send an invalid JSON body, an empty object, an unknown field and the `id` or `site_id` field. | **The body must be JSON.**, **Send at least one field to change.** and **Send only the asset fields to change.** show. No row changes. |
| S5-AST-19 | P1 | API | Use these asset IDs: `0`, `-1`, `1.5`, `abc` and a very large integer. | **The asset id is not valid.** shows for each. No row changes. |
| S5-AST-20 | P1 | Data | Send a patch with only one field. Compare the saved row before and after. | The omitted fields keep their values. The site link, the creator and the created time do not change. |
| S5-AST-21 | P1 | Negative | Use a database where `update_site_asset` is not in the PostgREST cache. Save an edit. | The API returns 500 with **Something went wrong.** The server log names the missing function. |
| S5-AST-22 | P1 | Permission | As `STEWARD`, call `PATCH /api/v1/sites/{slug}/assets/{id}`. | The call returns 403 with **Only admins can edit site assets.** The list stays read-only. |
| S5-AST-23 | P0 | Functional | As `ADMIN`, open **Manage > Organization tools > Manage work orders**. Read the status of the three orders. | The labels are **Open**, **Completed** and **Combined**. The raw database values do not show. |
| S5-AST-24 | P1 | Functional | Use the status filters **All**, **Open** and **Completed**. | The combined order shows only under **All**. The other orders show under the correct filter. |
| S5-AST-25 | P0 | Functional | Close `WO-COND`. Then open the condition list and the volunteer party list. | The card shows **Completed**. The close control changes to **Reopen** and **Delete for good**. The condition views and volunteer views refresh. The open-work-order cache is current. |
| S5-AST-26 | P0 | Functional | Reopen `WO-CLOSED`. | The card shows **Open**. The conditions and volunteer views refresh. The open-work-order list includes the order again. |
| S5-AST-27 | P1 | Negative | Try to close an order while `STEWARD` is clocked in. Try to close an already closed order. Try to reopen an order changed in another tab. | The messages **Still clocked in: `<names>`. Clock out first.**, **The work order is already closed.** and **The work order changed while you reopened it. Reload and try again.** show. The status does not change. The control is enabled again. |
| S5-AST-28 | P1 | Functional | Read the completion text on an open order with no report, with a report, and on a closed order. | The three texts match the documented states. The closed order says **This order is completed.** |
| S5-AST-29 | P0 | Permission | Log in as `STEWARD` and as a signed-out user. Open the work orders page and call the work order API. | The steward sees the read-only list without admin controls. The API returns 403 with **Only an organization admin can do this.** |
| S5-AST-30 | P1 | Functional | Open `WO-COMBINED`. | The card shows **Combined**. The close and reopen controls are absent. |
| S5-AST-31 | P2 | A11y | Use only the keyboard on the asset form and the work order cards. Check the contrast at 375 px. | The form is usable with the keyboard. Focus is visible. The status labels have sufficient contrast. No horizontal page scroll. |
| S5-AST-32 | P0 | Docs | Check the visual review, the human browser run and the manual migration record. | The section is **Blocked** until the pending screenshots, the Cypress edit cases, the contrast check and the deployed verification are recorded. |

### 7.5 Dashboard report totals and export move — PR #536

**Branch:** `fix/dashboard-counts-and-export`
**Routes:** `/admin/dashboard`, `/v2/manage`, `/v2/reports`
**Roles:** approved Admin; approved Steward for refusal cases
**Automated evidence:** Section 6.2, row 7.5. Jest covers the dashboard counts, the inactive-site
filter and the export move. The production-count question (S5-DASH-24) is Blocked.

**Preconditions:**

- Apply no migration for this section.
- Build fixture F-DASH. Use synthetic reports only.

**Fixture F-DASH:**

| Report | Site | Report state | In the dashboard total? | In Reports > All by default? |
| --- | --- | --- | --- | --- |
| A1–A5 | `SITE-ACTIVE` | Active, not archived | Yes (5) | Yes (5) |
| B1–B2 | `SITE-INACTIVE` | Active, not archived | Yes (2) | No |
| C1 | `SITE-ARCHIVED` | Active, not archived | Yes (1) | No |
| D1 | No site | Active, not archived | Yes (1) | No |
| E1 | `SITE-ACTIVE` | Disabled (`is_active = false`) | No | No |
| F1 | `SITE-ACTIVE` | Archived | No | No |

The expected dashboard values are:

- Total Reports: **9**.
- Inactive-site reports: **2**.
- Reports with no current site: **2** (C1 and D1).
- Reports > All: **5**.
- Reports > All with **Include reports on inactive sites** checked: **7**.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-DASH-01 | P0 | Functional | Log in as `ADMIN`. Open **Manage > Classic tools > Dashboard**. Read the **Total Reports** card. | The card shows **9**. The subline shows **Active, unarchived SIRs**. The breakdown shows **Includes 2 on inactive sites and 2 with no current site. Reports > All shows 5.** The link **Show reports on inactive sites** is present. |
| S5-DASH-02 | P0 | Functional | Click **Show reports on inactive sites**. | `/v2/reports?who=all&inactiveSites=1` opens. The list has 7 rows. B1 and B2 each show the **Inactive site** tag. A1–A5 do not show the tag. C1, D1, E1 and F1 do not appear. |
| S5-DASH-03 | P0 | Data | Count the rows on `/v2/reports?who=all` without the flag. Compare the count with the dashboard text. | The count is **5**. It agrees with **Reports > All shows 5.** |
| S5-DASH-04 | P1 | Data | Use a fixture with 0 reports on inactive sites and 0 reports with no site. Reload the dashboard. | The text reads **Includes 0 on inactive sites. Reports > All shows N.** The phrase **with no current site** is absent. |
| S5-DASH-05 | P1 | Negative | Throttle the network to Slow 3G. Reload the dashboard. Then block the summary request in DevTools and reload. | Before the summary loads, the number is `—` and the breakdown is absent. After a failure, an alert shows the error. The breakdown is absent. |
| S5-DASH-06 | P1 | Functional | Set **From date** to a past date. Click **Apply date range**. | The Active SIR Summary changes. The **Total Reports** number and the breakdown do not change. The header note names this rule. |
| S5-DASH-07 | P1 | Negative | Set **From date** later than **To date**. Click **Apply date range**. | The message **The start date must not be after the end date.** shows. The summary does not change. |
| S5-DASH-08 | P0 | Functional | Open **Reports**. Select the **All** tab. Read the new checkbox. | **Include reports on inactive sites** is present and unchecked. Check it. The URL contains `inactiveSites=1`. |
| S5-DASH-09 | P1 | Functional | With the checkbox checked, reload the page. Copy the URL and open it in a new private window with the same account. | The checkbox is checked after the reload. The copied URL opens with the checkbox checked. |
| S5-DASH-10 | P1 | Functional | Select the **Yours** tab while `inactiveSites=1` is in the URL. | The checkbox is hidden. The list shows only the reports of the caller. Reports on inactive sites are not added. |
| S5-DASH-11 | P0 | Permission | Log in as `STEWARD`. Open `/v2/reports?who=all&inactiveSites=1`. | The checkbox is hidden. The **Inactive site** tag does not appear. The list shows only the reports that the steward can read. |
| S5-DASH-12 | P1 | Functional | As `ADMIN`, apply the inactive-site checkbox and a text filter. Click **Clear filters**. | The text filter and `inactiveSites` are removed. If no other state remains, the URL is `?who=all`. The checkbox is unchecked. |
| S5-DASH-13 | P1 | Data | Add a site with `is_active = null` and an active report. Reload the dashboard and Reports > All. | The site is not counted as inactive. The report is in the default Reports > All list. No **Inactive site** tag shows. |
| S5-DASH-14 | P1 | Data | Check the counts for E1 and F1. Open **Archived reports**. | E1 and F1 are absent from the dashboard total and from Reports > All. F1 is present in **Archived reports**. |
| S5-DASH-15 | P1 | API | Use a personal access token. Call `GET /api/v1/reports?paged=1&inactiveSites=1`. | The call returns 403 with **Sign in to use the report list filters.** |
| S5-DASH-16 | P1 | Data | Use a report on an archived site (C1). Read the dashboard breakdown. | C1 is counted in **with no current site**. It is not counted as an inactive-site report. |
| S5-DASH-17 | P0 | Functional | As `ADMIN`, open `/v2/manage`. Find **System settings**. | The section is present. The card shows **Export all files** and the body **Puts every stored image, GPX track and finished PDF export in one ZIP file for backup.** The button shows **Export all files**. |
| S5-DASH-18 | P0 | Functional | Click **Export all files**. Keep the page open. | The button is disabled and shows **Preparing the ZIP…**. The status **This can take a few minutes. Keep this page open.** shows. When the job completes, **Download the ZIP** shows. The ZIP has the expected top-level folders. |
| S5-DASH-19 | P1 | Negative | Start an export in one tab. Start a second export in another tab. Then simulate a server failure. | The second start follows the first job without a second ZIP. A failure shows an alert with the server message or **The export failed. Try again.** |
| S5-DASH-20 | P0 | Regression | Open `/admin/dashboard`. Find the old export area. | The **Export all files** card is absent. No `export-all-files` element is present. |
| S5-DASH-21 | P0 | Permission | Log in as `STEWARD`. Open `/v2/manage`. Then send `POST /api/export` with the steward session. | **System settings** and the export card are absent. The POST returns 403 with **Forbidden - admin access required**. A signed-out POST returns 401 with **Unauthorized**. |
| S5-DASH-22 | P2 | A11y | Use only the keyboard on `/v2/manage`. Tab to the export button. Use a screen reader on the dashboard breakdown and the checkbox. | Each control has a visible focus ring. The button has an accessible name. The breakdown is read in a logical order. The checkbox is announced with its label and state. |
| S5-DASH-23 | P2 | Responsive | Open `/v2/manage` and `/v2/reports` at 375 px. | No horizontal page scroll. The export card and the checkbox are readable. The text wraps. |
| S5-DASH-24 | P2 | Docs | Read the ask for Frank in PR #536. Record the production-count evidence supplied separately by the named Admin owner outside the synthetic QA run. | Record the answers to the four questions. #524 AT3 stays **Blocked** until Frank confirms the intended filters and the ~3,109 figure. Do not mark it Pass. |

### 7.6 Report owner picker — PR #537

**Branch:** `feat/f014a-report-owner-picker`
**Routes:** `/v2/sites/[slug]`, `/v2/reports/[id]`
**Roles:** approved Admin; approved Steward for refusal cases
**Automated evidence:** Section 6.2, row 7.6. Jest covers the owner picker and the account list. The
browser cases are manual.

**Preconditions:**

- Create these approved accounts with linked people:
  - `Amy Bell`, member number `SAPAA-000011`, email `amy@example.com`.
  - `Zoe Adams`, member number `SAPAA-000012`, email `zoe@example.com`.
  - Two people named `Alex Kim` with member numbers `SAPAA-000001` and `SAPAA-000002`.
  - `NOLINK`: approved steward login with no linked person, email `aaa@example.com`.
- Create one pending login and one rejected login.
- Open a report that `ADMIN` can manage.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-OWN-01 | P0 | Functional | As `ADMIN`, open a report. Click **Manage**. Click **Change report owner**. Read the option for Amy Bell. | The option reads **Amy Bell · SAPAA-000011 · amy@example.com**. The hint **Assign this report to an approved account** is present. |
| S5-OWN-02 | P0 | Functional | Open the owner list. Find `NOLINK`. | The option shows **aaa@example.com** only. It is selectable. |
| S5-OWN-03 | P0 | Functional | Read the option order. | Named people come first, sorted by display name with case ignored. Amy Bell comes before Zoe Adams. `NOLINK` comes after every named person. |
| S5-OWN-04 | P1 | Functional | Find the two `Alex Kim` options. | They stay apart. `SAPAA-000001` comes before `SAPAA-000002`. The email is the final tie-breaker. |
| S5-OWN-05 | P1 | Permission | Open the owner list. Find the pending, rejected and unapproved accounts. | These accounts are absent. Only approved admin and steward accounts are present. |
| S5-OWN-06 | P1 | Negative | Use a site with no approved accounts in the test database. Open the owner sheet. | The select shows **No approved accounts are available.** The save button is disabled. |
| S5-OWN-07 | P1 | Negative | Block the account-list request in DevTools. Open the owner sheet. | The sheet shows **Accounts did not load. Close and try again.** The save button is disabled. |
| S5-OWN-08 | P0 | Functional | Select Amy Bell. Click **Save report owner**. Open the report as Amy Bell. | The toast **Report owner changed.** shows. Amy can edit the report and read its hidden answers and photos. The previous owner cannot. The saved answers and dates do not change. |
| S5-OWN-09 | P1 | Negative | Select Zoe Adams. Set DevTools to Offline. Click **Save report owner**. | Zoe Adams stays selected. An alert shows the error. The owner does not change. Restore the network and save again. The save succeeds. |
| S5-OWN-10 | P1 | Functional | Open the sheet. Read the save button before a selection. Select an account and save. | The button is disabled before a selection. During the save it reads **Saving…** and is disabled. |
| S5-OWN-11 | P0 | Permission | Log in as `STEWARD`. Open the same report. | The **Manage** button and **Change report owner** are absent. A direct server call from a steward returns **Only admins can reassign reports.** |
| S5-OWN-12 | P1 | Negative | In a second admin tab, reject or delete the selected account. Save the owner in the first tab. | The save fails with **Select an approved account.** No owner change occurs. |
| S5-OWN-13 | P1 | Data | Read the sheet description and the Q11 field. Change Q11 to a new email and save the report. | The description **Q11 is a contact email. Changing it does not change the report owner.** shows. The owner stays the same after the Q11 change. |
| S5-OWN-14 | P1 | Negative | Open an archived report. Try to change the owner. | The server refuses with **The report owner was not changed. Try again.** The archived report has the same owner. |
| S5-OWN-15 | P1 | API | Call `getAllUsers` with a steward session and with a signed-out session. | Both calls return an empty list. No account or person-link read occurs. |
| S5-OWN-16 | P2 | A11y | Use only the keyboard. Open **Manage > Change report owner**. Choose an account and save. | Tab reaches the select and the buttons. Arrow keys change the option. The focus ring is visible. Escape closes the sheet and returns focus to **Manage**. |
| S5-OWN-17 | P2 | Responsive | Open the sheet at 375 px. Select the longest option. | The option text wraps. No horizontal scroll. The save button stays visible. |

### 7.7 PDF export of selected inactive reports — PR #538

**Branch:** `fix/f004a-pdf-export-selected-reports`
**Routes:** `/admin/sites/[id]`, `/v2/reports/[id]`
**Roles:** approved Admin; approved Steward for refusal cases
**Automated evidence:** Section 6.2, row 7.7. Jest covers the PDF API, the modal and the data
fetcher. The generated PDF and the production retest cases are Blocked for an agent.

**Preconditions:**

- `SITE-ACTIVE` has `R-ACTIVE`, `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED`.
- `R-DISABLED` has an inspection number. `R-UNPUB` has no inspection number.
- Use a second site for the multi-site cases.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PDF-01 | P0 | Functional | As `ADMIN`, open `/admin/sites/[SITE-ACTIVE]`. Open **Export PDF Report**. Read **Select Inspections**. | `R-DISABLED` shows **Disabled**. `R-UNPUB` shows **Not published**. Active reports show no label. |
| S5-PDF-02 | P0 | Functional | Select `R-DISABLED`. Click **Export PDF**. Open the generated PDF. | The PDF contains the report. It is not empty. The footer count includes the report. |
| S5-PDF-03 | P0 | Functional | Select `R-DISABLED` and `R-UNPUB`. Leave another disabled report unselected. Export. | The PDF contains the two selected reports. The unselected report is absent. |
| S5-PDF-04 | P0 | Data | Select `R-ARCHIVED` if the UI shows it. Otherwise send its ID to `POST /api/pdf`. | The archived report is absent from every export mode. A single archived ID fails with **Response not found**. |
| S5-PDF-05 | P1 | Functional | Click **Select all active**. Read the checkboxes and the footer. | Only active reports are selected. `R-DISABLED` and `R-UNPUB` stay unchecked. The footer count equals the active report count. |
| S5-PDF-06 | P0 | Negative | Click **Deselect all**. | The status **No inspections selected. Please select at least one.** shows. **Export PDF** is disabled. |
| S5-PDF-07 | P1 | API | As `ADMIN`, send `POST /api/pdf` in multi-site mode without selected IDs. Repeat with the `R-DISABLED` inspection ID in `selectedResponseIds`. | The first call reads active reports only. The second call includes `R-DISABLED`. |
| S5-PDF-08 | P1 | Functional | Open `R-DISABLED` as `ADMIN`. Use **Manage > Export PDF**. | The single-report PDF contains `R-DISABLED` and its answers. |
| S5-PDF-09 | P0 | Permission | Log in as `STEWARD`. Open `R-DISABLED`. Try a single export. | The call returns 403 with **Only admins can export a disabled report.** |
| S5-PDF-10 | P0 | Permission | As `STEWARD`, call the bulk export API. Then export a report of another steward through the API. | The bulk call returns 403 with **Forbidden - stewards can only export their own reports**. The other report returns 403 with **Forbidden - you can only export reports you submitted**. |
| S5-PDF-11 | P1 | Permission | As `STEWARD`, try to hide fields or request inactive reads through the API. | The call returns 403 with **Forbidden - only admins can hide fields on export** or **Only approved users can view this data.** |
| S5-PDF-12 | P1 | Regression | Open the ordinary site page as `ADMIN` and as `STEWARD`. | The ordinary report list still hides disabled reports. This read is separate from the export read. |
| S5-PDF-13 | P1 | Negative | Send `POST /api/pdf` with an empty selection and with an unknown ID. | The call returns 400 with **Select at least one valid inspection.** No job is created. |
| S5-PDF-14 | P1 | Negative | Set **From** later than **To**. Then set a range with no reports. | The first case shows **Start date cannot be after end date.** The second shows **No inspections match this date range.** |
| S5-PDF-15 | P0 | Data | Select a known set of reports. Read the picker count, the footer count and the PDF page count. | The picker, the footer and the file use the same unarchived report set. The counts agree. |
| S5-PDF-16 | P1 | Regression | Export a set of reports with the naturalness table on. | The summary row reads **Average Score (exported reports)**. |
| S5-PDF-17 | P1 | Regression | Export with **Score Summary** off, **Cover Page** off, **Include Images** on, **Empty Answers** on, **Oldest First**, **A4** and a section selection. | Each option changes the PDF as named. The selected section is present. The other sections are absent. |
| S5-PDF-18 | P1 | Negative | Block the question-list request in DevTools. Open Advanced Options. | The message **The question list did not load. The export includes every question.** shows. The export still starts. |
| S5-PDF-19 | P1 | Negative | Block the personal-details check. Open the export dialog. | **Personal details could not be checked. Close the export and try again.** shows. The export button is disabled. |
| S5-PDF-20 | P2 | A11y | Use only the keyboard. Tab through the report rows, the select buttons and the footer. Use a screen reader. | Every row button has `aria-pressed` and an accessible name with its label. **Cancel** and **Export PDF** are reachable. Focus does not go behind the modal. |
| S5-PDF-21 | P2 | Responsive | Open the modal at 375 px with a long site name and many reports. | The list scrolls. The footer stays reachable. No horizontal page scroll. |
| S5-PDF-22 | P2 | Docs | Check the retest conditions in PR #538. | Record **Blocked** for the production retest until Frank supplies the site selection, date range and report examples. Do not mark AT3 Pass without the retest. |

### 7.8 Member numbers in Admin Accounts — PR #539

**Branch:** `feat/f010h-admin-account-member-number`
**Routes:** `/v2/admin/accounts`
**Roles:** approved Admin; approved Steward, unapproved admin and signed-out user for refusal cases
**Automated evidence:** Section 6.2, row 7.8. Jest covers the account list and the member-number
fallbacks. The Cypress spec is Blocked for an agent.

**Preconditions:**

- `ADMIN` has member number `SAPAA-000042`.
- `NONUM` has no saved number.
- `NOLINK` has no linked person.
- Two approved logins share one linked person with number `SAPAA-000077`.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-MEM-01 | P0 | Functional | Log in as `ADMIN`. Open **Manage > Accounts and approvals**. Find the `ADMIN` row. | The row shows **Member number: SAPAA-000042** directly below the email. |
| S5-MEM-02 | P0 | Functional | In **Search by email**, type the email of `ADMIN`. | The result shows **Member number: SAPAA-000042**. |
| S5-MEM-03 | P0 | Functional | Find `NOLINK` and `NONUM`. | `NOLINK` shows **No member number**. `NONUM` shows **No member number**. |
| S5-MEM-04 | P0 | Negative | In an isolated copy, rename or block the `person_logins` read. Reload `/v2/admin/accounts`. Restore the table. | The account list still loads. Every row shows **Member number unavailable**. No partial member numbers show. The account sheet also shows **Could not load the person link.** |
| S5-MEM-05 | P1 | Data | Find the two logins that share a person. Compare their rows. | Both rows show **Member number: SAPAA-000077**. |
| S5-MEM-06 | P1 | Functional | Search for `SAPAA-000042` and for the display name of the person. | The search matches the email only. A member-number or name search returns no match. |
| S5-MEM-07 | P1 | Data | Add more than 1,000 login rows in the isolated database. Give a login on a later page a member number. Search for its email. | The later login shows its saved member number. |
| S5-MEM-08 | P0 | Permission | Log in as `STEWARD`. Open `/v2/admin/accounts`. Then try an unapproved admin and a signed-out session. | Each case shows **Only admins manage accounts**. No account data loads. The server reads no account or person-link rows. |
| S5-MEM-09 | P1 | Functional | Read the role and state text on an admin row, a steward row, a waiting row and a rejected row. | The labels **Admin**, **Steward**, **Waiting for approval** and **Rejected** are unchanged. |
| S5-MEM-10 | P1 | A11y | Use a screen reader on an account row. Open the row. | The accessible name includes the member number or the fallback text. The member number is not repeated as a separate control. |
| S5-MEM-11 | P2 | Responsive | Set the viewport to 320 × 720. Open `/v2/admin/accounts`. | The member number wraps below the email. No horizontal scroll. No account dialog opens by itself. |
| S5-MEM-12 | P2 | Negative | Read the loading, error and empty states. | The strings match **Loading accounts**, **Accounts didn’t load**, **No one matches “{query}”**, **No one is waiting** and **No accounts here**. |

### 7.9 Organization site documentation — PR #540

**Branch:** `docs/add-site-organization`
**Routes:** `/v2/org`, `/v2/org/sites`, `/v2/sites/<name>`
**Roles:** approved Admin; approved Steward for refusal cases
**Automated evidence:** none. This section is documentation only. Run the docs build in 6.1. The
browser and handoff cases are manual.

**Preconditions:**

- Apply the migrations from PR #541.
- Create two organizations with names that are easy to tell apart. Example: **Edmonton Area Land Trust** and **Riverlot 56 Natural Area Society**.
- Create one new organization for the "request a new organization" case. Example: **Guide 523 Test Organization**.
- PR #540 changes documentation only. Test the guide steps on the merged application.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-ODOC-01 | P0 | Functional | As `ADMIN`, open **Manage > Organization tools > Organization sites**. | The page header is **Organization sites**. The back control is **Back to organization tools** and goes to `/v2/org`. |
| S5-ODOC-02 | P0 | Permission | As `STEWARD`, open `/v2/org/sites` directly. | The form is not available. The page shows an error state with **Only organization admins can do this.** |
| S5-ODOC-03 | P0 | Functional | Select an existing organization. Enter a new site name. Click **Add site**. Reload the page. | The message **`<site name>` was added.** shows. The list **Sites of this organization** contains the site. The row shows **No boundary yet**. The site remains after the reload. |
| S5-ODOC-04 | P1 | Functional | Click the new site in the list. | The site page opens at `/v2/sites/<encoded name>`. The heading is the site name. The page has no government boundary. |
| S5-ODOC-05 | P1 | Negative | Clear **Site name**. Click **Add site**. | **Enter the site name.** shows. The field has `aria-invalid="true"`. No request is sent. The list does not change. |
| S5-ODOC-06 | P1 | Negative | Submit with no organization selected. | **Choose an organization.** shows. No site is created. |
| S5-ODOC-07 | P1 | Negative | Submit the same site name a second time. | The server returns 409. The form shows **A site with this name already exists.** under **Site name**. The list still has one entry. |
| S5-ODOC-08 | P1 | Data | Change the organization in the picker. Read the site list. Reload the page. | The new site is absent from the other organization’s list. The first organization keeps it after the reload. |
| S5-ODOC-09 | P1 | Data | Add a new organization to the test database. Reload `/v2/org/sites`. | The new organization appears in the picker. A site saved with it is linked to it. |
| S5-ODOC-10 | P1 | Negative | Submit a 201-character site name. Submit a name with only spaces. | The server messages **The name field must be at most 200 characters.** and **The name field is required.** show. No site is created. |
| S5-ODOC-11 | P1 | Negative | Block the organizations request. Reload the page. Repeat for the sites request. | **The organizations didn’t load** or **The sites didn’t load** shows with the server message and **Try again**. The form does not show when the organizations read fails. |
| S5-ODOC-12 | P1 | Negative | Open a site name that does not exist. | **We couldn’t find that site.** shows. The API returns 404. |
| S5-ODOC-13 | P2 | Docs | Read the new sections of the Proof of Concept Guide. Follow each step. Check the link in the Admin Guide. | The sections **Choose or request an organization**, **Save the site and check the link**, **Check the workflow in a test environment** and **Add a missing organization in the test database** are present. The Admin Guide links to the procedure. The back control text agrees with the application. |
| S5-ODOC-14 | P2 | Data | Check the documented SQL for a missing organization. | The lookup is case-insensitive. The insert uses `on conflict (name) do nothing`. A repeat search finds the existing row. |
| S5-ODOC-15 | P2 | Docs | Check the handoff and Super-User creation steps. | Record **Blocked** until a tester with the handoff environment verifies the new-organization steps. The local check used a database fixture. |

### 7.10 Organization management — PR #541

**Branch:** `feat/521-organization-management`
**Routes:** `/v2/manage`, `/v2/org`, `/v2/org/organizations`, `/v2/org/organizations/<id>`, `/v2/org/sites`
**Roles:** approved Admin for read; Super-User for rename and removal; Steward and unapproved user for refusal cases
**Automated evidence:** Section 6.2, row 7.10. Jest covers the routes and the pages. The database
file needs local Supabase. The Cypress spec is Blocked for an agent.

**Preconditions:**

- Apply migrations `20261120173041_remove_unlinked_organization.sql` and `20261120183510_rename_organization.sql`.
- `SUPER` has the `people.is_super_user` flag and an approved admin login.
- `ADMIN` is an approved admin without the flag.
- `ORG-LINKED` has an active site, an archived site, an administrator, a certification type and a work party.
- `ORG-EMPTY` has no links.
- `ORG-DUP` has the same name as `ORG-EMPTY`, with different letter case. Create it directly in the database.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-ORG-01 | P0 | Functional | As `ADMIN`, open **Manage > Organization tools > Organizations**. | The title is **Organizations**. The search label is **Search organizations**. The list shows each organization name and a chevron. |
| S5-ORG-02 | P1 | Functional | Type a partial name in lower case. Add spaces around the term. Search for only spaces. | The search is case-insensitive and uses a substring. Spaces are trimmed. A term of only spaces shows all organizations. |
| S5-ORG-03 | P1 | Negative | Type `zzz-no-match`. Open the page with zero organizations in an isolated copy. | The first case shows **No organizations match your search.** The second shows **There are no organizations yet.** |
| S5-ORG-04 | P1 | Negative | Block the organization list request. | **The organizations did not load** shows with the server message and **Try again**. A 401 case shows **Sign in**. |
| S5-ORG-05 | P0 | Functional | Open `ORG-LINKED`. | The heading is the organization name. **Added `<date>`** shows in Edmonton time. **Linked sites** lists the active site as a link and the archived site as plain text with **Archived**. |
| S5-ORG-06 | P1 | Functional | Open `ORG-EMPTY`. | **No sites are linked to this organization.** shows. No site links are present. |
| S5-ORG-07 | P0 | Permission | Open `ORG-LINKED` as `SUPER` and as `ADMIN`. | `SUPER` sees **Edit name** and **Remove organization** in the group **Manage organization**. `ADMIN` sees the detail but no action buttons. |
| S5-ORG-08 | P0 | Functional | As `SUPER`, click **Edit name**. Enter a new name. Click **Save name**. Reload the page and open the list. | **Organization name saved.** shows. The heading and list show the new name after the reload. The ID and the site links do not change. |
| S5-ORG-09 | P1 | Negative | Try a blank name, a name with leading spaces, a 201-character name and a name with trailing spaces. | **Enter an organization name.** shows in the form. The server messages **Use 200 characters or fewer for the organization name.** and **Enter an organization name of 1 to 200 characters.** show for the server cases. The name does not change. |
| S5-ORG-10 | P1 | Negative | Rename `ORG-EMPTY` to the name of `ORG-DUP` with different letter case. Then rename it with a case-only change of its own name. Then save the same name again. | The first case is refused with **An organization with that name already exists.** The case-only change succeeds. The same-name save is a successful no-op. |
| S5-ORG-11 | P0 | Functional | As `SUPER`, open `ORG-EMPTY`. Click **Remove organization**. Confirm. | The dialog title is **Remove `<name>`?**. The description names the link check. The button reads **Removing…** during the request. The app returns to the list and shows **`<name>` was removed.** |
| S5-ORG-12 | P0 | Negative | Open `ORG-LINKED`. Click **Remove organization**. | The description says **This organization still has linked sites and cannot be removed.** The confirm button is disabled. The organization and its links remain. |
| S5-ORG-13 | P1 | Negative | Use an organization with no visible sites but one linked administrator, certification type or work party. Confirm removal. | The server returns 409 with **This organization still has linked sites, administrators, certification types, or work parties.** The dialog stays open with an alert. Cancel closes it. |
| S5-ORG-14 | P1 | Functional | Open the removal dialog. Click **Cancel**. Repeat with the X or Escape. | No DELETE request is sent. The detail page stays open. Focus returns to **Remove organization**. |
| S5-ORG-15 | P1 | Data | In an isolated copy, remove the last remaining organization. Open `/v2/org/sites`. | The list shows **There are no organizations yet.** The site page shows **There are no organizations to link to a site.** No picker or form shows. |
| S5-ORG-16 | P1 | Negative | Open the detail URL of a removed organization. | **The organization did not load** and **Organization not found.** show. No stale detail shows. |
| S5-ORG-17 | P0 | Permission | As `ADMIN` without the flag, as `STEWARD`, as `UNAPPROVED` and with a personal access token, call `PATCH` and `DELETE` on an organization. | Each call returns 403. `ADMIN` gets **Only a Super-User can change an organization.** The steward and unapproved cases get **Only an organization admin can do this.** or **Your account is awaiting admin approval.** The token case is refused. |
| S5-ORG-18 | P1 | API | Call `GET /api/v1/org/organizations/{id}` with an invalid ID and a missing ID. | **Enter a valid organization ID.** and **Organization not found.** show. The detail response includes archived sites and `canManage`. |
| S5-ORG-19 | P1 | Data | Use an organization with more than 1,000 rows in the list read. Open the list. | The list reads all pages. Every organization shows one time. |
| S5-ORG-20 | P1 | Data | Apply the migrations a second time. Read the organization rows. | The functions are replaced without error. No organization row changes. |
| S5-ORG-21 | P1 | Negative | Send malformed JSON, a name of the wrong type, a missing organization and a request on a server without the rename function. | **The body must be JSON.**, **Enter an organization name.**, **Organization not found.** and **Organization renaming is unavailable on this server.** show. No row changes on a failure. |
| S5-ORG-22 | P1 | Data | Remove the organization that the site picker uses. Open `/v2/org/sites`. | The picker falls back to the first organization that still exists. Adding a site refreshes the organization detail. |
| S5-ORG-23 | P2 | A11y | Use only the keyboard. Search, open a detail, rename, cancel and remove. Use a screen reader. | Focus is visible. The removal dialog focuses **Cancel**. The error messages are announced. The action group has the name **Manage organization**. |
| S5-ORG-24 | P2 | Responsive | Open the list and detail at 375 px with a long organization name. | The text wraps. The actions stay reachable. No horizontal page scroll. |
| S5-ORG-25 | P0 | Docs | Check the migration record, the handoff run and the Cypress result. | **Blocked** until the handoff deployment check and the Cypress run are recorded. Frank’s decision on linked organizations is still pending. |
| S5-ORG-26 | P2 | Docs | Compare the 403 text in `docs/api-documentation.md` with the application. | Record the singular and plural message difference. The behavior is correct. The documentation text is a follow-up. |

### 7.11 Work order condition retention — PR #542

**Branch:** `fix/retain-work-order-conditions`
**Routes:** `/v2/org/conditions`, `/v2/org/work-orders`
**Roles:** approved Admin; approved Steward for refusal cases
**Automated evidence:** Section 6.2, row 7.11. Jest covers the conditions form and the work order
page. The four Cypress specs are Blocked for an agent.

**Preconditions:**

- Apply no migration for this section.
- `SITE-ACTIVE` has two unresolved conditions that are not linked to a work order.
- `SITE-ACTIVE2` has one unresolved condition.
- Have one condition that is already linked and one that is resolved.
- Use a disposable local database. The browser specs change data.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-WO-01 | P0 | Functional | As `ADMIN`, open `/v2/org/conditions`. Select two conditions. Click **Create work order (2)**. | `/v2/org/work-orders?site=<site>&conditions=<id,id>` opens. The form shows the site and both selected conditions. |
| S5-WO-02 | P0 | Functional | Complete the required fields. Click **Save work order**. Open the conditions page. | **Work order #`<n>` saved.** shows. One order exists with both conditions. Each condition shows **Status: In work order** and **Work order #`<n>`**. |
| S5-WO-03 | P0 | Functional | Throttle the conditions read to Slow 3G. Open the form with two conditions in the URL. | **Loading conditions.** shows. **Save work order** is disabled while the read is pending. The draft text and date remain. After the read, both checkboxes are checked and Save is enabled. |
| S5-WO-04 | P0 | Negative | Block the conditions read with selections in the form. Click **Try again**. | **Conditions did not load** shows. The draft and selected IDs remain. Save is disabled. The retry keeps the checks. After the retry succeeds, Save is enabled. |
| S5-WO-05 | P1 | Functional | Block the conditions read with no selections. Complete the order. Save. | The order saves with no conditions. The read failure does not block an order that has no condition selection. |
| S5-WO-06 | P1 | Negative | Select condition `#12`. Remove or resolve it in the database. Reload the form. | An alert reads **These conditions are no longer available to link: #12.** **Save work order** is disabled. **Remove unavailable selections** removes only `#12`. A valid selection stays checked and can be saved. |
| S5-WO-07 | P1 | Functional | After a failed read with two selections, click **Try again** and let it succeed. | Save stays disabled during the retry. After the retry, both checkboxes are checked and Save is enabled. One request saves both IDs. |
| S5-WO-08 | P1 | Data | Wait 30 seconds after the conditions load with a saved cache. Reopen the form or select the same site again so the cached list refreshes. Save with a selection. | The cached data expires. The form shows **Loading conditions.** and disables Save while the refresh is pending. It does not save on stale data. |
| S5-WO-09 | P0 | Negative | Select conditions from `SITE-ACTIVE` and `SITE-ACTIVE2`. Save. | The server refuses the combination. The message names the two sites and says that one work order covers one site. No second order is created. The conditions stay unlinked. |
| S5-WO-10 | P1 | Negative | Try to link a resolved condition, an already-linked condition and a missing condition. | **Condition #`<id>` is already resolved.**, **Condition #`<id>` is already in work order #`<n>`.** and **Condition #`<id>` was not found.** show. No order is created. |
| S5-WO-11 | P1 | Data | While the save is in progress after it reads the eligible conditions, review or resolve one selected condition, or link it to a different order. | The server returns 409 with **A condition changed while saving the work order. Nothing was saved.** The new order is deleted. Any conditions it linked return to their prior status. The other request’s changes stay. |
| S5-WO-12 | P1 | Negative | Save with no site, no **What to do**, a past target date and −1 estimated hours. | **Choose a site.**, **Enter what to do.**, **The target date is in the past.** and **Enter 0 or more hours.** show. The draft stays in the form. |
| S5-WO-13 | P1 | Functional | Change **Order type** from **Repair** to **Standing inspection** and back. Then send a standing order with repair fields through the API. | The repair fields and the condition selection clear in the form. The API refuses the repair fields with **A standing inspection order has no target date, asset, hours, skills or linked conditions.** |
| S5-WO-14 | P1 | Functional | Select conditions and an asset. Change the site. | The conditions and the asset clear. The site error clears. |
| S5-WO-15 | P1 | Data | Put invalid values in the URL `conditions` parameter. Select more than 50 condition IDs. | Invalid values are ignored. The server keeps at most 50 IDs and removes duplicates. |
| S5-WO-16 | P1 | Functional | Save a standing inspection order. Read the success message and the form. | **Standing inspection order #`<n>` saved.** shows. The text fields and conditions clear. The site stays selected. |
| S5-WO-17 | P1 | Permission | Log in as `STEWARD`. Open `/v2/org/work-orders` and `/v2/org/conditions`. | The admin API returns 403 with **Only an organization admin can do this.** The pages show their load error states. No order is created. |
| S5-WO-18 | P2 | A11y | Use only the keyboard on the condition list and the form. Use a screen reader. | The condition checkboxes are reachable. The loading and error states are announced. The focus ring uses the native `:focus-visible` style. |
| S5-WO-19 | P2 | Responsive | Open the form at 375 px with a long condition label. | The label wraps. Save stays reachable. No horizontal page scroll. |
| S5-WO-20 | P0 | Docs | Check the six browser specs and the map filter and site picker specs. | **Blocked** until a human runs the six browser specs on disposable local fixtures and records each result. A Jest pass does not replace the browser result. |

### 7.12 Membership terms acceptance status — PR #543

**Branch:** `fix/526-terms-acceptance-status`
**Routes:** `/v2/me`, `/terms?from=/v2/me`
**Roles:** approved Member, Steward or Admin for own terms; unapproved user for refusal cases
**Automated evidence:** Section 6.2, row 7.12. Jest covers the terms status and the clock boundary.
The client decision (S5-TERM-15) is Blocked.

**Preconditions:**

- Apply no migration for this section.
- `MEMBER` has no acceptance for the current Edmonton year.
- Prepare a second person with an acceptance for the previous Edmonton year only.
- Set the test clock to these values for the boundary cases:
  - `2027-01-01T03:00:00Z`. Edmonton is still in 2026.
  - `2027-01-01T08:00:00Z`. Edmonton is in 2027.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-TERM-01 | P0 | Functional | Log in as `MEMBER`. Open **You > Membership**. | The region has the name **Membership terms**. The heading is **Accept this year’s terms**. The text is **Accept the 2026 membership terms after reading them.** **Read the terms** and **Accept** are present. |
| S5-TERM-02 | P0 | Functional | Click **Read the terms**. Open `/terms?from=/v2/me`. Return to `/v2/me`. Click **Accept**. | The terms page opens. After **Accept**, the button is disabled with a spinner. The toast **Thank you. Your membership terms are accepted.** shows. The heading becomes **2026 membership terms accepted**. The text becomes **Accept again when 2027 begins in Edmonton.** The Accept button is absent. |
| S5-TERM-03 | P0 | Data | After acceptance, reload the page and sign out. Sign in again. | The accepted state persists. The database has one row for the person and the current year. |
| S5-TERM-04 | P1 | Negative | Make the save fail. Click **Accept**. | The alert shows the error, or **The terms were not accepted. Try again.** **Accept** stays visible and enabled. No accepted heading shows. |
| S5-TERM-05 | P0 | Data | Set the clock to `2027-01-01T03:00:00Z`. Open the profile of a person with a 2026 acceptance. | The accepted 2026 state shows. The text names 2027 as the next acceptance year. |
| S5-TERM-06 | P0 | Data | Set the clock to `2027-01-01T08:00:00Z`. Open the same profile without a network reload of the cached data. | The cached 2026 acceptance does not count. **Accept** and **Accept the 2027 membership terms after reading them.** show. No accepted heading shows. |
| S5-TERM-07 | P1 | Negative | Call the acceptance action a second time for the same year. | The server returns the duplicate message **The terms for 2026 are already accepted.** Only one row exists. |
| S5-TERM-08 | P1 | Negative | Use an unapproved account. Use an approved account with no linked person. | **Sign in with an approved account to use this.** and **Your account is not linked to a person yet.** show. No acceptance row is created. |
| S5-TERM-09 | P1 | Negative | Block the profile read. Reload **You**. | **Your membership did not load** shows with the server message and **Try again**. A 401 case shows **Sign in**. |
| S5-TERM-10 | P1 | Data | Open another person through `?person=<id>`. | The **Membership** section does not show for another person. The terms region is absent. |
| S5-TERM-11 | P2 | A11y | Accept the terms with the keyboard and a screen reader. | **Read the terms** and **Accept** are reachable. The focus ring is visible. The success toast is announced. After the button disappears, focus moves to the accepted heading. |
| S5-TERM-12 | P2 | Data | Check the contrast of the pending and accepted text in light and dark mode. | The documented ratios hold: 5.40:1 in light mode and 6.33:1 in dark mode. |
| S5-TERM-13 | P2 | Responsive | Open **You > Membership** at 375 px. | The heading, text, link and button wrap. No horizontal page scroll. |
| S5-TERM-14 | P1 | Regression | Check the onboarding and access-request terms. | They stay separate from the annual membership terms. A change in this section does not change the onboarding flow. |
| S5-TERM-15 | P0 | Docs | Check the client decision for AT3. | Record **Blocked** until Frank confirms the repeat-acceptance policy. The PR shows the current annual policy only. |

### 7.13 Site priority score form — PR #550

**Branch:** `fix/site-priority-form`
**Routes:** `/detail/<namesite>`, `/v2/sites/<slug>`
**Roles:** approved Admin for scoring; approved Steward for read-only cases
**Automated evidence:** Section 6.2, row 7.13. Jest covers the form and the priority rules. The real
database save (S5-PRI-20) and the browser cases are Blocked for an agent.

**Preconditions:**

- Apply no migration for this section.
- `SITE-ACTIVE` has saved scores: Abuses 2, Biological imperatives 3, Time since the last visit 5. The saved date is more than one year ago.
- `SITE-NEW` has no scores.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PRI-01 | P0 | Functional | Open `SITE-ACTIVE` as `ADMIN` on the classic page and on the v2 page. Read the header. | **To-visit priority 10 of 15** shows. The tags **Abuses: 2**, **Biological imperatives: 3** and **Time since the last visit: 5** show below it. The **Scored by `<name>` · `<member number>`** line shows. |
| S5-PRI-02 | P0 | Functional | Open `SITE-NEW` as `ADMIN`. | **To-visit priority not scored yet** shows. No score tags show. The button reads **Score site**. |
| S5-PRI-03 | P0 | Functional | Click **Score site** or **Edit scores** on `SITE-ACTIVE`. Read the form. | The form is named **To-visit priority scores**. The heading is **Score each from 0 (lowest) to 5 (highest)**. The groups are **Abuses**, **Biological imperatives** and **Time since the last visit**. Each group has the values 0 to 5. The saved values are selected. |
| S5-PRI-04 | P0 | Functional | In the form, pick Abuses 2, Biological imperatives 3 and Time since the last visit 5. Read the total after each pick. | The total reads **Total – of 15** until all three scores are picked. After the third pick it reads **Total 10 of 15**. |
| S5-PRI-05 | P0 | Functional | Click **Save scores**. Reload the page. | The button shows **Saving…** during the save. The form closes. **Saved.** shows. The priority and tags update. The new values persist after the reload. |
| S5-PRI-06 | P1 | Negative | Pick only Abuses 2. Click **Save scores**. | Save is enabled. The action sends null for the other two scores. The server returns **Each score must be a whole number from 0 to 5.** The old priority remains. |
| S5-PRI-07 | P1 | Negative | Open the form with no scores. Click **Save scores** with all values empty. | The total reads **Total – of 15**. The server returns **Each score must be a whole number from 0 to 5.** No score row is written. |
| S5-PRI-08 | P0 | Permission | Log in as `STEWARD`. Open `SITE-ACTIVE` on both pages. | The priority and the three tags show. **Score site** and **Edit scores** are absent. The one-year reminder and the **Scored by** line are absent. |
| S5-PRI-09 | P0 | Permission | As `STEWARD`, use the network panel to call `saveSitePriorityScores` with new values. | The call returns **Only an Admin can change the scores.** The saved values do not change. |
| S5-PRI-10 | P1 | Permission | Use `UNAPPROVED` and a signed-out session. Open the site page. | **The to-visit priority could not be loaded.** shows. No edit control shows. |
| S5-PRI-11 | P1 | Functional | Open `SITE-ACTIVE` with scores older than one year as `ADMIN`. Then save new scores. | **These points were saved more than a year ago. Reassess them.** shows before the save. It is absent after the save. The new saved date is stored. |
| S5-PRI-12 | P1 | Functional | Open a site with scores younger than one year. Open the same site as `STEWARD` with old scores. | The reminder is absent in the first case. It is absent for the steward in the second case. |
| S5-PRI-13 | P1 | Functional | Open the form. Change values. Click **Cancel**. Reopen the form. | The saved view returns. The reopened form shows the saved values, not the cancelled draft. |
| S5-PRI-14 | P1 | Negative | Double-click **Save scores**. Click **Cancel** during the save. | Only one save request runs. A cancel during the save does not abort the request. Record the final state: the save may complete and update the priority after the form closes. |
| S5-PRI-15 | P1 | Negative | Use the network panel to send an invalid site ID and a deleted site ID. | **Invalid site.** and **That site does not exist.** show. No score row is written. |
| S5-PRI-16 | P1 | Data | Save a full score set. Read the score row in the database. | The row stores the three scores, the saved time and the caller ID. The priority is the sum of the three scores. |
| S5-PRI-17 | P2 | A11y | Use only the keyboard. Tab to the radio groups. Use the arrow keys. Use a screen reader on the total. | Native radios work with the arrow keys. The picked value has a visible focus ring. The total is in a polite live region. The form has a clear name. |
| S5-PRI-18 | P2 | Responsive | Open both site pages at 1280 px and 375 px. | The form is readable. There is no sideways scroll. The total and the Save button are visible. |
| S5-PRI-19 | P2 | Docs | Compare the Admin Guide with the form. | The guide says the total shows as you pick. The form shows **–** until all three are picked. Record the difference. The guide image alt text says Save and Cancel, but the button is **Save scores**. |
| S5-PRI-20 | P1 | Data | Check the persistence case on a real database. | The Jest tests mock the server and the database. Run one real save and one real read. A failure here is a defect, not a Pass from the mock tests. |

### 7.14 Reason for archiving a report — PR #556

**Branch:** `feat/add-reason-for-archive`
**Routes:** `/v2/sites/<slug>`, `/v2/reports/[id]`, `/v2/reports` (Archived), `/admin/sites/[id]`, `/admin/reports/archived`
**Roles:** approved Admin; approved Steward, unapproved admin and signed-out user for refusal cases
**Automated evidence:** Section 6.2, row 7.14. Jest covers the archive action, the note read and both
dialogs. The migration, rollback and real-reload cases are Blocked for an agent.

**Preconditions:**

- Apply migration `20261123000000_add_report_archive_notes.sql`.
- Use one active report with inspection number `2026-041` and one report without an inspection number.
- Use one report that is already archived.
- Prepare a 2,000-character reason and a 2,001-character reason.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-ARC-01 | P0 | Functional | As `ADMIN`, open a report on `/v2/sites/<slug>`. Click **Manage**. Read the archive row. | The row is **Archive report** with the hint **Take it out of the history. You can restore it.** |
| S5-ARC-02 | P0 | Functional | Click **Archive report**. Read the sheet. | The title is **Archive `<name>`?**. The description names the site and says that the answers and photos are kept. The ledger shows **Answers kept** and **Photos kept**. |
| S5-ARC-03 | P0 | Functional | On `/admin/sites/[id]`, click **Archive** on a report card. Read the dialog. | The heading is **Archive Site Inspection Report**. The prompt names the report and the site. The impact shows **`<n>` answers will be preserved** and **`<n>` images will be preserved**. |
| S5-ARC-04 | P0 | Functional | In both dialogs, read the reason field and the buttons. | The label is **Reason for archive (optional)**. The field is a multiline textarea. The buttons are **Cancel** and **Archive report** or **Archive Report**. The field is not required. |
| S5-ARC-05 | P0 | Functional | Archive a report with an empty reason. Open the Archived list. | The report is archived. The reason field accepted the empty value. The archived row has no **Reason for archive** block and no **Recorded by** line. |
| S5-ARC-06 | P0 | Data | Archive a report with exactly 2,000 characters. Archive another with 2,001 characters by a paste. | The browser accepts 2,000 characters. The 2,001-character paste is cut to 2,000 or refused by `maxLength`. The server also rejects a 2,001-character request with **The archive reason must have 2000 characters or fewer.** |
| S5-ARC-07 | P1 | Data | Archive with a reason of only spaces, tabs and newlines. | The text is trimmed to null. The report is archived. No note row and no empty block are created. |
| S5-ARC-08 | P1 | Data | Archive with a reason that has spaces around it and a line break inside it. | The outer spaces are trimmed. The internal line break stays. The archived list shows the same text with the line break. |
| S5-ARC-09 | P0 | Functional | Open the Archived list on `/admin/reports/archived` and in the v2 **Archived reports** sheet. | Each row with a note shows **Reason for archive**, the reason text, and **Recorded by `<authorName>` on `<date and time>`**. |
| S5-ARC-10 | P0 | Functional | Archive a report with a note. Restore it. Archive it again with no note. Open the Archived list. | The second archive has no note block. The note from the first archive is not shown. |
| S5-ARC-11 | P0 | Data | Archive with a note. Check the database and the archived report read. | One RPC writes the archive and the note in one transaction. The note stores the report ID, archive time, reason, author ID and author name. A failed note insert rolls back the archive. |
| S5-ARC-12 | P1 | Functional | Start an archive with a note. Read the controls during the save. | The reason field, confirm button, Cancel and close control are disabled. The label reads **Archiving...** on the classic page and **Archiving** on v2. |
| S5-ARC-13 | P0 | Negative | Make the archive fail after the sheet opens. | The sheet stays open. The error shows. The reason stays. The report stays in the site list. Retry sends the same reason. The fallback is **The report was not archived. Try again.** on v2 and **Failed to archive report** on the classic page. |
| S5-ARC-14 | P1 | Negative | Block the impact read. Open the archive dialog in both interfaces. | The classic dialog shows **Failed to load report details** or the server error. The v2 sheet shows **The report details didn’t load. Close and try again.** The confirm button is disabled. |
| S5-ARC-15 | P0 | Permission | Log in as `STEWARD`, as `UNAPPROVED` and as a signed-out user. Try to archive and to read the Archived list. | The controls are absent. The server returns **Only approved admins can manage reports.** A user whose `user_metadata.role` is `admin` but whose `app_metadata.role` is `steward` is also refused. |
| S5-ARC-16 | P1 | Permission | As `STEWARD`, open `/admin/reports/archived`. | **Access Denied** and **You need admin privileges to access this page.** show. **Go to Home** goes to `/sites`. |
| S5-ARC-17 | P1 | Negative | Archive with an invalid report ID and an already archived report. | **A valid report ID is required.** and the database message **Site Inspection Report `<id>` is already archived** show. The report is not archived two times. |
| S5-ARC-18 | P1 | Data | Use the reason `<script>Duplicate report</script>`. Archive. Open the Archived list. | The text shows as plain text. No script element is created. The browser does not run the script. |
| S5-ARC-19 | P0 | Data | Archive a report. Check the site page, the gallery and the Answers tab. | The report leaves the normal report list and the gallery. Its answers and images remain in the database and are available after a restore. |
| S5-ARC-20 | P1 | Negative | Send a number, an object and an array as the reason through the network panel. | **The archive reason must be text.** shows. No archive occurs. |
| S5-ARC-21 | P2 | A11y | Use only the keyboard in both dialogs. Use a screen reader. | The reason field has a clear label. Tab reaches it. Enter adds a line. The v2 sheet starts with focus on **Cancel**. The reason and the archived note are read in order. |
| S5-ARC-22 | P2 | Responsive | Open the reason field and a 2,000-character note at 375 px. | The text wraps. The buttons stay reachable. No horizontal page scroll. |
| S5-ARC-23 | P0 | Docs | Check the migration record, the transaction rollback, the grant checks and a real database reload. | **Blocked** until the migration is applied by hand and the database checks are recorded. A mock-only pass is not sufficient. |
| S5-ARC-24 | P2 | Docs | Read the Admin Guide archive steps. | The current guide does not mention the optional reason, although the project plan says that the user guide was updated. Record the documentation gap. |

### 7.15 Profile details save guard — PR #557

**Branch:** `fix/save-biography-edits-without-leaving-field`
**Routes:** `/v2/me`
**Roles:** approved Member, Steward or Admin for own profile
**Automated evidence:** Section 6.2, row 7.15. Jest covers the save guard, the refresh state and the
slow reads. The human slow-network browser run (S5-PROF-17) is Blocked.

**Preconditions:**

- Apply no migration for this section.
- `MEMBER` has a linked person, a saved biography and a saved emergency phone.
- Remove one required detail to show the missing-details banner. Example: Street address.
- Use a slow network profile. Use DevTools network throttling or a proxy.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-PROF-01 | P0 | Functional | Log in as `MEMBER`. Throttle the network. Open **You**. Read the membership header and the missing-details banner. | Two **Edit my details** buttons are present when a required detail is missing. Both are disabled while the profile or the custom fields load. **Loading saved details…** shows once in a status region. |
| S5-PROF-02 | P1 | Negative | Click both disabled **Edit my details** buttons while the status shows. | No dialog opens. The buttons do not react to Enter or Space. |
| S5-PROF-03 | P0 | Functional | Wait for the load. Open **Edit my details**. Change the last character of the biography. Press Tab, then **Save changes**. Reload and reopen the editor. | **Your details were saved.** shows. The sheet closes. Both buttons become disabled during the refresh. **Loading saved details…** shows. After the load, the note can be reopened and the last character is saved. |
| S5-PROF-04 | P0 | Functional | Save the emergency phone. Wait for the refresh. Reopen the editor without a page reload. | The new phone shows. The biography is unchanged. |
| S5-PROF-05 | P1 | Data | Reopen the editor. Change the nickname only. Save. Reopen again. | The nickname changes. The saved biography and phone do not change. |
| S5-PROF-06 | P1 | Negative | Set DevTools to Offline. Change the biography. Click **Save changes**. | The sheet stays open. The typed biography and phone remain. The alert shows the network or server error. No profile refresh runs. Restore the network and save again. The retry saves the typed values. |
| S5-PROF-07 | P1 | Negative | After a save, make the profile refresh fail. | **Your membership did not load** shows with the error and **Try again**. No **Edit my details** button shows. A retry loads the saved biography, not an old draft. |
| S5-PROF-08 | P1 | Functional | Make the custom-fields read slow while the profile is loaded. Open **You**. | The edit button stays disabled until the custom fields finish. If the custom-field read fails, **T-shirt size did not load** shows with a retry. |
| S5-PROF-09 | P1 | Functional | Open the editor. Type a biography draft. Upload a photo in the same editor. | The photo saves immediately and refreshes the profile. The editor stays open. The draft remains. No profile update runs for the biography. |
| S5-PROF-10 | P1 | Data | Use the cache hook with a slow refresh. | The old data stays visible during the refresh. A failed refresh sets the error and ends the refresh state. A retry sets the refresh state again. A successful retry shows the saved data. |
| S5-PROF-11 | P1 | Functional | As an admin, open `/v2/me?person=<other id>`. | The **Membership** section and the **Edit my details** buttons do not show for another person. |
| S5-PROF-12 | P0 | Permission | As `MEMBER`, change the membership type. Then change the first and last names and save. Check the merged rule from PR #520 and PR #557. | The membership type stays read-only. The name behavior must match the merged rule. PR #520 lets a member edit first and last names. The PR #557 branch refuses them with **Only an admin can change first, last and other names. You can change your display name.** Record the actual result. A conflict between the two PRs is an S2 defect. |
| S5-PROF-13 | P1 | Negative | Save a 501-character biography, an invalid email, a GIF photo and a 6 MB photo. Clear a required detail. | The existing messages show: **The biography must be 500 characters or fewer.**, **Enter a valid email address, like name@example.com.**, **Choose a JPEG, PNG or WebP photo.**, **The photo must be 5 MB or smaller.** and **Email is required.** No invalid value saves. |
| S5-PROF-14 | P1 | Functional | Read the missing-details banner and a blank detail. | **Your profile is missing: `<list>`** shows. A blank detail shows **Not set**. |
| S5-PROF-15 | P2 | A11y | Use only the keyboard and a screen reader on the loading status and the dialog. | **Loading saved details…** is announced once. Disabled buttons cannot be activated. The dialog keeps focus. The save spinner has a name. |
| S5-PROF-16 | P2 | Responsive | Open `/v2/me` and the editor at 375 px. | The two buttons and the banner wrap. The dialog is usable. No horizontal page scroll. |
| S5-PROF-17 | P0 | Docs | Check the browser record for the slow-network case. | The PR body says the browser check passed. The project plan says the browser check is pending. **Blocked** until one human slow-network browser run is recorded. Do not mark it Pass from Jest. |

### 7.16 Week 12 client slides — PR #544

**Branch:** `docs/november-20-sapaa-meeting`

This pull request changes documentation only. It adds the week 12 slides and the speaker scripts.
It does not change the application, the API, the database or the tests.

**Automated evidence:** none. This section is documentation only. Run the docs build in 6.1.

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-DOC-01 | P2 | Docs | Open the four files in `docs/meetings/week12/`. Compare each script with its deck. | The PPTX files open. Each script matches the slides in its deck. The text uses the approved project names and dates. |
| S5-DOC-02 | P2 | Docs | Build the documentation site. Open the week 12 page. | `mkdocs build --clean` passes. The files are available in the repository. An application test is not necessary. |

### 7.17 Cross-cutting checks

Run these cases after the section cases. They check the release as one system.

**Automated evidence:** run the full Jest suite, the type check and the lint command in 6.1. The
permission matrix, the smoke path and the browser cases are manual.

#### 7.17.1 Permission matrix

| Action | Allowed role | Refused role | Section |
| --- | --- | --- | --- |
| Open People, Accounts or Manage | Approved Admin | Steward, unapproved admin, signed-out | 7.1, 7.5 |
| Rename or remove an organization | Approved Admin with the Super-User flag | Ordinary Admin, Steward, signed-out | 7.10 |
| Open the person merge preview | Super-User | Ordinary Admin | 7.1 |
| Archive a report and read the reason | Approved Admin | Steward, unapproved admin, signed-out | 7.14 |
| Delete a site and retry photo cleanup | Approved Admin | Steward, signed-out | 7.2 |
| Export a disabled report by PDF | Approved Admin | Steward | 7.7 |
| Score the to-visit priority | Approved Admin | Steward | 7.13 |
| Upload or read GPX tracks | Approved Steward or Admin | Member, unapproved, signed-out | 7.3 |
| Edit an asset or change a work order status | Organization Admin | Steward | 7.4 |
| Accept the annual terms | Own approved account | Unapproved account, no linked person | 7.12 |
| Edit own details | Own approved account | Another person, unapproved account | 7.15 |
| Add a site to an organization | Approved Admin | Steward | 7.9 |
| Link conditions to a work order | Approved Admin | Steward | 7.11 |
| Add reports on inactive sites | Approved Admin | Steward, personal access token | 7.5 |

#### 7.17.2 Cross-cutting cases

| ID | P | Type | Steps and data | Expected result |
| --- | --- | --- | --- | --- |
| S5-X-01 | P0 | Permission | Use each account in Section 4. Open each admin route in the matrix. | Each account gets the allowed result or the named refusal. No account sees data above its role. |
| S5-X-02 | P0 | Permission | Sign out. Open `/v2/admin/people`, `/v2/manage`, `/v2/admin/accounts`, `/admin/dashboard`, `/v2/org/work-orders`. Call one API in each area. | Each page redirects to `/login` or shows the access guard. Each API returns 401 or a redirect. No data returns. |
| S5-X-03 | P0 | Permission | Use `UNAPPROVED` with an admin role. Open every admin route. | No admin data returns. Each page shows the allowed guard text. The server refuses every admin action. |
| S5-X-04 | P1 | Data | Use `ADMIN2` from organization 2. Open the organization sites, organization detail, site lists, certification types and work parties. Compare the result with the G02 and G05–G07 rows in `docs/poc-client-requirements.md` (lines 111–116) and with section 11 of `docs/sapaa-dev-production-deployment.md` after PR #520 merges. | The behavior matches the documented state. Certification types, work parties and certificate reviews use the organization. Sites, members, reports, photos and tracks are shared. One organization’s admin can read another organization’s shared records. Record this as the known G05 and G06 gap, not as a new regression. |
| S5-X-05 | P1 | Security | Use the network panel to repeat each server action without a session and with a lower role. | The caller check runs before any service-role read or write. A refusal does not return partial data. |
| S5-X-06 | P1 | Security | Put `<script>alert(1)</script>` in a site name, an organization name, a person name, a photo note, a work order description and an archive reason. | Each value shows as text. No script runs. No element is created from the input. |
| S5-X-07 | P1 | Data | Use the maximum input for each field. Then use one character more. | The maximum value saves. The larger value is refused or cut at the documented limit. Test 2,000 archive characters, 50 MB GPX, 200-character names, 500-character biography and 2,000-character notes. |
| S5-X-08 | P1 | Negative | Set DevTools to Offline. Submit one form in each section. | The form keeps the entered values. A clear error shows. Restore the network and submit again. The retry succeeds with the same values. |
| S5-X-09 | P1 | Data | Open the same record in two tabs. Change it in both tabs. Save. | The app reports the conflict or applies one change. It does not create a cycle, a duplicate or a silent overwrite. |
| S5-X-10 | P1 | Data | Use an inactive site, an archived site and a deleted site. Try each action that names a site. | Each action is refused with a clear message. No orphan record is created. |
| S5-X-11 | P1 | Functional | Open each new list with zero rows. | Each list shows its documented empty text. No error or blank panel shows. |
| S5-X-12 | P2 | A11y | Use only the keyboard on each new dialog and sheet. | Tab order follows the visual order. Escape closes a non-busy dialog. Focus returns to the opening control. Focus does not go behind the dialog. |
| S5-X-13 | P2 | A11y | Use a screen reader on each loading, success and error message. | Each message is announced one time. The message type is clear. The focus does not jump without a reason. |
| S5-X-14 | P2 | Responsive | Open each new page and dialog at 375 px. | No horizontal page scroll. The primary action is reachable. Long text wraps. |
| S5-X-15 | P2 | A11y | Set the browser zoom to 200%. Check the new screens in light and dark mode. | No text is cut. The controls stay usable. The contrast meets the recorded ratios. |
| S5-X-16 | P1 | Data | On a separate disposable local database copy (not the single-apply release setup record), apply the six migrations in Section 3.1 in one run and then apply each file one more time. | The first run has no error. The repeat run has no unexpected change. Existing rows stay. Record the result of each file. |
| S5-X-17 | P1 | Regression | Run the smoke path: sign in; open Sites; open a site; open Reports; open the map; open People; open Accounts; open Manage; open work orders; open conditions; open organization sites. | Each page loads. The existing data shows. No new console error appears. The core actions from Sprint 4 still work. |
| S5-X-18 | P1 | Functional | Use a filter or a tab, then reload, use Back and use Forward. Copy a filtered URL and open it. | The filter state stays in the URL. Back and Forward restore the correct state. The copied URL opens the same state. |
| S5-X-19 | P2 | Docs | Compare each changed API message and field with `docs/api-documentation.md`. | The names and the behavior agree. Record each difference as a docs defect. |
| S5-X-20 | P0 | Security | Check the test target. Check the storage bucket and the database URL. | The target is local or isolated. No request goes to production. No production data or secret is in a screenshot, a log or a defect. |
| S5-X-21 | P0 | Data | Merge check: as `MEMBER`, open **Edit my details**. Read the sheet description. Change the first and last names. Save. Open the People profile. | The merged app has one rule. The description, the client and the server agree. PR #520 and PR #557 disagree in their branches. Resolve the conflict before release. |
| S5-X-22 | P0 | Data | Merge check: open `/v2/me`. Read the **Membership** section. Use **Edit my details**. Then check the terms status and the edit-details guard on the same page. | PR #520, #543 and #557 all change the `/v2/me` area. After the merge, the terms status, the edit buttons and the saved-details guard all work together. A missing feature is an S2 defect. |

## 8. Exit criteria and sign-off

### 8.1 Exit criteria

A release candidate passes when all these items are true:

1. Every P0 case has a Pass result.
2. Every P1 case has a Pass result, or an approved and recorded waiver.
3. No open defect has severity S1 or S2.
4. Every blocked case has a named owner and a decision.
5. A human applies and records all six migrations on the release database.
6. The role matrix from Section 7.17.1 passes with the release accounts.
7. The smoke path from Section 7.17.2 passes on the release target.
8. The release target SHA matches the SHA in the test record.
9. Each row in Section 6.2 has a recorded command, a result and the evidence path.

### 8.2 Known blocked items

These items need a client answer, a manual database step, or a human browser run. Do not mark
them Pass from a unit test.

| Item | Owner | Needed evidence | Section |
| --- | --- | --- | --- |
| #524 AT3 and the ~3,109 figure | Frank and the Admin owner | Confirmed filters and a read-only production count | 7.5 |
| F004a production retest | Frank and the PDF owner | The original site selection, date range and report examples | 7.7 |
| #526 repeat-acceptance policy | Frank | A written decision on annual acceptance | 7.12 |
| Site delete schema | Green reviewer | Signed schema review and a manual migration record | 7.2 |
| GPX visit migration and read flow | Human DBA and QA | Applied migration and one browser upload and read | 7.3 |
| Asset edit visual and browser run | QA | Screenshots, contrast check, Cypress edit cases and the deployed check | 7.4 |
| Organization handoff and browser run | QA and the org owner | Handoff environment check, Cypress result and Frank’s link decision | 7.10 |
| Work order browser specs | QA | Six browser specs on disposable local fixtures | 7.11 |
| Profile slow-network browser check | QA | One human slow-network run | 7.15 |
| Archive migration and browser run | DBA and QA | Applied migration, rollback check, grant check and a real reload | 7.14 |
| #502 email delivery | Admin owner | A real test inbox and the Supabase SMTP settings | 7.1 |
| #503 fallback label, #504 visibility, T01 Reject placement | Frank | Written answers | 7.1 |
| #436 API-token smoke test | API owner | One Admin token smoke test on the isolated database | 7.1 |
| Priority real database save | QA | One real save and one real read of the three scores | 7.13 |
| Review of PR #544 slides | Team | Checked deck and script pair | 7.16 |

### 8.3 Sign-off

| Role | Name | Decision | Date | Notes |
| --- | --- | --- | --- | --- |
| QA lead |  | Pass / Fail |  |  |
| Web app owner |  | Pass / Fail |  |  |
| Security reviewer |  | Pass / Fail |  |  |
| Product owner |  | Pass / Fail |  |  |

A Fail decision names the case IDs and the defect IDs. A Pass decision states the target SHA and
the environment.

## 9. Test order

Use this order to prevent data damage:

1. Section 7.17.1 permission matrix on a freshly seeded database.
2. Section 7.16 documentation checks.
3. Section 7.13 and Section 7.15 on read-mostly accounts.
4. Section 7.1 with the person and account fixtures.
5. Section 7.12 terms, then Section 7.8 accounts.
6. Section 7.5, 7.6 and 7.7 with the report fixtures.
7. Section 7.10 and 7.9 with the organization fixtures.
8. Section 7.11 and 7.4 with the condition and asset fixtures.
9. Section 7.3 with the GPX fixtures.
10. Section 7.14 archive, then Section 7.2 site delete on the disposable data.
11. Section 7.17.2 cross-cutting checks and the smoke path.
12. Reset the database and storage, then repeat any failed case.

Before step 1, run the rows in Section 6.2 that need no database. Record each result. Do not run a
database file against the fixtures that the manual order uses.

Do not run Section 7.2 before Section 7.14 if the same report must be tested in both. Do not run
Section 7.3 or 7.4 on data that Section 7.2 will delete.