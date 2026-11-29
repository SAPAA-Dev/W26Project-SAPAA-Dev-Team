# User Story Summaries

The full stories and acceptance tests are in [User Stories](user-stories.md). The sprint plan is in
[Project Management](project-management.md). The code after each story title is its charter project.
The list of charter projects is in [User Stories](user-stories.md#charter-projects).

## Sprint 1

Sprint 1 has no user stories. It is documentation and discovery.

## Sprint 2

All Sprint 2 stories are done. They are in the release `sprint-2` (October 13, 2026).

- **US 1.0.1 - Add User Profiles** (Charter 2b)
    - Steward views steward profiles with skills, focus areas, and SIR count.
- **US 1.0.2 - Allow Editing Own Profile** (Charter 2b)
    - Steward edits own profile only. Name and email stay required.
- **US 2.0.2 - Allow Admins to Add New Sites** (Charter 1)
    - Admin adds a new site through the app UI.
- **US 2.0.3 - Deactivate and Reactivate a Site** (Charter 1)
    - Admin deactivates and reactivates a site.
- **US 2.0.4 - Delete a Site** (Charter 1)
    - Admin deletes a site after confirmation.
- **US 2.0.5 - Update a Site** (Charter 1)
    - Admin edits site page fields.
- **US 2.0.6 - Search and Filter Sites by County on the Map** (Charter 2c)
    - Steward searches and filters sites by county on the map.
- **US 2.0.10 - Add links to Site Page** (Charter 1)
    - Steward opens SAPAA and iNaturalist links from a site page.
- **US 3.0.2 - Steward Designation** (Charter 2b)
    - Admin assigns a steward to a site.
- **US 4.0.6 - Demote Photo Identifier to optional field** (Charter 1)
    - Steward submits a SIR without a photo identifier.
- **US 5.0.4 - Sign Out Properly** (Charter 1)
    - User signs out and stays signed out on shared devices.
- **US 7.0.1 - Let Stewards Export Their Own Reports** (Charter 1)
    - Steward exports own SIR as a PDF.
- **US 7.0.5 - Delete an Image and Clean Up After It** (Charter 1)
    - Admin deletes an image and removes the stored file.
- **US 7.0.6 - Export More Than 50 Site Inspection Reports** (Charter 1)
    - Admin exports more than 50 SIRs at once.
- **US 7.0.7 - Hide Fields on a SIR Before Export** (Charter 1)
    - Admin hides selected fields before SIR export.
- **US 7.0.8 - Delete a Site Inspection Report** (Charter 1)
    - Admin deletes a SIR after confirmation.

## Sprint 3

All Sprint 3 stories are done. They are in the release `sprint-3`. Two ATs stay open in Sprint 4:
US 2.0.1 AT1 ([#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329)) and US 4.0.4 AT4
([#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332)).

- **US 1.0.3 - Show history of Site Inspections on a Steward's Profile** (Charter 2b)
    - Steward views past inspections from a steward profile.
- **US 1.0.4 - Aggregate User Activity and Contributions on a user's profile** (Charter 2b)
    - Steward views activity stats on a steward profile.
- **US 2.0.1 - View Sites and Past Visits on an Interactive Map** (Charter 2c)
    - Steward views sites and past visits on an interactive map.
- **US 2.0.8 - View a Site's Details From the Map** (Charter 2c)
    - Steward opens site details from the map.
- **US 2.0.9 - Upload a GPX Track of a Site Visit** (Charter 2c)
    - Steward uploads a GPX track for a site visit.
- **US 2.0.14 - Color Map Sites by Type** (Charter 2c)
    - Team: Blue (Aaron, Zanab, Abhinav).
    - Steward sees boundary colors set by an Admin for one site or all sites of a type. Different types can use the same color. Colors do not have to match the SAPAA website.
- **US 1.0.6 - Select and Edit Skills and Focus Areas** (Charter 2b)
    - Team: Red (Saumya, Chris).
    - Instead of free text, select and edit skills and focus areas from a predetermined list. Include an option for 'Other'.
- **US 2.0.12 - Score a Site for To-Visit Priority** (Charter 1)
    - Team: Red (Saumya, Chris).
    - Admin scores a site. Steward views the to-visit priority.
- **US 2.0.13 - Flag Site Points That Are a Year Old** (Charter 1)
    - Team: Red (Saumya, Chris).
    - Admin views a reminder when site scores are one year old.
- **US 3.0.3 - Export all digital files from SIR-SAPAA** (Charter 1)
    - Team: Red (Saumya, Chris).
    - Admin exports all images and digital files at once.
- **US 4.0.2 - Offline and Online Map Layers** (No charter, team request)
    - Steward uses map layers offline and online.
- **US 4.0.4 - Edit My Previous Inspections** (Charter 1)
    - Steward edits own past inspections on the web.
- **US 5.0.2 - Reset a Forgotten Password** (Charter 1)
    - User requests an email, verifies the code, then sets a new password without admin help.
- **US 6.0.1 - Store Each Site's Geometry From the Shared Source** (Charter 2c)
    - Each site is linked to its boundary from the shared KML source, and an Admin sees the sites with no boundary.

## Sprint 4

November 17 snapshot. Sprint 4 has 14 closed story issues (55 points) plus 8 points of merged
person-management work (US 1.0.7). Its story issue [#515](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/515) was filed and closed on November 17. Test results are in the [matrix](traceability-matrix.md#sprint-4-and-sprint-5-acceptance-evidence).

| Story | Points | GitHub issue and state | Implementation in `sprint-4` |
| --- | ---: | --- | --- |
| [US 1.0.5 Earn Points for Inspection Activity](user-stories.md#us-105-earn-points-for-inspection-activity-story-points-5) | 5 | [#381](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/381) closed in Sprint 4 | [PR #431](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/431) merged. |
| [US 1.0.7 Keep One Person Record per Volunteer](user-stories.md#us-107-keep-one-person-record-per-volunteer-story-points-8) | 8 | [#515](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/515) closed in Sprint 4 (filed November 17). | [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) and later membership updates. Client acceptance remains open. |
| [US 5.0.6 Complete an Access Request With Google or Microsoft](user-stories.md#us-506-complete-an-access-request-with-google-or-microsoft-story-points-5) | 5 | [#383](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/383) closed in Sprint 4 | [PR #405](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/405) merged. |
| [US 5.0.9 View My Access-Request Status](user-stories.md#us-509-view-my-access-request-status-story-points-3) | 3 | [#386](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/386) closed in Sprint 4 | [PR #432](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/432) merged. |
| [US 7.0.3 See All Inspections in One View](user-stories.md#us-703-see-all-inspections-in-one-view-story-points-5) | 5 | [#387](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/387) closed in Sprint 4 | [PR #445](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/445) merged. |
| [US 8.0.2 Add a site that is not in the government data](user-stories.md#us-802-add-a-site-that-is-not-in-the-government-data-story-points-2) | 2 | [#388](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/388) closed in Sprint 4 | [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) merged. |
| [US 8.0.3 Upload a GeoJSON or KML site boundary](user-stories.md#us-803-upload-a-geojson-or-kml-site-boundary-story-points-5) | 5 | [#389](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/389) closed in Sprint 4 | [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) merged. |
| [US 8.0.6 Record fixed site assets](user-stories.md#us-806-record-fixed-site-assets-story-points-3) | 3 | [#390](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/390) closed in Sprint 4 | [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) merged. |
| [US 10.0.1 Standing work order](user-stories.md#us-1001-standing-work-order-story-points-3) | 3 | [#395](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/395) closed in Sprint 4 | [PR #428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428) merged. |
| [US 10.0.2 Report a site condition with a pin and photo](user-stories.md#us-1002-report-a-site-condition-with-a-pin-and-photo-story-points-5) | 5 | [#396](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/396) closed in Sprint 4 | [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) merged. |
| [US 10.0.3 Review site conditions](user-stories.md#us-1003-review-site-conditions-story-points-3) | 3 | [#397](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/397) closed in Sprint 4 | [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) merged. |
| [US 10.0.4 Create a work order](user-stories.md#us-1004-create-a-work-order-story-points-3) | 3 | [#398](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/398) closed in Sprint 4 | [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) merged. |
| [US 10.0.5 Combine nearby conditions into one work order](user-stories.md#us-1005-combine-nearby-conditions-into-one-work-order-story-points-5) | 5 | [#399](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/399) closed in Sprint 4 | [PR #356](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) merged. |
| [US 11.0.3 Clock in and out on a work order](user-stories.md#us-1103-clock-in-and-out-on-a-work-order-story-points-5) | 5 | [#402](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/402) closed in Sprint 4 | [PR #429](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429) adds the clock. PR #511 adds the AT2 two-role database check. The full browser path still needs a run. |
| [US 13.0.1 Volunteer hours report](user-stories.md#us-1301-volunteer-hours-report-story-points-3) | 3 | [#404](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/404) closed in Sprint 4 | [PR #440](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/440) merged. |

## Sprint 5

Eleven of the twelve pointed Sprint 5 story issues are closed (56 points). One remains open: #385 (5 points). GitHub state checked on November 27, 2026.
Existing code can have open acceptance work. See the [task plan](project-management.md#current-sprint-5-tasks)
and [issue register](sprint-4-5-issues.md#sprint-5-issues) for details and unpointed work.

| Story | Points | GitHub issue and state | Implementation in `sprint-4` |
| --- | ---: | --- | --- |
| [US 5.0.5 Request Access During Email Sign-Up](user-stories.md#us-505-request-access-during-email-sign-up-story-points-8) | 8 | [#382](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/382) closed on November 26 | [PR #469](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/469) and [PR #512](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/512). Client terms version 2 is in the migration. Email confirmation is on in Supabase. The team tested email sign-up on production: confirmation email, link, then the awaiting-approval page. |
| [US 5.0.7 Review and Decide Access Requests](user-stories.md#us-507-review-and-decide-access-requests-story-points-8) | 8 | [#384](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/384) closed in Sprint 5 | [PR #493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493) and later acceptance checks. See the [local results](test-plan.md#november-17-execution-record). Browser approval remains open. |
| [US 5.0.8 Manage Access Terms](user-stories.md#us-508-manage-access-terms-story-points-5) | 5 | [#385](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/385) open in Sprint 5 | [PR #407](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/407) Terms editor merged. Confirm approved wording and active version in the deployed app. |
| [US 6.0.2 Read SAPAA Data Through the API With a Personal Access Token](user-stories.md#us-602-read-sapaa-data-through-the-api-with-a-personal-access-token-story-points-8) | 8 | [#434](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/434) closed in Sprint 5 | [PR #437](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/437) API and token UI merged. Production migration and controlled verification remain open. |
| [US 6.0.3 Read SAPAA Data From a Command-Line Tool](user-stories.md#us-603-read-sapaa-data-from-a-command-line-tool-story-points-5) | 5 | [#435](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/435) closed in Sprint 5 | [PR #438](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/438) CLI merged. Run deployed acceptance only with an authorized synthetic dataset and token. |
| [US 9.0.1 Contact and emergency details](poc-backlog-polished.md#us-901-contact-and-emergency-details-story-points-3) | 3 | [#391](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/391) closed in Sprint 5 | [PR #506](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/506) merged. |
| [US 9.0.4 Certification types](poc-backlog-polished.md#us-904-certification-types-story-points-3) | 3 | [#392](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/392) closed on November 27 | [PR #406](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/406) Type controls merged. |
| [US 9.0.6 Upload my certificate](poc-backlog-polished.md#us-906-upload-my-certificate-story-points-3) | 3 | [#393](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/393) closed in Sprint 5 | [PR #499](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/499) merged. |
| [US 9.0.7 Approve a certificate](poc-backlog-polished.md#us-907-approve-a-certificate-story-points-3) | 3 | [#394](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/394) closed in Sprint 5 | [PR #499](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/499) merged. |
| [US 11.0.1 Schedule a work party](poc-backlog-polished.md#us-1101-schedule-a-work-party-story-points-5) | 5 | [#400](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/400) closed in Sprint 5 | [PR #484](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/484) Scheduling merged. Verify the complete scheduled-party path. |
| [US 11.0.2 Sign up only for roles I am certified for](poc-backlog-polished.md#us-1102-sign-up-only-for-roles-i-am-certified-for-story-points-5) | 5 | [#401](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/401) closed on November 25 | [PR #511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) adds the UI, API and migration. See the isolated [test results](test-plan.md#november-17-execution-record). |
| [US 11.0.4 Close a work order with an after photo](poc-backlog-polished.md#us-1104-close-a-work-order-with-an-after-photo-story-points-5) | 5 | [#403](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/403) closed on November 20 | [PR #496](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/496) Completion controls merged. |


## Proposed

- **Show the last 5 GPX files of a site, tied to a visit** ([#334](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/334))
    - Frank asked for it on October 23. It has no number, points or priority yet. It changes US 2.0.9 and US 2.0.1.

## Won't Have

These stories are not planned for a sprint. US 3.0.4 is removed.

- **US 3.0.4 - Add a Steward Without an Account** (Charter 2b)
    - Team: Red (Saumya, Chris).
    - Add a steward by name, email and phone number without requiring them to have an account so that their details can be shown on a site page.
    - Removed on October 26, 2026. Frank requires an account and sign-in. PR #310 was closed without merge.
- **US 7.0.4 - Compare One Question Across Years** (Charter 1)
    - Steward compares answers for one question across years.
- **US 7.0.9 - Record Audio During a Site Inspection** (Charter 1)
    - Steward records audio during a SIR and plays it back.
- **US 2.0.11 - Show Safety Information for a Site** (Charter 1)
    - Steward views safety data for a site. Only Admin edits it.
- **US 4.0.5 - iNaturalist integration** (Charter 3a)
    - Steward selects images from an iNaturalist account in a SIR.
- **US 4.0.7 - Show the Top iNaturalist Observations for a Site** (Charter 3a)
    - Steward views up to 5 top iNaturalist observations for a site.
