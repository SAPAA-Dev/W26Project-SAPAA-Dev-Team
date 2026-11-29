# User Guide

This guide tells you how to use the SAPAA web app. The app is also called SIR (Site Inspection
Report). Stewards use it to find protected areas, inspect them, and send inspection reports.
Each page has numbered steps and screenshots of the app.

## Quick start

To do your first site inspection:

1. Open the app and sign in. Refer to [Sign in](steward.md#2-sign-in).
2. On the **Sites** tab, select **Inspect**.
3. Select the site that you visited.
4. Read the notice, select the check box, and select **Continue to Form**.
5. Answer the questions in each section. Select **Next →** to go to the next section.
6. In the last section, select **Review & Submit**.

The full steps are in [Do a site inspection](steward.md#8-do-a-site-inspection).
If you do not have an account yet, start at [Create an account](steward.md#1-create-an-account).

## Pages in this guide

| Page | For | What it shows |
| --- | --- | --- |
| [Getting started](getting-started.md) | New users | The first steps after you receive access. |
| [Help by task](contextual-help.md) | Everyone | Hints, status messages and next steps for common tasks. |
| [Steward guide](steward.md) | Applicants and stewards | Create an account, sign in, reset a password, find a site, use the map, inspect a site, find and edit reports, photos, profile and settings. |
| [My details and the members roster](my-details-and-members.md) | Members | Your membership card, the yearly terms, your own details, certificates and the members roster. |
| [Activity points](activity-points.md) | Everyone | How you earn points, when points change, and where to see them. |
| [Admin guide](admin.md) | Admins | Approve accounts, manage people, sites, reports, photos, the inspection form and exports. |
| [Data access (API and command-line tool)](data-access.md) | Outside groups | Read SAPAA data with a personal access token. |
| [Proof of concept guide](proof-of-concept.md) | Organization admins and stewards | Use the proof of concept test app to add an organization site, upload a boundary, record an asset, report a condition or manage work. |
| [Screen reference](screen-reference.md) | Everyone | An index of every screenshot with a short description. |
| [Glossary](glossary.md) | Everyone | The meaning of the words that the app uses. |
| [Frequently asked questions](faq.md) | Everyone | Short answers to common questions. |

To read everything in one document, download [The SAPAA App Guide (PDF)](../assets/sapaa-app-guide.pdf).
It explains what SAPAA and the app are for, and how to do every task, for readers who are not
technical. Its source is [sapaa-guide.md](../sapaa-guide/sapaa-guide.md).

The web pages are the current reference. The
[SAPAA v2 User Manual (Sprint 4 PDF)](../assets/sapaa-v2-user-manual-sprint-4.pdf) is the
**Sprint 4 version** of this manual. Some of its screens and steps are older than the app.
If the PDF and a web page do not agree, use the web page.

## Where to open the app

* Production (SAPAA Dev): refer to [SAPAA Dev production deployment](../sapaa-dev-production-deployment.md)
  for the address and the release process.
* Local development: refer to [Contributing](../contributing.md) for `npm run dev` and the seed accounts.

The app works on a phone and on a computer. Use a current version of Chrome, Edge, Firefox or Safari.

## The tab bar

After you sign in, the tab bar shows at the bottom of the screen. On a computer, the bar is at
the bottom centre of the screen.

| Tab | Who sees it | What it opens |
| --- | --- | --- |
| **Sites** | Everyone | The list and the map of protected areas. The start page after sign-in. |
| **Reports** | Everyone | Your inspection reports and the reports of all stewards. |
| **Work** | Everyone | Volunteer work orders and work parties. Refer to the [proof of concept guide](proof-of-concept.md). |
| **Photos** | Everyone | All site photos, by month. |
| **You** | Everyone | Your profile, activity points, membership, certificates and settings. |
| **Manage** | Admins only | The admin tools. Refer to the [admin guide](admin.md). |

## Roles

The app has two sign-in roles: **Steward** and **Admin**. An account that an admin has not
approved yet has no access to the app pages.

| Account state or role | What the person can do |
| --- | --- |
| **Applicant, waiting for review** | Sign in, read **Awaiting Admin Approval** or **Your request is waiting for review**, select **Check status**, and sign out. Nothing else. |
| **Applicant, rejected** | Sign in, read **Your request was rejected**, select **Check status**, and sign out. Nothing else. |
| **Steward** | Read all active sites, reports, photos and profiles. Inspect a site and send a report. Edit and export (PDF) their own reports. Upload photos and GPX tracks. Delete their own GPX tracks. Edit the details of their own photos. Report a site condition. Edit their own profile and details. Read the members roster. |
| **Admin** | All steward tasks. Also approve accounts, manage people and membership, add and edit sites, assign stewards, manage all reports and photos, edit the inspection form and make exports. The admin role is also the **organization admin** for the proof of concept pages. |

**Member** is not a sign-in role. A member is a person with a SAPAA membership record and a
member number. An admin records the membership. Refer to
[My details and the members roster](my-details-and-members.md).

The full permission rules are in the [User Model](../user-model.md#roles-and-permissions-as-implemented).

## Known limits

* **Offline maps.** A saved area can show in the download list and still fail to open after you
  close the app and go offline. Keep the map open in the same browser tab before you leave
  coverage. Refer to [Use the map with no connection](steward.md#use-the-map-with-no-connection)
  and the [saved offline maps issue](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/552).
* **Organization work.** Use a test app with the proof of concept features turned on for
  organization sites, conditions, work orders and volunteer hours. Check the test app with the
  app owner. Refer to [Before you start](proof-of-concept.md#before-you-start).
* **Activity points.** The total is all-time. No file export contains the points. Refer to
  [Activity points](activity-points.md#do-the-points-reset).

## About the screenshots

Most screenshots show the SAPAA Dev production app on November 25, 2026. Some screenshots
show a local demo copy with sample accounts and records. The demo copy shows screens that need
a specific account state, for example a rejected applicant or a new inspection form. The
[screen reference](screen-reference.md) gives the source of each screenshot.

Screens from the proof of concept come from the proof of concept work. Some guide images in the
`steward` folder come from an earlier local demo. The guide uses them only when no newer
screenshot shows the same step.

The screen that you see can be different from a screenshot:

* An admin sees more buttons than a steward, for example **Assign steward**, **Manage** and the
  **Manage** tab. Many production screenshots were taken with an admin account.
* Some screenshots crop the page or use an empty search to keep private contact details out.
* The app changes with each release.

## If something goes wrong

| Message or problem | What to do |
| --- | --- |
| **You are signed out.** | Select **Sign in** and sign in again. |
| **Sites didn’t load.** | Check your connection. Select **Try again**. |
| **Your account is awaiting admin approval.** | An admin has not approved your account yet. Refer to [Check the status of your request](steward.md#check-the-status-of-your-request). |
| The app opens the sign-in page when you open a link | Your session ended. Sign in again. The app then opens **Sites**. |
| A page shows old data | Reload the page in your browser. |
| You need help from a person | Open **You**, select the settings (gear) icon, then select **Contact us**. |
