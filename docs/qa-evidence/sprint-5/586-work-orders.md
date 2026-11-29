# Sprint 5 QA: work order statuses and condition links (#586)

This file records the local QA run for [#586](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/586). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Accounts and rows from `webapp/scripts/e2e_seed.js` on the local stack. |
| Result | Pass 2, Fail 0, Blocked 1, Not run 16 (19 cases) |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`), then `node scripts/e2e_seed.js` for the synthetic accounts.
2. The app was built with `next build` and served with `next start -p 3107`. Its environment came from the seed output (local Supabase URL and keys only). The S3 endpoint was set to `http://127.0.0.1:4566` with fake keys, so no AWS request could leave the machine.
3. Run `work_order_creation.cy.ts` (2 of 2), `work_order_combine_conditions.cy.ts` (2 of 2) and `work_order_completion.cy.ts` (1 of 1). All passed.

The work order fixture script targets the dedicated QA stack on port 55321, so it was not run on this stack.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-AST-23 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-24 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-25 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-26 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-27 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-28 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-AST-30 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-WO-01 | 2026-11-27 | local `a1b9c2ec` | Pass | `work_order_combine_conditions.cy.ts`: two conditions picked on `/v2/org/conditions`. **Create work order (2)** linked to `/v2/org/work-orders?...`. The form showed Riverlot 56 (NA) and both conditions checked. | - |
| S5-WO-02 | 2026-11-27 | local `a1b9c2ec` | Pass | Same spec: `Work order #<n> saved.` showed. Exactly one order had both conditions. On the conditions page both showed `Status: In work order` and `Work order #<n>`. | - |
| S5-WO-06 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-WO-09 | 2026-11-27 | local `a1b9c2ec` | Not run | Browser part passed (10.0.5 AT3): picking a Lamont condition after a Riverlot one showed `E2E Lamont Meadow is a different site from Riverlot 56 (NA). One work order covers one site, so make one order per site.` and kept **Create work order (1)**. The server refusal was not sent. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-WO-10 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-WO-11 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-WO-12 | 2026-11-27 | local `a1b9c2ec` | Not run | Past date part passed (10.0.4 AT3): the past target date was refused and the answers stayed. The other three messages were not checked. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-WO-13 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-WO-14 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-WO-15 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-WO-16 | 2026-11-27 | local `a1b9c2ec` | Not run | Earlier record in the traceability matrix (#586 section), older commit. | A browser run on the work order fixtures (`webapp/scripts/qa/sprint-5-work-orders.mjs`, dedicated QA stack). Owner: Jayden Ngo (`jaydonos`). |
| S5-WO-20 | 2026-11-27 | local `a1b9c2ec` | Blocked | The six PoC browser specs passed in a local automated run: 23 of 23 (see #453 to #458 in the traceability matrix). The plan asks for a human run, and the map filter and site picker specs were not run. | A human run of the specs. Owner: Jayden Ngo (`jaydonos`). |

## Coverage on November 28, 2026

The first table records the single run of 2026-11-27. This table gives one row for every case of the issue. It combines that run with the earlier records in the [traceability matrix](../../traceability-matrix.md) and with checks run on 2026-11-28 on the local stack (local Docker Supabase project `webapp`, 75 migrations). A database check on 2026-11-28 ran in a transaction that was rolled back. "Jest" means mocked tests: they prove the logic, not the browser, network or database. Where a row says "pending", the named owner has the remaining step. No Cypress run was made on 2026-11-28.

| Case | Outcome or owner | Date | Evidence or remaining dependency |
| --- | --- | --- | --- |
| S5-AST-23 | Pass (Jest and API); browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | `WorkOrdersPage.test.tsx` (issue #365 work order status) shows Open, Completed and Combined; `sprint-5-work-orders.mjs` read the seeded orders. Remaining: the three labels in a browser on the integrated build. |
| S5-AST-24 | Pass (Jest); browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | `WorkOrdersPage.test.tsx` `filters by status ...` passes. Remaining: filter membership for the seeded orders in a browser. |
| S5-AST-25 | Pass (API, database, Jest); browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | Close resolved both conditions with the stored photo and removed the order from the volunteer API; `WorkOrdersPage.test.tsx` checks the Completed label and refresh calls. Remaining: controls and refreshed views in a browser. |
| S5-AST-26 | Pass (API, Jest); browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | Reopen kept the links, reset the assignment and restored volunteer visibility; Jest checks the Open label and refresh calls. Remaining: refresh in a browser. |
| S5-AST-27 | Pass (API, source); two-tab browser run pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | Clocked-in refusal, already-closed refusal and two concurrent reopens (one 409) pass in `sprint-5-work-orders.mjs`. Copy checked in source: `workOrders.ts:589`, `:576`, `:666` match the plan. Remaining: stale reopen in two browser tabs. |
| S5-AST-28 | Partial; browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24 | The fixture covers reported and confirmed assignments and orders with none; the script reads the photo and reopened assignment, not the three completion texts. Remaining: read the three texts in a browser. |
| S5-AST-30 | Pass (API, Jest); browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | Combined status, label and close refusal verified. Remaining: confirm in a browser that no close or reopen control shows. |
| S5-WO-01 | Pass | 2026-11-27 | `work_order_combine_conditions.cy.ts`: **Create work order (2)** opened `/v2/org/work-orders?...` with the site and both conditions checked. |
| S5-WO-02 | Pass | 2026-11-27 | Same spec: `Work order #<n> saved.`, one order with both conditions, both conditions `Status: In work order` with the order number. |
| S5-WO-06 | Pass (Jest); browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | `WorkOrdersPage.test.tsx` `(10.0.4 AT2) keeps valid selections and asks before removing an unavailable condition` passes. Remaining: repeat in a browser with a condition that changes while the form is open. |
| S5-WO-09 | Partial: UI Pass, server copy differs (plan mismatch); owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-27 | Browser (`work_order_combine_conditions.cy.ts`, 10.0.5 AT3): the form names both sites and says one order covers one site. The server 400 says `Condition #<id> is at another site. One work order covers one site, so make one order per site.` (`workOrders.ts:286`) and names no site. No second order is created. Smallest fix: change the plan row, or add the two site names to that message. |
| S5-WO-10 | Pass | 2026-11-24 | API run: resolved, linked and missing conditions each returned 400 with the expected reason; no order added. Messages match `workOrders.ts:283,289,291`. |
| S5-WO-11 | Pass | 2026-11-25 | API and database on the #542 candidate: HTTP 409, both winning links read back, the losing condition kept its status and null order link. The plan row was reworded since; the new wording matches this run. |
| S5-WO-12 | Partial; browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-27 | Past target date refused and the draft kept (`work_order_creation.cy.ts`, 10.0.4 AT3). `WorkOrdersPage.test.tsx` covers missing site, missing title and negative hours. Remaining: all four messages together in one browser session. |
| S5-WO-13 | Pass (API); browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24 | A standing order with repair fields is refused by the API. Remaining: field clearing when the order type changes, in a browser. |
| S5-WO-14 | Not run; owner Jayden Ngo (`jaydonos`) | 2026-11-28 | Needs a browser: change the site in a populated draft and check the asset, conditions and site error clear. Fixture: `supabase/fixtures/sprint-5-work-orders.sql` on the dedicated QA stack. |
| S5-WO-15 | Plan mismatch (app refuses over 50); owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | A duplicate ID is removed (`workOrders.ts:275`); a 51-ID request returns 400 `The conditions must be a list of at most 50 ids.` and writes nothing (`workOrders.ts:272-274`); invalid URL values are dropped (`app/v2/org/work-orders/page.tsx:691-693`). The plan says the server keeps at most 50. Smallest fix: change the plan row to say a request over 50 is refused. |
| S5-WO-16 | Pass (API, Jest); browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-24, 2026-11-28 | `WorkOrdersPage.test.tsx` `(US 10.0.1) creates a standing order ...` checks the message and form clearing. Remaining: the form state in a browser. |
| S5-WO-20 | Blocked, owner Jayden Ngo (`jaydonos`) | 2026-11-27 | Plan asks for a human run of the six PoC specs and the map filter and site picker specs. The six specs passed 23 of 23 in a local automated run (2026-11-27); the other two were not run. |

### Plan mismatches

**S5-WO-09.** The browser form names both sites. The server message names the condition ID. Change the plan row, or add the two site names to the message at `webapp/lib/api/v1/server/workOrders.ts:286`.

**S5-WO-15.** A request over 50 condition IDs is refused with 400 (`workOrders.ts:272-274`); the plan says the server keeps 50. Change the plan row. The refusal is the safer behavior.
