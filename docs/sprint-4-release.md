# Sprint 4 release checks

**Status: released on November 17, 2026.** `sprint-4` was merged into `main` in
[#514](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/514) and [#517](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/517). The tag `sprint-4` is on `main` at `f3634c3b`, and the
[Sprint 4 Release](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/releases/tag/sprint-4) is published from it. Deadline: November 17, 2026, at 20:00 (Edmonton time).

The release follows `sprint-4` to `main`. The app follows the approved SAPAA Dev route: course `prod`
to a passing CI run, then SAPAA-Dev `main`, a staged Vercel build and manual promotion (see
[Contributing](contributing.md#sapaa-dev-release-flow)). Do not tag or deploy an unreviewed branch.

## Release path

| Step | State |
| --- | --- |
| Earlier Sprint 4 releases to `main` | [#467](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/467), [#468](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/468) and [#497](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/497) merged. Each was squash-merged. |
| Merge `main` back into `sprint-4` | `47242ad6` merges `main` with strategy `ours`. `main` at `eb8dd203` has the same tree as `sprint-4` at `7e7fa2f7`, so the `sprint-4` tree does not change. |
| Final PRs `sprint-4` into `main` | [#514](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/514) merged at `47242ad6` (squash). [#517](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/517) added the five later commits; `main` is `f3634c3b`, the same tree as `sprint-4`. Both merged without a human approval recorded on the PR, and before CI finished. |
| Docs | The strict MkDocs build passes on `sprint-4`. GitHub Pages deploys from `main` after the merge. |
| Tag and GitHub release | Tag `sprint-4` on `f3634c3b`. [Sprint 4 Release](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/releases/tag/sprint-4) published. |
| Production database | Pending. Apply the migrations below before promotion. |
| SAPAA Dev deployment | Pending. `prod` is at `eb8dd203` (the #497 release). |

## Scope

Sprint 4 closed **14 story issues (55 points)**. US 1.0.7 (8 points) merged before it had a story
issue; [#515](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/515) was filed and closed for it on November 17. [Story summaries](user-stories-summaries.md#sprint-4) link each story to its issue and
implementation.

| Story | Issue | Code PRs |
| --- | --- | --- |
| 1.0.5 Earn points for inspection activity | [#381](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/381) | #431 |
| 1.0.7 One person record per volunteer | [#515](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/515), filed November 17 | #443, membership fixes in #497 |
| 5.0.6 Access request with Google or Microsoft | [#383](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/383) | #405 |
| 5.0.9 View my access-request status | [#386](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/386) | #432 |
| 7.0.3 All inspections in one view | [#387](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/387) | #445 |
| 8.0.2 Add a site not in the government data | [#388](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/388) | #356 |
| 8.0.3 Upload a GeoJSON or KML boundary | [#389](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/389) | #356 |
| 8.0.6 Record fixed site assets | [#390](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/390) | #356 |
| 10.0.1 Standing work order | [#395](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/395) | #428 |
| 10.0.2 Report a site condition with a pin and photo | [#396](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/396) | #356 |
| 10.0.3 Review site conditions | [#397](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/397) | #356 |
| 10.0.4 Create a work order | [#398](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/398) | #356 |
| 10.0.5 Combine nearby conditions into one work order | [#399](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/399) | #356 |
| 11.0.3 Clock in and out on a work order | [#402](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/402) | #429, AT2 check in #511 |
| 13.0.1 Volunteer hours report | [#404](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/404) | #440 |

The release also contains Sprint 5 work that merged early: 5.0.5 (#469, #512), 5.0.7 (#493),
5.0.8 (#407), 6.0.2 (#437), 6.0.3 (#438), 9.0.1 (#506), 9.0.4 (#406), 9.0.6 and 9.0.7 (#499),
11.0.1 (#484), 11.0.2 (#511) and 11.0.4 (#496). Their state is in
[Sprint 5 summaries](user-stories-summaries.md#sprint-5).

Fixes and other changes since the #497 release: API storage security (#491), the Next.js server
actions advisory (#495), accessibility and photo upload (#490), the PDF export dialog (#488), shared UI
styles (#481), the domain split of `queries.ts` (#507), the review guide (#494), the user guide
(#498), and acceptance tests in #508, #509, #510, #512 and #513.

## Test evidence

| Check | Result |
| --- | --- |
| Local Jest at `9da2055` | 252 suites passed, 18 skipped. 4,132 tests passed, 289 skipped, 0 failed. Later commits change docs only, so the release tree has the same code. See the [execution record](test-plan.md#november-17-execution-record). |
| Opt-in database suites at `9da2055` | 41 cases passed on PostgreSQL 17.6 with synthetic data. |
| Type check and lint at `9da2055` | Passed. |
| CI on the release commit `f3634c3b` | Passed on the self-hosted runner after the release was published ([run 44212900868](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44212900868)): web app tests, type check, production build and lint, docs build and hook tests. The docs site deployed from the same commit ([run 44212900864](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44212900864)). |
| Last full CI pass | `6554459`, [run 44164137655](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44164137655), on the self-hosted runner. |
| Deployed app | Public pages return 200 and protected routes redirect signed-out users to `/login` on SAPAA Dev. Signed-in acceptance on a deployed app is not done. |

The [traceability matrix](traceability-matrix.md#sprint-4-and-sprint-5-acceptance-evidence) lists
each AT with its test path and result.

## Known gaps

* Signed-in and write acceptance tests have not run against a deployed app. They need approved
  synthetic accounts and an isolated database, storage and mailbox
  ([acceptance plan](test-plan.md#deployed-acceptance-plan)).
* The deployed revision and its migrations are not confirmed. The migrations below are not applied yet.
* Three GitHub-managed workflows ran on hosted runners. All 13 repository jobs select `self-hosted`
  ([runner audit](sprint-4-review.md#workflow-and-runner-audit)).
* Open Sprint 5 story issues: 5.0.5, 5.0.8, 9.0.4, 11.0.2 and 11.0.4 (26 points).
* Review quality issue [#376](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/376) is open.

## TA feedback addressed

The [Sprint 4 review](sprint-4-review.md#revisions-and-ta-feedback) maps each item to its issue and
PR. In short: count names and dates (#370, #372), shared button styles and colour tokens (#371,
#380), edit labels, paging and account sort (#373 to #375), contrast (#368), shared site details and
navigation (#377, #378), the large query module (#379, PR #507), and the review checklist (PR #494).

## Production database

Back up the database. Check which files are already applied. Apply the missing files in this order
in the Supabase SQL editor before the app is promoted. Nothing applies them automatically
([Production database migrations](contributing.md#production-database-migrations)).

1. `20261113000000_decide_access_requests.sql`
2. `20261113010000_work_order_assignments.sql`
3. `20261113020000_work_order_soft_delete.sql`
4. `20261113030000_close_work_order_atomically.sql`
5. `20261113040000_delete_work_order_atomically.sql`
6. `20261114000000_add_tshirt_size_custom_field.sql`
7. `20261114020000_create_volunteer_certificates.sql`
8. `20261114030000_review_volunteer_certificates.sql`
9. `20261114040000_allow_certificate_deletion.sql`
10. `20261116000000_restrict_pdf_job_inserts.sql`
11. `20261116180000_record_email_access_request_consent.sql`
12. `20261116190000_publish_client_access_terms.sql`
13. `20261117000000_work_party_role_signups.sql`

The work order and work party files need the proof-of-concept tables. Confirm the target database
against the approved deployment scope.

## Release checklist

- [x] Merge `main` back into `sprint-4` (`47242ad6`).
- [x] Open `sprint-4` into `main` (#514, then #517).
- [x] CI passes on `f3634c3b` (after the release was published).
- [ ] Two approvals on the release PR, one from the Scrum Master. Not recorded on #514 or #517.
- [x] Merge #514 and #517 into `main`.
- [x] Tag `sprint-4` on `f3634c3b` and publish "Sprint 4 Release" with the scope, test counts, known gaps and TA feedback.
- [ ] Back up the production database and apply the migrations.
- [ ] Push the merged `main` to `prod`, wait for prod CI and the SAPAA Dev sync, check Vercel Ready, then promote.
- [ ] Record the released commit, tag and deployment here.
