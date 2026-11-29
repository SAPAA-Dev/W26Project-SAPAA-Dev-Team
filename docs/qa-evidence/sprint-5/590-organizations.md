# Sprint 5 QA: organization records and site workflows (#590)

This file records the local QA run for [#590](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/590). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Accounts and rows from `webapp/scripts/e2e_seed.js` on the local stack. The run added `QA590 Duplicate Site` and `QA590 New Organization` through the API and SQL. |
| Result | Pass 3, Fail 1 (older plan wording), Blocked 0, Not run 19 (23 cases). The coverage table below combines this run with earlier records. |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`), then `node scripts/e2e_seed.js` for the synthetic accounts.
2. The app was built with `next build` and served with `next start -p 3107`. Its environment came from the seed output (local Supabase URL and keys only). The S3 endpoint was set to `http://127.0.0.1:4566` with fake keys, so no AWS request could leave the machine.
3. Run `organizations.cy.ts` (2 of 2) and `org_sites.cy.ts` (5 of 5 on the rerun; see S5-ODOC-04).
4. Call `POST /api/v1/org/sites` and `GET /api/v1/org/organizations` with the E2E admin session.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-ODOC-03 | 2026-11-27 | local `a1b9c2ec` | Not run | Partly passed in `org_sites.cy.ts` (8.0.2 AT1): the new site was listed under the selected organization. The reload step was not checked. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ODOC-04 | 2026-11-27 | local `a1b9c2ec` | Pass | `org_sites.cy.ts` (8.0.2 AT2): the link opened `/v2/sites/<encoded name>`, the heading was the site name, and `protected_area_id` was null. In the first batch, a different test in this spec timed out at 4 s on a cold route; the rerun passed 5 of 5. | - |
| S5-ODOC-05 | 2026-11-27 | local `a1b9c2ec` | Pass | `org_sites.cy.ts` (8.0.2 AT3): `Enter the site name.` showed, `aria-invalid="true"`, no POST was sent and the list was unchanged. | - |
| S5-ODOC-06 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ODOC-07 | 2026-11-27 | local `a1b9c2ec` | Fail against the plan at `2a6ab9bf` | The first `POST /api/v1/org/sites` returned 200. The repeat returned 409 `A site with this name already exists.` One row exists. | The plan on `sprint-5` now asks for this text, so this is not an app defect. See Failures and the coverage table below. |
| S5-ODOC-08 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ODOC-09 | 2026-11-27 | local `a1b9c2ec` | Not run | API part passed: a new organization row appeared in `GET /api/v1/org/organizations`. Saving a site with it was not checked. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ODOC-10 | 2026-11-27 | local `a1b9c2ec` | Pass | 201 characters: 400 `The name field must be at most 200 characters.` Only spaces: 400 `The name field is required.` No site created. | - |
| S5-ORG-02 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-03 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-05 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-06 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-08 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-09 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-10 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-11 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-12 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-13 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-14 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-15 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-16 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-19 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |
| S5-ORG-22 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#590 section), older commit. | A browser run on the organization fixtures (`webapp/supabase/fixtures/sprint-5-organizations.sql`). Owner: Jayden Ngo (`jaydonos`). |

## Failures

See the classification below. The Fail recorded for S5-ODOC-07 on 2026-11-27 was a comparison with older plan wording.

## Coverage on November 28, 2026

The first table records the single run of 2026-11-27. This table gives one row for every case of the issue. It combines that run with the earlier records in the [traceability matrix](../../traceability-matrix.md) and with checks run on 2026-11-28 on the local stack (local Docker Supabase project `webapp`, 75 migrations). A database check on 2026-11-28 ran in a transaction that was rolled back. "Jest" means mocked tests: they prove the logic, not the browser, network or database. Where a row says "pending", the named owner has the remaining step. No Cypress run was made on 2026-11-28.

| Case | Outcome or owner | Date | Evidence or remaining dependency |
| --- | --- | --- | --- |
| S5-ODOC-03 | Pass | 2026-11-24 | Chrome and `org_sites.cy.ts`: the saved site showed under the organization with **No boundary yet** and stayed after reload. |
| S5-ODOC-04 | Pass | 2026-11-24, 2026-11-27 | The link opened `/v2/sites/<encoded name>`, heading matched, boundary null (`org_sites.cy.ts` 2026-11-27, rerun 5 of 5). |
| S5-ODOC-05 | Pass | 2026-11-24, 2026-11-27 | `Enter the site name.`, `aria-invalid`, no POST, list unchanged. |
| S5-ODOC-06 | Plan mismatch; owner Jayden Ngo (`jaydonos`) | 2026-11-24 | With no organization the candidate shows an empty-organization message and hides the form, so a submit-time `Choose an organization.` cannot occur. The plan row conflicts with S5-ORG-15. Smallest fix: change the plan row to the empty-organization message. |
| S5-ODOC-07 | Pass (API and browser); earlier Fail was stale plan wording | 2026-11-24, 2026-11-27 | 409 `A site with this name already exists.` and one row. The 2026-11-27 Fail compared against the plan at `2a6ab9bf` (`A site named "<name>" already exists.`); the plan was reworded in #643 and now matches the app (`utils/supabase/queryErrors.ts:10`). No app defect. |
| S5-ODOC-08 | Pass | 2026-11-24 | Chrome: the new site is absent from the other organization and still shown by the first after reload. |
| S5-ODOC-09 | Pass | 2026-11-24, 2026-11-27 | A synthetic organization added after the first read appeared on reload; the site's organization ID matched. `orgSites.test.ts` passes on 2026-11-28. |
| S5-ODOC-10 | Pass | 2026-11-24, 2026-11-27 | 201 characters: 400 `The name field must be at most 200 characters.` Spaces only: 400 `The name field is required.` No site created. |
| S5-ORG-02 | Pass | 2026-11-24 | Chrome: mixed-case substring with outside spaces matched one organization; spaces alone restored the list. |
| S5-ORG-03 | Pass | 2026-11-24 | `No organizations match your search.` and, on an empty database, `There are no organizations yet.` |
| S5-ORG-05 | Pass | 2026-11-24 | Date in Edmonton time; active site linked, archived site plain text with **Archived**. |
| S5-ORG-06 | Pass | 2026-11-24 | `No sites are linked to this organization.` with no site link. Manual Chrome only; no automated test asserts the text. |
| S5-ORG-08 | Pass | 2026-11-24 | Confirmation and new name on detail and list after reload; ID and site links unchanged. |
| S5-ORG-09 | Pass | 2026-11-24, 2026-11-28 | Blank, 201-character, untrimmed and trailing-space names refused or trimmed as planned. `organizations.test.ts` and the database test `organization-management` pass on 2026-11-28. |
| S5-ORG-10 | Pass | 2026-11-24, 2026-11-28 | Case-folded duplicate refused; case-only change and same-name save succeed. `organization-management` database test passes. |
| S5-ORG-11 | Pass | 2026-11-24 | Dialog named the organization; **Removing…** while pending; list shows the removal message. |
| S5-ORG-12 | Pass | 2026-11-24 | Linked sites: explanation shown, remove button disabled, three site rows remain. |
| S5-ORG-13 | Pass | 2026-11-24, 2026-11-28 | An administrator link with no sites returned 409; the dialog stayed open with the message; Cancel closed it. `organization-management` database test passes. |
| S5-ORG-14 | Pass | 2026-11-24 | Cancel, Escape and Close returned focus to **Remove organization** with no DELETE. |
| S5-ORG-15 | Pass | 2026-11-24, 2026-11-28 | `There are no organizations yet.` and `There are no organizations to link to a site.` with no form. `OrgSitesPage.test.tsx` passes. |
| S5-ORG-16 | Pass | 2026-11-24 | Removed URL shows `The organization did not load` and `Organization not found.` |
| S5-ORG-19 | Pass | 2026-11-24, 2026-11-28 | All 1,001 rows rendered once. `orgSites.test.ts` passes. |
| S5-ORG-22 | Pass | 2026-11-24, 2026-11-28 | The picker fell back to the first surviving organization; a new site showed on its detail. `OrgSitesPage.test.tsx` passes. |

### Classification of the recorded Fail and the plan mismatch

**S5-ODOC-07** is not an app defect. The 2026-11-27 run compared the 409 text with the plan at `2a6ab9bf`, which asked for `A site named "<name>" already exists.` The plan on `sprint-5` now asks for `A site with this name already exists.` (#643), which is the text the app returns.

**S5-ODOC-06** is a plan mismatch. The empty-organization message replaces the submit-time message. Change the plan row. No app change.
