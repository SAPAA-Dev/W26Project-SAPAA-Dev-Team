# Sprint 5 QA: report archive notes (#592)

This file records the local QA run for [#592](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/592). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Accounts and rows from `webapp/scripts/e2e_seed.js` on the local stack. |
| Result | Pass 0, Fail 0, Blocked 0, Not run 9 (9 cases) |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`), then `node scripts/e2e_seed.js` for the synthetic accounts.
2. The app was built with `next build` and served with `next start -p 3107`. Its environment came from the seed output (local Supabase URL and keys only). The S3 endpoint was set to `http://127.0.0.1:4566` with fake keys, so no AWS request could leave the machine.
3. Run `archive_report.cy.ts`. The first batch failed 7.0.8 AT3 on a 4 s timeout (`Image Gallery` button). The rerun passed 5 of 5 (7.0.8 AT1 to AT5).
4. The database part of the archive note (one transaction, rollback, grants) is in the #573 file.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-ARC-03 | 2026-11-27 | local `a1b9c2ec` | Not run | - | Archive-note fixtures and a browser run in the classic and v2 interfaces. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-05 | 2026-11-27 | local `a1b9c2ec` | Not run | - | Archive-note fixtures and a browser run in the classic and v2 interfaces. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-06 | 2026-11-27 | local `a1b9c2ec` | Not run | - | Archive-note fixtures and a browser run in the classic and v2 interfaces. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-07 | 2026-11-27 | local `a1b9c2ec` | Not run | - | Archive-note fixtures and a browser run in the classic and v2 interfaces. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-08 | 2026-11-27 | local `a1b9c2ec` | Not run | - | Archive-note fixtures and a browser run in the classic and v2 interfaces. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-09 | 2026-11-27 | local `a1b9c2ec` | Not run | - | Archive-note fixtures and a browser run in the classic and v2 interfaces. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-10 | 2026-11-27 | local `a1b9c2ec` | Not run | - | Archive-note fixtures and a browser run in the classic and v2 interfaces. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-18 | 2026-11-27 | local `a1b9c2ec` | Not run | - | Archive-note fixtures and a browser run in the classic and v2 interfaces. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-19 | 2026-11-27 | local `a1b9c2ec` | Not run | Partly passed in `archive_report.cy.ts`: 7.0.8 AT2 (the report left the site and report lists) and 7.0.8 AT3 (the gallery went from 1 to 0 images; the gallery API no longer listed the report). The Answers tab and the database read of the answers were not checked. | Archive-note fixtures and a browser run in the classic and v2 interfaces. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
