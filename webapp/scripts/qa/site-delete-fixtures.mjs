import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const project = 'sapaa_qa_delete_583';
const origin = 'http://127.0.0.1:55821';
const container = `supabase_db_${project}`;
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK4cAAAAASUVORK5CYII=',
  'base64',
);

function privateCommand(command, args, options = {}) {
  return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options }).trim();
}

function database(statement, variables, environment) {
  return privateCommand('docker', [
    'exec', '-i', container, 'psql', '-U', 'postgres', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1',
    ...Object.entries(variables).flatMap(([key, value]) => ['-v', `${key}=${value}`]),
  ], { input: statement, stdio: ['pipe', 'pipe', 'pipe'], env: environment });
}

async function main() {
  const [workdir, variant, token, ...extra] = process.argv.slice(2);
  if (!workdir || !['ledger', 'batch', 'reuse', 'stale'].includes(variant) || !/^[a-f0-9]{8}$/.test(token ?? '') || extra.length) {
    throw new Error('Usage: node webapp/scripts/qa/site-delete-fixtures.mjs <workdir> <ledger|batch|reuse|stale> <eight hexadecimal characters>');
  }
  const config = readFileSync(join(workdir, 'supabase', 'config.toml'), 'utf8');
  if (!new RegExp(`^project_id = "${project}"$`, 'm').test(config)) {
    throw new Error('Use the dedicated site deletion QA project.');
  }
  const { DOCKER_HOST: dockerHost, DOCKER_CONTEXT: context, ...environment } = process.env;
  const endpoint = !context && dockerHost ? dockerHost : privateCommand(
    'docker', ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}', ...(context ? [context] : [])],
  );
  if (!/^(unix|npipe):\/\//.test(endpoint)) throw new Error('Use a local Docker socket.');
  environment.DOCKER_HOST = endpoint;

  const status = JSON.parse(privateCommand('supabase', ['status', '--workdir', workdir, '-o', 'json'], { env: environment }));
  if (status.API_URL !== origin || !status.SERVICE_ROLE_KEY) {
    throw new Error('Use the dedicated local Supabase API on port 55821.');
  }
  const client = createClient(origin, status.SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, redirect: 'error', signal: AbortSignal.timeout(10000) }) },
  });
  if (variant === 'batch' && database(
    'select exists (select from public.site_photo_cleanup where completed_at is null);', {}, environment,
  ) !== 'f') {
    throw new Error('Start the batch case with an empty pending queue.');
  }

  const email = `qa583-${token}-admin@example.test`;
  let createdUser;
  if (variant === 'ledger') {
    const password = process.env.SAPAA_QA_ADMIN_PASSWORD;
    if (!password) throw new Error('Set SAPAA_QA_ADMIN_PASSWORD for the synthetic Admin.');
    const { data, error } = await client.auth.admin.createUser({
      email, password, email_confirm: true, app_metadata: { role: 'admin', authenticated: true },
    });
    if (error) throw new Error(`Could not create the synthetic Admin (${error.status}). Use a new fixture token.`);
    createdUser = data.user.id;
  }
  const bucket = client.storage.from('site-condition-photos');
  const uploaded = [];
  try {
    const owner = database('select id from auth.users where email = :\'fixture_email\';', { fixture_email: email }, environment);
    if (!/^[a-f0-9-]{36}$/.test(owner)) throw new Error('Seed the ledger before the other variants.');
    const prefix = `${owner}/qa583-${token}-`;
    let paths = [];
    if (variant === 'ledger') {
      paths = ['private.png', 'shared.png', 'unrelated.png'].map((name) => prefix + name);
    } else if (variant === 'batch') {
      paths = Array.from({ length: 101 }, (_, index) => `${prefix}batch-${index + 1}.png`);
    } else if (variant === 'reuse') {
      paths = [1, 2, 3].map((index) => `${owner}/${token}-d583-4000-8000-00000000000${index}.png`);
    }
    for (const path of paths) {
      const { error } = await bucket.upload(path, pixel, { contentType: 'image/png', upsert: false });
      if (error) throw new Error('Could not upload a synthetic object.');
      uploaded.push(path);
    }
    const seed = readFileSync(new URL('../../supabase/fixtures/sprint-5-site-deletion.sql', import.meta.url), 'utf8');
    const saved = database(seed, { fixture_token: token, fixture_variant: variant }, environment);
    console.log(JSON.stringify({ variant, siteRows: saved.split('\n').filter(Boolean), email, prefix, objectCount: uploaded.length }));
  } catch (error) {
    const storageCleanup = uploaded.length ? await bucket.remove(uploaded) : null;
    const accountCleanup = createdUser ? await client.auth.admin.deleteUser(createdUser) : null;
    if (storageCleanup?.error || accountCleanup?.error) {
      throw new Error('The fixture failed and cleanup was incomplete. Reset the disposable project before retrying.');
    }
    throw error;
  }
}

main().catch((error) => {
  // CLI status and user-creation responses can include credentials.
  console.error(error instanceof Error && !('status' in error) ? error.message : 'The local fixture command failed.');
  process.exitCode = 1;
});
