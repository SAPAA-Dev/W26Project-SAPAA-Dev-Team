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
