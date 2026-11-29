# Sprint 5 QA: network, retry and failure states (#576)

This file records the local QA run for [#576](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/576). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Accounts and rows from `webapp/scripts/e2e_seed.js` on the local stack. |
| Result | Pass 1, Partial 1, Fail 0, Blocked 1, Not run 36 (39 cases) |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`), then `node scripts/e2e_seed.js` for the synthetic accounts.
2. The app was built with `next build` and served with `next start -p 3107`. Its environment came from the seed output (local Supabase URL and keys only). The S3 endpoint was set to `http://127.0.0.1:4566` with fake keys, so no AWS request could leave the machine.
3. Run `cypress/e2e/work_order_combine_conditions.cy.ts`. It blocks the first conditions read with a 500 intercept, then retries.

The other cases need DevTools network conditions or new intercept specs. No such run was made.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-PM-07 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PM-17 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PM-30 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PM-37 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PM-48 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-DEL-05 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-DEL-13 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-DEL-20 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-21 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-22 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-AST-13 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-DASH-05 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-OWN-07 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-OWN-09 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-18 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-19 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-MEM-04 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-MEM-12 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ODOC-11 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ORG-04 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-WO-03 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-WO-04 | 2026-11-27 | local `a1b9c2ec` | Pass | `work_order_combine_conditions.cy.ts` (10.0.5 AT1, AT2): with the conditions read blocked (500), `Conditions did not load` showed, the typed title and date stayed, Save was disabled. **Try again** kept both checks and the save went through. | - |
| S5-WO-05 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-WO-07 | 2026-11-27 | local `a1b9c2ec` | Partial | `work_order_combine_conditions.cy.ts` (10.0.5 AT1, AT2): Save is disabled while the failure alert shows, before **Try again** is clicked. After the retry both checkboxes are checked, Save is clicked, and the order list and condition links show one order with both condition IDs. The spec does not check that Save stays disabled while the retry is pending, and it does not count the save requests. | Needs a check of Save during the pending retry and a count of exactly one save request with both IDs (browser session or a Cypress intercept on the save route). Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-WO-08 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-TERM-04 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-TERM-09 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-12 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-13 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-14 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PROF-01 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PROF-02 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PROF-03 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PROF-06 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PROF-07 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PROF-08 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PROF-10 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PROF-17 | 2026-11-27 | local `a1b9c2ec` | Blocked | No human slow-network browser run is recorded. | One human slow-network browser run. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-X-08 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser session with DevTools network blocking, throttling or offline mode, or a new Cypress intercept spec. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
