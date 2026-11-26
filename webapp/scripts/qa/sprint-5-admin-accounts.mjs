import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const project = 'sapaa-sprint5-qa';
const adminEmail = 'qa580-admin@example.test';
const laterEmail = 'qa580-later@example.test';
const localApi = 'http://127.0.0.1:55321';
const maxPageSize = 1000;

const { DOCKER_CONTEXT: context, DOCKER_HOST: host } = process.env;
const endpoint = (!context && host) || execFileSync('docker', [
  'context', 'inspect', '--format', '{{.Endpoints.docker.Host}}', ...(context ? [context] : []),
], { encoding: 'utf8' }).trim();
assert.match(endpoint, /^(unix|npipe):\/\//, 'Use a local Docker daemon.');
const dockerEnv = { ...process.env, DOCKER_CONTEXT: '', DOCKER_HOST: endpoint };
const status = JSON.parse(execFileSync('supabase', [
  '--workdir', join(homedir(), '.cache', project), 'status', '--output', 'json',
], { env: dockerEnv, stdio: ['ignore', 'pipe', 'pipe'] }));
assert.equal(status.API_URL, localApi, 'Start the dedicated Sprint 5 QA stack.');
assert.ok(status.SERVICE_ROLE_KEY, 'Missing the local service role key.');

const admin = createClient(localApi, status.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const runSql = (parameters, options) => execFileSync('docker', [
  'exec', '-i', `supabase_db_${project}`, 'psql', '-U', 'postgres', '-X', ...parameters,
], { env: dockerEnv, ...options });

const existingAdmin = runSql(['-At', '-c', "select id from auth.users where email = 'qa580-admin@example.test'"], {
  encoding: 'utf8',
}).trim();
if (!existingAdmin) {
  const password = process.env.SAPAA_QA_FIXTURE_PASSWORD;
  assert.ok(password && password.length >= 12, 'Set a synthetic QA password with at least 12 characters.');
  const { error } = await admin.auth.admin.createUser({
    email: adminEmail,
    password,
    email_confirm: true,
    app_metadata: { role: 'admin', authenticated: true },
  });
  assert.ok(!error, 'Could not create the local synthetic QA admin.');
}

const fixture = readFileSync(new URL('../../supabase/fixtures/sprint-5-admin-accounts.sql', import.meta.url));
runSql([], { input: fixture, stdio: ['pipe', 'inherit', 'inherit'] });

let laterUser;
let laterPage;
for (let page = 1; ; page++) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: maxPageSize });
  assert.ok(!error, `Could not read local Auth page ${page}.`);
  laterUser = data.users.find((user) => user.email === laterEmail);
  if (laterUser) {
    laterPage = page;
    break;
  }
  if (data.users.length < maxPageSize) break;
}
assert.ok(laterUser && laterPage > 1, 'Expected the synthetic later account after the first Auth page.');

const { data, error } = await admin.from('person_logins').select('people(member_no)')
  .eq('auth_user_id', laterUser.id).single();
assert.ok(!error, 'Could not read the synthetic later account member number.');
assert.match(data?.people?.member_no ?? '', /^SAPAA-\d+$/);
console.log(`S5-MEM-07: synthetic Auth page ${laterPage} account has member number ${data.people.member_no}.`);
