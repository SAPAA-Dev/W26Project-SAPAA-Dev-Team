# SIR-SAPAA v4.0 Proof of Concept: User Stories (draft)

These stories are the original draft for the v4.0 proof of concept for organizational stewards.
The current field-test date is **Sunday, November 29, 2026**, at Riverlot 56; the final time is not
confirmed. Frank's November 1 deck and the supplied transcript correct the earlier November 28
plan. See the [source register](poc-source-register.md#panel-plan-and-schedule).

The [backlog review](poc-backlog-review.md) records changes to this draft. The [current story record](user-stories.md#sprint-4-story-record-november-16-2026) records merged work. The full [client requirements and app check](poc-client-requirements.md) includes the latest transcript decisions and gaps. The ATs and proposed values below are retained as draft history; source examples do not approve them automatically.

The original draft proposes a separate environment with demo data and no production database or
live photo storage. This is a setup requirement, not a verified description of the current
deployment. The transcript's later release discussion does not establish a data-copy or security
policy. That decision remains [open](poc-client-requirements.md#source-conflicts-and-open-decisions).

The PoC does not include property tax, board governance, marketing or social media, internal chat, or Service Alberta filings.

Roles:
* **Volunteer**: a member of a stewardship organization who does field work.
* **Organizational Admin**: manages the sites, assets, credentials, work orders and reports of one organization.
* **Work Party Leader**: runs a work party on site and closes the work order.

Values marked with † are our proposal. Frank must confirm them (see the list at the end).

---
## 8 - Sites and Assets
---

### US 8.0.1 - Organization profile | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to keep my organization's profile and admins up to date, **so that** people can see who manages the site records.
>
> **Acceptance Tests**
> 1. Given an organization, When I save its name, contact details and admin, Then the profile shows those values.
> 2. Given two organizations, When I change the admin of one, Then the other organization does not change.
> 3. Given a blank organization name, When I save, Then the save is refused and the name field is marked.

### US 8.0.2 - Add a site that is not in the government data | Story Points: 2
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to create a site by hand, **so that** I can add land that is not in the provincial data.
>
> **Acceptance Tests**
> 1. Given Bunchberry Meadows is not in the government data, When I save it with a name and my organization, Then it shows in my organization's site list.
> 2. Given a site I created, When I open it again, Then its details are there without a government ID.
> 3. Given no site name, When I save, Then no site is created and the name field is marked.

### US 8.0.3 - Upload a GeoJSON site boundary | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to upload a GeoJSON boundary for a site, **so that** I can see the site area on the map.
>
> **Acceptance Tests**
> 1. Given a site and a valid GeoJSON polygon in WGS84†, When I upload it, Then I see a preview and can save it.
> 2. Given a saved boundary, When I open the site map again, Then the boundary is shown on that site.
> 3. Given a file that is not valid GeoJSON, When I upload it, Then it is refused with a reason and the old boundary stays.

### US 8.0.4 - Upload a KML site boundary | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to upload a KML boundary for a site, **so that** I can use the boundary files that organizations already have.
>
> **Acceptance Tests**
> 1. Given a KML file with one polygon, When I upload it and confirm the preview, Then the site map shows the new boundary.
> 2. Given a site with a boundary, When I cancel the preview of a new file, Then the old boundary stays.
> 3. Given a KML file with no polygon, When I upload it, Then it is refused and the old boundary stays.

### US 8.0.5 - Upload a shapefile site boundary | Story Points: 8
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to upload a zipped shapefile for a site, **so that** I can use the boundary files that my organization already has.
>
> **Acceptance Tests**
> 1. Given a zip with the .shp, .shx, .dbf and .prj files†, When I upload it, Then I see a preview and can save the boundary.
> 2. Given a shapefile with several polygons, When I pick the ones I want, Then the preview shows only those before I save.
> 3. Given a zip with no .prj file, When I upload it, Then it is refused and the message names the missing file.

### US 8.0.6 - Record fixed site assets | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record the gates, signs, buildings and trails on a site, **so that** volunteers can check what should be there.
>
> **Acceptance Tests**
> 1. Given a site, When I add a gate, sign, shelter, outhouse or trail with its type and location, Then it shows in the site's asset list.
> 2. Given the Riverlot 56 gate, When I record that it has three signs and a lock, Then the gate shows the three signs and the lock status.
> 3. Given no asset type, When I save, Then the asset is refused and the type field is marked.

### US 8.0.7 - Record equipment | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record our equipment, who owns it, and where it is kept, **so that** I can find the right tools for a work party.
>
> **Acceptance Tests**
> 1. Given a chainsaw, brush cutter, ATV or hand tool, When I save its ID, owner (owned, borrowed or rented†) and storage location, Then it shows in the equipment list.
> 2. Given a borrowed chainsaw, When I record the lender and that it needs Chainsaw Level 2 or higher†, Then the equipment record shows both.
> 3. Given no equipment ID, When I save, Then the record is refused.

### US 8.0.8 - Record equipment maintenance | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record service and repairs on equipment, **so that** I can check its history before someone uses it.
>
> **Acceptance Tests**
> 1. Given a piece of equipment, When I save a service date, what was done and notes, Then the entry shows in its maintenance history.
> 2. Given several entries, When I open the history, Then they are listed newest first with their dates.
> 3. Given no description of the work, When I save, Then no entry is created.

### US 8.0.9 - Record site utilities | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record the utilities on a site with their location, photos and documents, **so that** volunteers can find them.
>
> **Acceptance Tests**
> 1. Given a site, When I add a gas, water or electric meter, a solar panel, or a septic tank, Then it shows in the utility list with its type and description.
> 2. Given a utility, When I add coordinates, a photo and a document link, Then I can open all three from the utility.
> 3. Given coordinates outside Alberta†, When I save, Then the coordinates are refused and the other details stay.

### US 8.0.10 - Record equipment hours | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record how long equipment ran on a work order, **so that** equipment use is reported separately from volunteer hours.
>
> **Acceptance Tests**
> 1. Given a piece of equipment and a work order, When I enter 2 hours of use, Then the entry is linked to both.
> 2. Given two volunteers who shared one ATV for 1 hour, When I enter the ATV use once, Then the ATV total is 1 hour and the volunteer hours do not change.
> 3. Given negative hours, When I save, Then the entry is refused.

### US 8.0.11 - Record when an asset is closed | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record when a trail or asset is closed and why, **so that** I can explain downtime.
>
> **Acceptance Tests**
> 1. Given a trail, When I record a closure with a start date and a reason, Then the trail history shows the closure.
> 2. Given a closed trail, When I record that it opened again, Then the history shows both events.
> 3. Given an end date before the start date, When I save, Then the closure is refused.

---
## 9 - Volunteers and Credentials
---

### US 9.0.1 - Contact and emergency details | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to keep my contact and emergency details up to date, **so that** my organization can reach me or my emergency contact.
>
> **Acceptance Tests**
> 1. Given my profile, When I save my name, email, phone, shirt size and emergency contact, Then my profile shows them.
> 2. Given saved details, When I change my emergency contact's phone number and open my profile again, Then the new number is there.
> 3. Given an email with no @, When I save, Then the save is refused and the email field is marked.

### US 9.0.2 - Demographic details | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to give the demographic details my organization asks for, **so that** the organization can report on who volunteers.
>
> **Acceptance Tests**
> 1. Given the demographic fields†, When I save my age range and gender, Then my profile stores them.
> 2. Given a "prefer not to say" option, When I choose it, Then it is saved as my answer.
> 3. Given I leave the fields blank, When I save my profile, Then the save works and the fields stay blank.

### US 9.0.3 - Privacy statement | Story Points: 2
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to read and accept the privacy statement, **so that** I know what data the organization keeps about me.
>
> **Acceptance Tests**
> 1. Given the privacy statement, When I open my profile, Then I can read the full text before I accept it.
> 2. Given I tick the box and confirm, When I open my profile again, Then it shows the version I accepted and when.
> 3. Given I do not tick the box, When I try to confirm, Then nothing is saved and the screen says I have not accepted.

### US 9.0.4 - Certification types | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to set up the certification types my organization uses, **so that** I can say which ones each work party role needs.
>
> **Acceptance Tests**
> 1. Given my organization, When I add Chainsaw Level 1, 2 and 3, Standard First Aid and ATV Operator, Then each one is a separate type I can pick for a role.
> 2. Given a type, When I change its description or issuer, Then the change shows on that type.
> 3. Given a type name that already exists in my organization, When I save, Then the type is refused.

### US 9.0.5 - Certificate template | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to upload a sample certificate for a type, **so that** volunteers know what proof to send.
>
> **Acceptance Tests**
> 1. Given a certification type, When I upload a PDF or image sample, Then I can open it from the type.
> 2. Given a sample, When a volunteer opens it, Then it is labelled as a sample and not as anyone's certificate.
> 3. Given a file that is not a PDF or image, When I upload it, Then it is refused and the old sample stays.

### US 9.0.6 - Upload my certificate | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to upload my certificate and its dates, **so that** an admin can approve me for a role.
>
> **Acceptance Tests**
> 1. Given a certification type, When I upload a PDF or image with the issue and expiry dates, Then my profile shows it as waiting for review.
> 2. Given a certificate that is about to expire, When I upload a new one, Then it is a new entry and the old approval is kept.
> 3. Given an expiry date before the issue date, When I submit, Then it is refused.

### US 9.0.7 - Approve a certificate | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to approve or reject the certificates volunteers upload, **so that** only checked certificates count for a role.
>
> **Acceptance Tests**
> 1. Given a Chainsaw Level 3 certificate waiting for review, When I approve it, Then it shows who approved it, when, and its expiry date.
> 2. Given a certificate waiting for review, When I reject it with a reason, Then the volunteer sees the reason and it does not count for any role.
> 3. Given a certificate with no expiry date for a type that needs one, When I try to approve it, Then approval is blocked and the missing date is named.

### US 9.0.8 - Expiry warning | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to see when my certificates expire, **so that** I can renew them before I lose a role.
>
> **Acceptance Tests**
> 1. Given an approved certificate that expires in 30 days or less†, When I open my certificates, Then it shows a renewal warning.
> 2. Given an approved renewal, When I open my certificates, Then the new one is current and the warning is gone.
> 3. Given an expired certificate, When I open my certificates, Then it is marked expired and does not count for any role.

### US 9.0.9 - Choose which profile fields to use | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to turn optional profile fields on or off, **so that** we only ask volunteers for what we need.
>
> **Acceptance Tests**
> 1. Given the optional fields, When I turn on shirt size and turn off demographics, Then my organization's profile form changes to match.
> 2. Given two organizations with different settings, When I switch organization, Then each one shows its own form.
> 3. Given name or email, When I try to turn it off, Then the change is refused because these fields are required.

### US 9.0.10 - Skills and availability | Story Points: 2
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to record my skills and when I am free, **so that** my organization can plan work parties.
>
> **Acceptance Tests**
> 1. Given my profile, When I save my skills and the days, seasons and times I prefer, Then the volunteer list shows them.
> 2. Given I list chainsaw as a skill with no approved certificate, When an admin views my profile, Then the skill is marked as not verified.
> 3. Given an end time before the start time, When I save, Then the change is refused and my old availability stays.

---
## 10 - Site Conditions and Work Orders
---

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

### US 10.0.6 - Education work order | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to plan a guided walk or talk as a work order, **so that** education work is scheduled and counted.
>
> **Acceptance Tests**
> 1. Given a site, When I create an education order with the activity, place and skills needed, Then it is marked as education.
> 2. Given an education order, When volunteers log their hours on it, Then the hours are linked to that order.
> 3. Given no activity description, When I save, Then the order is refused.

### US 10.0.7 - Combine work orders | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to combine open work orders at one site, **so that** I can send one crew and keep all the tasks.
>
> **Acceptance Tests**
> 1. Given two open orders at one site with no hours logged†, When I preview and confirm, Then one order has all the tasks and the old orders are marked Combined.
> 2. Given the combined order, When I open a task, Then I can see which old order it came from.
> 3. Given an order that already has hours logged, When I try to combine it, Then it is blocked and neither order changes.

---
## 11 - Work Parties, Time and Costs
---

### US 11.0.1 - Schedule a work party | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to schedule a work party with roles and a safety briefing, **so that** volunteers know when, where and how to help.
>
> **Acceptance Tests**
> 1. Given a work order, When I set the start and end time, meeting point and hazard briefing, Then the work party shows them.
> 2. Given the work party, When I add Leader, First Aider, Chainsaw Operator and General Labourer roles with how many people and which certificates each needs, Then volunteers can see the open spots.
> 3. Given an end time before the start time, When I save, Then the work party is refused.

### US 11.0.2 - Sign up only for roles I am certified for | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to sign up only for roles I have approved certificates for, **so that** each work party has qualified people.
>
> **Acceptance Tests**
> 1. Given a Chainsaw Operator role that needs Level 3, and my Level 3 is approved and valid on the work party date†, When I sign up, Then I am added to the role.
> 2. Given I have only Level 1, or my certificate is expired or not approved, When I sign up for Chainsaw Operator, Then I am refused and the message names the certificate I need. The same check applies to First Aider and ATV roles.
> 3. Given I am certified for two roles, When I sign up for the second one, Then I hold both roles.
> 4. Given a role is full, When I try to sign up, Then I am refused.

### US 11.0.3 - Clock in and out on a work order | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to clock in and out, **so that** my hours are recorded on the right work order.
>
> **Acceptance Tests**
> 1. Given an open work order, When I clock in at 10:15 and out at 11:45, Then one 90-minute entry is saved for me on that order.
> 2. Given I hold two roles on the work party, When I clock in, Then my time is counted once and not once per role.
> 3. Given I am already clocked in, When I press clock in again, Then no second clock starts and my running clock is shown.
> 4. Given the clock-out fails to save, When I look at the screen, Then it says the time was not saved.

### US 11.0.4 - Close a work order with an after photo | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As a **Work Party Leader**, **I want** to check off the tasks and add an after photo, **so that** there is proof the work is done.
>
> **Acceptance Tests**
> 1. Given the sign and tree tasks, When I check off both and add an after photo, Then the order shows each task done, the photo, and when I checked it.
> 2. Given all tasks are done with a photo, When I close the order, Then it is closed and both conditions show Resolved† with a link to the photo.
> 3. Given a volunteer is still clocked in, When I try to close the order, Then it is blocked and the message names that volunteer.

### US 11.0.5 - Enter hours by hand | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to enter my hours by hand, **so that** I can record work when I forgot to clock in.
>
> **Acceptance Tests**
> 1. Given a work order, When I enter the date, start time, end time and a reason, Then the entry is saved on that order and marked as manual.
> 2. Given a manual entry, When I view my hours on the order, Then it is in the total†.
> 3. Given an entry that overlaps time I already logged, When I save, Then it is refused.

### US 11.0.6 - Correct a volunteer's hours | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to correct a volunteer's hours with a reason, **so that** reports use the right hours and the change can be seen.
>
> **Acceptance Tests**
> 1. Given a time entry, When I correct it and give a reason, Then the entry and the report total use the new value.
> 2. Given a corrected entry, When I open its history, Then I see the old value, the new value, the reason, who changed it, and when.
> 3. Given no reason, When I save, Then the correction is refused and the hours do not change.

### US 11.0.7 - Record costs on a work order | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record what we spent on materials, supplies and fuel for a work order, **so that** I know what each job cost.
>
> **Acceptance Tests**
> 1. Given a work order, When I enter a purchase with its date, type and amount in CAD†, Then it shows in the order's costs.
> 2. Given purchases of $20 and $30 on one order, When I view the order, Then the total cost is $50 and volunteer hours are shown separately.
> 3. Given a negative amount, When I save, Then the cost is refused.

### US 11.0.8 - Receipts and cost export | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to attach receipt photos and export costs, **so that** our treasurer can use them for the books.
>
> **Acceptance Tests**
> 1. Given a cost, When I upload a receipt photo, Then I can open it from the cost.
> 2. Given a date range, When I export costs as CSV†, Then each row has the work order, the cost details and a link to the receipt if there is one.
> 3. Given the receipt upload fails, When I look at the cost, Then it says the receipt was not saved.

### US 11.0.9 - Clock in and out with no signal | Story Points: 8
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** my clock-ins and clock-outs to be kept when I have no signal, **so that** I do not lose my hours in the field.
>
> **Acceptance Tests**
> 1. Given no connection, When I clock in and out and reopen the app, Then the entries are still there and marked as not sent.
> 2. Given entries waiting to be sent, When the connection comes back, Then each entry is saved once.
> 3. Given two devices sent different times for me, When they sync, Then the conflict is shown and no hours are overwritten or counted twice.

---
## 12 - Contacts and Site Rules
---

### US 12.0.1 - External contacts | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record outside contacts and how they relate to a site, **so that** I can find the right person when there is a problem.
>
> **Acceptance Tests**
> 1. Given a site, When I save a government, municipal, neighbour, utility or expert contact, Then it shows with its category and contact details.
> 2. Given saved contacts, When I search by name or category, Then I can open the contact and see its site.
> 3. Given no contact name, When I save, Then the contact is refused.

### US 12.0.2 - Log conversations with visitors and neighbours | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to log talks with visitors, neighbours and landowners, **so that** my organization can follow up.
>
> **Acceptance Tests**
> 1. Given a saved contact, When I log a planned talk with the date, topic and outcome, Then it shows in the site's history.
> 2. Given a visitor I do not know, When I log the date and a summary, Then it saves without a contact.
> 3. Given no date, When I save, Then the entry is refused.

### US 12.0.3 - Lease and management plan obligations | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record what our lease, easement or management plan requires, **so that** I can show which work meets those requirements.
>
> **Acceptance Tests**
> 1. Given a site and a lease, When I record an obligation and the document it comes from, Then the site shows both.
> 2. Given an obligation with a review date, When I open it, Then I see the date and the document.
> 3. Given no source document, When I save, Then the obligation is refused.

### US 12.0.4 - Allowed and not allowed activities | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to read what is and is not allowed on a site, **so that** I can check before I plan work.
>
> **Acceptance Tests**
> 1. Given an allowed activity entered by an admin, When I view the site rules, Then I see the activity and the document it comes from.
> 2. Given tree planting is not allowed, When I view the site rules, Then it is listed as not allowed.
> 3. Given an activity that is marked as both allowed and not allowed, When the admin saves, Then the conflict is flagged.

### US 12.0.5 - Restriction areas on the map | Story Points: 5
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to see on the map where restrictions apply, **so that** I know where I can and cannot work.
>
> **Acceptance Tests**
> 1. Given a restriction area, When I open the site map, Then I see the area and its rule.
> 2. Given two areas with different rules, When I select each one, Then I see its own rule.
> 3. Given an area with no rule, When an admin saves it, Then it is refused.

### US 12.0.6 - Public access and seasonal closures | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As a **Volunteer**, **I want** to see if a site is open to the public, **so that** I plan visits that follow the access rules.
>
> **Acceptance Tests**
> 1. Given a site marked public, by permission, or restricted, When I view it, Then I see its access type and instructions.
> 2. Given a nesting closure from May 1 to July 31, When I view the site on June 15, Then it shows closed and why.
> 3. Given a closure that ends before it starts, When an admin saves it, Then it is refused and the old rule stays.

### US 12.0.7 - Work done by a partner | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to record work done by a partner such as a city crew, **so that** reports show what partners did.
>
> **Acceptance Tests**
> 1. Given a work order and a city crew, When I record the tasks they did and the date, Then the order shows the partner.
> 2. Given partner work, When I view the order's hours, Then partner work is separate from volunteer hours.
> 3. Given no partner, When I save, Then the entry is refused.

---
## 13 - Reports
---

### US 13.0.1 - Volunteer hours report | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to see total volunteer hours by person, work order and date range, **so that** I can show how much work went into a site.
>
> **Acceptance Tests**
> 1. Given entries of 90 and 30 minutes in the date range, When I run the report, Then the total is 2 hours with a breakdown by person and order.
> 2. Given a volunteer who is still clocked in, When I run the report, Then that time is shown separately and not in the total.
> 3. Given an end date before the start date, When I run the report, Then it is blocked.

### US 13.0.2 - Work orders opened and closed | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to compare how many work orders were opened and closed, **so that** I can see if the work is keeping up.
>
> **Acceptance Tests**
> 1. Given 3 orders opened and 2 closed in the date range, When I run the report, Then it shows 3 opened and 2 closed.
> 2. Given a standing order with many visits, When I run the report, Then it counts as one order.
> 3. Given orders marked Combined, When I run the report, Then they are not counted as closed.

### US 13.0.3 - Average hours per task | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to see the average hours for each kind of task, **so that** I can estimate similar work.
>
> **Acceptance Tests**
> 1. Given two finished tree removals that took 2 and 4 hours, When I run the report, Then the average is 3 hours.
> 2. Given one order with two tasks and 6 hours, When I run the report, Then each task gets 3 hours†.
> 3. Given no finished tasks of a kind, When I run the report, Then it says there is no data.

### US 13.0.4 - Certified volunteers report | Story Points: 2
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to count volunteers with valid approved certificates, **so that** I know who I can call for a job.
>
> **Acceptance Tests**
> 1. Given three volunteers with valid Chainsaw Level 3, When I filter by that type, Then the report shows 3 people.
> 2. Given one volunteer with two Level 3 entries, When I run the report, Then that person is counted once.
> 3. Given an expired or rejected certificate, When I run the report, Then it is not counted.

### US 13.0.5 - Asset uptime report | Story Points: 3
*Charter project: none (v4.0 proof of concept)*

> As an **Organizational Admin**, **I want** to see how long each asset was available, **so that** I can explain downtime and plan maintenance.
>
> **Acceptance Tests**
> 1. Given a trail that was closed for 20 of 100 hours, When I run the report, Then it shows 80 percent uptime.
> 2. Given two closures that overlap, When I run the report, Then the overlap is counted once.
> 3. Given an end date before the start date, When I run the report, Then it is blocked.

---
## Proposed priority (PoC)
---

This is a proposal. The Product Owner and the team decide.

| Priority | Stories | Points |
| --- | --- | --- |
| Must Have | 8.0.6, 9.0.4, 9.0.6, 9.0.7, 10.0.1, 10.0.2, 10.0.3, 10.0.5, 11.0.1, 11.0.2, 11.0.3, 11.0.4, 13.0.1 | 51 |
| Should Have | 8.0.3, 9.0.1, 9.0.3, 9.0.8, 10.0.4, 11.0.5, 11.0.6, 13.0.4 | 24 |
| Could Have | 8.0.1, 8.0.2, 8.0.7, 8.0.8, 8.0.10, 8.0.11, 9.0.5, 9.0.9, 9.0.10, 10.0.6, 10.0.7, 11.0.7, 11.0.8, 12.0.1, 12.0.2, 12.0.4, 12.0.6, 12.0.7, 13.0.2, 13.0.5 | 60 |
| Won't Have | 8.0.4, 8.0.5, 8.0.9, 9.0.2, 11.0.9, 12.0.3, 12.0.5, 13.0.3 | 40 |

The Must Have stories are the field test path: inspection, condition with photo, admin review, combined work order, work party with roles, certificate check, clock, close with an after photo, and the hours report.

## Setup tasks (not user stories)

* Set up a separate PoC environment with demo data. It must not connect to production.
* Load the Riverlot 56 demo data: the organization, volunteers, certificates, the gate with three signs, and the trail.
* Let a panelist pick a demo person and role without a real login.
* Add a way to reset the demo data between test runs.

## Questions for Frank

This is the original question list. S01 answers that a condition needs admin review rather than
automatic order creation. The transcript confirms volunteer signup and nearest leap year as an
approximate age indicator. Other demographics, certificate equivalence, environment policy, and
the latest membership questions remain in the [current decision list](poc-client-requirements.md#source-conflicts-and-open-decisions).

* Does a site condition create a work order on its own, or does an admin create it after review?
* Do we need offline clock-in for the field test? (US 11.0.9)
* Do we collect demographics, and which fields? We left out Indigenous status until you confirm. (US 9.0.2)
* Which boundary formats do the organizations use: GeoJSON, KML or shapefile?
* Please confirm the values marked †: WGS84 for GeoJSON, the shapefile files, owned, borrowed or rented equipment, coordinates in Alberta, 30-day expiry warning, certificate valid on the work party date, the condition statuses (New, Reviewed, In work order, Resolved), combining only orders with no hours, manual hours in the total, CAD, CSV export, and splitting hours evenly across tasks.
