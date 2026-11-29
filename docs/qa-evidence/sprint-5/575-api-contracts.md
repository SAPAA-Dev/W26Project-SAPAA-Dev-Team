# Sprint 5 QA: API contracts and authorization (#575)

This file records the local QA run for [#575](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/575). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Accounts and rows from `webapp/scripts/e2e_seed.js` on the local stack. `webapp/supabase/fixtures/sprint-5-api-contracts.sql` adds two `QA575` sites, six visits and three assets. |
| Result | Pass 12, Fail 1, Blocked 0, Not run 8 (21 cases) |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`), then `node scripts/e2e_seed.js` for the synthetic accounts.
2. Load the fixture through the container socket. It refuses a TCP connection: `docker exec -i supabase_db_webapp psql -X -U postgres -v ON_ERROR_STOP=1 < supabase/fixtures/sprint-5-api-contracts.sql`. Run it from `webapp/`, the directory of step 1. The target is the disposable local container `supabase_db_webapp` only. Before loading, confirm that `docker ps` lists it and that `supabase status` shows the API on `127.0.0.1:54321`. The fixture deletes and recreates QA575 rows, so never point it at a hosted database.
3. The app was built with `next build` and served with `next start -p 3107`. Its environment came from the seed output (local Supabase URL and keys only). The S3 endpoint was set to `http://127.0.0.1:4566` with fake keys, so no AWS request could leave the machine.
4. Sign in the E2E admin and steward with `@supabase/ssr` and send the requests with their session cookies. Read row counts with SQL before and after each refusal. For S5-ORG-21, make the E2E admin a Super-User with `set_super_user` (local bootstrap), rename `rename_organization` for the last request, then undo both.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-PM-14 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A server action. Replay the save request with a planted ID from the browser network panel. Owner: Jayden Ngo (`jaydonos`). |
| S5-PM-15 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A server action. Replay a member save with `otherNames` from the browser network panel. Owner: Jayden Ngo (`jaydonos`). |
| S5-PM-54 | 2026-11-27 | local `a1b9c2ec` | Pass | Admin created a token (200, value redacted). With the token: `GET /api/v1/data` 200, `GET /api/v1/sites` 200, `POST /api/v1/admin/tokens` 403 `A token can only read data.` Revoke: 200. The revoked token then got 401 `The token is expired or revoked.` | - |
| S5-GPX-06 | 2026-11-27 | local `a1b9c2ec` | Fail | All 8 calls returned 400 and inserted 0 tracks. Inactive (55), archived (56) and other-site (58) visits returned `The selected visit was not found on this site. Choose another visit.` Missing, `null`, `1.5`, `-1` and `"abc"` returned `formResponseId is required.` The staged file was removed (0 objects left). | Copy differs from the plan. See Failures. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-25 | 2026-11-27 | local `a1b9c2ec` | Pass | Path in another user's folder: 400 `The uploaded file does not belong to your account.` `../...` and `not-a-path`: 400 `The upload path is not valid.` Track rows 2 before and after. | - |
| S5-GPX-27 | 2026-11-27 | local `a1b9c2ec` | Pass | `GET .../tracks/visits` 200 listed visits 53 (Nov 20), 57 (Nov 17), 54 (Nov 10), newest first. The inactive (55), archived (56) and other-site (58) visits were absent. | - |
| S5-AST-12 | 2026-11-27 | local `a1b9c2ec` | Pass | Parent from site B: 400 `The parent must be an asset of this site.` Asset of site B under site A: 404 `Asset not found at this site.` MD5 of the QA575 asset rows unchanged. | - |
| S5-AST-18 | 2026-11-27 | local `a1b9c2ec` | Pass | Bad JSON: 400 `The body must be JSON.` `{}`: 400 `Send at least one field to change.` `color`, `id` and `site_id`: 400 `Send only the asset fields to change.` Rows unchanged. | - |
| S5-AST-19 | 2026-11-27 | local `a1b9c2ec` | Pass | IDs `0`, `-1`, `1.5`, `abc` and `99999999999999999999`: each 400 `The asset id is not valid.` Rows unchanged. | - |
| S5-AST-20 | 2026-11-27 | local `a1b9c2ec` | Pass | A patch with only `notes` returned 200. Site link, parent, type, name, ownership, creator and created time were the same before and after. Only `notes` changed. | - |
| S5-DASH-15 | 2026-11-27 | local `a1b9c2ec` | Pass | With a personal access token, `GET /api/v1/reports?paged=1&inactiveSites=1` returned 403 `Sign in to use the report list filters.` | - |
| S5-OWN-15 | 2026-11-27 | local `a1b9c2ec` | Not run | - | `getAllUsers` is a server action. Call it with a steward and a signed-out session from the browser. Owner: Jayden Ngo (`jaydonos`). |
| S5-PDF-07 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker that reads the reports did not run locally. Generate the two exports and read the PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-13 | 2026-11-27 | local `a1b9c2ec` | Pass | `POST /api/pdf` (multi-site) with `selectedResponseIds: []` and with `[987654321]`: both 400 `Select at least one valid inspection.` `S26_pdf_jobs` rows: 0 before and after. | - |
| S5-ODOC-12 | 2026-11-27 | local `a1b9c2ec` | Pass | `GET /api/v1/sites/QA575%20No%20Such%20Site` returned 404 `Site not found.` The page showed **We couldn’t find that site.** in `org_sites.cy.ts` (8.0.2 AT2 failure). That test timed out at 4 s on the first, cold run and passed on the rerun. | - |
| S5-ORG-18 | 2026-11-27 | local `a1b9c2ec` | Pass | `abc` and `0`: 400 `Enter a valid organization ID.` `999999`: 404 `Organization not found.` ID 2: 200 with the archived site `QA575 Archived Org Site` (`archived: true`) and the `canManage` field. | - |
| S5-ORG-21 | 2026-11-27 | local `a1b9c2ec` | Pass | As a Super-User: bad JSON 400 `The body must be JSON.`, `{"name":42}` 400 `Enter an organization name.`, missing ID 404 `Organization not found.`, function renamed 503 `Organization renaming is unavailable on this server.` Organization rows had the same MD5. A plain admin got 403 `Only a Super-User can change an organization.` | - |
| S5-PRI-15 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A server action. Send an invalid and a deleted site ID from the browser network panel. Owner: Jayden Ngo (`jaydonos`). |
| S5-ARC-17 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A server action. Archive with an invalid ID and an archived report from the browser. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-20 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A server action. Send a number, an object and an array as the reason from the browser. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-X-05 | 2026-11-27 | local `a1b9c2ec` | Not run | - | Replay every server action with no session and with a lower role from the browser network panel. Owner: Jayden Ngo (`jaydonos`). |

## Failures

**S5-GPX-06 (copy).** Steps: as the steward, `POST /api/v1/sites/{slug}/tracks` with a staged path, a file name and
`formResponseId` missing, `null`, `1.5`, `-1` or `"abc"`. Expected: **The selected visit was not found on this site.
Choose another visit.** or **Choose the visit this track belongs to.** Actual: HTTP 400 `formResponseId is required.`
No row is inserted and the staged file is removed, so the data rule holds. Only the message differs.
Source: `webapp/lib/api/v1/server/tracks.ts:115-118`. The #534 record in the traceability matrix noted the same difference.

## Coverage on November 28, 2026

The first table records the single run of 2026-11-27. This table gives one row for every case of the issue. It combines that run with the earlier records in the [traceability matrix](../../traceability-matrix.md) and with checks run on 2026-11-28 on the local stack (local Docker Supabase project `webapp`, 75 migrations). A database check on 2026-11-28 ran in a transaction that was rolled back. "Jest" means mocked tests: they prove the logic, not the browser, network or database. Where a row says "pending", the named owner has the remaining step. No Cypress run was made on 2026-11-28.

| Case | Outcome or owner | Date | Evidence or remaining dependency |
| --- | --- | --- | --- |
| S5-PM-14 | Pass (Jest); browser replay pending, owner Jayden Ngo (`jaydonos`) | 2026-11-28 | `personProfileActions.test.ts` `(#501) saves my first and last name on my own person, never on an id the client sends`: a patch with `id` and `personId` writes only person 1. Remaining: replay with a real member session and read both saved rows. |
| S5-PM-15 | Pass (Jest); browser replay pending, owner Jayden Ngo (`jaydonos`) | 2026-11-28 | `personProfileActions.test.ts` `(#501) refuses a member change to other names and writes nothing`: `Only an admin can change other names.` Remaining: replay in a browser and read the saved row. |
| S5-PM-54 | Pass; release smoke pending, owner Saumya Patel (`snp05016`), release owner | 2026-11-27 | `scripts/qa/api-token-smoke.mjs` on the local stack: token created, `GET /api/v1/data` and `/sites` 200, `POST /api/v1/admin/tokens` 403, revoke 200, revoked token 401. The #436 smoke on the deployed build stays with the release owner. |
| S5-GPX-06 | Copy mismatch (app defect, minor); owner Abhinav Bhattarai (`abhinav-bhattarai8`) | 2026-11-27 | 8 calls, all 400, 0 tracks inserted, staged file removed. Inactive, archived and other-site visits return the expected text. Missing, `null`, `1.5`, `-1` and `"abc"` return `formResponseId is required.` instead of the plan text. Source `webapp/lib/api/v1/server/tracks.ts:103`. |
| S5-GPX-25 | Pass | 2026-11-27 | Foreign-user path: 400 `The uploaded file does not belong to your account.` `../...` and `not-a-path`: 400 `The upload path is not valid.` Track rows 2 before and after. |
| S5-GPX-27 | Pass | 2026-11-27, 2026-11-28 | `GET .../tracks/visits` 200, visits 53, 57, 54 newest first; inactive (55), archived (56) and other-site (58) visits absent. `queries.gpxTracks.test.ts` passes on 2026-11-28. |
| S5-AST-12 | Pass | 2026-11-27, 2026-11-28 | Parent from site B: 400 `The parent must be an asset of this site.` Asset of site B: 404 `Asset not found at this site.` Rows unchanged. `assets.test.ts` and `assetsRoute.test.ts` pass on 2026-11-28. |
| S5-AST-18 | Pass | 2026-11-27, 2026-11-28 | Bad JSON, `{}`, and `color`, `id`, `site_id` fields return the three expected 400 messages; rows unchanged. Route tests pass on 2026-11-28. |
| S5-AST-19 | Pass | 2026-11-27, 2026-11-28 | IDs `0`, `-1`, `1.5`, `abc`, `99999999999999999999`: each 400 `The asset id is not valid.` Rows unchanged. |
| S5-AST-20 | Pass | 2026-11-27, 2026-11-28 | A patch with only `notes` changed only `notes` (2026-11-27). Database test `(#365 AT1) applies twice, changes supplied fields and preserves omitted values and metadata` passes on the local stack on 2026-11-28. |
| S5-DASH-15 | Pass | 2026-11-27 | With a personal access token, `GET /api/v1/reports?paged=1&inactiveSites=1` returned 403 `Sign in to use the report list filters.` |
| S5-OWN-15 | Pass (Jest); isolated role sessions pending, owner Jayden Ngo (`jaydonos`) | 2026-11-28 | `admin-actions.test.ts` `(F010h AT1, S5-OWN-15) reads no account data for role ...`: steward, signed-out and unapproved admin get an empty list before any account read. `getAllUsers` is a server action, so the real-session replay needs a browser. |
| S5-PDF-07 | Pass (Jest); generated PDF pending, owner Abhinav Bhattarai (`abhinav-bhattarai8`) | 2026-11-28 | `pdf.test.ts` `(F004a AT2, S5-PDF-07) accepts an existing disabled report in a large mixed selection` and `pdfDataFetcher.test.ts` (active-only default, selected disabled report included) pass. A local route call queued one job (2026-11-24). Remaining: read the generated PDFs; the PDF worker does not run locally. |
| S5-PDF-13 | Pass | 2026-11-27, 2026-11-28 | Empty selection and `[987654321]`: 400 `Select at least one valid inspection.`, `S26_pdf_jobs` rows 0 before and after. `pdf.test.ts` passes on 2026-11-28. |
| S5-ODOC-12 | Pass | 2026-11-27 | `GET /api/v1/sites/QA575%20No%20Such%20Site` returned 404 `Site not found.`; the page showed `We couldn’t find that site.` in `org_sites.cy.ts` (8.0.2 AT2). |
| S5-ORG-18 | Pass | 2026-11-27, 2026-11-28 | `abc` and `0`: 400 `Enter a valid organization ID.` `999999`: 404 `Organization not found.` ID 2: 200 with the archived site and `canManage`. `organizations.test.ts` passes on 2026-11-28. |
| S5-ORG-21 | Pass | 2026-11-27, 2026-11-28 | Super-User: bad JSON 400, `{"name":42}` 400, missing ID 404, function renamed 503 `Organization renaming is unavailable on this server.` Rows unchanged; a plain admin got 403. |
| S5-PRI-15 | Pass (Jest); network replay pending, owner Jayden Ngo (`jaydonos`) | 2026-11-28 | `site-priority-actions.test.ts` `(2.0.12 AT1, S5-PRI-15)` refuses an invalid site ID before any database call (`Invalid site.`) and a deleted site (`That site does not exist.`). Remaining: replay from a browser and confirm no score row changes. |
| S5-ARC-17 | Pass (Jest); isolated replay pending, owner Abhinav Bhattarai (`abhinav-bhattarai8`) | 2026-11-28 | `queries.archive-report.test.ts` refuses invalid IDs (`A valid report ID is required.`) before an RPC and returns the database message for an already archived report. Remaining: repeat on an isolated migrated database and compare the timestamp and note count. |
| S5-ARC-20 | Pass (Jest); signed-in replay pending, owner Abhinav Bhattarai (`abhinav-bhattarai8`) | 2026-11-28 | `queries.archive-report.test.ts` `(F019a AT1) rejects invalid reason 42, {}, ["reason"]` before a database write (`The archive reason must be text.`). Remaining: replay as a signed-in Admin and check the report is unchanged. |
| S5-X-05 | Partial (Jest); inventory pending, owner Jayden Ngo (`jaydonos`) | 2026-11-28 | Signed-out, lower-role and unapproved refusals pass before privileged access in `admin-actions.test.ts`, `site-priority-actions.test.ts`, `queries.archive-report.test.ts` and the route suites. Remaining: inventory every changed server action on the integrated SHA and replay each without a session and with a lower role. |

### Classification of the failure

**S5-GPX-06** is an app copy defect, not a plan mismatch. The data rule holds. Smallest fix: in `webapp/lib/api/v1/server/tracks.ts:103` throw `Choose the visit this track belongs to.` (the text `saveGpxTrack` already returns) and update `__tests__/app/api/v1/tracks.test.ts:260`.
