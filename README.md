# SAPAA Project (Fall 2026)

This repository contains the Fall 2026 CMPUT 401 project for the Stewards of Alberta's Protected Areas Association (SAPAA).

SAPAA stewards are volunteers. They visit about 270 protected areas in Alberta and file a Site Inspection Report (SIR)
after each visit. The SAPAA Stewards web application (also SIR-SAPAA) replaces the manual handling of these reports.
Stewards fill in reports, attach photos, find sites on a map and upload GPX tracks. Admins approve accounts, manage
sites and the inspection form, and export the report data. The StewardLog mobile application in `FNR/` shows site data
and keeps an offline copy of it.

## Links

| What | Where |
| --- | --- |
| Documentation site | <https://ualberta-cmput401.github.io/F26project-SAPAA/> |
| Production web application (SAPAA Dev) | <https://w26-project-sapaa-dev-team.vercel.app> |
| User guide | [docs/user-guide/index.md](docs/user-guide/index.md) |
| Project overview and current status | [docs/project-overview.md](docs/project-overview.md) |
| User stories | [docs/user-stories.md](docs/user-stories.md) |
| Project management (sprints, tasks, status) | [docs/project-management.md](docs/project-management.md) |
| Software design | [docs/software-design.md](docs/software-design.md) |
| API documentation | [docs/api-documentation.md](docs/api-documentation.md) |
| Contributing (branches, commits, CI, migrations) | [docs/contributing.md](docs/contributing.md) |
| Production deployment and releases | [docs/sapaa-dev-production-deployment.md](docs/sapaa-dev-production-deployment.md) |
| Test plan and traceability | [docs/test-plan.md](docs/test-plan.md), [docs/traceability-matrix.md](docs/traceability-matrix.md) |
| Teamwork and meeting minutes | [docs/teamwork.md](docs/teamwork.md), [docs/meeting-minutes.md](docs/meeting-minutes.md) |
| Proof of concept (v4.0) backlog | [docs/poc-backlog-polished.md](docs/poc-backlog-polished.md), [docs/poc-backlog-review.md](docs/poc-backlog-review.md) |

The production website changes only after a release. The release steps are in the production deployment guide.

## Repository map

| Path | Contents |
| --- | --- |
| `webapp/` | The web application: Next.js, Supabase and AWS S3. See [webapp/README.md](webapp/README.md). |
| `webapp/app/v2/` | The current user interface (sites, map, reports, photos, profile, admin accounts and the proof of concept pages in `v2/org/`). |
| `webapp/app/api/v1/` | The REST API that the `v2` pages use. |
| `webapp/supabase/migrations/` | The database schema, as SQL migrations. |
| `webapp/scripts/` | Local development scripts: local Supabase, local S3, seed data. |
| `FNR/` | The StewardLog mobile application (Expo, React Native). |
| `docs/` | The documentation site (MkDocs). `mkdocs.yml` is the navigation. |
| `tools/diagrams/` | The generator for the ER and class diagrams in `docs/assets/` and `docs/images/`. |
| `.github/workflows/` | CI, PR checks, E2E, diagrams, the documentation site and the release sync. |
| `.githooks/` | The local `commit-msg` hook. CI runs the same hook. |
| `internal/` | Files that are not published on the documentation site. |
| `AGENTS.md` | Rules for AI coding agents in this repository. |

## Quick start (web application)

You need Node.js 22 and Docker.

```bash
cd webapp
npm install
npm run dev
```

`npm run dev` starts a local Supabase and a local S3 (LocalStack), applies the migrations, loads the seed data and
creates a seed admin and a seed steward. Then it starts the app on <http://localhost:3000>. Sign in at `/login`.
[webapp/README.md](webapp/README.md) gives the seed accounts, the other scripts and the test commands.

Run the checks before you push:

```bash
cd webapp
npx tsc --noEmit
npm run test:ci
npm run lint -- --max-warnings 0 --ignore-pattern 'coverage/**'
```

Read [docs/contributing.md](docs/contributing.md) before your first commit.
