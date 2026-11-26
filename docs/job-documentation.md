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

- Next.js and React with TypeScript.
- PostgreSQL. You can write SQL, design tables and use row level security.
- Database migrations and schema changes on a live system.
- Git, branches, pull requests and code review.
- CI/CD with GitHub Actions.
- Server-side JavaScript and TypeScript. You can debug server actions, API routes and sessions.
- Clear technical writing in English.

### Nice-to-have skills

- Supabase: auth, storage, RLS and the admin APIs.
- AWS S3 and IAM policies.
- MapLibre, Protomaps and geospatial files (GPX, KML and GeoJSON).
- Expo and React Native for the mobile app.
- Jest, React Testing Library and Cypress.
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
| `docs/Deployment-manual.md` | Install the web app, Supabase and S3. Deploy to Vercel. |
| `docs/sapaa-dev-production-deployment.md` | Accounts, release pipeline, rollback and recovery. |
| `docs/contributing.md` | Branch names, commit messages, pull requests and review rules. |
| `docs/api-documentation.md` | The REST API and the server actions. |
| `docs/user-guide/` | The admin and steward guides. |
| `.agents/rules/security.md` | Secrets, the service-role key and authorization. |
| `.agents/rules/database.md` | The schema split and the migration rules. |

### Engagement

The client will confirm the start date, the hours and the contract terms.

## Winter 2026 description (history)

The PDF below is the Winter 2026 description. It stays for reference. Do not use it for a new
hire.

<div style="width: 100%; max-width: 900px; margin: 2rem auto; border: 1px solid #444; border-radius: 8px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
    <embed 
        src="../assets/SAPAA - Software Developer Job Description.pdf"
        type="application/pdf" 
        width="100%" 
        height="1150" 
    />
</div>