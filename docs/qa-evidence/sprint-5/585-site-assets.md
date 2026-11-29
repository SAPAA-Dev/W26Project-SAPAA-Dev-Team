# Sprint 5 QA: site asset relationships and editing (#585)

This file records the local QA run for [#585](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/585). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Accounts and rows from `webapp/scripts/e2e_seed.js` on the local stack. |
| Result | Pass 1, Fail 0, Blocked 0, Not run 13 (14 cases) |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`), then `node scripts/e2e_seed.js` for the synthetic accounts.
2. The app was built with `next build` and served with `next start -p 3107`. Its environment came from the seed output (local Supabase URL and keys only). The S3 endpoint was set to `http://127.0.0.1:4566` with fake keys, so no AWS request could leave the machine.
3. Run `cypress/e2e/org_assets.cy.ts`: 7 of 7 passed (8.0.6 AT1 to AT3, #365 AT1 success and failure).
4. Run `__tests__/db/site-assets.test.ts` with `SUPABASE_LOCAL_URL` and `SUPABASE_LOCAL_DB_URL` set: 13 of 13 passed.

The asset fixture script targets the dedicated QA stack on port 55321, so it was not run on this stack.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-AST-01 | 2026-11-27 | local `a1b9c2ec` | Pass | `org_assets.cy.ts` as Admin: the Riverlot gate showed its three child signs on `/v2/sites/...`. **Add asset** and **Edit** were present. | - |
| S5-AST-02 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-03 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-04 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-05 | 2026-11-27 | local `a1b9c2ec` | Not run | First part passed in `org_assets.cy.ts` (#365 AT1 success): Save with no change showed `No changes to save.` and sent no PATCH. The change-and-revert part was not run. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-06 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-07 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-08 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-09 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-10 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-11 | 2026-11-27 | local `a1b9c2ec` | Not run | Database part passed: `__tests__/db/site-assets.test.ts` 13 of 13 with `SUPABASE_LOCAL_DB_URL` set, including "(#365 AT1, S5-AST-11) waits for the site lock before rejecting a concurrent parent cycle". The browser message was not checked. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-14 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-16 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-17 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#585 section), older commit. | A browser run of the case on the asset fixtures (`webapp/scripts/qa/sprint-5-site-assets.mjs`). Owner: Jayden Ngo (`jaydonos`). |

## Coverage on November 28, 2026

The first table records the single run of 2026-11-27. This table gives one row for every case of the issue. It combines that run with the earlier records in the [traceability matrix](../../traceability-matrix.md) and with checks run on 2026-11-28 on the local stack (local Docker Supabase project `webapp`, 75 migrations). A database check on 2026-11-28 ran in a transaction that was rolled back. "Jest" means mocked tests: they prove the logic, not the browser, network or database. Where a row says "pending", the named owner has the remaining step. No Cypress run was made on 2026-11-28.

| Case | Outcome or owner | Date | Evidence or remaining dependency |
| --- | --- | --- | --- |
| S5-AST-01 | Pass | 2026-11-24, 2026-11-27 | Chrome and `org_assets.cy.ts` (2026-11-27, 7 of 7): Admin sees parent and child, **Add asset** and **Edit**. |
| S5-AST-02 | Pass | 2026-11-24 | Chrome on the asset fixtures: the form closed, **Asset saved.** showed; name, ownership, lock and notes persisted after reload and a fresh API read. |
| S5-AST-03 | Pass | 2026-11-24 | Chrome: the sign moved to the other parent; the API read confirmed the parent and the child's other fields. |
| S5-AST-04 | Plan mismatch; owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | Parent, coordinates and lock become null, Type stays. Name and Notes become empty text, not null, because `site_assets.name` and `notes` are `text not null default ''` (`20261102000000_create_poc_sites_assets_conditions.sql:32,38`) and the route trims (`assets.ts:82-83`). Database test `(#365 AT1) clears optional fields and can detach a child` passes on 2026-11-28. Smallest fix: change the plan row to say Name and Notes become empty. |
| S5-AST-05 | Pass | 2026-11-24, 2026-11-27 | Chrome: unchanged and reverted edits showed `No changes to save.` and sent no PATCH. `org_assets.cy.ts` (2026-11-27) passes the unchanged case. |
| S5-AST-06 | Pass | 2026-11-24, 2026-11-28 | Chrome: Cancel kept the row and sent no write; **Add asset** opens clean. `SiteAssets.test.tsx` passes on 2026-11-28. |
| S5-AST-07 | Pass | 2026-11-24 | Chrome showed the marked Type field; the API returned 400 for each of the five invalid values with the expected message and no saved change. |
| S5-AST-08 | Pass | 2026-11-24 | Chrome marked the field invalid for an incomplete pair, out-of-range coordinates and text, and sent no PATCH. |
| S5-AST-09 | Pass | 2026-11-24, 2026-11-28 | Chrome: allowed location filled both fields to six decimals; denied showed `Your location could not be read.` `SiteAssets.test.tsx` passes. |
| S5-AST-10 | Pass | 2026-11-24, 2026-11-28 | The tree excludes self and descendants; default is the standalone choice. `SiteAssets.test.tsx` passes. |
| S5-AST-11 | Pass | 2026-11-24, 2026-11-28 | Descendant parent refused; two competing edits serialized, only the first stayed. Database test `(#365 AT1, S5-AST-11) waits for the site lock before rejecting a concurrent parent cycle` passes on the local stack on 2026-11-28 (5 database suites, 41 tests, 0 failed (`site-delete-cleanup`, `site-assets`, `organization-management`, `gpx-track-path-policy`, `site-boundary-links`)). |
| S5-AST-14 | Pass | 2026-11-24, 2026-11-28 | Two immediate clicks sent one PATCH; buttons disabled while pending. `SiteAssets.test.tsx` passes. |
| S5-AST-16 | Pass | 2026-11-24, 2026-11-28 | Lock shows for a gate and hides for a non-gate without a saved lock; a type change resets the draft. `SiteAssets.test.tsx` passes. |
| S5-AST-17 | Pass | 2026-11-24, 2026-11-28 | `53` replaced by a padded equal showed `No changes to save.` and sent no PATCH. `SiteAssets.test.tsx` passes. |

### Plan mismatch

**S5-AST-04.** `site_assets.name` and `site_assets.notes` are `not null default ''`, so cleared text becomes empty text. Change the plan row to say so. No app change.
