# Project Management

## Current sprint status

**November 17, 2026 (Edmonton time).** The follow-up review covers `sprint-4` at `9da2055`. The six commits
since `6554459` add certified work party sign-up, the client access terms migration and new
acceptance tests. See the [review](sprint-4-review.md#changes-since-6554459) for results by revision.
The [issue register](sprint-4-5-issues.md) records current states, milestones, labels and assignees.
Use the [current story map](#current-story-map), [velocity update](#current-velocity) and the
task sections for [Sprint 4](#current-sprint-4-tasks) and [Sprint 5](#current-sprint-5-tasks)
in place of the older snapshots. [Sprint 4 review](sprint-4-review.md) records the rubric evidence.

- Sprint 4 has 39 closed issues, including 14 story issues worth **55 points**. Nine closed PRs
  bring the milestone count to 48. US 1.0.7 adds 8 points of merged implementation and still
  has no dedicated story issue. Do not count those points as accepted.
- **November 27 check:** the issue counts change each day; see the [Sprint 5 milestone](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/milestone/5). Eleven of the 12 pointed story
  issues are closed (56 points). #385 (US 5.0.8) is open (5 points); #392 (US 9.0.4) closed on November 27. See the
  [issue register](sprint-4-5-issues.md#sprint-5-issues).
- Sprint 5 has 38 open and 25 closed issues after the unpointed #452 closure. The **five open
  pointed stories total 26 points**. Seven closed story issues account for 35 points. The five
  open stories have merged implementation, including sign-up in PR #511. Use the issue and
  acceptance evidence to estimate remaining work before committing the sprint load.
- Follow-ups from the ten source findings are planned for Sprint 5. Basic role sign-up is merged.
  Arrival notes, client policy decisions and the field-test checks remain open. November 29 is
  the recorded Riverlot 56 field-test date. Confirm the time, attendance and freeze sequence.

## Sprint status update — November 16, 2026

This records the November 16 issue and merge snapshot. The current status above uses the November 17 issue and branch checks.

- **Sprint 4: 55 points in 14 closed story issues.** This includes 37 points in ten PoC stories and 18 points in four original Sprint 4 stories (US 1.0.5, 5.0.6, 5.0.9 and 7.0.3).
- **Person management:** US 1.0.7 is an additional 8-point story merged in [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443). Including it gives **63 points of merged or closed story work**, across 15 stories. US 1.0.7 has no closed story issue in this count.
- These are implementation and issue-state counts, not a claim that all acceptance tests or client checks passed. The seven PoC browser checks [#452–#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452), US 11.0.3 AT2, and person-management follow-ups remain open. Local Cypress specs for [#457](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/457) and [#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458) are written on `test/finish-acceptance-tests`; the browser runs remain for a human.
- **Sprint 5:** open issue milestones move to Sprint 5. The seven open PoC stories total 27 points. Open US 5.0.5, 5.0.7 and 5.0.8 total 21 points; open US 6.0.2 and 6.0.3 total 13 points. Together these are **61 points in 12 open, pointed stories**. US 6.0.2 has merged implementation but its issue remains open. Other open issues and the proposed Sprint 5 backlog have no points in this total. Open pull requests retain their milestones.
- Frank's [PoC status report](https://docs.google.com/document/d/1pSwH9MB4FHdOq2eSD28KBl7QWJYYl91l5mbRQU6n74E/edit) describes person-management functions for review. Follow-up issues remain in Sprint 5; the report is not proof of acceptance.
- **Source-gap deferral (user decision, November 16):** all ten items in the [app-gap table](poc-client-requirements.md#what-does-not-match-the-app) are deferred to Sprint 5. Related client decisions remain open. No new owners or estimates are assigned by this deferral.

### Frank's source review (November 16, 2026)

All 21 files in the supplied `0531` folder and the separate transcript are recorded in the
[source register](poc-source-register.md). The [requirements and app check](poc-client-requirements.md)
maps the source processes to stories and lists implementation gaps. The transcript's meeting date
is not confirmed. Its priorities are Person management for panel feedback, then optional PoC work.

| Task | Status | Remaining work |
| --- | --- | --- |
| Record folder, archives, workbook sheets, mock-ups, status report, and transcript | Recorded in MkDocs | Source date, count, and policy differences are listed for confirmation. |
| Update field-test plan | Current date is Sunday, November 29, 2026, at Riverlot 56 | Confirm the time and team attendance. The transcript proposes about 10:30–13:30; this is not a final time. |
| Check source requests against `sprint-4` | Source-code check at `b2e20984` | See the app-gap table. This is not a browser, deployment, or acceptance check. |
| Complete People follow-up | Deferred to Sprint 5 | One approval entry point; resolve address, annual terms, membership policy, photo history, and card-print requirements. |
| Complete the field-test path | Gap implementation deferred to Sprint 5 | Check outstanding certificate and party-role ATs, role signup, completion, and browser evidence. Existing screens are not evidence that every story is accepted. |
| Control optional PoC features | Deferred to Sprint 5 | Confirm preference and Super-User control scope. The wider organization data model is deferred. |
| Verify organization isolation and hosting gaps | Deferred to Sprint 5; unverified | Check organization read/write paths, deployment regions, and backup/restore. |
| Prepare a release and handover | Not verified by this review | Existing release checks retain their status. Confirm environment/data policy, migrations, and owner-approved test-data cleanup. No deployment or data cleanup was run. |

These tasks have no new point estimates or owner assignments from this source check. The later
client decisions must be confirmed before the affected ATs or data rules change.


> **Sprint deadlines are from the CMPUT 401 course calendar.** Each sprint ends with a GitHub
> release at 20:00: Sprint 1 on September 29, Sprint 2 on October 13, Sprint 3 on October 27,
> Sprint 4 on November 17 (after reading week) and Sprint 5 on December 1, 2026.
> From Sprint 2, all work of a sprint is merged two days before its deadline (code freeze):
> October 11, October 25, November 15 and November 29. The release is made after the freeze.
> The early invitation proposed field testing in December. The November 1 deck and supplied
> transcript put the v4.0 PoC field test on **November 29, 2026**, at Riverlot 56. The final time
> remains open (see [client sources](poc-source-register.md#panel-plan-and-schedule)).

## Teamwork model

From Sprint 2, the team works in **rotating full-stack mini-teams**. Each mini-team also owns one
technical area.

- **Full stack.** Each mini-team does frontend and backend work.
- **One ownership area for each team.** A team that owns an area makes sure that the area stays
  organised and that the other teams know about changes to it. The owner team does not do every
  task in that area.
- **One work area for each sprint.** Each mini-team works on one main group of tasks in a sprint.
  The mini-teams assign their user stories themselves.
- **Offline sync meeting.** One member of each mini-team goes to an offline meeting, so that all
  teams know about the changes and there are no knowledge silos.
- **Keep your team informed.** If a member does not know what the team is doing, the other members
  of that team tell them about the work of (a) their mini-team and (b) the other teams.
- **Rotation.** The teams and the ownership areas change after each sprint, so each member works in
  all three areas.

### Ownership areas

| Area | What the owner team looks after |
|---|---|
| Platform / CI/CD / releases | CI pipelines, PR checks, deployments, environments, migrations, release notes and rollback. The owner team makes all releases. |
| Architecture / backend / data | The technical structure of the project: API conventions, database and schema changes, shared abstractions, large backend changes, refactors and dependencies. The owner team makes sure that the parts of the system stay consistent. |
| Quality / reliability / dev experience | Unit, integration and E2E tests, logging, error handling, performance checks, security checks, linting and formatting, local setup, docs and debugging workflows. |

### Sprint 2 teams

These teams are for Sprint 2 only. The ownership areas were assigned at random.

| Team | Members | Ownership area |
|---|---|---|
| Alpha | Saumya, Aaron | Architecture / backend / data |
| Beta | Abhinav, Alissa | Quality / reliability / dev experience |
| Gamma | Zanab, Chris, Jayden | Platform / CI/CD / releases |

### Sprint 3 teams

These teams are for Sprint 3 only. The ownership areas rotate, so that most members work in a new
area. Only Chris (Platform) and Abhinav (Quality) keep their Sprint 2 area. Red owns Platform /
CI/CD / releases and makes the Sprint 3 release. Red also has the map work, because the map, the
GPX tracks and the offline layers are one connected piece of work. On October 24, five stories (24 points)
moved from Sprint 4 to Sprint 3 and went to Red: 1.0.6, 2.0.12, 2.0.13, 3.0.3 and 3.0.4. On October 26, Frank required stewards to have an account and sign in. US 3.0.4 was removed and [PR #310](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/310) was closed without merge. The current scope is 14 stories and 68 points.

| Team | Members | Ownership area | Points |
|---|---|---|---|
| Red | Saumya, Chris | Platform / CI/CD / releases | 47 |
| Blue | Aaron, Zanab, Abhinav | Quality / reliability / dev experience | 15 |
| Green | Alissa, Jayden | Architecture / backend / data | 6 |

### Sprint 4 teams

These teams are final from November 6, 2026. They replace the November 2 draft of the
[PoC backlog review](poc-backlog-review.md). The points are the story points that are left in
Sprint 4. Each team also has acceptance-test work for stories that are already merged (see
[Sprint 4 plan](#sprint-4-plan-november-6-2026)).

| Team | Members | Work area | Points left |
|---|---|---|---|
| A | Aaron, Alissa, Chris | Volunteers, certificates, access terms, activity points, Sprint 3 AT gaps | 33 |
| B | Jayden, Abhinav | Work parties, work orders and time, OAuth access requests, the all-SIR summary, Sprint 4 release | 28 |
| C | Saumya, Zanab | Access-request sign-up and decisions, data access (US 6.0.2, 6.0.3, from November 7), person management (US 1.0.7, from November 8), Product Owner | 37 |

Saumya finished 17 points in PR #356. On November 7 Saumya took US 6.0.2 and US 6.0.3 (13 points), the data access for the outside visualization group. On November 8 Saumya took US 1.0.7 (8 points, Frank's F016). Chris has only the three
stories that Chris has already started (5.0.8, 9.0.4 and 11.0.2). The other work goes to Aaron,
Alissa, Jayden and Zanab.

## Story map

### Current story map

| Area | Sprint 4 closed story issues or carried implementation | Sprint 5 closed issues | Sprint 5 open issues |
| --- | --- | --- | --- |
| People and activity | [1.0.5](user-stories.md#us-105-earn-points-for-inspection-activity-story-points-5), [1.0.7](user-stories.md#us-107-keep-one-person-record-per-volunteer-story-points-8) | [9.0.1](poc-backlog-polished.md#us-901-contact-and-emergency-details-story-points-3) | — |
| Access and accounts | [5.0.6](user-stories.md#us-506-complete-an-access-request-with-google-or-microsoft-story-points-5), [5.0.9](user-stories.md#us-509-view-my-access-request-status-story-points-3) | [5.0.7](user-stories.md#us-507-review-and-decide-access-requests-story-points-8) | [5.0.5](user-stories.md#us-505-request-access-during-email-sign-up-story-points-8), [5.0.8](user-stories.md#us-508-manage-access-terms-story-points-5) |
| Data and reporting | [7.0.3](user-stories.md#us-703-see-all-inspections-in-one-view-story-points-5), [13.0.1](user-stories.md#us-1301-volunteer-hours-report-story-points-3) | [6.0.2](user-stories.md#us-602-read-sapaa-data-through-the-api-with-a-personal-access-token-story-points-8), [6.0.3](user-stories.md#us-603-read-sapaa-data-from-a-command-line-tool-story-points-5) | — |
| Organization sites and assets | [8.0.2](user-stories.md#us-802-add-a-site-that-is-not-in-the-government-data-story-points-2), [8.0.3](user-stories.md#us-803-upload-a-geojson-or-kml-site-boundary-story-points-5), [8.0.6](user-stories.md#us-806-record-fixed-site-assets-story-points-3) | — | — |
| Certificates | — | [9.0.6](poc-backlog-polished.md#us-906-upload-my-certificate-story-points-3), [9.0.7](poc-backlog-polished.md#us-907-approve-a-certificate-story-points-3) | [9.0.4](poc-backlog-polished.md#us-904-certification-types-story-points-3) |
| Site conditions and work orders | [10.0.1](user-stories.md#us-1001-standing-work-order-story-points-3), [10.0.2](user-stories.md#us-1002-report-a-site-condition-with-a-pin-and-photo-story-points-5), [10.0.3](user-stories.md#us-1003-review-site-conditions-story-points-3), [10.0.4](user-stories.md#us-1004-create-a-work-order-story-points-3), [10.0.5](user-stories.md#us-1005-combine-nearby-conditions-into-one-work-order-story-points-5) | — | [11.0.4](poc-backlog-polished.md#us-1104-close-a-work-order-with-an-after-photo-story-points-5) |
| Work parties and time | [11.0.3](user-stories.md#us-1103-clock-in-and-out-on-a-work-order-story-points-5) | [11.0.1](poc-backlog-polished.md#us-1101-schedule-a-work-party-story-points-5) | [11.0.2](poc-backlog-polished.md#us-1102-sign-up-only-for-roles-i-am-certified-for-story-points-5) |
| Total scoped stories and points | 14 closed, 55 points. US 1.0.7 (8 points) also merged; its story issue [#515](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/515) was filed and closed on November 17. | 7 closed, 35 points | 5 open, 26 points |

Numbers link to the story requirements. [Story Summaries](user-stories-summaries.md#sprint-4)
links the issue and implementation for each story. Closed and merged statuses are distinct from
[acceptance results](traceability-matrix.md#sprint-4-and-sprint-5-acceptance-evidence).
Unpointed defects, TA responses and the ten deferred gaps remain in the task plan and issue register.

### Earlier story map

The full story set is in [User Stories](user-stories.md): 44 user stories in seven feature areas,
206 story points, prioritised with MoSCoW. The set follows the September 25, 2026 client meeting
(see [Meeting Minutes](meeting-minutes.md)), plus later additions. Placement follows
[User Story Summaries](user-stories-summaries.md).

The table below preserves the prior allocations and the Sprint 1–3 results. Its Sprint 4 and 5 columns are historical.

| Feature area | Sprint 1 | Sprint 2 | Sprint 3 | Sprint 4 | Sprint 5 | Unscheduled | Won't Have |
|---|---|---|---|---|---|---|---|
| 1 - People Management | - | 1.0.1 (5, M) ✓, 1.0.2 (3, M) ✓ | 1.0.3 (2, S) ✓, 1.0.4 (2, M) ✓, 1.0.6 (2, S) ✓ | 1.0.5 (5, C), 1.0.7 (8, M) | - | - | - |
| 2 - Place Management | - | 2.0.2 (3, M) ✓, 2.0.3 (3, S) ✓, 2.0.4 (8, M) ✓, 2.0.5 (5, M) ✓, 2.0.6 (5, S) ✓, 2.0.10 (1, M) ✓ | 2.0.1 (8, S) ~, 2.0.8 (3, M) ✓, 2.0.9 (5, M) ✓, 2.0.12 (8, C) ✓, 2.0.13 (3, C) ✓, 2.0.14 (2, S) ✓ | - | - | - | 2.0.11 (5, W) |
| 3 - Admin Persona | - | 3.0.2 (5, S) ✓ | 3.0.3 (8, M) ✓ | - | - | - | 3.0.4 (3, W) |
| 4 - General Features | - | 4.0.6 (1, M) ✓ | 4.0.2 (13, S) ✓, 4.0.4 (5, S) ✓ | - | - | - | 4.0.5 (5, W), 4.0.7 (5, W) |
| 5 - Access and Accounts | - | 5.0.4 (2, S) ✓ | 5.0.2 (2, M) ✓ | 5.0.5 (8, M), 5.0.6 (5, M), 5.0.7 (8, M), 5.0.8 (5, M), 5.0.9 (3, M) | - | - | - |
| 6 - Data and Places | - | - | 6.0.1 (5, M) ✓ | - | - | - | - |
| 7 - Inspections and Media | - | 7.0.1 (2, C) ✓, 7.0.5 (5, S) ✓, 7.0.6 (5, S) ✓, 7.0.7 (5, M) ✓, 7.0.8 (5, S) ✓ | - | 7.0.3 (5, C) | - | - | 7.0.4 (5, W), 7.0.9 (5, W) |
| **Committed points** | **0** | **63** | **68** | **47** | **0** | **0** | **28** |

Numbers in brackets: story points and MoSCoW priority (M = Must Have, S = Should Have, C = Could Have, W = Won't Have).

✓ = done (merged on main, and the merged work covers each AT) as of the October 11, 2026 code
freeze. All 16 Sprint 2 stories are done. See [Sprint 2 status](#sprint-2-status-as-of-october-11-2026).

Sprint 3, as of October 26, 2026 (`sprint-3` merged into `main` in PR #319): ✓ = merged, and the
[traceability matrix](traceability-matrix.md) shows every AT covered. ~ = merged, but at least one
AT is only partly covered or has no test (2.0.1 AT1 and 4.0.4 AT4). 12 stories
(55 points) are ✓ and 2 stories (13 points) are ~. Updated October 27: 1.0.3 AT1 and 1.0.4 AT2 have labelled tests, so 1.0.3 and 1.0.4 moved to ✓. The code of 4.0.2 and 5.0.2 is ✓, but their
production setup is not checked (see [Sprint 3 release checks](sprint-3-release.md)).
This is the final Sprint 3 result. The `sprint-3` release was published on October 26, 2026, at
`7e1ce196` on `release`. On November 3, 2026, the two partly covered ATs are still open: 2.0.1 AT1
([#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329)) and 4.0.4 AT4
([#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332)).

On November 8, 2026, the #332 follow-up added regression tests for both pages of profile history
and for report views, site summaries, and exports after a saved edit. Both stories have a ✓ in
the story map. The Sprint 3 release figures above record the result at release time.

The **Committed points** row gives the story points of the stories placed in each sprint. The
points that the team expects to finish in each sprint, from the Sprint 1 and Sprint 2 results, are
in [Velocity re-estimate](#velocity-re-estimate). Sprint 4 has 7 stories (39 points)
(see [Sprint 4 plan](#sprint-4-plan-november-6-2026)). On
November 4, 2026, each has a story issue (#381 to #387). On November 6, 2026, US 5.0.6 has a
branch (`feat/access-request`) and is in review; the other six have no branch or PR. The Sprint 4 milestone has
8 open issues: [#306](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/306) (for
5.0.8) and #329 to #335 (Sprint 3 gaps and follow-ups). The client's new access-request stories use
the capacity that the plan kept open in Sprint 4. The proof of concept plan also puts
17 PoC stories (64 points) in Sprint 4, and 7 of them (26 points) are merged. The PoC stories are not in this story map (see
[Sprint 4](#sprint-4)).

By MoSCoW:

| Priority | Stories | Points | Where |
|---|---|---|---|
| Must Have | 19 | 85 | 8 in Sprint 2, 6 in Sprint 3, 5 in Sprint 4 |
| Should Have | 13 | 62 | 7 in Sprint 2, 6 in Sprint 3 |
| Could Have | 5 | 23 | 1 in Sprint 2, 2 in Sprint 3, 2 in Sprint 4 |
| Won't Have | 6 | 28 | No sprint (2.0.11, 3.0.4, 4.0.5, 4.0.7, 7.0.4, 7.0.9) |

Sprint 1 has no user stories because it is documentation and discovery. The team keeps Sprint 5
free on purpose: the client said that more work can come, and the sprint is also for final
polish, deployment and field-test fixes.

**Open conflicts with the plan.** The Sprint 3 code freeze (October 25) was missed. `sprint-3` merged into `main` on October 26 (PR #319). The tag and the open gates are in [Sprint 3 release checks](sprint-3-release.md). 2.0.6 (map filter) was placed before the map (2.0.1,
Sprint 3), and it is done in Sprint 2, so 2.0.1 builds on it, and 2.0.1
shipped in Sprint 3 on top of it.

- **Dependencies that still hold.** 2.0.9 (GPX upload) shares Sprint 3 with 2.0.1
  (map with tracks) and still comes first, because Frank asked for GPS files in one of the
  first sprints. 6.0.1 (site geometry) is in the same sprint as 2.0.1, which uses it.
  2.0.13 builds on the priority points of 2.0.12, so the two stay together in Sprint 3.

**MoSCoW is provisional.** Frank has not confirmed the priorities yet. Issue
[#23](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/23) is closed, but its last
comment says that no confirmation is recorded.

The ranked backlog of defects and tasks is in [Issues Backlog](issues.md).

## Project plan

Scrum Master and Product Owner rotate each sprint. The full rotation is on the
[Teamwork](teamwork.md) page.

**Team:** Saumya, Chris, Zanab, Abhinav, Alissa, Aaron, Jayden

### Scrum roles

The Scrum Master and the Product Owner change each sprint. The roles are described on the
[Teamwork](teamwork.md#scrum-roles) page.

| Sprint | Scrum Master | Product Owner |
|---|---|---|
| Sprint 1 | Chris | Alissa |
| Sprint 2 | Aaron | Chris |
| Sprint 3 | Jayden | Aaron |
| Sprint 4 | Abhinav | Zanab |
| Sprint 5 | Alissa | Abhinav |

### Sprint process

From Sprint 3, each sprint has its own branch, `sprint-N` (for example `sprint-3`), made from
`main`. The GitHub ruleset allows branch names that start with `sprint-`.

1. Each task is done on a feature branch. Its PR goes into `sprint-N` and needs 2 reviews.
2. At the end of the sprint, one PR merges `sprint-N` into `main`. The Scrum Master of the sprint
   reviews it (Sprint 2: Aaron; Sprint 3: Jayden, replaced by Abhinav on October 26; Sprint 4:
   Abhinav).
3. Every sprint ends with a GitHub release built from `main`.

The steps are in [Contributing](contributing.md#branch-model). In Sprint 2, the PRs before #253
merged straight into `main`. The `sprint-2` branch was made on October 11 at `9009d0d`, the same
commit as `main`. The later PRs (#253 to #262 and #276) merged into `sprint-2`. [#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284)
merged `sprint-2` into `main` on October 13 (squash commit `ceb5188`), and [#285](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/285) merged
`main` into `release`.

### Milestones

The release dates below are targets for GitHub releases at 20:00 Edmonton time. The planning
figures for Sprints 2–4 are the original commitments. Sprint 5 uses the November 17 forecast.

| Sprint | Sprint goal | Code freeze | Release | Stories | Committed points |
|---|---|---|---|---|---|
| Sprint 1 | Documentation and discovery: requirements, design, plan and teamwork | - | September 29, 2026 | 0 (documentation and discovery) | 0 |
| Sprint 2 | Steward profiles, site administration, and SIR export and delete | October 11, 2026 | October 13, 2026 | 16 | 63 |
| Sprint 3 | Interactive map with site geometry, boundary colors and GPX tracks, inspection history, password reset, to-visit priority, export of all files and skill dropdowns | October 25, 2026 | October 27, 2026 | 14 | 68 |
| Sprint 4 | Activity points, the all-SIR summary, integrated access requests and the PoC volunteer, certificate, work party and time stories | November 15, 2026 | November 17, 2026 | 7 (+17 PoC) | 39 (+64 PoC) |
| Sprint 5 | New client requests, final polish, deployment and field-test fixes | November 29, 2026 | December 1, 2026 | 5 pointed stories open, 7 closed early | 26 points open, 55 forecast capacity |

**Sprint 3 result.** The `sprint-3` release was published on October 26, 2026, one day before the
deadline. All 14 stories (68 points) are merged. 12 stories (55 points) have every AT covered. See
[Sprint 3 release](#sprint-3-release-october-26-2026).

**Sprint 4 update (November 3, 2026).** The draft [PoC backlog review](poc-backlog-review.md)
plans the 17 Must Have stories of the v4.0 proof of concept (64 points) for Sprint 4. On November 6, all 7 Sprint 4 stories (39 points) stayed in
Sprint 4. See [Sprint 4 plan](#sprint-4-plan-november-6-2026).

### Velocity re-estimate

#### Current velocity

Use seven team members and two working weeks per sprint. Sprint 4 spanned three calendar weeks
including reading week. No individual availability record was available for Sprint 5. The estimate
uses closed story issues as a conservative delivery measure. Neither closure nor a merge verifies
acceptance, and test, feedback and release tasks have no new points in this calculation.

| Measure | Calculation | Points |
| --- | --- | ---: |
| Sprint 4 forecast made after Sprint 3 | Midpoint of 55 covered and 68 merged in Sprint 3, divided by 14 person-weeks. Earlier plan rounded down. | 61 |
| Sprint 4 actual closed milestone story points | 14 closed story issues, 37 PoC plus 18 course points. 55 ÷ 14 = **3.93 points per person-week**. | 55 |
| Sprint 4 implementation comparison | 55 closed plus 8 merged points for US 1.0.7, outside the closed-issue count. 63 ÷ 14 = **4.50**. | 63 |
| Sprint 5 planning capacity | Use 55 ÷ 14 × 7 × 2. Use 63 only as a comparison with the merged scope, not a commitment. | **55** |
| Sprint 5 open pointed work | 13 access points and 13 PoC points. Seven other Sprint 5 stories (35 points) were already closed on November 17. | **26** |

That leaves **29 points** of nominal capacity before unpointed work. Estimate the deployed
acceptance run, UX and TA checks, client decisions and field test during planning. The 26 points
measure the open issue inventory. Some issues already have code and need verification. The
35 points closed early do not increase the Sprint 5 capacity estimate.

#### Earlier velocity records

**Update, October 26, 2026.** Sprint 3 is measured in [Re-estimate after Sprint 3](#re-estimate-after-sprint-3). The text that follows is the October 11 and 12 record of the earlier plan.

Re-estimated on October 11, 2026, the Sprint 2 code freeze, from `main` at `9009d0d`. A story
counts as done only when its PR is merged on `main` and the merged work covers each AT of the
story. During Sprint 3, Frank removed US 2.0.11, US 4.0.5 and US 4.0.7 from scope. Each has 5 points. They are now Won't Have (Won't Do), with no sprint. The scope totals fell from 60 to 45 committed points and from 57 to 42 re-estimated points. US 2.0.14 then moved from Sprint 4 to Sprint 3, which brings the Sprint 3 commitment to 47 points. The recorded re-estimate stays at 42 points. The velocity-based capacity remains 57 points. On October 24, five Sprint 4 stories (1.0.6, 2.0.12, 2.0.13, 3.0.3 and 3.0.4, 24 points) moved to Sprint 3. At that date Sprint 3 had 71 points and Sprint 4 had 39 points. The recorded Sprint 3 re-estimate stays at 42 points. On October 26, US 3.0.4 was removed (3 points), so the current Sprint 3 scope is 68 points.

**Formula.**

- Done points = the sum of the story points of the stories that are Done.
- Velocity per person per week = Done points / number of members / weeks in the sprint.
- Re-estimate of a sprint = velocity per person per week × members × working weeks in the sprint.

**Measured velocity.** The team has 7 members in each sprint.

| Sprint | Committed | Done | Done per person | Notes |
|---|---|---|---|---|
| Sprint 1 | 0 | 0 | 0 | Documentation and discovery. No stories. |
| Sprint 2 | 63 | 63 | 9.0 | 51 points (7.3 per person) were done on October 9. The last 12 points (2.0.6, 5.0.4 and 7.0.6) were done on October 10 and 11. |
| Sprint 3 | 68 | 55 (68 merged) | 7.9 (9.7 merged) | As of October 27, 2026. All 14 stories are merged on `sprint-3`. Done counts only the stories whose ATs are all covered; 2.0.1 and 4.0.4 (13 points) have a partly covered AT. US 3.0.4 (3 points) was removed on October 26 and is not counted. |

Sprint 2 by team. A team's points are the points of the stories that the plan gave to it. Some
PRs were written by members of another team: 2.0.3 by Jayden ([PR #150](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/150)), 7.0.5 by Chris
([PR #148](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/148)), and the last ATs of 2.0.6, 5.0.4 and 7.0.6 by Saumya ([PR #241](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/241), [PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238), [PR #237](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/237)).

| Team | Members | Committed | Done on October 9 | Done on October 11 | Per person (October 11) |
|---|---|---|---|---|---|
| Alpha | 2 | 15 | 13 | 15 | 7.5 |
| Beta | 2 | 19 | 14 | 19 | 9.5 |
| Gamma | 3 | 29 | 24 | 29 | 9.7 |
| **Total** | **7** | **63** | **51** | **63** | **9.0** |

**Re-estimate.** Revised on October 12 for the length of each sprint
([#266](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/266)). Sprint 2 was 2 weeks
long and had 7 members, so it gives two measures per person per week:

| Measure | Arithmetic | Points per person per week |
|---|---|---|
| Done on October 9, before the freeze-week fixes | 51 / 7 / 2 | 3.6 |
| Done at the freeze, October 11 | 63 / 7 / 2 | 4.5 |
| **Planning rate** (midpoint of 51 and 63 = 57 points) | 57 / 7 / 2 | **4.07** |

The re-estimate uses the planning rate. The reasons:

- The first week of Sprint 2 went to setup: four dev tasks with no story points (branch model, admin
  auth checks, the Invalid Identifier fix and the `W26_` rename) and the two user model tasks of
  1.0.1. Sprint 3 has no setup work, so the team can do more than 7.3.
- The last 12 points of Sprint 2 needed fix PRs on October 10 and 11 from one member. The team
  cannot plan on that again, so it does not use 4.5.

Re-estimate of a sprint = 4.07 × 7 members × working weeks. Sprint 4 runs for 3 calendar weeks,
but one of them is reading week, and the plan counts no story work in reading week.

| Sprint | Dates | Working weeks | Arithmetic | Re-estimate | Committed | Difference | Plan |
|---|---|---|---|---|---|---|---|
| Sprint 3 | Oct 14 to Oct 27 | 2 | 57 − 15 (scope change) | 42 | 68 | 26 over | Three stories removed; US 2.0.14 and five Sprint 4 stories added. US 3.0.4 removed on October 26. Capacity remains 57. |
| Sprint 4 | Oct 28 to Nov 17 | 2 (3 weeks minus reading week) | 4.07 × 7 × 2 | 57 | 39 | 18 free | Room for Sprint 3 carry-over. |
| Sprint 5 | Nov 18 to Dec 1 | 2 | 4.07 × 7 × 2 | 57 | 0 | 57 free | 30 points for new client stories. The other 27 are for deployment, final polish and fixes from the December field test. |

If the team also works in reading week, Sprint 4 can take 4.07 × 7 × 3 = 85 points. The plan does
not count on it.

#### Re-estimate after Sprint 3

Made on October 26, 2026, from `sprint-3` at the merge of PR #319. The formula is the same as above. Sprint 3 was 2 weeks long and had 7 members.

| Measure | Arithmetic | Points per person per week |
|---|---|---|
| Merged | 68 / 7 / 2 | 4.86 |
| Done, every AT covered | 55 / 7 / 2 | 3.93 |
| **Planning rate** (midpoint of 55 and 68 = 61.5 points) | 61.5 / 7 / 2 | **4.39** |

The planning rate is a little above the Sprint 2 rate of 4.07. The midpoint is used for the same reason as in Sprint 2: the merged figure includes two stories that still have a partly covered AT. The load was also uneven. Saumya and Chris made 87 of the 124 non-merge commits since October 14 (see [Teamwork](teamwork.md#sprint-3-contributions)), so the team cannot plan on the 68 as an even rate.

| Sprint | Dates | Working weeks | Arithmetic | Re-estimate | Committed | Difference | Plan |
|---|---|---|---|---|---|---|---|
| Sprint 4 | Oct 28 to Nov 17 | 2 (3 weeks minus reading week) | 4.39 × 7 × 2 | 61 | 39 + 64 PoC | 42 over | Updated November 6. 26 PoC points are merged. 77 points are left for 6 people (Saumya has none), against about 53 (4.39 × 6 × 2). The stretch rule can move 21 points to Sprint 5. |
| Sprint 5 | Nov 18 to Dec 1 | 2 | 4.39 × 7 × 2 | 61 | 0 | 61 free | 30 points for new client stories. The other 31 are for deployment, final polish and fixes from the December field test. |

Sprint 4 and Sprint 5 are 4 points higher than the October 12 estimate of 57. The Sprint 4 Product Owner (Zanab) should spread the load across the three teams. Sprint 3 gave Red 47 of 68 points.

**Update, November 3, 2026.** The draft PoC plan puts 64 points of PoC stories in Sprint 4. This
is 3 points over the re-estimate of 61. If the 7 earlier Sprint 4 stories (39 points) also stay in
Sprint 4, the sprint has 103 points, which is 42 points over the re-estimate. The draft plans
29 points of PoC stories for Sprint 5. The other 32 points of the Sprint 5 re-estimate are for the
PoC deployment, the field test and the fixes after it.

**Sprint 3 scope change.** The three removed stories are not carry-over to Sprint 4.
Their tasks are excluded from the current plan. US 3.0.4 was also removed on October 26; it is not carry-over.

**Sprint 3 risk.** Sprint 3 needs 68 / 7 = 9.7 points per person. This is above the 9.0 of
Sprint 2 on October 11 and the 7.3 of October 9. The load is not even:

| Team | Members | Points | Per person |
|---|---|---|---|
| Red | 2 | 47 (1.0.6: 2, 2.0.1: 8, 2.0.9: 5, 2.0.12: 8, 2.0.13: 3, 3.0.3: 8, 4.0.2: 13) | 23.5 |
| Blue | 3 | 15 | 5.0 |
| Green | 2 | 6 | 3.0 |

Red has 23.5 points per person, which is 2.4 times the highest team result of Sprint 2 (Gamma, 9.7).
4.0.2 alone is 13 points. The four moved stories that remain add 21 points to Red, so the offline layer tasks of 4.0.2 are the first work to move back.

**Mitigation (proposed for the October 14 planning; the Product Owner decides).**

- If Red has not merged the map page ([#184](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/184)) and the GPX track table
  ([#185](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/185)), both due October 17, by October 20: the offline layer tasks of 4.0.2
  ([#207](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/207), [#209](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/209), [#213](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/213)) move to Sprint 4. This move would raise Sprint 4 from 39 to 52 points, which is within the capacity of 57. Blue (5.0 points
  per person) takes the GPX upload tasks of 2.0.9 ([#192](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/192), [#201](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/201)).
- If the offline work moves, Sprint 3 has 55 points and Sprint 4 has 52 points. The Product Owner must review the load.

The base map, the protected area boundaries, the map filters and the map search
([PR #159](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/159), [PR #161](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/161), [PR #166](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/166), [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167), [PR #241](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/241)) are already on `main`. 2.0.1 builds on
them. No Sprint 2 work carries over into Sprint 3.

### Sprint 1
**Due:** *September 29, 2026, 20:00 (GitHub release).*

Sprint 1 is documentation and discovery. There is an existing codebase inherited from two previous
teams, so a large part of this sprint is establishing what actually exists before committing to a
backlog.

#### Tasks

|Task|Related US|Assignee|Due|
|:---:|:---:|:---:|:---:|
|User Stories|Documentation|Alissa, Saumya|Sep 26th|
|Project Requirements Doc|Documentation|Alissa|Sep 26th|
|Project Overview: exec summary, glossary, similar products|Documentation|Zanab|Sep 26th|
|UML Class and Sequence Diagrams|Documentation|Jayden|Sep 26th|
|High-Level Architecture Diagram|Documentation|Saumya|Sep 26th|
|Low-Fidelity Wireframes and UI Flow Diagram|Documentation|Abhinav|Sep 27th|
|Software Design Doc|Documentation|Abhinav|Sep 27th|
|Project Management Doc|Documentation|Saumya|Sep 28th|
|Team Canvas|Documentation|Everyone|Sep 19th (done)|
|Teamwork Doc|Documentation|Chris|Sep 19th (done)|
|Handover investigation of inherited codebase|Documentation|Saumya|Sep 21st (done)|
|Issues backlog and prioritisation|Documentation|Saumya|Sep 21st (done)|
|Meeting minutes for Fall 2026 to date|Documentation|Chris|Sep 26th|
|UI audit of the deployed application|Documentation|Aaron|Sep 22nd (done)|
|Mobile application user stories|Documentation|Chris|Sep 27th (dropped, not needed)|
|Confirm scope and open questions with client|Documentation|Saumya, Alissa|Sep 26th|

### Sprint 2
**Due:** *October 13, 2026, 20:00 (GitHub release). Code freeze October 11.*

All Sprint 2 work is finished and merged by **October 11** (code freeze), two days before the
deadline. Gamma makes the release on October 12. October 13 is spare time before the 20:00
deadline. Tasks are assigned to teams, not to people. The teams were chosen at random: each team got a share
of the work in proportion to its number of members, and the tasks in its ownership area. Each team
divides its tasks between its members.

**Teams:** Alpha (Saumya, Aaron), Beta (Abhinav, Alissa), Gamma (Zanab, Chris, Jayden). See
[Teamwork model](#teamwork-model).

**Scrum roles:** Scrum Master Aaron, Product Owner Chris. See [Scrum roles](#scrum-roles).

The security stories were removed from the story list on September 25, so the access control work
stays in the task list below until the team decides if it returns as stories.

#### Sprint 2 release (October 13, 2026)

- **Merges.** PRs #253 to #262 and #276 merged into `sprint-2`. [#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284) merged `sprint-2`
  into `main` on October 13 (squash commit `ceb5188`). [#285](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/285) merged `main` into
  `release`. The branches `chore/sprint-2-integration`, `sprint-2` and `test/fix-test-case-error`
  no longer exist.
- **Release.** The GitHub release
  [`sprint-2`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/releases/tag/sprint-2) was
  published on October 13. The release notes issue ([#97](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/97)) and the code freeze issue
  ([#96](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/96)) are closed.
- **Checks.** GitHub Actions cannot run, because the organisation's billing failed, so #284 and #285
  were merged with an admin bypass. The CI job list was run locally on `main` at `ceb5188` and
  passed: `tsc --noEmit`, `npm run test:ci` (111 suites, 1524 tests passed, 5 skipped, 0 failed),
  `npm run build`, ESLint with `--max-warnings 0`, `.githooks/test-hooks.sh`,
  `npm run diagrams:check` and `mkdocs build --clean`.
- **Follow-ups.** The Sprint 2 rubric follow-ups (#263, #265 to #270 and #272 to #274) are closed.
  Each was done by a PR that merged into `ci/lint-clean-and-blocking` and reached `main` through
  [#262](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/262) and [#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284); see the table under
  [Other issues in the Sprint 2 milestone](#other-issues-in-the-sprint-2-milestone). No Sprint 2
  work carried over to Sprint 3. The only open Sprint 2 issue is the demo, review and
  retrospective ([#98](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/98)).

#### Sprint 2 status (as of October 11, 2026)

This status was read from `main` at `9009d0d` on October 11, the code freeze. The release was made
on October 13, see [Sprint 2 release](#sprint-2-release-october-13-2026). A story or task is **Done** when its PR is merged on `main` and the merged work
covers each AT of the story. The test of each AT is in the
[Traceability Matrix](traceability-matrix.md). A gap in the tests of a Done story is listed below
the table. It does not change the status.

**Tests.** A full local Jest run on `9009d0d` passes: 103 suites and 1367 tests. CI did not run on
the commits from `e39cc8f` (PR #243) to `9009d0d`, because GitHub did not start the jobs: the
account's Actions payments failed. The last CI run that ran the tests was on `2cf69c6` on
October 10 (96 suites, 1235 tests, all passed). CI has not run since. The local checks of the
release are under [Sprint 2 release](#sprint-2-release-october-13-2026).

**Sprint 2 fixes after the freeze.** The fixes of Alpha, Beta and Gamma, the caller checks on the
report read actions (#251, fixed by [PR #259](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/259)) and the CI changes were merged into
`sprint-2` as PRs #253 to #262 and #276. They change no story status. They are on `main` since
[#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284). On `main` at `ceb5188`, local runs give `tsc` 0 errors, ESLint 0 problems,
`npm run build` passing, and `npm run test:ci` 111 suites passed (1 skipped) and 1524 tests passed
(5 skipped, 0 failed), with coverage of statements 85.06%, branches 74%, functions 78.61% and lines
87.56%. These are local results: GitHub Actions has not run since October 10.

**Quality gates** on `main` ([Contributing](contributing.md#ci)): lint fails the
`webapp-tests` job on any problem (`--max-warnings 0`), `npm run test:ci` fails below the
coverage thresholds in `webapp/jest.config.ts`, `e2e.yaml` runs seven Cypress specs against a
local Supabase on PRs into `main` and `release`, and the PR checks, the reviewer
gate and the diagrams workflow also run on PRs into `sprint-*`.

| Status | Stories | Points |
|---|---|---|
| Done | 1.0.1, 1.0.2, 2.0.2, 2.0.3, 2.0.4, 2.0.5, 2.0.6, 2.0.10, 3.0.2, 4.0.6, 5.0.4, 7.0.1, 7.0.5, 7.0.6, 7.0.7, 7.0.8 | 63 |
| Partial | - | 0 |
| Not started | - | 0 |
| **Total** | **16 stories** | **63** |

- **Done.** 63 of the 63 committed points (16 of 16 stories), up from 51 on October 9 and 30 on
  October 7. The last three stories were finished on October 10 and 11:
    - 2.0.6 AT3: the map search lists the matching protected areas, and picking one centres the map
      on it with `fitBounds` ([PR #241](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/241), October 10). Tests: `SiteMap.test.tsx:442,455`
      and `Sites.test.tsx:775`.
    - 5.0.4 AT3: the terms page has the user menu with Logout ([PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238), October 11).
      `/api-docs` is the Swagger reference for developers. It is exempt, as the comment in
      `webapp/app/api-docs/page.tsx` says. All other signed-in pages have a sign-out control.
    - 7.0.6: the 50-site cap was removed before Fall 2026, in commit `dde6ccb` (July 22, 2026, by the
      Winter 2026 team). [PR #237](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/237) (October 10) makes the export read past the
      PostgREST limit of 1000 rows and adds tests for AT1 (a 60-report and a 51-report export, a
      60-site request), AT4 (a failed export of 51 reports writes only to the job table) and
      paging. AT3 was already tested. [PR #258](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/258) adds AT2 (51 reports have the same
      answers in the export as on the site page) and a 60-report steward refusal for AT3.
- **Work merged on October 10 and 11** ([PR #234](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/234) to [PR #250](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/250)). Besides the three stories above:
    - CI runs the build, the type check and lint ([PR #235](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/235)). At the freeze, lint
      reported its errors on `main` but did not fail the job. [PR #262](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/262) makes lint blocking
      and [PR #260](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/260) adds the coverage gate (see **Quality gates** above).
    - Fixes: gallery reads and a safe image delete ([PR #234](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/234)), drafts that restore
      reliably ([PR #236](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/236), #87), profile save errors, approved-only reads and steward search
      ([PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238)), archived and inactive sites ([PR #239](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/239)), auth gaps in the middleware, the OAuth
      callback and the admin layout ([PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240)), caller checks on the report write actions
      ([PR #242](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/242)) and a test mock ([PR #249](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/249)).
    - Tests labelled with their stories and the AT gaps filled ([PR #243](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/243)).
    - Docs: meeting minutes and contributions ([PR #244](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/244)), interfaces and design
      decisions ([PR #245](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/245)), the release process and the production migration runbook
      ([PR #246](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/246)), diagrams ([PR #247](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/247)), this status ([PR #248](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/248)) and the October 9
      client slides ([PR #250](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/250)).
    - Manual steps in production: PR #234 and PR #238 each add a migration that a person runs
      in production. PR #240 asks for the passwords of the three Cypress test accounts to be
      rotated. See [Production database migrations](contributing.md#production-database-migrations).
- **Test gaps in Done stories.** On `main` at `9009d0d`, one AT had no test (2.0.2 AT5) and 15
  were tested only in part. The fixes after the freeze add tests for 2.0.2 AT5, 2.0.5 AT1, AT2 and
  AT4, 2.0.6 AT2 and 7.0.6 AT2. On `main` at `ceb5188` every AT has a test, and 5 ATs are tested
  only in part (2.0.3 AT4, 2.0.4 AT3, 7.0.1 AT3, 7.0.5 AT1 and AT3), for example 7.0.5 AT1: no test
  renders a report after an image delete. The list is in the
  [coverage summary](traceability-matrix.md#coverage-summary).
- **Known limit of 2.0.6.** The map draws protected areas. [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167) links a site to its area
  with a new column that the migration does not fill. A site shows on the map only when an Admin
  links it. Sprint 3 task [#181](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/181) fills the link from the KML.
- **Still open.** The code freeze issue ([#96](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/96)) and the release issue ([#97](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/97)) are
  closed. The demo, review and retrospective ([#98](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/98), October 14) are ahead.

**Issue state does not match the evidence.** This list is a report only. The owner team corrects
its issues.

- [#66](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/66) (7.0.6) was closed on October 7 and [#90](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/90) on October 2, before the paging and the tests
  of [PR #237](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/237) merged. Neither issue names a PR. Owner: Gamma.
- [#60](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/60) (2.0.6) and its task [#85](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/85) were closed on October 9, before AT3 merged in
  [PR #241](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/241). [#64](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/64) (5.0.4) was closed on October 4, before [PR #158](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/158) and
  [PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238). The work is now merged, so the closed state is correct.
- Six task issues were closed as duplicates, but their work merged in other PRs. The close reason does not name the PR:
  [#79](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/79) ([PR #153](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/153), [PR #162](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/162), [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167)), [#81](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/81) ([PR #160](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/160)), [#82](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/82) ([PR #150](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/150)), [#86](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/86) ([PR #145](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/145)), [#92](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/92) ([PR #155](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/155)) and
  [#93](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/93) ([PR #165](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/165)). Owners: Gamma ([#79](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/79), [#81](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/81), [#86](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/86), [#92](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/92), [#93](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/93)) and Beta ([#82](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/82)).
- The map task issues [#83](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/83), [#84](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/84) and [#85](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/85) were closed with no closing PR. Their work merged in [PR #159](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/159), [PR #161](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/161), [PR #166](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/166),
  [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167) and [PR #241](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/241). Owner: Beta.
- [#95](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/95) (open a PR for each task) was closed on September 29, before the work started.
- [#19](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/19), [#20](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/20) and [#23](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/23) are closed as completed, but their last comment says that the work
  is not done (see [Other issues in the Sprint 2 milestone](#other-issues-in-the-sprint-2-milestone)).

#### Sprint 1 TA feedback and revisions

The rows below are the TA's advice in the September 23 lab (see
[Meeting Minutes](meeting-minutes.md), Meeting #3) and in the week 5 lab notes of September 30
(`docs/meetings/week5/Meeting_Notes.md`, Meeting #6). Each row shows what the team did with the
advice. **Done** means the change is on `main` or in the docs. **Partial** means that part of the
advice is not applied yet, and the row names the plan for the rest. **Planned** means that the
work has an owner and a date and has not happened yet. **Deferred** means that the work moves to a
later sprint, for the reason given. **Decided** means that the team chose not to follow the
advice, for the reason given. **Not verifiable** means that no source records whether the team
followed the advice. The TA (Alex) is CC'd on all
client emails, so he sees the client's answers directly.

| TA point | Date | Action taken | Evidence | Status |
|---|---|---|---|---|
| Remove "As a Developer" stories. | Sep 23 | The story set has no developer stories. DevOps and release work is in the task tables as Dev Task rows. The September 19 question to the TA, whether DevOps work can be a story, has no answer in the minutes. | [User Stories](user-stories.md); task tables below | Done |
| Merge small stories and think at a higher level. | Sep 23 | Stories are grouped into seven feature areas and tied to charter projects. Two 1-point stories stay separate (2.0.10 and 4.0.6): each is its own item in charter project 1. | [Story map](#story-map); [User Stories](user-stories.md) | Decided: 2.0.10 and 4.0.6 stay separate, because each is its own charter item. Both are done. |
| Write stories that touch Frank's pain points, well developed and exciting, not general. | Sep 23 | The team presented its stories to Frank on September 25. Frank asked for each story to be mapped to the charter projects on the SAPAA website. Each of the 40 stories now names its charter project. | [User Stories](user-stories.md); [Meeting Minutes](meeting-minutes.md) (September 25) | Done |
| Frank may want geobounds for sites on a map. | Sep 23 | An Admin picks the boundary of a new site from the Alberta government KML ([PR #153](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/153), [PR #162](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/162)), and the map draws the protected area boundaries ([PR #161](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/161)). Linking each existing site to its boundary is US 6.0.1 in Sprint 3. | 2.0.2 AT1 and AT6; [#181](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/181) | Done. US 6.0.1 is merged ([PR #294](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/294), [PR #303](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/303), [PR #313](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/313)) and [#181](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/181) is closed. The link runs when an Admin imports a KML. |
| Pitch the mobile app as a PWA, and check offline use (Android supports offline PWAs, iOS needs a check). | Sep 23 | Not pitched. On September 25 Frank said that he needs offline capability on the web app, and that offline is not in a charter project. The team planned offline map layers for the web app (US 4.0.2, Sprint 3) and no PWA story. | [Meeting Minutes](meeting-minutes.md) (September 25); US 4.0.2 | Decided: offline is built as web map layers, because Frank asked for offline on the web app |
| Until Friday (September 25), write nothing new. | Sep 23 | Meeting #3 records the advice, but no source records whether the team stopped other writing until September 25. Meeting #4 does not mention it, and the git history cannot show what was written outside the repository. | - | Not verifiable: nothing recorded whether other writing stopped |
| The Sprint 1 deadline is Tuesday evening and must be a GitHub release. | Sep 23 | The GitHub release "Sprint 1 Release" (tag `sprint-1`) was published on September 29 at 17:15 MDT. Each later sprint also ends with a GitHub release built from `main`. | [Sprint process](#sprint-process) | Done |
| Use the GitHub project board for the filtered issues. | Sep 23 | Sprint 2 stories and tasks are issues in the Sprint 2 milestone, on the SAPAA project board (for example [#54](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/54)). The Sprint 3 issues are on the board too (for example [#169](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/169)). | [Sprint 2](#sprint-2) | Done |
| Prepare a presentation of about 15 minutes with the most interesting stories, and present it to Frank on Friday. | Sep 23 | The team presented its stories and plan to Frank on September 25. (This row merges two rows that both recorded this presentation.) | [Meeting Minutes](meeting-minutes.md) (September 25) | Done |
| In standups, teammates should know what the others are doing. | Sep 23 | The teamwork model has an offline sync meeting and a rule to keep the team informed. The Sep 23 minutes record that the TA (Alex) will run an exercise where each member describes another member's work. They do not record that it took place. Plan: at the October 14 lab, Aaron (Sprint 2 Scrum Master) asks Alex to run the exercise, and the minute-taker records it in the minutes of that lab. | [Teamwork model](#teamwork-model); [Meeting Minutes](meeting-minutes.md) | Not verifiable: [Meeting Minutes](meeting-minutes.md) has no minutes of the October 14 lab, so no source records whether the exercise took place. Issue [#264](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/264) is closed, but the minutes are not in the file. |
| Ask Frank which behaviours the gamification should reward, and find metrics for them. Pitch a bounty board that gives more points for chosen sites. | Sep 23, Sep 30 | On October 9 the team showed Frank a gamification mock-up: top contributor, counties visited, variety of site types and subtypes, natural regions, a time dimension and the first reporter of a site. Frank said the direction is right. The bounty board is deferred. It was not raised with Frank on October 2 or October 9. On October 2 Frank asked for simple gamification built from data that already exists (Meeting #7). On October 9, about the mock-up metrics, he said: "use the data that you have". A bounty board needs new data, a points value for each chosen site, which is the to-visit priority of 2.0.12 in Sprint 4. Plan: Aaron (Sprint 3 Product Owner) asks Frank at the October 16 client meeting whether the 2.0.12 priority should give more activity points (1.0.5), and records the answer in the minutes. | `docs/meetings/week6/2026_10_09_meeting_frank.txt`; US 1.0.4 (Sprint 3), US 1.0.5 and US 2.0.12 (Sprint 4) | Partial. Bounty board deferred to Sprint 4 (2.0.12, 1.0.5); question to Frank on October 16, owner Aaron |
| Do not delete site data. Mark the site as deleted and hide it. | Sep 30 | A site can be archived (hidden, and it can be restored). An archived site can also be deleted for good. Frank asked for both levels on October 2 and approved them on October 9. | [PR #160](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/160); `docs/meetings/week5/2026_10_02 _meeting_Frank.txt`; `docs/meetings/week6/2026_10_09_meeting_frank.txt` | Done |
| Generate the UML from the code base. | Sep 30 | A diagram generator builds the diagrams from the migrations and the TypeScript, and updates them on every PR into `main`, `release` or `sprint-*`. A check that fails when a diagram is out of date exists: `npm run diagrams:check` (`node tools/diagrams/src/cli.mjs check`). The workflow `diagram-svg-check.yaml` runs the diagram tests and `check --svg-only` on every PR into `main`, `release` or `sprint-*`. It checks source and SVG hashes from the last successful render (Sprint 3 task [#196](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/196)). | [PR #157](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/157); [Contributing](contributing.md#diagrams) | Done. Merged in [PR #305](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/305); `diagram-svg-check` passes on PR #319. Task [#196](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/196) is closed. |
| Build the map in layers: a static layer of polygons from Alberta open data, a dynamic layer of GPX tracks, and a data layer. | Sep 30 | The team chose OpenStreetMap data because Google Maps does not allow caching tiles offline. This reason is the team's own research: the Sep 30 notes record it, but do not say who raised it. The base map uses MapLibre GL with a Protomaps basemap (OpenStreetMap data). The protected area boundaries are imported and drawn. The GPX track layer is planned for Sprint 3 (2.0.9 and 2.0.1). No story covers the data layer yet. It was a Sprint 4 candidate. Sprint 4 now has 39 points and 22 free (see [Re-estimate after Sprint 3](#re-estimate-after-sprint-3)). No source records which data Frank wants this layer to show. Plan: Aaron (Sprint 3 Product Owner) asks Frank which data the layer shows at the October 16 client meeting. Zanab (Sprint 4 Product Owner) brings it to Sprint 4 planning (October 28 lab), where adding it requires other work to move out. | [PR #159](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/159); [PR #137](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/137); [PR #152](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/152); [PR #161](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/161); [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167) | Partial. Data layer: no story yet. The October 16 and October 23 minutes do not record the question to Frank (Aaron). Zanab brings it to Sprint 4 planning (October 28 lab). |
| Ambiguity in a story should not change its points. A story is not complete until its details are clear. | Sep 30 | The plan lists unclear stories as open conflicts and marks MoSCoW as provisional (issue [#23](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/23)). No change was made in Sprint 2: the points of the Sprint 2 stories are the same as in the Sprint 1 release (tag `sprint-1`, September 29), which came before this advice. The Sprint 3 plan now has an "open questions before pointing" step, owned by Aaron (Sprint 3 Product Owner) from the October 14 planning. | [Open questions before pointing](#open-questions-before-pointing) | Partial: the Sprint 3 section has the step. No minutes of the October 14 planning record that Aaron ran it. |

#### Sprint 2 TA feedback and revisions

The TA gave three points after Sprint 2: too many PRs got only an "LGTM" review, too many branches
were made for small documentation changes, and too much GitHub Actions time was used. The statuses
use the words of the Sprint 1 table above. The counts come from `gh pr list`, `gh pr view` and
`gh run list` on October 26, 2026.

| TA point | Action taken | Evidence | Status |
|---|---|---|---|
| Too many PRs only got "LGTM" reviews. | Some Sprint 3 reviews name what they checked: #321 against #183, #309 (a security change request, then a fix) and #305. Short reviews remain: of the 28 PRs merged into `sprint-3`, 14 have only empty or one-line approvals (under 45 characters) and 3 have no human review (#287, #293, #299). Copilot "unable to review" comments are not counted as reviews. Proposed rule for Sprint 4: a review of a story PR lists the ATs it checked, and the Scrum Master checks this. | [PR #309](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/309), [PR #321](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/321), [PR #305](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/305) | Partial |
| Too many branches for small docs changes. | The branch model is `main`, `sprint-3`, then one branch per story. No Sprint 3 branch name has a team name. 30 PRs targeted `sprint-3` (28 merged, 2 closed) for 14 stories, about 2 per story. Before Sprint 3, 125 PRs targeted `main` (96 merged, 29 closed without merge), including 15 closed PRs from `alpha` branches (#219 to #233). Docs-only PRs merged into `sprint-3` are #302, #314 and #317. #304 was closed as a duplicate of #314. From now on, small docs changes are commits on `sprint-3`. | [Contributing](contributing.md#branch-model) | Partial |
| Too much GitHub Actions time. | Workflows moved to the self-hosted runner in [PR #316](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/316), and the E2E job does not run on PRs into `sprint-*`. The last 100 runs (about 2 hours on October 26) show 46 cancelled, 36 successful, 16 failed and 2 skipped; 76 were started by PRs. Re-runs after pushes still cancel many runs. Push a set of commits together instead of each commit. | [Contributing](contributing.md#ci) | Partial |

#### User stories

|User Story|Story points|Status|
|:---:|:---:|:---:|
|US 1.0.1 - Add User Profiles|5|Done ([#54](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/54); [PR #131](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/131), [PR #138](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/138), [PR #141](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/141), [PR #142](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/142))|
|US 1.0.2 - Allow Editing Own Profile|3|Done ([#55](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/55); [PR #138](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/138), [PR #151](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/151))|
|US 2.0.2 - Allow Admins to Add New Sites|3|Done ([#56](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/56); [PR #153](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/153), [PR #162](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/162), [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167))|
|US 2.0.3 - Deactivate and Reactivate a Site|3|Done ([#57](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/57); [PR #150](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/150))|
|US 2.0.4 - Delete a Site|8|Done ([#58](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/58); [PR #160](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/160))|
|US 2.0.5 - Update a Site|5|Done ([#59](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/59); [PR #163](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/163))|
|US 2.0.6 - Search and Filter Sites by County on the Map|5|Done ([#60](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/60); [PR #159](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/159), [PR #161](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/161), [PR #166](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/166), [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167); data in [PR #132](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/132), [PR #137](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/137), [PR #152](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/152); AT3 in [PR #241](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/241))|
|US 2.0.10 - Add links to Site Page|1|Done ([#61](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/61); [PR #145](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/145))|
|US 3.0.2 - Steward Designation|5|Done ([#62](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/62); [PR #133](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/133), [PR #139](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/139), [PR #140](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/140))|
|US 4.0.6 - Demote Photo Identifier to optional field|1|Done ([#63](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/63); [PR #147](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/147))|
|US 5.0.4 - Sign Out Properly|2|Done ([#64](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/64); [PR #120](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/120), [PR #158](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/158), [PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238))|
|US 7.0.1 - Let Stewards Export Their Own Reports|2|Done ([#68](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/68); [PR #155](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/155))|
|US 7.0.5 - Delete an Image and Clean Up After It|5|Done ([#65](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/65); [PR #148](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/148))|
|US 7.0.6 - Export More Than 50 Site Inspection Reports|5|Done ([#66](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/66); cap removed in `dde6ccb` before Fall 2026; paging and tests in [PR #237](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/237))|
|US 7.0.7 - Hide Fields on a SIR Before Export|5|Done ([#67](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/67); [PR #146](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/146))|
|US 7.0.8 - Delete a Site Inspection Report|5|Done ([#69](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/69); [PR #165](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/165))|

**Committed:** 63 points. **Done:** 63 points (October 11).

#### Tasks

|Task|Related US|Assignee|Due|Status|
|:---:|:---:|:---:|:---:|:---:|
|Set up development, release, and feature branches (issue title: "Set up prod branch")|Dev Task|Gamma (Zanab, Chris, Jayden)|Oct 4th|Done ([#70](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/70); [PR #125](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/125))|
|Improve authentication checks for admin routes|Dev Task|Beta (Abhinav, Alissa)|Oct 4th|Done ([#71](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/71); [PR #144](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/144))|
|Investigate and fix Invalid Identifier Supabase error|Dev Task|Alpha (Saumya, Aaron)|Oct 4th|Done ([#72](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/72); [PR #128](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/128))|
|Update db names to not include "W26" as prefix|Dev Task|Alpha (Saumya, Aaron)|Oct 4th|Done ([#73](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/73); [PR #129](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/129))|
|Create user model that supports profiles, steward assignments, and gamified stats|US 1.0.1|Alpha (Saumya, Aaron)|Oct 4th|Done ([#74](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/74); [PR #116](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/116), [PR #130](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/130))|
|Migrate user model|US 1.0.1|Alpha (Saumya, Aaron)|Oct 5th|Done ([#75](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/75); [PR #131](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/131))|
|Profile page|US 1.0.1|Alpha (Saumya, Aaron)|Oct 6th|Done ([#76](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/76); [PR #138](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/138), [PR #141](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/141), [PR #142](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/142))|
|Add Steward to site page and link to their profile|US 3.0.2|Alpha (Saumya, Aaron)|Oct 7th|Done ([#77](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/77); [PR #133](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/133), [PR #139](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/139), [PR #140](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/140))|
|Edit profile/user info page and functionality|US 1.0.2|Alpha (Saumya, Aaron)|Oct 7th|Done ([#78](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/78); [PR #138](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/138), [PR #151](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/151))|
|Add new site page and functionality|US 2.0.2|Gamma (Zanab, Chris, Jayden)|Oct 5th|Done ([#79](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/79); [PR #153](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/153), [PR #162](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/162), [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167))|
|Edit existing site page fields|US 2.0.5|Gamma (Zanab, Chris, Jayden)|Oct 6th|Done ([#80](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/80); [PR #163](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/163))|
|Delete site button and confirmation|US 2.0.4|Gamma (Zanab, Chris, Jayden)|Oct 6th|Done ([#81](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/81); [PR #160](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/160))|
|Deactivate/Activate button and confirmation|US 2.0.3|Beta (Abhinav, Alissa)|Oct 6th|Done ([#82](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/82); [PR #150](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/150))|
|Set up map|US 2.0.6|Beta (Abhinav, Alissa)|Oct 7th|Done ([#83](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/83); [PR #159](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/159))|
|Add sites to the map|US 2.0.6|Beta (Abhinav, Alissa)|Oct 6th|Done ([#84](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/84); [PR #161](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/161), [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167); draws protected area boundaries, and a site shows only when linked to an area)|
|Add Search and Filtering on Map view|US 2.0.6|Beta (Abhinav, Alissa)|Oct 7th|Done ([#85](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/85); [PR #166](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/166), [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167), [PR #241](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/241))|
|Add links to site page|US 2.0.10|Gamma (Zanab, Chris, Jayden)|Oct 7th|Done ([#86](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/86); [PR #145](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/145))|
|Fix site inspection page resetting current page when app is exited temporarily|US 4.0.6|Beta (Abhinav, Alissa)|Oct 6th|Done ([#87](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/87); [PR #164](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/164))|
|Change Photo Identifier field on SIR to not required|US 4.0.6|Beta (Abhinav, Alissa)|Oct 5th|Done ([#88](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/88); [PR #147](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/147))|
|Add a delete option on images|US 7.0.5|Beta (Abhinav, Alissa)|Oct 7th|Done ([#89](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/89); [PR #148](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/148))|
|Increase export limit to over 50|US 7.0.6|Gamma (Zanab, Chris, Jayden)|Oct 9th|Done ([#90](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/90); `dde6ccb`, [PR #237](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/237))|
|Screen to select hidden fields on SIR before export|US 7.0.7|Beta (Abhinav, Alissa)|Oct 9th|Done ([#91](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/91); [PR #146](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/146))|
|Grant Steward permission to export PDFs|US 7.0.1|Gamma (Zanab, Chris, Jayden)|Oct 7th|Done ([#92](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/92); [PR #155](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/155))|
|Delete site inspection report button and confirmation|US 7.0.8|Gamma (Zanab, Chris, Jayden)|Oct 7th|Done ([#93](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/93); [PR #165](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/165))|
|Fix logging out functionality outside the home page|US 5.0.4|Alpha (Saumya, Aaron)|Oct 5th|Done ([#94](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/94); [PR #120](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/120), [PR #158](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/158), [PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238))|
|Open a PR for each task and request 2 reviews|All US|Everyone|Oct 10th|Done ([#95](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/95), closed on September 29, before the work started. Each story and task has a merged PR)|
|Code freeze: all Sprint 2 PRs reviewed and merged|All US|Everyone|Oct 11th|Done on `main` at `9009d0d`; the issue is closed ([#96](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/96))|
|Write the release notes and make the Sprint 2 release on GitHub|Release|Gamma (Zanab, Chris, Jayden)|Oct 12th|Done ([#97](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/97) is closed; [#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284), [#285](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/285) and the [`sprint-2` release](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/releases/tag/sprint-2), published on October 13)|
|Sprint 2 demo, review and retrospective|All US|Everyone|Oct 14th|Closed on October 16 ([#98](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/98))|

#### Other issues in the Sprint 2 milestone

The Sprint 2 milestone has 16 more issues. They are not in the task table because they are not
Sprint 2 stories or tasks: one is a removed story, four are Sprint 1 documentation checks that
were moved to Sprint 2, one ([#252](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/252))
tracks the fixes from the Sprint 2 rubric review, and 10 (#263, #265 to #270 and #272 to #274) are
the Sprint 2 rubric follow-ups. All 16 are closed. Issue [#264](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/264) (minute the October 14
lab) is in the Sprint 3 milestone, because it is future work.

| Issue | Title | State | Why it is not a Sprint 2 task |
|---|---|---|---|
| [#5](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/5) | US 3.0.8 - Separate app access from admin access | Closed as not planned (September 29) | The security stories were removed on September 25. The work continued in task [#71](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/71) and in [PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240) (the approval gate in the middleware). |
| [#18](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/18) | Belbin roles contradict themselves in three places | Closed (September 29, PR #99) | Sprint 1 documentation. [Teamwork](teamwork.md#belbin-roles) now builds the role lists from the table. |
| [#19](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/19) | Add the September 19 transcript to the repo | Closed (October 9), no closing note | Sprint 1 documentation. The transcript is not in the repository: `docs/meetings/week3/week3.txt` is the September 18 handover call. |
| [#20](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/20) | Sanity check the four findings the whole plan rests on | Closed (September 29) | Sprint 1 discovery. The last comment says that no result is recorded for the four claims. |
| [#23](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/23) | Get Frank to confirm priorities before we commit to the MoSCoW | Closed (September 29) | Client question. The last comment says that the MoSCoW order is not confirmed, so the MoSCoW stays provisional. |
| [#252](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/252) | Close the Sprint 2 rubric review gaps | Closed | Tracks the fix PRs into `sprint-2` from the Sprint 2 rubric review. They change no story status. |
| [#263](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/263) | Merge the Sprint 2 PRs through sprint-2 and close out the sprint | Closed | Sprint 2 rubric follow-up. |
| [#265](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/265) | Give every open TA feedback row a plan or a reason | Closed. Done by [PR #277](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/277). | Sprint 2 rubric follow-up. |
| [#266](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/266) | Re-estimate velocity per sprint and fix the planning mismatches | Closed. Done by [PR #277](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/277). | Sprint 2 rubric follow-up. |
| [#267](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/267) | Remove leftover files, placeholder config and debug logs | Closed. Done by [PR #278](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/278). | Sprint 2 rubric follow-up. |
| [#268](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/268) | Move the PDF-only queries out of the use server file and page all-reports | Closed. Done by [PR #279](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/279). | Sprint 2 rubric follow-up. |
| [#269](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/269) | Run the Cypress specs locally and add E2E specs for 2.0.2 and 7.0.8 | Closed. Done by [PR #282](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/282). | Sprint 2 rubric follow-up. |
| [#270](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/270) | Fix the wrong traceability matrix rows and add missing failure tests | Closed. Done by [PR #281](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/281). | Sprint 2 rubric follow-up. |
| [#272](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/272) | Test the database access rules against the local Supabase | Closed. Done by [PR #282](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/282). | Sprint 2 rubric follow-up. |
| [#273](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/273) | Stop the form editor reporting saved when option writes fail | Closed. Done by [PR #280](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/280). | Sprint 2 rubric follow-up. |
| [#274](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/274) | Add E2E specs for 2.0.3 and 2.0.6 and a 2.0.3 AT3 failure test | Closed. Done by [PR #282](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/282). | Sprint 2 rubric follow-up. |

#### Sprint 2 task details

Each task is done when its PR is merged on `main` and the merged work covers the listed acceptance
tests (AT) of its story. The acceptance tests are in [User Stories](user-stories.md). The test of
each AT is in the [Traceability Matrix](traceability-matrix.md).

**Setup and foundations (due October 4 to 5)**

- **Set up development, release, and feature branches**. Assignee: Gamma (Zanab, Chris, Jayden).
  Make the branch model for the team: a development branch, a release branch, and feature branches
  from development. Add the branch rules on GitHub and write the model in
  [Contributing](contributing.md). Done when a feature PR can merge into development and development
  can merge into the release branch. Result: [PR #125](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/125) kept `main` as the development branch and
  added `release`. From Sprint 3, a `sprint-N` branch sits between the feature branches and `main`
  (see [Sprint process](#sprint-process)).
- **Improve authentication checks for admin routes**. Assignee: Beta (Abhinav, Alissa). Make sure
  that each admin page and admin server action checks on the server that the caller is an Admin.
  Done when a Steward who calls an admin route directly gets a refusal. This supports 2.0.2 AT4,
  2.0.5 AT2, 3.0.2 AT4, 7.0.5 AT2, 7.0.6 AT3, 7.0.7 AT4 and 7.0.8 AT4.
- **Investigate and fix Invalid Identifier Supabase error**. Assignee: Alpha (Saumya, Aaron). Find
  the cause of the error, fix it, and write the cause in the PR. Done when the error does not occur
  again.
- **Update db names to not include "W26" as prefix**. Assignee: Alpha (Saumya, Aaron). Rename the
  database objects with a migration, and change each query that uses the old names. Done when the
  app works with the new names and no code uses the "W26" names.
- **Create user model that supports profiles, steward assignments, and gamified stats**. Assignee:
  Alpha (Saumya, Aaron). Design the user data: name, email, skills, focus areas, contact info,
  inspection count, the sites that the user stewards, and fields for later activity points. Done
  when the model is reviewed by the team, because 1.0.1, 1.0.2 and 3.0.2 use it.
- **Migrate user model**. Assignee: Alpha (Saumya, Aaron). Write the migration for the new user
  model and move the data of the current users. Done when all current users have a profile record
  and no data is lost.

**Profiles (US 1.0.1, 1.0.2, 3.0.2)**

- **Profile page** (US 1.0.1). Assignee: Alpha (Saumya, Aaron). Show name, skills, focus area,
  contact info and inspection count. Open it from the main menu and from an inspection on a site
  page, with a way back. Done when 1.0.1 AT1 to AT5 pass.
- **Edit profile/user info page and functionality** (US 1.0.2). Assignee: Alpha (Saumya, Aaron). A
  user edits only their own profile. Name and email are required. Skills and focus areas can be
  added. Done when 1.0.2 AT1 to AT6 pass, including the server refusal for another user's profile.
- **Add Steward to site page and link to their profile** (US 3.0.2). Assignee: Alpha (Saumya,
  Aaron). An Admin searches for a steward and assigns or replaces the steward of a site. The site
  page and the steward's profile both show the assignment. Done when 3.0.2 AT1 to AT4 pass.

**Sites (US 2.0.2, 2.0.3, 2.0.4, 2.0.5, 2.0.10)**

- **Add new site page and functionality** (US 2.0.2). Assignee: Gamma (Zanab, Chris, Jayden). An
  Admin makes a site, selects its boundary and gets a warning for a possible duplicate name.
  Required fields are checked. Done when 2.0.2 AT1 to AT6 pass.
- **Edit existing site page fields** (US 2.0.5). Assignee: Gamma (Zanab, Chris, Jayden). An Admin
  enters edit mode, sees which fields are shown or hidden, and saves. Other users cannot enter edit
  mode. Done when 2.0.5 AT1 to AT4 pass.
- **Delete site button and confirmation** (US 2.0.4). Assignee: Gamma (Zanab, Chris, Jayden). The
  Admin confirms the delete and sees how many inspections and images the delete affects. The
  site is archived first, and an Admin can restore it or delete it for good from the archive. Deleting
  for good removes the site and its steward link. Its reports, answers and photos stay in the
  database, detached from the site (`site_id` set to null) ([PR #160](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/160)). Done when 2.0.4 AT1 to AT4
  pass.
- **Deactivate/Activate button and confirmation** (US 2.0.3). Assignee: Beta (Abhinav, Alissa). An
  inactive site is not in site pickers or search, and its inspections can still be viewed. New sites
  are active. Done when 2.0.3 AT1 to AT5 pass.
- **Add links to site page** (US 2.0.10). Assignee: Gamma (Zanab, Chris, Jayden). Show short links
  to the SAPAA website and iNaturalist that open in a new window. Done when 2.0.10 AT1 to AT3 pass.

**Map (US 2.0.6)**

- **Set up map**. Assignee: Beta (Abhinav, Alissa). Add the map view to the web app. Done when the
  map loads for a signed-in user.
- **Add sites to the map**. Assignee: Beta (Abhinav, Alissa). Show all active sites on the map. Done
  when each active site with a location is shown.
- **Add Search and Filtering on Map view**. Assignee: Beta (Abhinav, Alissa). Filter sites by
  county, clear the filter, and search by name to centre the map on a site. Done when 2.0.6 AT1 to
  AT3 pass.

**Site inspection reports (US 4.0.6, 7.0.1, 7.0.5, 7.0.6, 7.0.7, 7.0.8)**

- **Change Photo Identifier field on SIR to not required** (US 4.0.6). Assignee: Beta (Abhinav,
  Alissa). Remove the required rule and the "required" note. Done when 4.0.6 AT1 and AT2 pass.
- **Fix site inspection page resetting current page when app is exited temporarily** (US 4.0.6).
  Assignee: Beta (Abhinav, Alissa). Keep the current page of the form when the user leaves the app
  and comes back. Done when the user returns to the same page with their answers.
- **Add a delete option on images** (US 7.0.5). Assignee: Beta (Abhinav, Alissa). An Admin deletes
  an image, and the file is removed from S3. Other users see no delete control and the server
  refuses them. Done when 7.0.5 AT1 to AT5 pass.
- **Increase export limit to over 50** (US 7.0.6). Assignee: Gamma (Zanab, Chris, Jayden). Find the
  cause of the limit of 50 and remove it. Only Admins can export in bulk. Done when 7.0.6 AT1 to AT4
  pass.
- **Screen to select hidden fields on SIR before export** (US 7.0.7). Assignee: Beta (Abhinav,
  Alissa). An Admin selects fields to leave out of the export. The stored answers do not change.
  Done when 7.0.7 AT1 to AT5 pass.
- **Grant Steward permission to export PDFs** (US 7.0.1). Assignee: Gamma (Zanab, Chris, Jayden). A
  Steward exports a PDF of their own SIR only. Done when 7.0.1 AT1 to AT3 pass.
- **Delete site inspection report button and confirmation** (US 7.0.8). Assignee: Gamma (Zanab,
  Chris, Jayden). An Admin confirms, then the SIR and its images are removed from the site and
  report lists. Stewards are refused. Done when 7.0.8 AT1 to AT5 pass.

**Accounts (US 5.0.4)**

- **Fix logging out functionality outside the home page** (US 5.0.4). Assignee: Alpha (Saumya,
  Aaron). Put sign-out on every page. After sign-out, the Back button and a new visit show the
  sign-in page. Done when 5.0.4 AT1 to AT3 pass.

**Review and release**

- **Open a PR for each task and request 2 reviews** (everyone, October 10).
- **Code freeze** (everyone, October 11). All Sprint 2 PRs are reviewed and merged. Work that is not
  merged is not assumed to carry over. The Product Owner places it at the October 14 planning.
- **Write the release notes and make the Sprint 2 release on GitHub** (October 12). Assignee:
  Gamma (Zanab, Chris, Jayden). The release lists the finished stories and tasks. The deadline is
  October 13 at 20:00.
- **Sprint 2 demo, review and retrospective** (everyone, October 14 lab). The Sprint 2 peer-review
  form is due October 14 at 23:59.

### Sprint 3
**Due:** *October 27, 2026, 20:00 (GitHub release). Code freeze October 25.*

#### User stories

|User Story|Story points|Issue or PR|
|:---:|:---:|:---:|
|US 1.0.3 - Show history of Site Inspections on a Steward's Profile|2|[#169](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/169)|
|US 1.0.4 - Aggregate User Activity and Contributions on a user's profile|2|[#170](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/170)|
|US 1.0.6 - Select and Edit Skills and Focus Areas|2|[PR #308](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/308)|
|US 2.0.1 - View Sites and Past Visits on an Interactive Map|8|[#171](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/171)|
|US 2.0.8 - View a Site's Details From the Map|3|[#172](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/172)|
|US 2.0.9 - Upload a GPX Track of a Site Visit|5|[#173](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/173)|
|US 2.0.12 - Score a Site for To-Visit Priority|8|[PR #307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307)|
|US 2.0.13 - Flag Site Points That Are a Year Old|3|[PR #307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307)|
|US 2.0.14 - Color Map Sites by Type|2|[PR #313](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/313)|
|US 3.0.3 - Export all digital files from SIR-SAPAA|8|[PR #309](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/309)|
|US 4.0.2 - Offline and Online Map Layers|13|[#175](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/175)|
|US 4.0.4 - Edit My Previous Inspections|5|[#176](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/176)|
|US 5.0.2 - Reset a Forgotten Password|2|[#179](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/179)|
|US 6.0.1 - Store Each Site's Geometry From the Shared Source|5|[#180](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/180)|

**Committed:** 68 points. **Re-estimate:** 42 points (see [Velocity re-estimate](#velocity-re-estimate)).

The sprint starts on October 14, after the Sprint 2 demo, review and retrospective. The planned code freeze was **October 25**, two days before the deadline. The freeze was missed;
[release checks](sprint-3-release.md) record the remaining checks and approvals. Red
makes the release on October 26. October 27 is spare time before the 20:00 deadline. Tasks are
assigned to teams, not to people. Each team divides its tasks between its members. No Sprint 2
work carried over to this sprint.

The issues are in the Sprint 3 milestone: the original stories were #169 to #180 and the original tasks were
[#181](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/181) to [#218](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/218).
US 2.0.11 (#174), US 4.0.5 (#177) and US 4.0.7 (#178) are excluded from the current plan. Their task issues are #186, #197, #200, #202, #205, #211 and #212. The lists below show the remaining work. GitHub issue states are not changed by this document update.

The milestone also has ten issues that are not story tasks:

| Issue | Title | State |
|---|---|---|
| [#251](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/251) | Report read actions in queries.ts don't check the caller | Closed. Fixed by [PR #259](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/259), on `main` since #284. See [Issues Backlog](issues.md). |
| [#264](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/264) | Minute the Oct 14 lab, Sprint 2 retro and Sprint 3 planning | Closed on October 26. The minutes of the October 14 lab are not in [Meeting Minutes](meeting-minutes.md). |
| [#271](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/271) | Use one shared admin check and one S3 client | Closed by PR #311. The export follow-up PR #318 also reuses the shared S3 client. |
| [#275](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/275) | Make S3 enforce the photo upload size and type limits | Closed by PR #291. |
| [#323](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/323) | Run the Cypress acceptance tests against the deployed site and fix the E2E port conflict | Closed on October 27. Work in [PR #336](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/336) and [PR #340](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/340). |
| [#324](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/324) | Export of all files: skip missing files and check the size before download | Closed on October 27. Work in [PR #340](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/340). |
| [#325](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/325) | Add the missing Sprint 3 acceptance tests and fix the traceability matrix counts | Closed on October 26. Work in [PR #336](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/336). |
| [#326](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/326) | Fix the accessibility gaps in the Sprint 3 UI | Closed on October 26. Work in [PR #336](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/336). |
| [#327](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/327) | Create the Sprint 4 story issues | Closed as not planned on October 26. Sprint 4 stays open until Frank sends his other versions of the requirements. |
| [#328](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/328) | Harden the password reset and the auth redirect | Closed on October 26. Work in [PR #336](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/336). |

**Teams:** Red (Saumya, Chris), Blue (Aaron, Zanab, Abhinav), Green (Alissa, Jayden). See
[Sprint 3 teams](#sprint-3-teams).

**Scrum roles:** Scrum Master Jayden, Product Owner Aaron. See [Scrum roles](#scrum-roles).

#### Sprint 3 release (October 26, 2026)

- **Merges.** [PR #319](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/319) merged
  `sprint-3` into `main` on October 26 (squash commit `0915e6a`).
  [PR #336](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/336) merged the release
  fixes from `sprint-3` into `main`.
  [PR #337](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/337) merged `main` into
  `release` (merge commit `7e1ce196`).
  [PR #338](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/338) recorded the release.
- **Release.** Saumya (Red) published the GitHub release
  [`sprint-3`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/releases/tag/sprint-3) on
  October 26 at 19:13 MDT. The tag is on `release` at `7e1ce196`. The code freeze issue
  ([#216](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/216)) and the release issue
  ([#217](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/217)) are closed.
- **Checks.** The checks are in [Sprint 3 release checks](sprint-3-release.md). The full local
  unit suite passed on `main` at `45f1cf99` on October 27: 1900 tests passed, 36 skipped and
  0 failed. Two release gates are still open: the required checks on the final sprint commit, and
  a second human approval of #336.
- **After the release.** On October 27,
  [PR #340](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/340) made the export skip
  missing files and fixed the E2E port conflict (#323, #324), and
  [PR #341](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/341) recorded the
  October 27 local test run. The demo, review and retrospective issue
  ([#218](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/218)) is still open.

#### Sprint 3 status (final)

A story is **Done** when it is merged on `main` and the
[traceability matrix](traceability-matrix.md) shows every AT covered.

| Status | Stories | Points |
|---|---|---|
| Done | 1.0.3, 1.0.4, 1.0.6, 2.0.8, 2.0.9, 2.0.12, 2.0.13, 2.0.14, 3.0.3, 4.0.2, 5.0.2, 6.0.1 | 55 |
| Merged, one AT partly covered | 2.0.1 (AT1, [#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329)), 4.0.4 (AT4, [#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332)) | 13 |
| **Total** | **14 stories** | **68** |

US 3.0.4 (3 points) was removed on October 26 and is not counted. All task issues from #181 to
#217 are closed. #186, #193, #197 and #202 were closed as not planned. The two partly covered ATs
moved to the Sprint 4 milestone as #329 and #332.

On November 8, 2026, #332 added the tests for 4.0.4 AT4. The table above records the Sprint 3
result at release time. The open Sprint 3 coverage gap is 2.0.1 AT1 (#329).

**Issue state does not match the scope.** This list is a report only. The iNaturalist stories
[#177](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/177) (4.0.5) and
[#178](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/178) (4.0.7), and their tasks
#200, #205, #211 and #212, are closed as completed. Frank removed both stories from scope, and no
merged PR implements them. The safety story #174 (2.0.11) is correctly closed as not planned.

#### Open questions before pointing

This step follows the TA's advice of September 30: the ambiguity of a story must not change its
points, and a story is not complete until its details are clear. Owner: Aaron (Sprint 3 Product
Owner).

1. At Sprint 3 planning (October 14), each team adds an "Open questions" list to the issue of each
   of its Sprint 3 stories ([#169](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/169) to [#180](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/180)). An empty list says "None".
2. Aaron takes the questions for Frank to the October 16 client meeting and writes each answer in
   the issue.
3. The points of a story do not change because of its open questions. If an answer changes the
   scope of a story, the team re-points it at the next planning and records why.
4. From Sprint 4, a story is pointed only after its "Open questions" list is answered or says
   "None".

#### Tasks

|Task|Related US|Assignee|Due|Issue|
|:---:|:---:|:---:|:---:|:---:|
|Link each site to its boundary from the Alberta government KML and store a centre point (migration)|US 6.0.1|Blue (Aaron, Zanab, Abhinav)|Oct 16th|[#181](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/181)|
|Write the Sprint 3 test plan|Dev Task|Blue (Aaron, Zanab, Abhinav)|Oct 16th|[#182](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/182)|
|Review the schema of the site geometry columns, the GPX track table|Dev Task|Green (Alissa, Jayden)|Oct 16th|[#183](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/183)|
|Show all active sites with their boundaries on a map page for signed-in users|US 2.0.1|Red (Saumya, Chris)|Oct 17th|[#184](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/184)|
|Create the GPX track table and file storage with access rules (migration)|US 2.0.9|Red (Saumya, Chris)|Oct 17th|[#185](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/185)|
|Link each inspection in the profile history to its SIR|US 1.0.3|Green (Alissa, Jayden)|Oct 17th|[#187](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/187)|
|Add "Forgot password" to the sign-in page and send a verification email|US 5.0.2|Green (Alissa, Jayden)|Oct 17th|[#188](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/188)|
|Choose the tile source and the offline tile cache|US 4.0.2|Red (Saumya, Chris)|Oct 18th|[#189](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/189)|
|Match sites in the KML import and list unmatched sites for an Admin|US 6.0.1|Blue (Aaron, Zanab, Abhinav)|Oct 18th|[#190](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/190)|
|Add a "View on map" link to the site page and highlight only the selected site|US 2.0.1|Red (Saumya, Chris)|Oct 19th|[#191](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/191)|
|GPX upload server action: check the extension, the GPX format, the track points and the size|US 2.0.9|Red (Saumya, Chris)|Oct 19th|[#192](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/192)|
|Cache geocoding results and stay under the OpenCage daily limit, with tests for 6.0.1|US 6.0.1|Blue (Aaron, Zanab, Abhinav)|Oct 19th|[#193](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/193)|
|Open a past SIR in edit mode, and check on the server that only its author can edit it|US 4.0.4|Blue (Aaron, Zanab, Abhinav)|Oct 19th|[#194](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/194)|
|Show activity aggregates on the profile and update them on a new SIR, with tests for 1.0.4|US 1.0.4|Green (Alissa, Jayden)|Oct 19th|[#195](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/195)|
|Add a CI check that fails when a diagram SVG does not match its Mermaid source|Dev Task|Red (Saumya, Chris)|Oct 20th|[#196](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/196)|
|Hide the fields that a steward chose to hide in their past SIRs, with tests for 1.0.3|US 1.0.3|Green (Alissa, Jayden)|Oct 20th|[#198](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/198)|
|Verify a code, then set the new password, with tests for 5.0.2|US 5.0.2|Green (Alissa, Jayden)|Oct 20th|[#199](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/199)|
|GPX upload control on the site page, with tests for 2.0.9|US 2.0.9|Red (Saumya, Chris)|Oct 21st|[#201](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/201)|
|Open a site detail view when a site is selected on the map|US 2.0.8|Blue (Aaron, Zanab, Abhinav)|Oct 21st|[#203](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/203)|
|Block an edit that clears a required answer and list the missing questions|US 4.0.4|Blue (Aaron, Zanab, Abhinav)|Oct 21st|[#204](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/204)|
|Draw the uploaded GPX tracks on the map, with tests for 2.0.1|US 2.0.1|Red (Saumya, Chris)|Oct 22nd|[#206](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/206)|
|Download a map area for offline use and show its download status|US 4.0.2|Red (Saumya, Chris)|Oct 22nd|[#207](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/207)|
|"View SIRs" link from the site detail view, with tests for 2.0.8|US 2.0.8|Blue (Aaron, Zanab, Abhinav)|Oct 22nd|[#208](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/208)|
|Show the downloaded tiles offline and mark the missing tiles outside the downloaded area|US 4.0.2|Red (Saumya, Chris)|Oct 23rd|[#209](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/209)|
|Show saved edits everywhere the report is rendered, with tests for 4.0.4|US 4.0.4|Blue (Aaron, Zanab, Abhinav)|Oct 23rd|[#210](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/210)|
|Use live tiles when online, with tests for offline and online mode|US 4.0.2|Red (Saumya, Chris)|Oct 24th|[#213](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/213)|
|Update the traceability matrix for the Sprint 3 stories|Dev Task|Blue (Aaron, Zanab, Abhinav)|Oct 24th|[#214](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/214)|
|Add the three priority scores and their saved date to a site, and calculate the to-visit priority on the server (migration)|US 2.0.12|Red (Saumya, Chris)|Oct 25th|[PR #307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307)|
|Admin score form and the to-visit priority on the site page. The server refuses a Steward's change. Tests for 2.0.12|US 2.0.12|Red (Saumya, Chris)|Oct 25th|[PR #307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307)|
|Show a reminder to an Admin when the points were saved more than a year ago, with tests for 2.0.13|US 2.0.13|Red (Saumya, Chris)|Oct 25th|[PR #307](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/307)|
|Export job that puts all stored images and files in one ZIP file|US 3.0.3|Red (Saumya, Chris)|Oct 25th|[PR #309](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/309)|
|Admin control to start the export and download the ZIP file, with tests for 3.0.3|US 3.0.3|Red (Saumya, Chris)|Oct 25th|[PR #309](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/309)|
|Skill and focus area dropdowns with an "Other" option and suggestions on the profile edit form, with tests for 1.0.6|US 1.0.6|Red (Saumya, Chris)|Oct 25th|[PR #308](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/308)|
|Open a PR for each task and request 2 reviews|All US|Everyone|Oct 24th|[#215](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/215)|
|Code freeze: all Sprint 3 PRs reviewed and merged|All US|Everyone|Oct 25th|[#216](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/216)|
|Write the release notes and make the Sprint 3 release on GitHub|Release|Red (Saumya, Chris)|Oct 26th|[#217](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/217)|
|Sprint 3 demo, review and retrospective|All US|Everyone|Oct 28th|[#218](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/218)|

#### Sprint 3 task details

Each task is done when its PR is merged and the listed acceptance tests (AT) of its story pass.
The acceptance tests are in [User Stories](user-stories.md).

**Dependencies.** The work that other tasks build on is due first:

- 6.0.1 (site boundary and centre point, October 16) comes before the map page (2.0.1), the
  boundaries on the map.
- The map page of 2.0.1 (October 17) comes before the site detail view (2.0.8), the GPX tracks on
  the map (2.0.1 AT2) and the offline layers (4.0.2). It builds on the base map of [PR #159](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/159).
- The GPX track table (2.0.9, October 17) comes before the GPX upload and the tracks on the map.
- Green reviews the schema of the new columns and tables (October 16) before their migrations
  merge. The review also records which SIR fields a steward can hide (1.0.3 AT3).

**Red (Saumya, Chris): map, GPX tracks, offline layers, the five stories moved from Sprint 4 and the release**

- **Show all active sites with their boundaries on a map page for signed-in users** (US 2.0.1).
  Use MapLibre GL and the Protomaps basemap from [PR #159](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/159). Build on the map in
  `webapp/components/map/SiteMap.tsx`, which already draws the protected area boundaries
  ([PR #161](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/161), [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167)), and use the geometry from 6.0.1. Done when 2.0.1 AT1 passes.
- **Add a "View on map" link to the site page and highlight only the selected site** (US 2.0.1).
  Done when 2.0.1 AT3 and AT4 pass.
- **Draw the uploaded GPX tracks on the map** (US 2.0.1). Draw a track as a line in a different
  style from the site boundary. Done when 2.0.1 AT1 to AT4 pass.
- **Create the GPX track table and file storage with access rules** (US 2.0.9). Link each track to
  a site and to the user who uploaded it. Done when the migration runs on a clean local database
  and Green has reviewed the schema.
- **GPX upload server action** (US 2.0.9). Refuse a file without the .gpx extension, a file that is
  not valid GPX or has no track points, and a file above the stated maximum size. Save nothing when
  a file is refused. Accept several files in one upload and check each file on its own. Frank asked
  for bulk upload at the October 9 meeting (`docs/meetings/week6/2026_10_09_meeting_frank.txt`).
  Done when 2.0.9 AT2, AT3, AT5 and AT6 pass.
- **GPX upload control on the site page** (US 2.0.9). Let the user choose one or several files.
  Done when 2.0.9 AT1 to AT6 pass, including the read-back of the same track points (AT4).
- **Choose the tile source and the offline tile cache** (US 4.0.2). The tile source is decided:
  [PR #159](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/159) uses Protomaps with MapLibre GL. Choose the offline cache for those tiles and write
  the decision and its limits in the PR. Done when the team agrees on the approach.
- **Download a map area for offline use and show its download status** (US 4.0.2). Done when 4.0.2
  AT1 passes.
- **Show the downloaded tiles offline and mark the missing tiles** (US 4.0.2). Done when 4.0.2 AT2
  and AT3 pass.
- **Use live tiles when online** (US 4.0.2). Done when 4.0.2 AT1 to AT4 pass.
- **Add the three priority scores and their saved date to a site, and calculate the to-visit
  priority on the server** (US 2.0.12). Migration. Green reviews the schema. Done when 2.0.12 AT1
  to AT3 pass.
- **Admin score form and the to-visit priority on the site page** (US 2.0.12). An Admin saves the
  scores. A Steward sees the priority and the scores, and the server refuses a Steward's change.
  Done when 2.0.12 AT1 to AT5 pass.
- **Show a reminder to an Admin when the points are a year old** (US 2.0.13). Uses the saved date of
  2.0.12. Done when 2.0.13 AT1 to AT4 pass.
- **Export job that puts all stored images and files in one ZIP file** (US 3.0.3). Runs as a
  background job, see the sequence diagram in [Software Design](software-design.md). Done when
  3.0.3 AT1 and AT2 pass.
- **Admin control to start the export and download the ZIP file** (US 3.0.3). Admin only. Done
  when 3.0.3 AT1 and AT2 pass.
- **Skill and focus area dropdowns on the profile edit form** (US 1.0.6). Include an "Other"
  option and suggest similar existing values. Done when 1.0.6 AT1 to AT3 pass.
- **Add a CI check that fails when a diagram SVG does not match its Mermaid source** (dev task).
  The check runs on PRs that change `docs/assets/*.mmd` or `docs/images/*.svg`. Done when a PR with
  an out-of-date SVG fails the check.

**Blue (Aaron, Zanab, Abhinav): site geometry, site details, boundary colors and SIR edits**

- **Link each site to its boundary and store a centre point** (US 6.0.1). This continues the KML
  parser and import from [PR #137](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/137) and [PR #152](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/152), and the site-to-area link that [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167) added.
  That link is empty until an Admin sets it. This task fills it from the KML for the existing
  sites. Done when 6.0.1 AT1 and AT2 pass and Green has reviewed the schema.
- **Match sites in the KML import and list unmatched sites for an Admin** (US 6.0.1). Done when
  6.0.1 AT3 passes.
- **Cache geocoding results and stay under the OpenCage daily limit** (US 6.0.1). Done when 6.0.1
  AT1 to AT4 pass.
- **Open a site detail view when a site is selected on the map** (US 2.0.8). Use the same data as
  the site page. This task needs the base map of 2.0.1. Done when 2.0.8 AT1 and AT2 pass.
- **"View SIRs" link from the site detail view** (US 2.0.8). Done when 2.0.8 AT1 to AT3 pass.



- **Open a past SIR in edit mode, and check on the server that only its author can edit it** (US
  4.0.4). Done when 4.0.4 AT1 and AT2 pass.
- **Block an edit that clears a required answer** (US 4.0.4). List the missing questions. Done when
  4.0.4 AT3 passes.
- **Show saved edits everywhere the report is rendered** (US 4.0.4). This includes the site page,
  the profile history and the PDF export. Done when 4.0.4 AT1 to AT4 pass.
- **Write the Sprint 3 test plan** (dev task). Name the test type (unit, integration or E2E) for
  each acceptance test of the Sprint 3 stories. Done when the team has reviewed the plan.
- **Update the traceability matrix for the Sprint 3 stories** (dev task). Link each acceptance test
  to its test and its PR. Done when each Sprint 3 acceptance test has a row.

**Green (Alissa, Jayden): profiles, password reset and the schema review**


- **Link each inspection in the profile history to its SIR** (US 1.0.3). The history list (site
  and date) is already on the profile from [PR #138](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/138). Done when 1.0.3 AT1 and AT2 pass.
- **Hide the fields that a steward chose to hide in their past SIRs** (US 1.0.3). Done when 1.0.3
  AT1 to AT3 pass.
- **Show activity aggregates on the profile and update them on a new SIR** (US 1.0.4). The profile
  already shows the SIR count from [PR #138](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/138). Add the reported activities. Done when 1.0.4 AT1 and AT2
  pass.
- **Add "Forgot password" to the sign-in page and send a verification email** (US 5.0.2). Done when 5.0.2
  AT1 passes.
- **Verify a code, then set the new password** (US 5.0.2). No Admin step is needed. Done when 5.0.2
  AT1 to AT4 pass.





**Review and release**

- **Open a PR for each task and request 2 reviews** (everyone, October 24).
- **Code freeze** (everyone, October 25). All Sprint 3 PRs are reviewed and merged.
- **Write the release notes and make the Sprint 3 release on GitHub** (October 26). Assignee: Red
  (Saumya, Chris). The release lists the finished stories and tasks. The deadline is October 27 at
  20:00.
- **Sprint 3 demo, review and retrospective** (everyone, October 28 lab).

### Sprint 4
**Due:** *November 17, 2026, 20:00 (GitHub release). Code freeze November 15.*

#### User stories

|User Story|Story points|Owner (November 6)|Status (November 17, 2026)|
|:---:|:---:|:---:|:---:|
|[US 1.0.5](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/381) - Earn Points for Inspection Activity|5|Aaron|Merged in [PR #431](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/431). #381 closed in Sprint 4.|
|[US 5.0.5](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/382) - Request Access During Email Sign-Up|8|Zanab|Merged in [PR #469](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/469) and [PR #512](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/512). #382 moved to Sprint 5: end-to-end email sign-up on a deployed app remains.|
|[US 5.0.6](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/383) - Complete an Access Request With Google or Microsoft|5|Abhinav|Merged in [PR #405](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/405). #383 closed in Sprint 4.|
|[US 5.0.7](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/384) - Review and Decide Access Requests|8|Zanab|Merged in [PR #493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493). #384 closed in Sprint 5. A browser approval check remains.|
|[US 5.0.8](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/385) - Manage Access Terms|5|Chris|Merged in [PR #407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407). #385 open in Sprint 5: confirm the approved wording and active version in the deployed app.|
|[US 5.0.9](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/386) - View My Access-Request Status|3|Aaron|Merged in [PR #432](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/432). #386 closed in Sprint 4.|
|[US 7.0.3](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/387) - See All Inspections in One View|5|Jayden|Merged in [PR #445](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/445). #387 closed in Sprint 4.|
|[US 6.0.2](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/434) - Read SAPAA Data Through the API With a Personal Access Token|8|Saumya|Merged in [PR #437](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/437). #434 closed in Sprint 5. Production migration and a controlled check remain.|
|[US 6.0.3](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/435) - Read SAPAA Data From a Command-Line Tool|5|Saumya|Merged in [PR #438](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/438). #435 closed in Sprint 5.|
|[US 1.0.7](user-stories.md#us-107-keep-one-person-record-per-volunteer-story-points-8) - Keep One Person Record per Volunteer|8|Saumya (Red)|Merged in [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) with the later membership fixes. Client acceptance remains.|

**US 1.0.7 (added November 8, 2026).** It answers Frank's fault list entry F016 (person
management: a person data structure, account management moved to it, support for gamification). It
also supports F010 (two Frank Potter records) and F014 (Frank's reports under several emails). The
design is in [Person Management](person-management.md). On November 8 the charter requirements
[F016 - Student Proj 2b](assets/F016%20-%20Student%20Proj%202b.pdf) were added to the story as
AT9 to AT22 (person types, branching, the Annex attributes, membership and the members roster). Tasks, all commits on
`feat/person-management`:

| Task | State |
|---|---|
| Migration `20261108000000_person_identity.sql`: member number, `person_logins`, merged records, the identity log and the merge, undo, detach and assign functions. Green reviews it. A human applies it in the Supabase dashboard after `20261106030000`. | In review, not applied |
| Server actions for the People page, with the approved-admin check first | In review |
| Admin People page `/v2/admin/people`: search, possible duplicates, merge, undo, detach a login, give reports by typed email, history | In review |
| Member number on the profile; every login opens the same profile | In review |
| Tests: unit, database and UI, one for each AT (see [Traceability Matrix](traceability-matrix.md#1-people-management)) | In progress |
| Docs: Person Management, User Model, User Stories, UI design, Admin guide | In review |
| Project 2b (F016) migration `20261108000100_person_profile.sql`: person type, Annex columns, `person_emails`, `person_phones`, `person_terms_acceptances`, `person_report_credits`, the `person-photos` bucket, and the create, branch, assign-by-name and roster functions. Merge and undo cover the new data. Green reviews it. | In progress, not applied |
| Project 2b server actions: new person with a duplicate check, profile, emails, phones, photo, membership, terms, branch, give reports by typed name, roster CSV export; member actions for their own details, terms and the roster | In progress |
| Project 2b admin UI: New person, type and membership filters, Export roster CSV, tabbed person sheet (Overview, Profile, Membership, Logins & access, Branches, History), Give reports by typed name | In progress |
| Project 2b member UI: membership card and terms banner on `/v2/me`, Edit my details, members roster `/v2/members` | In progress |
| Project 2b tests: AT9 to AT22, labelled "(1.0.7 F016a)" to "(1.0.7 F016g)" and "(1.0.7 F016-annex)" | In progress |
| Project 2b docs: requirement mapping and Annex table, decisions for Frank, AT9 to AT22, traceability, UI design, Admin guide, member guide | In review |
| Frank's answers (November 9): migration `20261109000000_person_frank_answers.sql`, server, UI, docs. AT36 to AT45, labelled "(1.0.7 FA-1)" to "(1.0.7 FA-10)". | In review |

**Committed:** 39 points, 13 points of US 6.0.2 and US 6.0.3 added on November 7 (see [Data access stories](#data-access-stories-november-7-2026)), and 8 points of US 1.0.7 added on November 8. **Re-estimate:** 61 points (see [Re-estimate after Sprint 3](#re-estimate-after-sprint-3)).

**US 5.0.8 review fixes (PR #407):** bounded and trimmed terms, field error focus and recovery, visible audit details (editor name or email, Edmonton time), clear version names, one reason list, legacy drafts, AT5 with version 2 active and AT6 failure tests are implemented. The SQL is in `20261110020000_manage_access_terms.sql` with a local database test; production applies it with the code. Email sign-up and the client retest in #306 remain open.

**US 5.0.8 tasks:** A human applies `20261110020000_manage_access_terms.sql` in the order in the [access-terms contract](proposed-access-terms-contract.md), in the same release as the code. The owner of US 5.0.5 must connect the email request flow to the active terms. The client must confirm the terms text in [#306](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/306).

| US 1.0.5 task | Status |
|---|---|
| Add the report point value to sites and set the fixed photo point value. | Implemented. A database maintainer sets report points in SQL. |
| Calculate the total and recent contributions for the profile owner. | Implemented. |
| Show the points and the rules in the You tab. Refresh after contributions change. | Implemented. Both report paths refresh the owner's points after a successful submission. |
| Add acceptance tests and update the test and design documents. | Implemented. See [Traceability matrix](traceability-matrix.md). |
| Review the story and apply the migration before deployment. | Pending. |

| US 5.0.9 task | Status |
|---|---|
| Show account or request status on the Sites screen after sign-in. | Implemented. |
| Add an account rejection switch in Edit account. | Implemented in Auth metadata. US 5.0.7 must reconcile account decisions with request rows. See the [status API notes](api-documentation.md#access-request-status-page). |
| Add status refresh and a retry message. Keep approved accounts on the normal app flow. | Implemented. |
| Restrict applicant database reads to their own status fields. | Implemented. Migration pending. |
| Cover AT1 to AT7 and update the user and test documents. | See the [traceability matrix](traceability-matrix.md#sprint-4-course-stories). |

**US 5.0.9 browser acceptance follow-up (November 17, 2026).** Branch
`test/access-request-status-acceptance` ([PR #508](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/508)) expands `authorized_check.cy.ts` from AT1 and AT2 to
AT1–AT7. It checks pending and rejected messages, status refresh, approved access, supplied-user-ID
refusal, private decision-column permissions, signed-out access and the approved-user onboarding
bypass. Each AT has a success and refusal or opposite-state case. The private-column check is
limited to the disposable local seed. Existing server and component tests remain in place.
TypeScript, lint and mocked Jest checks validate this test change; a human Cypress run remains
pending under `AGENTS.md`. No application behavior or database schema changes.

**PR #508 review fixes (November 17, 2026).** The signed-out API browser case now refuses
redirect following and checks the middleware's login redirect. AT4 uses two dedicated seeded
applicants with pending and rejected request rows. Each login reads its own real row, is refused
the other row under RLS, and keeps its own page status when the other ID is supplied. The seed
leaves the onboarding fixture without a request. Mocked seed and middleware regression checks
cover setup errors and the redirect contract. The human Cypress run is still pending.

US 7.0.3 merged in PR #445. The dashboard counts by site, steward and Q42, and the inclusive
date filter passed in local Chrome with the E2E seed. The updated Cypress spec is registered
for local CI. US 7.0.1 AT3 also passed. The test compares the classic SIR answers and gallery
photos with a rendered PDF and checks that a missing photo gives an omission notice.

November 8 correction: keep the existing dashboard overview above the new summary. Restore the
total and latest active record cards, the gallery card, the naturalness chart and the top-five
Sites chart. The overview covers all dates and stays visible when a filtered summary is empty.
Add Jest and Cypress regression checks; Cypress needs a human run under the repository rules.

The prototype demo seed now adds a Q42 visit reason to every report. The SQL and E2E seeds already
include Q42. Validate the script without running it, because it deletes and rebuilds demo records.

**Owners (November 4, 2026), replaced on November 6 by the [Sprint 4 plan](#sprint-4-plan-november-6-2026).** Saumya finished 17 points of PoC stories in PR #356, so the 39 points
above go to the other six members. US 5.0.5 creates the access request, so Zanab owns the shared
access-request schema and the owners of 5.0.6 to 5.0.9 build on it. Points for each member, PoC
stories included: Saumya 17 (merged), Zanab 17, Alissa 17, Jayden 15, Chris 13, Abhinav 13 and
Aaron 11. Aaron also takes #329 and #330 from Saumya.

Sprint 4 is left open on purpose. The team waits for Frank's other versions of the requirements and plans the sprint from what he says, so the story issues were not written at first ([#327](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/327) was closed as not planned). On November 4, 2026, the story issues #381 to #387 were written with the owners above. "Not started" means that the story has no branch or PR. The five access-request stories are Frank's new
version 3.0 request. They use the capacity that was reserved for new client requests. On November 6 the sprint is over capacity (see [Velocity re-estimate](#velocity-re-estimate)).

The October 16 requests are US 1.0.6, US 2.0.14 and US 3.0.4. Owner: Team.
US 2.0.14 is in Sprint 3, assigned to Team Blue (Aaron, Zanab, Abhinav).
US 1.0.6 and US 3.0.4 moved from Sprint 4 to Sprint 3 on October 24, with 5 points in total. US 3.0.4 was removed on October 26. US 1.0.6 remains assigned to Red.
All three have Should Have priority.

#### Sprint 3 TA feedback and revisions

The TA marked the GitHub process, the code structure and the comments as Satisfactory, and the
accessibility as Good. Every other row was Excellent. Each point has an issue in the Sprint 4
milestone. The owners were set on November 6, 2026.

| TA point | Issue | Owner |
|---|---|---|
| H4: the same count has three names (Total Responses, Total Reports, Total Records). | [#370](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/370) | Aaron |
| H4: primary buttons are green, orange or blue. | [#371](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/371) | Alissa |
| H4: dates use three formats. | [#372](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/372) | Aaron |
| H4: "Edit" for stewards and "Edit Answers" for admins. | [#373](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/373) | Jayden |
| H7: no pagination, filter or sort on the report lists. | [#374](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/374) | Jayden |
| H7: the account filter and the sort cannot be combined. | [#375](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/375) | Zanab |
| Some elements are below the WCAG AA contrast of 4.5:1 (list on Discord). | [#368](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/368) | Alissa. Add the TA's Discord list to the issue. |
| Many empty or one-line PR reviews, also on large PRs (#296, #301, #303, #307, #308, #311, #318). | [#376](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/376) and the review rules in [Sprint 4 plan](#sprint-4-plan-november-6-2026) | Zanab |
| The steward and admin site detail pages are duplicated. | [#377](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/377) | Abhinav |
| The `navStack` back-button logic is copied into 8 files. | [#378](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/378) | Aaron |
| `queries.ts` is one large module. | [#379](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/379) | Alissa |
| Inline hex colours instead of `globals.css`. | [#380](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/380) | Alissa |
| The story points are lopsided (Chris 26, Saumya 21, Abhinav 10, Aaron 5, Jayden 4, Alissa 2, Zanab 0). | [Sprint 4 plan](#sprint-4-plan-november-6-2026) | Team. In Sprint 4, the others have 9 to 16 points each. Saumya had 0 on November 6 and took 13 (US 6.0.2 and US 6.0.3) on November 7. |

**#371 and remaining contrast fixes (November 11, 2026): in progress.** Primary actions now
share `primary-action`: solid green, white text, dark green hover, rounded corners and a 48px
minimum height. The classic action alias and v2 helpers use this same style. Sign-up, its
confirmation action, authentication retry and standalone v2 primary actions use it. Classic
account choices use the v2 forest/birch selected colours and expose `aria-pressed`.

Choice labels and profile edit rows now show the shared two-band ring. Expired and Revoked
API-token badges use surface. Access-request, sign-up and classic account fields use the strong
border token. The floating map query border uses full-opacity sage. The H4 and contrast rows
are updated. Tests cover success and failure. The account save validation still applies.

**PR #481 review follow-up (November 16, 2026): in review.** The progress fill follows the answer
count. Primary buttons on dark surfaces have a birch border. V2 buttons keep their sizes and
shapes. Keyboard focus and selection markers are visible together. Classic view toggles use the
shared selected style. The H4 row and contrast table have tests and traceability entries. Jest,
TypeScript, ESLint and the docs build passed. Human Cypress and visual review remain open.

**#380 and #371 follow-up (November 16, 2026):** All hex colours in app
and component TSX files now use global tokens and Tailwind names, including the remaining 23
literals found in 13 files. `forest.css` keeps its aliases and night theme. MapLibre reads the
track colour from the global token. The submit action uses the shared primary style. Account
badges, selected filters, password labels, confirmation numbers, header text, tutorial skip text,
upload borders and data quality percentages have the contrast fixes in the
[UI design table](ui-design.md#53-contrast).

| Follow-up task | Status | Checks |
|---|---|---|
| #380 AT1: define colours once in globals and Tailwind; share v2 aliases | Implemented | Palette snapshots and CSS compiler checks in `__tests__/lib/styles.test.ts` |
| #380 AT2: share repeated colours and permit one-time inline hex values | Implemented | Source scan rejects repeated hex colours; one-time values and inline CSS are allowed |
| #380 AT3: preserve colours except approved contrast fixes | Implemented; human visual review pending | CSS compiler checks and the contrast pairs in `__tests__/app/v2/focusRing.test.ts` |
| #371 AT1: share primary and selected styles | Implemented | Submit enabled/disabled behavior and account choice tests in `__tests__/pages/PrimaryActions.test.tsx` |
| #371 AT2: meet text and field-border contrast limits | Implemented | Corrected pairs pass; previous pairs fail; sign-up interaction tests check the strength labels |
| #371 AT3: update H4 and contrast records | Updated | `docs/ui-design.md` and `docs/traceability-matrix.md` |


**v2 contrast audit fix (November 11, 2026): in progress.** The four acceptance checks
cover focus contrast, placeholders, the Site boundary file control and the contrast table.
The code now uses a forest/birch focus pair, shale/sage placeholder text and stronger borders.
The file input stays in the Tab order and its label shows keyboard focus. Tests check the new
pairs and detect the old failures. The existing boundary Cypress spec also checks focus arrival
and departure. Local checks pass: 3,398 Jest tests passed, 211 skipped; type check,
changed-file lint and the docs build passed. The first full run hit the sandbox's local-server
limit in the CLI tests; the run with local server access passed. Cypress is not run because
repository rules prohibit agent runs. Human keyboard and visual review remain open. See the
[v2 contrast test mapping](traceability-matrix.md#v2-contrast-audit-fix-november-11-2026).

**v2 search and sort focus follow-up (November 11, 2026): in progress.** The first
contrast fix missed the search labels' local honey styles. Search fields now use the shared
forest/birch ring on their outer label. The Sites sort select uses the same rule on its pill
label. Inner fields no longer show a second rectangular ring. The Sites control row has space
for the full ring. The Clear search button keeps its own focus ring. The 38 focused Jest tests
pass. The full Jest run passed: 3,402 tests passed, 211 skipped, no failures. Type check,
changed-file lint and the docs build passed. The browser check in
`cypress/e2e/map_filter.cy.ts` checks the ring shape, colours and removal when focus leaves.
It is not run because repository rules prohibit agent Cypress runs. Human visual review remains
open.

**v2 Admin toolbar focus clipping fix (November 11, 2026): in progress.** The scrolling
row with Add site clipped the top of outside focus rings. A button scrolled to the left edge,
such as Upload KML/KMZ, also lost that part of its ring. The toolbar now uses the shared inset
ring already used by rows with paint containment. Both bands stay inside each rounded button.
Tests check all six buttons in Tab order, the inside geometry and the old outside failure.
The browser spec adds mobile and desktop checks, including a scrolled KML button. The full
Jest run passed: 3,404 tests passed, 211 skipped, no failures. Type check, changed-file lint and
the docs build passed. Cypress is not run under repository rules. Human visual review remains
open.

**#380 merge repair (November 11, 2026): in progress.** Removed 13 saved conflict blocks
from eight files and kept the incoming `sprint-4` code. Removed the obsolete dashboard chart
options. The new active SIR summary, access status and terms editor use the shared tokens.
Added `input-border-strong` for the repeated terms field border, with its original colour.
The palette now has 71 classic tokens. Tests detect saved conflict markers and check the
incoming summary charts with changed token values. Type check and changed-file lint pass.
The full Jest run passed: 3,392 tests passed, 211 skipped, with no failures. CLI tests needed
local server access outside the sandbox. The documentation build passed. No conflict markers
or unmerged Git entries remain. Human visual review is still pending.

**#374 (H7), in review.** The classic and v2 report lists use pages of 20 reports.
Tasks include the scoped server read and count, URL controls for filters and sort, and tests for
both site lists and both all-reports lists. The Cypress spec is ready for a human to run against
the local seed. See the [acceptance checks](traceability-matrix.md#report-list-pagination-374).

The refactor issues #377 to #380 change shared files that the story PRs also change. They start
after the story PRs merge on November 13. If one is not merged by the code freeze, it moves to
Sprint 5.

#373 is implemented on `fix/report-edit-label`. The classic and V2 report editor actions use
**Edit report** for the visible label and accessible name. The tests cover editor entry for the
owner and an admin, and check that another steward has no edit action. Jest passed. The
[test mapping](traceability-matrix.md#sprint-4-dev-tasks) records the Cypress cases that await
a human run. The [UI design](ui-design.md#report-edit-action-373) records the H4, keyboard and
contrast checks. Review is pending.

**F52 follow-up ([#605](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/605)).**
The V2 report and Manage buttons start the editor on each activation. The Manage menu closes
first. Jest checks repeat activation, access and the return path. Browser Back verification
and review are pending.

#377 is done on `refactor/share-site-detail-components`: the steward and admin site pages now use
the shared components in `webapp/components/site-detail/`. The pages stay in place, because the
all-reports page, the profile page, the site map, the site list and the report edit flow still
link to them. The tests and docs are in the same branch.

#378 uses a shared history helper in the classic gallery and admin pages. The navigation tracker
also uses it. The unit tests check repeated Back clicks and the page fallbacks.

#### Query module split (#379)

Source: Sprint 3 TA feedback, code structure row, November 2026. Owner: Alissa (Team A).
Implementation branch: `fix/split-queries-file-by-domain`. Status:
implemented locally; review is pending. The merge plan puts this change last.

Webapp imports and Jest mocks now use the domain files. This includes the API, PDF helpers,
pages and shared components. The module split test still checks the `queries.ts` re-exports.
The re-exports stay in place for open branches for one sprint after merge.

| Task | Status | Evidence |
|---|---|---|
| AT1: move queries into domain modules and keep the old imports working | Implemented; Jest pass | `sites.ts`, `reports.ts`, `media.ts`, `forms.ts`, `tracks.ts`, `users.ts`, `statistics.ts` and the re-exports in `webapp/utils/supabase/queries.ts`; `queries.modules.test.ts` |
| AT2: preserve behavior and run tests, type check and lint | Full Jest run, type check and full lint pass | Existing query tests and `webapp/__tests__/components/queries.modules.test.ts` |
| AT3: update the class source paths and regenerate the diagrams | Regenerated; diagram tests, lint and check pass | `tools/diagrams/src/config.mjs`, `tools/diagrams/test/diagrams.test.mjs`, `docs/assets/UML_Class_Diagram.mmd` and `docs/images/UML_Class_Diagram.svg` |
| AT4: plan the merge with Teams A, B and C | Merge order recorded: #379 last; final branch update and human review pending | Merge checklist below |

**Merge order:** merge #379 after all other PRs for the sprint, including the other refactor
changes. Teams A, B and C can finish their changes in `queries.ts` before the split. This branch
must include their final merged queries before it is reviewed and merged.

1. Merge the other teams' PRs into the sprint branch first. Alissa checks that no other planned
   PR remains and records the sprint commit used for the final branch update in the #379 PR.
2. Pull that final sprint branch into this branch. Move every added or changed query, type and
   private helper into its domain module. Keep the public names and types in the `queries.ts`
   re-exports. Compare the moved declarations with the final sprint source. Resolve shared-file
   conflicts with the change owners and keep all caller checks.
   Change imports and test mocks from the merged PRs to use the domain modules directly.
3. Regenerate the diagrams from the final code. Run the full webapp tests, type check, lint,
   diagram tests, diagram check and documentation build again. These checks must include all
   changes from the other teams, not only the current local split.
4. Ask two human reviewers to review every changed file after the final branch update; at least
   one reviewer must be from Team B under the current Team A review rule. Merge #379 last, after
   the required approvals and passing checks.
5. Keep the re-exports for one sprint after merge. Put later query changes in the domain modules.
   Branches that still use the old imports can keep building. In a later PR, remove the old
   module only after all teams confirm that their open branches and the repository no longer
   import it.

#### Sprint 4 plan (November 6, 2026)

This plan replaces the owners of November 4. The professor requires an acceptance test for each AT
of each user story in Sprint 4 and Sprint 5, so the team does fewer stories and tests each one
fully. The teams are in [Sprint 4 teams](#sprint-4-teams).

**Priority.** The teams work in this order:

1. **P0: finish and test the work that has started or merged.** Chris's stories (5.0.8, 9.0.4,
   11.0.2). The [browser test tasks](#poc-browser-test-tasks) for the seven PoC stories from PR #356.
   The Sprint 3 AT gaps are 2.0.1 AT1 (#329) and 2.0.8 AT3 (#331). The 4.0.4 AT4 checks
   (#332) merged in PR #451.
2. **P1: Must Have stories that other stories wait for.** 9.0.4 (certification types for 9.0.6 and
   11.0.1). 5.0.5 with the terms table of 5.0.8 (5.0.5 records the accepted terms version, and
   5.0.7, 5.0.8 AT4 and 5.0.9 build on the request). 9.0.6 and 9.0.7 (certificates for 11.0.2).
   11.0.1 (roles for 11.0.2 and 11.0.3). 11.0.3 (time for 11.0.4 and 13.0.1).
3. **P2: the other Must Have stories.** 5.0.7, 9.0.1, 10.0.1, 11.0.4, then 5.0.6 (it needs 5.0.5
   and a Google and Microsoft provider setup), 5.0.9 and 13.0.1.
4. **P3: Could Have stories and polish.** US 1.0.5 and US 7.0.3, then #330 (map legend), #335
   (clean-up) and the TA feedback tasks #368 and #370 to #380.

**Dependencies to watch.**

- 5.0.5 and 5.0.8 need each other. Zanab writes the schema commit of 5.0.5, and Chris (or Abhinav
  on #306) agrees the terms table in the same commit.
- 5.0.8 AT9 needs the OAuth form of 5.0.6. Chris tests that part of AT9 after 5.0.6 merges.
- 5.0.9 AT2 (rejected status) needs the reject action of 5.0.7. If 5.0.7 is not merged by
  November 13, the 5.0.9 test uses a seeded rejected request.
- 11.0.3 AT2 (two roles) needs the sign-up of 11.0.2. `feat/work-clock` has the partial AT2 test:
  the entry has no role dimension and a race cannot make two open entries. Abhinav writes the full
  two-role test after 11.0.2 merges.

**Stretch rule.** If 5.0.5 is not merged into `sprint-4` by November 12, US 5.0.6 and US 5.0.9
move to Sprint 5. If 11.0.3 is not merged by November 12, US 13.0.1 moves to Sprint 5. If the PR
of US 1.0.5 or US 7.0.3 is not open by November 13, that story moves to Sprint 5.

**Capacity.** 77 story points are left for six people (Saumya had none on November 6, and took the 13 points of US 6.0.2 and US 6.0.3 on November 7). This is about 24 points
over the re-estimate for six people (about 53). The stretch rule can move 21 of them. Most of the
new work for Aaron, Alissa, Jayden and Zanab is test work, which has no story points, so the
table counts it in its own column.

**Owners.** A "test task" is one of: a Sprint 3 AT gap, or the AT work of one merged PoC story (a
labelled Jest test for each AT, a Cypress test for the main path and a
[traceability](traceability-matrix.md) row for each AT).

| Team | Member | Stories (points) | Test tasks | Other tasks | Story points |
|---|---|---|---|---|---|
| A | Chris | 5.0.8 (5), 9.0.4 (3), 11.0.2 (5), in progress | - | #306 with Abhinav. The PoC environment task moved to Aaron. | 13 |
| A | Alissa | 9.0.6 (3), 9.0.7 (3), 9.0.1 (3) | - | TA feedback: #368, #371, #379, #380 | 9 |
| A | Aaron | 5.0.9 (3), 13.0.1 (3), 1.0.5 (5) | 5: #329, #331, #332, 8.0.2, 8.0.3 | PoC environment with demo data (from Chris); #330; TA feedback: #370, #372, #378 | 11 |
| B | Jayden | 11.0.1 (5), 11.0.4 (5), 7.0.3 (5) | 2: 10.0.4, 10.0.5 | Review of the PoC migration (`20261102000000_create_poc_sites_assets_conditions.sql`); TA feedback: #373, #374 | 15 |
| B | Abhinav | 10.0.1 (3), 11.0.3 (5), 5.0.6 (5) | 1: 10.0.2 | #306 with Chris; #369 (security); Sprint 4 release notes and release; TA feedback: #377 | 13 |
| C | Zanab | 5.0.5 (8), 5.0.7 (8) | 2: 8.0.6, 10.0.3 | Product Owner: #333 and #334 with Frank; TA feedback: #375, #376 | 16 |
| C | Saumya | 6.0.2 (8), 6.0.3 (5), added November 7; 1.0.7 (8), added November 8 | - | - | 21 |

The go-live tasks #357 to #367 and #335 are not user stories. They come after the stories. Owners
(November 6): Zanab #335, #357 and #367; Jayden #358, #359 and #365; Alissa #360, #361 and #366;
Aaron #362 and #364; Abhinav #363. The audit issue #427 (access-request email) is Abhinav's. The GitHub assignees and milestones
were changed to match this table on November 6.

**Issue #359 (F006): implementation ready for review.** Jayden owns the report dialog layout,
inspection selection, county edits, and About this area editing. Frank confirmed that Admins can
maintain the description, highlights, and source details and enter them when they add a site. The
editor starts with the content on the site page. Saving a blank description removes it from the
page. The PDF job fails if none of the selected inspections match the export filters.
The migration names the `sites_pa_about_area_object_check` constraint.
County-only edits and blank new sites preserve the bundled content or default SAPAA card.
The production migration must run before Sprint 4 merges to `main` and deploys. Acceptance
remains open for migration review, the human retest, and the recorded result.
Review any correction to the Riverlot 56 county record as a separate data task.

**Issue #477 (F006b): implementation ready for review in PR #471.** Chrome reproduced draft
loss with mock data by editing a URL in **Links and visibility** and clicking the backdrop.
The same steps now keep the draft. The form confirms discard and keeps values available after
a save error. Frank's original click target and browser still need confirmation during the
client retest.

**Issue #412 (US 2.0.5): implementation ready for review in PR #471.** The form loads the
saved settings when the admin opens it again after a save. Jest reproduces the old visibility
setting before the fix and checks that a second save keeps the saved visibility. The local
Cypress check is ready for a human retest.

**Issue #419. Deactivated report photos in `GET /api/site-images`.** The fix is on
`fix/hide-deactivated-report-photos` and awaits review. The route checks the report status and
caller before it signs each photo. The Jest tests reproduce the bug and verify access for the
report owner and approved admins. See the [traceability matrix](traceability-matrix.md#sprint-4-dev-tasks).

**F004a PDF export of the selected reports (#525), November 20, 2026.** Work is on
`fix/f004a-pdf-export-selected-reports`. Cause: the export picker reads every unarchived
report, but the export read kept only active reports. An admin could select a disabled or
unpublished report and get a PDF without it, with no message. The export now reads every
unarchived report in the selection, and the site picker marks the inactive rows. No schema
change.

| Task | Status | Evidence |
|---|---|---|
| Read active reports by default; include a disabled report only when an admin selects its id | Implemented; Jest pass | `webapp/lib/pdf/reportQueries.ts`, `webapp/lib/pdf/pdfDataFetcher.ts`; `webapp/__tests__/components/queries.exportPaging.test.ts`, `webapp/__tests__/lib/pdfDataFetcher.test.ts` |
| Make the inactive read admin-only and refuse a steward's disabled single report | Implemented; Jest pass | `webapp/utils/supabase/reports.ts`, `webapp/app/api/pdf/route.ts`; `webapp/__tests__/components/queries.exportPaging.test.ts`, `webapp/__tests__/app/api/pdf.test.ts` |
| Mark disabled and unpublished reports in the export picker | Implemented; Jest pass | `webapp/components/PdfExportModal.tsx`, `webapp/app/admin/sites/[id]/page.tsx`; `webapp/__tests__/components/PdfExportModal.test.tsx` |
| Record the cause and update the API, UI, traceability and status records | Updated | Same branch as the code |
| Human review and a real bulk export retest | Open | Team review and client retest |

**Issues #409 and #410, November 12, 2026.** The PDF job access fix and the homepage image
upload fix are combined on `fix/api-storage-security` for one PR into `sprint-4`. The PDF fix
supplements US 7.0.1 and US 3.0.3. Both fixes are committed.

| Task | Status | Evidence |
|---|---|---|
| Reproduce forged completed jobs and refuse direct client inserts | Local database tests pass | `webapp/__tests__/db/pdf-job-inserts.test.ts`; table and column grants, repeat application, service insert and owner-only reads |
| Keep the PDF migration test on loopback | Guard tests pass | `webapp/__tests__/db/pdf-job-inserts.test.ts`; validate and normalize PostgreSQL URLs, and reject query options and fragments before `psql` runs |
| Create PDF jobs with the service role after the caller checks | API tests pass | `webapp/__tests__/app/api/pdf.test.ts` |
| Check PDF and ZIP keys against the creator and job folder before signing | API tests pass | `webapp/__tests__/app/api/pdf-status.test.ts`, `webapp/__tests__/app/api/export.test.ts` |
| Exclude forged PDF keys from the Admin archive | Archive tests pass | `webapp/__tests__/lib/processExportJob.test.ts` |
| Record the API rules, migration order and AT coverage | Updated | Same PR as the code |
| Deploy the server change, apply migration `20261116000000`, and complete human review | Open | A human applies production SQL under `docs/contributing.md`; production grants have not been checked |

**Issue #413 F7 and F8 accessibility fixes, November 12, 2026.** Work is on
`fix/pdf-export-and-photo-upload-accessibility`. The scope is the keyboard photo picker,
keyboard Site selection, photo form labels and both native modal dialogs. This also covers F25
and F26 in the audit attachment. Human review and browser acceptance are pending.

| Task | Status | Evidence |
|---|---|---|
| Make the empty photo picker a button and connect Site search to the shared listbox hook | Implemented; mocked tests pass | `webapp/components/UploadImages.tsx` |
| Use native modal dialogs, add names and labels, and restore focus on close | Implemented; mocked tests pass | Both shared forms and `webapp/app/v2/_components/flows/ui.tsx` |
| Add success and failure cases for F7 AT1 to AT3 and F8 AT1 | Nine new checks fail before the fix and pass after it; all 50 component tests pass | `UploadImages.test.tsx`, `PdfExportModal.test.tsx` |
| Update UI heuristics, contrast, keyboard support and test mapping | Updated | `docs/ui-design.md`, `docs/traceability-matrix.md` |

**Photo upload checksum follow-up (F7 AT4), November 12, 2026.** The form now calculates
CRC32 from the selected photo; the signing route validates and signs that value. The previous
SDK default described an empty body. Tasks: add file checksums, validate the API input, test
success and failure, and update the API and UI records. The 40 targeted tests, type check,
lint and documentation build pass. An offline check with the real AWS SDK confirms the signed
checksum matches the file bytes. A real S3 retry is still needed.

**PR #490 keyboard review fixes, November 16, 2026.** Both dialogs recover after repeated
Escape during a request and ignore a queued close event when already open. Next and Previous
keep focus at the ends of the photo list. Jest and local Chromium checks with mocked requests
pass. The changes await human review and a screen-reader check.

**Issue #358, November 8, 2026: implemented on `fix/pdf-exports-358`; acceptance remains open.**
Jayden owns the fix for US 7.0.6 and the shared US 3.0.3 job path. Tasks: return both `after()`
promises; check PDF state writes; recover abandoned jobs through owner-scoped list and status
reads; show the failure reason; test real PDFs of more than 50 reports; update the acceptance
records and recovery procedure. The owner confirmed a 300-second job limit and 60 seconds of
grace. No schema change, job deletion or storage deletion is needed.

| Task | Status | Evidence |
|---|---|---|
| Return both job promises to `after()` and check state writes | Implemented; Jest pass | `webapp/__tests__/app/api/pdf.test.ts`, `webapp/__tests__/app/api/export.test.ts`, worker tests |
| Recover expired jobs and preserve completed downloads and access checks | Implemented; Jest pass | `webapp/__tests__/lib/exportJobStatus.test.ts`, `webapp/__tests__/app/api/pdf-status.test.ts` |
| Show recovery details and verify exports larger than 50 reports | Implemented; Jest pass | `webapp/__tests__/components/PdfJobStatus.test.tsx`, `webapp/__tests__/lib/pdfRendering.test.ts` |
| Address #444 polling and list-response comments | Implemented; Jest pass | Idle and 401 request counts, sign-in restart, sign-out cleanup, and fixed response fields |
| Prevent the Cypress automatic download from leaving the test page | Spec updated; human run open | `webapp/cypress/e2e/pdf_job_status.cy.ts` |
| Update API, UI, traceability and recovery records | Updated | Same PR as the code |
| Identify affected production jobs, confirm runtime settings, review cleanup and record the controlled retest | Open; needs owner and deployed evidence | Recovery procedure in `docs/sapaa-dev-production-deployment.md` |

Mocked job, API and UI tests and the real local PDF fixtures pass. The Cypress regression is
written but not run, as `AGENTS.md` requires. The full Jest run has three failures in unchanged
sprint code: one access-request test expects a body without `termsVersion`; two report-date
tests fail at the Edmonton midnight boundary. These failures are outside #358. The affected
production job IDs, runtime logs, deployment settings, owner-reviewed cleanup and controlled
production retest remain open. Do not close #358 from the local tests alone.

Local checks on Node 22.23.4: TypeScript, ESLint for changed files and MkDocs pass. The full
Jest run after the #444 review fixes has 2326 passes, 40 skips and the three failures above. The two unchanged failing test
files also fail when run alone. No production data was read or changed during these checks.

**F004 follow-up, November 11, 2026.** Client acceptance remains open for #472 and #473.
The branch `fix/f004-pdf-export-follow-up` starts from PR #471 to include its inspection
selection fixes.

| Task | Status | Evidence |
|---|---|---|
| #472 Filter sites by matching inspections and render a clear zero-match PDF | Implemented | Date and selection fixtures, rendered PDF counts and names, one-page empty result with either cover setting |
| #473 Open completed PDFs in a separate tab and preserve selection | Implemented | Link and dialog tests, job ownership and storage error tests, browser spec for a human run |
| #480 Resolve review feedback | Implemented | Integrate #471, distinguish bulk and single-site empty results, hide stale links, guide Stewards, verify storage errors, and remove the repeated site read |
| F004 client retest | Open | Repeat Frank's August 1, 2025 through December 31, 2026 export, check the empty result, and close the PDF tab to verify the app state |

**F014a report owner picker (#530), November 20, 2026.** Work is on
`feat/f014a-report-owner-picker`. The owner picker shows the linked person's display name and
member number with the login email, and sorts the options by display name. There is no schema
change.

| Task | Status | Evidence |
|---|---|---|
| Read the display name and member number of each linked person | Implemented; Jest pass | `webapp/utils/admin-actions.ts`, `webapp/__tests__/lib/admin-actions.test.ts` |
| Show and sort the owner options; keep a login with no person selectable | Implemented; Jest pass | `webapp/app/v2/_components/admin/AdminReportActions.tsx`, `webapp/__tests__/app/v2/adminGoLive.test.tsx` |
| Update the API, UI, traceability and status records | Updated | Same branch as the code |
| Human review and browser acceptance | Open | Team review and retest |

**Issues #363 and #369, November 11, 2026: implemented on `fix/gallery-scope-and-v2-edit-return`.**
Abhinav owns both. #369 limits both user gallery routes to the caller's own uploads; an Admin
sees all. #363 returns a report edit that started on a v2 page to `/v2/reports/[id]` after a save
or a cancel, so the classic site page and its tutorial do not open. There is no schema change.

| Task | Status | Evidence |
|---|---|---|
| Limit `/api/user-gallery/sir-upload` to the caller's reports | Implemented; Jest pass | `webapp/__tests__/app/api/user-gallery-sir-upload.test.ts` |
| Limit `/api/user-gallery/homepage-upload` and require approval | Implemented; Jest pass | `webapp/__tests__/app/api/user-gallery-homepage-upload.test.ts` |
| Return the classic editor to the v2 report page after a save or cancel | Implemented; Jest pass | `webapp/__tests__/lib/reportEditReturnPath.test.ts`, `webapp/__tests__/app/v2/editReportReturn.test.tsx`, `webapp/__tests__/pages/UserEditSiteInspectionForm.test.tsx` |
| Keep the v2 origin path and the admin `includeInactive=1` flag through the editor | Implemented; Jest pass | `webapp/__tests__/lib/reportEditReturnPath.test.ts`, `webapp/__tests__/pages/UserEditSiteInspectionForm.test.tsx` |
| Return 401, not a login redirect, to a signed-out gallery caller | Implemented; Jest pass | `webapp/__tests__/middleware.test.ts` |
| Update the backlog and traceability records | Updated | `docs/issues.md`, `docs/traceability-matrix.md` |

**Dates.**

| Date | What is done |
|---|---|
| November 9 | 9.0.4 is merged into `sprint-4`. 5.0.5 has its schema commit (with the terms table) on its branch. PRs for 9.0.6 and 11.0.1 are open. |
| November 12 | 5.0.5, 9.0.6, 9.0.7, 11.0.1 and 11.0.3 are merged. Check the stretch rule. |
| November 13 | 11.0.2 is merged. Every other story PR is open, with all its ATs tested. |
| November 14 | All reviews are done and the review fixes are pushed. A new push removes earlier approvals, so leave time to approve again. |
| November 15 | Code freeze. |
| November 17 | Sprint 4 release on GitHub, 20:00 (Abhinav). |

**Definition of done.** The [Definition of done in `AGENTS.md`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/sprint-4/AGENTS.md)
applies to every story: a success test and a failure test for each AT, the AT in each test
name, a Cypress test for a UI story, a traceability row for each AT and the doc updates, in the
same PR as the code. In addition, the PR body lists each AT with its test file and line, and the AT
checkboxes in the issue are ticked only when the test exists and passes.

**Pull requests and reviews.** The review rules in `AGENTS.md` ("PR reviews") and
[Contributing](contributing.md) apply: the six parts of a review, at least one line comment and
the 40-word `reviewer-gate` minimum. One-line reviews ("LGTM", "looks good", an emoji, an approval
with no text) are not accepted, and the author asks for a new review. Sprint 4 adds:

- One branch from `sprint-4` and one PR into `sprint-4` for each story. Fixes and review changes
  are commits on that branch.
- One of the 2 reviewers is from another team. Team A reviews Team B, Team B reviews Team A, and
  Zanab's PRs get one reviewer from each of A and B.
- The reviewer runs the PR's tests and writes the result in the review.
- Review within 24 hours of the request. The author answers each comment with the commit that
  fixes it, or the reason why there is no change.
- Discord review requests have only the reviewer @mentions and the PR link.

#### US 2.0.3 browser acceptance follow-up — November 17, 2026

Branch `test/site-activation-acceptance` ([PR #509](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/509)) extends the local-seed-only `deactivate_site.cy.ts`.
AT1–AT5 have success and refusal or cancellation cases. The report detail query lets approved
browser sessions open active inspections on deactivated sites ([#57](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/57)).
The admin and steward AT4 browser cases are enabled. A human must run the expanded spec
against the disposable local seed before the story is complete.

The Node and Cypress database URLs must have the same local HTTP origin. Mocked task checks
verify that every task refuses a missing, remote or mismatched URL. The E2E workflow runs
specs that call these tasks only on the local stack.

#### PoC browser test tasks

**November 17 follow-up.** #452 has complete local browser evidence: the three original
US 8.0.2 cases passed at `896f542` in [run 43502270803](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/43502270803).
This closes that test task for the recorded revision. #453 failed in the same run; #454–#458
have no recorded completion. The overall workflow failed, so this is not current release sign-off.

Branch `test/poc-sites-conditions-acceptance` expands US 8.0.2 and 8.0.3 and adds local browser
specs for US 8.0.6, 10.0.2 and 10.0.3. Each AT has success and failure coverage. The workflow
lists all five specs only in `E2E_LOCAL_SPECS`. New and changed browser cases require a human
run; #453–#456 stay open. #457–#458 remain separate unfinished browser tasks. Test fixtures use
a disposable local organization, sites and condition-photo bucket and are removed by the next
local database reset. The [matrix](traceability-matrix.md#browser-acceptance-follow-up-november-17-2026)
records the paths and the difference between prior evidence and pending cases.

**PR #513 review fixes.** Correct the matrix link for the closed original #452 run. Save and
display the gate and three signs before testing a failed asset read. Remove the repeated
boundary-saved assertion while keeping the check after Cancel. These test and doc changes
do not change the app. The revised browser cases remain pending human execution.

Issue [#416](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/416) tracks the open
browser checks in Sprint 4. For #457 and #458, `cypress/e2e/work_order_creation.cy.ts` and
`cypress/e2e/work_order_combine_conditions.cy.ts` are written on `test/finish-acceptance-tests`.
`scripts/e2e_seed.js` creates the North gate asset and five conditions with pins. It uploads
`cypress/fixtures/test-image.jpg` to separate storage paths for the fallen tree and the missing
sign. The combined work-order spec checks that both photos load. Both specs check for a local
app and Supabase before sign-in. A human runs the seed and both specs, then records the result in
the matrix.

**Sprint 5 follow-up, November 20, 2026.** Fix #426 F43 in the work order form and cover
slow, failed and recovered condition reads. Keep selected conditions and the draft until the
list loads. Require a deliberate removal when a selection is no longer available. Both work
order specs are now in `E2E_LOCAL_SPECS` with the four other PoC specs. The #453 keyboard
assertion is corrected after the November 19 CI failure. #453–#458 stay open until the team
records passing browser results in the traceability matrix.

PR #542 review follow-up covers the expired-cache case. The form waits for the current read
even when it has an older conditions list. The component tests check the failed refresh and
retry with the app's cache hook.

| Story | Story issue | Browser test task | Test owner |
|---|---|---|---|
| US 8.0.2 | [#388](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/388) | [#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452) | Aaron |
| US 8.0.3 | [#389](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/389) | [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453) | Aaron |
| US 8.0.6 | [#390](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/390) | [#454](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/454) | Zanab |
| US 10.0.2 | [#396](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/396) | [#455](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/455) | Abhinav |
| US 10.0.3 | [#397](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/397) | [#456](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/456) | Zanab |
| US 10.0.4 | [#398](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/398) | [#457](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/457) | Jayden |
| US 10.0.5 | [#399](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/399) | [#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458) | Jayden |

#### Data access stories (November 7, 2026)

Frank wants two people outside the team to read the SAPAA data for visualizations, with no web app
account and no access to the codebase (part of his data visualization layer). Saumya owns both
stories. US 6.0.3 needs the token and the data routes of US 6.0.2.

| Story | Points | Branch | Issue |
|---|---|---|---|
| US 6.0.2 - Read SAPAA Data Through the API With a Personal Access Token | 8 | `feat/api-access-tokens` | [#434](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/434) |
| US 6.0.3 - Read SAPAA Data From a Command-Line Tool | 5 | `feat/sapaa-cli` | [#435](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/435) |

**Tasks.**

| Story | Task |
|---|---|
| 6.0.2 | Migration: `api_tokens`, with only the SHA-256 hash of each token. RLS on and no policies, so only the server reads it. Green reviews it. |
| 6.0.2 | `/api/v1` auth: a bearer token is a read-only Admin caller. A token can only read (`GET`), and cannot read the `/me` routes. |
| 6.0.2 | `GET /api/v1/data/{dataset}`: an allowlist of datasets, page by page, JSON or CSV. |
| 6.0.2 | Admin page "API tokens": create (the token is shown once), list, revoke. |
| 6.0.2 | OpenAPI for the token routes and the data routes; the API guide (`docs/api-access.md`). |
| 6.0.3 | `webapp/public/cli/sapaa.mjs`: one file with no dependencies, served by the app, because the course repository is private. |
| Both | A success and a failure test for each AT, traceability rows, `docs/ui-design.md` for the admin page. |

**Status (November 7).** Both stories are built and tested, with a success and a failure test for
each AT ([traceability](traceability-matrix.md#6-data-and-places)). A security review and a code
review found a token could read people data through the admin inbox and the report routes. The fix:
a token reads only an allowlist of routes, the personal fields are `null`, hidden answers are not
sent, and the CSV export guards against spreadsheet formulas. The migration
`20261107000100_create_api_tokens.sql` must be run in the Supabase dashboard before the release, and
Green reviews it ([#436](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/436)). The Cypress spec is written but not run locally.
On November 20, 2026, Saumya checked the app database (`yizmvkfkgahyoqeznvki`): `api_tokens` exists with RLS
on, no policies and no `anon` or `authenticated` grants, and the deployed `/api/v1/data` answers an
unknown token with 401. Who first ran the file is not recorded. The Admin smoke test (create, read and
revoke a token) is still open.

**Open questions for Frank.** Who the two people are, and if SAPAA needs a data-sharing agreement.
If steward names, emails and phone numbers may be shared: the data routes leave out `people`,
`site_stewards` and the reporter of a site condition until Frank says yes. Production data or a
copy.

#### Proof of concept stories (draft plan)

At the October 30 meeting, Frank described the v4.0 proof of concept (PoC) for organizational
stewards. His document of November 1 is `docs/assets/SIR-SAPAA V4 PoC.pdf`. The stories are in
[PoC user stories](poc-backlog-polished.md). The [PoC backlog review](poc-backlog-review.md)
cuts or merges six stories and plans the 17 Must Have stories (64 points) for Sprint 4. The review
and its teams are a draft. On November 4, 2026, each PoC story got a GitHub issue (#388 to #404). The seven merged stories are closed.

| Story | Points | Owner (draft) | Status (November 6, 2026) |
|---|---|---|---|
| [US 8.0.2](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/388) - Add a site that is not in the government data | 2 | Saumya | Merged into `sprint-4` ([PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356)) |
| [US 8.0.3](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/389) - Upload a site boundary (GeoJSON or KML) | 5 | Saumya | Merged into `sprint-4` (PR #356) |
| [US 8.0.6](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/390) - Record fixed site assets | 3 | Zanab | Merged into `sprint-4` (PR #356) |
| [US 9.0.1](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/391) - Contact and emergency details | 3 | Alissa | Open issue moved to Sprint 5; prior status: November 14: code and mock tests ready on `feat/display-contact-and-emergency-details`; human review, T-shirt field setup and browser acceptance pending |
| [US 9.0.4](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/392) - Certification types | 3 | Chris | [PR #406](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/406) merged into `sprint-4` on November 10. [PR #511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) records a local role-picker check. The Sprint 5 issue remains open. |
| [US 9.0.6](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/393) - Upload my certificate | 3 | Alissa | Open issue moved to Sprint 5; prior status: In review on `feat/upload-and-accept-certificates` |
| [US 9.0.7](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/394) - Approve a certificate | 3 | Alissa | Open issue moved to Sprint 5; prior status: In review on `feat/upload-and-accept-certificates` |
| [US 10.0.1](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/395) - Standing work order | 3 | Abhinav | Merged in [PR #428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428); acceptance verification remains open. |
| [US 10.0.2](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/396) - Report a site condition with a pin and photo | 5 | Saumya | Merged into `sprint-4` (PR #356) |
| [US 10.0.3](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/397) - Review site conditions | 3 | Zanab | Merged into `sprint-4` (PR #356) |
| [US 10.0.4](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/398) - Create a work order | 3 | Zanab | Merged into `sprint-4` (PR #356) |
| [US 10.0.5](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/399) - Combine nearby conditions into one work order | 5 | Saumya | Merged into `sprint-4` (PR #356) |
| [US 11.0.1](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/400) - Schedule a work party | 5 | Jayden | Merged in [PR #484](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/484). AT1 to AT3 passed in local Chrome. The Sprint 5 issue still tracks PoC rollout. For [#677](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/677), local tests pass for the scheduling-access hint. Organization admin management, app-admin error wording and the work-order access decision remain open. |
| [US 11.0.2](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/401) - Sign up only for roles I am certified for | 5 | Chris | The eligibility checks merged on November 10 in [PR #408](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/408). Role sign-up merged on November 17 in [PR #511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511). Issue #401 closed on November 25. |
| [US 11.0.3](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/402) - Clock in and out on a work order | 5 | Abhinav | Merged in [PR #429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429); acceptance verification remains open. [#683](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/683) requires a person link before the clock starts. |
| [US 11.0.4](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/403) - Close a work order with an after photo | 5 | Jayden | The completion flow merged in [PR #496](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/496). AT1 to AT3 passed in local Chrome with admin confirmation and closure. The Sprint 5 issue remains open. |
| [US 13.0.1](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/404) - Volunteer hours report | 3 | Aaron | Merged in [PR #440](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/440); acceptance verification remains open. [#676](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/676) covers combining linked logins on the same order. |

| US 13.0.1 task | Status |
|---|---|
| Total completed time by person and work order. Show open clocks separately. | Implemented. |
| Add Run report, validate dates and show site names. | Implemented. |
| Verify AT1 to AT3 and update the report docs. | See the [traceability matrix](traceability-matrix.md). |

**Merged:** 10 stories, 37 of 64 points as of November 16. Seven browser checks remain open; US 11.0.3 AT2 depends on US 11.0.2. "Not started" means that no branch or PR exists.

**US 9.0.4 review fixes:** shared admin guard, all type and membership pages, shared focus tokens, inline duplicate errors, and membership audit fields are addressed. SQL application is separate from merge.

**US 9.0.4 tasks:** Assign organization admins and configure certificate types in the PoC database.
US 11.0.1 uses the types from the work order's organization in the role picker.
The Sprint 5 follow-up refreshes the picker when an admin adds a type and returns to the same
work order. The component test covers that path. The full browser check with synthetic
organizations remains open.

**US 9.0.6 — Upload my certificate.**
In review on `feat/upload-and-accept-certificates`.

| Task | Status |
| --- | --- |
| AT1: Upload PDF or image proof with issuer and dates; show Waiting for review | Implemented; success and failure tests passed |
| AT2: Save each renewal as a new entry and keep the earlier approval | Implemented; success and failure tests passed |
| AT3: Refuse expiry before issue and enforce the saved type's expiry rule | Implemented; valid and invalid date tests passed |
| Add private previews, downloads and confirmed deletion for owners and admins | Implemented; access, retry and keyboard tests passed |
| Link the local demo admin to Riverlot 56 | Implemented; local-only access checks passed |

**US 9.0.7 — Approve a certificate.** 
In review on `feat/upload-and-accept-certificates`.

| Task | Status |
| --- | --- |
| AT1: Save approval, reviewer, time and expiry in one database operation | Implemented; success, access refusal and repeat-decision tests passed |
| AT2: Require a rejection reason, show it to the owner and exclude rejected proof from eligibility | Implemented; success and failure tests passed |
| AT3: Block approval and name missing required expiry; allow optional expiry | Implemented; required and optional expiry tests passed |
| Share the review dialog between profiles and the organization review list | Implemented; component, keyboard and retry tests passed |
| Prevent conflicts between database test suites | One worker when local database tests are enabled; full suite passed |

**Validation for both stories:** 3,962 tests passed in 254 suites, including 251 database tests
and all 24 certificate database tests. None failed or skipped. Type check and lint on all 38
changed code files passed. API, component and database tests cover AT1 to AT3 of each story;
see the [traceability matrix](traceability-matrix.md#proof-of-concept-sprint-4).
**Release:** Apply the certificate migrations in the [documented dependency order](contributing.md#order):
create certificates (`20261114020000`), add review (`20261114030000`), then grant deletion
(`20261114040000`). Full work-party sign-up remains with US 11.0.2.

| US 11.0.1 task | Status |
|---|---|
| Schedule from the admin work order and show the party to approved volunteers. | Implemented on the feature branch. |
| Validate Edmonton time, First Aider spots, organization membership and certificate types. | API and component tests cover AT1 to AT3. |
| Store the Edmonton start date and keep work order pages usable before the work party schema is installed. | Implemented. API and local database tests cover the review changes. |
| Verify scheduling and role counts with the [work party migration](proposed-work-party-schema.md). | Local Chrome passed. Cypress spec registered for local CI. PoC rollout pending. |

**Earlier US 11.0.2 helper review:** The helper tests predate the sign-up flow.
`checkRoleCertifications` returns an explicit ineligible result for an invalid work-party date,
uses the pending/approved/rejected status union, and reports each missing name once.

**PR #511, merged November 17:** Sign-up refuses an assigned-only work order unless the caller's person is
on its assignment list. The database test covers an assigned and an unassigned volunteer. The
confirmation takes keyboard focus after React renders it. The work party lists read a PostgreSQL
count for each role and a separate read of the caller's rows, so a role with more than the
PostgREST row limit of 1,000 sign-ups keeps the correct open spots and held state.
The role sign-up database tests use the same loopback guard as the PDF job tests to reject
connection overrides before `psql` starts.

The type model follows [PR #406](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/406):
each named level is a separate `certification_types.id`, and its proposed `expiry_required`
column maps to `expiryRequired`. Each level requires its own certificate type. Certificate upload
and review come from US 9.0.6 and 9.0.7. Work party roles and scheduled capacity come from US 11.0.1.
The sign-up migration checks eligibility and remaining capacity in one transaction. Confirm the
work-party-date rule with the client as called for in the AT.

**Remaining US 11.0.2 tasks:** Record the release migration check and verify sign-up, a missing
certificate, two roles, a full role and one clock on the approved browser target.
[#401](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/401) stays open while
acceptance remains open. Track individual arrival details against T09 separately.

**Earlier US 11.0.4 prototype tasks (`feat/org-work`).** The implemented flows are on the current
branch. See the [acceptance matrix](traceability-matrix.md#sprint-4-and-sprint-5-acceptance-evidence) for remaining checks.

| Task | Status |
|---|---|
| Assign one or more people to an open order, or let a person pick up a public order | Implemented. The assignment search uses the admin People directory, not the members roster. |
| Report done with a task checklist, a note and a required after photo | Implemented. The photo must exist in storage. Clock-in is refused after a report until an admin reopens the order. |
| Admin confirms and closes; linked conditions become resolved with the photo; a close is blocked while a volunteer is clocked in | Implemented in one database transaction. The error names the people who are still clocked in, and a concurrent clock-in cannot pass the order lock. [#684](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/684) adds confirmation before the close request. |
| Reopen; remove a completed order while its recorded hours stay; filter by status and pickup | Implemented. Delete sets `deleted_at`; the time rows stay in the volunteer-hours report. |
| Edit an open order (title, where, target date, hours, skills, asset) | Implemented. The site, order type and linked tasks do not change. [#686](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/686) makes the target date optional when editing an education order. |
| Verify both checked tasks, report time, photo, closure and clock-out. | Local Chrome passed. Cypress spec registered for local CI. |

[PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) merged into `sprint-4`
on November 2 (MDT). Its first commit adds the shared PoC schema
(`webapp/supabase/migrations/20261102000000_create_poc_sites_assets_conditions.sql`) and the
`/api/v1` contract. Each story is one commit after it. The PR lists a success test and a failure
test for each AT (2189 Jest tests passed and 36 skipped). Gaps recorded at that point in planning:

- The PR has no human review on GitHub, only a Copilot comment. Green has not reviewed the schema.
- The migration is not applied in any database. A person runs it in the PoC Supabase project
  only, not in production.
- The PoC stories are not in the [traceability matrix](traceability-matrix.md) yet, and there
  are no Cypress tests for them.
- Teams B and C need a PoC environment with demo data. On November 6 this task moved from Chris to
  Aaron.

#### Current Sprint 4 tasks

This task section is separate from the [team canvas](teamwork.md#team-canvas). The [Sprint 4 issue
table](sprint-4-5-issues.md#sprint-4-issues) lists the recorded state, milestone, labels and
assignee for all 39 issues including the tasks in these groups.

| Work | Issue or evidence | November 17 status |
| --- | --- | --- |
| Steward and admin course stories and organization workflows | [Current story map](#current-story-map) and [Sprint 4 story register](sprint-4-5-issues.md#sprint-4-story-issues) | 14 pointed story issues closed. Role, browser and production evidence stays separate. |
| Person management, roster and contact details | [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443), [#361](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/361), [#391](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/391), [#500](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/500)–[#504](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/504) | Person implementation merged. The contact story closed in Sprint 5. Client review and the open person issues carry forward. |
| Map and report regressions, count, date and navigation consistency | [#331](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/331), [#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332), [#362](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/362), [#370](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/370), [#372](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/372), [#378](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/378), [#424](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/424) | Closed in Sprint 4. The map follow-up [#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329#issuecomment-7044907112) closed on November 20. |
| TA revisions and code sharing | [#377](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/377), [#368](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/368), [#371](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/371), [#373](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/373)–[#376](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/376), [#379](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/379), [#380](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/380) | Sprint 4 closed four feedback issues. Seven closed in Sprint 5 on November 17. Review quality remains open. See the [TA evidence](sprint-4-review.md#revisions-and-ta-feedback). |
| PDF export dialog and inspection submit feedback | [#366](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/366), [#422](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/422) and [PR #488](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/488) | Fixes merged. Verify the dialog and retry behavior on an approved browser target. See the [test plan](test-plan.md#november-17-execution-record). |
| Photo upload and dialog accessibility | [#413](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/413) and [PR #490](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/490) | Fixes merged. Screen reader, native file picker and real upload acceptance remain open. See the [UI design](ui-design.md#sprint-4-ux-and-accessibility-review). |
| Public docs and sprint submission | [Styled user manual](assets/sapaa-v2-user-manual-sprint-4.pdf), [review slides](assets/SAPAA%20Sprint%204%20Review%20Slides.pptx), [rubric review](sprint-4-review.md) | PDF was published on the docs site. The slides are an artifact, with no claim that the review or retrospective was held. |
| Latest CI, release and acceptance review | [Test Plan](test-plan.md#november-17-execution-record), [deployment](sapaa-dev-production-deployment.md#november-17-deployment-check) | Record CI by commit. Signed-in acceptance, release evidence and current promotion of the reviewed head remain open. |

#### Tasks as originally planned

The original task table below records statuses at its stated dates.

|Issue|Work|Points|Assignee|State|
|:---:|:---|:---:|:---:|:---:|
|[#383](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/383)|US 5.0.6: OAuth access-request form, the shared access schema, the callback gate, tests and docs|5|Abhinav|In review|
|[#395](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/395)|US 10.0.1: the standing inspection order type, the visit list on each standing order, tests and docs|3|Abhinav|In review|
|[#402](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/402)|US 11.0.3: the work order time entry table, the volunteer clock page, tests and docs|5|Abhinav|In review in PR #429; AT2 partial|
|[#306](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/306)|US 5.0.8: move the SIR-SAPAA terms and conditions into the access-request page|part of 5|Chris, Abhinav|Open|
|[#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329)|US 2.0.1 AT1: group sites without boundaries in the map list and search, open the site card, and link admins to KML import|-|Aaron|Implemented and tested on `fix/map-site-discovery`. [Frank's confirmation is pending](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329#issuecomment-6774290176).|
|[#330](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/330)|US 2.0.14: add a map legend for the site-type colors|-|Aaron|Implemented on `feat/map-site-type-legend`. Review pending.|
|[#331](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/331)|US 2.0.8 AT3: align the AT with View site & SIRs and test the report list|-|Aaron|Updated and tested on `fix/map-site-discovery`. [Popup link decision](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/331#issuecomment-6774205019).|
|[#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332)|US 1.0.3 AT1 and US 4.0.4 AT4: verify every profile history row and the saved edit in the report views and PDF exports|-|Aaron|Fixed and tested on `fix/organization-boundary-map`|
|[#364](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/364)|US 8.0.3 AT2: draw saved organization boundaries on the main Sites map|-|Aaron|Fix and regression tests on `fix/organization-boundary-map`|
|[#366](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/366)|Keep the PDF export dialog above Site page panels and the tab bar, with reachable footer buttons and keyboard support|-|Alissa|Implemented and tested on `fix/ux-bugs`. The component and local seed tests pass. A Chromium fixture with mocked PDF responses passes after the Strict Mode fix. All 7 local Cypress tests passed on November 11, 2026, before that fix. Cypress rerun and review are pending. Standalone bug fix; no new story ATs.|
|[#333](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/333)|US 2.0.12: ask Frank to confirm the priority formula|-|Zanab (Product Owner)|Open|
|[#334](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/334)|New story from Frank (October 23): last 5 GPX files of a site, tied to a visit|-|Zanab (Product Owner)|Open|
|[#335](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/335)|Remove the leftover `empty.md` and `mock_data.sqlite`|-|Zanab|Open|
|#368, #370 to #380|Sprint 3 TA feedback (see [Sprint 3 TA feedback and revisions](#sprint-3-ta-feedback-and-revisions))|-|Aaron, Alissa, Jayden, Abhinav, Zanab|Open|
|#409 to #426|Fixes from the November 6 system audit of `sprint-4` (17 checked findings; #426 lists the unchecked ones). The root cause of #358 is in a comment on #358.|-|Aaron, Alissa, Jayden, Abhinav, Zanab (#415 needs a repository admin)|#409 and #410 are implemented on the combined branch below. The other findings keep their own status.|
|[#409](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/409)|Refuse forged PDF jobs, use the service role for job creation, and check PDF and ZIP keys before signing.|-|PR pending|Committed on `fix/api-storage-security`, with #410 for one PR into `sprint-4`. Tests pass. PR, human review and production migration application remain open.|
|[#410](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/410)|Require approval, valid sizes and safe keys before homepage image signing. Set safe response headers on browser S3 URLs. Add failure tests and API docs.|-|PR pending|Committed on `fix/api-storage-security`, with #409 for one PR into `sprint-4`. Tests pass. Prior local browser checks are recorded in the traceability matrix. |
|[#414](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/414)|Use the workflow base URL in CI Cypress specs and check for fixed local origins in Jest|-|Aaron|Implemented. Review pending.|
|[#422](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/422)|Show submission failure feedback before rollback starts; keep answers and the draft and permit retry after cleanup|-|-|Implemented on `fix/ux-bugs`; six new failure cases and successful retry pass in Jest. Review and browser checks pending.|
|[#476](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/476)|F012: render the saved naturalness score in Reports > All for the Burtonsville Island NA and Sheep Creek NA reports|-|Abhinav|Implemented on `fix/f012-naturalness-in-all-summary`; Jest tests pass. The review fixes for malformed scores, duplicate answers and worded answers with leading text are in. Client retest is pending.|

|[#474](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/474)|F005: remove the phone field from registration, show Frank's profile guidance, and save the submitted name to the linked person|-|Abhinav|Implemented on `fix/f005-f010-registration-and-person-link`; Jest tests pass. The database test passes on a local database (reviewer run), including the duplicate-submit case. The name migration is applied with the release and is step 45 of the production runbook.|
|[#475](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/475)|F010: open the person profile linked to an account from account management|-|Abhinav|Implemented and tested on `fix/f005-f010-registration-and-person-link`. Client retest is pending.|

**US 11.0.3 review fixes (PR #429).**

| Task | State |
|---|---|
| Replace a cached clock and total with fresh data, with tests of the real cache hook | Fixed and tested |
| Read all pages of time entries, with tests past 1000 rows and a failed page read | Fixed and tested |
| Exclude archived and inactive sites from the order list and new clock-ins; keep the caller's clock-out API available | Fixed and tested |

The seven issues #329 to #335 were written on October 26 from the Sprint 3 review. Assignees marked "To confirm" are set at Sprint 4 planning (October 28). On November 3, 2026, all eight issues are open, and #331 to #335 have no assignee on GitHub. No minutes of the October 28 planning are in [Meeting Minutes](meeting-minutes.md).

**Sprint 3 follow-up in Sprint 4.** Issue #329 adds tests for the map with and without site boundaries. Issue #331 checks the popup destination and the site page's report list. Issue #332 adds coverage for US 1.0.3 AT1 across both profile history pages and for US 4.0.4 AT4 across the report views and exports. These follow-ups add no story points.

**US 2.0.4 follow-up ([#418](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/418), [PR #479](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/479)).** Count fix merged in PR #479. Completion follow-up implemented on `fix/complete-site-delete-impact`; pending review and deployment.

| Task | Status |
|---|---|
| Add counts for proof-of-concept records, including work order time entries | Implemented and tested |
| Show all counts and block confirmation when a count is missing in both delete dialogs | Implemented and tested |
| Ignore responses from closed dialogs and label the keyboard scroll region in the classic dialog | Implemented and tested |
| Verify that dependent records are removed, inspection records stay, and a failed delete rolls back | Tested in local PostgreSQL |
| Update the admin guide, design, migration instructions, and traceability matrix | Updated |
| Count all later work order descendants and distinct unshared photos | Implemented; local PostgreSQL and dialog tests pass |
| Queue photo cleanup with the database delete; retry storage failures after commit | Implemented; shared-reference, rollback and retry tests pass |
| Keep the existing government and organization boundary behavior | Retained as documented in #418 reviewer check |
| Map photo reuse and site-lock conflicts to actionable API errors | Implemented with real route-wrapper regression tests |
| Prevent the site/order lock cycle and test close/delete concurrency | Reproduced the deadlocks; added non-waiting locks and two-session PostgreSQL tests |
| Log cleanup failures and document private queue/helper grants | Implemented and tested |
| Give the migration a unique version across the open PRs | Renamed to `20261120180000_complete_site_delete_impact.sql` |
| Map site-lock conflicts while linking conditions to new work orders | Implemented; real API regression checks 409 and removal of the new order |
| Complete cleanup jobs for photos that must be retained | Implemented; mixed-batch and retry tests preserve shared photos |
| Clear the classic pending-cleanup notice after a completed retry | Implemented; failed and partial retry tests retain the notice |
| Review the new schema change and apply the migration before deploying the dialogs | Pending Green review and human application |

The snp05016 review follow-up passed 4,162 Jest tests (303 environment-guarded skips),
including 62 tests in the five focused suites. Type checking, ESLint, production build,
strict MkDocs and diagram checks passed. This follow-up changes no SQL; the PostgreSQL
suites were not rerun. Set-based reference checks and photo-path indexes remain later
optimization work, as the review notes.


PR #533 review verification: 4,156 Jest tests passed. The two focused local PostgreSQL suites
passed 42 checks, including the close/delete lock races and private queue grants. Both races
first reproduced PostgreSQL `40P01`; they now reject the writer with `PT409` while the site
delete commits and queues its photos. Type checking, ESLint, strict MkDocs and diagram checks
passed. Ordinary database cases roll back; the two-session cases clean up their committed
synthetic fixtures. Green review, manual migration application and browser checks remain open.


**Proposed story, not yet pointed.** On October 23 Frank asked for a new story (action 1 of [Meeting #11](meeting-minutes.md)): show only the last 5 GPX files of a site by default, with older ones on request, and tie each GPX upload to a site visit. It has no number, points or priority yet, and it is not in the totals above. It changes US 2.0.9 and US 2.0.1. Frank and the Sprint 4 Product Owner (Zanab) decide the points and the priority when Sprint 4 is planned.

The Sprint 4 story issues (#381 to #404) have the ATs from [User Stories](user-stories.md) or [PoC user stories](poc-backlog-polished.md), labels, the Sprint 4 milestone and an assignee. If Frank's other versions change the scope, the Product Owner updates the issues.

#### Go-live on SAPAA Dev (October 30 to November 3, 2026)

At the October 30 client meeting, Frank decided that the new user interface with the maps goes to
production (see [Meeting Minutes](meeting-minutes.md), October 30). The production app is SAPAA
Dev on Vercel (see the [production guide](sapaa-dev-production-deployment.md)). This work merged
into `main` directly, not through `sprint-4`. `sprint-4` got it by a merge from `main` on
November 2 (`a7d1fe1b`).

| PR | Work | State |
|---|---|---|
| [#344](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/344) | Add the new interface (`/v2`) and its `/api/v1` layer to `main`, with the fixes for Frank's V3 testing notes 01 to 09 | Merged into `main` on October 31 |
| [#342](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/342) | Week 9 client slides | Merged into `main` on October 31 |
| [#345](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/345) | After `prod` CI passes, copy the reviewed `main` commit to SAPAA-Dev `main`. Vercel stages the build, and Frank promotes it by hand. | Merged into `main` on October 31 |
| [#346](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/346) | Read the private course source in the release workflow, and document each release step | Merged into `main` on October 31 |
| [#347](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/347) | Run the release CI and the sync on the self-hosted runner on the team's Cybera instance | Merged into `main` on October 31 |
| [#348](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/348) | Record the first verified release at `719470e3` | Merged into `main` on October 31 |
| [#355](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/355) | Go-live fixes from Frank's email (#349 to #354): admin correction of historic reports, links in report values, saved visit dates, a Users link for admins, the steward selector on the site details and report owner reassignment | Merged into `main` on November 3 at `6d12532d` |

The task records are in
[V3 production feedback release](#v3-production-feedback-release-october-31-2026) and
[SAPAA Dev release pipeline](#sapaa-dev-release-pipeline-october-31-2026). Gaps:

- PRs #344 to #348 have a Copilot review only. No human approval is recorded on GitHub. PR #342
  has one approval (Abhinav).
- The go-live issues #349 to #354 have no milestone and no assignee.
- No GitHub release or tag was made for the go-live. The last release is `sprint-3`.

### Sprint 5

**Due December 1, 2026 at 20:00 Edmonton time. Code freeze November 29.** No `sprint-5` branch
was returned by the branch check on November 17. The `sprint-5` branch now exists, and Sprint 5
feature PRs target it. Issue milestones define the current plan.

#### User stories

The [Sprint 5 story list](user-stories-summaries.md#sprint-5) shows all 12 pointed issues with
their actual states. On November 27, eleven are closed (56 points) and one is open (5 points):
#385 (US 5.0.8). [Current velocity](#current-velocity)
reserves a nominal 55 points. Existing code and open issue status are recorded separately.
Confirm the smaller amount of work still needed for the merged stories before committing the sprint load.

#### Sprint 5 work order acceptance

| Work | Tracked work | Dependency or result |
| --- | --- | --- |
| Keep the In work order status tied to a work order | [#605 F64](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/605) | The condition review route rejects a direct change to this status. Local route and component tests cover the refusal, severity edits and the status filter. Merged in [PR #653](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/653). |
| Seed and verify work orders, conditions and completion photos | [#586](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/586), [US 10.0.1](user-stories.md#us-1001-standing-work-order-story-points-3), [US 10.0.4](user-stories.md#us-1004-create-a-work-order-story-points-3), [US 10.0.5](user-stories.md#us-1005-combine-nearby-conditions-into-one-work-order-story-points-5) and [US 11.0.4](poc-backlog-polished.md#us-1104-close-a-work-order-with-an-after-photo-story-points-5) | Jayden Ngo. Local seed and API checks passed on #535 and #542. The November 25 replay on #542 verified HTTP 409, both winning links, and an unchanged losing condition. Human browser checks and plan copy follow-up remain open. See the [execution record](sprint-5-qa-work-order-fixtures.md). |

#### Current Sprint 5 tasks

See the [Sprint 5 issue table](sprint-4-5-issues.md#sprint-5-issues) for title, state, labels,
milestone and assigned GitHub accounts. The proposed sequence below uses existing ownership and
does not assign new work.

| Work to plan | Tracked work | Dependency or result |
| --- | --- | --- |
| Retest site creation and name warnings | [#553](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/553) | [PR #568](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/568) corrected the ID conflict error and added the resync migration. [Local component tests](traceability-matrix.md#add-site-duplicate-key-error-553-and-security-pass-559) cover late name checks. Confirm the migration and retest a unique name, a duplicate and form stability on the approved QA target. |
| Include Sprint 5 models and API services in the UML diagrams | [#694](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/694) | [PR #717](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/717) updates both diagrams and their inventory checks. [Local checks passed](traceability-matrix.md#sprint-5-uml-models-and-services-694). Review and CI are pending. |
| Document how to add a site and link an organization | [F023a (#523)](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/523), [PR #540](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/540) | Merged; #523 is closed. The guide covers Admin access, organization selection and test database setup, and how to verify the saved link. Local checks passed. Review the guide in the handoff test environment. |
| Limit new and changed site names | [#689](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/689) | The admin forms and server actions use the organization site limit of 200 characters. [Local tests](traceability-matrix.md#site-name-length-689) cover the limit and continued edits to sites with longer existing names. Browser verification is pending. |
| Provision and verify the Sprint 5 QA environment | [#574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574) | Dedicated services and local isolation gate verified at `5e6009c`. Issue owner `jaydonos` needs the release owner to confirm the production alias in Vercel. See the [environment record](sprint-5-qa-environment.md#evidence-on-november-24-2026). |
| Verify sign-up, admin decisions and terms on a safe deployment | [#382](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/382), [#384](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/384), [#385](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/385), closed [#306](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/306) | Identify the promoted app SHA and approved synthetic accounts. Confirm the live terms content and data privacy separately. |
| Guide users to sign in after an email confirmation link fails | [#605 F44](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/605) | Merged in [PR #655](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/655). Route and component tests pass with mocked authentication. Browser verification remains open. |
| Prevent admins from removing their own approval and validate account roles | [#671](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/671) | The [local account tests](traceability-matrix.md#sprint-5-admin-accounts-qa-580) cover both account views and the server actions. Human browser checks remain open. |
| Make the full terms readable from Create Account | [#675](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/675) | The exact terms page can open before sign-in. Middleware and component checks passed locally. Browser verification is pending. |
| Verify the volunteer path and carry out browser checks | [#392](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/392), [#400](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/400), [#401](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/401), [#403](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/403), [#452](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/452)–[#458](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/458) | Retain the original #452 local result. Run the expanded site and remaining browser cases on disposable fixtures. The work order creation and combination specs are registered for the local job and need recorded results. Verify role sign-up, certificate rules and one clock on the approved target. |
| Seed and verify organization management and site creation (F023, F023a, US 8.0.2) | [#590](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/590), Jayden Ngo | [Isolated fixture and runbook](sprint-5-qa-organization-fixtures.md) ready. See [case results](traceability-matrix.md#sprint-5-organization-qa-590). The QA release owner must verify the promoted SHA includes [#541](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/541) and confirm both organization migrations are applied. Jayden Ngo owns the remaining S5-ODOC-06 decision. |
| Expose PDF export option and panel states | [F27 (#598)](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/598) | Added pressed and expanded states in the shared dialog. Merged in [PR #639](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/639). [Jest checks passed](traceability-matrix.md#pdf-export-option-states-f27). Screen-reader verification is pending. |
| Fix the five Sprint 5 accessibility findings | [#679](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/679) | The local [contrast and component checks](ui-design.md#sprint-5-accessibility-fixes-679) passed. Verify the focus ring and announcements in a browser with a screen reader. |
| Resume a saved Classic inspection draft on Sites or Reports | [#680](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/680), [PR #723](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/723) | In review. [Local Jest checks](traceability-matrix.md#resume-an-inspection-draft-680) cover both views, current-account and visible-site checks, and storage reads. Browser verification is pending. |
| Verify read-only data access and CLI | [#434](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/434)–[#436](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/436) | Confirm the migration and verify only with an authorized synthetic dataset and a pre-issued test token. |
| Show the linked member number in Admin Accounts | [#529](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/529) | Merged in [PR #539](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/539); #529 is closed. The account search shows the number and the empty state. See [acceptance evidence](traceability-matrix.md#member-number-in-admin-accounts-f010h). |
| Verify isolated API contracts and authorization | [#575](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/575), [QA results](sprint-5-qa-api-contracts.md) | November 24: token lifecycle, report-filter refusal, missing-site API, GPX reads and path refusals, and the PDF queue fix verified locally. Jayden Ngo coordinates the GPX copy correction in #534 and the remaining checks on the integrated QA build. |
| Return the right status for rejected API requests and failed reads | [#685](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/685) | Implementation ready for review. [Jest checks](traceability-matrix.md#api-response-statuses-685) cover export validation, job reads, photo edits and the typed JSON client. |
| Align OpenAPI errors and route coverage with `/api/v1` | [#693](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/693) | Implementation ready for review. [Jest checks](traceability-matrix.md#openapi-coverage-and-errors-693) verify route coverage and token/data error descriptions in `webapp/lib/swagger.ts`. |
| Finish person-management follow-ups and TA rechecks | [#361](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/361), [#376](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/376), [#413](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/413), [#500](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/500)–[#505](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/505) | Match test and client evidence to open issues and record the [remaining browser rechecks](sprint-4-review.md#revisions-and-ta-feedback). Confirm missing metadata in the [issue register](sprint-4-5-issues.md#proposed-issue-updates). |
| Read only pending logins on Manage | [#601](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/601) | Merged in [PR #640](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/640). Manage requests pending logins only. The [regression tests](traceability-matrix.md#manage-inbox-601) cover the reduced read, full inbox and access checks. |
| Page gallery, organization and work-order lists | [#678](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/678) | Implementation ready for review. The classic user report and admin homepage photo feeds use bounded pages. The dashboard requests counts. [Jest checks](traceability-matrix.md#list-paging-678) cover more than 1,000 rows, stable ordering and bounded queries. |
| Keep the saved photo open and require a new selection after losing access | [#691](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/691), [PR #716](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/716) | Review update. [V3-12 AT1 and AT2](traceability-matrix.md#v3-production-feedback-october-31-2026) cover saving, reload errors and retry on Photos and in Site history with mocked reads and writes. Browser verification is pending. The repository's Cypress tasks write to the shared production database. |
| Improve organization management and document the workflow | [#521](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/521), related [#523](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/523) | **Merged.** [PR #541](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/541) adds search, details, Super-User rename and guarded removal. #521 and #523 are closed. The guide walkthrough passed on the local demo build with stubbed APIs. Blocking removal while any link exists is the safe default until Frank confirms how to handle organizations linked to sites or people. Review the PoC migrations and check the workflow on the handoff build. Audit history is tracked in [#546](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/546). |
| Show membership terms status on You | [#526](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/526), [PR #543](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/543), [#626](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/626) | PR #543 merged. Jest covers refreshing the open page at the Edmonton year change. [PR #638](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/638) (open) tracks the separate clock mismatch. [PR #665](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/665) merged the year-change refresh. Client confirmation of repeat acceptance remains open in [#596](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/596). |
| Verify asset editing with disposable relationships | [#585](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/585), [#365](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/365) | [Candidate evidence and fixture instructions](sprint-5-qa-site-asset-fixtures.md) are available. The candidate run passed 13 of the 14 cases; S5-AST-04 is partial because cleared Name and Notes store as empty strings, not null. Jayden Ngo coordinates the integrated browser run and confirms the plan expectations with the organization owner. |
| Clear the linked person when the sheet closes and explain an empty active PDF selection | [#629](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/629) | Merged in [PR #642](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/642) and covered by [component tests](traceability-matrix.md#people-link-and-empty-pdf-selection-629). Browser verification is pending. |
| Require a choice when an admin adds or edits a Radio or Checkbox question | [#687](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/687) | [Local component tests](traceability-matrix.md#classic-form-editor-choice-validation-687) cover both forms. Browser verification is pending. |
| Field test, freeze, release and handover | [Field-test source](poc-source-register.md#panel-plan-and-schedule), [release plan](sapaa-dev-production-deployment.md), [review gaps](sprint-4-review.md#remaining-actions) | Both the field test and freeze are on November 29. Confirm time and order, review the recorded results and approve the release separately. No date, attendance or ownership is inferred. |
| Rehearse Sprint 5 schema changes and review transaction evidence | [#573](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/573) | Jayden Ngo. [Local migration evidence](sprint-5-migration-evidence.md). Release review and integrated browser verification remain open. |

The [interface wording checks](traceability-matrix.md#interface-wording-690) track
[#690](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/690). Component tests cover
sign-up, Manage, Organization and the classic Admin Sites count. Browser verification is pending.

#### F019a archive reason — November 23, 2026

Status: code and migration merged into `sprint-5` in [PR #556](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/556); #505 is closed. Not accepted or deployed.
The reason is optional, approved Admins can read it in Archived reports,
and other report actions are outside this change. Frank's confirmation remains pending.

| Task | Status |
| --- | --- |
| Add the optional field to both report archive dialogs | Implemented; local component tests pass |
| Send the verified author and reason through the archive transaction | Implemented; migration created; application pending |
| Read and show the saved reason, author and time | Implemented in both archive views; real database check pending |
| Add success, optional-empty, failure and access regression tests | 144 focused tests pass; full Jest passes 4,159 tests, with 289 database tests skipped; type check and changed-file lint pass |
| Update traceability, interface, user guide and UI design documents | Updated; documentation build passes |
| Check transaction rollback and direct database access | Pending migration application |
| Complete PR review, browser checks and Frank's retest | PR review complete. Browser checks and Frank's retest pending; no result supplied |

#### Issue #365 follow-up, November 20, 2026

The remaining implementation merged into `sprint-5` in [PR #535](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/535). The issue
stays open while browser verification is pending. PR #496 supplied the work order
close and reopen APIs, completion evidence and atomic condition resolution.

| Task | Status |
| --- | --- |
| Add the asset PATCH route and reuse create validation | Implemented with mocked route and server tests |
| Serialize parent edits and check cycles in `update_site_asset` | Implemented, local PostgreSQL checks include concurrent edits and rollback |
| Reuse the asset form for edits, with keyboard focus and error recovery | Implemented with mocked UI tests |
| Label every work order status and refresh affected views | Implemented with mocked UI tests |
| Extend asset browser acceptance cases | Written, human run pending |
| Apply `20261120200000_update_site_asset.sql` to the PoC target | Pending human rollout before deployment |
| Review, merge and deployed verification | Merged in [PR #535](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/535). Deployed verification pending |

Verification on November 20 used Node 22. Jest passed 253 suites and 4,191 tests, with 19 suites
and 300 tests skipped by the existing environment guards. The asset database suite passed all
11 checks on disposable PostgreSQL 18, including repeat application, rollback and concurrent
parent changes. Type checking, ESLint on the changed files and `mkdocs build --clean` passed.
The browser specs were written and were not run.

PR #535 review fixes keep unchanged edits open with **No changes to save**, clarify empty PATCH
validation, and add the [Sprint 5 draft release notes](sprint-5-release.md#migration-prerequisite)
with the migration prerequisite and missing-function diagnosis. Regression tests cover unchanged,
reverted and formatting-only edits. Existing closure and condition tests now include `#365 AT2`,
and the refresh test explains both organization and volunteer work-party cache keys.

The review pass ran 253 Jest suites with 4,195 passing tests and 301 environment-guarded skips.
All 12 local PostgreSQL checks passed. Type checking, ESLint on the changed files and the docs
build passed. Browser execution and deployed verification remain pending.

snp05016's review follow-up renames the asset migration to `20261120200000_update_site_asset.sql`,
updates the six repository references, and uses `FOR NO KEY UPDATE` for the site row lock.
The database suite now has 13 passing checks, including inserts during an edit and the existing
concurrent-parent cycle rejection. Its header records that the two-session checks leave the
function installed in the configured local database while cleaning up their site fixtures.

#### Profile save and reopen fix: November 24, 2026

Related acceptance tests: US 1.0.7 AT14 and US 9.0.1 AT2.
Branch: `fix/save-biography-edits-without-leaving-field`.
Status: mock tests and manual browser checks pass; merged in [PR #557](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/557). The fix is not released.

| Task | Status |
|---|---|
| Reproduce old biography and emergency contact values after Save and immediate reopen | Confirmed with a delayed profile read; a later save could write the old biography back |
| Keep both edit buttons disabled until the saved profile and custom fields finish loading | Implemented; a status message explains the wait |
| Test immediate save, Tab before save, a delayed read, a later save, failed saves and retry | Pass: 48 tests in the membership and cache hook suites |
| Keep the unsaved biography and emergency phone after a successful photo upload | Mock tests pass for a successful profile read, a failed read, a failed retry and a successful retry; manual browser checks pass |
| Address PR #557: keep the editor mounted when the profile read fails after a successful photo upload | Implemented; the error and retry control stay inside the editor. Retry only reads the profile and keeps the unsaved draft |
| Address review nits: keep the status live region mounted and move this section into the current Sprint 5 plan | Implemented |
| Known limit: a profile read that never settles keeps both buttons disabled. A bounded timeout in the shared cache hook is a follow-up, because it changes every reader | Not in this PR |
| Full web tests | Pass: 252 suites and 4,143 tests; 18 database suites and 289 tests skipped |
| Type check and lint for the changed web files | Pass |
| Documentation build | Pass: `mkdocs build --clean` |
| Manual browser checks for save, reopen and photo refresh failures | Pass: confirmed on November 24, 2026 |
| PR review | Complete; [PR #557](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/557) merged |

#### Site summary report reads (#605 F61)

The admin site list, archived site list and site details use the same bounded report read as the
online site list. Each site reads at most one report with an inspection date and one without.
[Local checks](traceability-matrix.md#site-summary-report-reads-605-f61) cover the request filters and
the displayed date. The [report count reconciliation](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/524)
is still open.

#### Site deletion acceptance (US 2.0.4)

| Task | Owner | Status |
| --- | --- | --- |
| Seed the full delete ledger and the photo cleanup variants | Jayden Ngo | Disposable database and Storage fixtures available. [Issue #583](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/583) |
| Recheck site deletion and cleanup on the integrated QA target | Jayden Ngo | Local evidence recorded. Integrated acceptance follows feature review and target verification. [Case results](traceability-matrix.md#sprint-5-site-deletion-qa-583), [PR #533](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/533) |

#### Deferred source-review work

The November 16 decision deferred these follow-ups to **Sprint 5**. This table records the remaining work after the November 17 merges.

| Deferred task | Related source or story |
| --- | --- |
| Combine People and login-approval entry points. Merged in PR #520; not yet browser-checked or accepted. | T01; US 1.0.7 follow-up |
| Verify merged role sign-up, capacity and multiple roles. Decide individual arrival details. | T09, [PR #511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) and US 11.0.2 |
| Define configurable order types | P02, P05; transcript order-type review |
| Add optional PoC preferences and Super-User visibility controls | T10 |
| Define and implement certificate equivalence and retirement controls | I04, P06; US 9.0.4 and 11.0.2 follow-ups |
| Resolve address and annual-terms differences, then update the affected implementation | T04, T05; membership-policy decisions remain open |
| Confirm and complete full photo history and member-card printing | S13, S14 |
| Confirm the CSV template scope and complete any required import support | T08 |
| Scope the missing inventories, obligation links, contact history, wildlife records, GIS export, and reports | I06–I10, P03, P07–P10, O01–O03 |
| Verify organization isolation, hosting regions, and backup/restore. Checked November 20, 2026: not met; see [section 11](sapaa-dev-production-deployment.md#11-data-location-organization-isolation-and-backups-g02-g05g07). | G02, G05–G07 |

Resolve the related client decisions before changing their data or access rules. Add the required
success/failure tests and documentation with each implementation. Owners and estimates are to be
assigned in Sprint 5 planning. Existing release checks and field-test attendance/time confirmation
retain their recorded status.

#### Account deletion results (#670)

The delete action distinguishes a missing account, a refusal, a server failure and an unconfirmed
result. [Admin Accounts checks](traceability-matrix.md#sprint-5-admin-accounts-qa-580) cover the
messages with mocked Auth responses. The team still needs to decide how volunteer certificates are
handled when an account is deleted.

#### Sprint 5 Admin Accounts verification

| Task | Owner | Status |
| --- | --- | --- |
| Guide applicants to recheck approval ([#674](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/674)) | See the issue | Both waiting views explain how to check later. Local Jest checks passed and `cypress/e2e/authorized_check.cy.ts` asserts the updated message. |
| Clarify the result after a verification email timeout ([#502](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/502), [#579](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/579)) | snp05016 | Merged in [PR #657](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/657). Local Jest tests cover a created account after an unconfirmed dispatch. External test inbox delivery, link verification and client retest are open. |
| Check initial password validation ([#688](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/688)) | — | In review in [PR #707](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/707). Local Jest checks the classic form and server action with mocked Auth. Repository rules exclude Cypress because its tasks can write to production. |
| Seed Admin Accounts and verify the linked-person and member-number cases ([#580](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/580), F010d and F010h) | Jayden Ngo | Disposable seed and [candidate evidence](sprint-5-qa-admin-accounts.md) recorded November 24. Repeat acceptance after #520 and #539 are available on the same verified QA build. |

[#669](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/669) adds a pre-delete warning for
the current rules in both account views. [Component tests](traceability-matrix.md#sprint-5-admin-accounts-qa-580)
cover the warning and cancellation with synthetic accounts. Browser verification and the team's
decision on which linked records to retain remain open.

-----

## Archive: Winter 2026 project plan (previous team)

The plan below belongs to the **Winter 2026** team (Jason Liang, Raiyana Rahman, Vishal Sivakumar,
Harveer Deol, Braden Woods, Akib Zaman Choudhury, Zoe Prefontaine). It is kept as the delivery
record for the code this project inherited. It is **not** the Fall 2026 plan and the names, dates
and story numbers in it refer to their work, not ours.

Their Sprint 1 roles were Scrum Master Jason Liang, Product Owners Harveer Deol and
Raiyana Rahman. Their story map is at `images/W26-SAPAA-Storymap.png` and their MURAL board is on
a workspace we do not have access to.

### Sprint 2
**Due:** *February 15, 2026*

#### User stories

|User Story|Story points|
|:---:|:---:|
|US 1.0.1 – Access Site Inspection Form on Web Application|3|
|US 1.0.2 – Add Personal Information to Site Inspection Form [Q11-Q14 + Q16 + Q24 - Section : WhoRYou]|1|
|US 1.0.3 - Liability Check [Q2 - Section : General]|1|
|US 1.0.4 - Have access to the Terms and Conditions of Inputting Information [Q3 - Section: The Fine Print Up Front]|1|
|US 1.0.5 - Add Details Regarding the Overview of my Visit [Q21, Q22, Q23, Q25 - Section : WhereRYou]|1|
|US 1.0.6 - Rank the Health of the Site [Q31-33 Section : Impression]|1|
|US 1.0.7 - Add Details Regarding How the Trip Went [Q41 - 43 - Section : How Visit]|1|
|US 1.0.8 - Address What Amenities are in the Site [Q51 : Section - Be There]|1|
|US 1.0.9 - Designation as a Protected Site [Q55 - Section : Be There]|1|
|US 1.0.10 - Indicate submissions to iNaturalist [Q53 - Section : Be There, Q68]|1|
|US 1.0.11 - Address details of Landscape changes [Q54 - Section : Be There]|2|
|US 1.0.12 - Address any Biological Observations that are in the Site [Q52 - Section : Be There, Q68]|1|
|US 1.0.13 - Address Any Human Disturbances - Section 8 [Q61 - Q66 - Section : Not There]|1|
|US 1.0.14 - Add Other Comments [Q56, Q67, Q74, Q82]|2|
|US 1.0.15 - Inform SAPAA of Any Restorative Work that Needs to be Done / Was Done [Q71, Q72 - Section : 2B Done]|2|
|US 1.0.23 - Non-Public Information [Q73, Q83]|2|
|US 1.0.26 - Persist Site Inspection Form Draft|5|
|US 1.0.27 - Enforce Required Questions on Site Inspection Form|3|
|US 1.0.28 - Autofill Applicable Form Questions|3|
|TASK 1.0.29 - Refactor the Database Schema and Produce an Updated ER Diagram|N/A|

**Sprint Velocity:** 33

#### Tasks

|Task|Related US|Assignee|Due|
|:---:|:---:|:---:|:---:|
|Build the Site Inspection Form entry point|US 1.0.1|Vishal, Jason, Raiyana|Feb 7th|
|Refactor the Database Schema|TASK 1.0.29|Raiyana, Zoe|Feb 7th|
|Understand previous team's implementation to repurpose for our schema|US 1.0.1|Vishal, Harveer, Jason, Braden|Feb 7th|
|Produce an Updated ER Diagram|TASK 1.0.29|Raiyana|Feb 7th|
|Add the liability check and access gate|US 1.0.3|Harveer|Feb 8th|
|Add the Terms & Conditions acceptance flow|US 6B.01|Harveer|Feb 8th|
|Create the personal information section|US 1.0.2|Braden|Feb 11th|
|Create the visit overview and site selection section|US 1.0.5|Vishal|Feb 11th|
|Add the non‑public information fields|US 1.0.23|Harveer|Feb 11th|
|Develop the site health and impression section|US 1.0.6|Zoe|Feb 11th|
|Develop the trip details and visit reasoning section|US 1.0.7|Braden|Feb 11th|
|Add the landscape change reporting fields|US 1.0.11|Braden|Feb 11th|
|Add the biological observations section|US 1.0.12|Jason|Feb 11th|
|Add the human disturbances reporting section|US 1.0.13|Zoe|Feb 11th|
|Create the amenities and ease‑of‑use section|US 1.0.8|Akib|Feb 11th|
|Create the protected site designation section|US 1.0.9|Akib|Feb 11th|
|Add the iNaturalist submission indicator|US 1.0.10|Akib|Feb 11th|
|Add the additional comments and free‑text section|US 1.0.14|Vishal, Raiyana|Feb 11th|
|Add the restoration actions and stewardship section|US 1.0.15|Zoe|Feb 12th|
|Persist Site Inspection Form Draft|US 1.0.26|Jason, Raiyana|Feb 12th|
|Enforce Required Questions on Site Inspection Form|US 1.0.27|Jason, Akib|Feb 12th|
|Autofill Applicable Form Questions|US 1.0.28|Zoe|Feb 12th|
|Assemble all sections into a unified form schema|All US|Everyone|Feb 14th|
|Finalize the submission flow and validation logic|All US|Everyone|Feb 14th|
|Write acceptance tests|All US|Everyone|Feb 14th|
|Update documentation|Documentation|Everyone|Feb 14th|

### Sprint 3
**Due:** *March 8, 2026*

#### User stories

|User Story|Story points|
|:---:|:---:|
|US 1.0.16 – Add Any Photography Captured During Visit|5|
|US 1.0.17 – (Admin) Add Questions Site Inspections Form|3|
|US 1.0.18 – Adding Image Identifier|2|
|US 1.0.19 - Admin Viewing Images and Metadata|2|
|US 1.0.22 – (User) Edit My Site Inspections Form|5|
|US 1.0.24 – Modify my Site Inspections Form Questions|8|
|US 1.0.25 – Hide a Site Inspections Form Questions|3|
|US 2.0.1 – Manage the uploading and storing of site inspection images|8|
|US 2.0.2 – Image Metadata|2|
|US 2.0.3 – Gallery View|3|
|TASK 2.0.6 - Refactor Report Rendering to Use Updated Database Schema|N/A|

**Sprint Velocity:** 41

#### Tasks

|Task|Related US|Assignee|Due|
|:---:|:---:|:---:|:---:|
|Setup AWS account with client|All US|Harveer|Feb 20th|
|Setup developer email for vercel with client|All US|Harveer|Feb 20th|
|Add any photography captured during visit|US 1.0.16|Raiyana|Feb 25th|
|Allow admin to add Questions Site Inspections Form|US 1.0.17|Braden|Feb 27th|
|Adding Image Identifier to the inspection form|US 1.0.18|Raiyana, Zoe|Feb 27th|
|Add a dashboard for admin to view images and metadata|US 1.0.19|Raiyana|Mar 3rd|
|Add the ability to edit previous site inspections forms for users|US 1.0.22|Vishal|Mar 3rd|
|Let admin modify the site inspections form questions|US 1.0.24|Braden, Jason|Mar 3rd|
|Add ability to hide site inspection form questions|US 1.0.25|Braden, Jason|Mar 5th|
|Manage the uploading and storing of site inspection images onto S3|US 2.0.1|Raiyana, Harveer|Mar 5th|
|Image Metadata|US 2.0.2|Raiyana, Akib|Mar 5th|
|Gallery View|US 2.0.3|Raiyana, Akib|Mar 5th|
|Refactor Report Rendering to Use Updated Database Schema|TASK 2.0.6|Vishal|Mar 7th|
|Finalize the submission flow and validation logic|All US|Everyone|Mar 7th|
|Write acceptance tests|All US|Everyone|Mar 7th|
|Update documentation|Documentation|Everyone|Mar 8th|



### Sprint 4
**Due:** *March 22, 2026*

#### User stories

|User Story|Story points|
|:---:|:---:|
|US 1.0.30 – Rich Text Formatting for Form Description Fields|3|
|US 2.0.7 – Admin Management of Media Files|13|
|US 2.0.8 – User Upload of Standalone Site Images|8|
|US 4.0.1 – PDF Generation of SIR's|8|
|US 4.0.3 – Update Site Profile of a Particular Site|3|
|US 4.0.4 – Disable Site Profile of a Particular Site|3|
|US 5.0.1 - Admin Approval of Users|5|

**Sprint Velocity:** 43

#### Tasks

|Task|Related US|Assignee|Due|
|:---:|:---:|:---:|:---:|
|Rich Text Editor|US 1.0.30|Akib, Braden|Mar 11th|
|Admin Management of Media Files|US 2.0.7|Jason, Raiyana, Zoe|Mar 12th|
|Enable user upload of standalone site images|US 2.0.8|Raiyana, Vishal|Mar 13th|
|PDF generation|US 4.0.1|Braden, Vishal, Jason|Mar 15th|
|Update existing site profiles|US 4.0.3|Braden, Jason|Mar 17th|
|Disable site profiles as needed|US 4.0.4|Braden, Jason|Mar 19th|
|Admin Approval of Users|US 5.0.1|Harveer|Mar 19th|
|Finalize Sprint 4 acceptance tests|All US|Everyone|Mar 21st|
|Update documentation|Documentation|Everyone|Mar 22nd|

### Sprint 5
**Due:** *March 31, 2026*

#### User stories

|User Story|Story points|
|:---:|:---:|
|US 1.0.20 - Admin Editing Image Metadata|3|
|US 2.0.4 - Offline Image Viewing|5|
|US 2.0.9 – Homescreen Gallery View|5|
|US 3.0.1 - Access the mobile version of the Site Inspection Form|5|
|US 3.0.2 - Offline Data Syncing|8|
|US 5.0.2 – Sign Out Feature|2|
|TASK 6.0.1 – Web Application Responsiveness|N/A|
|TASK 6.0.2 – Front-End Error Handling & Validation|N/A|
|TASK 6.0.3 – Inspection Fields Integration|N/A|

**Sprint Velocity:** 28

#### Tasks

|Task|Related US|Assignee|Due|
|:---:|:---:|:---:|:---:|
|Homescreen Gallery View|US 2.0.9|Vishal|Mar 25th|
|Web Application Responsiveness|TASK 6.0.1|Raiyana|Mar 26th|
|Sign out feature|US 5.0.2|Harveer|Mar 27th|
|Inspection Fields Integration|TASK 6.0.3|Akib, Jason|Mar 27th|
|Front-End Error Handling & Validation|TASK 6.0.2|Akib|Mar 28th|
|Deployment Instructions|Documentation|Harveer, Raiyana|Mar 29th|
|Job Description|Documentation|Braden, Vishal|Mar 29th|
|User manual|Documentation|Braden|Mar 30th|
|Admin manual|Documentation|Braden, Jason|Mar 30th|
|UI Consistency|All US|Everyone|Mar 30th|
|Finalize Sprint 5 acceptance tests|All US|Everyone|Mar 30th|
|Project Portal Upload|Documentation|Harveer|Mar 29th|
|Finalize documentation|Documentation|Everyone|Mar 31st|


## V3 production feedback release — October 31, 2026

Owner for this fix set: Tars, at the user's request. The independent code/security reviewer
approved the implementation after the photo owner lazy-loading guard was corrected. Human
acceptance remains with the SAPAA team. No new issue or pull request was opened.

| Task | Status | Evidence |
| --- | --- | --- |
| Default A–Z, quick sort, and Z–A in list and map | Implemented; automated checks passed | V3-01, V3-02, V3-03, V3-05 in the traceability matrix |
| Clear carried filters and center map filter dialogs | Implemented; automated checks passed | V3-06, V3-07 |
| Admin corrections to incomplete historic reports | Implemented; mocked checks | V3-04; owner and approval guards retained |
| Keep saved report values and visit date | Implemented; mocked checks | V3-09; no edit autofill |
| Open content links separately | Checked and email/phone URL handling corrected | V3-08 |
| Copy shared fields across a photo batch | Implemented; mocked checks | V3-10; explicit button, captions stay separate |
| Show missing required fields | Implemented; mocked checks | V3-11; text and invalid state |
| Edit photo fields as owner/admin | Implemented; mocked checks | V3-12; Delete remains admin-only |
| Restore photo loading against current production schema | Deployed and real images read | `bfba34f9`; removed nonexistent photo-table `created_at` projection |
| Deployment guide with verified database usernames and screenshots | Written; documentation build checked | [Production guide](sapaa-dev-production-deployment.md) |

The release does not change production data as a test. In particular, the example Dussault Lake
email correction in the client's note is a reproduction case. The implementation permits that
correction; the release check does not change the saved report. Real uploads, imports, and field
acceptance on physical devices remain team checks.

## SAPAA Dev release pipeline — October 31, 2026

Owner: Tars, at the user's request. Design approved by the user: course prod, successful CI, SAPAA-Dev main, staged Vercel build, and manual Vercel promotion.

| Task | Status |
| --- | --- |
| Copy course main to SAPAA-Dev main | Verified at f5843c5d; same commit, history retained |
| Deploy SAPAA-Dev main to stable Vercel app | Ready deployment H8mg9EMYMCyTbf4XE9qoEfwpsbAZ with stable domain verified |
| Set Vercel manual release gate | Saved and verified; branch main, automatic domain assignment disabled |
| Sync workflow and local success/failure tests | Implemented; shell tests and actionlint passed |
| Restricted GitHub App and course Actions credentials | Installed on the one deployment repository; App authentication and scope verified; encrypted secret and App ID saved; temporary key removed |
| Workflow review and merge | PR #345 merged at 38cbeee6; independent review approved |
| Private source checkout and detailed screenshot guide | PR #346 merged at 8bba6f08; source tests and actionlint passed |
| Release runner | Hosted CI run 41249841693 blocked by account billing before tests. Owner selected runner CI on Cybera; PR #347 merged at 719470e3 |
| Real prod-branch pipeline run | Prod CI 41250170369 and automatic sync 41251999586 passed; SAPAA-Dev main equals 719470e3; Vercel build completed |
| New stable production promotion | Verified in Brave: DoNvxUMvkCSk8XhUy6XUA6Zvykfu, Ready / Production Current, Source main at 719470e3, stable domain assigned |
| Read-only production checks | Map tiles/pins, 270 sites A–Z, expand/global zoom, and real S3 photo pixels loaded |

See the [production guide](sapaa-dev-production-deployment.md) for the release procedure. The first full CI → sync → Vercel build → manual promotion cycle was verified at 719470e3. Every later release needs its own source and domain checks.


## Go-live email fixes — November 1, 2026

Owner: Tars, at the user's request. Issues were created before code changes. This is a
review branch based on current `main`; it does not deploy or change production records.
The older `sprint-4` branch does not contain the current v2 interface.

| Issue | Task | Status |
| --- | --- | --- |
| [#349](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/349) | Keep the admin exception for incomplete history in the report API as well as the shared editor | Implemented; local checks recorded in the PR |
| [#350](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/350) | Render links in report values and notes through the existing safe link component | Implemented; local checks recorded in the PR |
| [#351](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/351) | Verify saved visit dates and blank historic dates remain unchanged | Existing form fix verified; API regression coverage added |
| [#352](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/352) | Add a visible Users link for admins | Implemented; local checks recorded in the PR |
| [#353](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/353) | Open the existing steward selector directly from site details | Implemented; local checks recorded in the PR |
| [#354](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/354) | Add explicit report owner selection with server checks | Implemented; local checks recorded in the PR |

Human review and acceptance remain pending. Cypress is not run because repository rules
prohibit it. No account email, steward assignment, or report owner was changed in production.
Steward retirement and historical assignment rules remain future scope in #353.

Local validation: 2,070 Jest tests passed and 36 were skipped. TypeScript and lint on the
changed files passed. The documentation build passed. An independent code and security
review found no blockers. Its focus-return suggestion was fixed and has an interaction test.

### US 9.0.1 progress: November 14, 2026

Owner: Alissa, PoC Team B. Sprint 4. Must Have. 3 points.
Code freeze: November 15, 2026. Release: November 17, 2026.

| Task | Status |
|---|---|
| Show saved contact and emergency details on You | Code ready |
| Display name in Edit profile | Existing form; T-shirt size is the only new form field |
| Add T-shirt size through the existing custom fields | SQL file ready; human setup pending |
| Test edits, stored values after reopening, failed saves and invalid email | Mock success and failure cases pass for AT1 to AT3 |
| Type check and lint for the changed web files | Pass |
| Full web tests | Pass: 231 suites, 3,601 tests; 16 database suites and 225 tests skipped |
| Profile and membership checks after the final editor change | Pass: 6 suites, 230 tests |
| Documentation build | Pass: `mkdocs build --clean` |
| Human review and browser AT1 to AT3 | Pending; story is not done |

Cypress was not added or run because `AGENTS.md` prohibits it. The test paths are in the
[traceability matrix](traceability-matrix.md#us-901-contact-and-emergency-details-november-14-2026).

Validation used `env -u SUPABASE_LOCAL_URL npm test -- --runInBand --watchman=false` in
`webapp/`. The local database suites were skipped. The full suite needed permission to start
its local HTTP test server after the sandbox refused that access. Type check used
`npx tsc --noEmit`; lint used `npx eslint` with the changed TypeScript files. No production
data was read or changed.

## GPX tracks by visit and latest five — issue #334, November 20, 2026

Owner: Abhinav. Branch `feat/gpx-track-visits` from `sprint-5`. The story number, points and
priority are not assigned; the Product Owner still owns that work.

| Task | Status | Evidence |
|---|---|---|
| Add a nullable visit link to `gpx_tracks`, an index and drop the old browser insert policy | SQL file ready; human applies it | `webapp/supabase/migrations/20261120190000_link_gpx_tracks_to_visits.sql` |
| Require a current active visit of the same site for each new upload | Implemented; Jest pass | `utils/gpx-track-actions.ts`, `lib/api/v1/server/tracks.ts`, `__tests__/lib/gpx-track-actions.test.ts` |
| Read the visit with the service role on the v2 list, as the classic page does | Implemented; Jest pass | `lib/api/v1/server/tracks.ts`, `__tests__/app/api/v1/tracks.test.ts` |
| Add the visit list API and return the visit with each track | Implemented; Jest pass | `app/api/v1/sites/[slug]/tracks/visits/route.ts`, `__tests__/app/api/v1/tracks.test.ts` |
| Show the latest five tracks and reveal older files on request in both site pages | Implemented; Jest pass | `app/v2/_components/site/GpxTracks.tsx`, `components/GpxTrackUpload.tsx`, component tests |
| Keep the report read rules on the visit details, check the site in the shared visit action, and reset the dialog on Escape | Implemented; Jest pass | `lib/api/v1/server/tracks.ts`, `utils/supabase/tracks.ts`, `components/GpxTrackUpload.tsx`, `__tests__/app/api/v1/tracks.test.ts`, `__tests__/components/queries.gpxTracks.test.ts`, `__tests__/components/GpxTrackUpload.test.tsx` |
| Record the API, UI, traceability and project tasks | Updated | `api-documentation.md`, `ui-design.md`, `traceability-matrix.md`, this section |
| Human review, migration, browser use and client acceptance | Pending; story is not done | No Cypress test: the page needs seeded visits and agent Cypress runs are prohibited. Mocked React tests cover the controls. |

Both site pages use the same rule: a new upload needs a visit, and the list starts with the latest
five. The server checks the visit again, because the service role bypasses RLS. The migration is
not applied to production by this branch. Existing tracks keep `form_response_id = null` and are
labelled "No visit recorded". Deleting a report keeps its tracks and clears the link.

The service role reads the visit, so both readers drop the visit details of an archived report
for a steward; an admin still gets them. `getSiteVisits` applies the same site visibility rule
as the API route, because the classic page calls it directly. Escape closes the dialog with the
same reset as the Close button.

The new-inspection follow-up for [#627](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/627)
refreshes GPX visits after a successful submission. Component tests cover publishing and
rollback. Report edits, archive actions and work-order deletion are tracked in
[PR #638](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/638).

### Return to a saved area

The shared map panel opens a saved area using its bounds and zoom range while the map is open
([#552](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/552)).
[Component tests](traceability-matrix.md#saved-map-areas-552) cover opening the area and a failed fit.
[Offline startup](winter-handoff.md#part-3-offline-map-reopen) remains winter work.

### Shared GPX access and map performance

The access refactor covers the shared role, site and visit checks in [#636](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/636).
[Acceptance checks](traceability-matrix.md#gpx-access-checks-636) record the behavior.
The map now reads the stored line `gpx_tracks.map_line` (`20261128120000_store_gpx_map_line.sql`). An upload saves it, and the first map load stores it for an older track, so each file is parsed once. The migration needs Green schema review and a human application before deploy.
