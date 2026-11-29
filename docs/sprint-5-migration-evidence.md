# Sprint 5 migration rehearsal

[Issue #573](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/573) tracks the database
checks in the [Sprint 5 QA plan, section 3.1](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md#31-database-migrations).
The source of the rehearsal baseline was Sprint 5 commit `5e6009cfec2a9ed1461a8b941fd592fdd8788440`.
The rehearsal used a fresh Docker Supabase project, CLI 2.118.0, PostgreSQL 17 and Node 22.
It used synthetic records and discarded the project after the run.

## Reproduce the rehearsal

Run these commands from the repository root with a local Docker socket and the Supabase CLI. This
rehearsal uses local ports 56320–56329. Keep any existing projects on other ports.

```sh
git fetch origin \
  5e6009cfec2a9ed1461a8b941fd592fdd8788440 \
  7289e4efb24efa4a425108d4aeac5306117b3937 \
  f9ae7a654bcfa60d87c2de2152fe84e9dfd7def9 \
  2845b76433789dcf5182c8c0079629db5869ff21 \
  8ab00a9ee771dad09ddfd341e76f4de7f05441a3 \
  499405b2176321907c19721c8b1f5bcec7e06382
bash webapp/scripts/verify_sprint_5_migrations.sh
```

The runner creates a Supabase project with a new name. It copies the pinned baseline migrations
into that project, disables application seeding, and sends each candidate SQL file to the new
database container with `ON_ERROR_STOP`. PostgREST receives only loopback HTTP requests. Record
the printed case IDs and results. Keep service startup and status files out of shared evidence.
The runner stops its project and discards its data on exit.

## Candidate sources and release dependencies

Each migration source is a merged pull request. The pins name the merged commit, and each pinned
file still matches `sprint-5`, so a reviewer can repeat this exact input set. For the release,
repeat the checks with the final reviewed migrations and record the application SHA that serves
the QA target.

| Order | SQL file | Source commit |
| --- | --- | --- |
| 1 | `20261120173041_remove_unlinked_organization.sql` | [#541](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/541), `7289e4efb24efa4a425108d4aeac5306117b3937` |
| 2 | `20261120180000_complete_site_delete_impact.sql` | [#533](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/533), `f9ae7a654bcfa60d87c2de2152fe84e9dfd7def9` |
| 3 | `20261120183510_rename_organization.sql` | [#541](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/541), `7289e4efb24efa4a425108d4aeac5306117b3937` |
| 4 | `20261120190000_link_gpx_tracks_to_visits.sql` | [#534](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/534), `2845b76433789dcf5182c8c0079629db5869ff21` |
| 5 | `20261120200000_update_site_asset.sql` | [#535](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/535), `8ab00a9ee771dad09ddfd341e76f4de7f05441a3` |
| 6 | `20261123000000_add_report_archive_notes.sql` | [#556](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/556), `499405b2176321907c19721c8b1f5bcec7e06382` |

The Sprint 5 release gate remains open. Jayden Ngo (`jaydonos`) tracks the QA retest under
[#573](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/573). Alissa Pepino and Jayden
are the Green schema reviewers listed in [project management](project-management.md). Saumya
Patel (`snp05016`) owns the release record and the production deployment tickets.
Zanab Akbar (`Zanab-Akbar`) owns the deployment documentation check. Abhinav Bhattarai
(`abhinav-bhattarai8`) owns the GPX and report archive browser fixtures.
See [#565](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/565),
[#554](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/554),
[#564](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/564),
[#584](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/584), and
[#592](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/592).

## November 24, 2026 evidence

The runner refused a TCP Docker endpoint before creating a project.
Each first-pass and repeat-pass entry returned exit status 0. The repeat pass emitted the expected
already-exists notices for the queue, GPX index and archive notes. The GPX insert policy was
already gone. The organization and site snapshots matched after both passes. The pending cleanup
snapshot matched after the repeat.

| Migration | First pass | Repeat pass |
| --- | --- | --- |
| `20261120173041` | OK | OK |
| `20261120180000` | OK | OK |
| `20261120183510` | OK | OK |
| `20261120190000` | OK | OK |
| `20261120200000` | OK | OK |
| `20261123000000` | OK | OK |

The database returned one each for steward, track, page field, asset, order, time entry, assignment,
party, role, certificate requirement, sign-up, report, answer, attachment and homepage image.
It returned two conditions and one unshared photo. Reusing one photo path within the target site
counted it once. A second path referenced by a different site did not count toward cleanup.

The November 25 replay confirmed that a forced cleanup-queue insert refusal left the site row,
complete impact result and queue contents unchanged.
Authenticated database reads and writes to the cleanup queue returned SQLSTATE `42501`.
A service-role read returned the pending job. SQL grant checks confirmed service access and denied
anonymous and authenticated execution for seven migration RPCs. The GPX foreign key cleared the
link when the visit was deleted, and the track row survived. The authenticated GPX insert was
refused, and a service-role insert with a visit succeeded.

Before applying the asset migration, PostgREST returned `404 / PGRST202` for the missing function.
After its schema reload, the same request reached the new function and returned
`404 / PT404` for the nonexistent asset. A forced archive note insert refusal rolled back the
report archive. After a successful archive, a fresh service-role database connection read one
persisted note with the same archive time as its report.

See the [case outcomes](traceability-matrix.md#sprint-5-migration-qa-573) for the release gates and
the remaining app, browser and storage checks.

## November 27, 2026 evidence (all Sprint 5 migrations)

This run closes [#697](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/697). It adds
the three migrations that came after the November 24 run.

* Source commit: `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e`.
* Target: local Docker Supabase project `webapp` (Colima 0.10.3), Supabase CLI 2.121.0,
  PostgreSQL 17.11, Node 26.7.0. No hosted project was used.
* Tester: local automated run. All records are synthetic `QA ...` rows.

### Steps

1. Start a disposable local Supabase project (see "Use a disposable project for the replay"), then run `supabase db reset
   --local` against that project only. The reset applied all
   75 migration files in order, then `supabase/seed.sql`. Exit status 0.
   `supabase_migrations.schema_migrations` had 75 rows, and the last version was `20261126000000`.
2. Insert the retained organization, the retained site and one pending cleanup job, as the
   runner does. Take an MD5 snapshot of the organization, site and cleanup rows, and of every
   `public` sequence value.
3. Repeat pass: send each of the nine Sprint 5 SQL files again to the database container with
   `psql -v ON_ERROR_STOP=1`.
4. Run `webapp/supabase/tests/sprint_5_migration_checks.sql`, the fresh-connection archive note
   read, and the PostgREST `update_site_asset` request from the runner.
5. Run the checks for the three new migrations in the second table.

### Use a disposable project for the replay

The checked-in `webapp/supabase/config.toml` sets the project ID `webapp` and the ports 54320 to
54329. A developer's shared local project uses them. `supabase db reset` deletes every row in the
project that it targets. **Never run it from `webapp/` with the checked-in configuration.** The
November 27 run was made on a machine where the `webapp` project held no other data. Anyone who
repeats it must use a copy of the configuration with a new project ID and unused ports:

```sh
revision=a1b9c2ec411d9f5dc4664a14450e9cffe5da021e
if lsof -iTCP:55920-55929 -sTCP:LISTEN; then
  echo 'Ports 55920 to 55929 are in use. Choose another range.' >&2
else
  stack=$(mktemp -d) &&
  mkdir "$stack/supabase" &&
  git show "${revision}:webapp/supabase/config.toml" |
    sed -E -e 's/^project_id = .*/project_id = "sapaa_migration_rehearsal_697"/' \
      -e 's/5432([0-9])/5592\1/g' -e 's/:3000/:55900/g' > "$stack/supabase/config.toml" &&
  git archive "$revision" webapp/supabase/migrations webapp/supabase/templates webapp/supabase/seed.sql |
    tar -x -C "$stack" --strip-components=1 &&
  supabase start --workdir "$stack" -x studio,postgres-meta,edge-runtime,logflare,vector,realtime
fi
```

Then check the project, and only then reset it:

```sh
supabase status --workdir "$stack"
```

The project ID must be `sapaa_migration_rehearsal_697` and the database port must be 55922. If
either is different, stop. Do not reset. When both are right, run:

```sh
supabase db reset --local --workdir "$stack"
```

`lsof` prints nothing when the ports are free. When the replay ends, run
`supabase stop --workdir "$stack" --no-backup` and delete `$stack`.

### Repeat pass and earlier checks

| Migration | First pass (`db reset`) | Repeat pass |
| --- | --- | --- |
| `20261120173041` | OK | OK |
| `20261120180000` | OK | OK |
| `20261120183510` | OK | OK |
| `20261120190000` | OK | OK |
| `20261120200000` | OK | OK |
| `20261123000000` | OK | OK |
| `20261124000000_resync_id_sequences.sql` | OK | OK |
| `20261125000000_unique_gpx_track_storage_path.sql` | OK | OK |
| `20261126000000_retry_site_photo_guard_lock.sql` | OK | OK |

The organization, site and pending cleanup snapshot matched after the repeat pass. The MD5 of all
`public` sequence values also matched, so a second run of the resync migration changed nothing.
All 12 checks in `sprint_5_migration_checks.sql` printed `passed` and the file returned exit
status 0 (S5-DEL-03, S5-DEL-14, S5-DEL-18, S5-DEL-24 three times, S5-GPX-26 twice, the
seven-RPC grant check, S5-ARC-11, S5-ARC-23 twice). A fresh service-role connection read one
committed archive note. The PostgREST request for a nonexistent asset returned `404 / PT404`.

### Checks for the three new migrations

| Migration | Check | Result |
| --- | --- | --- |
| `20261124000000` (#553) | Insert a `sites_pa` row with an explicit id 500 above the maximum, so the sequence is behind (max 507, sequence 7). Apply the migration. | Pass. The sequence moved to 507 with `is_called = true`. The next insert without an id got 508. |
| `20261124000000` (#553) | Move the `organizations` sequence 40 above its maximum, then apply. | Pass. The sequence stayed at 43. The migration does not lower a sequence. |
| `20261124000000` (#553) | After the run, compare every `public` sequence column with its maximum. | Pass. 38 sequence columns checked, 0 behind their maximum. |
| `20261125000000` (#426 F51) | Index definition. | Pass. `CREATE UNIQUE INDEX gpx_tracks_storage_path_key ON public.gpx_tracks (storage_path)`. |
| `20261125000000` (#426 F51) | Service-role insert of two tracks with the same `storage_path`. | Pass. The second insert returned `duplicate key value violates unique constraint "gpx_tracks_storage_path_key"`. |
| `20261125000000` (#426 F51) | In a rolled-back transaction, drop the index, insert two rows with one path and one row with another path, then apply the migration. | Pass. 3 rows became 2. The oldest row of the repeated path and the other row were kept. The index was created again. |
| `20261126000000` (#637) | Hold `for update` on a disposable site row for 0.5 s, then insert a site condition with a photo. | Pass. The insert waited and saved the condition after 0.32 s. |
| `20261126000000` (#637) | Hold the same lock for 3 s (a long permanent delete), then insert a site condition with a photo. | Pass. The insert returned `PT409: The site is being changed. Reload and try again.` after 1.2 s. |

The disposable rows from these checks were deleted after the run. The resync check used
sequence values, which do not roll back, so the local sequences stay ahead of the data.
