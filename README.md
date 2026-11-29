# SAPAA Project (Fall 2026)

This repository contains the Fall 2026 CMPUT 401 project for the Stewards of Alberta's Protected Areas Association (SAPAA).

SAPAA stewards are volunteers. They visit about 270 protected areas in Alberta and file a Site Inspection Report (SIR)
after each visit. Before this project, SAPAA handled these reports by hand. The SAPAA Stewards web application
(also SIR-SAPAA) keeps the reports, the sites and the volunteer records in one place.

* **Stewards** find sites on a map, fill in reports, attach photos, link GPX tracks to a visit and see their
  activity points and membership.
* **Admins** approve accounts and access requests, manage people and memberships, edit sites and site priority
  scores, edit the inspection form, archive reports with a reason, and export reports as PDF, CSV or a ZIP file.
* **Organization tools** (the v4.0 proof of concept, `/v2/org`) add organizations, site assets, site conditions,
  work orders, work parties, certificates and volunteer hours. They run only on a separate PoC database.

The StewardLog mobile application in `FNR/` shows site data and keeps an offline copy of it.

## Quick start (web application)

You need Node.js 22 (the root `.nvmrc`) and Docker. Docker must run before you start.

```bash
cd webapp
npm install
npm run dev
```

`npm run dev` starts a local Supabase and a local S3 (LocalStack), applies the migrations, loads the seed data and
creates a seed admin and a seed steward. Then it starts the app on <http://localhost:3000>. Sign in at `/login` with
`admin@example.com` or `user@example.com`. The first run downloads the Docker images, so it takes longer than the
next runs. [webapp/README.md](webapp/README.md) gives the seed password, the other scripts and the test commands.

## Configuration

`npm run dev` sets the local values itself. You need a `webapp/.env.local` file (copy `webapp/.env.example`) only to
run against a hosted Supabase project or to build for production.

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase public key (row level security applies) |
| `SUPABASE_SECRET` | Supabase server key. Server only. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET_NAME` | S3 storage for inspection photos |
| `NEXT_PUBLIC_PROTOMAPS_API_KEY` | Map tiles. Set it before the build. |
| `SITE_URL` (optional) | Public origin for the sign-in callback redirect. Not used by `next dev`. |

[webapp/README.md](webapp/README.md#environment-variables) tells where each value comes from and which ones are
optional.

## Use the app

| What | Where |
| --- | --- |
| Getting started | [docs/user-guide/getting-started.md](docs/user-guide/getting-started.md) |
| The SAPAA App Guide (PDF, for every reader) | [docs/assets/sapaa-app-guide.pdf](docs/assets/sapaa-app-guide.pdf) ([source](docs/sapaa-guide/sapaa-guide.md), [build](tools/sapaa-guide/README.md)) |
| User guide (steward, admin, proof of concept) | [docs/user-guide/index.md](docs/user-guide/index.md) |
| Screen reference (every screen, with screenshots) | [docs/user-guide/screen-reference.md](docs/user-guide/screen-reference.md) |
| Production web application (SAPAA Dev) | <https://w26-project-sapaa-dev-team.vercel.app> |
| Documentation site | <https://ualberta-cmput401.github.io/F26project-SAPAA/> |

The production website changes only after a release. The release steps are in the
[production deployment runbook](docs/sapaa-dev-production-deployment.md).

## Project documents

| What | Where |
| --- | --- |
| Project overview and current status | [docs/project-overview.md](docs/project-overview.md) |
| User stories | [docs/user-stories.md](docs/user-stories.md) |
| Project management (sprints, tasks, status) | [docs/project-management.md](docs/project-management.md) |
| Software design and architecture decisions | [docs/software-design.md](docs/software-design.md), [docs/architecture-decisions.md](docs/architecture-decisions.md) |
| API documentation | [docs/api-documentation.md](docs/api-documentation.md) |
| Production deployment and releases | [docs/sapaa-dev-production-deployment.md](docs/sapaa-dev-production-deployment.md) |
| Sprint 5 release notes | [docs/sprint-5-release.md](docs/sprint-5-release.md) |
| Test plan and traceability | [docs/test-plan.md](docs/test-plan.md), [docs/traceability-matrix.md](docs/traceability-matrix.md) |
| Teamwork and meeting minutes | [docs/teamwork.md](docs/teamwork.md), [docs/meeting-minutes.md](docs/meeting-minutes.md) |
| Proof of concept (v4.0) backlog | [docs/poc-backlog-polished.md](docs/poc-backlog-polished.md), [docs/poc-backlog-review.md](docs/poc-backlog-review.md) |
| Handoff to the next team | [docs/winter-handoff.md](docs/winter-handoff.md) |

## Repository map

| Path | Contents |
| --- | --- |
| `webapp/` | The web application: Next.js, Supabase and AWS S3. See [webapp/README.md](webapp/README.md). |
| `webapp/app/v2/` | The current user interface (sites, map, reports, photos, profile, members, admin and the proof of concept pages in `v2/org/`). |
| `webapp/app/api/v1/` | The REST API that the `v2` pages use. |
| `webapp/supabase/migrations/` | The database schema, as SQL migrations. |
| `webapp/scripts/` | Local development scripts: local Supabase, local S3, seed data and the Sprint 5 QA environment. |
| `FNR/` | The StewardLog mobile application (Expo 54, React Native 0.81). |
| `docs/` | The documentation site (MkDocs). `mkdocs.yml` is the navigation. |
| `tools/diagrams/` | The generator for the ER and class diagrams in `docs/assets/` and `docs/images/`. |
| `.github/workflows/` | CI, PR checks, E2E, diagrams, the documentation site and the release sync. |
| `.githooks/` | The local `commit-msg` hook. CI runs the same hook. |
| `internal/` | Files that are not published on the documentation site. |
| `AGENTS.md` | Rules for AI coding agents in this repository. |

## Contributing

Run the checks before you push:

```bash
cd webapp
npx tsc --noEmit
npm run test:ci
npm run lint -- --max-warnings 0 --ignore-pattern 'coverage/**'
```

Read [docs/contributing.md](docs/contributing.md) before your first commit. It gives the branch model, the commit
message format, the review rules and the order of the production database migrations.
