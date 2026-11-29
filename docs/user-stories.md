# User Stories

**Client-source update, November 16, 2026:** Frank's full `0531` folder and supplied transcript are
recorded in the [source register](poc-source-register.md) and [requirements and app check](poc-client-requirements.md).
The new source decisions and app gaps are separate from the existing ATs. Conflicting membership,
address, terms, certificate, and feature-control details need confirmation before an AT changes.
The user deferred all ten recorded app-gap items to **Sprint 5** on November 16. Related decisions
remain open; the deferral does not mark any AT complete. See the [Sprint 5 tasks](project-management.md#sprint-5).

## Charter Projects

The client's project charters are on the SAPAA page [Student Opportunities – 2026 to 2027](https://sapaastewards.com/2026/06/03/student-opportunities-2026-to-2027/). The charter projects are:

- 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements
- 2 – SIR-SAPAA v2.0: 2a – Development Environment, 2b – Person Management, 2c – Map Management
- 3 – SAPAA and iNaturalist: 3a – iNaturalist Internal Improvements, 3b – iNaturalist for non-Naturalist

The line below each story title names the one charter project that is the best match for the story. If the line says "none (team request)", the story is not in a charter project.

## Story Status

The [current story map](project-management.md#current-story-map) and [story summaries](user-stories-summaries.md#sprint-4)
show Sprint 4 and Sprint 5 issue status and merged work as of November 17. Use the
[current matrix](traceability-matrix.md#sprint-4-and-sprint-5-acceptance-evidence) for test evidence.

On November 20, [#329](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/329#issuecomment-7044907112)
closed after [PR #466](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/466)
added sites without boundaries to the map list for US 2.0.1 AT1. The closure note calls for
reopening the issue if a browser check or Frank's retest fails.

On November 27, eleven of the 12 pointed Sprint 5 story issues are closed. The closures after
November 17 are US 9.0.4 ([#392](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/392)), US 11.0.4 ([#403](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/403)), US 11.0.2 ([#401](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/401)) and US 5.0.5
([#382](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/382)). US 5.0.8 ([#385](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/385)) is open.
The GPX request ([#334](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/334)) is closed. A closed issue does not record client acceptance.

### Earlier story status

Historical status on November 6, 2026. For the November 16 snapshot, see the [Sprint 4 story record](#sprint-4-story-record-november-16-2026) and [project management](project-management.md#sprint-status-update-november-16-2026). Sprint 4 is on `sprint-4`; US 10.0.1 is in review in [PR #428](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/428). The sprint plan is in [Project Management](project-management.md). The test of each acceptance test (AT) is in the [Traceability Matrix](traceability-matrix.md).

| Status | Stories |
|---|---|
| Done, Sprint 2 (release `sprint-2`) | US 1.0.1, 1.0.2, 2.0.2, 2.0.3, 2.0.4, 2.0.5, 2.0.6, 2.0.10, 3.0.2, 4.0.6, 5.0.4, 7.0.1, 7.0.5, 7.0.6, 7.0.7, 7.0.8 |
| Done, Sprint 3 (release `sprint-3`) | US 1.0.3, 1.0.4, 1.0.6, 2.0.8, 2.0.9, 2.0.12, 2.0.13, 2.0.14, 3.0.3, 4.0.2, 5.0.2, 6.0.1 |
| Done, Sprint 3, with an AT1 follow-up in Sprint 4 | US 2.0.1 (AT1 passes locally for sites with and without boundaries.) |
| Done, Sprint 3, with AT coverage added in Sprint 4 | US 4.0.4 (AT4: saved edits appear in report views, history, and exports, [#332](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/332)) |
| Sprint 4, implemented and tested, not merged (Saumya, added November 7) | US 6.0.2 ([#434](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/434)) and US 6.0.3 ([#435](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/435)): read-only API tokens and a command-line tool for two people outside the team who build visualizations |
| Sprint 4, merged; verification pending | US 1.0.7 (8 points), merged in [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443). The design is in [Person Management](person-management.md); client verification remains open. |
| Sprint 4, in progress | US 1.0.5, 5.0.5, 5.0.7, 5.0.8 ([#306](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/306)), 5.0.9, 7.0.3. US 1.0.5 shows activity points and recent contributions on the steward's own profile in `feat/inspection-activity-points`. US 5.0.6 supplies the shared access-request schema, OAuth form and callback gate. US 5.0.9 routes applicants to their saved status, adds a status check and restricts access to private review fields on `feat/access-request-status`. Approved users continue to the application. US 5.0.8 has an editor and OAuth terms integration, but the email request flow is not connected. US 5.0.7 adds the review screen on `feat/decide-access-requests` ([PR #493](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/493)): admins read each request with its accepted terms and approve or reject it. US 5.0.5 has no sign-up form yet. The inherited admin dashboard shows the total SIR count, the naturalness spread and the top sites, but not the counts per steward or per visit reason, or a date range (US 7.0.3). US 7.0.3 is in review in [PR #445](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/445) and adds those counts and the date range; its Cypress tests are not run. |
| PoC, Sprint 4, merged; verification pending | US 8.0.2, 8.0.3, 8.0.6, 10.0.1–10.0.5, 11.0.3 and 13.0.1 (37 points). See the [Sprint 4 story record](#sprint-4-story-record-november-16-2026). |
| PoC, Sprint 5, open | US 9.0.1, 9.0.4, 9.0.6, 9.0.7, 11.0.1, 11.0.2 and 11.0.4 (27 points). |
| Proposed, no number | Show the last 5 GPX files of a site, tied to a visit ([#334](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/334)). Frank asked for it on October 23. It has no points or priority. |
| Removed | US 3.0.4 (October 26, 2026) |
| Won't Have | US 2.0.11, 4.0.5, 4.0.7, 7.0.4, 7.0.9 |

The go-live fixes from Frank's November 1 email ([#349](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/349) to [#354](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/354)) merged into `main` on November 3 in [PR #355](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/355).

---
## 1 - People Management
---

### US 1.0.1 - Add User Profiles | Story Points: 5
*Charter project: 2b – Person Management*

> As a **Steward**, **I want** to view my own profile and the profiles of other stewards, including their skills, focus areas and how many SIRs they have submitted, **so that** I can judge how credible an observer someone is and know whom to ask about a topic

> **Acceptance Tests**

> 1. Given I am viewing a profile, I am able to see the user's name, skills, focus area, contact info, and inspection count.
> 2. Given I am currently not viewing my profile, I can navigate to my own profile from the main menu.
> 3. Given I am on a site page, I can navigate to a profile by clicking on a user's inspection
> 4. Given I opened a user's profile via their site inspection, I can navigate back to my previous page
> 5. Given the user's details are changed in the database, When the profile page is reloaded, Then it shows the most recent stored values

### US 1.0.2 - Allow Editing Own Profile | Story Points: 3
*Charter project: 2b – Person Management*

> As a **Steward**, **I want** to edit my own profile, including my skills and focus areas, **so that** my details stay up to date and other stewards know what I can help with

> **Acceptance Tests**

> 1. The user can only edit their own information.
> 2. Requests to edit another user's information should fail
> 3. Given I remove my name or email, When I select Save, Then the save is blocked and the name or email field is highlighted.
> 4. Given I enter valid values, When I select Save, Then the page shows the new values
> 5. Given I saved changes, When I sign out and sign in again, Then my profile shows the saved values
> 6. Given I add skills or focus areas, When I select Save, Then they are shown on my profile

### US 1.0.3 - Show history of Site Inspections on a Steward's Profile | Story Points: 2
*Charter project: 2b – Person Management*

> As a **Steward**, **I want** to view the site inspections a steward has submitted across all sites, **so that** I know their level of contributions and experience

> **Acceptance Tests**

> 1. Given I am viewing a Steward's profile, I see a list of their previous inspections with the corresponding site and date submitted.
> 2. Given I am viewing a Steward's profile, I can click on a past inspection and view the submitted information
> 3. Given that a steward has chosen to hide certain fields, I am not able to see their answers when reading through their past SIRs

### US 1.0.4 - Aggregate User Activity and Contributions on a user's profile | Story Points: 2
*Charter project: 2b – Person Management*

> As a **Steward**, **I want** to see quick stats on a user's activity, **so that** I can get a quick overview of their activity and common activities

> **Acceptance Tests**

> 1. Aggregates accurately reflect the user's data (SIR count, activities reported)
> 2. Given that a steward has submitted a new report, their SIR count updates +1.

### US 1.0.5 - Earn Points for Inspection Activity | Story Points: 5
*Charter project: 2b – Person Management*

> As a **Steward**, **I want** to earn points for inspection reports and direct photo uploads, **so that** I have a reason to visit more natural areas.

> **Acceptance Tests**

> 1. When I submit an active SIR successfully, my activity points increase by the site's report point value. The default is 5.
> 2. When I upload a photo directly to a site successfully, my activity points increase by 2. The photo point value is the same for all sites.
> 3. When I open my own profile, I see my current point total and the five most recent contributions that still count. A report archive or a contribution delete removes its points. An edit to the report answers or photo details keeps the point value.

### US 1.0.6 - Select and Edit Skills and Focus Areas | Story Points: 2
*Charter project: 2b – Person Management*

> As a **Steward**, **I want** to select and edit my skills and focus areas from an existing list, **so that** skill names and focus areas are consistent across the app

> **Acceptance Tests**

> 1. Given I edit my profile, When I open skills or focus areas, Then I can select values from dropdowns with an "Other" option
> 2. Given I type a skill or focus area, Then similar existing values are suggested
> 3. Given I have chosen a skill or focus area, When I edit it and save, Then the changed value appears on my profile

### US 1.0.7 - Keep One Person Record per Volunteer | Story Points: 8
*Charter project: 2b – Person Management*

> As an **Admin**, **I want** each volunteer to be one person record with a permanent member number, whatever email they sign in with, **so that** all their reports, steward sites and points stay together and two people with the same name stay apart

Source: Frank's fault list, F016 (also F010 and F014), and the November 6, 2026 client meeting. The design is in [Person Management](person-management.md). AT9 to AT22 were added on November 8, 2026 for the charter requirements [F016 - Student Proj 2b](assets/F016%20-%20Student%20Proj%202b.pdf) (requirements a to g, the in-scope item and the Annex). The mapping is in [Project 2b requirements (F016)](person-management.md#project-2b-requirements-f016). AT23 to AT35 were added on November 8, 2026 for membership administration (the "MA" labels in the test names): levels, custom fields, groups, notes, the dashboard, bulk actions, CSV import and export, and the person label on other pages. AT36 to AT45 were added on November 9, 2026 for Frank's answers to the open decisions (the "FA" labels in the test names). The answers are in [Frank's answers](person-management.md#franks-answers-november-9-2026). Where an answer changed an older AT, the AT keeps its text and has a note "Changed November 9".

> **Acceptance Tests**

> 1. Given a person exists, When their login email or their name changes, Then their member number (for example SAPAA-000123) stays the same
> 2. Given two people are the same volunteer, When an Admin merges them, Then both logins sign in to the same person, the reports, steward sites and points of both appear under that person, and the other record stays as a merged record and is not deleted
> 3. Given two people have the same name, When the app checks for duplicates, Then it never merges them on its own, it lists them as possible duplicates, and an Admin can leave them as two people
> 4. Given an Admin merged two people by mistake, When the Admin undoes the merge, Then the logins, steward sites, profile fields and points go back to the person they came from
> 5. Given a person has two or more logins, When an Admin detaches one login, Then a new person with its own member number gets that login and its reports
> 6. Given old reports have an email typed in Q11 and no account, When an Admin gives them to a person by that email, Then the reports belong to that person, and the change is logged and can be undone
> 7. Given an Admin merges, undoes, detaches or gives reports, Then the log records who did it, when and why, And When a user who is not an approved Admin tries any of these, Then the server refuses and nothing changes. (Changed November 9: a merge and the undo of a merge also need a Super-User, see AT37.)
> 8. Given a person has several logins, When the user signs in with any of them, Then they see and edit the same profile
> 9. (F016a) Given an Admin creates or edits a Person, When they pick Individual, Household or Organization, Then the Person shows that type on the People page and in the members roster
> 10. (F016c) Given an Admin creates a new Person, When an active person has the same name or the same email, Then the app lists the likely duplicates before Create, And the new Person gets its own member number only after the Admin confirms
> 11. (In scope) Given a volunteer will never sign in (moved or deceased), When an Admin creates a Person with no login and gives it old reports by typed Q11 email or typed Q12 steward name, Then the reports count for that Person, And the change is logged and can be undone
> 12. (F016b) Given a household or organization, When an Admin branches a member to a new Person and picks the logins that move, Then the new Person has its own member number and "Branched from" the household, the picked logins and their reports move, And the branch is logged and can be undone
> 13. (F016d, Annex) Given a Person, When an Admin edits a name, pronouns, preferred login, emails, phones, address, nearest leap year, biography, photo or emergency contact, Then the new value is saved and shown, And When a value is not valid (a biography over 500 characters, a year that is not a leap year, no primary or two primary emails, a photo that is not JPEG, PNG or WebP or is over 5 MB), Then the server refuses and nothing changes
> 14. (F016d) Given I am an approved member, When I edit my own pronouns, emails, phones, address, emergency contact, biography, photo or contact sharing, Then the change is saved for my Person from any of my logins, And When I try to change my type or membership, Then the server refuses. (Changed November 9: the contact sharing switch is gone, see AT42.)
> 15. (F016d) Given an Admin sets a membership type and a next pay date or Waived, Then the Person shows the membership state (Current, Due soon, Overdue, Waived, Lifetime or No membership) for today's date in Edmonton. (Changed November 9: "next pay" is now "Membership expires", and the states also include Lapsed and Pending, see AT38 and AT40.)
> 16. (F016d) Given I have not accepted this year's terms and conditions, When I accept them on my profile or an Admin records my acceptance, Then one acceptance for this year is stored with the date, And a second acceptance for the same year adds no row
> 17. (F016e) Given a Person has logins, When an Admin opens the Person, Then each login shows Approved or Waiting for approval, And the SIR role (Member or Administrator) comes from the logins, not from a field that can be typed. (Changed November 9: the role can also be Super-User, see AT37.)
> 18. (F016f) Given a government official or an invited guest, When an Admin sets the membership type GoA staff or Invited guest, Then the Person shows that type, And the person still applies for access through the access-request form like a member
> 19. (F016g) Given a Person, When an Admin opens the Person, Then the reports (including credited reports), steward sites, points, membership and terms acceptances show together on one sheet
> 20. (Societies Act) Given I am an approved member, When I open the members roster, Then I see each active Person with a membership: name, member number, type, membership type, pronouns, biography and photo, and emails and phones only when that member shares them, And When a user who is not approved asks for the roster, Then no row is returned. (Changed November 9: emails and phones are shown for every member, see AT42.)
> 21. (Societies Act) Given an Admin exports the roster, Then a CSV file has every active Person with member number, type, names, primary email and phone, address, membership type, next pay or Waived, this year's terms (Y or N) and the number of logins, And a cell that starts with =, +, - or @ is made safe for a spreadsheet, And When a user who is not an Admin asks for it, Then the server refuses
> 22. (F016d) Given two Persons with Project 2b details are merged, Then their emails, phones, terms acceptances and report credits move to the kept Person and its blank fields are filled from the other Person, And When the merge is undone, Then exactly those changes go back
> 23. (MA-levels) Given I am an Admin on Membership settings, When I create, edit or reorder a membership level with a name, code, colour, renewal period, grace days, approval, roster and active settings, Then the level is saved and the person sheet offers it, And the first level a Person gets sets Member since and every change of level sets Level changed, And When an Admin selects Renew, Then the next pay date moves forward by one renewal period from today or the current due date, whichever is later (changed November 9: a calendar-year level renews to Dec 31, see AT39), And When I delete a level that a Person has, or a user who is not an Admin tries any of these, Then the server refuses and nothing changes
> 24. (MA-fields) Given an Admin adds a custom field of type text, long text, number, date, select, multi-select, checkbox, URL, email or phone, with a visibility (Admin only, the person and admins, or every member) and the kinds of person it applies to, Then the field shows under More details on the person sheet and its value is saved, And When a value is not valid or a required field is empty, Then the server refuses and nothing changes, And an archived field keeps its values but is hidden
> 25. (MA-groups) Given an Admin creates a group (committee, team, interest group, household or other), When the Admin adds a Person with a role, changes the role or removes the Person, Then the group lists its members with their roles and the person sheet shows the group, And a group that is not visible to members is never shown to members, And When the group is archived, Then no one can be added to it
> 26. (MA-notes) Given an Admin opens a Person, When the Admin adds, edits, pins or deletes a note of 1 to 2000 characters, Then the notes show with the pinned ones first, the author and the date, And a member, even the Person the note is about, cannot read or write notes
> 27. (MA-dashboard) Given an Admin opens the People page, Then the dashboard shows Active members, Due soon, Overdue, Lapsed, New this month, No terms this year and the people by level, and pressing a tile filters the list, And the Renewal follow-up lists the people due in the next 30 days or lapsed (past due by more than the level's grace days) with **Copy emails**, And When a user who is not an Admin asks for the dashboard, Then nothing is returned
> 28. (MA-views) Given an Admin has set filters on the People page, When the Admin saves them under a name, Then the view can be picked to restore the filters, and deleted, And a view without a name is not saved, And When the browser refuses storage, Then the page says so and still works
> 29. (MA-bulk) Given an Admin selects people in Select mode, When the Admin sets a level (with an optional due date), renews, adds to or removes from a group with a role, or records terms for a year, Then each selected Person changes, And each Person that could not change is listed with the reason, And When the list is empty or has more than 500 people, or the caller is not an Admin, Then the server refuses and nothing changes
> 30. (MA-import) Given an Admin imports a CSV file of at most 2 MB and 2000 rows, When the columns are matched (detected from the headers or picked by hand), Then the preview shows the row errors and the likely duplicates (same name or email) and writes nothing, And When the Admin decides for each row to create a Person, update a chosen existing Person or skip the row, Then exactly that is done, each new Person is logged with the reason "Imported from" and the file name, and the rows that failed are listed, And a file that is empty, too big, has a quote that never closes or has no name column is refused
> 31. (MA-export) Given an Admin exports all people or the selected people, Then a CSV file has one row per Person with each custom field as a column and the groups joined, a cell that starts with =, +, - or @ is made safe for a spreadsheet, and the import reads the file back without a change to the mapping, And When a user who is not an Admin asks for it, Then the server refuses
> 32. (MA-me) Given I am an approved member, When I open **You**, Then my membership card shows my level with its colour, my groups with their roles and Member since, And When I edit the custom fields that an Admin made member-editable under More details in Edit my details, Then they are saved, And I cannot see admin-only fields or change fields that are not member-editable
> 33. (MA-roster) Given I am an approved member, When I open the members roster, Then each card shows the level, the groups that are visible to members with their roles, and the custom fields with every-member visibility, And I can filter the roster by group, And a Person whose level is not shown in the roster is not listed
> 34. (MA-connect) Given a GPX track, a site condition, a priority score or a History entry was made by a login, When it is shown, Then it names the Person as "Name · SAPAA-000123", and a merged Person is followed to the kept Person, And When the login has no Person, Then no name, email or id is shown
> 35. (MA-merge) Given two Persons with custom field values, group memberships and notes are merged, Then those move to the kept Person, the kept Person keeps its own value and role where both have one, and a blank Member since is filled from the other Person, And When the merge is undone, Then exactly those rows go back
> 36. (FA-1) Given two Persons have different values for the same detail (name, pronouns, preferred login, contact email, address, biography, photo, emergency contact, membership, nearest leap year or type), When a Super-User merges them, Then the merge dialog shows both values side by side for each group of details, the kept Person's value is picked by default, and the value that the Super-User picks is the one that stays, And blank details are still filled from the other Person, And When the merge is undone, Then every replaced value goes back, unless it was changed since
> 37. (FA-2) Given a Person has an approved administrator login, When a Super-User makes that Person a Super-User with a reason, Then the Person shows Super-User as the SIR role and can merge people and undo a merge, And the change is logged, And When no Super-User exists yet, Then any approved Admin can make the first one, And When an Admin who is not a Super-User tries to merge, undo a merge, or make or remove a Super-User, Then the server refuses and nothing changes
> 38. (FA-3) Given an Admin opens the Membership tab, When the Admin sets any date in Membership expires (for example a board-approved pro bono extension), or turns on Waived, with an optional reason, Then the date is saved, And History lists the change with the old and new level and date and the reason, without an Undo button, And When the date is not valid or the reason is over 500 characters, Then the server refuses and nothing changes
> 39. (FA-4) Given a level that renews by calendar year, When an Admin selects Renew, Then a membership that has not expired, or is inside its grace days, ends on Dec 31 of the year after its current expiry, And a new or lapsed membership ends on Dec 31 of this year, or of next year when it is renewed on or after July 1 (Edmonton time), And the button says the new date, for example "Renew to Dec 31, 2027", And When the level never expires, Then there is no Renew and the server refuses a renewal
> 40. (FA-5) Given a level that needs approval, When a Person gets that level, Then the Person shows Pending in the list, on the dashboard tile and in the Pending follow-up list, And When an Admin records this year's terms and selects Approve membership, Then the Person is no longer Pending and History lists the approval, And When this year's terms are not accepted, Then the server refuses the approval with "Record this year's terms before approving."
> 41. (FA-6) Given a single or multiple choice field allows Other, When a member or an Admin ticks Other and types 1 to 80 characters, Then the answer is saved as "Other: <text>" next to the listed options, And When the field does not allow Other, or the text is empty or over 80 characters, or a multiple choice has two Other answers, Then the server refuses and nothing changes, And the fields Important to me, Volunteer interests, Certificates and Area or organization exist
> 42. (FA-7) Given I am an approved member, When I open the members roster, Then each card shows the email and phone of that member, or says that none is on file, And the address and emergency contact are never shown, And Edit my details has no sharing switch, And When a user who is not approved asks for the roster, Then no row is returned
> 43. (FA-8) Given a Person lacks a detail that Frank's Annex requires (type, level, Membership expires unless waived or lifetime, first and last name for an individual, an email, street address and city, this year's terms), Then the People list shows a Profile incomplete chip and filter, the dashboard counts them, the person sheet names what is missing, and my own page says "Your profile is missing: ..." with a button to Edit my details, And When I try to clear a required detail that is already set, Then the server refuses (for example "Email is required."), And a new Person still needs only a name
> 44. (FA-9) Given groups are switched off for 2026, When an Admin opens People or Membership settings, or a member opens their page or the roster, Then no group filter, group bulk action, Groups tab, group row or group chip is shown, And When groups are switched on, Then they all come back
> 45. (FA-10) Given an Admin imports Frank's mailing list (LAST NAME, FIRST NAME, E-MAIL, AREA/ORG, year columns such as 2025 and 2026, and Comments), When the columns are matched, Then AREA/ORG goes to Area or organization, Comments to a private note and each year column to Membership year, And the preview shows the effect on each row: "y", "yes", "paid" or "x" sets the level Paid annual and an expiry of Dec 31 of that year (the latest year wins), and other text such as "(Board)" sets the expiry and adds a note with the year, And a header that is not a year from 2000 to 2100 is not a year column, And names stay as typed

---
## 2 - Place Management
---

### US 2.0.1 - View Sites and Past Visits on an Interactive Map | Story Points: 8
*Charter project: 2c – Map Management*

> As a **Steward**, **I want** a map that shows where a natural area is, if it has been visited and what other stewards have done there, **so that** I can know what to expect and do on my next visit

> **Acceptance Tests**

> 1. Given the map view is open, When it loads, Then every active Site with a boundary is drawn with that boundary, and every active Site without one is listed as "No boundary yet" and can be opened
> 2. Given a GPX track was uploaded for a Site, When I zoom to that Site, Then the track is drawn as a line in a style different from the Site boundary
> 3. Given I am on a Site's page, I can navigate to view its location on the map
> 4. Given a Site is selected on the map, When the selection changes, Then only the newly selected Site is highlighted

### US 2.0.2 - Allow Admins to Add New Sites | Story Points: 3
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** to be able to add a new Site through the app UI, **so that** I am not limited to direct database inserts.

> **Acceptance Tests**

> 1. Given I am an Admin creating a site, I can manually select the boundary for a site
> 2. Given a Site with the same name already exists, When I enter it, Then a possible-duplicate warning is shown before the Site is saved
> 3. Given a required field (ex. name) is empty, site creation is blocked and the empty fields are highlighted
> 4. Given I am signed in as a Steward, When I send the create-Site request directly to the server, Then it is refused and no Site is created
> 5. Given a site was added, it appears in the search results for the site.
> 6. Given I am selecting a boundary for a site, site suggestions are given based on what already exists in the Alberta government KML but not in SIR-SAPAA

### US 2.0.3 - Deactivate and Reactivate a Site | Story Points: 3
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** to deactivate and reactivate a site, **so that** I can toggle its visibility throughout the app

> **Acceptance Tests**

> 1. Should be able to toggle a site between active and inactive
> 2. Site is deactivated -> Site no longer appears in site pickers or search results
> 3. Site is reactivated -> Site reappears everywhere it was previously listed
> 4. Given a site was deactivated, the inspections on the site can still be viewed
> 5. Given a new site was created, by default it should be active

### US 2.0.4 - Delete a Site | Story Points: 8
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** to delete a site, **so that** I can remove incorrect or duplicate site information

> **Acceptance Tests**

> 1. Given I am an admin deleting a site, I should be asked to confirm the delete before it occurs
> 2. Site has existing inspection reports or images -> Should show a confirmation naming how many records are affected before the delete proceeds
> 3. Site is deleted -> The agreed cascade behaviour is applied consistently to its inspections, images, and any user visit counts
> 4. Cascade cannot complete -> Deletion is rejected with an error and the site and all of its records are left unchanged

> **Design note.** Delete archives the site by default (`sites_pa.archived_at`), as the TA advised, so the inspections, images and visit counts stay and the site can be restored. This is the cascade behaviour that AT3 refers to. A separate admin hard delete also exists, because the client asked for more than one level of delete. It works only on an archived site and removes the site, its steward link and its links (SAPAA website and iNaturalist). The inspections and images stay, with no site. See [Software Design](software-design.md#delete-archive-by-default-and-an-admin-hard-delete) for the reasons.

### US 2.0.5 - Update a Site | Story Points: 5
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** to update an existing site page with new fields from a designated steward, **so that** I can direct stewards where to seek out more information

> **Acceptance Tests**

> 1. Given that I am an admin, I can enter 'edit mode' on a site page
> 2. Given that I am not an admin, I am prevented from entering edit mode
> 3. Given that I am in edit mode for a site page, I can easily tell which fields I have selected to be included/excluded from the site page.
> 4. On saving the update, the site page should have the new fields and remove those that were hidden

### US 2.0.6 - Search and Filter Sites by County on the Map | Story Points: 5
*Charter project: 2c – Map Management*

> As a **Steward**, **I want** to search and filter Sites on the map by county, **so that** I can easily find the Site I am looking for

> **Acceptance Tests**

> 1. Given the map view is open, When I apply one or more filters, Then only Sites matching those filters stay on the map
> 2. Given a filter is applied, When I clear it, Then all active Sites reappear
> 3. Given I type a Site name in the search box, When I select the match, Then the map centres on that Site

### US 2.0.8 - View a Site's Details From the Map | Story Points: 3
*Charter project: 2c – Map Management*

> As a **Steward**, **I want** to see a Site's details by selecting the Site on the map, **so that** I can gather context on the Site while exploring the map

> **Acceptance Tests**

> 1. Given the map view is open, When I select a Site, Then that Site's detail view opens
> 2. Given the detail view is open, When it loads, Then it shows the same name, county and last inspection date as the Site page reached from the home page
> 3. Given the detail view is open, When I select "View site & SIRs", Then the Site page opens with its list of past SIRs

### US 2.0.9 - Upload a GPX Track of a Site Visit | Story Points: 5
*Charter project: 2c – Map Management*

> As a **Steward**, **I want** to upload the GPX file my GPS device or phone app recorded during a Site visit, **so that** the visit is logged and the next steward can see which part of the Site was already covered

> **Acceptance Tests**

> 1. Given I am a signed-in Steward on a Site's page, When I upload a valid .gpx file, Then the track is saved and linked to that Site and to my account
> 2. Given I upload a file that does not have a .gpx extension, a message pops up that only GPX files are accepted
> 3. Given I upload a file named .gpx that is not valid GPX or has no track points, Then it is refused with a message and nothing is saved
> 4. Given I uploaded a track, When the stored track is read back, Then it has the same track points as the uploaded file
> 5. Given I choose a .gpx file larger than the stated maximum size, When I upload it, Then it is refused with a message that names the limit
> 6. Given I choose several .gpx files at once, When I upload them, Then every valid file is saved and linked to that Site and to my account, and each refused file is listed with the reason

*AT6 follows the October 9, 2026 client meeting, where Frank asked for bulk upload of GPX files (`docs/meetings/week6/2026_10_09_meeting_frank.txt`).*

### US 2.0.10 - Add links to Site Page | Story Points: 1
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As a **Steward**, **I want** to click on a link to the SAPAA website and iNaturalist from a site page, **so that** I can quickly navigate to learn more about natural areas

> **Acceptance Tests**

> 1. Given I am on the site page, I should see a clear link (shortened URL) to the SAPAA website
> 2. Given I am on the site page, I should see a clear link (shortened URL) to iNaturalist
> 3. Given I click on a link from the site page, a new window should open to the site instead of using my current window

### US 2.0.11 - Show Safety Information for a Site | Story Points: 5
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As a **Steward**, **I want** to know the nearest hospital, the known hazards at a Site, and other safety information, **so that** I can prepare for an emergency

> **Acceptance Tests**

> 1. Given safety information is stored for a Site, When I open the Site page, Then I see the nearest hospital, the known hazards, and the other safety information
> 2. Given a safety value is empty, When I open the Site page, Then that value is shown as not recorded
> 3. Given I am an Admin, When I save new safety information for a Site, Then a reload shows the new values
> 4. Given I am a Steward, When I try to change the safety information, Then the server refuses and the stored values stay unchanged

### US 2.0.12 - Score a Site for To-Visit Priority | Story Points: 8
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** to give a Site points for abuses, biological imperatives, and time since the last visit, and combine those points into a to-visit priority, **so that** a Steward can see the state of the Site and decide whether to prioritize contributions to it

> **Acceptance Tests**

> 1. Given I am an Admin on a Site, When I enter points for abuses, biological imperatives, and time since the last visit, Then those points are saved
> 2. Given the three scores are saved, When the Site page loads, Then it shows one to-visit priority calculated from those scores
> 3. Given two Sites have the same three scores, When both pages load, Then they show the same to-visit priority
> 4. Given I am a Steward, When I open the Site, Then I can see the to-visit priority and the three scores
> 5. Given I am a Steward, When I try to change the scores, Then the server refuses and the scores stay unchanged

### US 2.0.13 - Flag Site Points That Are a Year Old | Story Points: 3
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** to know when a Site's points have not been updated for a year, **so that** I have a reminder to reassess them

> **Acceptance Tests**

> 1. Given a Site's priority points (US 2.0.12) were last saved more than one year ago, When I open that Site as an Admin, Then I see a reminder to reassess the points
> 2. Given the points were saved less than one year ago, When I open the Site as an Admin, Then the reminder is absent
> 3. Given the reminder is showing, When I save new points, Then the reminder is absent and the saved date is the new date
> 4. Given I am a Steward, When I open the Site, Then the Admin reminder is not shown

### US 2.0.14 - Color Map Sites by Type | Story Points: 2
*Charter project: 2c – Map Management*

> As a **Steward**, **I want** to see the boundary colors that an Admin sets for sites or site types, **so that** I can use those colors to identify sites on the map

> **Acceptance Tests**

> 1. Given an Admin has saved different boundary colors for sites or site types, When I view those sites on the map, Then each boundary uses its saved color

---
## 3 - Admin Persona
---

### US 3.0.2 - Steward Designation | Story Points: 5
*Charter project: 2b – Person Management*

> As an **Admin**, **I want** to assign an individual to a site, **so that** other stewards can reach out to them for more information

> **Acceptance Tests**

> 1. Given I am an admin, I can search for a steward to assign to a site
> 2. Given I am an admin, I can assign a new steward, replacing the previous one
> 3. Given a steward is assigned to a site, the assigned relationship is visible on both the site's page and the steward's profile
> 4. Given a user who is not permitted to assign attempts to designate a steward, the action is rejected and no assignment is created

### US 3.0.3 - Export all digital files from SIR-SAPAA | Story Points: 8
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** to be able to extract all images and other digital files in the app at once, **so that** I can back them up and use them for business processing

> **Acceptance Tests**

> 1. Extracting files -> Should zip files
> 2. Extraction should include all images, at minimum

### US 3.0.4 - Add a Steward Without an Account | Story Points: 3

**Removed from scope on October 26, 2026.** Frank requires stewards to have an account and sign in. [PR #310](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/310) was closed without merge. The original story and tests below are retained as a record.
*Charter project: 2b – Person Management*

> As a **Admin**, **I want** to add a steward by name, email and phone number without an account and show these details on a site page, **so that** a site can list its steward even when that person has no account

> **Acceptance Tests**

> 1. Given I am an Admin, When I add a steward with only a name, email and phone number, Then I can save the steward without a user account
> 2. Given I have added a steward without an account, When I assign the steward to a site, Then I can click their name and view their contact info
> 3. Given I save a steward without an account, Then the person does not need to sign up or sign in to be listed

*Design suggestion: a Contacts table could store these details without an account link. The table design is not decided.*

---
## 4 - General Features
---

### US 4.0.2 - Offline and Online Map Layers | Story Points: 13
*Charter project: none (team request)*

> As a **Steward**, **I want** offline/online map layers, **so that** I can navigate complex areas.

> **Acceptance Tests**

> 1. Should be able to download a map area for offline use and see its download status
> 2. Device is offline -> Downloaded tiles render and the map stays pannable and zoomable inside the downloaded area
> 3. Device is offline and the user pans outside the downloaded area -> Missing tiles are indicated rather than failing silently
> 4. Device is online -> The map uses live tiles and does not fall back to the cached layer

### US 4.0.4 - Edit My Previous Inspections | Story Points: 5
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As a **Steward**, **I want** to be able to edit my previous inspections, **so that** I can easily fix incorrectly submitted entries

> **Platform:** Web

> **Acceptance Tests**

> 1. Given I have previously submitted a SIR, I can open it and enter edit mode
> 2. Given I am viewing another steward's SIR, I am prevented from entering edit mode and making changes
> 3. A required answer is cleared and submit is attempted -> submission is blocked and the missing questions are listed
> 4. An edit is saved -> The updated answers are reflected everywhere the report is rendered

### US 4.0.5 - iNaturalist integration | Story Points: 5
*Charter project: 3a – iNaturalist Internal Improvements*

> As a **Steward**, **I want** to be able to see the photos I took on iNaturalist in the app, **so that** I do not have to upload them a second time in my SIR

> **Acceptance Tests**

> 1. User can upload an image inside their SIR by selecting images from their iNaturalist account
> 2. Identifier field is autofilled from the iNaturalist observation

### US 4.0.6 - Demote Photo Identifier to optional field | Story Points: 1
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As a **Steward**, **I want** to skip entering a photo Identifier, **so that** I do not have to repeat my description in this field

> **Acceptance Tests**

> 1. Given I leave the Identifier field empty and fill in all required fields in valid format, the report submits successfully
> 2. Given I am filling out a site inspection report, there is no note beside the identifier field that reads "required"

### US 4.0.7 - Show the Top iNaturalist Observations for a Site | Story Points: 5
*Charter project: 3a – iNaturalist Internal Improvements*

> As a **Steward**, **I want** to see up to the top 5 iNaturalist observations for a Site, **so that** I can see more information in the app without an iNaturalist account

> **Acceptance Tests**

> 1. Given a Site has iNaturalist observations, When I open the Site page, Then I see at most 5 observations
> 2. Given a Site has more than 5 observations, When the page loads, Then the 5 shown are the 5 most popular (engagement-wise) observations for that Site
> 3. Given a Site has no observations, When the page loads, Then the page says that no iNaturalist observations were found
> 4. Given I am a Steward with no iNaturalist account, When I open the Site page, Then the observations are still shown
> 5. Given an observation is shown, When I read it, Then it shows the species name from iNaturalist

---
## 5 - Access and Accounts
---

### US 5.0.2 - Reset a Forgotten Password | Story Points: 2
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As a **User**, **I want** to reset my password myself, **so that** I do not need an Admin to get back in

> **Acceptance Tests**

> 1. Given I am on the sign-in page, When I select "Forgot password" and enter my email, Then an email is sent
> 2. Given I requested to reset my password, I am asked to verify with a code before I can proceed to reset my password
> 3. Given I set a new password, Then I can sign in with the new password and not with the old one
> 4. No admin intervention is required at any step of resetting my password

### US 5.0.4 - Sign Out Properly | Story Points: 2
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As a **User**, **I want** signing out to keep me signed out, **so that** the next person on a shared device cannot use my account

> **Acceptance Tests**

> 1. Given I signed out of the web app, When I open the app again in the same browser, Then the sign-in page is shown and I am not signed in
> 2. Given I signed out of the web app, When I press the browser Back button, Then no signed-in page is shown
> 3. Given I am on any page of the web app, I can sign out without navigating to a specific page

### US 5.0.5 - Request Access During Email Sign-Up | Story Points: 8
*Charter project: 2b – Person Management*

> As a **prospective user**, **I want** to request access while I create my account, **so that** I do not need to complete a separate website form.

> **Acceptance Tests**

> 1. Given I open the sign-up page, I see fields for:
>    - Full name: required
>    - Email: required
>    - Reason for access: required
>    - Other details: optional
>    - Password: required
>    - Password confirmation: required
>
>    Changed November 11, 2026 for F005 (#474): the phone field is removed. An approved user adds a phone number on the profile.
> 2. Both access terms are visible and unchecked by default.
> 3. I cannot submit the form until I accept both terms.
> 4. Invalid or missing required values show clear errors.
> 5. A valid submission creates an unapproved account and a linked pending access request.
> 6. The request records which terms version I accepted and when I accepted it.
> 7. The success message explains email verification and administrator approval.
> 8. A partial failure does not report success. The user can safely resume or retry.
> 9. The access details are not available to stewards or other applicants.
> 10. Existing accounts are not changed and do not need to accept the new terms.
> 11. Include the terms and conditions from [Say Hello to SIR-SAPAA!](https://sapaastewards.com/2026/03/13/say-hello-to-sir-sapaa/).
> 12. The form tells the applicant to edit the profile after approval to add contact details, including a phone number, emergency contacts and social media links.
> 13. The full name on a valid request is saved to the person record of the applicant's own login. It is visible on the profile after approval and cannot change another person.

### US 5.0.6 - Complete an Access Request With Google or Microsoft | Story Points: 5
*Charter project: 2b – Person Management*

> As a **prospective user**, **I want** to use Google or Microsoft while I request access, **so that** I can use my preferred sign-in method without bypassing the access process.

> **Acceptance Tests**

> 1. Google and Microsoft buttons remain available.
> 2. After the first successful OAuth sign-in, an applicant without an access request is sent to the access-request form.
> 3. The form uses the provider name and email when they are available.
> 4. The applicant must still enter a reason and accept both terms.
> 5. Other details remain optional. Changed November 11, 2026 for F005 (#474): the form no longer shows a phone field. An approved user adds a phone number on the profile.
> 6. The applicant cannot access protected application pages before completing the request and receiving approval.
> 7. An applicant who leaves the form can return and continue the process.
> 8. An existing approved OAuth user continues to use the application without accepting the new terms.
> 9. An existing pending account is not automatically rejected or approved.
> 10. A failed or cancelled OAuth sign-in does not create an access request.

### US 5.0.7 - Review and Decide Access Requests | Story Points: 8
*Charter project: 2b – Person Management*

> As an **administrator**, **I want** to review each access request and approve or reject it, **so that** only eligible applicants receive access.

> **Acceptance Tests**

> 1. The account-management page has separate pending, approved, and rejected states.
> 2. A pending request shows:
>    - Full name
>    - Email
>    - Phone, when supplied
>    - Reason for access
>    - Other details, when supplied
>    - The two accepted terms
>    - Acceptance date
>    - Request date
> 3. An administrator can approve a pending request.
> 4. Approval changes both the request status and the existing account approval flag.
> 5. An administrator can reject a pending request.
> 6. Rejection keeps application access disabled.
> 7. The system records the administrator and time for each decision.
> 8. A repeated approval or rejection does not create duplicate records.
> 9. A non-admin cannot list requests, read private request details, approve, or reject.
> 10. If part of a decision fails, the system reports the error and does not show a false final state.
> 11. Legacy accounts without request data remain visible and manageable.

### US 5.0.8 - Manage Access Terms | Story Points: 5
*Charter project: 2b – Person Management*

> As an **administrator**, **I want** to edit the two access terms from the administration page.

> **Acceptance Tests**

> 1. An administrator can view and edit both terms.
> 2. Neither term can be saved as empty.
> 3. A saved change becomes the active version for new access requests.
> 4. Each access request keeps the version that the applicant accepted.
> 5. Changing the terms does not require existing users to accept them again.
> 6. A terms edit records the administrator and update time.
> 7. A non-admin cannot read the editor or save changes.
> 8. Failed updates leave the previous active terms unchanged.
> 9. The sign-up and OAuth onboarding forms always show the active terms.

### US 5.0.9 - View My Access-Request Status | Story Points: 3
*Charter project: 2b – Person Management*

> As an **applicant**, **I want** to know whether my request is pending, approved, or rejected, **so that** I understand why I cannot use the application.

> **Acceptance Tests**

> 1. A pending applicant sees a pending-review message.
> 2. A rejected applicant sees a rejected status instead of the pending message.
> 3. An approved applicant enters the application normally.
> 4. An applicant can see only their own status.
> 5. Private administrator information is not shown.
> 6. A signed-out visitor cannot read a request status.
> 7. Existing approved users do not see an onboarding or terms prompt.

---
## 6 - Data and Places
---

### US 6.0.1 - Store Each Site's Geometry From the Shared Source | Story Points: 5
*Charter project: 2c – Map Management*

> As an **Admin**, **I want** each Site linked to its boundary from the shared Alberta KML source, and a list of the Sites that have no boundary, **so that** the website and the app never disagree about a Site's shape and I can fix the Sites that are missing one

> **Acceptance Tests**

> 1. Given an active Site and a boundary for it in the Alberta government KML data the website uses, When the Sites are linked, Then the Site is linked to that boundary and the boundary it reads is exactly the same as the KML
> 2. Given the Sites are linked, When a Site is read from the database, Then it has a link to its boundary or no link
> 3. Given the list of active Sites, When the link is finished, Then each Site is linked to a boundary or is on a list of Sites with no boundary for an Admin to fix
> 4. Given I am a Steward, When I request the list of Sites with no boundary, Then the server refuses

### US 6.0.2 - Read SAPAA Data Through the API With a Personal Access Token | Story Points: 8
*Charter project: none (client request: Frank's data visualization layer)*

> As an **Admin**, **I want** to give a named person a read-only personal access token for the SAPAA API, **so that** they can read all the data for visualizations without a web app account or access to the codebase

> **Acceptance Tests**

> 1. Given I am an Admin, When I create a token with a name and an expiry date, Then the token is shown once and only its hash is stored
> 2. Given a valid token, When it is sent as `Authorization: Bearer <token>` to `GET /api/v1/sites`, Then the response is the site list an Admin sees, with the personal fields (steward, email, phone) set to null
> 3. Given a valid token, When it is sent with a `POST`, `PATCH` or `DELETE` request to any `/api/v1` route, Then the server refuses with 403 and no data changes
> 4. Given a revoked or expired token, When it is sent to any `/api/v1` route, Then the server refuses with 401
> 5. Given a valid token, When it reads `GET /api/v1/data/{dataset}` page by page with `?format=csv` or JSON, Then all the rows of that dataset are returned once, with no row missing or repeated
> 6. Given a token was used, When I open the token list, Then I see its name, expiry and last-used time, and I can revoke it
> 7. Given I am a Steward, When I try to create or list tokens, Then the server refuses

### US 6.0.3 - Read SAPAA Data From a Command-Line Tool | Story Points: 5
*Charter project: none (client request: Frank's data visualization layer)*

> As a **Data Analyst** with a token from an Admin, **I want** a `sapaa` command-line tool, **so that** I can list, filter and download SAPAA data from a terminal or a script

> **Acceptance Tests**

> 1. Given I downloaded `sapaa.mjs` from the web app, When I run `sapaa login` and paste my token, Then `sapaa whoami` shows the token name and expiry, and the saved token file can be read only by me
> 2. Given `SAPAA_TOKEN` is set, When I run a command in a script, Then it works with no login
> 3. Given I am logged in, When I run `sapaa sites list`, Then the active sites are printed as a table, and with `--json` as JSON
> 4. Given I am logged in, When I run `sapaa reports list --site <slug> --from <date> --to <date>`, Then only the reports of that site in that date range are printed
> 5. Given I am logged in, When I run `sapaa export <dataset> --format csv --out <file>`, Then the file has every row of the dataset across all pages
> 6. Given a revoked or expired token, When I run any command, Then it says to run `sapaa login` again and exits with code 1

---
## 7 - Inspections and Media
---

### US 7.0.1 - Let Stewards Export Their Own Reports | Story Points: 2
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As a **Steward**, **I want** to export my own SIR as a PDF, **so that** I can keep or share a copy of my report

> **Acceptance Tests**

> 1. Given I submitted a SIR, When I select Export PDF on it, Then a PDF of that SIR is downloaded
> 2. Given I am a Steward, When I request a PDF of a SIR I did not submit, Then the server refuses
> 3. Given a PDF of my SIR is generated, When I open it, Then it contains the same answers and photos as the SIR page

### US 7.0.3 - See All Inspections in One View | Story Points: 5
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** a summary across all SIRs rather than one Site at a time, **so that** I can report on the state of all Sites at once

> **Acceptance Tests**

> 1. Given SIRs exist for many Sites, When I open the all-SIR summary, Then it shows SIR counts per Site, per steward and per reason for the visit (Q42), and the spread of naturalness scores (Q31)
> 2. Given the summary is open, When I set a date range, Then every figure is recalculated for that range
> 3. Given I am a Steward, When I request the summary data directly, Then the request fails

### US 7.0.4 - Compare One Question Across Years | Story Points: 5
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As a **Steward**, **I want** to pick one question and see how its answers changed over the years at a Site, **so that** I can see what is getting better or worse

> **Acceptance Tests**

> 1. Given a Site with SIRs from several years, When I choose one question, Then its answers are listed by date, oldest to newest
> 2. Given I choose Q63 (motorized disturbance), When the list loads, Then answers from every SIR for that Site are shown (SAPAA's own check: "Compare historical motorized disturbances across all inspections (Question 63)")
> 3. Given a question's wording was changed in the form editor, When I choose it, Then old and new answers stay grouped under the same Q-number

### US 7.0.5 - Delete an Image and Clean Up After It | Story Points: 5
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** deleting an image to remove it from view and remove the stored file, **so that** inaccurate images are not shown to others and deleted images stop costing storage money

> **Acceptance Tests**

> 1. Given I am an Admin, When I delete an image from a Site, Then it no longer appears in the Site gallery or in any report that shows that gallery
> 2. Given I am not allowed to delete images, When I view a Site gallery, Then no delete control is shown, and When I send a delete request directly, Then the server refuses
> 3. Given an image was deleted, When the S3 bucket is checked, Then its file is gone
> 4. Given an Admin deactivates a SIR, When the S3 bucket is checked, Then the SIR's image files are still there, so reactivating restores its photos
> 5. Given a SIR submission fails and is rolled back (rollbackSiteInspectionSubmission), When the S3 bucket is checked, Then the files uploaded for that SIR are gone

### US 7.0.6 - Export More Than 50 Site Inspection Reports | Story Points: 5
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** to export more than 50 Site Inspection Reports at once, **so that** I can back them up for my records faster

> **Acceptance Tests**

> 1. Given more than 50 SIRs exist, When I select more than 50 and export them, Then the export completes and contains each selected SIR
> 2. Given I export a set of SIRs, When I open the export, Then each SIR has the same answers as its page
> 3. Given I am a Steward, When I request the bulk export, Then the server refuses and no export is created
> 4. Given the export fails, When I check the SIRs, Then the stored reports are unchanged

### US 7.0.7 - Hide Fields on a SIR Before Export | Story Points: 5
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** to select fields to hide on a SIR before export, **so that** confidential or non-public fields stay out of the export

> **Acceptance Tests**

> 1. Given I am an Admin exporting a SIR, When I select fields to hide, Then those fields are marked for the export
> 2. Given I hid fields, When the export is generated, Then the hidden fields are absent and the other fields are present
> 3. Given I hid fields for an export, When I open the SIR page, Then the stored answers are still there
> 4. Given I am a Steward, When I request an export with hidden fields, Then the server refuses
> 5. Given I select no fields to hide, When I export, Then the export contains the full SIR

### US 7.0.8 - Delete a Site Inspection Report | Story Points: 5
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As an **Admin**, **I want** to delete a Site Inspection Report, **so that** I can remove a report that is out of date or inaccurate

> **Acceptance Tests**

> 1. Given I am an Admin deleting a SIR, When I choose delete, Then I must confirm before the report is removed
> 2. Given I confirm the delete, When it succeeds, Then the report no longer appears on the Site or in report lists
> 3. Given the report has images, When the delete succeeds, Then those images are no longer shown with that report
> 4. Given I am a Steward, When I request the delete, Then the server refuses and the report stays unchanged
> 5. Given the delete cannot complete, an error is shown and the report and its answers stay unchanged

### US 7.0.9 - Record Audio During a Site Inspection | Story Points: 5
*Charter project: 1 – Critical SIR-SAPAA Bug Fixes & Minor Enhancements*

> As a **Steward**, **I want** to record audio during a site inspection, **so that** I can capture observations without typing in the field

> **Acceptance Tests**

> 1. Given I am filling out a SIR, When I start an audio recording, Then the recording is saved and linked to that SIR
> 2. Given a recording is saved, When I open the SIR, Then I can play back the recording
> 3. Given I am a Steward, When I request a recording from a SIR I did not submit, Then the server refuses
> 4. Given the recording fails to save, When I check the SIR, Then the stored report is unchanged and an error is shown

## Sprint 4 story record (November 16, 2026)

The ten PoC stories below are transferred from the [PoC backlog](poc-backlog-polished.md). Their implementations are merged and their issues are closed: 37 points. #452 has a local browser result for its original cases. [#453–#458](sprint-4-5-issues.md#sprint-5-tasks-and-revisions) and the expanded #452 cases still need runs. [PR #511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) adds a two-role clock check for US 11.0.3 AT2. See the [matrix](traceability-matrix.md#sprint-4-and-sprint-5-acceptance-evidence) for test results and gaps.

US 1.0.7 (8 points) was merged in [PR #443](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/443). Person-management client verification and follow-ups remain open. Frank's [November 14 PoC status report](https://docs.google.com/document/d/1pSwH9MB4FHdOq2eSD28KBl7QWJYYl91l5mbRQU6n74E/edit) describes further requested capabilities; it does not establish that each is complete.

### US 8.0.2 - Add a site that is not in the government data | Story Points: 2
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to create a site by hand, **so that** I can add land that is not in the provincial data.
>
> **Acceptance Tests**
> 1. Given Bunchberry Meadows is not in the government data, When I save it with a name and my organization, Then it shows in my organization's site list.
> 2. Given a site I created, When I open it again, Then its details are there without a government ID.
> 3. Given no site name, When I save, Then no site is created and the name field is marked.

### US 8.0.3 - Upload a GeoJSON or KML site boundary | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to upload a GeoJSON or KML boundary for a site, **so that** I can see the site area on the map.
>
> **Acceptance Tests**
> 1. Given a site and a valid GeoJSON polygon in WGS84†, When I upload it, Then I see a preview and can save it.
> 2. Given a saved boundary, When I open the site map again, Then the boundary is shown on that site.
> 3. Given a file that is not valid GeoJSON, When I upload it, Then it is refused with a reason and the old boundary stays.

The PoC backlog review folds US 8.0.4 (KML) into this story. Browser verification is tracked in [#453](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/453).

### US 8.0.6 - Record fixed site assets | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record the gates, signs, buildings and trails on a site, **so that** volunteers can check what should be there.
>
> **Acceptance Tests**
> 1. Given a site, When I add a gate, sign, shelter, outhouse or trail with its type and location, Then it shows in the site's asset list.
> 2. Given the Riverlot 56 gate, When I record that it has three signs and a lock, Then the gate shows the three signs and the lock status.
> 3. Given no asset type, When I save, Then the asset is refused and the type field is marked.

### US 10.0.1 - Standing work order | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to log each trail inspection under one standing work order, **so that** routine visits are kept together and the order stays open.
>
> **Acceptance Tests**
> 1. Given a site, When an admin creates a standing trail inspection order with no end date, Then volunteers can log visits on it.
> 2. Given an open standing order, When I log two visits on different days, Then both are on the order and it stays open.
> 3. Given no site, When the admin saves the standing order, Then it is not created and the site field is marked.

### US 10.0.2 - Report a site condition with a pin and photo | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to report a problem with a map pin and a photo, **so that** the admin can see what it is and where.
>
> **Acceptance Tests**
> 1. Given the gate should have three signs, When I report that only two are there with a pin, a severity and a photo, Then the report shows one sign missing and is linked to my inspection.
> 2. Given the same inspection, When I report a fallen tree about 50 m down the trail with its own pin and photo, Then both reports show as separate pins on the site map.
> 3. Given the photo fails to upload, When I submit, Then the screen says the photo did not save and the report is not shown as complete.

### US 10.0.3 - Review site conditions | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to review the problems volunteers report, **so that** I can decide which ones need work.
>
> **Acceptance Tests**
> 1. Given reported conditions, When I filter by site, severity or status, Then I see the matching ones with their pin, photo and status.
> 2. Given a new condition, When I set its severity and move it to Reviewed†, Then the condition shows the new values.
> 3. Given a Resolved condition, When I try to move it back to New†, Then the change is refused and the status stays.

### US 10.0.4 - Create a work order | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to create a work order for one repair with a target date and an estimate, **so that** a team can plan it.
>
> **Acceptance Tests**
> 1. Given a site and asset, When I save a work order with what to do, where, a target date, estimated hours and skills needed, Then the order shows those details.
> 2. Given a reported condition, When I link it to the order, Then the order and the condition both show the link.
> 3. Given a target date in the past, When I save, Then the order is refused.

### US 10.0.5 - Combine nearby conditions into one work order | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to put nearby problems into one work order, **so that** one work party can fix them in one trip.
>
> **Acceptance Tests**
> 1. Given the missing sign and the fallen tree, When I select both and create one work order with a target date, Then the order has both tasks with their pins and photos.
> 2. Given that order, When I open either condition, Then it links to the same order and no second order was made.
> 3. Given two conditions from different sites, When I try to combine them, Then it is blocked and the message says why.

### US 11.0.3 - Clock in and out on a work order | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to clock in and out, **so that** my hours are recorded on the right work order.
>
> **Acceptance Tests**
> 1. Given an open work order, When I clock in at 10:15 and out at 11:45, Then one 90-minute entry is saved for me on that order.
> 2. Given I hold two roles on the work party, When I clock in, Then my time is counted once and not once per role.
> 3. Given I am already clocked in, When I press clock in again, Then no second clock starts and my running clock is shown.
> 4. Given the clock-out fails to save, When I look at the screen, Then it says the time was not saved.

### US 13.0.1 - Volunteer hours report | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to see total volunteer hours by person, work order and date range, **so that** I can show how much work went into a site.
>
> **Acceptance Tests**
> 1. Given entries of 90 and 30 minutes in the date range, When I run the report, Then the total is 2 hours with a breakdown by person and order.
> 2. Given a volunteer who is still clocked in, When I run the report, Then that time is shown separately and not in the total.
> 3. Given an end date before the start date, When I run the report, Then it is blocked.

## MoSCoW

### Must Have

*30 stories, 130 story points.*

| ID | Story | Points |
|---|---|---|
| US 1.0.1 | Add User Profiles | 5 |
| US 1.0.2 | Allow Editing Own Profile | 3 |
| US 1.0.4 | Aggregate User Activity and Contributions on a user's profile | 2 |
| US 1.0.7 | Keep One Person Record per Volunteer | 8 |
| US 2.0.2 | Allow Admins to Add New Sites | 3 |
| US 2.0.4 | Delete a Site | 8 |
| US 2.0.5 | Update a Site | 5 |
| US 2.0.8 | View a Site's Details From the Map | 3 |
| US 2.0.9 | Upload a GPX Track of a Site Visit | 5 |
| US 2.0.10 | Add links to Site Page | 1 |
| US 3.0.3 | Export all digital files from SIR-SAPAA | 8 |
| US 4.0.6 | Demote Photo Identifier to optional field | 1 |
| US 5.0.2 | Reset a Forgotten Password | 2 |
| US 5.0.5 | Request Access During Email Sign-Up | 8 |
| US 5.0.6 | Complete an Access Request With Google or Microsoft | 5 |
| US 5.0.7 | Review and Decide Access Requests | 8 |
| US 5.0.8 | Manage Access Terms | 5 |
| US 5.0.9 | View My Access-Request Status | 3 |
| US 6.0.1 | Store Each Site's Geometry From the Shared Source | 5 |
| US 7.0.7 | Hide Fields on a SIR Before Export | 5 |
| US 8.0.2 | Add a site that is not in the government data | 2 |
| US 8.0.3 | Upload a GeoJSON site boundary | 5 |
| US 8.0.6 | Record fixed site assets | 3 |
| US 10.0.1 | Standing work order | 3 |
| US 10.0.2 | Report a site condition with a pin and photo | 5 |
| US 10.0.3 | Review site conditions | 3 |
| US 10.0.4 | Create a work order | 3 |
| US 10.0.5 | Combine nearby conditions into one work order | 5 |
| US 11.0.3 | Clock in and out on a work order | 5 |
| US 13.0.1 | Volunteer hours report | 3 |

### Should Have

*15 stories, 75 story points.*

| ID | Story | Points |
|---|---|---|
| US 1.0.3 | Show history of Site Inspections on a Steward's Profile | 2 |
| US 2.0.1 | View Sites and Past Visits on an Interactive Map | 8 |
| US 2.0.3 | Deactivate and Reactivate a Site | 3 |
| US 2.0.6 | Search and Filter Sites by County on the Map | 5 |
| US 3.0.2 | Steward Designation | 5 |
| US 4.0.2 | Offline and Online Map Layers | 13 |
| US 4.0.4 | Edit My Previous Inspections | 5 |
| US 5.0.4 | Sign Out Properly | 2 |
| US 7.0.5 | Delete an Image and Clean Up After It | 5 |
| US 7.0.6 | Export More Than 50 Site Inspection Reports | 5 |
| US 7.0.8 | Delete a Site Inspection Report | 5 |
| US 1.0.6 | Select and Edit Skills and Focus Areas | 2 |
| US 2.0.14 | Color Map Sites by Type | 2 |
| US 6.0.2 | Read SAPAA Data Through the API With a Personal Access Token | 8 |
| US 6.0.3 | Read SAPAA Data From a Command-Line Tool | 5 |

### Could Have

*5 stories, 23 story points.*

| ID | Story | Points |
|---|---|---|
| US 1.0.5 | Earn Points for Inspection Activity | 5 |
| US 2.0.12 | Score a Site for To-Visit Priority | 8 |
| US 2.0.13 | Flag Site Points That Are a Year Old | 3 |
| US 7.0.1 | Let Stewards Export Their Own Reports | 2 |
| US 7.0.3 | See All Inspections in One View | 5 |

### Won't Have

*6 stories, 28 story points.*

| ID | Story | Points |
|---|---|---|
| US 7.0.4 | Compare One Question Across Years | 5 |
| US 7.0.9 | Record Audio During a Site Inspection | 5 |
| US 4.0.5 | iNaturalist integration | 5 |
| US 2.0.11 | Show Safety Information for a Site | 5 |
| US 4.0.7 | Show the Top iNaturalist Observations for a Site | 5 |
| US 3.0.4 | Add a Steward Without an Account | 3 |
