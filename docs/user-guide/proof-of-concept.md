# Proof of Concept Guide (Sprint 4)

> **Proof of concept (Sprint 4). Not in production.**
> These screens are a proof of concept for the client's panel demo and the field test at Riverlot 56
> (Saturday, November 28, 2026). They are only on the `sprint-4` branch. They are not in the production
> app (SAPAA Dev), and they use demo data only. The screens can change before the field test.

This page shows how an organization admin and a steward use the proof of concept (PoC) for
organizational stewards. The path is the one that the client calls the core business process:

1. An admin adds a site, its boundary and its assets.
2. A steward reports a problem on the site with a map pin and a photo.
3. The admin reviews the problem.
4. The admin puts the problems in one work order with a date, hours and skills.

The user stories are in [PoC backlog](../poc-backlog-polished.md) and [PoC backlog review](../poc-backlog-review.md).

| Section | User story |
| --- | --- |
| [Open the organization tools](#open-the-organization-tools) | Hub for US 8.0.2, 10.0.3, 10.0.4 |
| [Manage certification types](#manage-certification-types) | US 9.0.4 Certification types (in progress) |
| [Add a site](#add-a-site) | US 8.0.2 Add a site that is not in the government data |
| [Upload a site boundary](#upload-a-site-boundary) | US 8.0.3 Upload a GeoJSON or KML site boundary (US 8.0.4 KML is part of it) |
| [Record site assets](#record-site-assets) | US 8.0.6 Record fixed site assets |
| [Report a site condition](#report-a-site-condition-steward) | US 10.0.2 Report a site condition with a pin and photo |
| [Review site conditions](#review-site-conditions) | US 10.0.3 Review site conditions |
| [Create a work order](#create-a-work-order) | US 10.0.4 Create a work order, US 10.0.5 Combine nearby conditions into one work order |
| [Clock in and out](#clock-in-and-out) | US 11.0.3 Clock in and out on a work order |

## Before you start

* Open the `sprint-4` version of the app. The production app does not have these screens.
* For the admin sections, sign in with an **Admin** account. The certification types page also needs
  an organization membership. Its [schema](../proposed-certification-schema.md) is a PoC migration that
  a person applies by hand. Until then, that page is not ready for use.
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
| Open **Organization tools** (sites, conditions, work orders) | No | Yes |
| Add a site, upload a boundary, add an asset | No | Yes |
| Review a condition and create a work order | No | Yes |
| Manage certification types | No | Only for organizations assigned to the admin |

If a steward opens an organization page, the page does not load the data. It shows
"Only an organization admin can do this."

![The Site conditions page for a steward. The list shows "Conditions did not load" and "Only an organization admin can do this."](../images/user-guide/poc/20-steward-refused.png)

### What the PoC cannot do yet

* You cannot edit or delete an asset after you save it.
* You cannot change the status of a work order. A new work order has the status **open**.
* You cannot move a condition to **Resolved** on these screens. A later story (US 11.0.4, close a work order) does this.
* You cannot delete a site, a condition or a work order.

## Open the organization tools

1. Select the **You** tab.
2. Select the **Settings** button (the gear at the top of the page).
3. Under **Admin tools**, select **Organization tools**.

    ![The Settings page. Under Admin tools, the Organization tools row says "Sites, site conditions and work orders".](../images/user-guide/poc/01-settings-organization-tools.png)

4. The **Admin** page opens. It has five links: **Sites**, **Conditions**, **Work orders**,
   **Volunteer hours** and **Certification types**. The screenshot below predates the
   certification link.

    ![The Organization Admin page with the links Sites, Conditions and Work orders.](../images/user-guide/poc/02-org-admin-hub.png)

You can also type the address `/v2/org` after the app address.

## Manage certification types

This page is in progress. A person must review and apply the proposed PoC schema and assign the
admin to an organization before the page can save data. The work-party role picker is not ready.

1. On the **Admin** page, select **Certification types**.
2. In **Organization**, select an organization assigned to your admin account.
3. Enter a **Name**. Enter a **Description** and **Issuer** if needed.
4. Select **Add type**. The saved type appears in the list.
5. To change a type, select its **Edit** button, change the description or issuer, then select
   **Save changes**. Select **Cancel** to stop editing.

The app refuses an empty name. It also refuses a name that already exists in that organization,
even when the letters use different case.
If a save fails, the list keeps the previous values and the form keeps the entered text.

## Add a site

Use this for land that is not in the provincial (government) data. Proof of concept (Sprint 4), US 8.0.2.

1. On the **Admin** page, select **Sites**. The **Organization sites** page opens.
2. In **Organization**, select your organization.
3. In **Site name**, type the name of the site.

    ![The Organization sites page. The organization is Edmonton Area Land Trust and the site name is "Bunchberry Meadows (demo)".](../images/user-guide/poc/03-add-site-form.png)

4. Select **Add site**.
5. Make sure that the page shows "*site name* was added." The site is in the list **Sites of this organization**.

    ![The message "Bunchberry Meadows (demo) was added." The site list shows the new site with "No boundary yet".](../images/user-guide/poc/04-site-added.png)

6. To open the site, select its name in the list.

    ![The site page of Bunchberry Meadows (demo). It has no inspections and no steward yet.](../images/user-guide/poc/05-new-site-page.png)

**If the name is empty**, the app does not add the site and marks the **Site name** field.

The list shows **Boundary saved** or **No boundary yet** for each site. The back arrow on the
**Organization sites** page goes to **Settings**.

## Upload a site boundary

Proof of concept (Sprint 4), US 8.0.3. The boundary file must have one or more polygons. Points and lines are refused.

1. Open the site page (see [Add a site](#add-a-site), step 6).
2. Scroll down to **Site boundary**.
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

Stewards see the asset list, but they do not see **Add asset**.

## Report a site condition (steward)

Report a problem on the site, for example a missing sign or a fallen tree, with a map pin and a photo.
Proof of concept (Sprint 4), US 10.0.2. You can do this on a phone in the field.

1. Open the site page.
2. Scroll down to **Site conditions**.

    ![A phone screen. The Site conditions section says "No conditions reported yet" and has the button Report a condition.](../images/user-guide/poc/10-phone-site-conditions.png)

3. Select **Report a condition**. The **Report a condition** form opens.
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

1. On the **Admin** page, select **Conditions**. The **Site conditions** page opens.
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

The work order shows in the **Work orders** list with its target date, estimated hours, skills,
status and linked conditions. Each linked condition shows with its photo and its pin.

![The work order "Replace the missing sign and clear the fallen aspen" with the target date Nov 21, 2026, 4 estimated hours, the skills, the status open and the two linked conditions with photos and pins.](../images/user-guide/poc/18-work-order-saved.png)

The linked conditions move to **In work order** and show the work order number. You cannot select
them again for a different work order.

![The Site conditions page. The Fallen tree card shows Status: In work order and Work order #1.](../images/user-guide/poc/19-conditions-in-work-order.png)

### Create a work order without conditions

1. On the **Admin** page, select **Work orders**.
2. In **Site**, select the site.
3. Do steps 4 to 11 of [Create a work order from conditions](#create-a-work-order-from-conditions).

**If you select conditions of two sites**, the app does not select the second one. It shows a message
that one work order covers one site.

**If the target date is in the past**, the app does not save the work order. It shows
"The target date is in the past."

## Schedule a work party

1. Open **Organization tools**, then **Work orders**. Find an open repair order for an organization
   you manage and select **Schedule a work party**.
2. Enter the start and end in Edmonton time. Enter a meeting point and hazard briefing.
3. Set the number of First Aider spots and select a First Aid certificate type from the organization.
   Add other roles as needed. For each role, set its spots and select the required certificate types.
4. Select **Schedule work party**. The app returns to the work order and shows the new party.

You can schedule more parties for the same order on different Edmonton dates. If the end is at or
before the start, correct the End field and save again. The app keeps the other values.

To see a party as a volunteer, select **Work orders and work parties** in Settings or on the site
page. Open a party under its work order to see the schedule, meeting point, hazard briefing,
certificate requirements and open spots.

## Clock in and out

Proof of concept (Sprint 4), US 11.0.3. Any approved account can record its hours on an open work
order at an active site. Archived and inactive sites are not in the work order list, and a
new clock-in on those sites is refused. The app keeps the server time, so you do not type a time.

1. Open **Settings**, then select **Work orders and work parties**. On a site page, the same link shows
   that site's open work orders.
2. Find the work order and select **Clock in**. The card shows "Clocked in since 10:15" and the time
   so far.
3. Select **Clock out** when you stop. The card shows "Your time was saved: 90 minutes." and your
   total time on the order.

**If you select Clock in again** while the clock runs, the app shows the same running clock. It does
not start a second one. **If the clock-out does not save**, the card says "The time was not saved."
and the running clock stays.

The clock records time for the work order. Role sign-up is tracked in US 11.0.2.

## See volunteer hours

Proof of concept (Sprint 4), US 13.0.1. An organization admin can see completed volunteer time by
person and work order for a date range. A volunteer who is still clocked in shows in a separate
list and is not part of the completed total.

1. Open **Settings**, then select **Organization tools**.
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
