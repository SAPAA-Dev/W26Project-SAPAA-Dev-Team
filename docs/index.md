# SAPAA Documentation, Fall 2026

This site has the documents for the Fall 2026 CMPUT 401 project for the Stewards of Alberta's Protected Areas
Association (SAPAA). The app is SIR (Site Inspection Report). Stewards use it to inspect protected areas, and
admins use it to manage sites, stewards and reports.

## Current status

* Sprint 1, Sprint 2 and Sprint 3 are released. The Sprint 3 release record is in [Sprint 3 release checks](sprint-3-release.md).
* The v2 user interface and the site maps are live on SAPAA Dev. See [SAPAA Dev production deployment](sapaa-dev-production-deployment.md).
* Sprint 4 is in progress. It includes the go-live fixes from the client's feedback and a proof of concept
  for organization stewards. See [Project Management](project-management.md).

## Use the app

Read the [User Guide](user-guide/index.md) for step-by-step instructions with screenshots:

* [Steward guide](user-guide/steward.md)
* [Admin guide](user-guide/admin.md)
* [Proof of concept guide](user-guide/proof-of-concept.md)

## Requirements

* [Project Overview](project-overview.md): the mission, the users, the scope and the goals.
* [User Stories](user-stories.md) and [User Story Summaries](user-stories-summaries.md): the features and their acceptance tests.
* [Proof of concept backlog](poc-backlog-polished.md) and [Proof of concept backlog review](poc-backlog-review.md): the v4.0 stories and the Sprint 4 plan for them.

## Design

* [Software Design](software-design.md): the architecture, the data model, the diagrams and the tech stack.
* [User Model](user-model.md): the roles and the permissions.
* [UI/UX Design](ui-design.md): the screens, the usability heuristics, the colour contrast and the keyboard use.
* [API Documentation](api-documentation.md): the REST API and the server actions.
* [Wireframes](interactive-wireframe/index.md): the low-fidelity mock-up. A static image is also available: [Wireframe image](wireframe-F26.png).

## Development and release

* [Contributing](contributing.md): set up the project, branches, commits, reviews, tests and migrations.
* [SAPAA Dev production deployment](sapaa-dev-production-deployment.md): the production environment and the release pipeline.
* [Sprint 3 release checks](sprint-3-release.md) and [Branch Integration Audit](branch-integration-audit.md): release records.
* [Test Plan](test-plan.md) and [Traceability Matrix](traceability-matrix.md): what we test, and which test covers each acceptance test.

## Planning and team

* [Project Management](project-management.md): the sprint plans, the task status and the points.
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

Team members add a row for each other AI tool that they use.
