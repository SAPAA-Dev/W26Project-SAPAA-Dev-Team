# Work party schema (US 11.0.1)

Apply `20261112010000_create_work_parties.sql` by hand to the proof of concept database after
`20261102000000_create_poc_sites_assets_conditions.sql` and
[the certification type migration](proposed-certification-schema.md). Run the migration in one
transaction. It also upgrades databases that have the earlier SQL proposal. The trigger fills
the Edmonton start date for saved parties before the migration replaces the old index.

The migration stores the Edmonton start date in `work_parties.starts_on`. A trigger computes
it from `starts_at` on insert and when the start changes. The unique index on
`(work_order_id, starts_on)` permits one party per order per Edmonton date. It keeps the name
`work_parties_order_day_key` so the API can identify duplicate dates. The trigger uses Edmonton
historical time rules before November 1, 2026 and UTC−6 from that date. See
[Alberta Time](https://www.alberta.ca/albertas-new-time-system-abt).

The scheduling function saves the party, roles and required certificate types in one
transaction. It checks the current order and site, the caller's organization membership,
and the ownership of every certificate type. The app checks the caller's approved admin
role before it calls the function. The API uses the service role to read and write these tables.
Role IDs can be used by the sign-up story to link volunteers to specific roles.

Before the work party table is available, the work party lists return empty results and the
admin page hides **Schedule a work party**. The existing work order and clock reads continue.
Other database errors are reported by the work party lists.

The opt-in database test in `webapp/__tests__/db/work-parties.test.ts` applies the migration in
a transaction on a local PostgreSQL instance. Set `SUPABASE_LOCAL_DB_URL` to a loopback
PostgreSQL URL and use `npm run test:db -- --runInBand work-parties.test.ts` in `webapp/`.
It checks that the migration can run twice, that parties on different dates save, and that the
index refuses a second party on the same Edmonton date. After the proof of concept rollout,
verify the admin and volunteer screens in the browser.

## Role sign-up (US 11.0.2)

`20261117000000_work_party_role_signups.sql` adds one table and one function. Apply it by hand
in the proof of concept project before the sign-up code deploys. The apply order is in
[Production database migrations](contributing.md).

| Table | Columns | Rules |
|---|---|---|
| `work_party_role_signups` | `work_party_role_id` (references `work_party_roles`, cascade), `user_id` (references `auth.users`, cascade), `created_at` | Primary key on the role and the user. RLS on with no policies. `anon` and `authenticated` have no access; `service_role` can only read. |

`sign_up_for_work_party_role(p_party, p_role, p_actor)` is `security definer` with an empty
`search_path`, and only `service_role` can run it. It refuses an unapproved account, locks the
role row, checks that the party has not ended and its order and site are still open, refuses an
assigned-only order when the caller's person is not on its assignment list, checks the caller's
approved certificates on `starts_on` with the rules of `checkRoleCertifications`, and refuses a
full role. A repeated sign-up returns success and adds no row.

The volunteer and admin work party lists read this table to count open spots. Unlike the work
party table above, a missing sign-up table is not tolerated: both lists return 500 until the
migration is applied.

The opt-in database test is `webapp/__tests__/db/work-parties-signup.test.ts`. Its race test
needs the migration already applied to the local database.
