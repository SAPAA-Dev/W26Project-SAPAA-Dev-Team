# SAPAA Web Application Deployment Documentation

> **Verification.**
> This manual was desk-checked on **November 27, 2026** against `sprint-5` at commit
> [`a1b9c2ec`](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/commit/a1b9c2ec)
> ([#564](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/564)). Each command,
> environment variable, migration, storage bucket, scheduled job and library below was compared
> with the code. No new Supabase, Vercel or AWS account was created for this check. **A team member
> who did not write this manual must still follow it on a clean machine with new Supabase, Vercel
> and S3 projects**, and fix each step that fails.

This manual tells a developer how to install SAPAA on their own accounts: a local copy, a new
Supabase project, an S3 bucket and a Vercel project. To release a new version of the **current**
SAPAA Dev production app, use the [SAPAA Dev production deployment guide](sapaa-dev-production-deployment.md).
It covers course `prod`, SAPAA-Dev `main`, the Cybera CI runner and the Vercel promotion button.

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Required Services and API Keys](#required-services-and-api-keys)
4. [Environment Variables](#environment-variables)
5. [Local Development Setup](#local-development-setup)
6. [Database Setup](#database-setup)
7. [Deploying to Vercel](#deploying-to-vercel)
8. [CI/CD and Release Gate](#cicd-and-release-gate)
9. [Post-Deployment Configuration](#post-deployment-configuration)
10. [First Admin Account](#first-admin-account)
11. [Security Checklist](#security-checklist)
12. [Troubleshooting](#troubleshooting)
13. [API Documentation](#api-documentation)
14. [Required Libraries and Dependencies](#required-libraries-and-dependencies)
15. [Maintenance and Updates](#maintenance-and-updates)

---

## Overview

The SAPAA web app is a Next.js 16 application (App Router) in the `webapp/` folder. Stewards and
administrators use it to inspect protected areas and manage the data. It uses:

- **Next.js** and **React 19**, the web framework.
- **Supabase**: PostgreSQL database, Auth (email, Google and Microsoft sign-in) and Storage (GPX
  tracks, KML imports, person photos and the proof of concept files).
- **AWS S3**: inspection photos, homepage photos, finished PDF exports and ZIP exports.
- **Protomaps**: the map tiles. MapLibre GL draws the map.
- **Vercel**: hosting.

**Current production URL:** [https://w26-project-sapaa-dev-team.vercel.app/](https://w26-project-sapaa-dev-team.vercel.app)

---

## Prerequisites

| Tool | Version | Why |
|---|---|---|
| Node.js | 22 (CI uses Node 22, Vercel uses 24.x). Next.js 16 needs at least 20.9. | Build, tests, scripts |
| npm | Comes with Node.js | Installs the packages from `webapp/package-lock.json` |
| Git | Any recent version | Clone the repository |
| Docker Desktop (or another Docker engine) | Running | `npm run dev` starts a local Supabase and a local S3 (LocalStack) in Docker |
| Supabase CLI | 2.118 (the `supabase` dev dependency) | Applies migrations. `npm run dev` installs it into `webapp/scripts/.deps` if it is missing. You can also run it with `npx supabase`. |
| `psql` (optional) | 15 or later | Runs a migration file by hand and checks the database |

Accounts: Vercel, Supabase, AWS (S3 and IAM) and Protomaps. All have a free tier, but Supabase
daily backups need a paid plan (see [Backup Strategy](#backup-strategy)).

---

## Required Services and API Keys

### 1. Supabase Setup

#### Creating a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in.
2. Click **New Project**.
3. Fill in:
    - **Project Name**: for example `sapaa-webapp`.
    - **Database Password**: a strong password. Keep it in a password manager.
    - **Region**: **Canada (Central), `ca-central-1`**. The current projects are there. See
      [data location](sapaa-dev-production-deployment.md#where-the-data-is-g02-host-data-in-canada).
4. Click **Create new project** and wait for it to be ready.

#### Getting Supabase Credentials

In the project dashboard, open **Project Settings → API Keys** (older projects: **Settings → API**):

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`.
- **Publishable key** (older name: `anon` public key) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- **Secret key** (older name: `service_role` key) → `SUPABASE_SECRET`. **Keep it secret.** It
  bypasses row level security.

#### Database Tables

Do not create tables by hand. The 75 files in `webapp/supabase/migrations/` create every table,
function, policy and storage bucket. See [Database Setup](#database-setup).

### 2. AWS S3 Setup

The app keeps these objects in one S3 bucket (`AWS_S3_BUCKET_NAME`):

| Key prefix | What |
|---|---|
| `inspections/` | Photos attached to inspection reports |
| `homepage-image-uploads/` | Photos uploaded from a site page |
| `pdf-exports/` | Finished PDF exports |
| `exports/` | Finished ZIP exports (all files) |

#### Creating an S3 Bucket

1. Log in to the [AWS Management Console](https://console.aws.amazon.com).
2. Open **S3** and click **Create bucket**.
3. Bucket name: a globally unique name, for example `sapaa-inspection-images`. Region:
   `ca-central-1`.
4. Keep **Block all public access** on. The app signs a short-lived URL for every read and upload.
5. Click **Create bucket**.

#### Configuring CORS

The browser uploads with a signed `PUT` and reads with a signed `GET`. In the bucket, open
**Permissions → Cross-origin resource sharing (CORS)** and add your origins:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedOrigins": ["https://your-project.vercel.app", "http://localhost:3000"],
    "ExposeHeaders": ["ETag"]
  }
]
```

`AllowedHeaders` must allow `x-amz-checksum-crc32`, because the photo form sends a CRC32 checksum
with each upload. `*` allows it.

#### Creating an IAM User

1. Open **IAM → Users → Create user**. Do not give it console access.
2. Attach this policy. Replace `your-bucket-name`:

        {
          "Version": "2012-10-17",
          "Statement": [
            {
              "Effect": "Allow",
              "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
              "Resource": "arn:aws:s3:::your-bucket-name/*"
            },
            {
              "Effect": "Allow",
              "Action": ["s3:ListBucket"],
              "Resource": "arn:aws:s3:::your-bucket-name"
            }
          ]
        }

    The app uses `GetObject`, `HeadObject`, `PutObject` and `DeleteObjects`. `s3:ListBucket` lets
    S3 answer 404 for a missing object. Without it S3 answers 403, and the ZIP export fails
    instead of counting the file as missing.
3. Open the user's **Security credentials** tab and click **Create access key**.
4. Keep the **Access key ID** and **Secret access key** in a password manager.

### 3. Protomaps

1. Sign in at [maps.protomaps.com](https://maps.protomaps.com) and create an API key.
2. Set the allowed origins to your exact deployed origin, for example
   `https://your-project.vercel.app`, and `http://localhost:3000` for local work. See
   [Protomaps allowed website](sapaa-dev-production-deployment.md#protomaps-allowed-website).

---

## Environment Variables

`webapp/.env.example` lists the names. The app reads these variables:

| Variable Name | Required | Description | Where to Get It |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL | Supabase → Project Settings → API Keys |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Publishable (anon) key. Row level security applies. | Same page |
| `SUPABASE_SECRET` | Yes | Secret (service role) key. Server only. | Same page |
| `AWS_ACCESS_KEY_ID` | Yes | IAM access key ID | IAM → Users → Security credentials |
| `AWS_SECRET_ACCESS_KEY` | Yes | IAM secret access key | Same page |
| `AWS_REGION` | Yes | Region of the bucket, for example `ca-central-1` | S3 bucket properties |
| `AWS_S3_BUCKET_NAME` | Yes | Bucket name | S3 console |
| `NEXT_PUBLIC_PROTOMAPS_API_KEY` | Yes | Map tiles. Without it the map shows "Map key not set". | maps.protomaps.com |
| `SITE_URL` | No | The stable production address. The sign-in callback uses its origin for redirects. Without it the app uses the forwarded host. It is ignored in development. | Your production URL |

`NEXT_PUBLIC_` values are written into the build. Set them before `next build` runs. A change needs
a new build.

These names are read only by local scripts, not by the deployed app: `AWS_ENDPOINT_URL_S3` (the
local S3 endpoint, set by `npm run dev`), `API_URL` and `SERVICE_ROLE_KEY` (from
`supabase status -o env`), and `SAPAA_QA_FIXTURE_PASSWORD` and `SAPAA_QA_ADMIN_PASSWORD` (QA fixture
scripts). Cypress reads its test logins from `webapp/cypress.env.json`
(copy `webapp/cypress.env.example.json`).

### Environment Variable Format

For a local run against a **hosted** Supabase project, create `webapp/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SECRET=your_supabase_secret

AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=ca-central-1
AWS_S3_BUCKET_NAME=your_bucket_name

NEXT_PUBLIC_PROTOMAPS_API_KEY=your_protomaps_key
```

**Important:**

- Never commit `.env.local`. It is in `.gitignore`.
- `SUPABASE_SECRET` and the `AWS_*` keys are server only. Never give them a `NEXT_PUBLIC_` prefix.
- On Vercel, add the variables in the project settings (see [Deploying to Vercel](#deploying-to-vercel)).

---

## Local Development Setup

### Step 1: Clone the Repository

The course repository is
[UAlberta-CMPUT401/F26project-SAPAA](https://github.com/UAlberta-CMPUT401/F26project-SAPAA). The
deployment copy that Vercel builds is
[SAPAA-Dev/W26Project-SAPAA-Dev-Team](https://github.com/SAPAA-Dev/W26Project-SAPAA-Dev-Team).

```bash
git clone https://github.com/SAPAA-Dev/W26Project-SAPAA-Dev-Team.git
cd W26Project-SAPAA-Dev-Team/webapp
```

### Step 2: Install Dependencies

```bash
npm ci
```

`npm ci` installs the exact versions in `package-lock.json`. It also runs the `prepare` script,
which points Git at the repository hooks in `.githooks/`, and downloads the Cypress binary. CI uses
`npm ci --ignore-scripts`, which skips both.

### Step 3: Run the App

There are two ways to run the app.

**A. Everything local (recommended for development).** Start Docker, then run:

```bash
npm run dev
```

`npm run dev` runs `scripts/local_dev.js`. It:

1. Installs the Supabase CLI into `scripts/.deps` if it is missing.
2. Starts a local Supabase in Docker (`supabase start`).
3. Applies every migration in `supabase/migrations/` in file name order and loads `supabase/seed.sql`
   (sample sites, questions and reports).
4. Creates two seed accounts, `admin@example.com` (approved admin and organization admin) and
   `user@example.com` (approved steward). The password is `SEED_PASSWORD` in
   `scripts/local_supabase.js`. Use these accounts only on a local database.
5. Starts LocalStack (S3) in Docker on `http://127.0.0.1:4566` and creates a bucket with CORS.
6. Starts `next dev` with the local Supabase and S3 values. It ignores the Supabase and AWS values
   in `.env.local`.

The map needs `NEXT_PUBLIC_PROTOMAPS_API_KEY` in `.env.local`.

**B. Against a hosted Supabase project.** Fill in `.env.local` (see above), then run:

```bash
npx next dev
```

### Step 4: Verify Installation

1. Open [http://localhost:3000](http://localhost:3000). You see the sign-in page.
2. Sign in. You see the **Sites** list and the map.
3. If not, check the terminal output, the environment variables, that Docker runs (option A) or
   that the migrations are applied (option B).

### Available Scripts

Run them in `webapp/`.

| Command | Description |
|---|---|
| `npm run dev` | Local Supabase, local S3 and `next dev` on port 3000 (needs Docker) |
| `npm run build` | Production build (`next build`) |
| `npm run start` | Start the production build (`next start`) |
| `npm run lint` | ESLint. CI runs `npm run lint -- --max-warnings 0 --ignore-pattern 'coverage/**'`. |
| `npm test` | Jest |
| `npm run test:ci` | Jest with coverage and the coverage thresholds of `jest.config.ts` (what CI runs) |
| `npm run test:db` | The database suites in `__tests__/db/` against a local Supabase (default `http://127.0.0.1:54321`) |
| `npx tsc --noEmit` | Type check |
| `npx cypress run --spec <spec>` | One Cypress spec. Needs a running app and `cypress.env.json`. |

---

## Database Setup

Nothing applies migrations automatically to a hosted project. CI and Vercel do not run them.

### New test or proof of concept project

Apply all migrations in file name order, the same way `npm run dev` and the E2E workflow do:

```bash
cd webapp
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

`db push` asks for the database password. It applies the 75 files, including the proof of concept
files.

### New production project

Production does not have the proof of concept tables. This is the client's decision: the PoC does
not go on production this term ([winter handoff](winter-handoff.md#where-the-poc-runs)).

1. Open the [migration order](contributing.md#order). Run each file in the SQL editor or with
   `psql`, in the order of the **Step** column. Skip the rows with a dash (-). They are the PoC
   files.
2. On a **new, empty** project, run step 0 (`20260925000000_local_app_schema.sql`) first. It creates
   the base tables that the current production database got from the Winter 2026 team. The
   "never run on production" note in that table is for the existing production database only.
3. Read the note of each step before you run it. Some steps have a check first.

[#697](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/697) and
[#698](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/698) are open questions about
the last three migrations in the rehearsal and about the PoC migrations on production.

### Check the grants

On a new hosted project, check that `service_role` can read the `public` tables. One new project gave
it access to only 39 of 52 tables, and every page failed with "permission denied for table people".
Local Supabase grants this access automatically.

```sql
select tablename from pg_tables
where schemaname = 'public'
  and not has_table_privilege('service_role', format('%I.%I', schemaname, tablename), 'select');
```

The result must be empty. Do not widen the grants of `anon` and `authenticated` to fix it: some
tables are closed to them on purpose. See step 3 of [Run the PoC](winter-handoff.md#run-the-poc).

### Data

`supabase/seed.sql` has sample data only. It is for local and test databases. To move the real
data to a new project, use a dump of the current production database, with the client's approval.
See [Backups and restore](sapaa-dev-production-deployment.md#backups-and-restore-g07-backup-part).
Site boundaries come from the KML import. An admin uploads the SAPAA-Map KML or KMZ file from the
**Sites → Map** page. It fills `protected_areas` and links the sites.

### Storage buckets

The migrations create these private Supabase Storage buckets. You do not create them by hand.

| Bucket | Created by | Size limit | Contents |
|---|---|---|---|
| `kml-imports` | `20261006000000_create_kml_imports_bucket.sql` | 50 MiB | KML and KMZ boundary imports |
| `gpx-tracks` | `20261020000000_create_gpx_tracks.sql` | 50 MiB | GPX tracks of site visits |
| `person-photos` | `20261108000100_person_profile.sql` | 5 MiB | Profile photos |
| `site-condition-photos` (PoC) | `20261102000000_create_poc_sites_assets_conditions.sql` | 15 MiB | Site condition and work order photos |
| `volunteer-certificates` (PoC) | `20261114020000_create_volunteer_certificates.sql` | 15 MiB | Volunteer certificate files |

Inspection and homepage photos, PDF exports and ZIP exports are in S3, not in Supabase Storage.

### Row Level Security (RLS)

The migrations enable RLS and create the policies. Do not write your own policies. Most writes go
through the server with the secret key after a caller check, so the secret key must stay on the server.

To list the `public` tables without RLS:

```sql
select tablename from pg_tables where schemaname = 'public' and not rowsecurity;
```

Step 0 leaves RLS off on the legacy mobile tables (`luperson` and the three `_fnr` tables) on
purpose. See the step 0 note in the [migration order](contributing.md#order). On a local database,
`npm run test:db` runs `__tests__/db/rls.test.ts` and the other policy tests.

On November 27, 2026, the grant check, the RLS query and a read of `storage.buckets` ran read-only
on a local Supabase with all 75 migrations applied. The grant check returned no rows. The RLS query
returned only `luperson`, `sites_list_fnr`, `sites_detail_fnr_test` and `sites_report_fnr_test`.
The five buckets below exist, and all are private. `cron.job` does not exist.

### Scheduled jobs

There are **no scheduled jobs**. No migration calls `cron.schedule`, there is no `pg_cron`
extension in the migrations, and the repository has no `vercel.json`. Work that runs in the
background:

- PDF and ZIP exports run after the request with Next.js `after()`, for up to 300 seconds.
- A stale export job is marked failed when someone reads its status
  ([export job recovery](sapaa-dev-production-deployment.md#export-job-recovery-issue-358)).
- An admin starts the site photo cleanup with a button after a site is deleted.

### User Roles and Approval

The app reads two fields of Supabase Auth `app_metadata`. Only the server can write
`app_metadata`, so a user cannot change their own role.

| Field | Values | Meaning |
|---|---|---|
| `role` | `admin` or `steward` (default) | `admin` can open the admin pages and admin API routes |
| `authenticated` | `true` or `false` | `true` means an admin approved the account. Without it the app shows the waiting page and the API returns 403. |

A Super-User (merge people, rename or remove organizations) is an approved admin whose linked
person has `people.is_super_user = true`.

---

## Deploying to Vercel

### Option 1: Vercel Dashboard

1. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
2. Set:
    - **Framework Preset**: Next.js
    - **Root Directory**: `webapp`
    - **Build Command**: default (`npm run build`)
    - **Output Directory**: default
    - **Node.js Version** (Settings → Build and Deployment): 22.x or 24.x. The current project uses 24.x.
3. Add the variables of [Environment Variables](#environment-variables) for **Production** (and
   **Preview** if previews must work).
4. Apply the migrations first ([Database Setup](#database-setup)). New code fails on old tables.
5. Click **Deploy**.

### Option 2: Vercel CLI

```bash
npm install -g vercel
vercel login
cd webapp
vercel link
vercel --prod
```

Add the environment variables in the dashboard before `vercel --prod`.

### Production branch and promotion

For the current SAPAA Dev app, Vercel tracks SAPAA-Dev `main`, and **Auto-assign Custom
Production Domains** is disabled. A new build is staged, and the client promotes it by hand. Set a
new project the same way: **Settings → Environments → Production**. See
[CI/CD and Release Gate](#cicd-and-release-gate).

---

## CI/CD and Release Gate

### What runs and when

| Workflow | When | What it checks |
|---|---|---|
| `ci.yaml` (CI) | Every push to every branch | `npx tsc --noEmit`, `npm run test:ci` (Jest with coverage thresholds), `npm run build`, lint with `--max-warnings 0`, `mkdocs build --clean`, and the Git hook and release sync tests |
| `e2e.yaml` (E2E) | Pull requests into `main` or `release`, and by hand | 27 Cypress specs against a new local Supabase with the E2E seed |
| `pr-checks.yaml` | Pull requests into `main`, `release` and `sprint-*` | Branch name, PR title and commit message conventions |
| `reviewer-gate.yaml` | Pull requests | The assigned reviewers approved the current head commit |
| `sapaa-dev-release.yaml` | After CI **succeeds** for a push to course `prod` | Copies that exact commit to SAPAA-Dev `main` |
| `gh-pages.yaml` | Push to `main` | Publishes these docs |

All jobs run on the self-hosted runner on the team's Cybera instance.

### How tests gate the deploy

1. A change is reviewed and merged into the sprint branch, then into course `main`. Rulesets require
   the CI jobs and an approval.
2. The release owner moves course `prod` to a reviewed `main` commit.
3. CI runs on `prod`. **If any CI job fails, the release sync does not run**, and nothing reaches
   SAPAA-Dev or Vercel.
4. After CI passes, the sync copies the commit to SAPAA-Dev `main`. Vercel builds it and **stages**
   it. The stable website does not change.
5. The client checks the staged build and selects **Promote to Production**.

Database migrations are not part of this pipeline. A person applies them before the code that needs
them is promoted.

### Why production promotion is manual

It is the client's decision. On October 31, 2026, the client (Frank) approved this flow:
one production link, and he controls what goes live
([ADR-036](architecture-decisions.md#adr-036-sapaa-dev-release-pipeline-with-manual-promotion)).
There is also only one live Supabase project and no staging database, so a build that passes the
tests can still change real data. The manual step lets the client check the staged build first.
The step-by-step release is in [SAPAA Dev production deployment, section 6](sapaa-dev-production-deployment.md#6-set-up-and-use-the-release-pipeline).

---

## Post-Deployment Configuration

### 1. Verify Environment Variables

In Vercel → **Settings → Environment Variables**, check that the 8 required variables are present for
Production. Add `SITE_URL` if you want fixed sign-in redirects.

### 2. Configure Supabase Auth

In Supabase → **Authentication**:

1. **URL Configuration**: set **Site URL** to `https://your-project.vercel.app`. Add these
   **Redirect URLs**:
    - `https://your-project.vercel.app/auth/callback`
    - `https://your-project.vercel.app/auth/confirm`
    - `http://localhost:3000/**` for local work
2. **Email templates → Magic Link**: copy `webapp/supabase/templates/magic_link.html`, with the
   subject "Your SAPAA password reset code". The password reset sends a code with this template.
3. **SMTP**: set a custom SMTP sender for real email. The built-in sender has a low rate limit.
4. **Providers**: Email on. For "Sign in with Google" and "Sign in with Microsoft", turn on
   **Google** and **Azure** and add their client IDs and secrets. Add the Supabase callback URL to
   each provider's app.
5. **Password length**: set the minimum you want (the app itself accepts 6 characters). Write the
   value you set in the [Security Checklist](#security-checklist)
   ([#559](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/559)).

### 3. Smoke test

1. Sign in, open **Sites** and the map. Sites load and Protomaps tiles show.
2. Open a site and a report.
3. Upload a test photo on a **test** project and check that it shows.
4. As an admin, open **Manage** and export a PDF.
5. Check the Vercel runtime logs for failed requests.

---

## First Admin Account

A new project has no admin, so nobody can approve accounts in the app. Make the first one by hand:

1. Open the deployed app and create an account at `/signup` with the admin's email. Accept the terms
   and confirm the email if the project asks for it.
2. In Supabase → **Authentication → Users**, open that user.
3. Set **App Metadata** (raw `app_metadata`) to include:

        {
          "role": "admin",
          "authenticated": true
        }

4. Save. Reload the app. If the admin pages do not show, sign out and sign in again.
5. Optional, for a Super-User: in the SQL editor, set `people.is_super_user = true` for the person
   linked to that login (`person_logins`).
6. Optional, PoC only: add an `organization_admins` row for the admin. No screen adds it
   ([Run the PoC](winter-handoff.md#run-the-poc)).

After that, the admin approves other accounts in the app: **Manage → Accounts**.

---

## Security Checklist

This is the result of the security pass for [#559](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/559).
It has two parts. Part 1 lists what a person can check in the code. Part 2 lists what only a person
with production access can check. **No production system was read or changed for this page, so it
makes no claim about production.**

### Part 1: checked in the code on November 28, 2026

Date: November 28, 2026. Source: `sprint-5` at `7a4f8d63`. Checked by an AI agent session for
Saumya Patel with `git grep` and by reading the files. A team member must repeat the checks before
the release.

| Check | Result | Evidence |
|---|---|---|
| Cypress specs hold no typed email or password | Pass | `webapp/__tests__/cypress-credentials.test.ts` fails when a spec types a literal. Specs read logins from `Cypress.env()`. `cypress.env.json` is ignored by git and `cypress.env.example.json` has only `change-me`. |
| Scaffold login action and the unrouted private page are gone | Pass | `webapp/app/login/actions.ts` and `webapp/private/page.tsx` do not exist. They were removed in the security pass (`b688dc18`, PR #568). |
| No secret in tracked files | Pass, with one note | A search for service-role JWTs, AWS key IDs, Stripe keys, GitHub tokens and private keys found none. The only JWTs are two Supabase keys with `"role":"anon"`, in `FNR/src/services/supabase.ts` and `internal/webapp-deployment.md`. An anon key is public by design, so this is not a leak. The team decides if the old project needs a new key. A search of all branches for the base64 text of `service_role` found 0 commits. |
| No default value for a secret in app code | Pass | No `process.env.<SECRET, KEY, TOKEN or PASSWORD>` has a `||` or `??` fallback in `webapp/` outside the tests. No `NEXT_PUBLIC_` variable holds the service-role key or an AWS key. |
| Seed and test accounts only reach a local database | Pass | `webapp/scripts/e2e_seed.js`, `seed_prototype_demo.js` and `local_organization_admin.js` refuse a Supabase URL that is not `127.0.0.1` or `localhost`. The passwords in these scripts are for the local database only. |
| `.env.local` is not committed | Pass | `git check-ignore` shows `webapp/.gitignore` ignores `.env*`. `webapp/.env.example` has names and no values. |
| Anti-framing, no-sniff and referrer headers | Pass | `webapp/next.config.ts` sets `X-Frame-Options`, `frame-ancestors`, `X-Content-Type-Options` and `Referrer-Policy` on every path. `webapp/__tests__/lib/securityHeaders.test.ts` checks them. |
| Three image routes do not return raw database errors | Pass | `/api/homepage-images`, `/api/homepage-images/[siteId]` and `/api/user-gallery/homepage-upload` return "Failed to load images". |
| Signed-out users cannot reach the app | Pass | `webapp/middleware.ts` sends a signed-out user to `/login`, except for the listed public paths (login, signup, password reset, `/auth`, the terms page and two gallery reads). |
| The read-only API does not fail open | Pass | `webapp/lib/api/v1/server/auth.ts` throws on a database error, so a missing `api_tokens` table gives an error and never access. A token is a hash, can only read (`GET`), and stops when its creator is no longer an approved admin. Whether the table exists in production is **not confirmed**. See [#698](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/698). |
| GitHub Actions use secrets only for the two app keys and the built-in token | Pass, partly | `.github/workflows/*.yaml` use `secrets.DIAGRAMS_APP_KEY`, `secrets.SAPAA_RELEASE_APP_KEY` and `secrets.GITHUB_TOKEN`, and no step prints one. The old run logs were not read. |
| Password rule in the app | **Finding** | The app accepts a password of 6 characters (`app/signup/request/route.ts`, `app/reset-password/page.tsx`, `utils/admin-actions.ts`). The local Supabase file `webapp/supabase/config.toml` also sets 6 and turns email confirmation off. These are local values, but a production project could keep them. The team decides whether to raise the rule. |
| Typed test passwords are hidden in the Cypress log | **Finding, not fixed** | 16 of 35 password entries use `{ log: false }`. 19 entries in 15 specs still show the password in the Cypress command log (for example `disable_site_profile.cy.ts` and `pdf_export.cy.ts`). They are local test accounts. A webapp change is needed, so this page does not fix it. |

### Part 2: needs a production check

Each line stays unchecked until the named person has looked at the production system and written the
date here. Do not tick a line from the code or from this page.

- [ ] Needs production check by lamersc: the Vercel environment variables are set in Vercel and not in
      the source code, and `SUPABASE_SECRET` and the `AWS_*` keys are server only.
- [ ] Needs production check by lamersc: no test, demo or debug account exists in production Supabase
      Auth. Look for `e2e-*@example.com`, `admin@example.com`, `admin@local.test`, `approved-*@example.com`,
      `unapproved-*@example.com` and `*@example.test`. Write which accounts you removed or disabled
      ([#559](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/559)).
- [ ] Needs production check by lamersc: the Supabase Auth settings. Write the value of each: email
      confirmation, minimum password length (the earlier text of this page said 8 "as on production".
      That was not checked), leaked-password protection, Site URL, and Redirect URLs with no
      `localhost` entry.
- [ ] Needs production check by lamersc: RLS is on for every table except the legacy tables named in
      [Row Level Security](#row-level-security-rls), and the grant check in
      [Check the grants](#check-the-grants) returns no rows.
- [ ] Needs production check by lamersc: the `api_tokens` and `people` tables exist
      ([#698](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/698)). See
      [which migrations to check](sapaa-dev-production-deployment.md#production-migration-state-is-not-confirmed).
- [ ] Needs production check by lamersc: the S3 bucket blocks public access and its CORS allows only your
      domains, and the IAM user has only the actions in [Creating an IAM User](#creating-an-iam-user).
- [ ] Needs production check by lamersc: the Protomaps key allows only your origins.
- [ ] Needs production check by lamersc: Vercel auto-assignment of the production domain is off, so each
      release is promoted by hand.
- [ ] Needs production check by lamersc: a database backup exists before each migration
      ([backups](sapaa-dev-production-deployment.md#backups-and-restore-g07-backup-part)).
- [ ] Needs production check by lamersc: the old Actions run logs show no secret. A past log is not in
      the code.
- [ ] Needs a team decision: the security items of [#426](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/426)
      are fixed, filed or closed as not a problem. This pass did not review #426.

---

## Troubleshooting

### "Unable to connect to Supabase"

1. Check `NEXT_PUBLIC_SUPABASE_URL` and the publishable key.
2. Check that the Supabase project is not paused.
3. Check [status.supabase.com](https://status.supabase.com).

### "Authentication not working"

1. Check the Site URL and redirect URLs (see [Post-Deployment Configuration](#post-deployment-configuration)).
2. Check that the account has `app_metadata.authenticated = true`. Otherwise the app shows the
   waiting page.
3. For Google or Microsoft, check the provider settings in Supabase and in the provider's app.

### "permission denied for table ..."

Run the grant check in [Check the grants](#check-the-grants).

### "No sites found" or empty data

1. Check that the migrations ran and the tables have data.
2. Check `SUPABASE_SECRET`.

### "S3 uploads failing"

1. Check the four `AWS_*` variables.
2. Check the IAM policy and the bucket CORS.
3. See [Photos and S3 troubleshooting](sapaa-dev-production-deployment.md#8-photos-and-s3-troubleshooting).

### "Map key not set" or "Invalid origin for API key"

Set `NEXT_PUBLIC_PROTOMAPS_API_KEY` before the build, and allow the exact origin in Protomaps.

### "Build fails on Vercel"

1. Read the build log in Vercel.
2. Run `npm ci && npm run build` locally with Node 22.

### Blank page or runtime errors after deploy

1. Check that the variables are set for the Production environment.
2. Redeploy after you change a variable.
3. Read the Vercel runtime logs.

---

## API Documentation

The [API Documentation](api-documentation.md) describes every route under `webapp/app/api`,
including [REST API v1](api-documentation.md#1a-rest-api-v1-apiv1), and the `/auth/*` and
`/signup/request` routes. On a running app, `/api-docs` opens Swagger UI for the part of the API
that `GET /api/openapi` describes.

| Group | Routes |
|---|---|
| Photos and galleries | `/api/gallery`, `/api/site-images`, `/api/sites/{siteId}/gallery`, `/api/homepage-images`, `/api/user-gallery/*` |
| Uploads | `/api/s3/presign`, `/api/s3/presign-homepage-images` |
| Exports | `/api/pdf`, `/api/pdf/status/{jobId}`, `/api/export`, `/api/export/status/{jobId}` |
| Profile and access | `/api/profile`, `/api/access-request`, `/api/access-terms` |
| REST API v1 | `/api/v1/*`: sites, reports, photos, map, tracks, the signed-in user, admin tokens, the data API for personal access tokens, and the PoC organization routes |
| Auth | `/auth/callback`, `/auth/confirm`, `/auth/password-reset/request-code`, `/auth/password-reset/verify-code`, `/signup/request` |
| OpenAPI | `/api/openapi` |

---

## Required Libraries and Dependencies

This list matches `webapp/package.json` at `7a4f8d63` (the `sprint-5` head on November 28, 2026).
"Not imported" means that no file in the
app source, the scripts or the tests imports the package at that commit.

### Production Dependencies

| Package | Purpose |
|---|---|
| `next` | Next.js framework |
| `react`, `react-dom` | React (pinned to 19.2.0) |
| `@supabase/supabase-js` | Supabase client |
| `@supabase/ssr` | Supabase sessions in cookies on the server |
| `@aws-sdk/client-s3` | S3 reads, writes and deletes |
| `@aws-sdk/s3-request-presigner` | Signed S3 URLs |
| `maplibre-gl` | The map |
| `@mapbox/togeojson`, `@xmldom/xmldom` | Read KML files (boundary import and PoC boundary upload) |
| `fflate` | ZIP export, KMZ files and GPX text decoding |
| `@react-pdf/renderer` | PDF exports |
| `p-limit` | Limits parallel reads in the PDF export |
| `chart.js`, `react-chartjs-2` | Admin dashboard charts |
| `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | Drag and drop in the form editor |
| `lucide-react` | Icons |
| `motion` | Animations in the v2 screens |
| `react-joyride` | Guided tour |
| `react-markdown`, `remark-gfm`, `rehype-raw` | Markdown text in form questions and reports |
| `swagger-ui-react` | The `/api-docs` page |
| `validator` | Input checks in the password reset routes |
| `dotenv` | Reads the local Supabase values in the local scripts |
| `@testing-library/user-event` | Used by the tests only. It is listed under dependencies. |
| `@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled` | Not imported |
| `axios`, `react-icons`, `next-swagger-doc`, `nodemon` | Not imported |

### Development Dependencies

| Package | Purpose |
|---|---|
| `typescript`, `@types/*` | Type check |
| `eslint`, `eslint-config-next` | Lint |
| `jest`, `jest-environment-jsdom`, `ts-jest`, `identity-obj-proxy` | Jest tests (see `jest.config.ts`) |
| `ts-node` | Lets Jest read `jest.config.ts` |
| `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom` | Component tests |
| `whatwg-fetch` | `fetch` in the Jest environment (`jest.setup.ts`) |
| `cross-fetch`, `node-fetch`, `undici` | Not imported |
| `cypress` | Browser tests |
| `supabase` | Supabase CLI for local Supabase and migrations |
| `tailwindcss`, `@tailwindcss/postcss`, `postcss`, `autoprefixer` | CSS |

### Installation

1. Install Node.js 22 and npm.
2. In `webapp/`, run `npm ci`. It installs the versions in `package-lock.json`.
3. On a machine without a browser (for example a CI runner), use `npm ci --ignore-scripts` to skip
   the Git hook setup, or set `CYPRESS_INSTALL_BINARY=0` to skip the Cypress download.
4. To add or update a package, run `npm install <package>@<version>` and commit both
   `package.json` and `package-lock.json`.

---

## Maintenance and Updates

### Updating Dependencies

```bash
npm outdated
npm install <package-name>@<version>
```

Run the type check, `npm run test:ci`, the lint and the build after each update. Commit
`package-lock.json`. `__tests__/security/next-version.test.ts` fails if Next.js is older than the
version that fixes the Server Actions advisory.

### Rollback Procedure

Use [Roll back a release](sapaa-dev-production-deployment.md#10-roll-back-a-release): promote the
last verified deployment in Vercel. A rollback does not undo database migrations. Check that the
older code works with the current tables first.

### Monitoring

- **Vercel**: runtime logs and analytics.
- **Supabase**: database, Auth and Storage logs.
- **AWS**: S3 metrics and CloudWatch.

### Backup Strategy

- **Database**: Supabase daily backups need the Pro plan. The current project has none. Make a dump
  before each release and each migration. See
  [Backups and restore](sapaa-dev-production-deployment.md#backups-and-restore-g07-backup-part).
- **Supabase Storage and S3**: not in the database backups. Copy them separately, or turn on S3
  versioning.
- **Code**: the Git repositories.
- **Credentials**: a password manager.

---

## Support and Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [AWS S3 Documentation](https://docs.aws.amazon.com/s3/)

---

**Document Version:** 3.0
**Last Updated:** November 27, 2026
**Prepared for:** Stewards of Alberta's Protected Areas Association
