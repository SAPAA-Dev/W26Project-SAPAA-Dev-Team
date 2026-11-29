# User Model (Sprint 2, Team Alpha)

Status: **applied**. Approved in PR #116 (Aaron and lamersc, 2026-09-30). Migrated by PR #131
(closes #75) in `webapp/supabase/migrations/20261004000000_create_user_model.sql`. Contact details
added by PR #142. Reads limited to approved users by PR #238. Status as of October 11, 2026.
The section [Roles and permissions as implemented](#roles-and-permissions-as-implemented) was
checked against `sprint-5` at `8e245e2a` on November 27, 2026.

This model is used by US 1.0.1 (profiles), US 1.0.2 (edit own profile) and US 3.0.2 (steward
designation). US 1.0.5 calculates activity points from reports and direct photo uploads.

**Person identity (US 1.0.7, November 8, 2026).** Frank's F016 asks for a person record that does
not depend on email. The migration `20261108000000_person_identity.sql` (merged in PR #443 and
released with Sprint 4) makes the person the identity: each person gets a
permanent member number, a person can have several logins (`person_logins`), a merged person stays
as a row that points at the person it was merged into (`merged_into`), and every merge, undo,
detach and report assignment is written to `person_identity_log`. The full design, the options
considered and the operations are in [Person Management](person-management.md). This page shows
the model with that change.

**Person profile (US 1.0.7 Project 2b, November 8, 2026).** The charter requirements
[F016 - Student Proj 2b](assets/F016%20-%20Student%20Proj%202b.pdf) add a person type (individual,
household or organization), branching, the Annex attributes, membership and a members roster. The
migration `20261108000100_person_profile.sql` (merged in PR #443) adds columns to `people` and the
tables `person_emails`, `person_phones`, `person_terms_acceptances` and `person_report_credits`.
The field-by-field mapping is in
[Person Management](person-management.md#project-2b-requirements-f016).

## State before Sprint 2

This table shows the data before the user model was applied. The last column shows where each item
is now.

| Data | Where it was | Problem | Now |
|---|---|---|---|
| Login identity | `auth.users` | None. | Not changed. |
| Name, phone, avatar | `auth.users.user_metadata` | A user cannot read the `user_metadata` of another user without the service-role key, so US 1.0.1 cannot show other profiles from it. | Name in `people.display_name` (#131). Phone and other contact details in `socials` (#142). Both are edited through `PATCH /api/profile` (#138, #142). |
| Role, approval flag | `auth.users.app_metadata` | Only the server can write `app_metadata`, so a user cannot change their own role or approval flag (backlog item 5 in [Issues](issues.md)). | All role and approval checks read `app_metadata` (GitHub #71, closed by PR #144). |
| Legacy people | `luperson` | Mobile app writes `displayname` (`FNR/src/services/database.ts:312`). The Google Sheets Apps Script synced the full table by `id`. PR #118 removed that script from the repository, but the deployed script can still sync the table. The production columns are not in the repository. It has no link to `auth.users` (backlog item 38). | Not changed. The web app only checks that an email exists (`isSteward` in `webapp/utils/supabase/queries.ts`). |
| Inspections of a user | `form_responses.user_id` references `auth.users.id` | None. The inspection count can be calculated from this. | The profile calculates the counts from this (see [Inspection counts](#inspection-counts)). |
| Steward of a site | Nothing | US 3.0.2 needs it. | `site_stewards` (#131). Written by `assignSiteSteward` in `webapp/utils/steward-actions.ts` (#133). Shown on the site page and on the profile under "Steward of" (#139, #140). |
| Skills, focus areas | Nothing | US 1.0.1 and 1.0.2 need them. | `people.skills` and `people.focus_areas` (#131). Edited through `PATCH /api/profile` (#138). US 1.0.6: the edit form offers the values that profiles already use, from `GET /api/profile` (owner only), and an Other option for a new value. |

## Options considered

| Option | Summary | Result |
|---|---|---|
| A | New `profiles` table, keyed by the login id. `luperson` not changed. | Rejected. A person cannot exist without a login, so the legacy people in `luperson` can never move into it. The system keeps two people tables. |
| B | Add a login link and profile columns to `luperson`. | Rejected for now. The mobile app and the Sheets sync write to `luperson`, the production columns are not known, and the Sheets sync writes full rows. The risk is high and the change touches clients that Alpha does not own this sprint. |
| C | Keep profile data in `user_metadata`. | Rejected. Other users cannot read it without the service-role key (fails 1.0.1 AT1), and the user can change it without a server check. |
| **D** | **New `people` table with its own id. The login link is an optional column.** | **Approved and applied (#131).** |

## Model

`people` holds one row for each person. A person has one or more logins, linked in
`person_logins` (US 1.0.7). `site_stewards` links one steward to each site. `socials` holds the
optional contact details of a person. `auth_user_id` is nullable, so a person without a login can
be added later without a schema change. Since US 1.0.7, `auth_user_id` is the **main login** of the
person; the full list of logins is in `person_logins`.

The policies find the person of the signed-in login with `current_person_id()`, so every login of a
person reads and edits the same profile.

| Table | Key | Columns | Who can read | Who can write |
|---|---|---|---|---|
| `people` | `id` (bigint identity) | `member_no` (US 1.0.7: generated from the id, for example `SAPAA-000123`, unique, never changes), `auth_user_id` (main login: unique, nullable, references `auth.users`), `display_name` (1 to 29 characters after trim), `skills`, `focus_areas`, `activity_points`, `merged_into` and `merged_at` (US 1.0.7: set together on a merged person), `created_at`, `updated_at` | Approved users. A user who is not approved reads only their own person (through any of its logins). Since `20261110000000`, a signed-in user can select only `id`, `auth_user_id`, `display_name`, `skills`, `focus_areas`, `activity_points`, `created_at`, `updated_at`, `member_no` and `merged_into`. | A user updates only their own person, only when it is not merged, and only `display_name`, `skills` and `focus_areas`. The sign-up trigger inserts rows. The merge and detach functions write the other columns with the service role. |
| `person_logins` (US 1.0.7) | `auth_user_id` (references `auth.users`, so one login belongs to exactly one person) | `person_id` (references `people`), `linked_at`, `linked_by` | A signed-in user reads the logins of their own person. | No user policy. The sign-up trigger and the identity functions write it. Deleting a login deletes only its link; the person stays. |
| `person_identity_log` (US 1.0.7) | `id` | `action` (`merge`, `undo`, `detach_login`, `assign_reports`, and in Project 2b `create`, `branch`), `person_id`, `other_person_id`, `undoes`, `moved` (JSON of exactly what moved), `reason`, `actor`, `created_at`, `undone_at`, `undone_by` | Only the service role. The admin People page reads it through a server action. | Only the identity functions, with the service role, after the server checks for an approved admin. |
| `people`, Project 2b columns | `id` | `person_type` (`individual`, `household`, `organization`), `first_name`, `last_name`, `other_names`, `nickname`, `pronouns`, `preferred_login`, `address_*`, `nearest_leap_year`, `biography` (up to 500), `photo_path`, `emergency_*`, `membership_type`, `next_pay_due`, `next_pay_waived`, `share_contact` (not read since `20261109000000`), `branched_from` | Since `20261110000000`, only the server (service role) reads them, after it checks the owner or an approved admin. Other members see a shorter set through `member_roster()`, never the address or emergency contact. | The member changes their own details, and an admin changes all of them, through server actions with the service role. Only an admin changes `other_names`, `person_type` and the membership. Since #501 (PR #520) a member can change their own `first_name` and `last_name`. A member can change their own `display_name`. |
| `person_emails`, `person_phones` (Project 2b) | `id` | `person_id`, the email or number, `label` or `kind`, `is_primary` (one primary per person), `created_at` | The person themselves. Other members only through the roster, which shows the emails and phones of every member (US 1.0.7 AT42). | Server actions only (service role). |
| `person_terms_acceptances` (Project 2b) | `id` | `person_id`, `year` (one per person and year), `accepted_at`, `recorded_by` | The person themselves. Admins through the People page. | Server actions only: the member accepts for themselves, an admin records. |
| `person_report_credits` (Project 2b) | `response_id` (unique) | `person_id`, `log_id`, `created_at`. A report given to a Person with no login. | Only the service role. Report counts include it. | Only the report assignment functions. |
| `site_stewards` | `site_id` (references `sites_pa`) | `steward_id` (references `people`), `assigned_by` (references `auth.users`), `assigned_at` | Approved users. | No user policy. Only the admin server action `assignSiteSteward` writes it, with the service-role client. |
| `socials` | `person_id` (references `people`) | `email`, `phone`, `website`, `instagram`, `facebook`, `x`, `linkedin`, `updated_at`. All optional in the table. `PATCH /api/profile` requires `email` when it saves contact details (US 1.0.2 AT3). Links must start with `https://`. | Approved users. A user who is not approved reads only their own row. | A user inserts or updates only the row of their own person record. |

The profile does not read the email or phone in `auth.users`. The contact email in
`socials.email` is optional and separate from the login email (#142). `GET /api/profile` checks that
the caller is approved, then reads `people` and embeds `socials` with the service-role client. See
[API Documentation](api-documentation.md). The profile page shows the inspection history 10
reports at a time, with Previous and Next buttons. The rules for every table, by role, are in the
[Access matrix](api-documentation.md#4-access-matrix).

`luperson` is not linked. In the review of PR #116, lamersc asked to drop it from this model,
because the mobile app has not changed in two years. The web app only uses `luperson` in
`isSteward()`, which checks if the email of the signed-in user belongs to a steward. If backlog item 38 imports legacy people later, it adds a link
column then.

## SQL

The source of truth is the migration files. This page does not copy the SQL.

| File | What it does |
|---|---|
| `webapp/supabase/migrations/20261004000000_create_user_model.sql` | Creates `people` and `site_stewards`, the RLS policies and the column grants. Adds the `people_set_updated_at` trigger (function `set_updated_at()`) and the sign-up trigger `create_person_on_signup` (function `create_person_for_new_user()`, execute revoked from `public`, `anon` and `authenticated`). Gives every existing user a person record. |
| `webapp/supabase/migrations/20261005000000_profile_distinct_site_count.sql` | Creates `get_distinct_inspected_site_count(p_user_id uuid)` (#78). |
| `webapp/supabase/migrations/20261005010000_create_socials.sql` | Creates `socials`, its RLS policies and column grants (#142). |
| `webapp/supabase/migrations/20261009000000_archive_site_inspection_reports.sql` | Redefines `get_distinct_inspected_site_count` so that archived reports are not counted (#165). |
| `webapp/supabase/migrations/20261010000100_require_approval_for_people_reads.sql` | Replaces the read policies of `people`, `socials` and `site_stewards`. Approved users read all rows. A user who is not approved reads only their own `people` and `socials` rows, so that `PATCH /api/profile` can read the row back (#238). |
| `webapp/supabase/migrations/20261011000000_revoke_public_execute_on_report_functions.sql` | Revokes execute on `get_distinct_inspected_site_count` and `get_max_inspection_number` from `public`, `anon` and `authenticated`, so that only the service role can call them. Before it, Postgres and Supabase gave execute to every role by default, so a request with the anon key could call them. Safe to run twice. |
| `webapp/supabase/migrations/20261107000000_add_site_activity_points.sql` | Adds `sites_pa.sir_points` for US 1.0.5. Its default is 5. The database refuses negative values. |
| `webapp/supabase/migrations/20261108000000_person_identity.sql` | US 1.0.7, merged in PR #443. Adds `member_no`, `merged_into` and `merged_at` to `people`. Creates `person_logins` (with a link for every existing person) and `person_identity_log`, and `current_person_id()`. Replaces the read and update policies of `people` and `socials` so that every login of a person is the owner. Updates the sign-up trigger to add the first login link. Adds `merge_people`, `detach_login`, `assign_reports_by_email`, `count_reports_by_email` and `undo_identity_action`, which only the service role can execute. Run after `20261106030000`. Safe to run twice. See [Person Management](person-management.md#how-to-apply). |
| `webapp/supabase/migrations/20261108000100_person_profile.sql` | US 1.0.7 Project 2b, merged in PR #443. Adds the person type, the Annex columns and branching to `people`, the tables `person_emails`, `person_phones`, `person_terms_acceptances` and `person_report_credits`, and `member_roster()`. Run after `20261108000000`. Do not run it again after `20261108000200`. |
| `webapp/supabase/migrations/20261108000200_membership_admin.sql` | US 1.0.7 membership administration, merged in PR #443. Adds membership levels, custom person fields, groups, admin notes, the membership dashboard and a new `member_roster()`. Run after `20261108000100`. |
| `webapp/supabase/migrations/20261109000000_person_frank_answers.sql` | US 1.0.7 Frank's answers, merged in PR #443. Adds merge choices, Super-Users, the membership History, calendar-year levels, membership approval, Frank's custom fields, and a roster that always shows emails and phones. Run after `20261108000200`. |
| `webapp/supabase/migrations/20261110000000_person_review_fixes.sql` | US 1.0.7 review fixes, merged in PR #443. Limits the signed-in read of `people` to the public columns, adds `replace_person_contacts` and `set_person_membership` (service role only), clears the approval when a membership is removed or given again, and counts only open states as Active. Run after `20261109000000`. Safe to run twice. |
| `webapp/supabase/migrations/20261110010000_create_certification_types.sql` | Proof of concept, US 9.0.4. Creates `organization_admins` (which approved app admins manage each organization) and `certification_types`. No user policy: only the service role reads or writes them. No screen adds `organization_admins` rows. |
| `webapp/supabase/migrations/20261111000000_approve_membership_atomically.sql` | Adds `approve_person_membership`, so that an approval and its History line are written in one transaction. Service role only. |
| `webapp/supabase/migrations/20261114020000_create_volunteer_certificates.sql` | Proof of concept, US 9.0.6. Creates `volunteer_certificates` for uploaded certificates. Only the service role reads or writes it, after the server checks the owner or the reviewer. |

The other tables are not part of this model. Their rules, for example `protected_areas`
(`20261004010000`, `20261006010000`) and the read policies of the gallery tables
(`20261005020000`), are in the [Access matrix](api-documentation.md#4-access-matrix).

A human runs the same files in the Supabase dashboard for production, after
`20261003000000_remove_w26_prefix.sql` (see the header comment of each migration). Every step is safe to run
twice.

The update policy limits a user to their own row. The column grants limit them to `display_name`,
`skills` and `focus_areas`, so a user cannot change `activity_points`, `id`, `auth_user_id` or the
timestamps. The policies use `(select auth.uid())`. `set_updated_at()` and
`create_person_for_new_user()` use `set search_path = ''`. `get_distinct_inspected_site_count` uses
`set search_path = public`.

## Inspection counts

The counts are calculated, not stored, so that they cannot become incorrect. `GET /api/profile`
returns both counts in `stats`.

| Field | How it is calculated |
|---|---|
| `inspectionCount` | The number of `form_responses` rows for the user that are active, not archived and still have a site (`is_active` is true, `archived_at` is null and `site_id` is not null). |
| `distinctSiteCount` | The SQL function `get_distinct_inspected_site_count(p_user_id uuid)`. It counts the distinct `site_id` values of the same rows. Only `service_role` can execute it, and the route calls it with the service-role client (#78). |

The inspection count is the same as this query. With US 1.0.7 it counts the reports of every login
of the person, so a person with several logins sees all their reports:

```sql
select count(*)
from public.form_responses responses
join public.person_logins login on login.auth_user_id = responses.user_id
where login.person_id = $1
  and responses.is_active
  and responses.archived_at is null
  and responses.site_id is not null;
```

## Migration of current users

The user model migration gives every existing user a person record:

```sql
insert into public.people (auth_user_id, display_name)
select id,
       left(coalesce(nullif(trim(raw_user_meta_data ->> 'full_name'), ''),
                     nullif(split_part(email, '@', 1), ''), 'New user'), 29)
from auth.users
on conflict (auth_user_id) do nothing;
```

Done when `select count(*) from auth.users` equals
`select count(*) from public.people where auth_user_id is not null`.
No existing table is changed, so no data can be lost.

The US 1.0.7 migration gives every existing person a login link from `people.auth_user_id`.
Done when `select count(*) from public.person_logins` equals
`select count(*) from public.people where auth_user_id is not null`.

## Decisions

| # | Question | Decision | Source |
|---|---|---|---|
| 1 | Which model? | Option D: a `people` table with its own id. | Approved by Aaron and lamersc in PR #116. Applied in #131. |
| 2 | Can other users see contact info? | Yes. All `socials` fields are visible to approved users. A user who is not approved sees only their own. A user fills in only the fields they want to show. | Decided in #142. Limited to approved users by #238 (`20261010000100_require_approval_for_people_reads.sql`). |
| 3 | Where is `role` stored? | In `app_metadata`, which only the server can write. Only admin server actions write `site_stewards`, with the same admin check as the other admin actions. | Approved in PR #116. All checks moved to `app_metadata` by PR #144 (closes GitHub #71). |
| 4 | Separate profile email? | Yes. An optional contact email in `socials.email`, separate from the login email in `auth.users`. | Changed in #142. lamersc's review of PR #116 first said no. |
| 5 | How many stewards per site? | One. A new assignment replaces the old one (`site_id` is the primary key). | US 3.0.2 AT2 (#62). If the client wants more, change the key to `(site_id, steward_id)`. |
| 6 | Table names? | No `W26_` prefix. | #73, done by #129. |
| 7 | Can a profile use the current role? | It may display the role from `app_metadata`, but only as information; it must never authorize any action. `GET /api/profile` follows this rule. | Fixed by the move to `app_metadata` (GitHub #71, PR #144). |
| 8 | What identifies a person? | The person id, shown as the member number (`SAPAA-000123`). Email is an attribute of a login, and a person can have several logins. Merges are done by a Super-User, are logged and can be undone; nothing is deleted. Approval and role stay on each login. | Frank's F016 and the November 6, 2026 meeting. US 1.0.7, merged in PR #443. See [Person Management](person-management.md). |
| 9 | Is a person always one human? | No. A Person is one individual, one household or one organization (`person_type`). A family member who needs their own membership or reports is branched to a new Person (`branched_from`). | Charter requirements F016 a and b. US 1.0.7 Project 2b, merged in PR #443. |
| 10 | Is the SIR-SAPAA role stored on the person? | Mostly no. It is derived from the logins: Administrator if any login is an approved admin, otherwise Member. Since November 9 the person can also carry `is_super_user`: with an approved admin login, the role is Super-User (Frank's "Uber-User"), who alone can merge people. | F016 e and the Annex. See [Frank's answers](person-management.md#franks-answers-november-9-2026). |
| 11 | Who sees the members roster? | Approved members. Since November 9 the emails and phones of every member show. Never the address or emergency contact. Admins export the full roster as CSV. | Alberta Societies Act, F016, and [Frank's answers](person-management.md#franks-answers-november-9-2026) of November 9. Whether the address belongs in the roster is still open. |

## Roles and permissions as implemented

This section describes the code on `sprint-5`. It covers the web app only. The mobile app
(StewardLog) uses its own keys and the legacy tables.

### Role and approval values

Two keys in `auth.users.app_metadata` decide what a user can do. Only the server can write
`app_metadata`.

| Key | Values | Who sets it |
|---|---|---|
| `authenticated` | `true` means approved. Any other value means not approved. | `GET /auth/callback` sets `false` for a new OAuth user and sends an unapproved OAuth user to `/access-request` (US 5.0.6). `addUser` sets it (default `false`). An admin sets it with `updateUser` on the accounts page. A password sign-up (`signup` in `webapp/services/auth.ts`) sets no value, so the user is not approved. |
| `role` | `admin` or `steward` | `GET /auth/callback` keeps the existing role or sets `steward`. `addUser` sets it (default `steward`). An admin changes it with `updateUser`. A password sign-up sets no role until an admin approves the account. |
| `access_rejected` | `true` means an admin rejected the account. | An approved admin sets it in **Edit account**. Approval clears it. The applicant can still sign in to see the decision. |

Every check treats a user as an admin only when `role` is `admin` and `authenticated` is `true`.
Any other approved user gets the steward rules, with one exception: the GPX track checks and
policies need `role` to be `steward` or `admin`. `GET /api/v1/me` shows `role: "steward"` for every
approved user who is not an admin.

Two more marks add rights to an approved admin. They are not in `app_metadata`:

* **Super-User** (`people.is_super_user`). Only a Super-User merges people, undoes a merge, sees the
  merge preview, makes or removes another Super-User, and renames or removes an organization. The
  mark has an effect only while one login of the person is an approved admin. See
  [Person Management](person-management.md#franks-answers-november-9-2026).
* **Organization admin** (a row in `organization_admins`). The proof of concept pages in
  `webapp/app/v2/org/**` use the app admin role for most actions. Certification types, work party
  scheduling and certificate reviews also need a row for the organization. A database operator adds
  the rows by hand. The error message of the app admin check says "Only an organization admin can
  do this." although it checks only the app admin role.

A caller with a personal API token (US 6.0.2) is a read-only admin. It cannot rename or remove an
organization.

### Where the checks run

| Layer | File | Rule |
|---|---|---|
| Middleware and Sites layout | `webapp/middleware.ts`, `webapp/app/sites/layout.tsx` | A signed-out user goes to `/login`. The Sites layout shows the caller's account or request status for unapproved users. Other protected API calls and server actions get 403. See [API Documentation: Middleware](api-documentation.md#middleware). |
| Server actions | `webapp/utils/auth-checks.ts` (`requireApprovedAdmin`, `requireApprovedCaller`), `requireReportWriter` in `webapp/utils/supabase/queries.ts` | Admin only, approved user, or report owner or admin. See [API Documentation: Server actions](api-documentation.md#2-server-actions). |
| REST API v1 | `requireCaller` in `webapp/lib/api/v1/server/auth.ts`, then a check in each handler | Approved user, then the admin or owner rule of the route. See [REST API v1](api-documentation.md#1a-rest-api-v1-apiv1). |
| Other API routes | `webapp/app/api/**/route.ts` | Each route reads the session and checks the rule in its row of [API routes](api-documentation.md#1-api-routes). |
| Database | RLS policies in `webapp/supabase/migrations/` | See the [Access matrix](api-documentation.md#4-access-matrix). The service role bypasses them, so the server checks the caller first. |

### Permissions by role

| Action | Not approved | Approved steward | Approved admin |
|---|---|---|---|
| Open the app | Status at `/sites`. The OAuth request form serves new OAuth applicants. | All pages that are not admin tools | All pages |
| Read sites, reports, photos, profiles and the form | No | Active sites and reports that are not archived | The same, plus deactivated sites and disabled reports when a page asks for them |
| Read hidden answers and hidden photos (US 1.0.3) | No | Only in their own reports | All |
| Submit a site inspection report | No | Yes, on an active site | Yes |
| Edit a report | No | Their own report, not archived | Any report that is not archived (the required-answer rule for admins changes in PR #355, in review) |
| Export a report as a PDF | No | One report that they submitted, with no hidden fields | All modes and options |
| Edit photo details (`PATCH /api/site-images`) | No | Photos of their own reports and their own homepage photos | All photos |
| Delete a photo, archive, restore or delete a report or a site | No | No | Yes |
| Add or edit sites, site links, the form, protected areas (KML import), boundary colours, priority scores | No | No (they can read the priority) | Yes |
| Assign a steward, manage user accounts and approvals, read the admin inbox | No | No | Yes |
| Export all files (US 3.0.3) | No | No | Yes |
| Edit own profile (`PATCH /api/profile`) | No (the middleware refuses the request) | Own profile only | Own profile only |
| Read, upload and draw GPX tracks (US 2.0.9) | No | Yes, when `role` is `steward` | Yes |
| Delete a GPX track | No | Their own tracks | All tracks |
| POC: read site assets and conditions, report a condition with a photo (US 8.0.6, 10.0.2) | No | Yes | Yes |
| POC: add organization sites, upload a boundary, add or edit assets, review conditions, make, assign, close, reopen and delete work orders, read volunteer hours (US 8.0.2, 8.0.3, 8.0.6, 10.0.1, 10.0.3 to 10.0.5, 11.0.4, 13.0.1) | No | No | Yes |
| POC: manage certification types, schedule a work party, approve or reject a certificate (US 9.0.4, 11.0.1, 9.0.7) | No | No | Yes, for an organization in `organization_admins` |
| POC: clock in and out, pick up an order, report it done, sign up for a work party role, upload a certificate (US 11.0.2, 11.0.3, 11.0.4, 9.0.6) | No | Yes | Yes |
| Read the members roster (`/v2/members`) | No | Yes | Yes |
| Manage people, membership, custom fields, terms records and the roster CSV (US 1.0.7) | No | No | Yes |
| Approve a waiting login from **People** (T01, PR #520) | No | No | Yes. Reject and role changes stay on **Accounts**. |
| Merge people, undo a merge, rename or remove an organization | No | No | Super-User only |
| Create or revoke an API token (US 6.0.2) | No | No | Yes (not with a token) |
| Reset a forgotten password (US 5.0.2) | Yes, with no session | Yes | Yes |

## Activity points and contribution metrics

US 1.0.5 uses the contributions that are on file when the profile owner opens the You tab.
See the [US 1.0.5 sequence diagram](software-design.md#us-105-earn-points-for-inspection-activity).
The client asked for simple gamification
that uses the data that already exists, and he asked to see how it flows, what a user sees and which
stats are shown ([Oct 2 meeting](<meetings/week5/2026_10_02 _meeting_Frank.txt>), lines 891 to 940).
The TA asked us to start from the behaviours that we want to reward, and suggested a bounty board
([TA lab notes](meetings/week5/Meeting_Notes.md)). The team showed a mockup on October 9
([Oct 9 meeting](meetings/week6/2026_10_09_meeting_frank.txt), lines 387 to 422), and the client said
the direction was right.

### Point rules

| Contribution | Points | What counts |
|---|---|---|
| Site inspection report | The site's current `sites_pa.sir_points` value. It defaults to 5 and can be 0. | The report is submitted, active and not archived. Its site must also be active and not archived. A submitted report can have no visible answers. |
| Direct photo upload | 2 per photo at every site. | The owner's upload row still exists in `homepage_image_uploads` and has an active, unarchived site. Photos attached to a report do not count separately. |

The server calculates the total and the latest five contributions from these records. It leaves
the legacy `people.activity_points` field unused. Existing contributions count if they meet the
same rules. A report archive, a report deactivation or a contribution delete removes the points
from the total. A report restore adds them back if the report and its site are eligible.
Archiving or deactivating a site keeps the linked records and removes their points while the
site is unavailable. Permanently deleting a site removes those links and points.
Edits to report answers or photo details keep the point value. A change to the site's report
point value applies to all its eligible reports. A database maintainer sets that value in SQL.
This release has no admin screen or API for `sir_points`. Award dates use Alberta local time.

### Contribution metrics

Each metric rewards one behaviour. All of them can be calculated from `form_responses`, `sites_pa`
and `people`, like the counts in [Inspection counts](#inspection-counts). None of them needs a new
table.

| Metric | Behaviour it rewards | How it is calculated | Who asked |
|---|---|---|---|
| Inspections submitted | Keep inspecting. | Count the active, unarchived `form_responses` of the person that still have a site. The profile already shows this as `inspectionCount`. | Client, Oct 2 |
| Different counties visited | Visit sites in more of Alberta. | Count the distinct `sites_pa.ab_county` of the sites in the reports of the person. | Client, Oct 2 |
| Site explorer | Be the first to report a site. | The person with the earliest active report of a site. | Oct 9 meeting |

These metrics describe the client mockup. The activity points section shows points and recent
awards.
