# Access-terms contract for US 5.0.8

This page gives the reasons for the SQL in
`webapp/supabase/migrations/20261110020000_manage_access_terms.sql`. PR
[#405](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/pull/405) added `access_terms` and
`access_requests` to `sprint-4`. The editor uses `access_terms` as its single source. A human must
apply the migration before this app change can work with live data.

## Apply order

1. `20261106000000_create_access_requests.sql` (PR #405).
2. `20261106030000_bind_access_request_email.sql` (#427).
3. `20261107010000_limit_access_request_reads.sql` (US 5.0.9).
4. `20261110020000_manage_access_terms.sql` (this story), in the same release as the app code of
   PR #407. Do not apply it before that code is deployed: it removes the direct table read and
   insert that the old request page and route use. Do not deploy the code without it: the request
   page shows that access requests are not available, and the request route and the editor fail.

Every step of the migration is safe to run twice.

## Version and request rules

Each version is a new `access_terms` row. It contains both terms, an integer version, the admin
who made it and its creation time. The editor does not change the text of an old version. A save
locks the active row, checks the version the admin read, and replaces the active version in one
transaction. If the transaction fails, the old version stays active. A stale editor must reload.

The request stores the version the applicant accepted and the acceptance time. Existing approved
users do not need to accept the new terms. If terms change while a person fills in a request, the
form must show the new terms and require both acceptances again.

The form now sends its displayed version. The request transaction must lock the active row with
`FOR SHARE` or `FOR UPDATE`, compare that version, and insert only when they match. On a mismatch,
the form must load the current terms and clear both checkboxes. A separate read before the insert
is not sufficient: the terms can change between the read and the write.

`webapp/lib/accessRequestSubmission.ts` is a server-only helper for the request route. It checks
the signed-in user, validates both acceptance flags and the displayed `termsVersion`, and calls
the request transaction with the verified user ID and email. The request route calls the helper.
The OAuth form handles `TERMS_CHANGED` by clearing both checkboxes and reading the active terms again.
This helper needs a signed-in user. The owner of US 5.0.5 must also define how the email sign-up
flow records acceptance when email confirmation does not create a session immediately.

PR #405 also permits authenticated users to read the `access_terms` table directly. The
contract permits public reads of only the active version and its text, without direct table access.
The OAuth request page now uses the read function, and the request route uses the transaction.
The migration revokes the direct table grant. Do not apply it to a deployment of PR #405 alone: it
would stop the old request flow.

PR #405 seeds two terms that differ from the confidentiality terms in issue #306. The terms and
schema owners must reconcile the text before the first version is used. The new text is published
as a new version; the trigger refuses a rewrite of a version that a person may have accepted. PR #405 also sets `updated_by` to null if an admin is deleted;
review that retention rule against the audit requirement. Its `updated_at` trigger changes when an
old row is deactivated, so the editor reads `created_at` as the version's publication time.

## Database functions

The migration adds a length check (1 to 20,000 characters for each term), drops the policy that let
signed-in users read every version, and revokes direct reads of `access_terms` and direct inserts
into `access_requests`. It adds these functions:

* `get_active_access_terms()`: security definer, executable by `anon` and `authenticated`. It
  returns only the active version and its two terms.
* `publish_access_terms(expected_version, new_term_one, new_term_two, editor_user_id)`: service
  role only. It locks the active row, refuses a stale version with SQLSTATE `40001`, refuses an
  empty term or editor with `22023` and a term over 20,000 characters with `22001`, then replaces
  the active version in one transaction.
* `submit_access_request(expected_version, applicant_user_id, applicant_email, ...)`: service role
  only. It locks the active row with `FOR SHARE`, refuses a stale version with `40001`, and stores
  the accepted version. It refuses an email that is not the email of the account in `auth.users`
  with `42501`, the same binding that #427 adds to the insert policy. It is security definer so that
  it can read `auth.users`. The #427 insert policy stays in place in case a later grant restores
  direct inserts.

A trigger refuses a change to `version`, `term_one` or `term_two` of an existing row, so the text
that an applicant accepted cannot change, also outside the app. Publishing only changes
`is_active` of the old row.

`webapp/__tests__/db/access-terms.test.ts` runs these rules on a local Supabase.

The editor's server action checks the approved admin role before it calls the publish function.
The service role bypasses RLS, so its key and the publish call stay on the server. The read-only
function runs with its owner's privileges and returns only the active version and term text. The
function, direct grants, retention rules and request transaction need review together.

The request helper checks `getUser()` and approval, validates both consent flags and all fields,
and passes only the verified user's ID and email to `submit_access_request`. It does not take either
value from the request body. It maps a `40001` response to `TERMS_CHANGED` and does not show the
raw database error. The function is service-role only because its caller supplies the verified user
ID. The admin page shows the editor's name or email, looked up with the service role after the
admin check, and the publication time in Edmonton time. The route passes the result to the form, which then reloads the active version and clears
both checkboxes.

Issue #306 defines five reasons for access: Current SAPAA Member, Invited Guest by the SAPAA Board,
Former Government Steward who has Reclaimed past Inspections, Ministry Official, and Other. The
helper accepts only these reasons. It requires other details when the reason is Other. The OAuth
form uses the options. The email sign-up flow must use them when US 5.0.5 adds it.

The app, textarea and table check use a limit of 20,000 characters per term. The server trims both
terms before publishing. `expected_version` and the public `version` field mean the integer
version, not the row ID. All functions use `create or replace`; the constraint, trigger and policy
changes are safe to repeat.
