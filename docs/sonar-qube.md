# Static Analysis (SonarQube)

This page records the Fall 2026 static analysis of the SAPAA web application. The Winter 2026
results are kept at the end of the page as history.

## 1. What the tool checks

SonarQube is a static analysis tool. It reads the source code without running it. It reports:

- **Bugs.** Code that is wrong or can fail at run time.
- **Vulnerabilities.** Code that an attacker can use.
- **Security hotspots.** Code that needs a human security review.
- **Code smells.** Code that is hard to maintain.
- **Duplication.** Copied blocks of code.
- **Coverage.** The part of the code that the tests run.

SonarQube gives three ratings from A (best) to E (worst): reliability, security and
maintainability. It also gives the technical debt in minutes.

## 2. Scan target

| Item | Value |
| --- | --- |
| Tool | SonarQube Community Build 26.11.0.134175, local Docker container |
| Scanner | `sonarsource/sonar-scanner-cli@sha256:8bb84373f00346f9a579adb7ccb2999f8cd050ab7167fa9ae08a16069de03c84`, 24 November 2026 |
| Source | `webapp/` on `sprint-5`, commit `5e6009cf` |
| Configuration | `webapp/sonar-project.properties` |
| Excluded | `node_modules`, `.next`, `coverage`, `public`, `__tests__`, `*.test.*`, `__mocks__` |
| Tests included | The Cypress specs and support files (about 50 files). The code smell count includes test-only rules such as S2925 and S8783. |
| Not analysed | `public/**`, including the shipped `public/cli/sapaa.mjs`. |
| Coverage input | `webapp/coverage/lcov.info` |
| Date | 24 November 2026 |
| Files analyzed | 453 |
| Non-comment lines | 65,971 |

The scan command:

```bash
cd webapp
npx jest --coverage --maxWorkers=50% --forceExit   # writes coverage/lcov.info
docker run --rm \
  -e SONAR_HOST_URL=http://host.docker.internal:9000 \
  -e SONAR_TOKEN=<token> \
  -v "$PWD:/usr/src" -w /usr/src \
  sonarsource/sonar-scanner-cli@sha256:8bb84373f00346f9a579adb7ccb2999f8cd050ab7167fa9ae08a16069de03c84
```

Do not commit the token. The local server is not a production service. The project key is
`sapaa-webapp`.

The scan ran on a local container that is not kept. The counts come from the SonarQube API on
24 November 2026, and a reader cannot open the dashboard. The digest in the command fixes the
scanner image, so a rerun uses the same scanner.

The coverage run had 4,127 passing tests, 5 failing tests and 289 skipped tests in 4,421 total.
The failures are in three suites: the `sapaa` CLI, the v2 contrast check and the AdminSiteDetails
export. They are test-run results, not results of the static analysis. The coverage file was
complete.

## 3. Results

| Metric | Value | Rating |
| --- | --- | --- |
| Bugs | 76 | Reliability D |
| Vulnerabilities | 5 | Security C |
| Security hotspots | 0 | — |
| Code smells | 1,374 | Maintainability A |
| Technical debt | 10,098 minutes (about 168 hours) | — |
| Duplicated lines | 4.1% | — |
| Coverage | 78.8% | — |
| Line coverage | 76.4% | — |
| Branch coverage | 81.4% | — |
| Quality gate | Passed, Sonar way | — |

The quality gate checks the new-code conditions. This is the first analysis of this project, so
the gate result does not measure the older code.

## 4. Top findings

File and line numbers in this section are at the scanned commit `5e6009cf`; later commits on `sprint-5` can move them.

### 4.1 Vulnerabilities

| Rule | Severity | Location | Finding | Action |
| --- | --- | --- | --- | --- |
| S2245 | Major | `components/KmlImportModal.tsx:40` | `Math.random()` builds the upload folder name in the fallback path. | Replace the fallback with `crypto.getRandomValues`, or refuse if Web Crypto is unavailable. |
| S2245 | Major | `components/GpxTrackUpload.tsx:37` | Same fallback in the GPX upload. | Same fix. |
| S6471 | Minor | `dockerfile:8` | The runtime image runs as `root`. | Add `USER node` to the runner stage after the file copy, and test the image. |
| S4036 | Minor | `scripts/e2e_seed.js:95` | The script finds a command through `PATH`. | Test-only script. Use an explicit path, or accept the finding. |
| S4036 | Minor | `scripts/seed_prototype_demo.js:150` | Same in the demo seed. | Same action. |

Both fallbacks ran only when `crypto.randomUUID` was unavailable.
See [the follow-up](#5-what-the-team-did) for the two upload fixes.

### 4.2 Bugs

The "bugs" measure is 76. It counts the open issues that SonarQube classifies as bugs. It is not
a count of 76 confirmed production failures. Most of the count is two rule groups.

| Rule | Count | Severity | Locations | Finding | Action |
| --- | --- | --- | --- | --- | --- |
| S9383 | 43 | Major | For example `app/v2/_components/map/MapCanvas.tsx:305,326,360`, `app/admin/account-management/page.tsx:67,89`, `services/auth.ts:53` | A promise has no `await`, `.catch()` or `void`. A rejection is lost. | Decide for each call: `await` it, add a rejection handler, or mark it `void` when the failure is not important. |
| S1082 | 23 | Major | Mouse handlers across the app | A mouse event has no keyboard event. A keyboard user cannot use the control. | Add the keyboard path, or use a semantic button or link. |
| S2871 | 2 | Critical | `app/v2/_components/admin/people/ImportWizard.tsx:66`, `app/v2/_components/map/SitesMap.tsx:151` | `sort()` has no compare function. The order depends on UTF-16 values. | Pass a compare function. Use numeric compare for years and `localeCompare` for labels. |
| S2871 | 1 | Critical | `scripts/local_s3.js:107` | Same in a local script. | Add a compare function. |
| S6959 | 1 | Major | `app/v2/_components/map/MapSheet.tsx:97` | `reduce()` has no initial value. An empty list throws. | `ORDER` is a fixed non-empty list, so the code is safe today. Add the first element as the initial value to prevent a future empty list from throwing. |
| S2137 | 1 | Major | — | A special identifier is bound or assigned. | Rename the identifier. |
| S7727 | 1 | Major | — | A function reference goes directly to an iterator method. | Pass a lambda when the method needs the index or the array. |
| S3403 | 1 | Major | — | Strict equality compares two different types. | Fix the comparison. |
| S6439 | 1 | Major | — | A React component renders a non-boolean condition value. | Make the condition boolean. |
| S9011 | 1 | Major | — | A button has no valid `type` attribute. | Add `type="button"` or `type="submit"`. |
| S4158 | 1 | Major | — | An empty collection is accessed or iterated. | Add a guard or an initial value. |

The 43 promise findings and the 23 keyboard findings need a code change with a review of each
call. A blanket fix is wrong: `void` on every promise hides a real failure, and a keyboard handler
on every mouse event can add a duplicate action.

The #569 follow-up sorts membership years as numbers and map swatches by their lowercase hex
values. Local seed images keep the same filename order. The map sheet starts its nearest-position
search with the first position in its fixed list. The table records the original scan results.

### 4.3 Code smells

The top rules by count:

| Rule | Count | Name |
| --- | --- | --- |
| S6759 | 277 | React props should be read-only |
| S3358 | 264 | Ternary operators should not be nested |
| S2925 | 98 | Fixed waits should not be used in tests |
| S6819 | 93 | Prefer a tag over an ARIA role |
| S3776 | 88 | Cognitive Complexity of functions should not be too high |
| S8783 | 56 | Forced browser interactions should not bypass actionability checks |
| S1874 | 47 | Deprecated APIs should not be used |
| S9382 | 37 | Promises should not be awaited sequentially in a loop |
| S6772 | 30 | Spacing between inline elements should be explicit |
| S6479 | 28 | JSX list components should not use array indexes as key |
| S6848 | 20 | Non-interactive DOM elements should not have an interactive handler |
| S9423 (CSS) | 20 | `!important` should not be used |

The code smells do not break a feature. They make the code harder to change. The top two rules
are type and style rules that a lint pass can fix in a separate change.

S2925 and S8783 are test-only rules. They apply to the Cypress specs and support files. The smell
count therefore covers application and test code. The scope table records this boundary, and
`public/cli/sapaa.mjs` is outside the scan.

## 5. What the team did

- This pull request adds `webapp/sonar-project.properties` and this report. It changes no
  application code.
- The 5 vulnerabilities and the top bugs are recorded in issue #569 for a follow-up change.
- The #569 follow-up covers the two S2245 upload findings. KML and GPX use the browser's UUID or
  secure random bytes to create the upload folder. They stop before uploading if both are
  unavailable. The scan results above are from the original run. The new scan is pending.
- The `S9383` group needs one decision per call. A fast fix with `void` on every call hides a real
  failure. The follow-up change must read each call.
- Run the same command after the fixes and update this page with the new numbers.

## 6. Winter 2026 results (history)

The Winter 2026 team ran SonarQube and wrote the report in a Google Doc. It stays for reference.

[View the Winter 2026 SonarQube results](https://docs.google.com/document/d/1Dv6W_VKQBFbD4GxQ4yV4RMGehlkVmxLiNfycjmCnWHo/edit?usp=sharing)

<iframe 
    src="https://docs.google.com/document/d/e/2PACX-1vTY2wWLyxYdVDpdpAP7m5qXCH1U_NvOLoCmV20-F2bvtguBiOYBoQlq00FK0658b2Kh7gZ3LbtJnICn/pub?embedded=true"
    width="100%"
    height="800"
    style="border: none; border-radius: 6px;">
</iframe>
