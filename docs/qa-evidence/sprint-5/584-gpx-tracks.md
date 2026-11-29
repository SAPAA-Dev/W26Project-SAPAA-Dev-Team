# Sprint 5 QA: GPX tracks, linked visits and file limits (#584)

This file records the local QA run for [#584](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/584). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Accounts and rows from `webapp/scripts/e2e_seed.js` on the local stack. `webapp/supabase/fixtures/sprint-5-gpx-tracks.sql` adds `QA584 Track Site`, one visit and one legacy track with no visit. |
| Result | Pass 1, Fail 0, Blocked 0, Not run 14 (15 cases) |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`), then `node scripts/e2e_seed.js` for the synthetic accounts.
2. Load the fixture through the container socket (a repeat run replaces the QA584 rows): `docker exec -i supabase_db_webapp psql -X -U postgres -v ON_ERROR_STOP=1 < supabase/fixtures/sprint-5-gpx-tracks.sql`. Run it from `webapp/`, the directory of step 1. The target is the disposable local container `supabase_db_webapp` only. Before loading, confirm that `docker ps` lists it and that `supabase status` shows the API on `127.0.0.1:54321`. The fixture deletes and recreates QA584 rows, so never point it at a hosted database.
3. The app was built with `next build` and served with `next start -p 3107`. Its environment came from the seed output (local Supabase URL and keys only). The S3 endpoint was set to `http://127.0.0.1:4566` with fake keys, so no AWS request could leave the machine.
4. Stage each test file in the local `gpx-tracks` bucket under the E2E steward's folder, as the signed upload would. Then call `POST /api/v1/sites/QA584%20Track%20Site/tracks` with the steward session and read the rows with SQL.

These are API-level checks. Each case also expects a status or label in the browser, so a case with only an API pass stays **Not run**.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-GPX-03 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-04 | 2026-11-27 | local `a1b9c2ec` | Not run | API part passed: a valid 3-point file saved (200) with the visit link and 3 points. | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-08 | 2026-11-27 | local `a1b9c2ec` | Not run | The extension check is in the browser before upload. | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-09 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A 51 MB and a 49 MB file through the signed upload in a browser. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-10 | 2026-11-27 | local `a1b9c2ec` | Not run | API part passed: text content named `.gpx` returned 400 `The file is not a valid GPX track.` No row inserted. | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-11 | 2026-11-27 | local `a1b9c2ec` | Not run | API part passed: a GPX with no track points returned 400 `The GPX file has no track points.` No row inserted. | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-12 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-13 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-15 | 2026-11-27 | local `a1b9c2ec` | Not run | API part passed: the legacy track listed with `visit: null` and `canDelete: true`. | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-17 | 2026-11-27 | local `a1b9c2ec` | Not run | Data part passed: after the linked visit was deleted, the track row stayed with `form_response_id` null, and the list still returned it. | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-18 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-19 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-20 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-23 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A browser run of the GPX sheet and dialog. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-24 | 2026-11-27 | local `a1b9c2ec` | Pass | A 200-character name was stored with 200 characters. A 201-character name was stored with 200 characters and the `___.gpx` tail. Both saves returned 200. | - |
