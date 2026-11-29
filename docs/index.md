# SAPAA Documentation, Fall 2026

This site has the documents for the Fall 2026 CMPUT 401 project for the Stewards of Alberta's Protected Areas
Association (SAPAA). The app is SIR (Site Inspection Report). Stewards use it to inspect protected areas, and
admins use it to manage sites, stewards and reports.

## Current status

* Sprints 1 to 4 are released. The latest release record is [Sprint 4 release checks](sprint-4-release.md).
* Sprint 5 was merged into `main` on November 26, 2026 (PR #618). Fixes continue on `sprint-5`. The Sprint 5
  tag, the production migrations and the promotion are not done yet. See the
  [Sprint 5 draft release notes](sprint-5-release.md).
* Course `prod` is still at the Sprint 4 commit `eb8dd203`. SAPAA Dev responds to public page requests and
  redirects signed-out visitors away from protected pages. See the
  [deployment check](sapaa-dev-production-deployment.md#november-17-deployment-check).
* The [Sprint 4 review](sprint-4-review.md) records the proof of concept, go-live changes, rubric evidence
  and remaining release checks. The [Sprint 5 plan](project-management.md#current-sprint-5-tasks) links to active issues.
* The [Winter team handoff](winter-handoff.md) is the starting point for the next team.

## Use the app

Download the [SAPAA v2 User Manual (Sprint 4 PDF)](assets/sapaa-v2-user-manual-sprint-4.pdf) for
illustrated instructions for members, stewards and admins.

Read the [User Guide](user-guide/index.md) for step-by-step instructions with screenshots:

* [Getting started](user-guide/getting-started.md): the first steps for a new user.
* [The SAPAA App Guide (PDF)](assets/sapaa-app-guide.pdf): the complete guide in one document, for every reader.
* [Screen reference](user-guide/screen-reference.md): each screen of the app, with a screenshot.
* [Steward guide](user-guide/steward.md)
* [Admin guide](user-guide/admin.md)
* [Proof of concept guide](user-guide/proof-of-concept.md)

## Requirements

* [Project Overview](project-overview.md): the mission, the users, the scope and the goals.
* [User Stories](user-stories.md) and [User Story Summaries](user-stories-summaries.md): the features and their acceptance tests.
* [Proof of concept backlog](poc-backlog-polished.md) and [Proof of concept backlog review](poc-backlog-review.md): the v4.0 stories and the Sprint 4 plan for them.

## Design

* [Software Design](software-design.md): the architecture, the data model, the diagrams and the tech stack.
* [Architecture Decisions](architecture-decisions.md): the record of the main design decisions and their reasons.
* Schema designs: [certification types](proposed-certification-schema.md) (US 9.0.4),
  [work parties](proposed-work-party-schema.md) (US 11.0.1) and the [access terms contract](proposed-access-terms-contract.md) (US 5.0.8).
* [User Model](user-model.md): the roles and the permissions.
* [UI/UX Design](ui-design.md): the screens, the usability heuristics, the colour contrast and the keyboard use.
* [API Documentation](api-documentation.md): the REST API and the server actions.
* [Wireframes](interactive-wireframe/index.md): the low-fidelity mock-up. A static image is also available: [Wireframe image](wireframe-F26.png).

## Development and release

* [Contributing](contributing.md): set up the project, branches, commits, reviews, tests and migrations.
* [SAPAA Dev production deployment](sapaa-dev-production-deployment.md): the runbook for the production environment, the release pipeline and rollback.
* [Sprint 5 draft release notes](sprint-5-release.md), [Sprint 4 release checks](sprint-4-release.md), [Sprint 3 release checks](sprint-3-release.md) and [Branch Integration Audit](branch-integration-audit.md): release records.
* [Test Plan](test-plan.md) and [Traceability Matrix](traceability-matrix.md): what we test, and which test covers each acceptance test.
* [Sprint 5 QA test plan](sprint-5-qa-test-plan.md) and [Sprint 5 QA environment](sprint-5-qa-environment.md): the Sprint 5 checks, fixtures and evidence.

## Planning and team

* [Project Management](project-management.md): the sprint plans, the task status and the points.
* [Sprint 4 and 5 Issue Register](sprint-4-5-issues.md) records issue metadata and proposed follow-ups.
* [Issues Backlog](issues.md): the open work.
* [Teamwork](teamwork.md): the team canvas, the Scrum roles for each sprint and the Belbin team roles.
* [Meeting Minutes](meeting-minutes.md): the notes from the team meetings and the client meetings.

## Archive

Pages from the Winter 2026 and Fall 2025 teams are in the "Archive (inherited)" section of the navigation. We keep them for reference only.

## Use of AI

The team members plan, direct, review, and own the work on this site. We use AI tools to check our work, to draft
text and diagram changes, to make repetitive changes, and to do routine tasks, so that we save time. We do not use AI to
complete a task without review. A team member reads and checks each AI change before it is
committed, and each pull request needs the approval of two team members.

| Entity | Resource | Subject | Date |
|---|---|---|---|
| Anthropic | Claude (Claude Code), model Claude Opus 5.5 | Checking documents against the course rubric and the user stories, formatting and consistency fixes, diagram edits, and GitHub issue creation for Sprint 1 and Sprint 2 | September 2026 |
| Anthropic | Claude (Claude Code), model Claude Opus 5.5 | Documentation refresh against the code and GitHub, meeting minutes from transcripts, and user guide screenshots taken from a local copy of the app with demo data | November 2026 |
| OpenAI | ChatGPT (Codex) | Drafting and formatting the Sprint 4 SAPAA v2 user manual PDF and checking the Sprint 4 and 5 plans and test evidence | November 2026 |

Team members add a row for each other AI tool that they use.
