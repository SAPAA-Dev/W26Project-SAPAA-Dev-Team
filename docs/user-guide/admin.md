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
| Tab bar | **Sites**, **Reports**, **Photos**, **You** | Also **Users** |
| Sites list | Search, filters, list and map | Also the admin bar: **Add site**, **Inactive**, **Archived**, **PDF of N**, **Upload KML/KMZ** and **More admin tools** (...) |
| Site page | **Start inspection**, photos, map | Also **Assign steward** (or **Change steward**), **Manage**, and **Score site** for the to-visit priority |
| Report page | **Edit answers** and **Export PDF** for own reports | Also **Manage** for all reports |
| Reports tab | Reports | Also **Archived** |
| Photo viewer | **Edit photo details** for own photos | Also **Delete photo** for all photos |
| Settings | Account and help | Also **Admin tools** |

![Sites list for an admin. The admin bar under the search shows Add site, Inactive, Archived, PDF of 37, Upload KML/KMZ and a More button. The tab bar shows a Users tab.](../images/user-guide/admin/01-sites-admin-bar.png)

### Open the admin tools in Settings

1. Select **You** in the tab bar.
2. Select **Settings** (the button at the top of the page).
3. Go to **Admin tools**.

The **Admin tools** group has three links:

* **Accounts and approvals**. It shows how many people wait for approval.
* **Inspection form editor**. This link opens the classic view.
* **Dashboard**. This link opens the classic view.

![Settings page. The Admin tools group shows Accounts and approvals with 2 people waiting for approval, Inspection form editor and Dashboard. The last two show Opens classic view.](../images/user-guide/admin/02-settings-admin-tools.png)

## Accounts and approvals

A new person signs up on the **Create Account** page. The app tells them that an admin must approve the account.
They cannot use the app until you approve them.

![The message that a new user sees after sign-up: One more step to go. It shows three steps: Account created, Verify your email and Admin approval.](../images/user-guide/admin/03-signup-waiting.png)

### Approve a new account

1. Select **Users** in the tab bar. The **Accounts** page opens.
2. Select **Waiting**. The list shows only the accounts that wait for approval.
3. Find the account. To find it fast, type the email in **Search by email**.
4. Select **Approve**.

The app shows "... approved. They can sign in now." The account moves to **Approved**.

![Accounts page with the Waiting filter. One account shows Steward, Waiting for approval and an Approve button.](../images/user-guide/admin/04-accounts-waiting.png)

![Accounts page after the approval. The Waiting count is 0 and a message says that the account is approved.](../images/user-guide/admin/05-account-approved.png)

### Reject an account

1. On **Accounts**, select the person to open **Edit account**.
2. Turn on **Rejected**, below **Approved**.
3. Select **Save account**. The person can still sign in and use **Check status** to see the decision.

To change the decision, find the person under **People**, turn on **Approved**, and save.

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

## Site admin tools

### Add a site

1. On the **Sites** tab, select **Add site**.
2. Type the **Site name**. The app suggests names from the SAPAA map. If a site with the same name exists, the app shows a warning.
3. Optional: In **County**, type part of the name and select the county.
4. Optional: In **Protected area**, search by name, FID or type. This links the site to its boundary on the map.
5. Select **Add site**.

A new site is active and has no steward. The app opens the new site page.

![Add a site sheet with Site name Docs Test Site, County Strathcona and an empty Protected area field.](../images/user-guide/admin/07-add-site.png)

### Open the Manage menu of a site

1. Open the site page.
2. Select **Manage** at the top of the page.

The **Manage site** menu has these items:

* **Edit site**: name, county, protected area and active.
* **Links and visibility**: what stewards see on the site page.
* **Steward**: the steward of the site.
* **Boundary colour**: the colour of the area outline on the map.
* **Export PDF**, **Download CSV** and **Download JSON**: the reports of this site.
* **Data quality**: reports that do not have all the data.
* **Archive site**.

![Manage site menu with Edit site, Links and visibility, Steward, Boundary colour, Export PDF, Download CSV, Download JSON, Data quality and Archive site.](../images/user-guide/admin/08-manage-site-menu.png)

### Edit a site

1. Select **Manage**, then **Edit site**.
2. Change the **Site name**, **County** or **Protected area**.
3. Select **Save site**.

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

Hidden items stay saved. Admins always see the steward.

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
2. Type a score from 0 to 5 in each field: **Abuses**, **Biological imperatives** and **Time since the last visit**.
3. Select **Save**.

The page shows the total, for example "To-visit priority: 12 of 15".

![Priority form on the site page with Abuses 3, Biological imperatives 4 and Time since the last visit 5, and Save and Cancel buttons.](../images/user-guide/admin/13-priority-form.png)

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
3. Read the counts. Only the site record goes. Its reports, answers and photos stay in the database, with no site. Map boundaries do not change.
4. Select **Delete for good** to confirm, or **Cancel**.

> **Warning:** You cannot undo this action.

![Delete Docs Test Site for good dialog with the counts of connected records, and Cancel and Delete for good buttons.](../images/user-guide/admin/18-delete-site-dialog.png)

## Report admin actions

1. Open a report. Use the **Reports** tab, or the report list on a site page.
2. Select **Manage** under the report.

The menu has these items:

* **Edit answers**: correct typing errors and wrong answers.
* **Change report owner**: give the report to an approved account.
* **Disable report** (or **Enable report**): hide the report from stewards and from the site statistics.
* **Export PDF**: a PDF of this report only.
* **Archive report**.

![Report 2026-512 menu with Edit answers, Change report owner, Disable report, Export PDF and Archive report.](../images/user-guide/admin/19-report-manage-menu.png)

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
3. Optional: Select **Advanced Options**. Set the **Sort Order** and the **Page Size**. In **Sections** and the question list, clear the sections and questions that you do not want in the PDF.
4. Select **Export PDF**.

The app makes the PDF in the background. Get the file from **Recent exports** (see below).

![Export PDF Report dialog for a single inspection with Quick options and the open Advanced Options: Sort order, Page size and Sections.](../images/user-guide/admin/25-export-pdf-advanced.png)

### Export a PDF of many sites (bulk SIR export)

1. On the **Sites** tab, use the search and filters to show the sites that you want.
2. Select **PDF of N**. N is the number of sites in the list.
3. In **Select sites**, select or clear sites. Use **Select all** and **Deselect all** if necessary.
4. Select the options, then select **Export PDF**.

> **Note:** A PDF of many sites can take a long time to make.

![Export PDF Report dialog for 39 of 39 sites, with Quick options and the Select sites list.](../images/user-guide/admin/26-bulk-pdf-dialog.png)

### Get an exported PDF

1. On the **Sites** tab, select **More admin tools** (...).
2. Select **Recent exports**. The sheet shows your last 20 PDF exports.
3. Wait until the export shows **Download**. While the app makes the file, it shows **Making**.
4. Select **Download**.

![Recent exports sheet with two One report exports and a Download button for each.](../images/user-guide/admin/27-recent-exports.png)

### Export one report as a steward does

A steward can export a PDF of a report that they submitted. An admin can do this for all reports.

1. Open the report.
2. Select **Export PDF** under **View site page**.
3. Wait. The button shows **Preparing...**, then **Downloaded**. The browser saves the file.

![Report page. The Export PDF button shows Preparing... while the app makes the file.](../images/user-guide/admin/28-report-export-preparing.png)

### Export all files

This export puts all stored images, GPX tracks and finished PDF exports in one ZIP file, for backup.
It is on the classic dashboard.

1. In Settings, select **Dashboard** (classic view).
2. In **Export all files**, select **Export all files**.
3. Keep the page open. The button shows **Preparing the ZIP...**. This can take some minutes.
4. When the ZIP is ready, select **Download the ZIP**.

> **Note:** The ZIP file can be very large. Download it only when you need a backup.

![Classic Admin Dashboard. The Export all files card shows Preparing the ZIP... and the text This can take a few minutes. Keep this page open.](../images/user-guide/admin/29-export-all-files-started.png)

## Classic view tools

### Inspection form editor

The form editor changes the questions of the inspection form. It opens the classic view.

1. Select **You**, then **Settings**.
2. In **Admin tools**, select **Inspection form editor**.
3. Select a section in **Sections**.
4. To add a question, select **Add Question**.
5. To change a question, select the pencil button. To hide or show a question, select the eye button.
6. To go back, select **Back**.

![Classic Form Editor with the Sections list, the questions of Visit details and a Preview panel.](../images/user-guide/admin/30-classic-form-editor.png)

### Dashboard

The dashboard shows statistics about the inspection data. It opens the classic view.

1. In **Admin tools**, select **Dashboard**.
2. Read **Total records**, **Image gallery**, **Last record** and the charts.
3. To see all images, select **Image gallery**.

![Classic Admin Dashboard with Export all files, Total records, Image gallery, Last record, Naturalness distribution and Top 5 sites.](../images/user-guide/admin/31-classic-dashboard.png)

## What an admin cannot do

* An admin cannot delete their own account.
* An admin cannot delete a site that is not archived. Archive it first.
* A deleted site, report, photo or account cannot be restored.
