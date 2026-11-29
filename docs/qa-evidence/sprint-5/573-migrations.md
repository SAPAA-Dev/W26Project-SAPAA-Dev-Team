# Sprint 5 QA: migrations, schema checks and transaction evidence (#573)

This file records the local QA run for [#573](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/573). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Synthetic `QA migration ...` rows from `webapp/supabase/tests/sprint_5_migration_checks.sql`. |
| Result | Pass 10, Fail 0, Blocked 4, Not run 3 (17 cases) |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`). All 75 files applied with exit status 0.
2. Insert the retained organization, the retained site and one pending cleanup job, as `webapp/scripts/verify_sprint_5_migrations.sh` does. Send the nine Sprint 5 migration files again with `psql -v ON_ERROR_STOP=1` (repeat pass) and compare MD5 snapshots.
3. Run `webapp/supabase/tests/sprint_5_migration_checks.sql` in the database container.
4. Call the app API with the `update_site_asset` function renamed for S5-AST-21, then rename it back.

The full rehearsal, with the checks for the three newest migrations, is in
[the migration evidence](../../sprint-5-migration-evidence.md#november-27-2026-evidence-all-sprint-5-migrations).

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-DEL-03 | 2026-11-27 | local `a1b9c2ec` | Pass | `sprint_5_migration_checks.sql`: "17 checked impact counts; one distinct unshared photo passed". | - |
| S5-DEL-14 | 2026-11-27 | local `a1b9c2ec` | Pass | Forced cleanup-queue insert refusal: site row, complete impact and queue contents unchanged ("passed"). | - |
| S5-DEL-17 | 2026-11-27 | local `a1b9c2ec` | Pass | Repeat pass of all nine Sprint 5 files: exit 0 each. The pending cleanup job and the organization and site rows had the same MD5 after the repeat. | - |
| S5-DEL-18 | 2026-11-27 | local `a1b9c2ec` | Not run | Database part passed: with the nine optional tables renamed, the impact function returned the ten counts as 0. | Open the delete dialog in a browser on a database without the optional tables. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-19 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A database with an old impact shape and a browser for the dialog. Owner: Jayden Ngo (`jaydonos`). |
| S5-DEL-24 | 2026-11-27 | local `a1b9c2ec` | Pass | As the `authenticated` database role, select and insert on `site_photo_cleanup` returned SQLSTATE `42501`. The service role read the pending job and wrote and completed a job. RLS is on. | - |
| S5-DEL-30 | 2026-11-27 | local `a1b9c2ec` | Blocked | Local migration records are complete for this commit. The release gate also needs the Green schema review, the manual production apply and a human browser check. | Alissa Pepino and Jayden Ngo (Green schema review); Saumya Patel (`snp05016`), release owner. |
| S5-GPX-07 | 2026-11-27 | local `a1b9c2ec` | Not run | Related: a refused visit left 0 objects in the staged folder (`gpx-tracks`). | Fault injection in the database visit check during a browser upload. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-26 | 2026-11-27 | local `a1b9c2ec` | Pass | `form_response_id` foreign key with `on delete set null` and its index exist. No INSERT policy on `gpx_tracks`. Browser-role insert: `42501`. Service insert with a visit succeeded. The track survived the visit delete. | - |
| S5-GPX-30 | 2026-11-27 | local `a1b9c2ec` | Blocked | The migration applies locally. The section still needs the manual production apply and a human browser run of upload and read. | Abhinav Bhattarai (`abhinav-bhattarai8`); Saumya Patel (`snp05016`), release owner. |
| S5-AST-21 | 2026-11-27 | local `a1b9c2ec` | Pass | With `update_site_asset` renamed and the schema cache reloaded, `PATCH /api/v1/sites/{slug}/assets/{id}` returned 500 `Something went wrong.` The server log named the missing function. The asset row was unchanged. After the rename back, the same request returned 200. | - |
| S5-AST-32 | 2026-11-27 | local `a1b9c2ec` | Blocked | `cypress/e2e/org_assets.cy.ts` passed 7 of 7 locally, including the two #365 edit cases. Visual review, contrast check and deployed verification are not recorded. | Jayden Ngo (`jaydonos`). |
| S5-ORG-20 | 2026-11-27 | local `a1b9c2ec` | Pass | The repeat pass replaced both organization functions with exit 0. The organization rows had the same MD5 before and after. | - |
| S5-ORG-25 | 2026-11-27 | local `a1b9c2ec` | Blocked | `cypress/e2e/organizations.cy.ts` passed 2 of 2 locally. The handoff deployment check and Frank's decision on linked organizations are open. | Jayden Ngo (`jaydonos`); client decision. |
| S5-ARC-11 | 2026-11-27 | local `a1b9c2ec` | Pass | One RPC wrote the archive and the note. A forced note-insert refusal rolled both back. The saved note has report ID, archive time, reason, author ID and author name. | - |
| S5-ARC-23 | 2026-11-27 | local `a1b9c2ec` | Pass | Migration record, transaction rollback, grant checks (`authenticated` and `anon` denied, RLS on) and a fresh-connection read of 1 committed note, all on a real local database. | The production apply is part of the release record. Owner: Saumya Patel (`snp05016`), release owner. |
| S5-X-16 | 2026-11-27 | local `a1b9c2ec` | Pass | Fresh reset with all files: no error. Repeat pass of the nine Sprint 5 files: exit 0 each. Existing rows and all `public` sequence values unchanged. | - |

## Coverage on November 28, 2026

The first table records the single run of 2026-11-27. This table gives one row for every case of the issue. It combines that run with the earlier records in the [traceability matrix](../../traceability-matrix.md) and with checks run on 2026-11-28 on the local stack (local Docker Supabase project `webapp`, 75 migrations). A database check on 2026-11-28 ran in a transaction that was rolled back. "Jest" means mocked tests: they prove the logic, not the browser, network or database. Where a row says "pending", the named owner has the remaining step. No Cypress run was made on 2026-11-28.

| Case | Outcome or owner | Date | Evidence or remaining dependency |
| --- | --- | --- | --- |
| S5-DEL-03 | Pass | 2026-11-28 | `sprint_5_migration_checks.sql` run in one transaction on the local stack and rolled back (75 migrations applied): 17 impact counts match the synthetic records, one distinct unshared photo path. Earlier pass 2026-11-27. |
| S5-DEL-14 | Pass (database); bucket check pending, owner Jayden Ngo (`jaydonos`) | 2026-11-28 | `sprint_5_migration_checks.sql` run in one transaction on the local stack and rolled back (75 migrations applied): after a forced cleanup-queue insert refusal the site row, impact and queue contents are unchanged. Remaining: check that the bucket stays unchanged during the failure on the integrated app, with #583. |
| S5-DEL-17 | Pass | 2026-11-28 | the six Sprint 5 migration files applied a second time in one rolled-back transaction on the local stack: every file exit 0; organization and site rows, the pending cleanup row and all `public` sequence values were identical before and after. Earlier pass 2026-11-27. |
| S5-DEL-18 | Pass (database); browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-28 | `sprint_5_migration_checks.sql` run in one transaction on the local stack and rolled back (75 migrations applied): with the nine optional tables renamed, the impact function returns the ten counts as 0. Remaining: open the delete dialog in a browser on a database without those tables. |
| S5-DEL-19 | Pass (Jest); browser pending, owner Jayden Ngo (`jaydonos`) | 2026-11-28 | `adminSitesBar.test.tsx` and `AdminSites.archived.test.tsx` pass with incomplete count payloads (mocks). Remaining: both dialogs against an old impact shape in a browser. |
| S5-DEL-24 | Pass (database); browser client pending, owner Jayden Ngo (`jaydonos`) | 2026-11-28 | `sprint_5_migration_checks.sql` run in one transaction on the local stack and rolled back (75 migrations applied): as `authenticated`, select and insert on `site_photo_cleanup` fail with SQLSTATE 42501; the service role reads, inserts and completes a job; RLS is on. Remaining: the browser client on the integrated QA build. |
| S5-DEL-30 | Blocked, owners Alissa Pepino, Jayden Ngo (`jaydonos`), Saumya Patel (`snp05016`), release owner | 2026-11-27 | Local records are complete (rehearsal in `sprint-5-migration-evidence.md`). The release gate needs the Green schema review, the manual production apply and a human browser check. |
| S5-GPX-07 | Pass (Jest); fault injection pending, owner Abhinav Bhattarai (`abhinav-bhattarai8`) | 2026-11-28 | `gpx-track-actions.test.ts` (F004 #334 AT2) passes: a failed visit lookup skips the insert and removes the staged file. Remaining: fault injection in the database visit check during a browser upload, with the staged object count read from isolated storage. |
| S5-GPX-26 | Pass (database); integrated upload pending, owner Abhinav Bhattarai (`abhinav-bhattarai8`) | 2026-11-28 | `sprint_5_migration_checks.sql` run in one transaction on the local stack and rolled back (75 migrations applied): `form_response_id` foreign key (`on delete set null`) and index exist, no INSERT policy on `gpx_tracks`, browser-role insert fails with 42501, service insert with a visit succeeds, the track survives the visit delete. Remaining: the integrated upload. |
| S5-GPX-30 | Blocked, owners Abhinav Bhattarai (`abhinav-bhattarai8`), Saumya Patel (`snp05016`), release owner | 2026-11-27 | The migration applies locally. Needs the manual production apply and a human browser run of upload and read. |
| S5-AST-21 | Pass | 2026-11-27, 2026-11-28 | 2026-11-27 on the local stack: with `update_site_asset` renamed and the schema cache reloaded, `PATCH /api/v1/sites/{slug}/assets/{id}` returned 500 `Something went wrong.`, the log named the missing function, the row was unchanged, and the request returned 200 after the rename back. `assetsRoute.test.ts` passes on 2026-11-28. |
| S5-AST-32 | Blocked, owners Jayden Ngo (`jaydonos`), Saumya Patel (`snp05016`), release owner | 2026-11-27 | `org_assets.cy.ts` passed 7 of 7 locally (2026-11-27). Visual review, contrast check and deployed verification are not recorded, and the production apply is open. |
| S5-ORG-20 | Pass | 2026-11-28 | the six Sprint 5 migration files applied a second time in one rolled-back transaction on the local stack: both organization functions replaced with exit 0; organization rows identical before and after. Earlier pass 2026-11-27. |
| S5-ORG-25 | Blocked, owners Jayden Ngo (`jaydonos`), Saumya Patel (`snp05016`), release owner, client (Frank) | 2026-11-27 | `organizations.cy.ts` passed 2 of 2 locally. Open: the handoff deployment check, the production apply and the client decision on linked organizations. |
| S5-ARC-11 | Pass | 2026-11-28 | `sprint_5_migration_checks.sql` run in one transaction on the local stack and rolled back (75 migrations applied): one RPC writes the archive and the note; a forced note-insert refusal rolls both back; the saved note has report ID, archive time, reason, author ID and author name. |
| S5-ARC-23 | Pass (local); production apply pending, owners Saumya Patel (`snp05016`), release owner, Abhinav Bhattarai (`abhinav-bhattarai8`) | 2026-11-28 | `sprint_5_migration_checks.sql` run in one transaction on the local stack and rolled back (75 migrations applied): grants (`authenticated` and `anon` denied, service role allowed), RLS on, and the note read back. Remaining: the production apply, and the integrated archive flow by Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-X-16 | Pass | 2026-11-27, 2026-11-28 | 2026-11-27: fresh reset, all files applied, exit 0, then the repeat pass. 2026-11-28: the six Sprint 5 migration files applied a second time in one rolled-back transaction on the local stack, with rows, queue and sequences unchanged. The plan now asks for a separate disposable database copy; the 2026-11-27 reset is that copy. |
