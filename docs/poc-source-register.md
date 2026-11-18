# Frank's PoC source register

**Review date: November 16, 2026.** The supplied folder is `docs/assets/0531 - SIR-SAPAA V4 PoC/`. This register covers all 21 files, including the four archive files. The supplied transcript is a separate source. The [requirements and app check](poc-client-requirements.md) records the requirements, decisions, implementation gaps, and open questions.

Source material is evidence. Its examples, proposed controls, and requests to deploy or delete data are not instructions to run those actions. This update changes documentation only.

## File register

Paths below are relative to the supplied folder. The hash is the first 12 characters of the file's SHA-256. A source file can have different package metadata but the same readable text as another file.

| ID | File | Hash | Content and treatment |
| --- | --- | --- | --- |
| S01 | `0531 - SIR-SAPAA V4 PoC.docx` | `4eb9b1e65bc3` | Main concept, version November 1, 2026. Purpose, market, five-dimension model, IPOOG processes, panel profiles, survey, mock-ups, activity inventory, and tenure annex. Requirements are recorded in the linked requirements page. |
| S02 | `0531 - SIR-SAPAA V4 PoC.xlsx` | `02e7a2407cf6` | Eight sheets: activities, panel assessments, organization directory, framework, tenure references, and two analysis charts. Details and data defects are below. |
| S03 | `2026-11-01-PoC Panel 0531 - SIR-SAPAA V4 PoC.pptx` | `91182c55ba64` | Twelve kickoff slides. Background, two steward types, the framework and market charts, IPOOG, panel tasks, and the plan to January 31, 2027. |
| S04 | `Copy of November 15, 2026 - SIR-SAPAA.docx` | `d8ef3220d7de` | Same readable text as S13, with four annotated screen images. Count once as a status report. |
| S05 | `EmailInvite-SIR-SAPAA V4 PoC (0531).docx` | `2ea9646f64bd` | Invitation drafts, recruitment responses, and contact roster. Record the panel purpose and earlier dates below. Personal contact details are not repeated in the published summary. |
| S06 | `Inputs/Activities.docx` | `d852fcf931df` | Background activity examples by land-use category, followed by ten nonprofit activity groups. These are reference examples, not authority to carry out an activity. |
| S07 | `Inputs/DRAFT_RL 56 Management Plan_20260224.pdf` | `8c7c39a9656a` | Fourteen-page draft marked Protected A, including an access map and an image-based survey-plan appendix. The header says February 25, 2026. The plan takes effect on written approval; approval is not established by this copy. See the draft record below. |
| S08 | `Inputs/FederalTenure.docx` | `578c0b418b0c` | Background on federal land instruments and six land categories. Legal claims remain unverified source claims. |
| S09 | `Inputs/Provincial Tenure.docx` | `c065c913f069` | Background on provincial tenure and other land-control instruments. Preserve the distinction between a lease, a designation, a permit, and ownership. |
| S10 | `Inputs/Requirements.docx` | `94316564f503` | General requirement categories and illustrative examples. The examples are not accepted SAPAA technology, service-level, integration, or retention requirements. |
| S11 | `MockUpArt/0531 - SIR-SAPAA V4 PoC-Mockups.xlsx` | `fd2143b312d3` | Four mock-up sheets: Volunteer Profile, Certificates, WorkParty-AdHoc, and WorkOrder. Their fields and examples are recorded below. |
| S12 | `MockUpArt/TrailFlooded.jpg` | `6a92235b8783` | A Wagner-area map mock-up with a flooding callout dated 2098-02-04. It is illustrative, not a field photograph, new report, or verified incident location. |
| S13 | `November 15, 2026 - SIR-SAPAA.docx` | `12bd358d797f` | Heading says November 14. Ten candidate input processes and the Person-management screen review. Only the first two processes are described as ready for panel review at that time. |
| S14 | `PersonMgt1.jpg` | `d2c117d43efe` | Annotated member view: summary, points under review, photo activity, annual terms, missing details, member card, skills, and visit history. |
| S15 | `PersonMgt2.jpg` | `c9c547cc79de` | Annotated admin view: summary, dashboard, duplicate cleanup, actions, status, and member details. |
| S16 | `PersonMgt3.jpg` | `0f35dfa24852` | Membership-level and custom-field controls: names, descriptions, colours, duration, approvals, visibility, and editable choices. |
| S17 | `PersonMgt4.jpg` | `90fd52f15401` | Filtering, duplicate records, bulk actions, membership changes, a transposed export example, and private admin notes. |
| S18 | `zArchive/0531 - SIR-SAPAA V4 PoC-v2026-10-26.docx` | `7ec0b8b09999` | Earlier concept. Retain for history; the November 1 main version supplies later changes. |
| S19 | `zArchive/0531 - SIR-SAPAA V4 PoC-v2026-10-27.docx` | `c3794a7a92af` | Earlier concept. Compared with S01; do not count it as a second set of requirements. |
| S20 | `zArchive/Copy of 0531 - SIR-SAPAA V4 PoC-v2026-10-27.docx` | `259241958f69` | Another October 27 copy, with text differences. Retain its history rather than infer a separate approval. |
| S21 | `zArchive/Copy of SAPAA_resume help_PoC.docx` | `2a49e696297c` | The content is another concept draft despite its filename. It is not a separate resume or a new app request. |

The supplied ZIP is a transport copy of the folder, not a second client approval. The source files and ZIP remain unchanged.

**T — supplied meeting transcript:** attachment `Pasted text.txt`, SHA-256 `4c26dd0190567b1fca46fec5af6c5cda88d4b5bf4eab148f81f9dd2cea6feca6`. It has one text block, no timestamps, and no full speaker list. Do not infer the meeting date from the download or status-report filename. The [transcript decision table](poc-client-requirements.md#transcript-decisions) gives search phrases and decision IDs T01–T12. Its informal suggestions and later reversals are kept separate from agreed direction.

## Source versions and dates

S01 gives creation as October 27 and revision as November 1, 2026. Its document-information table says “Prior Revisions: None”, although the folder contains earlier versions. The archive copies have wording differences. Comparison found no paragraph deleted from an archive without a replacement in S01. The material added or expanded in S01 includes:

* panel feedback about volunteer recruitment, retention, simple forms, and secure records;
* nonprofit target scope and the exclusion of commercial leaseholders;
* GIS export, Canadian hosting, simple login, and mixed public access;
* more detailed panel profiles and survey responses;
* an expanded work-order example and changes to the requirement-category list;
* the panel review, survey references, and document dates.

S04 and S13 have identical extracted text and different file hashes. Their annotated images correspond to the four PersonMgt images. The image captions were checked as well as the text; they are historical screen evidence, not proof of the current app state.

### Panel plan and schedule

S05's invitation seeks five to seven nearby organizations, a few short meetings, one or two surveys, a field test, and a January wrap-up. Participation has no continuing obligation. It contains both October 22 and October 29 response dates, a November 1 kickoff at 19:00, and an early plan for a December field test. Those are invitation-stage dates.

S03, slide 11, gives the following later working plan:

| Period | Source plan |
| --- | --- |
| November 1–7, 2026 | Find missing critical processes. |
| November 8–14 | Build and collect feedback. |
| November 15–21 | Finalize scope and identify future enhancements. |
| November 22–28 | Conference-room and independent testing. |
| November 29 | Riverlot 56 field test. |
| December 31 | Decide whether to build v4 or stop. |
| Early January 2027 | Requirements document. |
| January | Proposed v4 build. |
| January 31 | Panel ends. |

S03 asks whether v4 is a good idea, whether organizations want it, and whether the schedule is practical. It contrasts individual visits with organization site management. Its history slide supplies background on the former government program, SAPAA, reporting, and volunteer safety. Those historical and safety claims were not independently verified here.

The transcript confirms November 29 and explains that November 28 is Frank's AGM. The proposed time changes during the conversation. The current docs therefore give the date and leave the final time open. This does not change the course's sprint release or code-freeze dates.

## Workbook record

### Main workbook

S02 contains the following sheets:

| Sheet | Recorded content | Limit |
| --- | --- | --- |
| `ActivityInventory` | 27 named activities in rows 2–28, with source scope labels and descriptions. | The final `zEnd` row is a sentinel, not an activity. The narrative says 30 activities. |
| `Assessment` | Seven organization assessments, five values each, using the framework. | These values are discovery examples, not stored app classifications. |
| `Assessment-Analysis` | A chart based on the assessment data. | No ordinary cell table is present. It is not an additional survey. |
| `OrganizationalSteward` | 183 named organizations in rows 4–186. Columns include need category, location, region, expedition likelihood, member engagement, value, mission fit, report likelihood, and explanations. | Needs are 112 category 0, 46 category 1, and 25 category 2. The directory is research, not an app user or organization import. |
| `OrgStewardAnalysis` | A market-analysis chart. | No ordinary cell table is present. The directory ratings are estimates. |
| `Framework` | Five dimensions and their 0, 1, 2 values, plus values for dropdowns. | Separate from the directory's weighted score and app scores. |
| `Tenure` | 30 reference entries: 22 AB, six federal, and two private. Columns include authority, ID, name, category, statute, instrument, typical term, renewal, use, access control, notes, and display label. | Some term ranges were interpreted as dates. They need correction in the source before reuse. |
| `Activities` | Headers `Category` and `Activity` only. | There are no activity rows here. S06 supplies the background examples. |

The directory's score uses weights of 20% expedition likelihood, 10% engagement, 20% value, 10% mission fit, and 40% report likelihood (`OrganizationalSteward!O4`). Its scale is separate from the 0–10 organizational model. The workbook includes chart and pivot-cache material; the two analysis sheets must not be reported as missing just because they have no normal cell data.

### Activity inventory

These are the source's scope labels in S02, `ActivityInventory!B2:E28`. “In scope” here describes the source's proposed app support. It does not mean implemented or committed to a sprint. S01's activity annex repeats most of this list but omits the Lease row.

| Dimension | Activity | Source scope | Recorded purpose |
| --- | --- | --- | --- |
| Ownership | Lease | Out | Update and renew a Crown lease or tenure. |
| Ownership | Management plan | Partial | Report against a Crown management plan. |
| Ownership | Property tax | Out | Pay or show evidence of exemption. |
| Location | Nearby management | In | Manage relations with nearby landowners. |
| Location | Urban access | Partial | Manage dumping, encampments, and high use. |
| Development | Basic building | In | Maintain rustic shelters and outhouses. |
| Development | Building heat | In | Manage heating, meters, and furnaces. |
| Development | Building power | In | Manage power services, meters, and panels. |
| Development | Building solar | In | Manage solar panels and converters. |
| Development | Building water | In | Manage water, sewer, meters, lines, and septic systems. |
| Development | Constructed trail | In | Maintain boardwalks, stiles, and internal gates. |
| Development | Earth trail | In | Maintain dirt, gravel, or mulch trails. |
| Development | Gates | In | Manage access points and locks. |
| Development | Signage | In | Manage boundary, education, and direction signs. |
| Volunteer | Ad hoc work | In | Run a work party for a defined task and period. |
| Volunteer | Certificates | In | Keep skills and certificate records. |
| Volunteer | Contractor | In | Retain a preferred paid contractor. |
| Volunteer | List | In | Keep volunteer, skill, and availability details. |
| Volunteer | Partner | In | Work with a nonprofit or government partner. |
| Volunteer | Recognition | Partial | Track milestones and award eligibility. |
| Volunteer | Standing work | In | Keep orders with no defined final date. |
| Access | Educate | Partial | Offer public or invited education programs. |
| Access | Status | In | Monitor the site, including possible closure. |
| Governance | Board | Out | Board and governance activities. |
| Governance | External communication | Out | Websites, social media, and outreach. |
| Governance | Internal communication | Out | Email and messaging systems. |
| Governance | Service Alberta | Out | Regulatory filings. |

### Mock-up fields and behaviour

S11 and S01's **Mock Ups of Select Business Processes** contain the same four concepts:

* **Volunteer Profile (`B2:F9`):** first and last name, age range, Indigenous self-identification, street/city/province/postal address, primary and other phone, emergency contact name/phone/relationship, certificates, and preferred day, season, and time of volunteering. The later transcript requests nearest leap year instead of a birth date. The other sensitive demographic fields are not approved merely because a mock-up includes them.
* **Certificates (`B3:G15`):** code, name, Required (Yes/No/Dependent), Equivalent Accepted, issuer, and comments. The 12 examples are First Aid; Chainsaw Awareness Level 1; Basic Chainsaw Operator Level 2; Tree Felling Level 3; Advanced Faller Level 4+; OHV Awareness; ATV; Side-by-Side; Snowmobile; Basic Hand Tool; Power Tool; and Brush/Clearing Saw. Example providers include placeholders. Example notes mention a first aider, driver licences, and annual safety training. These are source examples; they were not verified as universal legal or insurance rules.
* **WorkParty-AdHoc (`B2:F17`):** date, start/end time, supervisor, first aider, work description, route/task details, hazards, equipment, food, and weather/PPE advice. Each role row has person, role, certificate, status, and notes. George Timber has Tree Faller and Brush Cutter roles. Colin Ambulance is First Aider and Helper. Two Helper spots remain open. An SxS volunteer has an early-departure note. The example therefore needs multiple roles per person, vacancy counts, signup before arrival, and individual notes.
* **WorkOrder (`B2:F11`):** an incident/need report with one or more map pins and a visible title, reporter name and day/evening phone, date/time, Reported status, category, and narrative. The example describes a flooded trail and visitor damage around it. Despite the sheet name, this is the source's condition-report mock-up, not proof that saving a condition creates an order. Its future sample dates are not real inspection dates.

The flooded-trail image supplies an example map callout. The deck's river image and logo supply
presentation context. They do not introduce more form fields. The main document's charts use
text labels and numbers; the framework is restated in a text table in the requirements page so
the meaning does not depend on colour. Archive images have the same pixel content as images in
the current concept. They do not introduce a separate visual requirement.

## Reference inputs

### Activity background

S06 first groups examples by agriculture, surface materials, forestry, commercial recreation, outfitting/access, miscellaneous land use, temporary field work, governance/special areas, conservation, public land use zones, federal land, and private land. It lists the related tenure codes and examples such as grazing, extraction, roads, reclamation, forestry, permits, utilities, research, access control, and conservation. Many of those commercial examples fall outside the target scope of S01.

Its second part gives these ten nonprofit groups. These are examples to help requirements discovery; they are not blanket permissions at any particular site.

| Group | Examples retained from S06 |
| --- | --- |
| Stewardship and conservation | Habitat and wetland protection/restoration; invasive plants; wildlife, vegetation and water monitoring; conservation infrastructure; volunteer science; restrictions and sensitive access. |
| Recreation and public use | Trails, small structures, outdoor education, community events, visitor safety, accessible recreation, and volunteer coordination. |
| Access and backcountry | Routes, huts, staging areas, navigation and safety training, responsible use, and patrols. |
| Forest and land stewardship | Forest health, small fuel reduction, reforestation, education, and regeneration checks. |
| Research and monitoring | Scientific studies, sensors/cameras, inventories, academic/community science, watershed and biodiversity data. |
| Maintenance and infrastructure | Signs, gates, fences, kiosks, minor repairs, waste, hazards, and light access-road/parking work. |
| Community and education | Interpretation, stewardship days, volunteer training, and partnerships with schools, municipalities, and Indigenous communities. |
| Governance and co-management | Planning, policy input, government coordination, co-management, and reporting concerns. |
| Wildlife and habitat | Surveys, viewing programs, species recovery, corridors, and human–wildlife observations. |
| Cleanup and restoration | Litter, abandoned debris, informal camps/trails, and damaged riparian or upland sites. |

### Tenure background

S08 describes national parks, national historic sites, defence land, Indigenous reserve land, federal infrastructure land, and wildlife/research areas. S09 describes provincial land-use and forest tenures, special designations, and temporary authorizations. The source material distinguishes rights of use from ownership. Its legal descriptions, terms, and claims of completeness have not been validated here.

S02, `Tenure!A2:L31`, records these reference entries:

| Authority | Source codes and names |
| --- | --- |
| AB: land-use and conservation | CRL Commercial Recreation Lease; CE Conservation Easement; DMA Delegated Management Agreement; GL Grazing Lease; GP Grazing Permit; LSD Land Stewardship Designation; MLL Miscellaneous Lease; MLP Miscellaneous Permit; PNT Protective Notation; PLUZ Public Land Use Zone; RDA RDA Operational Permit; RAP Recreational Access Permit; SML Surface Material Lease; SMP Surface Material Permit; TFA Temporary Field Authorization; OGP Outfitter Guide Permit. |
| AB: forest | CTP Commercial Timber Permit; CTQ Coniferous Timber Quota; DTA Deciduous Timber Allocation; FMA Forest Management Agreement; FPT Forest Product Tag; LTP Local Timber Permit. |
| Federal | ESMT Easement/Right-of-Way; LUA Land Use Agreement; LS Lease; LOC Licence of Occupation; OA Occupancy Authorization; PR Permit. |
| Private | FHL Freehold Land; TRS Land Trust. |

These codes form a reference inventory. They do not define an app dropdown, grant site access, prove a current lease, or authorize a regulated activity. Source claims should be checked against the actual site instrument before use.

### Riverlot 56 draft management plan

S07 identifies lease `REC840010`, about 105.8 hectares and 18 km of trails. It supplies site history, ecological context, a boundary/trail/access map, operating rules, government/leaseholder responsibilities, contact references, and citations. The filename marks this copy as a draft; its text says it comes into effect on written approval. The header date is February 25, while the filename ends `20260224`. The source header is marked **Protected A**. This page records a requirements summary; the raw draft and its contact details are not copied into this page.

The following records the draft's requirements for use in future obligation and site-rule work. It does not declare that the draft is approved or replace the current legal instrument.

| Draft section | Requirement example |
| --- | --- |
| 1.1–1.4 | Public access, ecological integrity, low-intensity recreation, site history, wildlife, vegetation, soils, and the Indigenous burial-survey context. |
| 2.1 | Low-impact, non-motorized recreation: walking/running, cross-country skiing, snowshoeing, and on-leash dogs. Lists prohibited uses including recreational motor vehicles, horses, bicycles, hunting, camping, fires, off-leash dogs, litter, weapons, drones, and damaging/removing vegetation or woody debris. |
| 2.2 | Haying or other agriculture needs prior written approval for a rare exception. |
| 2.3 | Timber harvest needs prior written approval. The leaseholder can clear deadfall and vegetation within existing trail maintenance limits. |
| 2.4 | Planting/seeding needs written approval and consideration of the burial survey. Weed management is a leaseholder duty; the draft lists several control methods. |
| 2.5 | Research with disturbance or collection needs written approval. Passive research is at the leaseholder's discretion and must avoid lasting damage or interference. |
| 3.1–3.3 | Maintain signs; no commercial signage. Maintain wildlife-friendly fences and avoid replacement barbed wire. Use wildlife-resistant waste bins and empty them weekly or when full. |
| 3.4 | Maintain existing trails to a maximum width of three metres. New or wider trails need written approval. Maintain signs, clear hazards, make minor repairs, and groom winter trails. |
| 3.5 | Designated vehicle entry and parking; specific exceptions for approved maintenance, weed work, track setting, and emergencies. Emergency services can cut locked gates when necessary. |
| 4.1–4.2 | Leaseholder protects the site, manages use/conflicts and maintenance, reports concerns, and submits new uses/development for approval. The provincial regulator supports and monitors compliance. |
| 5–6 and Appendix 1 | Contact references and citations support the draft. Appendix 1 contains a scanned survey-plan drawing. Its detail is image-based and is not captured by the text extraction. It is reference evidence, not app-ready coordinates or an upload file. |

The map is labelled **NAD83 / 10TM AEP**. The app's upload contract uses **WGS84**. A rendered map is not a ready-to-import polygon. No survey results, sensitive-area coordinates, approvals, or current contact accuracy were inferred from the map or draft.

### Requirement categories

S10 lists functional, non-functional, technical, business, user, operational, security, data, compliance, interface/integration, reporting, and transition/migration requirements. S01 uses the same general structure, with performance, security, reliability, accessibility, and usability under non-functional needs.

The sample references to Azure, SAP, SQL Server, QuickBooks, Eventbrite, Microsoft 365, 99.9% uptime, a two-second response, seven-year retention, and particular legal regimes are examples in the reference document. They are not SAPAA commitments. Its requests to generate more lists are also source text, not work instructions.

## Source-quality checks

| Check | Result and treatment |
| --- | --- |
| Directory totals | S01 says 180 total and 110 visitor/reporting organizations. S02 contains 183 named rows: 112 category 0, 46 category 1, and 25 category 2. Record both versions. Do not silently change the source study or infer real customer counts. |
| Market arithmetic | S01 says 70 remain, while its 46 and 25 categories total 71. The chart also represents 71 light/heavy users. The 25–70 market statement is an estimate. |
| Activity count | S01 says 30 activities. S02 has 27 named activity rows; the S01 annex omits the Lease row. The empty `Activities` sheet cannot resolve the difference. |
| Formula defect | `Framework!C26` contains a `#REF!` formula for the sentinel row. Its cached value is empty, so a cached-value-only read would miss the defect. Do not use that row as a real framework choice. |
| Date-formatted terms | For example, `Tenure!G2` is stored as October 25, 2026 with `m-d` format, and `G3` as January 5, 2026. The field is labelled typical term in years. Do not import these as tenure durations. |
| Survey rating scales | Panel responses in S01 use different denominators (2, 4, or 5), and some answers are blank. Do not normalize or compare them as one measured scale without confirmation. |
| Panel participation | S01 describes seven organizations, says six joined and one would do the survey, and has a footnote saying EALT is not taking part and its needs will be estimated. The invitation roster is broader. These are different records; attendance and direct approval must not be inferred from a profile. |
| Version metadata | S01 says no prior revisions but the folder contains four archive drafts. S04 and S13 have duplicate text. Use the identified source version for every later change. |
| Mock-up status | Example names, providers, dates, certificates, and legal/safety comments illustrate a process. The current app need not have the sample's exact visual layout or fake records. |
| Requirements versus examples | Tenure notes, generic technology examples, and old invitation requests are reference material. Only an explicit accepted request can change the app's product or security requirements. |
| Transcript quality | No date, timestamp, or reliable full speaker list. Names and technical words are sometimes misheard. The idea to delete everyone and re-import was withdrawn; typed-name assignment was retained after discussion. |

## Coverage and verification

All 21 files are accounted for above. Text, Word tables and footnotes, all workbook sheets, slide text, the PDF text/map, and the meaningful embedded/standalone images were inspected. Older concept text was compared with S01 rather than treated as new requirements. Contact rosters and source screen examples were summarized without copying private personal details into this page.

The code check and remaining actions are in [Frank's PoC requirements](poc-client-requirements.md). This documentation update does not mark any AT or client decision as passed. The existing [traceability matrix](traceability-matrix.md) remains the record of test evidence.

Documentation checks for this update: `mkdocs build --clean --strict` passed. A local coverage
check matched all 21 file paths and hashes, the transcript hash, and the 47 source requirement and
decision IDs. The generated pages passed the local file and anchor-link check. No application,
database, or Cypress test result is claimed by these documentation checks.
