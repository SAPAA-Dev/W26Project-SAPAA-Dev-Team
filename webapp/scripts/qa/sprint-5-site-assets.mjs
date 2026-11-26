import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

const targets = {
  'sapaa-sprint5-qa': { api: 'http://127.0.0.1:55321', app: 'http://127.0.0.1:55300' },
  sapaa_qa_assets_585: { api: 'http://127.0.0.1:56521', app: 'http://127.0.0.1:56500' },
};

function localDockerEnv() {
  const { DOCKER_CONTEXT: context, DOCKER_HOST: host } = process.env;
  const endpoint = (!context && host) || execFileSync('docker', [
    'context', 'inspect', '--format', '{{.Endpoints.docker.Host}}', ...(context ? [context] : []),
  ], { encoding: 'utf8' }).trim();
  assert.match(endpoint, /^(unix|npipe):\/\//, 'Use a local Docker daemon.');
  return { ...process.env, DOCKER_CONTEXT: '', DOCKER_HOST: endpoint };
}

async function signedCookie(target, publishableKey, email, password) {
  const jar = new Map();
  const client = createServerClient(target.api, publishableKey, {
    cookies: {
      getAll: () => [...jar.values()],
      setAll: (entries) => entries.forEach((entry) => jar.set(entry.name, entry)),
    },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  assert.ok(!error, 'Could not sign in the synthetic admin.');
  return [...jar.values()].map(({ name, value }) => `${name}=${value}`).join('; ');
}

function assetClient(target, token, cookie) {
  const base = `/api/v1/sites/${encodeURIComponent(`QA585 ${token} Primary`)}/assets`;
  return async (id, patch, expected = [200]) => {
    const method = patch === undefined ? 'GET' : 'PATCH';
    const response = await fetch(new URL(id === undefined ? base : `${base}/${id}`, target.app), {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
      headers: { cookie, 'Content-Type': 'application/json' },
      body: patch === undefined ? undefined : JSON.stringify(patch),
    });
    assert.ok(expected.includes(response.status), `${method} assets: unexpected HTTP ${response.status}.`);
    return { status: response.status, value: await response.json() };
  };
}

async function verifyAssets(request) {
  const list = async () => (await request()).value;
  const assets = await list();
  const parent = assets.find(({ kind }) => kind === 'gate');
  const child = assets.find(({ kind }) => kind === 'sign');
  const alternate = assets.find(({ kind }) => kind === 'building');
  assert.equal(assets.length, 3);
  assert.ok(parent && child && alternate);
  assert.equal(child.parentId, parent.id);
  console.log('S5-AST-01: local API lists the seeded parent, child and alternate parent.');

  const gatePatch = { name: 'QA updated gate', ownership: 'on_loan', lockStatus: 'unlocked', notes: 'QA updated notes' };
  const renamed = await request(parent.id, { ...gatePatch, name: '  QA updated gate  ' });
  assert.deepEqual(renamed.value, { ...parent, ...gatePatch });
  assert.deepEqual((await list()).find(({ id }) => id === parent.id), renamed.value);
  console.log('S5-AST-02: changed fields persisted after a fresh read and omitted fields were preserved.');

  const loopMessage = 'An asset cannot belong to itself or one of its children.';
  const refused = await request(parent.id, { parentId: child.id }, [400]);
  assert.equal(refused.value.error, loopMessage);
  assert.deepEqual((await list()).find(({ id }) => id === parent.id), renamed.value);

  const reparented = await request(child.id, { parentId: alternate.id });
  assert.deepEqual(reparented.value, { ...child, parentId: alternate.id });
  assert.deepEqual((await list()).find(({ id }) => id === child.id), reparented.value);
  console.log('S5-AST-03: the child retained its fields under the alternate parent after reload.');

  const clearedFields = { name: '', notes: '', parentId: null, latitude: null, longitude: null };
  const cleared = await request(child.id, clearedFields);
  assert.deepEqual(cleared.value, { ...child, ...clearedFields });
  assert.deepEqual((await list()).find(({ id }) => id === child.id), cleared.value);
  console.log('S5-AST-04: cleared text values were saved as empty strings and relationship and coordinates as null.');

  const beforeInvalid = await list();
  for (const [patch, message] of [
    [{ kind: '' }, 'Choose an asset type.'],
    [{ name: 'a'.repeat(201) }, 'Name can be up to 200 characters.'],
    [{ notes: 'a'.repeat(2001) }, 'Notes can be up to 2000 characters.'],
    [{ ownership: 'invalid' }, 'Choose owned, on loan, or on site but not owned.'],
    [{ lockStatus: 'invalid' }, 'Choose locked, unlocked, or missing.'],
  ]) {
    assert.equal((await request(child.id, patch, [400])).value.error, message);
  }
  assert.deepEqual((await list()).sort(byId), beforeInvalid.sort(byId));
  console.log('S5-AST-07: all five invalid fields returned their exact messages and saved no changes.');

  for (const [patch, message] of [
    [{ latitude: 53 }, 'Give both latitude and longitude, or neither.'],
    [{ latitude: 91, longitude: -113 }, 'Latitude must be a number between -90 and 90.'],
    [{ latitude: 53, longitude: 181 }, 'Longitude must be a number between -180 and 180.'],
  ]) {
    assert.equal((await request(child.id, patch, [400])).value.error, message);
  }
  assert.deepEqual((await list()).sort(byId), beforeInvalid);
  console.log('S5-AST-08: one-sided and out-of-range coordinate edits returned HTTP 400 and saved no changes.');

  const competing = await Promise.all([
    request(parent.id, { parentId: alternate.id }, [200, 400]),
    request(alternate.id, { parentId: parent.id }, [200, 400]),
  ]);
  assert.deepEqual(competing.map(({ status }) => status).sort(), [200, 400]);
  assert.equal(competing.find(({ status }) => status === 400).value.error, loopMessage);
  const after = await list();
  const savedParent = after.find(({ id }) => id === parent.id);
  const savedAlternate = after.find(({ id }) => id === alternate.id);
  assert.ok(
    (savedParent?.parentId === alternate.id && savedAlternate?.parentId === null) ||
    (savedAlternate?.parentId === parent.id && savedParent?.parentId === null),
  );
  console.log('S5-AST-11 HTTP smoke: one edit saved, the other returned HTTP 400, and no cycle was observed.');
}

const byId = (first, second) => first.id - second.id;

async function main() {
  const [stack, token, mode] = process.argv.slice(2);
  const password = process.env.SAPAA_QA_FIXTURE_PASSWORD;
  assert.ok(stack && /^[a-z0-9]{8}$/.test(token ?? '') && (mode === undefined || mode === 'verify'),
    'Usage: node webapp/scripts/qa/sprint-5-site-assets.mjs <QA stack directory> <fixture token> [verify]');
  assert.ok(password && password.length >= 12, 'Set SAPAA_QA_FIXTURE_PASSWORD to a synthetic password of at least 12 characters.');
  const config = readFileSync(join(stack, 'supabase', 'config.toml'), 'utf8');
  const project = /^project_id\s*=\s*"([^"]+)"/m.exec(config)?.[1];
  assert.ok(Object.hasOwn(targets, project), 'Use a dedicated Sprint 5 QA project.');
  const target = targets[project];
  const dockerEnv = localDockerEnv();
  const status = JSON.parse(execFileSync('supabase', ['--workdir', stack, 'status', '--output', 'json'], {
    env: dockerEnv, stdio: ['ignore', 'pipe', 'pipe'],
  }));
  assert.equal(status.API_URL, target.api, 'Unexpected QA API origin.');
  assert.ok(status.SERVICE_ROLE_KEY && status.PUBLISHABLE_KEY, 'Missing local QA credentials.');
  const localAdmin = createClient(target.api, status.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const email = `qa585-${token}-admin@example.test`;
  const { error } = await localAdmin.auth.admin.createUser({
    email, password, email_confirm: true, app_metadata: { role: 'admin', authenticated: true },
  });
  assert.ok(!error, 'Could not create the synthetic admin. Use a new fixture token.');

  const sql = readFileSync(new URL('../../supabase/fixtures/sprint-5-site-assets.sql', import.meta.url));
  execFileSync('docker', [
    'exec', '-i', `supabase_db_${project}`, 'psql', '-X', '-U', 'postgres', '-v', `fixture_token=${token}`,
  ], { env: dockerEnv, input: sql, stdio: ['pipe', 'inherit', 'inherit'] });
  console.log(`Synthetic admin: ${email}`);
  if (mode === 'verify') {
    const cookie = await signedCookie(target, status.PUBLISHABLE_KEY, email, password);
    await verifyAssets(assetClient(target, token, cookie));
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
