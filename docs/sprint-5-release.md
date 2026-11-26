# Sprint 5 draft release notes

This entry covers issue #365 in PR #535. Review, merge, rollout and deployed verification are pending.

## Asset editing and work order status

Admins can edit site assets, including child assets. Saved parent links are checked under a site
lock to prevent concurrent edits from creating a cycle. Work order cards show Open, Completed
and Combined, and status changes refresh the affected condition and volunteer views.

Submitting an unchanged edit keeps the form open and says **No changes to save**. An empty
asset PATCH request returns 400 with **Send at least one field to change**.

## Migration prerequisite

Before deploying PR #535, apply `20261120200000_update_site_asset.sql` by hand to the PoC database,
after `20261102000000_create_poc_sites_assets_conditions.sql`. The migration adds the
service-role-only `update_site_asset` function. It can run twice without rewriting existing rows.
See the [migration instructions](contributing.md#production-database-migrations).

If the function is missing from the PostgREST schema cache, PostgREST returns `PGRST202` and the
asset-edit endpoint returns 500 with **Something went wrong**. Check the server log for the
missing `update_site_asset` function, confirm the migration was applied to the app's PoC target,
and confirm the schema cache reloaded before retrying. The migration requests the cache reload.

The new browser cases, visual contrast checks and deployed verification remain pending.
