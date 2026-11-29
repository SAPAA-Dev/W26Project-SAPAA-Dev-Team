# Job Documentation

This page gives the Fall 2026 job description for a SAPAA maintainer. The Winter 2026 description
stays below as history.

## Software Developer and Maintainer (Fall 2026)

### About SAPAA

SAPAA is the Stewards of Alberta's Protected Areas Association. Volunteer stewards visit protected
areas and file inspection reports. Admins review the reports and manage the data. The application
stores sites, inspection reports, photos, GPX tracks, site conditions, assets and work orders. It
shows the sites on a map. It gives admins and stewards separate roles.

The main application is a Next.js web app in `webapp/`. It uses Supabase Postgres, AWS S3 and
GitHub Actions.
The repository also holds StewardLog, an Expo mobile app in `FNR/`. Confirm with the client whether
the mobile app is in the supported scope.

The client may hire a developer to install, maintain and extend the application after the student
teams finish.

### Role summary

The maintainer keeps the application running and makes controlled changes. The work includes
installation, operations, bug fixes and new features. The maintainer works with the client and the
documents in this repository.

### Responsibilities

- Install and configure the web app on Vercel, the database on Supabase, the file storage on AWS S3
  and the CI/CD workflows on GitHub Actions.
- Apply database migrations. Keep the row level security (RLS) policies correct.
- Monitor the deployment. Investigate and fix bugs in the web app, the API and the mobile app.
- Build new features from the client's requirements. Write the tests and the documentation with the
  code.
- Review pull requests. Keep the branch, commit and review rules in `docs/contributing.md`.
- Keep the dependencies, the Node.js version and the CI workflows current.
- Keep the release pipeline and the rollback steps in working order.
- Write and update the user guides for admins and stewards.

### Required skills

- Next.js (App Router) and React with TypeScript.
- PostgreSQL. You can write SQL, design tables and use row level security.
- Database migrations and schema changes on a live system.
- Git, branches, pull requests and code review.
- CI/CD with GitHub Actions. The workflows run on Node.js 22 on a self-hosted runner.
- Automated tests with Jest and React Testing Library.
- Server-side JavaScript and TypeScript. You can debug server actions, API routes and sessions.
- Clear technical writing in English.

### Nice-to-have skills

- Supabase: auth, storage, RLS and the admin APIs.
- AWS S3 and IAM policies.
- Tailwind CSS and MUI.
- MapLibre, Leaflet, Protomaps and geospatial files (GPX, KML and GeoJSON).
- Expo and React Native for the mobile app.
- Cypress end-to-end tests.
- Accessibility to WCAG 2.2 AA. Keyboard and screen reader checks.
- MkDocs and Markdown documentation.
- PDF generation with `@react-pdf/renderer`.

### Access and starting documents

The start contact arranges these accounts and access. The owner of each item grants it:

| Access | Who grants it |
| --- | --- |
| Course GitHub repository `UAlberta-CMPUT401/F26project-SAPAA` | The CMPUT 401 course staff |
| Deployment GitHub repository `SAPAA-Dev/W26Project-SAPAA-Dev-Team` | The `SAPAA-Dev` organization owner |
| Vercel project `sapaa-devs-projects/w26-project-sapaa-dev-team` and the production domain | The `sapaa-devs-projects` Vercel team owner |
| Supabase organization `CMPUT401 SAPAA` and the Proof of Concept project | The Supabase organization owner |
| AWS account and the S3 bucket | The SAPAA development team's AWS account owner |
| Self-hosted GitHub Actions runner | The Cybera account owner at SAPAA |
| Course GitHub Actions variables and secrets (`SAPAA_RELEASE_APP_ID` and `SAPAA_RELEASE_APP_KEY`) | A course repository administrator or the `SAPAA-Dev` account owner |

Start with these documents:

| Document | Purpose |
| --- | --- |
| [Deployment manual](Deployment-manual.md) | Install the web app, Supabase and S3. Deploy to Vercel. |
| [SAPAA-Dev production deployment](sapaa-dev-production-deployment.md) | Accounts, release pipeline, rollback and recovery. |
| [AWS architecture](aws-architecture.md) | The S3 bucket, the PDF exports and the other file storage. |
| [Contributing guide](contributing.md) | Branch names, commit messages, pull requests and review rules. |
| [API documentation](api-documentation.md) | The REST API and the server actions. |
| [User guide](user-guide/index.md) | The admin and steward guides. |
| [StewardLog user manual](FNR-user-manual.md) | The mobile app, if it is in scope. |
| [`.agents/rules/security.md`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/main/.agents/rules/security.md) | Secrets, the service-role key and authorization. |
| [`.agents/rules/database.md`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/main/.agents/rules/database.md) | The schema split and the migration rules. |

### Engagement

The client will confirm the start date, the hours and the contract terms.

## Winter 2026 description (history)

The Winter 2026 description is a PDF:
[SAPAA - Software Developer Job Description](assets/SAPAA%20-%20Software%20Developer%20Job%20Description.pdf).
It stays for reference. Do not use it for a new hire.
