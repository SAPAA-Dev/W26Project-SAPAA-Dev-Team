# Contributing

## Start here

This page is the onboarding guide for developers. It gives the rules for branches, commits, reviews,
CI and database migrations. Other pages give the details, so this page links to them.

| Task | Where |
| --- | --- |
| Set up the web app and run it locally | [Quick start](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/main/webapp/README.md#quick-start) and [Local development and tests](#local-development-and-tests) |
| Learn the architecture and the data model | [Software Design](software-design.md) and [Architecture Decisions](architecture-decisions.md) |
| Add or change an API route | [API Documentation](api-documentation.md) |
| Add a database migration | [Production database migrations](#production-database-migrations) and [Diagrams](#diagrams) |
| Make a release, or roll one back | [SAPAA Dev production deployment](sapaa-dev-production-deployment.md) |
| Take over the proof of concept | [Winter Team Handoff](winter-handoff.md) |

### How the systems connect

* The course repository holds the code. Each push runs CI on the team's self-hosted runner.
* A release moves course `prod` forward. After CI passes on `prod`, the release sync copies the commit
  to the `main` branch of the deployment repository (`SAPAA-Dev/W26Project-SAPAA-Dev-Team`).
* Vercel builds that commit. A person with Vercel access promotes the build to the stable production address.
* The app uses one Supabase project for Auth, the Postgres database and file storage (GPX tracks, KML
  imports). There is no staging database. Inspection photos are in AWS S3. Map tiles come from Protomaps.
* Nothing applies SQL migrations automatically. A person runs them by hand (see below).
* MkDocs builds this documentation site from `docs/` on each push to `main`.

### Who owns what

The teams and their ownership areas rotate each sprint. The current teams, the ownership areas and the
Scrum roles are in [Project Management](project-management.md#ownership-areas). The team that owns
**Platform / CI/CD / releases** makes releases and runs migrations. **Green** reviews each schema
change. `.github/CODEOWNERS` names the reviewers for `.github/` and `.githooks/`.

## Commit messages

Every commit message starts with a type in parentheses, then a short description:

```text
(<type>): <description>
```

Allowed types:

| Type | Use for |
| --- | --- |
| `feat` | new user-facing functionality |
| `fix` | bug fixes |
| `docs` | documentation only |
| `chore` | maintenance, config, dependency bumps |
| `refactor` | restructuring without behaviour change |
| `style` | formatting, naming, no logic change |
| `perf` | performance work |
| `build` | build scripts, packaging |
| `ci` | GitHub Actions and other pipeline changes |
| `test` | tests only |
| `del` | removing code, files, or features |
| `release` | release pull requests and commits |

Examples:

```text
(feat): add supplier search
(fix): prevent duplicate checkout
(refactor): extract payment validation
(docs): update setup instructions
```

The space after `):` is optional, so `(docs):update setup instructions` also passes.
For compatibility with older PR commits, `Update <path>` also passes in CI.

## Branch names

```text
<type>/<short-description>
```

The type list is the same as above. Descriptions are lowercase kebab-case: no spaces, no
underscores, no capitals.

Examples:

```text
feat/supplier-search
fix/duplicate-checkout
refactor/payment-validation
docs/local-setup
```

## Branch model

Four kinds of branch, and `main` keeps its name:

```text
feature branch ──PR──> sprint-N ──PR──> main ──PR──> release
```

| Branch | Role | How it changes |
| --- | --- | --- |
| `<type>/<short-description>` | Feature branch. Created from the branch of the current sprint, `sprint-N`. | You push to it. |
| `sprint-N` | Sprint branch, for example `sprint-2`. Every finished PR of sprint N lands here. | PR from a feature branch, squash merge. |
| `main` | Holds only the work of finished sprints. Docs are deployed from it, and each GitHub release is built from it. | One PR from `sprint-N` at the end of the sprint. |
| `release` | What gets released. It only ever holds code that was ready on `main`. Production deploys from it. | PR from `main`, merge commit. |

Each sprint has its own branch, `sprint-N`, made from `main`. Feature branches start from it, and
their PRs go into it. At the end of the sprint, one PR merges `sprint-N` into `main`. The Scrum
Master of the sprint reviews that PR (see [Scrum roles](project-management.md#scrum-roles)). The
GitHub ruleset allows branch names that start with `sprint-`. From November 20, 2026, the ruleset
`sprint-*: PR only, 1 approval, checks` protects every `sprint-N` branch: a PR needs 1 approval and
the `webapp-tests`, `docs-build`, `hook-tests`, `conventions` and `reviewers` checks, and a
`sprint-N` branch cannot be force-pushed or deleted. Repository admins can bypass it for small docs
commits ([#415](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/415)). Saumya created the
ruleset (id 27738669) and checked it on November 20, 2026 with
`gh api repos/UAlberta-CMPUT401/F26project-SAPAA/rules/branches/sprint-5`, which returns the
`deletion`, `non_fast_forward`, `pull_request` and `required_status_checks` rules. Every sprint ends with a GitHub
release built from `main` (step 7 below). `sprint-2` was the first sprint branch. It was merged into
`main` in [#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284) on October 13 and
then deleted. The Sprint 2 work before it merged straight into `main`.

**State on November 27, 2026.** `sprint-4` was released with tag `sprint-4` (see
[Sprint 4 release checks](sprint-4-release.md)). `sprint-5` is the current sprint branch. It was merged
into `main` in [#618](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/618) on November 26,
and fixes continue on `sprint-5`. Course `prod` is still at the Sprint 4 commit `eb8dd203`. The record
below is the earlier state.

**One branch and one PR for each user story.** From Sprint 3, make one feature branch for each user
story, from `sprint-N`, for example `feat/gpx-track-upload` for US 2.0.9. Put every task of the story
(migration, server code, UI, tests and docs) on that branch as commits. Review fixes are also commits
on that branch. Put a small docs change on the story branch that it belongs to, or commit it directly
to `sprint-N`. Do not open a branch only for a small docs change. Do not put a team name in a branch
name.

**State on November 17, 2026.** `sprint-3` was merged into `main` in
[#319](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/319) and [#336](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/336), and released in [#337](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/337) (tag `sprint-3`, see
[Sprint 3 release checks](sprint-3-release.md)). `sprint-4` is the current sprint branch. Parts of it
went to `main` in [#467](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/467), [#468](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/468) and [#497](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/497) for the SAPAA Dev app. The final
Sprint 4 PR from `sprint-4` into `main` is [#514](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/514). See [Sprint 4 release checks](sprint-4-release.md).
Each earlier release PR was squash-merged, so `main` is merged back into `sprint-4` with strategy `ours`
after each one. The V3 integration ([#344](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/344)) and the release pipeline PRs
(#345 to #348) went directly into `main` on October 31, at the request of the owner.

### SAPAA Dev release flow

For the new SAPAA Dev app, the owner approved **course `prod` → successful CI → SAPAA-Dev `main` → staged Vercel build → manual promotion** on October 31, 2026. This replaces the older `release` hosting route for that app. The course sprint review and `main` rules still apply. Keep all branches. See [SAPAA Dev production deployment](sapaa-dev-production-deployment.md#6-set-up-and-use-the-release-pipeline) for setup, the release command, the manual button, and failure handling.

The older course `release` process below remains recorded for the earlier hosting route.

The hosting project (Vercel) has its own production branch setting. It is not stored in this
repository, so nobody can check it from here. The person who owns the hosting account must check
that the production branch is `release`. If it is `main`, every merged PR goes live.

The team that owns Platform / CI/CD / releases in the sprint makes the release (see
[Project management](project-management.md)):

1. Merge `sprint-N` into `main` with one PR that the Scrum Master of the sprint reviews.
2. Open a PR with base `release` and head `main`. Use a title like `(chore): release sprint 2`.
3. Assign the Scrum Master of the sprint and at least one other person
   (see [Scrum roles](project-management.md#scrum-roles)). The Scrum Master's approval is one of
   the 2 required approvals. The `reviewer-gate` status needs every assignee to approve. **This
   is not enforced yet:** the `main` and `release` rulesets require the `reviewers` check, which
   always passes, and not the `reviewer-gate` status. Until a repo admin changes the required
   check in both rulesets from `reviewers` to `reviewer-gate`, any 2 approvals merge the release
   PR, so the Scrum Master has to check the status by hand before merging.
4. Get the 2 approvals and green checks.
5. Before the code is deployed, run the new SQL migrations
   (see [Production database migrations](#production-database-migrations)).
6. Merge with a **merge commit**, so `release` and `main` stay in step and the next release PR
   has no conflicts.
7. Tag the release on `main`, on the commit that was merged into `release`, for example
   `sprint-2`. Publish the GitHub release from that tag. The notes list each story with its issue
   and PRs, the number of CI tests, the known gaps and the feedback from the TA that the sprint
   addressed.

Never commit to `release` directly and never open a PR into it from any branch other than
`main`. The `conventions` check fails the PR if you do. Hotfixes go through `main` like
everything else.

## Production database migrations

Nothing applies the files in `webapp/supabase/migrations/` to production. CI has no migration
job, and a deploy does not run them. A person runs each file by hand in the Supabase dashboard
(SQL editor) on the production project. The app reads only the renamed tables (`sites_pa`,
`questions`, ...) and the new columns (`protected_area_id`, `archived_at`). If the code is
deployed before the SQL, every site and form query fails. So the SQL runs first.

The person who runs it needs access to the production Supabase project. Do not run these files
from the app.

### Before you start

1. Take a backup of the production database (Supabase dashboard > Database > Backups, or
   `pg_dump`).
2. Find out what production already has:

   ```sql
   select to_regclass('public."W26_sites-pa"') as old_sites,
          to_regclass('public.sites_pa')       as new_sites,
          to_regclass('public.people')         as people,
          to_regclass('public.protected_areas') as protected_areas;
   ```

   A name that is not null exists. `old_sites` not null and `new_sites` null means the rename in
   step 2 is still to do. Production may already have some of the later steps. Read the header
   of a file before you run it again: most say that they are safe to run twice.
3. Find functions and views that name a `W26_` table. The rename file rewrites only
   `get_naturalness_distribution` and `get_top_sites_distribution`. Anything else in this result
   breaks at step 2 and needs its own fix first.

   ```sql
   select proname from pg_proc
   where pronamespace = 'public'::regnamespace and prosrc ilike '%W26\_%';
   select viewname from pg_views
   where schemaname = 'public' and definition ilike '%W26\_%';
   ```
4. Set the environment variables of the new build in the hosting project: see
   [Deployment manual](Deployment-manual.md#environment-variables).
   `NEXT_PUBLIC_PROTOMAPS_API_KEY` is baked in at build time, so it must exist before the build.

### Cutover window

Step 2 renames the `W26_` tables. The code that is live now breaks after the rename. The new code
breaks before it. There is no way to avoid a short gap, so do it in a maintenance window, right
before the deploy:

1. Tell the stewards and admins that the app is down for a short time.
2. Run only the missing migrations below, in order. Check the release commit and the current schema first. A production database that already has Sprint 2 does not need those steps again.
3. Merge the release PR straight away ([Branch model](#branch-model)), so the new code deploys.
4. Open the app and run the smoke test below. The window ends when it passes.

The team agrees the time of the window. Alpha does not run the rename before that.

### Order

Run the files in this order.

| Step | File | Note |
| --- | --- | --- |
| 0 | `20260925000000_local_app_schema.sql` | **Never run this on production.** It is only for a fresh local database: it creates the `W26_` tables, which production already has. It no longer enables row level security on the legacy tables (`luperson` and the three `_fnr` tables), so it cannot cut the F26 mobile app and the Google Sheet off from `luperson`. It still creates `W26_` tables and policies production does not need, and `create table if not exists` does not make it safe there. |
| 1 | `20261002000000_fix_questions_section_fk_name.sql` | Run only while `W26_questions` still exists. After the rename the file fails. It does nothing when the constraint already has the right name. |
| 2 | `20261003000000_remove_w26_prefix.sql` | The rename. Do it in the cutover window. |
| 3 | `20261004000000_create_user_model.sql` | Adds the trigger on `auth.users` and a `people` row for each existing login. Check the count after it (below). |
| 4 | `20261004010000_create_protected_areas.sql` | Skip it if `protected_areas` already exists (the `protected_areas` result in the pre-check is not null). Also skip it if the table has a `folder` column, which means step 9 already ran. A second run is safe: the `site_id` index step skips itself once step 9 has dropped that column. |
| 5 | `20261005000000_profile_distinct_site_count.sql` | |
| 6 | `20261005010000_create_socials.sql` | |
| 7 | `20261005020000_gallery_read_policies.sql` | |
| 8 | `20261006000000_create_kml_imports_bucket.sql` | |
| 9 | `20261006010000_alter_protected_areas_for_kml_import.sql` | Drops 8 columns of `protected_areas`, including `site_id`. |
| 10 | `20261008000000_create_site_page_fields.sql` | Needed for the site page fields. |
| 11 | `20261008164223_delete_site.sql` | Adds `sites_pa.archived_at`. Every site query reads it. |
| 12 | `20261009000000_archive_site_inspection_reports.sql` | Adds `form_responses.archived_at` and redefines the count and dashboard functions. |
| 13 | `20261009120000_add_sites_pa_protected_area_id.sql` | Needed by the admin sites list, the map filter, and adding and editing a site. |
| 14 | `20261009120100_sites_pa_protected_area_id_unique.sql` | If it fails, stop. Two sites share one protected area. Remove the extra link by hand, then run the file again. |
| 15 | `20261009130000_get_max_inspection_number.sql` | From [PR #242](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/242). Adds `get_max_inspection_number`. New reports get no inspection number until it exists. |
| 16 | `20261010000000_form_responses_select_policy.sql` | From [PR #234](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/234). Lets approved users read `form_responses`. Without it the galleries show no images. Check first: `select policyname from pg_policies where tablename = 'form_responses';` |
| 17 | `20261010000100_require_approval_for_people_reads.sql` | From [PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238). Only approved accounts (and the owner of a row) read `people`, `socials` and `site_stewards`. |
| 18 | `20261011000000_revoke_public_execute_on_report_functions.sql` | From `fix/alpha-code-quality`. Run it after step 15. Only the service role can then call `get_distinct_inspected_site_count` and `get_max_inspection_number`. |
| 19 | `20261011010000_revoke_public_execute_on_dashboard_functions.sql` | From `fix/gamma-sprint-2-gaps`. Run it after step 12. Revokes execute on `get_naturalness_distribution` and `get_top_sites_distribution` from `public` and `anon`. `authenticated` keeps it, because the StewardLog admin dashboard calls both functions after sign-in. |
| 20 | `20261012000000_add_question_atomically.sql` | From `fix/form-editor-save-errors` (#273). Run it after step 2. Adds `add_question_atomically`, for the service role only. Until it exists, adding a question in the form editor fails. |
| 21 | `20261020000000_create_gpx_tracks.sql` | Creates the private `gpx-tracks` bucket and GPX rows, indexes and access policies. Run after the site tables and user model exist. |
| 22 | `20261020100000_link_sites_to_protected_areas.sql` | Adds centre coordinates and the service-role-only boundary-link RPC. It does not fill existing rows when applied. |
| 23 | `20261021000000_link_sites_to_protected_areas.sql` | Same contents as step 22. Retain both versions in the migration history; the second run is safe. Do not invent a replacement migration. |
| 24 | `20261022000000_add_answer_visibility.sql` | Adds `answers.is_hidden`. Existing answers stay visible. Apply before deploying US 1.0.3. |
| 25 | `20261023000000_add_protected_area_boundary_color.sql` | Adds the optional boundary color and its `#rrggbb` constraint. Existing boundaries keep the default. |
| 26 | `20261024000000_add_site_priority_scores.sql` | Adds the three scores, saved date and saving Admin. Existing sites have no scores. Apply before deploying US 2.0.12 and 2.0.13. |
| 27 | `20261024010000_create_export_jobs.sql` | Creates export jobs and the creator-only read policy. Only the service-role server writes jobs. Apply before deploying US 3.0.3. |
| 28 | `20261024020000_check_gpx_track_path.sql` | From PR #312. Include only after it merges. It replaces the GPX insert policy with the path check; existing rows are not rewritten. |
| 29 | `20261025000000_fix_site_delete_impact.sql` | Redefines the two site delete functions so the impact count includes GPX tracks and page fields. Service role only. Needs `site_page_fields`, `archived_at` and `gpx_tracks`, so apply it after steps 10, 11 and 21. |
| 30 | `20261025000010_add_missing_fk_indexes.sql` | Adds eleven foreign key and filter indexes. Each build locks its table while it runs, so apply outside peak use. |
| 31 | `20261025000020_count_one_naturalness_answer_per_report.sql` | Redefines `get_naturalness_distribution` to count each report once per score. Keeps the existing grants. Apply after step 12. |
| 32 | `20261027000000_add_missing_count_to_export_jobs.sql` | Adds `export_jobs.missing_count`, the count of files that an export skipped because the object was missing from storage. Apply after step 27, before the export change is deployed. |
| 33 | `20261106000000_create_access_requests.sql` | Creates `access_terms` and `access_requests` for US 5.0.6, with the active version 1 of the two terms. Apply before the access-request code is deployed. US 5.0.5 and 5.0.7 to 5.0.9 extend the same tables. |
| 34 | `20261106020000_replace_report_answers_atomically.sql` | Adds the service-role-only `replace_report_answers` function for #411. It sets the report date, deletes the old answers and inserts the new ones in one transaction. Apply before the report edit fix is deployed. |
| 35 | `20261106030000_bind_access_request_email.sql` | Replaces the `access_requests` insert policy so the row email must match the caller's session email (#427). Apply before the access-request code is deployed. |
| 36 | `20261107000000_add_site_activity_points.sql` | Adds the non-negative `sites_pa.sir_points` column with a default of 5. Apply before deploying the US 1.0.5 profile changes. |
| 37 | `20261107010000_limit_access_request_reads.sql` | Limits applicant reads to the request ID, user ID, status and creation date. Apply before deploying US 5.0.9. |
| 38 | `20261108000000_person_identity.sql` | From [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) (US 1.0.7). Include steps 38 to 42 only after it merges. Adds member numbers, `person_logins`, `person_identity_log` and the service-role-only merge, detach, assign and undo functions. Run after step 35. Safe to run twice. See [Person Management](person-management.md#how-to-apply). |
| 39 | `20261108000100_person_profile.sql` | Adds the Project 2b person columns, emails, phones, terms, report credits and `member_roster()`. Run after step 38. Do not run it again after step 40: step 40 changes the return type of `member_roster()`, so a second run of this file fails there. |
| 40 | `20261108000200_membership_admin.sql` | Adds membership levels, custom fields, groups, notes and the membership dashboard. Run after step 39. |
| 41 | `20261109000000_person_frank_answers.sql` | Frank's answers: merge choices, Super-Users, the membership History, calendar-year levels, membership approval and a roster that always shows emails and phones. Run after step 40. |
| 42 | `20261110000000_person_review_fixes.sql` | The review fixes of PR #443. Signed-in users read only the public columns of `people`; the address, emergency contact and other private columns are read only by the server (service role) or through `member_roster()`. Adds `replace_person_contacts` and `set_person_membership` (service role only), clears the approval when a membership is removed or given again, and counts only open states as Active on the dashboard. Run after step 41, before the review fix code is deployed. Safe to run twice. If you run step 39, 40 or 41 again, run this file again after it. |
| 43 | `20261111000000_approve_membership_atomically.sql` | Adds `approve_person_membership`, which approves a membership and writes its History entry in one transaction (US 1.0.7 AT40, review of #468). Service role only. Run after step 42. |
| 44 | `20261110020000_manage_access_terms.sql` | From [PR #407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) (US 5.0.8). Publishes access terms as versions and stores the accepted version on each request. Run after steps 33, 35 and 37, with the PR #407 app code. Skip it if the constraints and function already exist. A second run is safe. |
| 45 | `20261112000000_save_access_request_name.sql` | From [PR #483](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/483) (F005, [#474](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/474)). Replaces `submit_access_request` so the name typed at registration is written to the applicant's linked person, and only when the call creates the request. Run after steps 3, 33, 35, 37, 38 and 44. A second run is safe. |
| 46 | `20261111100000_add_site_about_area.sql` | Proposed for #359. Adds the optional About this area content to `sites_pa`. Existing sites keep their bundled content. Review and apply before deploying the new site editor. |
| 47 | `20261111010000_count_poc_site_delete_impact.sql` | Adds PoC record counts to the site delete impact (#418). Run after step 29 and before deploying the new confirmation dialogs. A missing PoC table gives a count of zero. The function remains service role only. |
| 48 | `20261113000000_decide_access_requests.sql` | From [PR #493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) (US 5.0.7). Adds `decide_access_request`, which saves the access request status and the account approval flags in one transaction and records the deciding admin. Service role only. Run after steps 33, 35, 37 and 44, before the US 5.0.7 code is deployed. A second run is safe. |
| 49 | `20261116000000_restrict_pdf_job_inserts.sql` | Removes table and column insert grants, and table update and delete grants, on `S26_pdf_jobs` from `public`, `anon` and `authenticated`, and drops the old client insert policy. Deploy the service-role PDF insert and download key checks first. Then apply this file in the Supabase dashboard. Safe to run twice. Existing jobs and read policies stay in place. |
| 50 | `20261114000000_add_tshirt_size_custom_field.sql` | From [PR #506](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/506) (US 9.0.1). Adds the member-editable `tshirt_size` select field (XS to 3XL) to `person_field_definitions`. Run after step 40, before deploying the US 9.0.1 code. A second run does nothing. |
| 51 | `20261116180000_record_email_access_request_consent.sql` | From [PR #469](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/469) (US 5.0.5 AT6). Adds the service-role-only `submit_email_access_request` function. It records the server sign-up time for a new request and keeps the time on an existing request. Run after step 45 and before deploying email sign-up. |
| 52 | `20261116190000_publish_client_access_terms.sql` | From the US 5.0.5 AT11 test branch (issue [#306](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/306)). Publishes the client's confidentiality terms as access terms version 2 and retires version 1. The trigger keeps the text of version 1, because an applicant can have accepted it. Run after step 44. If version 2 exists or version 1 is not active, the file does nothing. A second run is safe. |
| 53 | `20261120180000_complete_site_delete_impact.sql` | Proposed fix for #418 / PR #533. Version `20261120180000` is later than the base and distinct from the other open November 20 migrations. Green schema review and human application are required. Run after step 47 and, in the PoC project, after all work order, work party, completion-photo and sign-up migrations. Run before deploying the updated dialogs. If PoC tables are added later, re-run this file to install their photo-write triggers. Optional tables that are absent return zero counts. Adds service-role-only cleanup jobs and helpers; photo writers return a retryable conflict rather than wait behind a site delete; completed photo paths must stay as tombstones. Safe to run twice. |
| 54 | `20261123000000_add_report_archive_notes.sql` | From [PR #556](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/556) (F019a). Adds `report_archive_notes` (RLS on, service role only) and the three-argument `archive_site_inspection_report(bigint, text, uuid)`, which archives a report and saves the optional reason in one transaction. Run after steps 12 and 38 (it reads `form_responses.archived_at` and `person_logins`), before the F019a code is deployed. Without it the Archived lists and the archive action fail. A second run is safe. |
| 55 | `20261120190000_link_gpx_tracks_to_visits.sql` | From [PR #534](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/534) (#334). Adds `gpx_tracks.form_response_id` (a link to the visit, cleared when the report is deleted) and drops the authenticated GPX insert policy. Run after step 28, **before** the GPX visit code is deployed. Without it every GPX upload fails ("The track could not be saved"), the classic site page shows no saved tracks and the tracks API returns 500 (#619). Existing tracks show "No visit recorded". A second run is safe. |
| 56 | `20261124000000_resync_id_sequences.sql` | Fix for #553. Moves each identity or serial sequence of a public table to at least the column's maximum, because bulk imports used explicit ids. Without it Add Site fails with "database ID conflict". It never lowers a sequence, so a second run changes nothing. Re-run it after any import that writes explicit ids. |
| 57 | `20261125000000_unique_gpx_track_storage_path.sql` | From [PR #568](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/568) (#426 F51). Deletes newer duplicate `gpx_tracks` rows that point at the same stored file (the oldest row is kept; nothing references `gpx_tracks`) and makes `storage_path` unique. Run after step 55. A second run is safe. |
| 58 | `20261127010000_search_reports_in_sql.sql` | #621. Adds `report_people` and `report_site`, which let the report search match names and sites in SQL. Service role only. Run after steps 38 and 39 (person tables), **before** the #621 report search code is deployed. A second run is safe. |
| 59 | `20261127000000_site_delete_cleanup_followups.sql` | #622, #630, #637. Adds `site_photo_cleanup.bucket`, the batch cleanup functions and GPX cleanup, and the advisory lock for the photo guard. Run after step 53 (and after `20261126000000` in the PoC project). **Deploy the code that reads `site_photo_cleanup.bucket` first, then apply this file.** The old cleanup worker ignores the bucket: it removes a queued GPX job from `site-condition-photos` and marks it done, so the GPX file stays forever. Between the deploy and the apply, photo cleanup only stays pending. A second run is safe. |
| 60 | `20261128110000_add_protected_area_centre.sql` | #602 (F39). Adds the immutable function `geojson_bounds_centre` and the stored generated columns `protected_areas.centre_longitude` and `centre_latitude`. Adding them rewrites the table once and fills every row; later imports, uploads and edits keep them current. Run after step 9, **before** the code that reads them is deployed: until then `GET /api/v1/sites` returns 500. A second run is safe. Do it in the PoC project too. |
| 61 | `20261128120000_store_gpx_map_line.sql` | #636. Adds the nullable `gpx_tracks.map_line` (a JSON array) for the thinned map line. Existing rows stay null: the first map load reads each older file once and stores its line. Run after step 57, **before** the code that reads it is deployed: until then the map tracks fail to load and every GPX upload fails. A second run is safe. |
| - | `20261102000000_create_poc_sites_assets_conditions.sql` | **Never run this on production.** From [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) on `sprint-4`. It creates the proof of concept tables (`organizations`, `site_assets`, `site_conditions`, `work_orders`), the column `sites_pa.organization_id` and the private bucket `site-condition-photos`. Run it only in the proof of concept Supabase project (see [PoC backlog review](poc-backlog-review.md)). |
| - | `20261107000100_create_api_tokens.sql` | PoC project (US 6.0.2). Creates `api_tokens` for personal access tokens: only the SHA-256 hash of a token is stored, RLS is on with no policies, and `anon` and `authenticated` have no grants. Run it before the token screens and `/api/v1/data` are used. Safe to run twice. See the [API documentation](api-documentation.md). |
| - | `20261106010000_create_work_order_time_entries.sql` | **Never run this on production.** US 11.0.3. It creates `work_order_time_entries` and the unique partial index for one open entry per user and work order. Run it only in the proof of concept Supabase project, after `20261102000000_create_poc_sites_assets_conditions.sql`. |
| - | `20261110010000_create_certification_types.sql` | **Never run this on production.** US 9.0.4. Creates `organization_admins` and `certification_types`. Run it in the proof of concept project after `20261102000000_create_poc_sites_assets_conditions.sql`. Add the first `organization_admins` rows by hand. Safe to run twice. See the [certification schema](proposed-certification-schema.md). |
| - | `20261112010000_create_work_parties.sql` | **Never run this on production.** US 11.0.1. Run it in one transaction in the proof of concept project after the work order and certification type migrations. See the [work party schema](proposed-work-party-schema.md). |
| - | `20261113010000_work_order_assignments.sql` | **Never run this on production.** From `feat/org-work`, not merged (US 10.0.4 and US 11.0.4 prototype). Adds `work_orders.audience` and `work_order_assignments` for admin assignments, self-pickup, completion reports and admin confirmation. Run it in the proof of concept project after `20261112010000_create_work_parties.sql`. A second run is safe. |
| - | `20261113020000_work_order_soft_delete.sql` | **Never run this on production.** From `feat/org-work`, not merged. Adds `work_orders.deleted_at` so a completed order leaves the lists while its recorded volunteer hours stay in the reports. Run it after the assignment migration. A second run is safe. |
| - | `20261113030000_close_work_order_atomically.sql` | **Never run this on production.** From `feat/org-work`, not merged (US 11.0.4 review fixes). Adds `site_conditions.resolved_photo_path`, the `close_work_order` function and a clock-in trigger. The function writes the order, conditions and assignments in one transaction; the trigger takes the same order row lock, so a clock-in cannot race a close. Run it after the soft-delete migration. A second run is safe. |
| - | `20261113040000_delete_work_order_atomically.sql` | **Never run this on production.** From `feat/org-work`, not merged (US 11.0.4 review fixes). Adds the `delete_work_order` function. It hides a closed order and returns its linked conditions to reviewed in one transaction. Run it after the close migration. A second run is safe. |
| - | `20261114020000_create_volunteer_certificates.sql` | US 9.0.6. Schema review confirmation must be recorded in [#183](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/183). Run in one transaction in the PoC project after `20261110010000_create_certification_types.sql`. Adds certificate upload entries, date checks and the private `volunteer-certificates` bucket. Safe to run twice. See the [certificate API](api-documentation.md#certificate-uploads-us-906). |
| - | `20261114030000_review_volunteer_certificates.sql` | US 9.0.7. Schema review confirmation must be recorded in [#183](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/183). Apply in the PoC project after the upload migration, with the review app code. Adds review audit fields, the atomic review function and the rejection exception to the expiry trigger. Safe to repeat; existing decisions are kept. See the [review API](api-documentation.md#certificate-review-us-907). |
| - | `20261114040000_allow_certificate_deletion.sql` | US 9.0.6 follow-up. Apply in the PoC project after `20261114020000_create_volunteer_certificates.sql`, before confirmed certificate deletion is used. Grants DELETE to service_role only. Safe to repeat; no rows are deleted by this migration. |
| - | `20261117000000_work_party_role_signups.sql` | **Never run this on production.** US 11.0.2. Apply in the PoC project **before** deploying the sign-up code, after `20261112010000_create_work_parties.sql`, `20261113010000_work_order_assignments.sql`, `20261113020000_work_order_soft_delete.sql` (the function reads `work_orders.deleted_at`) and the three certificate migrations (`20261114020000` to `20261114040000`). Adds `work_party_role_signups` (RLS on, no client grants) and the service-role-only `sign_up_for_work_party_role` function. Until it is applied, both work party lists return 500. Safe to run twice. See the [work party schema](proposed-work-party-schema.md#role-sign-up-us-1102). |
| - | `20261120173041_remove_unlinked_organization.sql` | PoC project only. Review and apply by hand after the Super-User, organization sites, certification types and work party migrations. Adds a service-role-only function for F023. The function locks the organization and blocks removal while any site, administrator, certification type or work party is linked. The migration itself changes no organization records. |
| - | `20261120183510_rename_organization.sql` | PoC project only. Review and apply by hand after the Super-User and organization migrations. Adds a service-role-only rename function. It serializes requests for the same name and refuses names that another organization already uses, ignoring case. Existing names remain in the database. |
| - | `20261120200000_update_site_asset.sql` | PoC project only, issue #365. Apply before deploying asset editing, after `20261102000000_create_poc_sites_assets_conditions.sql`. Adds the service-role-only `update_site_asset` function. It locks the site, merges supplied fields and refuses invalid parents, cycles and incomplete locations. Existing rows are preserved. Safe to run twice. |
| - | `20261126000000_retry_site_photo_guard_lock.sql` | PoC project only, #637. Apply after step 53. Replaces the body of `guard_site_delete_photo_reuse` so a condition or work order photo write retries the site lock for about one second instead of failing while a site is archived, restored or renamed. A permanent delete still returns the conflict. Safe to run twice. |
| - | `20261127020000_record_organization_history.sql` | PoC project only, #546. Apply after `20261120173041` and `20261120183510`. Adds `organization_history` (RLS on, service role reads only) and replaces `rename_organization` and `remove_unlinked_organization` so each successful change writes one history row in the same transaction. The function signatures do not change, so the order with the code deploy does not matter. Safe to run twice. |
| - | `20261128100000_reopen_and_create_work_order_atomically.sql` | **Never run this on production.** PoC project only, #682. Apply after `20261113040000_delete_work_order_atomically.sql`, before deploying the code that calls it. Adds the service-role-only functions `reopen_work_order` and `create_work_order`. Reopen locks the order, sets confirmed assignments back to assigned and opens the order in one transaction. Create inserts the order and links its conditions in one transaction; a condition that changed meanwhile rolls back the whole save. Until it is applied, creating and reopening a work order return 500. Safe to run twice. |

For certificate migrations, use filename order: create the table (`20261114020000`),
add review (`20261114030000`), then grant deletion (`20261114040000`).
The deletion grant requires the table to exist. Review status does not confirm database application.

PRs #234, #238 and #242 are merged on `main`. Steps 18 to 20 came with the Sprint 2 fixes, which
are on `main` since [#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284)
(October 13). Run each step only when its file is on `main`.
If a PR merges with a different file name, use the name in the merged PR.

### Sprint 3 migration review

The files above target the web schema. They do not rename legacy mobile inspection tables.
Steps 22 and 23 are byte-identical. Both are retained because databases can already record one
or both versions. The link function is `security invoker`, uses an empty search path, and grants
execution only to the service role. Applying it adds the function and coordinates; an approved
Admin still runs the import to fill site links.

Green must confirm the final migration review in issue #183 before release. This document is
an inventory and order, not an approval to run SQL on production. Record which files
were applied and the result of the checks in [Sprint 3 release checks](sprint-3-release.md).
Do not apply step 28 from an unmerged branch. Do not assume that a successful local run proves
the production schema is current.

### Checks

Right after step 3, the counts must match:

```sql
select (select count(*) from auth.users) as logins,
       (select count(*) from public.people where auth_user_id is not null) as people;
```

Before step 14, look for two sites that share a protected area:

```sql
select protected_area_id, count(*) from public.sites_pa
where protected_area_id is not null group by 1 having count(*) > 1;
```

Smoke test after the deploy: `/sites` (list and map), a new report with a photo, the profile page,
assigning a steward, archiving a site and a report, and the gallery.

Then, in the app:

1. An admin runs the KML import (Admin > Sites) to fill `protected_areas`.
2. Admins link each site to a protected area.
3. Check that admins and approved users have `app_metadata.role` and `app_metadata.authenticated`.

If a query fails with `PGRST200` after a migration, run `notify pgrst, 'reload schema';` and try
again.

### Local and CLI-managed databases

Two files were merged out of timestamp order: `20261005020000_gallery_read_policies.sql` (after
the `20261006*` files) and `20261008000000_create_site_page_fields.sql` (after
`20261008164223_delete_site.sql`). `supabase migration up` does not apply a file that is older
than one it has already applied. A local database that was set up before these merged can miss
the gallery policies or `site_page_fields`. Run this once:

```bash
supabase migration up --local --include-all
```

These commands are for local databases only. Never run `supabase db push` against production:
there is no staging, and production is migrated by hand in the cutover window (above).
`--include-all` would apply every file, including step 0 and the `W26_` rename, with no
pre-checks. If a local database cannot be fixed, `supabase db reset` rebuilds it from the files.

When a PR merges late, give its migration a timestamp later than every file on `main`.

## How this is enforced

A local `commit-msg` hook in `.githooks/` checks both the message and the current branch
name on every commit. It is installed by the `prepare` script in `package.json`, so a fresh
clone picks it up the first time you run `npm install` — from the repository root, `webapp/`,
or `FNR/`, whichever you install first.

If you cloned before the hook existed, or you skipped `npm install`, wire it up by hand:

```bash
git config core.hooksPath .githooks
```

`main`, `master`, `release` and the sprint branches (any name that starts with `sprint-` and a digit) are exempt from the branch check, and git's own merge, revert, and
autosquash messages are left alone.

After editing the hook, check it still behaves:

```bash
sh .githooks/test-hooks.sh
```

## Bypassing the hook

It is an ordinary local git hook, so it can be skipped with `git commit --no-verify`. That only
gets you past your own machine: CI runs the same script on every commit in a PR, so a
badly named commit will still fail the PR. Fix it with `git commit --amend` or an interactive
rebase, then force-push your branch.

## Local development and tests

Use Node 22, as CI does. The root `.nvmrc` lets nvm select it with `nvm install` and `nvm use`.
The webapp Jest config caps normal runs at two workers and local database runs at one. To check
an intermittent worker crash, use `npm test -- --runInBand` in `webapp/` and keep the Node version
and operating system crash report if it recurs. See `webapp/README.md`, Tests and checks.

[webapp/README.md](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/main/webapp/README.md)
gives the full steps. These are the commands, run in `webapp/`:

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs `scripts/local_dev.js`. It installs the missing tools into `scripts/.deps`, starts a local Supabase and LocalStack (S3), applies the migrations, loads `supabase/seed.sql`, creates the seed admin and steward, and starts `next dev` on port 3000. Docker is the only tool you install yourself. |
| `node scripts/seed_prototype_demo.js` | Adds demo protected areas, sites, reports and stewards to the local Supabase. It refuses a database that is not local. |
| `bash scripts/dev_prototype.sh` | Starts `next dev` against the local Supabase as it is now, without new migrations. Supabase and LocalStack must already run. |
| `npm test` | Jest unit tests. Supabase and S3 are mocked. |
| `npm run test:ci` | Jest with coverage, as CI runs it. It fails below the coverage threshold. |
| `npm run test:db` | Database rule tests against the local Supabase (`__tests__/db`). |
| `npx tsc --noEmit` | Type check. |
| `npm run lint -- --max-warnings 0 --ignore-pattern 'coverage/**'` | ESLint, as CI runs it. |
| `npx cypress run --spec <spec>` | One Cypress spec. Use only a local Supabase and the local seed. Never run Cypress against production. |

From the repository root: `sh .githooks/test-hooks.sh` (hook tests), `npm run diagrams:check`
(diagrams) and `mkdocs build --clean` (documentation site).

Run the tests, the type check and lint for the directory that you changed before each commit. CI is
the integration check when a branch merges. It is not a substitute for local runs.

## CI

| Workflow | Runs on | Jobs and checks |
| --- | --- | --- |
| `ci.yaml` | Every push to any branch, and by hand | `webapp-tests`: `npm ci --ignore-scripts`, `npx tsc --noEmit`, `npm run test:ci`, `npm run build`, then `npm run lint -- --max-warnings 0 --ignore-pattern 'coverage/**'`. `docs-build`: `mkdocs build --clean`. `hook-tests`: `sh .githooks/test-hooks.sh` and `bash .github/scripts/test-sync-sapaa-dev.sh`. |
| `pr-checks.yaml` | PRs into `main`, `release` and `sprint-*` | `conventions` (branch name, PR title, commit messages) and `pr-size`. |
| `reviewer-gate.yaml` | PRs into `main`, `release` and `sprint-*`, and reviews. Skipped while the PR is a draft; it runs when the PR is marked ready for review. | `reviewers`, which posts the `reviewer-gate` status. |
| `diagrams.yaml` | PRs into `main`, `release` and `sprint-*` | See [The diagrams workflow](#the-diagrams-workflow). |
| `diagram-svg-check.yaml` | Every PR into `main`, `release` and `sprint-*`, on the self-hosted runner | `diagram-svg-check`: runs the diagram tests and `check --svg-only`. It fails when the source or SVG differs from the recorded render, the SVG is missing, or the manifest has no SVG hash. It renders and writes nothing. Run `npm run diagrams` and commit the result. |
| `e2e.yaml` | PRs into `main` and `release`, and by hand | `cypress`: runs `E2E_SPECS` and `E2E_LOCAL_SPECS` on the disposable local stack with migrations and seeds. The optional `url` skips the local stack and selects only `E2E_SPECS`. The shared list still needs the safeguards in the [test plan](test-plan.md#deployed-acceptance-plan). |
| `gh-pages.yaml` | Every push to `main` | `deploy`: builds the MkDocs site and publishes it to the `gh-pages` branch. |
| `pr-labels.yaml` | PRs | Adds the folder labels (`webapp`, `mobile`, `docs`, `infra`) from `.github/labeler.yml`. |
| `sapaa-dev-release.yaml` | A successful `CI` run for a push to `prod` | `sync-main`: copies the checked commit to `SAPAA-Dev/W26Project-SAPAA-Dev-Team` `main`. See [SAPAA Dev production deployment](sapaa-dev-production-deployment.md#6-set-up-and-use-the-release-pipeline). |

**Runner.** All jobs in the tracked workflows use `runs-on: self-hosted`. The deployment guide
records a runner on the team's Cybera instance. Job records confirm that it executed CI in
November. GitHub also runs its managed Pages and Copilot workflows on hosted infrastructure.
See the [runner audit](sprint-4-review.md#workflow-and-runner-audit) for evidence and current access limits.

Rules of the gates:

- **Lint blocks.** Any ESLint error or warning fails `webapp-tests`. Run `npx eslint .` in
  `webapp/` before you push.
- **Coverage blocks.** `npm run test:ci` is `jest --coverage`. It fails when the global coverage
  falls below `coverageThreshold` in `webapp/jest.config.ts` (statements 83, branches 72,
  functions 77, lines 85 percent). Run `npm run test:ci` in `webapp/` before you push.
- **Coverage folder and lint.** `webapp-tests` runs `npm run test:ci` before the lint step, and the
  test run writes `webapp/coverage/`. `eslint.config.mjs` does not ignore that folder. CI passes
  `--ignore-pattern 'coverage/**'` to ESLint. Use the same option locally, or delete
  `webapp/coverage/` before you run ESLint.
- **E2E runs only some specs.** See the comments in `e2e.yaml` for excluded fixtures and cases.
  The job runs on PRs into `main` and `release`. The [execution record](test-plan.md#november-17-execution-record)
  describes the current evidence and distinguishes a passing spec from a passing workflow.
- **E2E app URLs.** Use paths that start with `/` for app visits and API requests in CI specs.
  Cypress uses the base URL from `CYPRESS_BASE_URL`, which the workflow sets from the free local
  port or the `url` input. The workflow adds `E2E_LOCAL_SPECS` only when it starts local Supabase.
  `webapp/__tests__/cypress/ciSpecUrls.test.ts` checks both CI spec lists for hardcoded local origins.

As of October 13, 2026, GitHub Actions has not run since October 10, because the account's Actions
payments failed. Until it runs again, the results of these gates come from local runs only.
[#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284) and
[#285](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/285) were merged with an admin
bypass, after the gates ran locally on `main` at `ceb5188`.

On November 3, 2026, every workflow runs on the self-hosted runner (see **Runner** above). On October 31,
2026, a GitHub-hosted run was blocked by the account billing before its tests started, and
[PR #347](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/347) moved the release sync to
the self-hosted runner too.

## How to review

A review checks the whole change against the story, not only the diff summary. Read every
changed file from top to bottom before you approve. Then write a review that covers:

- **Scope:** what you checked. For example, "I ran the app and tried AT1 to AT3" or "I read the
  migration and the server action".
- **Acceptance tests:** for each AT of the story, whether a test covers it and whether it passes.
  Name a missing success case or failure case.
- **Edge cases:** empty input, a wrong role, an unapproved user, a large file, a deleted or
  inactive site, no network.
- **Tests:** whether the tests check real behaviour, and not only that a mock returns what the
  test told it to return.
- **Security:** for auth, server actions, API routes, uploads and SQL, the caller check and the
  input validation (see `.agents/rules/security.md`).
- **At least one specific comment:** a line comment on a named part of the change. Say what is good
  and why, or what is wrong and how to fix it.
- **Ideas (optional):** a follow-up for later, written as "Not for this PR: ...". Make an issue for
  it if it is real work.

Choose the review type:

- **Request changes** for a defect.
- **Comment** for a question.
- **Approve** only when your questions have answers. After a new push, read the new commits
  before you approve again.

Not a review: "LGTM", "Looks good", or an approval with no text. The `reviewer-gate` check does not
count it (see **Meaningful reviews** below).

An example of the shape of a good review, for a story like US 2.0.12 (site to-visit priority).
The findings are made up:

> Scope: I ran it locally as an admin and as a steward, and read `lib/sitePriority.ts` and the
> server action.
> ATs: AT1 to AT3 pass and have tests. AT5 (a steward cannot change the scores) is tested, but only
> with a mocked role. A test that calls the action as a steward would be stronger.
> Edge cases: a score of 6 is refused with a clear message. An empty score field saves as 0,
> which I did not expect. Is that on purpose?
> Line comment on `parsePriorityScores`: good that it checks each score on the server and not
> only in the form.
> Not for this PR: show when the scores were last saved next to the total.

The [PR template](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/main/.github/pull_request_template.md)
has a reviewer checklist with the same parts. Copy it into your review and fill it in. The full
rules for reviews are in "PR reviews" in `AGENTS.md`.

## GitHub rules

These are enforced on GitHub itself, not just locally.

**Branches.** GitHub rejects any new branch whose name doesn't start with one of the types
above followed by `/`. `main`, `release`, `prod`, `sprint-*`, `gh-pages` and `dependabot/**` are the only exceptions. So
`feat/site-search` works, but `saumya/test` or `username-patch-1` won't push. When you edit a
file in the GitHub web editor, rename its suggested `patch-1` branch before you commit.

**`main` and `release` are PR-only.** The rules below apply to both. Nobody can push, force-push or delete either one directly. Everything
goes through a pull request, and a PR needs all of these before it can merge:

- **2 approvals from teammates.** Pushing a new commit dismisses earlier approvals, and the
  latest push has to be approved by someone other than its author.
- **Assigned reviewers.** Assign 2 or more people to the PR (sidebar > Assignees). Then only
  they can review and **all** of them must approve. With no assignees, any 2 teammates can
  approve. Exactly 1 assignee fails the `reviewer-gate` status. A bot comment reminds assignees to
  read every changed file top to bottom before approving.
- **Meaningful reviews.** An approval counts for `reviewer-gate` only when the reviewer's review
  text and line comments on the PR have 40 or more words in total. An empty or one-line approval
  ("lgtm") does not count. The review rules are in "PR reviews" in `AGENTS.md`.
- **All review conversations resolved.**
- **Green checks:** `webapp-tests`, `docs-build`, `hook-tests`, `conventions` (branch name,
  PR title and every commit message) and `reviewers`. The rulesets still name `reviewers`, which
  always passes. The `reviewer-gate` status carries the real result, and a repo admin must
  require it instead (see the Scrum Master step in the release PR steps).

**Squash merge only on `main`** (`release` takes merge commits only, see Branch model). Each PR lands on `main` as one commit, and the PR title is its
message. That's why the PR title has to follow the `(<type>): <description>` format too.
Branches are deleted automatically after merge.

**Copilot.** Copilot reviews every PR automatically. Its review never counts as one of the
2 approvals, because GitHub only lets Copilot comment. If the second reviewer is genuinely
unavailable, a repo admin can merge with 1 teammate approval plus a Copilot review that has
no unresolved comments. GitHub logs every one of those bypasses, so use it sparingly and say
why in the PR.

**Large PRs.** When a PR changes more than 500 lines, it gets a `large-pr` label and a
comment suggesting you split it. The number of lines does not include changes in `docs/`,
`webapp/package-lock.json` or `FNR/package-lock.json`. The number includes changes in all
other lockfiles, for example the root `package-lock.json`. It's only a nudge
and never blocks the merge.

**Code owners.** `.github/CODEOWNERS` auto-requests reviewers based on the files a PR
touches. At this time, it covers only `.github/` and `.githooks/`. An owner's approval isn't
required beyond the normal 2.

## Issues and the project board

New issues go through a template (user story, bug or task). Each one lands on the
[SAPAA project board](https://github.com/orgs/UAlberta-CMPUT401/projects/168) automatically.
Set the milestone in the sidebar, then set **Sprint** and **MoSCoW** on the board. Status
moves Todo → In progress → In review (PR open) → Done.

PRs are labelled by the folders they touch (`webapp`, `mobile`, `docs`, `infra`), so you can
filter the PR list down to your area.

## Diagrams

The Mermaid sources are in `docs/assets/*.mmd`. The rendered SVGs are in `docs/images/`.
[Software design](software-design.md) shows them.

Run this from the repository root after you change a migration, a server module or a `.mmd` file:

```bash
npm run diagrams        # update the generated parts, then render the SVGs that changed
npm run diagrams:check  # change nothing; fail if a diagram or an SVG is out of date
```

The tool is in `tools/diagrams/` and has its own `package.json`. It needs Node 22.13 or later.
The first run downloads a headless Chrome (about 200 MB on disk) for the renderer.

| Diagram | Generated part comes from |
| --- | --- |
| `ER_Diagram.mmd` | `webapp/supabase/migrations/*.sql`, applied in filename order with the Postgres parser |
| `UML_Class_Diagram_Models.mmd` | the same migrations (tables) and `webapp/lib/pdf/types.ts` (`PdfOptions`) |
| `UML_Class_Diagram.mmd` | the exported functions and route handlers of the modules in `tools/diagrams/src/config.mjs` |

Rules:

- The tool writes only between `%% BEGIN GENERATED: <name>` and `%% END GENERATED: <name>`.
  Do not edit that block. Everything outside it is hand-written and the tool keeps it, with
  the exceptions below.
- Class diagrams: to show a proposed item, write it outside the markers with a `[NEW x.y.z]`
  tag. For a new member of an existing class, add a second block of that class
  (`class Site { ... }`). Mermaid joins the two blocks.
- Class diagrams: when the code or a migration adds a proposed member, the tool removes the
  hand-written line. It also removes a `<<new table x>>` class when table `x` exists.
- Class diagrams: you can add a `[CHANGE x.y.z]` tag at the end of a generated line. The tool
  keeps it.
- `ER_Diagram.mmd` shows only the current schema. The tool removes a hand-written entity block
  for a generated table, and a column that the schema does not have (it shows a warning). It
  does not keep tags on generated lines. Put proposed tables and columns in
  `ER_Diagram_Proposed_User_Stories.mmd`.
- To add a module, a table or a column note, edit `tools/diagrams/src/config.mjs`.
- The sequence diagrams, `Architecture.mmd` and `ER_Diagram_Proposed_User_Stories.mmd` are
  hand-written. The tool warns when one of them names a table that a migration dropped or
  renamed, or a dropped or renamed column as `table.column`. It does not find a column name
  without its table.
- The tool renders a `.mmd` again when its source, SVG, renderer version or configuration
  differs from the last render. Source and SVG hashes are saved after a successful render in
  `docs/assets/.diagram-hashes.json`. The first run with an old manifest renders every diagram
  to record its SVG hash. A `.mmd` file is saved to the SVG name that `docs/software-design.md`
  links, for example `ER_Diagram.mmd` to `ER_Diagram_mermaid.svg`.
- `check --svg-only` checks these saved hashes without generating blocks or opening a browser.
  It detects drift from the recorded render; it does not independently render and compare an SVG.
  The workflow runs for every PR so its status is present even when no diagram changed.
  It becomes a merge gate only when a repository admin makes `diagram-svg-check` required.
- Running the tool twice gives no changes.
- Self-check: `npm --prefix tools/diagrams test`. The workflow also runs it.
- The services diagram does not read `webapp/node_modules`. A type from a package shows as
  `any`, so the output is the same with or without the webapp packages installed.

### The diagrams workflow

`.github/workflows/diagrams.yaml` runs when a PR into `main`, `release` or a `sprint-*` branch is
opened, reopened or updated. It has two jobs:

| Job | Token | What it does |
| --- | --- | --- |
| `diagrams` | read-only, not kept in `.git/config` | Runs `npm run diagrams` and the self-check. If a file in `docs/assets` or `docs/images` changes, it saves the change as a patch. A render failure fails this job. |
| `diagrams-push` | GitHub App token | Runs only when the patch is not empty. It runs no code from the PR. It checks that the patch changes only `docs/assets` and `docs/images`, applies it, and pushes one commit, `(docs): update diagrams`, to the PR branch. |

`diagrams-push` fails, and does not push, in these cases. Run `npm run diagrams` and commit
the result.

| Case | Why it does not push |
| --- | --- |
| PR from a fork | It cannot push to a fork. |
| PR from `main` into `release` | `main` is PR-only. |
| The last commit is the diagrams commit | The tool did not give the same result twice. This stops a loop. |
| The `DIAGRAMS_APP_ID` variable is not set | There is no token that can push. |

The guard checks the committer of the last commit, not the author. A rebase sets a new
committer, so the job runs again on a rebased branch. If someone pushes while the job runs,
the push fails and nothing is overwritten. The next run updates the diagrams.

**The push token.** A push made with the default `GITHUB_TOKEN` does not start other workflows.
The five required checks of the `main` ruleset are `webapp-tests`, `docs-build`, `hook-tests`
(`ci.yaml`, on `push`), `conventions` (`pr-checks.yaml`) and `reviewers` (`reviewer-gate.yaml`,
both on `pull_request`). The `reviewers` job always passes. It posts its result as the
`reviewer-gate` status. None of them run on a commit pushed with `GITHUB_TOKEN`, so the PR
cannot merge. For this reason the workflow pushes only with a GitHub App token. A repo admin
sets it up:

1. Create a GitHub App, or use an existing one, with the repository permission
   **Contents: read and write** only. Install it on this repository only.
2. Add the repository variable `DIAGRAMS_APP_ID` (the App ID) and the secret
   `DIAGRAMS_APP_KEY` (the private key).

Do not use a personal access token. The `diagrams` job runs code from the PR, and a token of a
person lets a teammate push as that person.

As of October 7, 2026, the variable and the secret are not set. So `diagrams-push` fails when
the diagrams are out of date, and the author runs `npm run diagrams`.

**Required check.** The diagrams jobs are not required checks in the `main` ruleset, so a PR
with out-of-date diagrams can still merge. To block it, the ruleset owner (Gamma) adds
`diagrams` and `diagrams-push` as required checks.

**Approvals.** The `main` ruleset dismisses approvals on a new push, and the latest push must be
approved by someone other than its author. The `reviewer-gate` status counts approvals on the head
commit only. So a diagrams commit after an approval needs new approvals. Run
`npm run diagrams` and commit the result before you ask for review, and the workflow has
nothing to push.
