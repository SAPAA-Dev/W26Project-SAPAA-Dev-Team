# Person Management (US 1.0.7)

Status update, November 27, 2026: the implementation merged in [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) and was released with Sprint 4. The Sprint 5 follow-ups below are merged on `sprint-5` (checked at `8e245e2a`). Frank's retests remain open. Frank’s [PoC status report](https://docs.google.com/document/d/1pSwH9MB4FHdOq2eSD28KBl7QWJYYl91l5mbRQU6n74E/edit) describes further capabilities for review.

## Sprint 5 changes (November 27, 2026)

| Change | What the app does now | Source |
| --- | --- | --- |
| Approve logins in People (T01) | **Manage** > **People** shows **Logins waiting for approval** when a login waits. Each row has **Approve** and, when the login has a person, **Open person**. Approving a login does not approve a membership. To reject a request or change a role, use **Accounts**. | PR #520 |
| Possible duplicates follow the search (#500) | The **Possible duplicates** list keeps a pair when either person matches the People search. If no pair matches, the list says so. | PR #520 |
| Members edit their own first and last names (#501) | **You** > **Edit my details** saves the first and last name to the caller's own person. Other names stay with admins. | PR #520 |
| Verification email for admin-made logins (#502) | **Add person** on **Accounts** asks the email service to send a verification email. If the dispatch is refused, the admin sees that message apart from the account result. | PR #520 |
| Merge preview (#503) | The merge dialog lists the inspection number of each report that moves. Only a Super-User gets the preview. | PR #520 |
| Credited reports in Reports search (#504) | Name search and the Steward filter also find the reports credited to a person with no login. | PR #520 |
| Accounts link opens the person sheet (#528) | See [Edit another member's profile](#edit-another-members-profile-f010d-528). | PR #520 |
| Report owner picker (F014a) | **Change report owner** shows `Display Name · SAPAA-000123 · email` for each approved login, sorted by display name. | PR #537 |
| Member numbers on Accounts | Each login on **Accounts** shows its member number. | PR #539 |
| Terms status on You | After **Accept**, the membership card shows the accepted year and when the next Edmonton calendar year starts. | PR #543 |
| Manage inbox | The **Manage** page asks the server only for the waiting logins (`pendingOnly=1`), not the reports and sites. The **People** row shows "*N* logins waiting for approval". | Commit `39a1ccc4` (#640) |
| Closing a person sheet | When you close a person sheet that you opened from a link, the `person` value leaves the address, so a reload does not open the sheet again. | Commit `bcc952fa` (#642) |

![The People directory in production on November 25, 2026, with the search field, filters and the Possible duplicates list.](images/user-guide/screen-reference/manage-people.jpg)

![The Accounts page in production on November 25, 2026, with the email search and the People, Waiting, Approved, Rejected and Admins filters.](images/user-guide/screen-reference/manage-accounts.jpg)

The [screen reference](user-guide/screen-reference.md#manage-accounts-and-membership) has the other
person and membership screens: account editing, membership levels, custom fields, the members
roster and the annual terms. The admin steps are in the
[Admin guide](user-guide/admin.md#4-people-and-member-numbers). The member steps are in
[My details and the members roster](user-guide/my-details-and-members.md).

## Source review update (November 16, 2026)

Frank's folder and the supplied transcript are now recorded in the [source register](poc-source-register.md) and [requirements and app check](poc-client-requirements.md). The transcript has no confirmed meeting date. It supplements the dated November 9 answers below; it does not silently replace them.

| Topic | Current record and remaining work |
| --- | --- |
| One People screen | The transcript asks to move user approvals into People. PR #520 adds **Logins waiting for approval** to People. Manage still has separate **Accounts** and **People** links; rejection and roles stay on Accounts. Approving a membership is not approving a login. |
| Dashboard | People tiles now apply list filters. A tile without a supported filter is not a button. The transcript's request is present in code; client verification is still needed. |
| Legacy reports | Keep a Person with no login, typed-email and typed-name credit, the match count, confirmation, and History undo. A login is not required to credit old reports. The suggestion to remove all people and import them again was withdrawn. |
| Member number | Keep the permanent, automatically assigned number. Do not resequence records or reuse an old number for another person. Several logins can belong to one Person. |
| Membership model | Frank mentions January 1, $20 annual membership, and ten volunteer hours over the next year for in-kind membership. The launch year, the four-policy-group versus five-level wording, and the approval of an in-kind pledge need confirmation. No automatic time-to-membership conversion is specified. |
| Profile details | Nearest leap year is accepted as an approximate age indicator. The transcript calls the address optional, while the earlier Annex and current completeness check require street and city. This conflict remains open. |
| Annual terms | Frank asks for a member click each year. The app has that action and also admin Record terms actions. Confirm whether admin recording remains; do not treat a private note as a member's click. |
| Controls and CSV | The review accepts membership and custom-field controls, notes, history, bulk actions, and CSV export/import. Export is a starting point for mapping an import, not a full backup or automatic restoration of every exported field. |
| Profile review | The status report calls gamification under review and describes a full photo-upload log and a printable card. The current recent-points list is limited to five entries; the card has no dedicated print action. Confirm the required outputs. |

Person management is a core deliverable. The transcript treats work orders as optional PoC work and asks for reversible feature controls. The [gap list](poc-client-requirements.md#what-does-not-match-the-app) records the missing controls and other app differences. On November 16, the user deferred these gap items to **Sprint 5**. The related decisions remain open. These notes do not change the existing AT numbers or claim that open follow-ups are complete.

Historical status, November 8: **in review** on `feat/person-management`. The migrations
`webapp/supabase/migrations/20261108000000_person_identity.sql` and
`20261108000100_person_profile.sql` (Project 2b), `20261108000200_membership_admin.sql` (membership
administration) and `20261109000000_person_frank_answers.sql` (Frank's answers) are not applied in
any shared database yet. Story: [US 1.0.7](user-stories.md#us-107-keep-one-person-record-per-volunteer-story-points-8).
Owner: Saumya.

This page is the design that Frank asked for in the November 6, 2026 meeting. He asked for "the
data architecture principles" behind person management, not a quick fix, and for our
recommendation from the few ways this problem can be solved. His fault list entry F016 says:
create a "person" data structure, move account management to it, and make sure that it supports
features such as gamification. F010 (two Frank Potter records) and F014 (Frank's reports under
several emails) are the same problem.

The current user model is in [User Model](user-model.md). This page changes it.

**Update (November 8, 2026): Project 2b.** The charter requirements for person management are in
[F016 - Student Proj 2b](assets/F016%20-%20Student%20Proj%202b.pdf). They add person types, branching,
the Annex attributes, membership and a members roster to US 1.0.7. The migration
`webapp/supabase/migrations/20261108000100_person_profile.sql` adds them on top of the first
migration. The mapping is in [Project 2b requirements (F016)](#project-2b-requirements-f016).

**Update (November 9, 2026): Frank's answers.** Frank answered the open decisions. The answers and
what the app does now are in [Frank's answers](#franks-answers-november-9-2026). The migration
`webapp/supabase/migrations/20261109000000_person_frank_answers.sql` adds them. The acceptance tests
are AT36 to AT45 of US 1.0.7, labelled "(1.0.7 FA-1)" to "(1.0.7 FA-10)".

## Project 2b requirements (F016)

The Alberta Societies Act says that every member may inspect the list of members. Today SAPAA keeps
that list in a spreadsheet and in EmailOctopus. Project 2b moves it into the app. Site inspection
records last for decades, so a Person must not depend on an email that can change.

A **Person** (capital P) is one individual, one household (a family unit) or one registered
external organization.

### Requirements, design, screens and tests

The AT numbers are the acceptance tests of
[US 1.0.7](user-stories.md#us-107-keep-one-person-record-per-volunteer-story-points-8). Each test
name carries the label in the last column, for example "(1.0.7 F016a)".

| Req. | What the PDF asks | Design | Screen | AT | Test label |
|---|---|---|---|---|---|
| a. Person or organisation | A Person is an individual, a household or an organization. | `people.person_type`: `individual` (default), `household` or `organization`. | People page: type badge, type filter, New person form. Members roster: type on each card. | AT9 | F016a |
| b. Organizational changes | When a family branches (a child gets their own membership or submits their own report), that is a new Person. | `branch_person()` makes a new Person with `branched_from` set, and can move some logins to it. Logged as `branch` and can be undone. | Person sheet, **Branches** tab: **Branch a new Person**, with a login picker. | AT12 | F016b |
| c. Unique identifier | An immutable identifier, and a duplicate check when a new Person is made. | `people.member_no` (US 1.0.7, never changes). `checkNewPerson` lists people with the same name or a known email before **Create**. | People page: New person form shows **Possible matches** before Create. | AT1, AT10 | F016c |
| d. Person attributes | Every Annex attribute, with create, read, update and delete. | New columns on `people`, and the tables `person_emails`, `person_phones` and `person_terms_acceptances`. See [Annex fields](#annex-fields). | Person sheet: **Profile** and **Membership** tabs. **You**: membership card and **Edit my details**. | AT13 to AT16, AT22 | F016d, F016-annex |
| e. Access controls | A vetted Person is granted access. | Approval and role stay on each login (`app_metadata`). The person sheet shows if any login is approved, and the SIR role comes from the logins: Member, Administrator, or Super-User (since November 9, see [Frank's answers](#franks-answers-november-9-2026)). No change to sign-in or approval. | Person sheet: **Logins & access** tab. | AT17 | F016e |
| f. Government and invited guests | Grant access to government officials and invited guests. They apply like a member. | Membership types `goa_staff` and `invited_guest`. They apply through the existing access request (US 5.0.5 to 5.0.7). That flow does not change. | Person sheet: **Membership** tab. | AT18 | F016f |
| g. Use of the Person field | Hang other data on the Person: inspections, memberships, roles, activity history. | Reports (through the logins and `person_report_credits`), steward sites, points, membership and terms acceptances all hang on `people.id`. | Person sheet: **Overview** tab shows them together. | AT19 | F016g |
| In scope | Make a Person for someone who will never sign in (moved, deceased), and give them their old records. | `create_person()` with no login. Old reports are given by typed Q11 email or typed Q12 steward name. A Person with no login gets a report credit (`person_report_credits`). | People page: **New person**. Person sheet: **Give reports by typed email** and **Give reports by typed name**. | AT11 | F016c |
| Societies Act | Members can inspect the list of members. | `member_roster()` returns active people with a membership type, only to approved callers. Since November 9 the emails and phones of every listed person are shown (before, only when the member shared them). Admins export the full roster as CSV. | **Members** page (`/v2/members`). People page: **Export roster CSV**. | AT20, AT21 | F016d |

Test files: `webapp/__tests__/db/person-profile.test.ts` (SQL functions),
`webapp/__tests__/lib/personProfileActions.test.ts` (server actions) and the UI tests in
`webapp/__tests__/app/v2/`. The rows are in the
[Traceability Matrix](traceability-matrix.md#1-people-management).

### In scope and out of scope

| In scope (Project 2b) | Out of scope |
|---|---|
| Person types, branching, a duplicate check on create. | Online payment of fees, donations or field trips. Membership expires is a date the admin types or renews. |
| Every Annex attribute, edited by an admin. The member edits their own contact details, emergency contact, biography and photo. | Memberships of other groups. |
| A Person with no login, for someone who moved or died, with their old reports. | Unusual cases, for example a family that sends two reports for the same site visit. |
| Membership type, membership expiry date or waived, and the yearly terms acceptance. | A full audit table for every attribute change. The identity log covers create, branch, merge, detach, report assignment and undo, and since November 9 every change of level or expiry and of Super-User. Other edits keep only `updated_at`. |
| A members roster for approved members and a CSV export for admins. | Sending email to members (EmailOctopus stays for now). Frank confirmed on November 9: no automated emails. |

### Annex fields

Every field of the PDF Annex. "Admin" means an approved admin on the People page. "Member" means
the person themselves, from any of their logins, on **You** > **Edit my details**.

| Annex field | Column or table | Who can edit | Where it shows |
|---|---|---|---|
| Preferred log in method | `people.preferred_login`: `google`, `microsoft` or `email`, or not set | Admin, member | Person sheet, Profile tab |
| Unique ID | `people.member_no`, for example `SAPAA-000123`. Made from the id. | Nobody. It never changes. | Everywhere the person shows: People page, You, members roster, CSV |
| Person type | `people.person_type` | Admin | People page badge, Overview tab, members roster, CSV |
| Membership type | `people.membership_type`: `paid_annual`, `in_kind_annual`, `lifetime`, `invited_guest`, `goa_staff`, or none | Admin | Membership tab, membership card on You, members roster, CSV |
| Membership expires (was "Next pay") | `people.next_pay_due` (date) or `people.next_pay_waived`. The column names did not change. | Admin, any date (for example a board-approved pro bono extension). Every change is logged. | Membership tab and state chip (Current, Due soon, Overdue, Lapsed, Waived, Lifetime, Pending, No membership), membership card, CSV |
| Names | `people.display_name`, `first_name`, `last_name`, `other_names`, `nickname`, `pronouns` (each up to 100 characters) | Admin, member | Profile tab, You, members roster (display name and pronouns), CSV |
| Email addresses | `person_emails`: one or more, with a label and one primary | Admin, member | Profile tab, members roster (always, since November 9), CSV (primary) |
| Phone numbers | `person_phones`: one or more, kind `mobile`, `home`, `work` or `other`, one primary | Admin, member | Profile tab, members roster (always, since November 9), CSV (primary) |
| Address | `people.address_street`, `address_city`, `address_province`, `address_postal_code`, `address_country` | Admin, member | Profile tab, CSV. Not in the members roster (admin only, see [Frank's answers](#franks-answers-november-9-2026)). |
| Nearest leap year | `people.nearest_leap_year`: optional, a leap year from 1904 | Admin, member | Profile tab |
| Annual T/C | `person_terms_acceptances`: one row per person and year, with the date and who recorded it | Member accepts for themselves. Admin records an acceptance. | Membership tab (by year), banner on You, CSV (this year Y or N) |
| Biography | `people.biography`, up to 500 characters | Admin, member | Profile tab, You, members roster |
| Photo | `people.photo_path`, a file in the private `person-photos` bucket. JPEG, PNG or WebP, up to 5 MB. Shown with a short-lived signed URL. | Admin, member | Profile tab, membership card, members roster |
| SIR-SAPAA role | Derived: Super-User when `people.is_super_user` is set and a login is an approved admin; Administrator if any login is an approved admin; otherwise Member. Frank's "Uber-User" is the Super-User. | The admin role: an admin, on the Accounts page (each login). Super-User: a Super-User, on the person sheet. | Logins & access tab, Super-User badge on the People list |
| Emergency contact | `people.emergency_name`, `emergency_relationship`, `emergency_phone`, `emergency_notes`. Optional (Frank, November 9). | Admin, member | Profile tab. Never in the members roster or the CSV. |

Until November 9 the member also set `people.share_contact` ("Show my emails and phones to other
members"). Frank answered that the roster shows email and phone, so the switch is gone. The column
stays in the table (no data is dropped), but nothing reads it.

The PDF marks most fields as required. Existing people have none of these values, so every new
column can be empty, and the app shows "Not set". Frank answered that the required fields of his
Annex apply. A new Person still needs only a name, because old records are incomplete. The app shows
**Profile incomplete** instead, see [Frank's answers](#franks-answers-november-9-2026).


## Proposed plan

* **Built (US 1.0.7, first part).** A person record with a permanent member number, several logins
  for each person, and an admin People page to merge, undo, move a login to a new person, and give
  old reports by typed email. Every change is logged. The app only suggests duplicates.
* **Built (US 1.0.7, Project 2b).** Person types, **New person** with a duplicate check (also with
  no login, for someone who moved or died), **Branch a new Person**, every Annex attribute,
  membership and next pay, the yearly terms acceptance, reports given by typed steward name, the
  members roster and the roster CSV export. All are in review on `feat/person-management`.
* **Built (US 1.0.7, Frank's answers, November 9).** Merge with a choice for each differing
  detail, Super-Users, a hand-set membership expiry, calendar-year levels, Pending and
  **Approve membership**, an Other option on choice fields, a roster that always shows email and
  phone, **Profile incomplete**, groups hidden for 2026, and the import of Frank's mailing list. See
  [Frank's answers](#franks-answers-november-9-2026).
* **Still open:** see [Still open](#still-open).
* **Later:** certificates and points hang on the person (see
  [Limits and next steps](#limits-and-next-steps)).

### Frank's answers (November 9, 2026)

Frank answered the open decisions on November 9, 2026. The table gives his answer in our words and
what the app does now. The tests are labelled "(1.0.7 FA-1)" to "(1.0.7 FA-10)" (AT36 to AT45).

| Question | Frank's answer | What the app does now |
|---|---|---|
| When two people are merged, does the kept person's value win, or does the admin choose? | The admin picks each field. | The merge dialog compares the two records. For each group of details where both have a value and the values differ, it shows both values side by side. The kept person's value is picked by default. A detail that only one record has is always kept. The undo puts every replaced value back (FA-1). |
| Who may merge? May a member ask for a merge? | Only admins merge, and only the Super-Users among them. | Only a Super-User can merge two people and undo a merge. A member asks an admin. Detach, branch and give reports stay with every approved admin (FA-2). |
| Must a contact email be unique? | No. A family shares one email. An organization has one human for each email. | Not unique. The new-person check warns when an email is already used. |
| What is an "Uber-User"? | The Super-User. | `people.is_super_user`. A Super-User needs an approved admin login, otherwise the mark has no effect. Only a Super-User makes or removes another Super-User. While there is none, any approved admin can make the first one. The SIR role shows Member, Administrator or Super-User (FA-2). |
| One login per household, or one per family member? | Several logins for each household and organization. The person who set up the account is responsible for the terms. | Unchanged: a household or organization Person can have several logins. The terms are accepted once a year for the Person, from any of its logins. The app does not record which login accepted. |
| Who sets the membership expiry? | An admin, by hand when needed, for example time that the board approved pro bono. | **Membership expires** takes any date, or **Waived**, with an optional reason. Every change of level or expiry is written to the History. It cannot be undone from History; the admin sets the value again (FA-3). |
| When does a membership run? | The membership drive is in the fall, for January 1 to December 31. A payment after July 1 also covers the next calendar year. | Levels have a renewal mode: calendar year, every N months, or never. A calendar-year **Renew** moves an open membership (or one inside its grace days) to December 31 of the next year. A new or lapsed membership ends December 31 of this year, or of next year from July 1 (Edmonton time). The button says the date, for example "Renew to Dec 31, 2027" (FA-4). |
| Which levels, and what are their rules? | Paid annual and In-kind annual: 365 days, 30 days grace, approval including the terms. Lifetime: no renewal, approval including the terms. GoA and Guest: 365 days, 30 days grace, approval including the terms. | The five levels are set to Frank's table: calendar year with 30 days grace, or never for Lifetime, and all need approval. GoA staff and Invited guest keep their two codes and show under "GoA and Guest" in the level list. A person on a level that needs approval is **Pending** until an admin selects **Approve membership**. Approving needs this year's terms. A missing terms acceptance shows under **Profile incomplete**. People who had a level before the migration are counted as approved (FA-5). |
| Who may set the membership type? A treasurer role? | The treasurer gets an admin account. | No treasurer role. An admin gives the treasurer's login the admin role on the Accounts page. |
| Which custom fields? | Important to me, Volunteer interests and Certificates, each with an Other option. Members fill them in and admins can update them. Admins add fields without a developer. | The migration adds the three fields, visible to the person and admins and editable by the member, and **Area or organization** (admin only) for the mailing list. A choice field can allow Other: the answer is saved as "Other: text", 1 to 80 characters, one per field. Admins add and change fields in **Membership settings** (FA-6). |
| Are groups or committees needed? | Not for 2026. | Groups stay in the database and the server, but the screens hide them (`GROUPS_ENABLED = false` in `webapp/lib/membershipFeatures.ts`). Turning it on brings them back (FA-9). |
| What happens to a lapsed member? | Mark them as lapsed. They keep their access. | The state chip says **Lapsed**. Access stays on the login approval, so nothing is taken away. |
| Which roster fields do members see? | Name, member type, pronouns, bio, photo, email and phone. | The roster shows these for every member, with the member number, the person type and the roster custom fields. The **Show my emails and phones to other members** switch is gone (FA-7). |
| Who sees the address and the emergency contact? | Admins only. The Societies Act applies, and the list of members is excluded from privacy legislation. | Never in the roster. The address is in the admin roster CSV. The emergency contact is never exported. |
| Must a new Person have every field that the Annex marks as required? | The required fields are in his Annex: person type, membership level, expiry (or waived, or lifetime), first and last name (a household or organization: the display name), an email, the street address, and the terms for this year. | A new Person still needs only a name. The People list has a **Profile incomplete** chip and filter, the dashboard has a tile, the person sheet names what is missing, and the member's page says "Your profile is missing: ...". A member cannot clear a required detail that is set (FA-8). |
| Is the emergency contact required? | No. It is optional. | Optional for everyone. It is not in the Profile incomplete list. |
| Where are the current records? | A mailing-list spreadsheet with the columns LAST NAME, FIRST NAME, E-MAIL, AREA/ORG, a column for each year (for example 2025, 2026) and Comments. | **Import CSV** detects these columns. A year column sets that year's membership, AREA/ORG goes to Area or organization, and Comments becomes a private admin note. The preview shows the effect on each row (FA-10). See the [Admin guide](user-guide/admin.md#import-the-sapaa-mailing-list). |
| Should the app send membership emails? | No automated emails. | The app sends none. |

#### Still open

* **The address in the roster.** Does the Societies Act inspection need the address in the
  members roster? Frank asked for a call to talk about it. Until then the address is only in the
  admin CSV.

#### Note for Green (Accounts page)

Frank's Super-User decides who runs merges. Granting the admin role itself is still on the Accounts
page, which Green owns, and any approved admin can grant it there. Later, the Accounts page should
let only a Super-User grant or remove the admin role (the caller's person must have
`people.is_super_user`, as `actor_is_super_user()` checks in the database and `superUserAccess()`
checks in `webapp/lib/personServer.ts`). This change does not touch the Accounts page.

### Review fixes (November 10, 2026)

The review of [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443) (Abhinav,
and Aaron's findings F1 to F16) found these problems. They are fixed on the story branch. The
database part is in `webapp/supabase/migrations/20261110000000_person_review_fixes.sql`. The tests
are labelled "(1.0.7 R-...)", and the [Traceability Matrix](traceability-matrix.md) lists them under
the ATs they cover.

* **Private details (security, F1).** Before the fix, any approved user could read every
  person's address and emergency contact straight from the `people` table. Now a signed-in user
  can read only the public columns of `people`: `id`, `auth_user_id`, `display_name`, `skills`,
  `focus_areas`, `activity_points`, `created_at`, `updated_at`, `member_no` and `merged_into`. The
  address, emergency contact, biography, membership and the other private columns are read only by
  the server with the service role, after it checks the owner or an approved admin, or through
  `member_roster()`, which never returns the address or the emergency contact. The anonymous key
  reads nothing from `people`.
* **One transaction for each save (F4).** Saving a list of emails or phones replaces the list in
  one database call (`replace_person_contacts`). If it fails, the old list stays. A change of level,
  expiry or waiver and its History line are written together (`set_person_membership`), from the
  person sheet, Renew, bulk Set level and the import. Both functions are for the service role only.
* **A new membership needs a new approval (F7).** When an admin removes a person's membership and
  later gives them a level again, the approval is cleared, so the person is Pending again. A change
  from one level to another keeps the approval.
* **Active members (F10).** The tile, the filter and the dashboard count the same states: current,
  due soon, overdue, lifetime and waived. Pending, lapsed and no membership are not active. The
  filter is now "Active (current, due soon, overdue, lifetime or waived)".
* **Roster past 1,000 members (F11).** The server reads `member_roster()` in pages of 1,000, in a
  fixed order (name, then id), so no member is cut off.
* **Credited reports in every history page (F5).** `GET /api/v1/me/history` now includes the
  reports credited to the person, with the same sort and count as `GET /api/profile`. A person with
  credited reports and no login gets their reports, not an error or an empty list.
* **Points on the People sheet (F6).** The sheet shows the live US 1.0.5 total over all logins of
  the person, the same number the member sees on You.
* **Shared photos (F8).** Replacing or removing a photo keeps the stored file while another
  person, or a merge record that an undo needs, still uses it.
* **Import (F2, F9).** When a CSV row matches more than one person, for example one by email and
  another by name, the app picks no one. The admin chooses the person, and Import stays off until
  they do. An email that two rows share is a warning, not an error, so a family can be imported.
* **Bulk Set level (F3).** A blank expiry keeps each person's date.
* **History (F12).** When the actor's login has no person, History says "Someone without a person
  record". It never shows the login email.
* **Profile incomplete (F13).** Whether an expiry is needed follows the level's renewal rule. A
  Pending Lifetime member is not asked for an expiry.
* **Other answers (F14).** Choosing Other with no text is refused with "Type your Other answer, up
  to 80 characters." The saved answer stays.
* **Dates (F15).** An impossible date, for example 2026-13-01, is refused with "Give the expiry
  date as year-month-day." and nothing is written. Before the fix, the check threw an error.
* **Inactive levels (F16).** The server refuses to give an inactive level to a person who does not
  have it ("That level is inactive. Make it active first."). A person who already has it keeps it.
* **Renew, then Save.** After **Renew**, the Membership tab shows the new expiry and **Save
  membership** stays off, so the old date is never written back.
* **Edmonton dates.** "New this month", the year of Record terms, the year on You and the year
  columns of the import use the Edmonton date, like the server.
* **Tests.** AT19 has a failure case: when the person does not load, the sheet shows an error and
  no counts. AT18 is partial: the two membership types are tested, but the access-request half
  belongs to the access-request stories (US 5.0.5 to 5.0.7) and is not built here.

## Build or reuse

On November 8, 2026 Frank asked: "is there an open-source membership library we can just plug
in?" We checked on the same day. No package fits our stack and our data. The options are below.
Star counts and licences are from GitHub on November 8, 2026.

| Option | What it is | Stack | Licence | Fit for SIR-SAPAA | Cost |
|---|---|---|---|---|---|
| Wild Apricot | Hosted membership software. Frank's "gold standard". | Closed, hosted by the vendor. | Proprietary. | Poor. Members and logins live in another system, so a report, a site or a GPX track cannot point at a member. It needs a sync through its API. | From US$66 a month for 100 contacts. The price grows with the number of contacts. |
| CiviCRM | Open-source CRM for non-profits. Its CiviMember part has membership types, renewals and reminders. 796 stars, active. | PHP. MySQL or MariaDB only. Runs alone or inside WordPress, Drupal, Joomla or Backdrop. | AGPL-3.0. | Poor. It does not run on PostgreSQL, so it cannot share our Supabase database. We would run a second server and database and sync people both ways. | Free. We host and update a PHP server. |
| Twenty | Open-source CRM, like Salesforce, with custom objects. 60,000+ stars, active. | TypeScript (NestJS, React), PostgreSQL, Redis. | Mostly AGPL-3.0. Some files are under a commercial licence. The SDK is MIT. | Poor. A whole separate app with its own users and schema. No membership levels or renewals built in. | Free to self-host. We run its server and Redis. |
| Odoo Community, Members app | The membership module of the Odoo ERP. | Python, its own PostgreSQL database. | LGPL-3.0. The app is in Odoo 17 and 18. It is not in the 19.0 core repository. | Poor. It needs the whole Odoo server and its invoicing, and keeps its own people tables. | Free to self-host. We host Odoo. |
| Revel | Open-source events, ticketing and membership for clubs. 118 stars, active. | Python service with its own users. | MIT. | Poor. Events first, and a separate service. | Free to self-host. |
| A Supabase or Next.js membership package | GitHub search for "membership supabase" and "membership management nextjs". | | | None found. No maintained package keeps member records on Supabase. | |
| **Extend our Supabase model (chosen)** | The `people` tables of US 1.0.7 and the membership tables of this PR. | Next.js 16, Supabase PostgreSQL with row level security, Vercel. | Ours. | Best. The person id already reaches logins, reports, steward sites, GPX tracks, report credits and points. | No new hosting. Developer time only. |

**Recommendation: extend our Supabase model.** The hard part is not the membership form. It is
carrying one person id through the data that SIR-SAPAA already has: site inspection reports,
steward sites, GPX tracks, report credits and points. No package does that, because each package
keeps its own table of people. A plug-in would give us two tables of people and a sync that must
keep them equal. Levels, renewals, custom fields, groups and notes are a few tables each, and they
are in this PR. We use Wild Apricot as a list of features to check (see
[Compared with Wild Apricot](#compared-with-wild-apricot)), not as code.

**Licence note.** This is not legal advice. It is what the licences mean for us.

* **MIT.** We may copy, change and ship the code. We keep the copyright notice. Our own code stays
  ours.
* **LGPL-3.0 (Odoo).** Changes to the library itself must be shared. An app that only uses the
  library can stay closed.
* **GPL-3.0.** A program that includes GPL code and is given to others must be GPL as a whole.
  Running it on our own server is not "giving it to others".
* **AGPL-3.0 (CiviCRM, most of Twenty).** Like GPL, and also: people who use a changed
  version over the network must be offered its source code. SIR-SAPAA is a web app. If we copied
  AGPL code into it, SAPAA would have to publish the source of the whole app under the AGPL. Running
  an AGPL product unchanged as a separate service does not do this, but then SAPAA has two systems.
* **Wild Apricot.** We read only its public help pages, for features. We copy no code, screens,
  wording or branding.

## Compared with Wild Apricot

We read the public Wild Apricot help centre on November 8, 2026. Each row says what Wild Apricot
does, in our words, and what SIR-SAPAA has after this PR. "Built" means features 1 to 13 of the
membership administration work in this PR. Payments are next semester. Events and work parties
are other stories (US 11.0.1, US 11.0.2).

| Wild Apricot feature | SAPAA after this PR | Decision |
|---|---|---|
| **Membership levels.** The admin makes levels with a name, a description, a fee and a renewal period. A level can be public or admin-only. | Admin-defined levels (`membership_levels`): name, description, renewal months or never, grace days, approval, shown in the roster, colour, order, active. They replace the fixed five. A level in use cannot be deleted, only made inactive. | Built. Fees: Later, with payments. |
| **Renewal period.** On the anniversary of joining, on a fixed calendar date, or never (lifetime). | Each level has a renewal mode (since November 9): calendar year (ends December 31; from July 1 a new membership runs to the end of next year), every N months (**Renew** adds the months to the later of today and the current expiry), or never. | Built. |
| **Grace period and overdue action.** After the due date there is a grace period. Then the member is lapsed, suspended, archived or moved to another level, or nothing happens. | The state is computed: current, due soon, overdue (inside the level's grace days), lapsed (after them), waived, lifetime or none. | Built. Automatic suspend, archive or level change: Not planned. An admin decides. Access stays on the login approval. |
| **Member statuses.** Active, lapsed, pending (new, renewal or level change), suspended. A contact can be archived. | The states above, and since November 9 **Pending** for a new member on a level that needs approval. Login approval (pending or approved) stays on each login. A person who leaves has no level: they stay in the database and leave the roster. | Built. "Pending renewal" waits for invoices: Later, with payments. |
| **Approval of new members.** A level can need admin approval. The applicant is pending until then. | `requires_approval` on a level. The member is Pending until an admin selects **Approve membership**, which needs this year's terms (November 9). Every new login already needs admin approval (US 5.0.5 to 5.0.7). | Built. A public application form with a fee: Later, with payments. |
| **Bundles.** One coordinator pays for a family or a company. All share one renewal date. The admin can limit the size. | Person types `household` and `organization`. One household Person can have several logins. **Branch a new Person** splits a child out. Groups of kind `household`. | Built, in our own way: one Person for the household, not a coordinator and members. A size limit: Not planned. |
| **Custom fields.** The admin adds fields, makes them required, admin-only, editable or view-only by the member, and visible or not to others. | `person_field_definitions`: 10 field types, options, an Other option for choice fields (November 9), required, visibility (admin, member or roster), member editable, person types it applies to, order, archive. | Built. |
| **Member privacy.** Each member chooses to show their profile in the directory or not, and which fields others see. | Since November 9 the roster always shows emails and phones, as Frank asked; the member's sharing switch is gone. The admin sets each custom field's visibility. Only approved members see the roster. | Hiding a name or contact details from the roster: Not planned, because the Societies Act lets members inspect the list. |
| **Member directory.** A web page that lists members, with search, limited by level, group or saved search. It can be public or for members only. | **Members** page (`/v2/members`): approved members only, levels with "shown in roster", level colour, groups, roster fields, group filter chips. | Built. A public directory: Not planned (privacy). |
| **Member groups.** Committees and interests. The admin adds members, by hand or by import, or members pick their own. Groups limit pages, events and emails. | `person_groups`: kind, a role such as Chair, date joined, visible to members or not. Bulk add and remove. Shown on the person sheet, the membership card and the roster. | Built, but hidden in the screens for 2026 (Frank, November 9). Members picking their own groups: Later. Limiting pages or events by group: Later (events are US 11.0.1 and 11.0.2). |
| **Members summary.** A table of counts by level and status. A click on a number opens that list. | Dashboard on the People page: counts by level and state, new this month and year, renewals due in 30 days, lapsed, no terms this year, no login, group sizes. Each tile filters the list. | Built. |
| **Saved searches.** Search with several criteria, save it by name, and share it with other admins. | **Saved views** on the People page: a name and the filters, kept in the admin's browser. | Built. Shared with other admins: Later (needs a table). |
| **Bulk actions.** Email, export or archive the people in a search. Bulk changes go through a spreadsheet import. | **Select** mode: set level, renew, add to or remove from a group, record terms, export selected. Each row is checked, and the failures are listed. | Built. Bulk email: Not planned (EmailOctopus stays). |
| **Import.** XLS, XLSX, CSV or XML up to 50 MB. Rows match by email or user id. Columns are mapped. An import cannot be undone. | **Import CSV**: column mapping with auto-detect, preview with errors and possible duplicates, create, skip or update for each row. Up to 2,000 rows and 2 MB. Each new person's log says "Imported from" the file. | Built. Undo of a whole import: Later. |
| **Export.** All or filtered records to XLS, CSV or XML, with membership and custom fields. | CSV of all or selected people, with custom fields and groups. Safe to open in Excel. | Built. |
| **Membership emails.** Up to five reminders before the due date, grace reminders, overdue notices, and emails on application and activation, each per level. | The "due soon" state and the dashboard list of renewals due in the next 30 days. The app sends no email. | Not planned. Frank answered on November 9: no automated emails. |
| **Member self-service.** The member edits their profile, renews, pays and changes level. | The member edits their details and the member-editable custom fields, sees level, colour and the expiry date on the card, and accepts the yearly terms. | Built. Renew, pay or change level online: Later, with payments. |
| **Terms and consent.** A consent checkbox on forms, linked to a policy page. | Yearly terms acceptance for each person, with the date and who recorded it. Bulk **Record terms**. Dashboard count. | Built. |
| **Admin notes** on a contact. | **Notes** tab: add, edit, delete, pin. Pinned notes come first. Admin only. | Built. |
| **Merge contacts.** One record is kept. A merge cannot be undone. | Merge with undo, detach a login, branch a Person. Every step is logged (US 1.0.7). A merge also moves custom field values, groups and notes. Since November 9 a Super-User picks each differing detail. | Built. |
| **Change history.** The help centre shows no history of field changes. Users ask for it in the forum. | The identity log covers create, branch, merge, detach, report assignment and undo, and since November 9 membership and Super-User changes. Custom field values keep who changed them last. | Later: a full audit table (out of scope in Project 2b). |
| **Delete a contact.** Permanent, with its invoices and registrations. | Nothing is deleted. A merged person stays, with a pointer to the kept person. | Not planned. |
| **Fees, invoices and online payments**, including automatic renewal payments. | None. Membership expires is a date the admin types or renews. | Later (payments, next semester). |
| **Events and registration.** | Not in the person module. | Other stories (US 11.0.1, US 11.0.2). |

SIR-SAPAA also does what Wild Apricot does not: wherever the app shows a login (who uploaded a GPX
track, who reported a site condition), it shows the person's name and member number (feature 13).

### Sources

* [Member and contact statuses](https://gethelp.wildapricot.com/en/articles/137-member-and-contact-statuses)
* [Renewal settings](https://gethelp.wildapricot.com/en/articles/2859-renewal-settings)
* [Overdue settings](https://gethelp.wildapricot.com/en/articles/2860-overdue-settings)
* [New applications](https://gethelp.wildapricot.com/en/articles/2861-new-applications)
* [Membership emails](https://gethelp.wildapricot.com/en/articles/2865-membership-emails)
* [Bundle membership levels](https://gethelp.wildapricot.com/en/articles/2867-bundle-membership-levels)
* [Membership level settings (list of articles)](https://gethelp.wildapricot.com/en/categories/311-membership-level-settings)
* [Database field settings](https://gethelp.wildapricot.com/en/articles/1731-database-field-settings)
* [Consent fields](https://gethelp.wildapricot.com/en/articles/1981-consent-fields)
* [Member privacy, global settings](https://gethelp.wildapricot.com/en/articles/2002-member-privacy-global-settings)
* [Privacy tab](https://gethelp.wildapricot.com/en/articles/147-privacy-tab)
* [Member directory gadget](https://gethelp.wildapricot.com/en/articles/390-member-directory-gadget)
* [Member groups](https://gethelp.wildapricot.com/en/articles/166-member-groups)
* [Members summary and list](https://gethelp.wildapricot.com/en/articles/124-members-summary-and-list)
* [Advanced member search](https://gethelp.wildapricot.com/en/articles/156-advanced-member-search)
* [Bulk changes through importing](https://gethelp.wildapricot.com/en/articles/509-bulk-changes-through-importing)
* [Exporting members and contacts](https://gethelp.wildapricot.com/en/articles/152-exporting-members-and-contacts)
* [Contact details tab](https://gethelp.wildapricot.com/en/articles/142-contact-details-tab)
* [Archiving and deleting contacts](https://gethelp.wildapricot.com/en/articles/151-archiving-and-deleting-contacts)
* [Wild Apricot forum: log of changes](https://forums.wildapricot.com/forums/308932-wishlist/suggestions/8826160-log-of-changes-who-deleted-a-contact-registrati)
* [Wild Apricot pricing](https://www.wildapricot.com/pricing)
* [CiviCRM installation requirements](https://docs.civicrm.org/installation/en/latest/requirements/)
* [CiviCRM on GitHub](https://github.com/civicrm/civicrm-core)
* [Twenty on GitHub](https://github.com/twentyhq/twenty) and its
  [licence](https://github.com/twentyhq/twenty/blob/main/LICENSE)
* [Odoo on GitHub](https://github.com/odoo/odoo) (Members app in `addons/membership`, branches
  17.0 and 18.0)
* [Revel on GitHub](https://github.com/letsrevel/revel-backend)
* [GNU AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

## Why

| Problem | Example | Cause |
|---|---|---|
| One person has several accounts. | Frank used about five different emails, and his reports are split across them. Some reports were made as "president", some as a contributor. | Each email is a separate account, and each account has its own profile. |
| Two people can have the same name. | Chris Lammer and his father, also Chris Lammer, must stay two people. | A name is not unique, so it cannot be the key. |
| A person changes email. | "Hubert" had a Shaw account. He left Shaw and now uses only Gmail. He is still the same Hubert. | When the email is the key, a new email makes a new person. |
| Old reports have no account. | Legacy reports carry only the email or name that the steward typed in the form (question Q11). | The report has `user_id` null, so it belongs to nobody in the app. |
| There are two Frank Potter records. | F010: an admin cannot reach both records from the app, and cannot join them. | There is no merge tool. |

Frank's rule: "email is an attribute of a person, not an identifier." A person needs one
identifier that does not change when the email changes.

Frank also said what is coming. In a later version, certificates (first aid, chainsaw, criminal
record check) will be attached to a person for occupational health and safety. "If that person gets
injured I need that data to be solid." So the identity must be stable, and every change to it must
leave evidence.

## Principles

1. **One person, one record.** Each human is one row in `people`. The row has a permanent member
   number, for example `SAPAA-000123`. The number is made from the row id, so it never changes and
   is never reused.
2. **Email is an attribute of a login.** A login is one sign-in account (one email) in
   `auth.users`. A person can have several logins.
3. **A login belongs to exactly one person.** The table `person_logins` has the login id as its
   primary key, so the database cannot link one login to two people.
4. **Nothing is deleted.** A merged person stays in `people`, with `merged_into` pointing at the
   person it was merged into. Old links to it can still be followed.
5. **The app never merges on its own.** It only lists possible duplicates. An admin decides.
6. **Every identity change is logged and can be undone.** Each merge, detach and report assignment
   writes one row to `person_identity_log` with who, when, why and exactly what moved. An undo
   uses that row to move the same rows back.
7. **Ownership stays on logins.** Reports, GPX tracks, photos and time entries keep their login id.
   They follow the person through `person_logins`, so a merge moves no report.
8. **Approval and role stay on each login.** They are in `app_metadata` of each login, as before.
   A merge does not change who is approved or who is an admin.

## The four options considered

Frank said that there are "probably only four different ways" to solve this. These are the four
that we compared. The notes on other products come from our research on November 7, 2026.

| Option | How it works | Who does this | For | Against |
|---|---|---|---|---|
| A. Email is the key | One person for each email. A merge keeps one record and archives the other. | Wild Apricot. It merges by archiving the losing record and moves its events, payments and invoices. A merge cannot be undone. | Simple. No new table. | Frank said that email is not an identifier. A new email makes a new person. A merge cannot be undone and leaves no split. |
| B. Profile keyed by the login | One profile for each login, keyed by the login id. | The Supabase default (a `profiles` table keyed by the auth user id, with `on delete cascade`). This is what SAPAA had: one `people` row for each login. | Simple. One query from login to profile. | Two logins cannot share one person. Deleting a login deletes the person and their history. |
| **C. Person record with linked logins** | A person has its own id. Logins link to it. | CiviCRM. A contact (its id is the identity, with an optional unique external id) is separate from website logins (a table links each login to one contact). It has duplicate rules with a human review and "not a duplicate" exceptions. Merges cannot be undone, but they are logged. Salesforce also keeps the losing record with a pointer to the master record. | Email can change. One person can have many logins. Merges, splits and undo are possible, because the log records exactly what moved. Certificates and points can hang on the person. | One more table. Code that went from login to profile must go through `person_logins`. |
| D. Verified identity documents | A person proves who they are with an ID document. | Some volunteer systems. | Strong proof. | Frank rejected it. Volunteers will not send a driver's licence, and it needs privacy work. |

**Chosen: C.** It is the only option that meets all of Frank's needs: one identifier that does not
depend on email, several emails for one person, two people with the same name kept apart, and
"branching and merging" of people. None of the products above can truly split a person. We can,
because the log stores exactly which logins moved.

Better Impact, a volunteer management product, models certificates as qualifications with an
expiry date and admin approval. We plan to do the same on top of this model (see
[Limits and next steps](#limits-and-next-steps)).

## The model

```mermaid
erDiagram
    people ||--o{ person_logins : "has"
    auth_users ||--|| person_logins : "is linked by"
    people |o--o{ people : "merged_into"
    people ||--o{ person_identity_log : "is changed by"
    auth_users ||--o{ form_responses : "owns"
    people ||--o{ site_stewards : "is steward of"
    people ||--o| socials : "has contact details"
    people |o--o{ people : "branched_from"
    people ||--o{ person_emails : "has"
    people ||--o{ person_phones : "has"
    people ||--o{ person_terms_acceptances : "accepts terms"
    people ||--o{ person_report_credits : "is credited"
    form_responses ||--o| person_report_credits : "is credited to"

    people {
        bigint id PK
        text member_no UK
        text person_type
        text first_name
        text last_name
        text other_names
        text nickname
        text pronouns
        text preferred_login
        text address_street
        text address_city
        text address_province
        text address_postal_code
        text address_country
        int nearest_leap_year
        text biography
        text photo_path
        text emergency_name
        text emergency_relationship
        text emergency_phone
        text emergency_notes
        text membership_type
        date next_pay_due
        boolean next_pay_waived
        boolean share_contact
        boolean is_super_user
        timestamptz membership_approved_at
        uuid membership_approved_by
        bigint branched_from FK
        bigint merged_into FK
    }
    person_emails {
        bigint id PK
        bigint person_id FK
        text email
        text label
        boolean is_primary
    }
    person_phones {
        bigint id PK
        bigint person_id FK
        text number
        text kind
        boolean is_primary
    }
    person_terms_acceptances {
        bigint id PK
        bigint person_id FK
        int year
        timestamptz accepted_at
        uuid recorded_by
    }
    person_report_credits {
        bigint person_id FK
        bigint response_id UK
        bigint log_id FK
        timestamptz created_at
    }
```

`auth_users` is `auth.users` in Supabase. Reports (`form_responses`), GPX tracks, photos and time
entries reference the login, not the person. A Person with no login cannot own a report by
`user_id`, so a report given to that Person gets a row in `person_report_credits` instead. Every
report count of a person adds its credited reports.

### `people` (changed)

| Column | Type | Rule |
|---|---|---|
| `id` | bigint | The identity. Never changes. |
| `member_no` | text | New. Generated from the id: `'SAPAA-' || lpad(id, 6, '0')`. Unique. Cannot be written. |
| `auth_user_id` | uuid, nullable, unique | Was the only login. It is now the **main login** of the person. It is still used where one login is needed, for example when old reports are given to the person. |
| `merged_into` | bigint, nullable | New. The person that this person was merged into. Cannot point at itself. |
| `merged_at` | timestamptz, nullable | New. Set together with `merged_into`, or both are null. |
| `display_name`, `skills`, `focus_areas`, `activity_points`, `created_at`, `updated_at` | | Not changed. |
| `person_type` | text | Project 2b. `individual` (default), `household` or `organization`. |
| `first_name`, `last_name`, `other_names`, `nickname`, `pronouns` | text, nullable | Project 2b. Up to 100 characters each. The backfill splits `display_name` into first and last name only when it is exactly two words. |
| `preferred_login` | text, nullable | Project 2b. `google`, `microsoft` or `email`. |
| `address_street`, `address_city`, `address_province`, `address_postal_code`, `address_country` | text, nullable | Project 2b. |
| `nearest_leap_year` | int, nullable | Project 2b. Divisible by 4, from 1904 to 2100. |
| `biography` | text, nullable | Project 2b. Up to 500 characters. |
| `photo_path` | text, nullable | Project 2b. Path in the private `person-photos` bucket. |
| `emergency_name`, `emergency_relationship`, `emergency_phone`, `emergency_notes` | text, nullable | Project 2b. |
| `membership_type` | text, nullable | Project 2b. `paid_annual`, `in_kind_annual`, `lifetime`, `invited_guest` or `goa_staff`. |
| `next_pay_due`, `next_pay_waived` | date nullable, boolean (default false) | Project 2b. The screens call the date **Membership expires** (November 9). An admin can set any date. The membership state is computed in Edmonton time, in this order: Pending (the level needs approval and `membership_approved_at` is empty), Lifetime (the level never expires), Waived, None (no type), Lapsed (expired more than the level's grace days ago), Overdue (expired, inside the grace days), Due soon (within 30 days), otherwise Current. |
| `share_contact` | boolean, default false | Project 2b. Not read since November 9: the roster always shows emails and phones. The column is kept so that no data is dropped. |
| `is_super_user` | boolean, default false | November 9. The Super-User mark. It has an effect only while the person is not merged and one of its logins is an approved admin. Set only by `set_super_user()`. |
| `membership_approved_at`, `membership_approved_by` | timestamptz nullable, uuid nullable | November 9. When and by which admin login the membership was approved. People who had a level when the migration first ran are approved with `approved_by` empty. |
| `branched_from` | bigint, nullable | Project 2b. The household or organization that this Person branched from. |

### `person_emails`, `person_phones` (new, Project 2b)

| Table | Columns | Rule |
|---|---|---|
| `person_emails` | `id`, `person_id`, `email`, `label`, `is_primary`, `created_at` | One or more contact emails. The same email is not stored twice on one person (case is ignored). At most one primary. These are contact emails; the sign-in emails stay on the logins. The backfill copies each login email and `socials.email`, with the main login's email as primary. |
| `person_phones` | `id`, `person_id`, `number`, `kind` (`mobile`, `home`, `work`, `other`), `is_primary`, `created_at` | One or more phones. At most one primary. The backfill copies `socials.phone` as kind `other`, primary. |

A person cannot be deleted while it has emails or phones (`on delete restrict`). A save replaces the
whole list, and a list that is not empty must have exactly one primary.

### `person_terms_acceptances` (new, Project 2b)

One row for each person and year (`unique (person_id, year)`), with `accepted_at` and
`recorded_by`. `recorded_by` is empty when the member accepted themselves, and is the admin's login
when an admin recorded a paper or email acceptance. A second acceptance for the same year changes
nothing.

### `person_report_credits` (new, Project 2b)

| Column | Meaning |
|---|---|
| `person_id` | The Person given the report. |
| `response_id` | The report. Unique, so a report is credited to at most one Person. |
| `log_id` | The `person_identity_log` row of the assignment, so undo removes exactly these rows. |
| `created_at` | When. |

### Membership administration tables (new)

Migration `20261108000200_membership_admin.sql`. Every write goes through the server actions in
`webapp/utils/membership-actions.ts` (service role); a member has read access only, as below.

| Table or column | Columns | Rule |
|---|---|---|
| `membership_levels` | `code` (key), `name`, `description`, `renewal_mode` (November 9: `calendar_year` (default), `months` or `never`), `renewal_months` (used by `months`), `grace_days`, `requires_approval`, `active`, `shown_in_roster`, `colour`, `sort_order` | Admin-defined levels. The five fixed membership types are seeded as levels, and `people.membership_type` now references `code` (`on update cascade`, `on delete restrict`), so a level in use cannot be deleted. A member reads the active levels. |
| `people.member_since`, `people.level_changed_at` | date, timestamptz | The first level a person gets sets `member_since` (Edmonton date). Every change of level sets `level_changed_at`. |
| `person_field_definitions` | `key`, `label`, `help_text`, `field_type` (10 types), `options`, `allow_other` (November 9), `required`, `visibility` (`admin`, `member`, `roster`), `member_editable`, `applies_to`, `sort_order`, `archived` | Custom fields. A select field has 1 to 50 options. `allow_other` is only for `select` and `multi_select`: the value may then hold one "Other: text" (1 to 80 characters). An archived field keeps its values. The migration of November 9 adds `important`, `volunteer_interests`, `certificates` and `area_org`. |
| `person_field_values` | `person_id`, `field_id`, `value` (jsonb), `updated_by` | One value per person and field. A member reads only their own values of `member` and `roster` fields. |
| `person_groups` | `name`, `description`, `kind` (`committee`, `team`, `interest`, `household`, `other`), `visible_to_members`, `archived` | Groups and committees. |
| `person_group_members` | `group_id`, `person_id`, `role` (at most 60 characters), `joined_at`, `added_by` | A person is in a group once. A member reads their own rows in groups visible to members. |
| `person_notes` | `person_id`, `body` (1 to 2000 characters), `pinned`, `created_by` | Admin notes. No member can read them, not even the person. |

`merge_people` also moves the field values, group memberships and notes of the person merged
away; where both people have a value or a group, the kept person's value or role stays. It fills a
blank `member_since`. `moved` records the field ids, group ids and note ids, and the undo moves
exactly those back. `member_roster()` adds the level, the groups visible to members and the
`roster` fields, and lists only levels with `shown_in_roster`. `membership_dashboard()` (admin,
through the server) counts people by level and state, lists who is due in the next 30 days or
lapsed (past due by more than the level's grace days), and counts groups.

**Frank's answers (migration `20261109000000_person_frank_answers.sql`).**

* `merge_people(p_survivor, p_loser, p_reason, p_actor, p_choices jsonb default '{}')`. `p_choices`
  maps a group of details to `survivor` (the default) or `loser`. The groups are `name`,
  `pronouns`, `preferred_login`, `contact_email`, `address`, `biography`, `photo`, `emergency`,
  `membership`, `leap_year` and `person_type`. A `loser` choice copies every column of that group,
  so an address stays one address. `moved.replaced` records each column that a choice changed, with
  its value before and after, and `moved.contact_email` the contact email that was replaced. The
  undo puts these back when the kept person still has the value that the merge gave it. The old
  four-argument `merge_people` is dropped, so PostgREST sees one function.
* `merge_people` and the undo of a merge refuse an actor who is not a Super-User: "Only a Super-User
  can merge people." `actor_is_super_user(p_actor)` decides it.
* `set_super_user(p_person, p_on, p_reason, p_actor)` makes a person a Super-User or removes it. The
  actor must be a Super-User. While no Super-User exists, an approved admin may make the first one.
  It is logged as `super_user`.
* The server writes a `membership` log row for every change of level, expiry or waiver, and for an
  approval, with the old and new values in `moved` and the optional reason. A `membership` or
  `super_user` row cannot be undone, and does not block the undo of an older change.
* `member_roster()` returns the emails and phones of every listed person. It no longer reads
  `share_contact`.
* `membership_dashboard()` adds the state `pending` to `byState`, and a `pendingList` with the same
  shape as the due-soon list plus `approvedAt` and `termsAccepted`.

### `person_logins` (new)

| Column | Type | Rule |
|---|---|---|
| `auth_user_id` | uuid, primary key | A login. References `auth.users`. If the login is deleted, only this link is deleted. The person stays. |
| `person_id` | bigint | The person that the login belongs to. A person cannot be deleted while a login points at it. |
| `linked_at` | timestamptz | When the link was made or last moved. |
| `linked_by` | uuid, nullable | The admin who moved the link. Null for a sign-up or the first backfill. |

The sign-up trigger `create_person_for_new_user()` now makes a person and its first login link.

### `person_identity_log` (new)

| Column | Meaning |
|---|---|
| `action` | `merge`, `undo`, `detach_login`, `assign_reports`, since Project 2b `create` and `branch`, and since November 9 `membership` and `super_user`. |
| `person_id` | Merge: the person kept. Detach: the person the login left. Assign: the person given the reports. Undo: the same as the entry it reverses. |
| `other_person_id` | Merge: the person merged away. Detach and branch: the new person. |
| `undoes` | Undo: the log row that it reverses. |
| `moved` | JSON with exactly what moved: login ids, steward site ids, report ids, added skills and focus areas, points, and whether the main login and the contact details moved. A merge also records `choices` and `replaced`. A `membership` row records `old` and `new`. |
| `reason` | Required, except for a `membership` row, where it is optional. At most 500 characters. |
| `actor` | The admin login that did it. |
| `created_at` | When. |
| `undone_at`, `undone_by` | Set when the entry is undone. |

### `current_person_id()`

A SQL function that returns the person of the signed-in login. The row level security (RLS)
policies of `people`, `socials`, `person_logins`, `person_emails`, `person_phones` and
`person_terms_acceptances` use it, so every login of a person reads the same profile. A member
edits `people` and `socials` directly. The new Project 2b tables have no write policy: the member's
changes go through server actions that check the caller and use the service role.

## Operations

Only an approved admin can run these. Since November 9 a merge and the undo of a merge also need a
Super-User. Each one runs in one database transaction. If any step fails,
nothing changes. A refused request returns a message and changes nothing.

### Merge two people

A Super-User picks the person to keep and the person to merge into it, picks which value stays
for each detail that differs (November 9), and gives a reason.

| What | What happens |
|---|---|
| Logins | All logins of the merged person move to the kept person. |
| Main login | If the kept person has no main login, it gets the main login of the merged person. |
| Reports, GPX tracks, photos, time entries | Nothing moves. They belong to the logins, and the logins now belong to the kept person. |
| Steward sites | All sites of the merged person move to the kept person. |
| Contact details (`socials`) | Move only if the kept person has none. If both have them, the kept person's details stay, and the other details stay on the merged record. When the Super-User picks the other person's contact email, that email replaces the kept person's. |
| Skills and focus areas | The values that the kept person does not have are added. |
| Activity points | Added to the kept person. The merged person is set to 0. |
| Name | The kept person's name stays, unless the Super-User picks the other name. |
| Emails and phones (Project 2b) | Move to the kept person. An exact duplicate is dropped. The kept person's primary stays primary. |
| Terms acceptances (Project 2b) | Move. For a year that both people have, the kept person's row stays. |
| Report credits (Project 2b) | Move to the kept person. |
| Other attributes (Project 2b) | Each blank field of the kept person (names, pronouns, address, leap year, biography, photo, emergency contact, membership, preferred login) is filled from the merged person. The log records which fields were filled. Since November 9, where both have a value and the values differ, the Super-User's choice decides, and the log records what was replaced. |
| The merged person | Stays in `people` with `merged_into` and `merged_at` set. It cannot be edited. |

Refused when: the actor is not a Super-User, the two people are the same, one of them is not
found, one of them was already merged, a choice names an unknown group or a value other than
`survivor` or `loser`, or the reason is empty or longer than 500 characters. The two rows are locked in id order,
so two merges at the same time cannot block each other.

### Undo

The admin picks a log entry and gives a reason. Only rows that are still where the action put them
move back. A change made since then stays.

| Undo of | What happens |
|---|---|
| Merge | The moved logins go back. The main login goes back. `merged_into` is cleared. The merged person gets its points back, and the kept person loses them (never below 0). The moved steward sites go back if they are still on the kept person. The contact details go back if they moved. The added skills and focus areas are removed from the kept person, in their original order. |
| Detach | The login goes back to the person it came from. The new person is closed: it gets `merged_into` pointing at the original person, so its member number is never reused. |
| Assign reports | The reports go back to no account, if they still belong to that login. Report credits of that assignment are removed. |
| Merge, Project 2b parts | The moved emails, phones, terms acceptances and report credits go back. The fields that were filled are cleared again. The values that a choice replaced go back to the kept person's old value, unless they were changed since. Only a Super-User can undo a merge. |
| Branch | The moved logins go back to the original Person. The new Person is closed (`merged_into` points at the original Person). Refused if the new Person changed since, like a detach. |
| Create | Cannot be undone: "A new person cannot be undone. Merge it into the right person instead." |
| Membership, Super-User (November 9) | Cannot be undone. The admin makes the change again. |

Refused when: the entry does not exist, is itself an undo, or was already undone; a later change to
one of the same people is not undone yet ("A later change to these people must be undone first");
for a detach, the new person has changed since (another login, a steward site, contact details,
points, skills or focus areas).
In that last case the admin merges the two people instead. An undo cannot be undone. To do the
action again, the admin runs it again.

### Detach a login (split a person)

The admin picks one login of a person, a name for the new person, and a reason.

| What | What happens |
|---|---|
| New person | Made with its own new member number and the given name (1 to 29 characters). |
| The login | Moves to the new person and is its main login. |
| Reports, GPX tracks, photos, time entries of that login | Go with the login to the new person. |
| Main login of the old person | If the detached login was the main login, the oldest other login becomes the main login. |
| Steward sites, contact details, skills, points | Stay with the old person. |

Refused when the login is not found, or the person has only one login.

### Create a person (Project 2b)

The admin types a name, picks the type (individual, household or organization), can type an email,
and gives a reason. Before **Create**, the app lists likely duplicates: active people with the same
name (case and spaces ignored), or with that email on a login or in `person_emails`. The admin can
still create the person.

| What | What happens |
|---|---|
| New person | Made by `create_person()` with its own member number and no login. The email, if given, becomes the primary contact email. |
| Log | One `create` row. |

Use it for a volunteer who will never sign in, for example someone who moved away or died, so that
their old reports can be given to them. Refused when the name is empty or longer than 29
characters, the type is not known, the email has no `@`, or the reason is empty or longer than 500
characters.

### Branch a new Person (Project 2b)

A household or organization can split. For example, a child gets their own membership or starts to
send their own reports. The admin opens the household, picks a name and type for the new Person,
picks the logins that move (none is allowed), and gives a reason.

| What | What happens |
|---|---|
| New Person | Made by `branch_person()` with its own member number and `branched_from` set to the household. |
| Picked logins | Move to the new Person, with their reports. The first one becomes its main login. |
| Everything else | Stays with the household: steward sites, contact details, membership, points. |
| Log | One `branch` row with the moved logins. It can be undone. |

Refused when the household is not found or was merged, or a picked login is not on the household.
The household sheet lists its branches, and each branch shows "Branched from".

### Give old reports by typed email

Some old reports have no account (`user_id` is null), but the steward typed an email in question Q11.
The admin types that email, picks a person, and gives a reason. The app first shows how many reports
match (`count_reports_by_email`).

| What | What happens |
|---|---|
| Matching reports | Every report with no account whose Q11 answer equals the email (upper and lower case and spaces at the ends are ignored). |
| New owner | The main login of the person, or its oldest login if the main login was deleted. |

Refused when the email has no `@` or is longer than 320 characters, the person is not found or was
merged, or no report matches.

Since Project 2b, a person with no login can get reports too. The report keeps `user_id` null and
gets a row in `person_report_credits` for that person.

### Give old reports by typed steward name (Project 2b)

Some old reports have no account and no email, but the steward typed their name in question Q12.
This works like the email version: the admin types the name, the app shows the count
(`count_reports_by_name`), and `assign_reports_by_name` gives the reports. A name matches when it is
equal after case and extra spaces are ignored. The log row is `assign_reports` with `moved.by` set
to `name`, and it can be undone.

> **Caution:** Two people can have the same name. Check the count and the site list before you give
> reports by name. Undo it if it was wrong.

### Possible duplicates

The People page lists pairs of active people who may be the same human, with the reason, for
example "Same name" or "Same contact email". The app only suggests. Two people with the same name,
like Chris Lammer and his father, stay two people unless an admin merges them.

### Edit another member's profile (F010d, #528)

Frank asked on November 20 whether a Super-User can edit a profile that he opened from Accounts.
Yes. The rules are in the [Annex fields](#annex-fields) table: an approved admin edits every Annex
field of any Person. A Super-User is an approved admin with `people.is_super_user` set, so a
Super-User has the same edit rights. The Super-User mark adds only merge, undo of a merge, and
making or removing Super-Users. A member edits only their own details on **You** > **Edit my
details**. A member cannot edit another member's profile.

Until #528, **Open person profile** on the account sheet opened `/v2/me?person=[id]`. That page is
the steward profile that every member can see, and it is read-only for anyone but the owner. Now
the link opens `/v2/admin/people?person=[id]`. The People page opens the person sheet of that
Person, and the admin edits the Profile and Membership tabs there.

The supported workflow:

1. Sign in with an approved admin login (a Super-User is one).
2. Open **Manage** > **Accounts** and select the account.
3. In **Person profile**, select **Open person profile**. The person sheet opens on the People page.
4. Open the **Profile** tab, change the fields, and select **Save changes**.

You can also open **Manage** > **People** and select the person. The server checks the admin role
on every save (`updatePersonProfile`, `setPersonEmails`, `setPersonPhones` and the other actions
in `webapp/utils/person-actions.ts`). A steward who opens `/v2/admin/people?person=[id]` sees "Only
admins manage people", and the server refuses a save. #528 changed no server check.

## Frank's case: one person, many accounts

Frank used up to nine email addresses (placeholders here), for example `frank@work.example`, `frank.home@example.com`,
`frank.old@example.com` and `frank.phone@example.com`. In his words, it "depended which device I was
using". Sometimes he signed in as president (an admin login), sometimes as a contributor. There are
two "Frank Potter" person records (F010). He wants every report to go to Frank Potter "irrespective
of the email" (F014), with `frank.phone@example.com` as his main email, because it is on his phone.

An admin does this on the People page (**Manage** > **People**). The
steps for each tool are in the [Admin guide](user-guide/admin.md#4-people-and-member-numbers).

1. **Find every record.** Search for "Frank Potter", then for each of his emails. Write down every
   person record and every login that you find, with its member number.
2. **Pick the person to keep.** Keep the person whose login is `frank.phone@example.com`. Its member number
   becomes Frank's member number. Open that person.
3. **Merge each other Frank record into it.** A Super-User does this step. Select **Merge another
   person into this one**, find the other record, pick which details stay, give a reason (for example "Frank Potter's old email, confirmed by Frank on
   November 6"), and type MERGE. For each merge, the logins, steward sites and points move to the
   kept person. Reports move with their logins. The other record stays as a merged record that
   points at the kept person. Each merge is logged and can be undone.
4. **Give the old reports.** Some older reports have one of his emails typed in Q11 but no account.
   Use **Give reports by typed email** once for each address. Check the count before you confirm.
5. **Check the result.** There is one active Frank Potter, with one member number. It lists all
   his logins. The report count is the sum of the reports of all his logins and the given reports.
   The merged records show "Merged into" with his member number.
6. **What does not change.** Each login keeps its own approval and role. His president login stays
   an admin, and his contributor logins stay stewards. He can keep signing in from any device, with
   any of these emails, and he always lands on the same profile.

**The counter-cases from the same meeting:**

| Case | What the admin does | Result |
|---|---|---|
| Chris Lammer and his father, also Chris Lammer, both sign up. | Nothing. The People page lists them as a possible duplicate ("Same name"). The admin checks and leaves them. | Two people with two member numbers. The app never merges them on its own. |
| Hubert moved from Shaw to Gmail, and he can still sign in with the Shaw login. | Change the email of that login on the Accounts page. | Same login, same person, same member number. Nothing to merge. |
| Hubert lost the Shaw login and signed up again with Gmail. | Merge the new Gmail person into the old Shaw person, with a reason. | One Hubert with both logins and all his reports. The old Shaw login stays linked, so its reports still count. |

## What a user sees

* A user can sign in with any of their linked logins. Each login opens the same profile.
* The user's own profile (**You**) shows "SAPAA member number" with the number, for example
  `SAPAA-000123`. Admins see every member number on the People page.
* The profile shows the reports, steward sites and points of all the logins of the person.
* A user edits their own profile from any of their logins. They cannot edit a merged person.
* A user does not see the identity log.
* Project 2b: **You** shows a membership card with the member number, the type, the membership and
  its state. When this year's terms are not accepted, a banner asks the member to accept them.
  **Edit my details** edits pronouns, emails, phones, address, emergency contact, biography and
  photo. Since November 9 it has no sharing switch, and a required detail that is set cannot be
  cleared. When a required detail is missing, a banner says "Your profile is missing: ...". Only an
  admin changes the type and the membership.
  After a save, both **Edit my details** buttons stay disabled until the saved profile and custom
  fields finish loading. The page says **Loading saved details…**. A failed save keeps the editor
  open with its typed values and an error. A failed profile read has a retry control. If a
  profile read fails after a photo upload while the editor is open, the editor stays mounted.
  The error and retry control appear inside it. Retry only reads the profile and keeps the draft.
* Project 2b: an approved member opens **Members** (`/v2/members`) and sees the members roster. The
  member steps are in [My details and the members roster](user-guide/my-details-and-members.md).

## Security

| Part | Rule |
|---|---|
| `merge_people`, `detach_login`, `assign_reports_by_email`, `count_reports_by_email`, `undo_identity_action` | Execute is revoked from `public`, `anon` and `authenticated`. Only the service role can call them. The server action first checks that the caller is an approved admin, then calls the function with the service-role client and passes the admin's id as the actor. Since November 9 `merge_people` and the undo of a merge also check in the database that the actor is a Super-User. |
| `replace_person_contacts`, `set_person_membership` (November 10) | Service role only, after the server checks the caller. Each saves one change in one transaction. |
| `set_super_user`, `actor_is_super_user` (November 9) | Service role only, after the approved-admin check. `people.is_super_user` cannot be written from the browser. |
| `person_logins` | RLS on. A signed-in user reads only the logins of their own person. Only the service role writes. |
| `person_identity_log` | RLS on. No access for `anon` or `authenticated`. Only the service role reads or writes. |
| `people`, `socials` | The read and write policies use `current_person_id()`, so they apply to every login of the person. An update is refused on a merged person. The column grants of the user model stay: a user still cannot change `activity_points`, `member_no`, `auth_user_id` or `merged_into`. Since November 10 (`20261110000000`), a signed-in user can select only the public columns of `people`; the private columns are read by the service role or through `member_roster()`. |
| `create_person`, `branch_person`, `count_reports_by_name`, `assign_reports_by_name` (Project 2b) | Same as the functions above: service role only, after the approved-admin check. Errors use code `22023` with a message that the admin can read. |
| `member_roster()` (Project 2b) | Callable by `authenticated`. It returns rows only when the caller's login is approved (`app_metadata.authenticated`). Only active people with a membership type. Emails and phones of every listed person (since November 9). Never the address or the emergency contact. |
| `person_emails`, `person_phones`, `person_terms_acceptances` (Project 2b) | RLS on. A signed-in user reads only the rows of their own person. Only the service role writes, through server actions that check the caller first. |
| `person_report_credits` (Project 2b) | RLS on. Only the service role reads or writes. |
| `person-photos` bucket (Project 2b) | Private. No public read. The server makes a short-lived signed URL for each photo it shows. An upload must be JPEG, PNG or WebP and at most 5 MB. |
| Roster CSV export (Project 2b) | Admin only. A cell that starts with `=`, `+`, `-` or `@` gets a `'` in front, so a spreadsheet does not run it as a formula. |
| Functions | All use `security definer` and `set search_path = ''`. |

## Limits and next steps

* **A user cannot add a second login themselves yet.** Since Project 2b a member can add contact
  emails, but a contact email cannot sign in. To sign in with a new email, the user signs in with
  it, which makes a second person. Then they ask an admin, who merges the two people.
* **There is no "not the same person" mark.** A pair stays in the possible-duplicates list after an
  admin decides that they are two people. CiviCRM stores such exceptions. We can add a small table
  for them later.
* **Approval and role stay per login.** After a merge, one login of a person can be an approved
  admin while another login is a steward that waits for approval. The admin approves or changes
  each login on the Accounts page.
* **Deleting an account still removes what that login owns.** The person stays, but the login's
  GPX tracks and time entries are deleted, and its reports lose their owner (this is the rule from
  before this story). To retire an old email, merge it into the person and keep the login.
* **Certificates (US 9.0.x).** Certificates will reference `people.id`, not a login. Each one will
  have an issue date, an expiry date and the admin who verified it, and an append-only history.
  This gives the evidence chain that Frank needs for occupational health and safety. A merge will
  move certificates like it moves steward sites, and log them.
* **Gamification.** `activity_points` is on the person and moves with a merge. The calculated
  metrics of US 1.0.5 must count the reports of all logins of the person, through `person_logins`.
* **Legacy `luperson`.** It is still not linked. If backlog item 38 imports legacy people, each
  becomes a person (with `create_person`, no login), and their reports can be given to them by
  typed email or typed name.
* **Attribute history (Project 2b).** The PDF puts audit and history tables out of scope. Edits of
  names, contact details and membership keep only `updated_at`. Create, branch, merge, detach,
  report assignment and undo are logged as before.
* **Payments.** Membership expires is a date that an admin types or renews. The app does not take
  payments.
* **Admin role and Super-User.** Any approved admin can still give the admin role on the Accounts
  page. See the [Note for Green](#note-for-green-accounts-page).

## Where the person shows

Frank wants the person connected into everything in SIR-SAPAA. The rule is principle 7: a table keeps
the login id (`auth.users.id`) of whoever did something, and the screen shows the person of that
login. `lib/personLabels.ts` (server only) maps login ids to `{ personId, memberNo, displayName, label }`
through `person_logins` and `people`. A person that was merged into another one resolves to the one it
was merged into. The label is `Display Name · SAPAA-000123`. A login with no person, or a failed read,
gives no label, so a screen shows nothing instead of an email or an id.

This table lists every column in `webapp/supabase/migrations/` that stores a login id, and every screen
that shows who did something. "Yes" means the screen resolves to the person with the member number.
The "Change needed" column says what is done (1.0.7 MA-connect) or what the owner must do.

| Feature | Table/column | Shows the person? | Owner | Change needed |
|---|---|---|---|---|
| GPX tracks, site page list (US 2.0.9), v2 | `gpx_tracks.user_id` | Yes. It was not shown. The API `GET /api/v1/sites/{slug}/tracks` now returns `uploadedBy` and the GPX sheet shows it. | Saumya | Done. |
| GPX tracks, classic list `GpxTrackUpload.tsx` (US 2.0.9) | `gpx_tracks.user_id`, read by `getGpxTracksBySite` | No. The list shows the file name and the point count only. | Saumya | Not done. It needs `user_id` in the select of the shared `queries.ts`. Add it only if the classic page stays. |
| GPX tracks on the map (US 2.0.1, #206) | `gpx_tracks.user_id`, read by `getGpxTracksForMap` | No. The line shows only the file name. | Saumya | Not done. Optional, add the label to the line popup. Chris owns the tile source, so do not touch the tile code. |
| Report a site condition (US 10.0.2), site list | `site_conditions.reporter_user_id`, `reporter_name` | Yes. The list did not show who reported. It now shows "Reported by Display Name · SAPAA-000123" (`reportedBy`). The typed `reporter_name` stays, because it is what the reporter wrote. | Saumya | Done. |
| Review site conditions (US 10.0.3), admin list | `site_conditions.reporter_user_id`, `reviewed_by` | No. `toSiteCondition` has no `reportedBy`. `reviewed_by` is written and never shown. | Zanab | Report to Zanab: in `listConditions` and `reviewCondition`, call `getPersonLabels` for `reporter_user_id` and `reviewed_by`, and show them on `ConditionCard`. |
| Combine conditions into a work order (US 10.0.5) | `work_orders.created_by` | No. The `WorkOrder` type has no creator. | Saumya (10.0.5 writes it), Zanab (10.0.4 shows the order) | Report to Zanab: add `createdBy` to `WorkOrder` with `getPersonLabels([row.created_by])` when the work order screen shows who made the order. |
| Site priority scores (US 2.0.12, 2.0.13) | `sites_pa.priority_saved_by` | Yes. It was not shown. An admin now sees "Scored by Display Name · SAPAA-000123" (`savedBy`). A steward gets null. | Saumya | Done. |
| Add a site (US 8.0.2), site boundary upload (US 8.0.3) | None. `sites_pa`, `protected_areas` and the KML import bucket store no login. | Not applicable | Saumya | None. |
| Skill and focus area dropdowns (US 1.0.6) | `people.skills`, `people.focus_areas` | Yes. They are on the person. | Saumya | None. |
| API tokens and CLI (US 6.0.2, 6.0.3) | No token table in `webapp/supabase/migrations/`. The v1 API uses the session login (`Caller.userId`). | Yes for `GET /api/v1/me`: it returns the person and `memberNo`. | Saumya | None. |
| Person management, identity history (US 1.0.7) | `person_identity_log.actor`, `undone_by`, `person_logins.linked_by` | Yes for `actor`. History shows the label (1.0.7 MA-history); a login with no person shows "Someone without a person record", never the email (1.0.7 R-F12). `undone_by` and `linked_by` are not shown. | Saumya | Done for `actor`. |
| Person management, terms and stewards (US 1.0.7) | `person_terms_acceptances.recorded_by`, `site_stewards.assigned_by` | No. Not shown anywhere. | Saumya | None until a screen shows them. Then use `getPersonLabels`. |
| Inspection reports, site and report lists, v2 (US 1.0.1 and the SIR screens) | `form_responses.user_id` (`reports.ts`, `Reports.tsx`, `reports/[id]/page.tsx`) | Partly. It resolves to the person through `person_logins`, but `PersonRef` has the name only, with no member number. | SIR reports owners | Report to the SIR reports owners: add `memberNo` to `PersonRef` in `reports.ts` and show it. `getPersonLabels` does the same lookup and also follows merged people. |
| Report owner picker (F014a, #537) | `form_responses.user_id` (`AdminReportActions.tsx`, `getAllUsers`) | Yes. Each approved login shows `Display Name · SAPAA-000123 · email`, sorted by display name. A login with no person shows its email only. | Saumya | Done. |
| Inspection report, classic "Submitted by" (US 1.0.1 AT3) | `form_responses.user_id` (`SubmittedBy.tsx`, `getPersonByAuthUserId`) | Partly. Name only. | SIR reports owners | Report to the SIR reports owners: show the member number. |
| Report lists and admin archived reports, classic and v2 | `form_responses.user_id` (`submitterName` in `queries.ts`; `app/reports/page.tsx`, `admin/reports/archived/page.tsx`, `AdminArchivedReports.tsx`) | Partly. Name only. The archived page prints "Unknown steward" when there is no person. | SIR reports owners, Green (admin pages) | Report to them: show the member number. |
| New report form prefill | None stored. `new-report/page.tsx` and `Questions.tsx` fill name and email from the login (`user_metadata.full_name`, `email`). | No. The form uses the login name and email, not the person. | SIR reports owners | Report to them: prefill the name from the person, and keep the typed email. |
| Report photos and homepage photos | `homepage_image_uploads.user_id`, `attachments` (no login column) | No. The gallery shows the typed `photographer`. `user_id` is used only for edit rights. | SIR photos owners | Report to them: nothing is needed. If "uploaded by" is wanted, use `getPersonLabels`. |
| Fixed assets (US 8.0.6) | `site_assets.created_by` | No. Not shown. | Zanab | Report to Zanab: use `getPersonLabels` if the asset screen shows who added an asset. |
| Standing work orders (US 10.0.1) | `work_orders.created_by` for kind `standing` | No. Visits show the date only. | Abhinav | Report to Abhinav: show the creator with `getPersonLabels` if wanted. |
| Clock in and out (US 11.0.3) | `work_order_time_entries.user_id` | No. The clock shows only the caller's own open entry. | Abhinav | Report to Abhinav: when a screen lists entries by volunteer, group them by person, not by login. |
| Volunteer hours (US 13.0.1) | `work_order_time_entries.user_id` | Partly. Built in #440. `volunteerHours.ts` reads `display_name` from `people.auth_user_id`, so only the main login of a person gets a name. It shows no member number. The time of another login shows "Unknown volunteer", and the rows split by login. | Aaron | Report to Aaron: read the names through `person_logins` with `getPersonLabels`, and sum the hours by person. |
| Export of all files (US 3.0.3), PDF exports | `export_jobs.created_by`, `S26_pdf_jobs.created_by` | No. Used only for access checks and the storage path. | Chris | None. A job belongs to the login that started it, as principle 7 says. |
| Access requests | `access_requests.user_id`, `decided_by`, `access_terms.updated_by` | The account screens (US 5.0.7) show `decided_by` as the admin's login email, not `getPersonLabels`. Approval is per login (principle 8), and the decision is an audit of which login acted, so the email names that login exactly. A deleted login shows `A removed admin`. `access_terms.updated_by` is not shown. | Green | None. |
| Site page fields | `site_page_fields.updated_by` | No. Not shown. | Blue | None until a screen shows it. |
| Accounts page and settings | `auth.users.email` (`AccountsView.tsx`, `account-management/page.tsx`, `me/settings`) | Yes on the v2 Accounts page since #539: each login shows its email and "Member number: SAPAA-000123". The settings page shows the email, on purpose, because an account is a login. | Green | Done. |

**What other owners need to do.** Use `getPersonLabels` from `webapp/lib/personLabels.ts` in server
code. Pass the login ids that you already read, and show `label`. It makes one read of
`person_logins` for any number of ids, so call it once for a list. Do not store a person id in a
table that keeps a login id, and do not join `auth.users` for a name or an email.

## How to apply

1. Green reviews the migration in the PR.
2. A human runs `webapp/supabase/migrations/20261108000000_person_identity.sql` in the Supabase
   dashboard, after `20261106030000_bind_access_request_email.sql`.
3. The migration gives every existing person a login link from `people.auth_user_id`. Check that
   `select count(*) from public.people where auth_user_id is not null` equals
   `select count(*) from public.person_logins`.
4. Every step is safe to run twice.
5. Project 2b: after Green's review, a human runs
   `webapp/supabase/migrations/20261108000100_person_profile.sql` after
   `20261108000000_person_identity.sql`. It is safe to run twice. Check that every person with a
   login has at least one row in `person_emails`, and that no person has two primary emails or two
   primary phones.
6. Frank's answers: after Green's review, a human runs
   `webapp/supabase/migrations/20261109000000_person_frank_answers.sql` after
   `20261108000200_membership_admin.sql`. It is safe to run twice. Do not run `000200` again
   afterwards without running this file again. Then an approved admin opens a person with an
   approved admin login and selects **Make Super-User**, so that someone can merge.
7. Review fixes: after Green's review, a human runs
   `webapp/supabase/migrations/20261110000000_person_review_fixes.sql` after
   `20261109000000_person_frank_answers.sql`, before the review fix code is deployed. It is safe to
   run twice. If `000100`, `000200` or `20261109000000` is run again, run this file again after it.
   Then check that a signed-in steward gets a permission error for
   `select address_street from public.people`.
8. Approval in one transaction (review of #468): after Green's review, a human runs
   `webapp/supabase/migrations/20261111000000_approve_membership_atomically.sql` after
   `20261110000000_person_review_fixes.sql`, before this code is deployed. Without it every
   approval fails with the generic error. It is safe to run twice. It only adds the function
   `approve_person_membership`, so it can be applied before the deploy.

## US 9.0.1: Contact and emergency details

The owner can read their saved display name, contact emails, phone numbers, T-shirt size and
emergency contact on You (`/v2/me`). The profile uses `getMyProfile` for the person details and
`getMyFieldValues` for the size. Both server actions check the approved caller and resolve the
person from the caller's login. The emergency contact is not added to another member's profile
or to the roster.

The existing Edit profile form lets a member change the display name. No display name field
is added to Edit my details. T-shirt size is the only new form field. A member can edit their first and last
names (F010e, #501). Other names stay with admins, and `updateMyProfile` refuses that field on the server. It also keeps the
existing owner check and person-type restriction. Contact email changes use `setMyEmails`;
they do not change the sign-in email. Contact emails must have one `@`, no spaces and a domain
with a dot. Invalid emails mark the input and stop the form before any save action.

T-shirt size uses the existing custom field tables. No column or policy is added. The proposed
setup is in `webapp/supabase/migrations/20261114000000_add_tshirt_size_custom_field.sql`. A human
applies it in the Supabase dashboard. The file inserts one optional field:

| Setting | Value |
|---|---|
| Key | `tshirt_size` |
| Label | T-shirt size |
| Type | Single choice (`select`) |
| Choices | XS, S, M, L, XL, 2XL, 3XL |
| Visibility | Member and admins (`member`); not the roster |
| Members can edit | Yes |
| Other answer | No |

The insert leaves an existing field with the same key unchanged. Before the acceptance check,
an admin must inspect an existing field and confirm these settings. No production query or
write was run for this change.

Profile details and custom fields retain their separate save buttons. Use **Save changes** for
the contact and emergency details. Use **Save details** for T-shirt size under More details.
Each successful save refreshes the profile data. A failed save shows an error and keeps the
editor open. A contact-list failure can occur after other details have saved; the form states
which part failed. The tests do not claim a single transaction across both forms.

Human acceptance steps:

1. Apply or check the field setup. Sign in as an approved volunteer. Save a display name in
   **Edit profile**. In **Edit my details**, save email, phone and emergency contact with
   **Save changes**. Save a size with **Save details**.
   Check that You shows each value. Confirm that the volunteer can edit first and last names but
   cannot edit other names. Confirm that another member cannot see the emergency details.
2. Change the emergency phone. Save, leave You, then open You and Edit my details again.
   Check that the new number appears in both places.
3. Enter an email with no `@`. Select Save changes. Check that the sheet stays open, the email
   field is marked, and the saved profile stays unchanged. Correct the email and save again.
4. Check the size select and the email error with a keyboard and a screen reader. Check
   contrast and narrow-screen text wrapping. A human owns this check; Cypress was not run.
