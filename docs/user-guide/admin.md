# Admin guide

This guide tells a SAPAA admin how to manage accounts, sites, reports, photos and exports in the web app.
An admin can do all the steward tasks too. For those tasks, see the steward guide.

## Before you start

* You must have an **Admin** account. Only an admin can give the admin role to an account.
* Sign in to the web app. The app opens the **Sites** tab.
* Most admin tools are on the same screens that a steward uses. An admin sees more buttons on these screens.
* Two tools (the inspection form editor and the dashboard) open the classic view.

## What an admin sees in addition to a steward

| Screen | Steward | Admin |
| --- | --- | --- |
| Tab bar | **Sites**, **Reports**, **Work**, **Photos**, **You** | Also **Manage** |
| Sites list | Search, filters, list and map | Also the admin bar: **Add site**, **Inactive**, **Archived**, **PDF of N**, **Upload KML/KMZ** and **More admin tools** (...) |
| Site page | **Start inspection**, photos, map | Also **Assign steward** (or **Change steward**), **Manage**, and **Score site** for the to-visit priority |
| Report page | **Edit report** and **Export PDF** for own reports | Also **Manage** for all reports |
| Reports tab | Reports | Also **Archived** |
| Photo viewer | **Edit photo details** for own photos | Also **Delete photo** for all photos |
| Settings | Account and help | - |
| Manage | Admin tools | Accounts, People, Membership settings, Certificate reviews, Organization tools and API tokens |

![Sites list for an admin. The admin bar under the search shows Add site, Inactive, Archived, PDF of 37, Upload KML/KMZ and a More button. The screenshot predates the Work and Manage tabs.](../images/user-guide/admin/01-sites-admin-bar.png)

### Open the Manage page

1. Select **Manage** in the tab bar.
2. The page has these links:
   * **Accounts**. Roles, passwords and rejected requests.
   * **People**. Member numbers and duplicate people. It shows how many logins wait for approval. See [People and member numbers](#people-and-member-numbers).
   * **Membership settings**. Levels, custom fields and groups. See [Membership settings](#membership-settings).
   * **Organization tools**. Sites, conditions and work orders for the proof of concept.
   * **API tokens**. Read-only data access for outside groups.
   * **Access terms**, **Inspection form editor** and **Dashboard**. These open the classic views.

![The Manage page. The People and accounts group shows Accounts and approvals with 2 people waiting for approval.](../images/user-guide/admin/02-settings-admin-tools.png)

## Accounts

A new person signs up on the **Create Account** page. The app tells them that an admin must approve the account.
They cannot use the app until you approve them.

![The message that a new user sees after sign-up: One more step to go. It shows three steps: Account created, Verify your email and Admin approval.](../images/user-guide/admin/03-signup-waiting.png)

### Approve a new account

1. Select **Manage**, then **Accounts**. The **Accounts** page opens.
2. Select **Waiting**. The list shows only the accounts that wait for approval.
3. Find the account. To find it fast, type the email in **Search by email**.
4. To read the request first, select the person. **Edit account** shows the **Access request**: the full name,
   email, phone, reason, other details, when they asked, the two terms they accepted and the decision so far.
5. Select **Approve**.

The app shows "... approved. If they have not verified their email yet, they need the link from their inbox first." The account moves to **Approved**. The request records
your email and the time of the decision.

![Accounts page with the Waiting filter. One account shows Steward, Waiting for approval and an Approve button.](../images/user-guide/admin/04-accounts-waiting.png)

![Accounts page after the approval. The Waiting count is 0 and a message says that the account is approved.](../images/user-guide/admin/05-account-approved.png)

### Reject an account

1. On **Accounts**, select the person to open **Edit account**.
2. Turn on **Rejected**, below **Approved**.
3. Select **Save account**. The person can still sign in and use **Check status** to see the decision.

The account moves to **Rejected**. Select **Rejected** at the top of **Accounts** to list every rejected account.
To change the decision, find the person under **People**, turn on **Approved**, and save. If you turn off both
**Approved** and **Rejected** and save, the account and its request go back to **Waiting**.

On the classic Account Management page, open the account, select **Rejected**, and save. **Filter** has a
**Rejected Users** choice.

### Find the member number for an account

On **Accounts**, enter the login email in **Search by email**. The matching row shows the
**Member number** below the email. If the account has no saved number, the row says
**No member number**. If the number could not load, the row says **Member number unavailable**.

### Open the person profile of an account

1. On the **Accounts** page, select the account to open **Edit account**.
2. In **Person profile**, select **Open person profile**.

The person sheet opens on the **People** page with the current saved values. An admin, and so a
Super-User, can change the details on the **Profile** tab and select **Save changes**. The link
opens the person that the login belongs to, so an account does not show another person. If the account has no linked person, the sheet
says "This account has no linked person." and shows no link.

The account approval and the membership status stay separate. The profile link only opens the
person record; it does not change the account decision.

### Change the role of an account

1. On the **Accounts** page, select the account.
2. In **Edit account**, select **Steward** or **Admin** in **Role**.
3. To block access to the application, turn off **Approved**.
4. To set a new password, type it in **New password**, then type it again. Leave it blank to keep the current password.
5. Select **Save account**.

> **Caution:** If you change your own role to **Steward**, you lose your admin access.
> The app shows "This removes your own admin access." You cannot delete your own account.

![Edit account sheet. It shows the Email field, the Role switch set to Admin, the Approved toggle, the New password field, Save account and Delete account.](../images/user-guide/admin/06-edit-account-role.png)

### Add an account yourself

1. On the **Accounts** page, select **Add person**.
2. Type the **Email** and a **Password** (at least 6 characters).
3. Select the **Role**.
4. Keep **Approved** on if the person can sign in at once.
5. Select **Add person**.

### Delete an account

1. Select the account.
2. Select **Delete account**.
3. Read the message. Reports that the person filed stay on their sites.
4. Select **Delete account** to confirm, or **Cancel**.

> **Tip:** If a volunteer has a second account that they no longer use, do not delete it. Merge it
> into their person on the **People** page. Their reports from that account then stay with them.

## Access terms

The sign-up and access-request forms show the active terms. An email applicant accepts them on
the sign-up form. The request reaches the review list after the applicant verifies the email
address and the app sends the request. If you publish new terms before that request is saved,
the applicant must accept the new version.

See the [access-terms contract](../proposed-access-terms-contract.md) for the required database functions.

1. Open **Manage**, then select **Access terms**.
2. Edit both terms. Neither term can be empty.
3. Select **Save terms**. The page says when the terms were saved, and shows your name or email
   and the save time under **Updated by** and **Updated at**.

If another admin changes the terms first, the page asks you to reload. It also asks you to reload
when it cannot confirm the result of a save. After reload, check the current terms before you edit
them again.

## People and member numbers

A **person** is one volunteer. A **login** is one email that can sign in. One person can have
several logins, for example a work email and a Gmail. Every login of a person opens the same
profile. Each person has a member number, for example `SAPAA-000123`. It never changes, even when
the name or the email changes.

A Person can be one individual, one household (a family) or one organization. A Person can have
no login, for example a member who moved away or died.

The design is in [Person Management](../person-management.md).

Frank's supplied transcript asks for one People screen that also handles login approvals. PR #520
adds **Logins waiting for approval** at the top of **People**, with **Approve** and **Open person**.
To reject a request or change a role, use **Accounts**. Follow the steps for the current screen below. The [source review](../poc-client-requirements.md#what-does-not-match-the-app)
records the remaining work.

### Find a person

1. Select **Manage** in the tab bar.
2. Select **People**.
3. Type a name, an email or a member number in **Search by name, email or member number**.
4. Select the person. The person sheet opens.

The list shows active people. To see merged people too, turn on **Show merged**. To narrow the
list, use the filters: type, level, membership state (including **Pending**), **No login** and
**Profile incomplete**. The state **Active (current, due soon, overdue, lifetime or waived)** shows
the members in those states. Pending, lapsed and no membership are not active. A row can show a **Super-User** badge and a **Profile incomplete** chip.

The person sheet has seven tabs: **Overview**, **Profile**, **Membership**, **Notes**,
**Logins & access**, **Branches** and **History**. **Overview** shows the member number, the type,
the membership state and how many reports, steward sites, points and terms acceptances the person
has.

### Fill in a profile that is incomplete

Frank's Annex lists the details that a complete member record has: the type, the membership level,
the membership expiry (or Waived, or a level that never expires), the first and last name (a
household or organization needs only its name), an email, the street address and city, and this
year's terms. The emergency contact is optional.

1. On the **People** page, select **Profile incomplete** in the filters, or the
   **Profile incomplete** tile.
2. Open a person. The **Profile incomplete** panel says what is missing, for example
   "Missing: Email, Street address."
3. Select **Open Profile** or **Open Membership**, fill in what you know, and save.

A new person still needs only a name, because many old records are incomplete. The member sees the
same list on their own page and can fill in their own details.

### Add a new person

Use this for a new member, a household or an organization. Use it also for someone who will never
sign in, for example a member who moved away or died, so that you can give them their old reports.

1. On the **People** page, select **New person**.
2. Pick the type: **Individual**, **Household** or **Organization**.
3. Type the name. You can type an email.
4. Type a **Reason**, for example "Member since 1998, moved to BC, has paper reports".
5. Read **Possible matches**. The app lists people with the same name or email.
6. If one of them is the same Person, open it instead. If not, select **Create**.

The new Person gets a member number and has no login. When the person signs up later, merge the new
login's person into this one.

### Edit the details of a person

1. Open the person. Select the **Profile** tab.
2. Change the names, pronouns, preferred login, emails, phones, address, nearest leap year,
   biography, photo or emergency contact.
3. In the emails and phones lists, mark one as **Primary**.
4. Select **Save**.

The biography is at most 500 characters. A photo must be JPEG, PNG or WebP, at most 5 MB. Only an
admin can change the type of a Person. The member also sees emails and phones in the members
roster, but never the address or the emergency contact.

### Set the membership and its expiry

1. Open the person. Select the **Membership** tab.
2. Pick the **Membership type**. The list has the levels from
   [Membership settings](#membership-settings). At first they are Paid annual, In-kind annual,
   Lifetime, and under **GoA and Guest**, GoA staff and Invited guest.
3. Pick the **Membership expires** date, or turn on **Waived**. You can pick any date, for example
   time that the board approved pro bono. A level that never expires has no date.
4. Type a **Reason** if you want. It is optional and is saved in History.
5. Select **Save membership**.

The state chip then says **Pending** (waiting for approval), **Current**, **Due soon** (within 30
days), **Overdue**, **Lapsed** (expired more than the level's grace days ago), **Waived**,
**Lifetime** or **No membership**. A lapsed member keeps their access to the app. The tab also
shows **Member since** (the month of the person's first level) and **Level changed**.

Every change of level, expiry or waiver is listed in **History** as "Changed the membership", with
the old and new values. It cannot be undone there. To go back, set the old values again.

The app does not take payments. After the member pays, select **Renew**. The button names the new
date, for example **Renew to Dec 31, 2027**:

* A **calendar-year** level (the five levels from Frank's table) ends on December 31. A membership
  that has not expired, or is inside its grace days, moves to December 31 of the next year. A new
  or lapsed membership ends on December 31 of this year, or of next year when you renew on or after
  July 1.
* A level that renews **every N months** adds the months to today or the current expiry, whichever
  is later.

**Renew** shows only when the level renews, the membership is not waived and there are no unsaved
changes.

### Approve a new membership

Every level from Frank's table needs approval. A person who gets such a level shows as **Pending**
until an admin approves the membership. Approving needs this year's terms.

1. On the **People** page, select the **Pending approval** tile, or the **Pending** tab under the
   tiles.
2. Open the person. Select the **Membership** tab.
3. If this year's terms are not recorded, record them first (see
   [Record a terms acceptance](#record-a-terms-acceptance)), or wait until the member accepts them.
4. Type a **Note** if you want, and select **Approve membership**.

The person is no longer Pending, and **History** lists the approval. People who had a level before
November 9, 2026 were approved when the change was installed. If you remove a person's membership
and later give them a level again, they are Pending again and need a new approval. A change from
one level to another keeps the approval.

> **Note:** A government official or an invited guest still signs up and asks for access like a
> member. After you approve the access request, set their membership type to **GoA staff** or
> **Invited guest**.

### Record a terms acceptance

A member accepts the terms and conditions once a year on their profile. If they agreed on paper or
by email, record it for them.

1. Open the person. Select the **Membership** tab.
2. Under **Terms**, select **Record acceptance** for this year.

The list shows each year that the person accepted, with the date. A second acceptance for the same
year changes nothing.

### Branch a new Person

Use this when a household or organization splits, for example when a child gets their own
membership or starts to send their own reports.

1. Open the household or organization. Select the **Branches** tab.
2. Select **Branch a new Person**.
3. Type the name and pick the type of the new Person.
4. Pick the logins that move to the new Person. You can pick none.
5. Type a **Reason** and select **Branch**.

The new Person gets its own member number and shows "Branched from" the household. The picked
logins and their reports move. Steward sites, contact details, membership and points stay with the
household. To reverse it, undo the branch in **History**.

### Read the logins of a person

The person sheet shows the **Member number**, **Contact email**, **Reports**, **Activity points**,
**Steward of**, **Skills** and **Focus areas**. Under **Logins** it lists each email that can sign
in, with:

* **Primary** on the main login.
* **Approved** or **Waiting for approval**.
* **Admin** or **Steward**, and the date of the last sign-in.

Approval and role belong to each login, not to the person. To change them, use the
[Accounts](#accounts) page. The tab also shows the **SIR-SAPAA role**: Member,
Administrator or Super-User.

### Read activity points

The person sheet shows the **Activity points** of one person. The server calculates the points
when the sheet opens. It does not store a balance. To compare people, open each person sheet.
There is no leaderboard and no master gamification dashboard.

The **Dashboard** in the admin tools shows the counts of inspection reports, not the points. It
has the total reports, the naturalness distribution, the top sites and the Active SIR summary by
site, by steward name and by visit reason, with a date range.

No export contains the activity points. The People CSV, the site report files, the PDFs and the
all-files ZIP have no points column. Only the signed-in member can read their own points from the
profile API.

See [Activity points and the gamification questions](activity-points.md).

### Make a Super-User

A Super-User is an administrator who can also merge people, undo a merge, and make or remove other
Super-Users. Frank's "Uber-User" is the Super-User.

1. Open the person. The person needs a login that is an approved admin. Give the admin role on the
   [Accounts](#accounts) page first.
2. Select the **Logins & access** tab.
3. Under **Super-User**, select **Make Super-User**, type a **Reason** and confirm.

To take it away, select **Remove Super-User**. Only a Super-User sees these buttons. While no one is
a Super-User, any administrator can make the first one. Make at least one Super-User after the
change is installed, so that someone can merge.

> **Note:** For now any approved admin can still give the admin role on the Accounts page.

### Check possible duplicates

The **Possible duplicates** list shows pairs of people who may be the same volunteer, with the
reason, for example "Same name" or "Same contact email". The app only suggests. It never merges
people on its own.

1. Select **Review** on a pair.
2. Check their emails, sites and reports.
3. Merge them only if they are the same human. If they are two people, do nothing. They stay two
   people.

> **Caution:** Two people can have the same name. A father and his son, both called Chris Lammer,
> are two people. Do not merge them. Ask the volunteer by email or phone if you are not sure.

### Merge two people

Merge when one volunteer has two records, for example after they signed up again with a new email.
Only a Super-User can merge. Other admins see "Only a Super-User can merge people."

1. Open the person to keep. Usually this is the person with the email that the volunteer uses now.
2. Select **Merge another person into this one**.
3. In **Find the other person**, search for the other record and select it.
4. Read **What moves**: the logins, reports, steward sites and activity points. To keep the other
   record instead, select **Keep ... instead**.
5. Under **Choose the details to keep**, pick the value that stays for each detail that differs,
   for example the name, the address or the membership. The kept record's value is picked first.
   **Keep all of ...** and **Take all of ...** pick every row at once. A detail that only one record
   has is always kept.
6. Type a **Reason**, for example "Same volunteer, confirmed by phone on November 8".
7. Type `MERGE` in **Type MERGE to confirm**.
8. Select **Merge**.

After the merge:

* All logins of the other record sign in to the kept person.
* Their reports, steward sites and points show on the kept person.
* The details you picked are on the kept person. Blank details are filled from the other record.
* Skills and focus areas are added. The contact email moves only if the kept person has none, or
  if you picked the other person's contact email.
* The other record is not deleted. It shows "Merged into" with the kept person, and it is
  read-only.

### Undo a change

Use this when a merge, a login move or a report assignment was wrong.

1. Open the person. Go to **History**.
2. Select **Undo** on the change.
3. Type a **Reason**.
4. Select **Undo change**.

Only what the change moved goes back. The details you picked in a merge go back too. If a later
change touched the same people, undo the later change first. An undo cannot be undone. To do the
change again, do it again. Only a Super-User can undo a merge. A membership change and a
Super-User change cannot be undone from History.

### Move a login to a new person

Use this when one login of a person belongs to someone else, for example when a father and his son
were merged by mistake long ago.

1. Open the person. The person must have two or more logins.
2. Under **Logins**, select **Move to a new person** on the login.
3. Type the **New person's name** (1 to 29 characters) and a **Reason**.
4. Select **Move login**.

The app makes a new person with its own member number. The login and its reports go to the new
person. Steward sites, contact details, skills and points stay with the old person.

### Give old reports by typed email

Some older reports have an email typed in question 11 but no account. You can give them to a
person.

1. Open the person.
2. Select **Give reports by typed email**.
3. Type the email in **Email typed on the reports** and select **Check**. The app shows how many
   reports have this email and no account.
4. Type a **Reason**.
5. Select **Give N reports**.

The reports go to the main login of the person. Do this once for each email that the volunteer
typed. A person with no login also gets the reports. They are credited to the person.

### Give old reports by typed name

Some older reports have no account and no email, but the steward typed their name in question 12.

1. Open the person.
2. Select **Give reports by typed name**.
3. Type the name as the steward typed it, and select **Check**. Upper and lower case and extra
   spaces do not matter. The app shows how many reports match.
4. Type a **Reason**.
5. Select **Give N reports**.

> **Caution:** Two people can have the same name. Check the count before you confirm. If it was
> wrong, undo it in **History**.

### Export the members roster

The Alberta Societies Act says that members may inspect the list of members. The export replaces
the membership spreadsheet.

1. On the **People** page, select **Export roster CSV**.
2. Open the file in a spreadsheet.

The file has one row for each active person: member number, type, names, primary email, primary
phone, address, membership type, next pay or waived, this year's terms (Y or N) and the number of
logins. It has personal details. Store it safely and do not share it outside the board.

Members see a shorter roster in the app. See
[My details and the members roster](my-details-and-members.md).

### Read the history

The **History** of a person lists every new person, branch, merge, undo, login move, report
assignment, membership change ("Changed the membership") and Super-User change ("Changed Super-User
access"). Each entry
shows what changed, the reason, the admin and the date. An undone change shows **Undone**. The
admin is named as a person with a member number, for example "Jane Doe · SAPAA-000123". When the
admin's login has no person, History says "Someone without a person record". It never shows the
login email.

### Read the membership dashboard

**Membership at a glance** is at the top of the **People** page. It has the tiles **Active
members**, **Due soon**, **Overdue**, **Lapsed**, **Pending approval**, **New this month**,
**No terms this year** and **Profile incomplete**. **Active members** counts the people who are
current, due soon, overdue, lifetime or waived.

* Select a tile to filter the list to those people. Select it again to clear the filter.
* **By level** shows how many people have each level. Select a level in the legend to filter by it.

### Follow up on renewals

**Renewal follow-up** is under the tiles.

1. Pick **Due soon** (due in the next 30 days), **Lapsed** or **Pending** (waiting for approval).
2. Read the list: name, email and due date. Select a name to open the person.
3. Select **Copy emails**. The emails of the list are copied, so you can paste them into an email.

**Copy emails** is off when no one in the list has an email. If the browser does not allow the copy,
the page says so; select the emails in the list and copy them by hand.

### Save a set of filters as a view

1. Set the filters, for example level **Paid annual** and state **Due soon**.
2. Under the filters, select **Save view**, type a **View name** and select **Save**.
3. Later, select the view's name to set the same filters again. Select it again to clear them.
   Select **Delete view** (the X next to the name) to remove it.

Views are kept in this browser only. Another computer or another admin does not see them. If the
browser does not allow storage, the page says so.

### Change many people at once

1. On the **People** page, select **Select**. Each row gets a checkbox, and an action bar shows how
   many people are selected.
2. Check the people. Use the filters first to find them.
3. Pick an action:
    * **Set level**: a level, and an optional **Membership expires** date. Leave the date empty to
      keep each person's date or to let the level decide.
    * **Renew**: each expiry moves forward by the rule of that person's level (see
      [Set the membership and its expiry](#set-the-membership-and-its-expiry)).
    * **Add to group** or **Remove from group**: a group, and an optional **Role** when you add.
      These are hidden while groups are switched off (2026).
    * **Record terms**: a **Year**. This current admin action records acceptance. Frank's later
      transcript asks for a member click each year; whether admin recording remains is an
      [open decision](../poc-client-requirements.md#source-conflicts-and-open-decisions).
    * **Export selected**: a CSV file of the checked people.
4. Select the action's button in the dialog, for example **Set level**. The app changes each person on their own. If some people could not be changed, the
   dialog lists them with the reason and stays open.
5. To leave Select mode, select **Done selecting**.

You can change at most 500 people at once. Each change of level or expiry is listed in that
person's History.

### Import people from a CSV file

Use this to bring in a membership spreadsheet. Save it as CSV, with the column names in the first
row. The file can have up to 2000 rows and 2 MB. Nothing is saved until the last step.

1. On the **People** page, select **Import CSV**.
2. **Choose a file.** Pick the CSV file. The app reads it.
3. **Match the columns.** For each column, pick where it goes: Name shown, First name, Last name,
   email, phone, Type of person, Membership level, Membership expires (the expiry date), address
   parts, Pronouns, Biography, **Area or organization**, **Comment (saved as a private note)**,
   **Membership year YYYY**, a custom field, or **Skip this column**. Columns the app recognised show
   **Detected**. At least one column must go to a name. Select **Preview rows**.
4. **Check the rows.** The app shows how many rows it will create, update and skip. Each row shows
   its problems and its possible duplicates (same name or email). For each row, pick:
    * **Create**: a new Person;
    * **Update existing**: pick the Person to update (only when the row has a possible duplicate);
    * **Skip**.

    When a row matches more than one person, for example one by email and another by name, the app
    does not pick one. Select **Update existing**, then pick the person in **Choose the person**.
    **Import** stays off until every such row has a person. An email that another row of the file
    also has (for example two members of a family) is only a warning, "Same email as row N in this
    file. Check that they are different people." The row can still be imported. A row with a
    problem is skipped. **Skip all possible duplicates** skips every row that has one.
5. Select **Import N people**.
6. **Import finished.** Read how many people were created and updated, and the rows that failed.
   Select **Done**.

Each new Person gets a member number, and its History says "Imported from" and the file name. An
update adds a new email as a non-primary email. To check a large file, try a few rows first.

### Import Frank's mailing list

SAPAA's current member records are a mailing-list spreadsheet with the columns LAST NAME,
FIRST NAME, E-MAIL, AREA/ORG, one column for each year (for example 2025 and 2026), and Comments.

1. Open the spreadsheet. Save it as CSV (File > Save as > CSV). Keep the first row with the column
   names.
2. On the **People** page, select **Import CSV**, then pick the file.
3. In **Match the columns**, check what the app detected:
    * LAST NAME goes to **Last name**, FIRST NAME to **First name** and E-MAIL to **Email**.
    * AREA/ORG goes to **Area or organization**, an admin-only field.
    * Each year column, for example 2026, goes to **Membership year 2026**. Only a column named
      exactly like a year from 2000 to 2100 is a year column.
    * Comments goes to **Comment (saved as a private note)**.
4. Select **Preview rows**. Each row lists its effects:
    * A year cell with "y", "yes", "paid" or "x" (any case) gives the level Paid annual and an
      expiry of December 31 of that year. When several years are marked, the latest year wins.
      If a level column is also matched, that level is used instead.
    * A year cell with other text, for example "(Board)", sets the expiry to December 31 of that
      year, does not set a level, and adds a note "2026: (Board)".
    * An empty year cell does nothing.
    * A Comments cell becomes a private note "Imported comment: ...".
    * Names stay as typed. A name in capital letters stays in capital letters; correct it later on
      the Profile tab if you want.
5. Decide **Create**, **Update existing** or **Skip** for each row, as in
   [Import people from a CSV file](#import-people-from-a-csv-file).
6. Select **Import N people**.

Then check the new people: filter by **Pending approval** and **Profile incomplete**. Most imported
people have no address and no terms for this year yet. The spreadsheet has personal details. Delete
the CSV copy from your computer when you are done.

### Export people

On the **People** page, select **Export all**. The CSV file has one row for each person, with the
member number, the details, the membership level and state, **Member since**, the groups, the
number of logins and one column for each custom field. To export
only some people, use **Export selected** in Select mode.

The file opens in a spreadsheet. You can use its supported columns as a starting point for an
import. Check **Match the columns** and the preview before you save. The importer does not restore
every exported field: member number, nickname, other names/emails, waiver, terms state, groups,
and login count have no matching built-in import target. An export is not a full backup.
The file has personal details. Store it safely.

### Keep notes on a person

1. Open the person. Select the **Notes** tab.
2. Type the note in **New note** (at most 2000 characters) and select **Add note**.
3. To change a note, select **Pin note** (pinned notes show first), **Edit note** or **Delete note**.

Only admins read notes. The person and other members never see them. Each note shows the admin
and the date. A merged person cannot get new notes.

### Fill in More details

**More details** are the custom fields from [Membership settings](#membership-settings).

1. Open the person. Select the **Profile** tab.
2. Scroll to **More details**. Fill in the fields. A field shows only when it applies to this kind
   of person (individual, household or organization).
3. Select **Save details**. Only the fields you changed are saved.

A required field must be filled in. If a value is not valid, the app names the field and saves
nothing.

## Membership settings

Membership settings set what membership means in SAPAA: the levels, the custom fields and the
groups. Only admins can open it.

1. Select **Manage**.
2. Select **Membership settings**. You can also select **Membership settings**
   at the top of the **People** page.

The page has three tabs: **Levels**, **Custom fields** and **Groups**. For 2026 SAPAA does not use
groups, so the **Groups** tab is hidden (Frank, November 9, 2026). The groups that exist are kept.

### Levels

A level is a kind of membership, for example Paid annual or Lifetime.

1. On the **Levels** tab, select **New level**, or select **Edit** on a level.
2. Fill in:
    * **Name**, at most 60 characters. The **Code** is made from the name. It never changes after
      Save, because files and reports use it.
    * **Description**, at most 500 characters.
    * **Colour**: Forest, Sage, Honey, Clay, Sky or Stone. The colour shows as a dot next to the
      level name.
    * **When it ends**: **Calendar year** (every membership ends on December 31), **Every N
      months** (then **Renews every (months)**, from 1 to 120), or **Never expires**, for a
      lifetime membership.
    * **Grace period (days)**, from 0 to 365: the number of days after the end date before the
      membership lapses.
    * **Needs approval**: a new member shows as **Pending** until an admin approves them. Also
      **Shown in the members roster** and **Active**.
3. Read the preview, then select **Save**.

To change the order, use **Move up** and **Move down**. The order is the order of the lists.

You can delete only a level that no one has. If people have it, turn off **Active** instead. People
who have an inactive level keep it, but no one new can get it.

### Custom fields

A custom field keeps one more detail about each person, for example a certification.

1. On the **Custom fields** tab, select **New field**, or **Edit** on a field.
2. Fill in:
    * **Label**, at most 80 characters. The **Key** is made from the label and never changes after
      Save. Imports and exports use it.
    * **Help text**, a short line under the field.
    * **Type of answer**: Short text, Long text, Number, Date, Single choice, Multiple choice,
      Yes or no, Web link, Email address or Phone number. A choice needs 1 to 50 options, each different.
    * **Let people answer "Other"**, for a single or multiple choice. It adds an Other choice with a
      text box, up to 80 characters, saved as "Other: their text".
    * **Who sees it**: **Admin only**, **The person and admins**, or **Every member** (also in the
      members roster).
    * **Required**: an admin must fill it in.
    * **Members can edit it**: the person changes it in Edit my details. Turn on a visibility other
      than Admin only first.
    * **Applies to**: every kind of person, or only individuals, households or organizations.
3. Read the preview, then select **Save**.

Use **Move up** and **Move down** to change the order. **Archive** hides a field but keeps its
values. Turn on **Show archived fields** to see them and **Restore** one.

Frank asked for three fields that members fill in and admins can update: **Important to me**,
**Volunteer interests** and **Certificates** (admins update these once a year). Each allows Other.
**Area or organization** is admin only; the mailing-list import fills it.

### Groups

> **Note:** The Groups tab is hidden for 2026. These steps apply when SAPAA turns groups on again.

A group is a committee, a team, an interest group, a household or another group. A person can be in
many groups, each with a role such as Chair.

1. On the **Groups** tab, select **New group**, or **Edit** on a group.
2. Type the **Name** (at most 80 characters), pick the **Kind of group**, and type a
   **Description**.
3. Turn **Visible to members** on or off. A hidden group never shows to members, on their card or
   in the roster.
4. Select **Save**.

To change the members, select **Members** on the group:

1. In **Find a person to add**, type a name or a member number.
2. Type a **Role** if you want, for example Chair or Treasurer.
3. Select the person to add them.
4. To change a role, edit it and select **Save role**. To remove a person, select **Remove** next
   to the name.

**Archive** keeps the group and its members but no one can be added. **Restore** brings it back.

## Site admin tools

### Add a site

To add land outside the provincial dataset and link it to an organization, follow
[Add a site in the Proof of Concept Guide](proof-of-concept.md#add-a-site).

1. On the **Sites** tab, select **Add site**.
2. Type the **Site name**. The app suggests names from the SAPAA map. If a site with the same name exists, the app shows a warning.
3. Optional: Select a **County**.
4. Optional: In **Protected area**, search by name, FID or type. This links the site to its boundary on the map.
5. Optional: Under **About this area**, enter a description, add highlights, and enter the source name, link, and date it was checked.
6. Select **Add site**.

A new site is active and has no steward. The app opens the new site page. If you leave
**About this area** blank, the page shows the bundled content or the default SAPAA card.

![Add a site sheet with Site name Docs Test Site, County Strathcona and an empty Protected area field.](../images/user-guide/admin/07-add-site.png)

### Open the Manage menu of a site

1. Open the site page.
2. Select **Manage** at the top of the page.

The **Manage site** menu has these items:

* **Edit site**: name, county, protected area, About this area, and active status.
* **Links and visibility**: what stewards see on the site page.
* **Steward**: the steward of the site.
* **Boundary colour**: the colour of the area outline on the map.
* **Export PDF**, **Download CSV** and **Download JSON**: the reports of this site.
* **Data quality**: reports that do not have all the data.
* **Archive site**.

![Manage site menu with Edit site, Links and visibility, Steward, Boundary colour, Export PDF, Download CSV, Download JSON, Data quality and Archive site.](../images/user-guide/admin/08-manage-site-menu.png)

### Edit a site

1. Select **Manage**, then **Edit site**.
2. Change the **Site name**, **County**, **Protected area**, or **Active** setting.
3. Under **About this area**, edit the description, highlights, or source details. The first edit starts with the information already shown on the site page.
4. Select **Save site**. The form saves **About this area** when its content changes. To remove the description from the site page, clear **Description** and save.

If the save fails, the form shows an error and keeps your entries so you can correct them or try again.

> **Note:** The site name is also the web address of the site page. Links to the old name stop working.

### Assign a steward to a site

1. On the site page, select **Assign steward** (or **Change steward**). You can also select **Manage**, then **Steward**.
2. Type part of the name in **Search people by name**.
3. Select **Assign** next to the person.

The app shows "... is now the steward." A site has one steward. A new steward replaces the old one.

![Steward sheet. The search field contains the letter a and the list shows people with an Assign link next to each name.](../images/user-guide/admin/09-assign-steward.png)

### Show or hide fields on the site page

1. Select **Manage**, then **Links and visibility**.
2. Turn each item on or off: **SAPAA website**, **iNaturalist** and **Designated steward**.
3. Change a link address if necessary.
4. Select **Save site page**.

Hidden items stay saved. Admins always see the steward. Open **Links and visibility** again
to see the saved links and visibility settings.

Clicking outside **Links and visibility** leaves the form open. If you select **Cancel** or
**Close**, or press Escape after making changes, choose **Keep editing** or **Discard changes**.
If a save fails, the form shows an error and keeps your entries for another try.

![Links and visibility sheet with toggles for SAPAA website, iNaturalist and Designated steward, and a Save site page button.](../images/user-guide/admin/10-links-visibility.png)

### Set the boundary colour

1. Select **Manage**, then **Boundary colour**.
2. Select the **Outline colour** box and pick a colour.
3. Select one of these:
    * **Set for this site**: only this site.
    * **Set for every Natural Area** (or the type of the site): all areas of that type. A type colour replaces the colours of the single sites of that type.

![Boundary colour sheet for Beehive (NA) with the Outline colour box, Set for this site and Set for every Natural Area.](../images/user-guide/admin/11-boundary-colour.png)

### Upload site data (KML or KMZ)

Use this to add or update protected area boundaries.

1. On the **Sites** tab, select **Upload KML/KMZ**. You can also select **More admin tools** (...), then **Upload site data**. On the map, open a site under **No boundary yet** and select **Add boundary** to open the same upload form.
2. Select **Choose a file**, or drop the file in the box. The file must be KML or KMZ, up to 50 MB.
3. Wait for the result. The app updates the matching areas.

![Upload site data sheet with a Choose a file button and a drop zone.](../images/user-guide/admin/12-kml-upload.png)

### Score the to-visit priority

The to-visit priority tells stewards which sites need a visit first.

1. On the site page, select **Score site** (or **Edit scores**).
2. Pick a number from 0 (lowest) to 5 (highest) for each of **Abuses**, **Biological imperatives** and
   **Time since the last visit**. The form shows the total as you pick.
3. Select **Save scores**.

The page shows the total, for example "To-visit priority 12 of 15", and the three scores under it.

![Priority form on the site page with Abuses 3, Biological imperatives 4 and Time since the last visit 5, and the Save scores and Cancel buttons.](../images/user-guide/admin/13-priority-form.png)

### Make a site inactive, and make it active again

An inactive site is hidden from stewards. Admins can still see and open it.

1. Select **Manage**, then **Edit site**.
2. Turn off **Active**.
3. Select **Save site**. The site page shows an **Inactive** tag.

![Edit site sheet with the Active toggle off. The hint says Hidden from stewards. Admins still see it.](../images/user-guide/admin/14-edit-site-inactive.png)

To make the site active again:

1. On the **Sites** tab, select **Inactive**.
2. Select **Make active** next to the site.

![Inactive sites sheet with Docs Test Site and a Make active button.](../images/user-guide/admin/15-inactive-sites.png)

### Archive a site, and restore it

An archived site is hidden from every list, map and export. The app does not delete its reports, photos or steward.

1. Select **Manage**, then **Archive site**.
2. Read the counts of connected records.
3. Select **Archive site** to confirm, or **Cancel**.

![Archive Docs Test Site dialog with the counts: Inspection reports, Answers, Photos and Steward assignments, and Cancel and Archive site buttons.](../images/user-guide/admin/16-archive-site-dialog.png)

To restore a site:

1. On the **Sites** tab, select **Archived**.
2. Select **Restore** under the site.

![Archived sites sheet with Docs Test Site, the archive date, and Restore and Delete for good buttons.](../images/user-guide/admin/17-archived-sites.png)

### Delete a site for good

You can delete only an archived site.

1. On the **Sites** tab, select **Archived**.
2. Select **Delete for good** under the site.
3. Read **Records to delete** and **Records to keep**. The site, steward assignments, page fields and GPX track records are deleted. The proof of concept also deletes any site assets, work orders, reported conditions, time entries, assignments, work parties, roles, certificate requirements and sign-ups. Unshared condition and completion photos are also deleted. Inspection records stay in the database without the site link. Map boundaries stay on the map.
4. Select **Delete for good** to confirm, or **Cancel**.

If the app says photo cleanup is pending, open **Archived** and select **Retry photo cleanup**.
The site is already deleted. The retry removes up to 100 photos at a time; repeat if photos
remain pending. This button is available even when there are no archived sites. Photos that
another site still uses are kept, and their cleanup jobs are finished. The pending-cleanup
notice clears when the retry finishes all jobs. A failed or partial retry keeps the notice.
Archiving alone does not remove photos.

> **Warning:** You cannot undo this action.

![Delete Docs Test Site for good dialog with the counts of connected records, and Cancel and Delete for good buttons.](../images/user-guide/admin/18-delete-site-dialog.png)

## Report admin actions

1. Open a report. Use the **Reports** tab, or the report list on a site page.
2. Select **Manage** under the report.

The menu has these items:

* **Edit report** to correct typing errors and wrong answers.
* **Change report owner**: give the report to an approved account.
* **Disable report** (or **Enable report**): hide the report from stewards and from the site statistics.
* **Export PDF**: a PDF of this report only.
* **Archive report**.

![Report 2026-512 menu with controls to edit, change the owner, disable, export or archive the report.](../images/user-guide/admin/19-report-manage-menu.png)

### Give a report to another steward

1. Select **Manage**, then **Change report owner**.
2. Select the account in **New report owner**. The list shows only approved accounts.
3. Select **Save report owner**.

The new owner can edit the report and read its hidden answers and photos. The old owner loses owner access.
The answers and dates do not change.

> **Note:** Question Q11 is a contact email. A change to Q11 does not change the report owner.

![Change report owner sheet with user@example.com selected and a Save report owner button.](../images/user-guide/admin/20-change-report-owner.png)

### Archive a report

1. Select **Manage**, then **Archive report**.
2. Read the counts: **Answers kept** and **Photos kept**.
3. Select **Archive report** to confirm, or **Cancel**.

![Archive report 2026-512 dialog with Answers kept 4, Photos kept 0, and Cancel and Archive report buttons.](../images/user-guide/admin/21-archive-report-dialog.png)

### See, restore or delete archived reports

1. Select **Reports** in the tab bar.
2. Select **Archived** at the top of the page.
3. For a report, select **Restore** to put it back on its site.
4. To delete a report for good, select **Delete for good**. Read the counts, then confirm or select **Cancel**. You cannot undo this action.

![Archived reports sheet. It shows No archived reports, because the local data has no archived report.](../images/user-guide/admin/22-archived-reports.png)

## Photo admin actions

1. Select **Photos** in the tab bar, or open the photos of a site.
2. Select a photo. The photo viewer opens.
3. To change the caption, identifier, photographer or date, select **Edit photo details**, change the fields, then select **Save photo details**.
4. To delete the photo, select **Delete photo**. Then select **Delete photo** again to confirm, or **Cancel**.

> **Warning:** A deleted photo is removed from its report or site page, and the file is removed from storage. You cannot undo this action.

![Photo viewer with the caption, site, identifier, date and photographer, and the Edit photo details and Delete photo buttons.](../images/user-guide/admin/23-photo-admin-actions.png)

![Delete this photo dialog with Cancel and Delete photo buttons.](../images/user-guide/admin/24-delete-photo-dialog.png)

## Exports

### Export a PDF of a report or a site

1. Open the PDF dialog in one of these ways:
    * Report: select **Manage**, then **Export PDF**.
    * Site: select **Manage**, then **Export PDF**.
2. In **Quick options**, select the parts to include: **Score Summary**, **Cover Page**, **Include Images** and **Empty Answers**.
3. For a site export, use **Select Inspections** to choose the reports. Select **Deselect all** to start with an empty selection, then select at least one inspection to enable export.
4. Optional: Select **Advanced Options**. Set the **Sort Order** and the **Page Size**. In **Sections** and the question list, clear the sections and questions that you do not want in the PDF.
5. Scroll to **Export PDF** and select it.

The app makes the PDF in the background. When the dialog says **Your PDF is ready**, select
**Open PDF (opens in a new tab)**. You can also close the dialog and open the file later from
**Recent exports**.

If you change the export settings, select **Export PDF** again to make a PDF with those settings.

![Export PDF Report dialog for a single inspection with Quick options and the open Advanced Options: Sort order, Page size and Sections.](../images/user-guide/admin/25-export-pdf-advanced.png)

### Export a PDF of many sites (bulk SIR export)

1. On the **Sites** tab, use the search and filters to show the sites that you want.
2. Select **PDF of N**. N is the number of sites in the list.
3. In **Select sites**, select or clear sites. Use **Select all** and **Deselect all** if necessary.
4. Select the options, then select **Export PDF**.

The PDF includes sites with inspections that match the selection and date range. If none match,
the PDF has one page that explains the empty result.

> **Note:** A PDF of many sites can take a long time to make.

![Export PDF Report dialog for 39 of 39 sites, with Quick options and the Select sites list.](../images/user-guide/admin/26-bulk-pdf-dialog.png)

### Get an exported PDF

1. On the **Sites** tab, select **More admin tools** (...).
2. Select **Recent exports**. The sheet shows your last 20 PDF exports.
3. Wait until the export shows **Open PDF (opens in a new tab)**. While the app makes the file, it shows **Making**.
4. Select the link. Close the PDF tab to return to the app and its current selection.
5. If the PDF tab reports a file error, follow the instructions in that tab. Open the link again
   from the app to get a fresh signed URL.

### Export one report as a steward does

A steward can export a PDF of a report that they submitted. An admin can do this for all reports.

1. Open the report.
2. Select **Export PDF** under **View site page**.
3. Wait until **Your PDF is ready** appears, then select **Open PDF (opens in a new tab)**.

![Report page. The Export PDF button shows Preparing... while the app makes the file.](../images/user-guide/admin/28-report-export-preparing.png)

### Export all files

This export puts all stored images, GPX tracks and finished PDF exports in one ZIP file, for backup.
It is in **System settings** on the **Manage** page. Only an admin sees it. Since November 20,
2026 (#531), it is no longer on the classic dashboard.

1. Select **Manage** in the tab bar.
2. In **System settings**, under **Export all files**, select **Export all files**.
3. Keep the page open. The button shows **Preparing the ZIP...**. This can take some minutes.
4. When the ZIP is ready, select **Download the ZIP**.

> **Note:** The ZIP file can be very large. Download it only when you need a backup.

![The Export all files card shows Preparing the ZIP... and the text This can take a few minutes. Keep this page open. The screenshot is from the classic dashboard, where the card was before #531; the card is the same in System settings.](../images/user-guide/admin/29-export-all-files-started.png)

## Classic view tools

### Inspection form editor

The form editor changes the questions of the inspection form. It opens the classic view.

1. Select **Manage** in the tab bar.
2. Select **Inspection form editor**.
3. Select a section in **Sections**.
4. To add a question, select **Add Question**.
5. To change a question, select the pencil button. To hide or show a question, select the eye button.
6. To go back, select **Back**.

![Classic Form Editor with the Sections list, the questions of Visit details and a Preview panel.](../images/user-guide/admin/30-classic-form-editor.png)

### Dashboard

The dashboard shows statistics about the inspection data. It does not show activity points.
It opens the classic view.

1. In **Manage**, select **Dashboard**.
2. Read **Total records**, **Image gallery**, **Last record** and the charts.
3. To see all images, select **Image gallery**.

#### What each report total includes (#524)

The two totals use different rules, so they do not match.

| Total | Counts a report when | Code |
| --- | --- | --- |
| Dashboard **Total Reports** | The report is active and not archived. The site can be active, inactive, archived or missing. | `getSirSummary` in `webapp/utils/supabase/statistics.ts` |
| **Reports > All** | The report is active and not archived, and it has a site that is active and not archived. | `listReportsPage` and `visibleReportRows` in `webapp/lib/api/v1/server/` |

Under **Total Reports**, the dashboard now shows how many reports are on inactive sites, how many
have no current site, and the number that Reports > All shows.

To see the reports on inactive sites:

1. On the dashboard, select **Show reports on inactive sites**. Or open **Reports**, select **All**,
   and select **Include reports on inactive sites**. Only admins see this option.
2. To see the reports of one inactive site, open its site page. Admins can open an inactive site.

The classic report list (`/reports`) uses the same rule as the dashboard total. It also shows
reports on archived sites and reports with no site. Disabled reports and archived reports are in
neither total. Archived reports are in **Archived reports** on the Reports page.

**Reconciliation, November 20, 2026.**

* On November 18, the dashboard showed 3,116 and Reports > All showed 2,644.
* A read-only count found that the difference of 472 is the active reports on 41 inactive sites.
* On October 31, the release check recorded 2,654 reports in the shared report list. That list
  used the same rule as the dashboard total. The records in this repository do not explain the
  increase of 462 between October 31 and November 18.
* Frank cited an original import of about 3,109 reports. No import record is in this repository:
  no import script, import log or row count report. We cannot verify this total.

**Open questions for Frank.**

1. Should the dashboard total count reports on inactive sites, or match Reports > All?
2. Should Reports > All include reports on inactive sites for admins by default?
3. Where does the figure of about 3,109 come from: which file, which date, and does it count
   reports or rows?
4. After the answers, the team runs a read-only count of active, disabled and archived reports,
   each split by active, inactive and archived site, and records it here.

![Classic Admin Dashboard with Total records, Image gallery, Last record, Naturalness distribution and Top 5 sites. The screenshot still shows the Export all files card, which moved to System settings in Manage (#531).](../images/user-guide/admin/31-classic-dashboard.png)

## What an admin cannot do

* An admin cannot delete their own account.
* An admin cannot delete a site that is not archived. Archive it first.
* A deleted site, report, photo or account cannot be restored.
* An admin cannot delete a person or change a member number. A merge, a login move and a report
  assignment can be undone, but an undo cannot.
* An admin who is not a Super-User cannot merge people or undo a merge.
* A membership change cannot be undone from History. Set the old values again.

Access terms review update (US 5.0.8): each term can have at most 20,000 characters. The editor
focuses an invalid field and clears its error as you edit. The page shows who last published the
terms and when. A successful save refreshes those audit details.
