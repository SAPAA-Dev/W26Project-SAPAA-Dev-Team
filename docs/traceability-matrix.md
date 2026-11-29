# Requirements Traceability Matrix (Fall 2026)

## Sprint 5 closed work index (#563)

Checked on **November 27, 2026** against `sprint-5` at
[`a1b9c2ec`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/commit/a1b9c2ec).
This table has one row for each issue that is closed in the Sprint 5 milestone (74 issues,
all closed as completed). The list comes from
`gh issue list --milestone "Sprint 5" --state closed --limit 300` and from the pull requests
merged into `sprint-5`. The test files of each row come from the files that the linked pull
requests changed, checked by name and test label on `a1b9c2ec`. Paths are relative to `webapp/`.
The **Details** column links the longer section on this page, when there is one.

Status values in this table:

| Status | Meaning |
| --- | --- |
| Jest pass | The named Jest files passed in the local run below. |
| DB not run | The file is an opt-in database suite. It was skipped in the local run because no local Supabase URL was set. |
| Cypress not run | The spec exists. No Cypress run is recorded at `a1b9c2ec`. "Local E2E" means the spec is in `E2E_LOCAL_SPECS` or `E2E_SPECS` of `.github/workflows/e2e.yaml`. |
| Manual | A person must do the steps. See [Sprint 5 manual acceptance tests](test-plan.md#sprint-5-manual-acceptance-tests). |
| Docs | The issue delivers a document. No code test applies. |
| Gap | No test checks the change. The row says what is missing. |
| Moved | The work went to the winter team. It is not tested. |

**Local run, November 27, 2026.** `npx jest --ci` in `webapp/` at `a1b9c2ec`, Node 26.7.0 (CI uses
Node 22), no database URL: 266 suites passed, 21 skipped, 0 failed. 4,523 tests passed, 314 skipped,
0 failed. The 21 skipped suites are database suites in `__tests__/db/`. No Cypress or database
suite was run for this index.

| Issue | Kind | Tests (under `webapp/`) | Status | Details |
| --- | --- | --- | --- | --- |
| [#635](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/635) Restore Cypress checks weakened in #615 | Test evidence | PR #647 changed only this page and `docs/ui-design.md`. No spec changed. | Docs | - |
| [#634](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/634) Organization site ID conflict message | Bug (PoC) | `__tests__/app/api/v1/orgSites.test.ts`, `__tests__/app/v2/OrgSitesPage.test.tsx` | Jest pass | PR #643 |
| [#633](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/633) Admin site CSV quotes and formula injection | Security | `__tests__/app/v2/adminSiteReportTools.test.tsx` (#633) | Jest pass | [Code review fixes](#sprint-5-code-review-fixes-628-631-633) |
| [#632](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/632) Gallery routes return raw database errors | Security | `__tests__/app/api/gallery.test.ts`, `__tests__/app/api/sites-siteId-gallery.test.ts`, `__tests__/app/api/user-gallery-sir-upload.test.ts` | Jest pass | PR #638 |
| [#629](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/629) People link and empty PDF selection | Bug | `__tests__/app/v2/PeopleView.test.tsx`, `__tests__/components/PdfExportModal.test.tsx` | Jest pass | [#629](#people-link-and-empty-pdf-selection-629) |
| [#628](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/628) Site priority edit before load, Cancel during save | Bug | `__tests__/components/SitePriority.test.tsx` (#628) | Jest pass | [Code review fixes](#sprint-5-code-review-fixes-628-631-633) |
| [#627](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/627) GPX visits and conditions stay stale | Bug | `__tests__/pages/FormSubmissionPrevention.test.tsx` (#627), `__tests__/app/v2/GpxTracks.test.tsx` | Jest pass | PR #638, #648 |
| [#626](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/626) Membership terms banner uses the device clock | Bug | `__tests__/app/v2/myMembership.test.tsx` (#526 AT2, #626) | Jest pass | PR #638, #665 |
| [#625](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/625) People list counts a reassigned credited report twice | Bug | PR #638 changed `utils/person-actions.ts` and `lib/personTypes.ts` with no test for this case. | Gap, Manual | [MAT-S5-10](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#624](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/624) GPX save retry deletes a saved file | Bug | `__tests__/lib/gpx-track-actions.test.ts` (#624), `__tests__/app/api/v1/tracks.test.ts` (#624) | Jest pass | PR #638 |
| [#623](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/623) Changing an asset Type erases its lock status | Bug (PoC) | PR #638 changed `SiteAssets.tsx` with no test for a Type change. `__tests__/app/v2/SiteAssets.test.tsx` checks only that a name edit keeps the lock (#365 AT1). | Gap, Manual | [MAT-S5-11](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#604](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/604) F43 Keep prefilled conditions on a work order | Client fix | `__tests__/app/v2/WorkOrdersPage.test.tsx` ("Selected work-order conditions (#426 F43)") | Jest pass | [Work order QA](#sprint-5-work-order-qa-586) |
| [#601](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/601) F38 Manage inbox loads only pending users | Client fix | `__tests__/app/api/v1/adminInbox.test.ts`, `__tests__/app/v2/ManageView.test.tsx` | Jest pass | [Manage inbox](#manage-inbox-601) |
| [#599](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/599) F29 Hide-question tests check the real filter | Client fix | `__tests__/components/queries.report-writes.test.ts`, `__tests__/components/queries.test.ts`, `__tests__/pages/AdminHideQuestion.test.tsx` | Jest pass | [F29](#f29-hide-and-show-inspection-questions-599) |
| [#598](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/598) F27 PDF export option states for screen readers | Client fix | `__tests__/components/PdfExportModal.test.tsx` | Jest pass, Manual | [F27](#pdf-export-option-states-f27), [MAT-S5-08](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#562](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/562) SonarQube analysis | Docs | [`sonar-qube.md`](sonar-qube.md) | Docs | PR #571 |
| [#549](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/549) Site priority score form readable | UX | `__tests__/components/SitePriority.test.tsx` (#549) | Jest pass | PR #550 |
| [#532](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/532) PoC features for the winter handoff | Docs | [`winter-handoff.md`](winter-handoff.md) | Docs | PR #617 |
| [#530](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/530) F014a Report owner picker | Client fix | `__tests__/app/v2/adminGoLive.test.tsx` (F014a AT1, AT2), `__tests__/lib/admin-actions.test.ts` | Jest pass | [F014a](#f014a-report-owner-picker-issue-530-november-20-2026) |
| [#529](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/529) F010h Member number in Admin Accounts | Client fix | `__tests__/app/v2/AccountsView.test.tsx` (F010h AT1, AT2), `__tests__/lib/admin-actions.test.ts`, `cypress/e2e/admin_account_member_number.cy.ts` | Jest pass. Cypress not run (local E2E). | [F010h](#member-number-in-admin-accounts-f010h), [#580 QA](#sprint-5-admin-accounts-qa-580) |
| [#527](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/527) F010a Save biography edits | Client fix | `__tests__/app/v2/myMembership.test.tsx` (Biography rows, disabled button while saving) | Jest pass | PR #557 |
| [#525](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/525) F004a Matching inspections missing from PDF exports | Client fix | `__tests__/app/api/pdf.test.ts`, `__tests__/components/PdfExportModal.test.tsx`, `__tests__/components/queries.exportPaging.test.ts`, `__tests__/lib/pdfDataFetcher.test.ts` | Jest pass, Manual | [F004a](#f004a-pdf-export-of-the-selected-reports-525), [MAT-S5-03](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#523](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/523) F023a Add a site and link its organization | Docs | [Add a site](user-guide/proof-of-concept.md#add-a-site); `__tests__/app/api/v1/orgSites.test.ts` checks the documented API | Docs, Jest pass | [F023a](#f023a-add-a-site-and-link-its-organization) |
| [#522](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/522) F021a Steward gamification in the manual | Docs | User manual pages 19 and 20 (closing comment on the issue). `__tests__/lib/activityPoints.test.ts` checks the documented rules. | Docs | - |
| [#521](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/521) F023 Organization management | Client fix | `__tests__/app/api/v1/organizations.test.ts`, `__tests__/app/v2/OrganizationsPage.test.tsx`, `__tests__/db/organization-management.test.ts`, `cypress/e2e/organizations.cy.ts` | Jest pass. DB not run. Cypress not run (local E2E). | [F023](#f023-organization-management), [#590 QA](#sprint-5-organization-qa-590) |
| [#516](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/516) Classic form field boundaries visible | UX | `__tests__/pages/Login.test.tsx` | Jest pass, Manual | PR #517, [MAT-S5-09](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#505](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/505) F019a Archive reason | Client fix | `__tests__/app/v2/adminSiteReportTools.test.tsx` (F019a AT1, AT3), `__tests__/app/v2/adminArchivedReports.test.tsx` (F019a AT2), `__tests__/components/queries.archive-report.test.ts`, `__tests__/pages/ArchiveReportModal.test.tsx` | Jest pass | [F019a](#f019a-optional-report-archive-reason) |
| [#477](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/477) F006b Edit Link form stays open | Client fix | `__tests__/app/v2/adminSiteReportTools.test.tsx` (F006b AT1, AT2, AT4), `cypress/e2e/f006_site_tools.cy.ts` | Jest pass. Cypress not run (local E2E). | PR #471 |
| [#473](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/473) F004 Open PDFs in a new tab | Client fix | `__tests__/app/api/pdf-status.test.ts` (F004 #473), `__tests__/components/PdfJobStatus.test.tsx`, `cypress/e2e/pdf_job_status.cy.ts` | Jest pass. Cypress not run (not in a workflow list). Manual. | [F004 follow-up](#f004-follow-up-472-and-473), [MAT-S5-03](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#472](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/472) F004 Omit sites with no matching inspections | Client fix | `__tests__/lib/pdfDataFetcher.test.ts`, `__tests__/lib/pdfRendering.test.ts`, `__tests__/components/PdfExportModal.test.tsx` | Jest pass, Manual | [F004 follow-up](#f004-follow-up-472-and-473), [MAT-S5-03](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#459](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/459) Clipped scrolling in the Site Picker | UX | `cypress/e2e/v2_site_picker_scroll.cy.ts` | Cypress not run (shared E2E list) | PR #445, #488 |
| [#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452) US 8.0.2 browser test | Story test | `cypress/e2e/org_sites.cy.ts`, `__tests__/app/api/v1/orgSites.test.ts`, `__tests__/lib/poc/acceptanceTracking.test.ts` | Jest pass. Cypress: original AT1–AT3 passed at `896f542`; expanded cases not run. | [Sprint 4 and 5 evidence](#sprint-4-and-sprint-5-acceptance-evidence) |
| [#435](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/435) US 6.0.3 CLI | Story | `__tests__/cli/sapaa.test.ts` | Jest pass, Manual | [MAT-S5-07](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#434](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/434) US 6.0.2 API with a personal access token | Story | `__tests__/app/api/v1/apiTokens.test.ts`, `__tests__/app/api/v1/dataExport.test.ts`, `__tests__/app/v2/ApiTokensView.test.tsx`, `__tests__/lib/apiV1Reports.test.ts`, `__tests__/lib/rateLimit.test.ts`, `__tests__/middleware.test.ts`, `cypress/e2e/api-tokens.cy.ts` | Jest pass. Cypress not run (not in a workflow list). Manual. | [API contract QA](#sprint-5-api-contract-qa-575), [MAT-S5-07](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#426](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/426) November 6 audit findings | Security (umbrella) | `__tests__/lib/securityHeaders.test.ts`, `__tests__/db/migration-safety.test.ts`, `__tests__/components/queries.createSite.test.ts`, `__tests__/app/v2/WorkOrdersPage.test.tsx` | Jest pass. DB not run. | [#553 and #559](#add-site-duplicate-key-error-553-and-security-pass-559) |
| [#425](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/425) Rate-limit the reset verify-code route | Security | `__tests__/app/password-reset-verify-code.test.ts` (#425) | Jest pass | PR #465 |
| [#422](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/422) Error when a new report fails to submit | Bug | `__tests__/pages/FormSubmissionPrevention.test.tsx` (#422) | Jest pass | PR #488 |
| [#421](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/421) Deactivate removed question options | Bug | `__tests__/lib/form-actions.test.ts` (#421) | Jest pass | PR #463 |
| [#419](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/419) Hide photos of deactivated reports | Security | `__tests__/app/api/site-images.test.ts` (#419) | Jest pass | PR #478 |
| [#418](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/418) Site delete impact counts | Data | `__tests__/db/site-delete-cleanup.test.ts` (#418), `__tests__/components/queries.archive-site.test.ts`, `__tests__/lib/sitePhotoCleanup.test.ts`, `__tests__/components/SitePhotoCleanupButton.test.tsx` | Jest pass. DB not run. | [Site deletion QA](#sprint-5-site-deletion-qa-583) |
| [#417](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/417) Upgrade Next.js for the DoS advisory | Security | `__tests__/security/next-version.test.ts` (#417) | Jest pass | PR #495 |
| [#415](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/415) Protect the sprint branch | Infra | GitHub branch settings. No code test. | Manual | [MAT-S5-12](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#413](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/413) Keyboard and screen reader in photo and PDF modals | Accessibility | `__tests__/components/PdfExportModal.test.tsx`, `__tests__/components/UploadImages.test.tsx` | Jest pass, Manual | PR #490, [MAT-S5-08](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#412](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/412) Reload links form after a save | Bug | `__tests__/app/v2/adminSiteReportTools.test.tsx`, `__tests__/app/v2/siteEditing.test.tsx`, `cypress/e2e/f006_site_tools.cy.ts` | Jest pass. Cypress not run (local E2E). | PR #471 |
| [#410](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/410) Bind homepage-image presign size | Security | `__tests__/app/api/s3-presign-homepage-images.test.ts`, `__tests__/app/api/image-response-security.test.ts`, `__tests__/lib/s3Client.test.ts` | Jest pass | [Export storage checks](#export-storage-access-checks-november-12-2026) |
| [#409](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/409) PDF job rows signing any S3 object | Security | `__tests__/app/api/pdf.test.ts`, `__tests__/app/api/pdf-status.test.ts`, `__tests__/app/api/export.test.ts`, `__tests__/db/pdf-job-inserts.test.ts` | Jest pass. DB guard cases pass; database cases not run. | [Export storage checks](#export-storage-access-checks-november-12-2026) |
| [#403](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/403) US 11.0.4 Close a work order with an after photo | Story (PoC) | `__tests__/app/api/v1/workOrderAssignments.test.ts`, `__tests__/app/v2/WorkOrdersPage.test.tsx`, `cypress/e2e/work_order_completion.cy.ts` | Jest pass. Cypress not run (local E2E). Manual. | [Proof of concept](#proof-of-concept-sprint-4), [MAT-S5-06](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#401](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/401) US 11.0.2 Sign up only for certified roles | Story (PoC) | `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/workPartySignup.test.tsx`, `__tests__/lib/poc/workPartyCertification.test.ts`, `__tests__/db/work-parties-signup.test.ts` | Jest pass. DB guard cases pass; database cases not run. | [Proof of concept](#proof-of-concept-sprint-4) |
| [#400](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/400) US 11.0.1 Schedule a work party | Story (PoC) | `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/ScheduleWorkPartyPage.test.tsx`, `__tests__/db/work-parties.test.ts`, `cypress/e2e/work_party_schedule.cy.ts` | Jest pass. DB and Cypress not run. | [Proof of concept](#proof-of-concept-sprint-4) |
| [#394](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/394) US 9.0.7 Approve a certificate | Story (PoC) | `__tests__/app/api/v1/certificateReviews.test.ts`, `__tests__/app/v2/CertificateReviews.test.tsx`, `__tests__/db/certificates.test.ts` | Jest pass. DB not run. | [Proof of concept](#proof-of-concept-sprint-4) |
| [#393](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/393) US 9.0.6 Upload my certificate | Story (PoC) | `__tests__/app/api/v1/certificates.test.ts`, `__tests__/app/v2/Certificates.test.tsx`, `__tests__/lib/certificatePreviewClient.test.ts`, `__tests__/db/certificates.test.ts` | Jest pass. DB not run. Manual. | [Proof of concept](#proof-of-concept-sprint-4), [MAT-S5-05](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#392](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/392) US 9.0.4 Certification types | Story (PoC) | `__tests__/app/api/v1/certificationTypes.test.ts`, `__tests__/app/v2/CertificationTypesPage.test.tsx`, `__tests__/db/certification-types.test.ts` | Jest pass. DB not run. | [Proof of concept](#proof-of-concept-sprint-4) |
| [#391](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/391) US 9.0.1 Contact and emergency details | Story (PoC) | `__tests__/app/v2/myMembership.test.tsx`, `__tests__/lib/membershipActions.test.ts`, `__tests__/lib/personProfileActions.test.ts` | Jest pass | [US 9.0.1](#us-901-contact-and-emergency-details-november-14-2026) |
| [#384](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/384) US 5.0.7 Review and decide access requests | Story | `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/components/AccountDetailsModal.test.tsx`, `__tests__/lib/admin-actions.test.ts`, `__tests__/db/decide-access-requests.test.ts` | Jest pass. DB not run. | [Sprint 4 and 5 evidence](#sprint-4-and-sprint-5-acceptance-evidence) |
| [#382](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/382) US 5.0.5 Request access during email sign-up | Story | `__tests__/pages/Signup.test.tsx`, `__tests__/app/signup-request.test.ts`, `__tests__/lib/accessRequestSubmission.test.ts`, `__tests__/db/access-request-email-policy.test.ts` | Jest pass. DB not run. Manual. | [Sprint 4 and 5 evidence](#sprint-4-and-sprint-5-acceptance-evidence), [MAT-S5-04](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#380](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/380) Colour tokens in `globals.css` | UX | `__tests__/lib/styles.test.ts`, `__tests__/app/v2/focusRing.test.ts` | Jest pass | [#380](#ta-feedback-380-shared-colour-tokens) |
| [#379](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/379) Split `queries.ts` by domain | Refactor | `__tests__/components/queries.modules.test.ts` and the other `__tests__/components/queries.*.test.ts` files | Jest pass | [#379](#query-module-split-379) |
| [#376](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/376) PR review guide and checklist | Docs | [`contributing.md`](contributing.md) | Docs | PR #494 |
| [#375](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/375) Combine account filter and sort | UX | `__tests__/pages/AdminAccountManagement.test.tsx` (#375) | Jest pass | PR #464 |
| [#374](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/374) Pagination, filter and sort for report lists | UX | `__tests__/lib/reportList.test.ts`, `__tests__/pages/Reports.test.tsx`, `cypress/e2e/report_list_pagination.cy.ts` | Jest pass. Cypress not run (not in a workflow list). | [#374](#report-list-pagination-374) |
| [#373](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/373) One name for the report edit action | UX | `__tests__/app/v2/reportDetailLinks.test.tsx` (#373), `__tests__/pages/SiteDetails.test.tsx`, `cypress/e2e/edit_own_report.cy.ts` | Jest pass. Cypress not run (local E2E). | PR #485 |
| [#371](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/371) One style for primary buttons | UX | `__tests__/pages/PrimaryActions.test.tsx`, `__tests__/lib/styles.test.ts` | Jest pass | [#371](#h4-primary-actions-371-and-remaining-contrast-fixes-november-11-2026) |
| [#368](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/368) Contrast of focus ring, placeholders and borders | Accessibility | `__tests__/app/v2/focusRing.test.ts`, `__tests__/lib/styles.test.ts` | Jest pass, Manual | [v2 contrast](#v2-contrast-audit-fix-november-11-2026), [MAT-S5-09](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#367](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/367) Repeated sentence and typo in the terms | Content | PR #461 changed text only. `__tests__/components/TermsContent.test.tsx` renders the terms but does not check the corrected sentence. | Gap, Manual | [MAT-S5-14](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#366](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/366) Tab bar covers the bulk PDF dialog | UX | `__tests__/components/PdfExportModal.test.tsx` (#366), `cypress/e2e/pdf_export_dialog.cy.ts` (#366) | Jest pass. Cypress not run (local E2E). | PR #488 |
| [#365](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/365) PoC asset edit and work order status | Story (PoC) | `__tests__/app/api/v1/assets.test.ts`, `__tests__/app/api/v1/assetsRoute.test.ts`, `__tests__/app/v2/SiteAssets.test.tsx`, `__tests__/app/v2/WorkOrdersPage.test.tsx`, `__tests__/db/site-assets.test.ts`, `cypress/e2e/org_assets.cy.ts`, `cypress/e2e/work_order_completion.cy.ts` | Jest pass. DB and Cypress not run. | [#365](#issue-365-remaining-actions-november-20-2026), [Asset QA](#sprint-5-site-asset-qa-585) |
| [#360](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/360) F008 Import site-specific links | Data | No pull request. The link controls are checked by `__tests__/components/SiteLinks.test.tsx`. The data import has no code to test. | Manual | [MAT-S5-13](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#359](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/359) F006 Report dialog layout and site edits | Client fix | `__tests__/app/v2/siteEditing.test.tsx`, `__tests__/app/v2/adminSiteReportTools.test.tsx`, `__tests__/components/queries.edit.test.ts`, `cypress/e2e/f006_site_tools.cy.ts` | Jest pass. Cypress not run (local E2E). | [Sprint 4 dev tasks](#sprint-4-dev-tasks) |
| [#358](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/358) F004 PDF exports stuck at Making | Client fix | `__tests__/app/api/pdf-status.test.ts`, `__tests__/lib/processPdfJob.test.tsx`, `__tests__/components/PdfJobStatus.test.tsx`, `__tests__/lib/exportJobStatus.test.ts`, `cypress/e2e/pdf_job_status.cy.ts` | Jest pass. Cypress not run (not in a workflow list). Manual. | [#358](#export-regression-checks-issue-358-november-8-2026), [MAT-S5-03](test-plan.md#sprint-5-manual-acceptance-tests) |
| [#335](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/335) Remove `empty.md` and `mock_data.sqlite` | Cleanup | No test. `git ls-files` at `a1b9c2ec` has no `empty.md`. PR #462 kept `FNR/src/assets/mock_data.sqlite` on purpose, because the mobile app loads it. | Pass (file check) | PR #462 |
| [#334](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/334) Last five GPX files tied to a visit | Story | `__tests__/app/v2/GpxTracks.test.tsx` (F004 #334 AT1–AT3), `__tests__/app/api/v1/tracks.test.ts`, `__tests__/lib/gpx-track-actions.test.ts`, `__tests__/db/gpx-track-path-policy.test.ts` | Jest pass. DB not run. | [#334](#gpx-tracks-by-visit-and-latest-five-334-november-20-2026) |
| [#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329) Draw sites with no boundary (US 2.0.1 AT1) | Story | `__tests__/app/v2/map.test.tsx`, `__tests__/app/v2/mapCanvas.test.tsx` | Jest pass | [Coverage summary](#coverage-summary) |
| [#306](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/306) Terms in the access-request page | Story support | `__tests__/pages/AccessRequest.test.tsx`, `__tests__/pages/AccessTermsPage.test.tsx`, `__tests__/db/access-terms.test.ts`, `cypress/e2e/access_request.cy.ts` | Jest pass. DB not run. Cypress not run (shared E2E list). | [Sprint 4 and 5 evidence](#sprint-4-and-sprint-5-acceptance-evidence) |
| [#218](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/218) Sprint 3 demo, review and retrospective | Docs | [`meeting-minutes.md`](meeting-minutes.md) | Docs | PR #248 |

### Moved to the winter team

These items are not tested by the Fall 2026 team. The [winter team handoff](winter-handoff.md) has the reasons and the next steps.

| Item | What moved | Status |
| --- | --- | --- |
| [#552](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/552) F017c Open a saved offline map | The open action and an offline entry for the app. See [Part 3](winter-handoff.md#part-3-offline-map-reopen). | Moved |
| [#558](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/558) Organization membership and visibility | The design is written. The build moved. See [Part 2](winter-handoff.md#part-2-organization-membership-and-visibility). | Moved |
| [#551](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/551) Activity points lifecycle | The options are in [Winter activity points](winter-activity-points.md). | Moved |
| PoC Should Have stories | 9.0.3, 9.0.8, 11.0.5, 11.0.6, 13.0.4 | Moved |
| PoC Could Have stories | 8.0.1, 8.0.7, 8.0.8, 8.0.10, 8.0.11, 9.0.9, 9.0.10, 10.0.6, 11.0.7, 12.0.1, 12.0.2, 12.0.4, 12.0.6, 12.0.7, 13.0.2, 13.0.5 | Moved |
| PoC Won't Have stories | 8.0.9, 9.0.2, 11.0.9, 12.0.3, 13.0.3 | Moved |

### How the counts were made

Run these commands from `webapp/` on `a1b9c2ec`:

```sh
find __tests__ -type f \( -name '*.test.ts' -o -name '*.test.tsx' \) | wc -l   # 287 Jest files
find __tests__/db -type f -name '*.test.ts' | wc -l                            # 23 database files
find cypress/e2e -type f -name '*.cy.ts' | wc -l                              # 49 Cypress specs
```

The 287 Jest files match the 287 suites of the local Jest run (266 passed and 21 skipped).
A Python check read every Jest path under `__tests__` and every Cypress path under `cypress/e2e`
on this page and tested that each file exists. On `a1b9c2ec` this page names 283 distinct test
files, and every one exists. The other 53 test files (of 336) are not named on this page. Most
are inherited Winter 2026 form and gallery tests and the Cypress specs that need the production
form or S3 (see [Known limits](#known-limits)).

## Issue #365 remaining actions (November 20, 2026)

These rows cover the four acceptance checks in #365. Work order closure came from PR #496.
The remaining changes merged into `sprint-5` in [PR #535](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/535) and await rollout.

| Check | Success and failure coverage | Test paths under `webapp/` | Status |
| --- | --- | --- | --- |
| #365 AT1, edit an asset | Update and clear fields, retain omitted values, show a neutral message for unchanged edits, edit a child, cancel, reject invalid roles and fields, foreign parents, cycles and failed saves. Concurrent parent changes are serialized, while new site assets and conditions can be inserted during an edit. | `__tests__/app/api/v1/assets.test.ts`, `__tests__/app/api/v1/assetsRoute.test.ts`, `__tests__/app/v2/SiteAssets.test.tsx`, `__tests__/db/site-assets.test.ts`, `cypress/e2e/org_assets.cy.ts` | Jest and local PostgreSQL pass. Cypress cases written, human run pending. |
| #365 AT2, change a work order status and resolve conditions | Close and reopen refresh the UI. A refused change keeps the status and shows the reason. Existing closure tests cover missing evidence and running clocks, and the mocked tests only check that `close_work_order` is called. The resolved condition status is checked only by `cypress/e2e/work_order_completion.cy.ts`, which is written and not run. | `__tests__/app/v2/WorkOrdersPage.test.tsx`, `__tests__/app/api/v1/workOrderAssignments.test.ts`, `__tests__/app/api/v1/orgConditions.test.ts`, `cypress/e2e/work_order_completion.cy.ts` | Mocked tests pass. Cypress and deployed verification pending. |
| #365 AT3, show status labels | Each raw status displays Open, Completed or Combined. The card is checked for absence of the raw value. | `__tests__/app/v2/WorkOrdersPage.test.tsx` | Jest passes. |
| #365 AT4, mocked routes and UI | Authenticated PATCH success, denied roles, malformed JSON, missing asset, database failure, edit success and failure, close and reopen feedback. | `__tests__/app/api/v1/assetsRoute.test.ts`, `__tests__/app/v2/SiteAssets.test.tsx`, `__tests__/app/v2/WorkOrdersPage.test.tsx` | Jest passes. |

## F023 organization management

[Issue #521](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/521)

| Check | Success and failure | Evidence | Status |
| --- | --- | --- | --- |
| AT1 Find and view an organization | Partial name finds the correct record. A missing record returns 404. A search with no match shows an empty result. | `webapp/__tests__/app/v2/OrganizationsPage.test.tsx`, `webapp/__tests__/app/api/v1/organizations.test.ts` | Jest passed. |
| AT2 Find the permitted actions | Save a valid name and remove an unlinked organization. Reject invalid edits, case-insensitive duplicate names, and removal while any linked record exists. Cancel sends no removal request. | `webapp/__tests__/app/v2/OrganizationsPage.test.tsx`, `webapp/__tests__/app/api/v1/organizations.test.ts`, `webapp/__tests__/db/organization-management.test.ts` | Jest and isolated PostgreSQL checks passed. The database checks exercise the real rename and removal rules. |
| AT3 Explain the workflow | Follow the guide from Manage. Check no results, linked and archived sites, rename after reload and in the site picker, cancellation, blocked removal, unlinked removal, and view-only admin access. | [Manage organizations](user-guide/proof-of-concept.md#manage-organizations), `webapp/cypress/e2e/organizations.cy.ts` | The November 20 Chromium walkthrough passed against the local app with stubbed APIs. The Cypress spec is also a UI walkthrough with stubbed APIs. Cypress pending. The workflow runs on main and release PRs or by manual dispatch. |
| AT4 Refuse unauthorized changes | A Super-User can change an organization. Direct requests from a steward, an unapproved account or an admin without Super-User access are refused. | `webapp/__tests__/app/api/v1/organizations.test.ts`, `webapp/__tests__/db/organization-management.test.ts` | Route and isolated PostgreSQL checks passed. |

## Sprint 4 and Sprint 5 acceptance evidence

Reviewed **November 17, 2026 (Edmonton time)** against [`9da2055`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/commit/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a).
The table covers the 27 pointed stories in the [current story map](project-management.md#current-story-map).
The detailed rows account for **167 distinct story and AT pairs** in that scope, including gaps.
The scenarios describe what a user should observe. The linked tests may exercise one part of
the scenario.

- **Local Jest:** Node 22 at `9da2055` passed 4,132 tests in 252 suites, with 289 skipped tests in
  18 suites and zero failures. This run used no database URL.
- **Isolated PostgreSQL:** All 41 cases in three opt-in suites passed. They cover access terms,
  access decisions, certified role sign-up, last-spot concurrency and a single open clock for
  a person holding two roles. Two of the 41 cases check the connection guard.
- **GitHub and browser:** CI passed at `6554459` and was queued at `9da2055` when checked.
  Nov 13 local E2E evidence covers the original US 8.0.2 cases at `896f542`. No new Cypress
  run was made for this review. Historical Pass rows carry their own revision and scope.
- **Deployed:** Public pages and signed-out redirects passed. Signed-in browser and live
  database checks remain open. See the [execution record](test-plan.md#november-17-execution-record).
- **Labels:** Use each detailed story and AT label to match the assertion to the requirement.
  Some older tests use AT numbers under a story description or inherited IDs.

| Story and AT scope | Success to verify | Ordinary failure to verify | Existing automation and remaining gap |
| --- | --- | --- | --- |
| [US 1.0.5 AT1–3](user-stories.md#us-105-earn-points-for-inspection-activity-story-points-5) | See the right points and most recent contributions after an eligible report or photo. | An ineligible or deleted contribution gives no points. Editing details does not give extra points. | [`activityPoints.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/lib/activityPoints.test.ts). No deployed contribution check. |
| [US 1.0.7 AT1–45](user-stories.md#us-107-keep-one-person-record-per-volunteer-story-points-8) | Two approved logins read the same member number. A correctly matched merge shows the combined record and history. | Keep separately named or same-name people distinct. A non-Super-User cannot merge. Undo restores the moved records. | [`PeopleView.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/PeopleView.test.tsx), [`PeopleMembershipAdmin.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/PeopleMembershipAdmin.test.tsx), [`myMembership.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/myMembership.test.tsx). AT18 GoA staff and Invited guest checks passed in [`decide-access-requests.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/db/decide-access-requests.test.ts). Browser and client acceptance remain open. Detailed AT1–45 below. |
| [US 5.0.5 AT1–13](user-stories.md#us-505-request-access-during-email-sign-up-story-points-8) | Submit both terms and verify email. See one pending request with the accepted version and the linked name. | Refuse incomplete input or stale terms. Keep the draft after a retryable error and do not create a second request. | [`Signup.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/pages/Signup.test.tsx), [`signup-request.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/signup-request.test.ts), [`accessRequestSubmission.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/lib/accessRequestSubmission.test.ts). AT11 version 2 and stale-term refusals passed in [`access-terms.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/db/access-terms.test.ts). Verify the deployed wording and email flow. |
| [US 5.0.6 AT1–10](user-stories.md#us-506-complete-an-access-request-with-google-or-microsoft-story-points-5) | An approved provider account enters Sites. A new provider account sees an access request. | Cancel OAuth or leave required terms unchecked. No new request is saved. | [`auth-callback.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/auth-callback.test.ts), [`AccessRequest.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/pages/AccessRequest.test.tsx), [`access-request.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/access-request.test.ts). Browser exists, run not verified for this head: [`access_request.cy.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/cypress/e2e/access_request.cy.ts). Actual provider login needs approved test identities. The browser spec does not authenticate with providers. |
| [US 5.0.7 AT1–11](user-stories.md#us-507-review-and-decide-access-requests-story-points-8) | An admin approves a pending request and sees the result and audit time. Rejecting leaves access disabled. | An ordinary steward cannot open the private request or decide it. A failed update leaves the prior state. | [`AccountsView.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/AccountsView.test.tsx), [`AccountDetailsModal.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/components/AccountDetailsModal.test.tsx), [`admin-actions.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/lib/admin-actions.test.ts). Isolated [`decide-access-requests.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/db/decide-access-requests.test.ts) passed approval, refusal and atomic decision cases. Browser decision requires isolated data. |
| [US 5.0.8 AT1–9](user-stories.md#us-508-manage-access-terms-story-points-5) | An admin saves both terms. New applicants see the new version and previous requests keep their original version. | An empty term or an ordinary steward cannot save. The prior active terms stay in place. | [`AccessTermsEditor.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/components/AccessTermsEditor.test.tsx), [`access-terms-route.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/access-terms-route.test.ts), [`access-terms-actions.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/lib/access-terms-actions.test.ts). Local [`access-terms.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/db/access-terms.test.ts) passed versioning and stale-edit checks. Verify the active deployment version. |
| [US 5.0.9 AT1–7](user-stories.md#us-509-view-my-access-request-status-story-points-3) | A pending applicant can read their own status and a rejected applicant sees Rejected. | A signed-out visitor and another applicant cannot read the private status. | [`accessRequestPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/accessRequestPage.test.tsx), [`middleware.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/middleware.test.ts). Browser exists, run not verified for this head: [`authorized_check.cy.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/cypress/e2e/authorized_check.cy.ts). A browser result with designated pending and rejected accounts is open. [PR #508](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/508) expands browser AT1–AT7 with success and refusal cases; its Cypress run is pending. |
| [US 6.0.2 AT1–7](user-stories.md#us-602-read-sapaa-data-through-the-api-with-a-personal-access-token-story-points-8) | Read and page through the synthetic dataset with a valid read-only token. Personal fields remain hidden. | Use an expired or revoked synthetic token on a read. Expect refusal. Verify blocked writes in route or isolated tests. | [`ApiTokensView.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/ApiTokensView.test.tsx), [`apiTokens.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/apiTokens.test.ts), [`apiV1Reports.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/lib/apiV1Reports.test.ts). Storage and database deployment verification remains open. Using a token can update its last-used time. |
| [US 6.0.3 AT1–6](user-stories.md#us-603-read-sapaa-data-from-a-command-line-tool-story-points-5) | List sites and export a synthetic paginated dataset with the CLI. | An expired token produces a clear message and nonzero exit status. | [`sapaa.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/cli/sapaa.test.ts). Jest uses a fixture server. The deployed CLI and a synthetic token were not exercised. |
| [US 7.0.3 AT1–3](user-stories.md#us-703-see-all-inspections-in-one-view-story-points-5) | Admin sees active SIR totals and groupings. Dates at both filter boundaries are included. | An invalid or empty range gives feedback or an empty result without changing reports. A steward cannot use the admin page. | [`queries.sir-summary.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/components/queries.sir-summary.test.ts), [`AdminDashboard.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/pages/AdminDashboard.test.tsx). AT1 and AT2 passed in Chrome with isolated local Supabase. Cypress spec `cypress/e2e/admin_inspection_summary.cy.ts` is registered for local CI. The deployed check remains open. |
| [US 8.0.2 AT1–3](user-stories.md#us-802-add-a-site-that-is-not-in-the-government-data-story-points-2) | An organization admin saves a named site and reopens it under the organization. | A blank name leaves the organization list unchanged. | [`OrgSitesPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/OrgSitesPage.test.tsx), [`orgSites.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/orgSites.test.ts). Browser exists, run not verified for this head: [`org_sites.cy.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/cypress/e2e/org_sites.cy.ts). Original run: [#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452) (closed; original AT1–AT3 passed at `896f542`). Browser follow-up: `cypress/e2e/org_sites.cy.ts`; expanded cases written, not run. |
| [US 8.0.3 AT1–3](user-stories.md#us-803-upload-a-geojson-or-kml-site-boundary-story-points-5) | Preview and save a polygon. It appears on the Maps tab. | A point or line file is refused and the saved boundary stays in place. | [`BoundaryUpload.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/BoundaryUpload.test.tsx), [`orgSites.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/orgSites.test.ts), [`boundaryFile.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/lib/poc/boundaryFile.test.ts). [`org_boundary_upload.cy.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/cypress/e2e/org_boundary_upload.cy.ts). Local automated browser run, November 27, 2026: `cypress/e2e/org_boundary_upload.cy.ts` 2 of 2 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453). |
| [US 8.0.6 AT1–3](user-stories.md#us-806-record-fixed-site-assets-story-points-3) | Save a named gate or sign with a supported type and read it on the site. | A missing type or unauthorized role cannot save the asset. | [`SiteAssets.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/SiteAssets.test.tsx), [`assets.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/assets.test.ts). Local automated browser run, November 27, 2026: `cypress/e2e/org_assets.cy.ts` 7 of 7 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#454](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/454). |
| [US 9.0.1 AT1–3](poc-backlog-polished.md#us-901-contact-and-emergency-details-story-points-3) | The volunteer saves contact details and T-shirt size, then sees the changed emergency contact number after reopening their own profile. | An email without @ marks the field and leaves saved details in place. | [`myMembership.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/myMembership.test.tsx), [`personProfileActions.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/lib/personProfileActions.test.ts), [`membershipActions.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/lib/membershipActions.test.ts). Actual field configuration and browser persistence are pending. See contact AT rows below. |
| [US 9.0.4 AT1–3](poc-backlog-polished.md#us-904-certification-types-story-points-3) | An assigned organization admin adds a type and sees it in the role form. | A blank or duplicate type name is refused. Other organizations cannot edit it. | [`CertificationTypesPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/CertificationTypesPage.test.tsx), [`certificationTypes.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/certificationTypes.test.ts). Uniqueness DB test skipped. Browser check open. |
| [US 9.0.6 AT1–3](poc-backlog-polished.md#us-906-upload-my-certificate-story-points-3) | Upload an allowed fixture certificate and read Waiting for review. | Reject an invalid PDF or missing required expiry without creating an upload record. | [`Certificates.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/Certificates.test.tsx), [`certificates.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/certificates.test.ts). Real certificate DB and object storage were not exercised in this run. |
| [US 9.0.7 AT1–3](poc-backlog-polished.md#us-907-approve-a-certificate-story-points-3) | An assigned reviewer opens the fixture certificate and records an approval. | Review by another organization is refused. Reject without a reason leaves the entry unchanged. | [`CertificateReviews.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/CertificateReviews.test.tsx), [`certificateReviews.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/certificateReviews.test.ts). Authorization and persistence still need isolated deployed acceptance. |
| [US 10.0.1 AT1–3](user-stories.md#us-1001-standing-work-order-story-points-3) | Create a standing order and see two visits without closing the order. | Submitting without a site does not create an order. | [`WorkOrdersPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/WorkOrdersPage.test.tsx), [`workOrders.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/workOrders.test.ts). Browser confirmation still open. |
| [US 10.0.2 AT1–3](user-stories.md#us-1002-report-a-site-condition-with-a-pin-and-photo-story-points-5) | Report a missing sign with a pin. Its card and pin are visible. | Missing coordinates or a failed photo upload does not report a successful save. | [`SiteConditions.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/SiteConditions.test.tsx), [`conditions.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/conditions.test.ts). Local automated browser run, November 27, 2026: `cypress/e2e/condition_reporting.cy.ts` 5 of 5 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#455](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/455). |
| [US 10.0.3 AT1–3](user-stories.md#us-1003-review-site-conditions-story-points-3) | Find the affected site, set severity and mark a condition Reviewed. | An invalid status move preserves the previous state and shows a message. | [`OrgConditionsPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/OrgConditionsPage.test.tsx), [`orgConditions.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/orgConditions.test.ts). Local automated browser run, November 27, 2026: `cypress/e2e/condition_review.cy.ts` 5 of 5 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#456](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/456). |
| [US 10.0.4 AT1–3](user-stories.md#us-1004-create-a-work-order-story-points-3) | Save a repair order with a site, target date and a linked condition. | A past target date is refused. No order or status change is saved. | [`WorkOrdersPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/WorkOrdersPage.test.tsx), [`workOrders.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/workOrders.test.ts). [`work_order_creation.cy.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/cypress/e2e/work_order_creation.cy.ts) was registered in local E2E by [PR #542](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/542). Local automated browser run, November 27, 2026: `cypress/e2e/work_order_creation.cy.ts` 2 of 2 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#457](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/457). |
| [US 10.0.5 AT1–3](user-stories.md#us-1005-combine-nearby-conditions-into-one-work-order-story-points-5) | Select two conditions on one site and find both on the saved order. | Reject a condition from another site without changing the order. | [`WorkOrdersPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/616336965a684e38ddb74501d79dc8225e4ad0a1/webapp/__tests__/app/v2/WorkOrdersPage.test.tsx#L253-L307) checks two selected conditions and one save request with both IDs. [`OrgConditionsPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/616336965a684e38ddb74501d79dc8225e4ad0a1/webapp/__tests__/app/v2/OrgConditionsPage.test.tsx#L135-L151) and [`workOrders.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/616336965a684e38ddb74501d79dc8225e4ad0a1/webapp/__tests__/app/api/v1/workOrders.test.ts#L204-L221) check the cross-site refusal. [S5-WO-02](#sprint-5-work-order-qa-586) records API readback of both IDs. [PR #542](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/542) registered the combination spec in local E2E. [PR #615](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/615) reports a local pass for the combination spec with signed image responses checked. Local automated browser run, November 27, 2026: `cypress/e2e/work_order_combine_conditions.cy.ts` 2 of 2 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458). |
| [US 11.0.1 AT1–3](poc-backlog-polished.md#us-1101-schedule-a-work-party-story-points-5) | Schedule an open repair order’s party and read its location, role and spots. | Refuse an end before the start or a missing required certificate selection. | [`ScheduleWorkPartyPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/ScheduleWorkPartyPage.test.tsx), [`workParties.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/workParties.test.ts). AT1 to AT3 passed in Chrome with isolated local Supabase, including the saved details after reload. Cypress spec `cypress/e2e/work_party_schedule.cy.ts` is registered for local CI. The deployed check remains open. |
| [US 11.0.2 AT1–4](poc-backlog-polished.md#us-1102-sign-up-only-for-roles-i-am-certified-for-story-points-5) | An eligible volunteer reserves an available role and sees the recorded assignment. | An expired certificate or full role leaves capacity unchanged. | [`workPartySignup.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/workPartySignup.test.tsx), [`workParties.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/workParties.test.ts), [`work-parties-signup.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/db/work-parties-signup.test.ts). The local SQL cases include contention for the last spot. Confirm migration and browser acceptance. |
| [US 11.0.3 AT1–4](user-stories.md#us-1103-clock-in-and-out-on-a-work-order-story-points-5) | Clock in once and later clock out to see an updated total. | A failed clock-out leaves the running clock visible. Another user cannot change it. | [`WorkClockPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/WorkClockPage.test.tsx), [`workClock.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/workClock.test.ts). AT2 passed in [`work-parties-signup.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/db/work-parties-signup.test.ts): two roles share one open entry. The signed-in browser flow remains open. |
| [US 11.0.4 AT1–3](poc-backlog-polished.md#us-1104-close-a-work-order-with-an-after-photo-story-points-5) | The admin closes a reported order with an after photo and linked conditions show Resolved. | An open clock or missing completion evidence prevents closing. Status and time remain intact. | [`workOrderAssignments.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/workOrderAssignments.test.ts), [`OrgConditionsPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/OrgConditionsPage.test.tsx). AT1 to AT3 passed in Chrome with isolated local Supabase and Storage. Cypress spec `cypress/e2e/work_order_completion.cy.ts` is registered for local CI. The deployed check remains open. |
| [US 13.0.1 AT1–3](user-stories.md#us-1301-volunteer-hours-report-story-points-3) | An organization admin sees completed and still-running hours in separate lists for the date range. | An invalid date range or disallowed organization cannot return the report. | [`VolunteerHoursPage.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/v2/VolunteerHoursPage.test.tsx), [`volunteerHours.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a/webapp/__tests__/app/api/v1/volunteerHours.test.ts). Browser comparison with known synthetic clock records is open. |

See the [deployed test plan](test-plan.md#deployed-acceptance-plan) for how to complete the
remaining runs. The detailed rows below cover [People](#1-people-management),
[Access](#5-access-and-accounts), [Data](#6-data-and-places), [Inspections](#7-inspections-and-media),
the [proof of concept](#proof-of-concept-sprint-4) and [contact details](#current-contact-story-rows).
Their component and route tests use mocks where described. Live results are recorded in the execution record.

### Sprint 5 environment isolation

| QA case | Success | Failure | Test and status |
| --- | --- | --- | --- |
| `S5-X-20` ([#574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574)) | The source SHA and each dedicated local service are recorded. A synthetic S3 object is written, read and deleted. | A remote endpoint or the standard local project stops the gate. Inherited cloud settings do not enter the app process. | `node --test webapp/scripts/sprint5_qa.checks.mjs` passed. The local service probe passed at `5e6009c`. The production alias remains pending Vercel confirmation. See the [redacted evidence](sprint-5-qa-environment.md#evidence-on-november-24-2026). |

### US 5.0.9 review fixes — November 17, 2026

- AT4: `scripts/e2e_seed.js` creates separate pending and rejected request fixtures and exports
  their user IDs. `__tests__/e2eSeed.test.ts` checks distinct saved statuses, repeat setup,
  missing accounts/terms and failed reads/writes. `authorized_check.cy.ts` checks each real
  own row, refuses the other real row through RLS, and supplies the other ID to the status page.
- AT6: `authorized_check.cy.ts` checks the signed-out API middleware redirect without following
  it. `__tests__/middleware.test.ts` guards redirects for both `/access-request` and `/api/v1/me`.
- Mocked regression and type checks do not establish a Cypress or database pass. The revised
  browser and permission cases remain pending human execution.

### Sprint 5: Membership terms status (#526)

| Check | Success | Failure or pending state | Test or evidence | Status |
| --- | --- | --- | --- | --- |
| #526 AT1 | After a successful save and reload, **You** shows the accepted year and removes the **Accept** button. | A failed save shows the error and leaves **Accept** enabled. | `webapp/__tests__/app/v2/myMembership.test.tsx` | Pass (local Jest) |
| #526 AT2 | The accepted state names the next Edmonton calendar year. | After the Edmonton year changes, a prior-year acceptance still shows the new year as pending. | `webapp/__tests__/app/v2/myMembership.test.tsx` | Pass (local Jest) |
| #526 AT3 | Confirm the repeat-acceptance policy with Frank before changing it. | Until confirmation is recorded, keep the existing rule and leave the issue open. | [Client transcript, T05](poc-client-requirements.md#transcript-decisions) | Client confirmation pending |
| #626 year refresh | An open **You** page refreshes when the Edmonton year changes. Returning to a hidden tab checks the year again. | Midnight UTC alone does not fetch another profile. A failed refresh shows **Try again**. | `webapp/__tests__/app/v2/myMembership.test.tsx` | Pass (local Jest with a controlled clock). Browser retest pending. |

### Saved map areas (#552)

| Story | Success | Failure | Test or evidence | Status |
| --- | --- | --- | --- | --- |
| US 4.0.2 AT2 | A steward can use **Open saved area** by click or keyboard in the open map while offline. The map uses the selected bounds and a zoom within the saved range. | If the map cannot fit the bounds or the stored zoom range is invalid, an alert appears and the map stays in place. | `webapp/__tests__/components/OfflineSavePanel.test.tsx` (4.0.2 AT2) | Pass (local component tests with a mocked map). Browser verification and [offline startup](winter-handoff.md#part-3-offline-map-reopen) are pending. |

The open-map test uses Jest because the saved area and cached tiles need a dedicated local
fixture for a repeatable Cypress run. That browser check is still pending.

## Browser acceptance follow-up — November 17, 2026

Merged PR #513 adds or extends the following local-seed-only
browser cases. Supabase and the condition-photo bucket are real disposable local services;
only specified error responses are intercepted. No new Cypress run was made by this change.
`AGENTS.md` requires a human to execute Cypress.

| Story | ATs | Browser spec | Evidence and remaining work |
| --- | --- | --- | --- |
| US 8.0.2 | AT1–AT3, success and failure | `cypress/e2e/org_sites.cy.ts` | All three original cases passed on November 13 at `896f542` in [run 43502270803](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/43502270803). This completes #452 for that revision. Added server-refusal, missing-site and corrected-name cases need a fresh run. |
| US 8.0.3 | AT1–AT3, success and failure | `cypress/e2e/org_boundary_upload.cy.ts` | The same run failed before the boundary checks at the new site's heading. A cold site read and current map search selector replace the old navigation. Save refusal, cancelled preview and unchanged saved geometry are covered. #453 stays open until a run passes. |
| US 8.0.6 | AT1–AT3, success and failure | `cypress/e2e/org_assets.cy.ts` | Type and location, three child signs and lock, reload, invalid location, failed read, missing type and correction. AT2 failure first saves and displays the gate and all three signs, then checks that a failed reload shows an error without the saved summary. #454 remains open. |
| US 10.0.2 | AT1–AT3, success and failure | `cypress/e2e/condition_reporting.cy.ts` | Missing sign with asset, photo and inspection-order link. Both pins have different saved coordinates. Covers invalid input, failed second save and failed photo upload with no completed report. #455 remains open. |
| US 10.0.3 | AT1–AT3, success and failure | `cypress/e2e/condition_review.cy.ts` | Combined and empty filters, photo and pin, saved review, failed update, and a refused backwards status transition. #456 remains open. |

**Sprint 5 follow-up, November 20, 2026.** The work order creation and combination specs join
all four remaining PoC specs in the local E2E workflow. In the [November 19 browser run](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44629633760),
#453 had one pass and one failure. The keyboard selector error stopped the main save and map
case. Its assertion now uses the browser's native focus check. The run stopped before #454–#456
and did not include #457–#458. At that point, all six still needed a recorded successful run.

For #426 F43, `WorkOrdersPage.test.tsx` checks US 10.0.4 AT2 and US 10.0.5 AT1–AT2 with
pending, failed and successful condition reads. It checks that the form makes one request with
both IDs after retry and asks before removing unavailable selections. The #458 browser case
also checks retry before saving both conditions in one order.
The component suite uses the app's cache hook and covers an expired list, a failed refresh,
and a pending retry. In each case the form keeps the draft and blocks an order with selections
until the current read succeeds. A refused condition reloads the list. A direct `useApi` test checks
the `refreshing` flag, and the page keeps a cached list on screen while Save waits.

## F023a add a site and link its organization

[Issue #523](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/523)

| Check | Success and failure | Evidence | Status |
| --- | --- | --- | --- |
| AT1 Document who can add a site and where to start | An approved Admin follows Manage, Organization tools and Organization sites. A Steward cannot use the form. | [Save the site and check the link](user-guide/proof-of-concept.md#save-the-site-and-check-the-link) | Local Chrome walkthrough passed with the demo Admin and Steward. |
| AT2 Explain how to select or request an organization and link it | An Admin selects an existing record. If the record is missing, an authorized test database operator adds it and the Admin sees it after reload. An existing name is reused. | [Choose or request an organization](user-guide/proof-of-concept.md#choose-or-request-an-organization), [database procedure](user-guide/proof-of-concept.md#add-a-missing-organization-in-the-test-database) | Local Supabase and Chrome checks passed. Handoff environment check pending. |
| AT3 Verify the saved site and organization | The site stays in the selected organization's list after reload and opens from that list. It is absent from the other organization's list. A blank name leaves the list unchanged. | [Test walkthrough](user-guide/proof-of-concept.md#check-the-workflow-in-a-test-environment), `webapp/cypress/e2e/org_sites.cy.ts` | Local Chrome walkthrough passed with the PoC migrations and demo data. |

## Sprint 5 organization QA (#590)

**November 24, 2026 (Edmonton time).** The [organization fixture](sprint-5-qa-organization-fixtures.md)
ran in a disposable local Supabase with both organization migrations applied. Chrome opened the
Organizations route as an approved admin and received HTTP 200 on candidate
[`7289e4e`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/commit/7289e4efb24efa4a425108d4aeac5306117b3937)
from [#541](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/541). The candidate checks
used real local Auth and database rows. IDs, cookies and passwords are omitted below.

**November 25 replay.** On integrated QA branch `81101d3a`, the documented cleanup left one
organization. Signed-in Chrome removed it through the app and PostgreSQL then returned a total of
zero. Chrome showed the empty Organizations list, the empty Organization sites state and the
missing detail for a removed fixture. A separate cleanup attempt with an unexpected organization
stopped and rolled back, leaving the original total of 1,009 rows. S5-ODOC-06 still needs agreement
on the expected behavior.

Jayden Ngo owns the remaining organization checks. The release owner must verify the promoted QA
SHA and confirm both organization migrations are applied on the intended QA target. The
November 24 production 404 and deployed acceptance remain open until that target is verified
under [#574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574). Cypress remains
pending a human-run local workflow.

| QA case | Story / AT | Test path or method | Local candidate outcome |
| --- | --- | --- | --- |
| S5-ODOC-03 | US 8.0.2 AT1 | Chrome, Organization sites; `org_sites.cy.ts` | Pass. The saved site appeared with **No boundary yet** and remained after reload. |
| S5-ODOC-04 | US 8.0.2 AT2 | Chrome, site link; `OrgSitesPage.test.tsx` | Pass. The link used the encoded name, the heading matched and the stored boundary was null. |
| S5-ODOC-05 | US 8.0.2 AT3 | Chrome, network and DOM; `OrgSitesPage.test.tsx` | Pass. The blank name showed **Enter the site name.**, set `aria-invalid`, sent no POST and left the list unchanged. |
| S5-ODOC-06 | US 8.0.2 AT3 | Chrome, empty organization picker | Plan mismatch. The candidate shows an empty-organization message and hides the form. The plan calls for a submit-time **Choose an organization.** message. Jayden Ngo must reconcile this case with S5-ORG-15 and confirm the expected behavior before acceptance. |
| S5-ODOC-07 | US 8.0.2 AT3 | Chrome, duplicate POST; `orgSites.test.ts` | Pass. HTTP 409 showed the duplicate-name message and exactly one row stayed in the list. |
| S5-ODOC-08 | US 8.0.2 AT1–2 | Chrome, picker and reload; `OrgSitesPage.test.tsx` | Pass. The other organization had no sites. The original organization still showed the saved site after reload. |
| S5-ODOC-09 | US 8.0.2 AT1, F023a AT2 | Manual Chrome and PostgreSQL; `webapp/__tests__/app/api/v1/orgSites.test.ts`, `(US 8.0.2) saves the site for the organization with no government ID and returns it (AT1, AT2)` checks the stored organization ID | Pass. A synthetic organization added after the first read appeared on reload. The site's organization ID matched the new row. |
| S5-ODOC-10 | US 8.0.2 AT3 | Chrome, POST and SQL; `webapp/__tests__/app/api/v1/orgSites.test.ts` | Pass. HTTP 400 rejected whitespace and 201 characters with the expected messages. No row was written. Jest also accepts 200 characters after trimming. |
| S5-ORG-02 | F023 AT1 | Chrome, search; `OrganizationsPage.test.tsx` in #541 | Pass. A mixed-case substring with outside spaces matched one organization. Spaces alone restored the full list. |
| S5-ORG-03 | F023 AT1 | Manual Chrome for the empty database; `webapp/__tests__/app/v2/OrganizationsPage.test.tsx`, `(F023 AT1) finds an organization by partial name and shows an empty search result` | Pass. The unmatched search showed **No organizations match your search.** A blank search on the empty database showed **There are no organizations yet.** |
| S5-ORG-05 | F023 AT1 | Chrome, organization detail; `OrganizationsPage.test.tsx` in #541 | Pass. The UTC fixture date rendered in Edmonton time. The active site had a link and the archived site showed **Archived** without a link. |
| S5-ORG-06 | F023 AT1 | Manual Chrome only; no automated test asserts the empty linked-sites text | Pass. The page showed **No sites are linked to this organization.** with no site link. |
| S5-ORG-08 | F023 AT2 | Chrome, rename and reload; `OrganizationsPage.test.tsx` in #541 | Pass. The confirmation and updated name appeared on detail and list. The detail URL and site links stayed unchanged. |
| S5-ORG-09 | F023 AT2 | `webapp/__tests__/app/v2/OrganizationsPage.test.tsx`, `(F023 AT2) updates the details and organization list after a rename`; `webapp/__tests__/app/api/v1/organizations.test.ts`, `(F023 AT2) rejects an invalid name before updating` and `(F023 AT2) renames the organization with a trimmed name and returns its original ID`; manual PostgreSQL for the untrimmed refusal in `20261120183510_rename_organization.sql` | Pass. Blank input showed the field error. HTTP 400 refused 201 characters. The form trimmed outside spaces and kept the saved name. The SQL function refused untrimmed values. |
| S5-ORG-10 | F023 AT2 | Chrome, rename; `organization-management.test.ts` in #541 | Pass. A case-folded duplicate was refused. A unique case-only change and a repeat same-name save succeeded. |
| S5-ORG-11 | F023 AT2 | Chrome, removal dialog; `organizations.cy.ts` in #541 | Pass. The confirmation named the organization. The button showed **Removing…** while the request was pending, then the list opened with the removal confirmation. |
| S5-ORG-12 | F023 AT2 | Chrome, linked organization dialog; `OrganizationsPage.test.tsx` in #541 | Pass. The dialog explained the existing site links and the removal button was disabled. The three site rows remained. |
| S5-ORG-13 | F023 AT2 | Chrome, hidden link; `organization-management.test.ts` in #541 | Pass. An administrator link with no sites returned HTTP 409. The dialog stayed open with the linked-record message and Cancel closed it. |
| S5-ORG-14 | F023 AT2 | Chrome, removal dialog; `OrganizationsPage.test.tsx` in #541 | Pass. Cancel, Escape and Close returned focus to **Remove organization**, with no DELETE. |
| S5-ORG-15 | F023 AT2 | Chrome, empty database; `OrgSitesPage.test.tsx` in #541 | Pass. Removing the last organization showed **There are no organizations yet.** Organization sites showed **There are no organizations to link to a site.** without a form or picker. |
| S5-ORG-16 | F023 AT2 | Manual Chrome for the removed URL; `webapp/__tests__/app/v2/OrganizationsPage.test.tsx`, `(F023 AT2) keeps the detail open on refusal and clears it without refetching on success` | Pass. The removed URL showed **The organization did not load** and **Organization not found.** with no stale detail. |
| S5-ORG-19 | F023 AT1 | Manual Chrome, list; the merged `webapp/lib/api/v1/server/orgSites.ts` reads every page with `fetchAll` in `listOrganizations`; `webapp/__tests__/app/api/v1/orgSites.test.ts`, `lists the organizations for an admin` | Pass. All 1,001 paging rows rendered exactly once. |
| S5-ORG-22 | F023 AT1–2, US 8.0.2 AT1 | `webapp/__tests__/app/v2/OrgSitesPage.test.tsx`, `(F023 AT2) shows an empty state after the last organization is removed` and `(US 8.0.2) saves a site with a name and the organization, and it shows in the list with a link (AT1)`; `webapp/__tests__/app/v2/OrganizationsPage.test.tsx`, `(F023 AT2) updates the details and organization list after a rename`; manual Chrome for the post-removal picker | Pass. The picker selected the first surviving organization. A new site showed on the linked organization's detail after reading it again. |
| S5-ODOC / S5-ORG fixture rerun | Runbook step 5 | `webapp/supabase/fixtures/sprint-5-organizations.sql`, second run with the same token | Pass, November 25. `psql` exited `3` with `ERROR:  duplicate key value violates unique constraint "organizations_name_key"`. The counts before and after were both `1008, 6, 2, 1, 1, 1` for organizations, sites, organization administrators, certification types, work orders and work parties. Zero new rows. |

Jest coverage for [#634](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/634) passed.
`webapp/__tests__/app/api/v1/orgSites.test.ts` checks the two HTTP 409 messages through the POST route
with mocked database errors. `webapp/__tests__/app/v2/OrgSitesPage.test.tsx` checks that a duplicate
name marks **Site name** and an ID conflict shows a form alert while keeping the entered name.

## Historical coverage notes

**Client-source update, November 16, 2026:** the [source register](poc-source-register.md) covers
all of Frank's supplied folder and transcript. The [requirements and app check](poc-client-requirements.md)
maps those sources to existing or candidate stories and records the missing work. Its source IDs
are not AT numbers or test results. This documentation review does not change the pass/fail or
pending-browser evidence in the rows below.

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

## Add Site duplicate-key error (#553) and security pass (#559)

Checks on `fix/client-feedback-nov-20` (PR #568), November 24, 2026. Supabase is mocked in the
Jest tests. The migration cases run only on a local database (`SUPABASE_LOCAL_URL`). The
`add_site_deployed.cy.ts` spec uses only the app's screens and runs on the local stack
(`E2E_LOCAL_SPECS`); it is not run against production yet. The production checks for #559
(test users, password rules, redirect URLs, Security Advisor) are in the PR body.

The Add Site follow-up uses delayed mocked name checks in both admin forms.

| Issue | Acceptance check | Tests and evidence | Status |
|---|---|---|---|
| #553 | A site ID conflict gives a database ID error. A unique name saves on the local stack. | `webapp/__tests__/components/queries.createSite.test.ts:141`, `webapp/__tests__/components/queries.edit.test.ts:190`, `webapp/cypress/e2e/add_site_deployed.cy.ts:89` | Pass (local) |
| #553 | A real duplicate name still shows "A site with this name already exists." | `webapp/__tests__/components/queries.edit.test.ts:181`, `webapp/cypress/e2e/add_site_deployed.cy.ts:111` | Pass (local) |
| #553 | The resync migration moves every identity sequence up to the table maximum and never lowers it | `webapp/__tests__/db/migration-safety.test.ts:452` | Pass (local DB) |
| #553 | After an admin changes the name, a late check for the earlier name cannot insert a warning or replace the current match. | `webapp/__tests__/components/AddSiteModal.test.tsx`, `webapp/__tests__/app/v2/siteEditing.test.tsx` | Pass (Jest with delayed responses). Browser recheck pending. |
| #559 | Every response carries anti-framing, no-sniff and referrer headers; same-origin framing still works | `webapp/__tests__/lib/securityHeaders.test.ts:5` | Pass |
| #559 | The image routes return "Failed to load images", not the database message | `webapp/__tests__/app/api/homepage-images.test.ts:123`, `webapp/__tests__/app/api/homepage-images-sites.test.ts:119`, `webapp/__tests__/app/api/user-gallery-homepage-upload.test.ts:188` | Pass |
| #559 | The four specs named in the security pass do not log passwords | `{ log: false }` on the password `type` in `add_form_editor.cy.ts`, `admin_gallery.cy.ts`, `admin_media_management.cy.ts` and `api-tokens.cy.ts` (other specs still log it; not in #559's scope) | Pass (by reading) |
| #559 | Production settings: test users removed, password minimum 8, leaked-password protection, redirect URLs, Security Advisor | Manual checklist in PR #568. The code checks and the open production checks are in the [Security Checklist](Deployment-manual.md#security-checklist). | Open (production) |

## Query module split (#379)

Checks on `fix/split-queries-file-by-domain`, November 16, 2026. This is a code refactor from
the Sprint 3 TA feedback. There is no UI change and no new Cypress test. Supabase and S3 are
mocked in the Jest tests. No live database checks are required.

Webapp callers and their test mocks use the domain files directly. The module split test keeps
the old import to check that open branches can still use it during the first sprint after merge.

| Issue | Acceptance check | Tests and evidence | Status |
|---|---|---|---|
| #379 | AT1: one module for each domain; old imports still work | `webapp/__tests__/components/queries.modules.test.ts`: each domain re-exports the same function objects; private helpers and constants stay out of the public exports | Jest pass, success and failure checks |
| #379 | AT2: no behavior change; tests, type check and lint pass | `webapp/__tests__/components/queries.modules.test.ts`: successful reads and media writes, database and session errors, unapproved callers and another report owner; existing `webapp/__tests__/components/queries*.test.ts` suites | Jest pass; type check and lint pass |
| #379 | AT3: diagrams use the domain modules and are regenerated | `tools/diagrams/test/diagrams.test.mjs`: domain classes have their functions; a class that still uses the old re-export module produces a warning; diagram check detects source and SVG drift | Regenerated; diagram tests, lint and check pass |
| #379 | AT4: plan the merge with the other teams | [Merge plan](project-management.md#query-module-split-379): open-branch list, merge order, shared-file conflict steps and one sprint of re-exports | Plan written; team agreement and review pending; no automated test can confirm team agreement |

## Sprint 5 UML models and services (#694)

| Acceptance check | Tests and evidence | Status |
| --- | --- | --- |
| Include the current web schema tables and API v1 services in the model and service diagrams. | `tools/diagrams/test/diagrams.test.mjs` checks both inventories and generated work-clock entries. The committed Mermaid and SVG files pass the diagram check. | Pass (local `node --test` and diagram check) |
| Catch a missing table or module. | The same tests fail when the generator uses the previous Sprint 5 configuration, which omits the new tables and services. Model coverage uses the model exclusion list. | Pass (local `node --test`) |

## Export storage access checks (November 12, 2026)

Issue [#409](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/409) is combined with
[#410](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/410) on
`fix/api-storage-security` for one PR into `sprint-4`. 

These checks supplement the story ATs. API and archive tests mock Supabase and S3. The database
tests use local PostgreSQL transactions and roll back each change. They reproduce a forged
completed job under the old grants and check that the migration blocks it. No production
database or S3 object is used. This fix has no UI change, so it needs no new Cypress test.

| Story | AT and check | Test path (relative to `webapp/`) | Status |
|---|---|---|---|
| US 7.0.1 | AT1: an approved steward or admin creates a pending job with the service role; client status, creator and key fields are ignored | `__tests__/app/api/pdf.test.ts`, `__tests__/db/pdf-job-inserts.test.ts` | Pass; valid insert and refused direct insert |
| US 7.0.1 | AT2: other users' files, photos and ZIP keys cannot be signed through a forged PDF job; unapproved callers are refused | `__tests__/app/api/pdf-status.test.ts`, `__tests__/db/pdf-job-inserts.test.ts` | Pass; valid owner download and refused keys; local migration applied twice; the test guard rejects a `hostaddr` override in a URL query or fragment |
| US 3.0.3 | AT1: valid ZIP downloads work; keys outside the job creator's folder and unapproved callers are refused | `__tests__/app/api/export.test.ts` | Pass; valid download for another approved Admin and refused keys |
| US 3.0.3 | AT2: valid completed PDFs are included; forged PDF paths are excluded from the Admin archive | `__tests__/lib/processExportJob.test.ts` | Pass; valid PDF and refused keys |

## v2 contrast audit fix (November 11, 2026)

These AT numbers refer to the four acceptance checks in the contrast issue. They do not
add a user story. Paths are relative to `webapp/`.

| Task | AT | Check | Test file | S/F | Status |
|---|---|---|---|---|---|
| v2 contrast | AT1 | A focus band reaches 3:1 on all palette backgrounds; borders reach 3:1 in both themes; search and sort use the rounded outer label; old honey and bark failures are detected | `__tests__/app/v2/focusRing.test.ts`, `__tests__/app/v2/siteControls.test.tsx`, `cypress/e2e/map_filter.cy.ts` | S+F | Jest pass; browser run of the native focus check pending |
| #368 | AT1: selection during focus | Selected site rows and account filters keep the selection bar while the keyboard focus bands are visible. Unselected controls have no bar. | `__tests__/app/v2/focusRing.test.ts`, `__tests__/app/v2/siteControls.test.tsx`, `__tests__/app/v2/AccountsView.test.tsx`, `cypress/e2e/primary_actions.cy.ts` | S+F | Jest pass; Cypress not run |
| v2 contrast | AT1: admin row clipping | All six buttons keep both focus bands inside their bounds at scroll edges. Tab follows the toolbar order. | `__tests__/app/v2/focusRing.test.ts`, `__tests__/app/v2/adminGoLive.test.tsx`, `cypress/e2e/v2_site_picker_scroll.cy.ts` | S+F | Jest passed the inset CSS and simulated Tab checks. Cypress focuses buttons directly and checks focus styles at 390 and 1280 CSS pixels. Native browser Tab order still needs a check. [PR #615](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/615) |
| v2 contrast | AT2 | Placeholders reach 4.5:1 in both themes at full opacity; old lichen fails | `__tests__/app/v2/focusRing.test.ts` | S+F | Pass (local Jest) |
| v2 contrast | AT3 | Tab reaches the file input inside its focus label; leaving clears focus; no save occurs | `__tests__/app/v2/BoundaryUpload.test.tsx`, `cypress/e2e/org_boundary_upload.cy.ts` | S+F | Jest pass; Cypress not run |
| v2 contrast | AT4 | Section 5.3 has the new colours and computed ratios; old failed v2 rows are absent | `__tests__/app/v2/focusRing.test.ts` | S+F | Pass (local Jest) |

The boundary upload Cypress check (AT3) uses native Tab and checks the visible label's outline and inner band,
then checks that the outline clears. A human must run it. Repository rules prohibit agent
Cypress runs. The Jest tests check colour values, CSS rules and Tab order; they do not prove
browser rendering. Human visual checks on the map and photo backgrounds remain pending. The search and sort follow-up adds arrival and departure checks, detects local honey search styles and verifies space for the ring in the scrolling control row. The browser check verifies the ring colour, roundness and absence of a second inner ring.

## H4 primary actions #371 and remaining contrast fixes (November 11, 2026)

These ATs follow the three checks in issue #371. Paths are relative to `webapp/`.

| Task | AT | Check | Tests | S/F | Status |
|---|---|---|---|---|---|
| #371 | AT1 | Primary actions share green CSS. Only the selected role, approval or site view option uses the v2 selected colours. Changing account options does not save and invalid account data is refused. | `__tests__/pages/PrimaryActions.test.tsx`, `__tests__/pages/Signup.test.tsx`, `__tests__/pages/Sites.test.tsx`, `__tests__/pages/AdminSites.map.test.tsx`, `__tests__/pages/SiteDetails.test.tsx`, `__tests__/pages/AdminSiteDetails.test.tsx`, `__tests__/lib/styles.test.ts`, `cypress/e2e/primary_actions.cy.ts` | S+F | Jest pass; Cypress not run |
| #371 | AT2 | Primary, hover and selected text reach 4.5:1. Birch borders reach 3:1 on dark surfaces. The old orange text and green-only dark boundary fail. | `__tests__/app/v2/focusRing.test.ts`, `__tests__/lib/styles.test.ts`, `cypress/e2e/primary_actions.cy.ts` | S+F | Jest pass; Cypress not run |
| #371 | AT3 | The H4 row in `docs/ui-design.md` describes the shared primary and selected styles. The test fails if the row or either style is missing. | `__tests__/app/v2/focusRing.test.ts` | S+F | Pass (local Jest) |
| v2 contrast | AT1, AT2 | Choice and profile focus use both bands; the old honey, token-badge and border failures are detected; corrected badges and borders pass | `__tests__/app/v2/focusRing.test.ts`, `__tests__/app/v2/ApiTokensView.test.tsx` | S+F | Pass (local Jest) |

The browser spec checks public primary actions, account selection, keyboard focus, the classic
Admin Sites toggle and the site hero. It closes the account editor without saving. Repository rules prohibit agent Cypress runs. A human must check the light and
night themes, the profile row rings and the small-screen layouts before final acceptance.

## TA feedback #380: shared colour tokens

| Task | AT | Check | Test file | S/F | Status |
|---|---|---|---|---|---|
| #380 | AT1 | Global and Tailwind tokens keep the palette; v2 uses the shared definitions; missing drawing tokens fail | `__tests__/lib/styles.test.ts` | S+F | Pass (local, November 8, 2026) |
| #380 | AT2 | Repeated colours use tokens. One-time hex values and inline CSS are allowed; the test rejects repeated hex colours only | `__tests__/lib/styles.test.ts` | S+F | Pass (local, November 16, 2026) |
| #380 | AT3 | Compiled colours, opacity, gradients and focus styles match. Drawing tools read current tokens. The report fill is 0% for zero answers and increases with the answer count. | `__tests__/lib/styles.test.ts`, `__tests__/pages/AdminDashboard.test.tsx`, `__tests__/pages/SiteInspectionReport.test.tsx` | S+F | Automated checks pass (local); human visual review pending |

No Cypress test is added for this CSS refactor. It adds no user flow. Repository rules prohibit
agent Cypress runs. The CSS checks do not replace a human visual review of classic pages and
the v2 light and night themes.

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
| #444 review | US 7.0.6 AT1: idle polling slows, 401 stops requests, and sign-in resumes the watcher | Historical watcher coverage | Superseded by the explicit open action in #473 |
| #444 review | US 7.0.6 AT1, AT4: a recovered list row has the same fields as a normal row | `__tests__/app/api/pdf-status.test.ts` | Jest pass, normal and recovered rows |
| #358 | Identify affected jobs, record their cause, review cleanup, and make a controlled retest | [Recovery procedure](sapaa-dev-production-deployment.md#export-job-recovery-issue-358) | Open; needs owner and deployed evidence |

The full Node 22 run after the #444 review fixes has 2326 passing tests, 40 skipped tests and three failures in unchanged
sprint files: `__tests__/pages/AccessRequest.test.tsx` (the expected body omits `termsVersion`)
and `__tests__/lib/apiV1Reports.test.ts` (two Edmonton midnight checks). The export tests pass.
Issue #358 remains open until the manual evidence above is recorded.

## API response statuses (#685)

| Acceptance check | Jest evidence |
| --- | --- |
| Reject malformed JSON, missing mode fields and invalid mode fields with 400 before creating a PDF job | `__tests__/app/api/pdf.test.ts` |
| Return 400 for a malformed export job ID without a lookup, 404 for an absent job and 500 for a failed lookup | `__tests__/app/api/export.test.ts` |
| Return 404 to an admin for a missing attachment report, 403 for a refused writer and 500 for a failed report lookup | `__tests__/app/api/photo-metadata.test.ts` |
| Map the sign-in redirect to 401 and preserve other HTTP statuses for non-JSON responses | `__tests__/lib/apiV1ClientStatus.test.ts` |

## API token ownership (#668)

| Acceptance check | Jest evidence |
| --- | --- |
| The list of admin B does not contain the token of admin A, and an admin with no own tokens gets an empty list | `__tests__/app/api/v1/apiTokens.test.ts` (`(#668)` tests) |
| Admin B cannot revoke the token of admin A (404 `Token not found.`, nothing revoked); admin A still revokes it; the update filters on `created_by` | `__tests__/app/api/v1/apiTokens.test.ts` (`(#668)` tests) |
| A signed-out caller, an unapproved admin and a steward cannot list or revoke, and no row is read | `__tests__/app/api/v1/apiTokens.test.ts` (`(#668)` tests) |

## OpenAPI coverage and errors (#693)

| Acceptance check | Jest evidence |
| --- | --- |
| AT1: Every `/api/v1` route file appears in the OpenAPI document or the MkDocs reference allowlist, and the OpenAPI description links to the published API reference | `__tests__/app/api/openapi.test.ts` |
| AT2: The OpenAPI document lists the 400 validation messages for `POST /api/v1/admin/tokens` and `GET /api/v1/data/{dataset}` and the 429 rate-limit response for `/api/v1/data` routes | `__tests__/app/api/openapi.test.ts` |

## F004 follow-up (#472 and #473)

| Issue | AT | Tests and evidence | Status |
|---|---|---|---|
| #472 | AT1: mixed sites keep all matching inspections | `__tests__/lib/pdfDataFetcher.test.ts`, `__tests__/lib/pdfRendering.test.ts` | Jest pass |
| #472 | AT2: a site with only out-of-range inspections is omitted | `__tests__/lib/pdfDataFetcher.test.ts` | Jest pass |
| #472 | AT3: zero matches produce a clear empty result with no site list | `__tests__/lib/pdfDataFetcher.test.ts`, `__tests__/lib/pdfRendering.test.ts` | Jest pass |
| #472 | AT4: cover counts and names match report pages | `__tests__/lib/pdfRendering.test.ts` | Jest pass |
| #472 | AT5: records and client retest | Project task table, API and admin guide | Client retest open |
| #473 | AT1: the completed export opens in a separate tab | `__tests__/components/PdfJobStatus.test.tsx`, `__tests__/components/SirPdfExportButton.test.tsx`, `__tests__/app/api/pdf-status.test.ts` | Jest pass |
| #473 | AT2: the app and selection stay available | `__tests__/components/PdfExportModal.test.tsx`, `cypress/e2e/pdf_job_status.cy.ts` | Jest pass, human browser run open |
| #473 | AT3: the link labels the new tab and works with a keyboard | `__tests__/components/PdfExportModal.test.tsx`, `cypress/e2e/pdf_job_status.cy.ts` | Jest pass, human browser run open |
| #473 | AT4: fresh links and useful failure results with job access checks | `__tests__/app/api/pdf-status.test.ts`, `__tests__/components/PdfExportModal.test.tsx` | Jest pass |
| #473 | AT5: tests and user-flow records | UI design, API and export guides | Client retest open |

PR #480 regression checks cover an explicit bulk selection with zero date matches, a changed
selection while a job starts, a ready link after settings change, the report-page reminder, and
unavailable or malformed file keys. The site readback test verifies that detail loads its saved
content with one site read.

The branch passed 3,427 Jest tests with 211 skipped on Node 22 after the #480 review fixes.
TypeScript, ESLint and MkDocs passed. Cypress and the client retest remain open.

## F004a PDF export of the selected reports (#525)

Cause: the export picker reads every unarchived report, but the export read kept only
`is_active = true`. A selected disabled or unpublished report was left out with no message. A
site export now reads active reports by default and includes a disabled report only when an
admin selects its id. A multi-site export uses active reports. A single export includes a
disabled report only for an admin. The inactive site read is admin-only, so a steward cannot
bypass it. The picker marks the inactive rows. Archived reports stay out.

The paths below are relative to `webapp/`.

| Acceptance test | Success and failure cases | Test paths | Status |
|---|---|---|---|
| F004a AT1 (#525) | A site export contains a disabled or unpublished report when the admin selects its id. A single export contains a disabled report for an admin. A steward who asks for an inactive read or a disabled single report is refused. The ordinary site page read still hides inactive reports. | `__tests__/components/queries.exportPaging.test.ts`, `__tests__/lib/pdfDataFetcher.test.ts`, `__tests__/app/api/pdf.test.ts` | Automated; Jest pass |
| F004a AT2 (#525) | Select all active leaves out a disabled report that the admin did not select. A multi-site export uses active reports. An archived report stays out. The picker shows no inactive label for an active report. | `__tests__/components/PdfExportModal.test.tsx`, `__tests__/lib/pdfDataFetcher.test.ts`, `__tests__/components/queries.exportPaging.test.ts` | Automated; Jest pass |
| F004a AT3 (#525) | The cause is recorded and a regression check covers each read that changed. | This table; [Project Management](project-management.md) | Done; browser retest pending |

No Cypress test was added or run: the repository rules prohibit Cypress because some tasks
write to production. React interaction tests cover the picker. Human review and a real bulk
export retest remain pending.

## Gallery and report edit regression checks — issues #363 and #369 (November 11, 2026)

The paths in this table are relative to `webapp/`. The route tests mock Supabase and S3. The
navigation tests use the return-path helper that the classic report editor calls on save and
cancel. Issue #369 changes a permission check, so a local browser result is not recorded here.

| Issue | Acceptance check | Tests and evidence | Status |
|---|---|---|---|
| #369 | AC1: a steward gets only their own photos; an Admin gets all | `__tests__/app/api/user-gallery-sir-upload.test.ts`, `__tests__/app/api/user-gallery-homepage-upload.test.ts` | Jest pass, steward and Admin |
| #369 | AC2: archived and deactivated reports stay out; a hidden photo keeps its owner-or-Admin rule | `__tests__/app/api/user-gallery-sir-upload.test.ts:216,229,251,273` | Jest pass: filters, Admin, owner, and the steward drop case |
| #369 | AC3: a signed-out caller gets 401 and an unapproved caller gets 403 | `__tests__/app/api/user-gallery-sir-upload.test.ts`, `__tests__/app/api/user-gallery-homepage-upload.test.ts`, `__tests__/middleware.test.ts` | Jest pass, all cases through the middleware |
| #363 | AC1: a save from a v2 report page returns to `/v2/reports/[id]`; a save from the v2 site timeline returns to `/v2/sites/[slug]` | `__tests__/lib/reportEditReturnPath.test.ts`, `__tests__/app/v2/editReportReturn.test.tsx`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx` | Jest pass, including the admin `includeInactive=1` flag |
| #363 | AC2: Cancel returns to the page that opened the editor | `__tests__/lib/reportEditReturnPath.test.ts`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx` | Jest pass, v2 report page, v2 site timeline and classic |
| #363 | AC3: the classic tutorial page does not show after a v2 save or cancel | `__tests__/lib/reportEditReturnPath.test.ts` | Jest pass; the v2 destination never opens `/detail/` |

## Person-management follow-ups — F010 and T01 (November 20, 2026)

US 1.0.7 follow-ups from Frank's November 16 review, in PR #520 into `sprint-5`. The paths are
relative to `webapp/`. The status is from a local Node run: 4,158 Jest tests passed, plus `tsc`
and ESLint. The one local failure, `__tests__/lib/styles.test.ts`, comes from git-ignored
duplicate `* 2.tsx` files that are not in the branch. Per the rules below, change each status to
Pass after the PR #520 CI run. No Cypress spec was added. Browser checks and Frank's retests are
open for every row.

| Issue | Acceptance check | Tests and evidence | Status |
|---|---|---|---|
| #500 | AC1: a search by name, email or member number keeps a pair when either person matches, and removes the other pairs | `__tests__/app/v2/PeopleView.test.tsx` "(F010b #500)" | Jest pass locally |
| #500 | AC2: zero matches show an empty message; Enter keeps the results; clearing restores every pair | `__tests__/app/v2/PeopleView.test.tsx` "(F010b #500)" | Jest pass locally |
| #500 | AC3: regression tests and Frank's retest | Same test | Client retest open |
| #501 | AC1: Edit my details shows First and Last name, with help text that no longer says an admin manages the name | `__tests__/app/v2/myMembership.test.tsx` "(#501)" | Jest pass locally |
| #501 | AC2: the names save to the caller's own linked person; other names stay with admins | `__tests__/lib/personProfileActions.test.ts` "(#501)", `__tests__/app/v2/myMembership.test.tsx` "(#501)" | Jest pass locally |
| #501 | AC3: a request cannot change another person's record; a refused or failed save shows an error and keeps the data | `__tests__/lib/personProfileActions.test.ts` "(#501)" (planted id, set name cleared, unapproved caller), `__tests__/app/v2/myMembership.test.tsx` "(#501) shows a refused name change" | Jest pass locally |
| #502 | AC1: the Admin "Add person" route requests dispatch | `__tests__/lib/admin-actions.test.ts` "(F010c #502)" | Jest pass locally. Cause: `addUser` called only `auth.admin.createUser`, which sends no email |
| #502 | AC2: the email arrives in an external test inbox and the link verifies the account | None | Open: live check, and the Supabase SMTP settings |
| #502 | AC3: both account pages distinguish a confirmed refusal or unconfirmed dispatch from account creation | `__tests__/lib/admin-actions.test.ts`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/pages/AdminAccountManagement.test.tsx` | Jest with mocked mail dispatch passes. Client retest is open. |
| #503 | AC1: the merge preview lists an inspection number, or "Report #id (no inspection number)", for each report, and the list agrees with the count | `__tests__/app/v2/PeopleView.test.tsx` "(F010g #503)", `__tests__/lib/personFrankAnswers.test.ts` (FA-1 block) | Jest pass locally. Frank to confirm the fallback label |
| #503 | AC2: zero reports give no rows; a caller who is not a Super-User gets no preview | `__tests__/app/v2/PeopleView.test.tsx` "(F010g #503) shows no report rows", `__tests__/lib/personFrankAnswers.test.ts` | Jest pass locally |
| #504 | AC1: explain which counted reports appear in Reports → All | Comment on #504 | Done: credited reports had no search path |
| #504 | AC2: a permitted credited report that matches the name is found | `__tests__/lib/reportList.test.ts` "#504" block | Jest pass locally |
| #504 | AC3: a report excluded by status, filter or initials is not found | `__tests__/lib/reportList.test.ts` "#504" block | Jest pass locally |
| T01 | An Admin approves a waiting login from People; login and membership approval stay separate | `__tests__/app/v2/PeopleView.test.tsx` "T01" block, `__tests__/app/v2/personEntryPoints.test.tsx` "(T01)" | Jest pass locally |
| T01 | A refused approval or a load failure shows an error; a steward sees no waiting logins | `__tests__/app/v2/PeopleView.test.tsx` "T01" block and the AT7 steward test | Jest pass locally |
| #528 | AC1: the rule for editing another member's profile is recorded: an approved admin, and so a Super-User, edits every Annex field; a member edits only their own details | [Person Management, Edit another member's profile](person-management.md#edit-another-members-profile-f010d-528) | Done. Frank to confirm |
| #528 | AC2: Open person profile on Accounts opens the editable person sheet, and an admin saves a profile change | `__tests__/app/v2/AccountsView.test.tsx` "(F010 #475, F010d #528)", `__tests__/app/v2/PeopleView.test.tsx` "(F010d #528)" | Jest pass locally |
| #528 | AC2: a steward gets no person sheet; the server refuses a save by a caller who is not an admin, and a refused save shows the error | `__tests__/app/v2/PeopleView.test.tsx` "(F010d #528 failure)", `__tests__/lib/personProfileActions.test.ts` "refuses a steward, a bad id and a failed save" | Jest pass locally |
| #528 | AC3: the supported workflow is documented | [Person Management](person-management.md#edit-another-members-profile-f010d-528), [Admin guide](user-guide/admin.md#open-the-person-profile-of-an-account) | Done |

## People link and empty PDF selection (#629)

| Acceptance test | Success and failure cases | Test paths | Status |
|---|---|---|---|
| #629 AT1 | Closing a linked person sheet replaces the URL, removing only `person`. Closing a sheet opened from the People list leaves the URL alone and restores focus to the row. | `webapp/__tests__/app/v2/PeopleView.test.tsx` | Jest pass |
| #629 AT2 | The site PDF picker explains why a disabled-only range has no active selection. Selecting an inactive report enables export. An unpublished report, manual deselection and a range with no reports retain distinct messages. | `webapp/__tests__/components/PdfExportModal.test.tsx` | Jest pass |

React tests use a mocked router and synthetic reports. Browser verification is pending.

## Dashboard counts and export — #524 and #531 (November 20, 2026)

The paths in this table are relative to `webapp/`.

| Issue | Acceptance check | Tests and evidence | Status |
|---|---|---|---|
| #524 | AT1: the Dashboard total shows how many reports are on inactive sites or have no current site, and what Reports > All shows | `__tests__/components/queries.sir-summary.test.ts`, `__tests__/pages/AdminDashboard.test.tsx` (`(#524 AT1 …)` tests) | Jest pass locally |
| #524 | AT1: the Dashboard number "Reports > All shows N" equals the Reports > All total, and the inactive-site link adds exactly the inactive-site count | `__tests__/lib/reportCountsAgree.test.tsx`: one fixture (active, disabled and archived reports on active, inactive, archived, unflagged and no site) read by `getSirSummary`, the rendered Dashboard card and `listReportsPage` through a fake PostgREST that evaluates the filters they send | Jest pass locally; not run against a real database |
| #524 | AT1: an Admin can add reports on inactive sites to Reports > All, marked with an **Inactive site** chip; **Clear filters** clears it; a steward cannot, and `readReportPage` also resets the flag for a non-admin | `__tests__/app/v2/reportsInactiveSites.test.tsx`, `__tests__/lib/reportList.test.ts`, `__tests__/lib/reportCountsAgree.test.tsx` | Jest pass locally |
| #524 | AT2: the difference between the import, the Dashboard and Reports > All is written down | [Admin guide: Dashboard](user-guide/admin.md#admin-dashboard) | Done; the import total is not verified |
| #524 | AT3: Frank confirms the intended filters and the counts for active, inactive and archived reports | Questions in the admin guide | Open: needs Frank and a read-only count |
| #531 | AT1: an authorized Admin starts the same export from System settings in Manage | `__tests__/app/v2/exportInSystemSettings.test.tsx` (the same `ExportAllFilesButton` posts to `/api/export`) | Jest pass locally |
| #531 | AT2: the classic Dashboard no longer shows Export all files | `__tests__/app/v2/exportInSystemSettings.test.tsx` | Jest pass locally |
| #531 | AT3: the export keeps its data scope and access checks; a steward or a user whose role is still loading sees no export, and the server refuses non-admins | `__tests__/app/v2/exportInSystemSettings.test.tsx`, `__tests__/app/api/export.test.ts` (401, 403, 409, creator-only status), `__tests__/lib/processExportJob.test.ts` (unchanged scope) | Jest pass locally |

## Manage inbox (#601)

| Issue | Acceptance check | Tests and evidence | Status |
|---|---|---|---|
| #601 | AT1: Manage shows the pending login count without reading reports or sites. The existing full inbox remains available to approved admins. | `__tests__/app/v2/ManageView.test.tsx`, `__tests__/app/api/v1/adminInbox.test.ts` | Jest pass locally |
| #601 | AT1 failure: a steward makes no inbox request from Manage. Both inbox modes refuse a direct steward request before reading data. | Same tests | Jest pass locally |

## List paging (#678)

| Acceptance check | Jest evidence |
| --- | --- |
| Follow cursors across 1,001 photos in each affected route, keeping date/ID order and the original report and owner filters. Read at most 51 source rows and sign at most 8 photos concurrently per request. Reject invalid cursors and continue from an empty signed page. | `__tests__/app/api/homepage-images.test.ts`, `__tests__/app/api/user-gallery-sir-upload.test.ts` |
| Load another page from the classic user or admin gallery. Keep loaded results and the active search across a service failure and retry. A 401 or 403 removes loaded photos and closes their preview. | `__tests__/pages/UserGallery.test.tsx`, `__tests__/pages/AdminGallery.test.tsx` |
| The classic admin dashboard counts gallery photos without requesting signed URLs. The endpoints keep the admin check and their report filters. | `__tests__/pages/AdminDashboard.test.tsx`, `__tests__/app/api/gallery.test.ts`, `__tests__/app/api/homepage-images.test.ts` |
| Return more than 1,000 organization conditions, sites and admin work orders with their original filters. Read all linked conditions and bound the assignment and visit lookups. | `__tests__/app/api/v1/orgConditions.test.ts`, `__tests__/app/api/v1/orgSites.test.ts`, `__tests__/app/api/v1/workOrders.test.ts` |
| Return more than 1,000 volunteer work orders, including an assigned order on a later page. Bound the assignment, time-entry and task lookups. | `__tests__/app/api/v1/workClock.test.ts` |
| Stop `fetchAll` at a short or empty page and report a failed later query to the caller. The wider list reads use the configured PostgREST limit of 1,000. | `__tests__/lib/fetchAll.test.ts` |

The gallery UI checks use mock responses. Cypress was not run because its setup writes to the shared database.

## How to read this page

- There is one table for each feature area. Story rows map existing ATs. Standalone bug rows use issue numbers and do not add ATs to closed stories.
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
- **Status** refers to the recorded checks for each row. The [current execution record](test-plan.md#november-17-execution-record)
  distinguishes local, CI and deployed results by revision. The earlier Sprint 3 local run had
  1,895 tests passed, 36 skipped and zero failures. Its CI evidence has a separate date in the
  [Sprint 3 release check](sprint-3-release.md#acceptance-evidence).
- **Cypress.** At `9da2055`, local workflow mode runs seven shared specs and 15 local-only specs
  on a disposable stack. The deployed mode uses the shared list, which still includes some
  writes. See the [deployed acceptance plan](test-plan.md#deployed-acceptance-plan) before selecting
  a target. The October 12 local run at `23aada5` passed all 29 cases in its seven specs.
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
| US 1.0.1 | AT1 | A profile shows name, skills, focus area, contact info and inspection count | `__tests__/app/api/profile.test.ts:566`, `__tests__/components/ProfilePage.test.tsx:197,249,267,398`, `__tests__/lib/socials.test.ts` | API, Component, Unit | S+F | Yes | Pass | - |
| US 1.0.1 | AT2 | Open my own profile from the main menu | `__tests__/components/HeaderDropdown.test.tsx:94` | Component | S | Yes | Pass | - |
| US 1.0.1 | AT3 | Open a profile from an inspection on a site page | `__tests__/components/SubmittedBy.test.tsx:11`, `__tests__/lib/steward-actions.test.ts:192` | Component, Unit | S+F | Yes | Pass | - |
| US 1.0.1 | AT4 | Go back to the previous page from a profile | `__tests__/components/ProfilePage.test.tsx:93` | Component | S | Yes | Pass | - |
| US 1.0.1 | AT5 | A reload shows the latest stored values | `__tests__/components/ProfilePage.test.tsx:464` | Component | S | Yes | Pass | - |
| US 1.0.2 | AT1 | A user edits only their own information | `__tests__/app/api/profile.test.ts:618,685`, `__tests__/components/ProfilePage.test.tsx:377`, `__tests__/db/rls.test.ts:56` | API, Component, DB | S+F | Yes | Pass | - |
| US 1.0.2 | AT2 | A request to edit another user's information fails | `__tests__/app/api/profile.test.ts:599`, `cypress/e2e/profile.cy.ts:107`, `__tests__/db/rls.test.ts:65` | API, E2E, DB | F | Yes | Pass | - |
| US 1.0.2 | AT3 | A blank name or email blocks Save and highlights the field | `__tests__/components/ProfilePage.test.tsx:352,364`, `__tests__/app/api/profile.test.ts:653,693`, `__tests__/lib/socials.test.ts:21` | Component, API, Unit | F | Yes | Pass | - |
| US 1.0.2 | AT4 | After Save, the page shows the new values | `__tests__/components/ProfilePage.test.tsx:398,415,464`, `__tests__/app/api/profile.test.ts:637,702` | Component, API | S+F | Yes | Pass | - |
| US 1.0.2 | AT5 | Saved values stay after sign-out and sign-in | `cypress/e2e/profile.cy.ts:74` | E2E | S | Yes | Pass | - |
| US 1.0.2 | AT6 | Added skills and focus areas show on the profile after Save | `__tests__/components/ProfilePage.test.tsx:464`, `__tests__/app/api/profile.test.ts:711` | Component, API | S+F | Yes | Pass | - |
| US 1.0.3 | AT1 | The profile lists previous inspections with site and date | `__tests__/components/ProfilePage.test.tsx:141,161`, `__tests__/app/v2/profileHistory.test.tsx` (1.0.3 AT1) | Component, Page | S+F | Yes | Pass | [#298](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/298), issue [#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332) |
| US 1.0.3 | AT2 | A past inspection opens with its submitted information | `__tests__/components/ProfilePage.test.tsx:132` | Component | S | Yes | Pass | [#298](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/298) |
| US 1.0.3 | AT3 | Hidden answers are not shown to other stewards | `__tests__/components/queries.exportPaging.test.ts:183,209`, `__tests__/app/api/site-images.test.ts:157,193`, `__tests__/pages/SiteDetails.test.tsx:612` | Unit, API, Page | S+F | Yes | Pass | [#298](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/298) |
| US 1.0.4 | AT1 | The aggregates match the user's data (SIR count, activities) | `__tests__/app/api/profile.test.ts` (contribution statistics), `__tests__/components/ProfilePage.test.tsx` | API, Component | S+F | Yes | Pass | [#315](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/315) |
| US 1.0.4 | AT2 | A new report adds 1 to the SIR count | `__tests__/components/ProfilePage.test.tsx:173` | Component | S | Yes | Pass | [#315](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/315) |
| US 1.0.5 | AT1 | A completed active report adds its site's points, even without visible answers. Incomplete reports stay inactive. A successful submit refreshes profile points. | `__tests__/lib/activityPoints.test.ts`, `__tests__/app/api/profile.test.ts`, `__tests__/components/queries.report-writes.test.ts`, `__tests__/pages/SiteInspectionReport.test.tsx`, `__tests__/app/v2/useApi.test.tsx` | Unit, API, Component | S+F | Yes | Pass (local Jest) | - |
| US 1.0.5 | AT2 | Each direct site photo adds 2 points. A deleted photo or a photo with no site earns no points. | `__tests__/lib/activityPoints.test.ts`, `__tests__/app/api/profile.test.ts`, `__tests__/app/v2/profileHistory.test.tsx` | Unit, API, Component | S+F | Yes | Pass (local Jest) | - |
| US 1.0.5 | AT3 | The owner sees the current total and recent contributions with Alberta dates. Other viewers get no point data. A failed profile read shows no point total. | `__tests__/app/api/profile.test.ts`, `__tests__/app/v2/profileHistory.test.tsx`, `__tests__/lib/activityPoints.test.ts` | Unit, API, Component | S+F | Yes | Pass (local Jest) | - |
| US 1.0.6 | AT1 | Skills and focus areas use dropdowns with an "Other" option | `__tests__/components/TagPicker.test.tsx:13,30` | Component | S+F | Yes | Pass | [#308](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/308) |
| US 1.0.6 | AT2 | Typing a skill or focus area suggests similar existing values | `__tests__/components/TagPicker.test.tsx:41`, `__tests__/lib/profileTags.test.ts` | Component, Unit | S+F | Yes | Pass | [#308](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/308) |
| US 1.0.6 | AT3 | An edited skill or focus area shows on the profile after Save | `__tests__/components/ProfilePage.test.tsx:433`, `__tests__/components/TagPicker.test.tsx:94` | Component | S | Yes | Pass | [#308](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/308) |
| US 1.0.7 | AT1 | The member number stays the same when the email or name changes | `__tests__/lib/apiV1Reports.test.ts:241`, `__tests__/app/v2/PeopleView.test.tsx:114,127`, `__tests__/app/v2/personEntryPoints.test.tsx:18`, `__tests__/db/person-identity.test.ts:148,158`, `__tests__/lib/personActions.test.ts:135,155` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT2 | A merge puts both logins, reports, steward sites and points on one person; the other record stays as merged | `__tests__/lib/apiV1Reports.test.ts:332,339`, `__tests__/lib/steward-actions.test.ts:130`, `__tests__/app/v2/PeopleView.test.tsx:140,165`, `__tests__/db/person-identity.test.ts:164,202`, `__tests__/lib/personActions.test.ts:162,242,323,344,355,509,520` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT3 | Same-name people are never merged on their own; they are listed as possible duplicates and can stay apart | `__tests__/app/v2/PeopleView.test.tsx:178,247`, `__tests__/app/v2/personEntryPoints.test.tsx:52,61`, `__tests__/lib/personActions.test.ts:181,197` | Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT4 | Undo of a merge moves the logins, steward sites, profile fields and points back | `__tests__/app/v2/PeopleView.test.tsx:254,269`, `__tests__/db/person-identity.test.ts:164,217`, `__tests__/lib/personActions.test.ts:290,304,462,469,475,509`, `__tests__/lib/personProfileActions.test.ts:596,604` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT5 | Detaching a login makes a new person with its own member number and that login's reports | `__tests__/app/v2/PeopleView.test.tsx:281,296`, `__tests__/db/person-identity.test.ts:235,256`, `__tests__/lib/personActions.test.ts:375,392,402` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT6 | Old reports with a typed Q11 email and no account are given to a person; logged and undoable | `__tests__/app/v2/PeopleView.test.tsx:314,334`, `__tests__/db/person-identity.test.ts:262,287`, `__tests__/lib/personActions.test.ts:416,422,429,445,454` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT7 | Every change is logged with who, when and why; only an approved Admin can make it (a merge needs a Super-User, AT37) | `__tests__/app/v2/PeopleView.test.tsx:351,361`, `__tests__/app/v2/personEntryPoints.test.tsx:38,66`, `__tests__/db/person-identity.test.ts:293`, `__tests__/lib/personActions.test.ts:125,234,258,336,408` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT8 | Any linked login sees and edits the same profile | `__tests__/app/api/profile.test.ts:177,192,753,765`, `__tests__/lib/apiV1Reports.test.ts:222,285,317`, `__tests__/app/v2/profileMemberNo.test.tsx:21,26`, `__tests__/db/person-identity.test.ts:305,324` | DB, Unit, API, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT9 | A Person is an individual, a household or an organization, shown on the People page and the roster | `__tests__/db/person-profile.test.ts:178`, `__tests__/lib/personProfileActions.test.ts:209,215,230`, `__tests__/app/v2/PeopleProfile.test.tsx:92,109` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT10 | Creating a Person lists likely duplicates (same name or email) before Create | `__tests__/db/person-profile.test.ts:275,290,295,308`, `__tests__/lib/personProfileActions.test.ts:274,287,292,308`, `__tests__/app/v2/PeopleProfile.test.tsx:133,148,163,173` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT11 | A Person with no login gets old reports by typed Q11 email or Q12 name; logged and undoable | `__tests__/db/person-profile.test.ts:408,436,449,478`, `__tests__/lib/personProfileActions.test.ts:674,681,690,697`, `__tests__/app/api/profile.test.ts:208`, `__tests__/lib/apiV1Reports.test.ts:232,295,304`, `__tests__/app/v2/PeopleProfile.test.tsx:359,378` | DB, Unit, API, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT12 | Branching makes a new Person with its own member number, "Branched from" and the picked logins; undoable | `__tests__/db/person-profile.test.ts:318,357,369,385`, `__tests__/lib/personProfileActions.test.ts:239,249,265`, `__tests__/app/v2/PeopleProfile.test.tsx:194,210,220` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT13 | An Admin edits every Annex attribute; invalid values are refused and nothing changes | `__tests__/db/person-profile.test.ts:178,198,212,218,248,688`, `__tests__/lib/personProfileActions.test.ts:315,334,364,390,400,425,434,544,555,569,577`, `__tests__/app/v2/PeopleProfile.test.tsx:239,264,277,290,306,316,333,486`, `__tests__/db/person-review-fixes.test.ts:169,228` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT14 | A member edits their own details but not their type or membership (no sharing switch since November 9, AT42) | `__tests__/db/person-profile.test.ts:255`, `__tests__/lib/personProfileActions.test.ts:828,837,847,859,873`, `__tests__/app/v2/myMembership.test.tsx:461,159,532,542`, `__tests__/db/person-review-fixes.test.ts:169` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT15 | Membership type and expiry give the state Current, Due soon, Overdue, Lapsed, Waived, Lifetime, Pending or No membership | `__tests__/lib/personProfileActions.test.ts:458,482,492`, `__tests__/app/v2/PeopleProfile.test.tsx:402,418`, `__tests__/app/v2/myMembership.test.tsx:44,55` | Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT16 | One terms acceptance per year, by the member or recorded by an Admin | `__tests__/db/person-profile.test.ts:239`, `__tests__/lib/personProfileActions.test.ts:516,530,883`, `__tests__/app/v2/PeopleProfile.test.tsx:457`, `__tests__/app/v2/myMembership.test.tsx:393,407,114,128`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:813` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT17 | The person sheet shows login approval and the SIR role (Member, Administrator or Super-User) derived from the logins | `__tests__/lib/personProfileActions.test.ts:615,625`, `__tests__/app/v2/PeopleProfile.test.tsx:342,351`, `__tests__/lib/personFrankAnswers.test.ts:300`, `__tests__/app/v2/personFrankAnswers.test.tsx:216` | Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT18 | Membership types GoA staff and Invited guest; access still goes through the access request | `__tests__/lib/personProfileActions.test.ts:632,640` and (US 1.0.7 AT18), `__tests__/db/decide-access-requests.test.ts` (US 1.0.7 AT18) | Unit | S+F | Yes | Pass: GoA staff and Invited guest get no app access until the access request is approved; a rejected or missing request keeps access off (Jest and local database, November 17, 2026) | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT19 | Reports (with credits), steward sites, points, membership and terms show together on the person sheet | `__tests__/lib/personProfileActions.test.ts:674`, `__tests__/app/v2/PeopleProfile.test.tsx:431,445`, `__tests__/app/v2/myMembership.test.tsx:373,383`, `__tests__/lib/apiV1Reports.test.ts:295,304`, `__tests__/app/api/profile.test.ts:208`, `__tests__/lib/personActions.test.ts:509` | Unit, API, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT20 | Approved members read the roster; unapproved callers get no rows (contact for every member since November 9, AT42) | `__tests__/db/person-profile.test.ts:629,665,678`, `__tests__/lib/personProfileActions.test.ts:900,923,933`, `__tests__/app/v2/MembersRoster.test.tsx:32,84,97,104`, `__tests__/db/person-review-fixes.test.ts:114,130,147,158,285` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT21 | Admins export the roster as a CSV that is safe for a spreadsheet; others are refused | `__tests__/lib/personProfileActions.test.ts:720,742`, `__tests__/app/v2/PeopleProfile.test.tsx:499,510` | Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT22 | A merge moves emails, phones, terms and credits and fills blank fields; undo reverses exactly that | `__tests__/db/person-profile.test.ts:489,508,585,605,615`, `__tests__/lib/personProfileActions.test.ts:596,604` | DB, Unit | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT23 | Admins create, edit, reorder and renew levels; a level in use cannot be deleted; others are refused | `__tests__/lib/membershipActions.test.ts:180,200,212,229,239,261,277`, `__tests__/db/membership-admin.test.ts:162,175,187,204,210,216,231,340,355,753`, `__tests__/app/v2/MembershipSettings.test.tsx:68,82,90,102,125,144,156,167,188`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:363,635,654,662,662,681`, `__tests__/app/v2/personEntryPoints.test.tsx:25,32`, `__tests__/lib/personProfileActions.test.ts:468,475` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT24 | Custom fields of ten types with visibility and applies-to show under More details; invalid values are refused | `__tests__/lib/membershipActions.test.ts:328,338,350,364,381,396,409,426`, `__tests__/db/membership-admin.test.ts:247,257,280,286`, `__tests__/app/v2/MembershipSettings.test.tsx:204,218,242,266,283,296,307`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:561,606,615` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT25 | Groups with members and roles; hidden groups stay hidden from members; archived groups take no one new | `__tests__/lib/membershipActions.test.ts:477,486,504,515,536`, `__tests__/db/membership-admin.test.ts:403,416,426,436`, `__tests__/app/v2/MembershipSettings.test.tsx:324,333,350,361,381`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:551,556` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT26 | Admin notes are added, edited, pinned and deleted; members cannot read or write them | `__tests__/lib/membershipActions.test.ts:560,570`, `__tests__/db/membership-admin.test.ts:459,470,479`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:694,718,724,744` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT27 | The dashboard tiles filter the list; Renewal follow-up lists due and lapsed people with Copy emails | `__tests__/lib/membershipActions.test.ts:605,616,645,664`, `__tests__/db/membership-admin.test.ts:687,734`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:113,135,150,157,166,176,193,800,839`, `__tests__/db/person-review-fixes.test.ts:264` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT28 | Saved views store and restore the People filters in this browser | `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:202,224,233,252` | UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT29 | Bulk set level, renew, add to or remove from a group and record terms; people not changed are listed | `__tests__/lib/membershipActions.test.ts:675,690,710,722,753,753,772,789`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:272,286,300,318,330,813,825` | Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT30 | CSV import: mapping, preview with errors and duplicates, a decision per row, and the result | `__tests__/lib/membershipActions.test.ts:872,868,872,881,893,926,956,963,970,980,989,1025,1025,1040,1066`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:391,433,446,460,466,484,511,522` | Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT31 | CSV export of all or selected people, with custom fields and groups, safe for a spreadsheet | `__tests__/lib/membershipActions.test.ts:812,831,845,970`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:344,351,522` | Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT32 | A member sees their level colour, groups and member since, and edits only member-editable fields | `__tests__/lib/membershipActions.test.ts:450`, `__tests__/db/membership-admin.test.ts:302,323`, `__tests__/app/v2/myMembership.test.tsx:556,601,617,640,660` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT33 | The roster shows the level, visible groups and roster fields, and filters by group | `__tests__/lib/membershipActions.test.ts:1084`, `__tests__/db/membership-admin.test.ts:491,533,542`, `__tests__/app/v2/MembersRoster.test.tsx:129,144,168`, `__tests__/lib/personProfileActions.test.ts:923`, `__tests__/db/person-review-fixes.test.ts:285` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT34 | GPX tracks, conditions, priority scores and History name the Person as "Name · SAPAA-000123" | `__tests__/lib/personLabels.test.ts:33,44,53,64,72,78,84`, `__tests__/app/api/v1/tracks.test.ts:196,205`, `__tests__/app/api/conditions.test.ts:101`, `__tests__/lib/site-priority-actions.test.ts:68,184,193,201`, `__tests__/lib/personActions.test.ts:281`, `__tests__/app/v2/GpxTracks.test.tsx:28`, `__tests__/app/v2/SiteConditions.test.tsx:132`, `__tests__/components/SitePriority.test.tsx:192,199`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:746` | Unit, API, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT35 | A merge moves field values, group memberships and notes; undo moves exactly those back | `__tests__/db/membership-admin.test.ts:380,557,597,634,645,660` | DB | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT36 | A Super-User picks each differing detail in a merge; blanks are still filled; undo restores exactly | `__tests__/lib/personFrankAnswers.test.ts:169,186,191,205`, `__tests__/db/frank-answers.test.ts:158,200,225,243,263,272`, `__tests__/app/v2/personFrankAnswers.test.tsx:126,149,165,185`, `__tests__/lib/personProfileActions.test.ts:596,604` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT37 | Only a Super-User merges, undoes a merge and makes or removes a Super-User; any approved Admin makes the first one | `__tests__/lib/personFrankAnswers.test.ts:260,268,275,280,288,300`, `__tests__/db/frank-answers.test.ts:287,303,321,372`, `__tests__/app/v2/personFrankAnswers.test.tsx:216,235,249,261,270` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT38 | Membership expires takes any date or Waived with an optional reason; each change is in History and cannot be undone | `__tests__/lib/personFrankAnswers.test.ts:331,341,348,357`, `__tests__/lib/membershipFrankAnswers.test.ts:185,196`, `__tests__/db/frank-answers.test.ts:386,404`, `__tests__/app/v2/personFrankAnswers.test.tsx:300,317,325`, `__tests__/lib/membershipActions.test.ts:698`, `__tests__/db/person-review-fixes.test.ts:194`, `__tests__/lib/personReviewFixes.test.ts:43,51`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:782` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT39 | A calendar-year level renews to Dec 31 (next year from July 1, Edmonton time); a lifetime level has no Renew | `__tests__/lib/membershipFrankAnswers.test.ts:105,112,120,128,137,145,152,160,175`, `__tests__/db/frank-answers.test.ts:418,438`, `__tests__/app/v2/personFrankAnswers.test.tsx:336,353,363,372,393`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:782` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT40 | A level that needs approval shows Pending until an Admin approves; approving needs this year's terms | `__tests__/lib/personFrankAnswers.test.ts:376,383,354,402,424`, `__tests__/lib/membershipFrankAnswers.test.ts:205,224`, `__tests__/db/frank-answers.test.ts:452,483,495,510`, `__tests__/app/v2/personFrankAnswers.test.tsx:403,413,428,439,449`, `__tests__/app/v2/myMembership.test.tsx:710`, `__tests__/db/person-review-fixes.test.ts:194,239`, `__tests__/db/approve-membership.test.ts:98,113,126,134,149` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT41 | A choice field that allows Other saves "Other: text" (1 to 80 characters); Frank's four fields are seeded | `__tests__/lib/membershipFrankAnswers.test.ts:249,255,272,279,290`, `__tests__/db/frank-answers.test.ts:523,548`, `__tests__/app/v2/personFrankAnswers.test.tsx:474,487,498,507,524,537`, `__tests__/app/v2/myMembership.test.tsx:722,736`, `__tests__/app/v2/MembersRoster.test.tsx:67` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT42 | The roster shows every member's email and phone, never the address or emergency contact; no sharing switch | `__tests__/lib/personFrankAnswers.test.ts:434,444`, `__tests__/db/frank-answers.test.ts:570,594`, `__tests__/app/v2/personFrankAnswers.test.tsx:556,565`, `__tests__/app/v2/MembersRoster.test.tsx:46,57`, `__tests__/db/person-review-fixes.test.ts:114,130,147,158,285`, `__tests__/lib/personProfileActions.test.ts:923` | DB, Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT43 | Profile incomplete: chip, filter, dashboard tile, sheet banner and "Your profile is missing"; a member cannot clear a required detail | `__tests__/lib/personFrankAnswers.test.ts:117,121,128,135,140,467,434,477,485`, `__tests__/app/v2/personFrankAnswers.test.tsx:579,594,602`, `__tests__/app/v2/myMembership.test.tsx:668,677,684`, `__tests__/lib/personReviewFixes.test.ts:16,21,26` | Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT44 | Groups are hidden everywhere in the UI while switched off for 2026, and come back when switched on | `__tests__/lib/personFrankAnswers.test.ts:157`, `__tests__/app/v2/personFrankAnswers.test.tsx:619,633,639,645`, `__tests__/app/v2/myMembership.test.tsx:699`, `__tests__/app/v2/MembersRoster.test.tsx:73` | Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |
| US 1.0.7 | AT45 | Mailing-list import: year columns, AREA/ORG and Comments are detected, and each row shows its effects | `__tests__/lib/membershipFrankAnswers.test.ts:311,319,324,336,344,356,361,373,386,394`, `__tests__/app/v2/personFrankAnswers.test.tsx:673,703`, `__tests__/lib/membershipActions.test.ts:956,963,970`, `__tests__/app/v2/PeopleMembershipAdmin.test.tsx:511,522,530` | Unit, UI | S+F | Yes | Pass | [#443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) |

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
  that the save sends both, and checks that both show after the reload. `profile.test.ts:711`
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
- 1.0.7 (November 8, 2026, on `feat/person-management`): the tests of AT1 to AT8 carry a
  "1.0.7 ATn" label. The later tests carry the label of their requirement, not the AT number:
  "1.0.7 F016..." (AT9 to AT22), "1.0.7 MA-..." (AT23 to AT35), "1.0.7 FA-..." (AT36 to AT45) and
  "1.0.7 R-..." (review fixes, any AT). In some files the label is only on the `describe` block.
  `__tests__/db/person-identity.test.ts` runs the real migration functions on a local Supabase
  (`npm run test:db`); CI does not run it. AT7 checks both the server action (a steward or an
  unapproved admin is refused before the database is called) and the function grants (the
  `authenticated` role cannot execute the functions). The design is in
  [Person Management](person-management.md).
- 1.0.7 AT9 to AT22 (Project 2b, added November 8, 2026): the requirements are in
  [F016 - Student Proj 2b](assets/F016%20-%20Student%20Proj%202b.pdf). The test names carry the
  requirement label, "(1.0.7 F016a)" to "(1.0.7 F016g)" and "(1.0.7 F016-annex)", as listed in
  [Project 2b requirements (F016)](person-management.md#project-2b-requirements-f016).
  `person-profile.test.ts` runs on a local Supabase, like
  `person-identity.test.ts`.
- 1.0.7 AT23 to AT35 (membership administration, added November 8, 2026): the test names carry
  "(1.0.7 MA-levels)", "(1.0.7 MA-fields)", "(1.0.7 MA-groups)", "(1.0.7 MA-notes)",
  "(1.0.7 MA-dashboard)", "(1.0.7 MA-views)", "(1.0.7 MA-bulk)", "(1.0.7 MA-import)",
  "(1.0.7 MA-export)", "(1.0.7 MA-me)", "(1.0.7 MA-roster)", "(1.0.7 MA-connect)" and
  "(1.0.7 MA-merge)". The Settings link tests carry "(1.0.7 MA-entry)" (AT23) and the History actor
  test carries "(1.0.7 MA-history)" (AT34). In `membershipActions.test.ts` the label is on the `describe` block, so the
  line numbers point at the `it` lines inside it. The lines in `membership-admin.test.ts` at
  `:187,257,416,470` are `it.each` tables of refused values. The 14 Jest files with these tests
  passed locally on November 8, 2026 (264 tests in all). `__tests__/db/membership-admin.test.ts` runs the migration
  `20261108000200_membership_admin.sql` on a local Supabase (`npm run test:db`); CI does not run it.
- 1.0.7 AT36 to AT45 (Frank's answers, added November 9, 2026): the test names carry
  "(1.0.7 FA-1)" to "(1.0.7 FA-10)", one label for each answer in
  [Frank's answers](person-management.md#franks-answers-november-9-2026). In
  `personFrankAnswers.test.ts` and `membershipFrankAnswers.test.ts` (under `__tests__/lib/`) the
  label is on the `describe` block, so the line numbers point at the `it` lines inside it.
  `__tests__/db/frank-answers.test.ts` runs the migration `20261109000000_person_frank_answers.sql`
  on a local Supabase (`npm run test:db`); CI does not run it. The five Jest files with FA tests in
  `__tests__/lib/` and `__tests__/app/v2/` passed locally on November 9, 2026 (147 tests).
- 1.0.7 line numbers (November 9, 2026): the rows of AT1 to AT35 were checked against the test
  files after Frank's answers moved the lines. Each cited line is now the `it(` or `it.each(` line
  of a test with the row's label. AT7, AT14, AT15, AT17 and AT20 have a new short text, because
  Frank's answers changed what they check (see the notes "Changed November 9" in
  [US 1.0.7](user-stories.md#us-107-keep-one-person-record-per-volunteer-story-points-8)).
- 1.0.7 review fixes (November 10, 2026, PR #443): the line numbers of AT1 to AT45 were checked
  again. Each cited line is the `it(` or `it.each(` line of the test, found by its title. The tests
  added for the review carry "(1.0.7 R-F1)" to "(1.0.7 R-F16)" for the findings F1 to F16,
  "(1.0.7 R-renew)", "(1.0.7 R-edmonton)", "(1.0.7 R-emptyin)", "(1.0.7 R-bulk-expiry)" and
  "(1.0.7 R-AT19)". They are listed in the rows of the ATs they cover. `__tests__/db/person-review-fixes.test.ts`
  runs the migration `20261110000000_person_review_fixes.sql` on a local Supabase
  (`npm run test:db`); CI does not run it. AT18 is partial: the tests cover the two membership
  types, but the access-request half belongs to the access-request stories (US 5.0.5 to 5.0.7) and
  is not built here. The changes are in
  [Review fixes](person-management.md#review-fixes-november-10-2026).

## 2 - Place Management

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 2.0.2 | AT1 | An Admin selects the boundary of a new site | `__tests__/components/AddSiteModal.test.tsx:109`, `__tests__/components/ProtectedAreaField.test.tsx:24,38`, `__tests__/components/queries.createSite.test.ts:92,107,121,121`, `cypress/e2e/add_site.cy.ts:54` | Component, Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.2 | AT2 | A possible-duplicate warning shows before save | `__tests__/components/AddSiteModal.test.tsx:70,82`, `__tests__/components/queries.createSite.test.ts:171,171,179,191,199`, `cypress/e2e/add_site.cy.ts:75`, `cypress/e2e/add_site_deployed.cy.ts:111`, `__tests__/components/queries.edit.test.ts:181` | Component, Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.2 | AT3 | An empty required field blocks creation and is highlighted | `__tests__/components/AddSiteModal.test.tsx:60,97`, `__tests__/components/queries.createSite.test.ts:92`, `cypress/e2e/add_site.cy.ts:89`, `cypress/e2e/add_site_deployed.cy.ts:104` | Component, Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.2 | AT4 | A Steward's create request is refused and no site is made | `__tests__/components/queries.createSite.test.ts:32,40,47`, `cypress/e2e/add_site.cy.ts:100` | Unit, E2E | F | Yes | Pass | - |
| US 2.0.2 | AT5 | A new site appears in the search results | `__tests__/pages/AdminSites.test.tsx:221,233`, `cypress/e2e/add_site.cy.ts:127`, `cypress/e2e/add_site_deployed.cy.ts:89` | Page, E2E | S+F | Yes | Pass | - |
| US 2.0.2 | AT6 | Boundary suggestions from the Alberta government KML | `__tests__/components/AddSiteModal.test.tsx:126,138`, `__tests__/components/queries.createSite.test.ts:204,211`, `__tests__/lib/availableProtectedAreas.test.ts:9`, `cypress/e2e/add_site.cy.ts:141` | Component, Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.3 | AT1 | Toggle a site between active and inactive | `__tests__/components/queries.disable.test.ts:124,135,152`, `__tests__/pages/AdminSites.disable.test.tsx:43,57,89,110,239`, `cypress/e2e/deactivate_site.cy.ts:92` | Unit, Component, E2E | S+F | Yes | Pass | - |
| US 2.0.3 | AT2 | An inactive site is not in site pickers or search results | `__tests__/components/queries.sitesOnline.test.ts:72`, `__tests__/components/queries.report-writes.test.ts:122,127`, `__tests__/components/queries.boundaries.test.ts:221`, `cypress/e2e/deactivate_site.cy.ts:103` | Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.3 | AT3 | A reactivated site appears again | `__tests__/pages/AdminSites.disable.test.tsx:145,186`, `cypress/e2e/deactivate_site.cy.ts:110,97` | Component, E2E | S+F | Yes | Pass | - |
| US 2.0.3 | AT4 | The inspections of an inactive site can still be viewed | `__tests__/pages/AdminSiteDetails.test.tsx:1156`, `__tests__/components/queries.admin.test.ts:69`, `__tests__/lib/apiV1Reports.test.ts`, `cypress/e2e/deactivate_site.cy.ts` | Page, Unit, E2E | S+F | Yes | Jest pass. Human browser run pending for the expanded spec. | [#57](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/57), [PR #509](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/509) |
| US 2.0.3 | AT5 | A new site is active by default | `__tests__/components/queries.createSite.test.ts:55`, `cypress/e2e/deactivate_site.cy.ts:187` | Unit, E2E | S | Yes | Pass | - |
| US 2.0.4 | AT1 | The Admin confirms before a site is deleted | `__tests__/pages/AdminSites.archive.test.tsx`, `__tests__/pages/AdminSites.archived.test.tsx` | Page | S+F | Yes | Pass | - |
| US 2.0.4 | AT2 | The confirmation names how many records are affected | `__tests__/pages/AdminSites.archive.test.tsx`, `__tests__/pages/AdminSites.archived.test.tsx`, `__tests__/app/v2/adminSitesBar.test.tsx`, `__tests__/components/queries.archive-site.test.ts`, `__tests__/db/migration-safety.test.ts:283,305,314`, `__tests__/db/site-delete-cleanup.test.ts` | Page, Unit, DB | S+F | Yes | Pass | [#418](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/418) |
| US 2.0.4 | AT3 | The agreed cascade applies to inspections, images and visit counts | `__tests__/components/queries.archive-site.test.ts`, `__tests__/pages/Reports.test.tsx:116,137`, `__tests__/pages/SiteDetails.test.tsx:198`, `__tests__/app/api/profile.test.ts:366`, `__tests__/db/migration-safety.test.ts:322,396`, `__tests__/db/site-delete-cleanup.test.ts`, `__tests__/lib/sitePhotoCleanup.test.ts`, `__tests__/components/SitePhotoCleanupButton.test.tsx`, `__tests__/app/api/v1/sitePhotoWrites.test.ts` | Unit, Page, API, DB | S+F | Yes | Pass | [#418](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/418) |
| US 2.0.4 | AT4 | A failed cascade rejects the delete and changes nothing | `__tests__/components/queries.archive-site.test.ts`, `__tests__/pages/AdminSites.archive.test.tsx`, `__tests__/pages/AdminSites.archived.test.tsx`, `__tests__/db/migration-safety.test.ts:322,404`, `__tests__/db/site-delete-cleanup.test.ts`, `__tests__/lib/sitePhotoCleanup.test.ts`, `__tests__/components/SitePhotoCleanupButton.test.tsx`, `__tests__/app/api/v1/sitePhotoWrites.test.ts` | Unit, Page, DB | S+F | Yes | Pass | [#418](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/418) |
| US 2.0.5 | AT1 | An Admin enters edit mode on a site page | `__tests__/pages/SiteDetails.test.tsx:245`, `__tests__/components/SitePageEditor.test.tsx:27`, `__tests__/lib/availableProtectedAreas.test.ts:18` | Page, Component, Unit | S | Yes | Pass | - |
| US 2.0.5 | AT2 | A non-admin cannot enter edit mode | `__tests__/pages/SiteDetails.test.tsx:253`, `__tests__/components/queries.sitePageFields.test.ts:35` | Page, Unit | F | Yes | Pass | - |
| US 2.0.5 | AT3 | Edit mode shows which fields are included or excluded | `__tests__/components/SitePageEditor.test.tsx:44` | Component | S | Yes | Pass | - |
| US 2.0.5 | AT4 | After save, the site page shows new fields and hides excluded ones | `__tests__/pages/SiteDetails.test.tsx:260,277`, `__tests__/components/SitePageEditor.test.tsx:52,68`, `__tests__/components/queries.sitePageFields.test.ts:44,102`, `__tests__/components/SiteLinks.test.tsx:39` | Page, Component, Unit | S+F | Yes | Pass | - |
| US 2.0.6 | AT1 | Filters keep only matching sites on the map | `__tests__/lib/boundaryFilters.test.ts:93,106,117,128,140,162,168,210,216`, `__tests__/components/MapAreaFilters.test.tsx:70`, `__tests__/components/queries.boundaries.test.ts:93,140`, `__tests__/pages/Sites.test.tsx:721`, `cypress/e2e/map_filter.cy.ts:97` | Unit, Component, Page, E2E | S+F | Yes | Pass | - |
| US 2.0.6 | AT2 | Clearing a filter shows all active sites again | `__tests__/pages/Sites.test.tsx:801`, `__tests__/lib/boundaryFilters.test.ts:102,151,182,247`, `cypress/e2e/map_filter.cy.ts:112` | Page, Unit, E2E | S | Yes | Pass | - |
| US 2.0.6 | AT3 | Selecting a search match centres the map on the site | `__tests__/components/SiteMap.test.tsx:1126,1139`, `__tests__/pages/Sites.test.tsx:837`, `__tests__/lib/boundaries.test.ts:292`, `cypress/e2e/map_filter.cy.ts:123,138` | Component, Page, Unit, E2E | S+F | Yes | Pass | - |
| US 2.0.10 | AT1 | A short link to the SAPAA website on the site page | `__tests__/components/SiteLinks.test.tsx:6,10,23`, `__tests__/components/queries.sitePageFields.test.ts:122,133` | Component, Unit | S+F | Yes | Pass | - |
| US 2.0.10 | AT2 | A short link to iNaturalist on the site page | `__tests__/components/SiteLinks.test.tsx:23` | Component | S | Yes | Pass | - |
| US 2.0.10 | AT3 | A link opens in a new window | `__tests__/components/SiteLinks.test.tsx:30` | Component | S | Yes | Pass | - |
| US 2.0.1 | AT1 | Active sites with boundaries are drawn. Active sites without boundaries appear under "No boundary yet" and open from the list. | `__tests__/app/v2/map.test.tsx`, `__tests__/app/v2/mapCanvas.test.tsx`, `__tests__/components/SiteMap.test.tsx:324,1155` | Component | S+F | Yes | Pass | [#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329) |
| US 2.0.1 | AT2 | A GPX track is drawn in a style different from the boundary | `__tests__/lib/gpxTrack.test.ts:78`, `__tests__/components/SiteMap.test.tsx:1708` | Unit, Component | S | Yes | Pass | [#301](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/301) |
| US 2.0.1 | AT3 | The Site page links to its location on the map | `__tests__/pages/SiteDetails.test.tsx:338` | Page | S | Yes | Pass | [#301](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/301) |
| US 2.0.1 | AT4 | Only the newly selected Site is highlighted | `__tests__/components/SiteMap.test.tsx:1630,1639,1654`, `__tests__/pages/Sites.test.tsx:1037` | Component, Page | S | Yes | Pass | [#301](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/301) |
| US 2.0.8 | AT1 | Selecting a Site opens its detail view | `__tests__/components/SiteMap.test.tsx:681,697`; `cypress/e2e/map_site_popup.cy.ts` | Component, E2E | S+F | Yes | Pass | [#297](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/297) |
| US 2.0.8 | AT2 | The detail view shows the same name, county and last inspection date as the Site page | `__tests__/components/queries.boundaries.test.ts:150,171,191,201`, `__tests__/lib/boundaries.test.ts:230,239`, `__tests__/components/SiteMap.test.tsx:705,751,768`; `cypress/e2e/map_site_popup.cy.ts` | Unit, Component, E2E | S+F | Yes | Pass | [#297](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/297) |
| US 2.0.8 | AT3 | Given the detail view is open, When I select "View site & SIRs", Then the Site page opens with its list of past SIRs | `__tests__/components/SiteMap.test.tsx`, `__tests__/pages/SiteDetails.test.tsx`; `cypress/e2e/map_site_popup.cy.ts` | Component, Page, E2E | S+F | Yes | Pass (Jest) | [#331](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/331) |
| US 2.0.9 | AT1 | A valid .gpx file is saved and linked to the Site and the account | `__tests__/lib/gpx-track-actions.test.ts:110,134`, `__tests__/components/GpxTrackUpload.test.tsx:68` | Unit, Component | S | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.9 | AT2 | A file without the .gpx extension shows "only GPX files" | `__tests__/lib/gpx-track-actions.test.ts:166`, `__tests__/components/GpxTrackUpload.test.tsx:129` | Unit, Component | F | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.9 | AT3 | An invalid .gpx file or one with no track points is refused and nothing is saved | `__tests__/lib/gpx-track-actions.test.ts:280,291`, `__tests__/components/GpxTrackUpload.test.tsx:173` | Unit, Component | F | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.9 | AT4 | A stored track reads back with the same track points | `__tests__/components/queries.gpxTracks.test.ts:328`, `__tests__/lib/gpxTrack.test.ts:33`, `__tests__/components/GpxTrackUpload.test.tsx:264` | Unit, Component | S | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.9 | AT5 | A file over the size limit is refused with a message that names the limit | `__tests__/lib/gpx-track-actions.test.ts:302`, `__tests__/components/GpxTrackUpload.test.tsx:142` | Unit, Component | F | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.9 | AT6 | Several files at once: each valid file is saved and each refused file is listed with its reason | `__tests__/lib/gpx-track-actions.test.ts:334`, `__tests__/components/GpxTrackUpload.test.tsx:155,173` | Unit, Component | S+F | Yes | Pass | [#296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296) |
| US 2.0.12 | AT1 | An Admin enters the three scores and they are saved | `__tests__/lib/sitePriority.test.ts:18`, `__tests__/lib/site-priority-actions.test.ts:50`, `__tests__/components/SitePriority.test.tsx:55` | Unit, Component | S+F | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.12 | AT2 | The Site page shows one to-visit priority calculated from the scores | `__tests__/lib/sitePriority.test.ts:7`, `__tests__/lib/site-priority-actions.test.ts:50`, `__tests__/components/SitePriority.test.tsx:55` | Unit, Component | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.12 | AT3 | Two Sites with the same scores show the same priority | `__tests__/lib/sitePriority.test.ts:12`, `__tests__/lib/site-priority-actions.test.ts:169` | Unit | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.12 | AT4 | A Steward sees the priority and the three scores | `__tests__/lib/site-priority-actions.test.ts:140`, `__tests__/components/SitePriority.test.tsx:28` | Unit, Component | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.12 | AT5 | The server refuses a Steward's change and the scores stay the same | `__tests__/lib/site-priority-actions.test.ts:78`, `__tests__/components/SitePriority.test.tsx:81` | Unit, Component | F | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.13 | AT1 | An Admin sees a reminder when the points are more than a year old | `__tests__/lib/sitePriority.test.ts:38`, `__tests__/lib/site-priority-actions.test.ts:157`, `__tests__/components/SitePriority.test.tsx:194` | Unit, Component | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.13 | AT2 | No reminder when the points are less than a year old | `__tests__/lib/sitePriority.test.ts:42`, `__tests__/lib/site-priority-actions.test.ts:163`, `__tests__/components/SitePriority.test.tsx:200` | Unit, Component | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.13 | AT3 | Saving new points removes the reminder and stores the new date | `__tests__/lib/site-priority-actions.test.ts:50`, `__tests__/components/SitePriority.test.tsx:207` | Unit, Component | S | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
| US 2.0.13 | AT4 | A Steward does not see the Admin reminder | `__tests__/lib/site-priority-actions.test.ts:140`, `__tests__/components/SitePriority.test.tsx:200` | Unit, Component | F | Yes | Pass | [#307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307) |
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
- 2.0.3 browser follow-up (November 17, 2026), branch
  `test/site-activation-acceptance`: `deactivate_site.cy.ts` now has AT1–AT5 success and
  refusal/cancellation cases, an inactive-site steward report read, and a missing-report case.
  The whole spec requires the disposable local seed before any task runs. The earlier six cases
  passed in [E2E run 43502270803](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/43502270803).
  The new steward AT4 case checks the retained report in v2 after deactivation.
  Mocked report tests cover the detail query, hidden answers and a 404 for a missing report.
  A human must run the expanded browser spec. The deployed workflow excludes specs that call
  local database tasks.
  `__tests__/cypress/localDatabase.test.ts` checks the Node task connection guard with mocks:
  matching local targets can create a client; remote, missing or mismatched targets cannot.
  All seven registered tasks refuse a remote Node target before constructing a client, even
  with local browser settings. These checks do not establish a browser or database pass.
- 2.0.4: the story is built as two steps, archive (hide, with restore) and delete for good from the
  archived sites page ([PR #160](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/160)). Jest page tests mock the database functions. The regression for #418 uses React Testing Library for both dialogs. The repository agent rules prohibit running Cypress because its tasks can write to production.
  `queries.archive-site.test.ts` also checks that a Steward, an unapproved admin and a signed-out
  caller are refused before any RPC runs.
- 2.0.4 AT3: local PostgreSQL tests run the delete function and check that inspection data stays
  and that the site and all counted dependents are removed. Page tests check that reports of an
  archived or deleted site show as plain text. `profile.test.ts` checks the visit counts: an
  archived site still counts, and a report whose site was permanently deleted is not a distinct
  site. The profile route leaves a null site out of the distinct site count.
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

### Site name length (#689)

| Acceptance check | Test paths (under `webapp/`) | Status |
| --- | --- | --- |
| Save a new or changed name with up to 200 characters after trim. Refuse a longer name without a write. Keep an existing longer name and its URL when other fields change. | `__tests__/components/queries.createSite.test.ts`, `__tests__/components/queries.edit.test.ts`, `__tests__/app/v2/siteEditing.test.tsx`, `__tests__/pages/AdminSites.edit.test.tsx` | Jest pass. |
| Limit the site name input to 200 characters on the classic and current admin forms. | `__tests__/components/AddSiteModal.test.tsx`, `__tests__/pages/AdminSites.edit.test.tsx`, `__tests__/app/v2/siteEditing.test.tsx` | Jest pass. Cypress was not run per the repository rules. |

### Sprint 5 site deletion QA (#583)

The November 24, 2026 run used a disposable database and Storage bucket with candidate
`f9ae7a654bcfa60d87c2de2152fe84e9dfd7def9` from [PR #533](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/533).
The [fixture runbook](sprint-5-site-deletion-fixtures.md) gives the source, setup and reset.
Final integrated acceptance belongs to Jayden Ngo (`jaydonos`) after the feature and the QA target
are verified. See [issue #574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574).

| Case | Story | Local result | Evidence or remaining dependency |
| --- | --- | --- | --- |
| S5-DEL-01 | 2.0.4 AT1, AT2 | Pass | Chrome opened the v2 confirmation. The title named the site. It showed 13 delete labels and 3 keep labels, with the expected counts. Candidate `__tests__/app/v2/adminSitesBar.test.tsx`. |
| S5-DEL-02 | 2.0.4 AT1, AT2 | Pass | Chrome opened the classic confirmation. The labels and values matched v2. Candidate `__tests__/pages/AdminSites.archived.test.tsx`. |
| S5-DEL-04 | 2.0.4 AT1 | Pass | Cancel and Close in both interfaces preserved the archived site and created no job. The v2 dialog focused Cancel. Chrome with the classic focus fix confirmed a visible Cancel focus outline and focus restoration after both dismissals. `__tests__/pages/AdminSites.archived.test.tsx`. |
| S5-DEL-06 | 2.0.4 AT3 | Pass | V2 confirmed the delete. SQL found no site or deletable linked rows. Candidate `__tests__/db/site-delete-cleanup.test.ts`. |
| S5-DEL-07 | 2.0.4 AT3 | Pass | SQL found the report, answer, attachment and homepage image. The site links were null and the attachment kept its report link. |
| S5-DEL-08 | 2.0.4 AT3 | Retention passed | The normal delete excluded the shared path from the queue and kept the surviving condition and Storage object. The plan expects a completed job for that path. A separate stale-job fixture confirmed that retry can complete a shared job while keeping its object. Jayden Ngo owns the integrated plan wording check. Candidate `__tests__/lib/sitePhotoCleanup.test.ts`. |
| S5-DEL-09 | 2.0.4 AT3 | Pass | Storage listing after v2 confirmation found the shared and unrelated objects. The unshared object was gone and its queue row had completed. |
| S5-DEL-10 | 2.0.4 AT4 | Pass | With isolated Storage stopped, the delete committed, SQL found the pending job, and the server logged the site ID and Storage error. With Storage delete credentials refused separately, both interfaces also showed the pending notice. Candidate `__tests__/components/queries.archive-site.test.ts`. |
| S5-DEL-11 | 2.0.4 AT3 | Pass | Classic retry succeeded after Storage delete credentials were restored. The button test checks the busy state and announced completion. Candidate `__tests__/components/SitePhotoCleanupButton.test.tsx`. |
| S5-DEL-12 | 2.0.4 AT3 | Pass | The 101-object fixture left one job and one object after the first retry. The second retry completed the queue and cleared the last object. Candidate `__tests__/components/SitePhotoCleanupButton.test.tsx`. |
| S5-DEL-15 | 2.0.4 AT4 | Pass | The real condition route returned HTTP 400 and the reuse guidance for pending and completed paths. The unqueued control returned HTTP 200. Candidate `__tests__/app/api/v1/sitePhotoWrites.test.ts`. |
| S5-DEL-16 | 2.0.4 AT4 | Pass in database | In separate database sessions, conflicting close and delete operations returned `PT409`, permanent site deletion committed, and neither test deadlocked. The route unit tests check HTTP 409 mapping. Candidate `__tests__/db/site-delete-cleanup.test.ts` and `__tests__/app/api/v1/sitePhotoWrites.test.ts`. |
| S5-DEL-21 | 2.0.4 AT3 | Pass | V2 archive kept all 17 impact counts, the three Storage objects and an empty cleanup queue. Candidate `__tests__/components/queries.archive-site.test.ts`. |
| S5-DEL-22 | 2.0.4 AT3 | Local restore pass | Restore in both interfaces cleared `archived_at` and preserved report and impact counts. The classic page suite covers a failed restore. Jayden Ngo owns the integrated failure-copy recheck. Candidate `__tests__/pages/AdminSites.archived.test.tsx`. |
| S5-DEL-27 | 2.0.4 AT3 | Partial | After deletion, the map endpoint returned the same synthetic polygon with a null site link. Jayden Ngo owns the visual map recheck on the integrated target. |
| S5-DEL-28 | 2.0.4 AT3, AT4 | Pass | V2 delete followed by classic retry and classic delete followed by v2 retry both completed after Storage delete credentials were restored. A failed retry left the classic pending notice in place. Candidate `__tests__/components/SitePhotoCleanupButton.test.tsx`. |

## 3 - Admin Persona

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 3.0.2 | AT1 | An Admin searches for a steward to assign | `__tests__/components/SiteSteward.test.tsx:39,70`, `__tests__/lib/steward-actions.test.ts:102,130,148`, `__tests__/pages/SiteDetails.test.tsx:225,233` | Component, Unit, Page | S+F | Yes | Pass | - |
| US 3.0.2 | AT2 | An Admin assigns a new steward and replaces the old one | `__tests__/components/SiteSteward.test.tsx:39,82`, `__tests__/lib/steward-actions.test.ts:75` | Component, Unit | S+F | Yes | Pass | - |
| US 3.0.2 | AT3 | The assignment shows on the site page and on the steward's profile | `__tests__/components/SiteSteward.test.tsx:15,25`, `__tests__/lib/steward-actions.test.ts:161,175`, `__tests__/components/ProfilePage.test.tsx:65,84` | Component, Unit | S | Yes | Pass | - |
| US 3.0.2 | AT4 | A user who cannot assign is refused and nothing is created | `__tests__/lib/steward-actions.test.ts:47,61`, `__tests__/components/SiteSteward.test.tsx:55` | Unit, Component | F | Yes | Pass | - |
| US 3.0.3 | AT1 | An export puts the files in a ZIP file | `__tests__/lib/processExportJob.test.ts` (`buildExportZip`), `__tests__/components/ExportAllFilesButton.test.tsx` | Unit, Component | S+F | Yes | Pass | [#309](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/309) |
| US 3.0.3 | AT2 | The export has all images, at minimum | `__tests__/lib/processExportJob.test.ts` (`collectExportEntries`, 1000-row paging, missing objects) | Unit | S+F | Yes | Pass | [#309](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/309) |

Notes:

- 3.0.2 has no E2E test. The unit and component tests mock the server actions and the database.

## 4 - General Features

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 4.0.6 | AT1 | A SIR with an empty Identifier submits | `__tests__/pages/FormSubmissionPrevention.test.tsx:580,679`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx:761`, `__tests__/app/api/s3-presign.test.ts:637` | Page, API | S+F | Yes | Pass | - |
| US 4.0.6 | AT2 | No "required" note beside the Identifier field | `__tests__/pages/FormSubmissionPrevention.test.tsx:716` | Page | S | Yes | Pass | - |
| US 4.0.2 | AT1 | Download a map area for offline use and see its download status | `__tests__/components/OfflineSavePanel.test.tsx:218,291` | Component | S+F | Yes | Pass | [#293](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/293), [#299](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/299) |
| US 4.0.2 | AT2 | Offline, downloaded tiles render and the map pans and zooms inside the area | [Local browser cache and zoom check](sprint-3-release.md#acceptance-evidence), `__tests__/components/SiteMap.test.tsx:1243`, `__tests__/lib/map/offline/tileCache.test.ts:324` | Browser, Component, Unit | S | Yes | Pass | [#293](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/293) |
| US 4.0.2 | AT3 | Offline, missing tiles outside the area are indicated | [Local missing-tile check](sprint-3-release.md#acceptance-evidence), `__tests__/components/SiteMap.test.tsx:1230,1294` | Browser, Component | S+F | Yes | Pass | [#293](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/293) |
| US 4.0.2 | AT4 | Online, the map uses live tiles and not the cache | [Local reconnect check](sprint-3-release.md#acceptance-evidence), `__tests__/components/SiteMap.test.tsx` (4.0.2 AT4) | Browser, Component | S | Yes | Pass | [#293](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/293) |
| US 4.0.4 | AT1 | The author opens a past SIR and enters edit mode | `__tests__/pages/UserEditSiteInspectionForm.test.tsx:627,652`, `cypress/e2e/edit_own_report.cy.ts` | Page, E2E | S | Yes | Pass | [#300](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/300) |
| US 4.0.4 | AT2 | Another steward cannot enter edit mode or change the SIR | `__tests__/components/queries.report-writes.test.ts:292`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx:625`; [local browser check](sprint-3-release.md#acceptance-evidence); `cypress/e2e/edit_own_report.cy.ts` | Unit, Page, Browser, E2E | F | Yes | Pass | [#300](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/300) |
| US 4.0.4 | AT3 | Clearing a required answer blocks submit and lists the missing questions | `__tests__/components/queries.report-writes.test.ts:200,212`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx:734` | Unit, Page | S+F | Yes | Pass | [#300](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/300) |
| US 4.0.4 | AT4 | Saved edits show everywhere the report is rendered | `__tests__/pages/UserEditSiteInspectionForm.test.tsx`, `__tests__/pages/AdminSiteDetails.test.tsx`, `__tests__/lib/reportEditReadback.test.ts`, `__tests__/lib/inspectionReport.test.tsx`, `__tests__/components/PdfExportModal.test.tsx` (4.0.4 AT4) | Page, Integration, Component | S+F | Yes | CI pending: [run 44167498284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44167498284) is the run for head `793a632e` on `test/finish-acceptance-tests`. Record the result when it ends. | [#298](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/298), [#300](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/300), issue [#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332) |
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
- #673: `UserEditSiteInspectionForm.test.tsx` checks a failed save and successful retry, plus an
  attachment failure after the answers were saved. The classic editor announces an alert and
  keeps the user's entries visible. The tests use mocked writes.

## 5 - Access and Accounts

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 5.0.4 | AT1 | After sign-out, opening the app again shows the sign-in page | `__tests__/middleware.test.ts:73`, `__tests__/components/ProtectedRoutes.test.tsx:56,185`, `__tests__/components/HeaderDropdown.test.tsx:70,106`, `__tests__/components/AdminNavBar.test.tsx:51,64`, `__tests__/components/auth.test.ts:179,185,192`, `cypress/e2e/logout.cy.ts:48,60` | Unit, Component, E2E | S+F | Yes | Pass | - |
| US 5.0.4 | AT2 | After sign-out, the Back button shows no signed-in page | `__tests__/components/SignedOutGuard.test.tsx:12`, `cypress/e2e/logout.cy.ts:81` | Component, E2E | S | Yes | Pass | - |
| US 5.0.4 | AT3 | Sign out from any page | `__tests__/components/TermsContent.test.tsx:15`, `__tests__/components/ProfilePage.test.tsx:501`, `__tests__/components/HeaderDropdown.test.tsx:52,58`, `__tests__/components/AdminNavBar.test.tsx:31`, `__tests__/components/ProtectedRoutes.test.tsx:170`, `cypress/e2e/logout.cy.ts:100` | Component, E2E | S | Yes | Pass | - |
| US 5.0.2 | AT1 | Select "Forgot password", enter an email, then an email is sent | [Local email, code and password check](sprint-3-release.md#acceptance-evidence); `__tests__/pages/ResetPassword.test.tsx`, `__tests__/app/password-reset-verify-code.test.ts` | Browser, API, Page | S+F | Yes | Pass | [#295](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/295) |
| US 5.0.2 | AT2 | Verify a code before setting a new password | [Local email, code and password check](sprint-3-release.md#acceptance-evidence); `__tests__/pages/ResetPassword.test.tsx`, `__tests__/app/password-reset-verify-code.test.ts` | Browser, API, Page | S+F | Yes | Pass | [#295](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/295) |
| US 5.0.2 | AT3 | Sign in with the new password and not with the old one | [Local email, code and password check](sprint-3-release.md#acceptance-evidence); `__tests__/pages/ResetPassword.test.tsx`, `__tests__/app/password-reset-verify-code.test.ts` | Browser, API, Page | S+F | Yes | Pass | [#295](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/295) |
| US 5.0.2 | AT4 | Reset the password without admin intervention | [Local email, code and password check](sprint-3-release.md#acceptance-evidence); `__tests__/pages/ResetPassword.test.tsx`, `__tests__/app/password-reset-verify-code.test.ts` | Browser, API, Page | S+F | Yes | Pass | [#295](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/295) |
| US 5.0.7 | AT1 | Pending, approved and rejected are separate states on both account pages | `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/pages/AdminAccountManagement.test.tsx`, `__tests__/components/UserApprovalWorkflow.test.tsx` | Component, Page | S+F | Yes | Pass (local Jest) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.7 | AT2 | A request shows name, email, phone, reason, other details, both accepted terms, acceptance and request dates | `__tests__/lib/admin-actions.test.ts`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/components/AccountDetailsModal.test.tsx`, `__tests__/pages/AdminAccountManagement.test.tsx` | Unit, Component | S+F | Yes | Pass (local Jest) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.7 | AT3 | An admin approves a pending request | `__tests__/lib/admin-actions.test.ts`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/components/AccountDetailsModal.test.tsx`, `__tests__/db/decide-access-requests.test.ts` | Unit, Component, DB | S+F | Yes | Pass (Jest); local database rerun passed on November 17, 2026 (`decide-access-requests.test.ts`, 14 of 14) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.7 | AT4 | Approval changes the request status and the account flag together | `__tests__/lib/admin-actions.test.ts`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/db/decide-access-requests.test.ts` | Unit, Component, DB | S+F | Yes | Pass (Jest); local database rerun passed on November 17, 2026 (`decide-access-requests.test.ts`, 14 of 14) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.7 | AT5 | An admin rejects a pending request; an admin cannot reject their own account | `__tests__/lib/admin-actions.test.ts`, `__tests__/components/AccountDetailsModal.test.tsx`, `__tests__/db/decide-access-requests.test.ts` | Unit, Component, DB | S+F | Yes | Pass (Jest); local database rerun passed on November 17, 2026 (`decide-access-requests.test.ts`, 14 of 14) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.7 | AT6 | Rejection keeps application access disabled | `__tests__/db/decide-access-requests.test.ts` | DB | S+F | Yes | Pass: local database rerun passed on November 17, 2026 (`decide-access-requests.test.ts`, 14 of 14) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.7 | AT7 | The admin and the time of each decision are recorded and shown | `__tests__/lib/admin-actions.test.ts`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/components/AccountDetailsModal.test.tsx`, `__tests__/db/decide-access-requests.test.ts` | Unit, Component, DB | S+F | Yes | Pass (Jest); local database rerun passed on November 17, 2026 (`decide-access-requests.test.ts`, 14 of 14) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.7 | AT8 | A repeated decision creates no duplicate and keeps the first decision time | `__tests__/lib/admin-actions.test.ts`, `__tests__/db/decide-access-requests.test.ts` | Unit, DB | S+F | Yes | Pass (Jest); local database rerun passed on November 17, 2026 (`decide-access-requests.test.ts`, 14 of 14) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.7 | AT9 | A non-admin cannot list requests, read details, approve or reject | `__tests__/lib/admin-actions.test.ts`, `__tests__/db/decide-access-requests.test.ts` | Unit, DB | S+F | Yes | Pass (Jest); local database rerun passed on November 17, 2026 (`decide-access-requests.test.ts`, 14 of 14) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.7 | AT10 | A failed decision or load reports the error and reloads the real state | `__tests__/lib/admin-actions.test.ts`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/pages/AdminAccountManagement.test.tsx`, `__tests__/db/decide-access-requests.test.ts` | Unit, Component, Page, DB | S+F | Yes | Pass (Jest); local database rerun passed on November 17, 2026 (`decide-access-requests.test.ts`, 14 of 14) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.7 | AT11 | Legacy accounts without a request stay visible and can be decided | `__tests__/lib/admin-actions.test.ts`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/components/AccountDetailsModal.test.tsx`, `__tests__/db/decide-access-requests.test.ts` | Unit, Component, DB | S+F | Yes | Pass (Jest); local database rerun passed on November 17, 2026 (`decide-access-requests.test.ts`, 14 of 14) | [#493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) |
| US 5.0.8 | AT1 | An admin views and edits both terms | `__tests__/pages/AccessTermsPage.test.tsx`, `__tests__/components/AccessTermsEditor.test.tsx`, `__tests__/lib/access-terms-actions.test.ts` | Page, Component, Unit | S+F | Yes | Pass (Jest). Live database pending the migration | [#407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) |
| US 5.0.8 | AT2 | Neither term can be empty or longer than 20,000 characters; invalid fields get focus and clear errors on change | `__tests__/components/AccessTermsEditor.test.tsx`, `__tests__/lib/access-terms-actions.test.ts`, `__tests__/db/access-terms.test.ts` | Component, Unit, DB | S+F | Yes | Pass (Jest and local database) | [#407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) |
| US 5.0.8 | AT3 | Saved terms become active for new requests | `__tests__/lib/access-terms-actions.test.ts`, `__tests__/app/access-terms-route.test.ts`, `__tests__/pages/AccessRequestPage.test.tsx`, `__tests__/db/access-terms.test.ts` | Unit, API, Page, DB | S+F | Yes | Pass (Jest and local database) | [#407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) |
| US 5.0.8 | AT4 | Each request keeps the accepted version | `__tests__/lib/accessRequestSubmission.test.ts`, `__tests__/app/api/access-request.test.ts`, `__tests__/pages/AccessRequest.test.tsx`, `__tests__/db/access-terms.test.ts` | Unit, API, Component, DB | S+F | Yes | Pass (Jest and local database) | [#407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) |
| US 5.0.8 | AT5 | With version 2 active, an approved user who accepted version 1 continues without new terms and the request keeps version 1; a new applicant sees version 2 | `__tests__/pages/AccessRequestPage.test.tsx`, `__tests__/db/access-terms.test.ts` | Page, DB | S+F | Yes | Pass (Jest and local database) | [#407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) |
| US 5.0.8 | AT6 | Record the editor and update time | `__tests__/lib/access-terms-actions.test.ts`, `__tests__/pages/AccessTermsPage.test.tsx`, `__tests__/db/access-terms.test.ts` | Unit, Page, DB | S+F | Yes | Pass (Jest and local database). The page shows the editor name or email and Edmonton time, and refreshes after a save | [#407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) |
| US 5.0.8 | AT7 | A non-admin cannot open the editor or save | `__tests__/lib/access-terms-actions.test.ts`, `__tests__/pages/AccessTermsPage.test.tsx`, `__tests__/db/access-terms.test.ts` | Unit, Page, DB, Browser | S+F | Yes | Pass. Local browser check, November 17, 2026: the seed steward opening `/admin/access-terms` is sent to `/v2/sites`, and a direct `publish_access_terms` call with the steward session gets 403 `permission denied` | [#407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) |
| US 5.0.8 | AT8 | A failed update keeps the active terms | `__tests__/lib/access-terms-actions.test.ts`, `__tests__/components/AccessTermsEditor.test.tsx`, `__tests__/db/access-terms.test.ts` | Unit, Component, DB | S+F | Yes | Pass (Jest and local database) | [#407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) |
| US 5.0.8 | AT9 | Sign-up and OAuth forms show active terms | `__tests__/app/access-terms-route.test.ts`, `__tests__/pages/AccessRequestPage.test.tsx`, `__tests__/pages/AccessRequest.test.tsx`, `__tests__/pages/Signup.test.tsx` | API, Page, Component | S+F | Yes | Pass (Jest): the email and OAuth forms read the active terms; a newly published version replaces the old text, and a failed read, no active terms or an empty term blocks sign-up | [#407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) |
| [#675](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/675) | US 5.0.8 AT9 follow-up | Signed-out and unapproved visitors can open the full terms. Non-GET requests and other paths keep their access checks. | `__tests__/middleware.test.ts`, `__tests__/components/SignedOutGuard.test.tsx`, `__tests__/components/TermsContent.test.tsx` | Routing, Component | S+F | Yes | Pass (Jest). Browser verification pending. | - |
| US 5.0.5 | AT1 | The sign-up page shows full name, email, reason, other details and both passwords. Registration has no phone field | `__tests__/pages/Signup.test.tsx`, `__tests__/pages/AccessRequest.test.tsx`, `__tests__/app/api/access-request.test.ts`, `__tests__/lib/accessRequestSubmission.test.ts` | Component, API, Unit | S+F | Yes | Pass (Jest) | [#474](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/474) |
| US 5.0.5 | AT2 | Both access terms are visible and unchecked; sign-up is blocked when the terms cannot load | `__tests__/pages/Signup.test.tsx` | Component | S+F | Yes | Pass (local Jest) | - |
| US 5.0.5 | AT3 | Create Account stays disabled until both terms are accepted | `__tests__/pages/Signup.test.tsx` | Component | S+F | Yes | Pass (local Jest) | - |
| US 5.0.5 | AT4 | Missing name, reason and Other details show clear errors and do not sign up | `__tests__/pages/Signup.test.tsx` | Component | F | Yes | Pass (local Jest) | - |
| US 5.0.5 | AT5 | Sign-up creates an unapproved account with the saved answers; the first sign-in sends the pending request | `__tests__/pages/Signup.test.tsx`, `__tests__/components/auth.test.ts`, `__tests__/app/accessRequestPage.test.tsx`, `__tests__/pages/AccessRequest.test.tsx` | Component, Unit, Page | S+F | Yes | Pass (local Jest). The request is created at the first sign-in after email verification, not at sign-up | - |
| US 5.0.5 | AT6 | Send the server acceptance time after delayed verification and request fresh consent for changed terms | `__tests__/app/signup-request.test.ts`, `__tests__/lib/accessRequestSubmission.test.ts`, `__tests__/pages/AccessRequest.test.tsx`, `__tests__/db/access-request-email-policy.test.ts` | API, Unit, Component, DB | S+F | Yes | Pass (Jest and local Supabase). The database keeps the original acceptance time after a duplicate submission | - |
| US 5.0.5 | AT7 | The success message explains email verification and admin approval | `__tests__/pages/Signup.test.tsx` | Component | S | Yes | Pass (local Jest) | - |
| US 5.0.5 | #605 F44 | A failed code exchange sends the member to a fixed sign-in recovery notice. A successful exchange still opens Sites. An absent code uses the existing error page. | `__tests__/app/auth-confirm.test.ts`, `__tests__/pages/Login.test.tsx` | Route, Component | S+F | Yes | Pass (local Jest with mocked authentication) | - |
| US 5.0.5 | AT8 | A failure keeps the answers. Reload restores corrections and waits for manual retry | `__tests__/pages/Signup.test.tsx`, `__tests__/pages/AccessRequest.test.tsx`, `__tests__/lib/accessRequestSubmission.test.ts` | Component, Unit | S+F | Yes | Pass (Jest) | - |
| US 5.0.5 | AT9 | Private details stay private and the server clears sign-up metadata after a confirmed request | `__tests__/lib/accessRequestSubmission.test.ts`, `__tests__/db/access-request-email-policy.test.ts` | Unit, DB | S+F | Yes | Pass (Jest and local Supabase). The database refused private reads by a steward and another applicant | - |
| US 5.0.5 | AT10 | Existing accounts and accounts without saved answers are not changed | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/pages/AccessRequest.test.tsx` | Page, Component | S+F | Yes | Pass (local Jest) | - |
| US 5.0.5 | AT11 | The client's confidentiality terms from the SAPAA post | `__tests__/pages/AccessRequest.test.tsx:125,158`, `__tests__/db/access-terms.test.ts:159`, migration `20261116190000_publish_client_access_terms.sql` | Page, DB | S+F | Yes | Pass (Jest, success and failure); DB test needs a local Supabase | [#306](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/306) |
| US 5.0.5 | AT12 | The form tells the applicant to add contact details on the profile after approval | `__tests__/pages/AccessRequest.test.tsx`, `__tests__/pages/Signup.test.tsx` | Component | S+F | Yes | Pass (Jest), success and failure | [#474](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/474) |
| US 5.0.5 | AT13 | The submitted name is saved to the applicant's linked person and not to another person | `__tests__/db/access-request-name.test.ts:53,62,71,83,96` | DB | S+F | Yes | Pass (local DB, reviewer run on 12 November 2026). Covers the linked person, an unrelated person, a long name, a missing link, and a duplicate submit that loses the insert | [#474](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/474) |
| US 5.0.6 | AT1 | Google and Microsoft buttons remain available | `__tests__/pages/Login.test.tsx:92,120,129`, `__tests__/pages/Signup.test.tsx`, `cypress/e2e/access_request.cy.ts` | Unit, E2E | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT2 | An unapproved OAuth user without a request goes to the form | `__tests__/app/auth-callback.test.ts`, `__tests__/pages/AccessRequest.test.tsx` | Unit, Component | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT3 | The form uses the provider name and email; the database binds the saved email to the account | `__tests__/pages/AccessRequest.test.tsx`, `__tests__/db/access-request-email-policy.test.ts` | Component, DB | S+F | Yes | Pass. Four DB cases cover refused direct inserts, a refused account/email mismatch and a valid server submission | - |
| US 5.0.6 | AT4 | The applicant enters a reason and accepts both terms | `__tests__/app/api/access-request.test.ts`, `__tests__/pages/AccessRequest.test.tsx`, `cypress/e2e/access_request.cy.ts` | API, Component, E2E | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT5 | Other details are optional. The current request form omits the phone field. | `__tests__/app/api/access-request.test.ts`, `__tests__/pages/AccessRequest.test.tsx` | API, Component | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT6 | No protected page before the request and approval | `__tests__/middleware.test.ts`, `cypress/e2e/access_request.cy.ts` | Unit, E2E | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT7 | The applicant can leave the form and return | `__tests__/pages/AccessRequest.test.tsx`, `cypress/e2e/access_request.cy.ts` | Component, E2E | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT8 | An approved OAuth user continues normally | `__tests__/app/auth-callback.test.ts`, `__tests__/app/api/access-request.test.ts` | Unit, API | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT9 | An existing pending account is not auto-approved or rejected | `__tests__/app/api/access-request.test.ts`, `__tests__/pages/AccessRequest.test.tsx` | API, Component | S+F | Yes | Pass (local) | - |
| US 5.0.6 | AT10 | A failed or cancelled OAuth sign-in creates no request | `__tests__/app/auth-callback.test.ts` | Unit | F | Yes | Pass (local) | - |
| US 5.0.9 | AT1 | Sign-in stays on the approval screen with Check status. A failed status read shows a retry action. Both entry points show the approval screen if the request table is missing. | `__tests__/middleware.test.ts`, `__tests__/pages/AccessRequest.test.tsx`, `__tests__/app/accessRequestPage.test.tsx`, `cypress/e2e/authorized_check.cy.ts` | Routing, Component, Server page, E2E | S+F | Yes | Jest coverage exists; expanded Cypress cases written November 17, 2026, not run | - |
| US 5.0.9 | AT2 | Check status shows a saved rejection on the same screen. An approved admin can reject an account without deleting it or requiring a form. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/lib/admin-actions.test.ts`, `__tests__/app/api/access-request.test.ts`, `cypress/e2e/authorized_check.cy.ts` | Component, Server page, Server action, API, E2E | S+F | Yes | Jest coverage exists; expanded Cypress cases written November 17, 2026, not run | - |
| US 5.0.9 | AT3 | Approved accounts enter the app. An approved request row alone cannot grant access. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/middleware.test.ts`, `__tests__/pages/AccessRequest.test.tsx`, `cypress/e2e/authorized_check.cy.ts` | Server page, Routing, Component, E2E | S+F | Yes | Jest coverage exists; expanded Cypress cases written November 17, 2026, not run | - |
| US 5.0.9 | AT4 | An applicant can read only their own status, including with a direct database query. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/db/migration-safety.test.ts`, `cypress/e2e/authorized_check.cy.ts` | Server page, Database, E2E | S+F | Yes | Jest coverage exists; expanded Cypress cases written November 17, 2026, not run | - |
| US 5.0.9 | AT5 | The status page and the database keep administrator decision fields private. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/db/migration-safety.test.ts`, `cypress/e2e/authorized_check.cy.ts` | Server page, Database, E2E | S+F | Yes | Jest coverage exists; expanded Cypress cases written November 17, 2026, not run | - |
| US 5.0.9 | AT6 | A signed-in applicant can read their own status. A signed-out visitor goes to sign-in. The anonymous role cannot read a status. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/middleware.test.ts`, `__tests__/db/migration-safety.test.ts`, `cypress/e2e/authorized_check.cy.ts` | Server page, Routing, Database, E2E | S+F | Yes | Jest coverage exists; expanded Cypress cases written November 17, 2026, not run | - |
| US 5.0.9 | AT7 | Approved accounts bypass request and terms reads. An unapproved applicant who opens a new request sees both terms. | `__tests__/app/accessRequestPage.test.tsx`, `__tests__/pages/AccessRequest.test.tsx`, `__tests__/middleware.test.ts`, `cypress/e2e/authorized_check.cy.ts` | Server page, Component, Routing, E2E | S+F | Yes | Jest coverage exists; expanded Cypress cases written November 17, 2026, not run | - |

Notes:

- 5.0.4 AT1: the middleware sends a signed-out user to `/login` on the server, and
  `ProtectedRoute` does the same in the browser. `auth.test.ts` checks a logout and a failed
  logout. No Jest test signs out and then opens the app again. The Cypress tests
  `logout.cy.ts:48,60` do, and they passed in the October 12 local run. Failure cases: when
  sign-out fails, `useSignOut` keeps the user on the page and shows `Sign-out failed. Check your
  connection and try again.` (`HeaderDropdown.test.tsx:106`, `AdminNavBar.test.tsx:64`,
  `ProtectedRoutes.test.tsx:185`). `auth.test.ts:185,192` check that `logout()` returns the error
  instead of success.
- 5.0.4 AT2: `SignedOutGuard.test.tsx` ([PR #158](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/158)) sends a signed-out user to `/login` when the
  Back button restores a cached page, and does nothing on public pages. The test fires the page
  event and does not press the real Back button.
- 5.0.2: `cypress/e2e/password_reset_wrong_code.cy.ts` checks AT1 and AT2 with a wrong code and
  a code shorter than six digits. It needs no SMTP message, because the request route answers the
  same for a known and an unknown email. It is in the CI spec list and has not been run locally.
- 5.0.4 AT3: the tests cover the user menu (`UserNavBar` in `HeaderDropdown.tsx`), the admin menu
  (`AdminNavBar`), the profile page, the terms page ([PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238)) and the
  approval-pending screen. `logout.cy.ts:100` signs out from a page other than the sites list. `/api-docs` is the Swagger reference for developers and is exempt, as the
  comment in `webapp/app/api-docs/page.tsx` says. No test visits every page.
- 5.0.6: the Jest and API tests pass in the local run on `feat/access-request` (November 6, 2026).
  The Cypress spec is written but not run, because Cypress writes to production tables and needs a
  human. A real Google or Microsoft sign-in stays a manual check. AT10 is a failure case only: a
  cancelled or failed OAuth sign-in never reaches the request route, so there is no success
  scenario to test.
- 5.0.9: the middleware tests are regression guards for the existing routing gate. The server
  page and component tests check the status flow. The Cypress spec covers pending and rejected
  sign-in, Check status, and the Sign out label. The local seed supplies both test accounts.
- [#674](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/674) follows up on AT1.
  `__tests__/app/accessRequestPage.test.tsx`, `__tests__/components/ProtectedRoutes.test.tsx`, and
  `cypress/e2e/authorized_check.cy.ts` check the **Check status** instruction in the waiting state
  and its absence in the rejected state.

### Sprint 5 accessibility regressions (#679)

| Case | Local evidence | Status |
| --- | --- | --- |
| Work party sign-up error contrast | `__tests__/app/v2/workPartySignup.test.tsx` checks the alert and the applied text colour. The [contrast calculation](ui-design.md#sprint-5-accessibility-fixes-679) passes in both themes. | Jest pass |
| After-photo picker focus | `__tests__/app/v2/WorkClockPage.test.tsx` tabs from **Note** to the native file input and checks the shared focus marker on its visible label. | Jest pass |
| Open person label | `__tests__/app/v2/PeopleView.test.tsx` activates the accessible name beginning with **Open person** and opens the linked person. | Jest pass |
| Archived report actions | `__tests__/app/v2/adminArchivedReports.test.tsx` checks the names, the disabled restore description, and an allowed restore. | Jest pass |
| Condition pin validation | `__tests__/app/v2/SiteConditions.test.tsx` checks that an invalid pin announces the error, describes both coordinate fields, and keeps the report unsent. | Jest pass |
| Condition map pin activation | `__tests__/app/v2/SiteConditions.test.tsx` checks that Enter or a click on a named pin focuses its own report in the list. | Jest pass |

The six regression tests failed on the baseline. The repository reserves Cypress edits and runs
for a human because some tests can write to production. Browser keyboard and screen-reader checks
remain pending.

### Sprint 5 Admin Accounts QA (#580)

Local evidence dated November 24, 2026, used the synthetic fixture and separate candidate
commits for #520 and #539. Jayden Ngo owns the integrated checks after both candidates are
available together and the QA build passes the isolation gate. See the
[fixture and execution record](sprint-5-qa-admin-accounts.md) for source commits and steps.

| QA case | Story or feature | Test or evidence | Status |
| --- | --- | --- | --- |
| S5-PM-27 | Accounts self-delete guard | `webapp/__tests__/app/v2/AccountsView.test.tsx` and `webapp/__tests__/lib/admin-actions.test.ts` | Pass. The AccountsView test keeps the disabled control for the signed-in admin. The server test refuses a self-delete before it calls Auth, so the server enforces the guard. The Chrome observation on #539 stays a separate manual note. |
| [#669](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/669) | Both confirmations explain what a successful delete removes, including volunteer hours and PDF and file export jobs. Cancel leaves the account alone. | `webapp/__tests__/app/v2/AccountsView.test.tsx`, `webapp/__tests__/components/AccountDetailsModal.test.tsx` | Jest uses fixtures. The warning describes the current rules. The team still needs to decide which linked records to keep. Browser verification remains pending. |
| S5-PM-28 | F010d, #528 | Chrome and local database on #520, `webapp/__tests__/app/v2/PeopleProfile.test.tsx` on #520 | The linked editor opened and a synthetic biography persisted. Jayden Ngo repeats the save feedback and reload check on the integrated build. |
| [#670](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/670) | Deletion reports a confirmed missing account, a refusal, a server failure or an unconfirmed result. A failed delete keeps the account dialog open. | `webapp/__tests__/lib/admin-actions.test.ts`, `webapp/__tests__/app/v2/AccountsView.test.tsx` | Jest mocks Supabase Auth and verifies that diagnostics omit raw errors. Certificate retention remains open. |
| S5-PM-29 | F010d, #528 | Chrome on #520 and #539, `webapp/__tests__/app/v2/AccountsView.test.tsx` on #520 | The linked sheet explained the edit route on #520. The unlinked sheet showed the expected empty message on #539. Jayden Ngo repeats both on one build. |
| [#671](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/671) | Both account views prevent removing your own approval. The server recognizes the same login in either UUID case. Account creation and edits refuse unsupported roles and non-boolean approval values. | `webapp/__tests__/app/v2/AccountsView.test.tsx`, `webapp/__tests__/components/AccountDetailsModal.test.tsx`, `webapp/__tests__/pages/AdminAccountManagement.test.tsx`, `webapp/__tests__/lib/admin-actions.test.ts` | Local Jest covers the controls and verifies no access decision or Auth write on refusal. Cypress verification remains pending for a human. |
| S5-MEM-01 | F010h AT1 | Chrome on #539, `webapp/__tests__/app/v2/AccountsView.test.tsx` on #539 | The synthetic admin row showed its generated member number. |
| S5-MEM-02 | F010h AT1 | Chrome on #539, `webapp/__tests__/app/v2/AccountsView.test.tsx` on #539 | Email filtering kept the correct member number in the result. |
| S5-MEM-03 | F010h AT2 | Chrome on #539, `webapp/__tests__/app/v2/AccountsView.test.tsx` and `webapp/__tests__/lib/admin-actions.test.ts` on #539 | Chrome verified the unlinked row. Jest verified a linked row with a missing number. The generated database column requires a mocked response for the linked missing-number case. |
| S5-MEM-05 | F010h AT1 | Chrome on #539, `webapp/__tests__/lib/admin-actions.test.ts` on #539 | Both logins showed the same saved number. |
| S5-MEM-06 | F010h AT1 | Chrome on #539 | Member-number and display-name searches returned no result. Email search found the account. |
| S5-MEM-07 | F010h AT1 | `webapp/scripts/qa/sprint-5-admin-accounts.mjs`, Chrome on #539, `webapp/__tests__/lib/admin-actions.test.ts` on #539 | The later account was on Auth page 2. Its email search result displayed its saved number. |
| S5-MEM-09 | F010h AT1 | Chrome on #539 | Admin, Steward, Waiting for approval and Rejected labels appeared on the sample accounts. |

Other access tests. These tests check sign-in, sign-up, approval and the server gates. They are not
evidence for an AT of 5.0.2 or 5.0.4. No current Fall 2026 story covers them: the security stories
were removed on September 25, 2026 (see [Project Management](project-management.md#sprint-2)).

| Test file | What it checks | Story in the test name |
|---|---|---|
| `__tests__/pages/Login.test.tsx` | Sign-in form, errors, OAuth errors | None |
| `__tests__/pages/Signup.test.tsx` | Sign-up form, password checks, email confirmation | None |
| `__tests__/components/AccountDetailsModal.test.tsx` and `__tests__/lib/admin-actions.test.ts` | Classic Add User and the server refuse missing, short and whitespace-only initial passwords. Both preserve leading and trailing spaces in valid input. Editing keeps the existing password if the field is blank. | #688 |
| `__tests__/components/UserApprovalWorkflow.test.tsx` | Admin approves, rejects and revokes a user | None (inherited, Winter 2026 US 5.0.1) |
| `__tests__/middleware.test.ts:72` | Approval gate on pages, API routes and server actions ([PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240)) | `US 3.0.8, #5`: a removed story ([#5](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/5) is closed as not planned) |
| `__tests__/app/auth-callback.test.ts:63` | The OAuth callback accepts only a same-site `next` path ([PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240)) | None |
| `__tests__/pages/AdminLayout.test.tsx:21` | Server check that the user is an approved admin for every page under `/admin` ([PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240)) | None |
| `__tests__/cypress-credentials.test.ts:5` | No hard-coded logins in the Cypress specs | None |
| `__tests__/pages/Sites.test.tsx:220` | An unapproved user whose site load is refused sees "Awaiting Admin Approval" on `/sites`, not the load error | None |
| `__tests__/db/rls.test.ts:73` | An unapproved user reads only their own `people` row, no `site_stewards` rows and no other socials | None |
| `__tests__/db/rls.test.ts:91` | A signed-in user cannot call `get_max_inspection_number` | None |
| `__tests__/db/rls.test.ts:99` | Anon cannot call `get_naturalness_distribution`, a signed-in user can | None |
| `__tests__/components/queries.report-writes.test.ts:380,419,447` | The read actions of [#251](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/251) refuse a signed-out and an unapproved caller. `getFormResponseById` refuses another user's report and an archived report, and answers the owner and an admin. `isSteward` checks only the signed-in user | None (`#251` in the suite name) |
| `__tests__/pages/UserEditSiteInspectionForm.test.tsx:641` | The edit-report page shows Access Denied when the server refuses the answers | None (`#251` in the test name) |
| `__tests__/lib/supabase-server.test.ts:18,25` | `createClient` writes refreshed session cookies, and does not throw when the response is already sent (the PDF job in `after()`) | None |

### Member number in Admin Accounts (F010h)

| [Issue #529](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/529) | Acceptance check | Test path (under `webapp/`) | Status |
| --- | --- | --- | --- |
| AT1 | The account row and email search result show the number for the linked person. Callers without approved admin access receive no account data. | `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/lib/admin-actions.test.ts`, `cypress/e2e/admin_account_member_number.cy.ts` | Pass (Jest). Cypress result pending. |
| AT2 | An account with no person link shows **No member number**. A failed lookup shows **Member number unavailable** and returns no partial member numbers. | `__tests__/app/v2/AccountsView.test.tsx`, `__tests__/lib/admin-actions.test.ts`, `cypress/e2e/admin_account_member_number.cy.ts` | Pass (Jest). Cypress result pending. |

The Cypress spec checks the linked number and the empty state at 320 CSS pixels using synthetic
accounts. It runs in the local-stack mode of the [E2E workflow](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/workflows/e2e.yaml).
Jest covers the unavailable lookup and access checks.

## 6 - Data and Places

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 6.0.1 | AT1 | A Site with a boundary in the KML is linked to it, with the same longitude and latitude values | `__tests__/lib/kmlImport.test.ts:205,214,253`, `__tests__/lib/kml-import-actions.test.ts:187`, `__tests__/db/site-boundary-links.test.ts:125` | Unit, DB | S | Yes | Pass | [#294](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/294) |
| US 6.0.1 | AT2 | A Site read from the database has a boundary link or no link | `__tests__/components/queries.disable.test.ts:64`, `__tests__/db/site-boundary-links.test.ts:143,155,166,176,189,198` | Unit, DB | S+F | Yes | Pass | [#294](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/294) |
| US 6.0.1 | AT3 | Each Site is linked or is on the list of Sites with no boundary for an Admin | `__tests__/lib/kml-import-actions.test.ts:375,387`, `__tests__/components/KmlImportModal.test.tsx:41,59` | Unit, Component | S+F | Yes | Pass | [#294](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/294), [#303](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/303) |
| US 6.0.1 | AT4 | The Unlinked filter shows only Sites with no boundary, and the Linked filter only Sites with one | `__tests__/lib/boundaryFilters.test.ts:223`, `__tests__/pages/AdminSites.test.tsx:107,132`, `__tests__/components/MapAreaFilters.test.tsx:35` | Unit, Page, Component | S | Yes | Pass | [#303](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/303) |
| US 6.0.1 | AT5 | The server refuses a Steward who calls the Admin import, and returns no list | `__tests__/lib/kml-import-actions.test.ts:143` | Unit | F | Yes | Pass | [#294](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/294) |
| US 6.0.2 | AT1 | An Admin creates a token with a name and an expiry date; it is shown once and only its hash is stored | `__tests__/app/api/v1/apiTokens.test.ts:106,121,127,134,156,172,180,193`, `__tests__/app/v2/ApiTokensView.test.tsx:70,91,110,121,132,231,241`, `cypress/e2e/api-tokens.cy.ts:15` (not run) | Unit, Component, E2E | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
| US 6.0.2 | AT2 | A token on `GET /api/v1/sites` gets the site list an Admin sees, with the personal fields set to null | `__tests__/app/api/v1/dataExport.test.ts:141,156,168,176,182,191,199,206`, `__tests__/app/api/v1/apiTokens.test.ts:421,438,448,456,468,474`, `__tests__/lib/apiV1Reports.test.ts:152,164`, `__tests__/middleware.test.ts:188,195,246,251` | Unit | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
| US 6.0.2 | AT3 | A token with a write method, or on a route that is not on the token allowlist, gets 403 and nothing changes | `__tests__/app/api/v1/apiTokens.test.ts:205,213,219,226,278,296,304,312,317,322`, `__tests__/middleware.test.ts:223,231` | Unit | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
| US 6.0.2 | AT4 | A revoked or expired token gets 401 on any `/api/v1` route | `__tests__/app/api/v1/apiTokens.test.ts:337,345,354,365,371,376,384,392,402`, `__tests__/middleware.test.ts:241` | Unit | S+F | Yes | Pass | Not merged (`feat/api-access-tokens`) |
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

### Sprint 5 API contract QA #575

Recorded November 24, 2026 (Edmonton time). See the [isolated fixtures and replay](sprint-5-qa-api-contracts.md).
Test paths are relative to `webapp/`. Jayden Ngo owns [#575](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/575)
and coordinates candidate retests after #574 verifies the integrated SHA.

| QA case | Check and observed result | Remaining dependency |
| --- | --- | --- |
| S5-PM-14 | #520 `__tests__/lib/personProfileActions.test.ts` passed. The action wrote only to the linked person, even when the input included a second person ID. | Jayden Ngo and the #520 owner to compare both saved rows with disposable signed-in sessions on the integrated build. |
| S5-PM-15 | #520 `__tests__/lib/personProfileActions.test.ts` passed. A Steward received `Only an admin can change other names.` and the mock recorded no write. | Jayden Ngo and the #520 owner to repeat with a real member session and verify the saved row. |
| S5-PM-54 | Local HTTP pass. `scripts/qa/api-token-smoke.mjs` created and revoked an Admin token, read the index and all 16 first pages with HTTP 200, then verified the revoked token returned HTTP 401. | #436 release smoke remains with the release team after deployment verification. |
| S5-GPX-06 | #534 local HTTP verification. All eight invalid visit variants returned HTTP 400 and inserted zero tracks. Four invalid input variants returned `formResponseId is required.`, which differs from the plan. | Abhinav Bhattarai, #534, to align the public response copy and repeat these four inputs. |
| S5-GPX-25 | #534 local HTTP pass. Invalid path and foreign-owner path returned HTTP 400 with the expected messages. Zero track rows. | Jayden Ngo to repeat on the integrated build. |
| S5-GPX-27 | #534 local HTTP pass. The route returned HTTP 200 with two same-site current visits, latest first. It excluded inactive, archived and other-site rows. `__tests__/components/queries.gpxTracks.test.ts` also passed. | Jayden Ngo to repeat on the integrated build. |
| S5-AST-12 | #535 `__tests__/app/api/v1/assets.test.ts` and `assetsRoute.test.ts` passed, including the HTTP 400 cross-site parent and HTTP 404 cross-site asset messages. | Jayden Ngo, #535/#585, to compare the actual asset rows on the migrated QA build. |
| S5-AST-18 | #535 `__tests__/app/api/v1/assetsRoute.test.ts` and `assets.test.ts` passed. Invalid JSON and empty patches returned HTTP 400 with the expected messages. Immutable IDs returned HTTP 400 without an RPC. | Jayden Ngo, #535/#585, to repeat unknown-field and immutable-field copy checks with the real route and compare the saved row. |
| S5-AST-19 | #535 `__tests__/app/api/v1/assets.test.ts` passed all five invalid IDs with HTTP 400 and no update RPC. | Jayden Ngo, #535/#585, to confirm exact response copy and saved state on the integrated build. |
| S5-AST-20 | #535 `__tests__/app/api/v1/assets.test.ts` passed supplied-field forwarding. The candidate adds `__tests__/db/site-assets.test.ts` for the actual unchanged metadata comparison. | Jayden Ngo, #535/#585, to run that database check with the asset RPC migration and capture before and after rows. |
| S5-DASH-15 | Local HTTP pass. `scripts/qa/api-token-smoke.mjs` verified HTTP 403 and `Sign in to use the report list filters.` for the token. The same request returned HTTP 200 for the signed-in Admin. | Jayden Ngo to repeat on the integrated build. |
| S5-OWN-15 | `__tests__/lib/admin-actions.test.ts` passed for Steward, signed-out and unapproved Admin. All returned an empty list before reading accounts, requests or person links. Approved Admin test still returns rows. | Jayden Ngo and the #537 owner to confirm with actual isolated role sessions. |
| S5-PDF-07 | #538 `__tests__/lib/pdfDataFetcher.test.ts` passed the active-only default and selected-disabled inclusion. The fixed local route accepted a mixed request with one disabled report at HTTP 202 and queued one job. | Jayden Ngo and the #538 owner to compare generated PDF content on the integrated build. |
| S5-PDF-13 | Local HTTP pass after the fix. Empty and unknown-only selections returned HTTP 400 with `Select at least one valid inspection.` and created zero jobs. `__tests__/app/api/pdf.test.ts` covers both, a lookup error, and an archived-only selection refused before job creation. | Jayden Ngo to repeat after the fix and #538 reach the integrated build, including a report archived after selection. |
| S5-ODOC-12 | Local HTTP pass. `scripts/qa/api-token-smoke.mjs` returned HTTP 404 and `Site not found.` for a missing site. The November 24 production run observed the corresponding missing-site page heading. | Jayden Ngo, #541/#590, to capture HTTP and heading together on the same verified build. |
| S5-ORG-18 | #541 local HTTP pass. Invalid ID returned HTTP 400, unknown ID returned HTTP 404, and the valid detail contained the archived site and `canManage: true`. `__tests__/app/api/v1/organizations.test.ts` also passed. | Jayden Ngo, #541/#590, to repeat on the integrated build. |
| S5-ORG-21 | #541 local HTTP verified malformed JSON and wrong name type returned HTTP 400. The unavailable rename function returned HTTP 503. All returned the expected messages and the name stayed unchanged. `__tests__/app/api/v1/organizations.test.ts` passed the missing-organization rename refusal. | Jayden Ngo, #541/#590, to repeat the missing-organization rename with the migration applied on the verified build. |
| S5-PRI-15 | `__tests__/lib/site-priority-actions.test.ts` passed the invalid ID refusal before a database call and the deleted ID refusal when the scoped update found no row. A valid Admin save still passes. | Jayden Ngo and the #550 owner to confirm no changed rows on an isolated database. |
| S5-ARC-17 | #556 `__tests__/components/queries.archive-report.test.ts` passed invalid-ID refusal before an RPC, and surfaces the already-archived database message. | Jayden Ngo and the #556 owner to compare the timestamp and note count after repeating the action on an isolated migrated database. |
| S5-ARC-20 | #556 `__tests__/components/queries.archive-report.test.ts` passed for number, object and array. Each was rejected before a privileged database call. | Jayden Ngo and the #556 owner to repeat with a signed-in Admin and verify the persisted report is unchanged. |
| S5-X-05 | `__tests__/lib/admin-actions.test.ts`, `site-priority-actions.test.ts`, and candidate route and archive Jest suites pass representative signed-out, lower-role and unapproved refusals before privileged access. | Jayden Ngo to inventory every changed server action on the integrated SHA and confirm denial and stored state for each with #572's isolated roles. |

## 7 - Inspections and Media

| US / issue | AT / check | Acceptance test or regression check (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 7.0.1 | AT1 | A Steward exports a PDF of their own SIR | `__tests__/app/api/pdf.test.ts:456`, `__tests__/components/SirPdfExportButton.test.tsx:32,41,84` | API, Component | S+F | Yes | Pass | - |
| US 7.0.1 | AT2 | A Steward's request for another person's SIR is refused | `__tests__/app/api/pdf.test.ts:490,503,529,541,552`, `__tests__/app/api/pdf-status.test.ts:146`, `__tests__/components/SirPdfExportButton.test.tsx:68` | API, Component | F | Yes | Pass | - |
| US 7.0.1 | AT3 | The PDF has the same answers and photos as the SIR page | `__tests__/lib/pdfRendering.test.ts`, `__tests__/lib/pdfDataFetcher.test.ts` | Integration, Unit | S+F | Yes | Pass. The rendered PDF contains the same answers, captions and JPEG bytes. A missing photo produces an omission notice. | - |
| US 7.0.3 | AT1 | The Admin dashboard shows active SIR counts by Site, steward name and Q42 reason, and the Q31 spread | `__tests__/components/queries.sir-summary.test.ts:109,138,155`, `__tests__/pages/AdminDashboard.test.tsx:109,153,164,236`, `cypress/e2e/admin_inspection_summary.cy.ts:26` | Unit, Page, E2E | S+F | Yes | Jest and local Chrome pass. Cypress spec pending. | [#445](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/445) |
| US 7.0.3 | AT2 | An inclusive date range recalculates every filtered-summary figure; the retained overview still covers all dates, including when the filter is empty or fails | `__tests__/components/queries.sir-summary.test.ts:197,206`, `__tests__/pages/AdminDashboard.test.tsx:174,204,219,250`, `cypress/e2e/admin_inspection_summary.cy.ts:43,72,90` | Unit, Page, E2E | S+F | Yes | Jest and local Chrome pass. Cypress spec pending. | [#445](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/445) |
| US 7.0.3 | AT3 | A direct Steward request for the summary is refused | `__tests__/components/queries.sir-summary.test.ts:216,225` | Unit | S+F | Yes | Pass | [#445](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/445) |
| US 7.0.5 | AT1 | A deleted image is gone from the site gallery and reports | `__tests__/pages/AdminGallery.test.tsx:200,215`, `__tests__/app/api/site-images-delete.test.ts:176,239,302`, `__tests__/components/DeleteImageButton.test.tsx:34,66` | Page, API, Component | S+F | Yes | Pass | - |
| US 7.0.5 | AT2 | Non-admins see no delete control and the server refuses them | `__tests__/app/api/site-images-delete.test.ts:102,117,132`, `__tests__/pages/SiteDetailsImageGallery.test.tsx:225` | API, Page | F | Yes | Pass | - |
| US 7.0.5 | AT3 | The S3 file of a deleted image is gone | `__tests__/app/api/site-images-delete.test.ts:176,194,214,227,403`, `__tests__/lib/s3Delete.test.ts:19` | API, Unit | S+F | Yes | Pass (Jest, mocked S3); live bucket check pending | - |
| US 7.0.5 | AT4 | A deactivated SIR keeps its S3 files | `__tests__/components/queries.archive-report.test.ts:223` | Unit | S | Yes | Pass | - |
| US 7.0.5 | AT5 | A rolled-back SIR submission removes its S3 files | `__tests__/components/queries.rollback.test.ts:67,90,102`, `__tests__/pages/FormSubmissionPrevention.test.tsx:428` | Unit, Page | S+F | Yes | Pass | - |
| US 7.0.6 | AT1 | An export of more than 50 SIRs has each selected SIR | `__tests__/app/api/pdf.test.ts:331`, `__tests__/lib/pdfDataFetcher.test.ts:554,568,592,602`, `__tests__/components/queries.exportPaging.test.ts:41,58,90,98` | API, Unit | S+F | Yes | Pass | - |
| US 7.0.6 | AT2 | Each exported SIR has the same answers as its page | `__tests__/components/queries.exportPaging.test.ts:106,153,167`, `__tests__/lib/pdfDataFetcher.test.ts:381,612` | Unit | S+F | Yes | Pass | - |
| US 7.0.6 | AT3 | A Steward's bulk export request is refused | `__tests__/app/api/pdf.test.ts:139,427,529,541` | API | F | Yes | Pass | - |
| US 7.0.6 | AT4 | A failed export leaves the stored SIRs unchanged | `__tests__/lib/processPdfJob.test.tsx:99` | Unit | F | Yes | Pass | - |
| US 7.0.7 | AT1 | Fields selected to hide are marked for the export | `__tests__/components/PdfExportModal.test.tsx:584,600,638` | Component | S | Yes | Pass | - |
| US 7.0.7 | AT2 | Hidden fields are absent and the other fields are present | `__tests__/lib/pdfDataFetcher.test.ts:344,403,412,420,796`, `__tests__/app/api/pdf.test.ts:698` | Unit, API | S+F | Yes | Pass | - |
| US 7.0.7 | AT3 | The stored answers stay after an export with hidden fields | `__tests__/lib/pdfDataFetcher.test.ts:359` | Unit | S | Yes | Pass | - |
| US 7.0.7 | AT4 | A Steward's export request with hidden fields is refused | `__tests__/app/api/pdf.test.ts:515` | API | F | Yes | Pass | - |
| US 7.0.7 | AT5 | With no hidden fields, the export has the full SIR | `__tests__/lib/pdfDataFetcher.test.ts:331,381` | Unit | S | Yes | Pass | - |
| US 7.0.8 | AT1 | The Admin confirms before a SIR is deleted | `__tests__/pages/ArchiveReportModal.test.tsx:31,55`, `__tests__/pages/AdminSiteDetails.test.tsx:1183`, `__tests__/pages/AdminReports.archived.test.tsx:117`, `__tests__/components/queries.archive-report.test.ts:88`, `cypress/e2e/archive_report.cy.ts:58` | Page, Unit, E2E | S+F | Yes | Pass | - |
| US 7.0.8 | AT2 | A deleted SIR is gone from the site and report lists | `__tests__/pages/AdminSiteDetails.test.tsx:1183,1197`, `__tests__/components/queries.reports.test.ts:109`, `__tests__/components/queries.archive-report.test.ts:188,199`, `cypress/e2e/archive_report.cy.ts:71` | Page, Unit, E2E | S+F | Yes | Pass | - |
| US 7.0.8 | AT3 | The images of a deleted SIR are no longer shown | `__tests__/components/queries.archive-report.test.ts:208,215,247`, `__tests__/app/api/gallery.test.ts:131`, `__tests__/app/api/site-images.test.ts:89`, `__tests__/app/api/sites-siteId-gallery.test.ts:104`, `__tests__/app/api/user-gallery-sir-upload.test.ts:207`, `cypress/e2e/archive_report.cy.ts:96` | Unit, API, E2E | S+F | Yes | Pass | - |
| US 7.0.8 | AT4 | A Steward's delete request is refused and the SIR stays | `__tests__/components/queries.archive-report.test.ts:60`, `__tests__/components/queries.rollback.test.ts:116,127,143`, `cypress/e2e/archive_report.cy.ts:118` | Unit, E2E | F | Yes | Pass | - |
| US 7.0.8 | AT5 | A failed delete shows an error and the SIR stays | `__tests__/pages/AdminReports.archived.test.tsx:149`, `__tests__/pages/ArchiveReportModal.test.tsx:75`, `__tests__/components/queries.archive-report.test.ts:278`, `cypress/e2e/archive_report.cy.ts:150` | Page, Unit, E2E | F | Yes | Pass | - |
| #366 | Bug fix | The PDF export opens in the native modal layer, stays open under React Strict Mode and closes when requested. Both footer buttons can be reached and used with the keyboard, including after an error. At 568 × 320, the full panel scrolls and both buttons remain reachable after `Failed to create export job`. Local test setup creates a missing Q42 fixture and keeps existing definitions. | `__tests__/components/PdfExportModal.test.tsx:207,238,256,276`, `__tests__/e2eSeed.test.ts`, `cypress/e2e/pdf_export_dialog.cy.ts:129` | Unit, Component, E2E | S+F | Issue #366; no story AT | Pass (Jest, Chromium fixture); Cypress rerun pending | - |
| #422 | Bug fix | Submission failures show an alert before rollback ends and keep the answers and draft. Retry waits for cleanup; a successful retry clears the alert and draft. | `__tests__/pages/FormSubmissionPrevention.test.tsx:493,517,725` | Page | S+F | Yes (`#422`) | Pass (local Jest); browser checks pending | - |

For PR #445, run the E2E workflow by hand before merge. Select the PR branch and leave the deployed
URL blank to use the disposable local stack. The dashboard test reads the SQL seed. The Site Picker
scroll test substitutes a long list of Sites and does not check the database seed.

Site Picker scroll fault [#459](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/459):
`cypress/e2e/v2_site_picker_scroll.cy.ts:109,114` checks mobile and desktop overflow and last-row
visibility. Browser execution is pending.

Notes:

- #366 is a standalone bug fix with no user story attached. The export story stays closed,
  with no new ATs. Component tests do not measure browser clipping. The Cypress spec checks
  desktop and phone widths, plus the error at 568 × 320. The short-screen case checks a real
  scroll range and user-scrollable overflow on the full panel, then checks that both footer
  buttons fit inside the panel and viewport and are not covered. It also checks keyboard
  focus on Cancel and Export PDF after the error. The export request is mocked so no PDF
  job is created. The spec is in `E2E_LOCAL_SPECS`. All 7 local Cypress
  tests passed on November 11, 2026, before the Strict Mode fix. The rerun is pending.
  A Next.js development fixture with mocked PDF responses passed in Chromium at 320 × 568,
  390 × 700, 1280 × 900 and 568 × 320 after the fix. It checked dialog layering, focus return,
  footer scrolling and retry after an error, and two Escape presses during a pending request.
  The Cypress checks cover dialog layering, footer bounds and hit targets, Escape, Tab order,
  keyboard retry and cancellation, focus return and full-panel scrolling after an error.
  After an error, the test starts from a known body control because disabling Export during
  the request can clear focus. This is a local browser result, not a production test run.
  The local E2E setup also has five mocked Jest checks for a missing Q42 fixture, repeated
  runs, unchanged existing definitions, a failed read and a failed insert. A reused local
  database can lack Q42 because the guarded SQL seed skips databases with other data.
- #422 tests cover duplicate inspection numbers (`23505`), failed answers, S3 uploads,
  attachments, slow rollback and failed rollback, plus successful retry. Supabase and S3 are mocked.
- 7.0.1 AT1: the PDF job (`processPdfJob`) is mocked in `pdf.test.ts` and
  `SirPdfExportButton.test.tsx`.
- 7.0.1 AT3: the test renders the classic SIR answers and gallery, then checks the text and JPEG
  bytes in a real PDF from the single-report data fetcher. Supabase and S3 use fixtures. The
  separate data tests cover WebP conversion and photos above the bulk export cap.
- 7.0.5 AT1: `AdminGallery.test.tsx` deletes an image in the admin gallery and checks that it
  leaves the gallery and that the other images stay. When the server refuses, the image stays. The
  other tests check the row delete and the `onDeleted` callback. `site-images-delete.test.ts`
  calls the DELETE route and then reads the response-scoped image list, the site gallery route and
  `getAttachmentsByResponseId` over the same rows. The deleted image is absent from all three.
- 7.0.5 AT3: the S3 client is mocked, as the repository rules require. The tests check the exact
  key, the successful cleanup, the cleanup warning after a failed S3 delete, and that the file
  is not deleted when the row delete fails. A live bucket check remains for the release run.
- 7.0.6: the 50-site cap was removed before Fall 2026, in commit `dde6ccb` (July 22, 2026, Winter
  2026 team). [PR #237](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/237) added paging, so the report and photo queries of an export
  read past the PostgREST limit of 1000 rows, and added the 7.0.6 tests. `getSitesByNames` is not
  paged, so one export can name at most 1000 sites.
- 7.0.6 AT1 and AT2, failure cases: when a later page of the report or photo query fails, the
  query throws instead of returning the pages it read (`queries.exportPaging.test.ts:90,98,106`),
  and `fetchReportData` throws, so no export is made from part of the data
  (`pdfDataFetcher.test.ts:568,592,602`). `processPdfJob.test.tsx:79` marks the job failed when
  `fetchReportData` throws.
- 7.0.6 AT2: `queries.exportPaging.test.ts` reads 51 reports with the site page query
  (`getFormResponsesBySite`) and with the bulk export query (`getFormResponsesForSiteIds`), and
  checks that the answers are equal. Both leave out archived and deactivated reports. The test
  compares the data, not the rendered PDF.
- 7.0.6 AT3: `pdf.test.ts:529,541` (a Steward asks for a site or multi-site export) are labelled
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
  missing or already archived report returns the database error (`queries.archive-report.test.ts:188,199`).
- 7.0.8 AT3: the gallery tests check that the attachment queries filter on
  `form_responses.archived_at is null`. `archive_report.cy.ts:96` reads the site gallery API of a
  local Supabase before and after the archive. Failure cases: a refused delete,
  or a delete of a missing or unarchived report, removes no S3 files
  (`queries.archive-report.test.ts:208,215`).

## Proof of concept (Sprint 4)

The stories and ATs are in the [proof of concept backlog](poc-backlog-polished.md).
[PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) merged them into
`sprint-4`. The `webapp-tests` check of PR #356 passed. The PR records a local Jest run of 2189
passed, 36 skipped and 0 failed. API tests call the `/api/v1` route handlers with a mocked
Supabase service client. Component tests render the v2 pages with mocked API calls.
US 10.0.1 is in review in [PR #428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428).

| US | AT | Acceptance test (short) | Test file(s) | Test type | S/F | Labelled in test name | Status | PR |
|---|---|---|---|---|---|---|---|---|
| US 8.0.2 | AT1 | A site saved with a name and the organization shows in the organization's site list | `__tests__/app/api/v1/orgSites.test.ts` (8.0.2 AT1), `__tests__/app/v2/OrgSitesPage.test.tsx` (8.0.2 AT1), `cypress/e2e/org_sites.cy.ts` | API, Component, E2E | S+F | Yes | Original browser AT1–AT3 passed in the November 13 local CI run; expanded cases not run | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452) |
| US 8.0.2 | AT2 | A created site keeps its details without a government ID | `__tests__/app/api/v1/orgSites.test.ts` (8.0.2 AT2), `cypress/e2e/org_sites.cy.ts` | API, E2E | S+F | Yes | Original browser AT1–AT3 passed in the November 13 local CI run; expanded cases not run | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452) |
| US 8.0.2 | AT3 | No name: no site is created and the name field is marked | `__tests__/app/v2/OrgSitesPage.test.tsx` (8.0.2 AT3), `cypress/e2e/org_sites.cy.ts` | Component, E2E | S+F | Yes | Original browser AT1–AT3 passed in the November 13 local CI run; expanded cases not run | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452) |
| US 8.0.3 | AT1 | A valid polygon shows a preview and can be saved | `__tests__/lib/poc/boundaryFile.test.ts:20,24,37`, `__tests__/app/v2/BoundaryUpload.test.tsx:50`, `__tests__/app/api/v1/orgSites.test.ts` (8.0.3 AT1), `cypress/e2e/org_boundary_upload.cy.ts` | Unit, Component, API, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/org_boundary_upload.cy.ts` 2 of 2 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453) |
| US 8.0.3 | AT2 | The map shows the saved site boundary and the protected area search finds it | `__tests__/app/api/v1/orgSites.test.ts` (8.0.3 AT2), `__tests__/app/api/v1/boundaries.test.ts` (8.0.3 AT2), `__tests__/app/v2/mapCanvas.test.tsx` (8.0.3 AT2), `cypress/e2e/org_boundary_upload.cy.ts` | API, Component, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/org_boundary_upload.cy.ts` 2 of 2 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#364](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/364), [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453) |
| US 8.0.3 | AT3 | A file that is not valid is refused with a reason and the old boundary stays | `__tests__/lib/poc/boundaryFile.test.ts:58`, `__tests__/app/v2/BoundaryUpload.test.tsx:63,73,81,91`, `__tests__/app/api/v1/orgSites.test.ts` (8.0.3 AT3), `cypress/e2e/org_boundary_upload.cy.ts` | Unit, Component, API, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/org_boundary_upload.cy.ts` 2 of 2 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453) |
| US 8.0.6 | AT1 | An asset added with its type and location shows in the site's asset list | `__tests__/app/api/v1/assets.test.ts:56,75`, `__tests__/app/v2/SiteAssets.test.tsx:53`, `cypress/e2e/org_assets.cy.ts` | API, Component, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/org_assets.cy.ts` 7 of 7 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#454](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/454). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 8.0.6 | AT2 | The gate shows its three signs and its lock status | `__tests__/app/api/v1/assets.test.ts:56,95,104`, `__tests__/app/v2/SiteAssets.test.tsx:39,74`, `cypress/e2e/org_assets.cy.ts` | API, Component, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/org_assets.cy.ts` 7 of 7 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#454](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/454). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 8.0.6 | AT3 | No asset type: the asset is refused and the type field is marked | `__tests__/app/v2/SiteAssets.test.tsx:93`, `cypress/e2e/org_assets.cy.ts` | Component, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/org_assets.cy.ts` 7 of 7 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#454](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/454). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.1 | AT1 | A standing inspection order with no end date is created, and a visit can be logged on it | `__tests__/app/api/v1/workOrders.test.ts:263,284,289`, `__tests__/app/api/conditions.test.ts:202,212`, `__tests__/app/v2/WorkOrdersPage.test.tsx:375,403` | API, Component | S+F | Yes | Pass | [#428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428) |
| US 10.0.1 | AT2 | Two visits on different days are on the open standing order, and it stays open | `__tests__/app/api/v1/workOrders.test.ts:304,327`, `__tests__/app/v2/WorkOrdersPage.test.tsx:415,441` | API, Component | S+F | Yes | Pass | [#428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428) |
| US 10.0.1 | AT3 | No site: no standing order is created and the site field is marked | `__tests__/app/api/v1/workOrders.test.ts:263,338`, `__tests__/app/v2/WorkOrdersPage.test.tsx:448,462` | API, Component | S+F | Yes | Pass | [#428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428) |
| US 10.0.2 | AT1 | A report with a pin, a severity and a photo is linked to the inspection | `__tests__/app/api/conditions.test.ts:47,63,180`, `__tests__/app/v2/SiteConditions.test.tsx:73,94`, `cypress/e2e/condition_reporting.cy.ts` | API, Component, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/condition_reporting.cy.ts` 5 of 5 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#455](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/455). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.2 | AT2 | Two reports of one inspection show as separate pins | `__tests__/app/api/conditions.test.ts:71`, `__tests__/app/v2/SiteConditions.test.tsx:106`, `cypress/e2e/condition_reporting.cy.ts` | API, Component, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/condition_reporting.cy.ts` 5 of 5 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#455](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/455). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.2 | AT3 | A failed photo upload is shown and the report is not saved | `__tests__/app/api/conditions.test.ts:114,194`, `__tests__/app/v2/SiteConditions.test.tsx:132`, `cypress/e2e/condition_reporting.cy.ts` | API, Component, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/condition_reporting.cy.ts` 5 of 5 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#455](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/455). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.3 | AT1 | A filter by site, severity or status shows the matching conditions with pin, photo and status | `__tests__/app/api/v1/orgConditions.test.ts:67,96,112`, `__tests__/app/v2/OrgConditionsPage.test.tsx:54,78,174`, `cypress/e2e/condition_review.cy.ts` | API, Component, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/condition_review.cy.ts` 5 of 5 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#456](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/456). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.3 | AT2 | A new condition gets a severity and moves to Reviewed | `__tests__/app/api/v1/orgConditions.test.ts:122`, `__tests__/app/v2/OrgConditionsPage.test.tsx:85`, `cypress/e2e/condition_review.cy.ts` | API, Component, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/condition_review.cy.ts` 5 of 5 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#456](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/456). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.3 | AT3 | A Resolved condition cannot move back, and its status stays | `__tests__/app/api/v1/orgConditions.test.ts:147,156,169`, `__tests__/app/v2/OrgConditionsPage.test.tsx:118,129`, `cypress/e2e/condition_review.cy.ts` | API, Component, E2E | S+F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/condition_review.cy.ts` 5 of 5 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#456](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/456). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) |
| US 10.0.3 | AT1–AT3 | Reviews can save severity and mark a condition Reviewed. Linking to a work order sets In work order. The review endpoint refuses that status without changing the condition. The list still shows and filters by that status. | `__tests__/app/api/v1/orgConditions.test.ts`, `__tests__/app/v2/OrgConditionsPage.test.tsx` | API, Component | S+F | Yes | Pass (local Jest with fixtures) | [#605 F64](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/605) |
| US 10.0.4 | AT1 | A work order shows what to do, where, the target date, the hours and the skills | `__tests__/app/api/v1/workOrders.test.ts:79,130,136,159,165`, `__tests__/app/v2/WorkOrdersPage.test.tsx` (10.0.4 AT1), `cypress/e2e/work_order_creation.cy.ts` | API, Component, Browser | S+F | Yes | Pass (API, component); browser run pending | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#457](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/457) |
| US 10.0.4 | AT2 | A linked condition shows on the order, and the condition shows the link | `__tests__/app/api/v1/workOrders.test.ts:166,178,210,219`, `__tests__/db/work-order-atomic.test.ts` (#682), `__tests__/app/v2/WorkOrdersPage.test.tsx` (10.0.4 AT2), `__tests__/app/v2/OrgConditionsPage.test.tsx:138`, `cypress/e2e/work_order_creation.cy.ts` | API, Component, Browser | S+F | Yes | Pass (API, component); browser run pending | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#457](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/457) |
| US 10.0.4 | AT3 | A target date in the past is refused | `__tests__/app/api/v1/workOrders.test.ts:111,124`, `__tests__/app/v2/WorkOrdersPage.test.tsx` (10.0.4 AT3), `cypress/e2e/work_order_creation.cy.ts` | API, Component, Browser | F | Yes | Pass (API, component); browser run pending | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#457](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/457) |
| US 10.0.4 | #686 | Edit an education order with a blank date. An API edit can keep or clear a saved date. An invalid date or a repair edit without a date is refused. | `__tests__/app/api/v1/workOrderAssignments.test.ts`, `__tests__/app/v2/WorkOrdersPage.test.tsx` | API, Component | S+F | Yes | Pass (local Jest). Browser retest pending. | This PR |
| US 10.0.5 | AT1 | One work order has both tasks with their pins and photos | `__tests__/app/v2/WorkOrdersPage.test.tsx` (10.0.5 AT1, AT2), `cypress/e2e/work_order_combine_conditions.cy.ts` | Component, Browser | S | Yes | Pass for the Cypress checks. Local automated browser run, November 27, 2026: `cypress/e2e/work_order_combine_conditions.cy.ts` 2 of 2 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458). The Cypress checks cover visible image elements, signed storage URLs and an image content type. Browser photo decoding is not checked. | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458), [PR #615](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/615) |
| US 10.0.5 | AT2 | Both conditions link to the same order, and no second order is made | `__tests__/app/v2/WorkOrdersPage.test.tsx` (10.0.5 AT1, AT2), `cypress/e2e/work_order_combine_conditions.cy.ts` | Component, Browser | S | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/work_order_combine_conditions.cy.ts` 2 of 2 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458) |
| US 10.0.5 | AT3 | Conditions from two sites cannot be combined, and the message says why | `__tests__/app/api/v1/workOrders.test.ts:204`, `__tests__/app/v2/OrgConditionsPage.test.tsx:156`, `cypress/e2e/work_order_combine_conditions.cy.ts` | API, Component, Browser | F | Yes | Pass. Local automated browser run, November 27, 2026: `cypress/e2e/work_order_combine_conditions.cy.ts` 2 of 2 passing on `sprint-5` at `a1b9c2ec` (Cypress 15.19.0, Electron headless, local Supabase and storage, `scripts/e2e_seed.js` fixtures). Recorded under [#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458). | [#356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356), [#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458) |
| US 9.0.4 | AT1 | Add separate types and pick them for a role | `__tests__/app/api/v1/certificationTypes.test.ts`, `__tests__/app/v2/CertificationTypesPage.test.tsx`, `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/ScheduleWorkPartyPage.test.tsx` | API, Component, Browser | S+F | Yes | Pass. Local browser check, November 17, 2026: the seed admin added Chainsaw Level 3 and Standard First Aid, then scheduled a work party with them on Chainsaw Operator and First Aider; the database stored both on their roles | [#406](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/406), [#400](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/400) |

| US 9.0.4 | AT2 | Edit a type's description and issuer | `__tests__/app/api/v1/certificationTypes.test.ts`, `__tests__/app/v2/CertificationTypesPage.test.tsx` | Unit, Component | S+F | Yes | Pass | [#406](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/406) |
| US 9.0.4 | AT3 | Refuse a duplicate name in the organization | `__tests__/app/api/v1/certificationTypes.test.ts`, `__tests__/app/v2/CertificationTypesPage.test.tsx`, `__tests__/db/certification-types.test.ts` | Unit, Component, DB | S+F | Yes | Pass | [#406](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/406) |
| US 9.0.6 | AT1 | Upload proof and dates; show Waiting for review; modal, preview and confirmed-delete follow-ups | `__tests__/app/api/v1/certificates.test.ts`, `__tests__/app/v2/Certificates.test.tsx`, `__tests__/app/v2/CertificationTypesPage.test.tsx`, `__tests__/app/v2/profileHistory.test.tsx`, `__tests__/db/certificates.test.ts`, `__tests__/scripts/localOrganizationAdmin.test.ts`, `__tests__/lib/certificatePreviewClient.test.ts` | API, Component, DB | S+F | Yes | Pass (Jest); merged into `sprint-4` in [#499](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/499) on November 16 | [Upload API](api-documentation.md#certificate-uploads-us-906) |
| US 9.0.6 | AT2 | A renewal is a new entry; keep the old approval | `__tests__/app/api/v1/certificates.test.ts`, `__tests__/app/v2/Certificates.test.tsx`, `__tests__/db/certificates.test.ts` | API, Component, DB | S+F | Yes | Pass (Jest); merged into `sprint-4` in [#499](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/499) on November 16 | [Upload API](api-documentation.md#certificate-uploads-us-906) |
| US 9.0.6 | AT3 | Refuse expiry before issue; enforce the saved expiry rule | `__tests__/app/api/v1/certificates.test.ts`, `__tests__/app/v2/Certificates.test.tsx`, `__tests__/db/certificates.test.ts` | API, Component, DB | S+F | Yes | Pass (Jest); merged into `sprint-4` in [#499](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/499) on November 16 | [Upload API](api-documentation.md#certificate-uploads-us-906) |
| US 9.0.7 | AT1 | Approve a pending certificate; show reviewer, time and expiry; share the review dialog; save with one checked database call and immediate busy text | `__tests__/app/api/v1/certificateReviews.test.ts`, `__tests__/app/v2/CertificateReviews.test.tsx`, `__tests__/lib/certificatePreviewClient.test.ts`, `__tests__/db/certificates.test.ts` | API, Component, DB | S+F | Yes | Pass (Jest); merged into `sprint-4` in [#499](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/499) on November 16 | [Review API](api-documentation.md#certificate-review-us-907) |
| US 9.0.7 | AT2 | Require a rejection reason; show it to the owner; exclude rejected proof from role eligibility | `__tests__/app/api/v1/certificateReviews.test.ts`, `__tests__/app/v2/CertificateReviews.test.tsx`, `__tests__/db/certificates.test.ts` | API, Component, DB | S+F | Yes | Pass (Jest); merged into `sprint-4` in [#499](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/499) on November 16 | [Review API](api-documentation.md#certificate-review-us-907) |
| US 9.0.7 | AT3 | Block approval and name a missing required expiry date; allow no expiry for optional types | `__tests__/app/api/v1/certificateReviews.test.ts`, `__tests__/app/v2/CertificateReviews.test.tsx`, `__tests__/db/certificates.test.ts` | API, Component, DB | S+F | Yes | Pass (Jest); merged into `sprint-4` in [#499](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/499) on November 16 | [Review API](api-documentation.md#certificate-review-us-907) |
| US 11.0.1 | AT1 | Save and show the start, end, meeting point and briefing. Refuse missing details, an unavailable order, a caller without access or a second party on the same Edmonton date. | `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/ScheduleWorkPartyPage.test.tsx`, `__tests__/app/v2/WorkOrdersPage.test.tsx`, `__tests__/db/work-parties.test.ts`, `cypress/e2e/work_party_schedule.cy.ts` | API, Component, DB, E2E | S+F | Yes | Pass with fixtures and local database. Local Chrome pass. Cypress spec pending. | [#484](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/484) |
| US 11.0.1 | AT2 | Show the four roles, open spots and required certificates. Refuse invalid spots, a missing First Aider or a certificate type from another organization. | `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/ScheduleWorkPartyPage.test.tsx`, `__tests__/app/v2/WorkClockPage.test.tsx`, `cypress/e2e/work_party_schedule.cy.ts` | API, Component, E2E | S+F | Yes | Pass with fixtures. Local Chrome pass. Cypress spec pending. | [#400](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/400) |
| US 11.0.1 | AT3 | Accept a later end. Refuse an equal or earlier end and mark the End field. | `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/ScheduleWorkPartyPage.test.tsx`, `cypress/e2e/work_party_schedule.cy.ts` | API, Component, E2E | S+F | Yes | Pass with fixtures. Local Chrome pass. Cypress spec pending. | [#400](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/400) |
| US 11.0.1 | #677 | Show the scheduling-access hint next to open repair orders if the work party table is available and a membership read finds no rows. Hide the hint if a table is missing, the availability check fails, or the caller has membership. A steward gets 403 before a membership read. | `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/WorkOrdersPage.test.tsx` | API, Component | S+F | Yes | Pass (local Jest with mocked data). Browser retest pending. | [#677](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/677) |
| US 11.0.2 | AT1 | Sign up with an approved, valid certificate | `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/workPartySignup.test.tsx`, `__tests__/db/work-parties-signup.test.ts`, `__tests__/lib/poc/workPartyCertification.test.ts` | Unit, API, Component, DB | S+F | Yes | Pass (Jest and local database, November 17, 2026). PoC browser check pending. | [#511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) |
| US 11.0.2 | AT2 | Refuse a missing, expired or unapproved certificate and name it | `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/workPartySignup.test.tsx`, `__tests__/db/work-parties-signup.test.ts`, `__tests__/lib/poc/workPartyCertification.test.ts` | Unit, API, Component, DB | F | Yes | Pass (Jest and local database, November 17, 2026). PoC browser check pending. | [#511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) |
| US 11.0.2 | AT3 | Hold two qualified roles | `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/workPartySignup.test.tsx`, `__tests__/db/work-parties-signup.test.ts`, `__tests__/lib/poc/workPartyCertification.test.ts` | Unit, API, Component, DB | S | Yes | Pass (Jest and local database, November 17, 2026). PoC browser check pending. | [#511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) |
| US 11.0.2 | AT4 | Refuse sign-up to a full role | `__tests__/app/api/v1/workParties.test.ts`, `__tests__/app/v2/workPartySignup.test.tsx`, `__tests__/db/work-parties-signup.test.ts` (includes a race on the last spot) | API, Component, DB | F | Yes | Pass (Jest and local database, November 17, 2026). PoC browser check pending. | [#511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) |
| US 11.0.3 | AT1 | A clock-in at 10:15 and a clock-out at 11:45 save one 90-minute entry; all entry pages count toward the total, fresh data shows it, and a closed order, an archived or inactive site, a missing clock or a failed entry page is refused. [#683](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/683) also refuses a new clock without a person link and keeps clock-out available | `__tests__/app/api/v1/workClock.test.ts` (AT1), `__tests__/app/v2/WorkClockPage.test.tsx` (AT1) | API, Component | S+F | Yes | Pass | [#429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429) |
| US 11.0.3 | AT2 | The entry has no role, so two roles on one work party cannot make two entries; a race on the unique index returns the open entry | `__tests__/db/work-parties-signup.test.ts` (11.0.3 AT2), `__tests__/app/api/v1/workClock.test.ts` (AT2) | API, DB | S+F | Yes | Pass: a volunteer who holds two roles gets one open clock entry (local database, November 17, 2026) | [#429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429), [#511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) |
| US 11.0.3 | AT3 | A second clock-in returns the running entry, inserts nothing and shows the running clock; fresh data replaces a cached clock and keeps keyboard focus, and a running entry past the first 1000 entries is found | `__tests__/app/api/v1/workClock.test.ts` (AT3), `__tests__/app/v2/WorkClockPage.test.tsx` (AT3) | API, Component | S+F | Yes | Pass | [#429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429) |
| US 11.0.3 | AT4 | A failed clock-out answers 500 and the page says "The time was not saved." and keeps the running clock | `__tests__/app/api/v1/workClock.test.ts` (AT4), `__tests__/app/v2/WorkClockPage.test.tsx` (AT4) | API, Component | S+F | Yes | Pass | [#429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429) |
| US 11.0.4 | AT1 | Check off the tasks and add an after photo; the order shows each task done, the photo and the time. A report without a photo, or with a key for a missing file, is refused. Other people's report details stay private. | `__tests__/app/api/v1/workOrderAssignments.test.ts` (report done, no photo, missing file), `__tests__/app/api/v1/workClock.test.ts` (names only), `__tests__/app/v2/WorkClockPage.test.tsx` (photo required), `cypress/e2e/work_order_completion.cy.ts` | API, Component, E2E | S+F | Yes | Jest and local Chrome pass. Cypress spec pending. | [#496](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/496) |
| US 11.0.4 | AT2 | Close with all tasks done and a stored photo; the order is completed and both conditions show Resolved with the after photo. A close with no report, an unchecked task or a missing photo is refused, and a failed write leaves the order open. | `__tests__/app/api/v1/workOrderAssignments.test.ts` (close, no report, unchecked task, missing photo, failed write), `__tests__/app/api/conditions.test.ts` and `__tests__/app/api/v1/orgConditions.test.ts` (resolved photo), `__tests__/app/v2/OrgConditionsPage.test.tsx` (link), `cypress/e2e/work_order_completion.cy.ts` | API, Component, E2E | S+F | Yes | Jest and local Chrome pass. Cypress spec pending. | [#496](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/496) |
| US 11.0.4 | AT3 | A volunteer is still clocked in; the close is blocked and the message names the volunteer. Closure succeeds after clock-out. A simultaneous clock-in cannot pass the lock, and a removed assignee keeps clock-out. | `__tests__/app/api/v1/workOrderAssignments.test.ts` (close refused, concurrent close), `__tests__/app/api/v1/workClock.test.ts` (clock-out after assignment removal), `cypress/e2e/work_order_completion.cy.ts` | API, E2E | S+F | Yes | Jest and local Chrome pass. Cypress spec pending. | [#496](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/496) |
| US 11.0.4 | #684 | The first press opens a confirmation with the unreported count and sends no request. Cancel leaves the order open. Confirm sends the close request and shows any refusal in the dialog. | `__tests__/app/v2/WorkOrdersPage.test.tsx` | Component | S+F | Yes | Pass (local Jest). Browser retest pending. | This PR |
| US 13.0.1 | AT1 | A volunteer's 90 and 30 minutes across two orders total 2 hours in separate rows. A shift that crosses the range end counts in full if it starts in range. An empty range shows zero. | `__tests__/app/api/v1/volunteerHours.test.ts` (AT1), `__tests__/app/v2/VolunteerHoursPage.test.tsx` (AT1) | API, Component | S+F | Yes | Pass | This PR |
| US 13.0.1 | AT2 | A running clock started in the range shows elapsed minutes separately. After clock-out, rerun the report to include that shift in the total. A 403 or 500 shows an error and hides the old results. | `__tests__/app/api/v1/volunteerHours.test.ts` (AT2), `__tests__/app/v2/VolunteerHoursPage.test.tsx` (AT2) | API, Component | S+F | Yes | Pass | This PR |
| US 13.0.1 | AT3 | Missing, invalid or reversed dates are refused. A corrected range or a single Edmonton day is accepted. | `__tests__/app/api/v1/volunteerHours.test.ts` (AT3), `__tests__/app/v2/VolunteerHoursPage.test.tsx` (AT3) | API, Component | S+F | Yes | Pass | This PR |
| US 13.0.1 | #676 | Two logins for one person total into one row per work order. Separate people with the same name and unlinked logins keep separate rows. | `__tests__/app/api/v1/volunteerHours.test.ts` | API | S+F | Yes | Pass (local Jest) | This PR |

### Sprint 5 site asset QA (#585)

The November 24, 2026 results use the disposable candidate described in the
[fixture and evidence record](sprint-5-qa-site-asset-fixtures.md).
Component and route test paths below are from candidate
[#535](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/535). Jayden Ngo owns the
remaining browser checks on the integrated QA build.

| QA case | Evidence | Candidate result and remaining dependency |
| --- | --- | --- |
| S5-AST-01 | Local Chrome and `webapp/scripts/qa/sprint-5-site-assets.mjs` | Parent and child loaded in the tree and Admin could see Add asset and Edit. |
| S5-AST-02 | Local Chrome and `webapp/scripts/qa/sprint-5-site-assets.mjs` | The form closed and showed Asset saved. Name, ownership, lock and notes persisted after browser reload and a fresh API read. |
| S5-AST-03 | Local Chrome and `webapp/scripts/qa/sprint-5-site-assets.mjs` | The sign moved from the gate to the alternate parent in the tree. The API read confirmed the new parent and preserved the child’s other fields. |
| S5-AST-04 | Local Chrome and `webapp/scripts/qa/sprint-5-site-assets.mjs` | **Partial.** The detached asset kept its Type. Coordinates and parent became null. The stored Name and Notes became empty strings. The merged schema keeps `name` and `notes` as `not null` and the API trims cleared text, so the case stays partial against the plan’s null-text wording. Jayden Ngo and the organization owner need to reconcile the plan wording with the schema. |
| S5-AST-05 | Local Chrome and existing `webapp/cypress/e2e/org_assets.cy.ts` | Both unchanged and reverted edits kept the form open, showed No changes to save and sent no PATCH in Chrome. |
| S5-AST-06 | Local Chrome and `webapp/__tests__/app/v2/SiteAssets.test.tsx` | Cancelling Edit preserved the row and sent no write. Add opened with clean fields and closed on Cancel. |
| S5-AST-07 | Local Chrome and `webapp/scripts/qa/sprint-5-site-assets.mjs` | Chrome showed a marked Type field and its message. The API returned HTTP 400 for each of the five invalid values, with the expected message and no saved change. |
| S5-AST-08 | Local Chrome and `webapp/scripts/qa/sprint-5-site-assets.mjs` | Chrome marked the field invalid for an incomplete pair, either out-of-range coordinate or text, and sent no PATCH. The API checks assert the individual range messages. |
| S5-AST-09 | Local Chrome and `webapp/__tests__/app/v2/SiteAssets.test.tsx` | Allowed location populated both fields to six decimal places. Denied permission showed Your location could not be read. |
| S5-AST-10 | Local Chrome and `webapp/__tests__/app/v2/SiteAssets.test.tsx` | The tree excluded self and descendants from the available choices. Chrome showed the standalone default and kept the child’s saved parent available. |
| S5-AST-11 | `webapp/scripts/qa/sprint-5-site-assets.mjs`, `webapp/__tests__/db/site-assets.test.ts` | The November 24 HTTP smoke refused a descendant parent and observed no cycle after two requests. On November 25, PostgreSQL reported that the competing edit was waiting on the first transaction. After the first parent edit committed, the second was refused and only the first change remained. |
| S5-AST-14 | Local Chrome and `webapp/__tests__/app/v2/SiteAssets.test.tsx` | Two immediate clicks sent one PATCH. Save and Cancel were disabled until the response. |
| S5-AST-16 | Local Chrome and `webapp/__tests__/app/v2/SiteAssets.test.tsx` | Chrome showed Lock for a gate and hid it for a non-gate without a saved lock. A type change cleared the draft. The candidate component test also preserved a lock already saved on a non-gate. |
| S5-AST-17 | Local Chrome and `webapp/__tests__/app/v2/SiteAssets.test.tsx` | Replacing 53 with a space-padded equivalent showed No changes to save and sent no PATCH in Chrome. The formatting-only case `(#365 AT1) shows a neutral message for an edit that is formatting only` passed in the component test. |

The candidate result is 13 pass and 1 partial. S5-AST-04 is the partial case.

### Proof of concept coverage notes

- The API and component tests from PR #356 use mocks. The
  [browser test tasks](project-management.md#poc-browser-test-tasks) track one open check per story.
  Run those checks with the PoC migration and fixtures in a test Supabase.
- 10.0.4 and 10.0.5: `cypress/e2e/work_order_creation.cy.ts` and
  `cypress/e2e/work_order_combine_conditions.cy.ts` run the browser checks for #457 and #458.
  `scripts/e2e_seed.js` creates the North gate asset and five reported conditions with pins.
  It uploads `cypress/fixtures/test-image.jpg` to separate paths in the `site-condition-photos`
  bucket for the fallen tree and the missing sign. The US 10.0.5 AT1 row above records the photo
  checks. Each spec has its own conditions and calculates its target date from the
  day of the run. Run the seed before the specs. Both specs require a local app and Supabase.
  A human still needs to run the browser checks and record the results here.
- 8.0.2: the local-stack Cypress spec checks the selected organization's list, opens the saved site
  again without a government ID, and checks that a blank name leaves the list as it was. The browser
  result is pending. The AT2 Jest test reads the site back and checks that a failed read returns an error.
- 8.0.3 AT2: the Jest tests use mocks to check the saved link, the returned geometry and the map
  highlight. The local E2E spec opens the main map, checks the coordinates in the response and
  finds the boundary in the protected area search. The browser result is pending.
- 8.0.3: the upload also reads KML (`boundaryFile.test.ts:37`). US 8.0.4 (KML) has no rows of its own.
- 10.0.2: the story and AT labels are split between the `describe` name (`(US 10.0.2)`) and the
  test name (`(AT1)`).
- 10.0.1: the merged UI tests in [PR #428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428)
  name the story and the AT in the test name.
- 10.0.1: there is no Cypress test for the standing work order flow.
- 11.0.1: the scheduling flow passed in local Chrome with the Sprint 4 migrations. The browser
  check saves the party, reloads the order, checks four role counts and refuses equal or earlier
  end times. The [work party database test](proposed-work-party-schema.md) checks duplicate dates.
- 11.0.3 AT2 passed on isolated PostgreSQL at `9da2055`. With two roles the user gets one open
  entry and a second insert is refused. The route tests also check a repeated clock-in. A
  complete browser start and stop for a volunteer holding two roles remains open.
- 11.0.4: local Chrome verified the flow in PR #496 against an isolated Supabase. An assigned
  volunteer files the report. An admin sees both completed tasks, the report time and the photo.
  The order remains open while the volunteer has a running clock. After clock-out, the admin
  closes the order and both conditions link to the uploaded photo. The Cypress spec is registered
  only for the local E2E stack.
- 13.0.1: Cypress was omitted. The API and component tests use fixture shifts and open clocks.
  A browser check with actual shifts needs the PoC time-entry migration and test work orders.

- 9.0.4: the API and page tests mock the database. AT3 has a server check that ignores letter case
  before the insert, and `__tests__/db/certification-types.test.ts` checks the unique index of the PoC
  migration `20261110010000_create_certification_types.sql` on a local Supabase. For AT1,
  `__tests__/app/v2/ScheduleWorkPartyPage.test.tsx` opens the scheduler before adding a type,
  returns to the same work order, and selects the newly saved type for a role. A browser run for
  the certification types page remains open. See the [schema notes](proposed-certification-schema.md).
- 11.0.2 adds a role endpoint, UI and database migration in PR #511. The function checks the
  certificate on the party date and reserves capacity in one transaction. The helper tests
  cover eligibility rules. The labelled database tests cover a saved role, two roles,
  refusals and a race for the last spot. The client date-rule confirmation remains open.
- 11.0.2 sign-up: an assigned-only work order is refused unless the caller's person is on its
  assignment list (`__tests__/db/work-parties-signup.test.ts`). The work party lists read an
  aggregate count and the caller's own rows, so a role with more than 1,000 sign-ups keeps the
  correct open spots and held state.
- 11.0.2 AT4: the work party and PDF job database suites use the same loopback guard. The Jest
  regression in `__tests__/db/work-parties-signup.test.ts` checks that a fragment with a
  `hostaddr` override is refused before `psql` starts.

### Sprint 5 work order QA (#586)

Results from November 24, 2026. Jayden Ngo owns the remaining checks below, as the
[#586 assignee](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/586).
The [execution record](sprint-5-qa-work-order-fixtures.md) gives the exact candidate SHAs and
commands. Test paths in this table start at `webapp/`. A component pass uses mock responses.

| Case | Test and dated result | Remaining dependency |
| --- | --- | --- |
| S5-AST-23 | Pass in the #535 component test `__tests__/app/v2/WorkOrdersPage.test.tsx`. The isolated `scripts/qa/sprint-5-work-orders.mjs` also read seeded open, closed and combined orders. | Verify all three labels in the browser on the integrated build. |
| S5-AST-24 | Pass in the #535 component test `__tests__/app/v2/WorkOrdersPage.test.tsx` for status filters. | Verify filter membership for the seeded orders in the browser. |
| S5-AST-25 | API and database pass in `scripts/qa/sprint-5-work-orders.mjs`. Close resolved both conditions with the stored after photo and removed the order from the volunteer API. The #535 component test checked the Completed label and refresh calls. | Verify controls and refreshed views in the integrated browser. |
| S5-AST-26 | API pass in `scripts/qa/sprint-5-work-orders.mjs`. Reopen kept the existing links, reset the assignment and restored volunteer visibility. The #535 component test checked the Open label and refresh calls. | Verify refresh in the integrated browser. |
| S5-AST-27 | API pass in `scripts/qa/sprint-5-work-orders.mjs` for clocked-in and already-closed refusal and two concurrent reopens with one HTTP 409. | Confirm exact stale-reopen copy and enabled controls in two browser tabs. |
| S5-AST-28 | Partial in `scripts/qa/sprint-5-work-orders.mjs`. The fixture creates assignments in the reported and confirmed states and orders with no assignment. The script reads the reported-done photo and the reopened assignment, not the three completion texts. | Verify the three completion texts in the integrated browser. |
| S5-AST-30 | Partial in `scripts/qa/sprint-5-work-orders.mjs` and #535 `__tests__/app/v2/WorkOrdersPage.test.tsx`. Combined status, label and close refusal verified. | Verify the browser has no close or reopen control for Combined. |
| S5-WO-01 | Partial. #542 `__tests__/app/v2/WorkOrdersPage.test.tsx` checked that the selected conditions arrive in the form from its URL. | Run the source-page selection and navigation in `cypress/e2e/work_order_combine_conditions.cy.ts` on the seeded site. |
| S5-WO-02 | API pass in `scripts/qa/sprint-5-work-orders.mjs`. Both IDs were in the order returned by the subsequent list read. | Verify save feedback and the conditions-page labels in the browser. |
| S5-WO-06 | Pass in the #542 component test `__tests__/app/v2/WorkOrdersPage.test.tsx`. The invalid selection blocks save and is removed without losing the valid selection. | Repeat with a condition that changes while the first form is open in the browser. |
| S5-WO-09 | Partial in `scripts/qa/sprint-5-work-orders.mjs`. HTTP 400 returned the one-site rule and saved no order. The message named the condition ID, with neither site name. | Confirm the expected copy or align it in the integration before accepting the full case. |
| S5-WO-10 | API pass in `scripts/qa/sprint-5-work-orders.mjs`. Resolved, linked and missing conditions returned HTTP 400 with the expected reason. No order was added. | Repeat on the final QA SHA. |
| S5-WO-11 | API and database pass on the #542 candidate on November 25 in `scripts/qa/sprint-5-work-orders.mjs`. The runner asserted HTTP 409 and its conflict message, read both winning links back from the order list, and checked the losing condition kept its reviewed status and null order link. An HTTP 400 already-linked refusal is logged as S5-WO-10 only. | Repeat the two-tab workflow on the integrated candidate. |
| S5-WO-12 | API validation passes in `scripts/qa/sprint-5-work-orders.mjs`. Candidate `__tests__/app/v2/WorkOrdersPage.test.tsx` covers missing site/title and negative hours. | Verify the past-date message and retained draft in one browser session. |
| S5-WO-13 | API pass in `scripts/qa/sprint-5-work-orders.mjs` for a standing order with a repair field. | Verify condition and repair-field clearing when switching order types in the browser. |
| S5-WO-14 | Unverified in the browser. `supabase/fixtures/sprint-5-work-orders.sql` supplies the separate sites, gate and selected conditions. | Change sites in a populated draft and check that the asset, conditions and site error clear. |
| S5-WO-15 | Partial in `scripts/qa/sprint-5-work-orders.mjs`. A duplicate ID was removed. A 51-ID request returned HTTP 400 and wrote nothing. | Verify invalid URL values and the form limit. Confirm the plan describes rejection for a 51-ID request. |
| S5-WO-16 | API pass in `scripts/qa/sprint-5-work-orders.mjs`. #542 `__tests__/app/v2/WorkOrdersPage.test.tsx` checks standing order creation, feedback and clearing. | Verify the form state in the integrated browser. |
| S5-WO-20 | Blocked on the human local browser pass. The [QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md#L907) names the browser evidence. | Record the human work-order, map-filter and site-picker runs with the integrated candidate SHA. |

### Work order save and reopen in one transaction (#682, replaces the #637 and #605 F65 cleanup)

| Check | Test and scope |
| --- | --- |
| US 10.0.4 AT2, partial link | `webapp/__tests__/db/work-order-atomic.test.ts` runs `create_work_order` on the local database in a rolled-back transaction. Success: the order is saved and both conditions are `in_work_order`. Failure: a condition at another site, or a forced failure of the condition update, saves no order and leaves every condition unchanged. `sitePhotoWrites.test.ts` and `workOrders.test.ts` check that the route maps the database errors to 409, 400 and 500 and makes no cleanup writes. |
| #682 reopen | The same database suite runs `reopen_work_order`. Success: the order is open and the confirmed assignment is `assigned`. Failure: a forced failure of the order update keeps the order closed and the assignment `confirmed`, and an open order is refused with `PT409`. `workOrderAssignments.test.ts` checks the route calls the function once and writes nothing itself. |

### Sites list centre without the geometry (#602, F39)

| Check | Test and scope |
| --- | --- |
| Same centre as the map | `webapp/__tests__/db/protected-area-centre.test.ts` checks on the local database that the generated `protected_areas` centre equals the centre of `boundaryBounds()` for a two-part boundary with a hole, follows a geometry edit, is null for an empty boundary, and cannot be written directly. |
| List reads no geometry | `webapp/__tests__/lib/apiV1Reports.test.ts` (#602) checks that `loadSites` selects the centre columns and not `geometry`, rounds the centre to 5 decimals, and returns null for a site with no boundary or no position. |

## Sprint 4 course stories

These Sprint 4 stories had no code and no test on November 3, 2026. US 1.0.5 has local API and
component tests on `feat/inspection-activity-points`. US 5.0.6 was merged on
November 6, 2026. US 5.0.9
has local status-page tests on `feat/access-request-status`. The ATs are in
[User Stories](user-stories.md).

| US | ATs | Status |
|---|---|---|
| US 1.0.5 | AT1 to AT3 | Pass (local Jest). React component tests cover the UI. Cypress is omitted because the full report and photo flows write to Supabase and S3. |
| US 1.0.7 | AT1 to AT8 | Pass on the story branch (added November 8, 2026; rows in [1 - People Management](#1-people-management)) |  
| US 1.0.7 | AT9 to AT22 | Pass on the story branch, AT18 partial (Project 2b, added November 8, 2026; rows in [1 - People Management](#1-people-management)) |  
| US 1.0.7 | AT23 to AT35 | Pass on the story branch (membership administration, added November 8, 2026; rows in [1 - People Management](#1-people-management)) |  
| US 1.0.7 | AT36 to AT45 | Pass on the story branch (Frank's answers, added November 9, 2026; rows in [1 - People Management](#1-people-management)) |  
| US 5.0.5 | AT1 to AT13 | See [Access and Accounts](#5-access-and-accounts). AT8 passes in Jest. AT6 and AT9 pass on local Supabase. AT11 uses the client text in `20261116190000_publish_client_access_terms.sql`; the page test passes in Jest and the DB test needs a local Supabase. AT13 passes on a local database (reviewer run). |
| US 5.0.6 | AT1 to AT10 | Tested (Jest and API; the Cypress spec is written but not run; provider sign-in is manual) |
| US 5.0.7 | AT1 to AT11 | Pass (local Jest) on `feat/decide-access-requests`, success and failure for each AT. The database test for `20261113000000_decide_access_requests.sql` passed on a local Supabase on November 13; the review fixes (repeated decision after Pending, Pending decision, admin check) need a rerun (rows in [5 - Access and Accounts](#5-access-and-accounts)) |
| US 5.0.8 | AT1 to AT9 | See [Access and Accounts](#5-access-and-accounts) | [#407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) |
| US 5.0.9 | AT1 to AT7 | Pass (local Jest). Cypress cases for the pending and rejected screens await a run. The database permission tests were not rerun for this revision. Component tests cover Edit account. US 5.0.7 tracks formal request review. |
| US 7.0.3 | AT1 to AT3 | Jest pass. AT1 and AT2 also pass in local Chrome with the E2E seed. The Cypress spec is registered for local CI. |

Add one row for each AT to the table of the story's area when the story's PR adds its tests.

The access-terms editor and OAuth request flow need `20261110020000_manage_access_terms.sql`. Its
database test ran on a local Supabase only; production needs the migration. The email sign-up
request flow (US 5.0.5) saves the answers at sign-up and sends the request at the first sign-in. No Cypress test covers the editor: the repository rules prohibit
running Cypress here, and the Cypress database does not have the migration.

## Sprint 4 dev tasks

| F006 (#359) | Acceptance test | Test paths (under `webapp/`) | Status |
|---|---|---|---|
| AT1 | Keep the report dialog and its controls reachable by scrolling and keyboard. | `__tests__/components/PdfExportModal.test.tsx`, `cypress/e2e/f006_site_tools.cy.ts` | Jest pass. Browser retest pending. |
| AT2 | Clear all inspections, allow reselection, and block exports when none of the selected inspections match. | `__tests__/components/PdfExportModal.test.tsx`, `__tests__/app/api/pdf.test.ts`, `__tests__/lib/pdfDataFetcher.test.ts`, `__tests__/lib/processPdfJob.test.tsx`, `cypress/e2e/f006_site_tools.cy.ts` | Jest pass. Browser retest pending. |
| AT3 | Save a valid county and refuse invalid or unauthorised changes. | `__tests__/app/v2/siteEditing.test.tsx`, `__tests__/components/queries.edit.test.ts`, `cypress/e2e/f006_site_tools.cy.ts` | Jest pass. Browser retest pending. |
| AT4 | Save and read About this area. Preserve default content on blank creation and unrelated edits. Keep a cleared description absent and keep the draft after a failed save. | `__tests__/app/v2/siteEditing.test.tsx`, `__tests__/lib/reportEditReadback.test.ts`, `__tests__/components/queries.edit.test.ts`, `__tests__/components/queries.createSite.test.ts`, `cypress/e2e/f006_site_tools.cy.ts` | Jest passed. After a county-only edit and reload, Cypress scrolls to the default card and checks its text exists. The card's visual reveal, browser retest and migration review remain pending. [PR #615](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/615) |

| F006b (#477) | Acceptance check | Test paths (under `webapp/`) | Status |
|---|---|---|---|
| AT1 | Reproduce and prevent dismissal from a backdrop click after a URL edit. | `__tests__/app/v2/adminSiteReportTools.test.tsx`, `cypress/e2e/f006_site_tools.cy.ts` | Jest reproduces the failure before the fix. Regression passes. |
| AT2 | Preserve the draft during pointer and keyboard use. | `__tests__/app/v2/adminSiteReportTools.test.tsx`, `cypress/e2e/f006_site_tools.cy.ts` | Jest pass. Client retest pending. |
| AT3 | Confirm before discarding edits. Keep the dialog open while saving. | `__tests__/app/v2/adminSiteReportTools.test.tsx`, `cypress/e2e/f006_site_tools.cy.ts` | Jest pass. Client retest pending. |
| AT4 | Keep values on failure, save valid changes, and refuse unauthorised writes. | `__tests__/app/v2/adminSiteReportTools.test.tsx`, `__tests__/components/queries.sitePageFields.test.ts`, `cypress/e2e/f006_site_tools.cy.ts` | Jest pass. Local Cypress reload check pending. |
| AT5 | Record coverage, the user flow, and the client retest. | `cypress/e2e/f006_site_tools.cy.ts` and the admin guide | Coverage and docs added. Frank's retest pending. |

| US 2.0.5 (#412) | Acceptance check | Test paths (under `webapp/`) | Status |
|---|---|---|---|
| AT3 | Reopen the form after a save in the same page session and see the saved visibility. | `__tests__/app/v2/adminSiteReportTools.test.tsx`, `cypress/e2e/f006_site_tools.cy.ts` | Jest reproduces the failure before the fix. Regression passes. Local Cypress retest pending. |
| AT4 | Save a different URL and keep the saved visibility. A refused save keeps the draft available for retry. | `__tests__/app/v2/adminSiteReportTools.test.tsx`, `cypress/e2e/f006_site_tools.cy.ts` | Jest pass. Local Cypress retest pending. |

Issue [#410](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/410) uses the
`upload-audit AT1` and `upload-audit AT2` test names below. Its changes and the #409 changes
are committed on `fix/api-storage-security` for one PR into `sprint-4`.

| Upload audit | Acceptance check | Test path (under `webapp/`) | Status |
|---|---|---|---|
| upload-audit AT1 | An approved user gets an upload URL with the exact positive size, up to 10 MiB. Missing or invalid sizes, unapproved users, invalid site IDs and unsafe generated keys are refused before signing. The real SDK URL has no checksum of an empty body. | `__tests__/app/api/s3-presign-homepage-images.test.ts`, `__tests__/lib/s3Client.test.ts` | Jest pass. Size, approval and key cases failed before the fix. The checksum case failed before the shared client fix. Local browser validation and signed-header checks passed; see the record below. |
| upload-audit AT2 | Each browser image URL sets an allowed image response type for JPEG, PNG and WebP. HTML, SVG and missing types use a binary attachment. PDF and ZIP job links set their expected type and attachment disposition. | `__tests__/app/api/image-response-security.test.ts`, `__tests__/app/api/pdf-status.test.ts`, `__tests__/app/api/export.test.ts` | Jest pass. All eight image URL paths failed before the fix. Local JPEG browser display and header checks passed; see the record below. |

These are server API tests with mocked Supabase and S3. No Cypress test was added: this fix
changes server signing rules and adds no UI controls. The repository rules prohibit a Cypress run.

**Upload audit browser checks (November 12, 2026).** all listed local
browser checks passed. The supplied upload URL points to LocalStack at `127.0.0.1:4566`.

| Check | Expected result | Result |
|---|---|---|
| Request an upload URL with a valid size of 100 bytes, then 1 byte | HTTP 200 with `uploadUrl` and `key` | Pass |
| Omit `fileSize`, or send 0 or 10,485,761 bytes | HTTP 400 | Pass |
| Send `../other` as the site ID or date | HTTP 400 | Pass |
| Read `X-Amz-SignedHeaders` from the 1-byte upload URL | Includes `content-length` | Pass |
| Open a gallery JPEG in a new tab and inspect its URL and response headers | JPEG displays; response type is `image/jpeg` and disposition is `inline` | Pass |

The F7 and F8 labels below refer to the requested photo upload and PDF accessibility fixes.
The photo dialog also covers F25 in the audit attachment; the PDF dialog covers F26.

| Audit task | Acceptance check | Test path (under `webapp/`) | Status |
|---|---|---|---|
| F7 AT1 | Enter and Space open the empty photo picker. A cancelled choice or a non-image file leaves Upload disabled. | `__tests__/components/UploadImages.test.tsx` | Jest pass, success and failure cases. |
| F7 AT2 | Arrow keys and Enter select a Site. An unmatched search, Escape, Tab or Clear site leaves the required Site unset. Next and Previous keep focus when they reach the ends of the photo list. Activating an unavailable arrow keeps the same photo in view. | `__tests__/components/UploadImages.test.tsx` | Jest pass. Chromium fixture check passed for Site selection and both ends of the list. |
| F7 AT3 | Photo upload has a named native modal and returns focus on close. After repeated Escape during upload, the form stays available and a failed request permits retry or close. | `__tests__/components/UploadImages.test.tsx` | Jest and Chromium fixture checks passed. |
| F8 AT1 | PDF export has a named native modal and Close button, initial focus and focus return. After repeated Escape during export, the form stays available, even if the request fails before the close event arrives. A queued close event leaves an already open dialog in place. An idle native close dismisses the dialog. | `__tests__/components/PdfExportModal.test.tsx` | Jest and Chromium fixture checks passed. |

On November 12, 2026, the nine new checks failed against the original components at `601a422c`.
After the fix, all 50 tests in the two component suites passed. Type checking and lint passed.
The full web suite passed: 223 suites and 3,395 tests; 14 suites and 212 tests were skipped.
The documentation build passed.

### Photo upload checksum follow-up (F7 AT4)

| Audit task | Acceptance check | Test path (under `webapp/`) | Status |
|---|---|---|---|
| F7 AT4 | The form computes CRC32 from the photo bytes. The route signs the file length and the supplied CRC32. Invalid checksum input is refused. An S3 failure keeps the form and does not save metadata. | `__tests__/utils/fileChecksum.test.ts`, `__tests__/app/api/s3-presign-homepage-images.test.ts`, `__tests__/components/UploadImages.test.tsx`, `__tests__/lib/s3Client.test.ts` | Jest pass, success and failure cases. The real SDK signs the length in both cases and omits the checksum when a caller omits the field. |
| #672 | The photo hint and picker list JPEG, PNG and WebP. All three can be selected. A dropped or picked HEIC file does not start an upload and the form explains the accepted types. | `__tests__/components/UploadImages.test.tsx`, `__tests__/app/api/s3-presign-homepage-images.test.ts`, `__tests__/app/api/s3-presign.test.ts` | Jest with mocked storage. |

The 40 targeted tests, type check, lint and documentation build pass. An offline check with the
real AWS SDK confirms the signed CRC32 matches the file bytes.

| Issue #419 | Acceptance check | Test path (under `webapp/`) | Status |
|---|---|---|---|
| AT1 | An approved steward can receive visible photos from active reports. A deactivated report owned by another steward produces no signed URL when the caller filters by site, report, or both. | `__tests__/app/api/site-images.test.ts` | Jest pass. All three filter cases reproduced the bug before the fix. |
| AT2 | An approved report owner or admin can receive photos from a deactivated report. The route refuses an unapproved admin before the service-role query. | `__tests__/app/api/site-images.test.ts` | Jest pass. |

| Task | Test file(s) | Status |
|---|---|---|
| [#373](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/373) AT1 — Owners and admins use **Edit report** to open the existing editor. A steward who does not own the report has no edit action. | `__tests__/pages/SiteDetails.test.tsx`, `__tests__/pages/AdminSiteDetails.test.tsx`, `__tests__/app/v2/reportDetailLinks.test.tsx`, `__tests__/pages/UserEditSiteInspectionForm.test.tsx` | Pass (Jest). Classic tests check the route or inline editor. V2 tests check that the edit action opens the redirect with the selected report. The editor test checks that direct access is denied to another steward. |
| [#373](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/373) AT2 — Tests and Cypress selectors use **Edit report** to find the action. | `__tests__/pages/SiteDetails.test.tsx`, `__tests__/pages/AdminSiteDetails.test.tsx`, `__tests__/app/v2/reportDetailLinks.test.tsx`, `cypress/e2e/edit_own_report.cy.ts` | Pass (Jest). The Cypress spec checks classic and V2 editor entry and rejects direct access by another steward. Cypress awaits a human run. |
| [#605](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/605) F52 AT1 — Open **Edit report** again after returning to a V2 report or site. The admin menu closes when the editor opens. A steward who does not own the report has no edit action. | `__tests__/app/v2/reportDetailLinks.test.tsx`, `__tests__/app/v2/editReportReturn.test.tsx` | Pass (Jest) for repeat activation, menu close, role checks, cache refresh and return URLs, including the inactive-report flag. Browser Back verification is pending. |
| Share the stats cards, the view toggle, the report cards, the question comparison and the image gallery between the steward site page and the admin site page (#377) | `__tests__/components/SiteDetailShared.test.tsx`, `__tests__/pages/SiteDetails.test.tsx`, `__tests__/pages/SiteDetailsImageGallery.test.tsx`, `__tests__/pages/AdminSiteDetails.test.tsx` | Pass |
| Open the person profile linked to an account from account management (#475, F010) | `__tests__/lib/admin-actions.test.ts`, `__tests__/app/v2/AccountsView.test.tsx` | Pass (Jest), including a person link on a later page of logins and the read-failure message |

The two classic site pages stay in place, because the all-reports page, the profile page, the site
map, the site list and the report edit flow still link to them. Both pages now render the same
components from `components/site-detail/`. The markup, the text and the test IDs do not change.

## Sprint 5 dev tasks

### PDF export option states (F27)

The component tests for [#598](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/598)
render the shared dialog with mock data. Screen-reader verification is pending. Repository
rules exclude Cypress because its tasks can write to production.

| AT | Success and failure coverage | Test path (under `webapp/`) | Status |
| --- | --- | --- | --- |
| F27 AT1 | The option controls are buttons that report pressed and unpressed states. Quick option names stay stable. Changing a sort or page size clears the previous choice. A section reports a mixed state when only some questions are selected. | `__tests__/components/PdfExportModal.test.tsx` | Jest pass. |
| F27 AT2 | Quick Options and Advanced Options report expanded and collapsed states. The options are absent when the panel closes. | `__tests__/components/PdfExportModal.test.tsx` | Jest pass. |
| #692 | Bulk export from the filtered Sites list explains the scope and updates the selected count. With no sites, the export cannot open. A site page names its site once in the PDF dialog. | `__tests__/app/v2/adminSitesBar.test.tsx`, `__tests__/app/v2/adminSiteReportTools.test.tsx` | Jest component coverage. |

### F019a: Optional report archive reason

An approved Admin can enter an optional reason when archiving a report. Archived reports show
the saved reason, author and time. Other report actions are outside this change.
Test paths below are relative to `webapp/`. Database checks and Frank's retest remain pending.

| AT | Success and failure coverage | Tests | Status |
| --- | --- | --- | --- |
| F019a AT1 | Archive with text, absent text, null, empty text or white space; reject wrong types and overlong text; labelled optional field in both dialogs | `__tests__/components/queries.archive-report.test.ts`, `__tests__/pages/ArchiveReportModal.test.tsx`, `__tests__/pages/AdminSiteDetails.test.tsx`, `__tests__/app/v2/adminSiteReportTools.test.tsx` | Local Jest pass |
| F019a AT2 | Read saved reason, author and time after remount in both interfaces; omit a missing note and a reason from an earlier archive; surface a read error | `__tests__/components/queries.archive-report.test.ts`, `__tests__/pages/AdminReports.archived.test.tsx`, `__tests__/app/v2/adminArchivedReports.test.tsx` | Local Jest pass; real database reload pending |
| F019a AT3 | Send one archive RPC; keep text and the report after failure; no separate note write; disable controls during save | `__tests__/components/queries.archive-report.test.ts`, `__tests__/pages/ArchiveReportModal.test.tsx`, `__tests__/pages/AdminSiteDetails.test.tsx`, `__tests__/app/v2/adminSiteReportTools.test.tsx` | Local Jest pass; database rollback check pending |
| F019a AT4 | Permit approved Admins; deny stewards, unapproved Admins and signed-out callers before a service-role read or write; ignore a user-metadata Admin role | `__tests__/components/queries.archive-report.test.ts`, `__tests__/app/v2/adminArchivedReports.test.tsx` | Local Jest pass; direct database grant checks pending |

### Site summary report reads (#605 F61)

| Check | Success and failure coverage | Test path (under `webapp/`) | Status |
| --- | --- | --- | --- |
| [#605 F61](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/605) | The admin list, archive and detail reads request at most one unarchived dated and one unarchived undated report per site. The site filters and boundary links stay the same. The latest date uses the creation date when needed. An empty history displays no inspection date. A refused query shows an error. | `__tests__/components/queries.sitesOnline.test.ts`, `__tests__/components/queries.archive-site.test.ts`, `__tests__/components/queries.disable.test.ts`, `__tests__/pages/AdminSites.archived.test.tsx` | Local Jest with mocked PostgREST responses. Live database and browser checks are pending. |

### F29: Hide and show inspection questions (#599)

These Jest cases cover parts of the inherited Winter 2026 story. Browser verification is pending.
Test paths are relative to `webapp/`.

| Check | Coverage | Tests |
| --- | --- | --- |
| W26 US 1.0.25 AT1, AT2, AT4, AT5 | The form editor sends the selected question ID and current visibility when an admin hides or shows a question. A failed hide restores the saved status and shows an error. The query used by new and edit forms requests only active questions. | `__tests__/pages/AdminHideQuestion.test.tsx`, `__tests__/components/queries.test.ts` |
| W26 US 1.0.25 AT3 | The saved-answer query reads by report ID without filtering on current question visibility. | `__tests__/components/queries.report-writes.test.ts` |

### Classic Form Editor choice validation (#687)

| Check | Acceptance condition | Test path (under `webapp/`) | Status |
| --- | --- | --- | --- |
| [#687](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/687) AT1 | Adding a **Radio** or **Checkbox** question needs an answer with text. An unused blank row is left out of the new question. | `__tests__/pages/AdminAddQuestion.test.tsx` | Jest pass |
| #687 AT2 | Editing a choice question needs at least one active answer and text for every active answer. The form blocks a blank choice and keeps the existing option IDs when the corrected edit saves. | `__tests__/pages/AdminFormEditor.test.tsx` | Jest pass |

The repository rules prohibit running Cypress because its tasks can write to production.
Browser verification is pending.

### Sprint 5 code review fixes (#628, #631, #633)

These regression tests come from the November 27 code review issues. Test paths are relative
to `webapp/`. The tests use mocks. The three suites that contain them passed locally on
November 27, 2026 (78 tests). Browser verification is pending.

| Check | Success and failure coverage | Test path (under `webapp/`) | Status |
| --- | --- | --- | --- |
| [#628](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/628), US 2.0.12 AT5 | A refused score save shows its error. After Cancel closes the form, the error stays visible and the saved priority does not change. The next edit clears the error. | `__tests__/components/SitePriority.test.tsx` | Jest pass. Merged in [PR #659](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/659). |
| [#631](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/631), F019a AT2 | The archived report list reads submitter logins in batches. A report without a matching login stays in the list. No login read occurs when no report has a submitter. A failed later batch fails the whole read. | `__tests__/components/queries.archive-report.test.ts` | Jest pass. Merged in [PR #664](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/664). |
| [#633](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/633) | The admin site CSV download doubles quotes and puts `'` before formula-like text. The JSON download keeps the original text. | `__tests__/app/v2/adminSiteReportTools.test.tsx` | Jest pass. Merged in [PR #651](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/651). |

### Interface wording (#690)

| Check | Acceptance condition | Test paths (under `webapp/`) | Status |
| --- | --- | --- | --- |
| AT1 | **Create Account** describes filing and viewing site inspections in the browser. | `__tests__/pages/Signup.test.tsx` | Jest pass |
| AT2 | **Membership settings** mentions groups only when enabled. It links an admin to the membership page and is absent for a steward. | `__tests__/app/v2/ManageView.test.tsx`, `__tests__/app/v2/personEntryPoints.test.tsx` | Jest pass |
| AT3 | The **Organization** back links on **Work orders**, **Site conditions** and **Volunteer hours** lead to `/v2/org`. | `__tests__/app/v2/WorkOrdersPage.test.tsx`, `__tests__/app/v2/OrgConditionsPage.test.tsx`, `__tests__/app/v2/VolunteerHoursPage.test.tsx` | Jest pass |
| AT4 | The **Organization** page directs users to the site page for boundaries and assets. | `__tests__/app/v2/OrgSitesPage.test.tsx` | Jest pass |
| AT5 | The assignment sheet labels the search **Search people**. | `__tests__/app/v2/WorkOrdersPage.test.tsx` | Jest pass |
| AT6 | Classic **Admin Sites** shows **Inspected in the last 365 days**. | `__tests__/pages/AdminSites.test.tsx` | Jest pass |

The repository rules prohibit running Cypress. Browser verification is pending.

## Sprint 2 dev tasks

| Task | Team | Test file(s) | Status |
|---|---|---|---|
| Improve authentication checks for admin routes | Beta | `__tests__/lib/admin-actions.test.ts`, `__tests__/lib/form-actions.test.ts`, `__tests__/components/queries.admin.test.ts`, `__tests__/components/queries.report-writes.test.ts` ([PR #242](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/242)), `__tests__/pages/AdminLayout.test.tsx` ([PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240)), and the 403 cases in `__tests__/app/api/` | Pass |
| Investigate and fix Invalid Identifier Supabase error (#128) | Alpha | - | Not yet tested |
| Update db names to not include "W26" as prefix (#129) | Alpha | - (#129 changed only the table names in mocks) | Not yet tested |
| Create and migrate the user model (#131) | Alpha | - | Not yet tested |
| Fix site inspection page resetting current page when app is exited temporarily (#87, [PR #164](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/164), [PR #236](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/236)) | Beta | `__tests__/pages/SiteInspectionReport.test.tsx:965` and the draft tests under 'W26 US 1.0.26 - Persist Site Inspection Form Draft' (`:847`) | Pass |
| Set up development, release, and feature branches | Gamma | - (no code) | - |

Other tests from the Sprint 2 fixes, now on `main`. They check fixes, not an AT.

| Test file | What it checks | PR |
|---|---|---|
| `__tests__/pages/AdminFormEditor.loading.test.tsx` | The form editor loads the sections and the questions once, and an older questions load does not undo a toggle | [PR #261](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/261) |
| `__tests__/components/queries.sitesOnline.test.ts:49,81,111` | `getSitesOnline` asks for the newest dated and the newest undated report of each site, not every report | [PR #261](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/261) |
| `__tests__/lib/admin-actions.test.ts:330,97` | `getAllUsers` reads every page of users, and returns nothing when a later page fails | [PR #261](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/261) |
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
| US 7.0.1 | Gamma | 3 | AT1 to AT3 | - | - |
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
| `__tests__/pages/SiteDetails.test.tsx:442` | W26 US 1.0.1 - Access Site Inspection Form on Web Application | W26 US 1.0.1 |
| `__tests__/pages/SiteInspectionReport.test.tsx:311` and later | W26 US 1.0.2, 1.0.4, 1.0.5, 1.0.7, 1.0.8, 1.0.11, 1.0.12, 1.0.14, 1.0.16, 1.0.26, 1.0.27, 1.0.28 | W26 US 1.0.x |
| `__tests__/pages/ProtectedAreaDesignation.test.tsx:61`, `SectionFiveHumanActivities.test.tsx:207`, `SectionSixNeedsDone.test.tsx:116`, `ImageCaptionUpload.test.tsx:61`, `OverallImpressionSite.test.tsx:89`, `INaturalistSubmissions.test.tsx:79` | W26 US 1.0.9, 1.0.13, 1.0.15, 1.0.18, 1.0.6, 1.0.10 | W26 US 1.0.x |
| `__tests__/pages/ImageUploadSectionPersistence.test.tsx:96` | W26 US 2.0.2 - Image Metadata | W26 US 2.0.2 |
| `__tests__/components/UploadImages.test.tsx:36`, `cypress/e2e/homepage_image_upload.cy.ts:77` | W26 US 2.0.8 - User Upload of Standalone Site Images | W26 US 2.0.8 |
| `__tests__/pages/UserEditSiteInspectionForm.test.tsx:612`, `cypress/e2e/edit_site_inspection_form.cy.ts:6` | W26 US 1.0.22 - (User) Edit My Site Inspections Form | W26 US 1.0.22 |

Files with both kinds of ID. Read each test by its own label:

- `__tests__/components/TermsContent.test.tsx:15` is labelled `(5.0.4 AT3)`. It checks the terms
  page, which `SiteInspectionReport.test.tsx:311` also tests under `W26 US 1.0.4 - Have access to
  the Terms and Conditions`. Fall 2026 US 1.0.4 is a different story (activity aggregates).
- `__tests__/pages/SiteDetails.test.tsx:225` and `:233` are labelled `(3.0.2 AT1)`. The same file
  has the `W26 US 1.0.1` suite at line 385. Fall 2026 US 1.0.1 is a different story (user
  profiles).
- `__tests__/middleware.test.ts:72` names `US 3.0.8`, a story that was removed. See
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
| V3-12 AT1 | Owner/admin can edit photo fields; both photo lists refresh | `webapp/__tests__/app/api/photo-metadata.test.ts`, `webapp/__tests__/app/v2/photoActions.test.tsx`, `webapp/__tests__/app/v2/photoViewer.test.tsx` | Automated |
| V3-12 AT2 | Other users, unapproved callers, invalid fields/dates, missing rows, and save errors cannot produce a false success | `webapp/__tests__/app/api/photo-metadata.test.ts`, `webapp/__tests__/app/v2/photoActions.test.tsx`, `webapp/__tests__/app/v2/photoViewer.test.tsx` | Automated |
| [#691](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/691) | Saving closes the editor and refreshes the same open photo, including after a sort or filter change. A failed save keeps the editor. A temporary photo read error keeps the viewer open. On Photos and in Site history, 401, 403 and 404 close the viewer and hide the old tiles while the list reloads. After a successful read, select a photo to reopen the viewer. | V3-12 AT1 and AT2 in `webapp/__tests__/app/v2/photoViewer.test.tsx` and `webapp/__tests__/app/v2/photoActions.test.tsx` | Jest with mocked reads and writes. Browser verification pending. |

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

US 9.0.4 review checks also cover reads past 1000 types, failure on a later page, empty API
strings, inline duplicate errors, and keyboard focus on Name. The role picker remains outside
PR #406. The schema is the PoC migration `20261110010000_create_certification_types.sql`; a human
applies it by hand in the PoC project.

US 5.0.8 review fixes add an AT5 test with version 2 active, an audit failure case for AT6, trim
and length checks, and recovery of legacy free-text reasons without restoring consent. The shared
reason list is used by the page and submission helper. The SQL is now a migration with a local
database test; no Cypress run is claimed. AT9 email integration and client checks for #306 remain
open.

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

## F012 naturalness summary — issue #476 (November 11, 2026)

The paths below are relative to `webapp/`. The tests use sanitised local fixtures. The client
email names Burtonsville Island NA, visit August 15, 2026, report 2026-023, and Sheep Creek NA,
visit October 3, 2026, both with saved score 4. The tests do not read production data.

| Acceptance check | Expected result and failure case | Test path | Status |
|---|---|---|---|
| F012 AT1 | The two reported reports show score 4 in Reports > All; an empty or invalid answer shows no pill | `__tests__/lib/apiV1Reports.test.ts:359`, `__tests__/app/v2/reportsNaturalness.test.tsx:71,77` | Automated, success and failure |
| F012 AT2 | Every supported stored format (`4`, `4 = Great`, `4 - Great`, `4 – Great`, `Great`, the scale words, and a worded answer with leading text such as `Very good`) gives its score and the label that the report detail shows; duplicate answers give the same score in the list and the detail | `__tests__/lib/apiV1Naturalness.test.ts:11,26,30,35`, `__tests__/lib/apiV1Reports.test.ts:196,417` | Automated, success and failure |
| F012 AT3 | A genuinely missing, out-of-range, malformed or duplicate-invalid score gives `null`, not a valid score; a combined score needs a separator and must agree with the scale word (`4Great`, `2 = Great`) | `__tests__/lib/apiV1Naturalness.test.ts:41,48`, `__tests__/lib/apiV1Reports.test.ts:370,380` | Automated, failure |
| F012 AT4 | The bulk answer read keeps each score on its own report after 1000 rows, an invalid duplicate row does not replace a valid score, the visibility flag comes from the row that supplies the score, and a search keeps the pill on its row | `__tests__/lib/apiV1Reports.test.ts:390,407,460`, `__tests__/app/v2/reportsNaturalness.test.tsx:82` | Automated |
| F012 AT5 | Success and failure regression tests exist; the acceptance records are updated | This table; [Project Management](project-management.md) | Done; client retest pending |

A React page test covers the pill, the empty state and the search on Reports > All. No Cypress test
was added or run: repository rules prohibit Cypress because some tasks write to production. The
page already renders the naturalness pill from the API field, and the fix changes the value of that
field, not the control. A human retest with the client is the remaining check.

## Resume an inspection draft (#680)

| Check | Acceptance condition | Test paths (under `webapp/`) | Status |
|---|---|---|---|
| #680 AT1 | Sites and Reports show **Resume** for a saved Classic draft for the current account and site. The Classic form restores the saved draft. | `__tests__/app/v2/draftResume.test.tsx`, `__tests__/pages/SiteInspectionReport.test.tsx` | Local Jest passed. Browser verification of the Resume card after draft removal and return is pending. |
| #680 AT2 | Resume waits for a successful account and site check. Each snapshot lists storage keys once and reads Classic values only for matching current-account and visible-site keys. Supported legacy drafts resume and unreadable records stay out of the list. | `__tests__/app/v2/draftResume.test.tsx`, `__tests__/app/v2/drafts.test.tsx` | Local Jest passed with synthetic drafts and mocked API responses. |

Repository rules exclude Cypress because its tasks can write to production.

## Report list pagination (#374)

| Check | Success and failure cases | Test path | Status |
|---|---|---|---|
| #374 AT1 | First, middle and last pages have a maximum of 20 rows. Equal dates keep a stable order. Previous and Next load the correct page and stop at the boundaries. | `webapp/__tests__/lib/reportList.test.ts:53`, `webapp/__tests__/pages/Reports.test.tsx:201`, `webapp/cypress/e2e/report_list_pagination.cy.ts:34` | Jest passes. Cypress pending. |
| #374 AT2 | Site, steward, search and date filters have matching and empty results. Both sort directions work. The count follows the filters. The previous page stays visible until the new page loads. | `webapp/__tests__/lib/reportList.test.ts:79`, `webapp/__tests__/lib/reportList.test.ts:142`, `webapp/__tests__/pages/Reports.test.tsx:172`, `webapp/cypress/e2e/report_list_pagination.cy.ts:34` | Jest passes. Cypress pending. |
| #374 AT3 | The URL restores the controls and page. Filter or sort changes return to page one and keep a report link. Invalid parameters use safe values. | `webapp/__tests__/lib/reportList.test.ts:247`, `webapp/__tests__/pages/Reports.test.tsx:226`, `webapp/__tests__/pages/SiteDetails.test.tsx:811`, `webapp/cypress/e2e/report_list_pagination.cy.ts:34` | Jest passes. Cypress pending. |
| #374 AT4 | A filter with no matches shows an empty list. A hidden steward name can match for the owner or an admin. It produces an empty result for another steward. | `webapp/__tests__/lib/reportList.test.ts:112`, `webapp/cypress/e2e/report_list_pagination.cy.ts:34` | Jest passes. Cypress pending. |
| #621 name and site match in SQL | A search with more than 1,200 credited matches, and a combined search and steward filter, load. Each count, binary-search probe and page read carries only the search text, with no list of IDs. The site restrictions stay on the only `sites_pa` embed. Each long non-ASCII filter alone loads; both together return 400 before a report request is sent. | `webapp/__tests__/lib/reportList.test.ts` (`#621 report search matches names and sites in SQL`, `QA S5-PM-40`) | Jest passes with synthetic data and the PostgREST client. The migration `20261127010000_search_reports_in_sql.sql` was not run on a database. |

## US 9.0.1: Contact and emergency details (November 14, 2026)

Paths are relative to `webapp/`. Each new test name contains its story and AT number.
Automated checks below use mock data. They do not confirm a production database write.

November 24 save and reopen fix:

Status: mock tests and manual browser checks pass; PR review pending. The fix is not released.

Manual browser checks for the save, reopen and photo refresh failure cases passed,
as confirmed on November 24, 2026.

| Story and AT | Success and failure cases | Test paths | Status |
|---|---|---|---|
| US 1.0.7 AT14 | Save the last biography character with and without Tab. Both edit buttons stay disabled during a delayed read. Reopen without a page reload and save another field; the new biography stays. A refused save or network error retains the text and permits retry. A failed profile read has a retry. After a successful photo upload, the editor stays mounted if the profile read fails. The unsaved biography survives a failed retry and a successful retry. Retry only reads the profile. | `__tests__/app/v2/myMembership.test.tsx`, `__tests__/app/v2/useApi.test.tsx` | Mock tests and manual browser checks pass |
| US 9.0.1 AT2 | Save an emergency phone, wait for the delayed read, and reopen the editor without a page reload. Save another field; the phone stays. Failed saves retain the typed phone and permit retry. After a successful photo upload, the unsaved phone stays in the same editor through a failed profile read, a failed retry and a successful retry. | `__tests__/app/v2/myMembership.test.tsx` | Mock tests and manual browser checks pass |

For the browser check, use a slow network. Save a biography immediately after typing,
then try both edit buttons while **Loading saved details…** is shown. When loading finishes,
reopen without a page reload and check the last character. Change the nickname and save again;
the biography must stay. Repeat for the emergency phone. A failed save must keep the typed
values and show an error; a retry must save those values.

For the photo refresh check, type a biography and an emergency phone without saving them.
Upload a photo, then fail the profile read that follows. The editor must stay open with its
typed values and a retry control. Retry the read, first with a failure and then with success.
Both values must stay. Retry must not save the fields or upload the photo again.
Jest covers this case with mock data. No Cypress test was added or run because `AGENTS.md`
prohibits Cypress runs that can write to production.

| AT | Success and failure cases | Test paths | Status |
|---|---|---|---|
| AT1 | Show the saved display name, emails, phones, T-shirt size and emergency contact. Save edits, then read them on a new page. Display name saves through Edit profile. T-shirt size is the only new form field. A failed save keeps the stored details. The size control has seven choices; the server refuses an unknown size and an unapproved caller. First, last and other names stay with admins. | `__tests__/app/v2/myMembership.test.tsx`, `__tests__/app/v2/profileHistory.test.tsx`, `__tests__/lib/personProfileActions.test.ts`, `__tests__/lib/membershipActions.test.ts` | Mock tests pass; field setup and human acceptance pending |
| AT2 | Change the emergency phone, save, then open a new profile page and editor. Both read the new stored number. A failed save keeps the old number. The server action tests also read the value back from mock storage. | `__tests__/app/v2/myMembership.test.tsx`, `__tests__/lib/personProfileActions.test.ts` | Mock tests pass; human acceptance pending |
| AT3 | An email with no `@` stops all profile writes and has `aria-invalid` plus a linked error message. A corrected address saves. The server also refuses invalid contact email formats before it writes. | `__tests__/app/v2/myMembership.test.tsx`, `__tests__/lib/personProfileActions.test.ts` | Mock tests pass; human acceptance pending |

No Cypress test was added or run. `AGENTS.md` prohibits Cypress because its tasks can write to
production. React interaction tests cover the controls. A human must apply the T-shirt field
setup and run AT1 to AT3 in a browser before this story is called done. See
[the field setup and acceptance steps](person-management.md#us-901-contact-and-emergency-details).


### Current contact story rows

| US | AT | User observation | Current test files | Type | Scenario | Label | November 17 result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| US 9.0.1 | AT1 | The volunteer sees their saved name, email, phone, T-shirt size and emergency contact. The server refuses an invalid shirt size. | [`myMembership.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031e7cfa065e6bae9ae35d5520083b63482d/webapp/__tests__/app/v2/myMembership.test.tsx), [`membershipActions.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031e7cfa065e6bae9ae35d5520083b63482d/webapp/__tests__/lib/membershipActions.test.ts) | Component and action | S+F | Story and AT in tests | Jest evidence passed. Field setup and browser pending. |
| US 9.0.1 | AT2 | The volunteer reopens their profile after a save and sees the new emergency contact number. A failed save keeps the old number. | [`myMembership.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031e7cfa065e6bae9ae35d5520083b63482d/webapp/__tests__/app/v2/myMembership.test.tsx), [`personProfileActions.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031e7cfa065e6bae9ae35d5520083b63482d/webapp/__tests__/lib/personProfileActions.test.ts) | Component and action | S+F | Story and AT in tests | Jest evidence passed. Deployed persistence pending. |
| US 9.0.1 | AT3 | An email with no @ is refused and marked. A corrected address can be saved. | [`myMembership.test.tsx`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031e7cfa065e6bae9ae35d5520083b63482d/webapp/__tests__/app/v2/myMembership.test.tsx), [`personProfileActions.test.ts`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031e7cfa065e6bae9ae35d5520083b63482d/webapp/__tests__/lib/personProfileActions.test.ts) | Component and action | S+F | Story and AT in tests | Jest evidence passed. Browser pending. |

The #418 completion follow-up adds local PostgreSQL tests for later work order descendants,
photo deduplication and surviving references, optional tables, private grants, migration reruns,
queue rollback, and prevention of deleted-photo reuse. Jest covers storage and progress-write
failures, retry, server authorization, and the cleanup control in both interfaces. Cypress was
not run because AGENTS.md prohibits it. The migration still needs Green review and human
application before deployment. Existing organization-uploaded boundary visibility is retained.

PR #533 review regressions exercise both real v1 route wrappers for photo reuse (400),
site-lock conflicts (409), unrelated check failures (500), and successful writes. Local
PostgreSQL sessions reproduce the former site/order deadlock and verify that conflicting
close/delete writers now roll back while permanent site deletion completes and queues its
photos. The cleanup-failure test also checks that the original error is logged.

The snp05016 review follow-up covers condition linking through the real work-order POST route:
PT409 returns 409 after removal of the new order, while unrelated check errors remain 500.
The photo-cleanup tests verify that referenced photos stay in storage while their jobs finish,
including mixed batches and failed progress writes. Page and control tests verify that only a
completed retry clears the pending notice; partial and failed retries preserve it.

PR #533 evidence clarification (November 24, 2026): the PostgreSQL rollback, concurrency
and grant results are local evidence, not CI evidence. The database suite remains opt-in;
a disposable-database CI job is follow-up work, as the review proposes. Human schema review
and migration application remain required before deployment.
## GPX tracks by visit and latest five (#334) — November 20, 2026

The story number, points and priority are not assigned. These checks use issue #334. Paths are
relative to `webapp/`. The migration `20261120190000_link_gpx_tracks_to_visits.sql` adds
`gpx_tracks.form_response_id` and drops the old browser insert policy; a human must apply it
before the new queries run against the database. Existing tracks keep a null link and show as
"No visit recorded".

| Check | Success and failure cases | Test paths | Status |
|---|---|---|---|
| #334 AT1 | A site shows its latest five tracks by default. A mixed list hides the sixth and older tracks until the user asks. The control restores both views. | `__tests__/app/v2/GpxTracks.test.tsx`, `__tests__/components/GpxTrackUpload.test.tsx` | Jest pass; human browser check pending |
| #334 AT2 | A new upload needs a current active visit of the same site, and the visit query checks id, site, active and archived. The old browser insert policy is dropped. A missing, inactive, archived, fractional, non-number or other-site visit is refused. The shared visit action refuses a site the caller cannot see, and Escape resets the visit choice so a reopened sheet cannot reuse it. | `__tests__/lib/gpx-track-actions.test.ts`, `__tests__/components/queries.gpxTracks.test.ts`, `__tests__/app/api/v1/tracks.test.ts`, `__tests__/app/v2/GpxTracks.test.tsx`, `__tests__/components/GpxTrackUpload.test.tsx` | Jest pass; database check needs the migration |
| #334 AT3 | Each track row names its visit and inspection number. An older row without a link says "No visit recorded". The API reads the visit with the service role, as the classic page does. A steward gets no visit details for an archived report; an admin does. | `__tests__/app/api/v1/tracks.test.ts`, `__tests__/components/queries.gpxTracks.test.ts`, `__tests__/app/v2/GpxTracks.test.tsx`, `__tests__/components/GpxTrackUpload.test.tsx` | Jest pass |
| #334 AT4 | The schema, API, UI heuristics, keyboard use and test records are updated. | `20261120190000_link_gpx_tracks_to_visits.sql`, this table, [API](api-documentation.md), [UI](ui-design.md), [Project Management](project-management.md) | Updated; human applies the migration |
| #627 AT1, new inspections | Reopening the GPX visit picker for the same site loads a newly published inspection. A failed publication rolls back and keeps the cached visit list. | `__tests__/pages/FormSubmissionPrevention.test.tsx` | Jest pass with mocked API and submission. Browser check pending. |
| #334 Done | The Product Owner gives the story a number, points and priority, and updates the story map. | [User Stories](user-stories.md) | Open; needs the Product Owner |

## GPX access checks (#636)

| Acceptance check | Jest evidence |
| --- | --- |
| The route, track reads and upload accept approved stewards and admins. The visit API retains its 401 and 403 responses and rejects callers before looking up a site. | `__tests__/app/api/v1/tracks.test.ts`, `__tests__/components/queries.gpxTracks.test.ts`, `__tests__/lib/gpx-track-actions.test.ts` |
| The visit picker and upload check site visibility and restrict the visit to a current, active report of that site. The API and classic track list keep archived visit details for admins only. | Same test files. Supabase and Storage are mocked. |
| Read a stored line on map load instead of downloading the GPX file. | `__tests__/components/queries.gpxTracks.test.ts` (#636): a row with `map_line` is drawn with no download; an older row is read from its file once and its line is stored (`update ... is map_line null`); a failed store still draws the line; an unreadable file is skipped. `__tests__/lib/gpx-track-actions.test.ts` (#636): `saveGpxTrack` saves `map_line` with the row. Migration `20261128120000_store_gpx_map_line.sql` needs Green schema review. |

## F014a report owner picker — issue #530 (November 20, 2026)

The paths below are relative to `webapp/`. All checks use mock data.

| Acceptance test | Success and failure cases | Test paths | Status |
|---|---|---|---|
| F014a AT1 | An owner option shows the display name, member number and email of the linked person. A login with no linked person shows its email only. | `__tests__/lib/admin-actions.test.ts`, `__tests__/app/v2/adminGoLive.test.tsx` | Automated; Jest pass |
| F014a AT2 | Options are sorted by display name. Two people with the same name stay apart by member number and email. A login with no display name sorts after the named people. | `__tests__/app/v2/adminGoLive.test.tsx` | Automated; Jest pass |
| F014a AT3 | A login with no display name or member number can still be selected, and the report goes to that login. A failed save keeps the selection and shows the error. | `__tests__/app/v2/adminGoLive.test.tsx` | Automated; Jest pass |

No Cypress test was added or run: the repository rules prohibit Cypress because some tasks
write to production. React interaction tests cover the owner select. Human review and real
browser acceptance remain pending.

## Sprint 5 migration QA (#573)

Evidence dated **November 24, 2026** (Edmonton) on the pinned candidates in the
[isolated migration rehearsal](sprint-5-migration-evidence.md). SQL cases use
`webapp/supabase/tests/sprint_5_migration_checks.sql`. The runner is
`webapp/scripts/verify_sprint_5_migrations.sh`. The release owner repeats relevant checks on
the integrated, verified QA build.

| QA case | Test path or evidence | Outcome and remaining dependency |
| --- | --- | --- |
| S5-DEL-03 | `sprint_5_migration_checks.sql` | Local database pass. 17 impact keys match the synthetic records, including distinct unshared photo paths. |
| S5-DEL-14 | `sprint_5_migration_checks.sql` | Database rollback passed after a forced queue insert refusal. The site row, complete impact result and queue contents matched their values before the refusal. Jayden Ngo verifies the bucket stays unchanged during the failure on the integrated app with [#583](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/583). |
| S5-DEL-17 | `verify_sprint_5_migrations.sh` | Local database pass. The second apply preserved the pending cleanup record, and the impact function ran. |
| S5-DEL-18 | `sprint_5_migration_checks.sql` | The ten optional counts were zero in the database with the tables out of scope. Jayden Ngo verifies the dialog on that schema. |
| S5-DEL-19 | `webapp/__tests__/app/v2/adminSitesBar.test.tsx`, `webapp/__tests__/pages/AdminSites.archived.test.tsx` on [#533](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/533) | Candidate Jest passed with incomplete count payloads. Jayden Ngo verifies both dialogs against the old shape in a browser. |
| S5-DEL-24 | `sprint_5_migration_checks.sql` | Authenticated SQL reads and writes were denied. Service-role reads worked. Jayden Ngo checks the browser client on the integrated QA build. |
| S5-DEL-30 | [Migration rehearsal](sprint-5-migration-evidence.md) | Release gate open. Alissa Pepino and Jayden Ngo track Green review. Saumya Patel records manual apply. Jayden Ngo records the browser check. |
| S5-GPX-07 | `webapp/__tests__/lib/gpx-track-actions.test.ts` on [#534](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/534) | Candidate Jest confirms a failed visit lookup skips insert and requests staged file removal. Abhinav Bhattarai verifies rollback and object removal against the isolated services. |
| S5-GPX-26 | `sprint_5_migration_checks.sql`, `webapp/__tests__/lib/gpx-track-actions.test.ts` on [#534](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/534) | Database index, foreign key, policy removal and service insert checks passed. Candidate Jest checks that the action checks the visit before insert. Abhinav Bhattarai verifies the integrated upload. |
| S5-GPX-30 | [Migration rehearsal](sprint-5-migration-evidence.md) | Release gate open. Saumya Patel records manual apply. Abhinav Bhattarai runs the upload and read flows in a browser. |
| S5-AST-21 | `verify_sprint_5_migrations.sh`, `webapp/__tests__/app/api/v1/assetsRoute.test.ts` on [#535](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/535) | PostgREST returned the missing-function code before migration and reached the new function after reload. Candidate Jest checks the safe 500 on a database error. Jayden Ngo verifies the exact HTTP response and log on the integrated app with a stale cache. |
| S5-AST-32 | [Migration rehearsal](sprint-5-migration-evidence.md), [#585](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/585) | Release gate open. Saumya Patel records manual apply. Jayden Ngo records Cypress edit results, screenshots, contrast and deployed checks. |
| S5-ORG-20 | `verify_sprint_5_migrations.sh` | Local database pass. Both functions replaced without error and the organization row matched before and after the repeat. |
| S5-ORG-25 | [Migration rehearsal](sprint-5-migration-evidence.md), [#590](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/590) | Release gate open. Jayden Ngo records the handoff and Cypress checks and tracks the decision on linked organizations. Saumya Patel records manual apply. |
| S5-ARC-11 | `sprint_5_migration_checks.sql` | Local database pass. The archive and note persisted together. Rejection of the note insert rolled back both. |
| S5-ARC-23 | `sprint_5_migration_checks.sql`, `verify_sprint_5_migrations.sh` | Local rollback, grant and persisted read passed. Saumya Patel records manual apply and Abhinav Bhattarai verifies the integrated archive flow. |
| S5-X-16 | `verify_sprint_5_migrations.sh` | Local database pass. All six files succeeded on the first and repeat passes. Retained organization, site and queue snapshots matched. |
