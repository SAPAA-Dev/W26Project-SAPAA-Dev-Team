# Sprint 5 QA for Admin Accounts

This fixture covers the linked-person and member-number cases in [issue #580](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/580).
Run it after the isolation check in [issue #574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574).
Use the dedicated local `sapaa-sprint5-qa` project and a candidate whose commit you recorded.

## Seed and verify

Set `SAPAA_QA_FIXTURE_PASSWORD` to a synthetic password of at least 12 characters before the
first run. Run the fixture from the repository root with Node 22.

```sh
node webapp/scripts/qa/sprint-5-admin-accounts.mjs
```

The runner creates the approved synthetic admin when it is absent. Subsequent runs use its
existing password. The SQL only accepts the database container's Unix socket and checks the
admin's role and approval before inserting records. The runner then checks the later account
through the local Auth API and reads its saved member number. It reports fixture addresses and
numbers, with no tokens or passwords.

| Plan role | Fixture |
| --- | --- |
| `ADMIN` | `qa580-admin@example.test` |
| `NOLINK` | `qa580-no-link@example.test` |
| `NONUM` | Mocked linked person without a number in the #539 Jest suite |
| Shared person | `qa580-shared-a@example.test` and `qa580-shared-b@example.test` |
| Later Auth page | `qa580-later@example.test`, after 1,001 paging accounts |
| State labels | `qa580-pending@example.test` and `qa580-rejected@example.test` |

Sign in with the synthetic admin at `/v2/admin/accounts`. The other accounts are list fixtures.
Use the generated numbers printed by the runner where the plan gives example numbers. The
database generates every linked person's member number from their ID, so the missing-number
case uses a mocked account response.

Search by the admin email, its member number and the shared person's display name. Verify that
only the email search finds an account. Compare the two shared-person rows. Search for the later
account and check its number. Read the role and state labels. Open the admin's own row and verify
that its delete button is disabled. Open the unlinked row and verify its empty message.

Open the shared person's row and follow **Open person profile**. Check that the People editor
opens for the linked person. Save a synthetic biography and reload the editor to verify
persistence. Reset the dedicated environment after the run according to the isolation runbook.

## Evidence recorded November 24, 2026

- On the isolated database, rerunning the seed kept 1,001 paging rows. The designated account
  was absent from Auth page 1 and present with a saved member number on page 2.
- Chrome verified candidate [#539](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/539)
  at `1869e509b43f8ca879cc27902f75dfe3f9524faf` with synthetic data. The admin's member number
  appeared below its email and in its email-filtered row. The shared rows had the same number.
  The unlinked row displayed **No member number**, and its sheet displayed **This account has no linked person.**
  Number and display-name searches both returned no match. The page-two fixture was visible
  with its member number. The four role and state labels appeared. The self-delete control was disabled.
- Chrome verified the People link and its edit guidance on candidate
  [#520](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/520) at
  `5956e45834dcc88e65dc13962da18af29f329917`. The browser submitted a synthetic biography
  and the database read returned the exact saved value. The browser did not capture the
  success toast and the direct reload timed out. The integrated retest includes both checks.
- Candidate Jest runs passed 72 tests on #539 and 107 tests on #520. The #539 component and
  action tests cover a linked row with a missing number. The #520 tests cover the linked editor
  route, save feedback and error handling.
- The `webapp/__tests__/lib/admin-actions.test.ts` suite covers the self-delete guard on the
  server: an approved admin who deletes their own id is refused and the Auth delete call is not
  made. The AccountsView suite keeps the disabled control.

See the [traceability rows](traceability-matrix.md#sprint-5-admin-accounts-qa-580) for the
case outcomes and remaining dependencies. Jayden Ngo owns the integrated retest after #520 and
#539 are available on the same verified QA build. Run the existing Cypress spec on the isolated
build as part of that retest.
