# Frank's PoC requirements and app check

**Recorded on November 16, 2026.** This page records Frank's `0531 - SIR-SAPAA V4 PoC` folder and the supplied meeting transcript. The code check uses `sprint-4` at `b2e20984`. It is a source and code check. It does not confirm a production deployment, a database migration, a browser test, or client acceptance.

**November 17 follow-up.** The party sign-up row includes the code and isolated test results at
`9da2055`. The remaining source notes keep their November 16 scope.

The [source register](poc-source-register.md) covers all 21 files, the transcript, older versions, workbook sheets, and images. Source IDs such as **S01** refer to that register. Source headings and worksheet cells let a reader find the original material. **T** means the supplied transcript; its date and full attendance are not recorded.

## Purpose and scope

S01, **Purpose**, **How Can Technology Help?**, and **What Leaseholders Are Not Included**, describe the following purpose:

* The existing app helps an individual record one visit to one site. The v4 proposal helps an organization manage a site over time.
* The target users are nonprofit organizations that manage land for conservation or education. Commercial grazing, resource extraction, lodges, established campgrounds, and guiding businesses are outside this target group.
* Help organizations recruit, retain, and support volunteers. Reduce the work needed to volunteer. Keep private information secure while making access simple.
* Keep records for members, associates, visitors, volunteers, donors, staff, contractors, and other contacts. Support site information and biodiversity records over time.
* An organization that shares SAPAA's principles can use the proposed service free of charge. Volunteers, grants, cash, and in-kind support cover costs. This proposal does not request a payment system.
* A PoC tests whether v4 is useful and practical. A result that says not to build v4 is a valid result. A successful demonstration alone does not make the app ready for production support.

The folder contains candidate requirements for v4 as well as requests for the current PoC. Inclusion in this page does not add a story to a sprint. The [backlog review](poc-backlog-review.md), [current story record](user-stories.md#sprint-4-story-record-november-16-2026), and [test matrix](traceability-matrix.md) retain their separate roles.

## Organizational steward model

S01, **Organizational Steward Framework** and its methodology annex, and S02, `Framework!A1:D6`, use five dimensions. Each dimension has a whole-number value from 0 to 2.

| Dimension | 0 | 1 | 2 |
| --- | --- | --- | --- |
| Ownership | No ownership or special tenure | Temporary tenure | Owned |
| Location | Remote | Rural | Urban |
| Development | None beyond boundary signs | Rustic | Developed |
| Volunteer involvement | Nominal | Work is outsourced | Volunteers run operations |
| Public access | Restricted | Permission or periodic closure | Public |

The total is 0 to 10. Use the category that describes most of the organization. A complex organization can be considered as smaller units. The model favours a useful fit over exact classification. This score describes the organization; it is separate from a site's naturalness score, visit priority, and a person's activity points.

The source marks temporary tenure or ownership, an urban location, developed infrastructure, and
volunteer operations as strong candidates for v4. All three access categories can fit. Its example
chart totals are AWA-Beehive 2, Beaverhill 7, BLESS 7, EALT-Bunchberry 9, Riverlot 56 8, Wagner 8,
and Waskahegan 4. These are source assessments, not a ranking of app users or site condition.

S01 describes seven panel organizations. These examples show the range of needs; they are not seven implemented app organizations:

| Panel organization | Example needs in S01 |
| --- | --- |
| Alberta Wilderness Association, Beehive | Remote observation and reports; little installed infrastructure or active site work. |
| Beaverhill Bird Observatory | Bird research, education, volunteer training, gates, fences, and signs. Funding is a concern. |
| Big Lake Environmental Support Society | Environmental education, monitoring, and work with park officials. Volunteer capacity is limited. |
| Edmonton Area Land Trust, Bunchberry Meadows | Land ownership, developed access, volunteer stewardship, complex data, and offline field records. |
| Riverlot 56 | A lease and management plan, several partner organizations, trail work, and an aging volunteer group. |
| Wagner Natural Area Society | Lease and water-licence obligations, biodiversity records, weeds, restoration, education, and limited capacity. |
| Waskahegan Trail Association | A trail across several owners' land, landowner relations, varied infrastructure, and a recreation lease. Some survey answers are blank. |

The survey asks about contact details, organizational and technical capacity, successes, challenges, current activities, activities wanted in the next one to two years, missing business processes, and possible future success or failure. These survey questions are discovery work, not mandatory app fields. See S01, **Annex - PoC Survey**. The source register records differences in the market counts and rating scales.

## Business processes and their story links

S01 groups the work as **Inputs, Processes, Outputs, Outcomes, and Governance (IPOOG)**. S04 and S13 repeat the ten Inputs. Their status report says only the first two were ready for panel review at that time. That statement is a historical report, not acceptance of all ten processes.

The tables below preserve the full process list. A story link records where work belongs. It does not claim that the story is complete.

### Inputs

| ID | Source requirement | Story or documentation |
| --- | --- | --- |
| I01 | Keep key resource and contact records: volunteers, staff, preferred contractors, officials, nearby residents, and experts. | US 1.0.7 [Person Management](person-management.md); proposed US 12.0.1 external contacts. A person record alone is not a complete organization contact system. |
| I02 | Keep secondary details where needed, such as emergency contacts and shirt size. | US 9.0.1; [My details](user-guide/my-details-and-members.md). Demographic choices remain subject to the decisions below. |
| I03 | Plan volunteer hours and the activities that need those hours. | US 10.0.4, 11.0.3, 13.0.1. Planned hours and recorded hours are different values. |
| I04 | Compare needed skills with declared skills and certificates; identify shortages. | US 9.0.4, 9.0.6, 9.0.7, 11.0.2. A group-wide skills-shortage report has no agreed story in this set. |
| I05 | Define a work party and its scope; let people sign up, give arrival details, comment, and give feedback. | US 11.0.1 and 11.0.2. Arrival details and feedback need further scope. |
| I06 | Record equipment, required operator certificates, and storage locations. | Proposed US 8.0.7 and 8.0.8. |
| I07 | Record site assets that are owned, on loan, or on site but owned by someone else. Support later insurance, operating, and regulatory reports. | US 8.0.6. Full insurance and regulatory outputs are broader than the asset list. |
| I08 | Record utilities: gas, water and power meters, solar panels, and septic systems, with text, maps, photos, and document links. | Proposed US 8.0.9. |
| I09 | List obligations in a management plan. | Proposed US 12.0.3; [Riverlot draft example](poc-source-register.md#riverlot-56-draft-management-plan). |
| I10 | Record allowed and prohibited activities from leases or covenants, including rules for parts of a site. Show text, documents, maps, and images. | US 12.0.4 in the reviewed plan; [source limits](#source-conflicts-and-open-decisions) apply to the Riverlot example. |

### Processes

| ID | Source requirement | Story or documentation |
| --- | --- | --- |
| P01 | Record a site condition or a condition in part of a site. A condition does not automatically create an order. | US 10.0.2 and 10.0.3; [condition guide](user-guide/proof-of-concept.md#report-a-site-condition-steward). |
| P02 | Create an order for an action, asset, location, desired date, estimated effort, and needed skills. Examples include trail work, tree removal, weed control, and gate, sign, or fence repair. | US 10.0.4 and 10.0.5. |
| P03 | Monitor wildlife over time, including nest boxes and observations. | No separate committed PoC story in the reviewed plan. |
| P04 | Record security concerns, such as suspicious activity. | A condition category can hold a report; a separate security process is not defined. |
| P05 | Keep standing orders without a final completion time, such as weekly trail checks or a summer education program. | US 10.0.1; education orders also appear in proposed US 10.0.6. |
| P06 | Authorize a resource for an activity using certification. | US 9.0.4, 9.0.6, 9.0.7, and 11.0.2. |
| P07 | Assign cash costs and purchases to a project; send them to the organization's accounting system. | Proposed US 11.0.7, including 11.0.8 in the reviewed plan. No accounting integration is confirmed. |
| P08 | Link orders and certifications to management-plan obligations for reporting. | Proposed US 12.0.3. |
| P09 | Record planned and unplanned contact with visitors and nearby residents. | Proposed US 12.0.2. |
| P10 | Create and export GIS layers. | No separate committed PoC story. Importing a boundary does not cover this export request. |

An order can support education or other non-maintenance work. The source does not restrict every order to repairs. See S01, **Processes**.

### Outputs and outcomes

| ID | Source requirement | Story or documentation |
| --- | --- | --- |
| O01 | Operating reports: volunteer hours, certified volunteers, opened and closed orders, and average effort per order. | US 13.0.1; proposed US 13.0.2, 13.0.3, and 13.0.4. The original draft title says “per task”; the review changes it to “per work order”. |
| O02 | Asset performance: days a trail was open and hours of equipment use. | Proposed US 8.0.10, 8.0.11, and 13.0.5. |
| O03 | Management reports: demographic summaries and volunteer effort by demographic group. | No committed demographic report. The later nearest-leap-year decision affects how age can be estimated. |
| R01 | Supply evidence for lease or easement renewal. | Intended outcome of obligation and work records; no renewal transaction is implemented by this requirement. |
| R02 | Improve volunteer experience and recruit people with technical skills. | Intended outcome of profile, party, and certification work; event feedback still needs scope. |
| R03 | Support fundraising with evidence and records of donated or in-kind assets; report back to donors. | Intended outcome. No donation or payment module is committed. |
| R04 | Promote responsible site use. | Intended outcome of condition reports, site rules, and education. |

### Governance

| ID | Source requirement | App check or remaining evidence |
| --- | --- | --- |
| G01 | Manage identity and access. | Sign-in, approval, Person, and organization-admin checks exist. Consolidating the admin screens remains open. |
| G02 | Host data in Canada. | Stated in S01. Hosting region, backups, file storage, and external processors were not verified in this check. |
| G03 | Protect private information and meet applicable requirements. | Existing server checks are not a complete privacy or compliance assessment. Sensitive field collection and publication need explicit decisions. |
| G04 | Keep sign-in effort low and permit mixed access, including some public access. | The current app requires sign-in and approval. The source does not identify which future organization data would be public. |
| G05 | Define system, organization, and individual ownership of processes and information. | Existing organization checks cover some features. A full multi-organization ownership model is not confirmed. |
| G06 | Keep organizations' information separate unless sharing is explicitly allowed. | Do not infer complete isolation from one organization-scoped API. The later transcript leaves the wider model for a future team. |
| G07 | Give each organization an admin; provide central administration and backups. | Organization memberships exist for certification and scheduling. Backup and restore operation was not tested. |
| G08 | Support risk controls, including safety and insurance inventories. | Hazard briefings and certificate requirements cover part of the request. The mock-up's safety statements are examples, not verified legal rules. |

## Transcript decisions

The transcript is one unlabelled text block. The short phrases below are search terms for the original. They are evidence locators, not a claim of exact speaker attribution for every sentence.

| ID and search phrase | Recorded direction | Current result or open work |
| --- | --- | --- |
| T01 — “I want one form” | Put user approval and People management in one place. Finding a person and approving a new applicant are the main admin tasks. | **Implemented in PR #520; not deployed or browser-checked:** People lists **Logins waiting for approval** with **Approve**. Manage links to **Accounts** for roles, passwords and rejection. Membership approval and login approval stay different actions. |
| T02 — “click on those tiles” | A tile that appears clickable must filter or open the records it counts. | **Present in code:** `DashboardStrip` applies People filters. Tiles without a supported filter are plain elements. This check did not run the screen. |
| T03 — “January the 1st” / “20 bucks” / “10 hours” | Introduce the new membership model on January 1. Paid membership is $20 per year; ten volunteer hours over the next year can supply an in-kind membership. | **Partial:** editable levels and expiry exist. The transcript does not specify automatic conversion of time to membership. The year and full level list need confirmation. |
| T04 — “nearest leap year” | Use an approximate age indicator instead of collecting a date of birth. Address was called optional during this walk-through. Biography and emergency contact were accepted. | **Partial/conflict:** nearest leap year exists. The current completeness check still asks for street and city under the earlier Annex. |
| T05 — “there's no physical acceptance” | The member clicks to accept the terms each year. | **Partial:** the member's Accept action exists. Admins also have individual and bulk Record terms actions. Whether those actions should remain needs an answer. |
| T06 — “legacy reports” / “same email address” | Create a Person for someone who will never sign in; credit older reports by the email typed in Q11. Show the match count and confirm before assignment. Keep a way to undo it. | **Present in code:** new Person, count, assignment confirmation, credits without a login, and History undo exist. No new login is needed. |
| T07 — “by type name” / “Never mind” | Keep typed-name assignment for legacy clean-up. Keep permanent member numbers and multiple logins for one Person. The suggestion to remove everyone and import them again was withdrawn. | **Present in code:** typed email and typed name actions both remain. Do not use the withdrawn proposal as a data-cleanup plan. |
| T08 — “custom fields” / “export” | Let admins maintain choices, including skills and certificates. Export the roster to help prepare an import file. Keep history, notes, search, and bulk actions. | **Present/partial:** these controls exist. A self-declared Certificates choice is separate from a reviewed certificate document and a role requirement. |
| T09 — “work order sign-up page” / “multiple roles” | Let volunteers sign up before the event. Keep roles, vacancies, required certificates, arrival notes, and more than one role for a person. A First Aider is shown separately from helpers. | **Gap:** schedule and role display exist, but there is no role sign-up action in `WorkPartyDetails`. Order pickup is not party-role signup. |
| T10 — “Tony” / “Patsy” / “disclaimer” | Let an individual visitor choose whether to see optional organization work. The choice can change later. Give the Super-User a way to show or withdraw PoC features. Keep Person management as core work. | **Gap:** this preference and Super-User feature controls were not found. The later organization data model is deferred, not approved by this transcript. |
| T11 — “person management” / “next week” | First make the tested Person-management package available for panel feedback; continue PoC work-order refinement afterward. Do not spend extra effort splitting an already combined package solely for this demo. | **Release check needed:** source discussion permits a release; it does not prove one occurred. App deployment and migration state were not changed in this task. |
| T12 — “November 29th” | Riverlot 56 field test is November 29. November 28 is Frank's AGM. A change from noon–14:00 to about 10:30–13:30, with lunch, is discussed. | **Docs corrected:** use Sunday, November 29, 2026. The final time and team attendance remain unconfirmed. |

The transcript also asks to remove test records before handover. A record that looks like test data is not proof that it can be deleted. Identify the records, agree the cleanup list with the data owner, and record the result. No records were changed in this documentation task.

Google, Microsoft, and email are the sign-in methods discussed. A suggestion to make the app a commercial subscription service was not accepted. Do not add billing, a login requirement for legacy credit, or a database redesign from that discussion.

## What does not match the app

These findings come from reading the code at the revision above. They are not results from a live app or an end-to-end test.

**Planning decision, November 16, 2026:** the user deferred all ten gap items below to **Sprint 5**. The table records implementation progress and the remaining client decisions.

| Gap | Status | Evidence in the current code | Work still needed |
| --- | --- | --- | --- |
| Separate People and approval pages | Implemented in PR #520; not deployed or browser-checked | People lists **Logins waiting for approval** with **Approve** and **Open person** (`webapp/app/v2/_components/admin/people/PendingLogins.tsx`). It uses the Accounts server actions `getAllUsers` and `decideAccessRequest`, which check for an approved admin. The Manage pending count now leads to People. Accounts stays for roles, passwords and rejection. Membership approval stays in the person sheet. | Confirm with Frank that rejection can stay on Accounts. Run the browser path on a safe deployment. |
| Party role sign-up and arrival details | Core sign-up merged. Acceptance and arrival details remain open. | [PR #511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511) adds **Sign up as** for roles with open spots and displays counts and refusals. PostgreSQL tests cover certificate eligibility, capacity and holding two roles. | Run the browser path on the approved PoC deployment, confirm certificate validity on the party date, and agree the scope for individual arrival notes and feedback. |
| Fixed order kinds | Deferred to Sprint 5 | `webapp/app/v2/org/work-orders/page.tsx` offers `repair` and `standing`. | The transcript asks for an extendable control list. Agree how education and other activities fit before changing this data contract. |
| No PoC preference or feature controls | Deferred to Sprint 5 | Personal Settings has account and help controls. `webapp/lib/membershipFeatures.ts` only hides groups for 2026. | Implement the agreed optional-feature choice and Super-User controls after their exact scope is confirmed. A UI switch alone does not define data isolation. |
| Certificate model is smaller than the mock-up | Deferred to Sprint 5 | `webapp/lib/api/v1/server/certificationTypes.ts` stores name, description, issuer, and expiry requirement. `webapp/lib/poc/workPartyCertification.ts` requires the exact certificate type ID. | The mock-up's Required/Dependent and Equivalent Accepted controls are not implemented. No retirement action is shown for certification types. Agree equivalence and retention rules. Custom profile choices do not supply this feature. |
| Address and terms conflicts | Deferred to Sprint 5 | `webapp/lib/personRequired.ts` includes street and city. `people/PersonSheet.tsx` and `people/BulkBar.tsx` allow an admin to record terms. | Resolve T04 and T05 with Frank; then update code, tests, and the member guide together. |
| Photo audit and printable card claims exceed the shown UI | Deferred to Sprint 5 | `webapp/app/v2/me/page.tsx` shows the card and activity summary. `webapp/lib/activityPoints.ts` limits recent activity to five items. | S13 calls for a list of all uploaded photos and a printable card. A recent-points list is not a full photo audit. No dedicated card print control was found. Confirm the required history and print output. |
| Roster export is not a full import template | Deferred to Sprint 5 | `webapp/utils/membership-actions.ts` exports fields such as member number, other names, nickname, waiver, terms state, groups, and login count. `webapp/lib/membershipCsv.ts` has a smaller set of import targets. | T08 accepts export as a template aid. Keep supported column mapping, but do not promise that every export field can be restored. Confirm whether a full round-trip template is required. |
| Inventory and reporting are incomplete | Deferred to Sprint 5 | Existing asset and work-order pages cover part of I03 and I07; the volunteer-hours report covers US 13.0.1. | Equipment storage/service/use, utilities with documents, obligation links, external-contact history, wildlife time series, GIS export, and the remaining output reports need separate scoped work. |
| Organization isolation and hosting are unverified | Checked November 20, 2026. Not met. | [Deployment guide, section 11](sapaa-dev-production-deployment.md#11-data-location-organization-isolation-and-backups-g02-g05g07): Supabase and the S3 bucket are in `ca-central-1`, but Vercel functions run in `iad1` (USA). Only certification types, work parties and certificate reviews check the organization. Sites, assets, conditions, work orders and hours use the app-admin check. No backups are listed and PITR is off. | Client decides the function region, organization data ownership and a paid backup plan. Add organization checks with refusal tests. Run one restore drill. |

Short component paths beginning with `people/` in this table are relative to
`webapp/app/v2/_components/admin/`.

The following source requests do have code: People search, dashboard filters, membership level controls, custom fields, duplicate and merge tools, private notes, roster CSV, legacy credit without login, annual member acceptance, site creation, boundary upload, fixed assets, pinned conditions, orders, time entries, hours reporting, and party scheduling. Their presence is not a substitute for the [recorded AT evidence](traceability-matrix.md) or a client check.

## Source conflicts and open decisions

| Item | Difference | Required answer or treatment |
| --- | --- | --- |
| Field-test date | Older meeting minutes and draft backlog say November 28. S03 slide 11 and T12 say November 29. S05's earlier invitation says a December field test. | The current plan uses November 29. Preserve the old minutes as history and confirm the final time. |
| Status-report date | S04 and S13 filenames say November 15; their heading and availability statement say November 14. | Cite it as the November 14 report in files named November 15. Confirm the intended issue date. |
| Membership levels | T03 mentions four member types. The same review and S16 show five levels: Paid annual, In-kind annual, Lifetime, Invited guest, and GoA staff. Earlier answers group GoA and Guest together. | Confirm whether these are four policy groups with five stored levels. Do not delete or combine a level on this evidence alone. |
| Membership timing and in-kind rule | January 1 is stated without a year. The ten hours can be given over the next year; the treatment of future hours, approval, and renewals is not specified. | Confirm the launch year and who approves the in-kind pledge or completed hours. No automatic hours-to-membership rule is assumed. |
| Address | The earlier F016 Annex requires street and city for a complete profile. T04 accepts an optional address. | Confirm whether the reminder and the rule against clearing a saved address should change. |
| Annual terms | T05 requires member acceptance; the current app also records acceptance through admins. | Confirm whether admin recording remains, and what evidence it needs. A private note alone is not a member click. |
| Demographics | S11 uses age range and Indigenous self-identification; the transcript explains nearest leap year to avoid birth-date collection. S01 wants age and demographic reports. | Retain the approximate-age decision. Confirm which other fields, privacy text, access rules, and reports are actually required. An exact mean age is not available from this approximation. |
| Certificate equivalence | S11 permits equivalence for some types; the current schema and eligibility helper require an exact type. | Frank must define the accepted equivalents and whether any level can substitute for another. |
| Test environment and release | The old backlog says demo-only and no production connection. Earlier meeting discussion suggested copying production and relaxed rules; T11 permits a package release with reversible PoC features. | Record release permission separately from data and security approval. Confirm the environment, data set, migration state, and feature controls. Do not infer permission to remove security checks. |
| Riverlot rules and location | S01's example says tree planting is disallowed in some areas. S07 is a draft which requires prior written approval and consideration of the burial survey. Its displayed map is labelled NAD83 / 10TM AEP, while the app boundary upload expects WGS84. | Keep the draft, its approval condition, and its coordinate reference. Do not load it as a final policy, treat a picture as boundary data, or infer precise sensitive-area coordinates. |
| Counts, charts, and workbook values | Narrative market and activity counts differ from the workbook; some tenure ranges are date-formatted cells. | Preserve the source values and flag them. See the [source-quality checks](poc-source-register.md#source-quality-checks). |

## Work to finish

The recorded app gaps are **deferred to Sprint 5**, as directed by the user on November 16, 2026. This list records their follow-up work. Owners and estimates are not yet assigned. Broader v4 items need scope review in Sprint 5 before implementation. Existing AT results and release checks retain their recorded status.

1. **Client decisions:** resolve the open rows above, especially membership, address, terms, certificate equivalence, optional features, and the field-test time.
2. **People follow-up:** combine the approval entry point, check pending/rejected status text in the Person sheet, and confirm the full photo-history and card-print requirements. Do not repeat work that is already present in the dashboard or legacy-credit tools.
3. **Field-test path:** verify certificate upload, review and merged role sign-up against their open story checks. Check the path from a condition through order creation, party sign-up, hours and completion. Confirm the arrival notes and feedback scope with the client.
4. **Broader v4 work:** scope the missing inventories, obligations, external contacts, wildlife records, GIS export, and reports with the panel. Keep them as candidate work until approved.
5. **Test evidence:** give each new or changed AT a named success and failure test, update the matrix, and complete the outstanding browser and client checks. This source audit did not run Jest, Cypress, database tests, or a live release check.
6. **Release and handover:** confirm hosting, organization access boundaries, backup/restore, migration application, and the reversible-feature plan. Agree any test-data cleanup with the data owner. Record the tested version and deployment result.

## Documentation update record

The source register, these requirements, the PoC guide, the Person-management notes, the backlog context, the project plan, the field-test plan, and the meeting decision addendum were updated together. Historical meeting decisions and story ATs were retained. New source requests are recorded as gaps or open decisions rather than marked as completed stories.
