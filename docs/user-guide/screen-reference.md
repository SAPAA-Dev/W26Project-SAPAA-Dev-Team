# SAPAA screen reference

Use this page to find a screen by task. Select the screenshot link to open the full image.

The production screenshots show the SAPAA Dev web app on November 25, 2026. The local demo screenshots use sample accounts and records to show workflows that need a specific account or record status. Some views use a crop or an empty search to keep private contact details out of the image. Controls can differ with the account role and app release.

For steps, see the guide pages: [Steward guide](steward.md), [Admin guide](admin.md), [My details and the members roster](my-details-and-members.md), [Activity points](activity-points.md), [Data access](data-access.md) and the [Proof of Concept Guide](proof-of-concept.md). The [User Guide overview](index.md) lists every page. Each section below names its guide page.

## Account access

Start at the sign-in page. Guide: [Steward guide](steward.md).

| Screenshot | Description | Source |
| --- | --- | --- |
| [Sign in](../images/user-guide/screen-reference/sign-in.jpg) | Sign in with Google, Microsoft, or your email and password. The page also links to account creation and password reset. | Production |
| [Create account](../images/user-guide/screen-reference/create-account.jpg) | Register with an identity provider or complete the email registration form. The form requires both access terms. | Production |
| [Registration access terms](../images/user-guide/screen-reference/registration-access-terms.jpg) | Scroll to the bottom of Create Account to read both required statements and the Terms and Conditions link. | Production |
| [Reset your password](../images/user-guide/screen-reference/reset-password.jpg) | Enter the email address on your account to request a verification code. | Production |
| [Terms & Conditions](../images/user-guide/screen-reference/published-terms.jpg) | Read the usage agreement, emergency instructions, privacy information, and contribution guidelines. | Production |
| [Request access](../images/user-guide/screen-reference/applicant-request-form.jpg) | Enter the requested details and read the access terms before sending a request for admin review. | Local demo |
| [Awaiting Admin Approval](../images/user-guide/screen-reference/applicant-pending.jpg) | Sign in to check whether an admin has approved the account. Select Check status to refresh the decision. | Local demo |
| [Access request rejected](../images/user-guide/screen-reference/applicant-rejected.jpg) | See the rejection decision after signing in. Check status refreshes the decision and Sign out ends the session. | Local demo |

## Sites and map

Open **Sites** in the bottom bar. Guide: [Steward guide](steward.md).

| Screenshot | Description | Source |
| --- | --- | --- |
| [Sites home](../images/user-guide/screen-reference/sites-home.jpg) | Start here to see which protected areas need an inspection. Use Inspect, Photos, Map, or Find to start a task. | Production |
| [Find a site](../images/user-guide/screen-reference/site-finder.jpg) | Jump to the site list and use its search field, filters, and sort control to find a protected area. | Production |
| [Filter sites](../images/user-guide/screen-reference/site-filters.jpg) | Narrow the list by inspection status, county, or protected area type. | Production |
| [Site map](../images/user-guide/screen-reference/sites-map.jpg) | See protected areas on a map. Zoom, expand the map, select a site, or open the map key. | Production |
| [Map key](../images/user-guide/screen-reference/map-key.jpg) | Read inspection status symbols and protected area type colors and labels. | Production |
| [Selected site on the map](../images/user-guide/screen-reference/map-selected-site.jpg) | Select a site to see its boundary and quick actions. Open the site detail or start an inspection from the map card. | Production |
| [Save an area offline](../images/user-guide/screen-reference/map-offline-area.jpg) | Choose the current map area for offline use and check the saved-area status. Select Save area to start the download. | Production |

## Protected area details

Select a protected area in the list or on the map. Guides: [Steward guide](steward.md), [Admin guide](admin.md) for the admin controls, and the [Proof of Concept Guide](proof-of-concept.md) for conditions, assets and the boundary.

| Screenshot | Description | Source |
| --- | --- | --- |
| [Protected area detail](../images/user-guide/screen-reference/site-detail.jpg) | See site status, inspection counts, and quick actions. Scroll down for conditions, assets, the boundary, and the report tabs. | Production |
| [Site conditions, assets, and boundary](../images/user-guide/screen-reference/site-conditions-assets-boundary.jpg) | Open the condition and asset forms or choose a GeoJSON or KML boundary file. | Production |
| [Report a condition](../images/user-guide/screen-reference/site-report-condition.jpg) | Describe an issue at the site. Choose its type and severity before submitting the condition report. | Production |
| [Add an asset](../images/user-guide/screen-reference/site-add-asset.jpg) | Record an asset at the site using its type, name, and location fields. | Production |
| [GPX tracks](../images/user-guide/screen-reference/site-gpx-tracks.jpg) | View saved tracks for the site or choose GPX files to add a track. This screenshot predates the Visit field: the current release asks you to choose the visit for the tracks before you upload. | Production |
| [Inspection answers by question](../images/user-guide/screen-reference/site-by-question.jpg) | Compare responses to the same inspection question across site visits. | Production |
| [Site Photos](../images/user-guide/screen-reference/site-photos.jpg) | View photos from inspections and visits. Use Add photos to add an image for this site. | Production |
| [Assign a site steward](../images/user-guide/screen-reference/site-assign-steward.jpg) | Search for a person by name to assign a steward to this protected area. | Production |
| [Edit site scores](../images/user-guide/screen-reference/site-scores.jpg) | Set the site scores on a scale from 0 to 5. The form explains each score. | Production |
| [Manage site](../images/user-guide/screen-reference/site-manage.jpg) | The site management menu opens Edit site, Links and visibility, Steward, Boundary colour, Export PDF, Download CSV, Download JSON, Data quality and Archive site. | Production |
| [Edit a protected area](../images/user-guide/screen-reference/site-edit.jpg) | Edit the site name, county, protected area association, and active state. The form also has an About this area section for the description, highlights and source. | Production |
| [Boundary colour](../images/user-guide/screen-reference/site-boundary-colour.jpg) | Choose the outline color used for this site on the map. The panel explains how the site type color affects it. | Production |
| [Site detail in the classic layout](../images/user-guide/screen-reference/classic-site-detail.jpg) | Shows the inspection history, map, GPX upload, and gallery. Some actions from the newer site page return to this layout. | Production |

## Inspection reports

Open **Reports** to find an inspection. To start one, select **Inspect** on Sites or **Start inspection** on a site. Guides: [Steward guide](steward.md), and the [Admin guide](admin.md) for report management.

| Screenshot | Description | Source |
| --- | --- | --- |
| [Choose a site to inspect](../images/user-guide/screen-reference/inspection-site-picker.jpg) | Select Inspect from Sites, then search for or choose the site you visited. | Production |
| [Inspection notice](../images/user-guide/screen-reference/inspection-fine-print.jpg) | Review the emergency instructions and terms before opening a new Site Inspection Report. Continue to Form requires acknowledgement. | Production |
| [New Site Inspection Form](../images/user-guide/screen-reference/inspection-new-form.jpg) | After reading the notice, enter the visit date and steward information. The section buttons show progress through the demo form. | Local demo |
| [Completed visit details](../images/user-guide/screen-reference/inspection-new-visit.jpg) | Confirm the visit date and steward before moving to the observation questions. | Local demo |
| [Inspection submission confirmation](../images/user-guide/screen-reference/inspection-submitted.jpg) | The app returns to Sites after it saves the inspection. The app shows the short message "Report submitted.", which is not visible in this capture. | Local demo |
| [Your reports](../images/user-guide/screen-reference/reports-yours.jpg) | Find the inspections you submitted. Sort by inspection date or enter a date range. | Production |
| [All reports](../images/user-guide/screen-reference/reports-all.jpg) | Browse inspection reports from all stewards. Select a report to read its details. | Production |
| [Inspection report details](../images/user-guide/screen-reference/report-details.jpg) | Shows the site, inspection date and number, and links to the site page, PDF export, edit, and management actions. | Production |
| [Manage report](../images/user-guide/screen-reference/report-manage.jpg) | Edit answer data, change the report owner, disable the report, export a PDF, or archive the report. | Production |
| [Edit Inspection Report](../images/user-guide/screen-reference/report-edit.jpg) | Use the section buttons or Previous and Next to move through the form. Save Changes becomes available when the required information is complete. | Production |
| [Overview of the Visit](../images/user-guide/screen-reference/report-edit-visit.jpg) | Review the visit date, protected area, parcel, and designated steward. The section navigator shows progress for all eight sections. | Production |
| [Overall impression](../images/user-guide/screen-reference/inspection-section-impression.jpg) | Record an overall impression and naturalness rating for the site. | Production |
| [How you visited](../images/user-guide/screen-reference/inspection-section-visit-method.jpg) | Describe how you accessed and travelled through the protected area. | Production |
| [Natural features](../images/user-guide/screen-reference/inspection-section-natural-features.jpg) | Record natural features and observations from the visit. | Production |
| [Human activity and disturbances](../images/user-guide/screen-reference/inspection-section-disturbances.jpg) | Record any human activity, use, or disturbance at the site. | Production |
| [Work needed or done](../images/user-guide/screen-reference/inspection-section-actions.jpg) | Record work that was done or work that still needs attention. | Production |
| [Digital file management](../images/user-guide/screen-reference/inspection-section-files.jpg) | The final inspection section accepts photos, GPS files, and additional comments. The form also has a private-details field. | Production |
| [Archived reports](../images/user-guide/screen-reference/reports-archived.jpg) | Shows reports removed from report lists and site history. Admins can restore a report or delete it permanently. | Production |

## Volunteer Work

Open **Work** in the bottom bar. Guide: [Proof of Concept Guide](proof-of-concept.md#clock-in-and-out).

| Screenshot | Description | Source |
| --- | --- | --- |
| [Volunteer Work](../images/user-guide/screen-reference/volunteer-work.jpg) | Shows open work orders a volunteer can clock in to. Production had no open work orders at capture time. | Production |
| [Open volunteer work order](../images/user-guide/screen-reference/volunteer-open-order.jpg) | Read the job and its site, check the scheduled work parties, or select Clock in to start a shift. An order can also show Pick up this order or Report done. | Local demo |
| [Clocked in to a work order](../images/user-guide/screen-reference/volunteer-clock-running.jpg) | The active timer shows that the shift is running. Select Clock out to record the end of the shift. | Local demo |
| [Clock-out confirmation](../images/user-guide/screen-reference/volunteer-clock-completed.jpg) | After clock-out, a confirmation shows the recorded time. The order also shows the volunteer’s total time. | Local demo |
| [Work party roles and sign-up](../images/user-guide/screen-reference/volunteer-party-signup.jpg) | Expand the scheduled work party to read its time, meeting point, and safety briefing. Select a role with an open spot to join. | Local demo |

## Photos

Open **Photos** in the bottom bar. Guide: [Steward guide](steward.md).

| Screenshot | Description | Source |
| --- | --- | --- |
| [Photo gallery](../images/user-guide/screen-reference/photos-gallery.jpg) | Browse photos by month. Select a site filter to see only its photos, or select a thumbnail to open it. | Production |
| [Photo viewer](../images/user-guide/screen-reference/photo-viewer.jpg) | View a larger image, its caption, and its site. Use Previous photo or Next photo to move through the filtered gallery. | Production |
| [Edit photo details](../images/user-guide/screen-reference/photo-edit-details.jpg) | Edit the photo Caption, Identifier, Photographer and Date in the gallery, then select Save photo details. | Production |

## Profile and membership

Open **You** in the bottom bar. Guides: [My details and the members roster](my-details-and-members.md), [Activity points](activity-points.md), and [Upload a certificate](proof-of-concept.md#upload-a-certificate).

| Screenshot | Description | Source |
| --- | --- | --- |
| [You profile and points](../images/user-guide/screen-reference/you-profile.jpg) | See your inspections, activity points, and recent contributions. Open Settings or Edit profile from the top of the page. | Production |
| [Annual membership terms](../images/user-guide/screen-reference/you-membership-terms.jpg) | Review the annual terms in Membership before choosing Accept. This screen shows a membership profile that still needs the yearly acknowledgement. | Production |
| [Edit my membership details](../images/user-guide/screen-reference/you-membership-edit.jpg) | Update your membership photo and details. This form includes names, email, phone, address, biography, and emergency contact sections. This screenshot predates the change that lets members edit their first and last names, so its introduction says that an admin manages your name. | Production |
| [Edit profile](../images/user-guide/screen-reference/you-edit-profile.jpg) | Change your display name, skills, and focus areas. The form also has a Contact section. To change your biography, use Edit my details. | Production |
| [Certificates, skills, and inspection history](../images/user-guide/screen-reference/you-profile-history.jpg) | Scroll down in You to see certificates, skills, steward assignments, and past inspections. | Production |
| [Members roster](../images/user-guide/screen-reference/members-roster.jpg) | Approved members can search the roster. This example uses a search that returns no people. | Production |
| [Settings](../images/user-guide/screen-reference/you-settings.jpg) | Open Settings from You. The Help section has Contact us and Terms and conditions. The page also shows your account email and role, and has a Sign out button. | Production |
| [Certificate waiting for review](../images/user-guide/screen-reference/volunteer-certificate-profile.jpg) | Check the review status or add a certificate. This view shows a pending submission before its file preview is available. | Local demo |

## Manage accounts and membership

Open **Manage** with an admin account. Guides: [Admin guide](admin.md), [Review a certificate](proof-of-concept.md#review-a-certificate), and [Data access](data-access.md) for API tokens.

| Screenshot | Description | Source |
| --- | --- | --- |
| [Manage](../images/user-guide/screen-reference/manage-home.jpg) | The admin hub links to accounts, people, membership settings, certificate reviews, organization tools, API tokens, and classic tools. System settings has Export all files. | Production |
| [Accounts and approvals](../images/user-guide/screen-reference/manage-accounts.jpg) | Search by email, or select People, Waiting, Approved, Rejected, or Admins to filter account status. The example shows an empty search. | Production |
| [Add a person](../images/user-guide/screen-reference/manage-add-person.jpg) | On Accounts, select Add person to make a login. The form has Email, Role, Approved and Password. The app sends a verification email to the new login. | Production |
| [Edit an approved account](../images/user-guide/screen-reference/account-edit-approved.jpg) | The account editor shows the role and Approved switch. An approved account can use the app. | Production |
| [Edit an unapproved account](../images/user-guide/screen-reference/account-edit-rejected.jpg) | Set the approval status for an account. Unapproved accounts can sign in to check their status, and the Rejected switch records a refusal. | Production |
| [People directory](../images/user-guide/screen-reference/manage-people.jpg) | Search by name, email, or member number. The People page includes filters and a separate list of possible duplicates. When logins wait for approval, the page also shows Logins waiting for approval with Approve buttons. | Production |
| [Membership levels](../images/user-guide/screen-reference/membership-levels.jpg) | List and reorder membership levels. Open a level to edit it or select New level. | Production |
| [New membership level](../images/user-guide/screen-reference/membership-new-level.jpg) | Enter a name and configure a level for membership records. | Production |
| [Membership custom fields](../images/user-guide/screen-reference/membership-custom-fields.jpg) | Review the extra fields collected from members and open New field to add one. | Production |
| [New membership field](../images/user-guide/screen-reference/membership-new-field.jpg) | Set the field label, type, and who can see it. | Production |
| [Certificate reviews](../images/user-guide/screen-reference/certificate-reviews.jpg) | Review submitted certificates here. No certificates were waiting when this screenshot was taken. | Production |
| [Review a submitted certificate](../images/user-guide/screen-reference/certificate-review-pending.jpg) | The queue shows the certificate type, issuer, dates, and submitted file. An admin who is also an admin of the organization of the certificate type can approve or reject the item. | Local demo |
| [Approve or reject a certificate](../images/user-guide/screen-reference/certificate-review-actions.jpg) | Read the certificate details and add a review note. A rejection requires a reason the volunteer can read. | Local demo |
| [API tokens](../images/user-guide/screen-reference/manage-api-tokens.jpg) | Create a labeled token for read-only data access. Existing tokens can be revoked from this page. | Production |

## Organization tools

Open **Manage**, then **Organization tools**. Guide: [Proof of Concept Guide](proof-of-concept.md).

| Screenshot | Description | Source |
| --- | --- | --- |
| [Organization tools](../images/user-guide/screen-reference/organization-home.jpg) | Open the tools for work orders, site conditions, volunteer hours, organization sites, and certification types. The current release also lists Organizations first. | Production |
| [Manage work orders](../images/user-guide/screen-reference/org-work-orders.jpg) | Create a work order for a site, set its target date and requirements, and review existing orders. | Production |
| [Work order list and filters](../images/user-guide/screen-reference/org-work-order-list.jpg) | Filter orders by completion or pickup status. There were no work orders to open or schedule in production. | Production |
| [Saved work order controls](../images/user-guide/screen-reference/org-work-order-details.jpg) | Review a saved order, assign people, open the edit form, and confirm completion when the work is done. | Local demo |
| [Schedule a work party](../images/user-guide/screen-reference/org-work-party.jpg) | Set the time, meeting point, hazard briefing, and volunteer roles for a work party on the selected order. | Local demo |
| [Site condition review](../images/user-guide/screen-reference/org-site-conditions.jpg) | Filter reported conditions by site, severity, or status. Select conditions to link to a new work order. | Production |
| [Volunteer hours report](../images/user-guide/screen-reference/org-volunteer-hours.jpg) | Choose a start date and end date, then select Run report to review time by volunteer and work order. | Production |
| [Volunteer hours results](../images/user-guide/screen-reference/org-volunteer-hours-result.jpg) | Shows completed time and a separate section for people still clocked in. The selected date range had no recorded time. | Production |
| [Volunteer hours with a completed shift](../images/user-guide/screen-reference/org-volunteer-hours-demo.jpg) | See the completed-hours total and the breakdown by volunteer and work order. Active shifts appear in a separate section. | Local demo |
| [Organization sites](../images/user-guide/screen-reference/org-sites.jpg) | Choose an organization, add a named site, and open its sites to manage boundaries and assets. The selected organization had no sites. | Production |
| [Certification types](../images/user-guide/screen-reference/org-certification-types.jpg) | Manage the certificate types used by work party roles. This admin account has no organization assigned, so the app shows an access message. | Production |
| [Manage certification types](../images/user-guide/screen-reference/org-certification-types-demo.jpg) | Add or edit the certificate types volunteers can use to qualify for work party roles. | Local demo |

## Site administration and exports

Use the admin toolbar on Sites or select **Sites** in the classic admin menu. Guide: [Admin guide](admin.md).

| Screenshot | Description | Source |
| --- | --- | --- |
| [Inactive sites](../images/user-guide/screen-reference/sites-inactive.jpg) | Review sites hidden from stewards. An admin can open an inactive site or make it active again. | Production |
| [Archived sites in Sites](../images/user-guide/screen-reference/sites-archived-panel.jpg) | Review archived sites from the main Sites tab. There were no archived sites when captured. | Production |
| [More site admin tools](../images/user-guide/screen-reference/sites-admin-tools.jpg) | Open recent exports and other administrator controls from the Sites toolbar. | Production |
| [Protected area administration](../images/user-guide/screen-reference/admin-sites.jpg) | Search, filter, or sort the site list. The site cards open the edit form, admin view, and user view. | Production |
| [Add Site](../images/user-guide/screen-reference/admin-add-site.jpg) | Select a county and search for a protected area to add to the site list. | Production |
| [Upload Site Data](../images/user-guide/screen-reference/admin-site-upload.jpg) | Import protected area boundaries from a KML or KMZ file. The upload dialog lists a maximum file size of 50 MB. | Production |
| [Archived Sites](../images/user-guide/screen-reference/admin-archived-sites.jpg) | Shows archived sites for restore or permanent deletion. The production list was empty when captured. | Production |
| [Bulk PDF export](../images/user-guide/screen-reference/admin-bulk-pdf.jpg) | Choose sites and dates for a PDF export. Advanced Options provides more choices for the export. | Production |
| [Recent Exports](../images/user-guide/screen-reference/admin-recent-exports.jpg) | Shows the status of recent export jobs and provides access to their results. | Production |

## Classic admin tools

Use **Classic tools** in Manage or the classic admin menu. Guide: [Admin guide](admin.md).

| Screenshot | Description | Source |
| --- | --- | --- |
| [Admin Dashboard](../images/user-guide/screen-reference/admin-dashboard.jpg) | See active inspection counts, the latest record, the naturalness distribution, and the sites with the most active reports. | Production |
| [Active inspection summary](../images/user-guide/screen-reference/admin-dashboard-summary.jpg) | Filter active Site Inspection Reports by date and review counts by site, steward, visit reason, and naturalness. | Production |
| [Admin navigation](../images/user-guide/screen-reference/admin-menu.jpg) | Opens the dashboard, account management, site and report administration, the form editor, and access terms. | Production |
| [Account Management](../images/user-guide/screen-reference/admin-accounts.jpg) | Finds accounts and filters by account status. Select Add User to open the account form. | Production |
| [Add New User](../images/user-guide/screen-reference/admin-add-user.jpg) | Shows the email, role, and password fields for a new account. | Production |
| [Inspection Reports](../images/user-guide/screen-reference/inspection-reports.jpg) | Browse inspection records. Use the date filters, sort control, or page buttons to find a report. | Production |
| [Classic Image Gallery](../images/user-guide/screen-reference/admin-image-gallery.jpg) | Search the archive by site, caption, identifier, image name, or date. Open a thumbnail to see its details. | Production |
| [Access terms editor](../images/user-guide/screen-reference/admin-access-terms.jpg) | Review or edit the two statements applicants must acknowledge. Select Save terms to publish edits. | Production |
| [Form Editor](../images/user-guide/screen-reference/admin-form-editor.jpg) | Select an inspection section, view its questions, and preview the form. Admins can add, edit, show, or hide questions. | Production |
| [New inspection question](../images/user-guide/screen-reference/admin-form-add-question.jpg) | Set the question title, key, type, and response choices. The Preview pane shows how the question will look. | Production |

## Related guide images

- [Inspection submission in the site history](../images/user-guide/steward/22-inspection-on-site-page.png) shows a saved demo inspection in the site history.
- [Work order with attached conditions](../images/user-guide/poc/18-work-order-saved.png) shows the work order, linked conditions, and location pins.
