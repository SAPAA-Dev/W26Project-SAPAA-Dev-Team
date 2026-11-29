# Sprint 5 QA: site deletion and photo cleanup (#583)

This file records the local QA run for [#583](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/583). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Synthetic rows from `webapp/supabase/tests/sprint_5_migration_checks.sql` and the database test suite. |
| Result | Pass 0, Fail 0, Blocked 0, Not run 16 (16 cases) |

## How the run was made

1. From `webapp/`: `supabase db reset --local` on `a1b9c2ec`.
2. `npm run test:db` (Jest, local Supabase). `__tests__/db/site-delete-cleanup.test.ts` passed 14 of 14.
3. Run the migration checks for #573 (impact counts, rollback, queue grants).

The browser and Storage cases need the deletion fixtures on their own stack. They were not run.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-DEL-01 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-02 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-04 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-06 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-07 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-08 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-09 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-10 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-11 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-12 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-15 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-16 | 2026-11-27 | local `a1b9c2ec` | Not run | Database part passed: with the site row locked for 3 s, a condition photo insert returned `PT409: The site is being changed. Reload and try again.` after 1.2 s. With a 0.5 s lock it saved after 0.32 s (migration `20261126000000`). | The browser part (the app message after a 409). Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-21 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-22 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-27 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-28 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#583 section), older commit. | The disposable site deletion fixtures (`webapp/scripts/qa/site-delete-fixtures.mjs`, its own stack on port 55821) and a browser. Owner: Jayden Ngo (`jaydonos`). |

## Coverage on November 28, 2026

The first table records the single run of 2026-11-27. This table gives one row for every case of the issue. It combines that run with the earlier records in the [traceability matrix](../../traceability-matrix.md) and with checks run on 2026-11-28 on the local stack (local Docker Supabase project `webapp`, 75 migrations). A database check on 2026-11-28 ran in a transaction that was rolled back. "Jest" means mocked tests: they prove the logic, not the browser, network or database. Where a row says "pending", the named owner has the remaining step. No Cypress run was made on 2026-11-28.

| Case | Outcome or owner | Date | Evidence or remaining dependency |
| --- | --- | --- | --- |
| S5-DEL-01 | Pass | 2026-11-24, 2026-11-28 | Chrome on the #533 candidate: the v2 dialog named the site and showed 13 delete labels and 3 keep labels with the expected counts. `adminSitesBar.test.tsx` passes on 2026-11-28. |
| S5-DEL-02 | Pass | 2026-11-24, 2026-11-28 | Chrome: the classic dialog matched v2. `AdminSites.archived.test.tsx` passes on 2026-11-28. |
| S5-DEL-04 | Pass | 2026-11-24, 2026-11-28 | Cancel and Close in both interfaces kept the archived site and created no job; Cancel has focus first. `AdminSites.archived.test.tsx` passes. |
| S5-DEL-06 | Pass | 2026-11-24, 2026-11-28 | v2 confirm: SQL found no site or deletable linked rows. 5 database suites, 41 tests, 0 failed (`site-delete-cleanup`, `site-assets`, `organization-management`, `gpx-track-path-policy`, `site-boundary-links`) on the local stack on 2026-11-28. |
| S5-DEL-07 | Pass | 2026-11-24 | SQL found the report, answer, attachment and homepage image; their site links were null and the attachment kept its report link. |
| S5-DEL-08 | Plan mismatch (retention passes); owner Jayden Ngo (`jaydonos`) | 2026-11-24 | The normal delete keeps the shared photo in Storage and on the surviving condition, but queues no job for the shared path, so there is no completed job. The plan row expects a completed job. A stale-job fixture showed retry completes a shared job and keeps its object. Smallest fix: change the plan row to say the shared path is not queued. |
| S5-DEL-09 | Pass | 2026-11-24 | Storage listing after the v2 delete: the unshared object is gone, its queue row completed, shared and unrelated objects remain. |
| S5-DEL-10 | Pass | 2026-11-24, 2026-11-28 | With isolated Storage stopped the delete committed, a pending job remained, the server logged the site ID and Storage error; with delete credentials refused both interfaces showed the pending notice. `queries.archive-site.test.ts` passes on 2026-11-28. |
| S5-DEL-11 | Pass | 2026-11-24, 2026-11-28 | Classic retry succeeded after credentials were restored. `SitePhotoCleanupButton.test.tsx` passes (busy state, announced completion). |
| S5-DEL-12 | Pass | 2026-11-24, 2026-11-28 | 101-object fixture: one job and one object after the first retry; the second retry completed the queue. `SitePhotoCleanupButton.test.tsx` passes. |
| S5-DEL-15 | Pass | 2026-11-24, 2026-11-28 | The real condition route returned 400 with the reuse guidance for pending and completed paths; the unqueued control returned 200. `sitePhotoWrites.test.ts` passes on 2026-11-28. |
| S5-DEL-16 | Pass (database and route); browser message pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | Two database sessions: conflicting close and delete returned `PT409`, the delete committed, no deadlock. 5 database suites, 41 tests, 0 failed (`site-delete-cleanup`, `site-assets`, `organization-management`, `gpx-track-path-policy`, `site-boundary-links`). Route tests check the 409 mapping. Remaining: the app message after a 409 in a browser. |
| S5-DEL-21 | Pass | 2026-11-24, 2026-11-28 | v2 archive kept all 17 impact counts, three Storage objects and an empty queue. `queries.archive-site.test.ts` passes. |
| S5-DEL-22 | Pass (restore); failure copy pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | Restore in both interfaces cleared `archived_at` and kept report and impact counts. `AdminSites.archived.test.tsx` covers a failed restore (`Failed to restore site`). Remaining: the failure copy on the integrated build. |
| S5-DEL-27 | Partial; visual map check pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24 | After deletion the map endpoint returned the same synthetic polygon with a null site link. Remaining: look at the sites map in a browser. |
| S5-DEL-28 | Pass | 2026-11-24, 2026-11-28 | v2 delete then classic retry, and classic delete then v2 retry, both completed; a failed retry kept the classic notice. `SitePhotoCleanupButton.test.tsx` passes. |

### Plan mismatch

**S5-DEL-08.** The app keeps the shared photo and queues no job for it. The plan row expects a completed job. Change the plan row. No app change.
