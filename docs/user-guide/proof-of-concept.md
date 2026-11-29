# Proof of Concept Guide

> **Code checked on November 27, 2026, on `sprint-5` at `8e245e2a`.**
> The proof of concept (PoC) screens are in the app code. They are under **Manage** →
> **Organization tools** (`/v2/org`), on the site page and on the **Work** tab. The
> [screen reference](screen-reference.md#organization-tools) has captures of the SAPAA Dev production
> app from November 25, 2026 that show these screens.
> The [winter handoff](../winter-handoff.md#where-the-poc-runs) says that the PoC migrations run only
> on a separate PoC or test database. Before you enter real records, ask the app owner which
> database the app uses. The Riverlot 56 field test is on **Sunday, November 29, 2026**; the final
> time is not confirmed.

Frank's [source folder and transcript](../poc-source-register.md) are recorded in MkDocs.
The [requirements and app check](../poc-client-requirements.md) lists features that are present,
features that remain incomplete, and decisions that still need an answer. A guide step is not
proof that an open story has passed all its ATs or the client's review.

This page shows how an organization admin and a steward use the proof of concept (PoC) for
organizational stewards. The path is the one that the client calls the core business process:

1. An admin adds a site, its boundary and its assets.
2. A steward reports a problem on the site with a map pin and a photo.
3. The admin reviews the problem.
4. The admin puts the problems in one work order with a date, hours and skills.
5. People pick up the work order, or the admin assigns them.
6. A person reports the work done, and the admin confirms and closes the order.

The user stories are in [PoC backlog](../poc-backlog-polished.md) and [PoC backlog review](../poc-backlog-review.md).

## What is in the app

Each feature below has merged code on `sprint-5`. The [winter handoff](../winter-handoff.md#built-features)
records the pull request and the open browser checks of each story.

| Section | User story | Where in the app |
| --- | --- | --- |
| [Open the organization tools](#open-the-organization-tools) | Hub for the stories below | **Manage** → **Organization tools** |
| [Manage organizations](#manage-organizations) | F023 Find, view, rename and remove organizations | **Organizations** |
| [Manage certification types](#manage-certification-types) | US 9.0.4 Certification types | **Certification types** |
| [Add a site](#add-a-site) | US 8.0.2 Add a site that is not in the government data | **Organization sites** |
| [Upload a site boundary](#upload-a-site-boundary) | US 8.0.3 Upload a GeoJSON or KML site boundary (US 8.0.4 KML is part of it) | Site page, **Site boundary** |
| [Record site assets](#record-site-assets) | US 8.0.6 Record fixed site assets, and edit them (#535) | Site page, **Assets** |
| [Report a site condition](#report-a-site-condition-steward) | US 10.0.2 Report a site condition with a pin and photo | Site page, **Site conditions** |
| [Review site conditions](#review-site-conditions) | US 10.0.3 Review site conditions | **Site conditions** |
| [Create a work order](#create-a-work-order) | US 10.0.4 Create a work order, US 10.0.5 Combine nearby conditions into one work order, US 10.0.1 Standing work order | **Manage work orders** |
| [Assign people and report done](#assign-people-and-report-done) | US 10.0.4 and US 11.0.4 | **Manage work orders**, **Work** tab |
| [Close, reopen or delete a work order](#close-reopen-or-delete-a-work-order) | US 11.0.4 Close a work order with an after photo | **Manage work orders** |
| [Schedule a work party](#schedule-a-work-party) | US 11.0.1 Schedule a work party | **Manage work orders** |
| [Sign up for a work party role](#sign-up-for-a-work-party-role) | US 11.0.2 Certified role sign-up | **Work** tab |
| [Clock in and out](#clock-in-and-out) | US 11.0.3 Clock in and out on a work order | **Work** tab |
| [See volunteer hours](#see-volunteer-hours) | US 13.0.1 Volunteer hours report | **Volunteer hours** |
| [Upload and review certificates](#upload-and-review-certificates) | US 9.0.6 Upload my certificate, US 9.0.7 Approve a certificate | **You**, and **Manage** → **Certificate reviews** |
| [Delete a site for good](admin.md#delete-a-site-for-good) | Site deletion (#533) also deletes the PoC records of the site | **Sites** → **Archived** |

## What is still a proposal

These parts are not in the app. They are proposals in the [PoC backlog](../poc-backlog-polished.md)
or open client decisions.

* No screen adds an organization admin. A database operator adds `organization_admins` rows by
  hand (see [Run the PoC](../winter-handoff.md#run-the-poc)).
* You cannot delete one asset or one condition. You cannot retire a certification type or set
  equivalent certificates.
* The **Site conditions** list and the **Volunteer hours** report show the records of every
  organization. They do not filter by the organizations of the admin.
* A volunteer cannot clock in without a signal (US 11.0.9), enter hours by hand (US 11.0.5) or
  correct hours (US 11.0.6).
* Equipment, organization profiles, external contacts, site obligations, certificate expiry
  warnings and the other reports are not started. The list is in
  [Stories for the winter team](../winter-handoff.md#stories-for-the-winter-team).
* The wider v4 gaps (inventories, obligations, wildlife records, GIS export) are in
  [PoC client requirements](../poc-client-requirements.md#what-does-not-match-the-app).

## Before you start

* Open an app that has the PoC code and migrations. Ask the app owner which database it uses. This
  source check did not write to production.
* For the admin sections, sign in with an approved **Admin** account.
* **Certification types**, **Schedule a work party** and **Certificate reviews** also need an
  `organization_admins` row that links your login to the organization. No screen adds it. The table
  comes from `webapp/supabase/migrations/20261110010000_create_certification_types.sql` (see the
  [schema notes](../proposed-certification-schema.md)). Without the row, these pages show no
  organization or no orders to schedule.
* For [Report a site condition](#report-a-site-condition-steward) and
  [Clock in and out](#clock-in-and-out), sign in with any approved account (a steward or an admin).
* To upload a boundary, have a `.geojson`, `.json` or `.kml` file with a polygon in WGS84 (longitude and latitude).
* To add a photo to a report, use a JPEG, PNG, WebP or HEIC photo.

### What each role can do

| Action | Steward | Admin |
| --- | --- | --- |
| See the site conditions, their pins and the assets on a site page | Yes | Yes |
| Report a site condition with a pin and a photo | Yes | Yes |
| Clock in and out on an open work order | Yes | Yes |
| Sign up for a work party role you qualify for | Yes, on orders you can access | Yes, on orders you can access |
| Pick up an open work order and report it done | Yes | Yes |
| Open **Manage** → **Organization tools** (sites, conditions, work orders) | No | Yes |
| Add a site, upload a boundary, add or edit an asset | No | Yes |
| Review a condition and create a work order | No | Yes |
| Assign people, edit, close, reopen or delete a work order | No | Yes |
| Find organizations and see their linked sites | No | Yes |
| Rename or remove an organization | No | Super-User only |
| Manage certification types | No | Only for organizations assigned to the admin |
| Schedule a work party | No | Only for organizations assigned to the admin |
| Upload a certificate | Yes | Yes |
| Approve or reject a certificate | No | Only for organizations assigned to the admin |

If a steward opens an organization page, the page does not load the data. It shows
"Only an organization admin can do this."

![The Site conditions page for a steward. The list shows "Conditions did not load" and "Only an organization admin can do this."](../images/user-guide/poc/20-steward-refused.png)

### What the PoC cannot do yet

* You cannot delete one asset or one condition. An admin can
  [delete an archived site for good](admin.md#delete-a-site-for-good). That also deletes the
  assets, conditions, work orders and work parties of the site.
* A person who reports the work done cannot clock in again until an admin reopens the order.
* See [What is still a proposal](#what-is-still-a-proposal) for the other gaps.

## Open the organization tools

1. Select the **Manage** tab. An admin has this tab; a steward does not.
2. Select **Organization tools**.

    ![The Manage page shows Organization tools with the hint "Find organizations and manage their sites, work orders and certification types".](../images/user-guide/poc/01-settings-organization-tools.png)

3. The **Organization** page opens. Select **Organizations** to find a record or **Organization sites**
   to add a site. The page also links to **Manage work orders**, **Site conditions**, **Volunteer hours**
   and **Certification types**. The production screenshot of November 25 does not show
   **Organizations**. The current code shows it first in the list.

    ![The Organization page with the links Manage work orders, Site conditions, Volunteer hours, Organization sites and Certification types.](../images/user-guide/screen-reference/organization-home.jpg)

You can also type the address `/v2/org` after the app address.

## Manage organizations

1. Sign in as an approved admin. Open **Manage → Organization tools → Organizations**.
2. Enter part of the name in **Search organizations**. Select the organization to see when it
   was added and which sites are linked to it. Archived sites have an **Archived** label.
3. A Super-User can select **Edit name**, enter the updated name and select **Save name**.
   The new name appears in both **Organizations** and the **Organization sites** picker.
   Use a name that no other organization has. The app checks the name with or without capital letters.
4. To remove an unused organization, select **Remove organization** and read the confirmation.
   Select **Cancel** to return to the details. Confirm removal to delete the organization and
   return to the list.

The dialog blocks removal when it can see a linked site, including an archived site. On
confirmation, the server checks for linked sites, administrators, certification types and work
parties. A link in any of these groups blocks removal. Keep the organization while it is still
in use. Approved admins can view the details. The **Edit name** and **Remove organization**
actions require Super-User access.

To link a new site to an existing organization, follow [Add a site](#add-a-site). The
**Organizations** list shows the records used by that site picker.

## Manage certification types

The add and edit screen and the work party certificate picker are in the app. Your login must be an
admin of the organization (an `organization_admins` row, see [Before you start](#before-you-start)).
If it is not, the page shows "No organization is assigned to your admin account." The screen does
not retire a certification type or configure equivalent certificates. A profile's self-declared
**Certificates** custom field is separate from these types and reviewed uploads.

![Certification types on a local demo, with the Organization picker, the Name, Description and Issuer fields, the Expiry date required check box and the Add type button.](../images/user-guide/screen-reference/org-certification-types-demo.jpg)

1. Select **Manage**, then **Organization tools**, then **Certification types**.
2. In **Organization**, select an organization assigned to your admin account.
3. Enter a **Name**. Enter a **Description** and **Issuer** if needed.
4. Keep **Expiry date required** selected if each certificate of this type must have an expiry
   date. Clear it if the expiry date is optional.
5. Select **Add type**. The saved type appears in the list.
6. To change a type, select its **Edit** button, change the description, issuer or expiry
   setting, then select **Save changes**. Select **Cancel** to stop editing.

The app refuses an empty name. It also refuses a name that already exists in that organization,
even when the letters use different case.
If a save fails, the list keeps the previous values and the form keeps the entered text.

## Add a site

Use this workflow to add land outside the provincial dataset. Sign in with an approved **Admin**
account. An organization groups the sites it manages so you can find them in one list.

### Choose or request an organization

Use the existing organization if it appears in the **Organization** list. The site form uses
existing records. If the organization is missing in a deployed app, send its name to the app owner.
The app owner can confirm that organization sites are available on that deployment and ask the
database owner to find or add the record. In the PoC test app, ask the test database owner to
[find or add the organization](#add-a-missing-organization-in-the-test-database).

After the record is confirmed, reload **Organization sites** and select it before you add the site.

### Save the site and check the link

1. Select **Manage**, then **Organization tools**, then **Organization sites**.

    ![Organization sites in production on November 25, 2026. Edmonton Area Land Trust is selected, the Site name field is empty, and the list says "No sites yet."](../images/user-guide/screen-reference/org-sites.jpg)

2. In **Organization**, select the organization responsible for the site. Check the displayed name
   before you save.
3. In **Site name**, type the name of the site.

    ![Organization sites shows Edmonton Area Land Trust selected and Bunchberry Meadows (demo) in the Site name field.](../images/user-guide/poc/03-add-site-form.png)

4. Select **Add site**. This saves the site and its link to the selected organization together.
5. Check for the message "*site name* was added." Find the new site under **Sites of this organization**,
   with the organization still selected at the top of the page. A new site shows **No boundary yet**.

    ![The message "Bunchberry Meadows (demo) was added." The site list shows the new site with "No boundary yet".](../images/user-guide/poc/04-site-added.png)

6. Select the site name in the list to open its page. Check that the page heading shows the site name.
   To confirm which organization the site belongs to, use the organization picker and list on
   **Organization sites**.

    ![The site page of Bunchberry Meadows (demo). It has no inspections and no steward yet.](../images/user-guide/poc/05-new-site-page.png)

If you leave **Site name** empty, the form shows "Enter the site name." and leaves the site list unchanged.
If the name is already in use, the form shows **A site with this name already exists.** Use the
existing record for the same site. For a different site, enter a different name.
If the form reports a database ID conflict, ask the app owner to have a developer resync the site ID counter.

### Check the workflow in a test environment

Use a test copy with the PoC migrations and demo data. For local setup, see
[Contributing](../contributing.md#local-development-and-tests). The local setup provides the
**Edmonton Area Land Trust** and **Riverlot 56 Natural Area Society** demo organizations.

1. Sign in with the test Admin account. Add a site with a unique test name under **Riverlot 56 Natural Area Society**.
2. Reload **Organization sites**. Select **Riverlot 56 Natural Area Society** again and find the saved site in its list.
3. Select **Edmonton Area Land Trust**. Check that its list does not contain the test site.
4. Select **Riverlot 56 Natural Area Society** again and open the site by name.
5. To check a missing organization, ask the test database owner to add **Guide 523 Test Organization**
   as described below. Reload **Organization sites**, select the new organization, and add a site
   with a different test name. Check that it appears in the new organization's list.
6. Submit the same site name again. Check for the duplicate-name message and confirm that the list
   still shows one entry for the site.

### Add a missing organization in the test database

Use this procedure in the PoC test database after the site and organization migration is applied.
The person who runs these steps must have direct write access approved by the database owner.

1. Open the **SQL Editor** for the test database in Supabase. Confirm that the test app uses this
   database and that it contains only test data. For a local copy, run `supabase db query --local`
   from `webapp/` and pass each SQL block as a single quoted argument.
2. Replace the demo name with the requested organization name. Check for a match, including names
   with different capitalization.

    ```sql
    select id, name
    from public.organizations
    where lower(name) = lower('Guide 523 Test Organization');
    ```

3. If a record matches, give the Admin its name as shown in the result. If there is no match, add
   the record with the requested name. Use a nonblank name.

    ```sql
    insert into public.organizations (name)
    values ('Guide 523 Test Organization')
    on conflict (name) do nothing
    returning id, name;
    ```

4. Confirm the saved name. If the insert returns no row, repeat the search to find the existing
   record. Tell the Admin which name to select after they reload **Organization sites**.

## Upload a site boundary

Proof of concept (Sprint 4), US 8.0.3. The boundary file must have one or more polygons. Points and lines are refused.

1. Open the site page (see [Save the site and check the link](#save-the-site-and-check-the-link), step 6).
2. Scroll down to **Site boundary**. The **Site conditions** and **Assets** sections are above it.

    ![A site page in production on November 25, 2026. Site conditions has the Report a condition button, Assets has the Add asset button, and Site boundary has the button Choose a .geojson, .json or .kml file.](../images/user-guide/screen-reference/site-conditions-assets-boundary.jpg)

3. Select **Choose a .geojson, .json or .kml file**.
4. Select your boundary file. The app reads the file and shows a preview of the polygon.
5. Make sure that the preview has the correct shape. Below the preview, the app shows the file name and the number of polygons.

    ![The Site boundary section with a preview of the polygon from bunchberry-boundary.geojson, and the buttons Save boundary and Cancel.](../images/user-guide/poc/06-boundary-preview.png)

6. Select **Save boundary**. The app shows "The boundary was saved." The section then says
   "A boundary is saved. A new file replaces it."
7. Open **Sites**, switch to **Map**, and select the site. Zoom in to see the outline of a small site.

To stop, select **Cancel**. The saved boundary does not change.

**If the file is not correct**, the app shows the reason in red, for example
"The file has no polygon. Points and lines cannot be a site boundary." The saved boundary does not change.

![The Site boundary section with the red message "The file has no polygon. Points and lines cannot be a site boundary."](../images/user-guide/poc/07-boundary-file-refused.png)

## Record site assets

Record the gates, signs, shelters, outhouses, trails and buildings on a site, so that volunteers can
check what must be there. Proof of concept (Sprint 4), US 8.0.6.

1. Open the site page.
2. Scroll down to **Assets**.
3. Select **Add asset**.

    ![The Add asset form in production on November 25, 2026, with the type, name and location fields.](../images/user-guide/screen-reference/site-add-asset.jpg)

4. In **Type**, select the asset type, for example **Gate**.
5. In **Name**, type a name, for example "North gate".
6. If the asset is on a gate, trail or building, select it in **Belongs to**. For example, a sign belongs to a gate.
7. In **Ownership**, select **Owned**, **On loan** or **On site but not owned**.
8. For a gate, select the lock status in **Lock**: **Locked**, **Unlocked** or **Lock missing**.
9. Type the **Latitude** and **Longitude**, or select **Use my location**. You can leave both empty.
10. Optional: type **Notes**.

    ![The Add asset form. The type is Gate, the name is North gate, the lock is Locked, and the latitude and longitude are filled in.](../images/user-guide/poc/08-add-asset-gate.png)

11. Select **Save asset**. The asset shows in the list.

Do the steps again for each asset. The gate in the list shows how many signs belong to it and its lock status.

![The Assets list. North gate shows "Gate · 3 signs · locked · Owned" with three signs under it, and a Meadow loop trail.](../images/user-guide/poc/09-asset-list.png)

**If you do not select a type**, the app marks the **Type** field with "Choose an asset type."
Give both latitude and longitude, or neither.

To change a saved asset, select **Edit** beside it. The same form shows its saved fields.
Change the values and select **Save asset**. To remove a parent, select **Nothing, it stands alone**
in **Belongs to**. Clear both location fields together. The parent list excludes the asset and
its children. **Cancel** discards the changes. A failed save keeps the form and its values open
with an error. Saving without a change keeps the form open and shows **No changes to save**.
After a saved change or Cancel, keyboard focus returns to the button that opened the form.

Stewards see the asset list. Add and Edit are available to admins.

## Report a site condition (steward)

Report a problem on the site, for example a missing sign or a fallen tree, with a map pin and a photo.
Proof of concept (Sprint 4), US 10.0.2. You can do this on a phone in the field.

1. Open the site page.
2. Scroll down to **Site conditions**.

    ![A phone screen. The Site conditions section says "No conditions reported yet" and has the button Report a condition.](../images/user-guide/poc/10-phone-site-conditions.png)

3. Select **Report a condition**. The **Report a condition** form opens.

    ![The Report a condition form in production on November 25, 2026, with the problem type and severity fields.](../images/user-guide/screen-reference/site-report-condition.jpg)

4. In **What is the problem**, select the problem, for example **Missing sign** or **Fallen tree**.
5. Optional: in **Description**, type what you see.
6. Optional: in **Severity**, select **Low**, **Medium** or **High**. If you do not know, keep **Not sure**.
7. Optional: in **Asset it is about**, select the asset, for example **North gate**.
8. If you are on a standing inspection, type the **Inspection order number**.

    ![The Report a condition form on a phone. The problem is Missing sign, the severity is Medium and the asset is North gate.](../images/user-guide/poc/11-phone-report-form-top.png)

9. Set the pin. Select **Use my location**, or type the **Latitude** and **Longitude**.
10. In **Photo**, take a photo or choose one.
11. Make sure that **Your name** is correct. Optional: type **Your phone**.

    ![The lower part of the form. The pin has a latitude and longitude, the photo gate-sign.jpg is chosen, and the name and phone are filled in.](../images/user-guide/poc/12-phone-report-form-pin-photo.png)

12. Select **Send report**. The app shows "Your report was saved."

Each report is a separate pin on the map of the site. A high-severity pin is orange.

![A phone screen. The Site conditions map shows two pins. The list shows Fallen tree (high severity) and Missing sign (medium severity), each with a photo.](../images/user-guide/poc/13-phone-conditions-with-pins.png)

![The Site conditions section on a computer, with the map of two pins and the list of the two reports.](../images/user-guide/poc/14-site-conditions-map.png)

**If you do not select a problem or do not set a pin**, the form does not send. It marks the field.

**If the photo does not upload**, the app shows "The photo did not save. Try again, or remove the photo
to send the report without it." The app does not save the report.

> **Note:** On the local demo, the pin map has no background map tiles. The pins show on a plain background.

## Review site conditions

Proof of concept (Sprint 4), US 10.0.3. A condition moves through these statuses, in this order:
**Reported**, **Reviewed**, **In work order**, **Resolved**. It can skip a status, but it cannot go back.
To set **In work order**, [add the condition to a work order](#create-a-work-order-from-conditions).

1. Select **Manage**, then **Organization tools**, then **Site conditions**.

    ![Site conditions in production on November 25, 2026, with the Site, Severity and Status filters, the Create work order button and the message "No conditions match".](../images/user-guide/screen-reference/org-site-conditions.jpg)

2. Optional: filter the list. Select a **Site**, a **Severity** or a **Status**.

    ![The Site conditions page filtered to Bunchberry Meadows (demo). The Fallen tree card shows its photo, Severity: High, Status: Reported, the description and the pin.](../images/user-guide/poc/15-org-conditions-list.png)

3. Look at the photo, the description and the pin of each condition. To see the pin on a map, select **Open in a map** (it opens OpenStreetMap in a new tab).
4. Optional: change the severity in the severity list of the card.
5. For a new condition, select **Mark reviewed**. The status changes to **Reviewed**. If you changed the severity, the app saves it at the same time.

For a condition that is already reviewed, select **Save severity** to save a new severity.

## Create a work order

Proof of concept (Sprint 4), US 10.0.4 and US 10.0.5. One work order covers one site. You can put
several nearby conditions of the same site in one work order, so that one work party fixes them in one trip.

### Create a work order from conditions

1. On the **Site conditions** page, select the check box **Select condition** on each condition that you want to fix together.
   All the conditions must be on the same site.
2. Select **Create work order (*number*)**.

    ![Two reviewed conditions are selected, and the button says Create work order (2).](../images/user-guide/poc/16-conditions-reviewed-selected.png)

3. The **Work orders** page opens. The **Site** and the **Conditions to link** are already filled in.
4. Optional: in **Asset**, select the asset.
5. In **What to do**, type the work, for example "Replace the missing sign and clear the fallen aspen".
6. Optional: in **Where**, type where the work is.
7. In **Target date**, select the date of the work. The date cannot be in the past.
8. Optional: in **Estimated hours**, type the hours.
9. Optional: in **Skills needed**, type the skills. Put a comma between skills, for example "chainsaw, sign repair".
10. Make sure that the correct conditions are selected in **Conditions to link**.

    ![The New work order form. The site is Bunchberry Meadows (demo), the asset is North gate, the target date is 11/21/2026, the estimated hours are 4, the skills are "chainsaw, sign repair", and conditions 1 and 2 are selected.](../images/user-guide/poc/17-new-work-order-form.png)

11. Select **Save work order**. The app shows "Work order #*number* saved."

If the conditions are loading or refreshing, wait until **Save work order** is enabled. If the list
does not load, select **Try again**. The form keeps your entries and selections. If a selected
condition is no longer available, check the numbers in the message. Select **Remove unavailable
selections** if you want to continue with the remaining conditions. Focus moves to **Save work order**.
If another admin links a selected condition before you save, the app refuses the order, reloads the list
and names the condition.

The work order shows in the **Work orders** list with its target date, estimated hours, skills,
status and linked conditions. Each linked condition shows with its photo and its pin.

![The work order "Replace the missing sign and clear the fallen aspen" with the target date Nov 21, 2026, 4 estimated hours, the skills, the status open and the two linked conditions with photos and pins.](../images/user-guide/poc/18-work-order-saved.png)

The linked conditions move to **In work order** and show the work order number. You cannot select
them again for a different work order.

![The Site conditions page. The Fallen tree card shows Status: In work order and Work order #1.](../images/user-guide/poc/19-conditions-in-work-order.png)

### Create a work order without conditions

1. Select **Manage**, then **Organization tools**, then **Manage work orders**.

    ![The New work order form in production on November 25, 2026, with the fields Order type (Repair), Site, Asset, What to do and Where.](../images/user-guide/screen-reference/org-work-orders.jpg)

2. Keep **Order type** set to **Repair**.
3. In **Site**, select the site.
4. Do steps 4 to 11 of [Create a work order from conditions](#create-a-work-order-from-conditions).

### Create a standing inspection order

US 10.0.1. A standing inspection order lets volunteers record visits to a site on one order.

1. On **Manage work orders**, set **Order type** to **Standing inspection**.
2. Select the **Site** and type **What to do**. Optional: type **Where**. A standing inspection
   order has no asset, target date, estimated hours, skills or linked conditions.
3. Select **Save work order**.
4. Give the order number to the volunteers. When they
   [report a site condition](#report-a-site-condition-steward), they type it in
   **Inspection order number**. The order card lists each visit with its number, category and date.
   If there is no visit, it says "No visits logged yet."

**If you select conditions of two sites**, the app does not select the second one. It shows a message
that one work order covers one site.

**If the target date is in the past**, the app does not save the work order. It shows
"The target date is in the past."

## Assign people and report done

US 10.0.4 and US 11.0.4. The code is merged. The browser check on a deployed PoC database is open
(see the [winter handoff](../winter-handoff.md#built-features)).

An order that is open to everyone can be picked up by any approved person. An admin can also assign
one or more people.

1. On the **Organization** page, select **Manage work orders**.
2. Find an open order and select **Assign people**. Search the People directory by name, member
   number or login email. Select each person, then select **Done**.

    ![A saved work order on a local demo, with its number, order type, target date and status, the Assign people and Edit work order buttons, Confirm and close, the Work parties list and Schedule a work party.](../images/user-guide/screen-reference/org-work-order-details.jpg)

3. Switch on **Only the assigned people see this order** if the order must be hidden from everyone
   else.
4. As a steward or admin, open the **Work** tab and find the order.
5. Select **Pick up this order**. Several people can pick the same order, and the card names everyone
   on it.
6. After you pick it, select **Report done**. Tick the tasks that are done, add a note, and choose an
   after photo. The photo is required. Select **Report done**.
7. The card shows "You reported this done". You cannot clock in again until an admin reopens the
   order.
8. The admin sees each report on the order: the tasks, the note, the after photo and the time. Other
   people on the order see your display name only.

**Search:** the assign sheet searches every person, not only the members roster. A person with no
login shows "No login". They can be assigned, but they cannot report from the app.

## Close, reopen or delete a work order

US 11.0.4. The code is merged. Check the story's remaining AT and release evidence before you treat
it as complete.

1. On **Manage work orders**, find the order with a completion report.
2. Check that every linked task is ticked and the report has an after photo. Select **Confirm and
   close** and check how many assigned people have yet to report. Select **Cancel** to keep the
   order open or **Close work order** to proceed. The order moves to **Completed**. Its linked
   conditions become **Resolved** with a link
   to the after photo, and it leaves every volunteer list. The order, its tasks and its people
   change together, so a failed close leaves the order open.
3. If a volunteer is still clocked in, the app refuses the close and names the person. Clock out
   first. The same check also holds when a clock-in and a close arrive at the same time.
4. Select **Reopen** on a completed order to work on it again. The assigned people can clock in and
   report again.
5. Select **Delete for good** on a completed order. Confirm the message. The order leaves the lists
   and its linked conditions return to **Reviewed**. Its recorded volunteer hours stay in the
   volunteer-hours report. The order and the conditions change together, so a failed delete changes
   nothing.
6. Use the **Status** filter (All, Open, Completed) and the **Pickup** filter (All, Picked up, Not
   picked up) to find orders. "Picked up" counts a person who chose the order themselves.
7. Select **Edit work order** to change the title, where, target date, hours, skills or asset while
   the order is open. Repair orders require a target date. You can leave **Target date** blank on
   an education order. An overdue order can keep its saved date while you edit another field.
   Choose today or a future day when you change the date. The site, order type and linked tasks
   stay fixed.

## Schedule a work party

1. Open **Manage** → **Organization tools**, then **Manage work orders**. Find an open repair order
   for an organization you manage and select **Schedule a work party**.
2. Enter the start and end in Edmonton time. Enter a meeting point and hazard briefing.
3. Set the number of First Aider spots and select a First Aid certificate type from the organization.
   Add other roles as needed. For each role, set its spots and select the required certificate types.
4. Select **Schedule work party**. The app returns to the work order and shows the new party.

    ![The Schedule a work party form on a local demo, with the time, meeting point, hazard briefing and volunteer roles.](../images/user-guide/screen-reference/org-work-party.jpg)

Work orders can show orders from other organizations. The schedule link appears only for eligible
orders at sites in organizations you manage. The missing-membership hint applies when your login
has no organization admin memberships.

You can schedule more parties for the same order on different Edmonton dates. If the end is at or
before the start, correct the End field and save again. The app keeps the other values.

If **Work orders** says **Your login does not manage an organization**, ask the app owner to link
your account to the organization that manages the site.

To see a party as a volunteer, open the **Work** tab or the site page. Open a party under its work order to see the schedule, meeting point, hazard briefing,
certificate requirements and open spots.

## Sign up for a work party role

Use an approved account on a PoC site with role sign-up available. Ask the organizer which site
to use if you cannot see the party.

1. Open **Work** and expand the party under its work order. Read the Edmonton times, meeting
   point and hazard briefing.
2. Read the required certificates and open spots for the role. A required certificate must be
   approved and valid on the party date.
3. Select **Sign up as** followed by the role name, for example **Sign up as First Aider**.
   Look for **You hold this role** and check the remaining open spots.

    ![A work party on a local demo, expanded under its work order, with the time, meeting point, hazard briefing and a role with an open spot.](../images/user-guide/screen-reference/volunteer-party-signup.jpg)

4. To take another role, check its requirements and use its sign-up button. Both roles use
   the same work-order clock.

If a required certificate is missing, the app names it. Contact the organizer or choose a role
you qualify for. If the role fills first, check the refreshed vacancy count. Assigned-only
orders require an admin assignment before you can sign up. Use **Pick up this order** to join
an open order's work list. Use the role button to reserve a party spot.

If you need to give the organizer individual arrival details, contact them directly.

## Clock in and out

Proof of concept (Sprint 4), US 11.0.3. You need an approved account linked to a person to start
a clock on an open work order at an active, unarchived site. If the app says your account is not
linked, ask an admin to link it. The app records the time for you.

1. Open the **Work** tab. On a site page, the work order row shows that site's open work orders.
   If there is no open order, the tab shows **No open work orders**.

    ![The Work tab in production on November 25, 2026, with the message "No open work orders. An admin opens a work order before a volunteer can clock in."](../images/user-guide/screen-reference/volunteer-work.jpg)

2. Find the work order and select **Clock in**. The card shows "Clocked in since 10:15" and the time
   so far.

    ![A work order on a local demo with a running clock and the Clock out button.](../images/user-guide/screen-reference/volunteer-clock-running.jpg)

3. Select **Clock out** when you stop. The card shows "Your time was saved: 90 minutes." and your
   total time on the order.

**If you select Clock in again** while the clock runs, the app shows the same running clock. It does
not start a second one. **If the clock-out does not save**, the card says "The time was not saved."
and the running clock stays.

After you report the work done, the **Clock in** button is hidden until an admin reopens the order.
A clock that is already running can still be stopped.

The clock records time once for the work order, including when you hold several roles at its work party.

## See volunteer hours

Proof of concept (Sprint 4), US 13.0.1. An organization admin can see completed volunteer time by
person and work order for a date range. A volunteer who is still clocked in shows in a separate
list and is not part of the completed total.

1. Open **Manage**, then select **Organization tools**.
2. Select **Volunteer hours**.
3. Set **Start date** and **End date**, then select **Run report**. The date fields start with the
   last 30 days. The report uses each shift's clock-in date in Edmonton. A completed shift that
   starts in the range counts in full, even if it ends after the last report day. A shift
   that starts before the range stays out of the report.
4. Read **Completed time** and the list below it. Each row has the volunteer, work order, site and time.
5. Read **Still clocked in** for the time elapsed on open clocks that started in the selected
   range. To find an older open clock, move **Start date** back to include its clock-in day and
   select **Run report** again.

The page blocks the report if either date is missing or the end date is before the start date.

![Volunteer hours on a local demo, with the completed-hours total, the rows by volunteer and work order, and the Still clocked in section.](../images/user-guide/screen-reference/org-volunteer-hours-demo.jpg)

## Upload and review certificates

US 9.0.6 and US 9.0.7. A work party role can need an approved certificate (see
[Sign up for a work party role](#sign-up-for-a-work-party-role)).

### Upload a certificate

Any approved account can upload a certificate.

1. Open **You** and scroll to **Certificates**. The **Add certificate** button shows only when an
   organization has at least one certification type.
2. Select **Add certificate**.
3. In **Certificate type**, select the type. Type the **Issuer** and the **Issue date**. Type the
   **Expiry date** if the type requires it.
4. In **Certificate file**, choose a PDF, JPEG, PNG or WebP file of at most 15 MiB.
5. Select **Upload certificate**. The app shows "Certificate submitted. Waiting for review." The
   card shows **Waiting for review** until an admin decides.

    ![The Certificates section on a local demo with a certificate that waits for review.](../images/user-guide/screen-reference/volunteer-certificate-profile.jpg)

Each upload is a new entry for review. An older approval is kept. Only the owner and admins can see
the certificate files and details.

### Review a certificate

You must be an approved admin and an admin of the organization that owns the certificate type (see
[Before you start](#before-you-start)).

1. Select **Manage**, then **Certificate reviews**. The list shows the certificates that wait for
   review in the organizations that you manage. If there is none, it says "No certificates are
   waiting for review."
2. Select an entry. Read the details and the file.
3. Optional: type **Review notes**. A rejection needs a reason. The owner can read the notes.
4. Select **Approve** or **Reject**, then **Done**.

    ![The certificate review on a local demo, with the certificate details, the Review notes field and the Approve and Reject buttons.](../images/user-guide/screen-reference/certificate-review-actions.jpg)

If the type requires an expiry date and the certificate has none, the app blocks approval.
