# UI/UX Design — Fall 2026

## 1. Introduction

### Frank's source review (November 16, 2026)

The [source register](poc-source-register.md) records the annotated People screenshots and the four
profile, condition, party, and certificate mock-ups. The [requirements and app check](poc-client-requirements.md)
separates current UI from requested UI. The source images do not require an exact copy of their layout.

* **Consistency and recognition:** Frank asks for one People entry point for search and login
  approval. PR #520 adds **Logins waiting for approval** to People; rejection and roles stay on
  **Accounts**. A membership state must remain distinct
  from an account's access state.
* **Visible state and control:** dashboard buttons filter the counted records in `DashboardStrip`.
  The November 17 branch adds party role sign-up, multiple roles and capacity feedback. Optional
  PoC visibility controls remain follow-up work.
* **Error prevention and recovery:** keep the legacy-report match count, confirmation, and History
  undo. Do not infer permission to delete and re-import people from the withdrawn suggestion.
* **Contrast and keyboard use:** names and status text must explain controls without relying on
  colour. Future approval, role-signup, and feature controls need visible focus, keyboard operation,
  labelled errors, and a check of contrast in both themes. This source review did not measure a new
  screen or run a keyboard test.

The current screens and their recorded implementation checks remain in the sections below.

This document covers the web UI added since Winter 2026. Retained Winter design choices are explained where they support the new work. The Winter reference remains below.

The target audience is adults, including seniors, who enjoy the outdoors, would like to share observations, or volunteer to inspect natural parks. The design aims for a calm interface with familiar website controls: labelled fields, cards, menus, and clear Save and Cancel buttons. It retains green and neutral colours and limits decorative animation to reduce distraction, especially on phones. Small loading indicators and menu transitions give feedback. Responsive layouts stack content on small screens.

Sections 2 and 3 record the Sprint 2 design principles and usability review. The Sprint 4 review below applies those checks to the current source.

Section 4 covers the Sprint 3 additions. Section 5 lists the screens that exist now (the v2 interface under `/v2`), the Sprint 4 proof of concept screens, and the classic screens that v2 replaced.

## Sprint 4 UX and accessibility review

Reviewed `sprint-4` through `9da2055` on November 17, 2026. For volunteer stewards, the main tasks are finding
a site, recording a visit or problem, and returning to open work. Members reach their own details
from **You**. Admins reach account decisions, People and organization tools from **Manage**. The
navigation uses text beside icons and a bottom bar that spans the phone width. The report editor
still opens a classic screen, so the change of layout is a place to check orientation and the way
back to a site. The evidence comes from source review and the public password-recovery HTML. A
browser session, touch test, field test and assistive technology check remain outstanding.

| [Nielsen heuristic](https://www.nngroup.com/articles/ten-usability-heuristics/) | Example in the reviewed UI |
| --- | --- |
| 1. Visibility of system status | The navigation marks the current page with an underline and `aria-current`. A successful **Report a condition** submission announces **Your report was saved.** |
| 2. Match between the system and the real world | The work-order list explains **Picked up** as work a volunteer chose and uses **Assigned** for work an admin assigned. **Clock in** and **Clock out** describe starting and stopping recorded work. |
| 3. User control and freedom | The boundary sheet offers **Cancel** after the polygon preview. Eligible super-users can undo a person merge from **History**. Check that returning from an inspection preserves the user's place. |
| 4. Consistency and standards | Report actions use **Edit report** and shared primary button styles. **Accounts** and **People** are separate entries under **Manage**. People lists **Logins waiting for approval** with **Approve** (T01, PR #520), and the text says that approving a login does not approve a membership. |
| 5. Error prevention | The merge confirmation explains which member number stays and asks the authorized user to type `MERGE`. A condition report requires a category and valid coordinates before sending. |
| 6. Recognition rather than recall | The account sheet offers **Open person profile** when it has a linked person. Compare map markers with the condition list. The marker's accessible name gives the category and time, but high severity is distinguished on the marker by colour. Add severity to the accessible name and use a second visual cue. |
| 7. Flexibility and efficiency of use | **Sites** offers a list and a map. Report lists keep filters, sort and page in the URL. Confirm the controls and result count remain visible with enlarged text or on a narrow phone. |
| 8. Aesthetic and minimalist design | **Manage** is a sixth tab for admins. **You** groups the user's own work and details. Check the six-tab layout at 320 CSS px and when zoomed so labels and focus indicators stay visible. |
| 9. Recognize, diagnose, and recover from errors | When a condition photo fails to upload, the form explains that the user can retry or remove the photo and send the report. A site load failure offers **Try again**. |
| 10. Help and documentation | **Settings** offers **Contact us** and **Terms and conditions**. The [illustrated v2 manual](assets/sapaa-v2-user-manual-sprint-4.pdf) explains role-specific tasks. Check whether a first-time volunteer can find condition-report help at the site without leaving the form. |

PR #488 changes PDF export to a native modal above the bottom tabs and makes failed inspection
submission announce that answers are still in the form. The [regression rows](traceability-matrix.md#7-inspections-and-media)
record the available automation. PR #490 added a keyboard-operable photo picker and Site selector
and addressed focus when closing or retrying the dialogs. The team's mocked Chromium checks are
earlier evidence. The operating-system picker, screen-reader output and real upload still need checks.
[PR #488](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/488),
[PR #490](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/490).

The **Work** tab now offers **Sign up as** for each role with open spots. The confirmation takes
focus when the button is replaced. **You hold this role** and the vacancy count are text cues.
The refusal names a missing certificate or describes why the action was refused. Component tests
passed for these states. On a narrow phone, check that the native summary, long certificate names,
role buttons and confirmation are visible with enlarged text and a keyboard. Screen-reader and
field checks remain open. [PR #511](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/511).

[Main navigation](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031/webapp/app/v2/_components/BottomNav.tsx),
[Manage](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031/webapp/app/v2/_components/admin/ManageView.tsx),
[merge confirmation](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031/webapp/app/v2/_components/admin/people/IdentityDialogs.tsx),
[site conditions](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031/webapp/app/v2/_components/site/SiteConditions.tsx).

### Representative colour contrast

Ratios use the solid sRGB values resolved from the app's tokens at `563d031`. Linearize each channel,
calculate relative luminance with weights `0.2126`, `0.7152` and `0.0722`, then divide the lighter
luminance plus `0.05` by the darker luminance plus `0.05`. WCAG 2.2 AA requires at least `4.5:1`
for normal text, `3:1` for text at least 18 pt or 14 pt bold, and `3:1` against adjacent colours
for visual information needed to identify a control or state. Apply the threshold before rounding.
The values below are displayed to two decimals. The same pairs can be entered in the online checker.
[Text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html),
[non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html),
[Accessibility Aid checker](https://accessibilityaid.com/free-tools/colour-contrast-checker).

| Screen or state | Foreground | Background | Ratio | Criterion for this pair |
| --- | --- | --- | ---: | --- |
| V2 Accounts count, day card | `#122A1C` | `#FBFAF5` | 14.63:1 | Pass, text |
| V2 Accounts filter label when selected, day | `#5B6B61` | `#EBE7DA` | 4.56:1 | Pass, normal text |
| V2 inactive navigation label, forest bar | `#A9BFA3` | `#1B3A2A` | 6.33:1 | Pass, normal text |
| Work party certificate labels and summary vacancy count, day | `#5B6B61` | `#EBE7DA` | 4.56:1 | Pass, normal text |
| Work party certificate labels and summary vacancy count, night | `#A9BFA3` | `#0D2015` | 8.64:1 | Pass, normal text |
| V2 Accounts **Waiting for approval** on card, day | `#8A6210` | `#FBFAF5` | 5.24:1 | Pass, normal text |
| Shared primary action, white text at rest | `#FFFFFF` | `#356B43` | 6.30:1 | Pass, normal text |
| Shared primary action, same text on hover | `#FFFFFF` | `#254431` | 10.77:1 | Pass, normal text |
| Strong upload field boundary against its white surface | `#65796C` | `#FFFFFF` | 4.66:1 | Pass, required boundary |
| V2 two-band focus, birch band against forest on night surfaces | `#F4F1E8` | `#1B3A2A` | 11.03:1 | Pass, focus cue |
| Password recovery **Email Address** field at rest, border against its white fill, before #516 | `#E4EBE4` | `#FFFFFF` | 1.21:1 | Failed 3:1 for a required control boundary. Fixed in #516. |
| Classic text fields, selects and text areas at rest after #516 (recovery, login, reset password and 12 other classic files) | `#65796C` | `#FFFFFF` | 4.66:1 | Pass, required boundary |
| Recovery input's green focus ring against white | `#356B43` | `#FFFFFF` | 6.30:1 | Pass, focus cue |

The classic forms used the pale `border-soft` token as the border of 31 text fields, selects and
text areas in 15 files, including the password recovery email and code fields. Issue
[#516](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/516) changes those fields to the
existing strong input border `input-border-strong` (`#65796C`). Card and divider borders keep
`border-soft` because they do not identify a control. The two selects in the offline map panel
(`components/map/OfflineSavePanel.tsx`) are not changed: that panel belongs to the offline tiles work,
and its owner must make the same change. The v2 contrast issue
[#368](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/368) closed on November 17.

### Keyboard and screen reader check, November 17, 2026

Run on the local app (Chromium, 1024 × 768) from `sprint-4` with the #516 changes. The keyboard
check used Tab and Shift+Tab only. The screen reader check read the accessibility tree: the role,
the accessible name and the state of each control. It is not a session with VoiceOver or NVDA.

| Page | Keyboard order and focus | Names, states and errors | Result |
| --- | --- | --- | --- |
| `/forgot-password` | Email Address, Send verification code, Back to Login. Every stop shows a focus ring: 3 px dark on the field, 3 px white against the green button, 2 px grey on the link. | The field is labelled **Email Address** and is required. An empty submit keeps focus on the field and the browser says **Please fill out this field.** The rendered border is `#65796C`. | Pass after #516 |
| `/login` | Continue with Google, Continue with Microsoft, Email Address, Forgot password?, Password, show or hide password, Sign In, Create one. Every stop shows a focus ring. | Before #516 the show or hide password button had no accessible name, so a screen reader said only "button". It now says **Show password** or **Hide password** and has `aria-pressed`. The fields are labelled. | Fixed in #516 |
| `/reset-password`, `/signup`, Admin account details | Same password toggle as login. | The show or hide buttons for the password and the confirmed password have the same names and `aria-pressed`. Checked in the source and in the component tests. | Fixed in #516 |
| `/forgot-password`, `/login`, `/reset-password` | — | These pages had no `main` landmark, so a screen reader could not jump to the content. The page content is now in `main`. | Fixed in #516 |

**Email confirmation recovery (#605 F44).** The sign-in status message offers sign-in and
explains how to request a new email from the sign-up confirmation screen. Tab reaches the
sign-in controls after the notice. The warning text `#92400E` on `#FEF3C7` is 6.37:1.

`__tests__/pages/Login.test.tsx` checks the toggle's name and `aria-pressed`. Still to do: a session
with VoiceOver or NVDA on these pages, the verification-code step (it needs a sent code), 200 % zoom,
mobile touch, and the photo and PDF dialogs on
[#413](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/413) and the site picker on
[#459](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/459).
These sample pairs do not cover map backgrounds, opacity or all control states.
[Global tokens](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031/webapp/app/globals.css),
[v2 theme](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031/webapp/app/v2/forest.css),
[recovery form](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/563d031/webapp/app/forgot-password/page.tsx).

## 2. Design principles

Sections 2 and 3 describe the Sprint 2 pages, for example `/profile` and the classic `/sites` list. The v2 interface replaced these pages in the navigation on October 31, 2026. Section 5.1 shows the replacement for each page.

### 2.1 Proximity

The new profile page (`/profile`, US 1.0.1 and US 1.0.2) groups skills and focus areas together. Contact fields have a separate heading. Labels sit directly above their inputs, and Save and Cancel sit together below the form. These groups help users identify which details belong together.

### 2.2 Alignment

The profile page uses a centred content area and consistent left edges for headings and fields. Field grids use two columns on larger screens and one on small screens. This extends the Winter responsive layout and gives phone users a clear reading order.

### 2.3 Repetition

The profile page repeats the Winter green header, white cards, rounded corners, and filled green primary buttons. The site and report archive dialogs use the same confirmation pattern. Repeated controls reduce the number of new patterns users must learn.

### 2.4 Contrast and accessibility

The profile page uses dark text on light surfaces. Its Save button uses white text on green. Calculated contrast ratios for these solid colour pairs are:

| Example | Text | Background | Contrast |
|---|---|---|---|
| Save changes button | `#FFFFFF` | `#356B43` | 6.3:1 |
| Profile headings | `#254431` | `#FFFFFF` | 10.77:1 |
| Main profile text | `#1E2520` | `#F7F2EA` | 14.06:1 |
| Muted Sage captions and placeholders | `#5B655D` | `#FFFFFF` | 6.06:1 |
| GPX dialog subtitle | `#E4EBE4` | `#356B43` | 5.19:1 |
| GPX track line | `#C2410C` | `#FFFFFF` casing | 5.18:1 |

These pairs meet the WCAG requirements for normal text. The earlier rows were checked in
[Accessibility Aid](https://accessibilityaid.com/free-tools/colour-contrast-checker); the new rows
were calculated with the WCAG relative-luminance formula. These are only a few examples and do not
establish accessibility compliance for the full app.

The orange GPX line is only 1.22:1 against the green boundary fill, so a white casing layer
separates the two shapes. Keyboard users get a 2px `#356B43` focus ring from `:focus-visible`,
because the global input rule no longer removes the outline. The GPX dialog has `role="dialog"`,
`aria-modal`, an accessible title and an Escape handler, and it offers a visible button that
opens the file picker.

Accessibility also needs more than colour. The profile form has visible labels. Save failures have an alert role, and save confirmation has a status role. Archive dialogs have accessible titles and labelled close buttons. Text such as “Archive Site” explains the action without relying on colour alone.

### Site activation test follow-up — November 17, 2026

[PR #509](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/509) adds browser checks
for visibility changes, cancellation, role refusal, retained inspections and missing reports.
A saved link to an active inspection still opens in v2 after the site is deactivated. The
report uses the existing layout, contrast and keyboard controls. The steward browser case
checks that the report opens and displays its answers. The human run is pending.
[test plan](test-plan.md#us-203-browser-follow-up-november-17-2026).

## 3. Usability heuristics

The ten subsections below apply [Jakob Nielsen's usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) to the implemented UI.

### 3.1 Visibility of System Status

The profile page shows a loading indicator, changes Save to “Saving…”, and confirms a successful save. Archive dialogs show connected-record loading and “Archiving...” during the operation. Users can see that an action is in progress.

### 3.2 Match Between the System and the Real World

Profiles show “Skills”, “Focus areas”, and “Inspection reports submitted”. Site pages show the assigned steward (US 3.0.2). These labels refer to volunteer work rather than database terms.

### 3.3 User Control and Freedom

Users can cancel profile edits or close an archive confirmation. Users also have the freedon to navigate back to their previous page after navigating to a steward profile to pick up where they left off. The new archived-site and archived-report pages let admins restore records (US 2.0.4 and US 7.0.8). The confirmation explains that archiving keeps the related records.

### 3.4 Consistency and Standards

Sprint 2 extends the Winter navigation and button styles to new pages. Profile editing uses standard text fields and Save and Cancel controls. Sign-out work (US 5.0.4) keeps a familiar account action available across signed-in pages.

**H4 update, November 11, 2026 (#371).** Primary actions use the shared `primary-action` style: green `#356B43`, white text, dark green `#254431` on hover and rounded corners. This includes Create Account, Go to login after sign-up, Try Signing Up Again, the classic primary-action alias and the v2 primary actions. `classic-action-gradient` now applies this same solid style for existing callers. Classic account role and approval choices use `choice-selected`: forest `#1B3A2A` with birch `#F4F1E8`, matching the v2 light selected style. `aria-pressed` reports the selected choice. Sign-up providers keep their provider buttons; destructive actions keep their warning style.

**H4 follow-up, November 16, 2026 (#371, #380).** Review & Submit now uses `primary-action`.
Selected classic account filters use `choice-selected`. The remaining 23 hex literals in 13 app
and component TSX files have moved to global tokens and the Tailwind theme. V2 level colours
use aliases of the same global tokens. Existing colours stay the same except for the contrast
fixes in section 5.3 and the shared submit style. Labels, keyboard order, focus rings and disabled
states remain in place. Upload fields use the strong border before focus as well as during focus.
One-time hex colours and inline CSS are allowed. Repeated brand and UI colours use shared tokens.

### 3.5 Error Prevention

The profile form requires a name and email and checks email and link formats. Its Save button is disabled during a save. Missing or invalid values are caught by the browser's form checks before the save starts. Archive confirmation names the site and shows the affected record counts before the admin proceeds.

### 3.6 Recognition Rather than Recall

The profile edit form displays current values beside visible labels. The site list offers labelled Cards View and Map View controls, with county filters (US 2.0.6). Users can identify options without remembering commands.

### 3.7 Flexibility and Efficiency of Use

The site list supports search and county filtering in cards and map views. Users can choose how to find a site. Bulk PDF export (US 7.0.6) removes the need to export each selected report separately and 'Advanced' settings for PDF exports give more experienced admins the flexibility to configure what questions to include in their export.

The PDF export list, date filter, and PDF use the saved visit date (US 4.0.4 AT4). This makes the
date in the export match the date the steward selected. The date uses dark green text on a light
row background. Tab reaches the date fields and report buttons. Enter or Space selects a report.

**Sites** and **Reports** show **Resume** for the signed-in account's saved classic inspections
at sites it can open (#680). The card says **Saved on this device**. It uses the existing text
and button colours, and **Resume** is a link that works with Tab and Enter.

### 3.8 Aesthetic and Minimalist Design

New profile sections use the retained white cards and green headings. Editing appears when the owner selects Edit profile. Separate archive pages keep archived records out of the normal lists. The layout gives priority to the current task.

### 3.9 Help Users Recognize, Diagnose, and Recover from Errors

A failed profile save keeps the form and entered values so the user can retry. A failed profile load offers “Try again”. The site list retains “No sites found” with advice to adjust the search or filters, rather than leaving an unexplained empty area.

An edit-report save failure is announced beside **Save Changes** (#673). The alert uses the
existing error colours, leaves the keyboard focus in place and says when the answers were
saved before the photo changes failed.

### 3.10 Help and Documentation

The profile form offers skills and focus areas as dropdowns with an “Other…” option, and explains required email and contact visibility. Archive dialogs explain what will be kept and how to restore it. The site-list menu retains the App tutorial and Contact us options from Winter. Tutorial availability depends on the page providing its walkthrough handler.

Implementation references: [profile UI](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/ceb5188/webapp/components/ProfilePage.tsx), [site list](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/ceb5188/webapp/app/sites/page.tsx), [archive confirmation](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/ceb5188/webapp/app/admin/sites/components/ArchiveSiteModal.tsx), and [navigation menu](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/ceb5188/webapp/components/HeaderDropdown.tsx).

## 4. Sprint 3 additions

Sprint 3 added the map page with GPX tracks and boundary colors, GPX upload, the to-visit priority score, the year-old flag, offline map areas, export of all files, password reset and the skill and focus-area dropdowns. This section applies the same heuristics to them and lists the accessibility gaps that remain. It comes from a code review on October 26, 2026. No screen reader or phone test has been run.

### 4.1 Heuristics in the Sprint 3 UI

| Heuristic | Where it shows in Sprint 3 |
|---|---|
| Visibility of system status | The GPX upload dialog shows a status for each file (saved or refused, with the reason). The offline map panel reports problems with an alert role. The year-old flag on the priority score uses colour, an icon and text. |
| Match with the real world | Skills and focus areas are dropdowns of existing values, with “Other…” for a new one (US 1.0.6). The map popup shows the county and the last inspection date. |
| User control and freedom | The GPX dialog and the offline panel have close buttons. “Other…” lets a user type a value that is not on the list. |
| Consistency and standards | The map and priority pages reuse the green tokens, cards and Lucide icons. The Map key lists each visible site type with the boundary colours in use. Exception: the map popup is built from raw HTML strings. The priority form was a plain box with small text buttons until [#549](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/549); see 4.4. |
| Error prevention | GPX upload accepts `.gpx` files up to 50 MiB and refuses the rest with a reason. Priority scores are checked on the server. Editing a report blocks Save and lists the missing required answers. Password reset needs a code sent by email. |
| Recognition rather than recall | The map filter has labelled controls. “View on map” on the site page opens the map with that site highlighted. |
| Flexibility and efficiency | The sites page switches between cards and the map. GPX upload takes several files at once. |
| Aesthetic and minimalist design | Boundaries, tracks and sites share one map. The track line uses a dashed pattern so that it is not colour alone. |
| Recover from errors | A refused GPX file names the reason. A failed priority save shows an alert. |
| Help and documentation | The offline panel gives plain messages such as “Go online to download tiles.” and “No tiles in this area.” There is no in-app help page for the map yet. |

### 4.2 Contrast

Ratios use the WCAG 2.x relative-luminance formula, computed on October 27, 2026 from the colours in the code. Text needs 4.5:1 and non-text parts need 3:1.

| Pair | Where | Ratio | Result |
|---|---|---|---|
| `#FFFFFF` on `#356B43` | Buttons | 6.30 | Pass |
| `#254431` on `#FFFFFF` | Headings | 10.77 | Pass |
| `#1E2520` on `#F7F2EA` | Body text | 14.06 | Pass |
| `#FFE9A8` on `#356B43` | Year-old warning | 5.24 | Pass |
| `#B91C1C` on `#FEE2E2` | Error text | 5.30 | Pass |
| `#92400E` on `#FEF3C7`, `#9A3412` on `#FFEDD5`, `#7F1D1D` on `#FEE2E2`, `#065F46` on `#D1FAE5`, `#475569` on `#F1F5F9` | Visit-status badges | 6.4 to 8.2 | Pass |
| `#5B655D` on `#FFFFFF` | Captions and placeholders | 6.06 | Pass |
| `#5B655D` on `#F7F2EA` | Captions on cream | 5.44 | Pass |
| `#E4EBE4` on `#356B43` | GPX dialog subtitle | 5.19 | Pass |
| `#C2410C` on the white GPX casing | GPX track line | 5.18 | Pass |
| `#E4EBE4` on `#FFFFFF` | Input borders | 1.21 | **Fail** (3:1 for non-text) |

### 4.3 Known accessibility gaps

The items in [#326](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/326) are fixed: the focus outline is restored, the GPX dialog has a dialog role, an Escape handler and a visible file button, the small buttons meet 44 px, the offline badge and priority save are announced, and the caption colour passes.

The input borders (`#E4EBE4` on white, 1.21:1) are still below the 3:1 non-text limit. This gap is not part of #326.

### 4.4 Priority score form (#549)

`webapp/app/detail/[namesite]/SitePriority.tsx` is on the classic site page (`/detail/[namesite]`) and on the v2 site page (`/v2/sites/[slug]`). On the classic page it sits directly on `classic-header-gradient`, which goes from `#254431` to `#356B43`. Each pair below is checked against the lighter end, `#356B43`, because on a narrow screen the text reaches that end.

* **Form.** An Admin selects **Score site** or **Edit scores**. Each of the three scores is a `fieldset` with a `legend` and six native radio buttons, 0 to 5. Each radio button is at least 44 px high. The total shows only when the three scores are picked, and it is in an `aria-live="polite"` region. Save is a filled honey button. Cancel is an outline button.
* **Heuristics.** Visibility of system status: the running total, and the "Saved." line with `role="status"`. Error prevention: one tap picks a score, so a value out of range cannot be typed. The server checks the scores again. Recover from errors: a refused save shows the reason in a `role="alert"` line and keeps the saved priority. Consistency: the form uses the Boreal tokens on both site pages.
* **Keyboard.** Tab moves to each radio group. The arrow keys change the score in the group. A focused score shows a honey ring. When the form opens, focus moves to the form instruction ("Score each from 0 (lowest) to 5 (highest)"). When the Admin selects Save scores or Cancel, focus goes back to the **Edit scores** button. The page does not move focus when it loads.

Ratios use the WCAG 2.x relative-luminance formula, computed on November 24, 2026. A colour with opacity is blended over `#356B43`. Text needs 4.5:1 and non-text parts need 3:1.

| Pair | Where | Ratio | Result |
|---|---|---|---|
| `#F4F1E8` (birch) on `#356B43` | Priority line, "of 15", "Saved.", "Scored by", Edit scores button | 5.57 | Pass |
| `#F4F1E8` on canopy 50% (`#244A30`) | Edit scores button on hover, score values in the chips | 8.87 | Pass |
| `#A9BFA3` (sage) on canopy 50% (`#244A30`) | Score names in the chips | 5.09 | Pass |
| `#E9B44C` (honey) on canopy 50% (`#244A30`) | One-year reminder | 5.29 | Pass |
| `#A9BFA3` on `#356B43` | Gauge icon (non-text) | 3.20 | Pass |
| `#F4F1E8` on the form panel, canopy 85% (`#173422`) | Form instruction, total, radio numbers | 11.99 | Pass |
| `#A9BFA3` on the form panel (`#173422`) | Legends and the "Total … of 15" label | 6.88 | Pass |
| `#D08A55` (clay) on the form panel (`#173422`) | Save error | 4.80 | Pass |
| `#122A1C` (canopy) on `#F4F1E8` | Selected score | 13.54 | Pass |
| `#122A1C` on `#E9B44C` | Save scores button | 8.08 | Pass |
| `#E9B44C` on the form panel (`#173422`) | Focus ring (non-text) | 7.16 | Pass |

In the first commit of PR #550, the "Saved." line was moss (`#4F9D69`) directly on the header, 1.91:1 at `#356B43`. The reminder was honey (3.33:1), and the "of 15" and "Scored by" text was sage (3.20:1), directly on the header. These failed, so they changed to the pairs in the table.

## 5. Current screens (v2) and Sprint 4 additions

The v2 interface is the main UI since October 31, 2026 (PR #344). Its pages are in `webapp/app/v2/**`. Its colour tokens are in `webapp/app/v2/forest.css` (the "Boreal" brand system from the client deck). When an approved user opens `/sites`, `webapp/middleware.ts` sends the user to `/v2/sites`. Sprint 4 added the proof of concept (POC) screens for organization sites, site assets, site conditions, work orders and boundary upload (PR #356).

This section began with a November 3 code review. It includes later changes noted by date. See the [November 17 review](#sprint-4-ux-and-accessibility-review) for current evidence and limits.

Screenshots of these screens are in the [User Guide](user-guide/index.md).

### 5.1 Screen list

The main navigation is a tab bar with five tabs: Sites, Reports, Work, Photos and You. Admins also get a sixth tab, Manage. On a phone it is a full-width bar at the bottom. On a wider screen it is a floating pill. The inspection form hides the tab bar. On a phone, six tabs are tight; the admin bar is a prototype and may move to a More tab.

"Classic" is the pre-v2 page. A classic page that is "replaced" still exists at its old route, but no v2 screen links to it.

| Screen | Route | Who | Status |
|---|---|---|---|
| Sites list | `/v2/sites` | Approved users | Current. The classic `/sites` entry shows the approval or rejection status to unapproved users, with **Check status**. |
| Map | `/v2/sites?mode=map` | Approved users | Current. Replaces the Map View of the classic `/sites` page and the Sprint 3 map (section 4). It shows the site boundaries, the GPX tracks, a Map key with status and site-type colours, and the offline-area control. |
| Site page | `/v2/sites/[slug]` | Approved users. Admins also get Manage site. | Current. Replaces the classic `/detail/[namesite]` page and, for admins, `/admin/sites/[id]`. It has the steward, links, priority score, GPX tracks, Site conditions, Assets, Site boundary (admins only) and the Reports, By question and Photos tabs. The Map action opens the map with only this site selected. |
| Inspect (new report) | `/v2/sites/[slug]/inspect` | Approved users | Redirect. It opens the classic form `/detail/[namesite]/new-report`. |
| Edit report | From the report page or the Manage menu | The report owner or an admin. The Manage menu is for admins. | Redirect. It opens the classic form `/detail/[namesite]/edit-report/[id]`. |
| Reports | `/v2/reports` | Approved users. Admins also get Archived reports. | Current. "Whose reports" (Yours or All), search, filters, sort, pages and unfinished drafts. Replaces the classic `/reports` and `/admin/reports/archived` pages. |
| Report page | `/v2/reports/[id]` | Approved users | Current. Answers by section, with a Hidden tag on hidden answers and a link to the site. The owner and admins also get PDF export and Edit report. |
| Photos | `/v2/photos` | Approved users | Current. Search, a Site filter, a full-screen photo viewer and Add photos. Replaces the classic `/gallery` and `/admin/gallery` pages. Add photos uses the shared `UploadImages` component (Winter section 19.1). |
| You (profile) | `/v2/me`, `/v2/me?person=[id]`, `/v2/me?edit=1` | Approved users | Current. Replaces the Sprint 2 `/profile` and `/people/[personId]` pages (section 2). Edit profile opens a sheet. Sprint 4, in review (US 1.0.7, Project 2b): the owner also sees the membership card, the "Accept this year's terms" banner, **Edit my details** and a link to Members. See [5.2.5](#525-membership-card-and-edit-my-details-us-107-project-2b). The owner also sees their activity point total and up to five recent contributions (US 1.0.5). |
| Settings | `/v2/me/settings` | Approved users | Current. Account (email, role, Edit profile), Help (Contact us, Terms and conditions) and Sign out. |
| Manage | `/v2/manage` | Admins | Admin home in the Sprint 4 navigation. Links include Accounts, People (with the number of logins waiting for approval), Membership settings, Certificate reviews, Organization tools, API tokens, Access terms, Inspection form editor and Dashboard. Links to classic tools say "Opens classic view". **System settings** holds **Export all files** (US 3.0.3, #531). A steward sees a message and a link to the profile. |
| Accounts | `/v2/admin/accounts` | Admins | Current. Replaces the classic `/admin/account-management` page. Linked from Manage as **Accounts** ("Roles, passwords and rejected requests"). The account sheet has **Open person profile**, which opens the editable person sheet at `/v2/admin/people?person=[id]` for the person linked to that login (#528; before, it opened the read-only `/v2/me?person=[id]`). If the login has no person, the sheet says "This account has no linked person." and shows no link. F010 (#475). |
| People | `/v2/admin/people` | Admins | Sprint 4, in review (US 1.0.7). Search people by name, email or member number, see possible duplicates, and open a person sheet with the member number, logins and history. From the sheet: merge another person into this one, move a login to a new person, give reports by typed email, and undo a change. Linked from Manage ("Member numbers, merge duplicates"). Project 2b adds New person, type and membership filters, Export roster CSV, and a tabbed person sheet. See [5.2.4](#524-people-page-us-107). Sprint 5, in review (T01, PR #520): when logins wait, a **Logins waiting for approval** section above the list shows each email and request with **Approve** and **Open person**, and links to **Accounts** to reject a request or change a role. Heuristics: the Manage People link shows the waiting count (visibility of status), and the text says approving a login does not approve a membership (match with the real world). Contrast: reuses canopy and shale on surface (5.40:1) and st-due-ink on surface for the Manage count (5.24:1). Keyboard: native buttons at least 44 px high whose names include the email, for example "Approve login a@example.com". |
| Membership settings | `/v2/admin/membership` | Admins | Sprint 4, in review (US 1.0.7, membership administration). Tabs for Levels, Custom fields and Groups (Groups is hidden for 2026, see [5.2.4](#524-people-page-us-107)). Linked from Manage and from the People page header. See [5.2.4](#524-people-page-us-107). |
| Members | `/v2/members` | Approved users | Sprint 4, in review (US 1.0.7, Project 2b). The members roster for the Alberta Societies Act: a searchable grid of member cards. Linked from **You**; it is not a tab. See [5.2.6](#526-members-roster-us-107-project-2b). |
| API tokens | `/v2/admin/api-tokens` | Admins | Sprint 4 (US 6.0.2). New token form (name and expiry date), the token shown once, and the list of tokens with name, expiry, last used, status and Revoke. A Steward sees "Only admins manage API tokens". |
| Admin bar on the sites list | `/v2/sites` | Admins | Current. Inactive sites, Archived sites and More admin tools (Upload site data, Recent exports). Replaces the classic `/admin/sites` and `/admin/sites/archived` pages. |
| Organization tools | `/v2/org` | Admins | Sprint 4 POC. Linked from Manage. Links to Organizations, Manage work orders, Site conditions, Volunteer hours, Organization sites and Certification types. |
| Organizations | `/v2/org/organizations`, `/v2/org/organizations/[id]` | Approved admins view. Super-Users rename and remove. | Sprint 5 (F023). Search by partial name and open the record with its linked sites. Edit and removal actions sit above the site list. |
| Organization sites | `/v2/org/sites` | Admins | Sprint 4 POC (US 8.0.2). Choose an organization, add a site that is not in the provincial data, and see the organization's sites with "Boundary saved" or "No boundary yet". |
| Certification types | `/v2/org/certification-types` | Admins with an organization membership | Sprint 4 POC (US 9.0.4). Add a name, description, issuer and **Expiry date required**, or edit all except the name. The work party role picker lists types from the work order's organization. After an admin adds a type, reopening the scheduler shows it in the role picker. |
| Access terms editor | `/admin/access-terms` | Approved admins | In progress (US 5.0.8). Edit both terms. A save conflict or an unknown result asks for a reload. The [migration](proposed-access-terms-contract.md) must be applied with the code. |
| Site conditions (review) | `/v2/org/conditions` | Admins | Sprint 4 POC (US 10.0.3, US 10.0.5). Filter by site, severity and status. Set the severity, mark a condition reviewed, and select conditions of one site for a work order. A resolved condition shows **See the after photo** (US 11.0.4). |
| Work orders | `/v2/org/work-orders` | Admins | Sprint 4 POC (US 10.0.1, US 10.0.4, US 10.0.5). New work order form with an order type. A repair order has site, asset, what to do, where, target date, estimated hours, skills and conditions to link. A standing inspection order has site, what to do and where, and no end date. The list shows each order with its number, tasks, photos and pins. A standing order lists its inspection visits. An open repair order at an active site has a **Schedule a work party** link for admins who manage its organization (US 11.0.1). Prototype on `feat/org-work`: the admin assigns people from the People directory, edits an open order, closes it after a completion report with an after photo, reopens or deletes it, and filters the list by status and by pickup. Resolved conditions link the after photo. The assigned people show "Picked up" when they chose the order themselves and "Assigned" when an admin added them. |
| Schedule a work party | `/v2/org/work-orders/[id]/schedule` | Admins who manage the site's organization | The header shows the order number, title and site. The form takes Edmonton start and end times, meeting point, hazard briefing, roles, spot counts and certificate types. Save returns to the work order and opens the new party. |
| Volunteer work orders | `/v2/work-orders` | Approved users | Sprint 4 POC (US 11.0.1 and US 11.0.3). The **Work** tab. Open work order cards have clock controls and expandable work parties with the start, end, meeting point, briefing, roles and open spots. The site page filters the list to that site. Prototype on `feat/org-work`: a person can pick up an order that is open to everyone, several people can pick the same order, and the card names everyone on it. **Report done** takes a task checklist, a note and a required after photo. The server refuses clock-in after a report until an admin reopens the order. A completed order leaves every volunteer list. A running clock keeps the card, with **Clock out**, even after an admin removes the assignment. |
| Volunteer hours | `/v2/org/volunteer-hours` | Admins | Sprint 4 POC (US 13.0.1). Choose the dates, then select **Run report**. The report shows completed time by person and work order, with the site name. **Still clocked in** shows elapsed time separately. |
| Site conditions (report) | Site page section | Approved users | Sprint 4 POC (US 10.0.2). "Report a condition" opens a sheet with a pin and a photo. A small map shows one pin for each condition. |
| Assets | Site page section | Everyone reads. Admins add. | Sprint 4 POC (US 8.0.6). Add asset form: type, name, belongs to, ownership, lock (gates only), latitude, longitude and notes. |
| Site boundary | Site page section | Admins | Sprint 4 POC (US 8.0.3). Choose a `.geojson`, `.json` or `.kml` file, see a preview of the polygon, then Save boundary or Cancel. The main Sites map draws the saved outline with the same selection and contrast as other site boundaries. |
| Login, sign up, password reset, terms | `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/terms` | Everyone | Classic. No v2 version. |
| Access request and status | `/access-request` | Signed-in, unapproved users | Classic. US 5.0.6 supplies the OAuth form. The shared status card also appears here for existing requests and rejected accounts. Approved accounts go to `/sites`. |

In **Accounts**, each search result shows the linked **Member number** below the email
(F010h, #529). For a missing number or a failed lookup, the row shows **No member number**
or **Member number unavailable**. The number and both messages use the same secondary text
colour as the account role. The text wraps on narrow screens. Keyboard focus stays on the
account row, whose accessible name includes the member number or its message.

[PR #355](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/355) merged on November 3.
See [Go-live email controls](#go-live-email-controls-november-1-2026) for current account,
steward and report owner navigation.

The access-terms editor has two labelled text areas. It rejects empty values and keeps edits when a save is refused. When it cannot confirm a save, it asks the admin to reload before trying again. The OAuth access-request form shows the active terms; when the terms change during a request, it clears both checkboxes and shows the new terms. The email sign-up form (US 5.0.5) shows the access-request fields and the two terms, unchecked. The form directs users to add contact details on their profile after approval. Create Account stays disabled until both terms are ticked. Each missing field has its own labelled error next to the field, and the summary error uses `role="alert"`. If the terms cannot load, the form says so and stays disabled. After the first sign-in, the request form uses matching server consent to send the saved answers once.
After a failure, the form restores the draft on reload and waits for **Send access request**.
The first invalid sign-up field receives keyboard focus. Inline errors use dark red `#B91C1C`
on white (6.5:1), and the field focus ring uses dark green `#356B43` on white (6.3:1).
Changed terms clear both labelled checkboxes.

In the classic **Form Editor**, **Add Question** stays unavailable until a **Radio** or
**Checkbox** question has a choice with text. The form shows the answer option instruction when
it opens. After you type in, add or remove an option, the form announces an error if all choices
are blank. **Save Changes** needs at least one active choice and text for every active choice.
The inline error uses dark red `#B91C1C` on white (6.47:1).

### 5.2 Heuristics in the v2 and Sprint 4 screens

Web detail views use full dates such as "October 30, 2026". Compact lists use short dates such as "Oct 30, 2026". Timestamps use Edmonton time. A stored calendar date shows the same day in all time zones. Form inputs, filenames, and exports can use ISO dates.

| Heuristic | Where it shows |
|---|---|
| Visibility of system status | The active tab has `aria-current="page"`, a honey colour and a bar under the label. Loading lists show skeleton rows with a hidden "Loading" status. Saves show "Saving", a spinner, or a toast in a polite live region. The POC forms show "was added", "was saved", "Work order #N saved." or "Standing inspection order #N saved." with a status role. The boundary upload shows the polygon before it saves. The volunteer work orders page shows "Clocked in since 10:15" and the time so far while the clock runs, then "Your time was saved: 90 minutes." after a clock-out. The volunteer-hours report shows a loading message, completed total and separate running-clock list. Fresh data replaces the cached clock state and saved total. The Manage tab is current on `/v2/manage`, `/v2/org/**` and `/v2/admin/**`. |
| Match with the real world | Labels use the volunteer's words: "Report a condition", "What is the problem", "Belongs to", "On loan", "Lock missing", "Target date", "Skills needed". The steward and links appear on the site page, not in a separate admin record. |
| User control and freedom | Every sheet has a Close button, and Escape closes it. The boundary upload has Cancel, and a refused file keeps the saved boundary. The Add asset form has Cancel. Filters, search and the list or map mode are in the URL, so Back restores them. |
| H4: Consistency and standards | Primary actions use the shared green `primary-action` style (#371), including the classic sign-up and authentication retry screens. Classic account choices and view toggles use `choice-selected` for the v2 forest/birch colours and expose their state with `aria-pressed`. All v2 screens use the same page header, card, button, field and sheet components (`webapp/app/v2/_components/flows/ui.tsx`). The POC screens reuse them. Exceptions: the inspection form, the report editor, the form editor and the dashboard still open classic pages with the classic style. Cancel on the classic new-report form returns to the classic site page. Cancel in the report editor returns to the v2 page that opened it or to the classic site page. Organization sites, Site conditions and Manage work orders all go back to Organization tools. The count cards use “Total Reports” and show the scope beside the number. |
| Error prevention | Required fields say "(required)". The POC forms check the fields before they send. A work order with no site is not sent, the site field is marked and the message "Choose a site." shows. Only an unresolved condition that is not in a work order can be selected. A condition from a second site is refused with a message, because one work order covers one site. The boundary file is checked in the browser and again on the server. Delete for good shows the counts of the connected records first. A second clock-in on the same open work order returns the running entry and starts no second clock. The volunteer-hours page blocks an end date before its start, and the server also refuses an invalid or reversed range. |
| Recognition rather than recall | Pickers list the existing sites, assets and organizations. "Create work order" carries the selected conditions to the work order form. Each condition card shows its photo, severity, status and pin. A standing order shows its number and lists the inspection visits that volunteers logged on it, with the date and the category. The admin gives that number to a volunteer, who types it into "Inspection order number". |
| Flexibility and efficiency | The Sites tab switches between the list and the map. Admin tools appear on the screen of the record, so an admin does not go to a separate admin area. "Use my location" fills the latitude and longitude. |
| Aesthetic and minimalist design | Admin tools load only for admins. Each POC page has one task. The site page puts the POC sections below the steward and links. |
| Recover from errors | Load errors show the problem and "Try again". Field errors appear under the field, and the field gets `aria-invalid`. The work order form marks the site, what-to-do, target-date and hours fields this way, and moves focus to the first field with an error. Several other forms do the same (accounts, profile). A failed save keeps the values the user entered. A failed clock-out shows "The time was not saved." in a `role="alert"` and keeps the running clock on the card. |
| Help and documentation | Field hints explain the input, for example "For land that is not in the provincial data." and "Separate skills with commas". Settings has Contact us and Terms and conditions. There is no in-app help for the POC screens. The user guide is in the [User Guide](user-guide/index.md). |

**Consistency and visibility (November 11, 2026).** The v2 focus rule gives all controls the same two-band indicator. The boundary file label shows the keyboard focus of its hidden input. Field hints and control borders have enough contrast in both themes. The file picker keeps one Tab stop. Search and sort fields show the ring on their outer label, so it follows the control shape. Clear search keeps a separate focus stop and ring. The Sites control row has 4px of space above and below the controls to prevent ring clipping.

The work order form announces the first load of the conditions with a status message. A cached list stays on
screen while it refreshes, and **Save work order** stays disabled until the refresh ends. If the server refuses a
selected condition, the list reloads so the message and the unavailable selections match it. After **Remove
unavailable selections**, focus moves to **Save work order**. A read error uses the shared
alert and **Try again** button. Unavailable selections have a text alert that names the
condition numbers. **Try again** and **Remove unavailable selections** are native buttons
that work with Tab, Enter and Space. The form uses the shared text and focus colors in both
themes. The messages identify each state in text and keep the rest of the draft in place.

For F023, the labelled search input and organization links use the v2 keyboard focus ring.
The name field receives focus when editing starts. Errors use the shared high-contrast field style
and describe the issue in text. **Remove organization** opens the shared confirmation sheet with
focus on **Cancel**. It explains why a linked site blocks removal, and shows server refusals in
text. Cancelling the confirmation returns focus to its button.

For US 11.0.1, the form shows the work order number, title and site so the admin can identify the
order while scheduling. The form keeps its values after an error and marks the first field that
needs a change. A save shows a confirmation on the work order. Volunteers can expand each party
on its order card and read the date, times and open spots with the same labels the admin used.
Before the work party table is available, the order cards show their existing actions and the
admin schedule link is hidden.
For [#677](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/677), **Work orders** explains
why the schedule link is missing when the list shows an open repair order and the app confirms the
login has no organization membership. The hint has a status role and adds no keyboard stop. Text
contrast is 5.00:1 in day mode (`#5B6B61` on `#F4F1E8`) and 7.77:1 in night mode (`#A9BFA3` on
`#122A1C`), above the 4.5:1 minimum for normal text. Browser and screen-reader checks are pending.

The two classic site lists count all non-archived reports. This includes inactive reports and reports without a site. The admin dashboard counts active, unarchived SIRs. Site details count active, non-archived reports for that site. The classic Reports page lists active, non-archived reports across all sites. The v2 Reports page also requires each report to have a visible site. The scope text uses the same colours as other secondary text and is visible without a mouse.

#### Report archive reason (F019a, Sprint 5)

![Archived reports](images/user-guide/screen-reference/reports-archived.jpg)

* **Recognition and consistency:** both report archive dialogs label the text area **Reason for
  archive (optional)**. It accepts multiple lines and has a 2,000-character limit.
* **Visible state and recovery:** the dialog shows the counts of answers and photos that will be
  kept. During save, the field and confirmation are disabled. A failure keeps the text for retry.
  Cancel and a new archive start with an empty field. No reason is required to continue.
* **Record details:** approved Admins can read the saved reason, author and archive time in both
  Archived reports views. The reason is plain text. An archive without a reason has no empty block.

The [test mapping](traceability-matrix.md#f019a-optional-report-archive-reason) records success,
failure and access checks. Browser checks and Frank's retest remain pending.

#### Report list controls (H7)

![Your reports](images/user-guide/screen-reference/reports-yours.jpg)

More states: [all reports](images/user-guide/screen-reference/reports-all.jpg).

Classic and v2 show up to 20 reports per page. The all-reports views have site and steward name
filters. The site detail views have a fixed site and a steward name filter. All four views have
inclusive inspection date limits and newest or oldest sort. Previous and Next move between pages.
The result count and page position are visible. While a filter updates, the last page and count
stay visible, the status says “Updating reports”, and the page buttons are unavailable.
Loading, empty results and failures have text.

If a search matches too many people or sites, the alert asks for a more specific name (H9).
Continue typing in the same field to reload the list. The alert uses the existing error surface
and leaves focus on the current control.

The URL keeps the page and controls for reload and sharing. A filter or sort change returns to
page one. A classic report link opens the named report on its site, including when the report is
older than the first page. By question and PDF selection use the full site history.

Tab moves through the labelled search, date and sort controls and the page buttons. Enter or
Space activates a page button. At a boundary the button has an unavailable state and retains
focus. A status region announces the page and result count. The fields and buttons have a
visible focus outline. The controls use dark green text on white in classic and the ink and
surface colours in v2. The text and field borders meet WCAG AA contrast in both v2 themes.

The classic and v2 permanent delete dialogs use separate headings for records to delete and records to keep. Confirmation is disabled until all counts load. A load failure displays an alert. The headings and labels explain the effect without relying on colour. The classic dialog uses dark red text on pale red for records to delete and dark gray text on pale gray for records to keep. The v2 dialog uses dark text on the recessed surface for both lists. Use Tab to reach the dialog buttons and Enter to activate a button. In the classic dialog, Tab can move focus to the Connected records region for scrolling. A screen reader announces the region name. In v2, focus starts on Cancel and Escape closes the dialog while no delete is in progress.

#### Report edit action (#373)

**H4 consistency and standards.** The classic site pages, V2 report page and V2 admin Manage
menu all use **Edit report**. The button name matches the visible label. The
classic tooltips repeat the label. The V2 admin menu gives its hint as an accessible description.

**Keyboard.** Tab reaches each edit button. Enter or Space opens the editor. In the V2 admin
menu, open **Manage** first. Each activation of a V2 edit button opens the editor. The admin
menu closes before navigation and can open again after Back. Jest checks Tab order, repeat
activation and the return path. A browser Back check is pending.

**Contrast.** The classic steward label has a text contrast of 9.66:1 at rest and 8.87:1 on
hover. The classic admin label on an active report has 12.91:1 at rest and 6.30:1 on hover.
V2 labels have at least 11.03:1 in the day and night themes. These pairs meet the 4.5:1 text
threshold. The inactive classic admin card uses 70% opacity. Its edit label on hover has about
3.3:1, which is below the threshold. The figures use the existing colour values and card opacity.

#### Admin account verification email (#502)

If the mail service times out after account creation, the message confirms the account was added
and asks the admin to have the recipient check their inbox and spam folder. The v2 toast uses
a polite live region and birch text on canopy (13.54:1). Focus returns to **Add person** when
the form closes. The classic page reports the result in the browser alert.

The classic **Add New User** modal shows the six-character password minimum beside the labelled
required field. **Save Changes** leaves the modal open and uses the browser alert to explain a
missing, short or whitespace-only initial password (H5, error prevention). The field uses the
existing contrast and keyboard position.

#### Activity points (US 1.0.5)

- **Visibility of system status.** The total has a visible points label. A profile with no points
  shows zero and explains how to earn points. A failed profile read shows the retry message.
- **Recognition rather than recall.** Each recent entry shows what earned the points, the site,
  the date when available and the amount. The section explains the point rules.
- **Keyboard and screen readers.** The section has a heading, a labelled list and no focus stops.
  The Tab order stays the same. Screen readers can read the list in order.
- **Contrast.** On the light card (`#FBFAF5`), point values (`#122A1C`) have a contrast of
  14.63:1 and secondary text (`#5B6B61`) has 5.40:1. On the night card (`#1B3A2A`), these
  ratios are 11.03:1 (`#F4F1E8`) and 6.33:1 (`#A9BFA3`). The amounts use text and a plus sign.

#### 5.2.0 Access-request review (US 5.0.7)

Both account pages show pending, approved and rejected as separate states: the v2 page has a fifth count, Rejected, that also works as a filter, and the classic page has a Rejected Users filter and a red Rejected badge. A waiting row shows the applicant's name and reason under the email. Opening an account shows an "Access request" region (a labelled `section`) with the name, email, phone and other details when given, the reason, the request date, the accepted terms version and date (Edmonton time), both accepted terms, and the decision with the admin and time. The classic modal has a third approval button, Rejected. A failed decision shows its error and reloads the list, so the page never keeps a state that was not saved. A failed list load shows an alert with a Try again button.

Contrast (WCAG 2.1 AA needs 4.5:1 for text): the classic red badge, the selected **Rejected Users** filter and the
selected **Rejected** button use white on `#B91C1C`, 6.47:1. The unselected **Rejected** button text (`#254431`) on
`#F7F2EA` is 9.66:1, and the unselected filter text on white is 10.77:1. On the v2 page, a count (`#122A1C`) on the
card (`#FBFAF5`) is 14.63:1 and its label (`#5B6B61`) is 5.40:1; on the selected count (`#EBE7DA`) the label is
4.56:1. The v2 **Rejected** row label (`#9A5A2B`) on the card is 5.19:1. The state is also in text (Rejected, Waiting
for approval, a check or cross mark), so colour is never the only cue.

Keyboard: on the v2 page, Tab goes from Back to settings to **Search by email**, then to the five counts in the order
People, Waiting, Approved, Rejected, Admins. Each count is a button with `aria-pressed`. Then Tab reaches the account
rows and their Approve buttons. In the classic Filter dialog, Tab reaches Pending Approvals, Approved Users, Rejected
Users, then the role and sort choices. In the classic Edit account modal, the decision buttons are Approved, Pending,
Rejected, in that order.

The **Delete account** confirmation lists the records the account loses, including volunteer hours.
The warning uses the existing dialog text style, and focus starts on **Cancel** (H5, error
prevention). The classic confirmation uses the same warning in the browser prompt.

#### 5.2.1 Access-request form and status (US 5.0.6, US 5.0.9)

**PR #508 test review follow-up (November 17).** Status-isolation checks now use two real
local request fixtures with opposite statuses. The signed-out browser check expects the existing
login redirect. These are test corrections; no status copy, layout, contrast, keyboard behavior
or application access rule changes. Browser execution remains pending.

The November 17 test follow-up in [PR #508](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/508)
adds browser AT1–AT7 for status text, refresh, approval, caller isolation, private review fields,
sign-out and onboarding bypass. The current Sprint 4 design remains unchanged. The cases are
written, not run; they do not establish new visual, contrast or keyboard acceptance results.


| Heuristic | Where it shows |
|---|---|
| Visibility of system status | The submit button says "Sending your request..." while it waits. The status card names the state and shows the request date. **Check status** shows **Checking status…** while it waits. The status text uses a polite live region. |
| Match with the real world | The form says "Signed in with Google" or "Signed in with Microsoft" and uses the label "Reason for access". A note explains that the profile holds the phone number, emergency contacts and social media links after approval (F005, #474). |
| Error prevention | The browser and the API both require the full name, the reason and both terms. Other details says "(optional)". The email is read-only and comes from the account. There is no phone field, so no one enters a phone number twice. |
| Recognition rather than recall | The full name and email come from the provider. Both terms show in full, with a link to the Terms and Conditions. The note says where to add contact details later, so the applicant does not look for them on this form. |
| Recover from errors | A `role="alert"` summary and a message under each field. Focus moves to the first invalid field. A server error keeps the entered values. A saved draft returns after a reload. A failed status read shows an error and a retry action. |

On **Create Account**, Tab reaches **Terms and Conditions** and Enter opens the full terms in a
new tab. Anyone can read the page. The link uses the form's existing green text on its light
surface. The browser check is pending. [#675](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/675)

Use Tab to reach **Check status** and **Sign out** in that order. Use Enter or Space to select
either button. Both have a visible green focus outline. White text on the dark green button
(`#254431`) and dark green text on white have a contrast of 10.77:1. Status headings name the
state in text so the color and icon are supplemental.

The waiting views tell applicants to sign in again later. The status card also offers **Check
status** while the applicant is signed in. The next step is plain text. [#674](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/674)

In **Edit account**, **Rejected** uses the same switch as **Approved** and follows it in the
Tab order. Turn on either switch with Enter or Space. The other switch turns off. **Save account**
applies the decision. On your own account, **Approved** is disabled and its hint explains why
(H5, error prevention). The disabled switch is outside the Tab order. The switch and hint use
the existing account form contrast and focus styles.

The classic editor disables **Pending** and **Rejected** for the signed-in admin's own account.
Plain text below the buttons explains the restriction.

**Open person profile** in the account sheet is a link in the Tab order after the email field.
It opens the editable person sheet at `/v2/admin/people?person=[id]` (#528). An account with
no linked person shows "This account has no linked person." as plain text, so the admin cannot
open another person by mistake. The profile link changes no field, so the account approval and
membership status stay separate. F010 (#475).

The registration note is plain text, not a control, so it adds no focus stop. Its text is
`#1E2520` on `#F7F2EA` (14.06:1), and the existing hint text is `#5B655D` on `#F7F2EA` (5.44:1).

#### 5.2.2 Work order assignment, pickup and completion (`feat/org-work` prototype)

The admin work order page has a **Status** filter (All, Open, Completed) and a **Pickup** filter (All, Picked up, Not picked up). "Picked up" counts a person who chose the order themselves; an admin assignment does not count. **Assign people** searches the admin People directory by name, member number or login email, so it finds people outside the members roster. **Edit work order** changes the title, where, target date, hours, skills and asset while the order is open; the site, order type and linked tasks do not change. **Confirm and close** needs a completion report with a stored after photo and every linked task checked; it closes the order in one transaction, marks its linked conditions resolved with that photo, and leaves it in the Completed filter. **Delete for good** hides a completed order; its recorded volunteer hours stay in the reports.

On the Work tab, **Pick up this order** adds the caller to an order that is open to everyone. Several people can pick the same order, and the card names everyone on it. After a pick, **Report done** opens a task checklist, a note and a required after photo. The server refuses clock-in after a report until an admin reopens the order. A completed order is hidden from every volunteer, including the assigned people. A volunteer who still has a running clock keeps the card and its **Clock out** button after an admin removes the assignment.

**Confirm and close** opens a confirmation that names the order and states the number of assigned
people who have yet to report (#684). Focus starts on **Cancel**, and Escape cancels the dialog.
The dialog announces its description, keeps the error visible on a refused close and reuses the
existing confirmation colours.

* **Heuristics:** the filter chips show the current choice with `aria-pressed`. An order shows who picked it or was assigned to it, so a volunteer knows that someone else is on the same work. A completion report needs an after photo and shows the note, the tasks and the photo before the admin closes the order. A resolved condition shows **See the after photo**, so the proof stays with the task. A failed close names the people who are still clocked in, the unchecked tasks or the missing photo.
* **Contrast:** the filter chips use the shared `chip` style. Secondary text uses `#5B655D` on white (6.06:1), and headings use `#254431` (10.77:1). The completed badge reuses the existing status colours.
* **Keyboard:** the filter chips are native buttons in reading order. **Assign people**, **Edit work order**, **Confirm and close**, **Reopen** and **Delete for good** are native buttons, and the sheets contain focus and close with Escape. The assign list is a list of buttons with `aria-pressed`, and the report-done checkboxes are native inputs. The after-photo control is a file input inside a button-styled label, so Tab reaches it and Enter opens the picker. **See the after photo** is a native link on the condition text, so Tab reaches it and Enter opens the photo.

#### US 7.0.3 Admin dashboard summary

The existing overview stays above the new date-filtered summary. It keeps Total Reports,
Image Gallery, Last Record, Naturalness Distribution and Top 5 Sites. The Total Reports card
says "Active, unarchived SIRs" below its count. Overview report statistics cover all dates.
Last Record uses the creation timestamp of the latest active SIR;
Last Active SIR in the summary uses the inspection date. A date range with no reports does not
hide or clear the overview. Each overview chart has a table with the same counts. The Image
Gallery link uses a solid green focus ring and stays in the keyboard reading order.

* **Heuristics:** The date filter and all four distributions stay in one dashboard section. Report
  labels or their descriptions say "Active SIR" so an Admin does not confuse the figures with archived or inactive
  records. Invalid date order gives an alert and keeps the current figures. Empty results give an
  explicit message instead of an empty chart.
* **Contrast:** Headings use `#254431` on white (10.77:1), secondary labels use `#5B655D` on white
  (6.06:1), and primary controls use white on `#356B43` (6.30:1). Date-field borders use `#356B43`
  on white (6.30:1). The tables give every chart value as text, so colour is not the only source of
  information.
* **Keyboard:** From date, To date, Apply date range and Clear dates are native controls in reading
  order. The date controls use a solid `#356B43` focus ring with an offset. The four distributions
  are semantic tables. Buttons use the existing visible focus ring, and the error has `role="alert"`.

#### #524 Dashboard breakdown and reports on inactive sites

Under its count, the classic Dashboard Total Reports card says how many reports are on inactive
sites and how many have no current site (an archived site or no site). It then says what Reports >
All shows, and links **Show reports on inactive sites** to `/v2/reports?who=all&inactiveSites=1`.
On v2 Reports > All, an Admin sees the checkbox **Include reports on inactive sites** under the
filters. Each added row has an **Inactive site** chip after the date, number and person. A steward
does not see the checkbox, and the server ignores the flag for a steward. **Clear filters** also
clears the checkbox.

* **Heuristics:** Visibility of system status: the Dashboard explains why its total and Reports >
  All differ, and the checkbox state is in the URL, so a reload or a shared link keeps it. Match with
  the real world: the text says "inactive sites" and "no current site", not database fields.
  Recognition rather than recall: the **Inactive site** chip marks the added rows, so an Admin does
  not have to remember which sites are inactive. User control and freedom: the box unticks, and
  **Clear filters** returns the list to the default scope.
* **Contrast:** Dashboard breakdown text `#5B655D` on white is 6.06:1, and the link `#254431` on white
  is 10.77:1. The link is underlined, so colour is not the only cue. The checkbox label uses `--ink`
  on `--bg`: canopy `#122A1C` on birch `#F4F1E8` by day and birch on canopy at night, 13.54:1. The chip
  is the existing warning `Tag`: st-due-ink `#8A6210` on surface `#FBFAF5` is 5.24:1 by day, and honey
  `#E9B44C` on forest `#1B3A2A` is 6.59:1 at night. The chip keeps its own surface background, so the
  row hover colour (birch-2, where st-due-ink would be 4.43:1) does not change its contrast. The honey
  border is decorative (1.81:1); the word "Inactive site" carries the meaning.
* **Keyboard:** On the Dashboard, Tab reaches **Show reports on inactive sites** after the Total
  Reports card, and Enter follows it. The link has the global `#356B43` focus outline (6.30:1 on
  white). On Reports > All, the checkbox is a native input inside its label. Tab reaches it after the
  filter fields and before the page buttons, and Space toggles it. It has the v2 two-band focus ring.
  The chip is text inside the row link and adds no tab stop. Jest checks the checkbox, Clear filters
  and the chip; a browser keyboard pass is pending.

#### 5.2.2 API tokens (US 6.0.2)

![API tokens](images/user-guide/screen-reference/manage-api-tokens.jpg)

| Heuristic | Where it shows |
|---|---|
| Visibility of system status | The new token appears at once in a polite live region. Its Copy button changes to "Copied". The list shows Active, Expired or Revoked as text, the expiry date and the last-used time. A token that no one used says "Never used". Loading shows skeleton rows. |
| Match with the real world | "Name" is the group that gets the token. "Expires on" is a calendar date. The sub-line says "Read-only data access for outside groups". |
| User control and freedom | Revoke asks first in a dialog that starts on Cancel. Escape and Close also cancel it. |
| Error prevention | The date field has a minimum of tomorrow and a maximum of one year, and starts at 90 days. The name field stops at 100 characters and shows a counter. Only an active token has a Revoke button. A Steward does not see the form or the list, and the server refuses the request as well. |
| Recognition rather than recall | A note beside the token says that it is shown once and that SAPAA does not keep a copy. The name of the token is in the Revoke button label and in the dialog title. |
| Recover from errors | A missing name or a date outside the range shows a message under the field and moves focus to it. A server refusal shows in a `role="alert"` line and keeps what was typed. A failed revoke shows in the dialog and the row stays Active. If the browser blocks Copy, a message says to select the token by hand. |
| Minimalist design | One form and one list. There is no edit of a token: a user revokes it and creates another. |

#### 5.2.3 PDF export and data quality fixes (Frank's F006a, F011, F013)

| Heuristic | Where it shows |
|---|---|
| Visibility of system status | "Select Inspections" labels each report with its inspection date, the same date the export filters on, so the list and the count agree. "No inspections match this date range." shows only for a one-site export, where the dialog has the reports. For #366, `showModal()` opens a native `<dialog>` in the browser's top layer, above the Site header, Photos / Map / Directions panel and tab bar. The page behind the dialog is inert. |
| Match with the real world | The button says "Leave out personal details". It clears the questions that ask for a name, email, phone, emergency details or non-public details, inactive questions too. |
| User control and freedom | The button only clears check boxes. The admin sees which questions it cleared and can tick any of them again before the export. For #366, the dialog panel uses up to 90% of the dynamic viewport height. The options scroll within the panel. If the header and footer need more room, the full panel also scrolls. The footer buttons stack below 640 pixels. Colours and action styles use the shared theme tokens. A failed export keeps the dialog open for retry. |
| Error prevention | If the question list cannot be read, the button does not appear and the dialog says "Personal details could not be checked. Close the export and try again.", so no PDF goes out with personal details by mistake. |
| Recognition rather than recall | Each row in Manage → Data quality is a link to that report. A disabled report, or a report of an inactive site, opens with the admin-only `includeInactive` read. |
| Keyboard | Buttons and report links are reached with Tab and used with Enter or Space. For #366, the native modal keeps focus inside the dialog. With export enabled, Tab moves from the last body control to Cancel, then Export PDF. Shift+Tab moves in reverse order. Enter or Space activates the focused button. Escape closes the dialog unless a request is in progress, when Close, Cancel and Export PDF are also disabled. Closing returns focus to the opening control. The dialog has a title and a labelled Close button. Component tests cover opening, closing, a queued close event under React Strict Mode, reopening after a native close during a request, and footer keyboard use after an export error. All 7 local Cypress tests passed on November 11, 2026, before the Strict Mode fix. The rerun is pending. |
| Contrast | Changed #366 colour classes use `globals.css` values. White on the Export PDF button (`--brand-primary`) has a contrast ratio of 6.30:1. Cancel text (`#5B655D`) on white has a ratio of 6.06:1. |

#### F006 site and export controls (#359)

The PDF dialog opens above the page and uses one scroll area from title to actions. At narrow
widths the quick options and date fields stack. Tab moves between controls in the dialog. Escape
closes it before export starts, and focus returns to the site controls. The title and close icon
use white on forest green. Selection controls use forest green on the light panel.

In Add Site, leaving **Site name** with Tab checks for similar names. The warning stays with the
current value. A late result for an earlier value cannot insert a warning and move the fields.

The inspection count and pressed state show which reports will export. **Deselect all** clears
the selection, and the empty-state message explains why export is disabled. The county field
uses a labelled native select. The About this area fields have visible labels and use the same
high contrast form colours as the other site fields. A save error is announced and keeps the
draft available for correction. These controls support system keyboard navigation. A blank new
site uses the bundled content or default SAPAA card. An edit saves About this area only when
its content changes.

The name field in the add and edit forms accepts up to 200 characters when you type or paste.
The existing labels, contrast and keyboard controls stay in use. A rejected name keeps the
form open so you can correct it.

#### F006b link editor (#477)

The **Links and visibility** sheet stays open on an outside click. **Cancel**, **Close**, and
Escape ask for confirmation when a URL or visibility setting has changed. The confirmation
stays in the same sheet and focuses **Keep editing** first. Escape from the confirmation
returns to editing. Saving or confirming discard returns focus to **Manage**.

The footer keeps **Cancel** and **Save site page** within reach at narrow widths. While a save
is pending, the form shows its status and blocks dismissal. A refused save uses the existing
error text colour and an alert, so the error is available without relying on colour. The
confirmation buttons use the existing form colours and focus indicator.

For #412, reopening the sheet after a save loads the saved settings before the edit controls
appear. The switches show the saved visibility in text, use the form's high-contrast colours,
and support activation with Space. After a save, keyboard focus returns to **Manage**.

#### 5.2.4 People page (US 1.0.7)

**Purpose.** An admin keeps one person record for each volunteer (Frank's F016). The design is in
[Person Management](person-management.md). The steps are in the
[Admin guide](user-guide/admin.md#4-people-and-member-numbers).

![People directory](images/user-guide/screen-reference/manage-people.jpg)

**Layout.** The page uses the v2 page header with a back link to Settings. Under it are the search
field ("Search by name, email or member number"), the **Possible duplicates** list (shown only
when there is a pair), and the **Everyone** list with a **Show merged** switch. Each row shows the
name, the member number and the logins. Selecting a row opens the person sheet:

* A details list: Member number, Contact email, Reports, Activity points, Steward of, Skills, Focus
  areas, and Merged from when other people were merged into this one.
* **Logins**: each email with a Primary tag on the main login, Approved or Waiting for approval,
  the role and the last sign-in. **Move to a new person** shows when the person has two or more
  logins.
* Two actions: **Merge another person into this one** and **Give reports by typed email**.
* **History**: each change with the admin email, the date, the reason, and **Undo** when it can
  be undone.

A merged person opens read-only, with "Merged into" and the kept person.

**Merge confirmation.** The merge is the riskiest action, so it asks for three things before
**Merge** is enabled:

1. The admin picks the other person in a search sheet ("Find the other person").
2. The dialog "Merge X into Y?" lists what moves from X: logins (with each email), reports, steward
   sites and activity points. It says that skills and focus areas are added, and that the contact
   email moves only if Y has none. **Keep X instead** swaps the two.
3. A **Reason** (required, up to 500 characters, with a counter) and **Type MERGE to confirm**.

Since November 9 the merge dialog also has **Choose the details to keep** (see the Frank's answers
additions below), and only a Super-User sees **Merge**.

Moving a login asks for the new person's name and a reason. Giving reports asks the admin to
**Check** the email first, shows how many reports match, then asks for a reason. The button says
"Give 3 reports", so the number is visible on the button. Undo asks for a reason.

**Member number on the profile.** The user's own profile (**You**) shows "SAPAA member number"
and the number under the name. It is shown only to the owner. Admins see all numbers on the People
page.

| Heuristic | Where it shows |
|---|---|
| Visibility of system status | A toast confirms each change, for example "X merged into Y." and "Change undone." Loading shows skeleton rows with a label. The Check step shows "3 reports have this email and no account." in a `role="status"` before anything changes. |
| Match with the real world | The words are "person", "login", "member number", "merge" and "move to a new person", not database terms. The help text says that a father and son can share a name. |
| User control and freedom | Every change can be undone from History. Merged people are kept and can be shown with Show merged. Each sheet and dialog has Close and Cancel. |
| Consistency and standards | The page reuses the v2 header, search field, card list, sheet, field and confirm dialog of the Accounts page. |
| Error prevention | The app never merges on its own. A merge needs a reason and the typed word MERGE. The dialog shows what will move first. Move to a new person only shows when there are two or more logins. Give reports shows the count before the admin confirms. The server checks every rule again. |
| Recognition rather than recall | Search accepts a name, an email or a member number. The merge dialog lists the emails that move. Duplicate pairs show why they were paired ("Same name", "Same contact email"). |
| Recover from errors | A refused change shows the server message, for example "A later change to these people must be undone first." The entered reason stays. Load errors show "Try again". |
| Help and documentation | The Possible duplicates list says that the app only suggests and that two people can share a name. Each action has a one-line hint. |

**Project 2b additions (F016).** The requirements are in
[Person Management](person-management.md#project-2b-requirements-f016).

* **Page header.** **New person** and **Export roster CSV** buttons. Filters under the search:
  type (Individual, Household, Organization), membership state, and **No login**.
* **Rows.** Each row has a type icon with a text badge, and a membership state chip: Current, Due
  soon, Overdue, Waived, Lifetime or No membership.
* **New person sheet.** Type picker (three labelled radio cards), name, optional email and reason.
  The help says "Use this for someone who will never sign in, for example a member who moved away
  or died." When the name or email matches, a **Possible matches** list shows before **Create**,
  with a link to open each match.
* **Tabbed person sheet.**
    * **Overview**: the member card (number, type, membership chip) and counts of reports
      (including credited reports), steward sites, points and terms acceptances.
    * **Profile**: names, pronouns, preferred login, an emails list and a phones list (each with
      one Primary), address, a nearest leap year select, a biography with a 500-character
      counter, photo upload and remove, and the emergency contact.
    * **Membership**: type, **Membership expires** (was "next pay date") or **Waived**, and the
      terms acceptances by year with **Record acceptance**.
    * **Logins & access**: the logins with Approved or Waiting for approval and the role, and the
      SIR role derived from them.
    * **Branches**: Branched from, the branches, and **Branch a new Person** with a login picker.
    * **History**: as before.
* **Give reports by typed name** sits next to **Give reports by typed email** and has the same
  Check, count and reason steps.

| Heuristic | Where it shows (Project 2b) |
|---|---|
| Visibility of system status | Each row shows the membership state chip. The Overview tab counts what hangs on the person. A toast confirms each save, for example "Membership saved." |
| Match with the real world | The words are "household", "organization", "branch", "next pay", "waived" and "terms", as in the client's requirements. |
| User control and freedom | A branch can be undone from History. Each tab saves on its own, and Cancel drops the unsaved changes of that tab. |
| Consistency and standards | The new sheets reuse the v2 sheet, field, chip and confirm dialog. Give reports by typed name looks like the email version. |
| Error prevention | New person shows the possible matches before Create. The biography counter stops at 500. The leap year is a select, so a year that is not a leap year cannot be typed. Only one email and one phone can be Primary. The server checks every rule again. |
| Recognition rather than recall | Type icons always have a text label. The login picker of Branch lists each email. |
| Recover from errors | A refused save shows the server message next to the tab and keeps the typed values. |
| Help and documentation | Each tab has a one-line hint. The admin steps are in the [Admin guide](user-guide/admin.md#4-people-and-member-numbers). |

**Membership administration additions.** The steps are in the
[Admin guide](user-guide/admin.md#5-membership-settings).

* **Membership settings** (`/v2/admin/membership`). The v2 page header with a back link to
  Settings and a **People** link, and three tabs:
    * **Levels**: each level shows a colour swatch, the name, the renewal ("Renews every year",
      "Never expires"), the grace days, the member count and tags (Needs approval, In the roster or
      Not in the roster, Inactive). **Move up** and **Move down** buttons change the order. The level
      sheet has a live preview chip, the name, a code made from the name (locked after Save), a
      description, a colour picker, **Never expires**, renewal months, grace days, and the switches
      **Needs approval**, **Shown in the members roster** and **Active**. Delete of a level in use
      says how many people have it and asks to make it inactive instead.
    * **Custom fields**: the fields are grouped by who sees them (Admin only, The person and
      admins, Every member), with tags for the type, Required, Member can edit, applies-to and
      Archived. The field sheet has a live preview of the input, the label, a key made from the
      label, help text, the type of answer, options for a choice field, **Who sees it**,
      **Required**, **Members can edit it** and **Applies to**. **Show archived fields** shows the
      archived ones with **Restore**.
    * **Groups**: each group shows the kind icon and name, the member count, and Hidden from
      members or Archived. **Members** opens a sheet to find a person, add them with a role, change a
      role or remove them. Hidden for 2026 (see below).
* **People page.** The header has **Membership settings** next to **New person**. Above the list,
  **Membership at a glance** has six tiles (Active members, Due soon, Overdue, Lapsed, New this
  month, No terms this year), a **By level** bar with a legend, and **Renewal follow-up** with a
  Due soon and Lapsed switch, the list and **Copy emails**. The filters add level and group, and
  **Active (current, due soon, overdue, lifetime or waived)**, the same states that the **Active
  members** tile counts. **Saved views** saves the filters under a name in this browser.
  **Select** turns the rows into checkboxes and shows a sticky action bar: Set level, Renew, Add to
  group, Remove from group, Record terms and **Export selected**. **Import CSV** opens a four-step sheet (Choose
  a file, Match the columns, Check the rows, Import finished). In Check the rows, a row that
  matches more than one person has no person chosen: **Update** shows a **Choose the person** list,
  and **Import** stays off until each such row has a person ("Choose the person to update for row
  N."). An email that another row of the file also has is a warning ("Same email as row N in this
  file. Check that they are different people."), not an error, so the row can still be imported.
  **Export all** exports every person.
* **Person sheet.** A **Notes** tab (admin notes, pinned first). The Membership tab picks the
  level from the admin-defined list, shows the level chip, **Member since** and **Level changed**,
  and has **Renew**. The Profile tab ends with **More details**, the custom fields by type.
  Overview lists the groups.
* **You and the roster.** The membership card shows the level chip, the groups with roles and
  Member since. Edit my details has **More details** with the member-editable fields. Roster cards
  show the level, the groups and the roster fields; group chips above the grid filter it.
* **Person label.** GPX tracks, site conditions, the priority "Scored by" line and History name
  the Person as "Name · SAPAA-000123" instead of a login email. When the actor's login has no
  person, History says "Someone without a person record" and never shows the login email.

Level colours never carry text. A level chip has a colour dot and a tinted border, and the name
is in canopy ink on the surface colour with a 12% tint of the level colour. Computed on November 8,
2026, canopy on the six tints is 11.79:1 (forest) to 13.70:1 (honey), all Pass. The colour is only
a second sign next to the name. The membership state chips still sit on surface, not on birch-2
(section 5.3).

| Heuristic | Where it shows (membership administration) |
|---|---|
| Visibility of system status | The dashboard tiles give the counts, and a pressed tile shows as pressed and filters the list. Select mode shows "N people selected". A toast confirms each save, for example "Note added." and "Details saved." The import shows "Step 2 of 4". |
| Match with the real world | The words are "level", "renew", "grace period", "lapsed", "committee", "role" and "member since". A code and a key are made from the name, so an admin does not invent one. |
| User control and freedom | Fields and groups are archived, not deleted, and can be restored. A bulk action and an import show what will happen before it runs, and each import row can be skipped. Every sheet has Close and Cancel. |
| Consistency and standards | The new screens reuse the v2 header, tab bar, sheet, field, toggle, chip, empty state and error state. Settings tabs work like the person sheet tabs. |
| Error prevention | A level in use cannot be deleted. The import checks every row and lists likely duplicates before anything is written, and refuses a file over 2 MB or 2000 rows. A choice field needs at least one option. Members can edit it is off until a field is visible to the person. The server checks every rule again. |
| Recognition rather than recall | The import detects columns from their headers and tags them Detected. The level and field sheets show a live preview. Saved views keep a set of filters by name. |
| Recover from errors | A bulk action lists each person that could not change, with the reason, and keeps the dialog open. A failed import lists the rows that failed. A refused clipboard says to copy the emails by hand. Load errors show "Try again". |
| Help and documentation | Each tab and each switch has a one-line hint, for example "Days after the due date before it lapses." The admin steps are in the [Admin guide](user-guide/admin.md#5-membership-settings). |

**Frank's answers additions (November 9, 2026).** The answers are in
[Person Management](person-management.md#franks-answers-november-9-2026). The steps are in the
[Admin guide](user-guide/admin.md#4-people-and-member-numbers).

* **Merge: choose the details to keep.** After the admin picks the other person, the merge dialog
  compares the two records ("Comparing the two records"). For each group of details where both
  have a value and the values differ (name, pronouns, preferred sign-in, contact email, address,
  biography, photo, emergency contact, membership, nearest leap year, type), a fieldset shows two
  radio cards side by side: the kept record's value and the merged-in value. The kept record is
  picked by default. **Keep all of X** and **Take all of Y** set every row at once. When nothing
  differs, the dialog says so. **Merge** stays disabled until the comparison has loaded. A failed
  comparison shows **Compare again**.
* **Super-User.** The People list marks a Super-User with a badge. The **Logins & access** tab
  shows the SIR-SAPAA role as Member, Administrator or Super-User, and a **Super-User** section with
  **Make Super-User** or **Remove Super-User** and a reason. The section shows only to a
  Super-User, or to any admin while there is no Super-User ("No one is a Super-User yet, so any
  administrator can make the first one."). An admin who is not a Super-User sees "Only a
  Super-User can merge people." instead of **Merge**, and no **Undo** on a merge in History.
* **Membership expires.** The Membership tab says **Membership expires** with a date picker
  ("Pick any date, for example a board-approved pro bono extension."), the **Waived** switch, and
  an optional **Reason** once something changed. History lists "Changed the membership" with the
  old and new values and no **Undo**. **Renew** names its date, for example "Renew to Dec 31,
  2027", and a hint explains the calendar-year rule. A level that never expires has no Renew.
* **Levels.** The level sheet has **When it ends**: **Calendar year** ("Every membership ends on
  Dec 31."), **Every N months** or **Never expires**. The level list says "Ends every Dec 31". The
  level picker on the Membership tab groups GoA staff and Invited guest under **GoA and Guest**.
* **Pending.** A person on a level that needs approval shows a **Pending** chip. The dashboard has
  a **Pending approval** tile, and the follow-up list has a **Pending** tab ("No one is waiting for
  approval." when empty). The Membership tab shows a Pending panel with an optional **Note** and
  **Approve membership**. A refusal, for example "Record this year's terms before approving.",
  shows inline.
* **Other option.** The field sheet has **Let people answer "Other"** for a single or multiple
  choice field, and the live preview follows it. Where the field is filled in (person sheet, Edit
  my details), **Other** is a checkbox or a choice with a text box (up to 80 characters). The roster
  shows the answer in words.
* **Roster contact.** The roster cards always show the email and phone, or "No email or phone on
  file". The admin Profile tab and Edit my details have no sharing switch.
* **Profile incomplete.** A row with a missing required detail has a **Profile incomplete** chip.
  The filters have a **Profile incomplete** button, and the dashboard a tile. The person sheet
  shows a **Profile incomplete** panel with "Missing: ..." and **Open Profile** and **Open
  Membership**. On **You**, a banner says "Your profile is missing: ..." with **Edit my details**.
* **Groups hidden for 2026.** While `GROUPS_ENABLED` is false, Membership settings has no Groups
  tab, and People has no group filter, no group bulk actions and no groups on the person sheet.
  **You** and the roster show no groups.
* **Import.** The column targets add **Area or organization**, **Comment (saved as a private
  note)** and **Membership year YYYY**. A column named like a year (2025, 2026) is detected as that
  year. Each row of **Check the rows** lists its effects, for example the level, the expiry date
  and the notes it adds.

| Heuristic | Where it shows (Frank's answers) |
|---|---|
| Visibility of system status | The Pending and Profile incomplete chips and tiles give the count. Renew names its target date. The merge dialog says "Comparing the two records" while it loads. |
| Match with the real world | "Membership expires", "Pending", "Approve membership", "Super-User" and "GoA and Guest" are the client's words. |
| User control and freedom | Every merge choice can be undone with the merge. A Super-User can be removed. The membership can be set again by hand. |
| Error prevention | The merge choices default to the kept record. Merge waits for the comparison. Approve explains that this year's terms come first. The server checks every rule again, including the Super-User check in the database. |
| Recognition rather than recall | Both values show side by side in the merge. The Profile incomplete panel names each missing detail and links to its tab. |
| Recover from errors | A refused approval, merge or Super-User change shows the server message inline and keeps the dialog open. A failed comparison has **Compare again**. |
| Help and documentation | Each new switch and field has a one-line hint, for example "Adds an Other choice with a text box (up to 80 characters), saved as "Other: their text"." |

#### 5.2.5 Membership card and Edit my details (US 1.0.7, Project 2b)

**Purpose.** A member sees their membership and keeps their own details current. The steps are in
[My details and the members roster](user-guide/my-details-and-members.md).

![Edit my membership details](images/user-guide/screen-reference/you-membership-edit.jpg)

**Layout.** On **You**, under the name, the owner sees a membership card: photo or initials, the
member number, the type, the membership type and the state chip, and "Membership expires" with
the date, or "Waived". A Pending membership says "Waiting for an admin to approve this membership."
It has no QR code. When this year's terms are not accepted, a banner above the card says
"Accept this year's terms" with an **Accept** button. When a required detail is missing, a banner
says "Your profile is missing: ..." with **Edit my details**. **Edit my details** opens a sheet with
pronouns, emails, phones, address, emergency contact, biography (with a 500-character counter) and
photo. Until November 9 it also had the switch **Show my emails and phones to other members**; the
switch is gone, and the phones hint says that approved members see emails and phones in the roster.
The type and the membership are read-only, with the hint "Ask an admin to change this."

| Heuristic | Where it shows |
|---|---|
| Visibility of system status | The state chip says the state in words. After **Accept**, the banner goes away and the year shows as accepted. |
| User control and freedom | Remove photo is next to the photo. A member can fill in the missing details one at a time. |
| Error prevention | The photo field accepts only JPEG, PNG and WebP up to 5 MB, and says so. The emergency contact and the address are never shown to other members, and the sheet says so. A required detail that is set cannot be cleared ("Email is required."). |
| Recover from errors | A refused save shows the server message and keeps the typed values. |

November 24 save and reopen fix:

* **System status and error prevention:** after a save, both **Edit my details** buttons stay
  disabled until the saved profile and custom fields finish loading. The status message says
  "Loading saved details…" in a live region that stays on the page, so screen readers announce
  the text when it appears. The editor cannot start with values from before the save.
* **Error recovery:** a failed save keeps the editor open and retains the typed text. A failed
  profile read shows the existing error and retry control. If the read fails after a photo
  upload while the editor is open, the editor stays mounted and shows the error inside it.
  **Try again** reads the profile without saving fields or uploading the photo again. Failed
  and successful retries keep the unsaved draft, including edits made while a retry is pending.
* **Keyboard:** disabled edit buttons cannot be activated with Enter or Space. The status uses
  `role="status"`. The retry control is a native button inside the modal; Enter and Space
  activate it. The error uses `role="alert"`. The modal keeps its native keyboard controls.
* **Contrast:** the status uses the existing `ink-2` text on `surface`. Buttons use the existing
  disabled style. The refresh error and retry control use the existing `ErrorState` colours.
  No new colour pair is added.

#### 5.2.6 Members roster (US 1.0.7, Project 2b)

**Purpose.** The Alberta Societies Act lets every member inspect the list of members. Members also
use it to meet other members and plan trips.

![Members roster](images/user-guide/screen-reference/members-roster.jpg)

**Layout.** `/v2/members` has the v2 page header, a search field ("Search members"; name, email, phone
or interests) and a grid of member cards. Each card has the photo or initials, the name, the pronouns,
the member number, the type and the membership type, the biography, and (since November 9) the
emails and phones, or "No email or phone on file". The address and the emergency contact are never
shown. A user who is not approved does not see the page.

| Heuristic | Where it shows |
|---|---|
| Visibility of system status | The header says how many members match the search. Loading shows skeleton cards with a label. |
| Match with the real world | "Members", "pronouns" and "household" are plain words. Initials stand in for a missing photo. |
| Consistency and standards | The cards reuse the v2 card and chip. |
| Recognition rather than recall | Search accepts a name, a member number, an email, a phone or a field value. |
| Help and documentation | Edit my details says that approved members see your emails and phones in the roster, as the Societies Act asks. |

#### Photo upload and PDF export accessibility (F7 and F8, November 12, 2026)

The shared photo upload and PDF export forms use native modal dialogs. Their headings name the
dialogs. The Close button receives focus when a dialog opens. The browser keeps Tab and
Shift+Tab inside the dialog and prevents use of the page behind it. Escape, Cancel and Close
close an idle form. The shared dialog hook returns focus to the previous control if it still
exists. Close actions wait while an upload or export request is in progress. If repeated Escape
presses close the native dialog during a request, the form reopens. A queued close event has no
effect when the dialog is already open.

This supports **User control and freedom** through the same close actions in both forms,
**Consistency and standards** through native dialogs and buttons, and **Recognition rather than
recall** through visible field labels and names for icon buttons. **Error prevention** keeps
Upload disabled until each photo has the required values. A failed request keeps the form open.

Photo upload uses a real button for the empty drop area. Tab reaches it; Enter or Space opens
the file picker. Drag and drop remains available. Add more photos and Remove photo have names.
Site, Date of Visit, Photographer, Identifier and Caption have linked labels. Required fields
use the native required state. The Site search has a combobox role and a named listbox. Up and
Down move through matches; Enter selects the active match. Escape closes the list first. Tab
leaves the list without a selection. An unmatched search does not set a site. After selection,
focus moves to Clear site; clearing it returns focus to Site search. Next, Previous and Remove
keep focus on their own control. At the first or last photo, the unavailable arrow stays in the
Tab order and uses `aria-disabled`. Enter and Space leave the same photo in view. Only the arrow
icon dims, so its keyboard focus outline stays at full contrast. A rejected Add more photos choice
leaves the current photo and its fields in the editor.

The picker shows and limits selection to JPEG, PNG or WebP (#672). An unsupported file chosen
or dropped into the form triggers an alert in the existing error colours. The alert leaves
the current focus and valid selections in place.

PDF export has a named Close button and linked From, To and image-limit labels. Search sites
has an accessible name. The same shared dialog supports both the classic pages and v2 callers.

Mocked component tests cover the cancel and close events. Chromium checks with local fixtures
cover repeated Escape, retry after a failed request, focus return and focus at both ends of the
photo list. The operating system file picker and screen-reader speech still need a human check.
The project rules prohibit Cypress because its tasks can write to production.

### 5.3 Contrast

**Updated November 11, 2026: contrast fixes and H4 (#371).** Ratios use the current tokens
in `webapp/app/globals.css`, `webapp/app/v2/forest.css` and the named component styles.
They use the WCAG 2.x relative-luminance formula. The table shows two decimal places; tests
compare unrounded values. Normal text and placeholders need 4.5:1. Focus indicators and visual
information needed to identify controls or their states need 3:1. Decorative lines and inactive
controls are exempt. A visible label does not exempt its placeholder text. See
[text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and
[non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).

Primary actions now share solid green `#356B43`, white text and a dark green `#254431` hover
state. Classic account choices and view toggles use the forest/birch colours of v2 light controls.
Primary buttons on dark surfaces and in the night theme keep the green fill and use a 2px birch border.

The v2 focus ring has two 2px bands: forest `#1B3A2A` and birch `#F4F1E8`, with 11.03:1 between
them. At least one band exceeds 3:1 against any uniform background. Search, sort, file labels
and choice labels use the ring on their visible outer control. Profile edit rows and the Admin
toolbar draw both bands inside to prevent clipping. The Accounts filter also draws its bands
inside the clipped group. Account filters and site rows draw the selected bar inside the bands.
The focus shadow keeps the control shadows. Inner inputs use the ring on their outer label.

Placeholders use `--ink-2` at full opacity. The base `--line` uses `--boreal-line` (`#788477`) in the light theme
and sage at night. The floating map query bar now uses full-opacity sage for its border.
These checks cover the reported colour pairs; photos, map tiles and other states still need
human visual review. The browser checks are written but have not been run under repository rules.

| Pair | Where | Ratio | Result |
|---|---|---|---|
| canopy `#122A1C` on surface `#FBFAF5` | Body text on cards | 14.63 | Pass |
| canopy `#122A1C` on birch `#F4F1E8` | Body text on the page | 13.54 | Pass |
| canopy `#122A1C` on birch-2 `#EBE7DA` | No boundary yet heading | 12.36 | Pass |
| shale `#5B6B61` on surface `#FBFAF5` | Secondary text, hints | 5.40 | Pass |
| shale `#5B6B61` on birch `#F4F1E8` | Secondary text on the page | 5.00 | Pass |
| shale `#5B6B61` on birch-2 `#EBE7DA` | Text on chips and sunken areas | 4.56 | Pass |
| white `#FFFFFF` on primary green `#356B43` | Shared primary actions: classic and v2, including sign-up and retry | 6.30 | Pass |
| white `#FFFFFF` on dark green `#254431` | Primary action hover state | 10.77 | Pass |
| birch `#F4F1E8` on canopy, forest and forest-2 | Primary button border on dark surfaces: site hero, inspection completion, photos, bulk actions and night-theme controls | 13.54, 11.03, 8.71 | Pass |
| birch `#F4F1E8` on forest `#1B3A2A` | Selected classic account choices and view toggles, and selected v2 light controls | 11.03 | Pass |
| honey `#E9B44C` on forest `#1B3A2A` | Active tab | 6.59 | Pass |
| sage `#A9BFA3` on forest `#1B3A2A` | Inactive tabs | 6.33 | Pass |
| canopy `#122A1C` on honey `#E9B44C` | Profile initials | 8.08 | Pass |
| clay-ink `#9A5A2B` on surface `#FBFAF5` | Error text, Sign out | 5.19 | Pass |
| st-recent-ink `#2F6B43`, st-due-ink `#8A6210`, st-never-ink `#4F6155` on surface | Visit-status text | 5.24 to 6.33 | Pass |
| shale `#5B6B61` on surface, birch and birch-2 | Light-theme placeholders (`--ink-2`, opacity 1) | 5.40, 5.00, 4.56 | Pass |
| sage `#A9BFA3` on forest, canopy and night sunken `#0D2015` | Night-theme placeholders and borders | 6.33, 7.77, 8.64 | Pass |
| boreal-line `#788477` on surface, birch and birch-2 | Light-theme input and card borders (`--line`) | 3.75, 3.47, 3.16 | Pass |
| forest `#1B3A2A` on surface, birch and birch-2 | Dark focus band: fields, file labels, choice labels, profile rows and Admin toolbar | 11.92, 11.03, 10.07 | Pass |
| birch `#F4F1E8` on forest, canopy, forest-2 and night sunken | Light focus band on dark areas; inset where scrolling clips outside rings | 11.03, 13.54, 8.71, 15.06 | Pass |
| sage `#A9BFA3` on canopy `#122A1C` | Floating map control borders | 7.77 | Pass |
| forest `#1B3A2A` on honey `#E9B44C` | Outer focus band on honey areas | 6.59 | Pass |
| `#65796C` on white `#FFFFFF` | Access-term input borders | 4.66 | Pass |
| brand-deep `#254431` on white `#FFFFFF` | Access-request headings and labels | 10.77 | Pass |
| text-muted `#5B655D` on white `#FFFFFF` | Access-request hints and secondary text | 6.06 | Pass |
| error `#B91C1C` on error-surface `#FEE2E2` | Access-request error box and field errors | 5.30 | Pass |
| brand-primary `#356B43` on white `#FFFFFF` | Access-request focus ring and links | 6.30 | Pass |
| strong border `#65796C` on white `#FFFFFF` | Access-request, sign-up, photo upload and PDF export input borders; unselected account choices | 4.66 | Pass |
| border-soft `#E4EBE4` on `#356B43` to `#254431` | PDF export subtitle | 5.19 to 8.87 | Pass |
| white `#FFFFFF` on `#356B43` to `#254431` | Photo upload subtitle, dialog Close icons and their focus outlines | 6.30 to 10.77 | Pass |
| text-muted `#5B655D` on cream `#F7F2EA` | Photo picker help text | 5.44 | Pass |
| text-muted `#5B655D` on white `#FFFFFF` | Photo field placeholders, including v2 | 6.06 | Pass |
| brand-primary `#356B43` on border-soft `#E4EBE4` | Active Site option outline | 5.19 | Pass |

Photo fields use the full-opacity classic text colour for placeholders in both themes.

**Reported failures fixed in this change.**

| Reported use | Change | Current result |
|---|---|---|
| Honey-only focus on choice and photo-upload labels | `focus-control` uses the shared forest/birch ring; the hidden input has no second ring | Pass, the same focus pairs above |
| Honey profile edit focus bar, with the forest input outline suppressed | Each visible profile row has the shared two-band inset ring | Pass, 11.92:1 dark band on the light surface |
| Expired and Revoked API-token badges on birch-2 | `TokenRow` now uses surface `#FBFAF5` for all status badges | Pass: Expired 5.24:1; Revoked 5.19:1; Active 6.08:1 |
| Access-request input border at 1.21:1 | The field uses the existing strong-border token `#65796C` | Pass, 4.66:1 on white |
| Map query border at about 1.85:1 over canopy | `FLOATING` uses sage at full opacity | Pass, 7.77:1 against canopy |
| Orange sign-up and blue authentication retry primary actions | Both use `primary-action`, also used by the green primary actions | Pass, 6.30:1; hover 10.77:1 |
| Mixed role, approval and view selection colours | Classic account and site view choices use `choice-selected` | Pass, 11.03:1 |
| Selected site row or account filter loses its bar on focus | The bars sit inside the two focus bands and use separate elements | Selection and focus are both visible |
| New inspection report shows a fill at zero answers | The fill uses a colour token with no button sizing | The fill starts at 0% and follows the answer count |

No reported pair above remains below its limit. This is not a claim that every UI colour or
state meets WCAG. Coloured level dots, decorative borders and status fills are separate from the
text and focus checks.

Visit status and naturalness are not shown by colour alone: each has a text label or an icon. The condition cards give the severity as text. The condition map pin is an exception (section 5.5).

US 10.0.1 adds no colour pair. The order type select, the visit dates and the inline site error reuse the existing pairs: canopy on surface for text, shale on surface for secondary text, and clay-ink on surface for the error text.

US 6.0.2 status words now sit on surface: st-recent-ink (Active, 6.08:1), st-due-ink (Expired and the one-time note, 5.24:1) and clay-ink (Revoked and errors, 5.19:1). The token value uses canopy on birch-2 (12.36:1). A status word prevents reliance on colour alone, but still needs 4.5:1 text contrast.

US 1.0.7 reuses the existing pairs: canopy and shale on surface on the People page, and sage and birch on forest for the member number on the profile (6.33 and 11.03, Pass). It adds one pair, computed on November 8, 2026: the "Waiting for approval" tag, canopy `#122A1C` on birch-2 `#EBE7DA`, is 12.36:1 (Pass). Merged rows keep full-contrast text on a birch-2 background and say "Merged into …", so the state does not depend on colour.

US 1.0.7 Project 2b uses the visit-status ink colours for the membership state chips, computed on November 8, 2026: Current is st-recent-ink (6.08:1 on surface), Due soon is st-due-ink (5.24:1), Overdue is st-overdue-ink (5.19:1), and Waived, Lifetime and None are st-never-ink (6.33:1). All pass on surface `#FBFAF5`. On birch-2 `#EBE7DA`, st-due-ink would be 4.43:1 and st-overdue-ink 4.38:1. The membership chips explicitly use surface, so those failing hypothetical pairs are a usage restriction. API-token status badges now also use surface. Each chip says its state in words, so colour is not the only sign. Type badges and member cards reuse canopy and shale on surface (14.63 and 5.40).

US 11.0.1 uses shale on surface for the field borders in the light theme (5.40:1) and sage on
forest in the night theme (6.33:1). Error text uses clay-ink on surface in both themes (5.19:1
in the light theme and 5.75:1 in the night theme). Focus uses the shared forest and honey outlines.
The work party summary states the open spot count in text.

US 11.0.3 adds no colour pair. The running state uses canopy on surface for its text and the existing forest for the clock icon. The words "Clocked in since" and the time carry the state, so colour is not the only sign. The failure alert uses clay-ink on surface, like the other error text. A data refresh changes the text and button label in place and uses the same colour pairs.

US 13.0.1 adds no colour pair. Its cards, headings and error alert use the existing surface, canopy,
forest and clay-ink pairs in this section. The completed and running states have headings and text,
so a user does not need colour to tell them apart.

The Map key names each visible site type in text. It shows all fills in use for that type,
including the status fill when a site has no saved colour. The text labels meet the legend
requirement even when an administrator selects a low-contrast colour.

The map's site list and site search group sites without a boundary under **No boundary yet**.
The heading states why these sites have no pin. Each row opens the same site card as a site
with a boundary. The **Add boundary** button for admins uses the same KML import as the map tools.

**Report archive reason (F019a, Sprint 5).** The v2 field and saved details use `--ink` with
`--surface`: 14.63:1 in the light theme and 11.03:1 in the night theme. The classic field uses
`--text-primary` on white at 15.66:1. These are calculated colour ratios; browser checks of both
themes remain pending.

### 5.4 Use with a keyboard

* **Report archive reason (F019a, Sprint 5).** The text area has an explicit label. Tab reaches
  it, Enter inserts a new line, and confirmation uses a separate button. Existing focus styles
  apply. The v2 confirmation starts with focus on Cancel and keeps its modal keyboard controls.
  A browser keyboard check remains pending.
* **Green actions and remaining contrast fixes (#371).** Primary actions keep their native button or link behavior. Account role and approval options are buttons with `aria-pressed`; Tab reaches each option, and Enter or Space selects it. Choice and photo labels show the focus of their input through `focus-control`. Profile rows use the two-band inset ring to prevent clipping by the group card. Validation and save behavior are covered by the existing form tests.
* **Admin toolbar clipping fix (November 11, 2026).** The row with **Add site**, **Inactive**, **Archived**, **PDF**, **Upload KML/KMZ** and **More admin tools** uses the shared inset ring. Its 2px outline has a -4px offset, and its birch band is a 2px inset shadow. Both bands stay inside each rounded button when horizontal scrolling moves it to an edge. The top edge also stays visible. The Tab order, labels and actions stay the same. This follows the same consistency and visibility rules as the other v2 controls and uses the contrast pairs in section 5.3.
* **Search and sort follow-up (November 11, 2026).** Shared search fields, the Sites query bar, the county search and the inspection site picker use `focus-field` on the outer label. The label shows the forest/birch ring when its direct input or select has `:focus-visible`. The inner field has no second outline or shadow. The Sites sort select uses the rounded outer label, so **Name (A–Z)** has a pill-shaped ring. A Clear search button has its own ring. Use Tab to leave a field; its outer ring clears. The native select keeps its keyboard behavior. These controls use the same contrast pairs as section 5.3.
* **Focus ring.** v2 controls show a 2px forest outline with a 2px birch inner band (`:focus-visible` in forest.css). Both themes use this pair, including heroes, navigation and the photo viewer. Rows with paint containment, the scrolling Admin toolbar and account filters draw both bands inside to prevent clipping. The Site boundary input stays in the Tab order. Its visible label shows both bands while the input has `:focus-visible`, then clears them when focus leaves. Enter or Space opens the native file picker. Classic pages show a 2px `#356B43` outline (`webapp/app/globals.css`).
* **Tab bar.** It is a `nav` with the label "Main". Each tab is a link.
* **Sheets and dialogs.** They use the native `<dialog>` element with `showModal()`. Focus stays in the dialog, the page behind is inert, and Escape closes it. The Close button has the label "Close". The accounts sheet and the GPX dialog return focus to the control that opened them. The shared sheet body uses the available height up to 92% of the mobile viewport or 86% of the desktop viewport, then scrolls inside the dialog. Its header stays visible while a keyboard, wheel or touch user moves through a long Site list.
* **Site page tabs.** Reports, By question and Photos use `role="tablist"`. Only the selected tab is in the Tab order. The Left and Right arrow keys move between tabs.
* **Map.** The map region has the label "Map of SAPAA sites". Zoom in, Zoom out, Show my location and Map key are buttons. The site-type legend is a labelled list, not a group of controls. Escape closes the Map key and the selected-site card. Left and Right step to the previous or next site. Up and Down on the list handle change its height.
* **Sites without boundaries.** Tab to a site row under **No boundary yet** and press Enter or Space to open its card. The card moves focus to the selected site. For an admin, **Add boundary** is a button with an ink-coloured focus outline. It opens the KML import dialog.
* **Photo viewer.** Left and Right show the previous or next photo. The buttons have the labels "Previous photo", "Next photo" and "Close photo".
* **Photo upload and PDF export (F7 and F8).** Both forms open as native modal dialogs. Tab stays inside; Escape closes an idle form and focus returns to the previous control. The photo picker accepts Enter or Space. Site search uses Up, Down and Enter. Escape closes site suggestions before the dialog. Field labels and icon-button names support screen readers. See the accessibility notes above for the checks that still need a human.
* **Classic Form Editor (#687).** Tab through the option fields to **Add option**. Press Enter or Space to add a field. While you type, focus stays in the field when the error appears. Tab can reach **Add Question** or **Save Changes** once the form is valid.
* **POC forms.** All controls are native: select, text, number, date, checkbox and file inputs. Each has a visible label. The conditions list has one checkbox and one severity select for each condition, with labels that name the condition number. The work order form has an "Order type" select. A standing order hides the repair fields and lists its visits as plain text, so the list adds no focus stops. When the form refuses a field, focus moves to that field: site, what to do, target date, then hours.
* **Edit work order (#686).** A repair order requires the **Target date** field. An education order
  can keep it blank. Both use the native date input in the usual Tab order and existing form colours.
* **Volunteer work orders.** **Clock in** and **Clock out** are native buttons with visible labels. When fresh data changes the button label, the button keeps keyboard focus. The clock-out failure uses `role="alert"`, and the focus stays on the button. Each work party summary is a Tab stop. Use Enter or Space to show or hide its details. Each role has a button named **Sign up as** and the role name (US 11.0.2). It is disabled while a sign-up runs and when the role has no open spots. A held role shows "You hold this role" instead. After a sign-up, focus moves to the confirmation (`role="status"`) after it renders, because the button is replaced. A refusal names the missing certificate or says the role is full, in `role="alert"`.
* **Schedule a work party.** The form uses native date and time fields, a role select, spot inputs and certificate checkboxes. It focuses the first invalid field and associates the message with that field. When a certificate choice is missing, it opens the checklist before moving focus. After a save, focus moves to the confirmation on the same work order.
* **Certification types.** Tab reaches the organization selector, form fields and buttons. Selecting Edit moves focus to the description. An empty or duplicate name moves focus to Name; its inline error clears when the name changes. The page uses the shared input and focus tokens. Each Edit button names its type. The page reports save and error results as text. A browser keyboard and screen-reader check is still needed.
* **Volunteer hours.** Tab through **Start date**, **End date** and **Run report**. Use Enter or Space to run the report. Missing or reversed dates disable the button and show a text alert. Loading has a status role. Completed and running time are plain lists.
* **API tokens.** Native text and date inputs with visible labels. The Tab order is name, expiry date, Create token, Copy (when a token shows), then one Revoke button for each active token. The new token is plain selectable text. A failed check moves focus to the first invalid field. Revoke opens a dialog with the focus on Cancel; Escape cancels it and focus returns to the page.
* **Access terms.** Tab reaches both labelled text areas and the Save terms button. Errors name the term, use the existing red invalid border, and are linked to its field. An invalid submit focuses the first invalid term; editing clears that field error. Each term is limited to 20,000 characters. The page shows the editor's name or email and the time in Edmonton time. A browser keyboard and screen-reader check is still needed.
* **Access-request form.** Native text, email, select, textarea and checkbox inputs. Each has a visible label. The read-only email stays in the Tab order. After a failed submit, focus moves to the first invalid field. When terms change, the form clears both checks and shows the new terms. The sign-out button is reachable from the form and from the status card. The profile note is plain text and adds no focus stop.

* **Accounts sheet (F010, #475).** **Open person profile** is a link with a visible label, in the Tab order after the email field. Enter opens the linked profile. The missing-link message is plain text, so an account without a person adds no dead control.

* **Linked person sheet (#629).** Close or Escape clears the person link from the current history entry. Reload keeps the sheet closed. Closing a sheet opened from the People list returns focus to the row. The Close button keeps its existing style and contrast.

* **People page (US 1.0.7).** Each person row is a native button. The search field has a visible label. The person sheet, the merge search and the confirm dialogs use the native `<dialog>`, so focus stays inside and Escape closes them. Icon buttons have labels that name the target, for example "Move a@example.com to a new person", "Review X and Y" and "Undo: Merged people, 2 logins". **Merge** stays disabled until a reason is typed and the word MERGE is typed exactly, and the dialog shows what moves before that. Each confirm dialog opens with focus on Cancel.
* **People page, Project 2b.** **New person** and **Export roster CSV** are native buttons. The type picker of New person is a radio group, so the arrow keys move between the three types. The person sheet tabs use `role="tablist"`; only the selected tab is in the Tab order, and Left and Right move between tabs. In the emails and phones lists, Primary is a radio button for each row, and each Remove button names its row, for example "Remove a@example.com". The nearest leap year is a native select. The biography counter is announced with `aria-live="polite"`. The login picker of Branch is a list of checkboxes with the email as the label.
* **Membership card and Edit my details.** **Accept** in **Membership terms** is a native button. The sheet is a native `<dialog>`. The photo input is a native file input with a visible label. There is no sharing switch (US 1.0.7 AT42).
* **Members roster.** The search field has a visible label. The cards are plain content, not buttons, so the Tab order goes from the search to the contact links. Each email and phone is a `mailto:` or `tel:` link.
* **Access-request form.** Native text, email, select, textarea and checkbox inputs. Each has a visible label. The read-only email stays in the Tab order. After a failed submit, focus moves to the first invalid field. The sign-out button is reachable from the form and from the status card. The profile note is plain text and adds no focus stop.
* **Inspection submission.** After a successful save, the Sites tab announces **Report submitted.** in a polite live region and refreshes the site data. The message uses birch text on canopy. If the save fails, the form keeps the answers and announces the error in an alert before rollback starts. The alert says **Could not submit your report. Your answers are still in the form. Try again.** It stays until the next submit attempt. This supports visibility of system status and recovery from errors. White text (`#FFFFFF`) on dark red (`#B91C1C`) has a contrast ratio of 6.47:1. The alert uses `role="alert"` and requires no keyboard action. Submit stays disabled during cleanup and becomes available when cleanup ends, even if rollback fails. The steward can use Tab and Enter or Space to retry. A successful retry clears the draft and opens Sites. Drafts do not keep photos after a page reload; the form shows the existing reminder to add them again. Browser keyboard and screen-reader checks are pending.

#### Sprint 5 accessibility fixes (#679)

* **Work party sign-up.** A refusal uses an alert with the panel's text colour.
  Canopy `#122A1C` on birch-2 `#EBE7DA` gives 12.36:1 by day. Birch `#F4F1E8` on
  `#0D2015` gives 15.06:1 at night. Both pass the 4.5:1 WCAG AA threshold for normal text.
  Before #679, the clay text on the day panel gave 4.38:1.
* **Report the work done.** Tab moves from **Note** to the native **Choose a photo** input. The
  shared two-band outline appears around its label. The focus bands are birch `#F4F1E8` and
  forest `#1B3A2A`, with 11.03:1 contrast between them.
* **Logins waiting for approval.** The accessible name starts with the visible words **Open person**
  and adds the login email. The button opens that login's linked person.
* **Archived reports.** **Restore** and **Delete for good** include the report in their accessible
  names. A report whose site was deleted has an on-screen explanation linked to **Restore**.
* **Report a condition.** The pin error uses an alert and describes both coordinate inputs. Press
  Enter or Space on a map pin to move to its report in the list. The pin keeps its category and date.

**Heuristics.** The sign-up and pin alerts support visibility of system status. The pin message
helps users recognize and recover from errors by describing what to enter in both coordinate fields.
The archived report explains why **Restore** is unavailable.

Jest checks the controls and the rendered accessibility attributes. Browser keyboard and
screen-reader checks remain open. [#679](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/679)

### 5.5 Known gaps in the v2 and Sprint 4 screens

* The condition map shows a high-severity pin in clay and other pins in forest. The pin label gives the category and the date, but not the severity.
* The inspection form and the report editor use the classic style. The form opens the Sites tab after a successful submission.
* Volunteer hours and Manage work orders: the back link says **Admin**, but it opens the page titled **Organization** (`webapp/app/v2/org/volunteer-hours/page.tsx:46`, `webapp/app/v2/org/work-orders/page.tsx:89`).

## Certificate uploads

![Certificate waiting for review](images/user-guide/screen-reference/volunteer-certificate-profile.jpg)

- **Upload:** You > Certificates > Add certificate opens a modal. Issuer and issue date are required; the type sets the expiry rule. Each renewal keeps the old approval.
- **Preview:** Selected PDFs and images show before upload. Cards open a larger viewer. Download, Open file in a new tab and Retry remain available if a preview fails.
- **Privacy:** Only the owner and admins can view files or delete entries. Admins also see certificates on the person's profile in People.
- **Feedback:** Progress and status use text. Failed uploads keep the form values. Busy controls prevent repeated submissions and closing during a save.
- **Delete:** Confirmation identifies the file and states that deletion is permanent. Cancel has initial focus. Focus returns to Delete after cancellation or to Certificates after deletion.
- **Contrast:** Text and buttons exceed 4.5:1 in both themes. Errors and Delete use 5.19:1 by day and 5.75:1 by night. The 48 px viewer Close button has 13.54:1 contrast, or 11.03:1 on hover.
- **Keyboard:** Inputs have labels; the type selector gets initial focus. Dialogs contain focus and close with Escape when idle. Errors receive focus. Preview controls use Enter or Space and return focus when closed.

## Certificate review

![Certificate reviews](images/user-guide/screen-reference/certificate-reviews.jpg)

![Approve or reject a certificate](images/user-guide/screen-reference/certificate-review-actions.jpg)

More states: [submitted certificate in the queue](images/user-guide/screen-reference/certificate-review-pending.jpg).

- **Access:** An admin linked to the type's organization can review pending proof, including their own. Owners and admins can read saved decisions and notes.
- **Flow:** Manage > Certificate reviews lists pending entries. The list and profile share one dialog with dates, private preview and download.
- **Validation:** Rejection needs a reason. Missing required expiry blocks approval but permits rejection. The server checks role, organization and pending status before saving.
- **Feedback:** Approving… or Rejecting… appears immediately. One database call saves the decision and audit. Success updates the profile and removes the pending entry. Errors keep notes for retry; older decisions without audit say Not recorded.
- **Contrast:** Status text is 12.36:1 by day and 15.06:1 by night; Approve is white on `#356B43` (6.30:1) in both themes; Reject and errors are 5.19:1 and 5.75:1. Status labels use words; clickable labels have an underline.
- **Keyboard:** Native buttons use Enter or Space and visible focus rings. Targets are at least 44 px; dialog actions are 48 px. Close returns focus to the opener or list after removal. Save errors receive focus.

## Sprint 5 UX updates

### Membership terms status (#526)

![Annual membership terms](images/user-guide/screen-reference/you-membership-terms.jpg)

**You → Membership** keeps the annual terms status visible. The heading names the accepted year
and the text below names the next Edmonton calendar year. This supports visibility of system
status. Pending users can reach **Read the terms** and **Accept** with Tab. An error appears next
to the action. After acceptance, the link remains and the confirmation announces the save. If
the focused button disappears, focus moves to the status heading. The icon is decorative.

**Year refresh (#626).** An open **You** tab checks the Edmonton year once a minute and when
the user returns to the tab. At a year change, the app reads the current membership again.
If the read fails, **Try again** remains available.

The panel uses the existing surface and text tokens. Body text on the panel has contrast of
5.40:1 in light mode (`#5B6B61` on `#FBFAF5`) and 6.33:1 in dark mode (`#A9BFA3` on `#1B3A2A`).

### Open a saved map area (#552)

**Open saved area** sits next to the downloaded area's zoom range, tile count and date. These
details describe the button for screen readers and support recognition instead of recall. Tab
reaches the button. Enter or Space activates it. Focus stays on the button and an error appears
as an alert if the map cannot move to the area.

The text, border and focus outline use green (`#356B43`) on cream (`#F7F2EA`) with 5.65:1
contrast. Hover text on `#E4EBE4` has 5.19:1 contrast. Both ratios meet 4.5:1 for text and
3:1 for control boundaries and focus indicators. Browser and screen-reader checks are pending.

### PDF export option states (F27, #598)

**Quick Options** and **Advanced Options** expose whether their panels are open. The option
buttons expose whether they are selected. A section exposes a mixed state when only some of
its questions are selected. These states support **Visibility of system status**. Quick option
names stay stable across state changes. Their descriptions include details such as the image
limit.

Tab reaches the buttons. Enter and Space activate them. The buttons use the PDF export colours
in the [contrast section](#53-contrast).

The v2 export dialog names its subject so admins can recognize what they are exporting (#692).
The filtered list scope and selected count are visible in the header and are the dialog's
accessible description. They use the existing header colours and add no keyboard stop.

### Sprint 5 screen entries

These entries cover the Sprint 5 screens that had no entry with a screenshot. The screenshots
are from the [screen reference](user-guide/screen-reference.md). The statements come from a source
review of `sprint-5` on November 27, 2026. No browser, screen-reader or phone check was done for
this review.

The ratios use the WCAG 2.x relative-luminance formula and the token values in
`webapp/app/globals.css` and `webapp/app/v2/forest.css`. Text needs 4.5:1. Field borders and
focus indicators need 3:1. "Day" is the light v2 theme and "night" is `data-theme='night'`.

| Foreground | Background | Where | Ratio | Result |
|---|---|---|---|---|
| white `#FFFFFF` | brand-primary `#356B43` | Primary buttons (`primary-action`) in both themes: Approve, Run report, Schedule work party, Accept | 6.30 | Pass |
| canopy `#122A1C` / birch `#F4F1E8` | surface `#FBFAF5` / forest `#1B3A2A` | Body text on cards, day / night | 14.63 / 11.03 | Pass |
| shale `#5B6B61` / sage `#A9BFA3` | surface / forest | Hints and secondary text, day / night | 5.40 / 6.33 | Pass |
| shale / sage | birch-2 `#EBE7DA` / night sunken `#0D2015` | Text in sunken rows: work party details, assignment labels, "No photo" | 4.56 / 8.64 | Pass |
| birch / canopy | forest / honey `#E9B44C` | Selected filter chip, day / night | 11.03 / 8.08 | Pass |
| clay-ink `#9A5A2B` / night clay-ink `#E3A274` | surface / forest | Error text on cards, day / night | 5.19 / 5.75 | Pass |
| canopy `#122A1C` (`--ink`) | birch-2 `#EBE7DA` | Sign-up error inside a work party, day | 12.36 | Pass |
| birch `#F4F1E8` (`--ink`) | night sunken `#0D2015` | Sign-up error inside a work party, night | 15.06 | Pass |
| st-recent-ink `#2F6B43` / `#7FC796` | birch / canopy | "Your report was saved." on the site page, day / night | 5.63 / 7.65 | Pass |
| st-due-ink `#8A6210` / honey | surface / forest | Waiting login count on Manage, day / night | 5.24 / 6.59 | Pass |
| surface / forest | clay-ink / night clay-ink | Delete certificate button, day / night | 5.19 / 5.75 | Pass |
| boreal-line `#788477` | surface | Shared field border (`inputCls`), day | 3.75 | Pass |
| canopy `#122A1C` | surface | Volunteer-hours date field border (`currentColor`), day | 14.63 | Pass |
| forest `#1B3A2A` / birch | surface / forest | Two-band focus ring, day / night | 11.92 / 11.03 | Pass |
| `#65796C` / `#356B43` | white `#FFFFFF` | Access terms field border / focus ring | 4.66 / 6.30 | Pass |
| error `#B91C1C` | white | Access terms field errors | 6.47 | Pass |

#### Manage and the admin inbox

**Purpose.** Manage is the admin home. It links to Accounts, People, Membership settings,
Certificate reviews, Organization tools, API tokens and the classic tools. The People row shows
the admin inbox: the number of logins waiting for approval.

![Manage](images/user-guide/screen-reference/manage-home.jpg)

* **Heuristics.** Visibility of system status: the People row says "N logins waiting for approval"
  in text. Recognition rather than recall: each row has a one-line description. Match with the
  real world: classic rows say "Opens classic view" before the user leaves v2. A steward sees
  "Only admins manage the organization" and **Back to your profile**.
* **Keyboard and names.** Each row is one native link. The accessible name is the row title and
  its description. The icons are `aria-hidden`. Groups have `h2` headings.
* **Contrast.** See the table above (waiting count, secondary text and focus ring).

#### Organization tools

**Purpose.** The hub for organization work: Organizations, Manage work orders, Site conditions,
Volunteer hours, Organization sites and Certification types.

![Organization tools](images/user-guide/screen-reference/organization-home.jpg)

* **Heuristics.** Recognition rather than recall: each card has a title and one sentence that
  says what the page does. Consistency: the cards use the shared v2 card.
* **Keyboard and names.** Each card is one native link. The back link is named **Manage**.

#### Volunteer work orders (Work tab)

**Purpose.** A volunteer finds open work, clocks in and out, signs up for a work party role and
reports the work done.

![Volunteer work orders](images/user-guide/screen-reference/volunteer-work.jpg)

![Work party roles and sign-up](images/user-guide/screen-reference/volunteer-party-signup.jpg)

More states: [open order](images/user-guide/screen-reference/volunteer-open-order.jpg),
[clock running](images/user-guide/screen-reference/volunteer-clock-running.jpg),
[clock-out confirmation](images/user-guide/screen-reference/volunteer-clock-completed.jpg).

* **Heuristics.** Visibility of system status: "Clocked in since 10:15 · 20 minutes so far" and
  "Your time was saved: N minutes." Match with the real world: "Clock in", "Pick up this order",
  "Report done". Error prevention: **Report done** needs an after photo before it sends. Recover
  from errors: a failed clock-out says "The time was not saved." and keeps the running clock.
* **Keyboard and names.** **Clock in**, **Clock out**, **Pick up this order** and **Report done**
  are native buttons. The clock button and the sign-up buttons use `aria-busy` while a request
  runs. Each work party is a native
  `details` element: Tab reaches the summary, and Enter opens or closes it. Each role has a
  button named **Sign up as** and the role name. After a sign-up, focus moves to the `role="status"` message.
  The **Report the work done** sheet is a native `<dialog>`: Escape closes it. The tasks are
  checkboxes in a `fieldset` with the legend **Tasks done**.
* **Contrast.** The sign-up alert uses `--ink` on the sunken panel. It has 12.36:1 contrast by day
  and 15.06:1 at night, which both pass the 4.5:1 threshold for normal text.

#### Manage work orders

**Purpose.** An admin creates a work order, filters the list, assigns people, edits, closes,
reopens or deletes an order, and schedules work parties.

![Manage work orders](images/user-guide/screen-reference/org-work-orders.jpg)

![Saved work order controls](images/user-guide/screen-reference/org-work-order-details.jpg)

More states: [list and filters](images/user-guide/screen-reference/org-work-order-list.jpg).

* **Heuristics.** Visibility of system status: each order lists its number, type, status and the
  assigned people with "Picked up" or "Assigned". Error prevention: the form marks the site,
  what-to-do, target-date and hours fields and moves focus to the first field with an error.
  **Delete for good** asks first. User control: **Reopen** undoes a close.
* **Keyboard and names.** The **Status** and **Pickup** filters are button groups with
  `role="group"` and the names "Filter by status" and "Filter by pickup". Each chip has
  `aria-pressed`. Each field has a visible label; required fields say "(required)". An error
  field has `aria-invalid` and `aria-describedby`. The delete confirmation opens with focus on
  **Cancel**. Each order section has a name, for example "People assigned to work order 12".
* **Contrast.** See the table above (selected chip, sunken rows, error text).

#### Schedule a work party

**Purpose.** An admin sets the time, meeting point, hazard briefing, roles, spots and
certificate types for a party on one work order.

![Schedule a work party](images/user-guide/screen-reference/org-work-party.jpg)

* **Heuristics.** Recognition rather than recall: the header shows the order number, title and
  site. Error prevention: a First Aider role is in the form from the start, and **Schedule work
  party** is disabled when the organization has no certificate type. The form links to
  **Add a certificate type**.
* **Keyboard and names.** The form has `fieldset` groups with legends (**Time and place**,
  **Volunteer roles**, one per role). Start and End are native `datetime-local` inputs. Each
  **Remove** button has a name such as "Remove General Labourer". An error opens the certificate
  list if it is closed, then moves focus to the field. **Cancel** is a link back to the order.
* **Contrast.** The field borders use ink-2 on surface (5.40:1 day). Errors use clay-ink on
  surface (5.19:1 day, 5.75:1 night).

#### Site condition review

**Purpose.** An admin filters reported conditions, sets the severity, marks a condition reviewed
and selects conditions of one site for a work order.

![Site condition review](images/user-guide/screen-reference/org-site-conditions.jpg)

* **Heuristics.** Visibility of system status: each card shows "Severity: …" and "Status: …" in
  text. Error prevention: a resolved condition or a condition in an order cannot be selected. A
  condition from a second site shows an alert. **Create work order** is disabled until a
  condition is selected, then shows the count.
* **Keyboard and names.** The Site, Severity and Status filters are labelled native selects. Each
  card has the checkbox "Select condition N" and the select "Severity for condition N". The photo
  has the alternative text "Photo of condition N". **Open in a map** and **See the after photo**
  open a new tab; the link text does not say so.

#### Volunteer hours

**Purpose.** An admin reports completed and running volunteer time for a date range.

![Volunteer hours report](images/user-guide/screen-reference/org-volunteer-hours.jpg)

![Volunteer hours with a completed shift](images/user-guide/screen-reference/org-volunteer-hours-demo.jpg)

More states: [empty results](images/user-guide/screen-reference/org-volunteer-hours-result.jpg).

* **Heuristics.** Error prevention: an empty or reversed range disables **Run report** and shows a
  text alert. Visibility of system status: "Loading volunteer hours." has `role="status"`. The
  two result sections have their own headings, "Completed time: …" and "Still clocked in".
* **Keyboard and names.** The form has the name "Hours report date range". **Start date** and
  **End date** are native date inputs inside their labels. The back link is named **Admin**,
  but it opens the page titled **Organization**.

#### Organization sites

**Purpose.** An admin picks an organization, adds a site that is not in the provincial data and
opens the organization's sites.

![Organization sites](images/user-guide/screen-reference/org-sites.jpg)

* **Heuristics.** Visibility of system status: each site row says "Boundary saved" or "No
  boundary yet" in text. "N was added." has `role="status"`. Help: the name hint says "For land
  that is not in the provincial data."
* **Keyboard and names.** The back link is an icon with the name "Back to organization tools".
  The organization select and the site name have visible labels. Each site row is one link.

#### Certification types

**Purpose.** An admin adds a certification type (name, description, issuer and **Expiry date
required**) or edits the description, issuer and expiry rule of a type.

![Certification types](images/user-guide/screen-reference/org-certification-types-demo.jpg)

An admin with no organization sees "No organization is assigned to your admin account."
([screenshot](images/user-guide/screen-reference/org-certification-types.jpg)).

* **Heuristics.** Error prevention: an empty or duplicate name shows an error under **Name** and
  moves focus to it. Visibility of system status: "N was saved." has `role="status"`. The list
  shows "Expiry date: Required" or "Optional" in text.
* **Keyboard and names.** **Edit** buttons have names such as "Edit First Aid". Selecting **Edit**
  moves focus to **Description**. During a save the submit button uses `aria-disabled`, so focus
  stays on it.

#### Organizations

**Purpose.** An admin searches organizations by name and opens one to see its linked sites
(F023). The screen reference has no screenshot of this screen.

* **Keyboard and names.** **Search organizations** is a labelled search input. Each result is one
  link. An empty result says "No organizations match your search." in a `role="status"` line.
  See the F023 paragraph in [5.2](#52-heuristics-in-the-v2-and-sprint-4-screens) for edit and
  removal.

#### Report a condition and add an asset (site page)

**Purpose.** A volunteer reports a problem at a site. An admin records an asset.

![Report a condition](images/user-guide/screen-reference/site-report-condition.jpg)

![Add an asset](images/user-guide/screen-reference/site-add-asset.jpg)

More states: [conditions, assets and boundary on the site page](images/user-guide/screen-reference/site-conditions-assets-boundary.jpg).

* **Heuristics.** Match with the real world: "What is the problem", "Belongs to", "Use my
  location". Visibility of system status: "Your report was saved." and "Asset saved." have
  `role="status"`. A pin error, failed photo upload or failed save shows a `role="alert"` message
  and keeps the values.
* **Keyboard and names.** **Report a condition** has `aria-haspopup="dialog"` and opens a native
  `<dialog>` sheet. The pin fields are in a `fieldset` with the legend **Pin (required)**. A pin
  error is linked to **Latitude** and **Longitude**. Enter or Space on a map pin moves focus to
  its report in the list. The inline asset form has the name "Add asset" or "Edit asset". Opening
  it moves focus to **Type**. **Save** and **Cancel** return focus to the button that opened it.
  Each **Edit** button names its asset.

#### Access terms editor (classic)

**Purpose.** An admin edits the two statements that applicants accept (US 5.0.8). Manage links to
it under **Classic tools**.

![Access terms editor](images/user-guide/screen-reference/admin-access-terms.jpg)

* **Heuristics.** Visibility of system status: the page shows **Updated by** and **Updated at**.
  "The terms were saved." has `role="status"`. Error prevention: an empty term shows an error
  and the save does not start. A save that cannot be confirmed disables **Save terms** and shows
  **Reload page**.
* **Keyboard and names.** **Access term 1** and **Access term 2** are textareas with `label`
  and `htmlFor`. An error sets `aria-invalid`, links the message with `aria-describedby` and
  moves focus to the first invalid term. The fields and button show a 2px `#356B43` focus ring.

### Interface wording (#690)

On **Create Account**, **Site inspections in your browser** introduces filing reports and viewing
inspection data. **Membership settings** lists groups only when the feature is enabled.
The back links on **Work orders**, **Site conditions** and
**Volunteer hours** name their destination, **Organization**. The hub directs users to the site page
for boundaries and assets. **Search people** names everyone the assignment search can find.
**Inspected in the last 365 days** tells Admins which sites the count includes.
These names support consistency and match the tasks users perform. The links and search field have
accessible names and are reachable with Tab.

At rest, the **Membership settings** description has contrast of 5.40:1 by day (`#5B6B61` on
`#FBFAF5`) and 6.33:1 by night (`#A9BFA3` on `#1B3A2A`). Both meet the WCAG AA minimum
of 4.5:1 for normal text.

---

# UI/UX Design (Winter 2026)

*Inherited from the Winter 2026 team. We keep the content below for reference only. We do not update it for Fall 2026.*

## Protected Areas Inspection App
### UI / UX Design Documentation - v3.0
#### Design System Reference for Development Teams
`Next.js` · `Tailwind CSS` · `Supabase` · `AWS`

---

## 1. Introduction

### 1.1 Purpose

This document defines the complete UI/UX design system for the SAPAA (Stewards of Alberta's Protected Areas Association) web application. It covers design principles, usability heuristics, accessibility considerations, responsive design patterns, and component-level implementation guidance for the web (Next.js) platform.

Consistency is critical. Every page must follow the patterns described here so that users experience a coherent interface across all screens and workflows.

### 1.2 Technology Stack

| Area | Technology |
|---|---|
| Framework | Next.js (App Router, TypeScript) |
| Styling | Tailwind CSS - utility-first, inline class names only |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth with `ProtectedRoute` wrapper |
| Drag and Drop | `@dnd-kit/core` + `@dnd-kit/sortable` |
| Maps | Leaflet (SSR-guarded with mounted state) |
| Charts | Chart.js via `react-chartjs-2` |
| Icons | `lucide-react` (primary), `@mui/icons-material`, `react-icons` |
| UI Components | `@mui/material` v7 (selective use alongside Tailwind) |
| Guided Tours | `react-joyride` (in-app tutorials) |

### 1.3 Application Pages

| Route | Component | Purpose |
|---|---|---|
| `/sites` | HomeClient | Public site listing |
| `/detail/[namesite]` | SiteDetailScreen | Single site view |
| `/detail/[namesite]/new-report` | NewReportPage | New inspection report form |
| `/detail/[namesite]/edit-report/[responseId]` | EditReportPage | Edit existing report |
| `/gallery` | GalleryPage | User image gallery with search and filtering |
| `/login`  | LoginPage | User login page |
| `/signup` | SignupPage | User sign up page |
| `/terms` | TermsContent | Terms of service page |
| `/admin/dashboard` | Dashboard | Admin analytics and stats |
| `/admin/account-management` | AccountManagementPage | User account administration |
| `/admin/sites` | AdminSitesPage | All sites management |
| `/admin/sites/[id]` | AdminSiteDetails | Site management |
| `/admin/gallery` | GalleryPage | Admin image gallery with search and filtering |
| `/admin/form-editor` | FormEditorPage | Form section and question editor |
| `/` | Home | Redirects to `/login` |
| `/profile` | ProfilePage | Profile of the signed-in user, with the edit form (US 1.0.1, 1.0.2) |
| `/people/[personId]` | ProfilePage | Read-only profile of another person (US 1.0.1) |
| `/reports` | ReportsPage | All current inspection reports, with the site and the submitter |
| `/admin/sites/archived` | ArchivedSitesPage | Archived sites: restore or delete permanently (US 2.0.4) |
| `/admin/reports/archived` | ArchivedReportsPage | Archived reports: restore or delete permanently (US 7.0.8) |
| `/api-docs` | ApiDocsPage | Swagger UI for the API routes |
| `/error` | ErrorPage | Error page after a failed server sign-in |
| `/auth/auth-code-error` | AuthCodeErrorPage | Error page after a failed OAuth or email confirmation |

Protected routes require a session. An unapproved user can open `/sites` to check their status
and `/access-request` for the OAuth request flow. Other protected pages redirect to `/sites`.

The interactive wireframe does not draw these screens of the code: the KML import modal on Admin: Sites (US 6.0.1), the archived sites and archived reports lists, the "Assign steward" control on the Site page (US 3.0.2), and the "Awaiting Admin Approval" screen. The [wireframe page](interactive-wireframe/index.md#screens-in-the-code-that-the-wireframe-does-not-draw) describes them in text.

---

## 2. Design Principles

### 2.1 Visual Consistency

Maintain a consistent visual language to reduce cognitive load and build user confidence.

**Unified navigation shell:**
Consistent header with SAPAA logo, gradient green background, and navigation elements. Both User and Admin pages use a hamburger menu for navigation.

![UI Header User](images/ui_header_user.png) 
![UI Header Admin](images/ui_header_admin.png)

**Standardised colour palette:** Primary green (`#254431`, `#356B43`) for headers and primary actions. White (`#FFFFFF`) for content cards. Light grey (`#F7F2EA`, `#E4EBE4`) for dividers and secondary surfaces. Red (`#B91C1C`) for destructive actions.

**Typography hierarchy:** Page titles at large and bold (24–32px). Section headers at medium and semi-bold (18–20px). Body text at regular weight (14–16px). Supporting text at smaller regular (12–14px).

### 2.2 Clear Visual Hierarchy

Guide attention using size, weight, colour, and spacing.

**Card-based layout:** Major information chunks are grouped into cards (e.g., Site Details, Naturalness Details, Analytics charts, Account tiles). Cards use consistent padding, rounded corners, and subtle shadows.

![UI Card Based Layout](images/ui_card_based_layout.png) 


**Strategic emphasis:** Primary actions use filled green buttons with high visual weight (e.g., Preview PDF, Sync Now, Login). Secondary actions use outlined buttons or lower-contrast styling.

![UI Strategic Emphasis](images/ui_primary_secondary_buttons.png)


**Consistent spacing:** Padding inside cards (16–24px) and consistent vertical spacing between sections (16–32px) creates rhythm and improves readability.

### 2.3 Progressive Disclosure

Show only what users need at each step, and reveal more detail on demand.

**Inspection Reports:** Tabs for By Date and By Question instead of one long view. Expandable sections for detailed observations.

![UI Tabs](images/ui_view_compare_date_question_tabs.png) 

**Site Details:** High-level information at the top (name, location, key metrics). Detailed observations and naturalness details appear further down in separate cards.

![UI Site Details](images/ui_site_details.png) 

**Admin Features:** Admin-specific features are not visible to regular users. Admin navigation is accessible via menu or dedicated button.

### 2.4 Action-Oriented Design

Make key tasks obvious and easy to complete.

**Button hierarchy:** Primary uses solid green, often full width. Secondary uses outlined or low-emphasis styling. Destructive uses red with a clear label.

![UI Button Hierarchy](images/ui_button_hierarchy.png) 


**Immediate feedback:** Counters and indicators update live as users interact. Loading states show progress indicators. Lists and cards visually respond to user interaction.

![UI Counters Feedback](images/ui_counters_feedback.png) 

![UI Loading Feedback](images/ui_loading_wheel.png) 

---

## 3. Usability Heuristics (Nielsen's 10)

### 3.1 Visibility of System Status

The system always keeps users informed about what is going on.

**Web:** Loading spinners appear during data fetches. Page titles reflect the current location. Active navigation items are highlighted. Search results show a count of sites found.

![UI Site Title](images/ui_site_page_title.png) 

![UI Highlighted Item](images/ui_highlighted_item.png) 

![UI Search Result Count](images/ui_search_result_count.png) 


**Why this matters:** Users can see that their actions are working and understand where they are in the app, reducing confusion and frustration.

### 3.2 Match Between System and the Real World

The application uses terminology that stewards already know: Naturalness Score, Recreational Activities, Observations. The SAPAA Map uses Google Maps (mobile) and Leaflet (web) with familiar map interactions. Inspection questions are labelled with codes (Q52, Q62, etc.) that match existing steward workflows.

![UI Steward Terminology](images/ui_steward_terminology.png) 

**Why this matters:** Familiar language and visuals reduce training time and make the app feel like a natural extension of existing workflows.

### 3.3 User Control and Freedom

Provide clearly marked exits and ways to undo actions.

**Web:** Back buttons appear on all detail pages. Modal dialogs can be closed with the X button or by clicking outside. Cancel buttons appear on forms. Breadcrumb navigation is used where applicable.

![UI Back Button](images/ui_back_button.png) 

![UI Cancel Button](images/ui_cancel_button.png) 


**Why this matters:** Users feel safe exploring features because they know they can easily back out or adjust their choices.

### 3.4 Consistency and Standards

Follow platform conventions and maintain internal consistency.

**Web:** Consistent header design across all pages. Button styles are standardized (primary, secondary, destructive). Form inputs follow the same styling. Card components are reused throughout.

**Why this matters:** Once users learn basic patterns, they can apply them everywhere in the app.

### 3.5 Error Prevention

Design to prevent errors before they happen.

**Web:** Form validation prevents invalid submissions. Confirmation dialogues guard against destructive actions. Disabled states prevent invalid interactions. Clear error messages guide users to a resolution.

![UI Form Validation](images/ui_form_validation.png) 

![UI Error Message](images/ui_error_message.png) 

**Why this matters:** Preventing mistakes saves time and protects data integrity.

### 3.6 Recognition Rather Than Recall

All fields are clearly labelled: Region, Area (HA/AC), Naturalness Details, and so on. Status badges show inspection recency with colour coding, so users do not need to calculate dates themselves.

![UI Field Labels](images/ui_field_labels.png) 


**Why this matters:** Users do not have to remember information across screens; they can recognise it instead.

### 3.7 Flexibility and Efficiency of Use

Provide accelerators for expert users while keeping the interface simple for novices.

**Multiple access paths:** Inspection reports can be viewed By Date (chronological workflow) or By Question (comparison/analysis workflow).

![UI Efficient Workflow](images/ui_efficient_workflow.png) 

**Smart defaults:** PDF generation starts with all fields selected, so users typically only need to deselect a few. Search is always available. Sort options are remembered.

![UI Smart Defaults](images/ui_smart_defaults.png) 

**Why this matters:** New users can follow straightforward flows, while experienced users can speed up their work with bulk actions and shortcuts.

### 3.8 Aesthetic and Minimalist Design

Interfaces should not contain irrelevant or rarely needed information.

Each screen is focused on one main task: view analytics, inspect a site, manage accounts, or generate a PDF. A limited colour palette (green, white, grey, and red for warnings) keeps the interface clean. Cards group only related information with enough white space for breathing room.

![UI Aesthetics and Minimalist Design](images/ui_aesthetics_minimalist_design.png) 

**Why this matters:** A clean interface makes it easier to focus on what matters and reduces cognitive overload.

### 3.9 Help Users Recognise, Diagnose, and Recover from Errors

Error messages should be expressed in plain language, indicate the problem, and suggest a solution.

**Web:** Error messages are displayed in red with clear visibility. Form validation shows specific field errors. Network errors provide retry buttons. 404 pages guide users back to main content.

![UI Visible Errors](images/ui_visible_error_message.png) 

**Why this matters:** Users can quickly understand what went wrong and how to fix it rather than feeling frustrated.

### 3.10 Help and Documentation

Help should be easy to find, focused on the user's task, and list concrete steps.

A user manual is available as an app tutorial. In-app tooltips and hints are provided where appropriate. Clear labels and placeholders guide users through forms. Status messages explain what actions do (e.g., "Syncing data..."). Page titles and descriptions provide contextual orientation throughout the web application.

![UI In-app Tooltips](images/ui_help_tooltips.png) 


**Why this matters:** While the interface should be self-explanatory, having documentation available helps users learn advanced features.

---

## 4. Accessibility

### 4.1 Web Application

- **Keyboard navigation:** All interactive elements are keyboard accessible.
- **Screen readers:** Semantic HTML and ARIA labels are used where needed.
- **Colour contrast:** All text meets WCAG AA standards.
- **Focus indicators:** Clear focus states are provided for keyboard navigation.
- **Responsive design:** Mobile-first approach using Tailwind breakpoints. See Section 22 for full responsive design specification.
- **Alt text:** All images include descriptive alt text.
- **Touch targets:** Interactive elements meet minimum 44x44px touch target size for mobile accessibility.

---

## 5. Colour Palette

The classic palette and the v2 base palette are defined in `webapp/app/globals.css` and exposed
through the Tailwind theme. Classic pages use names such as `text-brand-deep`, `bg-page-cream`
and `border-border-soft`. Inline CSS and SVG use `var(--token-name)`. Colours used only once
stay inline. `webapp/app/v2/forest.css` maps its existing names to the global Boreal tokens and
keeps its night theme overrides. The classic and v2 greens keep their different values.

Task #380 also moves repeated page, header, action and icon gradients, and field focus styles,
to five `classic-*` CSS utilities. The shared primary action sets the default size and colour.
Standard v2 buttons keep 14px corners. V2 pill buttons keep their shape, and compact actions
can use a 44px minimum height. Section 5.3 lists the contrast changes from #368 and #371.
Charts and classic map layers read the global colour values before they draw. Their drawing
tools require resolved colour values. Human visual review of classic pages and both v2 themes
is still pending.

The November 11 merge repair keeps the incoming `sprint-4` report counts, dates, export error
alerts and accessible control names. Its summary charts, access status and terms editor now
use the global tokens. The terms fields use `input-border-strong` (`#65796C`). This keeps their
existing contrast and keyboard focus styles. Single-use colours stay inline.

![UI Colour Palette](images/ui_colour_palette.png) 

### 5.1 Primary Brand Colours

| Token | Hex | Usage |
|---|---|---|
| Forest Dark | `#254431` | Page titles, section headings, strong text, header gradient start |
| Forest Mid | `#356B43` | Buttons, active states, icons, header gradient end, links |
| Forest Light | `#86A98A` | Hover states, muted header text, secondary borders |

### 5.2 Background Colours

| Token | Hex | Usage |
|---|---|---|
| Warm Cream | `#F7F2EA` | Page background gradient from/to, preview panels, alternating rows |
| Cool Sage | `#E4EBE4` | Page background gradient via, borders, chips, hover fills |

### 5.3 Text Colours

| Token | Hex | Usage |
|---|---|---|
| Deep Charcoal | `#1E2520` | Primary body text, high-contrast content |
| Forest Dark | `#254431` | Heading text, stat numbers, labels |
| Muted Sage | `#5B655D` | Captions, metadata, labels, placeholder text |

### 5.4 Status and Semantic Colours

| Pair | Usage |
|---|---|
| `#B91C1C` / `#FEE2E2` | Error states, required badges, destructive actions |
| `#7F1D1D` / `#FEE2E2` | Needs Review status badge (more than 730 days) |
| `#065F46` / `#D1FAE5` | Success, Recent inspection badge (fewer than 180 days) |
| `#92400E` / `#FEF3C7` | Past Year badge (181–365 days) |
| `#9A3412` / `#FFEDD5` | Over 1 Year badge (366–730 days) |
| `#475569` / `#F1F5F9` | Never Inspected badge |

### 5.5 Gradients

```
Header:     bg-gradient-to-r from-[#254431] to-[#356B43]
Background: bg-gradient-to-br from-[#F7F2EA] via-[#E4EBE4] to-[#F7F2EA]
Button:     bg-gradient-to-r from-[#356B43] to-[#254431]
```

---

## 6. Typography

Typography is primarily handled through Tailwind utility classes, with global font setup in `app/globals.css`.
The current web implementation loads Google Fonts `Inter` (body/UI) and `DM Sans` (headings), then applies them globally.

### 6.1 Type Scale

| Class | Usage |
|---|---|
| `text-3xl font-bold` | Page titles (always white inside headers) |
| `text-2xl font-bold text-[#254431]` | Section headings within page body |
| `text-xl font-bold text-[#254431]` | Sub-section headings, card titles |
| `text-base` / `text-sm text-[#5B655D]` | Body text, subtitles in headers |
| `text-sm font-semibold text-[#5B655D] uppercase tracking-wide` | Label / caption above inputs and stat cards |
| `text-3xl font-bold text-[#254431]` | Stat numbers on cards |
| `text-xs font-semibold` | Badges, chips, type indicators |
| `text-[10px] font-bold uppercase tracking-tight` | Micro-labels (Hidden badge, Live Draft pill) |

### 6.2 Key Rules

- Never use `text-4xl` or larger inside the body area. Reserve large text for the header only.
- All label text above inputs must be uppercase with `tracking-wide`.
- Stat numbers always use `text-3xl font-bold text-[#254431]` regardless of which page they appear on.
- Truncate long strings with the `truncate` class rather than wrapping.

---

## 7. Page Layout

### 7.1 Outer Page Shell

Most pages wrap their return in an outer `div` with the warm background gradient. This is the dominant pattern and should be used for new pages unless the page has a specific layout requirement.

```tsx
<ProtectedRoute requireAdmin>
  <div className="min-h-screen bg-gradient-to-br from-[#F7F2EA] via-[#E4EBE4] to-[#F7F2EA]">
    {/* Header */}
    <div className="bg-gradient-to-r from-[#254431] to-[#356B43] ...">
      ...
    </div>   {/* header closes HERE */}
    {/* Main Content */}
    <div className="max-w-7xl mx-auto px-6 py-6">
      ...
    </div>
  </div>
</ProtectedRoute>
```

### 7.2 Max Width Constraint

`max-w-7xl mx-auto` is the standard container used across most pages (header interior, main content, alerts).  
Known exceptions exist (for example Form Editor header uses `max-w-[100vw]`) and should be treated as intentional per-page overrides.

### 7.3 Main Content Padding

The main content `div` uses responsive padding: `px-4 sm:px-6 py-4 sm:py-6` on most pages. Inner sections add their own vertical spacing via `mb-6` or `space-y-6`.

### 7.4 Three-Column Admin Layout (Form Editor)

The Form Editor uses a special three-column layout inside the main content area:

- Left sidebar: `w-[220px] flex-shrink-0` - section navigation
- Centre column: `flex-1 min-w-0` - question list and editor
- Right panel: `w-[340px] flex-shrink-0 hidden lg:block` - live preview (desktop only)

The three columns are wrapped in a `flex gap-8` container inside a `DndContext` provider.

---

## 8. Header Component

The application uses a shared green-header style but not one identical markup structure on every page. Most pages use a full-width dark-green banner with logo/title/subtitle and optional right-side actions.

![UI Header Component](images/ui_full_header.png) 

### 8.1 Standard Header (Primary Site/Detail Pattern)

Headers use responsive padding and font sizes to adapt to different screen sizes:

```tsx
<div className="bg-gradient-to-r from-[#254431] to-[#356B43] text-white px-4 sm:px-6 py-4 shadow-lg">
  <div className="max-w-7xl mx-auto">
    {/* Optional back button */}
    <button className="flex items-center gap-1.5 text-[#86A98A] hover:text-white
                        transition-colors mb-4 group">
      <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
      <span className="text-sm font-medium">Back to Sites</span>
    </button>
    <div className="flex items-start justify-between flex-col sm:flex-row">
      <div className="flex items-start gap-4">
        <Image src="/images/sapaa-icon-white.png" alt="SAPAA"
               width={140} height={140} priority
               className="h-12 sm:h-16 w-auto flex-shrink-0 opacity-80 mt-1" />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">{title}</h1>
          <div className="flex items-center gap-2 text-[#E4EBE4] mt-1">
            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="text-sm sm:text-base">{subtitle}</span>
          </div>
        </div>
      </div>
      {/* Right side: badge, status, or user pill */}
    </div>
  </div>
</div>
```

### 8.2 Admin Header (with AdminNavBar)

Admin pages include `AdminNavBar` near the top of the page. Some pages override nav background/shadow using the child selector approach:

```tsx
<div className="[&>nav]:bg-none [&>nav]:bg-transparent [&>nav]:shadow-none
                [&>nav]:px-0 [&>nav]:py-0">
  <AdminNavBar />
</div>
```

![UI Admin Header & AdminNavBar](images/ui_admin_header_navbar.png) 


### 8.3 Header with Action Button (Account Management)

When a page needs a primary action button in the header, it is grouped together with the `AdminNavBar` in a single right-side container:

```tsx
<div className="flex items-center gap-3">
  <button onClick={...}
          className="bg-white text-[#356B43] px-6 py-3 rounded-xl font-semibold
                      hover:shadow-lg transition-all flex items-center gap-2">
    <UserPlus className="w-5 h-5" />
    Add User
  </button>
  <div className="[&>nav]:bg-none [&>nav]:bg-transparent ...">
    <AdminNavBar />
  </div>
</div>
```
![UI Header with Action Button](images/ui_header_action_button.png) 


### 8.4 SAPAA Logo

| Property | Current Usage |
|---|---|
| Source | `/images/sapaa-icon-white.png` |
| Size/CSS | Varies by page (e.g., `140x140` with large header treatment, and compact `24x24` icon in report pages) |
| Alt text | Varies by page (`"SAPAA"` on many headers, `"Logo"` on current new/edit report pages) |
| Priority | Used where appropriate for above-the-fold logo rendering |

### 8.5 Back Button

Back navigation exists on detail/report pages but currently has two variants:

- Text + icon (`"Back to Sites"`) on Site Detail.
- Icon-only circular button (`ArrowLeft`) on New/Edit Report pages.

| Property | Current Usage |
|---|---|
| Text | Site Detail uses `"Back to Sites"`; New/Edit Report currently use icon-only back buttons |
| Icon | `ArrowLeft` used in all back-navigation variants |
| Spacing/Placement | Page-specific (either above header row as text link, or inline in title row as icon button) |

The classic gallery and admin pages use a shared helper for **Back**. It returns to the previous
page from this tab. After a fresh load with no previous page, the admin site detail returns to
**Manage Sites** and the other pages return to **Sites**. Select **Back** with Enter or Space
when the button has focus. `webapp/__tests__/lib/navigationStack.test.ts` checks these paths.

---

## 9. Stats Cards

Two stats card styles exist in the application. The Large Icon style is the preferred convention for all admin pages.

![UI Stats Card](images/ui_stats_card.png) 

### 9.1 Large Icon Style (Preferred - Admin Pages)

Used on the Admin Dashboard, Account Management, and any new admin pages. Features a 48x48 gradient icon container beside the label and value:

```tsx
<div className="bg-white rounded-2xl p-6 border-2 border-[#E4EBE4] shadow-sm">
  <div className="flex items-center gap-4">
    <div className="w-12 h-12 bg-gradient-to-br from-[#356B43] to-[#254431]
                    rounded-xl flex items-center justify-center">
      <Icon className="w-6 h-6 text-white" />
    </div>
    <div>
      <div className="text-sm font-semibold text-[#5B655D] uppercase tracking-wide">
        Label
      </div>
      <div className="text-3xl font-bold text-[#254431]">{value}</div>
    </div>
  </div>
</div>
```

### 9.2 Compact Style (Legacy - Site List Header)

Used only in the HomeClient stats strip. Kept for backward compatibility but should not be used on new pages.

```tsx
<div className="bg-white rounded-xl p-4 border-2 border-[#E4EBE4] shadow-sm">
  <div className="flex items-center gap-2 mb-2">
    <Icon className="w-5 h-5 text-[#356B43]" />
    <div className="text-sm text-[#5B655D] font-medium uppercase tracking-wide">Label</div>
  </div>
  <div className="text-3xl font-bold text-[#254431]">{value}</div>
</div>
```

### 9.3 Stats Grid Layout

| Property | Value |
|---|---|
| Admin Grid | `grid grid-cols-1 md:grid-cols-3 gap-6` |
| Site List Grid | `grid grid-cols-2 md:grid-cols-5 gap-4` (compact strip) |
| Card radius | `rounded-2xl` (large style) / `rounded-xl` (compact) |
| Card padding | `p-4 sm:p-5` (responsive) / `p-6` (large) / `p-4` (compact) |
| Border | `border-2 border-[#E4EBE4]` |

### 9.4 Coloured Card Variants

When a card needs semantic colour (e.g., role summaries, status counts), override the background and border:

| Variant | Classes |
|---|---|
| Green | `bg-[#D1FAE5] border-2 border-[#065F46]/20` |
| Red | `bg-[#FEE2E2] border-2 border-[#B91C1C]/20` |
| Amber | `bg-[#FEF3C7] border-2 border-[#92400E]/20` |

### 9.5 Clickable / Linked Card

When a card is a navigation link (e.g., Image Gallery on the dashboard), wrap it in a Next.js `Link` with block display and hover elevation:

```tsx
<Link href="/admin/gallery" className="block">
  <div className="bg-white rounded-2xl p-6 border-2 border-[#E4EBE4] shadow-sm
                  hover:border-[#86A98A] hover:shadow-lg transition-all h-full">
    ...
  </div>
</Link>
```

---

## 10. Status Badges

Inspection status is communicated through inline coloured badges. Badge style follows the pattern: `rounded-full px-3 py-1 text-xs font-semibold`.

![UI Status Badges](images/ui_status_badges.png) 

### 10.1 Inspection Status Badges

| Label | Text colour | Background | Condition |
|---|---|---|---|
| Never Inspected | `#475569` | `#F1F5F9` | No inspection on record |
| Recently Inspected | `#065F46` | `#D1FAE5` | Within 180 days |
| Inspected This Year | `#92400E` | `#FEF3C7` | 181–365 days |
| Over 1 Year Ago | `#9A3412` | `#FFEDD5` | 366–730 days |
| Needs Review | `#7F1D1D` | `#FEE2E2` | More than 730 days |

### 10.2 Question Type Badges (Form Editor)

| Badge | Condition |
|---|---|
| Required | Shown on question cards when `is_required = true` |
| Hidden | Shown on question card when `is_active = false` - `bg-gray-200 text-gray-600` |
| LIVE DRAFT | Shown on preview panel header when Add Question form is open - `animate-pulse` |

### 10.3 General Badge Pattern

```tsx
{/* Standard badge */}
<span className="text-xs font-semibold px-3 py-1 rounded-full">
  {label}
</span>

{/* Micro badge (10px) for cards */}
<span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-tight">
  {label}
</span>
```

---

## 11. Buttons

![UI Buttons](images/ui_buttons.png) 

### 11.1 Primary Button

Used for the main action on a page or section. Always uses the forest gradient.

```tsx
<button className="flex items-center gap-2 px-4 py-2.5
                   bg-gradient-to-r from-[#356B43] to-[#254431]
                   text-white text-sm font-semibold rounded-xl
                   hover:shadow-lg transition-all disabled:opacity-50">
  <Icon className="w-4 h-4" />
  Label
</button>
```

### 11.2 Secondary / Ghost Button

Used alongside a primary button for cancel or alternate actions.

```tsx
<button className="px-4 py-2.5 border-2 border-[#E4EBE4] text-[#5B655D]
                   text-sm font-semibold rounded-xl hover:bg-[#E4EBE4]
                   transition-all">
  Cancel
</button>
```

### 11.3 Header Primary Button (White on Green)

Used when a primary action lives inside the green header. Background is white with green text to contrast against the dark header.

```tsx
<button className="bg-white text-[#356B43] px-6 py-3 rounded-xl font-semibold
                   hover:shadow-lg transition-all flex items-center gap-2">
  <Icon className="w-5 h-5" />
  Add User
</button>
```

### 11.4 Icon-Only Buttons

Small icon buttons used inside cards and list rows:

| Variant | Classes |
|---|---|
| Edit | `w-7 h-7 rounded-lg text-[#356B43] hover:bg-[#EEF5EF]` |
| Toggle | `p-1.5 rounded-md` - active: `text-[#5B655D] hover:bg-[#F7F2EA]` / inactive: `text-amber-600 bg-amber-50 hover:bg-amber-100` |
| Delete | `w-8 h-8 rounded-lg text-[#B91C1C] hover:bg-[#FEE2E2]` |
| Close | `ml-auto` on alert banners |

### 11.5 Text Link Button

Used for secondary in-body actions like "+ Add a question":

```tsx
<button className="text-sm text-[#356B43] font-semibold hover:underline
                   flex items-center gap-1">
  <Plus className="w-3.5 h-3.5" />
  Add a question
</button>
```

### 11.6 Section Add Button (Sidebar)

Small square icon button in a sidebar header:

```tsx
<button className="w-7 h-7 bg-[#E4EBE4] hover:bg-[#356B43] hover:text-white
                   text-[#356B43] rounded-lg flex items-center justify-center
                   transition-all">
  <Plus className="w-4 h-4" />
</button>
```

---

## 12. Form Inputs

![UI Form Input 1](images/ui_form_inputs1.png) 

![UI Form Input 2](images/ui_form_inputs2.png) 

### 12.1 Standard Text Input

```tsx
<input type="text"
  className="w-full px-3 py-2.5 border-2 border-[#E4EBE4] rounded-xl text-sm
             focus:outline-none focus:border-[#356B43] transition-colors
             placeholder:text-[#5B655D]" />
```

### 12.2 Textarea

```tsx
<textarea rows={2}
  className="w-full px-3 py-2.5 border-2 border-[#E4EBE4] rounded-xl text-sm
             focus:outline-none focus:border-[#356B43] resize-none transition-colors
             placeholder:text-[#5B655D]" />
```

### 12.3 Checkbox

```tsx
<input type="checkbox"
  className="w-4 h-4 text-[#356B43] rounded focus:ring-[#356B43]" />
```

### 12.4 Label Pattern

All input labels follow the same uppercase `tracking-wide` pattern and sit above the input with `mt-1` on the control:

```tsx
<label className="text-xs font-semibold text-[#5B655D] uppercase tracking-wide">
  Field Name
</label>
<input className="... mt-1" />
```

### 12.5 Input Container (Inline Form Card)

When a mini-form appears inline (Add Section form, Edit Question form), it is wrapped in:

```tsx
<div className="bg-white border-2 border-[#356B43] rounded-xl p-5 shadow-md">
  ...
</div>
```

The green border signals that this area is in an active edit state. The form actions bar at the bottom is separated by a top border:

```tsx
<div className="flex gap-2 mt-5 pt-4 border-t-2 border-[#E4EBE4]">
  {/* primary + secondary buttons */}
</div>
```

---

## 13. Cards and Panels

![UI Standard Card](images/ui_standard_card.png) 

### 13.1 Standard White Card

The default content container used throughout the application:

```tsx
<div className="bg-white rounded-2xl border-2 border-[#E4EBE4] shadow-sm p-6">
  ...
</div>
```

| Property | Value |
|---|---|
| Border radius | `rounded-2xl` (preferred) or `rounded-xl` (compact contexts) |
| Border | `border-2 border-[#E4EBE4]` - always 2px, always sage green |
| Shadow | `shadow-sm` at rest, `shadow-lg` on hover (for interactive cards) |
| Padding | `p-6` (standard) / `p-4` (compact sidebar cards) / `p-5` (form cards) |

### 13.2 Sidebar Panel

```tsx
<div className="bg-white rounded-2xl border-2 border-[#E4EBE4] p-4">
  <div className="flex items-center justify-between mb-4">
    <h3 className="text-sm font-bold text-[#254431] uppercase tracking-wide">
      Sections
    </h3>
    {/* action button */}
  </div>
  {/* list */}
</div>
```

![UI Sidebar](images/ui_sidebar.png) 


### 13.3 Sticky Preview Panel

The right-side preview panel in the Form Editor is sticky so it stays visible while scrolling:

```tsx
<div className="bg-[#F7F2EA] rounded-2xl border-2 border-[#E4EBE4] p-5 sticky top-6">
  ...
</div>
```

![UI Sticky Preview](images/ui_sticky_preview.png) 


### 13.4 Active / Selected Card State

Cards that support selection toggle their border when selected:

```tsx
{/* Default */}
border-[#E4EBE4] hover:border-[#86A98A]

{/* Selected */}
border-[#356B43] shadow-sm
```

### 13.5 Empty State Card

```tsx
<div className="text-center py-16 bg-white rounded-2xl
                border-2 border-dashed border-[#E4EBE4]">
  <Icon className="w-12 h-12 text-[#E4EBE4] mx-auto mb-3" />
  <p className="text-[#5B655D] font-medium">No items yet.</p>
  <button className="mt-4 text-sm text-[#356B43] font-semibold hover:underline">
    + Add one
  </button>
</div>
```
![UI Empty State](images/ui_empty_state.png) 

---

## 14. Alerts and Feedback

### 14.1 Error Alert

```tsx
<div className="bg-[#FEE2E2] border-2 border-[#FECACA] text-[#B91C1C]
               px-4 py-3 rounded-xl flex items-center gap-3">
  <AlertCircle className="w-5 h-5 flex-shrink-0" />
  <span className="text-sm font-medium">{error}</span>
  <button onClick={() => setError(null)} className="ml-auto">
    <X className="w-4 h-4" />
  </button>
</div>
```

### 14.2 Success Alert

```tsx
<div className="bg-[#DCFCE7] border-2 border-[#BBF7D0] text-[#166534]
               px-4 py-3 rounded-xl flex items-center gap-3">
  <span className="text-sm font-medium">{successMessage}</span>
</div>
```

![UI Success Alert](images/ui_success_alert.png) 


### 14.3 Alert Behaviour

- Alerts appear immediately below the header, inside the `max-w-7xl mx-auto px-6 pt-4` container.
- Success messages auto-dismiss after 3 seconds using `setTimeout(() => setSuccessMessage(null), 3000)`.
- Error alerts include a manual dismiss button (X icon, `ml-auto`).
- Both use `border-2` (not `border-1`) for visual weight consistency with cards.

---

## 15. Loading States

### 15.1 Full-Page Loader

When a page is loading its initial data, render a centred spinner on the page background:

```tsx
<ProtectedRoute requireAdmin>
  <div className="min-h-screen bg-gradient-to-br from-[#F7F2EA] via-[#E4EBE4]
                  to-[#F7F2EA] flex flex-col items-center justify-center gap-4">
    <Loader2 className="w-12 h-12 text-[#356B43] animate-spin" />
    <p className="text-[#5B655D] font-medium">Loading...</p>
  </div>
</ProtectedRoute>
```

![UI Page Loading](images/ui_page_loading.png) 

### 15.2 Button Loading State

When a save/submit operation is in progress, replace the button icon with a spinning `Loader2`:

```tsx
<button disabled={saving} ...>
  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
  {saving ? 'Saving...' : 'Save Changes'}
</button>
```
![UI Button Loading](images/ui_button_loading.png) 

### 15.3 Leaflet / Map SSR Guard

The Leaflet map component cannot render server-side. Use a mounted state flag to prevent SSR errors:

```tsx
const [mounted, setMounted] = useState(false);
useEffect(() => { setMounted(true); }, []);

{mounted
  ? <Map points={points} />
  : <div className="h-full flex items-center justify-center bg-[#F7F2EA]">
      <Loader2 className="w-8 h-8 text-[#356B43] animate-spin" />
    </div>
}
```

---

## 16. Drag and Drop

The Form Editor implements drag-and-drop question reordering using `@dnd-kit`. These conventions must be followed for correct behaviour.

### 16.1 Setup

```tsx
const sensors = useSensors(
  useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
);

<DndContext
  sensors={sensors}
  collisionDetection={rectIntersection}
  onDragEnd={handleDragEnd}
>
  <SortableContext
    items={currentQuestions.map(q => q.id)}
    strategy={verticalListSortingStrategy}
  >
    ...
  </SortableContext>
</DndContext>
```

### 16.2 Drag Handle

Each sortable item exposes only a grip handle (not the whole card) as the drag trigger. The handle uses `touch-none` and stops click propagation to avoid triggering card selection:

```tsx
<button {...attributes} {...listeners}
  className="touch-none flex-shrink-0 cursor-grab active:cursor-grabbing
             p-0.5 rounded hover:bg-[#E4EBE4] transition-colors"
  onClick={e => e.stopPropagation()}>
  <GripVertical className="w-4 h-4 text-[#5B655D]" />
</button>
```
![UI Drag Handle](images/ui_drag_drop.png) 


### 16.3 Drag Visual Feedback

| State | Classes |
|---|---|
| Dragging card | `opacity-50`, `shadow-lg`, `scale-[1.02]` |
| Drop target section | `bg-[#DCFCE7] border-[#22C55E] scale-[1.03] shadow-md` |
| Section count pill | `bg-[#22C55E] text-white` when over |

---

![UI Drag Visual Feedback](images/ui_drag_drop_feedback.png) 

## 17. UserNavBar

The `UserNavBar` component (`components/HeaderDropdown.tsx`) is the primary navigation component for all steward-facing pages. It renders an animated hamburger menu in the page header.

![UI UserNavBar](images/ui_user_navbar.png)

### 17.1 Structure

The menu is divided into four sections, separated by thin borders:

| Section | Items | Condition |
|---|---|---|
| Admin | Admin Dashboard link | Only visible when `currentUser.role === 'admin'` |
| Pages | Home (`/sites`), Image Gallery (`/gallery`) | Always visible |
| Help | App Tutorial (triggers `onStartTutorial`), Contact Us (mailto link) | Always visible |
| Logout | Logout button | Always visible |

### 17.2 Hamburger Button

```tsx
<button
  onClick={() => setMenuOpen(!menuOpen)}
  title="Open menu"
  className={`w-11 h-11 rounded-full border flex flex-col items-center justify-center gap-[5px] transition-all
    ${menuOpen
      ? 'bg-white/15 border-white/40'
      : 'bg-transparent border-white/25 hover:bg-white/10'
    }`}
>
  {/* Three animated lines → X */}
  <span className={`block w-[18px] h-[1.5px] bg-white rounded-full transition-all duration-200
    ${menuOpen ? 'translate-y-[6.5px] rotate-45' : ''}`} />
  <span className={`block w-[18px] h-[1.5px] bg-white rounded-full transition-all duration-200
    ${menuOpen ? 'opacity-0' : ''}`} />
  <span className={`block w-[18px] h-[1.5px] bg-white rounded-full transition-all duration-200
    ${menuOpen ? '-translate-y-[6.5px] -rotate-45' : ''}`} />
</button>
```

### 17.3 Dropdown Menu

The dropdown is positioned absolutely below the trigger and uses a fixed backdrop for outside-click dismissal:

```tsx
{/* Backdrop — closes menu on outside click */}
<div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />

{/* Menu panel */}
<div className="absolute right-0 top-[calc(100%+8px)] w-60 bg-white rounded-xl
                shadow-xl border border-black/10 overflow-hidden z-50">
  ...
</div>
```

### 17.4 Menu Item Pattern

Each item follows a consistent layout with a 32x32 icon container and label/description:

```tsx
<button className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#f5f5f3] transition-colors">
  <span className="w-8 h-8 rounded-lg bg-[#f0efeb] flex items-center justify-center flex-shrink-0">
    <Icon className="w-4 h-4 text-[#555]" />
  </span>
  <div className="text-left">
    <span className="text-sm font-medium text-[#1a1a1a]">Label</span>
    <p className="text-xs text-black/40">Description text</p>
  </div>
</button>
```

### 17.5 Active Page Bolding

The current page is indicated by bolding the menu item label. The active route is detected via `usePathname()`:

```tsx
<span className={`text-sm text-[#1a1a1a] ${
  pathname === ROUTES.home ? "font-bold" : "font-medium"
}`}>
```

### 17.6 Icon Colour Conventions

| Section | Icon Container Background | Icon Colour |
|---|---|---|
| Admin | `bg-[#f0efeb]` | `text-[#555]` |
| Pages | `bg-[#f0efeb]` | `text-[#555]` |
| Help | `bg-[#eef4fb]` | `text-[#2a6db5]` |
| Logout | `bg-[#fdf0f0]` | `text-[#c0392b]` |

### 17.7 Props

| Prop | Type | Description |
|---|---|---|
| `onStartTutorial` | `() => void` (optional) | Callback to trigger the react-joyride tutorial overlay |

### 17.8 Test-Critical Elements

- Menu trigger button: `title="Open menu"`
- Menu item labels: `Home`, `Image gallery`, `App tutorial`, `Contact us`, `Admin`, `Logout`
- Logout action calls `logout()` then navigates to `/login`

---

## 18. AdminNavBar

The `AdminNavBar` component is shared across all admin pages. Its internal structure must not be modified since UI tests depend on specific elements being present.

![UI AdminNavbar](images/ui_admin_navbar.png) 

### 18.1 Test-Critical Elements

- A home link to `/sites` (currently icon-only `Home`, no visible `"Home"` text label).
- A button with `title="admin dropdown menu"` (hamburger/menu trigger).
- Dropdown item labels (`Dashboard`, `Account Management`, `Sites`, `Form Editor`).

### 18.2 Current Spacing

Current `AdminNavBar` buttons use `p-2` and do not include `ml-2` on the hamburger button.

### 18.3 Inline Rendering in Headers

When rendered inside a page header, `AdminNavBar`'s background is overridden with the child selector approach described in Section 8.2.

---

## 19. Image Upload

The application supports two distinct image upload workflows: homepage gallery uploads (via the `UploadImages` component) and Site Inspection Report (SIR) image attachments (inline within the report form). Both use drag-and-drop with presigned S3 URLs.

### 19.1 Homepage Image Upload (`UploadImages` Component)

The `UploadImages` component (`components/UploadImages.tsx`) provides a floating action button (FAB) and full-screen modal for uploading images to the homepage gallery. It is rendered on the Sites dashboard (`/sites`).

![UI Upload FAB](images/ui_upload_fab.png)

#### FAB (Floating Action Button)

```tsx
<button className="fixed bottom-8 right-8 z-50 flex items-center gap-2 px-5 py-3.5
                   bg-gradient-to-r from-[#356B43] to-[#254431]
                   hover:from-[#254431] hover:to-[#356B43]
                   text-white text-sm font-semibold rounded-full shadow-lg
                   transition-all hover:-translate-y-0.5">
  <Upload size={16} />
  Upload Images
</button>
```

#### Modal Structure

The modal uses a full-screen overlay with a responsive layout that stacks on mobile and sits side-by-side on desktop:

![UI Upload Modal](images/ui_upload_modal.png)

```tsx
{/* Overlay */}
<div className="fixed inset-0 z-[200] flex items-center justify-center
                bg-[#254431]/60 backdrop-blur-md p-4">
  {/* Modal container */}
  <div className="bg-white rounded-2xl w-full max-w-5xl shadow-2xl
                  overflow-hidden flex flex-col max-h-[90vh]">
    {/* Header — gradient banner */}
    {/* Body — scrollable content */}
    {/* Footer — status + action buttons */}
  </div>
</div>
```

#### Drop Zone (Empty State)

When no images are selected, the modal shows a dashed-border drop zone:

```tsx
<div className="border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center
                cursor-pointer transition-colors border-[#E4EBE4] bg-[#F7F2EA]
                hover:border-[#356B43]">
  <ImageIcon size={32} className="mx-auto mb-3 text-[#86A98A]" />
  <p className="text-sm text-[#5B655D]">
    Drop images here or <span className="text-[#356B43] font-semibold underline">browse files</span>
  </p>
  <p className="text-xs text-[#5B655D]/60 mt-1">JPEG, PNG or WebP</p>
</div>
```

#### Per-Image Editor

Once images are added, the editor shows a carousel with navigation and a responsive metadata form:

```tsx
{/* Preview + fields — stacks on mobile, side by side on desktop */}
<div className="flex flex-col lg:flex-row gap-4">
  {/* Image preview */}
  <div className="w-full lg:w-96 flex-shrink-0">
    <img className="w-full object-cover rounded-2xl border-2 border-[#E4EBE4]"
         style={{ maxHeight: '360px' }} />
  </div>
  {/* Metadata fields on cream background */}
  <div className="flex-1 min-w-0 bg-[#F7F2EA] rounded-2xl border-2 border-[#E4EBE4] p-4">
    ...
  </div>
</div>
```

#### Required Metadata Fields

| Field | Type | Validation |
|---|---|---|
| Site | Searchable dropdown | Required — search by name or county |
| Date of Visit | Date picker | Required — max today |
| Photographer | Text input | Required — max 25 characters (no whitespace counted) |
| Identifier | Text input | Required — max 20 characters (short description) |
| Caption | Textarea | Required — longer description |

#### Upload Flow

1. User selects/drops images → `FileEntry` objects created with previews
2. User fills metadata for each image via carousel navigation
3. Completion status tracked: `{completed} / {total} complete`
4. Upload button enabled only when all images have complete metadata
5. Presigned URLs fetched from `/api/s3/presign-homepage-images`
6. Files PUT directly to S3, then metadata rows inserted via `insertHomepageImageUpload`
7. On success, redirects to `/sites?image-upload=true` (triggers success toast)

#### Footer

```tsx
<div className="border-t-2 border-[#E4EBE4] px-4 sm:px-6 py-4 flex-shrink-0">
  {/* Error alert (if upload failed) */}
  <div className="flex items-center justify-between gap-3">
    <p className="text-sm text-[#5B655D]">
      <strong>{completed} / {total}</strong> complete
    </p>
    <div className="flex items-center gap-2 sm:gap-3">
      <button className="... border-2 border-[#E4EBE4] text-[#5B655D] ...">Cancel</button>
      <button data-testid="upload-submit-btn" className="... bg-gradient-to-r from-[#356B43] to-[#254431] ...">
        Upload
      </button>
    </div>
  </div>
</div>
```

### 19.2 SIR Image Attachment (New/Edit Report)

Within Site Inspection Reports, image-type questions render an inline upload zone directly in the form. This is implemented in `app/detail/[namesite]/new-report/MainContent.tsx`.

![UI SIR Image Upload](images/ui_sir_image_upload.png)

#### Drop Zone

```tsx
<div className="border-2 border-dashed rounded-xl p-8 text-center transition-colors
                bg-[#F7F2EA]/30 border-[#E4EBE4] hover:border-[#356B43]">
  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mx-auto">
    <ImageIcon className="w-8 h-8 text-[#356B43]" />
  </div>
  <p className="text-[#254431] font-bold text-lg">Click to upload images</p>
  <p className="text-sm text-[#5B655D] mt-1">PNG, JPG, WEBP up to 10MB each</p>
</div>
```

#### Image Count Indicator

When images are attached, a count banner appears:

```tsx
<div className="flex items-center gap-2 p-3 bg-[#356B43]/10 rounded-lg">
  <ImageIcon className="w-5 h-5 text-[#356B43]" />
  <span className="text-sm text-[#356B43] font-semibold">
    {totalCount} image{totalCount > 1 ? 's' : ''} total
    {persistedImages.length > 0 && ` (${persistedImages.length} previously uploaded)`}
  </span>
</div>
```

#### Image Cards Grid

Attached images display in a responsive two-column grid with metadata fields:

```tsx
<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
  {/* Previously uploaded images — non-removable, shown with Lock icon */}
  {/* Newly selected images — removable, with editable metadata */}
</div>
```

#### Previously Uploaded Images (Edit Mode)

When editing an existing report, previously uploaded images are shown with a lock badge and cannot be removed:

- Green-tinted border: `border-2 border-[#356B43]/40`
- Lock icon with "Previously uploaded — cannot be removed or edited" message
- Read-only caption and identifier fields on cream background

#### New Image Metadata Fields

| Field | Type | Validation |
|---|---|---|
| Caption | Text input | Required — max 25 characters |
| Identifier | Textarea | Required — description of the image |
| Photographer | Text input | Required — max 25 characters |
| Date | Date picker | Required — max today |

#### SIR Upload Flow

1. User drops/selects images on the question's drop zone
2. `LocalImageEntry` objects created with preview URLs
3. User fills caption, identifier, photographer, date per image
4. On form submission, presigned URLs fetched from `/api/s3/presign` (SIR route)
5. Files PUT to S3, then metadata saved to `attachments` table
6. In edit mode, existing attachments shown as locked alongside new uploads

### 19.3 Key Differences Between Upload Contexts

| Feature | Homepage Upload | SIR Image Attachment |
|---|---|---|
| Component | `UploadImages` (shared component) | Inline in `MainContent.tsx` |
| Trigger | FAB button → modal | Drop zone within form question |
| Layout | Full-screen modal with carousel | Inline two-column grid |
| Site selection | Searchable dropdown | Inherited from current site |
| S3 route | `/api/s3/presign-homepage-images` | `/api/s3/presign` |
| DB write | `insertHomepageImageUpload` (function) | `attachments` (table) |
| Edit behaviour | N/A (upload only) | Locked previous + new uploads |
| File types | JPEG, PNG or WebP | PNG, JPG, WEBP (10MB limit) |

### 19.4 Test-Critical Elements

| Test ID | Element |
|---|---|
| `upload-modal` | Site search container in UploadImages modal |
| `upload-submit-btn` | Upload submit button in UploadImages modal |
| `image-upload-{questionId}` | File input for SIR image questions |

---

## 20. Database and Data Layer

### 20.1 Active Tables

| Table | Purpose |
|---|---|
| `form_responses` | Inspection form submissions - primary data table |
| `answers` | Individual question answers (`obs_value`, `question_id`, `response_id`) |
| `questions` | Form question definitions (`form_question`, `question key`, `question_type`) |
| `question_options` | Answer options for radio/checkbox questions |
| `sites_pa` | Protected area site records (`namesite`, `is_active`, `id`) |
| `attachments` | Photos attached to form responses |
| `form_sections` | Form section metadata |
| `ab_counties` | County/region lookup |
| `protected_areas` | Protected area boundaries from the SAPAA-Map KML or KMZ export (`folder`, `fid`, `name`, `area_type`, `geometry`). A row is unique on `(folder, fid)`. The admin KML import fills it (`importProtectedAreasFromStorage`). Signed-in users can only read it. `20261006010000_alter_protected_areas_for_kml_import.sql` dropped the old Alberta Open Data columns (`global_id`, `site_id`, `label_point` and others) |
| `people`, `socials`, `site_stewards` | Profiles, contact details and the steward of each site. See [User Model](user-model.md) |
| `site_page_fields` | The links and other fields that an admin shows or hides on a site page (US 2.0.5, 2.0.10) |
| `homepage_image_uploads` | Photos uploaded from the site page, outside a report |

### 20.2 Postgres RPC Functions

Aggregate queries are implemented as Supabase RPC functions to avoid complex client-side joins:

| Function | Description |
|---|---|
| `get_naturalness_distribution()` | Returns each stored `Q31_Naturalness` answer with its count, from active reports that are not archived |
| `get_top_sites_distribution()` | Returns the 5 sites with the most active reports that are not archived |

All the database functions are in [API Documentation](api-documentation.md#3-database-rpc-functions).

### 20.3 Naturalness Score Normalisation

Raw `obs_value` data for naturalness is inconsistently stored (e.g., "4 - Great", "4 = Great", "Great"). `get_naturalness_distribution` does not normalise it: it groups by the stored text (`20261009000000_archive_site_inspection_reports.sql`). So one score can show as more than one bucket on the dashboard chart.

The web app does normalise it (F012, #476). `naturalnessOf` in `webapp/lib/api/v1/server/db.ts` reads a bare `1` to `4`, a word (`Poor`, `Fair`, `Good`, `Excellent`, or the older `Great` for 4), and a score with a word after `-`, `=` or `:`. The Reports > All row shows its naturalness pill from this score, and the report detail shows the same label. A missing or invalid score shows no pill. The pill is not a control: it is read with the row link and does not change the tab order. Its text and colour are the existing naturalness pill, so the contrast in 5.3 applies.

---

## 21. Testing Conventions

### 21.1 Test IDs

Components commonly use `data-testid` attributes for reliable test selection. Prefer test IDs and stable semantic selectors.  
Current test suites also include some CSS/text selectors where no stable test ID exists.

| Test ID | Element |
|---|---|
| `section-button-{id}` | Section nav buttons in Form Editor sidebar |
| `section-count-{id}` | Question count pill on section buttons |
| `question-card-{id}` | Question row cards in Form Editor |
| `edit-question-button` | Pencil icon button on question cards |
| `edit-question-title` | Title input in Edit Question form |
| `edit-question-subtext` | Subtext textarea in Edit Question form |
| `save-question-button` | Save Changes button in Edit Question form |
| `cancel-button` | Cancel button in Edit Question form |
| `add-question-title` | Title input in Add Question form |
| `add-question-subtext` | Subtext textarea in Add Question form |
| `add-question-key` | Question key input in Add Question form |
| `question-type-{label}` | Type selector buttons (e.g., `question-type-Radio`) |
| `save-new-question` | Add Question submit button |
| `{question} Hide Button` | Toggle button when question is active |
| `{question} Show Button` | Toggle button when question is hidden |

### 21.2 Test-Critical UI Text

The following strings/attributes are currently asserted by parts of the UI test suite:

- Site detail back button: `"Back to Sites"`
- Admin menu trigger title: `"admin dropdown menu"`
- Logo alt text varies by page (`"SAPAA"` and `"Logo"` both exist in current implementation)

### 21.3 Mocking Strategy

AdminDashboard tests require these mocks:

- `@/utils/supabase/queries` - mock the query functions directly
- `react-chartjs-2` - mock `Pie` as a simple `div` with `data-testid="pie-chart"`
- `chart.js` - mock `Chart.register`, `ArcElement`, `Tooltip`, `Legend`
- `@/utils/supabase/server` - mock to prevent `'use server'` import errors
- `global.fetch` - default mock in `beforeEach` returning `{ ok: true, json: async () => ({ items: [] }) }`

Re-apply all query mocks in `beforeEach` after `jest.clearAllMocks()`. Import the Dashboard component only after all mocks are registered.

---

## 22. Responsive Design

The application uses a mobile-first responsive design approach. All responsive behaviour is implemented through Tailwind CSS responsive utility classes — no custom CSS media queries are used (except for dark mode preference detection in `globals.css`).

![UI Responsive Overview](images/ui_responsive_overview.png)

### 22.1 Breakpoints

The application follows Tailwind's standard breakpoint system:

| Breakpoint | Min Width | Usage |
|---|---|---|
| (base) | 0px | Mobile phones — single-column layouts, stacked elements |
| `sm:` | 640px | Large phones / small tablets — two-column grids, inline buttons |
| `md:` | 768px | Tablets — expanded stat grids, increased padding |
| `lg:` | 1024px | Desktop — three-column grids, side-by-side modals, flex-row layouts |
| `xl:` | 1280px | Large desktop — four-column image galleries, wider padding |
| `2xl:` | 1536px | Extra-large — maximum content widths |

### 22.2 Mobile-First Approach

Base styles always target the smallest screen. Larger breakpoints override progressively:

```tsx
{/* Text: small on mobile, larger on tablet+ */}
className="text-2xl sm:text-3xl font-bold"

{/* Padding: tighter on mobile, more spacious on tablet+ */}
className="px-4 sm:px-6 py-4 sm:py-6"

{/* Layout: stacked on mobile, side-by-side on tablet+ */}
className="flex flex-col sm:flex-row"
```

### 22.3 Responsive Grid Layouts

The application uses several responsive grid patterns depending on content type:

| Pattern | Classes | Used For |
|---|---|---|
| Site Cards | `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4` | Site listing, admin sites |
| Image Gallery | `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6` | Gallery pages |
| Stats Strip | `grid grid-cols-2 md:grid-cols-5 gap-4` | Site list dashboard stats |
| Admin Stats | `grid grid-cols-1 md:grid-cols-3 gap-6` | Admin dashboard stat cards |

![UI Responsive Grid](images/ui_responsive_grid.png)

### 22.4 Navigation — Hamburger Menu

Navigation uses an animated hamburger menu accessible on all screen sizes (no separate desktop navigation bar). The `HeaderDropdown` and `AdminNavBar` components implement this:

- **Trigger:** 44x44px button (`w-11 h-11`) with three animated lines
- **Animation:** Lines transform to an X icon when open via `translate-y` and `rotate` transforms
- **Dropdown:** Fixed-width menu (`w-60`) positioned absolutely, with backdrop overlay
- **Backdrop:** `fixed inset-0 z-40` semi-transparent overlay for mobile touch dismissal

```tsx
{/* Hamburger button — always visible, no breakpoint hiding */}
<button onClick={() => setMenuOpen(!menuOpen)}
        className="w-11 h-11 flex flex-col items-center justify-center gap-[5px] rounded-xl
                   bg-white/10 hover:bg-white/20 transition-all">
  <span className={`block h-[2px] w-5 bg-white transition-all duration-300
        ${menuOpen ? 'translate-y-[7px] rotate-45' : ''}`} />
  <span className={`block h-[2px] w-5 bg-white transition-all duration-300
        ${menuOpen ? 'opacity-0' : ''}`} />
  <span className={`block h-[2px] w-5 bg-white transition-all duration-300
        ${menuOpen ? '-translate-y-[7px] -rotate-45' : ''}`} />
</button>
```

![UI Hamburger Menu](images/ui_hamburger_menu.png)

### 22.5 Authentication Pages — Split Layout

Login and signup pages use a two-column split layout on desktop that collapses to single-column on mobile:

```tsx
<div className="grid lg:grid-cols-2 min-h-screen">
  {/* Left panel: branding — hidden on mobile, visible on lg+ */}
  <div className="hidden lg:flex flex-col justify-between relative overflow-hidden
                  bg-gradient-to-br from-[#356B43] via-[#254431] to-[#356B43]
                  text-[#F7F2EA] px-12 xl:px-16 py-12">
    ...
  </div>

  {/* Right panel: form — always visible */}
  <div className="flex items-center justify-center px-6 sm:px-8 lg:px-12 py-12">
    {/* Mobile-only logo (hidden on lg+) */}
    <div className="lg:hidden flex items-center gap-3 mb-8">
      ...
    </div>
    ...
  </div>
</div>
```

![UI Login Responsive](images/ui_login_responsive.png)

### 22.6 Responsive Typography

Text sizes scale up at breakpoints to maintain readability:

| Element | Mobile | Tablet (`sm:`) | Desktop (`lg:`) |
|---|---|---|---|
| Page title (header) | `text-2xl` | `text-3xl` | `text-3xl` |
| Section heading | `text-xl` | `text-2xl` | `text-2xl` |
| Stat numbers | `text-2xl` | `text-3xl` | `text-3xl` |
| Body text | `text-sm` | `text-base` | `text-base` |
| Labels/captions | `text-xs` | `text-sm` | `text-sm` |
| Icon sizes | `w-4 h-4` | `w-5 h-5` | `w-5 h-5` |

### 22.7 Responsive Spacing

Padding and gap values increase at breakpoints:

| Element | Mobile | Tablet (`sm:`) | Desktop (`md:`/`lg:`) |
|---|---|---|---|
| Page padding | `px-4 py-4` | `px-6 py-6` | `px-6 py-8` |
| Card padding | `p-4` | `p-5` or `p-6` | `p-6` |
| Grid gap | `gap-4` | `gap-6` | `gap-6` |
| Button padding | `px-4 py-2.5` | `px-5 py-2.5` | `px-5 py-2.5` |

### 22.8 Responsive Modals

Image preview modals adapt from stacked to side-by-side layout.

```tsx
{/* Modal overlay — responsive padding */}
<div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm
                flex items-center justify-center p-3 sm:p-4 md:p-8">
  {/* Modal content — stacked on mobile, two-column on desktop */}
  <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] flex-1 min-h-0">
    {/* Image viewer: responsive max-height */}
    <div className="max-h-[40vh] sm:max-h-[50vh] lg:max-h-[85vh]">
      <img className="object-contain" ... />
    </div>
    {/* Details sidebar: stacks below image on mobile, fixed 360px on lg+ */}
    <div className="min-h-[220px] sm:min-h-[300px] lg:min-h-0 overflow-y-auto">
      ...
    </div>
  </div>
</div>
```

![UI Responsive Modal](images/ui_responsive_modal.png)

### 22.9 Sticky Report Footer

The new-report and edit-report pages use a responsive sticky footer with section navigation, progress bar, and submit button:

```tsx
<footer className="sticky bottom-0 bg-white border-t-2 border-[#E4EBE4]
                   p-4 md:px-8 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] z-50">
  <div className="max-w-7xl mx-auto flex flex-col gap-4 lg:flex-row lg:items-end">
    {/* Section nav buttons: stacked on mobile, row on sm+ */}
    <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
      <button className="w-full sm:w-auto sm:min-w-[10rem] ...">← Previous</button>
      <button className="w-full sm:w-auto sm:min-w-[10rem] ...">Next →</button>
    </div>
    {/* Progress bar: full width on mobile, fills remaining space on lg+ */}
    <div className="w-full min-w-0 lg:flex-1">...</div>
    {/* Submit: full width on mobile, auto width on sm+ */}
    <button className="w-full sm:w-auto sm:min-w-[13rem] lg:flex-shrink-0 ...">
      Review & Submit
    </button>
  </div>
</footer>
```

![UI Responsive Footer](images/ui_responsive_footer.png)

### 22.10 Responsive Visibility

Use Tailwind's `hidden` and display utilities to show/hide elements at breakpoints:

| Pattern | Classes | Example |
|---|---|---|
| Mobile-only | `lg:hidden` | Compact logo on login page |
| Desktop-only | `hidden lg:flex` | Left branding panel on auth pages |
| Desktop-only (block) | `hidden lg:block` | Live preview panel in Form Editor |

**Important:** Do not use `hidden md:flex` or similar on text that tests must find (see Section 21.2).

### 22.11 Responsive Buttons

Buttons adapt from full-width stacked layout on mobile to inline auto-width on larger screens:

```tsx
{/* Full-width on mobile, auto-width side-by-side on sm+ */}
<div className="flex flex-col sm:flex-row gap-3">
  <button className="w-full sm:w-auto sm:min-w-[10rem] ...">Cancel</button>
  <button className="w-full sm:w-auto sm:min-w-[10rem] ...">Save</button>
</div>
```

### 22.12 Responsive Images

Gallery images and thumbnails use responsive heights:

| Context | Mobile | Tablet (`sm:`) | Desktop (`lg:`) |
|---|---|---|---|
| Gallery card | `h-56` | `h-64` | `h-64` |
| Modal image | `max-h-[40vh]` | `max-h-[50vh]` | `max-h-[85vh]` |
| Header logo | `h-12` | `h-16` | `h-16` |

All images use `object-contain` for proper scaling without distortion.

### 22.13 Files with Responsive Patterns

The following files contain significant responsive design implementation:

| File | Responsive Features |
|---|---|
| `app/sites/page.tsx` | Stats grid (2→5 cols), card grid (1→2→3 cols), responsive header |
| `app/gallery/page.tsx` | Image grid (1→2→3→4 cols), responsive modal |
| `app/login/page.tsx` | Split layout (1→2 cols), hidden/visible panels |
| `app/signup/page.tsx` | Same split layout pattern as login |
| `app/detail/[namesite]/page.tsx` | Responsive site detail, expandable sections |
| `app/detail/[namesite]/new-report/Footer.tsx` | Sticky footer with responsive button layout |
| `app/admin/dashboard/page.tsx` | Responsive chart layout, stats grid |
| `app/admin/sites/page.tsx` | Responsive site management grid |
| `app/admin/gallery/page.tsx` | Responsive gallery grid |
| `app/admin/form-editor/page.tsx` | Three-column layout, preview panel hidden on mobile |
| `app/admin/account-management/page.tsx` | Responsive account cards/table |
| `components/HeaderDropdown.tsx` | Hamburger menu navigation |
| `app/admin/AdminNavBar.tsx` | Admin hamburger menu navigation |
| `components/UploadImages.tsx` | Responsive upload modal |
| `app/terms/TermsContent.tsx` | Responsive text layout |

The classic site gallery uses a dark green X on a light button to close the image view.
Screen readers announce **Close image**. Use Tab to reach the button and Enter or Space to close the image.

### Classic gallery paging

**Load more images** adds the next page to the classic user or admin gallery without clearing the
search. Search includes the images loaded so far. The gallery distinguishes a page with no
matches from the end of the results and shows a retry message if the service is unavailable.
If the server denies access, the gallery clears the loaded cards, closes any photo preview, and
asks the user to sign in again before reloading. These states support visibility of system status
and recovery from errors.

The button is reachable by Tab and works with Enter or Space. Its text and border (`#254431` on
`#FFFFFF`) have a 10.77:1 contrast ratio. The green focus ring (`#356B43`) reaches at least 5.19:1
against the gallery background stops (`#F7F2EA`, `#E4EBE4`). The search note (`#5B655D`) reaches
at least 4.99:1 against those stops. These meet 4.5:1 for normal text and 3:1 for the focus indicator.

---

## Appendix A - Quick Reference

### A.1 Full Colour Tokens

| Token | Value |
|---|---|
| `--forest-dark` | `#254431` |
| `--forest-mid` | `#356B43` |
| `--forest-light` | `#86A98A` |
| `--bg-warm` | `#F7F2EA` |
| `--bg-cool` | `#E4EBE4` |
| `--text-primary` | `#1E2520` |
| `--text-muted` | `#5B655D` |
| `--status-red` | `#B91C1C` / `#FEE2E2` |
| `--status-dark-red` | `#7F1D1D` / `#FEE2E2` |
| `--status-green` | `#065F46` / `#D1FAE5` |
| `--status-amber` | `#92400E` / `#FEF3C7` |
| `--status-orange` | `#9A3412` / `#FFEDD5` |
| `--status-slate` | `#475569` / `#F1F5F9` |

### A.2 Checklist for New Pages

- Wrap the return in a `min-h-screen` container (gradient pattern is preferred for most pages).
- Build the header using a green-banner pattern with page-appropriate variant (standard site-detail header, admin header with `AdminNavBar`, or compact report header).
- Close the header `div` before opening the main content `div`.
- Use the large icon stats card style (Section 9.1) for all new admin stats.
- Prefer the web app tables in Section 20.1 for new work; do not add new dependencies on legacy `sites_*` tables.
- Add `data-testid` to all interactive elements.
- Do not use `hidden md:flex` on text that tests must find.
- Wrap Leaflet maps in a mounted guard (Section 15.3).
- **Use responsive padding:** `px-4 sm:px-6` for horizontal padding, `py-4 sm:py-6` for vertical.
- **Use responsive grids:** Start with `grid-cols-1` and scale up with `sm:grid-cols-2 lg:grid-cols-3`.
- **Use responsive text sizes:** Base at mobile size and scale with `sm:` prefix (e.g., `text-2xl sm:text-3xl`).
- **Stack on mobile, row on desktop:** Use `flex flex-col sm:flex-row` for groups of buttons or inline elements.
- **Full-width buttons on mobile:** Use `w-full sm:w-auto` for action buttons.
- **Test at all breakpoints:** Verify layout at 375px (mobile), 768px (tablet), and 1280px (desktop).

---

## Appendix B - Changelog (v2.0 → v3.0)

### B.1 Summary

Version 3.0 documents the responsive design overhaul implemented during Sprint 5 via the `Sprint-5-ResponsiveUI` branch (PRs #193, #195, #199, #202).

### B.2 Codebase Changes Made

The following responsive changes were applied across the application:

| File | Changes Made |
|---|---|
| `app/sites/page.tsx` | Responsive stats grid (`grid-cols-2 md:grid-cols-5`), site card grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`), responsive header padding/text, new hamburger-based `UserNavBar` integration |
| `app/gallery/page.tsx` | Four-breakpoint image grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`), responsive gap spacing, responsive modal with viewport-relative image heights |
| `app/login/page.tsx` | Split-screen layout (`grid lg:grid-cols-2`), left branding panel hidden on mobile (`hidden lg:flex`), mobile-only compact logo (`lg:hidden`), responsive form padding |
| `app/signup/page.tsx` | Same split-screen responsive pattern as login page |
| `app/detail/[namesite]/page.tsx` | Responsive header with `flex-col sm:flex-row`, responsive text sizes, responsive card grid, expandable sections with responsive padding |
| `app/detail/[namesite]/new-report/page.tsx` | Responsive form layout, responsive section padding |
| `app/detail/[namesite]/new-report/Footer.tsx` | Sticky footer with `flex-col lg:flex-row` layout, full-width buttons on mobile (`w-full sm:w-auto`), responsive progress bar |
| `app/detail/[namesite]/edit-report/[responseId]/page.tsx` | Responsive form editing layout matching new-report patterns |
| `app/admin/dashboard/page.tsx` | Responsive stat cards (`grid-cols-1 md:grid-cols-3`), responsive chart containers, responsive header text |
| `app/admin/sites/page.tsx` | Responsive site management grid, responsive card padding (`p-4 sm:p-6`) |
| `app/admin/sites/[id]/page.tsx` | Responsive site detail layout, responsive image gallery grid |
| `app/admin/gallery/page.tsx` | Responsive gallery grid matching public gallery pattern |
| `app/admin/form-editor/page.tsx` | Preview panel hidden on mobile (`hidden lg:block`), three-column layout collapses to single column |
| `app/admin/account-management/page.tsx` | Responsive account cards, responsive header with action button |
| `components/HeaderDropdown.tsx` | New animated hamburger menu (`w-11 h-11`), three-line-to-X animation, dropdown with backdrop overlay, active page bolding |
| `app/admin/AdminNavBar.tsx` | Admin hamburger menu matching user nav pattern |
| `components/UploadImages.tsx` | Responsive upload modal with `flex-col lg:flex-row` layout |
| `app/terms/TermsContent.tsx` | Responsive text padding and sizing |

### B.3 Key Patterns Introduced

- **Mobile-first responsive classes** (`sm:`, `md:`, `lg:`, `xl:`) added to all page and component files
- **Animated hamburger menu** replaced previous desktop navigation across both user and admin interfaces
- **Responsive grids** replaced fixed-column layouts on all card/gallery pages
- **Split auth layout** with conditional panel visibility (`hidden lg:flex` / `lg:hidden`)
- **Responsive sticky footer** for report forms with stacked-to-inline button progression
- **Responsive modals** with viewport-relative image sizing and stacked-to-side-by-side detail panels
- **Full-width → auto-width** button pattern for mobile/desktop adaptation
- **Responsive typography and spacing** scaling at `sm:` and `lg:` breakpoints across all pages

### B.4 Document Changes

- Section 1.1: Updated scope (removed React Native reference, added responsive design)
- Section 1.2: Added MUI v7, react-icons, react-joyride to tech stack
- Section 1.3: Added `/gallery` and `/terms` routes
- Section 4.1: Added touch target accessibility, cross-referenced Section 22
- Section 7.3: Updated padding to responsive values
- Section 8.1: Updated header code with responsive classes
- Section 9.3: Added site list grid pattern and responsive card padding
- Section 17: New UserNavBar section (hamburger menu, dropdown structure, menu items, active page bolding, icon conventions, props, test elements)
- Section 19: New Image Upload section (homepage UploadImages component, SIR image attachments, drop zones, metadata fields, upload flows, comparison table)
- Section 22: New comprehensive responsive design section (22.1–22.13)
- Appendix A.2: Added 6 responsive checklist items for new pages
- All sections renumbered (17→17 UserNavBar, old 17 AdminNavBar→18, new 19 Image Upload, 18→20 Database, 19→21 Testing, new 22 Responsive)

---

*End of Document*

**Document Version:** 3.0   
**Last Updated:** March 2026     
**Prepared for:** Stewards of Alberta's Protected Areas Association     

## V3 production feedback changes — October 31, 2026

These changes apply to the v2 web interface and its shared report/upload forms.

- **User control and consistency:** List and Map use Name (A–Z) by default. Both offer Name
  (Z–A), Most urgent, and Recently visited. The quick sort and filter dialog use the same URL
  state. Clear all removes search, selection, saved view, county/status, and boundary filters.
- **Visible system state:** the list header states the selected order. Missing required form
  answers show “Required — answer missing” and `aria-invalid`; the mark clears on correction.
  Admin edits to historic reports do not show required badges for unavailable answers.
- **Error prevention:** edit forms retain saved values and do not fill the current date or
  current account into historic fields. Photo metadata edits retain the stored file. Copying
  batch metadata requires an explicit button and leaves individual captions unchanged.
- **Map space:** mobile controls keep icon-only Filters/Expand, a visible sort select, and a
  compact labelled Map key. The legend opens toward the inside of the viewport. The area
  filter is a native centered dialog with a bounded scrolling body. The site filter dialog
  is centered in map mode. The selected-site panel remains compact until Details opens.
- **Keyboard:** native select/radio/checkbox controls support keyboard input. Dialogs contain
  focus, support Escape, and return focus to the trigger. Buttons retain visible focus styles.
  Photo previous/next controls now have accessible names. Closing nested photo forms does not
  propagate Escape or arrow keys to the surrounding photo viewer.
- **Visibility of system status:** saving photo details closes the editor, refreshes the photo
  lists and shows the updated details in the same viewer (#691). The viewer keeps the current
  photo even when the change moves it out of the search results. On **Photos** and in the
  **Photos** tab of Site history, losing access closes the viewer and hides the old photo tiles
  while the list reloads. Select a photo again after the list loads.
- **Contrast:** existing forest, paper, honey, and error colours are retained. Required labels
  use dark red `#B91C1C` on pale red `#FEE2E2`; the error state also has text, so colour is not
  its only signal. Standard controls keep their existing text/background tokens and a minimum
  44-pixel target height.

See the V3 feedback section in [Traceability](traceability-matrix.md) for interaction tests.
Cypress is excluded because repository rules prohibit production-writing tests. Browser phone
emulation is a release check; it does not replace testing on a physical phone.

US 9.0.4 review fix: certification fields use the shared invalid border instead of a fixed border override.
The shared forest and birch focus bands apply to the inspection finish screen and photo viewer.
The birch band has 13.54:1 contrast against canopy. A test checks keyboard focus for empty and
duplicate names. The screen-reader check remains manual.

## Classic permanent site deletion focus — November 24, 2026

This is a Sprint 5 change to the classic archived-sites page. It is not part of the October 31 v2
feedback.

The classic **Permanently Delete Site** dialog puts keyboard focus on **Cancel** when it opens.
This reduces the chance of an unintended deletion and keeps the safe action reachable with Enter.
**Cancel** and **Close permanent delete confirmation** return focus to the button that opened the
confirmation while that button is still available. The Cancel button uses dark gray text and a
matching focus outline against the white dialog footer.

## Recent export recovery — issue #358, November 8, 2026

Recent exports reads the server list, which checks for abandoned jobs before returning status.
An expired job changes from Making to Failed and shows an instruction to start a new export.
A list read failure shows an error. The list polls while a returned job is pending or processing
and stops at a terminal status. The export dialog and single-report button check their job while
it is being made. They show the result next to the export controls and retain the dialog selection.
The dialog shows the open link only while the current settings match the submitted export.
The single-report button tells the user to keep the report page open while the PDF is made.

The PDF cover lists the matching sites, including when the export has one site. A bulk export
with zero matching inspections shows one page with the empty-result message.

This supports visible system status and recovery from errors. The v2 list uses `aria-live="polite"`
for status changes. Failure text uses the existing clay text token, with the word Failed as well
as colour. Calculated contrast is 4.80:1 for `#9A5A2B` on `#F4F1E8`, 5.19:1 on `#FBFAF5`, and
5.75:1 for night text `#E3A274` on `#1B3A2A`. Classic error text `#B91C1C` on white is 6.47:1.
These solid-colour checks meet 4.5:1 for normal text; they do not verify the full screen.

A completed job shows **Open PDF (opens in a new tab)**. The label identifies the tab change
before the user acts. The native link works with Tab and Enter, has a visible focus outline,
and uses the existing secondary button colours or green text on white. The green
`#356B43` on white has 6.3:1 contrast. Closing the PDF tab leaves the app and selection available.
If opening the file fails, the new tab gives recovery instructions. The classic Close button
has an accessible name. The v2 sheet and export dialog support Escape and return focus on close.

`cypress/e2e/pdf_job_status.cy.ts` checks the failure state, new-tab link attributes and keyboard
activation with mocked PDF routes. The client retest includes opening and closing a real PDF tab.

## Go-live email controls — November 1, 2026

- **Findability:** admins have a Manage tab in the main navigation. It opens the Manage page
  with Accounts and approvals, People, Membership settings, Organization tools and API tokens.
  A steward has no Manage tab.
- **User control:** site details show Assign steward or Change steward beside Manage. The
  button opens the existing person search and retains the search if save fails. Use the
  account list for account approval; site stewardship uses the existing person records.
- **Error prevention:** a report's Manage menu has Change report owner. The dialog states
  that Q11 contact email does not control ownership. It also states that the selected
  account can read hidden answers and photos and can edit the report. An admin must select
  an approved account and press Save report owner. A failed save retains that selection.
- **Links:** report values and notes use the shared Markdown link component. External
  content links open a new tab with `noopener noreferrer`; unsupported schemes render as text.
  App navigation remains in the same tab.
- **Keyboard:** the controls use buttons, links, and a labelled native select. Existing
  sheets contain focus and support Escape. The steward dialog returns focus to its trigger.
  No owner is selected by default. The save button is disabled until a target is selected.
- **Contrast:** the controls retain the forest/birch and ink/surface colour tokens. No new
  colour pair is added. Errors have text and an alert role; colour is not their only signal.
  Contrast ratios and the five-tab layout on a physical phone still need human checks.

## US 9.0.1: Contact and emergency details (November 14, 2026)

- **Visibility of system status:** the You page shows saved contact and emergency details below
  the membership card. Empty values say **Not set**. A failed save keeps the editor open with an
  error. A failed T-shirt field read has a retry button.
- **Recognition:** the profile lists each value beside its label. It shows primary email and
  phone markers, the phone kind, and emergency contact name, relationship, phone and notes.
- **Error prevention:** the T-shirt size control is a native select with XS, S, M, L, XL, 2XL
  and 3XL. An invalid email stops the save before any profile action. The email field has
  `aria-invalid` and an error linked with `aria-describedby`. The server checks the email again.
- **User control:** members change the display name in the existing Edit profile form. No
  display name field is added to Edit my details. T-shirt size is the only new form field.
  Only admins can change first, last and other names. Emergency details appear only in the
  owner's membership section.
- **Keyboard:** the existing sheet supports Escape and contains focus. The fields and buttons
  use native controls. The size select uses the standard keyboard controls. There is no new
  keyboard shortcut or pointer-only control.
- **Contrast:** the new sections use the existing ink/surface and ink-2/surface pairs. Email
  errors use clay-ink and error text. No new colour pair is added. A visual contrast check in
  a browser is pending; mock tests check the error text and its accessible link.

## PDF export of inactive reports — November 20, 2026 (F004a, #525)

- **Visibility of system status:** an inspection row in the export dialog says Disabled when
  the report is disabled, and Not published when the report is still a draft. The same rows go
  into the export file, so the count in the dialog and the file agree.
- **User control:** **Select all active** selects every active row. A disabled report starts
  unchecked and is included only when the admin selects it. The export contains only the rows
  that stay selected. The average row in the PDF says **Average Score (exported reports)**.
- **Empty active selection (#629).** When a site or date range contains only disabled reports,
  a status message explains how to select one. A range with an unpublished report and no active
  reports gets its own message. The message uses existing error text (`#B91C1C`) on the error
  surface (`#FEE2E2`) at 5.30:1 and adds no tab stop.
- **Error prevention:** the label is text inside the existing row button, so the accessible
  name includes it. The label uses the existing error text colour on the existing surface.
  The server sets `includeInactiveReports` from the caller's role. A steward's disabled single
  report gets 403, and a steward cannot call the inactive site read.
- **Keyboard and contrast:** the rows are the existing buttons with `aria-pressed`. The change
  adds text only. It adds no tab stop, no shortcut and no colour pair.

### PoC browser acceptance checks — November 17, 2026

The test-only follow-up covers organization/site scope, boundary preview and cancellation,
asset type and location errors, nested sign counts, condition-photo failure recovery and
combined review filters. Error messages and `aria-invalid` checks support error prevention
and recovery; saved values and reload checks support visibility of system status. Existing
keyboard and boundary-file focus checks remain. No UI style, contrast value or keyboard order
changes in this test branch. The new browser cases need a human run; they do not establish
new contrast, screen-reader or deployed acceptance results. See the [test record](test-plan.md#local-poc-browser-follow-up-november-17-2026).

The PR #513 review fix checks the visible summary of a gate and three signs before a failed reload.
It then checks the read error and absence of that summary. This strengthens the error recovery
test without changing the UI, contrast or keyboard controls. Browser execution remains pending.


### Complete site delete impact (#418 follow-up)

Screenshots: [archived sites in v2 Sites](images/user-guide/screen-reference/sites-archived-panel.jpg),
[classic Archived Sites](images/user-guide/screen-reference/admin-archived-sites.jpg).

Both permanent delete dialogs also count work order assignments, work parties, roles,
certificate requirements, sign-ups and distinct unshared condition and completion photos.
A missing count keeps confirmation disabled (error prevention). The labels explain the data
loss before confirmation. Existing count regions keep their scroll and keyboard behavior.
Both archived-sites interfaces have a Retry photo cleanup button, including when the list is
empty. Tab reaches it; Enter or Space starts one request, and the button is disabled until it
finishes. Status and error regions announce the result without relying on color. The button
uses the page text color and a visible border on the existing background. Errors use dark red
text. A cleanup failure says that cleanup is pending while the site delete remains successful.


### Cleanup retry feedback (PR #533, snp05016 review)

The classic archived-sites page clears its pending-cleanup notice only after a successful
retry reports zero pending jobs. The retry control announces completion in its existing status
region. A partial or failed retry keeps the pending notice. This preserves visible state
without contradictory messages. The button, text colors and keyboard behavior are unchanged.
## GPX tracks by visit and latest five (#334) — November 20, 2026

- **Visibility of system status:** the GPX sheet lists the latest five tracks of the site by
  default. Each row names its visit and inspection number, or says **No visit recorded** for an
  older row. The track count stays in the row that opens the sheet. After submitting an
  inspection, reopening the GPX sheet for that site shows the new visit in the picker (#627).
- **User control:** **Show older files (N)** reveals the remaining tracks, and **Show only the
  latest 5** returns to the short list. The control uses `aria-expanded`. Closing the sheet
  resets the list and the visit choice.
- **Error prevention:** a new upload needs a visit. The **Choose .gpx files** button stays
  disabled until the visit is selected. A site with no visits says so and does not offer an
  upload. The server also refuses a visit that is inactive, archived or on another site. A
  steward sees **No visit recorded** when the linked report is archived, because archived
  reports are admin-only; an admin sees the visit.
- **Keyboard:** the visit field is a labelled native select. It takes focus in the normal tab
  order and uses the standard arrow keys. The older-files control is a button with a 44 px
  minimum height and a visible focus outline. Escape closes the sheet and clears the same
  state as the Close button: the visit choice, the file results and the older-files list.
- **Contrast:** the controls use the existing ink/surface, ink-2/surface and brand-primary
  tokens. No new colour pair is added. The visit text is not the only signal for a row; the
  words "Visit" and "No visit recorded" carry the meaning.
- **Record:** the v2 component and the classic dialog share the same rules. Jest tests cover
  the five-row default, the older-files control, the disabled upload, the visit label, the
  Escape reset, the archived visit for a steward and an admin, the refused site and the
  server refusal. No Cypress test is added: the page needs seeded visits, and the repository
  rules prohibit agent Cypress runs. A human browser check remains.
## Asset editing and work order status, issue #365 (November 20, 2026)

- **Recognition and consistency.** Edit opens the existing asset form with saved values. Each
  parent and child asset has an Edit button with the asset name in its accessible label.
  Work order cards use Open, Completed and Combined labels.
- **User control and error prevention.** Cancel discards the edit. Saving disables further save
  requests and Cancel until the request finishes. The parent list excludes the edited asset and
  its descendants. The server also checks the parent chain under one database lock. Invalid
  locations show field errors. A failed request keeps the form values and shows an alert.
- **Visibility of system status.** A successful save announces Asset saved and reloads the asset
  list. Submitting an unchanged edit keeps the form open and announces No changes to save.
  Close and reopen refresh the work order, conditions and volunteer lists. A refused status
  change shows the server message and keeps the saved status.
- **Keyboard.** Edit and Add use native buttons. Opening the form moves focus to Type. Save and
  Cancel return focus to the opening button. Native selects, inputs and buttons support Tab,
  Shift+Tab, Enter and Space. Jest checks opening and return focus.
- **Contrast.** Controls use the existing ink/surface, forest/birch and clay-ink tokens. Errors
  include text and an alert role. Contrast measurements and browser checks for this change are
  pending. The asset Cypress spec includes edit persistence and save-failure recovery cases.
## Report owner picker labels — November 20, 2026 (F014a, #530)

- **Visibility of system status:** the Change report owner select shows the display name, the
  permanent member number and the email of each approved account, for example
  `Amy Bell · SAPAA-000011 · amy@example.com`. A login with no linked person shows its email
  only, so every option stays clear.
- **Match between the system and the real world:** options are sorted by display name. Two
  people with the same name stay apart by their member number and email. A login with no
  display name sorts after the named people.
- **Error prevention:** the option value stays the login id that the reassignment already
  used. A missing optional display field does not change which account gets the report. A
  failed save keeps the selected option and shows the existing error message.
- **Keyboard and contrast:** there is no new control and no new colour. The native labelled
  select keeps its keyboard behaviour, and its text uses the existing ink and surface colours.
