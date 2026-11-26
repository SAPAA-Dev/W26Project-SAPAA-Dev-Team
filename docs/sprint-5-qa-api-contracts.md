# Sprint 5 API contract verification

[Issue #575](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/575) tracks 21
API and authorization cases. The [traceability rows](traceability-matrix.md#sprint-5-api-contract-qa-575)
record the November 24, 2026 results, source and next owner for each case. Jayden Ngo
coordinates the remaining integrated checks.

## Isolated fixtures and replay

Use the local QA environment from [#574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574).
Record the application commit and the database migration set before testing. Use a disposable
approved Admin and a disposable approved Steward with a different linked person. For permission
checks also use an unapproved Admin and a signed-out session. Use synthetic addresses under
`example.test`. Remove only the fixture rows and accounts created for the case. Keep credentials,
session cookies and private response data out of test output.

For the request and data checks, use these fixtures in the local case:

| Cases | Fixtures |
| --- | --- |
| Profile and account reads | Two people with separate linked logins. Confirm which person changed after a member save to their own profile. |
| GPX visits | Two active sites. The first has two current visits on different dates, one inactive visit and one archived visit. The second has a current visit. Use a syntactically valid path under the caller's synthetic folder for visit refusals. Use a separate dummy owner folder for the path refusal. Count tracks for the test caller before and after. |
| Assets | A site with a parent and child asset, plus a second site with an asset. Record the child row's site, creator, created time and fields before PATCH. Compare the row after every refusal and after a patch that changes only its name. |
| PDF jobs | A site with active and disabled unarchived reports. Use the disabled report's ID for a valid explicit selection. Use an unused, positive safe integer verified missing in the local database for the unknown-only request. Count jobs for the synthetic Admin before and after each request. |
| Organization details | A disposable organization with an archived site and a linked Super-User. On a separate local candidate without the rename migration, verify the unavailable-function response without changing an organization. Use the migrated candidate for the missing-organization write case. |
| Priority and archive | A disposable deleted site ID and a report already archived once. Record the archive timestamp and note count before and after the repeat request. |

Run the HTTP smoke from the `webapp` directory after starting the QA app and the isolated
database. Provide `SAPAA_QA_APP_URL`, `SAPAA_QA_SUPABASE_URL`, `SAPAA_QA_PUBLISHABLE_KEY`,
`SAPAA_QA_ADMIN_EMAIL` and `SAPAA_QA_ADMIN_PASSWORD` in the shell. The smoke takes only
loopback HTTP origins with explicit ports and refuses the default local Supabase port. It
creates a unique token and revokes it before exit.

```sh
node scripts/qa/api-token-smoke.mjs
npm test -- --runInBand __tests__/app/api/pdf.test.ts __tests__/lib/admin-actions.test.ts __tests__/lib/site-priority-actions.test.ts
```

## November 24 isolated results

The recorded HTTP results came from the candidate source named in the PR, the
`test/sprint-five-api-contracts` branch, and the exact source SHA is not recorded.

- Sprint 5 base `5e6009cfec2a9ed1461a8b941fd592fdd8788440` with this QA branch passed
  the signed-in token creation, dataset index and all 16 first pages. The revoked token
  returned HTTP 401. The filtered report list returned HTTP 200 for the Admin session
  and HTTP 403 for the token. A missing site returned HTTP 404.
- The [GPX candidate #534](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/534)
  at `2845b76433789dcf5182c8c0079629db5869ff21` returned the two current visits in date
  order and refused every invalid visit and path without inserting a track. For a missing
  input, fraction, negative number and text ID, the public API returned
  **formResponseId is required.** The plan expects **Choose the visit this track belongs to.**
  The Sprint 5 GPX owner needs to align the route copy in #534 and repeat these four checks.
- The [PDF candidate #538](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/538)
  at `2a8e7b6d714b4c6566d271117c66daf4565b1196` returned HTTP 202 and created a job for
  an unknown-only selection. With the route change in this PR, an empty or unknown-only
  selection returned HTTP 400 and created zero jobs. A mixed selection with one existing
  disabled inspection returned HTTP 202 and created one job. Candidate worker tests
  separately verified the active-only default and inclusion of an explicitly selected
  disabled report. Repeat the end-to-end file content comparison on the integrated build.
- The [organization candidate #541](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/541)
  at `7289e4efb24efa4a425108d4aeac5306117b3937` returned HTTP 200 with the archived site
  and `canManage: true`, HTTP 400 for an invalid ID and HTTP 404 for an unknown ID.
  On the local database without the rename migration, malformed JSON and a wrong name type
  returned HTTP 400. A valid rename request returned HTTP 503 because the function was absent.
  The saved name remained unchanged. The candidate Jest tests cover the missing-organization
  rename refusal with the database function in place.

Each request ran with a disposable local session and synthetic records. The QA smoke
and probes did not use the production app or database.
