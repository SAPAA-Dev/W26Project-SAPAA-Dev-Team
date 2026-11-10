# Requirements Traceability Matrix (Fall 2026)

This page links each acceptance test (AT) in [User Stories](user-stories.md) to the automated tests
that check it. Status is as of **October 13, 2026**, the Sprint 2 release, on `main` at `ceb5188`
(merged in [#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284)). That is `main`
at the October 11 code freeze (`9009d0d`) plus the Sprint 2 fix and follow-up PRs (#253 to #262
and #276). The GitHub release
[`sprint-2`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/releases/tag/sprint-2) was
published on October 13.

Sprint 3 records were updated on **October 27, 2026** after the missing acceptance tests and
Cypress specs were added. The current scope is 14 stories and 50 acceptance tests. US 3.0.4 was removed when
Frank required accounts and sign-in; PR #310 was closed without merge.

Sprint 4 records were updated on **November 3, 2026**, on `sprint-4`. The line numbers in the
test file columns were checked against the test files on `sprint-4`, because many of them no longer
pointed at the test. The Sprint 4 rows are in
[Proof of concept (Sprint 4)](#proof-of-concept-sprint-4) and
[Sprint 4 course stories](#sprint-4-course-stories). The Cypress specs on `sprint-4` still open the
old pages. [PR #355](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/355) moves the map,
search and deactivate specs to the v2 site pages and changes the line numbers of the specs. It is
in review. On November 6, 2026, the US 5.0.6 rows were added on `feat/access-request`. The full
local run passed **2227 tests, 36 skipped, 0 failed** (166 passing suites; the four database
suites skip without a local Supabase).

The combined local close-out run on this Sprint 3 source passed **1895 tests, 36 skipped, 0
failed** (131 passing suites; the four database suites skip without a local Supabase). Type
check and full lint passed. The prior sprint CI run failed the profile query-count and date
tests; the current required CI result is still pending.
The database rule run passed **25 tests** on local Supabase after the merged Sprint 3 migrations.
The export follow-up (#318) passed **38 tests**, including three state-write failure tests.

The browser checks use the real app with local Supabase and local SMTP. The offline check
uses the real browser cache and MapLibre with controlled tile responses. These are local
results, not production acceptance. See [release checks](sprint-3-release.md) for the evidence,
steps, open checks and final CI status. A covered AT does not make the full suite green.

## Export regression checks — issue #358 (November 8, 2026)

The paths in this table are relative to `webapp/`. They supplement the original US 7.0.6
and US 3.0.3 rows. The job and API tests mock Supabase and S3. The rendering tests use the real
PDF renderer with synthetic local reports and one-pixel photos. Each rendered report's ID,
answer and comment is checked. The local fixtures do not establish production performance.

| US / issue | AT or requirement | Tests and evidence | Status |
|---|---|---|---|
| US 7.0.6 | AT1: more than 50 reports complete; failed work reaches a terminal state | `__tests__/app/api/pdf.test.ts`, `__tests__/lib/pdfRendering.test.ts`, `__tests__/lib/exportJobStatus.test.ts`, `__tests__/app/api/pdf-status.test.ts`, `__tests__/components/PdfJobStatus.test.tsx` | Jest pass, success and failure; deployed retest pending |
| US 7.0.6 | AT2: exported answers match the report; a failed read does not make a partial export | `__tests__/lib/pdfRendering.test.ts`, `__tests__/components/queries.exportPaging.test.ts`, `__tests__/lib/pdfDataFetcher.test.ts` | Jest pass, success and failure |
| US 7.0.6 | AT3: Steward bulk export refused; Admin bulk export accepted | `__tests__/app/api/pdf.test.ts` | Jest pass, both callers |
| US 7.0.6 | AT4: stored SIRs stay unchanged on success and failure | `__tests__/lib/processPdfJob.test.tsx` | Jest pass, success and failure; state-write failures included |
| US 3.0.3 | AT1, AT2: ZIP job stays attached to `after()` and recovers abandoned work | `__tests__/app/api/export.test.ts`, `__tests__/lib/processExportJob.test.ts`, `__tests__/lib/exportJobStatus.test.ts` | Jest pass, success and failure |
| #358 | A completed download stays available; another user's PDF job stays protected | `__tests__/app/api/pdf-status.test.ts`, `__tests__/components/PdfJobStatus.test.tsx`, `__tests__/app/api/export.test.ts` | Jest pass; ZIP keeps its existing Admin-or-owner rule |
| #358 | Recent exports shows failure or download | `__tests__/components/PdfJobStatus.test.tsx`, `cypress/e2e/pdf_job_status.cy.ts` | Jest pass; Cypress written, not run by agent |
| #444 review | US 7.0.6 AT1: idle polling slows, 401 stops requests, and sign-in resumes the watcher | `__tests__/components/PdfJobStatus.test.tsx` | Jest pass, idle and active jobs, sign-in, sign-out and timer cleanup |
| #444 review | US 7.0.6 AT1, AT4: a recovered list row has the same fields as a normal row | `__tests__/app/api/pdf-status.test.ts` | Jest pass, normal and recovered rows |
| #358 | Identify affected jobs, record their cause, review cleanup, and make a controlled retest | [Recovery procedure](sapaa-dev-production-deployment.md#export-job-recovery-issue-358) | Open; needs owner and deployed evidence |

The full Node 22 run after the #444 review fixes has 2326 passing tests, 40 skipped tests and three failures in unchanged
sprint files: `__tests__/pages/AccessRequest.test.tsx` (the expected body omits `termsVersion`)
and `__tests__/lib/apiV1Reports.test.ts` (two Edmonton midnight checks). The export tests pass.
Issue #358 remains open until the manual evidence above is recorded.

PR #444 review changes also stub the automatic download anchor before the Cypress page loads.
This prevents the fixture URL from replacing the test page while the Download button is checked.
Cypress execution remains a human check.

## How to read this page

- There is one table for each feature area. Each row is one AT of one user story.
- **Test file(s)** are relative to `webapp/`. Jest tests are in `__tests__/`. Cypress (E2E) tests
  are in `cypress/e2e/`. A number after a colon is the line of the test, for example
  `ProfilePage.test.tsx:141`.
- **PR** is the pull request that added or changed the tests and the code of a Sprint 3 AT. "Not
  merged" means the PR of the story is not in `sprint-3`. Rows from earlier sprints show `-`.
- **S/F** tells which scenarios the tests check:

| Value | Meaning |
|---|---|
| S+F | The tests check the success scenario and a failure scenario (error, refusal or invalid input). |
| S | The tests check the success scenario only. |
| F | The tests check a failure scenario only. |
| - | There is no test. |

- **Labelled in test name** tells if the name of a test carries the story and AT number, for
  example `(5.0.4 AT2)` or `US 2.0.6 AT3:`. **Yes** means that a test of the row has the story ID
  and the AT number of the row in its name. **No** means that no test name of the row has that
  label.
- **Status** comes from a full local run of `npm test` on this Sprint 3 source: 131 suites
  passed and 4 skipped, 1895 tests passed, 36 skipped, 0 failed (the database rule suites skip
  without a local Supabase). These are local results.
  GitHub Actions has not run since October 10, because the account's Actions payments failed. CI
  did not run on the commits from `e39cc8f` (PR #243) onward, on any fix branch, or on #284 and
  #285, which were merged with an admin bypass. The last CI run that ran the tests is
  [run 38092728953](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/38092728953)
  on `2cf69c6` (October 10: 96 suites, 1235 tests, all passed). When CI runs again, take the
  status from the CI run of `main` and remove this note.
- **Cypress.** `.github/workflows/e2e.yaml` runs ten specs against a local Supabase on PRs into
  `main` and `release`, and by hand: `logout`, `profile`, `authorized_check`, `add_site`,
  `archive_report`, `deactivate_site`, `map_filter`, `map_site_popup`, `edit_own_report` and
  `password_reset_wrong_code`. The last three are the Sprint 3 specs; they are in the CI list and
  have not been run locally. The Cypress results on this page come from the earlier seven specs
  run the same way on a local machine (local run, October 12, 2026, commit `23aada5`: 7 specs,
  29 tests, 29 passed).
- **Database rules.** `__tests__/db/rls.test.ts` (`npm run test:db`) checks the row level security
  policies and function grants against a local Supabase. Local run, October 12, 2026: 5 tests, 5
  passed. CI does not run it.

| Status | Meaning |
|---|---|
| Pass | Tests for the AT exist and passed. |
| Pass (partial) | Tests passed, but they check only part of the AT. The note below the table tells which part is missing. |
| CI pending | The complete AT passed locally. The merged commit has no CI result yet. |
| Fail | A test for the AT failed. |
| Not run | Only a Cypress or database test checks the AT, and no recorded run of that test exists, so the result is not verified. |
| Not yet tested | No test checks the AT. |

## How to update this page

1. When you add or change a test for an AT, add or change its row here in the same PR.
2. Put the story and AT number in the test name, for example `'shows the steward with a link to their profile (3.0.2 AT3)'`.
3. Use the Fall 2026 story ID. Inherited test names use Winter 2026 IDs with a `W26` prefix (see
   [Inherited story IDs in test names](#inherited-story-ids-in-test-names)).
4. Take the status from the CI run of the merged commit. Do not mark an AT as Pass from a local
   run only. The October 11 status is an exception, because Actions could not run (see above).
5. When a sprint starts, add rows for its stories with the status Not yet tested.

## 1 - People Management

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 1.0.1 | AT1 | A profile shows name, skills, focus area, contact info and inspection count | `__tests__/app/api/profile.test.ts:435`, `__tests__/components/ProfilePage.test.tsx:197,249,267,273`, `__tests__/lib/socials.test.ts` | API, Component, Unit | S+F | Yes | Pass | - |
| US 1.0.1 | AT2 | Open my own profile from the main menu | `__tests__/components/HeaderDropdown.test.tsx:94` | Component | S | Yes | Pass | - |
| US 1.0.1 | AT3 | Open a profile from an inspection on a site page | `__tests__/components/SubmittedBy.test.tsx:11`, `__tests__/lib/steward-actions.test.ts:183` | Component, Unit | S+F | Yes | Pass | - |
| US 1.0.1 | AT4 | Go back to the previous page from a profile | `__tests__/components/ProfilePage.test.tsx:93` | Component | S | Yes | Pass | - |
| US 1.0.1 | AT5 | A reload shows the latest stored values | `__tests__/components/ProfilePage.test.tsx:464` | Component | S | Yes | Pass | - |
| US 1.0.2 | AT1 | A user edits only their own information | `__tests__/app/api/profile.test.ts:487,554`, `__tests__/components/ProfilePage.test.tsx:377`, `__tests__/db/rls.test.ts:56` | API, Component, DB | S+F | Yes | Pass | - |
| US 1.0.2 | AT2 | A request to edit another user's information fails | `__tests__/app/api/profile.test.ts:468`, `cypress/e2e/profile.cy.ts:91`, `__tests__/db/rls.test.ts:65` | API, E2E, DB | F | Yes | Pass | - |
| US 1.0.2 | AT3 | A blank name or email blocks Save and highlights the field | `__tests__/components/ProfilePage.test.tsx:352,364`, `__tests__/app/api/profile.test.ts:522,562`, `__tests__/lib/socials.test.ts:21` | Component, API, Unit | F | Yes | Pass | - |
| US 1.0.2 | AT4 | After Save, the page shows the new values | `__tests__/components/ProfilePage.test.tsx:398,415,464`, `__tests__/app/api/profile.test.ts:506,571` | Component, API | S+F | Yes | Pass | - |
| US 1.0.2 | AT5 | Saved values stay after sign-out and sign-in | `cypress/e2e/profile.cy.ts:64` | E2E | S | Yes | Pass | - |
| US 1.0.2 | AT6 | Added skills and focus areas show on the profile after Save | `__tests__/components/ProfilePage.test.tsx:464`, `__tests__/app/api/profile.test.ts:580` | Component, API | S+F | Yes | Pass | - |
| US 1.0.3 | AT1 | The profile lists previous inspections with site and date | `__tests__/components/ProfilePage.test.tsx:141,161`, `__tests__/app/v2/profileHistory.test.tsx` (1.0.3 AT1) | Component, Page | S+F | Yes | Pass | [#298](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/298), issue [#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332) |
| US 1.0.3 | AT2 | A past inspection opens with its submitted information | `__tests__/components/ProfilePage.test.tsx:132` | Component | S | Yes | Pass | [#298](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/298) |
| US 1.0.3 | AT3 | Hidden answers are not shown to other stewards | `__tests__/components/queries.exportPaging.test.ts:182,208`, `__tests__/app/api/site-images.test.ts:157,193`, `__tests__/pages/SiteDetails.test.tsx:567` | Unit, API, Page | S+F | Yes | Pass | [#298](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/298) |
| US 1.0.4 | AT1 | The aggregates match the user's data (SIR count, activities) | `__tests__/app/api/profile.test.ts` (contribution statistics), `__tests__/components/ProfilePage.test.tsx` | API, Component | S+F | Yes | Pass | [#315](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/315) |
| US 1.0.4 | AT2 | A new report adds 1 to the SIR count | `__tests__/components/ProfilePage.test.tsx:173` | Component | S | Yes | Pass | [#315](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/315) |
| US 1.0.5 | AT1 | A completed active report adds its site's points, even without visible answers. Incomplete reports stay inactive. A successful submit refreshes profile points. | `__tests__/lib/activityPoints.test.ts`, `__tests__/app/api/profile.test.ts`, `__tests__/components/queries.report-writes.test.ts`, `__tests__/pages/SiteInspectionReport.test.tsx`, `__tests__/app/v2/useApi.test.tsx` | Unit, API, Component | S+F | Yes | Pass (local Jest) | - |
| US 1.0.5 | AT2 | Each direct site photo adds 2 points. A deleted photo or a photo with no site earns no points. | `__tests__/lib/activityPoints.test.ts`, `__tests__/app/api/profile.test.ts`, `__tests__/app/v2/profileHistory.test.tsx` | Unit, API, Component | S+F | Yes | Pass (local Jest) | - |
| US 1.0.5 | AT3 | The owner sees the current total and recent contributions with Alberta dates. Other viewers get no point data. A failed profile read shows no point total. | `__tests__/app/api/profile.test.ts`, `__tests__/app/v2/profileHistory.test.tsx`, `__tests__/lib/activityPoints.test.ts` | Unit, API, Component | S+F | Yes | Pass (local Jest) | - |
| US 1.0.6 | AT1 | Skills and focus areas use dropdowns with an "Other" option | `__tests__/components/TagPicker.test.tsx:13,30` | Component | S+F | Yes | Pass | [#308](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/308) |
| US 1.0.6 | AT2 | Typing a skill or focus area suggests similar existing values | `__tests__/components/TagPicker.test.tsx:41`, `__tests__/lib/profileTags.test.ts` | Component, Unit | S+F | Yes | Pass | [#308](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/308) |
| US 1.0.6 | AT3 | An edited skill or focus area shows on the profile after Save | `__tests__/components/ProfilePage.test.tsx:433`, `__tests__/components/TagPicker.test.tsx:94` | Component | S | Yes | Pass | [#308](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/308) |

Notes:

- 1.0.1 AT1: `profile.test.ts` checks the GET response (contact details, 401, 404, 503).
  `ProfilePage.test.tsx` checks that the page shows the details, skills, focus areas and the
  inspection count.
- 1.0.1 AT5 and 1.0.2 AT4: 'shows the saved values again after a reload' saves, unmounts the page,
  mounts it again and checks that it reads the profile from the server. The server response is
  mocked.
- 1.0.2 AT1: PATCH `/api/profile` takes no target id. It writes only the row of the signed-in person
  ('saves contact details for the signed-in person only'). A signed-out request gets 401.
- 1.0.2 AT2: 'writes with the signed-in client so the database applies the rules' depends on row
  level security (RLS) on `people`. The test mocks the database, so it does not prove the refusal.
  `rls.test.ts:65` signs in as a steward against a local Supabase and checks that the update of
  another person's row changes nothing. The Cypress test 'US 1.0.2 AT2: does not let one user
  change another user's profile' checks it end to end. Both passed in the October 12 local run.
- 1.0.2 AT3: the tests check a blank or spaces-only name, a blank contact email (in the page and on
  the server) and the length limit. The red border comes from the `user-invalid:` style, and no
  test checks the style.
- 1.0.2 AT6: 'shows the saved values again after a reload' adds a skill and a focus area, checks
  that the save sends both, and checks that both show after the reload. `profile.test.ts:580`
  rejects more than twelve skills.
- 1.0.3 AT1: `ProfilePage.test.tsx:141` checks the site name and the date of each row, and `:161`
  checks the empty history. `profileHistory.test.tsx` (1.0.3 AT1) loads a profile with twelve rows,
  checks that the first page shows ten, loads the second page, and checks that all twelve rows are
  listed with their site and date. A second test keeps the history listed when the main profile read
  fails, so a failed profile read does not hide the history. The paging tests remain at
  `ProfilePage.test.tsx:312,318,338`.
- #424: `webapp/__tests__/app/v2/profileHistory.test.tsx` checks that inspection history starts on
  page one when you switch between another steward's profile and your own. Passes in Jest.
- 1.0.4: PR #315 is merged. The aggregate tests cover AT1, including the 500 failure case.
  `ProfilePage.test.tsx:173` loads the profile, remounts it after a new report, and checks that
  the SIR count moves from 3 to 4 (AT2).
- 1.0.6 and 3.0.3 merged through #308 and #309. US 3.0.4 was removed on October 26; #310 was closed without merge.

## 2 - Place Management

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 2.0.2 | AT1 | An Admin selects the boundary of a new site | `__tests__/components/AddSiteModal.test.tsx:109`, `__tests__/components/ProtectedAreaField.test.tsx:24,38`, `__tests__/components/queries.createSite.test.ts:76,91,97,105`, `cypress/e2e/add_site.cy.ts:54` | Component, Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.2 | AT2 | A possible-duplicate warning shows before save | `__tests__/components/AddSiteModal.test.tsx:70,82`, `__tests__/components/queries.createSite.test.ts:115,137,145,157,165`, `cypress/e2e/add_site.cy.ts:75` | Component, Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.2 | AT3 | An empty required field blocks creation and is highlighted | `__tests__/components/AddSiteModal.test.tsx:60,97`, `__tests__/components/queries.createSite.test.ts:70`, `cypress/e2e/add_site.cy.ts:89` | Component, Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.2 | AT4 | A Steward's create request is refused and no site is made | `__tests__/components/queries.createSite.test.ts:31,39,46`, `cypress/e2e/add_site.cy.ts:100` | Unit, E2E | F | Yes | Pass | - |
| US 2.0.2 | AT5 | A new site appears in the search results | `__tests__/pages/AdminSites.test.tsx:218,230`, `cypress/e2e/add_site.cy.ts:127` | Page, E2E | S+F | Yes | Pass | - |
| US 2.0.2 | AT6 | Boundary suggestions from the Alberta government KML | `__tests__/components/AddSiteModal.test.tsx:126,138`, `__tests__/components/queries.createSite.test.ts:170,177`, `__tests__/lib/availableProtectedAreas.test.ts:9`, `cypress/e2e/add_site.cy.ts:141` | Component, Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.3 | AT1 | Toggle a site between active and inactive | `__tests__/components/queries.disable.test.ts:124,135,152`, `__tests__/pages/AdminSites.disable.test.tsx:41,55,87,108,237`, `cypress/e2e/deactivate_site.cy.ts:72` | Unit, Component, E2E | S+F | Yes | Pass | - |
| US 2.0.3 | AT2 | An inactive site is not in site pickers or search results | `__tests__/components/queries.sitesOnline.test.ts:72`, `__tests__/components/queries.report-writes.test.ts:122,129`, `__tests__/components/queries.boundaries.test.ts:221`, `cypress/e2e/deactivate_site.cy.ts:83` | Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.3 | AT3 | A reactivated site appears again | `__tests__/pages/AdminSites.disable.test.tsx:143,186`, `cypress/e2e/deactivate_site.cy.ts:89,97` | Component, E2E | S+F | Yes | Pass | - |
| US 2.0.3 | AT4 | The inspections of an inactive site can still be viewed | `__tests__/pages/AdminSiteDetails.test.tsx:1156`, `__tests__/components/queries.admin.test.ts:67`, `cypress/e2e/deactivate_site.cy.ts:109` | Page, Unit, E2E | S+F | Yes | Pass (partial) | - |
| US 2.0.3 | AT5 | A new site is active by default | `__tests__/components/queries.createSite.test.ts:54`, `cypress/e2e/deactivate_site.cy.ts:118` | Unit, E2E | S | Yes | Pass | - |
| US 2.0.4 | AT1 | The Admin confirms before a site is deleted | `__tests__/pages/AdminSites.archive.test.tsx:154,208,220,269`, `__tests__/pages/AdminSites.archived.test.tsx:163,204,233` | Page | S+F | Yes | Pass | - |
| US 2.0.4 | AT2 | The confirmation names how many records are affected | `__tests__/pages/AdminSites.archive.test.tsx:154,169,191,254`, `__tests__/pages/AdminSites.archived.test.tsx:182`, `__tests__/components/queries.archive-site.test.ts:82` | Page, Unit | S+F | Yes | Pass | - |
| US 2.0.4 | AT3 | The agreed cascade applies to inspections, images and visit counts | `__tests__/components/queries.archive-site.test.ts:146,224`, `__tests__/pages/Reports.test.tsx:105,126`, `__tests__/pages/SiteDetails.test.tsx:163` | Unit, Page | S | Yes | Pass (partial) | - |
| US 2.0.4 | AT4 | A failed cascade rejects the delete and changes nothing | `__tests__/components/queries.archive-site.test.ts:165,243`, `__tests__/pages/AdminSites.archive.test.tsx:237`, `__tests__/pages/AdminSites.archived.test.tsx:216` | Unit, Page | F | Yes | Pass | - |
| US 2.0.5 | AT1 | An Admin enters edit mode on a site page | `__tests__/pages/SiteDetails.test.tsx:210`, `__tests__/components/SitePageEditor.test.tsx:27`, `__tests__/lib/availableProtectedAreas.test.ts:18` | Page, Component, Unit | S | Yes | Pass | - |
| US 2.0.5 | AT2 | A non-admin cannot enter edit mode | `__tests__/pages/SiteDetails.test.tsx:218`, `__tests__/components/queries.sitePageFields.test.ts:35` | Page, Unit | F | Yes | Pass | - |
| US 2.0.5 | AT3 | Edit mode shows which fields are included or excluded | `__tests__/components/SitePageEditor.test.tsx:44` | Component | S | Yes | Pass | - |
| US 2.0.5 | AT4 | After save, the site page shows new fields and hides excluded ones | `__tests__/pages/SiteDetails.test.tsx:225,242`, `__tests__/components/SitePageEditor.test.tsx:52,68`, `__tests__/components/queries.sitePageFields.test.ts:44,102`, `__tests__/components/SiteLinks.test.tsx:39` | Page, Component, Unit | S+F | Yes | Pass | - |
| US 2.0.6 | AT1 | Filters keep only matching sites on the map | `__tests__/lib/boundaryFilters.test.ts:93,106,117,128,140,162,168,210,216`, `__tests__/components/MapAreaFilters.test.tsx:70`, `__tests__/components/queries.boundaries.test.ts:93,140`, `__tests__/pages/Sites.test.tsx:721`, `cypress/e2e/map_filter.cy.ts:53` | Unit, Component, Page, E2E | S+F | Yes | Pass | - |
| US 2.0.6 | AT2 | Clearing a filter shows all active sites again | `__tests__/pages/Sites.test.tsx:801`, `__tests__/lib/boundaryFilters.test.ts:102,151,182,247`, `cypress/e2e/map_filter.cy.ts:66` | Page, Unit, E2E | S | Yes | Pass | - |
| US 2.0.6 | AT3 | Selecting a search match centres the map on the site | `__tests__/components/SiteMap.test.tsx:1126,1139`, `__tests__/pages/Sites.test.tsx:837`, `__tests__/lib/boundaries.test.ts:292`, `cypress/e2e/map_filter.cy.ts:76,92` | Component, Page, Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.10 | AT1 | A short link to the SAPAA website on the site page | `__tests__/components/SiteLinks.test.tsx:6,10,23`, `__tests__/components/queries.sitePageFields.test.ts:122,133` | Component, Unit | S+F | Yes | Pass | - |
| US 2.0.10 | AT2 | A short link to iNaturalist on the site page | `__tests__/components/SiteLinks.test.tsx:23` | Component | S | Yes | Pass | - |
| US 2.0.10 | AT3 | A link opens in a new window | `__tests__/components/SiteLinks.test.tsx:30` | Component | S | Yes | Pass | - |
| US 2.0.1 | AT1 | Active sites with boundaries are drawn. Active sites without boundaries appear under "No boundary yet" and open from the list. | `__tests__/app/v2/map.test.tsx`, `__tests__/app/v2/mapCanvas.test.tsx`, `__tests__/components/SiteMap.test.tsx:324,1160` | Component | S+F | Yes | Pass | [#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329) |
| US 2.0.1 | AT2 | A GPX track is drawn in a style different from the boundary | `__tests__/lib/gpxTrack.test.ts:78`, `__tests__/components/SiteMap.test.tsx:1708` | Unit, Component | S | Yes | Pass | [#301](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/301) |
| US 2.0.1 | AT3 | The Site page links to its location on the map | `__tests__/pages/SiteDetails.test.tsx:303` | Page | S | Yes | Pass | [#301](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/301) |
| US 2.0.1 | AT4 | Only the newly selected Site is highlighted | `__tests__/components/SiteMap.test.tsx:1630,1639,1654`, `__tests__/pages/Sites.test.tsx:1037` | Component, Page | S | Yes | Pass | [#301](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/301) |
| US 2.0.8 | AT1 | Selecting a Site opens its detail view | `__tests__/components/SiteMap.test.tsx:681,697`; `cypress/e2e/map_site_popup.cy.ts` | Component, E2E | S+F | Yes | Pass | [#297](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/297) |
| US 2.0.8 | AT2 | The detail view shows the same name, county and last inspection date as the Site page | `__tests__/components/queries.boundaries.test.ts:150,171,191,201`, `__tests__/lib/boundaries.test.ts:230,239`, `__tests__/components/SiteMap.test.tsx:705,751,768`; `cypress/e2e/map_site_popup.cy.ts` | Unit, Component, E2E | S+F | Yes | Pass | [#297](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/297) |
| US 2.0.8 | AT3 | Given the detail view is open, When I select "View site & SIRs", Then the Site page opens with its list of past SIRs | `__tests__/components/SiteMap.test.tsx`, `__tests__/pages/SiteDetails.test.tsx`; `cypress/e2e/map_site_popup.cy.ts` | Component, Page, E2E | S+F | Yes | Pass (Jest) | [#331](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/331) |
| US 2.0.9 | AT1 | A valid .gpx file is saved and linked to the Site and the account | `__tests__/lib/gpx-track-actions.test.ts:72,90`, `__tests__/components/GpxTrackUpload.test.tsx:68` | Unit, Component | S | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.9 | AT2 | A file without the .gpx extension shows "only GPX files" | `__tests__/lib/gpx-track-actions.test.ts:122`, `__tests__/components/GpxTrackUpload.test.tsx:99` | Unit, Component | F | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.9 | AT3 | An invalid .gpx file or one with no track points is refused and nothing is saved | `__tests__/lib/gpx-track-actions.test.ts:235,246`, `__tests__/components/GpxTrackUpload.test.tsx:140` | Unit, Component | F | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.9 | AT4 | A stored track reads back with the same track points | `__tests__/components/queries.gpxTracks.test.ts:112`, `__tests__/lib/gpxTrack.test.ts:33`, `__tests__/components/GpxTrackUpload.test.tsx:198` | Unit, Component | S | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.9 | AT5 | A file over the size limit is refused with a message that names the limit | `__tests__/lib/gpx-track-actions.test.ts:257`, `__tests__/components/GpxTrackUpload.test.tsx:111` | Unit, Component | F | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.9 | AT6 | Several files at once: each valid file is saved and each refused file is listed with its reason | `__tests__/lib/gpx-track-actions.test.ts:289`, `__tests__/components/GpxTrackUpload.test.tsx:123,140` | Unit, Component | S+F | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.12 | AT1 | An Admin enters the three scores and they are saved | `__tests__/lib/sitePriority.test.ts:18`, `__tests__/lib/site-priority-actions.test.ts:44`, `__tests__/components/SitePriority.test.tsx:48` | Unit, Component | S+F | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.12 | AT2 | The Site page shows one to-visit priority calculated from the scores | `__tests__/lib/sitePriority.test.ts:7`, `__tests__/lib/site-priority-actions.test.ts:44`, `__tests__/components/SitePriority.test.tsx:48` | Unit, Component | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.12 | AT3 | Two Sites with the same scores show the same priority | `__tests__/lib/sitePriority.test.ts:12`, `__tests__/lib/site-priority-actions.test.ts:137` | Unit | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.12 | AT4 | A Steward sees the priority and the three scores | `__tests__/lib/site-priority-actions.test.ts:110`, `__tests__/components/SitePriority.test.tsx:21` | Unit, Component | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.12 | AT5 | The server refuses a Steward's change and the scores stay the same | `__tests__/lib/site-priority-actions.test.ts:62`, `__tests__/components/SitePriority.test.tsx:74` | Unit, Component | F | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.13 | AT1 | An Admin sees a reminder when the points are more than a year old | `__tests__/lib/sitePriority.test.ts:38`, `__tests__/lib/site-priority-actions.test.ts:125`, `__tests__/components/SitePriority.test.tsx:101` | Unit, Component | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.13 | AT2 | No reminder when the points are less than a year old | `__tests__/lib/sitePriority.test.ts:42`, `__tests__/lib/site-priority-actions.test.ts:131`, `__tests__/components/SitePriority.test.tsx:107` | Unit, Component | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.13 | AT3 | Saving new points removes the reminder and stores the new date | `__tests__/lib/site-priority-actions.test.ts:44`, `__tests__/components/SitePriority.test.tsx:114` | Unit, Component | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.13 | AT4 | A Steward does not see the Admin reminder | `__tests__/lib/site-priority-actions.test.ts:110`, `__tests__/components/SitePriority.test.tsx:107` | Unit, Component | F | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.14 | AT1 | Each boundary uses the color saved by an Admin for its site or site type, and the map key names each visible type color | `__tests__/components/SiteMap.test.tsx:358`, `__tests__/lib/boundaries.test.ts:364`, `__tests__/components/queries.boundaryColors.test.ts:38,52,66,76`, `__tests__/components/queries.boundaries.test.ts:104,113`, `__tests__/app/v2/map.test.tsx`, `__tests__/app/v2/MapKey.test.tsx` | Component, Unit | S+F | Yes | Pass (local) | [#303](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/303), this PR |

Notes:

- 2.0.2 AT1: the site is linked to one protected area (its boundary). `ProtectedAreaField.test.tsx`
  checks the choice, `availableProtectedAreas.test.ts` hides an area that another site uses, and
  `queries.createSite.test.ts` checks the id and the messages for a missing or taken area.
- 2.0.2 AT5: `AdminSites.test.tsx` adds a site, searches for it on the admin sites list and finds
  it. A refused create adds nothing to the results. The server responses are mocked.
- 2.0.3 AT2: `getSitesOnline` (the sites list and the site pickers) reads only active, unarchived
  sites (`queries.sitesOnline.test.ts`). `getCurrentSiteId` finds only an active, unarchived site, `addSiteInspectionReport`
  refuses a deactivated site and inserts nothing ([PR #242](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/242)), and the map
  boundaries leave out an inactive site for a Steward. The Cypress test checks the user sites page.
- 2.0.3 AT3: when the server refuses or fails the reactivation, the site keeps its Inactive badge,
  the edit dialog stays open and the error shows in an alert (`AdminSites.disable.test.tsx:186`).
- 2.0.3 AT4: the tests cover the admin view only. `deactivate_site.cy.ts:109` deactivates a site
  and opens one of its reports as an admin. No test opens the reports of an inactive site as a
  Steward.
- 2.0.4: the story is built as two steps, archive (hide, with restore) and delete for good from the
  archived sites page ([PR #160](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/160)). The tests mock the database functions.
  `queries.archive-site.test.ts` also checks that a Steward, an unapproved admin and a signed-out
  caller are refused before any RPC runs.
- 2.0.4 AT3: the tests check the counts that the function returns, that the site leaves the list,
  and that reports of an archived or deleted site show as plain text. The cascade runs in a
  database function. No test runs it, so the status is partial.
- 2.0.5 AT1 and AT2: `SiteDetails.test.tsx` renders the site page: an approved Admin sees the edit
  button and opens edit mode, and a Steward sees no edit button. `queries.sitePageFields.test.ts`
  shows that `updateSitePageFields` refuses a Steward on the server. `AdminSites.edit.test.tsx` and
  `queries.edit.test.ts` now carry `(2.0.5 AT1)` and `(2.0.5 AT2)` labels
  ([PR #243](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/243)), but they test the name, county and protected area modal on the admin
  sites list (inherited from Winter 2026 US 4.0.3), not edit mode on the site page. They are not
  listed as evidence.
- 2.0.5 AT4: `SiteDetails.test.tsx` saves in edit mode and checks that the site page shows the new
  link and drops the hidden one. When the save is refused, the old links stay. The server actions
  are mocked.
- 2.0.6 AT2: `Sites.test.tsx` clears a county filter on the rendered map view and checks that every
  active area shows again. `boundaryFilters.test.ts` checks the filter state.
- 2.0.6 AT3: the search box lists the matching protected areas, and picking one calls `fitBounds`
  on that area ([PR #241](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/241)). `SiteMap.test.tsx` mocks MapLibre and checks the
  `fitBounds` call.
- 2.0.6: `kmlImport.test.ts` and `kml-import-actions.test.ts` test the import of the KML data.
  `boundaries.test.ts` and `queries.boundaries.test.ts` test the boundary data that the map draws.
- 2.0.10 AT1: `queries.sitePageFields.test.ts:122` gives the default links to a site with no saved
  links, and `:133` gives no link when the admin cleared or hid it.
- 2.0.1 AT1: The v2 map tests check that the default view hides inactive sites, that a site with
  a boundary has a pin and an outline, and that a site without a boundary can be found and
  opened without a pin. The admin action opens the KML import. Frank's confirmation is
  pending in [#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329).
- 2.0.8: `cypress/e2e/map_site_popup.cy.ts` checks AT1 to AT3 against the seeded boundaries. It
  is in the CI spec list and has not been run locally.
- 2.0.12 and 2.0.13: the tests mock the server actions and the database. No database test checks
  that the server refuses a Steward's change.

## 3 - Admin Persona

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 3.0.2 | AT1 | An Admin searches for a steward to assign | `__tests__/components/SiteSteward.test.tsx:39,70`, `__tests__/lib/steward-actions.test.ts:102,130,139`, `__tests__/pages/SiteDetails.test.tsx:190,198` | Component, Unit, Page | S+F | Yes | Pass | - |
| US 3.0.2 | AT2 | An Admin assigns a new steward and replaces the old one | `__tests__/components/SiteSteward.test.tsx:39,82`, `__tests__/lib/steward-actions.test.ts:75` | Component, Unit | S+F | Yes | Pass | - |
| US 3.0.2 | AT3 | The assignment shows on the site page and on the steward's profile | `__tests__/components/SiteSteward.test.tsx:15,25`, `__tests__/lib/steward-actions.test.ts:152,166`, `__tests__/components/ProfilePage.test.tsx:65,84` | Component, Unit | S | Yes | Pass | - |
| US 3.0.2 | AT4 | A user who cannot assign is refused and nothing is created | `__tests__/lib/steward-actions.test.ts:47,61`, `__tests__/components/SiteSteward.test.tsx:55` | Unit, Component | F | Yes | Pass | - |
| US 3.0.3 | AT1 | An export puts the files in a ZIP file | `__tests__/lib/processExportJob.test.ts` (`buildExportZip`), `__tests__/components/ExportAllFilesButton.test.tsx` | Unit, Component | S+F | Yes | Pass | [#309](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/309) |
| US 3.0.3 | AT2 | The export has all images, at minimum | `__tests__/lib/processExportJob.test.ts` (`collectExportEntries`, 1000-row paging, missing objects) | Unit | S+F | Yes | Pass | [#309](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/309) |

Notes:

- 3.0.2 has no E2E test. The unit and component tests mock the server actions and the database.

## 4 - General Features

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 4.0.6 | AT1 | A SIR with an empty Identifier submits | `__tests__/pages/FormSubmissionPrevention.test.tsx:370,469`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx:752`, `__tests__/app/api/s3-presign.test.ts:637` | Page, API | S+F | Yes | Pass | - |
| US 4.0.6 | AT2 | No "required" note beside the Identifier field | `__tests__/pages/FormSubmissionPrevention.test.tsx:506` | Page | S | Yes | Pass | - |
| US 4.0.2 | AT1 | Download a map area for offline use and see its download status | `__tests__/components/OfflineSavePanel.test.tsx:218,291` | Component | S+F | Yes | Pass | [#293](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/293), [#299](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/299) |
| US 4.0.2 | AT2 | Offline, downloaded tiles render and the map pans and zooms inside the area | [Local browser cache and zoom check](sprint-3-release.md#acceptance-evidence), `__tests__/components/SiteMap.test.tsx:1243`, `__tests__/lib/map/offline/tileCache.test.ts:324` | Browser, Component, Unit | S | Yes | Pass | [#293](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/293) |
| US 4.0.2 | AT3 | Offline, missing tiles outside the area are indicated | [Local missing-tile check](sprint-3-release.md#acceptance-evidence), `__tests__/components/SiteMap.test.tsx:1230,1294` | Browser, Component | S+F | Yes | Pass | [#293](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/293) |
| US 4.0.2 | AT4 | Online, the map uses live tiles and not the cache | [Local reconnect check](sprint-3-release.md#acceptance-evidence), `__tests__/components/SiteMap.test.tsx` (4.0.2 AT4) | Browser, Component | S | Yes | Pass | [#293](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/293) |
| US 4.0.4 | AT1 | The author opens a past SIR and enters edit mode | `__tests__/pages/UserEditSiteInspectionForm.test.tsx:618,643`, `cypress/e2e/edit_own_report.cy.ts` | Page, E2E | S | Yes | Pass | [#300](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/300) |
| US 4.0.4 | AT2 | Another steward cannot enter edit mode or change the SIR | `__tests__/components/queries.report-writes.test.ts:157`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx:625`; [local browser check](sprint-3-release.md#acceptance-evidence); `cypress/e2e/edit_own_report.cy.ts` | Unit, Page, Browser, E2E | F | Yes | Pass | [#300](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/300) |
| US 4.0.4 | AT3 | Clearing a required answer blocks submit and lists the missing questions | `__tests__/components/queries.report-writes.test.ts:200,212`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx:725` | Unit, Page | S+F | Yes | Pass | [#300](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/300) |
| US 4.0.4 | AT4 | Saved edits show everywhere the report is rendered | `__tests__/pages/UserEditSiteInspectionForm.test.tsx`, `__tests__/pages/AdminSiteDetails.test.tsx`, `__tests__/lib/reportEditReadback.test.ts`, `__tests__/lib/inspectionReport.test.tsx`, `__tests__/components/PdfExportModal.test.tsx` (4.0.4 AT4) | Page, Integration, Component | S+F | Yes | CI pending | [#298](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/298), [#300](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/300), issue [#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332) |
Notes:

- 4.0.6 AT1: 'submits a report whose image has an empty Identifier' saves `identifier: null`. The
  presign route returns an upload URL when the identifier is empty or null.
- 4.0.2 AT2 to AT4: the local browser run saved 96 tiles, used the real cache while offline,
  showed missing tiles after panning outside the area, and returned to live requests on reconnect.
- 4.0.4 AT2 and AT3: the server tests check ownership, approval and the names of missing required
  questions. The local browser run also checked denied edit mode and a blocked save after a
  required answer was cleared. AT4: `reportEditReadback.test.ts` (4.0.4 AT4) saves an edit and reads
  it back through the site page, the admin report list, the profile history, the report readers and
  all three PDF export modes. It also checks that a failed save leaves the old date and answers.
  `AdminSiteDetails.test.tsx` and `UserEditSiteInspectionForm.test.tsx` check the same edit in the
  admin view, and `inspectionReport.test.tsx` and `PdfExportModal.test.tsx` check the visit date in
  the PDF. `cypress/e2e/edit_own_report.cy.ts` checks AT1 and AT2 against the seeded report; it is
  in the CI spec list and has not been run locally.

## 5 - Access and Accounts

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 5.0.4 | AT1 | After sign-out, opening the app again shows the sign-in page | `__tests__/middleware.test.ts:54`, `__tests__/components/ProtectedRoutes.test.tsx:56,185`, `__tests__/components/HeaderDropdown.test.tsx:70,106`, `__tests__/components/AdminNavBar.test.tsx:51,64`, `__tests__/components/auth.test.ts:151,157,164`, `cypress/e2e/logout.cy.ts:46,58` | Unit, Component, E2E | S+F | Yes | Pass | - |
| US 5.0.4 | AT2 | After sign-out, the Back button shows no signed-in page | `__tests__/components/SignedOutGuard.test.tsx:12`, `cypress/e2e/logout.cy.ts:79` | Component, E2E | S | Yes | Pass | - |
| US 5.0.4 | AT3 | Sign out from any page | `__tests__/components/TermsContent.test.tsx:15`, `__tests__/components/ProfilePage.test.tsx:501`, `__tests__/components/HeaderDropdown.test.tsx:52,58`, `__tests__/components/AdminNavBar.test.tsx:31`, `__tests__/components/ProtectedRoutes.test.tsx:170`, `cypress/e2e/logout.cy.ts:98` | Component, E2E | S | Yes | Pass | - |
| US 5.0.2 | AT1 | Select "Forgot password", enter an email, then an email is sent | [Local email, code and password check](sprint-3-release.md#acceptance-evidence); `__tests__/pages/ResetPassword.test.tsx`, `__tests__/app/password-reset-verify-code.test.ts` | Browser, API, Page | S+F | Yes | Pass | [#295](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/295) |
| US 5.0.2 | AT2 | Verify a code before setting a new password | [Local email, code and password check](sprint-3-release.md#acceptance-evidence); `__tests__/pages/ResetPassword.test.tsx`, `__tests__/app/password-reset-verify-code.test.ts` | Browser, API, Page | S+F | Yes | Pass | [#295](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/295) |
| US 5.0.2 | AT3 | Sign in with the new password and not with the old one | [Local email, code and password check](sprint-3-release.md#acceptance-evidence); `__tests__/pages/ResetPassword.test.tsx`, `__tests__/app/password-reset-verify-code.test.ts` | Browser, API, Page | S+F | Yes | Pass | [#295](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/295) |
| US 5.0.2 | AT4 | Reset the password without admin intervention | [Local email, code and password check](sprint-3-release.md#acceptance-evidence); `__tests__/pages/ResetPassword.test.tsx`, `__tests__/app/password-reset-verify-code.test.ts` | Browser, API, Page | S+F | Yes | Pass | [#295](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/295) |
| US 5.0.6 | AT1 | Google and Microsoft buttons remain available | `__tests__/pages/Login.test.tsx:56,84,93`, `__tests__/pages/Signup.test.tsx`, `cypress/e2e/access_request.cy.ts` | Unit, E2E | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT2 | An unapproved OAuth user without a request goes to the form | `__tests__/app/auth-callback.test.ts`, `__tests__/pages/AccessRequest.test.tsx` | Unit, Component | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT3 | The form uses the provider name and email | `__tests__/pages/AccessRequest.test.tsx` | Component | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT4 | The applicant enters a reason and accepts both terms | `__tests__/app/api/access-request.test.ts`, `__tests__/pages/AccessRequest.test.tsx`, `cypress/e2e/access_request.cy.ts` | API, Component, E2E | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT5 | Phone and other details are optional | `__tests__/app/api/access-request.test.ts`, `__tests__/pages/AccessRequest.test.tsx` | API, Component | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT6 | No protected page before the request and approval | `__tests__/middleware.test.ts`, `cypress/e2e/access_request.cy.ts` | Unit, E2E | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT7 | The applicant can leave the form and return | `__tests__/pages/AccessRequest.test.tsx`, `cypress/e2e/access_request.cy.ts` | Component, E2E | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT8 | An approved OAuth user continues normally | `__tests__/app/auth-callback.test.ts`, `__tests__/app/api/access-request.test.ts` | Unit, API | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT9 | An existing pending account is not auto-approved or rejected | `__tests__/app/api/access-request.test.ts`, `__tests__/pages/AccessRequest.test.tsx` | API, Component | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT10 | A failed or cancelled OAuth sign-in creates no request | `__tests__/app/auth-callback.test.ts` | Unit | F | Yes | Pass (local) | - |
| US 5.0.9 | AT1 | Sign-in stays on the approval screen with Check status. A failed status read shows a retry action. Both entry points show the approval screen if the request table is missing. | `__tests__/middleware.test.ts`, `__tests__/pages/AccessRequest.test.tsx`, `__tests__/app/accessRequestPage.test.tsx`, `cypress/e2e/authorized_check.cy.ts` | Routing, Component, Server page, E2E | S+F | Yes | Pass (Jest). Cypress run pending. | - |
| US 5.0.9 | AT2 | Check status shows a saved rejection on the same screen. An approved admin can reject an account without deleting it or requiring a form. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/lib/admin-actions.test.ts`, `__tests__/app/api/access-request.test.ts`, `cypress/e2e/authorized_check.cy.ts` | Component, Server page, Server action, API, E2E | S+F | Yes | Pass (Jest). Cypress run pending. | - |
| US 5.0.9 | AT3 | Approved accounts enter the app. An approved request row alone cannot grant access. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/middleware.test.ts`, `__tests__/pages/AccessRequest.test.tsx` | Server page, Routing, Component | S+F | Yes | Pass (local) | - |
| US 5.0.9 | AT4 | An applicant can read only their own status, including with a direct database query. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/db/migration-safety.test.ts` | Server page, Database | S+F | Yes | Pass (local) | - |
| US 5.0.9 | AT5 | The status page and the database keep administrator decision fields private. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/db/migration-safety.test.ts` | Server page, Database | S+F | Yes | Pass (local) | - |
| US 5.0.9 | AT6 | A signed-in applicant can read their own status. A signed-out visitor goes to sign-in. The anonymous role cannot read a status. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/middleware.test.ts`, `__tests__/db/migration-safety.test.ts` | Server page, Routing, Database | S+F | Yes | Pass (Jest). Database checks were not rerun for this revision. | - |
| US 5.0.9 | AT7 | Approved accounts bypass request and terms reads. An unapproved applicant who opens a new request sees both terms. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/pages/AccessRequest.test.tsx`, `__tests__/middleware.test.ts` | Server page, Component, Routing | S+F | Yes | Pass (Jest) | - |

Notes:

- 5.0.4 AT1: the middleware sends a signed-out user to `/login` on the server, and
  `ProtectedRoute` does the same in the browser. `auth.test.ts` checks a logout and a failed
  logout. No Jest test signs out and then opens the app again. The Cypress tests
  `logout.cy.ts:46,58` do, and they passed in the October 12 local run. Failure cases: when
  sign-out fails, `useSignOut` keeps the user on the page and shows `Sign-out failed. Check your
  connection and try again.` (`HeaderDropdown.test.tsx:106`, `AdminNavBar.test.tsx:64`,
  `ProtectedRoutes.test.tsx:185`). `auth.test.ts:157,164` check that `logout()` returns the error
  instead of success.
- 5.0.4 AT2: `SignedOutGuard.test.tsx` ([PR #158](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/158)) sends a signed-out user to `/login` when the
  Back button restores a cached page, and does nothing on public pages. The test fires the page
  event and does not press the real Back button.
- 5.0.2: `cypress/e2e/password_reset_wrong_code.cy.ts` checks AT1 and AT2 with a wrong code and
  a code shorter than six digits. It needs no SMTP message, because the request route answers the
  same for a known and an unknown email. It is in the CI spec list and has not been run locally.
- 5.0.4 AT3: the tests cover the user menu (`UserNavBar` in `HeaderDropdown.tsx`), the admin menu
  (`AdminNavBar`), the profile page, the terms page ([PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238)) and the
  approval-pending screen. `logout.cy.ts:98` signs out from a page other than the sites list. `/api-docs` is the Swagger reference for developers and is exempt, as the
  comment in `webapp/app/api-docs/page.tsx` says. No test visits every page.
- 5.0.6: the Jest and API tests pass in the local run on `feat/access-request` (November 6, 2026).
  The Cypress spec is written but not run, because Cypress writes to production tables and needs a
  human. A real Google or Microsoft sign-in stays a manual check. AT10 is a failure case only: a
  cancelled or failed OAuth sign-in never reaches the request route, so there is no success
  scenario to test.
- 5.0.9: the middleware tests are regression guards for the existing routing gate. The server
  page and component tests check the status flow. The Cypress spec covers pending and rejected
  sign-in, Check status, and the Sign out label. The local seed supplies both test accounts.

Other access tests. These tests check sign-in, sign-up, approval and the server gates. They are not
evidence for an AT of 5.0.2 or 5.0.4. No current Fall 2026 story covers them: the security stories
were removed on September 25, 2026 (see [Project Management](project-management.md#sprint-2)).

| Test file | What it checks | Story in the test name |
|---|---|---|
| `__tests__/pages/Login.test.tsx` | Sign-in form, errors, OAuth errors | None |
| `__tests__/pages/Signup.test.tsx` | Sign-up form, password checks, email confirmation | None |
| `__tests__/components/UserApprovalWorkflow.test.tsx` | Admin approves, rejects and revokes a user | None (inherited, Winter 2026 US 5.0.1) |
| `__tests__/middleware.test.ts:53` | Approval gate on pages, API routes and server actions ([PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240)) | `US 3.0.8, #5`: a removed story ([#5](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/5) is closed as not planned) |
| `__tests__/app/auth-callback.test.ts:43` | The OAuth callback accepts only a same-site `next` path ([PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240)) | None |
| `__tests__/pages/AdminLayout.test.tsx:21` | Server check that the user is an approved admin for every page under `/admin` ([PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240)) | None |
| `__tests__/cypress-credentials.test.ts:5` | No hard-coded logins in the Cypress specs | None |
| `__tests__/pages/Sites.test.tsx:216` | An unapproved user whose site load is refused sees "Awaiting Admin Approval" on `/sites`, not the load error | None |
| `__tests__/db/rls.test.ts:73` | An unapproved user reads only their own `people` row, no `site_stewards` rows and no other socials | None |
| `__tests__/db/rls.test.ts:91` | A signed-in user cannot call `get_max_inspection_number` | None |
| `__tests__/db/rls.test.ts:99` | Anon cannot call `get_naturalness_distribution`, a signed-in user can | None |
| `__tests__/components/queries.report-writes.test.ts:380,419,447` | The read actions of [#251](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/251) refuse a signed-out and an unapproved caller. `getFormResponseById` refuses another user's report and an archived report, and answers the owner and an admin. `isSteward` checks only the signed-in user | None (`#251` in the suite name) |
| `__tests__/pages/UserEditSiteInspectionForm.test.tsx:632` | The edit-report page shows Access Denied when the server refuses the answers | None (`#251` in the test name) |
| `__tests__/lib/supabase-server.test.ts:18,25` | `createClient` writes refreshed session cookies, and does not throw when the response is already sent (the PDF job in `after()`) | None |

## 6 - Data and Places

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 6.0.1 | AT1 | A Site with a boundary in the KML is linked to it, with the same longitude and latitude values | `__tests__/lib/kmlImport.test.ts:205,214,253`, `__tests__/lib/kml-import-actions.test.ts:187`, `__tests__/db/site-boundary-links.test.ts:125` | Unit, DB | S | Yes | Pass | [#294](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/294) |
| US 6.0.1 | AT2 | A Site read from the database has a boundary link or no link | `__tests__/components/queries.disable.test.ts:64`, `__tests__/db/site-boundary-links.test.ts:143,155,166,176,189,198` | Unit, DB | S+F | Yes | Pass | [#294](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/294) |
| US 6.0.1 | AT3 | Each Site is linked or is on the list of Sites with no boundary for an Admin | `__tests__/lib/kml-import-actions.test.ts:375,387`, `__tests__/components/KmlImportModal.test.tsx:41,59` | Unit, Component | S+F | Yes | Pass | [#294](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/294), [#303](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/303) |
| US 6.0.1 | AT4 | The Unlinked filter shows only Sites with no boundary, and the Linked filter only Sites with one | `__tests__/lib/boundaryFilters.test.ts:223`, `__tests__/pages/AdminSites.test.tsx:107,129`, `__tests__/components/MapAreaFilters.test.tsx:35` | Unit, Page, Component | S | Yes | Pass | [#303](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/303) |
| US 6.0.1 | AT5 | The server refuses a Steward who calls the Admin import, and returns no list | `__tests__/lib/kml-import-actions.test.ts:143` | Unit | F | Yes | Pass | [#294](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/294) |
| US 6.0.2 | AT1 | An Admin creates a token with a name and an expiry date; it is shown once and only its hash is stored | `__tests__/app/api/v1/apiTokens.test.ts:106,121,127,134,156,172,180,193`, `__tests__/app/v2/ApiTokensView.test.tsx:70,91,110,121,132,231,241`, `cypress/e2e/api-tokens.cy.ts:15` (not run) | Unit, Component, E2E | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
| US 6.0.2 | AT2 | A token on `GET /api/v1/sites` gets the site list an Admin sees, with the personal fields set to null | `__tests__/app/api/v1/dataExport.test.ts:141,156,168,176,182,191,199,206`, `__tests__/app/api/v1/apiTokens.test.ts:421,438,448,456,468,474`, `__tests__/lib/apiV1Reports.test.ts:152,159`, `__tests__/middleware.test.ts:173,180,208,213` | Unit | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
| US 6.0.2 | AT3 | A token with a write method, or on a route that is not on the token allowlist, gets 403 and nothing changes | `__tests__/app/api/v1/apiTokens.test.ts:205,213,219,226,278,296,304,312,317,322`, `__tests__/middleware.test.ts:185,193` | Unit | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
| US 6.0.2 | AT4 | A revoked or expired token gets 401 on any `/api/v1` route | `__tests__/app/api/v1/apiTokens.test.ts:337,345,354,365,371,376,384,392,402`, `__tests__/middleware.test.ts:203` | Unit | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
| US 6.0.2 | AT5 | `GET /api/v1/data/{dataset}` returns every row once, page by page, as JSON or CSV | `__tests__/app/api/v1/dataExport.test.ts:234,242,260,275,287,293,301,310,320,329,338,350,366,372,378,385,401,409,418,439,447,455,464,472` | Unit | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
| US 6.0.2 | AT6 | The token list shows name, expiry and last-used time, and a token can be revoked | `__tests__/app/api/v1/apiTokens.test.ts:484,507,515,523,529,544,553`, `__tests__/app/v2/ApiTokensView.test.tsx:144,169,176,193` | Unit, Component | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
| US 6.0.2 | AT7 | A Steward cannot create or list tokens | `__tests__/app/api/v1/apiTokens.test.ts:566,571,580,588,596`, `__tests__/app/v2/ApiTokensView.test.tsx:206,217` | Unit, Component | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
| US 6.0.3 | AT1 | `sapaa login` saves the token in a file only the user can read, and `whoami` shows its name and expiry | `__tests__/cli/sapaa.test.ts:162,180,188,195,202,212,221,230,245,255` | CLI (black box) | S+F | Yes | Pass | Not merged (`feat/sapaa-cli`) |
| US 6.0.3 | AT2 | With `SAPAA_TOKEN` set, a command works with no login | `__tests__/cli/sapaa.test.ts:263,270` | CLI (black box) | S+F | Yes | Pass | Not merged (`feat/sapaa-cli`) |
| US 6.0.3 | AT3 | `sapaa sites list` prints the active sites as a table, and as JSON with `--json` | `__tests__/cli/sapaa.test.ts:278,288,297,303,312,322` | CLI (black box) | S+F | Yes | Pass | Not merged (`feat/sapaa-cli`) |
| US 6.0.3 | AT4 | `sapaa reports list --site --from --to` prints only the reports of that site in that range, and `sapaa reports get <id>` prints one report | `__tests__/cli/sapaa.test.ts:333,339,346,354,367,462` | CLI (black box) | S+F | Yes | Pass | Not merged (`feat/sapaa-cli`) |
| US 6.0.3 | AT5 | `sapaa export <dataset> --format csv --out <file>` writes every row of every page, and `sapaa dump` writes every dataset and the two flat report files | `__tests__/cli/sapaa.test.ts:375,388,398,405,416,425,434,519,538,548` | CLI (black box) | S+F | Yes | Pass | Not merged (`feat/sapaa-cli`) |
| US 6.0.3 | AT6 | A revoked or expired token says to run `sapaa login` again and exits with code 1 | `__tests__/cli/sapaa.test.ts:442,452` | CLI (black box) | S+F | Yes | Pass | Not merged (`feat/sapaa-cli`) |

Notes:

- 6.0.2 and 6.0.3 (Sprint 4, added November 7): the 6.0.2 tests mock Supabase. The CLI tests do not: they run the real
  `public/cli/sapaa.mjs` in a child process against a local HTTP server that follows the API contract.
  The Cypress spec `cypress/e2e/api-tokens.cy.ts` is written but not run locally (AGENTS.md: Cypress
  writes to production). The status is from a full local `npx jest` on November 7: the only failure
  is `__tests__/pages/AccessRequest.test.tsx` (5.0.6 AT4), which also fails on `sprint-4`. CI also
  fails the two `__tests__/lib/apiV1Reports.test.ts` #420 midnight-boundary tests. They pass on
  Node 26 locally and fail on Node 22 (tzdata 2026e, the CI runner), on `sprint-4` too: the test
  assumes Edmonton is UTC-7 in November. Neither failure is in 6.0.2 or 6.0.3 code.
- 6.0.3 local end-to-end run (November 7): the CLI on this branch against `next dev` and a local
  Supabase with 191 reports. `login`, `whoami`, `datasets`, `sites list`, `reports list`,
  `reports get` and `dump` worked; a bad date exited 2; a `POST` with the token got 403. `dump` wrote
  18 files, and `report-headers.csv` (191 rows) and `report-answers.csv` (553 rows) matched the
  database counts of reports and of visible answers outside the steward-name question.
- 6.0.1 uses the final wording of its 5 ATs. The geocoding AT was removed, because the team stopped
  using OpenCage. The test names now use the `(6.0.1 ATn)` label, and the Linked and Unlinked
  filter tests carry AT4.
- 6.0.1 AT1, AT2 and AT3: `__tests__/db/site-boundary-links.test.ts` runs the real link function on a
  local Supabase (`npm run test:db -- --runInBand`). CI does not run it. It passed in the local run
  of October 26.

## 7 - Inspections and Media

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 7.0.1 | AT1 | A Steward exports a PDF of their own SIR | `__tests__/app/api/pdf.test.ts:311`, `__tests__/components/SirPdfExportButton.test.tsx:32,41,84` | API, Component | S+F | Yes | Pass | - |
| US 7.0.1 | AT2 | A Steward's request for another person's SIR is refused | `__tests__/app/api/pdf.test.ts:333,346,372,384,395`, `__tests__/app/api/pdf-status.test.ts:69`, `__tests__/components/SirPdfExportButton.test.tsx:68` | API, Component | F | Yes | Pass | - |
| US 7.0.1 | AT3 | The PDF has the same answers and photos as the SIR page | `__tests__/components/SirPdfExportButton.test.tsx:41`, `__tests__/lib/pdfDataFetcher.test.ts:575,731`, `__tests__/lib/inspectionReport.test.tsx:53` | Component, Unit | S+F | Yes | Pass (partial) | - |
| US 7.0.3 | AT1 | The Admin dashboard shows active SIR counts by Site, steward name and Q42 reason, and the Q31 spread | `__tests__/components/queries.sir-summary.test.ts:108,135,150`, `__tests__/pages/AdminDashboard.test.tsx:102,122,133,205`, `cypress/e2e/admin_inspection_summary.cy.ts:24` | Unit, Page, E2E | S+F | Yes | Jest pass; E2E not run | [#445](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/445) |
| US 7.0.3 | AT2 | An inclusive date range recalculates every filtered-summary figure; the retained overview still covers all dates, including when the filter is empty or fails | `__tests__/components/queries.sir-summary.test.ts:159,168`, `__tests__/pages/AdminDashboard.test.tsx:143,173,188,219`, `cypress/e2e/admin_inspection_summary.cy.ts:38,62,80` | Unit, Page, E2E | S+F | Yes | Jest pass; E2E not run | [#445](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/445) |
| US 7.0.3 | AT3 | A direct Steward request for the summary is refused | `__tests__/components/queries.sir-summary.test.ts:178,187` | Unit | S+F | Yes | Pass | [#445](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/445) |

For PR #445, run the E2E workflow by hand before merge. Select the PR branch and leave the deployed
URL blank to use the disposable local stack. The dashboard test reads the SQL seed. The Site Picker
scroll test substitutes a long list of Sites and does not check the database seed.

Site Picker scroll fault [#459](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/459):
`cypress/e2e/v2_site_picker_scroll.cy.ts:77,82` checks mobile and desktop overflow and last-row
visibility. Browser execution is pending.
| US 7.0.5 | AT1 | A deleted image is gone from the site gallery and reports | `__tests__/pages/AdminGallery.test.tsx:200,215`, `__tests__/app/api/site-images-delete.test.ts:172,245`, `__tests__/components/DeleteImageButton.test.tsx:34,66` | Page, API, Component | S+F | Yes | Pass (partial) | - |
| US 7.0.5 | AT2 | Non-admins see no delete control and the server refuses them | `__tests__/app/api/site-images-delete.test.ts:98,113,128`, `__tests__/pages/SiteDetailsImageGallery.test.tsx:221` | API, Page | F | Yes | Pass | - |
| US 7.0.5 | AT3 | The S3 file of a deleted image is gone | `__tests__/app/api/site-images-delete.test.ts:172,190,245`, `__tests__/lib/s3Delete.test.ts:19` | API, Unit | S+F | Yes | Pass (partial) | - |
| US 7.0.5 | AT4 | A deactivated SIR keeps its S3 files | `__tests__/components/queries.archive-report.test.ts:154` | Unit | S | Yes | Pass | - |
| US 7.0.5 | AT5 | A rolled-back SIR submission removes its S3 files | `__tests__/components/queries.rollback.test.ts:59,82,94`, `__tests__/pages/FormSubmissionPrevention.test.tsx:304` | Unit, Page | S+F | Yes | Pass | - |
| US 7.0.6 | AT1 | An export of more than 50 SIRs has each selected SIR | `__tests__/app/api/pdf.test.ts:267`, `__tests__/lib/pdfDataFetcher.test.ts:452,466,490,500`, `__tests__/components/queries.exportPaging.test.ts:40,57,89,97` | API, Unit | S+F | Yes | Pass | - |
| US 7.0.6 | AT2 | Each exported SIR has the same answers as its page | `__tests__/components/queries.exportPaging.test.ts:105,152,167`, `__tests__/lib/pdfDataFetcher.test.ts:339,510` | Unit | S+F | Yes | Pass | - |
| US 7.0.6 | AT3 | A Steward's bulk export request is refused | `__tests__/app/api/pdf.test.ts:96,282,372,384` | API | F | Yes | Pass | - |
| US 7.0.6 | AT4 | A failed export leaves the stored SIRs unchanged | `__tests__/lib/processPdfJob.test.tsx:99` | Unit | F | Yes | Pass | - |
| US 7.0.7 | AT1 | Fields selected to hide are marked for the export | `__tests__/components/PdfExportModal.test.tsx:277,293,331` | Component | S | Yes | Pass | - |
| US 7.0.7 | AT2 | Hidden fields are absent and the other fields are present | `__tests__/lib/pdfDataFetcher.test.ts:302,361,370,378,673`, `__tests__/app/api/pdf.test.ts:541` | Unit, API | S+F | Yes | Pass | - |
| US 7.0.7 | AT3 | The stored answers stay after an export with hidden fields | `__tests__/lib/pdfDataFetcher.test.ts:317` | Unit | S | Yes | Pass | - |
| US 7.0.7 | AT4 | A Steward's export request with hidden fields is refused | `__tests__/app/api/pdf.test.ts:358` | API | F | Yes | Pass | - |
| US 7.0.7 | AT5 | With no hidden fields, the export has the full SIR | `__tests__/lib/pdfDataFetcher.test.ts:289,339` | Unit | S | Yes | Pass | - |
| US 7.0.8 | AT1 | The Admin confirms before a SIR is deleted | `__tests__/pages/ArchiveReportModal.test.tsx:31,53`, `__tests__/pages/AdminSiteDetails.test.tsx:1175`, `__tests__/pages/AdminReports.archived.test.tsx:93`, `__tests__/components/queries.archive-report.test.ts:88`, `cypress/e2e/archive_report.cy.ts:58` | Page, Unit, E2E | S+F | Yes | Pass | - |
| US 7.0.8 | AT2 | A deleted SIR is gone from the site and report lists | `__tests__/pages/AdminSiteDetails.test.tsx:1175,1197`, `__tests__/components/queries.reports.test.ts:109`, `__tests__/components/queries.archive-report.test.ts:119,130`, `cypress/e2e/archive_report.cy.ts:71` | Page, Unit, E2E | S+F | Yes | Pass | - |
| US 7.0.8 | AT3 | The images of a deleted SIR are no longer shown | `__tests__/components/queries.archive-report.test.ts:139,146,176`, `__tests__/app/api/gallery.test.ts:131`, `__tests__/app/api/site-images.test.ts:89`, `__tests__/app/api/sites-siteId-gallery.test.ts:104`, `__tests__/app/api/user-gallery-sir-upload.test.ts:74`, `cypress/e2e/archive_report.cy.ts:96` | Unit, API, E2E | S+F | Yes | Pass | - |
| US 7.0.8 | AT4 | A Steward's delete request is refused and the SIR stays | `__tests__/components/queries.archive-report.test.ts:60`, `__tests__/components/queries.rollback.test.ts:108,119,135`, `cypress/e2e/archive_report.cy.ts:118` | Unit, E2E | F | Yes | Pass | - |
| US 7.0.8 | AT5 | A failed delete shows an error and the SIR stays | `__tests__/pages/AdminReports.archived.test.tsx:125`, `__tests__/pages/ArchiveReportModal.test.tsx:71`, `__tests__/components/queries.archive-report.test.ts:207`, `cypress/e2e/archive_report.cy.ts:150` | Page, Unit, E2E | F | Yes | Pass | - |

Notes:

- 7.0.1 AT1: the PDF job (`processPdfJob`) is mocked in `pdf.test.ts` and
  `SirPdfExportButton.test.tsx`.
- 7.0.1 AT3: a single SIR export includes every photo, past the bulk cap, and a WebP photo is
  converted to JPEG ([PR #237](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/237)). No test compares the rendered PDF with the SIR page.
- 7.0.5 AT1: `AdminGallery.test.tsx` deletes an image in the admin gallery and checks that it
  leaves the gallery and that the other images stay. When the server refuses, the image stays. The
  other tests check the row delete and the `onDeleted` callback. No test renders the site gallery
  or a report after a delete, so the status is partial.
- 7.0.5 AT3: the S3 client is mocked.
- 7.0.6: the 50-site cap was removed before Fall 2026, in commit `dde6ccb` (July 22, 2026, Winter
  2026 team). [PR #237](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/237) added paging, so the report and photo queries of an export
  read past the PostgREST limit of 1000 rows, and added the 7.0.6 tests. `getSitesByNames` is not
  paged, so one export can name at most 1000 sites.
- 7.0.6 AT1 and AT2, failure cases: when a later page of the report or photo query fails, the
  query throws instead of returning the pages it read (`queries.exportPaging.test.ts:89,97,105`),
  and `fetchReportData` throws, so no export is made from part of the data
  (`pdfDataFetcher.test.ts:466,490,500`). `processPdfJob.test.tsx:79` marks the job failed when
  `fetchReportData` throws.
- 7.0.6 AT2: `queries.exportPaging.test.ts` reads 51 reports with the site page query
  (`getFormResponsesBySite`) and with the bulk export query (`getFormResponsesForSiteIds`), and
  checks that the answers are equal. Both leave out archived and deactivated reports. The test
  compares the data, not the rendered PDF.
- 7.0.6 AT3: `pdf.test.ts:372,384` (a Steward asks for a site or multi-site export) are labelled
  for both 7.0.1 AT2 and 7.0.6 AT3.
- 7.0.7 AT1: `cypress/e2e/pdf_export.cy.ts` tests the selection of sections and dates, not the
  hiding of a question, so it is not listed.
- 7.0.8: the story is built as two steps, archive and delete for good from the archived reports
  page ([PR #165](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/165)). The tests mock the database functions and S3.
- 7.0.8 AT2: 'archives a report after the administrator confirms' checks that the report card
  leaves the admin site page. `queries.reports.test.ts` checks that the report list filters on
  `archived_at is null`. `archive_report.cy.ts:71` archives a report on a local Supabase and checks
  that it is gone from the admin site page and from `/detail/<site>` after a reload. Failure
  cases: when the archive fails, the report stays on the admin site page and the dialog shows the
  error (`AdminSiteDetails.test.tsx:1197`). A Steward's archive makes no database call, and a
  missing or already archived report returns the database error (`queries.archive-report.test.ts:119,130`).
- 7.0.8 AT3: the gallery tests check that the attachment queries filter on
  `form_responses.archived_at is null`. `archive_report.cy.ts:96` reads the site gallery API of a
  local Supabase before and after the archive. Failure cases: a refused delete,
  or a delete of a missing or unarchived report, removes no S3 files
  (`queries.archive-report.test.ts:139,146`).

## Proof of concept (Sprint 4)

The stories and ATs are in the [proof of concept backlog](poc-backlog-polished.md).
[PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) merged them into
`sprint-4`. The `webapp-tests` check of PR #356 passed. The PR records a local Jest run of 2189
passed, 36 skipped and 0 failed. API tests call the `/api/v1` route handlers with a mocked
Supabase service client. Component tests render the v2 pages with mocked API calls.
US 10.0.1 is in review in [PR #428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428).

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 8.0.2 | AT1 | A site saved with a name and the organization shows in the organization's site list | `__tests__/app/api/v1/orgSites.test.ts:51,60`, `__tests__/app/v2/OrgSitesPage.test.tsx:27,41`, `cypress/e2e/org_sites.cy.ts` | API, Component, E2E | S+F | Yes | Pass (Jest); E2E pending | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452) |
| US 8.0.2 | AT2 | A created site keeps its details without a government ID | `__tests__/app/api/v1/orgSites.test.ts` (8.0.2 AT2), `cypress/e2e/org_sites.cy.ts` | API, E2E | S+F | Yes | Pass (Jest); E2E pending | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452) |
| US 8.0.2 | AT3 | No name: no site is created and the name field is marked | `__tests__/app/v2/OrgSitesPage.test.tsx:48,58`, `cypress/e2e/org_sites.cy.ts` | Component, E2E | F | Yes | Pass (Jest); E2E pending | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452) |
| US 8.0.3 | AT1 | A valid polygon shows a preview and can be saved | `__tests__/lib/poc/boundaryFile.test.ts:20,24,37`, `__tests__/app/v2/BoundaryUpload.test.tsx:34`, `__tests__/app/api/v1/orgSites.test.ts:106`, `cypress/e2e/org_boundary_upload.cy.ts` | Unit, Component, API, E2E | S | Yes | Jest passes. E2E pending. | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453) |
| US 8.0.3 | AT2 | The map shows the saved site boundary and the protected area search finds it | `__tests__/app/api/v1/orgSites.test.ts:106`, `__tests__/app/api/v1/boundaries.test.ts` (8.0.3 AT2), `__tests__/app/v2/mapCanvas.test.tsx` (8.0.3 AT2), `cypress/e2e/org_boundary_upload.cy.ts` | API, Component, E2E | S+F | Yes | Pass (Jest); E2E pending | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#364](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/364), [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453) |
| US 8.0.3 | AT3 | A file that is not valid is refused with a reason and the old boundary stays | `__tests__/lib/poc/boundaryFile.test.ts:58`, `__tests__/app/v2/BoundaryUpload.test.tsx:47,57,65,75`, `__tests__/app/api/v1/orgSites.test.ts:117,125`, `cypress/e2e/org_boundary_upload.cy.ts` | Unit, Component, API, E2E | F | Yes | Jest passes. E2E pending. | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453) |
| US 8.0.6 | AT1 | An asset added with its type and location shows in the site's asset list | `__tests__/app/api/v1/assets.test.ts:55,74`, `__tests__/app/v2/SiteAssets.test.tsx:52` | API, Component | S | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 8.0.6 | AT2 | The gate shows its three signs and its lock status | `__tests__/app/api/v1/assets.test.ts:55,94,103`, `__tests__/app/v2/SiteAssets.test.tsx:38,73` | API, Component | S+F | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 8.0.6 | AT3 | No asset type: the asset is refused and the type field is marked | `__tests__/app/v2/SiteAssets.test.tsx:92` | Component | F | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.1 | AT1 | A standing inspection order with no end date is created, and a visit can be logged on it | `__tests__/app/api/v1/workOrders.test.ts:263,284,289`, `__tests__/app/api/conditions.test.ts:172,182`, `__tests__/app/v2/WorkOrdersPage.test.tsx:167,195` | API, Component | S+F | Yes | Pass | [#428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428) |
| US 10.0.1 | AT2 | Two visits on different days are on the open standing order, and it stays open | `__tests__/app/api/v1/workOrders.test.ts:304,327`, `__tests__/app/v2/WorkOrdersPage.test.tsx:207,233` | API, Component | S+F | Yes | Pass | [#428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428) |
| US 10.0.1 | AT3 | No site: no standing order is created and the site field is marked | `__tests__/app/api/v1/workOrders.test.ts:263,338`, `__tests__/app/v2/WorkOrdersPage.test.tsx:167,240,254` | API, Component | S+F | Yes | Pass | [#428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428) |
| US 10.0.2 | AT1 | A report with a pin, a severity and a photo is linked to the inspection | `__tests__/app/api/conditions.test.ts:42,58,150`, `__tests__/app/v2/SiteConditions.test.tsx:73,94` | API, Component | S | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.2 | AT2 | Two reports of one inspection show as separate pins | `__tests__/app/api/conditions.test.ts:66`, `__tests__/app/v2/SiteConditions.test.tsx:106` | API, Component | S | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.2 | AT3 | A failed photo upload is shown and the report is not saved | `__tests__/app/api/conditions.test.ts:84,164`, `__tests__/app/v2/SiteConditions.test.tsx:123` | API, Component | F | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.3 | AT1 | A filter by site, severity or status shows the matching conditions with pin, photo and status | `__tests__/app/api/v1/orgConditions.test.ts:59,77,84`, `__tests__/app/v2/OrgConditionsPage.test.tsx:53,68,143` | API, Component | S+F | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.3 | AT2 | A new condition gets a severity and moves to Reviewed | `__tests__/app/api/v1/orgConditions.test.ts:94`, `__tests__/app/v2/OrgConditionsPage.test.tsx:75` | API, Component | S | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.3 | AT3 | A Resolved condition cannot move back, and its status stays | `__tests__/app/api/v1/orgConditions.test.ts:107,116,129`, `__tests__/app/v2/OrgConditionsPage.test.tsx:87,98` | API, Component | F | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.4 | AT1 | A work order shows what to do, where, the target date, the hours and the skills | `__tests__/app/api/v1/workOrders.test.ts:67,118,124,147,153`, `__tests__/app/v2/WorkOrdersPage.test.tsx:69` | API, Component | S+F | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.4 | AT2 | A linked condition shows on the order, and the condition shows the link | `__tests__/app/api/v1/workOrders.test.ts:162,179,211,220`, `__tests__/app/v2/WorkOrdersPage.test.tsx:97,116`, `__tests__/app/v2/OrgConditionsPage.test.tsx:107` | API, Component | S+F | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.4 | AT3 | A target date in the past is refused | `__tests__/app/api/v1/workOrders.test.ts:99,112`, `__tests__/app/v2/WorkOrdersPage.test.tsx:122` | API, Component | F | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.5 | AT1 | One work order has both tasks with their pins and photos | `__tests__/app/v2/WorkOrdersPage.test.tsx:140` | Component | S | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.5 | AT2 | Both conditions link to the same order, and no second order is made | `__tests__/app/v2/WorkOrdersPage.test.tsx:140` | Component | S | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.5 | AT3 | Conditions from two sites cannot be combined, and the message says why | `__tests__/app/api/v1/workOrders.test.ts:192`, `__tests__/app/v2/OrgConditionsPage.test.tsx:125` | API, Component | F | Yes | Pass | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 11.0.3 | AT1 | A clock-in at 10:15 and a clock-out at 11:45 save one 90-minute entry; all entry pages count toward the total, fresh data shows it, and a closed order, an archived or inactive site, a missing clock or a failed entry page is refused | `__tests__/app/api/v1/workClock.test.ts` (AT1), `__tests__/app/v2/WorkClockPage.test.tsx` (AT1) | API, Component | S+F | Yes | Pass | [#429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429) |
| US 11.0.3 | AT2 | The entry has no role, so two roles on one work party cannot make two entries; a race on the unique index returns the open entry (partial) | `__tests__/app/api/v1/workClock.test.ts` (AT2) | API | S+F | Yes | Pass (partial) | [#429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429) |
| US 11.0.3 | AT3 | A second clock-in returns the running entry, inserts nothing and shows the running clock; fresh data replaces a cached clock and keeps keyboard focus, and a running entry past the first 1000 entries is found | `__tests__/app/api/v1/workClock.test.ts` (AT3), `__tests__/app/v2/WorkClockPage.test.tsx` (AT3) | API, Component | S+F | Yes | Pass | [#429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429) |
| US 11.0.3 | AT4 | A failed clock-out answers 500 and the page says "The time was not saved." and keeps the running clock | `__tests__/app/api/v1/workClock.test.ts` (AT4), `__tests__/app/v2/WorkClockPage.test.tsx` (AT4) | API, Component | S+F | Yes | Pass | [#429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429) |
| US 13.0.1 | AT1 | A volunteer's 90 and 30 minutes across two orders total 2 hours in separate rows. A shift that crosses the range end counts in full if it starts in range. An empty range shows zero. | `__tests__/app/api/v1/volunteerHours.test.ts` (AT1), `__tests__/app/v2/VolunteerHoursPage.test.tsx` (AT1) | API, Component | S+F | Yes | Pass | This PR |
| US 13.0.1 | AT2 | A running clock started in the range shows elapsed minutes separately. After clock-out, rerun the report to include that shift in the total. A 403 or 500 shows an error and hides the old results. | `__tests__/app/api/v1/volunteerHours.test.ts` (AT2), `__tests__/app/v2/VolunteerHoursPage.test.tsx` (AT2) | API, Component | S+F | Yes | Pass | This PR |
| US 13.0.1 | AT3 | Missing, invalid or reversed dates are refused. A corrected range or a single Edmonton day is accepted. | `__tests__/app/api/v1/volunteerHours.test.ts` (AT3), `__tests__/app/v2/VolunteerHoursPage.test.tsx` (AT3) | API, Component | S+F | Yes | Pass | This PR |

Notes:

- The API and component tests from PR #356 use mocks. The
  [browser test tasks](project-management.md#poc-browser-test-tasks) track one open check per story.
  Run those checks with the PoC migration and fixtures in a test Supabase.
- 8.0.2: the local-stack Cypress spec checks the selected organization's list, opens the saved site
  again without a government ID, and checks that a blank name leaves the list as it was. The browser
  result is pending. The AT2 Jest test reads the site back and checks that a failed read returns an error.
- 8.0.3 AT2: the Jest tests use mocks to check the saved link, the returned geometry and the map
  highlight. The local E2E spec opens the main map, checks the coordinates in the response and
  finds the boundary in the protected area search. The browser result is pending.
- 8.0.3: the upload also reads KML (`boundaryFile.test.ts:37`). US 8.0.4 (KML) has no rows of its own.
- 10.0.2: the story and AT labels are split between the `describe` name (`(US 10.0.2)`) and the
  test name (`(AT1)`).
- 10.0.1: the UI tests name the story and the AT in the test name. [PR #428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428)
  is in review and is not merged.
- 10.0.1: there is no Cypress test for the standing work order flow.
- 11.0.3: AT2 is partial. The work party of US 11.0.1 and the sign-up of US 11.0.2 are not merged,
  so the test proves the entry has no role dimension and a race cannot make two open entries. The
  full two-role test waits for US 11.0.2.
- 11.0.3: there is no Cypress test. The new migration `20261106010000_create_work_order_time_entries.sql`
  is not applied to the Supabase project that Cypress uses, the same reason as the other PoC screens.
- 13.0.1: Cypress was omitted. The API and component tests use fixture shifts and open clocks.
  A browser check with actual shifts needs the PoC time-entry migration and test work orders.

## Sprint 4 course stories

These Sprint 4 stories had no code and no test on November 3, 2026. US 1.0.5 has local API and
component tests on `feat/inspection-activity-points`. US 5.0.6 got code and tests on
`feat/access-request` on November 6, 2026; the story is in review and is not merged. US 5.0.9
has local status-page tests on `feat/access-request-status`. The ATs are in
[User Stories](user-stories.md).

| US | ATs | Status |
|---|---|---|
| US 1.0.5 | AT1 to AT3 | Pass (local Jest). React component tests cover the UI. Cypress is omitted because the full report and photo flows write to Supabase and S3. |
| US 5.0.5 | AT1 to AT11 | Not yet tested |
| US 5.0.6 | AT1 to AT10 | Tested (Jest and API; the Cypress spec is written but not run; provider sign-in is manual) |
| US 5.0.7 | AT1 to AT11 | Not yet tested |
| US 5.0.8 | AT1 to AT9 | Not yet tested |
| US 5.0.9 | AT1 to AT7 | Pass (local Jest). Cypress cases for the pending and rejected screens await a run. The database permission tests were not rerun for this revision. Component tests cover Edit account. US 5.0.7 tracks formal request review. |
| US 7.0.3 | AT1 to AT3 | Jest pass on the story branch; the E2E specs are not run yet ([#445](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/445)) |

Add one row for each AT to the table of the story's area when the story's PR adds its tests.

## Sprint 4 dev tasks

| Task | Test file(s) | Status |
|---|---|---|
| Share the stats cards, the view toggle, the report cards, the question comparison and the image gallery between the steward site page and the admin site page (#377) | `__tests__/components/SiteDetailShared.test.tsx`, `__tests__/pages/SiteDetails.test.tsx`, `__tests__/pages/SiteDetailsImageGallery.test.tsx`, `__tests__/pages/AdminSiteDetails.test.tsx` | Pass |

The two classic site pages stay in place, because the all-reports page, the profile page, the site
map, the site list and the report edit flow still link to them. Both pages now render the same
components from `components/site-detail/`. The markup, the text and the test IDs do not change.

## Sprint 2 dev tasks

| Task | Team | Test file(s) | Status |
|---|---|---|---|
| Improve authentication checks for admin routes | Beta | `__tests__/lib/admin-actions.test.ts`, `__tests__/lib/form-actions.test.ts`, `__tests__/components/queries.admin.test.ts`, `__tests__/components/queries.report-writes.test.ts` ([PR #242](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/242)), `__tests__/pages/AdminLayout.test.tsx` ([PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240)), and the 403 cases in `__tests__/app/api/` | Pass |
| Investigate and fix Invalid Identifier Supabase error (#128) | Alpha | - | Not yet tested |
| Update db names to not include "W26" as prefix (#129) | Alpha | - (#129 changed only the table names in mocks) | Not yet tested |
| Create and migrate the user model (#131) | Alpha | - | Not yet tested |
| Fix site inspection page resetting current page when app is exited temporarily (#87, [PR #164](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/164), [PR #236](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/236)) | Beta | `__tests__/pages/SiteInspectionReport.test.tsx:947` and the draft tests under 'W26 US 1.0.26 - Persist Site Inspection Form Draft' (`:847`) | Pass |
| Set up development, release, and feature branches | Gamma | - (no code) | - |

Other tests from the Sprint 2 fixes, now on `main`. They check fixes, not an AT.

| Test file | What it checks | PR |
|---|---|---|
| `__tests__/pages/AdminFormEditor.loading.test.tsx` | The form editor loads the sections and the questions once, and an older questions load does not undo a toggle | [PR #261](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/261) |
| `__tests__/components/queries.sitesOnline.test.ts:49,81,111` | `getSitesOnline` asks for the newest dated and the newest undated report of each site, not every report | [PR #261](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/261) |
| `__tests__/lib/admin-actions.test.ts:77,97` | `getAllUsers` reads every page of users, and returns nothing when a later page fails | [PR #261](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/261) |
| `__tests__/pages/Sites.test.tsx` | The first-visit tutorial is stubbed, so the suite no longer fails at random | [PR #261](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/261) |

## Coverage summary

Sprint 2 stories, as of October 12, 2026, with the local Cypress and database rule runs.

| Story | Team | ATs | Covered | Partial | None |
|---|---|---|---|---|---|
| US 1.0.1 | Alpha | 5 | AT1 to AT5 | - | - |
| US 1.0.2 | Alpha | 6 | AT1 to AT6 | - | - |
| US 2.0.2 | Gamma | 6 | AT1 to AT6 | - | - |
| US 2.0.3 | Beta | 5 | AT1, AT2, AT3, AT5 | AT4 | - |
| US 2.0.4 | Gamma | 4 | AT1, AT2, AT4 | AT3 | - |
| US 2.0.5 | Gamma | 4 | AT1 to AT4 | - | - |
| US 2.0.6 | Beta | 3 | AT1 to AT3 | - | - |
| US 2.0.10 | Gamma | 3 | AT1 to AT3 | - | - |
| US 3.0.2 | Alpha | 4 | AT1 to AT4 | - | - |
| US 4.0.6 | Beta | 2 | AT1, AT2 | - | - |
| US 5.0.4 | Alpha | 3 | AT1 to AT3 | - | - |
| US 7.0.1 | Gamma | 3 | AT1, AT2 | AT3 | - |
| US 7.0.5 | Beta | 5 | AT2, AT4, AT5 | AT1, AT3 | - |
| US 7.0.6 | Gamma | 4 | AT1 to AT4 | - | - |
| US 7.0.7 | Beta | 5 | AT1 to AT5 | - | - |
| US 7.0.8 | Gamma | 5 | AT1 to AT5 | - | - |
| **Total** | | **67** | **62** | **5** | **0** |

On October 9 the totals were 33 covered, 23 partial and 11 with no test. On `main` at `9009d0d`
they were 51 covered, 15 partial and 1 with no test (2.0.2 AT5). The tests that came in after the
freeze covered 2.0.2 AT5, 2.0.5 AT1, AT2 and AT4, 2.0.6 AT2 and 7.0.6 AT2. Every AT now has a
test.

**Code coverage** of the same local run (`npm run test:ci`, October 13): statements 85.06%,
branches 74%, functions 78.61%, lines 87.56%. The run fails below the thresholds in
`webapp/jest.config.ts` (statements 83, branches 72, functions 77, lines 85).

Sprint 3 coverage after the October 26 close-out checks and the Sprint 3 test additions. This
table measures coverage, not release approval.

| Story | Team | ATs | Covered | Partial | None |
|---|---|---|---|---|---|
| US 1.0.3 | Green | 3 | AT1, AT2, AT3 | - | - |
| US 1.0.4 | Green | 2 | AT1, AT2 | - | - |
| US 1.0.6 | Red | 3 | AT1, AT2, AT3 | - | - |
| US 2.0.1 | Red | 4 | AT2, AT3, AT4 | AT1 | - |
| US 2.0.8 | Blue | 3 | AT1, AT2, AT3 | - | - |
| US 2.0.9 | Red | 6 | AT1, AT2, AT3, AT4, AT5, AT6 | - | - |
| US 2.0.12 | Red | 5 | AT1, AT2, AT3, AT4, AT5 | - | - |
| US 2.0.13 | Red | 4 | AT1, AT2, AT3, AT4 | - | - |
| US 2.0.14 | Blue | 1 | AT1 | - | - |
| US 3.0.3 | Red | 2 | AT1, AT2 | - | - |
| US 4.0.2 | Red | 4 | AT1, AT2, AT3, AT4 | - | - |
| US 4.0.4 | Blue | 4 | AT1, AT2, AT3, AT4 | - | - |
| US 5.0.2 | Green | 4 | AT1, AT2, AT3, AT4 | - | - |
| US 6.0.1 | Blue | 5 | AT1, AT2, AT3, AT4, AT5 | - | - |
| **Total** | | **50** | **49** | **1** | **0** |

US 3.0.4 is removed, not an untested commitment. Every Sprint 3 AT now has at least one test,
and every Sprint 3 story has a test name with its story and AT label. The one partial row is
2.0.1 AT1. 1.0.3 AT1 is covered: its row above lists `ProfilePage.test.tsx:141,161` with the
result Pass, and this table used to count it as partial by mistake. 4.0.4 AT4 is covered by the
Sprint 4 follow-up in [#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332).

**Local run, October 27, 2026.** GitHub Actions minutes ran out, so the checks were run on a local
machine from `main` at `45f1cf99`, with a local Supabase and the local seed. Jest: 1900 passed, 36
skipped, 0 failed. Database suites against the real local Supabase: 4 suites, 36 tests passed. Type
check, lint and the production build passed. Cypress (the 10 specs of the CI list): 31 of 37 tests
passed, 3 failed, 3 skipped. The failures are in `profile.cy.ts` (1.0.2 AT5, out of date after the
1.0.6 dropdowns), `map_filter.cy.ts` (2.0.6, out of date after the old map was removed) and
`map_site_popup.cy.ts` (2.0.8 AT2, popup shows "Jan 14, 2026" for a report dated 2026-01-15 in a
time zone behind UTC). The results by spec are in the
[test plan](test-plan.md#local-run-october-27-2026). The team also connected a Cybera instance,
ran the tests there and had the results confirmed on it (reported by Saumya, October 27; the run
link and counts are not recorded yet).

Sprint 4 coverage on November 6, 2026, on `sprint-4`, `feat/standing-work-order` and `feat/work-clock`.
See [Sprint 4 course stories](#sprint-4-course-stories) for the course-story results. The Sprint 4
follow-ups cover 4.0.4 AT4 in [#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332),
2.0.1 AT1 in [#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329), and the revised
2.0.8 AT3 in [#331](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/331).

| Story | Team | ATs | Covered | Partial | None |
|---|---|---|---|---|---|
| US 8.0.2 | A | 3 | AT1, AT2, AT3 | - | - |
| US 8.0.3 | A | 3 | AT1, AT2, AT3 | - | - |
| US 8.0.6 | A | 3 | AT1, AT2, AT3 | - | - |
| US 10.0.1 | B | 3 | AT1, AT2, AT3 | - | - |
| US 10.0.2 | A | 3 | AT1, AT2, AT3 | - | - |
| US 10.0.3 | A | 3 | AT1, AT2, AT3 | - | - |
| US 10.0.4 | A | 3 | AT1, AT2, AT3 | - | - |
| US 10.0.5 | A | 3 | AT1, AT2, AT3 | - | - |
| US 11.0.3 | B | 4 | AT1, AT3, AT4 | AT2 | - |
| **Total** | | **28** | **27** | **1** | **0** |

## Close-out evidence notes

- The server ownership and required-answer tests already exist in `queries.report-writes.test.ts`.
  The previous plan did not list them. Browser checks confirmed an owner edit, preservation of
  the hidden flag, rejection of another steward's edit and absence of the hidden text for that steward.
- The earlier offline AT2–AT4 gap is covered by the local browser run with 96 saved tiles.
  It checks the cache path, missing-tile indicator and return to live requests. It does not
  test a production Protomaps key or a full reload of the app while offline.
- Password-reset AT1–AT4 passed against local Supabase with a delivered local SMTP message.
  Production SMTP, template and redirect settings still need the release owner's check.
- SIR-edit AT4: #332 checks a saved edit and a failed edit through the report readers, profile
  history and the single, site and multi-site PDF export paths. The tests use a mocked database.

## Known limits

- `.github/workflows/ci.yaml` runs Jest with the coverage gate (`npm run test:ci`), the type check,
  the build and a blocking lint (`--max-warnings 0`). `.github/workflows/e2e.yaml` runs ten
  specs against a local Supabase on PRs into `main` and `release`. The comment in the workflow names
  each excluded spec and the reason. The other specs, for example `disable_site_profile.cy.ts`, need
  the production inspection form, fixed report ids or S3, and are not run in CI. The E2E results on
  this page are from a local run of the earlier seven, not from CI.
- The Cypress specs read their logins from `Cypress.env()` ([PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240)). Each developer copies
  `webapp/cypress.env.example.json` to `webapp/cypress.env.json` before a run.
- Most unit and API tests mock Supabase and S3. They do not test row level security or a real
  bucket.

## Inherited story IDs in test names

Inherited test names use Winter 2026 story IDs. Since [PR #243](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/243) these names start with
`W26`, for example `W26 US 1.0.1 - Access Site Inspection Form on Web Application`. They are not
evidence for the Fall 2026 story with the same number. A text search for `US 1.0.1` still finds
`W26 US 1.0.1`, so search for the Fall 2026 label format, for example `(1.0.1 AT` or `US 1.0.1 AT`.

| Test file | Name in the test | Read as |
|---|---|---|
| `__tests__/pages/SiteDetails.test.tsx:399` | W26 US 1.0.1 - Access Site Inspection Form on Web Application | W26 US 1.0.1 |
| `__tests__/pages/SiteInspectionReport.test.tsx:301` and later | W26 US 1.0.2, 1.0.4, 1.0.5, 1.0.7, 1.0.8, 1.0.11, 1.0.12, 1.0.14, 1.0.16, 1.0.26, 1.0.27, 1.0.28 | W26 US 1.0.x |
| `__tests__/pages/ProtectedAreaDesignation.test.tsx:61`, `SectionFiveHumanActivities.test.tsx:207`, `SectionSixNeedsDone.test.tsx:116`, `ImageCaptionUpload.test.tsx:61`, `OverallImpressionSite.test.tsx:89`, `INaturalistSubmissions.test.tsx:79` | W26 US 1.0.9, 1.0.13, 1.0.15, 1.0.18, 1.0.6, 1.0.10 | W26 US 1.0.x |
| `__tests__/pages/ImageUploadSectionPersistence.test.tsx:96` | W26 US 2.0.2 - Image Metadata | W26 US 2.0.2 |
| `__tests__/components/UploadImages.test.tsx:29`, `cypress/e2e/homepage_image_upload.cy.ts:77` | W26 US 2.0.8 - User Upload of Standalone Site Images | W26 US 2.0.8 |
| `__tests__/pages/UserEditSiteInspectionForm.test.tsx:612`, `cypress/e2e/edit_site_inspection_form.cy.ts:6` | W26 US 1.0.22 - (User) Edit My Site Inspections Form | W26 US 1.0.22 |

Files with both kinds of ID. Read each test by its own label:

- `__tests__/components/TermsContent.test.tsx:15` is labelled `(5.0.4 AT3)`. It checks the terms
  page, which `SiteInspectionReport.test.tsx:301` also tests under `W26 US 1.0.4 - Have access to
  the Terms and Conditions`. Fall 2026 US 1.0.4 is a different story (activity aggregates).
- `__tests__/pages/SiteDetails.test.tsx:190` and `:198` are labelled `(3.0.2 AT1)`. The same file
  has the `W26 US 1.0.1` suite at line 385. Fall 2026 US 1.0.1 is a different story (user
  profiles).
- `__tests__/middleware.test.ts:53` names `US 3.0.8`, a story that was removed. See
  [Other access tests](#5-access-and-accounts).

## Archive: Winter 2026 matrix

The Winter 2026 team kept their matrix in a spreadsheet. We keep the link for reference only. We do
not update it for Fall 2026.

[View the Winter 2026 Traceability Matrix](https://docs.google.com/spreadsheets/d/1lidLGHJA07vB-MdxcdPFwCnxkWpWXxtmATjuhJUGd7k/edit?usp=sharing)

## V3 production feedback — October 31, 2026

The IDs below refer to the client's numbered feedback, not new course story numbers. Items
10–12 refer to the three future improvements that the user asked to include. Jest uses mocked
Supabase and S3. Browser checks are read-only; the release record is in
[SAPAA Dev Production](sapaa-dev-production-deployment.md).

| Feedback / AT | Expected result and failure case | Test path | Status |
| --- | --- | --- | --- |
| V3-01 AT1 | List defaults to A–Z; an invalid sort falls back to A–Z | `webapp/__tests__/app/v2/siteControls.test.tsx` | Automated |
| V3-02 AT1 | Visible sort changes the order; other filters remain | `webapp/__tests__/app/v2/siteControls.test.tsx` | Automated |
| V3-03 AT1 | Z–A reverses name order; source data is not changed | `webapp/__tests__/app/v2/siteControls.test.tsx` | Automated |
| V3-04 AT1 | Approved admin can correct an incomplete historic report | `webapp/__tests__/components/queries.report-writes.test.ts`, `webapp/__tests__/pages/UserEditSiteInspectionForm.test.tsx` | Automated |
| V3-04 AT2 | Another user or unapproved admin cannot write; owner required-field validation remains | `webapp/__tests__/components/queries.report-writes.test.ts`, `webapp/__tests__/pages/UserEditSiteInspectionForm.test.tsx` (4.0.4 AT2/AT3) | Automated |
| V3-05 AT1 | Map list defaults to A–Z; invalid sort cannot select urgency by accident | `webapp/__tests__/app/v2/siteControls.test.tsx` | Automated |
| V3-06 AT1 | Clear all removes carried search, county, view, boundary, and selection; map mode remains | `webapp/__tests__/app/v2/siteControls.test.tsx`, `webapp/__tests__/app/v2/map.test.tsx` | Automated |
| V3-07 AT1 | Area filters use a centered modal; closing does not change selections | `webapp/__tests__/components/MapAreaFilters.test.tsx` | Automated |
| V3-07 AT2 | Toolbar measurement starts after desktop-to-phone resize; absent controls do not set a false height | `webapp/__tests__/app/v2/mapSheet.test.tsx` | Automated |
| V3-08 AT1 | Content links open separately; email/phone schemes remain valid | `webapp/__tests__/components/MarkdownText.test.tsx` | Automated |
| V3-09 AT1 | Missing visit answer uses report date; an existing answer is preserved | `webapp/__tests__/components/queries.report-writes.test.ts` | Automated |
| V3-09 AT2 | Edit does not fill current account/date values; unknown historic fields remain blank | `webapp/__tests__/app/v2/reportFormRetention.test.tsx` | Automated |
| V3-10 AT1 | Explicit action copies shared photo fields; captions stay separate and incomplete uploads remain blocked | `webapp/__tests__/components/UploadImages.test.tsx` | Automated |
| V3-11 AT1 | Missing required answers have text and invalid state; correction clears the state; new-report autofill remains | `webapp/__tests__/app/v2/reportFormRetention.test.tsx` | Automated |
| V3-12 AT1 | Owner/admin can edit photo fields; both photo lists refresh | `webapp/__tests__/app/api/photo-metadata.test.ts`, `webapp/__tests__/app/v2/photoActions.test.tsx` | Automated |
| V3-12 AT2 | Other users, unapproved callers, invalid fields/dates, missing rows, and save errors cannot produce a false success | `webapp/__tests__/app/api/photo-metadata.test.ts`, `webapp/__tests__/app/v2/photoActions.test.tsx` | Automated |

No Cypress test was run or added to the production release checks. Repository rules prohibit
running Cypress because its tasks write to the shared production database. React interaction
tests cover the changed controls. Physical phone and real data write checks remain human checks.


### Remaining map-branch integration

The branch audit adds recovery coverage for US 2.0.1 AT2/AT3 in
`webapp/__tests__/pages/Sites.test.tsx`, `webapp/__tests__/components/SiteMap.test.tsx`, and
`webapp/__tests__/app/v2/map.test.tsx`. Failed boundary reads can be retried on map entry;
failed track reads show a note instead of a false empty success. The v2 retry retains the map
and clears the error after a successful read. See [Branch Integration Audit](branch-integration-audit.md).

## SAPAA Dev release pipeline — October 31, 2026

| Acceptance check | Success and failure coverage | Status |
| --- | --- | --- |
| release AT1 | `.github/scripts/test-sync-sapaa-dev.sh`: exact forward copy succeeds; old CI result is skipped without a rollback | Local test passed |
| release AT2 | Same test: a commit in course main can sync; unmerged source, divergent destination, and invalid input are rejected | Local test passed |
| release AT3 | Same test: local private-source fetch clears the checkout authorization header; destination authorization is retained | Local test passed |
| release AT4 | Vercel Production tracks SAPAA-Dev main, automatic domain assignment disabled; release requires manual promotion | Settings and App scope verified; prod CI 41250170369 and sync 41251999586 passed; Vercel build and manual promotion verified: Ready / Production Current at 719470e3 with stable domain; production screenshot in the guide |

This is a release configuration change with no app UI change. No Cypress test applies. The workflow is checked with `actionlint`; the full cross-repository run also requires the App installation and a reviewed workflow on course main.

Release runner check: CI and sync use the existing `self-hosted` runner after the owner decision. `actionlint` checks both workflows. The hosted run [41249841693](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/41249841693) failed before startup because of account billing; it is not a failed application test or a completed pipeline check.


## Go-live email — November 1, 2026

These feedback IDs distinguish the new email from the October 31 V3 improvements.
Each row covers the success path and the failed or unauthorized path. Tests mock data.

| Feedback / AT | Expected result and failure case | Test path | Status |
| --- | --- | --- | --- |
| GL-04 AT1 (#349) | Admin API edits permit missing required history; steward edits and new reports reject missing required answers; malformed dates remain invalid | `webapp/__tests__/lib/apiV1Reports.test.ts`, `webapp/__tests__/pages/UserEditSiteInspectionForm.test.tsx` | Automated |
| GL-08 AT1 (#350) | Content links open in a new tab; unsafe schemes render as text; normal app links retain their destinations | `webapp/__tests__/components/MarkdownText.test.tsx`, `webapp/__tests__/app/v2/reportDetailLinks.test.tsx` | Automated |
| GL-09 AT1 (#351) | Saved visit date and other answers remain; unknown historic dates are not filled with today; a new report still gets date autofill | `webapp/__tests__/lib/apiV1Reports.test.ts`, `webapp/__tests__/app/v2/reportFormRetention.test.tsx`, `webapp/__tests__/components/queries.report-writes.test.ts` | Automated |
| GL-10 AT1 (#352) | Admin navigation links to user approvals; a steward has no Users link | `webapp/__tests__/app/v2/adminGoLive.test.tsx`, `webapp/__tests__/lib/admin-actions.test.ts` | Automated |
| GL-11S AT1 (#353) | Direct assignment opens the existing search and saves a selected steward; save failure retains search; stewards have no control | `webapp/__tests__/app/v2/adminGoLive.test.tsx` | Automated |
| GL-11 AT1 (#354) | Explicit approved-account selection changes only the report owner; invalid IDs, unapproved targets, unauthorized callers, lookup and update failures cannot succeed | `webapp/__tests__/app/v2/adminGoLive.test.tsx`, `webapp/__tests__/lib/admin-actions.test.ts` | Automated |

No Cypress tests were added or run: repository rules prohibit Cypress because some tasks
write to production. React interaction tests cover the controls. Human review and real
browser acceptance remain pending. No production record was changed for these checks.
