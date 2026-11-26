# Sprint 5 QA Evidence and Dependencies

**Date:** 24 November 2026
**Target:** `sprint-5` at commit `5e6009cf`
**Plan:** [Sprint 5 QA Test Plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md)
**Issues:** #576, #577, #584, #589, #591, #592, #593, #595

## 1. What this page covers

This page records the evidence that is available for the eight QA issues assigned to the QA
owner. It also records the dependency that blocks each remaining case.

## 2. Environment and limits

- The target is the `sprint-5` branch. The open feature pull requests are not in this tree.
- No isolated browser session was available. The manual cases need one.
- No local Supabase stack was started for this record. The database suites skipped.
- AGENTS.md prohibits a Cypress run in this environment. The browser cases stay manual.
- The Jest tests use mocks. A pass proves the component or route logic. It does not prove the
  real network, storage, mailbox or database behavior.

## 3. Automated baseline

Command:

```bash
cd webapp
npx jest --maxWorkers=50% --forceExit
```

Result on `sprint-5` at `5e6009cf`:

| Measure | Value |
| --- | --- |
| Test suites | 251 of 252 passed |
| Tests | 4,130 of 4,421 passed |
| Failed tests | 2 |
| Skipped tests | 289 |
| Database suites | Skipped: `SUPABASE_LOCAL_URL` is not set |

The 2 failures are in `webapp/__tests__/app/v2/focusRing.test.ts`:

- `(v2 contrast AT2) keeps placeholders above 4.5:1 on fields (night=false)`
- `(v2 contrast AT2) keeps placeholders above 4.5:1 on fields (night=true)`

Both fail with `Expected: "var(--ink-2)", Received: undefined`. The test reads a style value that
jsdom does not resolve. This is a test-environment failure, not proof of a rendered contrast
defect. A browser check is necessary to close it.

## 4. Issue status

### 4.1 #576 — Network, retry and failure states

| Cases | Automated evidence | Status |
| --- | --- | --- |
| S5-PM-07, S5-PM-17, S5-PM-30, S5-PM-37, S5-PM-48 | `__tests__/app/v2/PeopleView.test.tsx`, `__tests__/app/v2/personFrankAnswers.test.tsx`, `__tests__/lib/personFrankAnswers.test.ts` | Mocked pass. A real slow or offline browser case is Blocked. |
| S5-DEL-05, S5-DEL-13, S5-DEL-20 | None on `sprint-5`. `__tests__/components/SitePhotoCleanupButton.test.tsx` arrives with PR #533. | Blocked on #533 and a storage-failure run. |
| S5-GPX-21, S5-GPX-22 | `__tests__/app/v2/GpxTracks.test.tsx`, `__tests__/components/GpxTrackUpload.test.tsx` | Mocked pass. A blocked request in a browser is Blocked. |
| S5-AST-13 | `__tests__/app/v2/SiteAssets.test.tsx` | Mocked pass. Offline save is Blocked. |
| S5-DASH-05 | `__tests__/pages/AdminDashboard.test.tsx` | Mocked pass. Slow 3G is Blocked. |
| S5-OWN-07, S5-OWN-09 | `__tests__/app/v2/adminGoLive.test.tsx` | Mocked pass. Offline save is Blocked. |
| S5-PDF-18, S5-PDF-19 | `__tests__/components/PdfExportModal.test.tsx` | Mocked pass. A blocked question-list read is Blocked. |
| S5-MEM-04, S5-MEM-12 | `__tests__/app/v2/AccountsView.test.tsx` | Mocked pass. A blocked `person_logins` read is Blocked. |
| S5-ODOC-11, S5-ORG-04 | The organization files are not in `sprint-5` | Blocked on PR #541. |
| S5-WO-03, S5-WO-04, S5-WO-05, S5-WO-07, S5-WO-08 | `__tests__/app/v2/WorkOrdersPage.test.tsx` | Mocked pass. A slow read and a cache refresh are Blocked. |
| S5-TERM-04, S5-TERM-09 | `__tests__/app/v2/myMembership.test.tsx` | Mocked pass. A blocked read is Blocked. |
| S5-ARC-12, S5-ARC-13, S5-ARC-14 | `__tests__/pages/ArchiveReportModal.test.tsx` | Mocked pass for the classic dialog. The v2 sheet needs PR #556. |
| S5-PROF-01, S5-PROF-02, S5-PROF-03, S5-PROF-06, S5-PROF-07, S5-PROF-08, S5-PROF-10 | `__tests__/app/v2/myMembership.test.tsx`, `__tests__/app/v2/useApi.test.tsx` | Mocked pass. A slow network is Blocked. |
| S5-PROF-17 | None | Blocked: one human slow-network browser run. |
| S5-X-08 | The section test files above | Mocked pass. A browser offline run is Blocked. |

The 39 cases need one isolated browser session with DevTools network control. Suggested owner:
QA / web app owner. Dependency: the QA environment from #574.

### 4.2 #577 — Keyboard, screen reader and viewport

| Cases | Automated evidence | Status |
| --- | --- | --- |
| S5-AST-15, S5-PRI-17, S5-WO-18, S5-X-12 | `__tests__/app/v2/SiteAssets.test.tsx`, `__tests__/components/SitePriority.test.tsx`, `__tests__/app/v2/WorkOrdersPage.test.tsx`, `__tests__/app/v2/focusRing.test.ts` | Mocked pass, except the 2 focus-ring failures above. |
| S5-TERM-11, S5-TERM-12 | `__tests__/app/v2/myMembership.test.tsx`, `__tests__/app/v2/focusRing.test.ts` | Focus move is mocked. The contrast test fails on the placeholder case. The terms text contrast (5.40:1 and 6.33:1) is unverified. |
| All other cases in the issue | None | Blocked: NVDA or VoiceOver, 375 × 667, 320 × 720 for Accounts, 200% zoom. |

Suggested owner: QA / web app owner. Dependency: a human accessibility session on the merged
target.

### 4.3 #584 — GPX tracks, linked visits and file boundaries

Automated evidence:

- `__tests__/app/api/v1/tracks.test.ts`
- `__tests__/app/v2/GpxTracks.test.tsx`
- `__tests__/components/GpxTrackUpload.test.tsx`
- `__tests__/components/queries.gpxTracks.test.ts`
- `__tests__/lib/gpx-track-actions.test.ts`

All pass in the baseline Jest run. The tests use mocks for Storage and the visit check.

The seed `webapp/scripts/e2e_seed.js` creates two tracks and no visit links. The issue needs seven
tracks, five linked visits, one archived visit, one inactive visit, one legacy track and one empty
site. The migration `20261120190000_link_gpx_tracks_to_visits.sql` is from PR #534 and is not in
`sprint-5`.

Status: Blocked on PR #534, a seed extension and one browser run. Suggested owner: QA / GPX owner.

### 4.4 #589 — Owner reassignment fixtures

Automated evidence:

- `__tests__/app/v2/adminGoLive.test.tsx`
- `__tests__/lib/admin-actions.test.ts`

Both pass in the baseline Jest run. The tests use mocks for the account list and the save.

The seed has no Amy Bell, Zoe Adams, two Alex Kim people or no-link account. PR #537 (report owner
picker) is approved but not in `sprint-5`.

Status: Blocked on PR #537, the fixtures in Section 5 of the plan and one browser run. Suggested
owner: QA / Reports owner.

### 4.5 #591 — Selected-report PDF exports

Automated evidence:

- `__tests__/app/api/pdf.test.ts`
- `__tests__/components/PdfExportModal.test.tsx`
- `__tests__/components/queries.exportPaging.test.ts`
- `__tests__/lib/pdfDataFetcher.test.ts`

All pass in the baseline Jest run. The tests use mocks for the report set and the PDF job.

The seed has one active report. The issue needs active, disabled, unpublished and archived reports
on two sites. PR #538 is not in `sprint-5`.

Status: Blocked on PR #538, the report fixtures and one PDF check. Suggested owner: QA / PDF owner.

### 4.6 #592 — Archive notes, classic and v2 flows

Automated evidence:

- `__tests__/pages/ArchiveReportModal.test.tsx` (classic archive flow)

The note migration `20261123000000_add_report_archive_notes.sql` and
`__tests__/app/v2/adminArchivedReports.test.tsx` are not in `sprint-5`. PR #556 adds them.

Status: Blocked on PR #556 and its migration. Suggested owner: QA / Reports owner.

### 4.7 #593 — QA plan references and release documentation

| Case | Finding | Status |
| --- | --- | --- |
| S5-PM-53 | `docs/sapaa-dev-production-deployment.md` has sections 1 to 10 and no section 11. The G02 and G05–G07 checks are in `docs/poc-client-requirements.md:111-116` and `:159`, and in `docs/project-management.md:1944`. PR #520 adds section 11. | The plan reference is corrected on branch `docs/sprint-5-qa-test-plan`. |
| S5-ODOC-13 | The plan names four PoC guide sections. The guide does not use those headings. | Docs gap. The guide owner must add or rename the sections after PR #540 and #541. |
| S5-ODOC-14 | The documented SQL for a missing organization is not in `sprint-5`. | Blocked on PR #540. |
| S5-ODOC-15 | The handoff and Super-User creation steps need the handoff environment. | Blocked. |
| S5-ORG-26 | `docs/api-documentation.md:868` says "Only organization admins can do this." `:877` and `webapp/lib/api/v1/server/auth.ts:26` say "Only an organization admin can do this." `webapp/lib/api/v1/server/orgSites.ts:8` uses the plural form. The two forms apply to different checks. | Recorded. The wording is a docs follow-up, not a behavior defect. |
| S5-PRI-19 | `docs/user-guide/admin.md:797-803` says "Type a score", "Select Save", and the image alt text says "Save and Cancel buttons". The new form uses radio rows and "Save scores". The guide also does not say that the total stays "–" until all three scores are picked. | Docs gap. Fix with PR #550. |
| S5-ARC-24 | The admin guide has no report-archive reason section. The archive-site section at `:822` is a different flow. | Docs gap. Fix with PR #556. |
| S5-X-19 | The API messages and fields were not compared one by one in this record. | Blocked: needs the isolated API run with fixtures. |

### 4.8 #595 — Input limits, concurrent edits and empty states

| Case | Automated evidence | Status |
| --- | --- | --- |
| S5-X-06 | No test inserts `<script>` into every field. React escapes the values. | Blocked: one browser check on the merged target. |
| S5-X-07 | `__tests__/components/GpxTrackUpload.test.tsx` (50 MB), `__tests__/lib/gpx-track-actions.test.ts`, `__tests__/lib/personProfileActions.test.ts` (500-character biography) | Mocked pass for the GPX 50 MB and the biography limits. The 100-character name case arrives with #520 and the 2,000-character note case with #556. The remaining limits need the UI. |
| S5-X-09 | API tests for work orders, conditions, sites and certification types cover the 409 and conflict paths. | Mocked pass. The two-tab browser case is Blocked. |
| S5-X-10 | API tests for inactive and archived sites cover the refusals. | Mocked pass. The deleted-site UI case is Blocked. |
| S5-X-11 | Component tests cover the empty lists for People, Reports, Accounts, conditions and work orders. | Mocked pass. The visual empty-state check is Blocked. |

Suggested owner: QA / web app owner.

## 5. Dependencies and owners

| Issue | Dependency | Owner |
| --- | --- | --- |
| #576 | Isolated browser session with network control | QA / web app owner |
| #577 | NVDA or VoiceOver; 375 px, 320 px and 200% zoom runs | QA / web app owner |
| #584 | PR #534; GPX seed fixtures; one browser run | QA / GPX owner |
| #589 | PR #537; owner-picker fixtures; one browser run | QA / Reports owner |
| #591 | PR #538; report fixtures; one PDF run | QA / PDF owner |
| #592 | PR #556 and its migration; one browser run | QA / Reports owner |
| #593 | PR #520 for section 11; PR #550 and #556 for the guide gaps | Docs owner |
| #595 | Isolated browser session; PR #538 and #556 for the archive and PDF limits | QA / web app owner |

## 6. Next steps

1. Merge PR #534, #537, #538, #541, #550 and #556 into the QA target.
2. Provision the isolated environment from #574: database, storage, mailbox, second organization
   and the Edmonton test clock.
3. Add the fixtures from Section 5 of the plan to the E2E seed.
4. Run the manual cases in the plan order. Replace each Blocked row with a dated result.
5. Rerun the commands in Section 3 on the merged target.
