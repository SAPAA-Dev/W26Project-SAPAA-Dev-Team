# Sprint 5 QA: deployed build and QA environment isolation (#574)

This file records the local QA run for [#574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Accounts and rows from `webapp/scripts/e2e_seed.js` on the local stack. |
| Result | Pass 0, Fail 0, Blocked 1, Not run 0 (1 cases) |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`), then `node scripts/e2e_seed.js` for the synthetic accounts.
2. The app was built with `next build` and served with `next start -p 3107`. Its environment came from the seed output (local Supabase URL and keys only). The S3 endpoint was set to `http://127.0.0.1:4566` with fake keys, so no AWS request could leave the machine.
3. Check where the app sends its requests during the Cypress and HTTP runs of this date.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-X-20 | 2026-11-27 | local `a1b9c2ec` | Blocked | Local part: the QA build is `a1b9c2ec`. Supabase API, database and Storage were on `127.0.0.1:5432x`. The app ran on `localhost:3107`. The S3 endpoint was `127.0.0.1:4566` with fake keys. The seed scripts and Cypress tasks refuse a non-local Supabase URL. This run used the standard `webapp` project, not the dedicated `sapaa-sprint5-qa` launcher. Mailpit was not checked. | Three items stay open. (1) Production access, to record the SHA that serves production and the active Vercel alias. Owner: Saumya Patel (`snp05016`), release owner. (2) A rerun of the dedicated isolation gate (`node webapp/scripts/sprint5_qa.mjs start` and `check` for the `sapaa-sprint5-qa` project, see the [QA environment runbook](../../sprint-5-qa-environment.md)) on the candidate to be tested. (3) A Mailpit check that a synthetic auth email goes to the dedicated inbox on `127.0.0.1:55324`. Keep #574 open as a reference until all three are done. |

## Coverage on November 28, 2026

The first table records the single run of 2026-11-27. This table gives one row for every case of the issue. It combines that run with the earlier records in the [traceability matrix](../../traceability-matrix.md) and with checks run on 2026-11-28 on the local stack (local Docker Supabase project `webapp`, 75 migrations). A database check on 2026-11-28 ran in a transaction that was rolled back. "Jest" means mocked tests: they prove the logic, not the browser, network or database. Where a row says "pending", the named owner has the remaining step. No Cypress run was made on 2026-11-28.

| Case | Outcome or owner | Date | Evidence or remaining dependency |
| --- | --- | --- | --- |
| S5-X-20 | Blocked, owners Saumya Patel (`snp05016`), release owner and Jayden Ngo (`jaydonos`) | 2026-11-28 | Local part passes. `node --test webapp/scripts/sprint5_qa.checks.mjs`: 4 of 4 pass (separate project and ports, fail closed on remote endpoints and the normal local project, cloud overrides ignored, storage URLs signed against local S3). The 2026-11-27 record names the QA build `a1b9c2ec` and shows Supabase and S3 on loopback. Open: (1) production SHA and active Vercel alias, owner Saumya Patel (`snp05016`), release owner; (2) rerun of the dedicated isolation gate (`sprint5_qa.mjs start` and `check`, project `sapaa-sprint5-qa`), owner Jayden Ngo (`jaydonos`); (3) Mailpit check of a synthetic auth email, owner Jayden Ngo (`jaydonos`). |
