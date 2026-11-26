# Sprint 5 site asset QA fixtures

This record covers [#585](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/585),
the asset edit check in [#365](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/365),
and [Sprint 5 QA plan §7.4](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md#L575).

## Run on a disposable target

Use the dedicated local Supabase project from
[#574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574). Its API uses port 55321
and the candidate app uses port 55300. Run the candidate app with Node 22. The candidate must
include the asset edit UI and migration `20261120200000_update_site_asset.sql` from
[#535](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/535).
Record the candidate revision with `git rev-parse HEAD` from its checkout.

Set `SAPAA_QA_FIXTURE_PASSWORD` privately to a new synthetic password of at least 12 characters.
Use a new eight-character lowercase alphanumeric fixture token for each run. From the repository
root, pass the directory that contains the dedicated stack’s `supabase` directory.

```sh
node webapp/scripts/qa/sprint-5-site-assets.mjs "$SAPAA_QA_STACK_DIR" asset001
```

The script creates `qa585-asset001-admin@example.test` and runs
`webapp/supabase/fixtures/sprint-5-site-assets.sql` through the database container’s Unix socket.
The fixture prints two active site names and the asset IDs. On the **Primary** site, the sign is
under the gate and a building is available as an alternate parent. The **Other** site has a trail.
Filter by the current `QA585` token, then open the Primary site in the candidate app. Use the
synthetic Admin account to run the case steps.

Give the script a new token and the `verify` argument to run the API checks. This changes the
new fixture. Use a separate seed for browser checks.

```sh
node webapp/scripts/qa/sprint-5-site-assets.mjs "$SAPAA_QA_STACK_DIR" asset002 verify
```

The API checks read the seeded relationships, save and reload an edit, reparent and clear a child,
and refuse invalid edits. The HTTP smoke sends two parent edits and checks that one is saved and
no cycle is observed. The database test below verifies that the updates overlap.
Reset the dedicated `sapaa-sprint5-qa` project after the run with the local commands in
[Reset and clean up](#reset-and-clean-up).

## Reset and clean up

These commands use the dedicated local project `sapaa-sprint5-qa` only. They come from the #574
environment launcher in [PR #609](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/609).
Stop the Next process first. `reset` applies the candidate migrations and sample seed again,
clears Mailpit and recreates the QA bucket. Recreate the synthetic accounts, records and objects
for the next section. Pass the candidate checkout as the last argument, as in the #574 record.

```sh
node webapp/scripts/sprint5_qa.mjs reset /absolute/path/to/candidate
node webapp/scripts/sprint5_qa.mjs check /absolute/path/to/candidate
```

`stop` removes the dedicated stack and its disposable data. It leaves the standard `webapp`
Supabase project and local development bucket in place. Do not forward the loopback ports or
point these commands at a remote target.

```sh
node webapp/scripts/sprint5_qa.mjs stop
```

## November 24, 2026 evidence

The local checks used
[#535 at `8ab00a9ee771dad09ddfd341e76f4de7f05441a3`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/commit/8ab00a9ee771dad09ddfd341e76f4de7f05441a3)
and a separate disposable Supabase project `sapaa_qa_assets_585`, API port 56521 and Next.js port
56500. The project had the asset update migration. Supabase Auth supplied the synthetic Admin
session. The fixture runner also accepts this project when it is set up with those same local
ports.

The [case results](traceability-matrix.md#sprint-5-site-asset-qa-585) separate observed behavior
from gaps in the plan or remaining checks. The candidate result is 13 pass and 1 partial:
S5-AST-04 stays partial because the merged schema keeps `name` and `notes` as `not null` and the
API trims cleared text, so the stored values are empty strings and not null. The candidate Jest
run passed 175 tests across six asset, condition and work order suites. The candidate Cypress spec
`webapp/cypress/e2e/org_assets.cy.ts` contains asset edit success and failure cases.

For the release check, issue assignee Jayden Ngo coordinates the human run of the Cypress spec
and the remaining cases on the integrated QA build. Record the integrated SHA and migration
state before testing. See [#574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574)
for the deployed app evidence that still needs confirmation.

## November 25, 2026 serialization verification

The S5-AST-11 database test waits for PostgreSQL to report that the second edit is blocked by
the first edit's site lock. The first session then saves and commits its parent change. The
second session rejects the cycle. A fresh read confirms that only the first parent change was
saved.

Run the database suite from `webapp/` with `psql` available and `SUPABASE_LOCAL_URL` and
`SUPABASE_LOCAL_DB_URL` set to the dedicated loopback project.

```sh
npm test -- --runInBand __tests__/db/site-assets.test.ts
```
