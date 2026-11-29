# Issues Backlog

Every gap and defect found in the handover audit, written so it can be exported to GitHub
Issues directly.

For the November 17, 2026 sprint snapshot and proposed follow-ups, see the
[Sprint 4 and 5 Issue Register](sprint-4-5-issues.md). Its issue states were re-checked on
November 27, 2026, and it lists the [Sprint 5 code review issues](sprint-4-5-issues.md#sprint-5-code-review-issues)
#619–#637. The handover records below keep their dated status.

**Effort**: S is under a day, M is one to three days, L is three to seven days, XL is over a week.

**Impact** is 1 to 5, where 5 means the project is meaningfully worse without it.

**Value** is impact weighted against effort. Three stars means do it now, one star means only if
there is room.

## How to export

Each entry below has a `Title`, `Labels` and a body. To file one, copy the body and run:

```bash
gh issue create --repo UAlberta-CMPUT401/F26project-SAPAA --title "<Title>" --label "<Labels>" --body "<body>"
```

Labels used: `security`, `data`, `bug`, `feature`, `mobile`, `infra`, `docs`, `ux`, `spike`.

---

## Priority table

Sorted by value. Cut the line wherever your capacity runs out.

**Status** is as of October 13, 2026 (the Sprint 2 release, `main` at `ceb5188`, merged in
[#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284)). It was checked against the
pull requests merged into `main` up to #155 on October 7. On October 11 the items that PRs #156 to
#250 changed were checked again: 1, 2, 4, 7, 16, 19, 23 and 26. Items 4, 18, 19, 23 and 26 were
then checked again against `main` at `ceb5188`, which has the Sprint 2 fix branches. "Open" means
that no merged pull request resolves the item.

**Update, November 3, 2026.** Items 1, 7, 9, 13, 16, 18, 23, 25, 26, 28, 42 and 51 were checked
again against `sprint-4` at `7225deef`. This commit contains `main` at `7934e449` (the Sprint 3
release, the go-live work of PRs #344 to #348) and the proof of concept of PR #356. The other
items were not checked again.

| # | Title | Area | Impact | Effort | Value | Blocked by | Status |
|---|---|---|---|---|---|---|---|
| 1 | Stop `/gallery` leaking every user's photos | security | 5 | S | ★★★ | | Fixed on `fix/gallery-scope-and-v2-edit-return`: each caller gets only their own photos and an Admin gets all (#369). See the note in item 1 |
| 2 | Remove committed secrets from docs and tests | security | 4 | S | ★★★ | | Partly done (#240). See the note in item 2 |
| 3 | Rotate service role key and remove it from the mobile bundle | security | 5 | S | ★★★ | | Open |
| 4 | Enforce caller identity on every server action | security | 5 | M | ★★★ | | Mostly done (#144, #242, #259, #279). Every exported function in `queries.ts` checks the caller or reads under RLS. See the note in item 4 |
| 5 | Move `role` out of `user_metadata` into `app_metadata` | security | 5 | M | ★★★ | | Done: PR #144 (closes #71) |
| 6 | Decide the canonical database schema (spike) | data | 5 | S | ★★★ | | Open |
| 7 | Add real coordinates to sites | data | 5 | M | ★★★ | | Mostly done (#294, #303, #313). A site that is linked to its protected area has a stored centre point. See the note in item 7 |
| 8 | Fix the failing test on main | infra | 2 | S | ★★★ | | Open |
| 9 | Add `.env.example` and a working setup guide | infra | 3 | S | ★★★ | | Partly done (#246). `webapp/.env.example` exists. FNR has no example file |
| 10 | Log every role change | security | 3 | S | ★★★ | 4, 5 | Open |
| 11 | Stop mobile silently discarding offline edits | mobile | 5 | L | ★★★ | | Open |
| 12 | Make site search work | bug | 4 | S | ★★★ | | Open |
| 13 | Key site detail pages by id, not name | bug | 4 | S | ★★★ | | Open. The `/v2` site pages also use the site name in the URL |
| 14 | Instrument the events KPIs are built from | feature | 5 | M | ★★★ | | Open |
| 15 | Add password reset | feature | 4 | S | ★★★ | | Done: PR #295 |
| 16 | Show stewards a map | feature | 4 | S | ★★★ | 7 | Mostly done (#296, #297, #301, #344). US 2.0.1 is merged, but sites with no boundary are not drawn (#329) |
| 17 | Send the approval email the app already promises | bug | 3 | S | ★★★ | | Open |
| 18 | Cache geocoding results and bound the quota | bug | 3 | S | ★★★ | 7 | Done by removal: PR #320 removed `/api/geocode`, `/api/heatmap` and the admin dashboard map |
| 19 | Fix logout | bug | 3 | S | ★★ | | Done: PR #120, #158, #238. US 5.0.4 (#64) done |
| 20 | Paginate the sites list | bug | 3 | S | ★★ | | Open |
| 21 | Build the user profile page | feature | 4 | M | ★★ | | Done: #138, #140, #141, #142. US 1.0.1 (#54) closed |
| 22 | Port the KPIs that already exist in the mobile app | feature | 4 | M | ★★ | 14 | Open |
| 23 | Put the database schema in version control | infra | 4 | M | ★★ | 6 | Partly done. 33 migrations on `main` and 34 on `sprint-4` in `webapp/supabase/migrations/` |
| 24 | Add image deletion and clean up orphaned files | feature | 4 | M | ★★ | | Done: PR #148 (closes #65, US 7.0.5) |
| 25 | Stand up a staging environment | infra | 4 | M | ★★ | | Partly done (#345 to #348). Vercel stages each release before promotion. No staging database |
| 26 | Make CI actually gate merges | infra | 3 | S | ★★ | | Mostly done (#124, #125, #235, #257, #260, #262, #316, #347). Lint and coverage are blocking and an E2E workflow runs. All workflows run on the self-hosted runner. See the note in item 26 |
| 27 | Record inspection edit history | feature | 4 | M | ★★ | | Open |
| 28 | Prepare for December field testing | infra | 4 | S | ★★ | | In progress. The proof of concept field test is on November 28, 2026 |
| 29 | Clean the naturalness data | data | 3 | M | ★★ | | Open |
| 30 | Add "Compare by Question" to the web app | feature | 4 | M | ★★ | | Open |
| 31 | Fix login and signup accessibility | ux | 3 | S | ★★ | | Open |
| 32 | Let stewards export their own PDFs | feature | 3 | S | ★★ | | Done: PR #155 (closes #68, US 7.0.1) |
| 33 | Promote or delete the `_test` views | data | 2 | S | ★★ | 6 | Open |
| 34 | Fix the mobile "Sync Now" button | mobile | 2 | S | ★★ | | Open |
| 35 | Decide the fate of the Google Sheets pipeline | spike | 3 | S | ★★ | 6 | Decided. Apps Script removed from the repository (#118) |
| 36 | Fix the mobile delete-by-index bug | mobile | 4 | S | ★★★ | | Open |
| 37 | Write a backup and recovery runbook | infra | 3 | S | ★★ | | Open |
| 38 | Reconcile `luperson` with auth accounts | data | 4 | L | ★★ | 6 | Open |
| 39 | Unify the two question banks | data | 4 | L | ★★ | 6 | Open |
| 40 | Add an all-inspections summary view | feature | 3 | M | ★★ | | In progress ([#387](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/387)) |
| 41 | Show past inspections while filling a new one | feature | 3 | M | ★★ | | Open |
| 42 | Support non-public, SAPAA-only answers | feature | 3 | M | ★★ | | Partly done (#146, #298). Export-time hiding, and a steward can hide an answer in a SIR |
| 43 | Finish site classification by region and county | feature | 2 | S | ★★ | | Open |
| 44 | Add photo capture to the mobile app | mobile | 4 | L | ★ | | Open |
| 45 | Publish the mobile app so volunteers can install it | mobile | 3 | L | ★ | | Open |
| 46 | Declare and request device permissions | mobile | 2 | S | ★ | 44 | Open |
| 47 | Show how stale offline data is | mobile | 2 | S | ★ | | Open |
| 48 | Migrate 40+ years of legacy inspections | data | 5 | XL | ★ | 6, 39 | Open |
| 49 | Give mobile and web a shared read model | data | 4 | XL | ★ | 6, 48 | Open |
| 50 | Resolve offline edit conflicts | mobile | 4 | XL | ★ | 11 | Open |
| 51 | Add offline support to the web app | feature | 3 | XL | ★ | | Partly done (#293, #299). Map tiles of a saved area work offline. Pages and forms do not |
| 52 | Confirm whether duplicate sites exist before building dedupe | spike | 1 | S | ★ | | Open |

## Where these items are in the user stories

This backlog uses its own numbers, not story IDs. Story IDs, points and MoSCoW live in
[User Stories](user-stories.md) and are not repeated here, except in the table below. The table
uses the current story set (43 stories). "none" means that no current story covers the item.

| # | User story | MoSCoW | Points | Link |
|---|---|---|---|---|
| 4, 5 | none | - | - | The security stories were removed on September 25, 2026. Sprint 2 task #71 was closed by PR #144. Item 5 is done. Item 4 is only partly done |
| 9 | none | - | - | - |
| 11 | none | - | - | - |
| 13 | none | - | - | - |
| 14 | US 1.0.4 Aggregate User Activity and Contributions on a user's profile | Must | 2 | The stats need the activity records. US 1.0.4 is done (Sprint 3, PR #315) |
| 15 | US 5.0.2 Reset a Forgotten Password | Must | 2 | Same feature. Done (Sprint 3, PR #295) |
| 16 | US 2.0.1 View Sites and Past Visits on an Interactive Map | Should | 8 | Same feature. Merged in Sprint 3. AT1 is partly covered (#329) |
| 18 | US 6.0.1 Store Each Site's Geometry From the Shared Source | Must | 5 | Same feature. Geocoding and the centre point are out of this story. Done (Sprint 3) |
| 21 | US 1.0.1 Add User Profiles | Must | 5 | Same feature. Done (#54 closed) |
| 24 | US 7.0.5 Delete an Image and Clean Up After It | Should | 5 | Same feature. Done (#65 closed by PR #148) |
| 35 | none | - | - | Decided, see item 35 |
| 40 | US 7.0.3 See All Inspections in One View | Could | 5 | Same feature. Planned for Sprint 4, not started on November 3, 2026 |
| 42 | US 7.0.7 Hide Fields on a SIR Before Export | Must | 5 | Related: both keep answers out of a published SIR |
| 43 | none | - | - | - |
| 51 | US 4.0.2 Offline and Online Map Layers | Should | 13 | Offline map tiles only. Done (Sprint 3, PR #293, PR #299) |

## Do not build these, they already exist

Checked against the code. Scoping these again would waste a sprint.

- **Admin editor for form questions.** Add, edit, hide and drag to reorder, with a Markdown
  editor, at `webapp/app/admin/form-editor/page.tsx`.
- **PDF generation.** A real background job pipeline with S3 upload and a live notification when
  the file is ready.
- **Soft delete and admin override edit for reports.**
- **Heatmap, charts, in-app tutorial, Swagger API docs at `/api-docs`.**
- **Autosave drafts** was already specified by the Winter team as US 1.0.26. Check what shipped
  before re-estimating it.
- **Account search and filters** already exist in account management.

---

## Issue bodies

### Tier 1, do these first

#### 1. Stop `/gallery` leaking every user's photos
`Labels: security, bug`

The user gallery API routes are copies of the admin routes with the role check deleted and no
owner filter added in its place, so `/gallery` serves every user's photos to any signed in user.
`webapp/app/api/user-gallery/sir-upload/route.ts` still reads `role` and then ignores it.

Fix: filter by the calling user's id, and confirm the homepage upload route has the same
treatment. Acceptance: a steward sees only their own uploads, an admin sees all.

Status as of October 11, 2026: open. [PR #234](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/234) hides the photos of archived and deactivated
reports in the user gallery, but `webapp/app/api/user-gallery/sir-upload/route.ts` still reads
`role`, ignores it, and has no owner filter.

Status on `sprint-4` (November 3, 2026): open. The route refuses a user who is not approved. It
still returns the photos of every active report to each approved user, with no owner filter.
[PR #298](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/298) (US 1.0.3) added one rule: a photo on a hidden answer goes only to the
owner of the report or an Admin.

Status on November 11, 2026: fixed on `fix/gallery-scope-and-v2-edit-return` (issue #369). Both
user gallery routes now return only the photos of the caller's own uploads; an Admin still sees
every photo. A signed-out caller gets 401 and an unapproved caller gets 403. The tests are in
`webapp/__tests__/app/api/user-gallery-sir-upload.test.ts` and
`webapp/__tests__/app/api/user-gallery-homepage-upload.test.ts`.

#### 2. Remove committed secrets from docs and tests
`Labels: security`

Real account passwords appear in roughly 15 Cypress specs. The Supabase key is pasted four times
into `docs/webapp-deployment.md`, which GitHub Actions publishes to a public GitHub Pages site.
An OpenCage API key is hardcoded in `FNR/src/services/openCage.ts`.

Status as of October 7, 2026: open. The file was moved to `internal/webapp-deployment.md`, which
MkDocs does not publish, but the key is still in it 4 times. The Cypress specs still type literal
passwords (for example `webapp/cypress/e2e/add_form_editor.cy.ts:29`). The OpenCage key is still
in `FNR/src/services/openCage.ts:3`.

Status as of October 11, 2026: partly done. [PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240) moved the Cypress logins to
`Cypress.env()` and `webapp/cypress.env.example.json`. The old passwords are still in the git
history, so PR #240 asks a person to rotate them. The Supabase key is still in
`internal/webapp-deployment.md` 4 times, and the OpenCage key is still in
`FNR/src/services/openCage.ts:3`.

Fix: move all of these to environment variables, scrub the docs, and rotate anything that was
public. Acceptance: no credential appears in a grep of the repo or the published docs site.

#### 3. Rotate the service role key and remove it from the mobile bundle
`Labels: security, mobile`

`FNR/app.config.js` passes the Supabase service role key into `expo.extra`, where the app reads it
on the device. That key ignores all database permission rules, so anyone who obtains the app file
has full database access. The key value was never committed, so this is an architecture problem
rather than a leak, but it still needs rotating.

Fix: rotate the key, remove it from the client config, and move the operations that need it behind
a server endpoint that checks the caller. Acceptance: no privileged key is present in a built app
bundle.

#### 4. Enforce caller identity on every server action
`Labels: security`

Every exported function in a `'use server'` file is a public endpoint. Four such files exist and
none of them check who is calling, while most use the service role client. Any signed in account,
including one never approved, can call `updateUser` to become admin or
`rollbackSiteInspectionSubmission` to delete any report. `ProtectedRoute.tsx` only controls
rendering, it is not a gate.

Fix: read the caller's session at the top of each privileged action, look up their role in the
database, refuse if they are not permitted, and only then use the service role client.
Acceptance: calling a privileged action as a steward, outside the UI, is refused. See issue #5,
these two belong together. No current user story covers this item. The work is the Sprint 2 task #71.

Status as of October 7, 2026: partly done (#144). Six `'use server'` files now exist:
`webapp/utils/admin-actions.ts`, `webapp/utils/form-actions.ts`,
`webapp/utils/kml-import-actions.ts`, `webapp/utils/steward-actions.ts`,
`webapp/utils/supabase/queries.ts` and `webapp/app/login/actions.ts`. `updateUser`, `addUser`,
`deleteUser` and `getAllUsers` now refuse a caller who is not an approved admin. Remaining: the
service-role write actions in `queries.ts` still have no caller check, for example
`rollbackSiteInspectionSubmission`, `uploadSiteInspectionAnswers` and
`updateSiteInspectionAnswers`.

Status as of October 11, 2026: mostly done. [PR #242](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/242) checks the caller from the session in
these three actions and in `updateAttachmentMetadata`, `addSiteInspectionReport`,
`insertInspectionAttachments` and `insertHomepageImageUpload`. [PR #240](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/240) adds a server
approval gate in `middleware.ts` and an admin check in `app/admin/layout.tsx`. No audit of every
`'use server'` action is recorded.

Status on `main` at `ceb5188` (October 13, 2026, Sprint 2 release, merged in #284):
[PR #259](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/259) added
`requireApprovedCaller` to the 13 read actions that issue
[#251](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/251) lists, and #251 is closed.
`getFormResponseById` answers only the owner of the report or an approved admin, never for an
archived report. `isSteward()` takes no argument and checks the signed-in user. `addSiteInspection`
is deleted. `getSitesOnline` (called from the browser by `/sites` and `UploadImages`) calls
`requireApprovedCaller` too
([PR #262](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/262)).
[PR #279](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/279) (issue
[#268](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/268)) moved
`getAttachmentsByResponseId`, `getReportQuestionKeyMap` and the other PDF-only reads into the
server-only module `webapp/lib/pdf/reportQueries.ts` and made `getNextFormInspectionNumber`
private. An audit of the 50 exported functions in `queries.ts` on `main` finds none that reads
data before a caller check: each one calls `requireApprovedAdmin`, `requireApprovedCaller` or
`requireReportWriter`, or reads with the signed-in client under RLS (`getCurrentUserUid`,
`getSitePageFields`, `getSiteLinks`). `getAllSiteReports` requires an approved caller. See the
[server action tables](api-documentation.md#2-server-actions).

#### 5. Move `role` out of `user_metadata` into `app_metadata`
`Labels: security, data`

A user is allowed to edit their own `user_metadata`, so storing the role there means any
permission check is asking the user what their own permissions are. Nothing prevents
`auth.updateUser({data: {role: 'admin'}})`.

Fix: store the role and the approval flag in `app_metadata`, which only the service role can
write, and read them from `app_metadata` in every permission check. Acceptance: a user cannot
change their own role by any route, including the auth API directly.

Status: done. PR #144 (closes #71). All role and approval checks now read `app_metadata`
(`isApprovedAdmin` in `admin-actions.ts`, `requireApprovedAdmin` in `queries.ts` and
`form-actions.ts`, `steward-actions.ts`, and `webapp/app/api/pdf/route.ts`). The web app reads
`user_metadata` only for `full_name`, `avatar_url` and `phone`.

#### 6. Decide the canonical database schema
`Labels: spike, data`

The web app reads and writes `sites_pa`, `form_responses`, `answers`, `questions` and the other
tables in `webapp/supabase/migrations/` (the `W26_` prefix was removed by #129, task #73). The mobile app and the Google Sheet read and write
legacy `inspectheader`, `inspectdetails`, `inspectquestions` and `luperson`. The only shared table
is `luperson`. So a web inspection does not exist for mobile, the question bank is duplicated, and
40 years of history is invisible to the web app.

This is a one way door and it blocks a large part of the backlog. Fix: write a short architecture
decision record choosing which schema is canonical and what happens to the other. Acceptance: a
decision document merged to the repo, with the follow up work broken into issues.

#### 7. Add real coordinates to sites
`Labels: data, feature`

Sites have no latitude or longitude columns anywhere. The existing heatmap geocodes the site's
**name as text** through the OpenCage API on every page load, one site per second, caching nothing.

This blocks every map user story in the backlog. Fix: add coordinate columns, populate them, and
read from them instead of geocoding at runtime. Acceptance: the map renders from stored
coordinates with no external geocoding call on page load.

Progress as of October 7, 2026: `protected_areas` (#132) stores the KML/KMZ geometry. Admins
import it with `importProtectedAreasFromStorage` (#152), which parses the file with
`webapp/lib/map/kmlImport.ts`. #152 replaced the parser from #137. But
`20261006010000_alter_protected_areas_for_kml_import.sql` dropped the `site_id` link, so
`sites_pa` still has no coordinates. The admin dashboard still geocodes each site by name
(`webapp/app/admin/dashboard/page.tsx`).

Progress as of October 11, 2026: [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167) links a site to its protected area with a new
column, and an Admin sets the link. The migration does not fill it for the existing sites. Sprint 3
task [#181](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/181) (US 6.0.1) fills the link from the KML.

Status on `sprint-4` (November 3, 2026): mostly done. US 6.0.1 is done
([PR #294](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/294), [PR #303](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/303), [PR #313](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/313)). When an Admin
imports the KML, the import links each matching site to its protected area and stores the centre
of the area in `sites_pa.centre_latitude` and `sites_pa.centre_longitude`. The admin dashboard map
that geocoded each site by name was removed ([PR #320](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/320)). A site with no linked area
still has no coordinates, and the map does not draw it
([#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329)).

#### 8. Fix the failing test on main
`Labels: bug, infra`

251 of 252 tests pass. `FNR/src/.../auth.test.ts` has a stale expectation left over from a change
in March and has been red for six months. One line.

#### 9. Add `.env.example` and a working setup guide
`Labels: infra, docs`

A clean clone does not start. `FNR/src/services/adminAuth.ts` throws on import when environment
variables are missing, and no document lists what they should be. Acceptance: a new teammate can
clone and run both apps using only the README.

Status on `sprint-4` (November 3, 2026): partly done. `webapp/.env.example` lists the web app
variables ([PR #246](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/246)). FNR has no example file.

#### 10. Log every role change
`Labels: security`

Record who made the change, who it affected, the previous and new role, and the time. Three
columns. It means "how did this person become an admin" always has an answer.

#### 11. Stop mobile silently discarding offline edits
`Labels: mobile, bug`

`handleSaveInspection` in `FNR/src/screens/AdminSiteDetailScreen.tsx` calls Supabase
unconditionally. With no connection it shows an error and throws the edit away. Stewards work in
remote parks with no signal, so this is live data loss today.

Fix: queue writes locally and flush them when connectivity returns. Acceptance: an edit made with
airplane mode on is still present and syncs once reconnected.

#### 12. Make site search work
`Labels: bug`

Reported broken during the handover call, and Aaron reproduced it live on 19 September. But the
web and mobile code already filter site names and counties, and there are tests covering it, so
this is a regression rather than missing work. Pin down the deployed commit and environment where
it fails before estimating.

#### 13. Key site detail pages by id, not name
`Labels: bug`

Site detail is routed as `/detail/[namesite]`, so renaming a site silently breaks every link to
it, and two similarly named sites collide on the same URL. Fix before any deduplication work.

Status on `sprint-4` (November 3, 2026): open. The new `/v2/sites/[slug]` pages use the site name
as the slug (`slug: site.namesite` in `webapp/lib/api/v1/server/sites.ts`).

#### 14. Instrument the events KPIs are built from
`Labels: feature, data`

Our mentor's advice was to measure first and decide where to display second. Almost every
stat idea currently in the backlog is a display decision resting on data nobody is recording.
Acceptance: visits, inspections, and per user activity are recorded in a queryable form.

#### 15. Add password reset
`Labels: feature`

The web app now has a "Forgot password" link and the `/forgot-password` and `/reset-password`
pages. US 5.0.2 requires an email, code verification, then a new password, with no admin
intervention. The acceptance tests were updated on October 23, 2026 to remove the reset-link step.

Existing Jest tests check the request, code verification and password update with mocked
Supabase calls. Email delivery and sign-in with the new password, with rejection of the old
password, still need a full acceptance check. See [the test mapping](traceability-matrix.md#5-access-and-accounts).

#### 16. Show stewards a map
`Labels: feature`

The web dashboard map and heat map are admin only, under
`webapp/app/admin/dashboard/components/Map.tsx`, but the mobile app already gives authenticated
users map and analytics tabs. The gap is web specific, so the story should say so or define what
is actually missing. Depends on issue 7.

Progress as of October 11, 2026: partly done. `/sites` has a Cards and Map view for signed-in
users ([PR #159](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/159)). The map draws the protected area boundaries ([PR #161](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/161)), filters them
([PR #166](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/166), [PR #167](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/167)) and centres on a search match ([PR #241](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/241)). US 2.0.6 is done. A site shows only
when it is linked to an area (see item 7). Sites and past visits on the map are US 2.0.1 in
Sprint 3.

Status on `sprint-4` (November 3, 2026): mostly done. US 2.0.1 merged in Sprint 3
([PR #296](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/296), [PR #301](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/301)): the map shows the sites with their
boundaries and the GPX tracks, and the site page has a "View on map" link. US 2.0.8
([PR #297](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/297)) opens the site details from the map. The new interface of
[PR #344](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/344) has the map at `/v2` for signed-in users. A site with no boundary is not
drawn ([#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329)).

#### 17. Send the approval email the app already promises
`Labels: bug`

`webapp/components/ProtectedRoute.tsx` tells the user they will receive an email when approved.
Nothing sends one. Either send it or stop promising it.

#### 18. Cache geocoding results and bound the quota
`Labels: bug`

The dashboard re-geocodes every site on every load, one per second, uncached. The OpenCage free
tier allows 2,500 requests per day. Largely resolved by issue 7, but the guard is still worth
having.

Status on `main` at `ceb5188` (October 13, 2026): open. Only an approved admin can call
`/api/geocode` and `/api/heatmap`, each OpenCage call has an 8 second timeout, and the heat map
returns at most 50 sites. There is still no cache and no daily count.

Status on `sprint-4` (November 3, 2026): done by removal.
[PR #320](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/320) (Sprint 3) removed `/api/geocode`, `/api/heatmap` and the admin dashboard
map. No code in `webapp/app` or `webapp/lib` calls OpenCage. The Sprint 3 cache task
[#193](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/193) was closed as not planned.

### Tier 2, high value with moderate work

#### 19. Fix logout
Both apps already expose logout controls beyond the home page and call Supabase `signOut`. If a
defect remains it is session restoration or reaching pages with the back button after logging out.
Specify and test that behaviour rather than treating logout as missing. US 5.0.4 (Sprint 2, issue #94) now covers this. `Labels: bug`

Status: done. #94 was closed by PR #120, which added the admin navigation bar to the admin site
details page. [PR #158](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/158) added sign-out to the other signed-in pages and a guard for the
Back button, and [PR #238](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/238) added it to the terms page. US 5.0.4 (#64) is done.
On `main` at `ceb5188`, every sign-out button goes through `useSignOut`
([PR #255](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/255)), which keeps the user on the page with an error when sign-out fails.

#### 20. Paginate the sites list
`/sites` fetches every site and filters and sorts client side in a `useMemo`. `Labels: bug`

#### 21. Build the user profile page
`full_name`, `avatar_url` and `phone` are read in four places and written in zero, so half the data
model is already there. Needs issue 14 for the stats. `Labels: feature`

Status: done. #138, #140, #141 and #142 built the profile page. US 1.0.1 (#54) is closed. It does
not need issue 14: the stats are calculated from `form_responses`. The profile data is in `people`
and `socials`, not in `user_metadata`. See [User Model](user-model.md). US 1.0.2 (#55) is closed
by PR #151.

#### 22. Port the KPIs that already exist in the mobile app
The mobile app already computes total sites inspected, naturalness distribution, top five sites,
"needs attention after two years", and active this year. Porting is much cheaper than building
from nothing. `Labels: feature`

#### 23. Put the database schema in version control
There are zero `.sql` files in the repo and no migrations directory. Two database functions the
dashboard depends on exist only inside Supabase. The deployment manual says to contact the
development team for the schema. `Labels: infra, data`

Status on `main` at `ceb5188` (October 13, 2026): partly done. `webapp/supabase/migrations/` has 21
migrations (18 at the October 11 code freeze). Two of the new files revoke the default execute
right on the report functions and the dashboard functions. The third adds
`add_question_atomically` for the form editor.
`get_naturalness_distribution` and `get_top_sites_distribution` are defined in
`20260925000000_local_app_schema.sql` and recreated in `20261003000000_remove_w26_prefix.sql`.
Remaining: the production columns of the legacy tables are not in the repository (for example, the
local `luperson` has only `id` and `email`).

Status on `sprint-4` (November 3, 2026): partly done. `webapp/supabase/migrations/` has 33
migrations on `main` and 34 on `sprint-4`. The extra file is the proof of concept schema
(`20261102000000_create_poc_sites_assets_conditions.sql`), which must run only in the PoC Supabase
project. The remaining gap above is not changed.

#### 24. Add image deletion and clean up orphaned files
Nothing in the codebase can delete an image. Deleting a report leaves its files in storage
permanently, against a storage budget the client capped at CAD $50. `Labels: feature`

Status: done. PR #148 (closes #65, US 7.0.5). `DELETE /api/site-images` deletes an image row and
calls `deleteObjectsByKeys` (`webapp/utils/media/s3Delete.ts`). `rollbackSiteInspectionSubmission`
now deletes the S3 objects of the report. See [API Documentation](api-documentation.md).

#### 25. Stand up a staging environment
Deliberately left for this team by the client. Also covers the obligation to push approved work to
the client's own deployment after each sprint. `Labels: infra`

Status on `main` (November 3, 2026): partly done. A push to `prod` runs CI. When CI passes, the
release workflow copies the commit to SAPAA-Dev `main`, Vercel builds it as a staged deployment,
and Frank promotes it by hand ([PR #345](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/345) to [PR #348](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/348)). There is one
Supabase project and no staging database, so a preview build can write to production (see the
[production guide](sapaa-dev-production-deployment.md)).

#### 26. Make CI actually gate merges
Only the webapp test job runs on pull requests. Lint and build checks are absent. The deploy job
runs on pushes to main only and invokes `/home/ubuntu/deploy/docker-compose.yml`, which lives
outside the repo, while the deployment manual says no CI is needed. The workflow also still
triggers on `Sprint-2` through `Sprint-5`, which do not exist on origin. `Labels: infra`

Status as of October 7, 2026: partly done. `.github/workflows/ci.yaml` runs `webapp-tests`,
`docs-build` and `hook-tests` on every push. `pr-checks.yaml` runs `conventions` and `pr-size`.
`reviewer-gate.yaml` runs `reviewers` (#124, #125), which always passes and posts the result as the
`reviewer-gate` status (#154). The rulesets for `main` and `release` require `webapp-tests`,
`docs-build`, `hook-tests`, `conventions` and `reviewers`, not `reviewer-gate`, so the reviewer
rule is not enforced until an admin changes them. There is no deploy job
and no `Sprint-N` trigger.

Status as of October 11, 2026: mostly done. [PR #235](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/235) adds `npx tsc --noEmit` and
`npm run build` to the `webapp-tests` job, so type and build errors fail CI. It also runs
`npm run lint` with `continue-on-error: true`: the step reports the existing errors but does not
fail the job. From October 11, CI did not start on `main` because the account's GitHub Actions
payments failed (see [Project Management](project-management.md#sprint-2-status-as-of-october-11-2026)).

Status on `main` at `ceb5188` (October 13, 2026): the lint step is blocking
(`--max-warnings 0`), `npm run test:ci` fails below the coverage thresholds in
`webapp/jest.config.ts`, and `e2e.yaml` runs seven Cypress specs against a local Supabase on PRs
into `main` and `release`. GitHub Actions still cannot run, because the organisation's billing
failed. [#284](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/284) and
[#285](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/285) were merged with an admin
bypass, after the CI steps ran locally on `main` at `ceb5188`. `pr-checks`, `reviewer-gate` and `diagrams` also run on PRs into `sprint-*`.
Remaining: the rulesets require `reviewers`, not `reviewer-gate`, and `diagrams` and `cypress` are
not required checks. See [Contributing](contributing.md#ci).

Status on `sprint-4` (November 3, 2026): mostly done. The tracked workflows use the self-hosted runner
on the team's Cybera instance ([PR #316](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/316), [PR #347](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/347)). A run on a
GitHub-hosted runner was blocked by the account billing on October 31 (PR #347).
`diagram-svg-check.yaml` fails a PR when a diagram SVG does not match its source
([PR #305](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/305)). The release workflow `sapaa-dev-release.yaml` runs after `prod` CI
passes (item 25). The ruleset gap above was not checked again.

On November 17 all 13 tracked jobs still specify `self-hosted`. The `563d031` CI passed on that
runner. GitHub-managed Pages and Copilot jobs use hosted infrastructure. See the
[runner audit](sprint-4-review.md#workflow-and-runner-audit) for run links and the proposed follow-up.

#### 27. Record inspection edit history
Editing an inspection deletes the old answers and inserts new ones with no record of what changed.
For conservation records spanning decades this matters. `Labels: feature, data`

#### 28. Prepare for December field testing
The client brief commits to field testing in early December 2026, and timed steward scenarios are
an established client practice. Confirm the date and work backwards. `Labels: infra`

Status as of November 3, 2026: in progress. The proof of concept field test is on Saturday,
November 28, 2026, from 10:00 to 14:00, at Riverlot 56 (see the
[PoC backlog review](poc-backlog-review.md)).

#### 29. Clean the naturalness data
`obs_value` holds "4 - Great", "4 = Great" and "Great" interchangeably, papered over by a
case insensitive match in a database function. Every statistic built on it inherits the mess.
`Labels: data`

#### 30. Add "Compare by Question" to the web app
The mobile app lets you pick one question and see its answers across years. Nothing equivalent
exists on the web. The team wrote it as US 7.0.4, which is Won't Have for Fall 2026. `Labels: feature`

#### 31. Fix login and signup accessibility
Observed on the live site: no `<form>` element despite submit buttons, so Enter does not submit
and password managers do not save. No `autocomplete` attributes. Password visibility toggles have
no accessible name at all. Two `<h1>` per page. Low contrast text on the dark green panel. The
user base is explicitly older and less technical. `Labels: ux`

#### 32. Let stewards export their own PDFs
PDF export is admin only today. `Labels: feature`

Status as of October 7, 2026: done. PR #155 merged and closed US 7.0.1 (#68). A steward can
export a PDF of a SIR that they submitted. `POST /api/pdf` returns 403 for a SIR of another person.

#### 33. Promote or delete the `_test` views
`sites_detail_fnr_test`, `sites_report_fnr_test`, `inspectheader_fnr_test` and `luperson_fnr_test`
are in the production read path of one or both apps. `Labels: data`

#### 34. Fix the mobile "Sync Now" button
It only refreshes the analytics numbers, while the user manual tells people to press it to fix
stale site data. Both documented remedies are false. `Labels: mobile, bug`

#### 35. Decide the fate of the Google Sheets pipeline
**Decided on September 25, 2026: retire it.** Frank: "Google the sheets do
not store primary data. Okay. In no way, shape, or form." (D01).
`googleSheets/code.gs` has production database write access. Its sync deletes any row missing from
the sheet, it generates primary keys with max id plus one, and it writes in two steps with a best
effort undo. Whichever schema wins in issue 6 decides whether it keeps working at all.
`Labels: spike, data`

The Apps Script source was removed from the repository in #118. Check whether the deployed script
still runs against production.

#### 36. Fix the mobile delete-by-index bug
`AdminSiteDetailScreen.tsx` passes the temporary list index where the real key belongs, so deleting
the second item in the list wipes whichever inspection happens to have that id, possibly on a
different site. The delete helper also never checks its error and always reports success.
`Labels: mobile, bug`

#### 37. Write a backup and recovery runbook
`Labels: infra, docs`

### Tier 3, worth doing if there is room

#### 38. Reconcile `luperson` with auth accounts
`luperson` is a people table separate from login accounts, and it is the only table shared between
the two halves of the system. This is also the documented cause of Google sign in and email sign up
producing different user records. Needs an invite or claim flow, detection of people with no login
and logins with no person, and duplicate merging. `Labels: data, feature`

The user model (#116, #131) keeps `luperson` unlinked. `people` is now the auth-linked person
table. See [User Model](user-model.md).

#### 39. Unify the two question banks
One definition of the inspection form instead of two. Question numbers must be preserved because
the legacy data is keyed on them. `Labels: data`

#### 40. Add an all-inspections summary view
Asked for by the client at Dragons' Den, never built. `Labels: feature`

Status on `feat/all-inspection-summary` (November 6, 2026): in progress for US 7.0.3 (#387).
The Admin dashboard shows active SIR totals by Site, steward name, Q42 visit reason and Q31
naturalness score, with an inclusive inspection-date filter. Jest passes. The Cypress test is not
run.

#### 41. Show past inspections while filling in a new one
Same source, never built. `Labels: feature`

#### 42. Support non-public, SAPAA-only answers
Sensitive answers that must not appear in public views or in the generated PDF. Specified by the
Winter team as US 1.0.23 and dropped. `Labels: feature`

Status as of October 7, 2026: partly done by #146. An admin can hide questions at export time
(`hiddenQuestionIds` on `POST /api/pdf`). Answers are not stored as non-public. US 7.0.7 (#67) and
task #91 are still open on GitHub.

Status on `sprint-4` (November 3, 2026): partly done. US 7.0.7 (#67) and task #91 are closed. Since
US 1.0.3 ([PR #298](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/298)), a steward can hide an answer in their SIR. The answer is
stored with `answers.is_hidden`, and only the owner or an Admin sees it. No answer is marked as
SAPAA-only for all users.

#### 43. Finish site classification by region and county
A counties table already exists, so this is finishing rather than building. `Labels: feature`

#### 44. Add photo capture to the mobile app
The one device with a camera is the one that cannot attach a photo, while the web app has a
complete upload pipeline. `Labels: mobile, feature`

#### 45. Publish the mobile app so volunteers can install it
The EAS build profiles define Android artifacts only. The repo does have an iOS Expo config and an
`ios` script, so the platform is not unconfigured, but nothing has been published and the manual
tells people to search an app store where the app does not appear. The publication gap still needs
resolving before December field testing if iPhones are in scope. `Labels: mobile, infra`

#### 46. Declare and request device permissions
Camera, photo library and location are none of them declared or requested. `Labels: mobile`

#### 47. Show how stale offline data is
Tell the user "this data is 12 days old", allow refresh without delete, and show storage use.
`Labels: mobile, ux`

#### 48. Migrate 40+ years of legacy inspections
Large, and dependent on issues 6 and 39. Needs to be reversible, re-runnable, and to produce a row
count reconciliation report. `Labels: data`

#### 49. Give mobile and web a shared read model
So a steward sees the same inspection history in both apps. `Labels: data`

#### 50. Resolve offline edit conflicts
Two people editing the same inspection with one offline is currently undefined behaviour, and there
is no version column anywhere in the schema. `Labels: mobile, data`

#### 51. Add offline support to the web app
No service worker, manifest or local storage exists. `Labels: feature`

Status on `sprint-4` (November 3, 2026): partly done. US 4.0.2
([PR #293](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/293), [PR #299](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/299)) saves the map tiles of a chosen area in the
browser Cache API and shows them offline. The app still has no service worker or manifest, so the
pages and the forms do not work offline.

#### 52. Confirm whether duplicate sites exist before building dedupe
Duplicate sites are mentioned in no document anywhere in this project. Worth ten minutes with the
client before spending a sprint on it. The related defect that is definitely real is issue 13.
`Labels: spike`
