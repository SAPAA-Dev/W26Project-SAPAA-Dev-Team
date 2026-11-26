# Sprint 5 organization QA fixtures

This runbook covers the organization and organization site cases in [#590](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/590) and [sections 7.9 and 7.10 of the QA plan](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/2a6ab9bfc976e5cc25e7be9fa2c5e0c5456bd74b/docs/sprint-5-qa-test-plan.md#L796).
It uses US 8.0.2, the F023a guide in #540, and the F023 application and migrations in #541.
The [case record](traceability-matrix.md#sprint-5-organization-qa-590) records results by case.

## Prepare an isolated target

1. Use a fresh local Supabase project set aside for #590. Record the candidate app commit and the
   local database container name. Start the app with this project's URL and keys from the local CLI.
2. Apply the candidate's migrations in order. Check that `20261120173041_remove_unlinked_organization.sql`
   and `20261120183510_rename_organization.sql` are applied before testing rename or removal.
3. Choose a new token of eight lower-case letters or digits. With the local Auth admin client,
   create email-confirmed logins `qa590-<token>-admin@example.test` and
   `qa590-<token>-super@example.test`. Give each login app metadata `{"role":"admin","authenticated":true}`
   and user metadata `{"full_name":"QA590 <token> Admin"}` or `{"full_name":"QA590 <token> Super"}`,
   and use a generated test password. The seed sets `people.is_super_user` only on the linked person
   of the second login, and only when that person is named `QA590 <token> Super`.
4. Run the fixture file from the repository root. Set `qa_organization_db_container` to the new
   project's database container and `qa_organization_token` to the token from the synthetic emails.
   The transaction stops if a login is missing or a fixture name is already in use.

   ```sh
   docker exec -i "$qa_organization_db_container" psql -U postgres -X \
     --set "fixture_token=$qa_organization_token" \
     < webapp/supabase/fixtures/sprint-5-organizations.sql
   ```

The output shows IDs for five named organizations, the count of 1,001 paging organizations and two
linked sites. All names begin with `A QA590 <token>`. Keep the output with the private test notes
and use only fixture labels, counts and response messages in shared evidence.

| Suffix | Test use |
| --- | --- |
| `Linked` | `ORG-LINKED`. Active and archived sites, an administrator, a certification type and a work party. Its fixed UTC creation time is November 23 in Edmonton. |
| `Empty` and `EMPTY` | `ORG-EMPTY` and `ORG-DUP`. The case-sensitive unique constraint on `organizations.name` lets the seed insert both names. Verify conflict before changing the first to a new unique name. Use that unique name for the case-only and same-name checks. |
| `Hidden administrator link` | A linked administrator with no site. Removal should be refused by the server after confirmation. |
| `0 Picker fallback` | A disposable unlinked organization positioned first in a fresh seed. Remember its ID before removal for the missing-detail check. |
| `Page 0001` through `Page 1001` | Verify each paging row shows once. Use a blank search before counting. |

## Run the cases in order

1. Check the Organizations route and full list first. Open linked and unlinked details. Check search
   with a lower-case substring, spaces around the term, only spaces and a term with no match.
2. Add `A QA590 <token> Disposable site` through the Organization sites form. Use `Linked` for this
   case, and switch to `Empty` on the picker to compare lists. Check after reload and from the site's
   detail route. For the new organization case, first confirm `A QA590 <token> New organization` is
   absent. Insert that name into `public.organizations` in the disposable database, then refresh and
   use it to add another synthetic site. Check the persisted `organization_id` and the null boundary.
3. Use the same two differently cased rows for the rename conflict. Rename the linked organization
   and check that its ID and linked sites survive reload. Check Cancel, Escape and Close before any
   removal. Remove `0 Picker fallback` as the Super-User and verify that its old detail is missing.
   Reopen Organization sites to check which remaining organization is selected and add another site
   under the renamed linked organization to verify its detail updates.
4. For the zero-organization checks, use a separate fresh disposable database. Create the two
   synthetic logins and seed the fixtures. Keep only `0 Picker fallback` with the local-only cleanup
   below. It deletes the other `A QA590 <token>` organizations and their linked fixture rows, plus
   the two baseline organizations inserted by the migrations. It checks the full table before
   committing. Use the container name for this separate copy and run through its local Unix socket.

   ```sh
   docker exec -i "$qa_organization_db_container" psql -U postgres -X \
     --set "fixture_token=$qa_organization_token" --set ON_ERROR_STOP=1 <<'SQL'
   begin;

   select set_config('qa.organization_cleanup_token', :'fixture_token', true);

   do $check_target$
   begin
     if inet_client_addr() is not null then
       raise exception 'Run this cleanup through the Unix socket in the separate QA database container.';
     end if;
     if current_setting('qa.organization_cleanup_token') !~ '^[a-z0-9]{8}$' then
       raise exception 'Use an eight-character lower-case test token.';
     end if;
   end;
   $check_target$;

   create temporary table qa590_organizations on commit drop as
   select id from public.organizations
   where name like 'A QA590 ' || :'fixture_token' || ' %'
     and name <> 'A QA590 ' || :'fixture_token' || ' 0 Picker fallback';

   create temporary table qa590_sites on commit drop as
   select id from public.sites_pa
   where organization_id in (select id from qa590_organizations)
      or namesite like 'A QA590 ' || :'fixture_token' || ' %';

   delete from public.work_parties
   where organization_id in (select id from qa590_organizations)
      or work_order_id in (
        select id from public.work_orders where site_id in (select id from qa590_sites)
      );

   delete from public.work_orders where site_id in (select id from qa590_sites);
   delete from public.certification_types where organization_id in (select id from qa590_organizations);
   delete from public.organization_admins where organization_id in (select id from qa590_organizations);
   delete from public.sites_pa where id in (select id from qa590_sites);
   delete from public.organizations where id in (select id from qa590_organizations);

   delete from public.organizations
   where name in ('Edmonton Area Land Trust', 'Riverlot 56 Natural Area Society');

   do $check_remaining$
   declare
     fallback_name text := 'A QA590 ' || current_setting('qa.organization_cleanup_token') || ' 0 Picker fallback';
   begin
     if (select count(*) from public.organizations) <> 1
        or not exists (select from public.organizations where name = fallback_name) then
       raise exception 'Expected the picker fallback to be the only remaining organization.';
     end if;
   end;
   $check_remaining$;

   select count(*) as total_organizations_before_removal from public.organizations;

   commit;
   SQL
   ```

   The total must be `1`. Open the detail URL of a deleted organization to check S5-ORG-16, then
   remove `0 Picker fallback` through the app. Confirm the database is empty before checking both
   empty pages.

   ```sh
   docker exec "$qa_organization_db_container" psql -U postgres -X -qAt \
     -c 'select count(*) from public.organizations;'
   ```

   The result must be `0`. Reload Organizations and Organization sites to replay S5-ORG-03 and
   S5-ORG-15. Record the observed behavior for S5-ODOC-06 while the expected behavior is under review.
   Discard this copy and run the fixture with a new token for a fresh replay.
5. Reset by stopping and discarding only the #590 local Supabase project and deleting the browser
   test profile. Recreate it for a new run. A second seed invocation with the same token is a
   rollback check. It must stop on the first organization insert with
   `duplicate key value violates unique constraint "organizations_name_key"` (the duplicate
   `organizations.name`), add no rows and exit with a nonzero status. Record the exact error and the
   before and after fixture-row counts alongside the failure status in the
   [case record](traceability-matrix.md#sprint-5-organization-qa-590).

## Test evidence

- Existing site workflow Cypress spec: `webapp/cypress/e2e/org_sites.cy.ts`.
- Candidate organization Cypress spec: `webapp/cypress/e2e/organizations.cy.ts` in #541.
- Jest: `webapp/__tests__/app/api/v1/orgSites.test.ts` includes valid 200-character names and refusal
  of whitespace-only and 201-character names. The Organization sites component and candidate
  organization API and component suites cover submission, search, detail, link and removal behavior.
- Use the locally seeded browser plan for a real database run. Run the Cypress specs through the
  team's disposable local workflow with a human reviewer, as required by `AGENTS.md`.
