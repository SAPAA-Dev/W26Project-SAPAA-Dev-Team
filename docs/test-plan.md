# Test Plan

This page names the test type for each acceptance test (AT) of the current sprint. It also names
the test that checks the AT now, or the test that the team plans to add. The
[Traceability Matrix](traceability-matrix.md) records the results of these tests.

The current plan is [Sprint 4](#sprint-4-test-plan). It was updated on November 3, 2026, on
`sprint-4`. The [Sprint 3 plan](#sprint-3-test-plan-past) is kept below as a record.
For Sprint 5, the [Sprint 5 QA test plan](sprint-5-qa-test-plan.md) gives the test cases, and
[Sprint 5 QA results](sprint-5-qa-results.md) records the evidence. The
[Sprint 5 manual acceptance tests](#sprint-5-manual-acceptance-tests) cover what the tools cannot check.

## Test types

| Type | What it checks | Tool | Where |
|---|---|---|---|
| Unit | One function or server action. Supabase, S3 and other services are mocks. | Jest | `webapp/__tests__/lib/`, `webapp/__tests__/components/queries.*` |
| Integration | One page, component or API route with its children. The server actions are mocks. | Jest and React Testing Library | `webapp/__tests__/pages/`, `webapp/__tests__/components/`, `webapp/__tests__/app/` |
| Database | One SQL function on a local Supabase, with no mocks. | Jest | `webapp/__tests__/db/` |
| E2E | A full user flow in a browser against a local Supabase. | Browser tooling; existing Cypress CI jobs | [Local release checks](sprint-3-release.md); `webapp/cypress/e2e/` |
| Manual | A flow that the tools cannot check, for example a device that goes offline. A team member does the steps and records the result in the PR. | Browser | The PR of the story |

Rules:

- Every AT has at least one automated test, unless the AT is marked Manual.
- An AT that refuses an action (for example "only the author can edit") has a test for the refusal,
  not only for the success scenario.
- Put the story and AT number in the test name, for example `'(4.0.4 AT2) ...'`. See
  [How to update this page](traceability-matrix.md#how-to-update-this-page).
- File paths are relative to `webapp/`. A number after a colon is the line of the test.

## How to read the Status column

| Status | Meaning |
|---|---|
| Exists | A test that checks the AT is on the sprint branch (`sprint-4` for Sprint 4, `sprint-3` for Sprint 3). |
| Partial | A test exists, but it checks only part of the AT. The note tells which part is missing. |
| Planned | No test exists yet. The team adds the named test with the story's PR. |
| Manual | The AT is checked by hand. The steps are in the note. |

## Sprint 5 manual acceptance tests

Added November 27, 2026 for [#563](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/563).
These tests cover the Sprint 5 work that Jest and Cypress cannot check: a real browser going
offline, a real file picker, a PDF opened by the browser, real email delivery, a screen reader,
visual contrast, GitHub settings and production data. The
[Sprint 5 closed work index](traceability-matrix.md#sprint-5-closed-work-index-563) links each
closed issue to its test.

Rules:

- Use a QA or local environment with test accounts. Do not write test data to production. See the
  [isolated Sprint 5 QA environment](sprint-5-qa-environment.md).
- Record the date, the tester, the commit or deployment URL, the browser and the device in the
  result. A tester must not be the person who wrote the feature.
- Write **Pass** or **Fail** and one line of evidence (for example the screenshot file name). For a
  failure, open an issue and put its number in the result.

| ID | Issue or story | Why it is manual | Steps | Expected result | Date | Tester | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MAT-S5-01 | US 4.0.2 offline map (Sprint 3), #552, #547 | Cypress cannot switch the device network off. | 1. Sign in as a steward in a QA build that has `NEXT_PUBLIC_PROTOMAPS_API_KEY`. 2. Open **Sites → Map** and save a small area. 3. Turn off the network and keep the tab open. 4. Under **Saved areas**, select **Open saved area**. 5. Pan and zoom inside the area, then outside it. 6. Take a screenshot of the opened saved area with the offline message visible, for the [steward guide](user-guide/steward.md#use-the-map-with-no-connection). | The map moves to the saved area. The saved tiles show inside the area. Outside the area, the missing tiles are shown as missing. The map shows "Offline. The basemap only shows saved areas." Closing the app and opening it again offline is a known limit that moved to the winter team (#552), so it is not part of this test. | | | Not yet run |
| MAT-S5-02 | US 8.0.3 KML or GeoJSON boundary upload | The test needs the browser file picker and a visual check of the map. | 1. Sign in as an admin on a PoC test database. 2. Open an organization site and go to **Site boundary**. 3. Select a `.kml` file with one polygon. 4. Check the preview, then select **Save boundary**. 5. Open **Sites → Map** and select the site. 6. Repeat step 3 with a file that has only a line. | Steps 4–5: "The boundary was saved." and the outline shows on the map. Step 6: the red message "The file has no polygon. Points and lines cannot be a site boundary." The saved boundary does not change. | | | Not yet run |
| MAT-S5-03 | F004 #358, #472, #473, F004a #525 | The browser opens the PDF. Jest mocks S3 and the PDF renderer. | 1. Sign in as an admin on QA data. 2. Select **Manage → Export PDF** for two sites, where one site has no report in the date range. 3. Wait for the job to finish. 4. Open the PDF. 5. Repeat with a selection that has only inactive reports. | Step 3: the job leaves "Making" and finishes. Step 4: the PDF opens in a new tab. It has the matching reports, and the site with no matching report is left out. Step 5: the dialog says why no PDF is made. | | | Not yet run |
| MAT-S5-04 | US 5.0.5 #382 | Real email delivery and the link in the email cannot be checked by Jest. | 1. On QA, create an account with a new test email address and accept both terms. 2. Open the test inbox. 3. Select the link in the email. | The confirmation email arrives. The link opens the app, and the access request shows as pending with the accepted terms version. | | | Not yet run |
| MAT-S5-05 | US 9.0.6 #393 | The test needs a real file picker, a phone camera photo and the preview. | 1. Sign in as a steward on a PoC test database. 2. Open **Profile → Certificates**. 3. Upload a JPEG certificate photo and a PDF. 4. Try a file of a type that is not allowed. | Both allowed files upload and show a preview. The refused file shows a reason and nothing is saved. | | | Not yet run |
| MAT-S5-06 | US 11.0.4 #403 | The after photo is taken with a phone camera. | 1. On a phone, sign in to a PoC test database as the assigned person. 2. Open an open work order. 3. Take an after photo and close the order. | The order shows as Completed with the after photo. A second account without the role cannot close it. | | | Not yet run |
| MAT-S5-07 | US 6.0.2 #434, US 6.0.3 #435 | Jest uses a fixture server. The real API and the CLI need a deployed app and a test token. | 1. On QA, create a read-only API token in **API tokens**. 2. Run the CLI to list sites with that token. 3. Revoke the token. 4. Run the same command again. | Step 2 lists the sites with no personal fields. Step 4 prints a clear message and exits with a status that is not zero. | | | Not yet run |
| MAT-S5-08 | F27 #598, #413 | Jest checks the ARIA attributes, not what a screen reader says. | 1. Turn on VoiceOver (macOS) or NVDA (Windows). 2. Open **Export PDF** and the photo upload dialog. 3. Use only the keyboard to move through each dialog and change each option. 4. Close the dialog with Escape. | Each option says its name and whether it is on or off. Focus stays in the dialog. After Escape, focus goes back to the control that opened it. | | | Not yet run |
| MAT-S5-09 | #368, #516 | Contrast and visible field borders need a visual check. | 1. Open the password recovery page and one other classic form. 2. Open a v2 form. 3. Tab through the fields. 4. Measure the border, placeholder and focus ring colours with a contrast checker. | Every field border is visible. Placeholder text and borders have a contrast ratio of at least 3:1. The focus ring is visible on each field. | | | Not yet run |
| MAT-S5-10 | #625 | No automated test checks this fix. | 1. On QA, credit a report to a person who has no login. 2. Note the report count on **People**. 3. Reassign the report to a login of the same person. | The People count does not change. The report is counted once. | | | Not yet run |
| MAT-S5-11 | #623 (PoC) | No automated test checks this fix. | 1. On a PoC test database, open a site with a gate that has a lock status. 2. Edit the asset, change **Type** to another type, then back to the saved type. 3. Save. | The saved lock status is shown again and is saved unchanged. | | | Not yet run |
| MAT-S5-12 | #415 | Branch protection is a GitHub setting. | 1. Read the effective rules of the sprint branch and of `main` without changing anything: `gh api repos/UAlberta-CMPUT401/F26project-SAPAA/rules/branches/sprint-5` and the same for `main` (or open the repository settings, **Rules**). 2. Check that the rules require a pull request with a review, and the required CI checks, and that the tester is not on a bypass list. 3. Find one earlier refused direct push (for example the `GH013` or `GH006` message in a terminal log or an old PR comment) and write its date and where it is recorded. Do **not** push a test commit to a real branch. | The effective rules require a review and the CI checks, and the tester has no bypass. An earlier direct push to the protected branch was refused. | | | Not yet run |
| MAT-S5-13 | F008 #360 | The site links are production data. There is no import code. | 1. Open Alexo (NA), Riverlot 56 and Clyde Fen on production as a steward. 2. Select the SAPAA website link and the iNaturalist link of each site. | Each link opens the page of that site, not the home page of the service. | | | Not yet run |
| MAT-S5-14 | #367 | No test checks the corrected text. | 1. Open the terms and conditions page. 2. Read section 1 and the Occupational Health and Safety section. | The sentence in section 1 is not repeated. The text says "visit:" and "if you are passionate". | | | Not yet run |

## Sprint 4 test plan

The planned Sprint 4 release date is November 17, 2026. The code freeze was scheduled for November 15.
The stories are in [User Stories](user-stories.md#story-status) and in the
[proof of concept backlog](poc-backlog-polished.md).

### November 17 execution record

Use the [current matrix](traceability-matrix.md#sprint-4-and-sprint-5-acceptance-evidence) for
the story IDs, numbered ATs, test paths and gaps. The earlier plan below records the evidence
at its stated dates.

| Evidence | Revision and target | Result | What remains |
| --- | --- | --- | --- |
| Local Jest, Node 22.23.5 | `9da2055`, credentials excluded | 252 suites passed, 18 skipped. 4,132 tests passed, 289 skipped, zero failed. Includes the updated API, component, PDF and local E2E guard tests. | The general run used no database URL. The opt-in check below covers selected SQL suites. |
| Opt-in Jest database suites, PostgreSQL 17.6 | `9da2055`, isolated local schema with synthetic fixtures | 41 cases passed across `work-parties-signup.test.ts`, `access-terms.test.ts` and `decide-access-requests.test.ts`. The cases include two connection guard checks. | Full database, signed-in browser and non-local checks remain separate. |
| Local static checks | `9da2055`, Node 22.23.5 | TypeScript and ESLint passed. | GitHub CI also checks the production build. |
| CI for reviewed head | `9da2055`, [run 44202275407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44202275407) | Cancelled by later pushes. | Superseded by the release head run below. |
| CI for the release head | #514 head (same code as `9da2055`), [PR checks](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/514/checks) | Queued when the [release record](sprint-4-release.md) was written. | Record the result before #514 merges. |
| Latest passing CI at the follow-up | `6554459`, [run 44164137655](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44164137655) | Web app type check, Jest, production build and lint, MkDocs and hooks passed. All three jobs ran on the self-hosted runner. | This is the prior docs commit, before PRs #508–#513. |
| Earlier local check | `2fca7bc` | Jest passed 4,061 and skipped 269. The [associated CI](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44160563420) was cancelled. | Historical result before the follow-up changes. |
| Browser automation history | `896f542`, [run 43502270803](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/43502270803) | Original organization site cases passed 3/3 on local Supabase. The overall job failed, including the boundary spec before it reached its checks. The job skipped the deployed step. | No passing deployed browser run was found. Expanded specs at the reviewed head still need a run. |
| Deployed public pages | [SAPAA Dev](https://w26-project-sapaa-dev-team.vercel.app) | Anonymous GET of `/login`, `/signup` and `/forgot-password` returned 200 on the follow-up. | No submission or email delivery was checked. |
| Deployed access refusal | Same stable domain without a session | GET of `/v2/sites`, `/v2/me` and `/api/v1/me` returned 307 to `/login`. | Signed-in acceptance needs approved synthetic accounts. The deployed revision and migration state remain open. |

The general command was `node node_modules/jest/bin/jest.js --maxWorkers=2 --forceExit` with
JSON and cache output outside the checkout. TypeScript used `tsc --noEmit --incremental false`.
ESLint used `--max-warnings 0 --ignore-pattern 'coverage/**'`.

The separate database check ran the three named Jest suites with `--runInBand`, using a
schema-only copy of the disposable local Supabase PostgreSQL database plus the reference rows
for GoA staff and Invited guest. The PostgreSQL client was bound to that review database.
No user rows were copied. The terms tests publish version 2 twice, retain version 1 and refuse
a stale acceptance. The work party tests cover the last-spot race, refusals and a single open
clock for a person holding two roles. The access-decision tests cover approvals and refusals,
including the two membership levels. The real checks used synthetic test rows. See the
[deployment check](sapaa-dev-production-deployment.md#november-17-deployment-check) for the separate
HTTP evidence.

### US 2.0.3 browser follow-up — November 17, 2026

[PR #509](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/509) adds success and
refusal/cancellation coverage for AT1–AT5 in `cypress/e2e/deactivate_site.cy.ts`. The spec and
its cleanup tasks require the disposable local seed. The earlier six cases passed in local
[E2E run 43502270803](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/43502270803).
The steward AT4 case checks that the seed site is inactive, opens the retained inspection as
a steward, and checks for a 200 response and the report answer. A human must run the expanded
spec against the disposable local seed to verify the browser cases.

The November 17 review fix also checks the database target used by every Node task in
`cypress.config.ts`. Before a client is created, `NEXT_PUBLIC_SUPABASE_URL` and the Cypress
`SUPABASE_URL` must identify the same local HTTP origin, including the port. Missing, remote
or mismatched targets are refused before reads, updates or cleanup. The browser's local-seed
check and cleanup guard remain in place. Mocked tests cover a remote Node target with local
browser settings for all seven tasks. The deployed workflow excludes all specs that call
these local-only tasks. The local workflow runs those specs with the same seed.

### Local PoC browser follow-up — November 17, 2026

Merged [PR #513](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/513) covers AT1–AT3 of US 8.0.2, 8.0.3, 8.0.6, 10.0.2 and
10.0.3 with success and failure cases. The five specs are listed in the local E2E job, never in
the deployed list. Each calls the shared local-seed guard before any fixtures or mutations.
A human uses the disposable stack, seeded admin, organization and local condition-photo bucket.
No live Supabase or S3 object is needed. Fixtures are reset with the local database.

The original `org_sites.cy.ts` cases passed 3/3 at `896f542` in [run 43502270803](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/43502270803).
#452 is complete for that recorded revision. `org_boundary_upload.cy.ts` failed before it
reached the new site's heading. Its navigation and map selector are updated, but #453 remains
open pending a successful run. #454–#458 also remain open. The new asset, reporting and review
specs and the added site/boundary cases are written, not executed. Type checks, lint and mocked
Jest checks do not change that browser status. See the [AT rows](traceability-matrix.md#browser-acceptance-follow-up-november-17-2026).

**PR #513 review update.** The asset AT2 failure case first saves a locked gate and its three
signs, then checks the visible summary before the failed reload. The reload must answer 500
and show the read error without the gate name or sign count. The boundary test keeps one
saved-boundary check after Cancel. The condition reporting AT2 case checks the saved coordinates
of both reports under the same inspection order. The revised browser cases still need a human run.

### Sprint 5 local browser follow-up

The full Sprint 5 QA cases are in the [Sprint 5 QA test plan](sprint-5-qa-test-plan.md).

The [November 19 run](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44629633760)
passed the boundary save refusal case and failed the main case because the test selector engine
could not match `:focus-visible`. #453 now uses the native browser check. The job stopped before
#454–#456 and did not include #457–#458.

PR #542 applies the same native focus check to `map_filter.cy.ts` and
`v2_site_picker_scroll.cy.ts`. Both still check keyboard focus and the appearance of the focus
ring. A human run of the updated specs is pending.

The same run shows two failures that the focus check does not change. `v2_site_picker_scroll.cy.ts`
failed at its `be.focused` assertion on line 86 in both viewports, before the focus ring check. `map_filter.cy.ts`
failed on line 41 because it could not find a visible `.maplibregl-canvas`. Read the next run of
these two specs against those causes. The job also reached the 30-minute limit after 19 of 22 specs,
so the limit is now 45 minutes to let the work order specs run.

Run the six specs together with the disposable local seed. Use `org_boundary_upload.cy.ts`,
`org_assets.cy.ts`, `condition_reporting.cy.ts`, `condition_review.cy.ts`,
`work_order_creation.cy.ts` and `work_order_combine_conditions.cy.ts` in `cypress/e2e/`.
All six are in `E2E_LOCAL_SPECS`. The combined order case checks a failed read, a blocked save,
retry with both selections still checked, and a single saved order with both tasks and links.
For each spec, record the source revision, target and result before closing its issue.

The work order component tests also use the app's cache hook. They open the form with an
expired conditions list, check that Save stays disabled during refresh and retry, then check
that both selected conditions are sent in one save after the retry succeeds.

### Deployed acceptance plan

1. Ask the deployment owner to record the environment URL, source SHA, migration state and
   test accounts and fixtures approved for it. A preview URL alone does not isolate the data.
   The deployment guide records a shared production Supabase project. Use a separate non-local
   DB, storage and test mailbox for write tests. Use only approved synthetic records.
2. On that deployment, start the human-run acceptance checks with one
   correct and one incorrect password for a designated synthetic steward, then verify that the
   rejected sign-in stays signed out. Check `You`, Sites, membership privacy and admin refusal
   with the corresponding accounts. Record the error or absence of data for each refusal. Use
   existing labelled browser specs only when their target and fixtures meet the workflow conditions below.
3. Run the tests below with one known fixture per expected result. Use the same app revision
   for the browser and API checks. Verify that a failure does not change the saved state.
4. Attach the run summary and case results to the related issues. Record the browser and device,
   verified app SHA, environment, test names, expected result, actual result and pass, fail or
   skip. Remove identifiers and credentials from screenshots and logs. Review changes before
   changing a milestone or closing an issue.

| User task and ATs | Expected success | Ordinary failure or refusal | Environment and fixture |
| --- | --- | --- | --- |
| Sign in and sign out, US 5.0.4 and US 5.0.9 AT1–7 | Approved account opens Sites. Sign out and reload or use Back. Pending or rejected fixture sees its own status. | One bad password stays signed out. A pending or signed-out user gets no protected profile. | Synthetic approved and pending or rejected accounts and a controlled sign-in attempt. |
| Request or review access, US 5.0.5–5.0.8 | Submit both terms, verify by test email, and approve or reject. Confirm decision, audit time and terms version. | Missing terms or invalid input does not save. A steward cannot decide a request. Failure preserves previous data. | Isolated DB and mailbox. Test Google and Microsoft only with approved test identities. Cypress cannot prove provider login by itself. |
| People and membership, US 1.0.7 and 9.0.1 | Open one synthetic membership from two test logins. In the isolated copy, edit the contact, reopen it and verify the updated value. | Stewards cannot merge or view another person's private contact. Invalid email is marked and the stored value stays the same. | Individual, household and duplicate-looking synthetic records. Test merge, undo and terms with disposable records only. |
| Reports, maps and points, US 7.0.3, 2.0.1 AT1 and 1.0.5 | Find a fixture site with and without a boundary. Read its report counts by date and its eligible contribution points. | An empty filter reports zero and a steward gets no admin summary. | Fixture sites and reports. Use the existing summary or map spec on its approved target. |
| Read-only API and CLI, US 6.0.2–6.0.3 | Page through the permitted fixture dataset with a pre-issued token. Compare JSON and CSV counts, and verify personal fields are absent. | Expired or revoked test token is refused. Test the write restriction in the isolated route suite. | Approved synthetic token and data only. Token use can change last-used metadata. |
| Site, boundary and assets, US 8.0.2, 8.0.3 and 8.0.6 | Create a fixture site, show the saved polygon and list a fixed asset. | Blank name, non-polygon file or missing asset type is refused. | Isolated organization, map and storage. Run [#452–#454](sprint-4-5-issues.md#sprint-5-tasks-and-revisions). |
| Conditions and repair, US 10.0.1–10.0.5 | Save a pinned condition, review it, link same-site conditions and display an open standing order's visits. | Missing pin, invalid date or a condition from another site is refused. | Two isolated sites, synthetic report and approved photo. Cross-check [#455–#458](sprint-4-5-issues.md#sprint-5-tasks-and-revisions). |
| Certificates, parties, time and close, US 9.0.4, 9.0.6–9.0.7, 11.0.1–11.0.4 and 13.0.1 | Review a fixture certificate, schedule a party, sign up for two qualified roles and record one clock. Close the order with an after photo and check the hours report. | A missing certificate, assigned-only refusal or full role leaves the saved spots unchanged. Invalid dates or open clocks prevent the relevant action. | Isolated storage, two synthetic organizations and known time entries. |
| PDF dialog and inspection retry, [#366](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/366) and [#422](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/422) | Open the PDF dialog over the site controls, Tab to **Cancel** and **Export PDF**, and close with Escape. A successful inspection retry clears the draft and opens Sites. | At 568 × 320 with a mocked export error, the dialog stays scrollable and the footer remains reachable. A refused submit preserves answers and waits for cleanup before enabling retry. | Read-only PDF check with mocked responses. Run the inspection cases only with synthetic reports and isolated storage. |
| Photo upload and dialog accessibility, [#413](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/413) | With a keyboard and screen reader, open the file picker, choose an approved image, select its Site with arrow keys and Enter, and hear the form and field names. Closing returns focus to the original control. Confirm a synthetic upload appears with the correct Site. | Cancel the picker, choose a refused file or simulate an upload error. An invalid input leaves Upload unavailable, and a failed request leaves the entered details available for retry. | Test both themes on narrow and wide viewports. Use synthetic photos and isolated storage for uploads. |

**Workflow follow-up.** The [current E2E workflow](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055/.github/workflows/e2e.yaml)
runs seven shared specs and 15 local-only specs on the disposable stack. With a deployed URL it
selects only the seven shared specs. PR #509 moved site creation, archive, deactivation, report
editing and other seed-dependent checks into the local-only list. Its tests verify the matching
loopback Supabase origin before a local Node task creates a client.

The deployed list still includes `profile.cy.ts`, which changes profile data, and
`password_reset_wrong_code.cy.ts`, which requests recovery codes. Treat both as write checks.
For a shared target, use an explicitly reviewed read-only set with approved synthetic accounts.
Before automating deployed acceptance, move or split the two specs and require a separate
isolated database, storage and mailbox for write cases.
[PR #542](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/542) registered the work order
creation and combination specs in the local E2E list. [PR #615](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/615)
reports that all 27 specs passed across separate local runs, including a rerun of the combination
spec with signed image responses checked. [#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458)
still tracks browser acceptance of the combined order on isolated fixtures, including display
of both photos.

### Earlier Sprint 4 plan and checks

The sections below retain the earlier plans, local checks and their boundaries. Later issue and
merge states are in the [issue register](sprint-4-5-issues.md).

### Client source review (November 16, 2026)

The [client requirements and app check](poc-client-requirements.md) and [source register](poc-source-register.md)
record the full `0531` folder and supplied transcript. IDs I01–I10, P01–P10, O01–O03, R01–R04,
G01–G08, and T01–T12 identify source requirements and decisions, not new passed ATs.

The user deferred the ten recorded app gaps to **Sprint 5** on November 16. Their implementation
tests and client-decision follow-ups belong with that work. Existing AT results and release checks
retain their recorded status.

Before a related implementation is called complete, check People versus login approval, clickable
dashboard filters, membership policy, member terms, required-address rules, legacy credit and undo,
CSV import limits, role capacity and multiple roles, certificate eligibility, optional-feature
controls, and the agreed history/print outputs. Give each new or changed AT a success and failure
test. Update the story and matrix after the required client decision, rather than treating a
mock-up as approval. This docs-only review did not run application or database tests.

### Scope

Updated on November 27, 2026: the status now records the tests that exist.

| Part | Stories | ATs | Test status |
|---|---|---|---|
| Course stories | US 1.0.5, 5.0.5, 5.0.6, 5.0.7, 5.0.8, 5.0.9, 7.0.3 | 54 | US 1.0.5 has local API and component tests on `feat/inspection-activity-points`. US 5.0.6 has Jest and API tests on `feat/access-request` (in review). US 5.0.9 has local component and server-page tests on `feat/access-request-status`. US 5.0.5, 5.0.7, 5.0.8 and 7.0.3 now have tests. See [Course stories](#course-stories). |
| Proof of concept, merged | US 8.0.2, 8.0.3, 8.0.6, 10.0.2, 10.0.3, 10.0.4, 10.0.5 | 21 | API and component tests cover 21 ATs. [Browser test tasks](project-management.md#poc-browser-test-tasks) track the open checks. |
| Proof of concept, in review | US 10.0.1 in [PR #428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428) | 3 | Exists: 3 ATs (Jest API and Component tests). |
| Proof of concept, in progress | US 11.0.3 in [PR #429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429), US 13.0.1 | 7 | Exists: US 11.0.3 AT1, AT3 and AT4; AT2 partial. US 13.0.1 AT1 to AT3 pass locally. |
| Proof of concept, not started | US 9.0.1, 9.0.4, 9.0.6, 9.0.7, 11.0.1, 11.0.2, 11.0.4 | See the backlog | Exists: tests for the 22 ATs of these stories in the [traceability matrix](traceability-matrix.md#proof-of-concept-sprint-4). US 9.0.1: `__tests__/app/v2/myMembership.test.tsx`, `__tests__/lib/membershipActions.test.ts`, `__tests__/lib/personProfileActions.test.ts`. US 9.0.4: `__tests__/app/api/v1/certificationTypes.test.ts`, `__tests__/app/v2/CertificationTypesPage.test.tsx`, `__tests__/db/certification-types.test.ts`. US 9.0.6: `__tests__/app/api/v1/certificates.test.ts`, `__tests__/app/v2/Certificates.test.tsx`, `__tests__/db/certificates.test.ts`. US 9.0.7: `__tests__/app/api/v1/certificateReviews.test.ts`, `__tests__/app/v2/CertificateReviews.test.tsx`, `__tests__/db/certificates.test.ts`. US 11.0.1: `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/ScheduleWorkPartyPage.test.tsx`, `__tests__/db/work-parties.test.ts`, `cypress/e2e/work_party_schedule.cy.ts`. US 11.0.2: `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/workPartySignup.test.tsx`, `__tests__/db/work-parties-signup.test.ts`, `__tests__/lib/poc/workPartyCertification.test.ts`. US 11.0.4: `__tests__/app/api/v1/workOrderAssignments.test.ts`, `__tests__/app/v2/WorkClockPage.test.tsx`, `cypress/e2e/work_order_completion.cy.ts`. |
| Sprint 3 follow-up | US 2.0.1 AT1 ([#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329)), US 2.0.8 AT3 ([#331](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/331)), US 4.0.4 AT4 ([#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332)) | 3 | Pass (local Jest). |
| Go-live fixes | [#349](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/349) to [#354](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/354) | - | [PR #355](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/355) merged into `main` on November 3. See the [go-live rows](traceability-matrix.md#go-live-email-november-1-2026) for test evidence. |

For US 2.0.1 AT1, the rendered map tests use fixtures for sites with and without boundaries,
and mock MapLibre to check the exact features it receives. They also check site search, the
normal site card and the admin KML import button. These component tests cover the v2 map change
without a seeded browser environment. For US 2.0.8 AT3, the popup and site page tests check
the link, the past SIR list, and the empty cases. The existing popup Cypress spec was not run.

### US 5.0.9 browser acceptance follow-up — November 17, 2026

`cypress/e2e/authorized_check.cy.ts` now contains AT1–AT7 with success and refusal or
opposite-state checks. Use the seeded pending, rejected and approved steward accounts. The
private decision-column test requires local Supabase and uses the applicant's own session.
No test changes another account's approval or request. The expanded Cypress suite is written,
not executed; `AGENTS.md` requires a human run. Existing Jest tests cover server errors and
owner filtering. These tests do not establish a new deployed acceptance result.

**PR #508 review update (November 17).** The local seed exports `STATUS_PENDING` and
`STATUS_REJECTED` logins and their `USER_ID` values. Both have real request rows with different
statuses; AT4 checks own-row success and other-row refusal in both directions. The original
`UNAPPROVED` fixture remains available to the empty onboarding tests. AT6 checks a 3xx response
to `/api/v1/me` with `followRedirect: false` and a `/login` location. Following that redirect
would return login HTML with status 200. The new browser cases still require a human run.

### Course stories

Updated on November 27, 2026: the status now records the tests that exist.

| Story | Type | Planned tests | Status |
|---|---|---|---|
| US 1.0.5 Earn Points for Inspection Activity | Unit, API, Component | Save a report for its site value (AT1). Add 2 points per direct photo (AT2). Show the total and recent contributions only on the owner's profile (AT3). Check incomplete reports, removed contributions, and profile errors. | Pass (local Jest). The end-to-end flow writes to Supabase and S3, so component tests with mock data cover the UI. |
| US 5.0.5 Request Access During Email Sign-Up | Unit, Integration, Database | The sign-up form fields, the two terms and the errors (AT1 to AT4, AT7). The account and the pending request, with the accepted terms version (AT5, AT6). A partial failure does not report success (AT8). A steward cannot read the private request data (AT9). | Pass (local Jest). AT6 and AT9 also pass on a local Supabase. Tests: `__tests__/pages/Signup.test.tsx`, `__tests__/pages/AccessRequest.test.tsx`, `__tests__/app/accessRequestPage.test.tsx`, `__tests__/app/api/access-request.test.ts`, `__tests__/app/signup-request.test.ts`, `__tests__/lib/accessRequestSubmission.test.ts`, `__tests__/components/auth.test.ts`, `__tests__/db/access-request-email-policy.test.ts` |
| US 5.0.6 Complete an Access Request With Google or Microsoft | Unit, API, Component, E2E, Manual | The provider buttons (AT1). The callback redirect to the access-request form (AT2, AT6, AT8, AT10). The prefilled provider name and email (AT3). The required reason and both terms, and optional phone and other details (AT4, AT5). The draft restore and the existing request status (AT7, AT9). A real Google or Microsoft sign-in is a manual check. The Cypress spec is written but not run. | Pass (local Jest and API; Cypress and provider sign-in not run) |
| US 5.0.7 Review and Decide Access Requests | Unit, Integration, Database | Approve and reject, and both status values (AT3 to AT6). The record of the decision (AT7, AT8). A non-admin is refused (AT9). | Pass (Jest). The database test passed on a local Supabase on November 17, 2026. Tests: `__tests__/lib/admin-actions.test.ts`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/components/AccountDetailsModal.test.tsx`, `__tests__/pages/AdminAccountManagement.test.tsx`, `__tests__/components/UserApprovalWorkflow.test.tsx`, `__tests__/db/decide-access-requests.test.ts` |
| US 5.0.8 Manage Access Terms | Unit, Integration | Edit and save the terms, and refuse empty terms (AT1, AT2). A non-admin is refused (AT7). A failed save keeps the old terms (AT8). | Pass (Jest and local database). Tests: `__tests__/lib/access-terms-actions.test.ts`, `__tests__/components/AccessTermsEditor.test.tsx`, `__tests__/pages/AccessTermsPage.test.tsx`, `__tests__/app/access-terms-route.test.ts`, `__tests__/db/access-terms.test.ts` |
| US 5.0.9 View My Access-Request Status | Routing, Component, Server page, Database, E2E | Check the original approval screen, admin rejection, status refresh and approval (AT1 to AT3). Test own status, denied administrator fields and anonymous access (AT4 to AT6). Check that approved accounts bypass terms (AT7). | Pass (local Jest). The database tests were not rerun for this revision. `authorized_check.cy.ts` covers pending and rejected sign-in and status refresh. Its Cypress run is pending. |
| US 7.0.3 See All Inspections in One View | Unit, Integration | The counts and the naturalness spread (AT1). The date range (AT2). A steward is refused (AT3). | Pass (Jest). AT1 and AT2 also pass in local Chrome. The Cypress run is pending. Tests: `__tests__/components/queries.sir-summary.test.ts`, `__tests__/pages/AdminDashboard.test.tsx`, `cypress/e2e/admin_inspection_summary.cy.ts` |

Each refusal AT (for example 5.0.7 AT9) needs a test of the refusal on the server, not only in the UI.

### Proof of concept (Exists)

The line of each test is in the [traceability matrix](traceability-matrix.md#proof-of-concept-sprint-4).

| Story | Type | Test | Status |
|---|---|---|---|
| US 8.0.2 Add a site that is not in the government data | API, Integration, E2E | `__tests__/app/api/v1/orgSites.test.ts`, `__tests__/app/v2/OrgSitesPage.test.tsx`, `cypress/e2e/org_sites.cy.ts` | Jest passes. Browser run pending ([#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452)). |
| US 8.0.3 Upload a GeoJSON site boundary | Unit, API, Component, E2E | `__tests__/lib/poc/boundaryFile.test.ts`, `__tests__/app/api/v1/orgSites.test.ts`, `__tests__/app/v2/BoundaryUpload.test.tsx`, `__tests__/app/api/v1/boundaries.test.ts`, `__tests__/app/v2/mapCanvas.test.tsx`, `cypress/e2e/org_boundary_upload.cy.ts` | Jest passes. Browser run pending ([#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453)). |
| US 8.0.6 Record fixed site assets | API, Integration | `__tests__/app/api/v1/assets.test.ts`, `__tests__/app/v2/SiteAssets.test.tsx` | Exists |
| US 10.0.1 Standing work order | API, Component | `__tests__/app/api/v1/workOrders.test.ts`, `__tests__/app/api/conditions.test.ts`, `__tests__/app/v2/WorkOrdersPage.test.tsx` | Exists ([PR #428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428)) |
| US 10.0.2 Report a site condition with a pin and photo | API, Integration | `__tests__/app/api/conditions.test.ts`, `__tests__/app/v2/SiteConditions.test.tsx` | Exists |
| US 10.0.3 Review site conditions | API, Integration | `__tests__/app/api/v1/orgConditions.test.ts`, `__tests__/app/v2/OrgConditionsPage.test.tsx` | Exists |
| US 10.0.4 Create a work order | API, Integration | `__tests__/app/api/v1/workOrders.test.ts`, `__tests__/app/v2/WorkOrdersPage.test.tsx` | Exists |
| US 10.0.5 Combine nearby conditions into one work order | API, Integration | `__tests__/app/api/v1/workOrders.test.ts`, `__tests__/app/v2/WorkOrdersPage.test.tsx`, `__tests__/app/v2/OrgConditionsPage.test.tsx` | Exists |
| US 11.0.3 Clock in and out on a work order | API, Integration | `__tests__/app/api/v1/workClock.test.ts`, `__tests__/app/v2/WorkClockPage.test.tsx` | Exists (AT2 partial) |
| US 13.0.1 Volunteer hours report | API, Component | `__tests__/app/api/v1/volunteerHours.test.ts`, `__tests__/app/v2/VolunteerHoursPage.test.tsx` | Pass locally. Checks grouping by volunteer and order, open clocks, repeat runs, 403 and 500 errors, and Edmonton date boundaries. |

US 11.0.3 also tests fresh data after the clock cache expires, keyboard focus after a refresh,
completed totals and running entries past 1000 rows, and an error on a later entry page. The UI
tests use the real cache hook with a mocked API. API tests also check the site filters on the
order list and clock-in, and that hiding a site does not block the caller's clock-out API. AT2
remains partial until US 11.0.2 merges.

Review fix checks for PR #429 on November 6, 2026:

| Check | Result |
|---|---|
| Clock API and page tests | 29 passed (19 API, 10 page) |
| Type check and lint of the changed TypeScript files | Passed |
| Full Jest suite | 2271 passed, 36 skipped, 1 failed |

The failure is `__tests__/pages/AccessRequest.test.tsx`, US 5.0.6 AT4. Its expected request body
does not have `termsVersion`, which the page sends. The test and page are unchanged from the
base branch. PR #429 does not fix this separate failure. Cypress and database migrations were
not run. The story is not complete while AT2 is partial.

Rules for the proof of concept:

- The API tests call the `/api/v1` route handlers with a mocked Supabase service client. Each story
  has success tests and failure tests ([PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356)).
- Run the E2E workflow on the test branch. Leave the deployed-site URL empty so the workflow
  starts a disposable Supabase, applies the PoC migration, and seeds the test admin. The local
  job includes `org_sites.cy.ts` for #452 and `org_boundary_upload.cy.ts` for #453. Record both
  browser results in the matrix before updating the story checklists.
- The field test at Riverlot 56 on **November 29, 2026** (time to be confirmed), is the manual check of the full path, from the
  condition report to the closed work order.

### Sprint 4 regression checks

Issue #423 adds a date regression in `webapp/__tests__/pages/SiteInspectionReport.test.tsx`.
The form uses May 31 in Edmonton when UTC is already June 1. The server tests in
`webapp/__tests__/components/queries.report-writes.test.ts` check future date rejection and the
use of the saved visit year when the submission is published and receives its inspection number.

Issue #372 adds tests in `webapp/__tests__/lib/dates.test.ts` for full and short dates, missing and
invalid values, and the day shown in Edmonton. The gallery tests check the date on the card and
in the image details. They also check search by the date shown on the card.

Issue #370 checks the count labels and scopes in the site lists, site detail cards and dashboard.
`webapp/__tests__/components/queries.reports.test.ts` checks the shared total and confirms that both
site detail pages count the same active reports when the result spans more than one database page.

Issue #362 tests the Sites confirmation in `webapp/__tests__/app/v2/SitesPage.test.tsx`.
`webapp/__tests__/pages/FormSubmissionPrevention.test.tsx` checks that submission refreshes a cached
site list, site page, Reports and You, and that a failed submission shows an error and keeps the answers.

### Report edit and history regression checks

Issue #332 checks all profile history rows across two pages in `__tests__/app/v2/profileHistory.test.tsx`
(1.0.3 AT1). `__tests__/lib/reportEditReadback.test.ts` checks the saved date and answers through the
site and report readers, profile history, and all three PDF export modes (4.0.4 AT4). It also checks
that the readers keep the previous values when the save fails. The edit form test checks refresh
of cached views. `__tests__/pages/AdminSiteDetails.test.tsx` checks the CSV and JSON exports.
`__tests__/lib/inspectionReport.test.tsx` checks the date and answer in the PDF content. These
tests mock the database and PDF renderer. The existing profile and report edit Cypress specs
cover the entry flows. The follow-up uses Jest for the new read and export checks.

### Sprint 4 summary

Updated on November 27, 2026: the status now records the tests that exist.

| Part | Stories | ATs | Exists | Partial | Planned |
|---|---|---|---|---|---|
| Course stories | 7 | 54 | 54 | 0 | 0 |
| Proof of concept, merged | 7 | 21 | 21 | 0 | 0 |
| Proof of concept, in review | 1 | 3 | 3 | 0 | 0 |
| Proof of concept, in progress | 1 | 4 | 3 | 1 | 0 |
| **Total** | **16** | **82** | **81** | **1** | **0** |

## Sprint 3 test plan (past)

This is the Sprint 3 plan for the Sprint 3 user stories
([#182](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/182)). The matrix records the
results ([#214](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/214)). The status is as
of October 27, 2026. The scope is 14 stories and 50 ATs after US 3.0.4 was removed. See
[release checks](sprint-3-release.md) for local browser evidence and open release checks. On
November 3, 2026, the line numbers were changed to point at the tests on `sprint-4`. Nothing else
in this section changed.

### 1.0.3 Show history of Site Inspections on a Steward's Profile (Green)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: the profile lists previous inspections with site and date | Integration | `__tests__/components/ProfilePage.test.tsx:141` (site and date of each row), `:161` (empty history), `:312`, `:318`, `:338` (paging) | Exists |
| AT2: a past inspection opens with its submitted information | Integration | `__tests__/components/ProfilePage.test.tsx:132` | Exists |
| AT3: hidden answers are not shown to other stewards | Unit, Integration | `__tests__/components/queries.exportPaging.test.ts:183`, `:209`; `__tests__/app/api/site-images.test.ts:157`, `:193`; `__tests__/pages/SiteDetails.test.tsx:610` | Exists |

Follow-up, November 8, 2026: `profileHistory.test.tsx` (1.0.3 AT1) loads twelve rows, checks the
ten rows on the first page, loads the second page, checks the last two rows, and keeps the rows
when the profile read fails. The matrix row is Pass.

### 1.0.4 Aggregate User Activity and Contributions on a user's profile (Green)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: the aggregates match the user's data | Unit, Integration | `__tests__/app/api/profile.test.ts` (contribution statistics), `__tests__/components/ProfilePage.test.tsx` | Passed locally after the shared-branch profile test fixes; required CI pending |
| AT2: a new report adds 1 to the SIR count | Integration | `__tests__/components/ProfilePage.test.tsx:173` loads the profile, remounts it after a new report and checks the count from 3 to 4 | Exists |

### 1.0.6 Select and Edit Skills and Focus Areas (Red)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: dropdowns offer existing values and Other | Integration | `__tests__/components/TagPicker.test.tsx:13,30`, `__tests__/components/ProfilePage.test.tsx:433` | Exists |
| AT2: typing suggests similar values | Unit, Integration | `__tests__/lib/profileTags.test.ts`, `__tests__/components/TagPicker.test.tsx:41` | Exists |
| AT3: saved changes appear on the profile | Integration | `__tests__/components/ProfilePage.test.tsx:433`, `__tests__/components/TagPicker.test.tsx:94` | Exists |

### 2.0.1 View Sites and Past Visits on an Interactive Map (Red)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: every active Site is drawn with its boundary | Integration, E2E | `__tests__/components/SiteMap.test.tsx` (boundary layer and error note, `:324`, `:1155`); `cypress/e2e/map_filter.cy.ts` | Partial: add a `(2.0.1 AT1)` test that checks inactive sites are not drawn |
| AT2: a GPX track is drawn in a style different from the boundary | Unit, Integration | `__tests__/lib/gpxTrack.test.ts:78`; `__tests__/components/SiteMap.test.tsx:1708` | Exists |
| AT3: the Site page links to its location on the map | Integration | `__tests__/pages/SiteDetails.test.tsx:338` | Exists |
| AT4: only the newly selected Site is highlighted | Integration | `__tests__/components/SiteMap.test.tsx:1630`, `:1639`, `:1654`; `__tests__/pages/Sites.test.tsx:1037` | Exists |

### 2.0.8 View a Site's Details From the Map (Blue)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: selecting a Site opens its detail view | Integration, E2E | `__tests__/components/SiteMap.test.tsx:681`, `:697`; `cypress/e2e/map_site_popup.cy.ts` | Exists |
| AT2: the detail view shows the same name, county and last inspection date as the Site page | Unit, Integration, E2E | `__tests__/components/queries.boundaries.test.ts:150`, `:171`, `:191`, `:201`; `__tests__/lib/boundaries.test.ts:230`, `:239`; `__tests__/components/SiteMap.test.tsx:705`, `:751`, `:768`; `cypress/e2e/map_site_popup.cy.ts` | Exists |
| AT3: "View SIRs" goes to the past SIRs | Integration, E2E | `__tests__/components/SiteMap.test.tsx:789`, `:805`; `cypress/e2e/map_site_popup.cy.ts` | Exists |

### 2.0.9 Upload a GPX Track of a Site Visit (Red)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: a valid .gpx file is saved and linked to the Site and the account | Unit, Integration | `__tests__/lib/gpx-track-actions.test.ts:110`, `:134`; `__tests__/components/GpxTrackUpload.test.tsx:68` | Exists |
| AT2: a file without the .gpx extension shows "only GPX files" | Unit, Integration | `__tests__/lib/gpx-track-actions.test.ts:166`; `__tests__/components/GpxTrackUpload.test.tsx:129` | Exists |
| AT3: an invalid .gpx file or one with no track points is refused and nothing is saved | Unit, Integration | `__tests__/lib/gpx-track-actions.test.ts:280`, `:291`; `__tests__/components/GpxTrackUpload.test.tsx:173` | Exists |
| AT4: a stored track reads back with the same track points | Unit, Integration | `__tests__/components/queries.gpxTracks.test.ts:328`; `__tests__/lib/gpxTrack.test.ts:33`; `__tests__/components/GpxTrackUpload.test.tsx:264` | Exists |
| AT5: a file over the size limit is refused with a message that names the limit | Unit, Integration | `__tests__/lib/gpx-track-actions.test.ts:302`; `__tests__/components/GpxTrackUpload.test.tsx:142` | Exists |
| AT6: several files at once: each valid file is saved and each refused file is listed with its reason | Unit, Integration | `__tests__/lib/gpx-track-actions.test.ts:334`; `__tests__/components/GpxTrackUpload.test.tsx:155`, `:173` | Exists |

### 2.0.12 Score a Site for To-Visit Priority (Red)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: An Admin enters the three scores and they are saved | Unit, Integration | `__tests__/lib/sitePriority.test.ts:18`, `__tests__/lib/site-priority-actions.test.ts:50`, `__tests__/components/SitePriority.test.tsx:55` | Exists |
| AT2: The Site page shows one to-visit priority calculated from the scores | Unit, Integration | `__tests__/lib/sitePriority.test.ts:7`, `__tests__/lib/site-priority-actions.test.ts:50`, `__tests__/components/SitePriority.test.tsx:55` | Exists |
| AT3: Two Sites with the same scores show the same priority | Unit, Integration | `__tests__/lib/sitePriority.test.ts:12`, `__tests__/lib/site-priority-actions.test.ts:169` | Exists |
| AT4: A Steward sees the priority and the three scores | Unit, Integration | `__tests__/lib/site-priority-actions.test.ts:140`, `__tests__/components/SitePriority.test.tsx:28` | Exists |
| AT5: The server refuses a Steward's change and the scores stay the same | Unit, Integration | `__tests__/lib/site-priority-actions.test.ts:78`, `__tests__/components/SitePriority.test.tsx:74` | Exists |

### 2.0.13 Flag Site Points That Are a Year Old (Red)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: An Admin sees a reminder when the points are more than a year old | Unit, Integration | `__tests__/lib/sitePriority.test.ts:38`, `__tests__/lib/site-priority-actions.test.ts:157`, `__tests__/components/SitePriority.test.tsx:208` | Exists |
| AT2: No reminder when the points are less than a year old | Unit, Integration | `__tests__/lib/sitePriority.test.ts:42`, `__tests__/lib/site-priority-actions.test.ts:163`, `__tests__/components/SitePriority.test.tsx:214` | Exists |
| AT3: Saving new points removes the reminder and stores the new date | Unit, Integration | `__tests__/lib/site-priority-actions.test.ts:50`, `__tests__/components/SitePriority.test.tsx:221` | Exists |
| AT4: A Steward does not see the Admin reminder | Unit, Integration | `__tests__/lib/site-priority-actions.test.ts:140`, `__tests__/components/SitePriority.test.tsx:214` | Exists |

### 2.0.14 Color Map Sites by Type (Blue)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: a boundary uses the saved site or type color | Unit, Integration | `__tests__/components/SiteMap.test.tsx`, `__tests__/components/queries.boundaryColors.test.ts`, `__tests__/lib/boundaries.test.ts` | Exists |

### 3.0.3 Export All Digital Files (Red)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: export produces a ZIP | Unit, Integration | `__tests__/lib/processExportJob.test.ts` (`buildExportZip`), `__tests__/components/ExportAllFilesButton.test.tsx` | Exists |
| AT2: the archive includes all images and file types | Unit, Integration | `__tests__/lib/processExportJob.test.ts` (`collectExportEntries`, paging and missing objects), `__tests__/app/api/export.test.ts` | Exists |

### 4.0.2 Offline and Online Map Layers (Red)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: download a map area for offline use and see its download status | Unit, Integration | `__tests__/components/OfflineSavePanel.test.tsx:218`, `:291`; `__tests__/lib/map/offline/tileCache.test.ts` | Exists |
| AT2: offline, downloaded tiles render and the map pans and zooms | Unit, E2E | `__tests__/lib/map/offline/tileCache.test.ts`, [local browser run](sprint-3-release.md#acceptance-evidence) | Exists; local browser passed |
| AT3: offline, missing tiles outside the saved area are indicated | Integration, E2E | `__tests__/components/SiteMap.test.tsx` (offline badge), [local browser run](sprint-3-release.md#acceptance-evidence) | Exists; local browser passed |
| AT4: online, the map uses live requests instead of the cache | Integration, E2E | `__tests__/components/SiteMap.test.tsx` (4.0.2 AT4), [local reconnect check](sprint-3-release.md#acceptance-evidence) | Exists; local browser passed |

### 4.0.4 Edit My Previous Inspections (Blue)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: the author opens a past SIR and enters edit mode | Integration, E2E | `__tests__/pages/UserEditSiteInspectionForm.test.tsx:627`, `:652`; `cypress/e2e/edit_own_report.cy.ts` | Exists |
| AT2: another steward cannot enter edit mode or change the SIR | Unit, Integration, E2E | `__tests__/components/queries.report-writes.test.ts:292`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx:625`; [local browser run](sprint-3-release.md#acceptance-evidence); `cypress/e2e/edit_own_report.cy.ts` | Exists |
| AT3: clearing a required answer blocks submit and lists missing questions | Unit, Integration, E2E | `__tests__/components/queries.report-writes.test.ts:200,212`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx:734`; [local browser run](sprint-3-release.md#acceptance-evidence) | Exists |
| AT4: saved edits show everywhere the report is rendered | Integration, E2E | `__tests__/pages/UserEditSiteInspectionForm.test.tsx:836`, `:844`; `cypress/e2e/edit_site_inspection_form.cy.ts` | Partial: add tests for the profile history and the PDF export ([#210](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/210)) |

Follow-up, November 8, 2026: issue #332 closes the AT4 gap. `reportEditReadback.test.ts` (4.0.4 AT4)
checks the saved date and answers through the site page, the admin report list, the profile
history, the report readers and all three PDF export modes, and checks the old values when the save
fails. `PdfExportModal.test.tsx` (4.0.4 AT4) checks the visit date in the export list and the date
filter. The local Jest run passed. The matrix records the CI status separately.

### 5.0.2 Reset a Forgotten Password (Green)

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: "Forgot password" with an email sends an email | Integration, E2E | `__tests__/app/password-reset-request-code.test.ts:39,46,52,64,74,83`; `__tests__/pages/ForgotPassword.test.tsx:33`, `:41`; `__tests__/pages/Login.test.tsx:87`; `cypress/e2e/password_reset_wrong_code.cy.ts` | Exists |
| AT2: the user verifies a code before the reset | Integration, E2E | `__tests__/app/password-reset-verify-code.test.ts:50`, `:57`, `:65`; `__tests__/pages/ForgotPassword.test.tsx:55`, `:74`; `__tests__/pages/ResetPassword.test.tsx:32`; `cypress/e2e/password_reset_wrong_code.cy.ts` | Exists |
| AT3: the new password works and the old one does not | Integration, E2E | `__tests__/pages/ResetPassword.test.tsx`; [local SMTP and browser run](sprint-3-release.md#acceptance-evidence) | Exists; real local Auth passed |
| AT4: no admin step is needed | Integration | `__tests__/pages/ForgotPassword.test.tsx:41`, `:55`; `__tests__/pages/ResetPassword.test.tsx:61` | Exists |

### 6.0.1 Store Each Site's Geometry From the Shared Source (Blue)

The tests in `__tests__/db/` run the real SQL function on a local Supabase. `npm test` skips them
when `SUPABASE_LOCAL_URL` is absent. Run them with `npm run test:db` after `supabase start`.
Jest uses one worker when `SUPABASE_LOCAL_URL` is set because these suites change shared
schemas and seed records. SQL suites can also require `SUPABASE_LOCAL_DB_URL` and `psql`.

| AT | Type | Test | Status |
|---|---|---|---|
| AT1: a Site with a boundary in the KML is linked to it, and the stored boundary has the same longitude and latitude values as the KML | Unit, Database | `__tests__/lib/kmlImport.test.ts:205`, `:214`, `:253`; `__tests__/lib/kml-import-actions.test.ts:187`; `__tests__/db/site-boundary-links.test.ts:125` | Exists |
| AT2: a Site read from the database has a boundary link or no link | Database | `__tests__/db/site-boundary-links.test.ts:143,155,166,176,189,198` | Exists |
| AT3: each Site is linked to a boundary or is on the list of Sites with no boundary for an Admin | Unit, Integration, Database | `__tests__/lib/kml-import-actions.test.ts:375,387`; `__tests__/components/KmlImportModal.test.tsx:41`, `:59`; `__tests__/db/site-boundary-links.test.ts:155`, `:166` | Exists |
| AT4: the Unlinked filter shows only the Sites with no boundary, and the Linked filter shows only the Sites with a boundary | Unit, Integration | `__tests__/lib/boundaryFilters.test.ts:228`; `__tests__/pages/AdminSites.test.tsx:107`; `__tests__/components/MapAreaFilters.test.tsx:36` | Exists |
| AT5: the server refuses a Steward who calls the Admin import, and returns no list | Unit | `__tests__/lib/kml-import-actions.test.ts:143` | Exists |

### Summary

The [traceability matrix](traceability-matrix.md) has one row per AT. Coverage is now:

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
| US 4.0.4 | Blue | 4 | AT1, AT2, AT3 | AT4 | - |
| US 5.0.2 | Green | 4 | AT1, AT2, AT3, AT4 | - | - |
| US 6.0.1 | Blue | 5 | AT1, AT2, AT3, AT4, AT5 | - | - |
| **Total** | | **50** | **48** | **2** | **0** |

US 3.0.4 is removed. The two partial rows at this snapshot (2.0.1 AT1 and 4.0.4 AT4) still needed
evidence. 1.0.3 AT1
was counted as partial in this table only; its row above and in the matrix already listed its tests
(`ProfilePage.test.tsx:141`, `:161`), so it is covered. The combined local suite passes
1895 tests, with 36 skipped (131 passing suites; the four database suites skip without a local
Supabase). Required CI must pass before release.

The table above is the October 27 snapshot. Issue #332 adds coverage for 1.0.3 AT1 and 4.0.4
AT4. Issue #329 adds coverage for 2.0.1 AT1. The current matrix covers all 50 ATs.

#### Local run, October 27, 2026

GitHub Actions minutes ran out, so the checks were run on a local machine instead. The source was
`main` at `45f1cf99` in a clean worktree, with a local Supabase and the local seed
(`scripts/e2e_seed.js`). Production was not used. The tables below are this local run.

**Cybera instance.** The team also connected a Cybera instance and ran
the tests there, and the results were confirmed on that instance (reported by Saumya, October 27,
2026). The run link, the commit and the per-spec counts of that run are not recorded here; add them
when they are available.

| Check | Result |
|---|---|
| Jest (`npm test`) | 1900 passed, 36 skipped, 0 failed (131 suites passed, 4 skipped) |
| Database suites (`npm run test:db`, real local Supabase) | 4 suites, 36 tests, all passed |
| Type check (`tsc --noEmit`) | Passed |
| Lint (`eslint .`) | Passed |
| Production build (`next build`) | Passed |
| Cypress, the 10 specs of the CI list, Electron, against `next start` on port 3000 | 37 tests: 31 passed, 3 failed, 3 skipped. 7 of 10 specs passed. |

Cypress results by spec:

| Spec | Result |
|---|---|
| `logout.cy.ts` (5.0.4) | 5 passed |
| `authorized_check.cy.ts` (3.0.8) | 1 passed |
| `add_site.cy.ts` (2.0.2) | 6 passed |
| `archive_report.cy.ts` (7.0.8) | 5 passed |
| `deactivate_site.cy.ts` (2.0.3) | 6 passed |
| `edit_own_report.cy.ts` (4.0.4 AT1, AT2) | 2 passed |
| `password_reset_wrong_code.cy.ts` (5.0.2) | 3 passed |
| `profile.cy.ts` (1.0.2) | 1 passed, 1 failed: AT5 looks for a `label` with the text "Skills", and the 1.0.6 dropdowns replaced it. The spec is out of date, not the app. |
| `map_site_popup.cy.ts` (2.0.8) | 2 passed, 1 failed: AT2 expects "Jan 15, 2026" and the popup shows "Jan 14, 2026". The seed date is `2026-01-15`, so the popup date moves back one day in a time zone behind UTC (this run was in MDT). Possible app bug to confirm. |
| `map_filter.cy.ts` (2.0.6) | 1 failed, 3 skipped: the `before each` hook waits for "3 protected areas found", and the map page no longer shows that text. The spec is out of date since the old map was removed (#320). |

Limits of this run:

- Several specs set `const APP = 'http://localhost:3000'` (for example `map_site_popup.cy.ts`,
  `password_reset_wrong_code.cy.ts`, `archive_report.cy.ts` and `deactivate_site.cy.ts`), so the
  server had to run on port 3000. The same constant makes these specs ignore `CYPRESS_BASE_URL`,
  so they cannot run against the deployed site until it is replaced with `Cypress.config('baseUrl')`.
- The three failures above are not yet fixed or re-run. The Cypress CI list still contains
  `profile.cy.ts` and `map_filter.cy.ts`.
- This document records no Cypress run against the deployed site. The Cybera run above is
  reported, not recorded with counts or a link.

## How to run the tests

From `webapp/`:

- Jest (unit and integration): `npm test`. This includes the proof of concept tests.
- One file: `npx jest __tests__/components/SiteMap.test.tsx`
- Database tests: `npm run test:db` after `supabase start`. `npm test` also runs them when `SUPABASE_LOCAL_URL` is set. Jest then uses one worker to prevent conflicts between suites. See the [web app setup](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/main/webapp/README.md#database-rule-tests) for the local database variables and required services.
- Local browser checks: follow [Sprint 3 release checks](sprint-3-release.md). The October 26 run used a local Supabase, local SMTP and disposable accounts and made no Cypress run. The October 27 local run above did run Cypress.
- Existing Cypress CI jobs are in `.github/workflows/e2e.yaml`. `AGENTS.md` says an agent never runs Cypress; the October 27 run was made at the user's explicit request, against the local Supabase only.
