# Admin guide

This guide is for a SAPAA admin. It tells you how to manage accounts, people, sites, reports,
photos, exports and the organization tools in the web app.

An admin can also do all the steward tasks. For those tasks, see the [Steward guide](steward.md).
For a word that you do not know, see the [Glossary](glossary.md). For short answers to common
questions, see the [FAQ](faq.md). To find a screen by its picture, see the
[Screen reference](screen-reference.md).

## Contents

* [Quick start: the most common tasks](#quick-start-the-most-common-tasks)
* [Before you start](#before-you-start)
* [1. The Manage page](#1-the-manage-page)
* [2. Accounts](#2-accounts)
* [3. Access terms](#3-access-terms)
* [4. People and member numbers](#4-people-and-member-numbers)
* [5. Membership settings](#5-membership-settings)
* [6. Certificate reviews](#6-certificate-reviews)
* [7. API tokens](#7-api-tokens)
* [8. Sites: the admin toolbar](#8-sites-the-admin-toolbar)
* [9. One site: steward, scores and the Manage menu](#9-one-site-steward-scores-and-the-manage-menu)
* [10. Reports](#10-reports)
* [11. Photos](#11-photos)
* [12. Exports](#12-exports)
* [13. Organization tools](#13-organization-tools)
* [14. What volunteers see on the Work tab](#14-what-volunteers-see-on-the-work-tab)
* [15. Classic admin tools](#15-classic-admin-tools)
* [16. What an admin cannot do](#16-what-an-admin-cannot-do)
* [17. Troubleshooting](#17-troubleshooting)

## Quick start: the most common tasks

**Approve a new account**

1. Select **Manage** in the tab bar.
2. Select **Accounts**.
3. Select the **Waiting** tile.
4. Find the person. Select **Approve** on their row.

The person can now use the app. For the full steps, see [Approve a new account](#approve-a-new-account).

**Add a site**

1. Select **Sites** in the tab bar.
2. Select **Add site** in the admin toolbar.
3. Type the **Site name**. Select a **County** and a **Protected area** if you know them.
4. Select **Add site**.

For the full steps, see [Add a site](#add-a-site).

**Export the reports of a site as a PDF**

1. Open the site page.
2. Select **Manage**, then **Export PDF**.
3. Select **Export PDF** at the bottom of the dialog.
4. When the dialog shows **Your PDF is ready.**, select **Open PDF (opens in a new tab)**.

For more export types, see [12. Exports](#12-exports).

## Before you start

* You must have an **Admin** account. Only an admin can give the admin role to an account.
* Sign in to the web app. The app opens the **Sites** tab.
* Most admin tools are on the same screens that a steward uses. An admin sees more buttons on these
  screens.
* Some tools open the older "classic" screens. These screens have a different look. See
  [15. Classic admin tools](#15-classic-admin-tools).
* The screenshots come from the SAPAA web app on November 25, 2026, and from a local demo. Some
  screens changed after that date. When a screen changed, the text under the picture tells you what
  is different. The steps in this guide show the current app.

### What an admin sees in addition to a steward

| Screen | Steward | Admin |
| --- | --- | --- |
| Tab bar | **Sites**, **Reports**, **Work**, **Photos**, **You** | Also **Manage** |
| Sites tab | Search, filters, list and map | Also the admin toolbar: **Add site**, **Inactive**, **Archived**, **PDF of N**, **Upload KML/KMZ** and **More admin tools** |
| Site page | **Start inspection**, photos, map | Also **Assign steward** (or **Change steward**), **Manage**, and **Score site** (or **Edit scores**) |
| Report page | **Edit report** and **Export PDF** for their own reports | Also **Manage** for every report |
| Reports tab | Reports | Also **Archived** |
| Photo viewer | **Edit photo details** for their own photos | Also **Delete photo** for every photo |
| Manage | Not shown | Accounts, People, Membership settings, Certificate reviews, Organization tools, API tokens, System settings and Classic tools |

![The Sites tab for an admin. The admin toolbar shows PDF of 270, and the More admin tools sheet is open with Upload site data and Recent exports.](../images/user-guide/screen-reference/sites-admin-tools.jpg)

## 1. The Manage page

The **Manage** page is the start point for most admin tools.

1. Select **Manage** in the tab bar.
2. Read the groups on the page:
    * **People and accounts**
        * **Accounts**: "Roles, passwords and rejected requests". See [2. Accounts](#2-accounts).
        * **People**: "Member numbers, merge duplicates". When logins wait for approval, the row also
          shows, for example, "1 login waiting for approval". See
          [4. People and member numbers](#4-people-and-member-numbers).
        * **Membership settings**: "Levels and custom fields". The description includes groups
          when the feature is enabled. See
          [5. Membership settings](#5-membership-settings).
        * **Certificate reviews**: "Approve or reject uploaded certificates". See
          [6. Certificate reviews](#6-certificate-reviews).
    * **Organization**
        * **Organization tools**. See [13. Organization tools](#13-organization-tools).
    * **Data**
        * **API tokens**: "Read-only data access for outside groups". See [7. API tokens](#7-api-tokens).
    * **System settings**
        * **Export all files**. See [Export all files](#export-all-files).
    * **Classic tools**. Each item has the note "Opens classic view".
        * **Access terms**. See [3. Access terms](#3-access-terms).
        * **Inspection form editor**. See [Inspection form editor](#inspection-form-editor).
        * **Dashboard**. See [Admin Dashboard](#admin-dashboard).
3. Select a row to open that tool.

![The Manage page. People and accounts has Accounts and approvals, People, Membership settings and Certificate reviews. Organization has Organization tools. Data has API tokens.](../images/user-guide/screen-reference/manage-home.jpg)

> **Note:** The screenshot shows an earlier label, **Accounts and approvals**, with the waiting
> count under it. The app now shows **Accounts**, and the waiting count is under **People**.

If a person without the admin role opens Manage, the app shows "Only admins manage the
organization".

## 2. Accounts

An **account** (also called a **login**) is one email address that can sign in. Each account has a
role (**Steward** or **Admin**) and an approval state (**Waiting**, **Approved** or **Rejected**).

A new person signs up on the **Create Account** page. The app tells them that an admin must approve
the account. They cannot use the app until you approve them.

![The message that a new user sees after sign-up: One more step to go. It shows three steps: Account created, Verify your email and Admin approval.](../images/user-guide/admin/03-signup-waiting.png)

### Open the Accounts page

1. Select **Manage**.
2. Select **Accounts**. The **Accounts** page opens.
3. Read the line under the title, for example "84 people, 1 waiting for approval".
4. Read the tiles: **People** (every account), **Waiting**, **Approved**, **Rejected** and **Admins**.
   Each tile shows a count.
5. Select a tile to show only those accounts. Select **People** to show every account again.
6. To find one account, type the email in **Search by email**. The search looks at the email only.

Each row shows:

* The email.
* The member number, for example "Member number: SAPAA-000123". If the account has no saved
  number, the row says **No member number**. If the number did not load, the row says
  **Member number unavailable**.
* For a waiting account with a request: the full name and the reason.
* The role (**Admin** or **Steward**). A waiting account also shows **Waiting for approval**. A
  rejected account shows **Rejected**.

![The Accounts page. The search field contains no-match@example.invalid. The tiles show 84 People, 1 Waiting, 82 Approved, 1 Rejected and 18 Admins. The list says No one matches.](../images/user-guide/screen-reference/manage-accounts.jpg)

### Approve a new account

1. On the **Accounts** page, select the **Waiting** tile. Waiting accounts also show first in the
   **People** list.
2. Find the account. To find it fast, type the email in **Search by email**.
3. Optional: to read the request first, select the row. **Edit account** shows the
   **Access request**: **Full name**, **Email**, **Phone**, **Reason for access**, **Other details**,
   **Requested** (the date and time), **Terms accepted** and **Decision**. It also lists the two
   accepted terms. Close the sheet.
4. Select **Approve** on the row.

**Result:** The app shows "[email] approved. If they have not verified their email yet, they need
the link from their inbox first." The account moves to **Approved**. The request records your email
and the time of the decision.

**Who is affected:** Only this person. They can now sign in and use the app. If they did not verify
their email, they must select the link in the verification email first.

**If it fails:** The app shows "[email] was not approved. Try again." Reload the page and try
again. See also [17. Troubleshooting](#17-troubleshooting).

You can also approve a login on the **People** page. See
[Approve a login from the People page](#approve-a-login-from-the-people-page).

![Accounts page with the Waiting filter. One account shows Steward, Waiting for approval and an Approve button.](../images/user-guide/admin/04-accounts-waiting.png)

### Edit an account

1. On the **Accounts** page, select the account. The **Edit account** sheet opens. The email shows
   under the title.
2. Change the fields that you need:
    * **Email** (required). The email that the person signs in with.
    * **Role**: select **Steward** or **Admin**. An admin sees the Manage tab and every admin tool.
    * **Approved**. On: "Can sign in and use the app." Off: "Can sign in to check their status.
      Access requires approval." You cannot turn off approval on your own account.
    * **Rejected**. "Can sign in to see the decision. Cannot use the app." When you turn on one of
      **Approved** and **Rejected**, the app turns off the other.
    * **New password**: "Leave blank to keep the current one." When you type a password, a second
      field, **Type it again**, shows. Type the same password there. Use at least 6 characters.
3. Select **Save account**.

**Result:** The app shows "[email] saved."

**Who is affected:** Only this account. A new role or approval state applies the next time the
person loads a page. A new password applies at their next sign-in.

![The account editor for an approved account. Role is Steward. Approved is on. Rejected is off.](../images/user-guide/screen-reference/account-edit-approved.jpg)

![Edit account sheet. It shows the Email field, the Role switch set to Admin, the Approved toggle, the New password field, Save account and Delete account.](../images/user-guide/admin/06-edit-account-role.png)

> **Caution:** If you change your own role to **Steward**, you lose your admin access. The app
> shows "This removes your own admin access." It does not stop the save. Another admin must give
> the role back to you.

### Reject an account

Reject an account when the person must not use the app.

1. On the **Accounts** page, select the account. **Edit account** opens.
2. Turn on **Rejected**. The app turns off **Approved**.
3. Select **Save account**.

**Result:** The app shows "[email] saved." The account moves to **Rejected**.

**Who is affected:** The person can still sign in. They see the decision and a **Check status**
button. They cannot use the app. All their reports, photos and records stay linked to them.

**How to undo:** Open the account again. Turn on **Approved** and select **Save account**. To put
the account back in **Waiting**, turn off both **Approved** and **Rejected**, and save.

You cannot reject your own account. The **Rejected** switch does not show on your own account.

![The account editor for a rejected account. Approved is off with the text Can sign in to check their status. Access requires approval. Rejected is on.](../images/user-guide/screen-reference/account-edit-rejected.jpg)

### Find the member number of an account

1. On the **Accounts** page, type the login email in **Search by email**.
2. Read the member number under the email on the matching row.

### Open the person profile of an account

1. On the **Accounts** page, select the account. **Edit account** opens.
2. Under **Person profile**, select **Open person profile**.

The person sheet opens on the **People** page. You can change the details on the **Profile** tab and
select **Save changes**. If the account has no linked person, the sheet says "This account has no
linked person." If the link did not load, it says "Could not load the person link."

Select **Close** to go back to the People list. If you reload the list, the sheet stays closed.

The account approval and the membership are separate. The profile link only opens the person. It
does not change the account decision.

### Add an account yourself

Use this when a person cannot sign up, or when you want to set up their account for them.

1. On the **Accounts** page, select **Add person** at the top right. The **Add a person** sheet
   opens. It says "They verify their email, then sign in with this email and password."
2. Type the **Email** (required).
3. Select the **Role**: **Steward** (the default) or **Admin**.
4. Keep **Approved** on to let the person use the app after they verify their email. Turn it off to
   put the account in **Waiting**.
5. Type a **Password** (required). Use at least 6 characters, including a non-whitespace character.
6. Type the same password in **Type it again**.
7. Select **Add person**.

**Result:** The app shows "[email] added and approved. A verification email is on its way to them."
If you turned off **Approved**, it shows "[email] added. A verification email is on its way to
them."

**Who is affected:** The new person gets a verification email. Give them the password by a safe
method, for example by phone.

**If the email is not sent:** The account is still added. The app shows one of these messages:

* "[email] was added, but the verification email was not sent: [reason]". Check the email address.
  If it is wrong, edit the account and correct the **Email**.
* "[email] was added. SAPAA could not confirm whether the verification email was sent. Ask the
  recipient to check their inbox and spam folder."

![The Add a person sheet with the Email field, the Role switch set to Steward, the Approved switch on, the Password field with the hint At least 6 characters, and the Add person button.](../images/user-guide/screen-reference/manage-add-person.jpg)

### Delete an account

> **Warning:** You cannot undo this action. Read [What a delete keeps and removes](#what-a-delete-keeps-and-removes)
> first. In most cases, reject the account instead.

> **Tip: Instead of deleting.** To stop a person from using the app, set the account to
> **Rejected**. See [Reject an account](#reject-an-account). The person cannot use the app with
> that login. Its reports, hours and records stay linked. You can undo a rejection at any time.

1. On the **Accounts** page, select the account. **Edit account** opens.
2. Select **Delete account**.
3. Check the warning. If deletion succeeds, this login stops working and the account permanently
   loses its volunteer hours, GPX track records, work party sign-ups, organization admin links,
   access request, PDF and file export jobs and API tokens. Inspection reports filed with it
   stay on their sites.
4. Select **Delete account** to confirm, or **Cancel** to stop.

**Result:** The app shows "[email] deleted."

You cannot delete your own account. On your own account the button says "You can’t delete your own
account".

#### What a delete keeps and removes

**Kept:**

* The person record, the member number and the membership. Only the link between the login and the
  person is removed.
* The inspection reports and their answers. They stay on their sites, but they lose the link to
  this account. They no longer show as this person's reports.
* The site photos that the person uploaded. They also lose the link to this account.
* Work order assignments, because they belong to the person, not to the login.

**Deleted with the account:**

* The GPX track records that the account saved.
* The work order time entries of the account. Their hours leave the
  [Volunteer hours](#see-volunteer-hours) report.
* The work party sign-ups of the account.
* The account's assignment as an admin of an organization.
* The access request of the account.
* The PDF and file export jobs that the account started.
* The API tokens that the account created. Outside groups that use them lose access at once.

**Volunteer certificates** prevent deletion of their linked account under the current rules.
Set the account to **Rejected** to stop access while keeping its records.

> **Tip:** If a volunteer has a second account that they no longer use, do not delete it. Merge it
> into their person on the **People** page. Their reports from that account then stay with them.
> See [Merge two people](#merge-two-people).

### Use the classic Account Management page

The classic page does the same tasks with a different look.

1. Select **Manage**, then **Dashboard** under **Classic tools**. The classic view opens.
2. Select the menu button (three lines) at the top right. Select **Account Management**.
3. Read the cards: **Total Users**, **Pending**, **Approved** and **Admins**.
4. Type an email in **Search by email...**, or select the filter button (**All Users**). The filter
   has **Pending Approvals**, **Approved Users**, **Rejected Users**, **Email (A-Z)**, **Email
   (Z-A)**, **Stewards Only** and **Admins Only**. Select **OK**.
5. To add an account, select **Add User**. Type the **Email Address** and select the **User Role**.
   Enter at least 6 characters in **Password**, including a non-whitespace character. Repeat it in
   **Confirm Password**, then select **Save Changes**.
6. To change an account, select it. In **Edit User Account**, change the role, the **Approval
   Status** (**Approved**, **Pending** or **Rejected**) or the password. **Pending** and
   **Rejected** are unavailable for your own account. Select **Save Changes**.

![The classic Account Management page with Add User and the cards Total users 84, Pending 1, Approved 82 and Admins 18, and the Search by email field.](../images/user-guide/screen-reference/admin-accounts.jpg)

![The classic Add New User dialog with Email Address, User Role Steward or Admin, Password, Confirm Password, Cancel and Save Changes.](../images/user-guide/screen-reference/admin-add-user.jpg)

## 3. Access terms

The access terms are the two statements that a new person must accept when they sign up or ask for
access. An email applicant accepts them on the sign-up form. The request reaches the review list
after the applicant verifies the email address. If you publish new terms before the request is
saved, the applicant must accept the new version.

1. Select **Manage**, then **Access terms** under **Classic tools**. The classic **Access terms**
   page opens.
2. Read **Updated by** and **Updated at**. They tell you who saved the terms last, and when.
3. Edit **Access term 1** and **Access term 2**. Each term is required. Each term can have at most
   20,000 characters.
4. Select **Save terms**.

**Result:** The page shows "The terms were saved." To see the new **Updated by** and **Updated at**
values, reload the page.

**Who is affected:** Every new sign-up and every new access request from now on. People who already
accepted the old terms do not need to accept again.

**If it fails:**

* "Enter the first access term." or "Enter the second access term." Type text in the empty term.
* "The first access term must be 20000 characters or fewer." Make the term shorter.
* "The terms changed. Reload this page before saving." Another admin saved first. Reload the page,
  read the current terms, then make your change again.
* "The save could not be confirmed. Reload this page." Select **Reload page**. Check the terms
  before you edit them again.

![The classic Access terms editor with Updated by, Updated at, Access term 1 and Access term 2.](../images/user-guide/screen-reference/admin-access-terms.jpg)

## 4. People and member numbers

A **person** is one volunteer. A **login** is one email that can sign in. One person can have
several logins, for example a work email and a Gmail. Every login of a person opens the same
profile. Each person has a member number, for example `SAPAA-000123`. The number never changes, even
when the name or the email changes.

A person can be one individual, one household (a family) or one organization. A person can have no
login, for example a member who moved away or died.

The design is in [Person Management](../person-management.md).

### Open the People page

1. Select **Manage** in the tab bar.
2. Select **People**.

The page title shows, for example, "87 people, each with one member number". At the top right are
**Membership settings** and **New person**.

![The People page. The search field contains Documentation Placeholder 99999. Membership at a glance shows tiles for Active members, Pending approval, Due soon, Overdue, Lapsed, New this month, No terms this year and Profile incomplete.](../images/user-guide/screen-reference/manage-people.jpg)

### Approve a login from the People page

When logins wait for approval, the **Logins waiting for approval** block shows at the top of
**People**. It says "Approving a login lets the person sign in. It does not approve a membership."

1. Read the email, the full name and the reason on the row.
2. Optional: select **Open person** to read the person first.
3. Select **Approve**.

The result is the same as on the Accounts page. To reject a request or change a role, select the
**Accounts** link in the block. See [Reject an account](#reject-an-account).

### Find a person

1. On the **People** page, type a name, an email or a member number in **Search by name, email or
   member number**.
2. Select the person. The person sheet opens.

The list shows active people. To see merged people too, turn on **Show merged**. To narrow the list,
use the filters: type, level, membership state (including **Pending**), **No login** and
**Profile incomplete**. The state **Active (current, due soon, overdue, lifetime or waived)** shows
the members in those states. Pending, lapsed and no membership are not active. A row can show a
**Super-User** badge and a **Profile incomplete** chip.

The person sheet has seven tabs: **Overview**, **Profile**, **Membership**, **Notes**,
**Logins & access**, **Branches** and **History**. **Overview** shows the member number, the type,
the membership state and how many reports, steward sites, points and terms acceptances the person
has.

### Fill in a profile that is incomplete

A complete member record has the type, the membership level, the membership expiry (or Waived, or a
level that never expires), the first and last name (a household or organization needs only its
name), an email, the street address and city, and this year's terms. The emergency contact is
optional.

1. On the **People** page, select **Profile incomplete** in the filters, or the
   **Profile incomplete** tile.
2. Open a person. The **Profile incomplete** panel says what is missing, for example
   "Missing: Email, Street address."
3. Select **Open Profile** or **Open Membership**.
4. Fill in what you know.
5. Save.

A new person still needs only a name, because many old records are incomplete. The member sees the
same list on their own page and can fill in their own details.

### Add a new person

Use this for a new member, a household or an organization. Use it also for someone who will never
sign in, for example a member who moved away or died, so that you can give them their old reports.

1. On the **People** page, select **New person**.
2. In **Type of person**, select **Individual**, **Household** or **Organization**.
3. Type the **Name** (required). You can also type an **Email**.
4. Type a **Reason** (required), for example "Member since 1998, moved to BC, has paper reports".
5. Select **Create person**.
6. If the app shows **This may already be someone on the list**, read the matches. If one of them
   is the same person, open that person instead. If it is a different person, select **Create anyway**.

The new person gets a member number and has no login. When the person signs up later, merge the new
login's person into this one.

### Edit the details of a person

1. Open the person. Select the **Profile** tab.
2. Change the names, pronouns, preferred sign-in method, emails, phones, address, nearest leap year,
   biography, photo or emergency contact.
3. In the emails and phones lists, mark one as **Primary**.
4. Select **Save**.

The biography is at most 500 characters. A photo must be JPEG, PNG or WebP, at most 5 MB. Only an
admin can change the type of a person. Members also see emails and phones in the members roster, but
never the address or the emergency contact.

### Set the membership and its expiry

1. Open the person. Select the **Membership** tab.
2. Select the **Membership type**. The list has the levels from
   [Membership settings](#5-membership-settings), for example Paid annual, In-kind annual and
   Lifetime.
3. Select the **Membership expires** date, or turn on **Waived**. You can select any date, for
   example for time that the board approved pro bono. A level that never expires has no date.
4. Optional: type a **Reason**. The app saves it in **History**.
5. Select **Save membership**.

The state chip then says **Pending** (waiting for approval), **Current**, **Due soon** (within 30
days), **Overdue**, **Lapsed** (expired more than the level's grace days ago), **Waived**,
**Lifetime** or **No membership**. A lapsed member keeps their access to the app. The tab also shows
**Member since** (the month of the person's first level) and **Level changed**.

Every change of level, expiry or waiver is listed in **History** as "Changed the membership", with
the old and new values. You cannot undo it there. To go back, set the old values again.

The app does not take payments. After the member pays, select **Renew**. The button shows the new
date, for example **Renew to Dec 31, 2027**:

* A **calendar-year** level ends on December 31. A membership that has not expired, or is inside its
  grace days, moves to December 31 of the next year. A new or lapsed membership ends on December 31
  of this year, or of next year when you renew on or after July 1.
* A level that renews **every N months** adds the months to today or to the current expiry,
  whichever is later.

**Renew** shows only when the level renews, the membership is not waived and there are no unsaved
changes.

### Approve a new membership

A level with **Needs approval** puts a person in **Pending** until an admin approves the
membership. Approval needs this year's terms.

1. On the **People** page, select the **Pending approval** tile, or the **Pending** tab under the
   tiles.
2. Open the person. Select the **Membership** tab.
3. If this year's terms are not recorded, record them first (see
   [Record a terms acceptance](#record-a-terms-acceptance)), or wait until the member accepts them.
4. Optional: type a **Note**.
5. Select **Approve membership**.

The person is no longer Pending, and **History** lists the approval. If you remove a person's
membership and later give them a level again, they are Pending again and need a new approval. A
change from one level to another keeps the approval.

> **Note:** A government official or an invited guest signs up and asks for access like a member.
> After you approve the access request, set their membership type to **GoA staff** or
> **Invited guest**.

### Record a terms acceptance

A member accepts the terms and conditions once a year on their profile. If they agreed on paper or
by email, record it for them.

1. Open the person. Select the **Membership** tab.
2. Under **Terms**, select **Record acceptance** for this year.

The list shows each year that the person accepted, with the date. A second acceptance for the same
year changes nothing.

### Branch a new person

Use this when a household or organization splits, for example when a child gets their own
membership or starts to send their own reports.

1. Open the household or organization. Select the **Branches** tab.
2. Select **Branch a new Person**.
3. Type the name and select the type of the new person.
4. Select the logins that move to the new person. You can select none.
5. Type a **Reason**.
6. Select **Branch**.

The new person gets their own member number and shows "Branched from" the household. The selected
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
[Accounts](#2-accounts) page. The tab also shows the **SIR-SAPAA role**: Member, Administrator or
Super-User.

### Read activity points

The person sheet shows the **Activity points** of one person. The server calculates the points when
the sheet opens. It does not store a balance. To compare people, open each person sheet. There is no
leaderboard.

No export contains the activity points. Only the signed-in member can read their own points on their
profile. See [Activity points](activity-points.md).

### Make a Super-User

A Super-User is an admin who can also merge people, undo a merge, rename or remove an organization,
and make or remove other Super-Users.

1. Open the person. The person needs a login that is an approved admin. Give the admin role on the
   [Accounts](#2-accounts) page first.
2. Select the **Logins & access** tab.
3. Under **Super-User**, select **Make Super-User**.
4. Type a **Reason** and confirm.

To take it away, select **Remove Super-User**. Only a Super-User sees these buttons. While no one is
a Super-User, any admin can make the first one. Keep at least one Super-User, so that someone can
merge.

> **Note:** Any approved admin can still give the admin role on the Accounts page.

### Check possible duplicates

The **Possible duplicates** list shows pairs of people who may be the same volunteer, with the
reason, for example "Same name" or "Same contact email". The app only suggests. It never merges
people on its own.

1. Select **Review** on a pair.
2. Check their emails, sites and reports.
3. Merge them only if they are the same human. If they are two people, do nothing. They stay two
   people.

> **Caution:** Two people can have the same name. A father and his son with the same name are two
> people. Do not merge them. Ask the volunteer by email or phone if you are not sure.

### Merge two people

Merge when one volunteer has two records, for example after they signed up again with a new email.
Only a Super-User can merge. Other admins see "Only a Super-User can merge people."

1. Open the person to keep. Usually this is the person with the email that the volunteer uses now.
2. Select **Merge another person into this one**.
3. In **Find the other person**, search for the other record and select it.
4. Read **What moves**: the logins, reports, steward sites and activity points. To keep the other
   record instead, select **Keep ... instead**.
5. Under **Choose the details to keep**, select the value that stays for each detail that differs,
   for example the name, the address or the membership. The app selects the kept record's value
   first. **Keep all of ...** and **Take all of ...** select every row at once. A detail that only
   one record has is always kept.
6. Type a **Reason**, for example "Same volunteer, confirmed by phone on November 8".
7. Type `MERGE` in **Type MERGE to confirm**.
8. Select **Merge**.

After the merge:

* All logins of the other record sign in to the kept person.
* Their reports, steward sites and points show on the kept person.
* The details you selected are on the kept person. Blank details are filled from the other record.
* Skills and focus areas are added. The contact email moves only if the kept person has none, or if
  you selected the other person's contact email.
* The other record is not deleted. It shows "Merged into" with the kept person, and it is read-only.

**How to undo:** A Super-User can undo the merge in **History**. See [Undo a change](#undo-a-change).

### Undo a change

Use this when a merge, a login move or a report assignment was wrong.

1. Open the person. Select **History**.
2. Select **Undo** on the change.
3. Type a **Reason**.
4. Select **Undo change**.

Only what the change moved goes back. The details you selected in a merge go back too. If a later
change touched the same people, undo the later change first. You cannot undo an undo. To do the
change again, do it again. Only a Super-User can undo a merge. You cannot undo a membership change
or a Super-User change from History.

### Move a login to a new person

Use this when one login of a person belongs to someone else, for example when a father and his son
were merged by mistake long ago.

1. Open the person. The person must have two or more logins.
2. Under **Logins**, select **Move to a new person** on the login.
3. Type the **New person's name** (1 to 29 characters) and a **Reason**.
4. Select **Move login**.

The app makes a new person with their own member number. The login and its reports go to the new
person. Steward sites, contact details, skills and points stay with the old person.

### Give old reports by typed email

Some older reports have an email typed in question 11 but no account. You can give them to a
person.

1. Open the person.
2. Select **Give reports by typed email**.
3. Type the email in **Email typed on the reports**.
4. Select **Check**. The app shows how many reports have this email and no account.
5. Type a **Reason**.
6. Select **Give N reports**.

The reports go to the main login of the person. Do this once for each email that the volunteer
typed. A person with no login also gets the reports. They are credited to the person.

### Give old reports by typed name

Some older reports have no account and no email, but the steward typed their name in question 12.

1. Open the person.
2. Select **Give reports by typed name**.
3. Type the name as the steward typed it.
4. Select **Check**. Upper and lower case and extra spaces do not matter. The app shows how many
   reports match.
5. Type a **Reason**.
6. Select **Give N reports**.

> **Caution:** Two people can have the same name. Check the count before you confirm. If it was
> wrong, undo it in **History**.

### Export the members roster

The Alberta Societies Act says that members may inspect the list of members.

1. On the **People** page, select **Export roster CSV**.
2. Open the file in a spreadsheet.

The file has one row for each active person: member number, type, names, primary email, primary
phone, address, membership type, next pay or waived, this year's terms (Y or N) and the number of
logins. It has personal details. Keep it safe and do not share it outside the board.

Members see a shorter roster in the app. See
[My details and the members roster](my-details-and-members.md).

### Read the history

The **History** of a person lists every new person, branch, merge, undo, login move, report
assignment, membership change ("Changed the membership") and Super-User change ("Changed Super-User
access"). Each entry shows what changed, the reason, the admin and the date. An undone change shows
**Undone**. The admin is named as a person with a member number, for example
"Jane Doe · SAPAA-000123". When the admin's login has no person, History says "Someone without a
person record". It never shows the login email.

### Read the membership dashboard

**Membership at a glance** is at the top of the **People** page. It has the tiles **Active
members**, **Pending approval**, **Due soon**, **Overdue**, **Lapsed**, **New this month**,
**No terms this year** and **Profile incomplete**. **Active members** counts the people who are
current, due soon, overdue, lifetime or waived.

* Select a tile to filter the list to those people. Select it again to clear the filter.
* **By level** shows how many people have each level. Select a level in the legend to filter by it.

### Follow up on renewals

**Renewal follow-up** is under the tiles.

1. Select **Due soon** (due in the next 30 days), **Lapsed** or **Pending** (waiting for approval).
2. Read the list: name, email and due date. Select a name to open the person.
3. Select **Copy emails**. The app copies the emails of the list, so you can paste them into an
   email.

**Copy emails** is off when no one in the list has an email. If the browser does not allow the copy,
the page says so. Then select the emails in the list and copy them by hand.

### Save a set of filters as a view

1. Set the filters, for example level **Paid annual** and state **Due soon**.
2. Under the filters, select **Save view**.
3. Type a **View name** and select **Save**.
4. Later, select the view's name to set the same filters again. Select it again to clear them.
   Select **Delete view** (the X next to the name) to remove it.

Views are kept in this browser only. Another computer or another admin does not see them. If the
browser does not allow storage, the page says so.

### Change many people at once

1. On the **People** page, select **Select**. Each row gets a checkbox, and an action bar shows how
   many people are selected.
2. Check the people. Use the filters first to find them.
3. Select an action:
    * **Set level**: a level, and an optional **Membership expires** date. Leave the date empty to
      keep each person's date or to let the level decide.
    * **Renew**: each expiry moves forward by the rule of that person's level (see
      [Set the membership and its expiry](#set-the-membership-and-its-expiry)).
    * **Add to group** or **Remove from group**: a group, and an optional **Role** when you add.
      These are hidden while groups are switched off.
    * **Record terms**: a **Year**. This records a terms acceptance for each selected person.
    * **Export selected**: a CSV file of the checked people.
4. Select the action's button in the dialog, for example **Set level**. The app changes each person
   one at a time. If some people could not be changed, the dialog lists them with the reason and
   stays open.
5. To leave Select mode, select **Done selecting**.

You can change at most 500 people at once. Each change of level or expiry is listed in that person's
History.

### Import people from a CSV file

Use this to bring in a membership spreadsheet. Save it as CSV, with the column names in the first
row. The file can have up to 2000 rows and 2 MB. Nothing is saved until the last step.

1. On the **People** page, select **Import CSV**.
2. **Choose a file.** Select the CSV file. The app reads it.
3. **Match the columns.** For each column, select where it goes: Name shown, First name, Last name,
   email, phone, Type of person, Membership level, Membership expires (the expiry date), address
   parts, Pronouns, Biography, **Area or organization**, **Comment (saved as a private note)**,
   **Membership year YYYY**, a custom field, or **Skip this column**. Columns that the app
   recognised show **Detected**. At least one column must go to a name. Select **Preview rows**.
4. **Check the rows.** The app shows how many rows it will create, update and skip. Each row shows
   its problems and its possible duplicates (same name or email). For each row, select:
    * **Create**: a new person.
    * **Update existing**: select the person to update (only when the row has a possible duplicate).
    * **Skip**.

    When a row matches more than one person, for example one by email and another by name, the app
    does not select one. Select **Update existing**, then select the person in **Choose the
    person**. **Import** stays off until every such row has a person. An email that another row of
    the file also has (for example two members of a family) is only a warning: "Same email as row N
    in this file. Check that they are different people." The row can still be imported. A row with a
    problem is skipped. **Skip all possible duplicates** skips every row that has one.
5. Select **Import N people**.
6. **Import finished.** Read how many people were created and updated, and the rows that failed.
   Select **Done**.

Each new person gets a member number, and their History says "Imported from" and the file name. An
update adds a new email as a non-primary email. To check a large file, try a few rows first.

### Import the SAPAA mailing list

The SAPAA member records are a mailing-list spreadsheet with the columns LAST NAME, FIRST NAME,
E-MAIL, AREA/ORG, one column for each year (for example 2025 and 2026), and Comments.

1. Open the spreadsheet. Save it as CSV (File > Save as > CSV). Keep the first row with the column
   names.
2. On the **People** page, select **Import CSV**, then select the file.
3. In **Match the columns**, check what the app detected:
    * LAST NAME goes to **Last name**, FIRST NAME to **First name** and E-MAIL to **Email**.
    * AREA/ORG goes to **Area or organization**, an admin-only field.
    * Each year column, for example 2026, goes to **Membership year 2026**. Only a column named
      exactly like a year from 2000 to 2100 is a year column.
    * Comments goes to **Comment (saved as a private note)**.
4. Select **Preview rows**. Each row lists its effects:
    * A year cell with "y", "yes", "paid" or "x" (any case) gives the level Paid annual and an expiry
      of December 31 of that year. When several years are marked, the latest year wins. If a level
      column is also matched, the app uses that level instead.
    * A year cell with other text, for example "(Board)", sets the expiry to December 31 of that
      year, does not set a level, and adds a note "2026: (Board)".
    * An empty year cell does nothing.
    * A Comments cell becomes a private note "Imported comment: ...".
    * Names stay as typed. A name in capital letters stays in capital letters. Correct it later on
      the Profile tab if you want.
5. Select **Create**, **Update existing** or **Skip** for each row, as in
   [Import people from a CSV file](#import-people-from-a-csv-file).
6. Select **Import N people**.

Then check the new people: filter by **Pending approval** and **Profile incomplete**. Most imported
people have no address and no terms for this year yet. The spreadsheet has personal details. Delete
the CSV copy from your computer when you are done.

### Export people

On the **People** page, select **Export all**. The CSV file has one row for each person, with the
member number, the details, the membership level and state, **Member since**, the groups, the
number of logins and one column for each custom field. To export only some people, use **Export
selected** in Select mode.

You can use the supported columns of the file as a start point for an import. Check **Match the
columns** and the preview before you save. The importer does not restore every exported field:
member number, nickname, other names and emails, waiver, terms state, groups and login count have no
matching import target. An export is not a full backup. The file has personal details. Keep it safe.

### Keep notes on a person

1. Open the person. Select the **Notes** tab.
2. Type the note in **New note** (at most 2000 characters).
3. Select **Add note**.
4. To change a note, select **Pin note** (pinned notes show first), **Edit note** or **Delete note**.

Only admins read notes. The person and other members never see them. Each note shows the admin and
the date. A merged person cannot get new notes.

### Fill in More details

**More details** are the custom fields from [Membership settings](#custom-fields).

1. Open the person. Select the **Profile** tab.
2. Scroll to **More details**. Fill in the fields. A field shows only when it applies to this kind of
   person (individual, household or organization).
3. Select **Save details**. The app saves only the fields that you changed.

A required field must have a value. If a value is not valid, the app names the field and saves
nothing.

## 5. Membership settings

Membership settings set what membership means in SAPAA: the levels and the custom fields. Only
admins can open it.

1. Select **Manage**.
2. Select **Membership settings**. You can also select **Membership settings** at the top of the
   **People** page.

The page has two tabs: **Levels** and **Custom fields**. SAPAA does not use groups in 2026, so the
**Groups** tab is hidden. The groups that exist are kept.

### Levels

A level is a kind of membership, for example Paid annual or Lifetime. Each level card shows its
rules, for example "Ends every Dec 31", "30 days of grace", "Needs approval", "In the roster" and
the number of people.

1. On the **Levels** tab, select **New level**, or select the pencil button on a level.
2. Fill in:
    * **Name** (required), at most 60 characters.
    * **Code** (required). The app makes it from the name. "It cannot be changed later," because
      files and reports use it.
    * **Description**, at most 500 characters. "Shown to members who can pick a level."
    * **Colour**: Forest, Sage, Honey, Clay, Sky or Stone. The colour shows as a dot next to the
      level name.
    * **When it ends**: **Calendar year** (every membership ends on December 31), **Every N months**
      (then **Renews every (months)**, from 1 to 120), or **Never expires**, for a lifetime
      membership.
    * **Grace period (days)**, from 0 to 365: the number of days after the end date before the
      membership lapses.
    * **Needs approval**: a new member shows as **Pending** until an admin approves them. Also
      **Shown in the members roster** and **Active**.
3. Read the preview at the top of the form.
4. Select **Save level**, or **Cancel** to stop.

To change the order, use the up and down arrow buttons beside a level. The order is the
order of the lists.

You can delete only a level that no one has. If people have it, turn off **Active** instead. People
who have an inactive level keep it, but no one new can get it.

![The Levels tab of Membership settings. The Paid annual level shows Ends every Dec 31, 30 days of grace, Needs approval, In the roster and 0 people. A New level button is at the right.](../images/user-guide/screen-reference/membership-levels.jpg)

![The New level dialog with a preview, Name, Code, Description and Colour, and the Cancel and Save level buttons.](../images/user-guide/screen-reference/membership-new-level.jpg)

### Custom fields

A custom field keeps one more detail about each person, for example a certification. The list
groups the fields by who sees them: **Admin only**, **The person and admins** and **Every member**.

1. On the **Custom fields** tab, select **New field**, or select the pencil button on a field.
2. Fill in:
    * **Label** (required), at most 80 characters.
    * **Key** (required). The app makes it from the label. "It cannot be changed later." Imports
      and exports use it.
    * **Help text**, at most 300 characters. "A short line under the field."
    * **Type of answer**: Short text, Long text, Number, Date, Single choice, Multiple choice, Yes
      or no, Web link, Email address or Phone number. A choice needs 1 to 50 options, each
      different.
    * **Let people answer "Other"**, for a single or multiple choice. It adds an Other choice with a
      text box, up to 80 characters, saved as "Other: their text".
    * **Who sees it**: **Admin only**, **The person and admins**, or **Every member** (also in the
      members roster).
    * **Required**: an admin must fill it in.
    * **Members can edit it**: the person changes it in Edit my details. Turn on a visibility other
      than Admin only first.
    * **Applies to**: every kind of person, or only individuals, households or organizations.
3. Read the preview at the top of the form.
4. Select **Save field**, or **Cancel** to stop.

Use the up and down arrows to change the order. The archive button (**Archive**) hides a field but
keeps its values. Turn on **Show archived fields** to see them and **Restore** one.

SAPAA uses three fields that members fill in and admins can update: **Important to me**,
**Volunteer interests** and **Certificates**. Each allows Other. **Area or organization** is admin
only. The mailing-list import fills it.

![The Custom fields tab. Show archived fields is off. Area or organization is Admin only. Important to me is visible to The person and admins, with Multiple choice, Allows Other and Member can edit.](../images/user-guide/screen-reference/membership-custom-fields.jpg)

![The New custom field dialog with a preview, Label, Key, Help text and Type of answer, and the Cancel and Save field buttons.](../images/user-guide/screen-reference/membership-new-field.jpg)

### Groups

> **Note:** The Groups tab is hidden in 2026. These steps apply when SAPAA turns groups on again.

A group is a committee, a team, an interest group, a household or another group. A person can be in
many groups, each with a role such as Chair.

1. On the **Groups** tab, select **New group**, or **Edit** on a group.
2. Type the **Name** (at most 80 characters), select the **Kind of group**, and type a
   **Description**.
3. Turn **Visible to members** on or off. A hidden group never shows to members, on their card or
   in the roster.
4. Select **Save**.

To change the members, select **Members** on the group:

1. In **Find a person to add**, type a name or a member number.
2. Optional: type a **Role**, for example Chair or Treasurer.
3. Select the person to add them.
4. To change a role, edit it and select **Save role**. To remove a person, select **Remove** next to
   the name.

**Archive** keeps the group and its members, but no one can be added. **Restore** brings it back.

## 6. Certificate reviews

Volunteers upload certificates, for example a first aid certificate, on their profile. Some work
party roles need an approved certificate. You review the certificates for the organizations that you
manage.

1. Select **Manage**, then **Certificate reviews**.
2. Read the list. Each row shows the certificate type, the member and the organization. If the list
   is empty, the page says "No certificates are waiting for review."
3. Select a row. The **Certificate review** sheet opens.
4. Read **Member**, **Status**, **Issuer**, **Issue date** and **Expiry date**.
5. Look at the file preview. If the preview does not load, select **Retry preview**, or select the
   **Download** link to open the file.
6. Optional: type **Review notes** (at most 4000 characters). The owner can read these notes.
7. Select one:
    * **Approve**: the certificate is valid.
    * **Reject**: the certificate is not valid. You must type a reason in **Review notes** first.
8. Select **Done** to close the sheet.

**Result:** The page shows "Certificate approved." or "Certificate rejected." The row leaves the
list.

**Who is affected:** The volunteer sees **Approved** or **Rejected** on the certificate in their
profile. They can open it to read your notes. The app does not send an email, so tell them if it is
urgent. An approved certificate lets them sign up for roles that need it.

**How to undo:** You cannot change a decision after you save it. If you rejected a valid
certificate, ask the volunteer to upload it again, and approve the new upload.

**If it fails:**

* "Enter a reason for rejection." Type the reason in **Review notes**, then select **Reject** again.
* "Expiry date is required. Approval is blocked. The owner must upload a certificate with an expiry
  date." The certificate type needs an expiry date. Ask the volunteer to upload the certificate
  again with the date.
* "This certificate has already been reviewed. Close this dialog and reload the certificates."
  Another admin reviewed it first.
* "You do not manage this organization." Your admin account is not assigned to the organization.
  See [Who can use the organization tools](#who-can-use-the-organization-tools).

![Certificate reviews with the text No certificates are waiting for review.](../images/user-guide/screen-reference/certificate-reviews.jpg)

![Certificate reviews with one entry: First aid (demo), Demo Volunteer, Documentation Demo a2133d.](../images/user-guide/screen-reference/certificate-review-pending.jpg)

![The Certificate review sheet. It shows Member, Status Waiting for review, Issuer, Issue date, Expiry date, a PDF preview, and the Approve, Reject and Done buttons.](../images/user-guide/screen-reference/certificate-review-actions.jpg)

## 7. API tokens

An API token lets an outside group, for example a university group, read SAPAA data with a computer
program. "It can not change anything and it can not read account pages." For what the data
contains, see [Data access](data-access.md).

### Create a token

1. Select **Manage**, then **API tokens**.
2. In **New token**, type the **Name** (required, at most 100 characters). Use the name of the
   group, for example "Visualization group".
3. Select **Expires on** (required). The date starts 90 days from today. The earliest date is
   tomorrow. The latest date is one year from today. "The token stops working at the end of this
   day."
4. Select **Create token**.
5. Read the box **Copy the token for [name]**. "This is the only time the token is shown. SAPAA does
   not keep a copy."
6. Select **Copy**. The button changes to **Copied**. If the browser does not copy it, select the
   token text and copy it by hand.
7. Send the token to the group by a safe method. Do not send it in a public channel.

**If it fails:** "Give the token a name." or "Pick an expiry date within the next year." Correct the
field and select **Create token** again.

![The API tokens page with the New token form: Name, Expires on 2027-02-23 and Create token.](../images/user-guide/screen-reference/manage-api-tokens.jpg)

### Revoke a token

Revoke a token when the group no longer needs access, or when the token is lost.

> **Warning:** You cannot undo this action. "Anything that uses this token stops working at once."

1. On the **API tokens** page, find the token under **Your tokens**. Each row shows the name, the
   expiry date, the last use and the status (**Active**, **Expired** or **Revoked**). The list shows
   only the tokens that you made. You cannot see or revoke the tokens of other admins. To stop a
   token of another admin, ask that admin, or remove that admin's role: the tokens of an admin who is
   no longer an approved admin stop working.
2. Select **Revoke** on the token.
3. Select **Revoke token** to confirm, or **Cancel**.

**Result:** The app shows "[name] revoked." To give access again, create a new token.

## 8. Sites: the admin toolbar

The admin toolbar is under the search on the **Sites** tab. It has these buttons:

* **Add site**. See [Add a site](#add-a-site).
* **Inactive** with a count. See [Make a site active again](#make-a-site-active-again).
* **Archived** with a count. See [Restore an archived site](#restore-an-archived-site).
* **PDF of N**. See [Export a PDF of many sites](#export-a-pdf-of-many-sites).
* **Upload KML/KMZ**. See [Upload site data (KML or KMZ)](#upload-site-data-kml-or-kmz).
* **More admin tools** (the button with three dots). It opens **Upload site data** and
  **Recent exports**.

### Add a site

To add land outside the provincial data and link it to an organization, use
[Organization sites](#organization-sites) instead.

1. On the **Sites** tab, select **Add site**. The **Add a site** sheet opens. It says "New sites
   start active, with no steward."
2. Type the required **Site name**, up to 200 characters. The app shows **Suggestions from the
   SAPAA map**. You can select one.
3. Read the warning, if it shows: "A site named “[name]” already exists. Check this is not a
   duplicate before you save." The warning also shows for a name that contains, or is part of,
   another site name. Check the list before you continue.
4. Optional: select a **County**. Leave **No county** if you do not know it.
5. Optional: in **Protected area**, search by name, FID or type. Select the area. This links the
   site to its boundary on the map. Areas that are linked to other sites are not in the list.
6. Optional: under **About this area**, fill in:
    * **Description**, at most 10,000 characters. Leave it blank to hide the description.
    * **Highlights**: select **Add highlight**. Type the text (at most 500 characters) and select
      the type (Area, Habitat, Wildlife, Access or History). You can add up to 30 highlights.
    * **Source name** (at most 150 characters), **Source link** (starts with `http://` or
      `https://`) and **Date source was checked**.
7. Select **Add site**.

You can continue when the warning lists a different site. Changing **Site name** clears the
warning. The app checks the new name when you leave the field.

**Result:** The app shows "[name] added. Assign a steward from its page." The new site page opens.
The site is active and has no steward. If you left **About this area** blank, the page shows the
default SAPAA card.

**Who is affected:** Every steward can see the new site on the Sites tab and the map.

**If it fails:**

* "Enter the site’s name." Type a name.
* "A site with this name already exists." Use another name, or open the site that exists.
* "That protected area is already linked to a site." Select another protected area, or leave the
  field empty.
* "The site could not be saved because of a database ID conflict. Ask a developer to resync the site
  ID counter." This is a database problem. Report it to the developers.

![Add a site sheet with Site name Docs Test Site, County Strathcona and an empty Protected area field.](../images/user-guide/admin/07-add-site.png)

### Upload site data (KML or KMZ)

Use this to add or update protected area boundaries from a map file.

1. Open the upload sheet in one of these ways:
    * On the **Sites** tab, select **Upload KML/KMZ**.
    * On the **Sites** tab, select **More admin tools**, then **Upload site data**.
    * On the map, open a site under **No boundary yet** and select **Add boundary**.
2. Select **Choose a file**, or drop the file in the box. The file must be `.kml` or `.kmz`, up to
   50 MB.
3. Wait. The sheet shows "Uploading the file." and then "Reading the file and saving the areas. A
   full data set takes about a minute."
4. Read the result, for example "Imported 312 protected areas." The result can also list skipped
   placemarks, sites that have no boundary, and notes.

**Who is affected:** Every user sees the new boundaries on the map. Matching areas are updated.

**If it fails:** "Choose a .kml or .kmz file.", "The file is larger than 50 MB.", "The upload
failed: [reason]" or "The import failed." Check the file and try again.

![Upload site data sheet with a Choose a file button and a drop zone.](../images/user-guide/admin/12-kml-upload.png)

### Make a site inactive

An inactive site is hidden from stewards. Admins can still see and open it.

1. Open the site page.
2. Select **Manage**, then **Edit site**.
3. Turn off **Active**. The hint says "Hidden from stewards. Admins still see it."
4. Select **Save site**.

**Result:** The app shows "Site saved." The site page shows an **Inactive** tag.

**Who is affected:** Stewards no longer see the site in lists, on the map or in their reports list.

**How to undo:** See [Make a site active again](#make-a-site-active-again).

![Edit site sheet with the Active toggle off. The hint says Hidden from stewards. Admins still see it.](../images/user-guide/admin/14-edit-site-inactive.png)

### Make a site active again

1. On the **Sites** tab, select **Inactive**. The **Inactive sites** sheet opens.
2. Find the site. To open it first, select its name.
3. Select **Make active** next to the site.

**Result:** The app shows "[name] is active. Stewards can see it again."

![The Inactive sites sheet. It says Hidden from stewards. You can still open them, or make them active. Each site has a Make active button.](../images/user-guide/screen-reference/sites-inactive.jpg)

### Archive a site

An archived site is hidden from every list, map and export. The app does not delete its reports,
photos or steward.

1. Open the site page.
2. Select **Manage**, then **Archive site**.
3. Read the message: "The site disappears from every list, map and export. Nothing is deleted:
   reports, photos and the steward stay with it until you restore it."
4. Read the counts: **Inspection reports**, **Answers**, **Photos** and **Steward assignments**.
5. Select **Archive site** to confirm, or **Cancel**.

**Result:** The app shows "[name] archived. Restore it from Archived sites." The Sites tab opens.

**Who is affected:** Every user. No one sees the site, its reports or its map outline until you
restore it.

**How to undo:** See [Restore an archived site](#restore-an-archived-site).

> **Note:** A site archive has no reason field. Only a report archive has a reason.

![Archive Docs Test Site dialog with the counts: Inspection reports, Answers, Photos and Steward assignments, and Cancel and Archive site buttons.](../images/user-guide/admin/16-archive-site-dialog.png)

### Restore an archived site

1. On the **Sites** tab, select **Archived**. The **Archived sites** sheet opens. It says "Hidden
   everywhere. Restore brings a site back with its reports."
2. Find the site. Each row shows the county and the archive date.
3. Select **Restore**.

**Result:** The app shows "[name] restored." The site and its reports show again.

![Archived sites sheet with Docs Test Site, the archive date, and Restore and Delete for good buttons.](../images/user-guide/admin/17-archived-sites.png)

![The Archived sites sheet with no archived sites. It says Archive a site from its page: Manage, then Archive site.](../images/user-guide/screen-reference/sites-archived-panel.jpg)

### Delete a site for good

You can delete only an archived site.

> **Warning:** You cannot undo this action.

1. On the **Sites** tab, select **Archived**.
2. Select **Delete for good** under the site.
3. Read the message: "This permanently deletes the site. The inspection records stay in the
   database and lose their site link. Unshared condition and completion photos are also deleted. Map
   boundaries stay on the map."
4. Read **Records to delete** and **Records to keep**:
    * Deleted: steward assignments, GPX tracks, page fields, site assets, work orders, reported
      conditions, work order time entries and assignments, work parties, roles, certificate
      requirements, sign-ups, and condition and completion photos.
    * Kept: inspection reports, answers, and report attachments and homepage images.
5. Select **Delete for good** to confirm, or **Cancel**.

**Result:** The app shows "[name] deleted for good." If it shows "[name] deleted. Photo cleanup is
pending. Use Retry photo cleanup.", do the steps below.

**Retry photo cleanup:**

1. Open **Archived** on the **Sites** tab. The button shows even when there are no archived sites.
2. Select **Retry photo cleanup**. It removes up to 100 photos at a time.
3. Read the result. If it says "[n] photos cleaned up. [m] still pending. Retry to continue.",
   select it again. When it says "Photo cleanup is complete.", you are done.

Photos that another site still uses are kept. Archiving alone does not remove photos.

![Delete Docs Test Site for good dialog with the counts of connected records, and Cancel and Delete for good buttons.](../images/user-guide/admin/18-delete-site-dialog.png)

### Use the classic Protected Areas page

The classic **Admin: Protected Areas** page has the same site tools in one place.

1. Select **Manage**, then **Dashboard**. Select the menu button, then **Sites**.
2. Read the cards: **Total Sites**, **Total Inspected Sites**, **Total Reports** ("All non-archived
   reports"), **Inspected in the last 365 days** and **Needs Attention** ("Sites last inspected over 2 years
   ago, requires a follow-up visit.").
3. Type in **Search by site name or county...**. Use **Filter** (County, Status, Site Boundaries)
   and **Sort** (Name (A-Z), Name (Z-A), Most Recent, Oldest First).
4. Use the buttons: **Add Site**, **Archived**, **Upload Site Data**, **Bulk PDF** and **Exports**.
5. On a site card, select the pencil to edit the site, **Admin View** to open the admin page,
   **User View** to see what a steward sees, or the archive button to archive the site.

The classic **Total Reports** card counts every report that is not archived, including disabled
reports. The Admin Dashboard counts only active reports. So the two numbers are different. See
[What each report total includes](#what-each-report-total-includes).

![The classic Admin: Protected Areas page with stat cards, the search, the buttons Add Site, Archived, Upload Site Data, Bulk PDF, Exports, Filter and Sort, and site cards with Admin View and User View.](../images/user-guide/screen-reference/admin-sites.jpg)

![The classic Add Site dialog with Site Name, County and Protected Area, and Cancel and Add Site buttons.](../images/user-guide/screen-reference/admin-add-site.jpg)

![The classic Upload Site Data dialog. It says Drop a KML or KMZ file here, or click to choose one. Maximum size 50 MB.](../images/user-guide/screen-reference/admin-site-upload.jpg)

![The classic Admin: Archived Sites page with a search field and the text No archived sites.](../images/user-guide/screen-reference/admin-archived-sites.jpg)

The classic Add Site dialog has no **About this area** fields. The classic archive dialog has no
reason field. On the classic **Archived Sites** page, the trash button deletes a site for good.

## 9. One site: steward, scores and the Manage menu

### Assign a steward to a site

1. Open the site page.
2. Select **Assign steward** (or **Change steward**) at the top. You can also select **Manage**, then
   **Steward**. The **Steward** sheet opens. It shows the current steward, or "No steward yet."
3. Type part of the name in **Search people by name**. Wait for the list.
4. Select **Assign** next to the person. The current steward shows **Current**.

**Result:** The app shows "[name] is now the steward." A site has one steward. A new steward
replaces the old one.

**Who is affected:** The new steward sees the site under their sites. The old steward no longer
does.

**If it fails:** "The search failed. Try again." or "The steward was not assigned. Try again."

To hide the steward's name from stewards, use [Links and visibility](#show-or-hide-items-on-the-site-page).
The app has no button to remove a steward without a new one.

![The Steward sheet on the Alexo (NA) site page. It says No steward yet and has the field Search people by name.](../images/user-guide/screen-reference/site-assign-steward.jpg)

### Score the to-visit priority

The to-visit priority tells stewards which sites need a visit first. A high total means that the
site needs a visit soon. The priority shows in the header of the site page.

#### The three scores

You give each score a number from 0 (lowest) to 5 (highest). Use your judgement. The app does not
calculate a score from the reports or from other data.

| Score | What it means | Example of a high score |
| --- | --- | --- |
| **Abuses** | Human activity that damages the site. The inspection form records human disturbance in Section 8. | Vehicles or other motorized disturbance |
| **Biological imperatives** | Ecological reasons to visit the site. | A rare plant that needs a check |
| **Time since the last visit** | How long the site has had no visit. You choose this number. The app does not count the days. | No visit for many years |

#### How the total is calculated

The app adds the three scores. The total is from 0 to 15. For example, Abuses 3, Biological
imperatives 4 and Time since the last visit 5 give a total of 12.

* The server calculates the total each time the site page opens. The database keeps only the three
  scores, the date of the save and the admin who saved them.
* Two sites with the same three scores always have the same total.
* A site with no scores shows "To-visit priority not scored yet".

#### Who can score a site

Only an approved admin can save the scores. The server checks the role of the signed-in account
for each save. If a steward tries to save, the server refuses with "Only an Admin can change the
scores." and the scores do not change.

#### What each user sees

| What shows on the site page | Admin | Steward | Not approved or signed out |
| --- | --- | --- | --- |
| "To-visit priority [total] of 15" | Yes | Yes | No. The page shows "The to-visit priority could not be loaded." |
| The three scores, for example "Abuses: 3" | Yes | Yes | No |
| "Scored by [name] · [member number]" | Yes | No | No |
| The one-year reminder | Yes | No | No |
| **Score site** or **Edit scores** | Yes | No | No |

#### Give or change the scores

1. Open the site page. Wait until the priority loads in the header. The button shows only after
   the scores load. This stops a blank form from replacing the saved scores.
2. Select **Score site** (a site with no scores) or **Edit scores**. The form opens with the saved
   scores selected.
3. Read the heading "Score each from 0 (lowest) to 5 (highest)".
4. Select a number from 0 to 5 for each of **Abuses**, **Biological imperatives** and **Time since
   the last visit**. You can use the arrow keys in each row.
5. Read the total. It shows "Total – of 15" until you select all three scores. Then it shows the
   total, for example "Total 12 of 15".
6. Select **Save scores**. The button shows "Saving…" until the save ends. To stop without a save,
   select **Cancel**.

**Result:** The form closes. The page shows "Saved." and "To-visit priority 12 of 15", the three
scores and "Scored by [your name] · [your member number]". The save also records today's date.

**Who is affected:** All approved users see the new total and the three scores on the site page.

**If it fails:**

* "Each score must be a whole number from 0 to 5.": you did not select all three scores. Select a
  number in each row and save again.
* "The scores were not saved. Try again.": the database did not save the scores. The old
  scores stay. Select **Score site** or **Edit scores** and save again.
* The error stays on the page after you select **Cancel**. See
  [17. Troubleshooting](#17-troubleshooting).

![The score form on the site page. Abuses 3, Biological imperatives 4 and Time since the last visit 5 are selected. The form shows Total 12 of 15, and the Save scores and Cancel buttons.](../images/user-guide/admin/13-priority-form.png)

![The Alexo (NA) site page with To-visit priority 10 of 15, Scored by Frank Potter, and an earlier score form with Save and Cancel.](../images/user-guide/screen-reference/site-scores.jpg)

> **Note:** The second screenshot shows the earlier score form, with number boxes and a **Save**
> button. The app now shows a row of 0 to 5 choices and a **Save scores** button.

#### The one-year reminder

The scores can become old. When the last save was more than one year ago, the site page shows
this reminder to admins:

> These points were saved more than a year ago. Reassess them.

Stewards do not see the reminder. The reminder does not change the total.

To clear the reminder:

1. Open the site page and select **Edit scores**.
2. Check each score again. Change a score if the site changed.
3. Select **Save scores**.

The save sets a new date, so the reminder goes away. If the scores are still correct, save the same
numbers again. This also sets a new date. The app has no other way to clear the reminder, and no
way to remove the scores from a site.

### Open the Manage menu of a site

1. Open the site page.
2. Select **Manage** at the top of the page. The **Manage site** menu opens.

The menu has these items:

* **Edit site**: "Name, county, protected area, active". See [Edit a site](#edit-a-site).
* **Links and visibility**: "What stewards see on this page". See
  [Show or hide items on the site page](#show-or-hide-items-on-the-site-page).
* **Steward**: the steward's name, or "No steward yet". See
  [Assign a steward to a site](#assign-a-steward-to-a-site).
* **Boundary colour**: "How the area is outlined on the map". See
  [Set the boundary colour](#set-the-boundary-colour).
* **Export PDF**: "Every report on this site". See [Export a PDF of a site](#export-a-pdf-of-a-site).
* **Download CSV**: "One row per report". See
  [Download the reports of a site as CSV or JSON](#download-the-reports-of-a-site-as-csv-or-json).
* **Download JSON**: "Reports with every answer".
* **Data quality**: for example "20 reports missing something". See
  [Check the data quality of a site](#check-the-data-quality-of-a-site).
* **Archive site**: "Hide it everywhere. You can restore it." See [Archive a site](#archive-a-site).

If the menu says "Report data didn’t load, so exports are off. Close and reopen to retry.", close
the menu and open it again.

![The Manage site menu for Alexo (NA) with Edit site, Links and visibility, Steward, Boundary colour, Export PDF, Download CSV, Download JSON, Data quality and Archive site.](../images/user-guide/screen-reference/site-manage.jpg)

### Edit a site

1. Select **Manage**, then **Edit site**. The **Edit site** sheet opens.
2. Change the fields that you need:
    * **Site name** (required). Use at most 200 characters when you rename a site. You can leave
      a longer existing name as it is when you edit other fields. The name is also the site’s
      web address, so links to the old name stop working when you rename it.
    * **County**.
    * **Protected area**. Select the X to remove the link, then search for another area.
    * **Active**. On: "Stewards can see and inspect this site." Off: "Hidden from stewards. Admins
      still see it."
    * **About this area**: **Description**, **Highlights**, **Source name**, **Source link** and
      **Date source was checked**. The first edit starts with the information already on the site
      page. The limits are the same as in [Add a site](#add-a-site).
3. Select **Save site**, or **Cancel**.

**Result:** The app shows "Site saved." To remove the description from the site page, clear
**Description** and save.

**Who is affected:** Every user sees the new details. If you changed the name, old links and
bookmarks to the site stop working.

**If it fails:** The form shows an error and keeps your entries. Correct them or try again.

![The Edit site sheet for Alexo (NA) with Site name, County Clearwater County, Protected area Alexo FID 23 NA, and About this area with Description.](../images/user-guide/screen-reference/site-edit.jpg)

### Show or hide items on the site page

1. Select **Manage**, then **Links and visibility**.
2. Turn each item on or off: **SAPAA website**, **iNaturalist** and **Designated steward**. Each
   shows "Shown on the site page" or "Hidden from stewards".
3. Change a link address if necessary. A link must start with `http://` or `https://`.
4. Select **Save site page**.

**Result:** The app shows "Site page saved." Hidden items stay saved. Admins always see the steward.

If you select **Cancel** or **Close**, or press Escape after you made changes, the app asks
"Discard unsaved changes?". Select **Keep editing** or **Discard changes**. If a save fails, the
form shows an error and keeps your entries.

![Links and visibility sheet with toggles for SAPAA website, iNaturalist and Designated steward, and a Save site page button.](../images/user-guide/admin/10-links-visibility.png)

### Set the boundary colour

1. Select **Manage**, then **Boundary colour**.
2. Select the **Outline colour** box and select a colour.
3. Select one of these:
    * **Set for this site**: only this site. The app shows "Boundary colour saved."
    * **Set for every [type]**, for example **Set for every NA**: all areas of that type. The app
      shows "Colour set for every [type]." "A type colour replaces the individual colours of that
      type."

**Who is affected:** Every user sees the new colour on the map.

If the sheet says "This site has no protected area linked, so it has no boundary to colour.", link
a protected area first in [Edit a site](#edit-a-site).

![The Boundary colour sheet for Alexo (NA) with the Outline colour box, Set for this site and Set for every NA.](../images/user-guide/screen-reference/site-boundary-colour.jpg)

### Download the reports of a site as CSV or JSON

1. Select **Manage**.
2. Select **Download CSV** (one row per report) or **Download JSON** (reports with every answer).
3. The browser saves the file, for example `alexo-na-inspections.csv`. The app shows "CSV downloaded:
   N reports."

The CSV file has the columns Date, Score, Steward, Naturalness Details and Active. To keep a
spreadsheet program safe, the app puts an apostrophe (') before a cell that starts with `=`, `+`,
`-` or `@`. Only approved admins can download these files.

### Add an asset to a site

An asset is a thing at the site that may need work, for example a gate, a sign or a fence. Only an
admin sees **Add asset**.

1. Open the site page. Scroll to **Assets**.
2. Select **Add asset**. The asset form opens.
3. Fill in:
    * **Type** (required): select the kind of asset.
    * **Name**, at most 200 characters.
    * **Belongs to**: another asset that this one is on, for example the gate a sign is on. Keep
      **Nothing, it stands alone** if there is none.
    * **Ownership** and, for some types, **Lock**.
    * **Latitude** and **Longitude**. At the site, select **Use my location** to use your
      current position.
    * **Notes**, at most 2000 characters.
4. Select **Save asset**.

**Who is affected:** The asset shows in the **Assets** list of the site. Admins can select it in the
**Asset** field of a work order. To change an asset later, select the edit button on it.

![The Assets section of a site page with the asset form: Type (required) Choose a type, Name, Belongs to Nothing, it stands alone, and Ownership.](../images/user-guide/screen-reference/site-add-asset.jpg)

### Check the data quality of a site

1. Select **Manage**, then **Data quality**.
2. Read the list. It shows the reports of the site, newest first. Disabled reports are dimmed.
3. For each report, read "All data present" or the problems: **Missing date**, **Missing naturalness
   score**, **No answers recorded** or **Missing naturalness details**.
4. To correct a report, open it and use **Edit report**. See [Edit a report](#edit-a-report).

## 10. Reports

### Open the report Manage menu

1. Open a report. Use the **Reports** tab, or the report list on a site page.
2. Select **Manage** under the report. The menu opens.

The menu has these items:

* **Edit report**: "Fix typos and wrong answers".
* **Change report owner**: "Assign this report to an approved account".
* **Disable report**: "Hide it from stewards and site stats". On a disabled report this is **Enable
  report**: "Show it to stewards again".
* **Export PDF**: "This report only".
* **Archive report**: "Take it out of the history. You can restore it."

![The Manage menu of Report 2026-024 with Edit report, Change report owner, Disable report and Export PDF.](../images/user-guide/screen-reference/report-manage.jpg)

### Edit a report

1. Select **Manage**, then **Edit report**. The classic **Edit Inspection Report** form opens.
2. Use the section buttons, or **Previous** and **Next**, to find the answer.
3. Correct the answer.
4. Select **Save Changes**.

The edit steps are the same as for a steward. See the [Steward guide](steward.md).

**If nothing happens after Save Changes:** The save failed, but the form does not show a message.
Reload the page, make the change again, and select **Save Changes** again. If it still fails,
tell the SAPAA app team.

### Give a report to another account

1. Select **Manage**, then **Change report owner**.
2. Read the message: "Q11 is a contact email. Changing it does not change the report owner."
3. Select the account in **New report owner**. Each choice shows the name, the member number and the
   email. The list shows only approved accounts.
4. Select **Save report owner**.

**Result:** The app shows "Report owner changed."

**Who is affected:** "The selected account can edit this report and read its hidden answers and
photos. The previous owner loses owner access. Saved answers and dates stay unchanged."

**How to undo:** Do the steps again and select the old owner.

![Change report owner sheet with user@example.com selected and a Save report owner button.](../images/user-guide/admin/20-change-report-owner.png)

### Disable or enable a report

1. Select **Manage**, then **Disable report**.

**Result:** The app shows "[name] disabled. Stewards no longer see it." The report shows the tag
"Disabled, hidden from stewards". It is not in the site statistics.

**How to undo:** Select **Manage**, then **Enable report**. The app shows "[name] enabled."

### Archive a report

1. Select **Manage**, then **Archive report**.
2. Read the message: "It leaves [site]’s history and every list. Its answers and photos are kept
   until you restore it."
3. Read the counts: **Answers kept** and **Photos kept**.
4. Optional: type a **Reason for archive (optional)**, at most 2000 characters. Other admins see it
   in the archived list.
5. Select **Archive report** to confirm, or **Cancel**.

**Result:** The app shows "[name] archived. Restore it from Reports, Archived."

**Who is affected:** Every user. The report leaves every list, the site history and the statistics.

**How to undo:** See [Restore or delete an archived report](#restore-or-delete-an-archived-report).

![Archive report 2026-512 dialog with Answers kept 4, Photos kept 0, and Cancel and Archive report buttons.](../images/user-guide/admin/21-archive-report-dialog.png)

> **Note:** This screenshot was taken before the **Reason for archive (optional)** field was added.

### Restore or delete an archived report

1. Select **Reports** in the tab bar.
2. Select **Archived** at the top of the page. The button shows the count, for example **Archived
   9**.
3. Read each report: the site, the visit date, the steward, the archive date, and the **Reason for
   archive** with "Recorded by [name] on [date]".
4. To put a report back, select **Restore**. The app shows "Report [number] restored to [site]."
   If the site was deleted, **Restore** is disabled. The report shows "Cannot restore this report
   because its site was deleted."
5. To delete a report for good, select **Delete for good**. Read the message: "The report, its
   answers and its photo files are removed. This cannot be undone." Read the counts. Select **Delete
   for good** to confirm, or **Cancel**.

> **Warning:** You cannot undo **Delete for good**.

![The Archived reports sheet with four reports. Each shows the site, visit date, steward and archive date, with Restore and Delete for good buttons.](../images/user-guide/screen-reference/reports-archived.jpg)

### Use the classic Inspection Reports list

1. Select **Manage**, then **Dashboard**. Select the menu button, then **Reports**.
2. Type in **Search by site, report number, or steward**, or use **Steward name**, **Sort by
   inspection date**, **Inspection date from** and **Inspection date to**.
3. Use **Previous** and **Next** to move between pages. The line "Page 1 of 156 · 3116 reports" shows
   where you are.
4. Select a report to open it.

![The classic Inspection Reports page with the search, filters, page controls and a list of reports with the site, number, date and steward.](../images/user-guide/screen-reference/inspection-reports.jpg)

## 11. Photos

### Edit or delete a photo

1. Select **Photos** in the tab bar, or open the photos of a site.
2. Select a photo. The photo viewer opens.
3. To change the details, select **Edit photo details**. Change **Caption** (at most 10,000
   characters), **Identifier**, **Photographer** (each at most 200 characters) or **Date**. Select
   **Save photo details**. The app shows **Photo details saved.** The editor closes and the viewer
   shows the updated photo details.
4. To delete the photo, select **Delete photo**. Read the message. Select **Delete photo** again to
   confirm, or **Cancel**.

> **Warning:** A deleted photo is removed from its report or site page, and the file is removed from
> storage. You cannot undo this action.

![Photo viewer with the caption, site, identifier, date and photographer, and the Edit photo details and Delete photo buttons.](../images/user-guide/admin/23-photo-admin-actions.png)

![Delete this photo dialog with Cancel and Delete photo buttons.](../images/user-guide/admin/24-delete-photo-dialog.png)

### Search all images in the classic Image Gallery

1. Select **Manage**, then **Dashboard**.
2. Select the **Image Gallery** card.
3. Type in the search field. You can search by site, caption, identifier, image name or date.
4. Select a picture to see its details.

![The classic Image Gallery with the search Riverlot 56 and photo cards that show the site, the title and the date.](../images/user-guide/screen-reference/admin-image-gallery.jpg)

## 12. Exports

### Export a PDF of a site

1. Open the site page. Select **Manage**, then **Export PDF**. The **Export PDF Report** dialog opens.
2. In **Quick options**, select the parts to include:
    * **Score Summary** ("Naturalness table"). On by default.
    * **Cover Page** ("Title page with summary"). On by default.
    * **Include Images**. "Off" by default. When it is on, set **Max images per inspection** (1 to
      20, default 5).
    * **Empty Answers**. "Only answered" by default. When it is on, it says "Show all fields".
3. Optional: set **From** and **To** in **Date Range**. Select **Clear dates** to remove them.
4. In **Select Inspections**, select the reports. Select **Select all active** or **Deselect all**.
   A disabled report shows **Disabled**. Select at least one report.
5. Optional: select **Advanced Options**. Set the **Sort Order** (**Newest First** or **Oldest
   First**) and the **Page Size** (**US Letter** or **A4**). In **Sections** and the question list,
   clear the sections and questions that you do not want. To remove personal answers, select **Leave
   out personal details**.
6. Select **Export PDF** at the bottom.
7. Wait. The button shows "Generating...". When the dialog says **Your PDF is ready.**, select
   **Open PDF (opens in a new tab)**.

You can also close the dialog and open the file later from [Recent exports](#get-an-exported-pdf).
If you change the settings, select **Export PDF** again to make a new PDF.

**If no report is selected:** The dialog says one of these. Select at least one report.

* "No inspections selected. Please select at least one."
* "Every report in this range is disabled. Select one to include it."
* "No reports in this range are active. Select one to include it."

![Export PDF Report dialog for a single inspection with Quick options and the open Advanced Options: Sort order, Page size and Sections.](../images/user-guide/admin/25-export-pdf-advanced.png)

### Export a PDF of one report

A steward can export a PDF of a report that they submitted. An admin can do this for every report.

1. Open the report.
2. Select **Export PDF** under **View site page**, or select **Manage**, then **Export PDF**.
3. Wait until **Your PDF is ready.** shows. Select **Open PDF (opens in a new tab)**.

![Report page. The Export PDF button shows Preparing... while the app makes the file.](../images/user-guide/admin/28-report-export-preparing.png)

### Export a PDF of many sites

1. On the **Sites** tab, use the search and the filters to show the sites that you want.
2. Select **PDF of N**. The dialog shows that the eligible sites come from the filtered list. It
   also shows how many sites you have selected, for example **270 of 270 Sites**.
3. In **Select Sites**, select or clear sites. Use **Select all** and **Deselect all** if necessary.
   With more than 10 sites, use **Search sites...** to find one.
4. Set the **Quick options**, the **Date Range** and the **Advanced Options**, as for one site.
5. Select **Export PDF**.

The PDF has the sites with reports that match the selection and the date range. If no report
matches, the PDF has one page that says "No inspections match your selection."

> **Note:** A PDF of many sites can take a long time to make. You can close the dialog and open the
> file later from Recent exports.

![The Export PDF Report dialog for 270 of 270 Sites. Quick options show Score Summary, Cover Page, Include Images Off and Empty Answers Only answered. Select Sites shows 270 of 270 selected.](../images/user-guide/screen-reference/admin-bulk-pdf.jpg)

### Get an exported PDF

1. On the **Sites** tab, select **More admin tools**.
2. Select **Recent exports**. The sheet shows "Your last 20 PDF exports."
3. Read the status of each export:
    * **Making**: the app is making the file. The sheet updates every few seconds.
    * **Open PDF (opens in a new tab)**: the file is ready. Select it.
    * **Failed**: the export did not work. Read the reason and export again.
4. Close the PDF tab to go back to the app.
5. If the PDF tab shows a file error, open the link again from **Recent exports**. The app makes a
   new link each time.

On the classic Protected Areas page, select **Exports** to see the same list.

![The classic Protected Areas page with the Recent Exports list open. It says No exports yet.](../images/user-guide/screen-reference/admin-recent-exports.jpg)

### Export all files

This export puts all stored images, GPX tracks and finished PDF exports in one ZIP file, for a
backup. Only an admin sees it.

1. Select **Manage** in the tab bar.
2. Scroll to **System settings**.
3. Under **Export all files**, select **Export all files**.
4. Keep the page open. The button shows **Preparing the ZIP…** and the text "This can take a few
   minutes. Keep this page open."
5. When the ZIP is ready, select **Download the ZIP**.

If another admin already started an export, the page follows that export.

**If it fails:** "The export did not start.", "The export status could not be read." or "The export
failed. Try again." Select **Export all files** again.

> **Note:** The ZIP file can be very large. Download it only when you need a backup. It has personal
> photos. Keep it safe.

![The Export all files card shows Preparing the ZIP... and the text This can take a few minutes. Keep this page open.](../images/user-guide/admin/29-export-all-files-started.png)

## 13. Organization tools

The organization tools are for partner organizations and volunteer work: organization sites,
reported site conditions, work orders, work parties and volunteer hours. For a full walk-through
with a test organization, see the [Proof of Concept Guide](proof-of-concept.md).

### Who can use the organization tools

* Any admin can use **Organizations**, **Manage work orders**, **Site conditions**, **Volunteer
  hours** and **Organization sites**.
* **Certification types**, **Schedule a work party** and **Certificate reviews** need an admin who
  is assigned to the organization. If your account is not assigned, Certification types says "No
  organization is assigned to your admin account." The **Schedule a work party** button does not
  show.
* No screen in the app assigns an admin to an organization. Ask a developer to add the assignment
  in the database.
* Only a Super-User can rename or remove an organization.

![The Certification types page with the message No organization is assigned to your admin account.](../images/user-guide/screen-reference/org-certification-types.jpg)

### Open the organization tools

1. Select **Manage**.
2. Select **Organization tools**. The **Organization** page opens.
3. Select a tool:
    * **Organizations**: "Find organizations and see their linked sites."
    * **Manage work orders**: "Create orders, schedule work parties and assign people."
    * **Site conditions**: "Review the problems volunteers reported."
    * **Volunteer hours**: "See completed and running volunteer time by work order."
    * **Organization sites**: "Add an organization site. Open the site page to add its boundary and assets."
    * **Certification types**: "Set up the certificates needed for work party roles."

![The Organization page with Manage work orders, Site conditions, Volunteer hours, Organization sites and Certification types.](../images/user-guide/screen-reference/organization-home.jpg)

> **Note:** The screenshot was taken before the **Organizations** link was added at the top.

### Organizations

1. On the **Organization** page, select **Organizations**.
2. Type in **Search organizations**.
3. Select an organization. Its page shows **Linked sites**. An archived site shows **Archived**.

A Super-User also sees **Edit name** and **Remove organization**.

### Create a work order

A work order is a job at one site, for example "Replace the trail marker".

1. On the **Organization** page, select **Manage work orders**. The **Work orders** page opens.
2. Under **New work order**, fill in:
    * **Order type**: **Repair** or **Standing inspection**. A standing inspection has no target
      date, asset, hours, skills or linked conditions. When you change the type, the app clears the
      fields that the new type does not use.
    * **Site** (required): select the site. When you change the site, the app clears **Asset** and
      the linked conditions.
    * **Asset** (repair only): select an asset at the site, or keep **No asset**.
    * **What to do** (required), at most 500 characters.
    * **Where**, at most 500 characters, for example "Meet at the trail entrance."
    * **Target date** (repair only, required). It cannot be in the past.
    * **Estimated hours** (repair only), from 0 to 9999, in steps of 0.25.
    * **Skills needed** (repair only). "Separate skills with commas, for example chainsaw,
      carpentry." Use at most 20 skills, each 1 to 50 characters.
    * **Conditions to link** (repair only): check the reported conditions that this order fixes.
      Only open conditions at this site that are not in another order show.
3. Select **Save work order**.

**Result:** The app shows "Work order #N saved." (or "Standing inspection order #N saved."). The order
shows under **Work orders** with the status **Open**.

**Who is affected:** Every approved user sees the open order on the **Work** tab, unless you limit it
to the assigned people. Linked conditions change to **In work order**.

**If it fails:** The app shows the problem under the field. For example: "Choose a site.", "Enter
what to do.", "Choose a target date.", "The target date is in the past." or "Condition #N is already
in work order #M." See [17. Troubleshooting](#17-troubleshooting).

You can also start a work order from [Site conditions](#review-site-conditions).

![The New work order form with Order type Repair, Site Choose a site, Asset No asset, What to do and Where.](../images/user-guide/screen-reference/org-work-orders.jpg)

### Find a work order

1. On the **Work orders** page, scroll to **Work orders**.
2. Select a **Status** filter: **All**, **Open** or **Completed**.
3. Select a **Pickup** filter: **All**, **Picked up** or **Not picked up**. "Picked up means a person
   chose the order themselves. An admin assignment does not count."

![The end of the New work order form with Target date, Estimated hours, Skills needed, Conditions to link and Save work order, and the Status and Pickup filters with No work orders yet.](../images/user-guide/screen-reference/org-work-order-list.jpg)

### Read a saved work order

Each order card shows:

* The title, the site and **Where**.
* **Number**, **Order type**, **Target date**, **Estimated hours**, **Skills needed**, **Linked
  conditions** and **Status** (**Open**, **Completed** or **Combined**).
* **Assigned people**. Each person shows **Picked up** or **Assigned**, and **Assigned**, **Reported
  done** or **Confirmed**. A person who reported the work shows the note, the tasks done and a link
  to the after photo.
* The visibility: "Only the assigned people see this order." or "Open to all approved users."
* **Completion**: what must happen before you close the order.
* **Work parties**: the scheduled work parties.

![A saved work order card: Replace the trail marker (demo) with Number #1, Order type Repair, Status Open, Assigned people with Assign people and Edit work order, Completion with Confirm and close, and Work parties with Schedule a work party.](../images/user-guide/screen-reference/org-work-order-details.jpg)

![A saved work order with attached conditions and their location pins.](../images/user-guide/poc/18-work-order-saved.png)

### Assign people to a work order

1. On the order card, select **Assign people**. The **Assign people to #N** sheet opens.
2. Type a name, an email or a member number in **Search people**. The search looks at all people.
3. Select a person to add them. Select them again to remove them. The app saves each change at once.
4. Optional: check **Only the assigned people see this order**. Then other volunteers do not see the
   order on the Work tab.
5. Select **Done**.

**Who is affected:** The assigned people see the order on the **Work** tab and can report it done.

### Edit a work order

1. On the order card, select **Edit work order**.
2. Change **What to do** or **Where**. For a repair order, you can also change **Target date**,
   **Estimated hours**, **Skills needed** and **Asset**. "The site, order type and linked tasks
   cannot change."
3. Select **Save work order**.

You can edit only an open order. To edit a completed order, reopen it first.

### Close a work order

Close an order when the work is done and checked. A person must first report the work done with an
after photo.

1. On the order card, read **Completion**. It says, for example, "A person reported the work done.
   Check the work, then confirm and close."
2. Open the after photo and check the work.
3. Select **Confirm and close**. The app does not ask you to confirm.

**Result:** The status changes to **Completed**. "This order is completed." The linked conditions
change to **Resolved**. The assigned people change to **Confirmed**.

**If it fails:**

* "Still clocked in: [names]. Clock out first." Ask the volunteers to clock out.
* "A person must report the work done with an after photo before you close the order."
* "Check every linked task before you close the order. Not done: #x."

**How to undo:** Select **Reopen** on the completed order. The conditions stay resolved. Confirmed
people go back to **Assigned**, so they can report again.

### Delete a work order

You can delete only a completed order.

> **Warning:** You cannot undo this action.

1. On a completed order, select **Delete for good**.
2. Read the message: "This removes the order from the lists for good. Its recorded volunteer hours
   stay in the reports."
3. Select **Delete for good** to confirm, or **Cancel**.

The linked conditions go back to **Reviewed**.

### Schedule a work party

A work party is a planned time when volunteers meet to do the work of an order. You can schedule a
work party only for an open repair order at an active site of an organization that you manage.

1. On the order card, select **Schedule a work party**. The **Schedule a work party** page opens.
2. Under **Time and place**, fill in ("Enter the start and end in Edmonton time."):
    * **Start** (required): the date and time.
    * **End** (required): after the start.
    * **Meeting point** (required), at most 240 characters.
    * **Hazard briefing** (required), at most 1000 characters.
3. Under **Volunteer roles**, set the roles. "Include a First Aider and select a First Aid
   certificate type."
    * **First Aider** is always there. Type the **Spots for First Aider** (1 to 9999). Open
      **Certificates** and select a certificate type.
    * To add a role, select it in **Role to add** (**Leader**, **Chainsaw Operator** or **General
      Labourer**) and select **Add role**. Type the spots. Optional: select the certificates that the
      role needs.
    * To remove a role, select **Remove**.
4. Select **Schedule work party**, or **Cancel**.

**Result:** The **Work orders** page opens at the order. It shows "Work party scheduled."

**Who is affected:** Volunteers see the work party on the **Work** tab and can sign up for a role.

**If it fails:** For example "The end time must be after the start time.", "Add at least one First
Aider spot.", "Choose a certificate type for the First Aider." or "This work order already has a work
party on that Edmonton date." If the page says "Add a certificate type for this organization before
you schedule.", see [Certification types](#certification-types).

![The Schedule a work party page with Time and place: Start, End, Meeting point and Hazard briefing, and Volunteer roles.](../images/user-guide/screen-reference/org-work-party.jpg)

### Review site conditions

A condition is a problem that a volunteer reported at a site, for example a broken fence.

1. On the **Organization** page, select **Site conditions**.
2. Use the filters: **Site**, **Severity** (**Low**, **Medium** or **High**) and **Status**
   (**Reported**, **Reviewed**, **In work order** or **Resolved**).
3. For a new condition, select a severity and select **Mark reviewed**. To change the severity
   later, select it and select **Save severity**.
4. To make a work order, check the conditions. They must be at one site. Select **Create work order
   (N)**. The work order form opens with the site and the conditions filled in.

A condition moves forward only: Reported, Reviewed, In work order, Resolved. It never goes back,
except when you delete its closed work order.

![The Site conditions page with the filters Site, Severity and Status, a Create work order button, and the text No conditions match.](../images/user-guide/screen-reference/org-site-conditions.jpg)

### See volunteer hours

1. On the **Organization** page, select **Volunteer hours**.
2. Check the **Start date** and the **End date**. The default is the last 30 days. "The report uses
   each shift’s clock-in date in Edmonton."
3. Select **Run report**.
4. Read **Completed time**: the total, then one row for each person and order, with the site and the
   time.
5. Read **Still clocked in**: the people who have not clocked out yet, with the start time.

If the dates are wrong, the app shows "Enter a start date and an end date." or "The end date cannot
be before the start date."

![The Volunteer hours page with Start date 2026-10-27, End date 2026-11-25 and Run report.](../images/user-guide/screen-reference/org-volunteer-hours.jpg)

![Volunteer hours results with Completed time: 0 hours and No completed volunteer time in this range, and Still clocked in with No volunteer is clocked in for this range.](../images/user-guide/screen-reference/org-volunteer-hours-result.jpg)

![Volunteer hours results with Completed time: 1 hour 30 minutes for Demo Volunteer on Replace the trail marker (demo).](../images/user-guide/screen-reference/org-volunteer-hours-demo.jpg)

### Organization sites

Use this to add land that is not in the provincial data, and to link it to an organization.

1. On the **Organization** page, select **Organization sites**.
2. Select the **Organization**.
3. Under **Add a site**, type the **Site name** (required, at most 200 characters).
4. Select **Add site**. The app shows "[name] was added."
5. Under **Sites of this organization**, select the site. Its site page opens. Each row shows
   **Boundary saved** or **No boundary yet**.
6. On the site page, upload the boundary and add the assets. See the
   [Proof of Concept Guide](proof-of-concept.md).

**If it fails:** "A site with this name already exists." or "The site could not be saved because of
a database ID conflict. Ask a developer to resync the site ID counter."

![The Organization sites page with Organization Edmonton Area Land Trust, Add a site with Site name and Add site, and Sites of this organization with No sites yet.](../images/user-guide/screen-reference/org-sites.jpg)

### Certification types

A certification type is a kind of certificate, for example "First aid". A work party role can need
one. You need an organization assignment for this page. See
[Who can use the organization tools](#who-can-use-the-organization-tools).

1. On the **Organization** page, select **Certification types**.
2. If you manage more than one organization, select the **Organization**.
3. Under **Add a certification type**, fill in:
    * **Name** (required), at most 200 characters. You cannot change it later.
    * **Description**, at most 4000 characters.
    * **Issuer**, at most 200 characters.
    * **Expiry date required**: checked by default. Keep it checked when the certificate must have
      an expiry date.
4. Select **Add type**.

**Result:** The app shows "[name] was saved." The type is in the list and in the work party form at
once.

To change a type, select **Edit**, change the fields, and select **Save changes**. You cannot delete
a type.

**If it fails:** "This organization already has a certification type with that name." Use another
name.

![The Certification types page with Organization Documentation Demo a2133d and the Add a certification type form: Name, Description, Issuer and Expiry date required.](../images/user-guide/screen-reference/org-certification-types-demo.jpg)

## 14. What volunteers see on the Work tab

Volunteers use the **Work** tab to clock in, sign up and report work. You do not manage this tab,
but you must know what the volunteers see. For their full steps, see the
[Proof of Concept Guide](proof-of-concept.md).

* When there is no open order, the tab says "No open work orders. An admin opens a work order before
  a volunteer can clock in."
* Each open order shows the number, the site, the type and the target date, and the work parties.
* **Clock in** starts a timer: "Clocked in since 11:55 a.m. · 0 min so far". **Clock out** stops it:
  "Your time was saved: N minutes." The total shows as "Your time on this order".
* **Pick up this order** lets the volunteer report the work done. "Other people can pick it too."
* **Report done** asks for the tasks done, a note and an after photo.
* In a work party, the volunteer selects **Sign up as [role]**. A role that needs a certificate
  needs an approved certificate that is valid on the work party date.

After a volunteer reports the work done, they cannot clock in again until you reopen the order.

![The Work tab with No open work orders.](../images/user-guide/screen-reference/volunteer-work.jpg)

![An open work order on the Work tab with Work parties, Your time on this order 1 h 30 min, Clock in and Pick up this order.](../images/user-guide/screen-reference/volunteer-open-order.jpg)

![A running clock: Clocked in since 11:55 a.m. 0 min so far, and a Clock out button.](../images/user-guide/screen-reference/volunteer-clock-running.jpg)

![After clock-out: Your time was saved: 0 minutes, and the Clock in button.](../images/user-guide/screen-reference/volunteer-clock-completed.jpg)

![An expanded work party with the start and end, Meeting point, Hazard briefing and the General Labourer role with Sign up as General Labourer.](../images/user-guide/screen-reference/volunteer-party-signup.jpg)

## 15. Classic admin tools

The classic tools open in the older classic view. To move between them, select the menu button
(three lines) at the top right. The menu has **Dashboard**, **Account Management**, **Sites**,
**Reports**, **Archived Reports**, **Form Editor**, **Access terms** and **Logout**. Select the home
button to go back to the app.

![The Admin Dashboard with the admin menu open: Dashboard, Account Management, Sites, Reports, Archived Reports, Form Editor, Access terms and Logout.](../images/user-guide/screen-reference/admin-menu.jpg)

### Admin Dashboard

The dashboard shows statistics about the inspection reports. It does not show activity points.

1. Select **Manage**, then **Dashboard** under **Classic tools**.
2. Read **Active SIR Overview**: "Report statistics include active, unarchived SIRs across all
   dates."
    * **Total Reports**: the number of active reports that are not archived. Under it, the dashboard
      shows how many are on inactive sites, how many have no current site, and the number that
      **Reports > All** shows.
    * **Image Gallery**: the number of images. Select it to open the
      [Image Gallery](#search-all-images-in-the-classic-image-gallery).
    * **Last Record**: the creation date of the latest active report.
3. Read the charts **Active SIR Naturalness Distribution** and **Top 5 Sites by Active SIRs**.

![The Admin Dashboard with Total Reports 3116, Image Gallery 146 images, Last Record Oct 5, 2026, the Naturalness Distribution and the Top 5 Sites by Active SIRs.](../images/user-guide/screen-reference/admin-dashboard.jpg)

> **Note:** The screenshot still shows the **Export all files** card. That card is now in **Manage**,
> under **System settings**. See [Export all files](#export-all-files).

### Read the Active SIR Summary

1. On the dashboard, scroll to **Active SIR Summary**.
2. Optional: set **From date** and **To date**. Both dates are included. Select **Apply date range**.
   Select **Clear dates** to remove them.
3. Read the cards **Active SIRs**, **Sites with Active SIRs** and **Last Active SIR**.
4. Read the tables **Active SIRs by Site**, **Active SIRs by Steward Name**, **Active SIRs by Q42
   Visit Reason** and **Active SIR Q31 Naturalness Spread**.

If the start date is after the end date, the dashboard says "The start date must not be after the
end date."

![The Active SIRs by Site and Active SIRs by Steward Name tables with Category and Active SIR count columns.](../images/user-guide/screen-reference/admin-dashboard-summary.jpg)

### What each report total includes

The app has three report totals. They use different rules, so they do not match.

| Total | Counts a report when |
| --- | --- |
| Admin Dashboard **Total Reports** | The report is active and not archived. The site can be active, inactive, archived or missing. |
| Classic Protected Areas **Total Reports** | The report is not archived. Disabled reports are also counted. |
| **Reports > All** | The report is active and not archived, and its site is active and not archived. |

To see the reports on inactive sites:

1. On the dashboard, select **Show reports on inactive sites**. Or open **Reports**, select **All**,
   and select **Include reports on inactive sites**. Only admins see this option.
2. To see the reports of one inactive site, open its site page. Admins can open an inactive site.

Disabled reports and archived reports are not in the dashboard total. Archived reports are in
**Archived** on the Reports tab.

### Inspection form editor

The form editor changes the questions of the inspection form.

> **Caution:** A change in the form editor changes the form for every steward at once.

1. Select **Manage**, then **Inspection form editor** under **Classic tools**. The **Form Editor**
   opens.
2. Select a section in **Sections**. The middle panel shows its questions. The chips (**Radio**,
   **Checkbox**, **Text**, **Image**, **Date**) show how many questions of each type the section has.
3. To change a question, select the pencil button. Change the **Question Title**, **Description /
   Subtext**, **Question Type**, **Required** or **Options**. Keep at least one active choice for
   **Radio** and **Checkbox** questions and enter text for every active choice. Select
   **Save Changes**.
4. To hide a question, select the eye button. The question shows **Hidden**, and stewards do not see
   it. Select the eye button again to show it.
5. To change the order, drag a question by its handle.
6. To go back, select **Back**.

![The Form Editor with the Sections list, the Site Inspection Form with the General section, the hidden Emergency Details question, and the Preview panel.](../images/user-guide/screen-reference/admin-form-editor.jpg)

### Add a question to the inspection form

1. In the **Form Editor**, select the section.
2. Select **Add Question**. The **New Question** form opens. The **Preview** panel shows a
   **LIVE DRAFT**.
3. Type the **Question Title**. It must end with the question number in brackets, for example
   `Question Test (Q70)`.
4. Optional: type the **Description / Subtext**. Use **B**, **U**, **I** and the link button to
   format it.
5. Type the **Question Key**. It must be `Q`, the same number as the title, an underscore, and letters
   and numbers only, for example `Q70_QuestionTest`. Do not use spaces.
6. Select the **Type**: **Radio**, **Checkbox**, **Text**, **Image** or **Date**.
7. Check **Required question** if every steward must answer it.
8. For **Radio** and **Checkbox**, type each choice in **Answer Options**. Select **Add option** for
   more choices. Type at least one option.
9. Select **Add Question**, or **Cancel**.

**Result:** The app shows "Question added successfully". The question is at the end of the section.

**If it fails:**

* "Must be in this format: Question Test (Q70)". Correct the title.
* "Must be in format: Q70_QuestionTest (letters and numbers only after underscore, no spaces)".
  Correct the key.
* "Q number in title must match question key". Use the same number in both.
* "This question key or one of its options already exists." Use another number or key.

![The New Question form with Question Title, Description / Subtext, Question Key, Type and Required question, and a live draft preview with Option 1 and Option 2.](../images/user-guide/screen-reference/admin-form-add-question.jpg)

## 16. What an admin cannot do

* An admin cannot delete or reject their own account.
* An admin cannot delete the account of a person who uploaded a volunteer certificate.
* An admin cannot delete a site that is not archived. Archive it first.
* A site, report, photo, work order, API token or account that you deleted cannot come back.
* An admin cannot delete a person or change a member number. A merge, a login move and a report
  assignment can be undone, but an undo cannot.
* An admin who is not a Super-User cannot merge people, undo a merge, or rename or remove an
  organization.
* A membership change cannot be undone from History. Set the old values again.
* An admin cannot assign themselves to an organization in the app. A developer must do it.
* An admin cannot delete a certification type or change its name.

## 17. Troubleshooting

Find the message that the app shows. Then do the action in the right column.

| Message | Where | What to do |
| --- | --- | --- |
| "Only admins manage the organization" | Manage | Your account is not an admin. Ask another admin to give you the **Admin** role. |
| "[email] was not approved. Try again." | Accounts, People | Reload the page. Then select **Approve** again. |
| "The decision was not saved. Reload and try again." | Accounts | Another admin changed the account. Reload the page and check the state. |
| "You cannot reject your own account." | Accounts | Ask another admin to do it. |
| "The passwords don’t match." | Edit account, Add a person | Type the same password in both fields. |
| "Use at least 6 characters." | Edit account, Add a person | Type a longer password. |
| "[email] was added. SAPAA could not confirm whether the verification email was sent. Ask the recipient to check their inbox and spam folder." | Add a person | The account is saved. Ask the person to check their spam folder. |
| "This account no longer exists" | Accounts | Reload **Accounts** to update the list. |
| "The server could not delete the account" or "This account could not be deleted" | Accounts | Reload **Accounts** before retrying. If the message keeps appearing, contact your SAPAA administrator. |
| "The account deletion could not be confirmed" | Accounts | Reload **Accounts** to check whether the account is still there before you try again. |
| "The terms changed. Reload this page before saving." | Access terms | Reload the page, read the new terms, then edit again. |
| "Enter a reason for rejection." | Certificate review | Type a reason in **Review notes**. |
| "You do not manage this organization." | Certificate review, Certification types, Schedule a work party | Ask a developer to assign your admin account to the organization. |
| "No organization is assigned to your admin account." | Certification types | Ask a developer to assign your admin account to the organization. |
| "Pick an expiry date within the next year." | API tokens | Select a date from tomorrow to one year from today. |
| "A site with this name already exists." | Add site, Organization sites | Use another name, or open the site that exists. |
| "That protected area is already linked to a site." | Add site, Edit site | Select another protected area. |
| "The site could not be saved because of a database ID conflict. Ask a developer to resync the site ID counter." | Add site, Organization sites | Report it to the developers. |
| "Links must start with http:// or https://" | Links and visibility | Add `https://` at the start of the link. |
| "Each score must be a whole number from 0 to 5." | Score site | Select a number from 0 to 5 for each score. |
| "The scores were not saved. Try again." | Score site | Select **Score site** or **Edit scores** and save again. |
| "Only an Admin can change the scores." | Score site | Your account is not an admin. Ask another admin to give you the **Admin** role. |
| "The to-visit priority could not be loaded." | Site page | Reload the page. If the message stays, check that you are signed in with an approved account. |
| "Report data didn’t load, so exports are off. Close and reopen to retry." | Manage site | Close the menu and open it again. |
| "The connected records didn’t load. Close and try again." | Archive site, Delete for good | Close the dialog and open it again. |
| "[name] deleted. Photo cleanup is pending. Use Retry photo cleanup." | Delete for good | Open **Archived** and select **Retry photo cleanup**. |
| No message, and the report does not save | Edit report | Reload the page and make the change again. If it still fails, tell the SAPAA app team. |
| "No inspections selected. Please select at least one." | Export PDF | Select at least one report in **Select Inspections**. |
| "The PDF export timed out. Try again later." | Export PDF | Export fewer sites or reports, or try later. |
| "The file is larger than 50 MB." | Upload KML/KMZ | Split the file, or save it as KMZ (compressed). |
| "The target date is in the past." | Work orders | Select today or a later date. |
| "Condition #N is at another site. One work order covers one site, so make one order per site." | Work orders | Make one work order for each site. |
| "Still clocked in: [names]. Clock out first." | Confirm and close | Ask the volunteers to clock out, then close the order. |
| "A person must report the work done with an after photo before you close the order." | Confirm and close | Ask an assigned person to select **Report done** with a photo. |
| "Reopen the work order before you edit it." | Edit work order | Select **Reopen** on the order first. |
| "This work order already has a work party on that Edmonton date." | Schedule a work party | Select another date. |
| "This organization already has a certification type with that name." | Certification types | Use another name. |
| "Must be in this format: Question Test (Q70)" | Form Editor | End the title with the number in brackets, for example (Q70). |
| "Add at least one answer option." | Form Editor | Enter a choice for the Radio or Checkbox question before you save. |
| "Enter text for every active answer option." | Form Editor | Fill in each blank choice before saving your edit. |
| "This question key or one of its options already exists." | Form Editor | Use another question number and key. |

If a message is not in this list, reload the page and try again. If the problem stays, write down the
message and the steps, and tell the SAPAA app team. See also the [FAQ](faq.md).
