# SAPAA Dev production deployment

The original pipeline verification is dated **October 31, 2026**. For the current check,
see the record below. This guide describes the SAPAA Dev web app.

Desk-checked on **November 27, 2026** against `sprint-5` at `a1b9c2ec`
([#564](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/564)): the workflow triggers,
the environment variables, the migration order and the commands below match the code. To install SAPAA
on new accounts, use the [deployment manual](Deployment-manual.md). A release by a person who did not
write this guide is still needed to confirm the Vercel and Supabase steps.

## Use this runbook

**When to use it:** to release reviewed code from course `main` to the stable production website, to
apply production database migrations for a release, to roll back a release, or to restore the database.

**Access you need:**

| Step | Access |
| --- | --- |
| Push course `prod` and check CI and the release sync | Course repository, with permission to push `prod` |
| Apply migrations and take a backup | Production Supabase project (dashboard SQL editor), and the database password from the team's approved credential store |
| Promote or roll back a build | SAPAA Dev Vercel project, with permission to promote |
| Change the release sync credentials (not needed for each release) | SAPAA-Dev GitHub App settings and course repository Actions settings |

**Before you start:** the release changes are reviewed and merged into course `main`, CI passes on
`main`, and you know which migrations the release needs. For Sprint 5, the list is in the
[Sprint 5 draft release notes](sprint-5-release.md#migration-prerequisite).

**Steps:**

1. Check the stable domain and record the deployment that serves it now
   ([November 17 deployment check](#november-17-deployment-check)). This is the rollback target.
2. Run the release checks on the release commit ([section 5](#5-get-and-test-the-release-source)).
3. Check the Vercel environment variables ([section 4](#4-environment-variables)).
4. Take a database backup ([section 11, backups](#backups-and-restore-g07-backup-part)).
5. Apply the missing migrations in order
   ([Production database migrations](contributing.md#production-database-migrations)).
6. Push course `prod`, check CI and the release sync, then promote the staged build
   ([section 6](#6-set-up-and-use-the-release-pipeline)).
7. Check the stable website ([section 7](#7-check-the-stable-production-website)) and record the
   release in the sprint release record.

**Rollback:** [section 10](#10-roll-back-a-release) for the code, and the
[restore procedure](#restore-procedure) for the database.

**Escalation:**

| Problem | Contact |
| --- | --- |
| CI or the release sync fails, the runner is offline, or a migration fails | The team that owns Platform / CI/CD / releases this sprint ([ownership areas](project-management.md#ownership-areas)) |
| A schema question before a migration | The Green schema reviewers ([issue #183](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/183)) |
| Vercel promotion, Vercel settings or production environment values | The production release owner (the client) and the deployment owner |
| A restore, or a decision about data loss | The client. Do not restore without the client's approval. |
| The Cybera runner is offline | A repository admin (**Settings → Actions → Runners**). See the [runner audit](sprint-4-review.md#workflow-and-runner-audit). |

## November 17 deployment check

The [stable SAPAA Dev app](https://w26-project-sapaa-dev-team.vercel.app/login) responded to
anonymous GET requests on the November 17 follow-up (Edmonton time). Sign-in, sign-up and password recovery returned 200.
`/v2/sites`, `/v2/me` and `/api/v1/me` returned 307 to `/login`. These were read-only checks.
The [test plan](test-plan.md#november-17-execution-record) records the expected results and limits.

Course `main` and `prod` and deployment `main` all reported `eb8dd2030f3f6a29b78eb3bff61dca5860685c52`.
The [release sync](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/43621538637)
and the [Vercel build](https://vercel.com/sapaa-devs-projects/w26-project-sapaa-dev-team/74UE5Dhf4DXiFjRF2k7GTUpAQDqC)
reported success for that commit. The successful deployment status on GitHub names the generated
deployment URL. It does not give the source SHA for the stable domain. The current reviewed
`sprint-4` commit, `9da2055`, is later. Its promotion and migration state are unverified.
The follow-up tested access terms version 2 and work party role sign-up on isolated PostgreSQL.
The client terms migration is a release check. The role sign-up migration belongs in the approved
PoC project and must precede the sign-up code there. Follow the
[migration order](contributing.md#order) and the [work party schema](proposed-work-party-schema.md#role-sign-up-us-1102).

Before acceptance, the deployment owner must confirm the stable domain's **Current** deployment
and exact source SHA in Vercel, record the migration state, and identify authorized synthetic
accounts and fixture data. Use an approved separate non-local environment for write tests. Its
DB, storage and mailbox must be isolated from production. See [Vercel promotion](https://vercel.com/docs/deployments/promoting-a-deployment)
and the [deployed acceptance plan](test-plan.md#deployed-acceptance-plan).

## 1. Accounts, projects, and source

| Service | Account or project | Use |
| --- | --- | --- |
| Course GitHub | [UAlberta-CMPUT401/F26project-SAPAA](https://github.com/UAlberta-CMPUT401/F26project-SAPAA) | Course source, reviews, and documents |
| Deployment GitHub | [SAPAA-Dev/W26Project-SAPAA-Dev-Team](https://github.com/SAPAA-Dev/W26Project-SAPAA-Dev-Team) | Repository connected to the new Vercel project |
| Vercel | [sapaa-devs-projects / w26-project-sapaa-dev-team](https://vercel.com/sapaa-devs-projects/w26-project-sapaa-dev-team) | Builds and production releases |
| Team service email | `devteams@sapaastewards.com` | Team service account; use the team's approved sign-in method |
| Supabase organization | `CMPUT401 SAPAA` | Database and authentication management |
| Supabase project | [CMPUT401 SAPAA Proof of Concept](https://supabase.com/dashboard/project/yizmvkfkgahyoqeznvki) | The shared production database, Auth, and Storage. Which migrations it has is [not confirmed](#production-migration-state-is-not-confirmed). |
| Protomaps | `devteams@sapaastewards.com` | Production map key, named **SAPAA Dev production** |
| Production website | [w26-project-sapaa-dev-team.vercel.app](https://w26-project-sapaa-dev-team.vercel.app) | Stable user address |

### Production migration state is not confirmed

**Status on November 28, 2026: not confirmed.** This runbook and [winter-handoff.md](winter-handoff.md#where-the-poc-runs)
said different things about the "CMPUT401 SAPAA Proof of Concept" project that is named above as the shared
production database. This runbook said that `api_tokens` and the person tables exist there. The handoff said
that the PoC migrations are not applied to production. Nobody has read the production migration list, so both
documents now say that the state is unknown ([#698](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/698)).
Do not use either statement to decide what to apply or what to promote. The production screenshots of
November 25 show organization tools, which need PoC tables, but a screenshot is not a migration list.

**Owner of the check:** Chris Lamers (`lamersc`), the deployment owner. He reads the production project
(read-only, in the Supabase SQL editor) and writes the result in #698. Until then the answer is "unknown".

Run these two queries on the production project. They change nothing.

```sql
select to_regclass('public.organizations') is not null as organizations,
       to_regclass('public.organization_admins') is not null as organization_admins,
       to_regclass('public.site_assets') is not null as site_assets,
       to_regclass('public.api_tokens') is not null as api_tokens,
       to_regclass('public.person_report_credits') is not null as person_report_credits,
       to_regclass('public.work_orders') is not null as work_orders,
       to_regclass('public.volunteer_certificates') is not null as volunteer_certificates,
       to_regclass('public.work_parties') is not null as work_parties;

select version, name from supabase_migrations.schema_migrations
where version >= '20261102000000' order by version;
```

A person applies these files by hand in the SQL editor, and a hand-applied file may not be in
`schema_migrations`. If a table in the first query exists, count its migration as applied even when the
second query does not list it. `people` is not a test: `20261004000000_create_user_model.sql` (step 3 of the
[migration order](contributing.md#order)) already uses it. Check these files, which are PoC only. A `true` in the first
query for any of the tables, or a row from the second query, means that the file was applied to production:

| File | What to look for |
| --- | --- |
| `20261102000000_create_poc_sites_assets_conditions.sql` | `organizations`, `organization_admins`, `site_assets`, `site_conditions` (the file says never to run it on production) |
| `20261106010000_create_work_order_time_entries.sql` | `work_order_time_entries` |
| `20261107000100_create_api_tokens.sql` | `api_tokens` (also decides if the read-only API fails with an error and not with access, see [#559](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/559)) |
| `20261108000000_person_identity.sql`, `20261108000100_person_profile.sql`, `20261108000200_membership_admin.sql`, `20261109000000_person_frank_answers.sql`, `20261110000000_person_review_fixes.sql`, `20261111000000_approve_membership_atomically.sql` | `person_emails`, `person_phones`, `person_logins`, `person_identity_log`, `person_terms_acceptances`, `person_report_credits` |
| `20261110010000_create_certification_types.sql` | `certification_types` |
| `20261112010000_create_work_parties.sql`, `20261117000000_work_party_role_signups.sql` | `work_parties`, `work_party_roles`, `work_party_role_certificates` |
| `20261113010000_work_order_assignments.sql`, `20261113020000_work_order_soft_delete.sql`, `20261113030000_close_work_order_atomically.sql`, `20261113040000_delete_work_order_atomically.sql` | `work_orders`, `work_order_assignments` |
| `20261114020000_create_volunteer_certificates.sql`, `20261114030000_review_volunteer_certificates.sql`, `20261114040000_allow_certificate_deletion.sql` | `volunteer_certificates` |
| `20261120173041_remove_unlinked_organization.sql`, `20261120183510_rename_organization.sql`, `20261120200000_update_site_asset.sql`, `20261126000000_retry_site_photo_guard_lock.sql`, `20261127020000_record_organization_history.sql` (when it is on `sprint-5`) | The functions that the file names say, in `pg_proc` |

Write the result in #698 as a list of files: applied, not applied, or not checked. After that, update this
section, [winter-handoff.md](winter-handoff.md#where-the-poc-runs), the [Security Checklist](Deployment-manual.md#security-checklist)
and [#619](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/619) to the confirmed state.

GitHub organizations are not shared login usernames. Sign in with your own GitHub account that has repository access. Supabase organization membership, Vercel membership, and app admin approval are separate permissions.

The first verified pipeline release is `719470e3f68e6ad2e16699401b4f86c332ac0220`. Course `main`, course `prod`, and SAPAA-Dev `main` had that same commit. Vercel deployment [DoNvxUMvkCSk8XhUy6XUA6Zvykfu](https://vercel.com/sapaa-devs-projects/w26-project-sapaa-dev-team/DoNvxUMvkCSk8XhUy6XUA6Zvykfu) was promoted and checked as **Ready / Production Current**, source **main**, with the stable domain attached. Do not deploy from `feat/ui-prototypes`.

The approved release flow is:

```text
Course main → course prod → CI passes → SAPAA-Dev main
                                             ↓
                                  Vercel staged Production build
                                             ↓
                                  Frank selects Promote to Production
                                             ↓
                                  Stable production website changes
```

Vercel tracks SAPAA-Dev **main**. **Auto-assign Custom Production Domains is disabled**, as verified in Settings → Environments → Production on October 31. A new build must be promoted before it changes the stable website. The existing live deployment stays in place while the next build runs.

**How the tests gate a release.** `.github/workflows/sapaa-dev-release.yaml` runs only when the
**CI** workflow finishes with `success` for a push to course `prod`. CI runs the type check, Jest with
the coverage thresholds (`npm run test:ci`), the production build, lint with `--max-warnings 0`, the
docs build and the Git hook and sync tests. If one job fails, nothing is copied to SAPAA-Dev and
Vercel builds nothing. Cypress (`e2e.yaml`) runs on pull requests into `main` and `release`, not on
`prod`. Migrations are never run by a workflow.

**Why promotion is manual.** It is the client's decision
([ADR-036](architecture-decisions.md#adr-036-sapaa-dev-release-pipeline-with-manual-promotion),
October 31, 2026). Frank wants one production link, and he decides what goes live. There is one live
Supabase project and no staging database, so a build that passes CI can still change real data.
The staged build lets him check it before users see it.

The sync workflow was merged to course `main` in [PR #345](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/345). The restricted App and Actions credentials are configured. The first hosted run was blocked before tests by the course account billing settings. The owner selected the existing self-hosted runner for CI and release sync. PR #347 merged that configuration. The first complete prod CI and automatic sync passed at `719470e3`; Vercel reported its build complete. The same deployment was then promoted in Brave and checked on the stable address; see the release record below. See section 6 for setup and release checks. A push to course `main` alone is not a release. The course repository is private: use a GitHub account with course access for its links. SAPAA-Dev and Vercel access are separate.

### Release verification — October 31, 2026

This record describes one checked release. For the next release, repeat section 6 with its own commit ID.

| Step | Evidence | Result |
| --- | --- | --- |
| Reviewed source | `719470e3f68e6ad2e16699401b4f86c332ac0220` on course main and prod | Same commit verified |
| Main CI | [Run 41250160889](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/41250160889) | Web app, docs, and hook tests passed; 2046 Jest tests passed, 36 skipped |
| Prod CI | [Run 41250170369](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/41250170369) | All three jobs passed, including type check, tests, build, lint, and sync safety tests |
| Automatic sync | [Run 41251999586](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/41251999586) | Passed; SAPAA-Dev main verified at the exact source commit |
| Vercel build | [DoNvxUMvkCSk8XhUy6XUA6Zvykfu](https://vercel.com/sapaa-devs-projects/w26-project-sapaa-dev-team/DoNvxUMvkCSk8XhUy6XUA6Zvykfu) | Vercel commit status reports deployment complete |
| Stable-domain promotion | Vercel deployment above, checked after promotion in Brave on October 31 | Ready / Production / Current; Source main at 719470e3; Current Domains includes the stable address |
| Read-only app checks | Stable production app | 270 sites in A–Z order, Protomaps tiles and pins, expanded global map, photo gallery with 137 photos from 16 sites, and the shared list of 2654 reports loaded |

### Current release state — November 3, 2026

At the time of this check, course `prod` was at `719470e3` and the newest **Stage SAPAA Dev release**
run was [41251999586](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/41251999586).
Course `main` was at the documentation commit `7934e449`
([PR #348](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/348)), and the proof of
concept ([PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356)) was on `sprint-4`.

The go-live fixes in [PR #355](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/355)
merged into `main` later on November 3. The [November 17 deployment check](#november-17-deployment-check)
records the staged build at `eb8dd203`, which includes that merge. The source SHA serving the
stable domain still needs confirmation.

The setup screenshots later in this guide show queued or empty states on purpose. Use the linked successful runs above as the completed CI and sync evidence. The production screenshot below proves the final domain and source check. A completed build alone does not prove that the stable production address changed.

## 2. PostgreSQL usernames and connection details

These are connection names, not passwords. The app uses Supabase HTTPS APIs with its server and public keys. It does **not** need a direct PostgreSQL password in Vercel for the current web app.

| Connection | Host | Port | Database | Username |
| --- | --- | --- | --- | --- |
| Direct | `db.yizmvkfkgahyoqeznvki.supabase.co` | `5432` | `postgres` | `postgres` |
| Session pooler | `aws-1-ca-central-1.pooler.supabase.com` | `5432` | `postgres` | `postgres.yizmvkfkgahyoqeznvki` |

The direct connection uses IPv6 by default. The session pooler supports IPv4. These values were read from **Connect → Direct → Connection Method** in the project dashboard. Recheck that page before use because service settings can change. See [Supabase connection documentation](https://supabase.com/docs/guides/database/connecting-to-postgres).

1. Open the Supabase project above.
2. Select **Connect** at the top of the project page.
3. Select **Direct / Connection string**.
4. Select **Direct connection** or **Session pooler** for your network.
5. Read the **Connection parameters**: host, port, database, and user.
6. Obtain the database password from the team's approved credential store or project owner. `[YOUR-PASSWORD]` in the dashboard is a placeholder. A Supabase login password, an app password, and the database password are different credentials.
7. Use SSL. Do not paste a password into a shell command, screenshot, chat, or Git commit.

Example read-only session. The password prompt keeps the password out of shell history:

```sh
psql "host=aws-1-ca-central-1.pooler.supabase.com port=5432 dbname=postgres user=postgres.yizmvkfkgahyoqeznvki sslmode=require" -W
```

Then check the connection without changing data:

```sql
BEGIN READ ONLY;
SELECT current_database(), current_user;
ROLLBACK;
```

![Supabase Connect shows the session pooler host, port, database and username. The password is a placeholder.](images/deployment/supabase-session-pooler.png)

There is **one live Supabase project**, with no staging database. A Preview website can still write to production. The web inspection tables (`form_responses`, `answers`, `questions`) differ from the legacy StewardLog tables. See [Software Design](software-design.md) and [Contributing](contributing.md).

## 3. Vercel build settings

Open the Vercel project → **Settings → Build and Deployment**.

| Setting | Verified value |
| --- | --- |
| Framework Preset | Next.js |
| Root Directory | `webapp` |
| Build Command | Framework default: `npm run build` / `next build` |
| Output Directory | Next.js default |
| Install Command | Framework default; no override enabled |
| Vercel Node.js Version | `24.x` |
| Course CI Node.js Version | `22` |

The Vercel and CI Node versions are different in the current setup. This guide records that difference; it does not change the team setting. Run the repository checks with Node 22 and confirm the Vercel build result before promotion.

![Vercel framework and root directory settings.](images/deployment/vercel-build-settings.png)

Under **Settings → Git**, confirm the connected repository is **SAPAA-Dev/W26Project-SAPAA-Dev-Team**. Under the Production environment settings, check the automatic branch. Do not assume the displayed production deployment came from that branch: a manual promotion can use a different branch.

## 4. Environment variables

Open **Settings → Environment Variables**. Use the existing team credentials. Values are deliberately absent from this guide.

| Variable | Source | Exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project API settings | Public project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase public API key | Public key; RLS still applies |
| `SUPABASE_SECRET` | Supabase server API key | Server only; bypasses RLS |
| `NEXT_PUBLIC_PROTOMAPS_API_KEY` | Protomaps account, **SAPAA Dev production** | Browser key, restricted by allowed origin |
| `AWS_ACCESS_KEY_ID` | Existing team AWS IAM credential | Server only |
| `AWS_SECRET_ACCESS_KEY` | Matching AWS credential | Server only |
| `AWS_REGION` | Region of the existing bucket | Server configuration |
| `AWS_S3_BUCKET_NAME` | Existing team bucket | Server configuration |
| `SITE_URL` (optional) | The stable production address, `https://w26-project-sapaa-dev-team.vercel.app` | Server configuration. The sign-in callback uses it for its redirect origin. Without it, the app uses the forwarded host. |

Check **Production** scope. Check **Preview** scope if previews use these integrations. Never add a secret with a `NEXT_PUBLIC_` prefix. AWS access key IDs are not AWS console login usernames. This release did not verify an AWS console username; obtain console access from the AWS account owner.

After a value changes, make a new deployment. Existing deployments keep their build configuration. Public Next.js values can be included at build time. See [Vercel environment variables](https://vercel.com/docs/environment-variables).

### Protomaps allowed website

The production key permits this exact origin:

```text
https://w26-project-sapaa-dev-team.vercel.app
```

The origin has no page path. A generated Preview address has a different origin, so the production-only key can reject its map requests. **Invalid origin for API key** means the key/origin combination is wrong; it does not mean MapLibre failed to load. Check the production address first. Do not remove origin restrictions to make a preview work. Use an approved preview key or approved allowed origin when needed.

## 5. Get and test the release source

Run from the repository root. The remote names below match the checked local repository: `origin` is the course repository; `upstream` is the deployment repository. The name `upstream` does not change what that remote points to.

```sh
git pull --ff-only
git status --short
git remote -v
git branch --show-current
git fetch origin
git fetch upstream
```

For a release, use a reviewed commit from course `main`. Preserve unrelated local files. Do not force push or reset work to make a deployment easier.

Check that the intended course branches are included:

```sh
git merge-base --is-ancestor origin/main HEAD
git merge-base --is-ancestor origin/sprint-5 HEAD
git log -5 --oneline
```

Exit code zero means the named branch is an ancestor. If a check fails, integrate and review the missing changes before release. Do not copy selected map files without their shared parsers, authorization checks, tests, and API callers.

Since November 2, the sprint branches hold the proof of concept (PR #356). Its migration, `20261102000000_create_poc_sites_assets_conditions.sql`, is for the proof of concept Supabase project only. The US 9.0.4 migration `20261110010000_create_certification_types.sql` depends on it and is also for the proof of concept project only. These migrations must not run on the production project, so production does not have the proof of concept tables. Check this before each release. In the [migration order](contributing.md#order), each proof of concept file has a dash (-) in the Step column.

The US 5.0.6 branch adds `20261106000000_create_access_requests.sql`. It creates the access-request tables and the active terms version. A release that includes the access-request code needs this migration in production first. A human applies it in the Supabase dashboard (see [Contributing: Production database migrations](contributing.md#production-database-migrations)).

Run the web checks:

```sh
cd webapp
npm ci --ignore-scripts
npx tsc --noEmit
npm run test:ci
npm run lint -- --max-warnings 0 --ignore-pattern 'coverage/**'
npm run build
```

The build needs environment values. Use the approved local setup. CI uses placeholder Supabase values for a compile check; that check does not prove live credentials work. Never run Cypress against this shared project: its tasks can change production rows. Do not run native builds or the Google Sheets script as release tests.

For documentation changes, run from the repository root:

```sh
mkdocs build --clean
```

The GitHub Pages documentation workflow runs on course `main`. A guide committed to a feature branch is readable in GitHub, but does not reach the published Pages site until the normal review and merge occur.

## 6. Set up and use the release pipeline

### One-time setup

1. Keep `.github/workflows/sapaa-dev-release.yaml`, its sync script, tests, and this guide on course `main` through review. The workflow runs from the default branch when **CI** completes for a push to course `prod`.
2. Register the **SAPAA course release sync** GitHub App under the SAPAA-Dev account. Disable webhooks and user authorization. Permit installation only on that account. Set repository **Contents: Read and write** and **Workflows: Read and write**. Metadata read access is required by GitHub. All other permissions stay off.
3. Install the App on **only** `SAPAA-Dev/W26Project-SAPAA-Dev-Team`. Workflow permission is needed because a full source copy includes `.github/workflows/`. Do not grant repository administration or access to other repositories.
4. Put the App ID in the course repository Actions variable `SAPAA_RELEASE_APP_ID`. Generate an App private key and put its full contents in the Actions secret `SAPAA_RELEASE_APP_KEY`. Keep it out of commits, logs, screenshots, and chat. A repository administrator must do this step. Use the team's approved secure process to remove temporary key files after setup.
5. The course checkout uses its own `GITHUB_TOKEN` to read the private course repository and fetch `prod`. Source objects are copied locally to the separate deployment checkout. The workflow requests a short-lived installation token for the deployment repository only. GitHub's token action revokes it at the end of the job. It does not use a personal token or Vercel token. See [GitHub App authentication](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/making-authenticated-api-requests-with-a-github-app-in-a-github-actions-workflow).
6. In the named Vercel project, confirm **Git → SAPAA-Dev/W26Project-SAPAA-Dev-Team**, **Production branch → main**, and **Auto-assign Custom Production Domains → disabled**. Keep the existing environment values and `webapp` root.

### Who does each step

| Person | Needs access to | Does this |
| --- | --- | --- |
| Developer or release owner | Course repository, including permission to push `prod` | Select the reviewed main commit, push `prod`, and check CI and sync |
| Frank or the production release owner | SAPAA Dev Vercel project with permission to promote | Check the staged main build, select Promote, and check the stable app |
| Account owner | SAPAA-Dev App settings and course Actions settings | Maintain the App installation and encrypted key; this is not needed for each release |

Frank does not need a terminal, database password, AWS key, or App private key to promote an existing ready release. He needs the correct Vercel account and project access. App admin access alone does not grant Vercel access.

### Before each release

1. Open the [course repository](https://github.com/UAlberta-CMPUT401/F26project-SAPAA) using your course GitHub account. If it shows 404, check the account and repository access. Do not create a replacement repository.
2. Confirm the release changes have been reviewed and merged into **main**.
3. Record the full commit ID. A commit ID identifies one version of the code. Keep this same ID through all the checks below.
4. Check whether the release needs a database migration. This pipeline does not apply migrations or copy databases. Use the existing approved migration process when needed.
5. Open [Vercel Production settings](https://vercel.com/sapaa-devs-projects/w26-project-sapaa-dev-team/settings/environments/production). Check **main** and **Disabled** as shown below. Do not enable automatic domain assignment to fix a slow build.

![Production branch is main and automatic domain assignment is Disabled. New builds require manual promotion.](images/deployment/vercel-main-manual-gate.png)

### Developer: start and check a release

1. Finish the normal course reviews, merge into course `main`, and check the result. Apply only reviewed and approved database migrations by the existing manual process before incompatible code goes live. The pipeline runs no production SQL.
2. In a clean checkout, fetch course `main` and move course `prod` forward to that reviewed commit. These commands do not switch or change the current local branch:

   ```sh
   git fetch origin main
   git log -1 --oneline origin/main
   git push origin origin/main:refs/heads/prod
   ```

   This creates `prod` on the first release. Never force push it. If the push fails, inspect the branch difference. Do not delete or reset a branch to clear the failure.
3. Open [course GitHub Actions → CI](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/workflows/ci.yaml). Select the newest run for **prod**, not a feature branch or the main merge run. Open its **Summary**. Check that the commit ID matches the one recorded in step 2. Wait for **webapp-tests**, **docs-build**, and **hook-tests** to pass. A failed CI run does not sync to the deployment repository.

   The screenshot shows the first run waiting in **Queued**. Queued is not a pass. CI on `prod` and the release sync run on GitHub-hosted runners (`ubuntu-latest`) since November 28, 2026, so a release no longer waits for the self-hosted runner. CI on other branches and the Pages deploy still use the self-hosted runner named **CI** on the team’s **Cybera instance**. A release can wait behind other jobs. GitHub-hosted jobs are not used for this pipeline because the course account blocked them before startup.

   ![GitHub CI Summary shows the prod branch, commit, overall status and three jobs. This example is queued and must not be treated as passed.](images/deployment/github-prod-ci.png)
4. Open [Actions → Stage SAPAA Dev release](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/workflows/sapaa-dev-release.yaml). A run starts automatically after successful prod CI. There is no separate Run workflow button. Select the run for that release, open **sync-main**, and expand **Copy the checked release to SAPAA-Dev main**. The sync step must say that SAPAA-Dev main is at the exact release commit. The screenshot below shows the workflow before its first completed CI run. The run list fills automatically after CI passes; an empty list is not a successful release.

   ![Stage SAPAA Dev release is selected in GitHub Actions. This setup screenshot has no runs yet.](images/deployment/github-release-sync.png)

   An old CI result is skipped if course `prod` has moved. A commit absent from course `main`, or a release missing SAPAA-Dev history, fails. No force push or branch deletion is used.
5. Open [SAPAA-Dev main](https://github.com/SAPAA-Dev/W26Project-SAPAA-Dev-Team/tree/main). Compare its commit with the course release. The commit must match exactly. A matching file name or commit title is not enough.
6. Send the release owner the commit ID and link to the matching Vercel build through the team's normal process. The pipeline does not send email.

### Frank: publish the staged build

1. Open [Vercel Deployments](https://vercel.com/sapaa-devs-projects/w26-project-sapaa-dev-team/deployments). Find **main** with that exact commit. Wait for **Ready / Staged**. A successful GitHub job does not prove the Vercel build succeeded.
2. Open the build. Check **Source → SAPAA-Dev main**, the commit, and the build logs. Select **Deployment Actions → Promote to Production**. Check the stable domain in the review dialog, then select **Promote**. Complete normal Vercel account verification if asked. Do not promote a `feat/ui-prototypes` preview.
3. Verify the stable domain is attached to that deployment and check section 7. Staged production builds use Production environment values; a preview promotion can instead cause a rebuild. See [Vercel staged deployments](https://vercel.com/docs/deployments/promoting-a-deployment).

4. Open the stable app in a separate tab: [w26-project-sapaa-dev-team.vercel.app](https://w26-project-sapaa-dev-team.vercel.app). Reload it. Use the read-only checks in section 7. Do not use a generated preview address as proof that the public website changed.
5. Record the production deployment link, source commit, promotion time, and check result. If the result fails, use section 10. Do not delete the old deployment before the check.

The screenshot below is the verified pipeline release at `719470e3`. It shows the fields to compare: **Ready**, **Production**, **Current Domains**, and **Source → main + commit**. Each new release must show its own commit. After manual promotion, the earlier build step can still show **Assigning Custom Domains: Skipped**. Check **Current Domains** and **Production Current** for the final assignment.

![Verified production deployment from SAPAA-Dev main at 719470e3. Ready, Production Current, the stable domain, and the source commit are visible.](images/deployment/vercel-main-pipeline-production.png)

The older screenshot below shows the promotion review controls. Its feature branch is a historical example. In this pipeline, stop if the source is anything other than **SAPAA-Dev main**.

![Historical example of the promotion review controls. Check main and the new release commit in the current dialog.](images/deployment/vercel-promote-review.png)

### What each state means

| State | Meaning | Next step |
| --- | --- | --- |
| CI Queued / In progress | Source checks have not finished | Wait; do not manually sync untested code |
| CI Failure | A required source check failed | Open the failed job and fix the cause on course main |
| Sync Success, copied | The checked source was pushed to SAPAA-Dev main | Check the Vercel build for that commit |
| Sync Success, skipped old release | Course prod moved before this run copied it | Use the newest prod run |
| Vercel Building | Vercel has not produced a ready build | Wait or inspect logs |
| Vercel Ready / Staged | Build passed; stable users still have the prior release | Release owner checks source and selects Promote |
| Vercel Ready with stable domain | That build is serving the stable app | Run section 7 checks and record the release |

### Failure and recovery

| Failure | Action |
| --- | --- |
| CI stays queued | Open repository Settings → Actions → Runners. The existing runner must show Online. Busy means it is working on another job. Wait for the queue; ask the runner owner to check an offline or stalled runner. Do not remove checks to bypass the queue. The sync waits for a successful CI result; it does not bypass tests |
| Hosted job fails before it starts with a payment/spending-limit error | Use the approved self-hosted workflow version. Re-running an old hosted run keeps its original workflow settings; advance prod to the corrected reviewed main commit instead |
| App token step fails | Check installation repository, permissions, App ID, and secret with the App owner. Do not print key values |
| Old CI result skipped | Inspect the latest course `prod` CI run |
| Release is not in course main | Merge and review the change on course `main` first |
| SAPAA-Dev main has extra commits | Bring those changes back to course main through review, then advance `prod` again |
| Vercel does not build | Check Git integration, commit-author access, and deployment logs. The App push must have a Vercel build |
| Build fails | Leave the stable app on the current deployment; fix the cause on course main and make a new release |
| Wrong staged commit | Do not promote it. Find the exact release commit |

Check the sync logic without a network or credentials with `bash .github/scripts/test-sync-sapaa-dev.sh`. It uses temporary local repositories. CI runs this test in `hook-tests`.

## 7. Check the stable production website

Use the stable address, then reload the page. Check the release from an approved account.

- **Sites:** list loads, starts in Name (A–Z) order, and can sort Z–A. Search and filters still work.
- **Map:** Protomaps tiles load. Site pins, boundary details, search, and type/county/status filters load. Minus zooms outside Alberta. Expand and Restore preserve the map.
- **Mobile map:** controls fit a narrow screen. A selected site opens a compact panel; Details scrolls. Filter dialogs stay in the viewport. Clear all removes carried search and filters.
- **Boundary import:** an admin sees Upload KML/KMZ. A steward does not. Do not import a sample into production as a test. The feature uses private Supabase staging storage, parses the file, upserts `protected_areas`, and links sites. It does not need a bundled boundary file.
- **Reports:** open an existing report. Open Edit without saving and check that the visit date and answers match. New reports still show required fields. Use mocked tests for writes unless the owner has approved a real correction.
- **Photos:** the gallery and a site's photos load. Check that actual image pixels load, not only captions. An admin or owner sees Edit photo details. Delete remains admin-only.
- **Accounts:** approved users can sign in. Test admin and steward views with the correct role. Signing out must not expose the previous account's cached data.
- **Logs:** check Vercel runtime logs for failed API calls. An empty gallery and a failed gallery are different results.

Record the production deployment URL, source commit, checked pages, and limits of the check. A desktop phone emulator does not prove behavior on a physical iPhone.

### Read-only check examples from the pipeline release

The promoted stable app loaded map tiles and site pins. Expand hides the panels; repeated minus clicks allow a global view. Restore brings the panels back. This check did not upload a boundary file or change site data.

![Promoted production map expanded and zoomed out to a global view, with continents and Alberta site pins visible.](images/deployment/production-world-map-verified.png)

The gallery loaded 137 photo records from 16 sites and visible S3 image pixels. This checks existing reads; it does not test a new upload, deletion, or metadata write.

![Existing production photos load as image pixels, with gallery count and site filters.](images/deployment/production-photo-gallery.png)

## 8. Photos and S3 troubleshooting

The photo flow has three separate steps: read metadata from PostgreSQL, sign a URL on the server, then load or upload the S3 object. Check the failed step before changing credentials.

| Symptom | First check | Action |
| --- | --- | --- |
| Photos did not load; `/api/v1/photos` returns 500 | Vercel runtime logs | Read the server error before changing S3 settings |
| `column attachments.created_at does not exist` | Photo query projection | Use the production-supported photo columns. Release `bfba34f9` removes that column and uses photo/report dates. No database change is needed |
| Captions load but image requests fail | Browser Network panel, image GET | Check expired signed URLs, AWS region, credential permissions, key path, and object existence |
| Upload fails before S3 request | `/api/s3/presign` or `/api/s3/presign-homepage-images` | Check approved session, allowed file size/type, and report ownership |
| Browser upload fails at OPTIONS/PUT | S3 CORS and response | Check the exact production origin and required upload method/headers in the existing bucket configuration |
| PUT returns 400 with `x-amz-checksum-crc32` | Photo checksum in the signing request | The current Add photos form computes CRC32 from the selected file and sends it as `checksumCRC32`. Reload the form after a client and server update. A URL with `x-amz-checksum-crc32=AAAAAA==` describes an empty file. Do not remove checksum parameters from a signed URL; submit again to obtain a new URL. |
| Old signed URL stops working | URL age | Reload to obtain a new URL; do not commit signed URLs |

The production gallery fix was checked with real existing S3 images. No new photo or boundary dataset was uploaded for that check. This does not verify every upload path or bucket permission.

## 9. Cache and performance checks

The v2 client reuses recent reads for 30 seconds and joins matching requests already in progress. Writes invalidate the affected photo/site/report reads. Old in-flight responses cannot replace a newer result after invalidation. Account changes discard private client state. Report form navigation requests fresh reads on return.

Profile history reuses page one from `/api/profile`; later pages use the history API. Profile summary reads run together. The map loads its code and map data together; changing only selection reuses the filtered site array.

For a repeatable browser check, use Brave Developer Tools → Performance. Record a reload at the same viewport and network/CPU settings. Compare LCP, layout shift, interaction time, and API requests. Repeat cold and warm loads. Do not treat one warm desktop measurement as field performance on a phone. Do not cache authenticated data publicly to improve a score.

## 10. Roll back a release

1. Record the failing production deployment and source commit.
2. In Vercel Deployments, open the last verified **Production** deployment.
3. Use the rollback action, or promote that verified release through the available project flow.
4. Verify the stable domain, source commit, and affected pages again.
5. Keep the failing commit for diagnosis; do not rewrite shared Git history.

A code rollback does not undo database writes, account changes, file uploads, or schema changes. Before you roll back across a migration, check that the earlier build works with the new schema. Most migrations add tables, columns and functions. `20261125000000_unique_gpx_track_storage_path.sql` deletes repeated GPX track rows, and only a backup brings them back. SQL changes need human review and application under the repository database rules.

## 11. Data location, organization isolation, and backups (G02, G05–G07)

This is the check of the deferred source-review items
[G02 and G05–G07](poc-client-requirements.md#governance). It was made on **November 20, 2026**
with read-only commands and a read of the `sprint-5` code. Nothing was written, restored or
deployed. None of the four items is met yet.

### Where the data is (G02, Host data in Canada)

| Part | Finding on November 20, 2026 | Evidence |
| --- | --- | --- |
| Supabase database, Auth and Storage | Both Supabase projects are in AWS `ca-central-1` (Montréal, Canada). | `supabase projects list -o json`: "SAPAA WebApp" (`nbafdmxipptkbbajufmx`) and "CMPUT401 SAPAA Proof of Concept" (`yizmvkfkgahyoqeznvki`) both report `ca-central-1` and `ACTIVE_HEALTHY`. |
| S3 photo bucket | The bucket named in the docs, `sapaa-inspection-images`, is in `ca-central-1`. | An anonymous `HEAD` on the bucket returned `403` with `x-amz-bucket-region: ca-central-1`. The bucket is named in [AWS architecture](aws-architecture.md). |
| Vercel web app (server code) | The server functions run in **`iad1` (Washington, D.C., USA)**, not in Canada. Requests, responses and personal data pass through and are processed in the USA. Vercel does not store the database. | `GET /api/access-terms` on the stable domain returned `x-vercel-id: pdx1::iad1::…`. The second value is the function region. The repository has no `vercel.json` and sets no region. |

Not verified:

- Which S3 bucket the Vercel **production** environment uses. On November 20, 2026 the team reported that the app's tables (`people`, `api_tokens`, `person_report_credits`) exist only in `yizmvkfkgahyoqeznvki`, and that the deployed `/api/v1/data` reads `api_tokens` from it. Nobody has read the migration list of that project, so this is [not confirmed](#production-migration-state-is-not-confirmed). The local Vercel CLI is not signed in to the `sapaa-devs-projects` team, and environment values were not read. Next step: the deployment owner checks `NEXT_PUBLIC_SUPABASE_URL` and `AWS_S3_BUCKET_NAME` in Vercel without copying their secret values.
- The Auth email sender (SMTP), Protomaps tiles, GitHub and any other outside processor. Next step: list each processor, what personal data it receives, and its region.

To keep server processing in Canada, the deployment owner can set the Vercel function region to
`yul1` (Montréal) in **Settings → Functions** or with `"regions": ["yul1"]` in `vercel.json`, then redeploy
and check the `x-vercel-id` header again. See [Vercel function regions](https://vercel.com/docs/functions/configuring-functions/region).
This changes the deployment, so the client and the deployment owner decide it. Request routing
through Vercel's edge network can still pass outside Canada.

### Organization isolation (G05, G06, G07 admin part)

The app has an organization model, but it is partial. Most data is shared by the whole app.

- `public.organizations` holds the organizations. `sites_pa.organization_id` links a site to one. `webapp/supabase/migrations/20261102000000_create_poc_sites_assets_conditions.sql:8-24`.
- `public.organization_admins` records which app admins manage which organization. `webapp/supabase/migrations/20261110010000_create_certification_types.sql:10-21`. Rows are added by hand. No migration adds them.
- Only certification types, work parties and certificate reviews have an `organization_id` or check it. Members, people, membership levels, groups, custom fields, notes, reports, photos and tracks have no organization column.
- RLS is on with no policies on the organization tables. The `anon` and `authenticated` roles cannot read them. All reads and writes go through `/api/v1` with the service-role client after a caller check (`webapp/lib/api/v1/server/db.ts:3`). Isolation therefore depends on the server code, not on RLS.

Paths that do scope by organization:

| Path | Check |
| --- | --- |
| Certification types: list and create | `requireOrganizationAdmin` and a filter on the caller's `organization_admins` rows. `webapp/lib/api/v1/server/certificationTypes.ts:68-78`, `:91-114`, `:127`. |
| Work parties: list and schedule | `webapp/lib/api/v1/server/workParties.ts:91-108` and `:143-145`. The SQL function also checks `organization_admins`. `webapp/supabase/migrations/20261112010000_create_work_parties.sql:123-127`. |
| Certificate reviews | `webapp/lib/api/v1/server/certificates.ts:60-64` and `:115-120`. The review function checks the organization. `webapp/supabase/migrations/20261114030000_review_volunteer_certificates.sql:66-69`. |

Paths that do **not** scope by organization. Any app admin (`app_metadata.role = 'admin'`,
`webapp/lib/api/v1/server/auth.ts:90`) reads or changes the data of every organization:

| Path | Check used |
| --- | --- |
| List organizations and organization sites. Create a site for any organization. Save a boundary. | App admin only. `webapp/lib/api/v1/server/orgSites.ts:11-13`, `:20-21`, `:42-53`, `:60-70`, `:90-91`. |
| Site assets | App admin only. `webapp/lib/api/v1/server/assets.ts:69-70`. |
| Condition list and review | App admin only. No organization filter. `webapp/lib/api/v1/server/orgConditions.ts:32-40`, `:58-59`. |
| Work orders: list, create, update, assign, close, reopen, delete | App admin only. No organization filter. `webapp/lib/api/v1/server/workOrders.ts:141-150`, `:201-202`, `:330-331`, `:481-550`, `:619-620`, `:699-700`. |
| Volunteer hours report | App admin only. `webapp/lib/api/v1/server/volunteerHours.ts:43-44`. |
| Member and person server actions | No organization concept. `webapp/utils/membership-actions.ts` and `webapp/utils/person-actions.ts` use "organization" only as a person type. |

Result: G06 is **not met**. One organization's admin can read and change another organization's
sites, assets, conditions, work orders and hours. G05 is **not met**: there is no defined
ownership of members, reports or photos by organization. G07 is **partly met**: an organization
can have admins (`organization_admins`), but only three features use them, and there is no
screen to manage them. A refusal test with two synthetic organizations was not run, because the
code shows that the shared paths do not check. Next step: the client decides which data belongs
to an organization (T10 and the later transcript leave this to a future team). Then add an
organization check to each path above with a success test and a refusal test.

### Backups and restore (G07 backup part)

| Item | Finding on November 20, 2026 | Evidence |
| --- | --- | --- |
| Daily backups of the app database, "CMPUT401 SAPAA Proof of Concept" | **None listed.** | `supabase backups list --project-ref yizmvkfkgahyoqeznvki` returned `"backups":null`, `"pitr_enabled":false`, `"walg_enabled":true`, region `ca-central-1`. |
| Point-in-time recovery (PITR) | Off. | Same output. |
| Plan | Not verified. An empty list is what a Free plan project shows. Supabase gives daily backups only on Pro (7 days), Team (14 days) and Enterprise (up to 30 days). | [Supabase database backups](https://supabase.com/docs/guides/platform/backups) |
| Storage files and S3 photos | Not covered. Supabase daily backups do not include Storage objects. S3 versioning was not checked. | Same Supabase page. |
| Unused project "SAPAA WebApp" (`nbafdmxipptkbbajufmx`) | No backups either (`"backups":[]`). It has no `people` or `api_tokens` table, so the app does not use it. | `supabase backups list --project-ref nbafdmxipptkbbajufmx`; `to_regclass('public.people')` is null. |
| Restore procedure | Not documented before this section. No restore was tested. | — |

Until a paid plan is approved, the only backup is one the team makes. The deployment owner makes
it before each release and before each production migration:

```bash
# Run from a machine that is allowed to hold production data. Ask for the database
# password when prompted; do not put it in the command line.
supabase link --project-ref <project-ref>
supabase db dump --linked --role-only -f roles.sql
supabase db dump --linked -f schema.sql
supabase db dump --linked --data-only --use-copy -f data.sql
```

Keep the three files in the team's approved encrypted storage in Canada. They contain personal
data. Do not commit them to Git. Storage bucket files and S3 photos need a separate copy.

#### Restore procedure

Restore only with the client's approval. A restore replaces the current data. Changes made
after the backup are lost.

1. Record why the restore is needed, the target time and the current deployment SHA. Stop new
   writes: put up a notice, or promote a maintenance build.
2. Prefer a restore into a **new** project first, then compare it with the old one. Supabase
   recommends this when the current data must be kept.
3. Choose the source:
    - **Daily backup (Pro or higher):** Supabase dashboard → **Database → Backups**. Choose the
      last backup before the target time and confirm. The project is unavailable during the restore.
      Reset the passwords of custom database roles afterwards, because daily backups do not keep them.
    - **PITR (paid add-on, Pro or higher):** **Database → Backups → Point in Time**. Choose the
      time and confirm. The worst-case data loss is about two minutes.
    - **Own dump (any plan):** create an empty project in `ca-central-1`, then apply the files
      in order with `psql` and the session pooler connection from section 2:
      `roles.sql`, then `schema.sql`, then `data.sql`.
4. Copy back Storage objects and check that the S3 photos still exist.
5. Point Vercel at the restored project only if it is new: update the Supabase URL and keys in
   Vercel and redeploy.
6. Check sign-in, the map, one site page, one report, the photo gallery, and the counts of
   people, reports and work orders against the values recorded in step 1.
7. Record the date, source, duration, data loss window and result in the release record.

Still needs a human:

- The client decides whether to pay for the Pro plan (daily backups) and the PITR add-on.
- The deployment owner runs one restore drill into a new `ca-central-1` project and records the
  time and result here.
- The client decides whether the Vercel function region must be `yul1` for G02.

## Export job recovery (issue #358)

Both export routes request 300 seconds of execution. The owner agreed to 60 seconds of grace
on November 8, 2026. Status recovery uses `created_at`, because these jobs start in `after()`;
they do not wait in a separate worker queue. No new column or production migration is needed.
The job promise is returned to `after()`, so Next can track the whole operation.
See [Next after duration](https://nextjs.org/docs/app/api-reference/functions/after#duration)
and [Vercel duration settings](https://vercel.com/docs/functions/configuring-functions/duration).

Before the release owner promotes this fix:

1. Record the affected job IDs, creator IDs, timestamps, status, request options, error and stored
   output paths. Keep this record in the restricted issue record. Confirm Frank's browser,
   deployment commit, request options and screenshot time zone. The screenshot alone does not
   prove that a job is still running.
2. Match the job IDs to Vercel runtime logs and any stored output. Separate active work, failed
   work and stale display state. The code defect is confirmed; the cause of each old job remains
   unconfirmed until this check is complete.
3. Check the built PDF and ZIP function duration (300 seconds), the active Vercel runtime and
   the memory limit. This guide does not claim that the live settings were inspected. Check
   that no older deployment still has an active export before opening the new recovery path.
4. Review the affected rows and the planned status changes with the owner. Recovery changes
   only pending or processing jobs older than 360 seconds, when an authorized caller reads them.
   PDF recovery reads are the list and per-job status routes. ZIP recovery reads are its status
   route and the check before a new ZIP export. Completed and failed jobs stay unchanged. No
   row, report or stored file is deleted. There is no automatic scheduled sweep.
5. Retest with mocked or approved local data first. Then let the owner make one controlled
   deployed request with the agreed report set and image options. Record selected report IDs,
   duration, final state, download result and answer comparison. Check an old completed download
   and refusal of another user's PDF status. Record the result in #358 before closing it.

A timeout changes the job to failed and supplies a recovery instruction. The conditional write
also checks the stored status and age, so a job that completed during the check stays complete.
The server logs the old job ID, creator, creation time, status and stored path on recovery.
If the recovery write fails, the API returns an error rather than claiming the change was saved.
Worker errors are logged with the job ID; new PDF error text names the failed step without
exposing database or storage details. If an upload succeeds but the completion write fails,
use the logged storage path to inspect that output before any later owner-approved cleanup.

Local Node 22 regression fixtures render real PDFs for 51 reports without photos, 60 reports
with photos, and 270 sites with one report per site with photos on and off. The photo fixture
is a one-pixel PNG and all answers are synthetic. These tests prove inclusion of each fixture
report, answer and comment. They do not measure production database latency or full-size photos.

Measured on November 8, 2026 with Node 22.23.4. Time covers rendering, not process startup or
database and upload calls. Peak RSS covers the separate renderer process.

| Reports | Sites | Fixture photo per report | Render time | Peak RSS | PDF bytes |
|---|---|---|---|---|---|
| 51 | 1 | No | 342 ms | 229264 KiB | 113832 |
| 60 | 1 | Yes | 428 ms | 244592 KiB | 140578 |
| 270 | 270 | No | 1307 ms | 410672 KiB | 501771 |
| 270 | 270 | Yes | 1580 ms | 397296 KiB | 553297 |

Large photo workloads and the existing ZIP memory limit still need the controlled retest.
Cypress coverage is written in `webapp/cypress/e2e/pdf_job_status.cy.ts`; only a human runs it.
