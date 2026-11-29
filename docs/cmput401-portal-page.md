# CMPUT 401 Portal Page (Draft)

This page has the text for the SAPAA page on the CMPUT 401 project portal. A team member pastes it
into the portal. The portal page is not complete until the two approvals below are in writing.

## Approvals

Get each approval from Frank in writing (an email or a message). Save a copy of the approval in
`docs/meeting-minutes.md` or link it from issue #566.

- [ ] **Logo.** Frank confirms that the SAPAA logo can be used on the portal page. Until then, do
  not upload a logo. The logo files are in `webapp/public/images/` (for example
  `sapaa-logo-horizontal.png`).
- [ ] **Public repository.** Frank confirms that the source code can be public. The course
  repository `UAlberta-CMPUT401/F26project-SAPAA` is private now. Until Frank agrees, leave the
  source code link empty. Do not make the repository public from the portal task.

## Project name

SAPAA Stewards

## Tagline

Site inspections, maps and volunteer records for the stewards of Alberta's protected areas.

## Summary

The Stewards of Alberta's Protected Areas Association (SAPAA) is a volunteer society. Its stewards
visit about 270 protected areas in Alberta and file a Site Inspection Report after each visit.
Before this project, SAPAA handled many of these reports by hand.

SAPAA Stewards puts the reports, the sites and the volunteer records in one web application.
Stewards find sites on a map, fill in inspection reports, add photos and GPX tracks, and see their
activity points. Admins approve accounts, manage people and memberships, edit sites and their
to-visit priority, change the inspection form, and export reports as PDF, CSV or ZIP files. A
read-only REST API gives people outside the team access to the data with a token from an admin. A proof of concept adds organizations,
site assets, site conditions, work orders, work parties and volunteer hours.

The web application uses Next.js, React and TypeScript, with Supabase (PostgreSQL and
authentication), AWS S3 for photos and files, and MapLibre for the maps. It runs on Vercel. GitHub
Actions runs the tests and the release pipeline. The repository also has StewardLog, an Expo mobile
app that keeps an offline copy of the site data.

## Tags

Next.js, React, TypeScript, Supabase, PostgreSQL, AWS S3, Vercel, GitHub Actions, MapLibre, GIS,
Expo, React Native, Volunteer management, Conservation, Non-profit

## Screenshot

Use `docs/images/user-guide/screen-reference/sites-map.jpg`. It shows the map of Alberta with the
site pins and the site list. It has site names and counties only. It has no user names and no email
addresses.

![The map with the site list on the left and the coloured site pins](images/user-guide/screen-reference/sites-map.jpg)

Before you upload it, look at the image again. If the portal needs a different size, take a new
screenshot of the Sites map on a test account. Do not show the **You** page, the People pages or a
report, because these show names and email addresses.

## Links

| Field | Value |
| --- | --- |
| Live application | [w26-project-sapaa-dev-team.vercel.app](https://w26-project-sapaa-dev-team.vercel.app) |
| Documentation | [ualberta-cmput401.github.io/F26project-SAPAA](https://ualberta-cmput401.github.io/F26project-SAPAA/). Check that it opens without a sign-in before you add it. |
| Source code | Empty until Frank approves a public repository |
