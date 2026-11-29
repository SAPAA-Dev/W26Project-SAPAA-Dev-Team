# Sprint 5 QA: keyboard, screen reader and viewport (#577)

This file records the local QA run for [#577](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/577). The case steps and
expected results are in the [Sprint 5 QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md) at `2a6ab9bf`.

| Item | Value |
| --- | --- |
| Date | November 27, 2026 |
| Source | `sprint-5` at `a1b9c2ec411d9f5dc4664a14450e9cffe5da021e` |
| Target | Local Docker Supabase project `webapp` (API `127.0.0.1:54321`, local Storage) and a production build of the app on `localhost:3107`. No hosted Supabase, Vercel or AWS service was used. |
| Tester | Local automated run: Cypress 15.19.0 (Electron, headless), HTTP probes with local seed sessions, and SQL through the database container socket |
| Data | Synthetic only. Accounts and rows from `webapp/scripts/e2e_seed.js` on the local stack. |
| Result | Pass 0, Fail 0, Blocked 0, Not run 32 (32 cases) |

## How the run was made

1. From `webapp/`: `supabase start`, `supabase db reset --local` (75 migrations and `supabase/seed.sql`), then `node scripts/e2e_seed.js` for the synthetic accounts.
2. The app was built with `next build` and served with `next start -p 3107`. Its environment came from the seed output (local Supabase URL and keys only). The S3 endpoint was set to `http://127.0.0.1:4566` with fake keys, so no AWS request could leave the machine.
3. Run `cypress/e2e/pdf_export_dialog.cy.ts` (7 of 7 passed) and `cypress/e2e/f006_site_tools.cy.ts`.

No screen reader was used. Headless Cypress cannot hear announcements, so those parts stay open.

## Results

Credentials, session cookies, token values and signed URLs are left out. "Earlier record" points to
a result on an older commit in the [traceability matrix](../../traceability-matrix.md); it is not
a result for this commit.

| Case | Date | Target | Outcome | Evidence (redacted) | Dependency and owner |
| --- | --- | --- | --- | --- | --- |
| S5-PM-38 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-DEL-25 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-DEL-26 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-28 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-GPX-29 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-AST-15 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-AST-31 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-DASH-22 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-DASH-23 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-OWN-16 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-OWN-17 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-20 | 2026-11-27 | local `a1b9c2ec` | Not run | Keyboard part passed: `pdf_export_dialog.cy.ts` (#366) reached and activated Cancel and Export PDF by keyboard, also after an error. The screen reader part was not run. | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PDF-21 | 2026-11-27 | local `a1b9c2ec` | Not run | Related: `pdf_export_dialog.cy.ts` kept the footer reachable at 568 x 320 and `f006_site_tools.cy.ts` kept the dialog in view at 360 x 560. The 375 px case with a long name and many reports was not run. | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-MEM-10 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-MEM-11 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ORG-23 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ORG-24 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-WO-18 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-WO-19 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-TERM-11 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-TERM-12 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-TERM-13 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PRI-17 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PRI-18 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-21 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-ARC-22 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PROF-15 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-PROF-16 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-X-12 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-X-13 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-X-14 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
| S5-X-15 | 2026-11-27 | local `a1b9c2ec` | Not run | - | A keyboard and screen reader (VoiceOver or NVDA) session at the stated sizes and zoom. Owner: Abhinav Bhattarai (`abhinav-bhattarai8`). |
