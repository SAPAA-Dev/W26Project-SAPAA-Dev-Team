# Sprint 5 draft release notes

These notes cover the work on `sprint-5` up to November 27, 2026. `sprint-5` was merged into `main` in
[#618](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/618) on November 26, and fixes continue on
`sprint-5`. The `sprint-5` tag, the production migrations, the promotion and the deployed verification are
pending. Course `prod` is still at the Sprint 4 commit `eb8dd203`. Use the
[production deployment runbook](sapaa-dev-production-deployment.md) to release.

## Changes in Sprint 5

Each line names the story or issue and the pull requests. The
[traceability matrix](traceability-matrix.md) gives the tests for each acceptance test.

| Area | Change | Story or issue | Pull requests |
| --- | --- | --- | --- |
| Sites | Delete a site: the impact count includes every linked record, and the site photos are removed by a cleanup job that retries. | US 2.0.4, #418 | #533, #614 |
| Sites | Add Site no longer fails with "A site with this name already exists." for a new name. | #553 | #568 |
| Sites | The site priority score form is readable, and a save error stays visible after **Cancel**. | US 2.0.12, US 2.0.13, #549 | #550, #659 |
| GPX tracks | Each new GPX upload is linked to the site visit (report) that it records. The visit list refreshes after a new inspection. A stored file gives only one track. | #334, #426 (F51) | #534, #568, #648 |
| Reports | An admin gives an optional reason when a report is archived. | F019a, #505 (extends US 7.0.8) | #556 |
| Reports | The report owner picker shows the person name and the member number. | F014a, #530 | #537 |
| Reports | Report editing works after **Back**. The report search request is bounded. The archived report list loads its submitters in one request. | Sprint 5 audit | #658, #664, #666 |
| Exports | Selected inactive reports are included in PDF exports. Unknown report selections are refused. The PDF options show their state, and an empty export is explained. The v2 site CSV export needs an approved account. | F004a, #525, #575 | #538, #611, #639, #642, #651 |
| Dashboard | The dashboard explains its report totals. The **Export all files** card moved to **Manage**. | F004b #524, F024 #531 | #536 |
| People and membership | Login approval in **People** and the person-management follow-ups from Frank's November 16 review. Member numbers in Admin Accounts. The **Edit details** button is disabled while a save runs. **You > Membership** shows the accepted terms year, and the membership status changes at the Edmonton year rollover. The **Manage** inbox loads only pending users. Stale People links are cleared. | US 1.0.7 (F010b, F010c, F010e, F010g, F010h, T01), US 9.0.1, #526, #527, #529 | #520, #539, #543, #557, #640, #642, #665 |
| Sign-in | After a failed email confirmation, the app guides the user back to sign in, and it explains when a verification email cannot be confirmed as delivered. | Sprint 5 audit | #655, #657 |
| Organizations (PoC) | A Super-User renames an organization, or removes an organization that has no links. Site ID conflicts are explained. Certification choices refresh after a new type is created. | F023 #521, F023a #523 | #541, #643, #646 |
| Assets and work orders (PoC) | Admins edit site assets, including child assets. Work order cards show Open, Completed and Combined. Work orders keep their conditions, the status stays tied to an order, and creating or reopening an order writes everything in one database transaction (#682). | US 8.0.6 #365, US 10.0.4, US 10.0.5, US 11.0.4, #426 (F43) | #535, #542, #653, #654 |
| Security | Upload identifiers use secure randomness. Fixes from the security pass. | #559 | #568, #660 |
| QA | Sprint 5 QA plan, isolated QA environment, migration rehearsal, API contract checks, fixtures for organizations, assets, work orders, Admin Accounts and site deletion, and Cypress specs for the v2 interface. | #573, #575, #583, #585, #586 | #597, #603, #606 to #615 |
| Documentation | Screen reference with 109 screenshots, help by task, winter team handoff, activity points options and the maintainer job description. | #532, #558 | #570, #616, #617, #645, #649 |

## Asset editing and work order status

Admins can edit site assets, including child assets. Saved parent links are checked under a site
lock to prevent concurrent edits from creating a cycle. Work order cards show Open, Completed
and Combined, and status changes refresh the affected condition and volunteer views.

Submitting an unchanged edit keeps the form open and says **No changes to save**. An empty
asset PATCH request returns 400 with **Send at least one field to change**.

## Migration prerequisite

Back up the database first. Then check which files the target database already has. The Sprint 4
files below were not applied when Sprint 4 was released ([Sprint 4 release checks](sprint-4-release.md#production-database)).
Apply the missing files by hand in the Supabase SQL editor before the app is promoted. The
[migration order](contributing.md#order) gives the dependencies and the checks for each file.

| Order | File | Target |
| --- | --- | --- |
| 1 | `20261113000000_decide_access_requests.sql` | Production |
| 2 | `20261113010000_work_order_assignments.sql` | PoC project only |
| 3 | `20261113020000_work_order_soft_delete.sql` | PoC project only |
| 4 | `20261113030000_close_work_order_atomically.sql` | PoC project only |
| 5 | `20261113040000_delete_work_order_atomically.sql` | PoC project only |
| 6 | `20261114000000_add_tshirt_size_custom_field.sql` | Production |
| 7 | `20261114020000_create_volunteer_certificates.sql` | PoC project only |
| 8 | `20261114030000_review_volunteer_certificates.sql` | PoC project only |
| 9 | `20261114040000_allow_certificate_deletion.sql` | PoC project only |
| 10 | `20261116000000_restrict_pdf_job_inserts.sql` | Production, after the service-role PDF code is deployed |
| 11 | `20261116180000_record_email_access_request_consent.sql` | Production |
| 12 | `20261116190000_publish_client_access_terms.sql` | Production |
| 13 | `20261117000000_work_party_role_signups.sql` | PoC project only |
| 14 | `20261120173041_remove_unlinked_organization.sql` | PoC project only |
| 15 | `20261120180000_complete_site_delete_impact.sql` | Production, and the PoC project after its work order files |
| 16 | `20261120183510_rename_organization.sql` | PoC project only |
| 17 | `20261120190000_link_gpx_tracks_to_visits.sql` | Production |
| 18 | `20261120200000_update_site_asset.sql` | PoC project only |
| 19 | `20261123000000_add_report_archive_notes.sql` | Production |
| 20 | `20261124000000_resync_id_sequences.sql` | Production. Without it, Add Site fails with a database ID conflict. |
| 21 | `20261125000000_unique_gpx_track_storage_path.sql` | Production. It deletes repeated track rows. Count them first. |
| 22 | `20261126000000_retry_site_photo_guard_lock.sql` | PoC project only, after row 15 |
| 23 | `20261127000000_site_delete_cleanup_followups.sql` | Production, after row 15 (in the PoC project also after row 22) |
| 24 | `20261127010000_search_reports_in_sql.sql` | Production. Without it, report search fails. |
| 25 | `20261127020000_record_organization_history.sql` | PoC project only |

Apply these production files **before** you deploy the Sprint 5 code (#619):

* Row 17, `20261120190000_link_gpx_tracks_to_visits.sql`. Without it, GPX upload fails ("The track could
  not be saved"), the classic site page shows no saved tracks and the tracks API returns 500.
* Row 20, `20261124000000_resync_id_sequences.sql`. Without it, Add Site fails with "database ID conflict".
* Row 21, `20261125000000_unique_gpx_track_storage_path.sql`, after row 17. Without it, a retried GPX save
  stores a second row.

Rows 17, 20 and 21 are steps 55 to 57 of the [run order](contributing.md#order). Rows 23 and 24 are
steps 58 and 59, from the review follow-up fixes (#621, #622, #630, #637). Apply them only after their
pull requests are merged into `sprint-5`, and before the follow-up code is deployed. Record in the
release record when each production file was applied.

[#619](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/619) stays open after this page
is merged. The release owner closes it only after the release record shows, for each production file
above, the date, the person who applied it and the production migration list that confirms it. A
merged documentation page does not mean the files are applied.

The [Sprint 5 migration rehearsal](sprint-5-migration-evidence.md) checked files 14 to 19 on a fresh
database. It did not include files 20 to 25. Confirm the target database against the approved
deployment scope before you run a PoC file.

If the `update_site_asset` function is missing from the PostgREST schema cache, PostgREST returns
`PGRST202` and the asset-edit endpoint returns 500 with **Something went wrong**. Check the server log
for the missing `update_site_asset` function, confirm the migration was applied to the app's PoC
target, and confirm the schema cache reloaded before retrying. The migration requests the cache
reload. For other functions, run `notify pgrst, 'reload schema';` and try again.

## Environment variables

Sprint 5 adds no environment variables. The production values are listed in the
[deployment runbook](sapaa-dev-production-deployment.md#4-environment-variables).

## Open items

* The Sprint 5 tag, the release PR approvals, the production migrations (#619 stays open until the release owner records them) and the promotion.
* The new browser cases, the visual contrast checks and the deployed verification.
* The open QA items in [Sprint 5 QA evidence and dependencies](sprint-5-qa-results.md).
