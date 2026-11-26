# User Guide

This guide shows how to use the SAPAA web app (SIR, the Site Inspection Report app). Each page has
numbered steps and screenshots of the current app.

Download the [SAPAA v2 User Manual (Sprint 4 PDF)](../assets/sapaa-v2-user-manual-sprint-4.pdf) for
illustrated procedures and troubleshooting for members, stewards and admins.

| Page | For | What it shows |
| --- | --- | --- |
| [Screen reference](screen-reference.md) | Everyone | An index of production and demo screenshots with a short description for each screen. |
| [Steward guide](steward.md) | Stewards | Sign up, sign in, find a site, inspect a site, upload a GPX track, see your reports, photos and profile. |
| [Admin guide](admin.md) | Admins | Approve accounts, manage stewards, manage sites, manage reports and photos, export data. |
| [Activity points and the gamification questions](activity-points.md) | Everyone | How the points work, when they reset, the admin views, and the download options. |
| [My details and the members roster](my-details-and-members.md) | Members | Your membership card and member number, the yearly terms, your own details, and the members roster. |
| [Proof of concept guide](proof-of-concept.md) | Organization admins and stewards | The Sprint 4 proof of concept: organization sites, boundaries, assets, site conditions and work orders. It is not in production. |

## Where to open the app

* Production (SAPAA Dev): see [SAPAA Dev production deployment](../sapaa-dev-production-deployment.md) for the URL and the release process.
* Local development: see [Contributing](../contributing.md) for `npm run dev` and the seed accounts.

The app works on a phone and on a computer. On a phone, the tabs are at the bottom of the screen.
On a computer, the tabs are in a bar at the bottom centre of the screen.

## Roles

| Role | Can do |
| --- | --- |
| Pending | Sign in and see the "Awaiting Admin Approval" screen. Nothing else. |
| Steward | See all active sites, inspect sites, edit their own reports, upload photos and GPX tracks, edit their own profile. |
| Admin | All steward actions, and manage accounts, sites, reports, photos, the inspection form and exports. |

The full permission rules are in the [User Model](../user-model.md).

## About the screenshots

The walkthroughs use local demo data. The [screen reference](screen-reference.md) identifies the source of
each image. Screens from the proof of concept come from the `sprint-4` branch.

The local copy has no Protomaps map key. For this reason, the map screenshots show the site boundaries,
the pins and the GPX tracks on a plain background. In production, the same maps show a basemap with roads,
water and place names below them.
