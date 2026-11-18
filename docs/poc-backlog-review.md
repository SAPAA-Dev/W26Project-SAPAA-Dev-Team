# v4.0 Proof of Concept: Backlog Review and Sprint Plan (draft)

**Source update, November 16, 2026:** this page preserves the earlier backlog review and proposed
assignments. The [source register](poc-source-register.md) now covers Frank's full folder and the
supplied transcript. The [requirements and app check](poc-client-requirements.md) records later
decisions, app gaps, and conflicts. The current field test is **Sunday, November 29**, at Riverlot
56, with the time to be confirmed. The older November 28 plan below is historical. Current sprint
status is in [Project Management](project-management.md#sprint-status-update-november-16-2026).

**Planning decision, November 16:** the user deferred all ten recorded app-gap items to **Sprint 5**.
See the [gap table](poc-client-requirements.md#what-does-not-match-the-app) and
[Sprint 5 tasks](project-management.md#sprint-5). Related decisions remain open; the earlier draft
priorities below do not override this deferral.

This review checks [poc-backlog-polished.md](poc-backlog-polished.md) against two sources:

* The client's document, [SIR-SAPAA V4 PoC.pdf](assets/SIR-SAPAA%20V4%20PoC.pdf) (Frank Potter, November 1, 2026).
* The week 9 meeting with Frank on October 30, 2026 ([transcript](meetings/week9/transcript.txt)).

Line numbers such as W9 562 point to the week 9 transcript, and W8 to week 8. Page numbers point to the PDF.

## What the PoC is for

The PDF describes a model for **organizational stewards**. An organizational steward is a nonprofit
with a lease, an easement or ownership that lets it change a site, for example Riverlot 56 or the
Edmonton Area Land Trust. The v3 app serves individual stewards, and the PoC targets this second
market, which the PDF puts at 25 to 70 organizations (p.3 to p.5).

The PoC has to give the 7 panel organizations a moment of "aha". Frank described this path (W9 560-566):

1. A tree comes down at Riverlot 56, and a volunteer reports it.
2. An admin turns the report into a work order.
3. A work party with certified people is scheduled.
4. Volunteers log their hours, clear the trail and close the order.

Frank called this "really the core business process" (W9 757). The field test walks the same path:

* **Earlier date and place:** Saturday, November 28, 2026, 10:00 to 14:00, at Riverlot 56 (W9 968, 975).
  S03 and the later supplied transcript move the test to Sunday, November 29; the final time is open.
* **Walkthrough:** the gate has 2 of its 3 signs. A volunteer reports this, then the team runs a work
  party with a "cardboard chainsaw" and takes photos (W9 761-773).

Frank also set these terms:

* **Open requirements:** the requirements are not fixed. The PoC is how the panel finds them (W9 372-373).
* **Fail fast:** a fast failure counts as success when the cause is technical or a misunderstanding of
  the business, not laziness (W9 411-417, p.17).
* **Scope timeline:** scope grows until about November 20 and then shrinks. It is locked at the field
  test (W9 815-816).
* **Feedback:** Frank wants a version in the middle of each week (W9 873-878).

## Stories that are not needed

The draft has **49 stories and 175 points**. Four stories are cut and two are merged, which removes 25 points.

| Story | Points | Decision | Reason |
| --- | --- | --- | --- |
| 8.0.4 KML boundary | 5 | Cut, folded into 8.0.3 | Frank only said "upload that polygon" (W9 438). v3 already parses KML in `lib/map/kmlImport.ts`, so 8.0.3 accepts GeoJSON and KML. |
| 8.0.5 Shapefile boundary | 8 | Cut | Not in the PDF or the transcripts. It is the most expensive format. |
| 9.0.5 Certificate template | 3 | Cut | Frank said there is no template and the team can make its own list (W9 737-750). |
| 10.0.7 Combine work orders | 5 | Cut | Not in the PDF. 10.0.5 already covers "send out one crew" (W9 651-655). |
| 11.0.8 Receipts and cost export | 3 | Merged into 11.0.7 (now 5) | The PDF names one process: purchases matched to a project and sent to accounting (Proc 7). |
| 12.0.5 Restriction areas | 5 | Merged into 12.0.4 (now 5) | The PDF names one input: allowed activities "in certain areas" (Input 10). |

## Changes to keep stories in line with the PDF

| Story | Change | Source |
| --- | --- | --- |
| Header | "Demo data only" conflicts with Frank's request to copy production and turn the security rules off (W9 613-616). The PDF calls information security "paramount" (p.6). **Ask Frank.** Our proposal: a separate Supabase project that holds a copy of the sites and boundaries plus demo people, and no real steward data. | W9 613-620, p.6 |
| 8.0.2 | Raised to Must Have. Frank named adding a site that is not in the provincial data as the one thing he must demonstrate. | W9 437-438 |
| 8.0.3 | Accepts GeoJSON or KML. Raised to Must Have. | W9 438 |
| 8.0.6, 8.0.7 | Ownership values are "owned", "on loan" and "on site but not owned". "Rented" is not in the PDF. | Input 7 |
| 9.0.1 | Fields from the profile mock-up: address, primary and other phone, emergency contact name, phone and relationship. Raised to Must Have. | p.20 |
| 9.0.2 | Age range, gender and "self-identify as an Indigenous person" are in the PDF, so the open question is answered. Raised to Could Have. Ask Frank: Output 3 wants a mean and median age, which an age range cannot give. | p.20, Output 3 |
| 9.0.4 | Columns from the mock-up: Required (Yes, No or Dependent), Equivalent Accepted, Issuer, Comments. Levels: L1 Chainsaw Safety Awareness, L2 Basic Chainsaw Operator, L3 Tree Felling, L4 Advanced Faller. | p.21 |
| 10.0.2 | Fields from the site condition mock-up: what (a category such as flooding or fallen tree), reporter, date and time, status **Reported**. Severity is optional. "Suspicious activity" is one category (Proc 4). | p.20 |
| 10.0.3 | Statuses: Reported, Reviewed, In work order, Resolved. A condition does not create a work order on its own; an admin creates it after review. This answers a question for Frank. | Proc 1 |
| 10.0.4 | Raised to Must Have. It is the core definition of a work order. | Proc 2 |
| 11.0.1 | Roles from the mock-up: Supervisor, First Aider, Tree Faller, Brush Cutter, SxS OHV, Helper. Each work party needs at least one First Aider (OHS). | p.21 |
| 11.0.2 | Tree Faller needs L3 Tree Felling. Chainsaw work needs L2. Frank's mock-up shows people assigned by the organizer (W9 730), so an admin can also assign a certified volunteer. | p.21, W9 730 |
| 13.0.3 | Average volunteer effort **per work order**, not per task. This removes the even-split question. | Output 1 |
| 13.0.5 | Count the **days** a trail was open, not percent uptime over hours. | Output 2 |

PDF requirements that have no story yet. These are not planned for the PoC; add them if the panel asks:

* Wildlife monitoring over time, for example nest boxes (Proc 3, 5 points).
* A skills deficiency view that compares required and held certificates (Input 4, 3 points).
* A demographic report (Output 3, 3 points).
* Work party notes and post-event feedback (Outcome 2, 3 points).
* Export of site GIS layers (Proc 10, 5 points).
* Canadian-hosted data (Gov 2). This is a setup constraint for the PoC environment, not a story.

## Priority after the review

| Priority | Stories | Points |
| --- | --- | --- |
| Must Have | 8.0.2, 8.0.3, 8.0.6, 9.0.1, 9.0.4, 9.0.6, 9.0.7, 10.0.1, 10.0.2, 10.0.3, 10.0.4, 10.0.5, 11.0.1, 11.0.2, 11.0.3, 11.0.4, 13.0.1 | 64 |
| Should Have | 8.0.7, 9.0.3, 9.0.9, 9.0.10, 11.0.5, 12.0.1, 12.0.4, 13.0.2, 13.0.4 | 26 |
| Could Have | 8.0.1, 8.0.8, 8.0.9, 8.0.10, 8.0.11, 9.0.2, 9.0.8, 10.0.6, 11.0.6, 11.0.7, 12.0.2, 12.0.3, 12.0.6, 12.0.7, 13.0.3, 13.0.5 | 52 |
| Won't Have | 11.0.9 (offline clock; not raised for the PoC) | 8 |

The Must Have stories are the field test path from the report to the closed work order.

## Sprint plan

* **Sprint 4 (to the November 15 code freeze):** all Must Have stories, 64 points. This is about
  9 points a person, which is in line with the team's re-estimate of 57 points a sprint.
* **Sprint 5 (earlier plan, to the November 28 field test):** Should Have, then Could Have stories as the panel
  asks for them. Scope stops growing on November 20.

### Teams (rough draft)

Each team owns one part of the field test path, so that no team waits on another for its first
commit. The schema contract (organizations, conditions, work orders) goes in first, so that every
team builds on the same tables.

| Team | Members | Area | Points |
| --- | --- | --- | --- |
| A | Saumya, Zanab | Sites, assets, site conditions and work orders | 21 |
| B | Chris, Alissa | Volunteers, certificates, and the PoC environment | 17 |
| C | Jayden, Abhinav, Aaron | Work parties, time and the hours report | 26 |

| Member | Stories | Points |
| --- | --- | --- |
| Saumya | 8.0.2 Add a site, 8.0.3 Upload a boundary, 10.0.2 Report a condition with a pin and photo, and the PoC schema contract (setup) | 12 |
| Zanab | 8.0.6 Fixed site assets, 10.0.3 Review conditions, 10.0.4 Create a work order | 9 |
| Chris | 9.0.4 Certification types, 11.0.2 Sign up only if certified, and the PoC environment, demo data and reset (setup) | 8 |
| Alissa | 9.0.1 Contact and emergency details, 9.0.6 Upload my certificate, 9.0.7 Approve a certificate | 9 |
| Jayden | 11.0.1 Schedule a work party, 11.0.4 Close a work order with an after photo | 10 |
| Abhinav | 10.0.1 Standing work order, 11.0.3 Clock in and out | 8 |
| Aaron | 10.0.5 Combine conditions into one work order, 13.0.1 Volunteer hours report | 8 |

### Assignment after November 2 (rough draft)

Team A finished seven Sprint 4 stories on November 2, on the branch `feat/poc-sites-and-conditions`.
These are its six stories and US 10.0.5. US 10.0.5 moved from Aaron to Saumya because it extends the
work order API of US 10.0.4. Aaron takes US 12.0.4 from Saumya's Sprint 5 instead.

The branch adds the shared schema: organizations, site assets, site conditions and work orders. Teams B
and C build on these tables, so they do not wait on Team A. Team C now has 21 Sprint 4 points for three
people. Each Sprint 5 story goes to the team whose Sprint 4 work it extends.

| Member | Sprint 4 (Must Have) | Sprint 5 (Should and Could Have) | Total |
| --- | --- | --- | --- |
| Saumya | 8.0.2, 8.0.3, 10.0.2, 10.0.5: done (17) | Field test run and the PoC release | 17 |
| Zanab | 8.0.6, 10.0.3, 10.0.4: done (9) | 8.0.7 Record equipment (3), 12.0.1 External contacts (3) | 15 |
| Chris | 9.0.4, 11.0.2, PoC environment (8) | 9.0.9 Choose profile fields (3), 13.0.4 Certified volunteers report (2) | 13 |
| Alissa | 9.0.1, 9.0.6, 9.0.7 (9) | 9.0.3 Privacy statement (2), 9.0.10 Skills and availability (2) | 13 |
| Jayden | 11.0.1, 11.0.4 (10) | 11.0.6 Correct a volunteer's hours (3) | 13 |
| Abhinav | 10.0.1, 11.0.3 (8) | 11.0.5 Enter hours by hand (3) | 11 |
| Aaron | 13.0.1 (3) | 12.0.4 Allowed activities and restriction areas on the map (5), 13.0.2 Work orders opened and closed (3) | 11 |

Sprint 5 has 29 points of stories. The other 28 points of its capacity are for the PoC deployment,
the field test run and the fixes after it, as [project-management.md](project-management.md) plans.

What Team A's branch leaves for the other teams:
* **US 10.0.1:** `site_conditions.inspection_order_id` is already checked against a standing order of
  the same site, so 10.0.1 only has to create standing orders.
* **US 11.0.4:** when an order closes, its conditions should move to `resolved`. Use the status rule
  in `lib/poc/conditionStatus.ts`.
* **The PoC environment:** a person must run
  `webapp/supabase/migrations/20261102000000_create_poc_sites_assets_conditions.sql` in the PoC Supabase
  project. It must not run in production.

## Questions for Frank (after the review)

These are the earlier questions. The transcript now answers the volunteer-signup direction and
chooses nearest leap year for approximate age. It does not settle all sensitive demographic
fields, accepted certificate equivalents, or data-environment policy. Use the
[current open decisions](poc-client-requirements.md#source-conflicts-and-open-decisions) when planning follow-up work.

* May the PoC hold a copy of production data, or only sites and demo people? (See the header row.)
* Do you want a mean and median age (exact birth year) or an age range?
* Which boundary file formats do the panel organizations have? We support GeoJSON and KML.
* Must an organizer be able to assign a volunteer to a role, or do volunteers only sign up?
