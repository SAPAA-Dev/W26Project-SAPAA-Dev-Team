# Sprint 5 QA: selected-report PDF exports (#591)

This file records the local QA run for [#591](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/591). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Accounts and rows from `webapp/scripts/e2e_seed.js` on the local stack. |
| Result | Pass 0, Fail 0, Blocked 0, Not run 11 (11 cases) |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`), then `node scripts/e2e_seed.js` for the synthetic accounts.
2. The app was built with `next build` and served with `next start -p 3107`. Its environment came from the seed output (local Supabase URL and keys only). The S3 endpoint was set to `http://127.0.0.1:4566` with fake keys, so no AWS request could leave the machine.
3. Run `pdf_export_dialog.cy.ts` (7 of 7 passed) and `f006_site_tools.cy.ts` (6 of 7; see Failures).

No PDF was generated: the export worker did not run on this stack.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-PDF-01 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-02 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-03 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-04 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-05 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-06 | 2026-11-27 | local `a1b9c2ec` | Not run | Partly checked in `f006_site_tools.cy.ts` (F006 AT2): **Deselect all** showed `No inspections selected.` and disabled **Export PDF**. The test then failed on its next step, which is a test defect (see Failures). | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-08 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-14 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-15 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-16 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-17 | 2026-11-27 | local `a1b9c2ec` | Not run | - | The PDF worker and the `R-DISABLED`, `R-UNPUB` and `R-ARCHIVED` fixtures, then read the generated PDFs. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |

## Failures

**`f006_site_tools.cy.ts` F006 AT2 (test defect, not counted as a case).** It failed in both runs. After **Deselect all** the test
clicks `button[aria-pressed="false"]`.first() to select one inspection. The first such button in the dialog is now the
**Empty Answers** option toggle, not an inspection row. **Export PDF** stays disabled, and `cy.click()` fails because the
button is disabled. Source: `webapp/cypress/e2e/f006_site_tools.cy.ts:82`. The selector must point at an inspection row.
Owner: the F006 spec owner.
