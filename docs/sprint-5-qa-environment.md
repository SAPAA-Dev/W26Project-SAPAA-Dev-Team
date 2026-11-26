# Sprint 5 QA environment

This runbook covers [issue #574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574)
and the `S5-X-20` isolation gate. The environment uses a dedicated local Supabase project,
LocalStack bucket and Mailpit inbox. Use synthetic accounts, fixtures and objects.

## Start and verify

Use Node 22, Docker Desktop or a local Docker socket, and the repository's Supabase CLI version.
Install the web app dependencies in the runbook checkout and the candidate checkout. The two may
be the same. Use a clean checkout without local application environment files. For a feature on
an open PR, check out its exact head or an integration candidate that contains it.

From the runbook checkout root, run these commands with the candidate repository root as the
last argument. Keep the redacted output with the case evidence.

```sh
node webapp/scripts/sprint5_qa.mjs start /absolute/path/to/candidate
node webapp/scripts/sprint5_qa.mjs dev /absolute/path/to/candidate
```

| Service | QA value |
| --- | --- |
| App | `http://127.0.0.1:55300` |
| Supabase project | `sapaa-sprint5-qa` |
| Supabase API | `http://127.0.0.1:55321` |
| PostgreSQL | `127.0.0.1:55322` |
| Mailpit inbox | `http://127.0.0.1:55324` |
| LocalStack S3 | `http://127.0.0.1:5566` |
| S3 bucket | `sapaa-sprint5-qa` |

The launcher uses the candidate's commit, migrations, sample seed and mail templates. It passes
local service settings and generated local credentials to Next. Shell credentials and endpoint
overrides are excluded from that process. The web app and LocalStack listen on loopback. The
Supabase CLI can publish development ports on all interfaces. Use this stack on a trusted local
machine and do not forward those ports. The stack does not provision live services.

Before entering fixtures, open the local app, check the app address, and inspect the network
requests for the flows you will test. Supabase and storage requests must match the table. Confirm
that an auth email for a synthetic address goes to the Mailpit inbox when the case uses email.
Save the source SHA, case IDs, date and observations. Exclude credentials, signed URLs and email
contents from the evidence.

## Reset between sections

Stop the Next process first. `reset` applies the candidate migrations and sample seed again,
clears Mailpit and recreates the QA bucket. Recreate the synthetic accounts, records and objects for
the next section after the gate passes.

```sh
node webapp/scripts/sprint5_qa.mjs reset /absolute/path/to/candidate
node webapp/scripts/sprint5_qa.mjs check /absolute/path/to/candidate
```

To change the source SHA, stop the old environment first. `stop` removes the dedicated stack and
its disposable data. It leaves the standard `webapp` Supabase project and local development bucket
in place.

```sh
node webapp/scripts/sprint5_qa.mjs stop
```

## Evidence on November 24, 2026

| Check | Recorded outcome |
| --- | --- |
| Course release source | The successful [course release workflow](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/actions/runs/43621538637) and [deployment repository revision](https://github.com/SAPAA-Dev/W26Project-SAPAA-Dev-Team/commit/eb8dd2030f3f6a29b78eb3bff61dca5860685c52) identify `eb8dd2030f3f6a29b78eb3bff61dca5860685c52`. GitHub's deployment record `7791224783` shows Vercel completed a deployment for this SHA on November 14. |
| Production alias | The public `/login` returned HTTP 200. The exact deployment URL redirected to Vercel SSO, so the active alias-to-deployment mapping remains unverified. Issue owner `jaydonos` needs the release owner to confirm the active deployment in Vercel. [Vercel deployment](https://vercel.com/sapaa-devs-projects/w26-project-sapaa-dev-team/74UE5Dhf4DXiFjRF2k7GTUpAQDqC) |
| Tested app source | The recorded gate result applies to `5e6009cfec2a9ed1461a8b941fd592fdd8788440` from `sprint-5`. That SHA is the base commit of this branch, not the branch head. Record a new SHA and gate result before testing later pull request heads. |
| `S5-X-20` | Start, reset and repeat check passed. The dedicated PostgreSQL query, Auth health request and S3 write/read/delete probe passed. Mailpit captured one synthetic recovery email. Chrome loaded local `/login` with HTTP 200. Its requests went to the local app and the public Google Fonts asset hosts. Unit checks refused remote or default local service URLs and verified that SDK presigned URLs use the QA bucket. No log or artifact for the live gate or the Chrome result is in this repository. They remain recorded but unverified. |

The production alias check used read-only requests. Run the checks that write data on the verified
QA stack.
