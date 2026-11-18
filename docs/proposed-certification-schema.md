# Certification schema for US 9.0.4

This page gives the reasons for the US 9.0.4 schema. The SQL is a migration for the separate PoC
database only. Apply it through the SQL editor. Do not apply it to the production
database. The PoC schema in `20261102000000_create_poc_sites_assets_conditions.sql` must exist first.

The membership table records which approved app admins manage each organization. In the hosted
PoC project, a person must add and remove those memberships. The certification API checks both the app admin role
and the membership before a write. A certification type belongs to one organization. Its name is
unique within that organization after the application trims the name. Names that differ only in
letter case count as duplicates. The same name can be used by a different organization.

The SQL is in the migration `webapp/supabase/migrations/20261110010000_create_certification_types.sql`.
It creates `organization_admins` (with `added_by` and `added_at`), `certification_types` (with
`expiry_required`), and the unique index on `(organization_id, lower(name))`. It is safe to run twice.

Neither table has a policy for direct anonymous or authenticated access. The `/api/v1` server
uses the service role after it checks the caller. The migration does not create any memberships or
certification types. The certificate upload, approval and work-party stories must agree on their
own schema and foreign keys.

## Apply order and first membership

Nothing applies the migration automatically (see `.agents/rules/database.md`). In the PoC project:

1. The database owner checks that `20261102000000_create_poc_sites_assets_conditions.sql` is applied.
2. Apply `20261110010000_create_certification_types.sql` with PoC SQL access.
   It is safe to run twice. Do not run it in production.
3. The organization owner selects the organization and an approved app admin. The database owner
   verifies `app_metadata.role = admin` and `app_metadata.authenticated = true` for that account,
   then inserts the first `organization_admins` row by hand. Record the grantor's actual auth user
   ID in `added_by`; `added_at` records the grant time. Do not grant membership to all app admins.
4. Sign in as that admin and check the type list, add and edit actions, duplicate refusal and
   refusal for an admin without membership. There is no membership editor or automatic hosted seed.

For the local demo only, `scripts/local_organization_admin.js` links `admin@example.com` to
**Riverlot 56 Natural Area Society**, as selected by the user. Both local account startup scripts
call it after the admin account is ready. It refuses a non-loopback URL, a different account,
an unapproved account or an account without the app admin role. It does not create organizations
or grant access to the other demo organization. A repeat seed keeps the existing link and audit
fields. This local exception does not change the hosted grant process above.

The API requires `description` and `issuer` to be strings; send `''` for an empty value. The SQL
defaults support manual inserts and do not make those API fields optional.

Each level is a separate type, as US 9.0.4 AT1 requires: Chainsaw Level 1, 2 and 3 have separate
IDs. A role requirement uses that exact type ID. The schema does not grant level equivalence.
`expiry_required` preserves the eligibility helper's existing expiry flag. The API returns it as
`expiryRequired`. It is not an extra sign-up or approval implementation.
