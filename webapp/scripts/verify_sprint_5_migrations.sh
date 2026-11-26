#!/usr/bin/env bash
set -euo pipefail

if [[ -z ${DOCKER_CONTEXT:-} && -n ${DOCKER_HOST:-} ]]; then
  docker_endpoint=$DOCKER_HOST
else
  docker_endpoint=$(docker context inspect --format '{{.Endpoints.docker.Host}}' "${DOCKER_CONTEXT:-$(docker context show)}")
fi
case "$docker_endpoint" in
  unix:///* | npipe:////./pipe/*) ;;
  *)
    printf 'The migration rehearsal requires a local Docker Unix socket or named pipe.\n' >&2
    exit 1
    ;;
esac
# Pin both the Docker CLI and the Supabase CLI to the endpoint that passed the check.
unset DOCKER_CONTEXT
export DOCKER_HOST="$docker_endpoint"

node --version > /dev/null
repo=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
baseline=5e6009cfec2a9ed1461a8b941fd592fdd8788440
migrations=(
  '7289e4efb24efa4a425108d4aeac5306117b3937 20261120173041_remove_unlinked_organization.sql'
  'f9ae7a654bcfa60d87c2de2152fe84e9dfd7def9 20261120180000_complete_site_delete_impact.sql'
  '7289e4efb24efa4a425108d4aeac5306117b3937 20261120183510_rename_organization.sql'
  '2845b76433789dcf5182c8c0079629db5869ff21 20261120190000_link_gpx_tracks_to_visits.sql'
  '8ab00a9ee771dad09ddfd341e76f4de7f05441a3 20261120200000_update_site_asset.sql'
  '499405b2176321907c19721c8b1f5bcec7e06382 20261123000000_add_report_archive_notes.sql'
)

scratch=$(mktemp -d "${TMPDIR:-/tmp}/sapaa-s5-migrations.XXXXXX")
project="sapaa-s5-migrations-$(basename "$scratch" | cut -d. -f2 | tr '[:upper:]' '[:lower:]')"
project_dir="$scratch/webapp"
container="supabase_db_$project"
started=false
cleanup() {
  local status=$?
  if "$started"; then
    if ! supabase stop --workdir "$project_dir" --no-backup > "$scratch/stop.log" 2>&1; then
      printf 'Could not stop the disposable project. Run supabase stop --project-id %s --no-backup on the same Docker endpoint.\n' "$project" >&2
      status=1
    fi
  fi
  rm -rf -- "$scratch" || status=1
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

mkdir "$scratch/candidates"
for entry in "${migrations[@]}"; do
  read -r revision filename <<< "$entry"
  if ! git -C "$repo" show "$revision:webapp/supabase/migrations/$filename" > "$scratch/candidates/$filename"; then
    printf 'Fetch pinned revision %s before running the rehearsal.\n' "$revision" >&2
    exit 1
  fi
done

git -C "$repo" archive "$baseline" webapp/supabase/config.toml webapp/supabase/migrations webapp/supabase/templates |
  tar -x -C "$scratch"
config="$project_dir/supabase/config.toml"
sed -e "s/^project_id = .*$/project_id = \"$project\"/" \
  -e 's/5432\([0-9]\)/5632\1/g' \
  -e 's/^site_url = .*$/site_url = "http:\/\/127.0.0.1:56300"/' \
  -e 's/^additional_redirect_urls = .*$/additional_redirect_urls = []/' \
  -e '/^\[db.seed\]/,/^\[/{s/^enabled = true$/enabled = false/;}' \
  "$config" > "$config.tmp"
mv "$config.tmp" "$config"

started=true
if ! supabase start --workdir "$project_dir" -x postgres-meta,studio,edge-runtime,mailpit,logflare,vector > "$scratch/start.log" 2>&1; then
  printf 'Could not start the disposable Supabase project. Check Docker, local ports 56320–56329, and Supabase CLI output.\n' >&2
  exit 1
fi
printf 'Fresh Supabase baseline %s\n' "$baseline"

sql() {
  docker exec -i "$container" psql -X -U postgres -qAt -v ON_ERROR_STOP=1 "$@"
}

asset_rpc() {
  supabase status --workdir "$project_dir" --output json 2> "$scratch/status.log" | node -e '
    const { readFileSync } = require("node:fs");
    const status = JSON.parse(readFileSync(0, "utf8"));
    const expected = process.argv[1];
    const endpoint = new URL(status.API_URL);
    if (endpoint.origin !== "http://127.0.0.1:56321") throw new Error("Expected the dedicated loopback API");
    const key = status.SERVICE_ROLE_KEY;
    const request = () => fetch(new URL("/rest/v1/rpc/update_site_asset", endpoint), {
      method: "POST",
      redirect: "error",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ asset_site_id: -1, target_asset_id: -1, asset_patch: { name: "QA" } }),
      signal: AbortSignal.timeout(3000),
    });
    (async () => {
      for (let attempt = 0; attempt < 12; attempt++) {
        const response = await request();
        const { code } = await response.json();
        if (response.status === 404 && code === expected) {
          console.log(`(#365 AT4, S5-AST-21) PostgREST HTTP 404 / ${code}`);
          return;
        }
        if (code !== "PGRST202") throw new Error(`Unexpected RPC status ${response.status} / ${code}`);
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      throw new Error(`PostgREST did not report ${expected}`);
    })().catch((error) => { console.error(error.message); process.exitCode = 1; });
  ' "$1"
}

apply_pass() {
  local phase=$1 entry revision filename
  for entry in "${migrations[@]}"; do
    read -r revision filename <<< "$entry"
    sql < "$scratch/candidates/$filename"
    printf '(S5-X-16) %s %s OK\n' "$phase" "$filename"
  done
}

asset_rpc PGRST202
sql <<'SQL'
insert into public.organizations (name) values ('QA migration retained organization');
insert into public.sites_pa (namesite) values ('QA migration retained site');
SQL

baseline_rows() {
  sql -c "select md5(jsonb_build_array(
    (select jsonb_agg(to_jsonb(organizations) order by id) from public.organizations),
    (select jsonb_agg(to_jsonb(sites) order by id) from public.sites_pa sites)
  )::text)"
}
initial_snapshot=$(baseline_rows)
apply_pass first
if [[ $(baseline_rows) != "$initial_snapshot" ]]; then
  printf 'The first pass changed existing organization or site rows.\n' >&2
  exit 1
fi
printf '(S5-X-16) Organization and site rows match after first apply\n'
asset_rpc PT404

sql <<'SQL'
insert into public.site_photo_cleanup (photo_path) values ('qa-migrations/pending.jpg');
SQL
cleanup_rows() {
  sql -c "select md5(jsonb_agg(to_jsonb(cleanup) order by photo_path)::text)
    from public.site_photo_cleanup cleanup"
}
pending_snapshot=$(cleanup_rows)
apply_pass repeat
if [[ $(baseline_rows) != "$initial_snapshot" || $(cleanup_rows) != "$pending_snapshot" ]]; then
  printf 'The repeat pass changed organization, site, or cleanup rows.\n' >&2
  exit 1
fi
printf '(S5-DEL-17, S5-ORG-20, S5-X-16) Organization, site, and pending cleanup rows match after repeat\n'
sql < "$repo/webapp/supabase/tests/sprint_5_migration_checks.sql"

saved_archive=$(sql -c "set role service_role;
  select count(*) from public.report_archive_notes note
  join public.form_responses response on response.id = note.response_id
    and response.archived_at = note.archived_at
  where note.reason = 'QA note'
    and note.author_id = '57300000-0000-4000-8000-000000000001'")
if [[ "$saved_archive" != 1 ]]; then
  printf 'The committed archive note did not load in a fresh database connection.\n' >&2
  exit 1
fi
printf '(F019a AT2, S5-ARC-23) One committed archive note loaded in a fresh connection\n'
