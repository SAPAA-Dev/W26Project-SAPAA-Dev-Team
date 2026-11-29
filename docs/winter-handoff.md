# Winter Team Handoff

This page is for the next student team. It records the state of the v4.0 proof of concept (PoC),
the organization model that Frank wants and the offline map work for the winter build.

* Part 1: which PoC features exist, where they run, how to check them and what is missing.
* Part 2: a design spec for organization membership and visibility.
* Part 3: the offline map reopen problem and how to check a fix.

## Start here

| Task | Where |
| --- | --- |
| Set up and run the web app on your computer | [Quick start](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/main/README.md#quick-start-web-application) |
| How the systems connect, common tasks and who owns what | [Contributing: Start here](contributing.md#start-here) |
| Release, roll back and restore | [Production deployment runbook](sapaa-dev-production-deployment.md#use-this-runbook) |
| What changed in the last sprint | [Sprint 5 draft release notes](sprint-5-release.md) |
| How each screen works | [User Guide](user-guide/index.md) and [Screen Reference](user-guide/screen-reference.md) |
| Activity points: options that wait for Frank's decision | [Activity points for the winter team](winter-activity-points.md) |

## Part 1: Proof of concept status

### Where the PoC runs

* The PoC code is in `main` and `sprint-5`. The pages are under **Manage → Organization tools** (`/v2/org`).
* Frank decided that the PoC does not go on production this term because there is no test environment.
* The PoC tables and functions come from migrations that a person applies by hand. See [Run the PoC](#run-the-poc).
* **Production state is not confirmed.** The plan is that the PoC migrations run only on a separate PoC or test database. The [production runbook](sapaa-dev-production-deployment.md#production-migration-state-is-not-confirmed) once said that `api_tokens` and the person tables exist on the production project. Nobody has read the production migration list, so neither statement is checked. Chris Lamers (`lamersc`) checks the list in [#698](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/698). The runbook names the queries and the files to check. Until he writes the result, do not say that the PoC is on production, and do not say that it is not.

### Story count

* The [PoC backlog](poc-backlog-polished.md) has **49 stories**. The [backlog review](poc-backlog-review.md) cuts four stories and merges two into others.
* The team planned **17 stories** for Sprints 4 and 5. **All 17 have merged code.** Some still need a browser check or a client answer (see the table).
* **26 stories are not started.** See [Stories for the winter team](#stories-for-the-winter-team).
* About 120 of 158 **story points** are done. The 158 points are for the PoC user stories that the team planned, the story that the team carried over, and new stories that the team wrote. The 49 backlog stories are smaller, so the story count and the point count are different.

### Built features

"Browser check open" means that Jest and database tests pass, but nobody has run the full path in a browser on a deployed PoC database.

| Area | Story | Code | Status | How to check | Known gaps |
| --- | --- | --- | --- | --- | --- |
| Site setup | [8.0.2](poc-backlog-polished.md#us-802-add-a-site-that-is-not-in-the-government-data-story-points-2) Add a site that is not in the government data | [Sites, assets, site conditions and work orders](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) | Done | [Add a site](user-guide/proof-of-concept.md#add-a-site) | Any app admin can add a site to any organization. |
| Site setup | [8.0.3](poc-backlog-polished.md#us-803-upload-a-geojson-site-boundary-story-points-5) Upload a GeoJSON or KML boundary | [Sites, assets, site conditions and work orders](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) | Done | [Upload a site boundary](user-guide/proof-of-concept.md#upload-a-site-boundary) | WGS84 only. Riverlot maps use NAD83 / 10TM AEP. |
| Site setup | [8.0.6](poc-backlog-polished.md#us-806-record-fixed-site-assets-story-points-3) Record fixed site assets | [Sites, assets, site conditions and work orders](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) | Done | [Record site assets](user-guide/proof-of-concept.md#record-site-assets) | You cannot delete an asset. |
| Site setup | Organization management (F023) | [Organization management](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/541) | Done. Checked on a new Supabase project. | [Manage organizations](user-guide/proof-of-concept.md#manage-organizations) | Frank must confirm the removal rule. See [Part 2](#questions-for-frank). |
| People | [9.0.1](poc-backlog-polished.md#us-901-contact-and-emergency-details-story-points-3) Contact and emergency details | [Contact and emergency details](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/506) | Done | Profile page | - |
| People | [9.0.4](poc-backlog-polished.md#us-904-certification-types-story-points-3) Certification types | [Organization certification types](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/406) | Merged. Browser check open. | [Manage certification types](user-guide/proof-of-concept.md#manage-certification-types) | No screen adds organization admins. You cannot retire a type or set equivalent certificates. |
| People | [9.0.6](poc-backlog-polished.md#us-906-upload-my-certificate-story-points-3) Upload my certificate | [Upload and accept certificates](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/499) | Done | Profile → Certificates | - |
| People | [9.0.7](poc-backlog-polished.md#us-907-approve-a-certificate-story-points-3) Approve a certificate | [Upload and accept certificates](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/499) | Done | Organization certificate review list | - |
| Site conditions | [10.0.2](poc-backlog-polished.md#us-1002-report-a-site-condition-with-a-pin-and-photo-story-points-5) Report a condition with a pin and photo | [Sites, assets, site conditions and work orders](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) | Done | [Report a site condition](user-guide/proof-of-concept.md#report-a-site-condition-steward) | You cannot delete a condition. |
| Site conditions | [10.0.3](poc-backlog-polished.md#us-1003-review-site-conditions-story-points-3) Review site conditions | [Sites, assets, site conditions and work orders](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) | Done | [Review site conditions](user-guide/proof-of-concept.md#review-site-conditions) | The list shows the conditions of every organization. |
| Work orders | [10.0.1](poc-backlog-polished.md#us-1001-standing-work-order-story-points-3) Standing work order | [Standing work order](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428) | Done | [Create a work order](user-guide/proof-of-concept.md#create-a-work-order) | Only two order kinds (repair and standing). |
| Work orders | [10.0.4](poc-backlog-polished.md#us-1004-create-a-work-order-story-points-3) Create a work order | [Sites, assets, site conditions and work orders](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) | Done | [Create a work order](user-guide/proof-of-concept.md#create-a-work-order) | - |
| Work orders | [10.0.5](poc-backlog-polished.md#us-1005-combine-nearby-conditions-into-one-work-order-story-points-5) Combine nearby conditions into one order | [Sites, assets, site conditions and work orders](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/356) | Done | [Create a work order from conditions](user-guide/proof-of-concept.md#create-a-work-order-from-conditions) | - |
| Work parties | [11.0.1](poc-backlog-polished.md#us-1101-schedule-a-work-party-story-points-5) Schedule a work party | [Schedule a work party](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/484) | Merged. Browser check open. | [Schedule a work party](user-guide/proof-of-concept.md#schedule-a-work-party) | - |
| Work parties | [11.0.2](poc-backlog-polished.md#us-1102-sign-up-only-for-roles-i-am-certified-for-story-points-5) Sign up only for certified roles | [Sign up for certified work party roles](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) | Merged. Browser check open. | [Sign up for a work party role](user-guide/proof-of-concept.md#sign-up-for-a-work-party-role) | No arrival details. Certificates must match the exact type. |
| Work parties | [11.0.3](poc-backlog-polished.md#us-1103-clock-in-and-out-on-a-work-order-story-points-5) Clock in and out | [Clock in and out](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/429) | Done. Browser check open. | [Clock in and out](user-guide/proof-of-concept.md#clock-in-and-out) | No offline clock (11.0.9). After a person reports the work done, an admin must reopen the order before that person can clock in again. |
| Work parties | [11.0.4](poc-backlog-polished.md#us-1104-close-a-work-order-with-an-after-photo-story-points-5) Close a work order with an after photo | [Admin actions and work order assignment](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/496) | Merged. Browser check open. | [Close, reopen or delete a work order](user-guide/proof-of-concept.md#close-reopen-or-delete-a-work-order) | - |
| Reports | [13.0.1](poc-backlog-polished.md#us-1301-volunteer-hours-report-story-points-3) Volunteer hours report | [Volunteer hours report](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/440) | Done | [See volunteer hours](user-guide/proof-of-concept.md#see-volunteer-hours) | Shows the hours of every organization. |

The test evidence for each acceptance test is in the [traceability matrix](traceability-matrix.md#proof-of-concept-sprint-4).

### Stories for the winter team

These stories are in the [PoC backlog](poc-backlog-polished.md) with their acceptance tests. The
priority is the [proposed PoC priority](poc-backlog-polished.md#proposed-priority-poc). Frank did not confirm it.

| Priority | Stories |
| --- | --- |
| Should Have | 9.0.3 Privacy statement, 9.0.8 Expiry warning, 11.0.5 Enter hours by hand, 11.0.6 Correct a volunteer's hours, 13.0.4 Certified volunteers report |
| Could Have | 8.0.1 Organization profile, 8.0.7 Record equipment, 8.0.8 Equipment maintenance, 8.0.10 Equipment hours, 8.0.11 When an asset is closed, 9.0.9 Choose which profile fields to use, 9.0.10 Skills and availability, 10.0.6 Education work order, 11.0.7 Costs on a work order (with receipts), 12.0.1 External contacts, 12.0.2 Conversations with visitors and neighbours, 12.0.4 Allowed activities (with restriction areas), 12.0.6 Public access and seasonal closures, 12.0.7 Work done by a partner, 13.0.2 Work orders opened and closed, 13.0.5 Asset uptime report |
| Won't Have (for the PoC) | 8.0.9 Site utilities, 9.0.2 Demographic details, 11.0.9 Clock in with no signal, 12.0.3 Lease and management plan obligations, 13.0.3 Average hours per task |

Cut or merged in the backlog review: 8.0.4 (part of 8.0.3), 8.0.5, 9.0.5, 10.0.7, 11.0.8 (part of 11.0.7) and 12.0.5 (part of 12.0.4).

The wider v4 gaps (inventories, obligations, wildlife records, GIS export) are in
[PoC client requirements](poc-client-requirements.md#what-does-not-match-the-app).

The [activity points design](winter-activity-points.md) records the choices Frank asked the winter
team to take up separately from the PoC.

### Run the PoC

1. Follow the [deployment guide](sapaa-dev-production-deployment.md). Do not connect a PoC test to the production database.
2. Apply all migrations in `webapp/supabase/migrations` in the [documented order](contributing.md#order). In that table, each PoC file has a dash (-) in the Step column.
3. On a new hosted Supabase project, check that `service_role` can read the `public` tables after the migrations. In one check, a new project gave it access to 39 of 52 tables, and every page failed with "permission denied for table people". Local Supabase grants this access automatically. Keep the table grants set by the migrations: `public`, `anon`, and `authenticated` stay revoked on `work_party_role_signups`, `site_photo_cleanup`, and `report_archive_notes`, while `service_role` keeps only `select` on `work_party_role_signups`, `select, insert, update` on `site_photo_cleanup`, and `select, insert` on `report_archive_notes`.
4. Add `organization_admins` rows by hand. No screen adds them. Certification types, work parties and certificate reviews need them.
5. To make a Super-User, set `people.is_super_user = true` for the person of an approved admin login. Only a Super-User can rename or remove an organization.
6. Use the [PoC user guide](user-guide/proof-of-concept.md) to check each feature.

### Open setup questions

| Question | Who can answer |
| --- | --- |
| Where does the winter team test the PoC? The backlog asks for a separate environment with Riverlot 56 demo data and a way to reset it. | Frank and the deployment owner |
| Must new accounts verify their email on production? Production does not send a [confirmation email](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/382) now. | Frank and the deployment owner |
| Must the server code run in Canada? Vercel functions run in `iad1` (USA). See the [deployment guide, section 11](sapaa-dev-production-deployment.md#11-data-location-organization-isolation-and-backups-g02-g05g07). | Frank |
| The other client decisions: membership, address, annual terms, demographics, certificate equivalence and the field-test time. | Frank. The list is in [PoC client requirements](poc-client-requirements.md#source-conflicts-and-open-decisions). |

## Part 2: Organization membership and visibility

There are no code changes for this part this term. Frank moved organizations to the winter team as the main build for next semester.

### Frank's model

* A user belongs to one or more organizations, for example SAPAA and BLESS.
* A user sees only the sites, work orders and records of their organizations. A user who is not in an organization does not see its data. Frank's example was JJ Collett.
* Each organization can configure SAPAA slightly differently.

### What the app does now

The [organization isolation check](sapaa-dev-production-deployment.md#11-data-location-organization-isolation-and-backups-g02-g05g07) has the details and the code paths.

* `organizations` holds the organizations. `sites_pa.organization_id` links a site to one organization.
* `organization_admins` records which app admins manage an organization. Rows are added by hand.
* Only certification types, work parties and certificate reviews check the organization.
* Sites, boundaries, assets, conditions, work orders and the hours report check only that the caller is an app admin. Any app admin reads and changes the data of every organization.
* There is no organization member. People, membership levels, reports, photos and tracks have no organization.
* Only admins can upload a boundary into an organization. Site upload in the main app still works as it did before organizations.
* A Super-User can rename an organization, and can remove an organization that has no links (see [Organization management](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/521)).
* RLS is on, with no policies on the organization tables. The API server enforces the access, not the database.

### Gaps

| Frank's model | Now | Work for the winter team |
| --- | --- | --- |
| A user is a member of one or more organizations | Only admins link to an organization | Add organization membership for all users, with a screen to manage it |
| A user sees only the data of their organizations | Any app admin sees every organization. Stewards see the shared data. | Add an organization check to each path in the isolation check, with a success test and a refusal test |
| Data belongs to an organization | Only sites, certification types and work parties have an organization | Decide which records belong to an organization, then add the link |
| Each organization configures SAPAA | One configuration for all | Agree the settings first. See 9.0.9 Choose which profile fields to use. |
| Organization admins | Rows added by hand | A screen for Super-Users to add and remove organization admins |

### Questions for Frank

1. Which records belong to an organization: sites, reports, photos, tracks, people, work orders?
2. Can a site belong to more than one organization?
3. What does a user who is in no organization see? For example, a steward who only does SAPAA inspections.
4. Does SAPAA itself become an organization, or does it stay the shared default?
5. Who adds a person to an organization: a Super-User, the organization's admin, or the person with a request?
6. What can each organization configure: profile fields, order kinds, certificate types, the form?
7. Can an organization be removed while it still has sites or people? The app now [blocks the removal](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/521). Must it keep a [history of renames and removals](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/546)?

### Related work

* [Organization management (F023)](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/521)
* [Add a site and link its organization (F023a)](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/523)
* [Organization rename and removal history](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/546)
* Stories [8.0.1 Organization profile](poc-backlog-polished.md#us-801-organization-profile-story-points-3) and [9.0.9 Choose which profile fields to use](poc-backlog-polished.md#us-909-choose-which-profile-fields-to-use-story-points-3)
* Governance items G05 to G07 in [PoC client requirements](poc-client-requirements.md#governance)

## Part 3: Offline map reopen

Frank reported that he saved a map, closed the app and went offline. When he could see the saved
areas again, he could not select one. He reported this on a laptop and phone. Start with the
browser app's **Sites → Map** screen. [Issue #552](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/552).

### Saved-area controls and offline startup

At `61633696`, the shared panel in the classic and v2 map screens offered **Delete saved area**.
The panel now also offers **Open saved area**. It moves the open map to the saved bounds
and sets the zoom within the saved range.

`lib/map/offline/tileCache.ts` saves Protomaps tiles, styles and display resources in browser
Cache Storage. It saves the area list in local storage. There is no offline entry for the
signed-in app. In v2, `app/v2/_components/map/SitesMap.tsx` reads pins, boundaries and GPX tracks
through the API, and `app/v2/_lib/useApi.ts` keeps those reads in memory. A saved area can be
listed even though the browser cannot open the app offline or reload its site data.

### Work for the winter team

1. Design an offline entry that can load the saved basemap after the browser app closes, with
   the existing sign-in and access rules intact. Allow two to four developer days for the
   basemap-only path and browser tests after an isolated test environment is ready. Estimate
   offline pins, boundaries and GPX tracks separately after deciding which data can remain on
   the device and how to remove it on sign-out or account changes.

### Reproduce and verify

1. Start the [isolated Sprint 5 QA environment](sprint-5-qa-environment.md#start-and-verify).
   The standard launcher omits `NEXT_PUBLIC_PROTOMAPS_API_KEY`, which the save panel needs.
   Use an approved QA app build with Protomaps test configuration. Verify that its Supabase
   and storage requests use the local QA endpoints before you sign in as an approved test
   steward. Open **Sites → Map** and save a small fixture area. Record the map area, tile count,
   zoom range and browser version.
2. Turn off network access for the test browser. Keep the tab open. Pan away from the saved
   area, then use **Open saved area** to return to it. Repeat with the keyboard. Check that
   the map is within the saved zoom range, cached tiles appear and missing tiles outside the
   area are indicated. Record which already loaded pins, outlines and tracks stay visible.
3. Reconnect and close the app. Go offline again. Open `/v2/sites?mode=map` in a fresh tab
   in the same browser profile. Record whether the app opens, whether it lists areas, and
   what happens when you try to select the saved area.
4. After a fix, repeat the close-and-reopen check on desktop and phone. Confirm that a steward
   can reach the cached basemap and that another account cannot read account-specific data saved
   for the first account. Capture the opened area using test data and have a reviewer repeat the
   guide steps.

Five Jest suites passed at `61633696` (147 tests). They cover the save panel, cached tiles and
the classic and v2 offline behavior with mocks. The saved-area action has separate
[component checks](traceability-matrix.md#saved-map-areas-552). The Sprint 3 browser run checked offline use
with the map already open. The isolated QA app and Supabase endpoints were unavailable during
this review. The close-and-reopen browser test and offline screenshot are pending.
[Sprint 3 acceptance evidence](sprint-3-release.md#acceptance-evidence).
[Steward map steps](user-guide/steward.md#save-a-map-area).
[Guide verification issue #547](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/547).
