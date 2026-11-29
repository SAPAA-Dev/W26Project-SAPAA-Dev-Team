# Getting started: your first 15 minutes

This page is for a new volunteer steward or a new admin. You do not need technical knowledge.
Read it from top to bottom one time. It takes approximately 15 minutes.

If a word is new to you, look in the [Glossary](glossary.md). If you have a problem, look in the
[FAQ](faq.md).

## What SAPAA and the app are for

SAPAA is the Stewards of Alberta's Protected Areas Association. Its volunteers are **stewards**.
A steward visits a **protected area** and looks at its condition. Examples of protected areas are
Natural Areas and Ecological Reserves.

After a visit, the steward writes a **site inspection report**. SAPAA also calls it a **SIR**.
The report tells SAPAA what the steward saw: the date, the condition of the land, any damage
and any work that is necessary.

The SAPAA web app lets you:

* find the protected areas and see which ones need a visit;
* see each area on a map;
* write and send an inspection report;
* add photos and GPS tracks of your visit;
* read the reports of other stewards;
* keep your member details up to date.

An **admin** also uses the app to approve new people, manage the sites and manage the reports.

## Open the app

The app works in a web browser. There is no app to install from an app store.

* **On a computer:** open a browser (for example Chrome, Edge, Firefox or Safari). Go to
  <https://w26-project-sapaa-dev-team.vercel.app>.
* **On a phone:** open the browser on your phone. Go to the same address.

The address can change for a new release. If the address does not open, ask an admin, or read
[SAPAA Dev production deployment](../sapaa-dev-production-deployment.md).

Use the same browser each time. An unfinished report and saved map areas stay only in the browser
where you made them.

## Create an account or request access

You can make an account in two ways.

### With Google or Microsoft

1. Open the app. The **Welcome Back** page opens.
2. Select **Continue with Google** or **Continue with Microsoft**.
3. Sign in to your Google or Microsoft account.
4. The **Request access** form opens.
5. Type your **Full name**.
6. Select a **Reason for access**.
7. If you select **Other**, type the reason in **Other details**.
8. Read the two access terms. Select both check boxes.
9. Select **Send access request**.

![The Request access form with the full name, the email and the reason for access](../images/user-guide/screen-reference/applicant-request-form.jpg)

### With your email and a password

1. Open the app.
2. Select **Create one** below the **Sign In** button.
3. Type your **Full name** and your **Email Address**.
4. Select a **Reason for access**.
5. Type a **Password**. Use 6 characters or more.
6. Type the same password in **Confirm Password**.
7. Read the two **Access terms**. Select both check boxes.
8. Select **Create Account**.
9. Open your email. Find the confirmation email from SAPAA.
10. Select the link in the email. Use the same browser where you made the account.

![The Create Account page with Google, Microsoft and the email form](../images/user-guide/screen-reference/create-account.jpg)

![The two access terms and the Create Account button](../images/user-guide/screen-reference/registration-access-terms.jpg)

If the email does not arrive, look in your spam folder. Then select **Resend confirmation** on the
**One more step to go** screen.

## While you wait for approval

An admin must approve your account before you can use the app. Until then, the app shows one
of these screens when you sign in:

* **Awaiting Admin Approval** or **Your request is waiting for review**. An admin has not made a
  decision yet.
* **Your request was rejected**. An admin refused the request. Contact SAPAA if you think this is
  a mistake.
* **Your request was approved**. The app is still setting up your access. Check again shortly.

If the **Request access** form opens after you sign in, complete it. Then select
**Send access request**.

To see the decision:

1. Sign in.
2. Select **Check status**.

![The Awaiting Admin Approval screen with Check status and Sign out](../images/user-guide/screen-reference/applicant-pending.jpg)

Sign in again later to see the decision. If you are already signed in, select **Check status**.

## Sign in for the first time

1. Open the app.
2. Do one of these steps:
    * Select **Continue with Google** or **Continue with Microsoft**.
    * Type your **Email Address** and your **Password**. Then select **Sign In**.
3. The **Sites** tab opens.

![The Welcome Back sign-in page](../images/user-guide/screen-reference/sign-in.jpg)

If you forget your password, select **Forgot password?**. The app sends a six-digit code to your
email. Type the code, then type a new password.

## A tour of the bottom bar

The tabs of the app are in a bar at the bottom of the screen. On a phone, the bar fills the width
of the screen. On a computer, the bar is a dark green strip at the bottom centre.

| Tab | What you do there |
| --- | --- |
| **Sites** | Find a protected area. See which sites need a visit. Start an inspection. Open the map. |
| **Reports** | Read your reports (**Yours**) or the reports of all stewards (**All**). |
| **Work** | See open work orders. Clock in and clock out for volunteer work. |
| **Photos** | See the photos of all sites. Add photos. |
| **You** | See your profile, your activity points, your membership and your settings. |
| **Manage** | Admins only. Approve accounts, manage people, membership and organization tools. |

### Sites

The top of **Sites** tells you how many sites need a visit. Use the four buttons:

* **Inspect** starts a new report.
* **Photos** opens the photos.
* **Map** shows the sites on a map.
* **Find** moves you to the site list and its search field.

Each site in the list shows a status: **Overdue**, **Due**, **Never inspected** or **Up to date**.
The [Glossary](glossary.md) tells you what each status means.

![The Sites tab with the quick actions, the inspection status and the site list](../images/user-guide/screen-reference/sites-home.jpg)

### Reports

![The Reports tab with Yours selected](../images/user-guide/screen-reference/reports-yours.jpg)

### Work

Work orders are jobs at a site, for example a repair. A volunteer clocks in at the start of the
work and clocks out at the end.

![The Work tab with no open work orders](../images/user-guide/screen-reference/volunteer-work.jpg)

### Photos

![The Photos tab with the site filters and the photos by month](../images/user-guide/screen-reference/photos-gallery.jpg)

### You

Select the gear button at the top of **You** to open **Settings**. **Settings** has the
**Contact us** email, the **Terms and conditions** and the **Sign out** button.

![The You tab with the member number, the counts and the activity points](../images/user-guide/screen-reference/you-profile.jpg)

### Manage (admins only)

![The Manage tab with People and accounts, Organization and Data](../images/user-guide/screen-reference/manage-home.jpg)

## Do your first inspection

Before you start, read the safety information. The app is **not** for emergencies.
In an emergency, call **911**.

You can do the inspection on your phone at the site. You can also make notes at the site and
fill in the form later on a computer.

### Choose the site

1. Select **Sites** in the bottom bar.
2. Select **Inspect**.
3. The box **Which site are you inspecting?** opens. Type the name of the site in **Search sites**.
   If you are the steward of exactly one site that is due, **Inspect** opens that site's inspection
   directly instead.
4. Select the site.

If only one of your assigned sites needs a visit, the form opens immediately and you skip steps 3
and 4.

![The Which site are you inspecting? box with the search field and the site list](../images/user-guide/screen-reference/inspection-site-picker.jpg)

You can also open a site page and select **Start inspection**.

![A site page with the Start inspection button](../images/user-guide/screen-reference/site-detail.jpg)

### Read the safety notice

1. Read **The Fine Print Up Front**. It gives the emergency phone numbers.
2. Select the check box to agree. Select **terms and conditions** if you want to read them.
3. Select **Continue to Form**.

![The Fine Print Up Front notice with the emergency contacts and the check box](../images/user-guide/screen-reference/inspection-fine-print.jpg)

### Fill in the form

The form has sections. The list of sections is on the left on a computer. Each section shows how
many of its questions have an answer, for example **2/4**.

1. Read the first question.
2. Type or select your answer.
3. Do steps 1 and 2 for each question in the section.
4. Select **Next →** to go to the next section.

![The first section of a new Site Inspection Form](../images/user-guide/screen-reference/inspection-new-form.jpg)

Some answers can be filled in for you, for example the date or your name. Check them. You cannot
select a date in the future.

A question with the **Required** label must have an answer. After you answer, the label
**Answered** shows.

![A section with two answered questions and the Overall Progress bar](../images/user-guide/screen-reference/inspection-new-visit.jpg)

The **Overall Progress** bar at the bottom shows how many questions have an answer.

To keep one answer private, select **Hide answer from other stewards** on that question. Admins
and you can still read the answer.

The **Overall Impression** section asks for the naturalness of the site. Select the score that
matches what you saw. 4 is the best.

![The naturalness question with the scores 4 = Great, 3 = Good and 2 = Passable](../images/user-guide/screen-reference/inspection-section-impression.jpg)

### Add photos

The last section is **Digital File Management**. You can add photos there.

1. Select **Click to upload images**.
2. Select one or more photos. Use PNG, JPG or WEBP files of 10 MB or less.
3. For each photo, type a caption, the date and the name of the photographer.

![The Digital File Management section with Click to upload images](../images/user-guide/screen-reference/inspection-section-files.jpg)

The app keeps your answers in this browser while you work. If you close the form, open the same
site and select **Start inspection** again. Your answers come back. Photos do not come back. Add
the photos again before you send the report.

### Send the report

1. Go to the last section.
2. Select **Review & Submit**. This button works only in the last section.
3. If the box **Required Questions Missing** opens, read the list of question numbers. Select
   **Back to Form**. Answer those questions. Then select **Review & Submit** again.
4. Wait. The app opens **Sites** and shows **Report submitted.**

![The Sites tab after the report was sent](../images/user-guide/screen-reference/inspection-submitted.jpg)

If the app shows **Could not submit your report. Your answers are still in the form. Try again.**,
check your connection. Then select **Review & Submit** again.

To find the report, select **Reports**, then **Yours**.

## Where to go next

| I want to... | Read |
| --- | --- |
| Learn all the steward tasks: the map, GPX tracks, reports, photos | [Steward guide](steward.md) |
| Learn the admin tasks: accounts, sites, reports, exports | [Admin guide](admin.md) |
| Read or change my member details, or find other members | [My details and the members roster](my-details-and-members.md) |
| Know how activity points work | [Activity points](activity-points.md) |
| Read SAPAA data with a token or the command-line tool | [Data Access Guide](data-access.md) |
| Find the answer to a common question or an error message | [FAQ](faq.md) |
| Know what a word in the app means | [Glossary](glossary.md) |
| Find a screen by its picture | [Screen reference](screen-reference.md) |
