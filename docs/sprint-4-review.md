# Sprint 4 review

**November 17, 2026 (Edmonton time).** This follow-up covers `sprint-4` through
[`9da2055`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/commit/9da2055f86a10c7ce8cc7b30e1fa0add2a79312a).
It compares the six intervening commits with the [previous documentation review](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/commit/6554459017fb545cf6222636738677ce9abc46b7).

## Changes since 6554459

| Merged change | Verified in the follow-up | Open check |
| --- | --- | --- |
| Applicant status and site activation, [#508](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/508) and [#509](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/509) | Route, component and local database-task guard tests passed. An approved browser session can open a retained active inspection from a deactivated site. The report view stays excluded from ordinary site discovery. | Run the expanded browser checks with the disposable seed. |
| Work orders, parties, dashboard and SIR PDFs, [#510](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/510) | Updated Jest assertions passed. Party scheduling and completion specs are in the local CI list. | Capture current browser results and field-test acceptance. |
| Certified role sign-up, [#511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) | UI, API and isolated PostgreSQL cases passed, including certificate refusals, two roles sharing one clock, and two volunteers contesting the last spot. #401 remains open. | Confirm the PoC migration, browser acceptance and the client rule for certificate validity on the party date. Individual arrival details remain a separate T09 follow-up. |
| Client terms and outstanding acceptance cases, [#512](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/512) | Isolated PostgreSQL confirmed the client terms publication and stale-version refusal, access decisions and the GoA staff and Invited guest access cases. Local Jest also passed for the new profile, report and photo checks. | Verify the live terms version and permitted role flows on the approved target. |
| Organization sites, boundaries, assets and conditions, [#513](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/513) | The five local specs are present and registered. The original organization site cases passed earlier on the seed. | Run the expanded cases, including the boundary rerun. The work order creation and combination specs have no local workflow registration yet. |

## Rubric checklist

| Requirement | Result | Evidence and remaining work |
| --- | --- | --- |
| Current story map, plan and velocity for Sprints 4 and 5 | Verified in docs | The map distinguishes work that merged, closed issues and deferred client scope. Sprint 4 closed 55 story points. Sprint 5 has 26 open against a 55-point forecast based on seven members and two working weeks. Confirm availability and estimate the unpointed work before committing. [Map and velocity](project-management.md#current-story-map) |
| Sprint 4 tasks apart from the team canvas and Sprint 5 tasks | Verified in docs | Both task sections link to 39 Sprint 4 issues and 63 Sprint 5 issues with their actual state, milestone, labels and assignees. Missing metadata and candidate tickets are listed for review. The GitHub Project board was unavailable to this credential, which lacks `read:project`. [Sprint 4 tasks](project-management.md#current-sprint-4-tasks), [Sprint 5 tasks](project-management.md#current-sprint-5-tasks), [issue register](sprint-4-5-issues.md) |
| Revisions from the previous sprint and TA feedback | Partial | Four feedback issues closed in Sprint 4 and seven closed in Sprint 5. The review checklist issue remains open. The team's register records the feedback. The original grading artifact and Discord contrast examples were unavailable. [Revisions](#revisions-and-ta-feedback) |
| Codebase and teamwork compared with Sprint 3 | Verified comparison, evidence gaps | The code and PR history show shared components, domain query modules and changes to review coverage. Full CI passed at `6554459`. The current head passed local type check and lint. The retrospective and final Sprint 5 commitments remain open. [Codebase](#codebase), [teamwork](#teamwork) |
| Target-audience fit, UI consistency and accessibility | Partial | The source review covers all ten Nielsen heuristics, exact WCAG contrast samples and a recovery-field boundary below `3:1`. Keyboard, touch, zoom, assistive technology and field checks remain open. [UX review](ui-design.md#sprint-4-ux-and-accessibility-review) |
| Story acceptance tests, success and ordinary failure, UI and API | Verified matrix, partial execution | The index links 27 story workflows and their numbered ATs to available tests and names gaps. Local Jest passed 4,132 tests at `9da2055`, with 289 skipped. Three separate isolated PostgreSQL suites passed 41 cases. The remaining DB suites and deployed browser coverage are open. [Matrix](traceability-matrix.md#sprint-4-and-sprint-5-acceptance-evidence), [execution record](test-plan.md#november-17-execution-record) |
| Non-local production-like acceptance | Partial | SAPAA Dev served the public pages and refused the tested signed-out protected requests. The stable deploy revision and migrations still need confirmation. Signed-in user, admin and write checks require authorized synthetic fixtures on an approved target. [Deployment check](sapaa-dev-production-deployment.md#november-17-deployment-check), [acceptance plan](test-plan.md#deployed-acceptance-plan) |
| At least one self-hosted runner and all workflow jobs use it | Partial | Successful runs show a self-hosted runner executed repository jobs. All 13 tracked jobs select `self-hosted`. Three GitHub-managed workflows ran on hosted infrastructure. Current runner status requires admin access. [Runner audit](#workflow-and-runner-audit) |
| Sprint deliverables | Partial | The [styled PDF manual](assets/sapaa-v2-user-manual-sprint-4.pdf) is in the previous publication commit `adfc0e2` and is on [GitHub Pages](https://ualberta-cmput401.github.io/F26project-SAPAA/assets/sapaa-v2-user-manual-sprint-4.pdf). The [Sprint 4 slides](assets/SAPAA%20Sprint%204%20Review%20Slides.pptx) and November 13 speaker notes exist. The GitHub release list still ends at `sprint-3`. A Sprint 4 release and retrospective were unverified. [Release list](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/releases) |

## Revisions and TA feedback

The dated [team feedback register](project-management.md#sprint-3-ta-feedback-and-revisions) and
[Sprint 3 release checks](sprint-3-release.md#ta-feedback-addressed) record the team's account of
TA feedback. The linked issues show the work tracked from it. Verify changes against the original
rubric comments and the contrast list referenced in #368 when they are available. Frank's
November 16 annotations have their own [client source register](poc-source-register.md).

| Feedback | Evidence in Sprint 4 | State and next check |
| --- | --- | --- |
| Inconsistent report count names and dates | [#370](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/370) records the naming changes and [#372](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/372) records the shared date format. The UI design describes the scope of each count. | Both closed in Sprint 4. Compare counts with the same site and date fixtures on the deployed app. |
| Primary action styles and repeated hex colours | [#371](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/371) and [#380](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/380) have the shared button and token changes in [PR #481](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/481) and [PR #507](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/507). | Both closed in Sprint 5. Check submit, hover and focus in both themes and link the actual result. |
| Report edit labels, pagination and account sort | [PR #485](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/485) standardizes **Edit report**. [PR #486](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/486) adds paging and report list controls. [PR #464](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/464) combines account filter and sort. | [#373](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/373), [#374](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/374) and [#375](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/375) closed in Sprint 5. Check keyboard, empty results and filtered paging with a steward and an admin. |
| Text and control contrast | V2 issue [#368](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/368) closed in Sprint 5. The [measurements](ui-design.md#representative-colour-contrast) include `1.21:1` for the classic recovery field border against white and passing sample v2 pairs. | Obtain the TA's original list and use the proposed recovery follow-up for the separate low-contrast boundary. |
| Duplicate site details and back navigation | [#377](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/377) links [PR #439](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/439) for shared site content. [#378](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/378) links [PR #450](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/450) for shared navigation. | Both closed in Sprint 4. Confirm role differences and Back on the approved browser target. |
| One large query module | [PR #507](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/507) merged the domain split described below. Its full GitHub CI run passed. | [#379](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/379) closed in Sprint 5. Link the CI result and verify integration with any remaining feature branches. |
| Review quality and uneven work distribution | The November 6 plan spreads pointed work across three mini-teams. [PR #494](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/494) adds the review checklist. The [review counts](teamwork.md#sprint-4-contributions) show concentrated review coverage. | [#376](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/376) is open. Confirm two distinct team approvals and record the actual review notes at the next retrospective. |

## Codebase

Sprint 3 delivered the map, GPX, offline areas, report edits and password recovery. The archived
release record includes some real local browser and database results. In Sprint 4, site detail
and back navigation gained shared code, the `/api/v1` and v2 paths gained organization and
People features, and the report controls gained paging and common labels. The Sprint 4 local
Jest count is 4,132 passing tests compared with 1,900 in the full Sprint 3 run. Both reviews
have separate local database evidence. The Sprint 4 follow-up ran the three suites in the test
record with isolated fixtures. [Sprint 3 acceptance](sprint-3-release.md#acceptance-evidence),
[Sprint 4 acceptance](test-plan.md#november-17-execution-record).

`webapp/utils/supabase/queries.ts` had 2,235 lines at the Sprint 3 `main` integration `0915e6a`,
then 2,583 at `adfc0e2`. It is 122 lines at `563d031` after the query split. The old module
re-exports calls while domain files own forms, media, reports, sites, statistics, tracks and users.
The compatibility test checks exported identities and success and error paths. It passed in the
local Jest run at `9da2055`. #507 also records Node 22 in `.nvmrc`. CI at `6554459` passed type check,
production build and lint. At the follow-up, full CI for `9da2055` was queued. Release migrations and integration with
outstanding branches still need a check. [Query refactor](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/507),
[query test evidence](traceability-matrix.md#query-module-split-379).

## Teamwork

The November 6 plan records three mini-teams, building on two in Sprint 3. There are 60 merged
PRs into Sprint 4 compared with 28 into Sprint 3. Of the Sprint 4 PRs, 34 record fewer than two
distinct team approvals before merge. The records show the review actions in GitHub and cannot
measure offline review or the quality of a decision. Sprint 4 has review slides and speaker
notes. A completed retrospective, actual attendance and accepted Sprint 5 availability and
owners still need a team record. [Team canvas and role rotation](teamwork.md#team-canvas),
[contribution comparison](teamwork.md#sprint-4-contributions).

## Workflow and runner audit

All workflow YAML files tracked under `.github/workflows` at `9da2055` were checked. Every
job below specifies `runs-on: self-hosted`.

| Tracked workflow | Jobs |
| --- | ---: |
| CI | 3 |
| Diagram SVG check | 1 |
| Diagrams | 2 |
| E2E | 1 |
| Deploy GitHub Pages (MkDocs) | 1 |
| PR checks | 2 |
| PR labels | 1 |
| Reviewer gate | 1 |
| Stage SAPAA Dev release | 1 |
| **Total** | **13** |

GitHub's records show that the three CI jobs for `6554459` passed on runner ID `21` with
the `self-hosted` label on November 17. The runner also executed the earlier local Cypress
run at `896f542`. The repository runner API returned HTTP 404 again, so present online or
idle status needs direct confirmation. CI at `9da2055` was queued at the follow-up.
[Passing CI](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44164137655),
[local E2E job](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/43502270803),
[reviewed head CI](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44202275407),
[runner API permissions](https://docs.github.com/en/rest/actions/self-hosted-runners#list-self-hosted-runners-for-a-repository).

The Actions inventory also lists three workflows managed by GitHub. The existing `gh-pages`
publication triggered **pages-build-deployment**, whose three jobs ran on `ubuntu-latest`.
Copilot PR review ran on `ubuntu-latest`, and Copilot cloud agent ran on GitHub's `ubuntu-cca`
infrastructure. The requirement is met by tracked job configuration only. It remains open if
the rubric includes all workflows displayed in Actions. [Pages run](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/44149175183),
[Copilot review run](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/37404436994),
[Copilot agent run](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/37371471879).

**Proposed follow-up for an authorized repository owner.** Check **Settings → Actions → Runners**
and capture runner status and the time. Confirm whether the rubric includes Pages and Copilot. If
it includes Pages and the owner approves the change, switch the publishing source to **GitHub Actions**.
Keep MkDocs build and Pages deploy jobs on `self-hosted`. Replace the branch publication step with
`actions/configure-pages`, `actions/upload-pages-artifact` for the built `site` directory and
`actions/deploy-pages` in the `github-pages` environment. Give the build `contents: read` and the
deploy job `pages: write` and `id-token: write`. Preserve the site URL, include any approval required
by the environment, and check the published PDF and workflow job labels after deployment. Record
the TA's decision on the hosted Copilot jobs before changing their configuration.
[GitHub publishing source instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Remaining actions

1. Confirm the stable app's source SHA and migrations. Identify an approved non-local target with
   synthetic accounts. Use its read-only cases first. Run write cases with an isolated database,
   storage and mailbox. Keep the shared Cypress profile and recovery cases out of production. Record successes and refusals per AT. [Acceptance plan](test-plan.md#deployed-acceptance-plan)
2. Record a full CI result for the release SHA and obtain a
   runner health record. Resolve the scope of the hosted workflows and decide any approved Pages change. [Runner audit](#workflow-and-runner-audit)
3. Obtain the original TA feedback and compare the open fixes in a browser. Record the recovery
   boundary, keyboard and mobile results with the existing issues. [TA follow-up](#revisions-and-ta-feedback)
4. Reconcile the issue register with the GitHub Project board using authorized access. Confirm
   missing labels, owners and acceptance evidence, and re-estimate remaining work on merged stories.
   [Proposed issue updates](sprint-4-5-issues.md#proposed-issue-updates)
5. Record the Sprint 4 review and retrospective, confirm the November 29 field-test timing relative
   to the freeze, and complete a separate release review before making any publication or release.
   [Sprint 5 tasks](project-management.md#current-sprint-5-tasks)

### Browser test follow-up — November 17, 2026

The original US 8.0.2 browser cases passed 3/3 on the disposable local stack in
[run 43502270803](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/43502270803), source `896f542`. #452 is complete for that revision. The boundary
spec failed before its new-site heading, and #453–#458 remain open. Merged PR #513
adds asset, condition-reporting and condition-review specs and expands site and boundary cases.
The new cases still need a browser run. This local evidence does not close the deployed acceptance
requirement. The [matrix](traceability-matrix.md#browser-acceptance-follow-up-november-17-2026)
and [test plan](test-plan.md#local-poc-browser-follow-up-november-17-2026) give the exact scope.
