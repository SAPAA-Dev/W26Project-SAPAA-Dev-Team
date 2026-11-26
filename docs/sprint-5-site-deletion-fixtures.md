# Sprint 5 site deletion QA fixtures

This runbook covers [issue #583](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/583)
and US 2.0.4. The original storage and deletion evidence used
[PR #533](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/533), revision
`f9ae7a654bcfa60d87c2de2152fe84e9dfd7def9`. For replay, use the combined #614 revision
`1be8a62353a190b1326f11f441192c3772eb8a71`, which includes the deletion feature and
the classic dialog focus fix. Use a new disposable Supabase project. The regular
local project and deployed application are outside this run.

## Prepare the target

Use Node 22, the Supabase CLI and local Docker. Install web app dependencies in this checkout and
in a separate checkout of the candidate revision. From this checkout's root, substitute the
candidate checkout path in the following commands.

```sh
candidate=/absolute/path/to/clean-candidate-checkout
revision=1be8a62353a190b1326f11f441192c3772eb8a71
stack=
if state=$(git -C "$candidate" status --porcelain) && test -z "$state" &&
  git -C "$candidate" fetch origin "$revision" &&
  git -C "$candidate" switch --detach "$revision" &&
  test "$(git -C "$candidate" rev-parse HEAD)" = "$revision"
then
  stack=$(mktemp -d) &&
  mkdir "$stack/supabase" &&
  cp -R "$candidate/webapp/supabase/migrations" "$candidate/webapp/supabase/templates" \
    "$candidate/webapp/supabase/seed.sql" "$stack/supabase/" &&
  sed -E -e 's/^project_id = .*/project_id = "sapaa_qa_delete_583"/' \
    -e 's/5432([0-9])/5582\1/g' -e 's/:3000/:55800/g' \
    "$candidate/webapp/supabase/config.toml" > "$stack/supabase/config.toml" &&
  supabase start --workdir "$stack" -x studio,postgres-meta,edge-runtime,logflare,vector,realtime
else
  printf '%s\n' 'Could not check out the pinned revision in a clean candidate. QA setup stopped.' >&2
  false
fi
```

Point the candidate Next server at the Supabase API on `http://127.0.0.1:55821`. Load its
publishable and service role keys from `supabase status --workdir "$stack" -o json` into
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET` privately. Set
`NEXT_PUBLIC_SUPABASE_URL` to that API. Start Next directly at `127.0.0.1:55800`, for example
with `npx next dev --webpack --hostname 127.0.0.1 --port 55800` from the candidate's
`webapp/`. Use a clean shell and checkout with local service settings. The cleanup uses the
local Supabase Storage bucket `site-condition-photos`.

## Seed and exercise the cases

Set `SAPAA_QA_ADMIN_PASSWORD` privately for a synthetic login. Generate a new eight-character
hexadecimal token for each independent ledger. Sign in as `qa583-<token>-admin@example.test`.
The fixture command prints the two site IDs and paths to match database and Storage observations.

```sh
token=$(node -e 'process.stdout.write(require("node:crypto").randomBytes(4).toString("hex"))')
node webapp/scripts/qa/site-delete-fixtures.mjs "$stack" ledger "$token"
```

| Fixture | Expected data before deletion |
| --- | --- |
| Archived `Delete me` | One each of steward, track, page field, asset, order, time entry, assignment, party, role, certificate requirement and sign-up. Two reported conditions. One unique unshared condition or completion photo. |
| Inspection data | One report, one answer, one report attachment and one homepage image. The dialogs combine the attachment and homepage counts into a row with value 2. |
| Active `Keep me` | One condition references the same shared photo. The storage folder also has an unrelated object. |
| Boundary | One synthetic polygon linked to the archived site. The map API keeps it after deletion and clears the site link. |

For S5-DEL-04, use Tab to reach the classic permanent-delete button and press Enter.
Confirm that Cancel has focus. Dismiss with Cancel and check that focus returns to the opening
button. Open the dialog again and repeat with Close. Confirm the site and cleanup queue remain
unchanged after both dismissals.

Compare the impact RPC for the archived site with the table before opening the v2 Archived sheet
and the classic `/admin/sites/archived` page. Run each destructive path on its own ledger. For
archive and restore, check that the linked records, objects and queue have the same state after
the operation. For permanent delete, confirm that the site and cascade rows are gone and the
report and attachment links remain. The report, attachment and homepage rows should have null
site IDs. Verify that only the unshared object disappeared from the bucket.

For failed cleanup and the two retry directions, stop only
`supabase_storage_sapaa_qa_delete_583`, confirm permanent deletion, and check that the cleanup
job remains pending while the site is gone. Start that Storage container, wait for its bucket
to respond, and retry in the other interface. Use a second ledger for the reverse direction.

| Optional variant | Use |
| --- | --- |
| `stale` | After a normal delete, insert a pending job for the object still referenced by `Keep me`. Retry should complete the job and keep the object. |
| `batch` | With an empty pending queue, insert 101 jobs and 101 real synthetic objects. A retry should remove 100, and a second retry should remove the last one. |
| `reuse` | Upload three synthetically owned paths. The first two are prequeued in pending and completed states. The third is the valid control. Verify that the condition route refuses the first two paths and accepts the control. Run this after the cleanup cases. |

Run a variant with `node webapp/scripts/qa/site-delete-fixtures.mjs "$stack" <variant> "$token"`.
Discard this disposable project when done with `supabase stop --workdir "$stack" --no-backup`.

## Execution record

See the [case evidence and remaining checks](traceability-matrix.md#sprint-5-site-deletion-qa-583)
recorded on November 24, 2026. The tested target used local PostgreSQL 17, Supabase Storage, Node
22 and Chrome 158. The reset run covered the full site ledger and both cleanup retry directions.
The local database suite passed 14 cases, including both close/delete races. The candidate's eight
targeted Jest suites passed 117 tests. The Sprint 5 QA branch passed 4,134 Jest tests with 289
skipped. TypeScript, changed-file ESLint and the MkDocs build passed.

Chrome reproduced the classic keyboard focus issue on the original candidate. With the focus fix
applied to that candidate, opening the confirmation moved focus to Cancel, and Cancel and Close
both returned focus to the original button.

![Classic delete confirmation with a visible focus outline on Cancel](images/qa583-classic-delete-cancel-focus.png)

The image shows the 13-label dialog of candidate revision
`f9ae7a654bcfa60d87c2de2152fe84e9dfd7def9` with the focus fix applied by hand. It is not a
screenshot of this branch head or of the deployed application.

The production SHA remains unverified under [#574](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/574).
