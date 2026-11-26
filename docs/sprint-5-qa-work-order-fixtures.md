# Sprint 5 work order QA fixtures

This record covers [#586](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/586)
and the work order cases in sections 7.4 and 7.11 of
[the Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md).

## Target and reset

Run only against the dedicated local Supabase project `sapaa-sprint5-qa` from
[#609](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/609). Its workdir is
`~/.cache/sapaa-sprint5-qa`, its Supabase API is `http://127.0.0.1:55321` and its PostgreSQL
port is 55322. The script refuses another API address. The project is local only. Do not use a
hosted project or the standard `webapp` stack.

The
[#609 runbook](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/993133a07e3c5f2a05bd4ed679d7e5101571acd6/docs/sprint-5-qa-environment.md)
gives the full environment and the `S5-X-20` isolation gate. From the #609 checkout root, start
the dedicated stack and the candidate. Use Node 22, a local Docker daemon and the candidate's
`webapp` dependencies.

```sh
node webapp/scripts/sprint5_qa.mjs start /absolute/path/to/candidate
node webapp/scripts/sprint5_qa.mjs dev /absolute/path/to/candidate
```

The app is `http://127.0.0.1:55300`. The `dev` command passes the local Supabase URL and key to
Next. In the candidate checkout, record the exact commit with `git rev-parse HEAD`. Use
[#535](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/535) for status and
[#542](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/542) for draft retention, or use
an integrated candidate that includes both.

Set `SAPAA_QA_FIXTURE_PASSWORD` privately to a new synthetic password of at least 12 characters.
The script reads that variable, plus `DOCKER_CONTEXT` and `DOCKER_HOST` when they are set. It
refuses a Docker endpoint that is not a local Unix socket or named pipe. Use a fresh
eight-character lowercase alphanumeric fixture token for each run. From the repository root, run
the script with just the token to seed records for a human browser pass.

```sh
node webapp/scripts/qa/sprint-5-work-orders.mjs test0001
```

The script creates approved Admin and Steward logins
`qa586-test0001-admin@example.test` and `qa586-test0001-steward@example.test`. The
`webapp/supabase/fixtures/sprint-5-work-orders.sql` fixture
creates two active sites and prints their order and condition IDs. The private
`site-condition-photos` bucket holds one synthetic after photo shared by the open reported and
completed assignments. The second site also has 51 reviewed conditions for the selection limit.
Use only records whose names start with the current `QA586` token. Reset the dedicated project
after a run, as described in [Reset and cleanup](#reset-and-cleanup). Use a new seed for a
browser run if the API test already changed the records.

For an API pass, give the actual loopback origin of the running candidate as a second argument.

```sh
node webapp/scripts/qa/sprint-5-work-orders.mjs test0002 http://127.0.0.1:55300
```

The script checks the seeded record states, after-photo signing, close and reopen, volunteer
visibility, invalid drafts, condition retention and competing saves. It reads the winning
order's links back and verifies that the losing condition stays reviewed with no order link.
An HTTP 409 with the conflict message is evidence for S5-WO-11. An HTTP 400 with the
already-linked message is S5-WO-10 validation evidence and leaves the S5-WO-11 conflict
unverified for that run. The browser tester follows
the QA plan using the printed IDs. Existing Cypress specs include
`work_order_creation.cy.ts`, `work_order_combine_conditions.cy.ts` and
`work_order_completion.cy.ts` under `webapp/cypress/e2e/`.

### Reset and cleanup

Stop the Next process before a reset. The reset applies the candidate migrations and sample seed
again and clears Mailpit. It removes the synthetic users, sites, orders, conditions, clock entry
and photo record from the dedicated database. The candidate migrations create the private
`site-condition-photos` bucket again.

```sh
node webapp/scripts/sprint5_qa.mjs reset /absolute/path/to/candidate
node webapp/scripts/sprint5_qa.mjs check /absolute/path/to/candidate
```

The equivalent direct reset in the same workdir is:

```sh
supabase --workdir ~/.cache/sapaa-sprint5-qa db reset --local --yes
```

At the end of the QA session, remove the dedicated stack and its disposable data. The stop
removes the local Storage volume, so the synthetic photo file goes with it.

```sh
node webapp/scripts/sprint5_qa.mjs stop
```

The direct equivalent for the Supabase stack alone is:

```sh
supabase --workdir ~/.cache/sapaa-sprint5-qa stop --no-backup
```

Both stop paths leave the standard `webapp` Supabase project and its local development bucket in
place. Do not run `supabase stop --no-backup` without the dedicated workdir.

## November 24, 2026 evidence

The API rehearsal used isolated Supabase Auth, PostgreSQL and Storage on both app candidates.
[#535 at `8ab00a9ee771dad09ddfd341e76f4de7f05441a3`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/commit/8ab00a9ee771dad09ddfd341e76f4de7f05441a3)
and [#542 at `347cfbe4afd0f4a3f0bda3656f8d8369ef7d3a41`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/commit/347cfbe4afd0f4a3f0bda3656f8d8369ef7d3a41)
each passed the scripted run.
The [traceability matrix](traceability-matrix.md#sprint-5-work-order-qa-586) records each case and
the remaining dependency. No deployed checkout or human browser result was available.

| Evidence | Observed result |
| --- | --- |
| Synthetic seed and storage | Five seeded orders across four status or type scenarios, eight core conditions and 51 limit fixtures. The signed URL returned the exact synthetic after photo from local Storage. |
| Close and reopen | The reported order closed and its two conditions became resolved with the same photo. It dropped out of the volunteer list. The completed order reopened, retained its link and returned to the volunteer list. The clocked-in, combined and already-completed close requests returned HTTP 409. |
| Condition links and invalid drafts | Cross-site, missing, already-linked and resolved conditions returned HTTP 400. The tested invalid drafts did not create an order. The subsequent list read returned two distinct links after save, including when one input ID appeared twice. The API returned HTTP 400 for a 51-ID request and accepted a valid standing order. |
| Competing saves | One POST returned 200 and the other returned 409 with “A condition was linked to another order meanwhile. Nothing was saved.” One order remained on the other site. The losing request's unique condition retained its original reviewed status with no order link. The recorded run did not read the winning order's links back. |
| Candidate #535 Jest | 175 tests passed across six asset, condition and work order suites. Includes labels, status filters and close/reopen component behavior. |
| Candidate #542 Jest | 34 tests passed across work order, site editing and spec registration suites. Includes retention and removal of unavailable selections. |

## November 25, 2026 review replay

On #542 at `347cfbe4afd0f4a3f0bda3656f8d8369ef7d3a41`, the updated script asserted an HTTP
409 with the conflict message and one successful save. The order list returned both requested
condition links on the winning order. The database kept the losing request's unique condition
reviewed with no order link. The integrated two-tab browser check is pending.
