# SAPAA web app

The web app for the Stewards of Alberta's Protected Areas Association (SAPAA). Volunteer
stewards visit about 270 protected areas and file a site inspection report after each visit. The
app replaces the manual handling of these reports. Stewards fill in reports, attach photos, link
GPX tracks to a visit and look back at earlier reports. Admins manage sites, people, memberships,
access requests, the inspection form and the report data, and export reports. The proof of
concept pages in `app/v2/org/` add organizations, site assets, conditions, work orders, work
parties, certificates and volunteer hours.

The [User Guide](../docs/user-guide/index.md) and the
[Screen Reference](../docs/user-guide/screen-reference.md) describe each screen.

## Stack

* Next.js 16 (App Router) with React 19 and TypeScript 5
* Supabase for auth, the Postgres database and file storage (`@supabase/ssr`, `@supabase/supabase-js` 2)
* AWS S3 for inspection photos (served with presigned URLs)
* Tailwind CSS 4 and MUI 7 for the UI, MapLibre GL 6 with Protomaps tiles for maps, Chart.js
  for the dashboard
* `@react-pdf/renderer` for PDF exports
* Jest 30 and Testing Library for unit tests, Cypress 15 for E2E tests

## Quick start

You need Node.js 22 (the version CI uses) and Docker. Start Docker first.
The root `.nvmrc` selects Node 22. With nvm:

```bash
nvm install
nvm use
cd webapp
npm install
npm run dev
```

Open <http://localhost:3000/login> and sign in with a seed account (see
[Seed accounts](#seed-accounts)). The first run downloads the Supabase and LocalStack Docker
images, so it takes longer than the next runs.

## Environment variables

`npm run dev` sets the local Supabase and S3 values itself, so a local run needs no `.env.local`.
To run against a hosted Supabase project or to build for production, copy `.env.example` to
`.env.local` and fill in the values. `.env.local` is gitignored. Never commit real values.

| Variable | Required | Where the value comes from | Read by |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project API settings | Browser and server |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase public API key. Row level security applies. | Browser and server |
| `SUPABASE_SECRET` | Yes | Supabase server API key. It bypasses row level security. Never give it a `NEXT_PUBLIC_` prefix. | Server only |
| `AWS_ACCESS_KEY_ID` | Yes, for photos | Team AWS IAM credential | Server only |
| `AWS_SECRET_ACCESS_KEY` | Yes, for photos | Matching AWS credential | Server only |
| `AWS_REGION` | Yes, for photos | Region of the photo bucket | Server only |
| `AWS_S3_BUCKET_NAME` | Yes, for photos | Name of the photo bucket | Server only |
| `NEXT_PUBLIC_PROTOMAPS_API_KEY` | Yes, for map tiles | Protomaps account. The value is put in the build, so set it before `npm run build`. Without it the v2 map shows **Map key not set**. | Browser |
| `SITE_URL` | No | Public origin of the app, for example the stable production address. The sign-in callback uses it for its redirect. `next dev` ignores it. | Server only |
| `AWS_ENDPOINT_URL_S3` | No | Set by `scripts/local_s3.js` to send S3 calls to LocalStack. Do not set it for production. | Server only |

The production values and the Vercel settings are in the
[production deployment runbook](../docs/sapaa-dev-production-deployment.md#4-environment-variables).
To see map tiles in a local run, export `NEXT_PUBLIC_PROTOMAPS_API_KEY` in your shell before
`npm run dev`. A production key accepts only the production origin.

## Run locally

```bash
npm run dev
```

`npm run dev` runs `scripts/local_dev.js`. It checks the missing tools and installs them into
`scripts/.deps` (gitignored): the webapp npm packages go to `node_modules`, and the Supabase CLI is
installed non-globally into `scripts/.deps`. It then starts a local Supabase, applies the migrations,
loads `supabase/seed.sql`, creates the seed admin and steward accounts, starts LocalStack for S3
(the LocalStack 3.x Docker image, no `lstk` CLI and no login), and then starts `next dev` on
[http://localhost:3000](http://localhost:3000) with the local URLs and keys. Mailpit stays stopped:
the seed accounts are already confirmed, so no local mail inbox is needed.

### Seed accounts

Local only:

| Email | Role |
| --- | --- |
| `admin@example.com` | Admin |
| `user@example.com` | Steward (`Sample Steward`). Five sample reports belong to this account. |

The password is `SEED_PASSWORD` in `scripts/local_supabase.js`. Sign in at `/login`. An approved
account that opens `/sites` goes to the current interface at `/v2/sites`. The older pages
(`/sites`, `/detail`, `/admin`, ...) are still in `app/`.

The only tool you must install yourself is Docker. Docker is a system service, so the script cannot
install it. The script uses only the tools it downloaded; it does not use a global Supabase CLI,
a global LocalStack CLI, or a global `next`.

LocalStack has no authentication and is published on all interfaces, so anything on your network
can read or write the dev bucket. Run `npm run dev` on a network you trust.

To run against a hosted Supabase project instead, set the variables in `.env.local` and run
`npx next dev`. There is only one hosted Supabase project and it holds production data.

### Prototype demo data

The local startup seed links `admin@example.com` to **Riverlot 56 Natural Area Society** as an
organization admin. This enables **Organization > Certification types** and work party setup
for Riverlot. It does not grant access to Edmonton Area Land Trust or any other organization.
The link is also restored by `scripts/ensure_seed_accounts.js`, used by `dev_prototype.sh`.
The seed checks the local URL and the account's approved admin role before it writes the link.
A repeat run keeps an existing link and its audit fields. Hosted organization links are still
managed by a human.

`npm run dev` loads the base site and report data from `supabase/seed.sql`. For more demo data (about 40 Alberta protected areas,
their sites, five years of reports and demo stewards), run this once while the local Supabase runs:

```bash
node scripts/seed_prototype_demo.js
```

Each demo report includes a Q42 visit reason: Routine monitoring, Follow-up visit, Wildlife survey
or Steward visit. The script requires the Q42 question from `supabase/seed.sql` before it replaces
demo records. It deletes and rebuilds its demo sites and reports, so do not run it to update records
that you need to keep.

The script refuses a Supabase URL that is not `localhost` or `127.0.0.1`. It deletes and inserts
again only the rows that it owns, so you can run it again. It calls the `supabase` command, so a
Supabase CLI must be on your `PATH`.

### Restart without new migrations

`scripts/dev_prototype.sh` starts `next dev` on port 3000 against the local Supabase as it is now.
It does not apply migrations. Use it when the local database has migrations from another branch and
`npm run dev` stops with "Remote migration versions not found". Before you run it, the local
Supabase and LocalStack must run (for example, from an earlier `npm run dev`), and the `supabase`
command must be on your `PATH`. It creates the seed accounts again if they are missing.

```bash
bash scripts/dev_prototype.sh
```

### Proof of concept tables

The migration `20261102000000_create_poc_sites_assets_conditions.sql` and the later proof of
concept migrations add the tables for the pages in `app/v2/org/` (organizations, site assets,
site conditions, work orders, work parties, certificates and API tokens). `npm run dev` applies
them to the local database like every other migration. They are not for the production database.
In the [migration order](../docs/contributing.md#order), each one has a dash (-) in the Step column. The
[winter handoff](../docs/winter-handoff.md#run-the-poc) tells how to run the proof of concept.

### Sprint 5 QA environment

`scripts/sprint5_qa.mjs` starts an isolated QA copy of a candidate checkout on its own ports
(the app on port 55300), separate from `npm run dev`. See
[docs/sprint-5-qa-environment.md](../docs/sprint-5-qa-environment.md).

For deployment, see the [production deployment runbook](../docs/sapaa-dev-production-deployment.md).

## Tests and checks

Run these in `webapp/` before you open a PR. CI blocks on all of them.

```bash
npm test                          # Jest unit tests
npm run test:ci                   # Jest with coverage, as CI runs it
npm run lint -- --max-warnings 0 --ignore-pattern 'coverage/**'  # ESLint, as CI runs it
npx tsc --noEmit                  # type check
npm run build                     # production build (needs the environment variables)
```

`npm run test:ci` writes `coverage/`. `eslint.config.mjs` does not ignore that folder, so keep the
`--ignore-pattern` option.

Tests outside `__tests__/db/` mock Supabase and S3. Database tests use local Supabase when
`SUPABASE_LOCAL_URL` is set. Jest then uses one worker because those suites change shared
schemas and seed records.

Normal Jest runs use at most two workers. Each worker loads its own TypeScript compiler and DOM.
For a worker crash (`SIGSEGV` or an unexpected process exit), first check `node --version` and
use Node 22. Then run the suite in one process:

```bash
npm test -- --runInBand
```

`SIGSEGV` is a native process crash, not a failed test assertion. A test file named in that error
can be the file the worker was running when Node crashed. If it still occurs on Node 22 with
`--runInBand`, keep the Node version and the operating system crash report with the test output.
Do not increase the heap limit without evidence of a heap error.

## Contributing

See [docs/contributing.md](../docs/contributing.md) for branches, commits, the PR process and the
order of the production database migrations.

## Cypress tests

The e2e specs read test account logins from `Cypress.env()`. Copy `cypress.env.example.json` to
`cypress.env.json` (gitignored) and fill in an approved admin, an approved steward and an
unapproved account. Never commit real passwords, and never use production accounts.

### Run E2E locally (same as the `E2E` GitHub workflow)

Needs Docker and the Supabase CLI. The seed script creates local-only test users and prints the env.
The GPX seed data needs the local Storage, so `storage-api` and `imgproxy` are not excluded.
On a reused local database, the E2E seed creates a missing Q42 visit-reason fixture and its
dependencies without changing existing question definitions. If the seed fails, it does not
print the environment values; fix the reported error and rerun it before starting Cypress.

```bash
cd webapp
supabase start -x studio,postgres-meta,edge-runtime,logflare,vector,mailpit,realtime,supavisor
node scripts/e2e_seed.js > .env.e2e        # .env* is gitignored
set -a && . ./.env.e2e && set +a
npm run build && npx next start -p 3000 &
npx cypress run --spec "$(grep -o 'cypress/e2e/[^ ]*' ../.github/workflows/e2e.yaml | tail -1)"
supabase stop
```

CI runs only the specs listed in `E2E_SPECS` in `.github/workflows/e2e.yaml`. Most others need the
production inspection form, fixed report ids or S3, which the local seed does not have. The comment
above `E2E_SPECS` gives the reason for each excluded spec.

### Database rule tests

`__tests__/db/rls.test.ts` checks the row level security policies and function grants on the local
Supabase, signed in as the seeded users with the publishable key. It runs the seed script itself.
Without `SUPABASE_LOCAL_URL` the database suites skip, so `npm test` and CI need no database.
When this variable is set, `npm test` includes the database suites and runs with one worker.
Several SQL suites also need `SUPABASE_LOCAL_DB_URL` and `psql` on the PATH.
Keep local Storage running: the shared seed uploads GPX files.

```bash
cd webapp
npx supabase start -x studio,postgres-meta,edge-runtime,logflare,vector,mailpit,realtime,supavisor
npx supabase status  # copy its local Database URL for the next export
export SUPABASE_LOCAL_URL='http://127.0.0.1:54321'
export SUPABASE_LOCAL_DB_URL='<local Database URL from status>'
npm run test:db      # sets SUPABASE_LOCAL_URL=http://127.0.0.1:54321 unless you set it
npx supabase stop
```
