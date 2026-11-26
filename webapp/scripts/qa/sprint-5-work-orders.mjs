import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

const project = 'sapaa-sprint5-qa';
const localApi = 'http://127.0.0.1:55321';
const ordersPath = '/api/v1/org/work-orders';
const picture = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgKPACAAEuALsIvcj7AAAAAElFTkSuQmCC',
  'base64',
);

function localStatus() {
  const { DOCKER_CONTEXT: context, DOCKER_HOST: host } = process.env;
  const endpoint = (!context && host) || execFileSync('docker', [
    'context', 'inspect', '--format', '{{.Endpoints.docker.Host}}', ...(context ? [context] : []),
  ], { encoding: 'utf8' }).trim();
  assert.match(endpoint, /^(unix|npipe):\/\//, 'Use a local Docker daemon.');
  const dockerEnv = { ...process.env, DOCKER_CONTEXT: '', DOCKER_HOST: endpoint };
  const status = JSON.parse(execFileSync('supabase', [
    '--workdir', join(homedir(), '.cache', project), 'status', '--output', 'json',
  ], { env: dockerEnv, stdio: ['ignore', 'pipe', 'pipe'] }));
  assert.equal(status.API_URL, localApi);
  assert.ok(status.SERVICE_ROLE_KEY && status.PUBLISHABLE_KEY, 'Missing local QA credentials.');
  return { status, dockerEnv };
}

async function checked(result, label) {
  const { data, error } = await result;
  assert.ok(!error, label);
  return data;
}

async function authCookie(key, email, password) {
  const jar = new Map();
  const client = createServerClient(localApi, key, {
    cookies: {
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      setAll: (entries) => entries.forEach(({ name, value }) => jar.set(name, value)),
    },
  });
  await checked(client.auth.signInWithPassword({ email, password }), 'Could not sign in the synthetic account.');
  return Array.from(jar, ([name, value]) => `${name}=${value}`).join('; ');
}

function httpClient(app, cookie) {
  return async (path, options = {}) => {
    const { expected = 200, method = 'GET', body, includeStatus = false } = options;
    const response = await fetch(new URL(path, app), {
      method, redirect: 'error', signal: AbortSignal.timeout(20000),
      headers: body === undefined ? { cookie } : { cookie, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    assert.ok([expected].flat().includes(response.status),
      `${method} ${path}: expected HTTP ${expected}, got ${response.status}.`);
    const payload = await response.json();
    return includeStatus ? { status: response.status, payload } : payload;
  };
}

async function seed(client, token, password, dockerEnv) {
  const emails = Object.fromEntries(['admin', 'steward'].map((role) =>
    [role, `qa586-${token}-${role}@example.test`],
  ));
  let stewardId;
  for (const [role, email] of Object.entries(emails)) {
    const { user } = await checked(client.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { full_name: `QA586 ${role}` },
      app_metadata: { role, authenticated: true },
    }), `Could not create the synthetic ${role}. Use a new fixture token.`);
    if (role === 'steward') stewardId = user.id;
  }
  const photo = `${stewardId}/qa586-${token}.png`;
  await checked(client.storage.from('site-condition-photos').upload(photo, picture, { contentType: 'image/png' }),
    'Could not upload the local completion photo.');

  const sql = readFileSync(new URL('../../supabase/fixtures/sprint-5-work-orders.sql', import.meta.url));
  execFileSync('docker', [
    'exec', '-i', `supabase_db_${project}`, 'psql', '-X', '-U', 'postgres', '-v', `fixture_token=${token}`,
  ], { env: dockerEnv, input: sql, stdio: ['pipe', 'inherit', 'inherit'] });
  return { emails, photo };
}

async function verify(client, admin, steward, token, photo) {
  const prefix = `QA586 ${token} `;
  const primarySite = prefix + 'Primary';
  const list = () => admin(`${ordersPath}?site=${encodeURIComponent(primarySite)}`);
  const initial = await list();
  const order = (name, rows = initial) => {
    const found = rows.find((item) => item.title === prefix + name);
    assert.ok(found, `Missing synthetic order ${name}.`);
    return found;
  };
  const open = order('Open with report');
  const combined = order('Combined');
  const closed = order('Completed');
  const clocked = order('Clocked in');
  assert.equal(open.status, 'open');
  assert.equal(closed.status, 'closed');
  assert.equal(combined.status, 'combined');
  assert.equal(order('Standing').kind, 'standing');
  assert.equal(open.conditionIds.length, 2);
  const report = open.assignments.find((assignment) => assignment.status === 'reported_done');
  assert.ok(report?.photoUrl, 'The completion report has no after-photo link.');
  const photoUrl = new URL(report.photoUrl);
  assert.equal(photoUrl.origin, localApi, 'The after-photo link does not point to local Storage.');
  const photoResponse = await fetch(photoUrl, { redirect: 'error', signal: AbortSignal.timeout(5000) });
  assert.equal(photoResponse.status, 200, 'The signed after-photo link did not work.');
  assert.ok(Buffer.from(await photoResponse.arrayBuffer()).equals(picture), 'The after photo did not match the fixture.');
  console.log('S5-AST-23/24/28/30: seeded API states and a signed completion photo verified.');

  const close = (workOrder, expected = 200) => admin(`${ordersPath}/${workOrder.id}/close`, { method: 'POST', expected });
  const refused = await close(clocked, 409);
  assert.match(refused.error, /Still clocked in: .+\. Clock out first\./);
  assert.equal((await close(closed, 409)).error, 'The work order is already closed.');
  assert.equal((await close(combined, 409)).error, 'The work order is not open.');
  assert.equal((await close(open)).status, 'closed');
  const conditions = await checked(client.from('site_conditions').select('id,status,resolved_photo_path')
    .eq('work_order_id', open.id).order('id'), 'Could not read the two local condition rows.');
  assert.deepEqual(conditions, open.conditionIds.map((id) => ({ id, status: 'resolved', resolved_photo_path: photo })));
  assert.equal(order('Clocked in', await list()).status, 'open');
  let available = await steward('/api/v1/work-orders');
  assert.ok(!available.some((item) => item.id === open.id));
  const reopen = (expected = 200) => admin(`${ordersPath}/${closed.id}/reopen`, { method: 'POST', expected });
  const reopenAttempts = await Promise.all([reopen([200, 409]), reopen([200, 409])]);
  assert.equal(reopenAttempts.filter((result) => result.status === 'open').length, 1);
  const reopenError = reopenAttempts.find((result) => result.error)?.error;
  assert.match(reopenError, /The work order (is not closed|changed while you reopened it\. Reload and try again)\./);
  available = await steward('/api/v1/work-orders');
  assert.ok(available.some((item) => item.id === closed.id));
  const reopened = order('Completed', await list());
  assert.ok(reopened.assignments.some((assignment) => assignment.status === 'assigned'));
  assert.deepEqual(reopened.conditionIds, closed.conditionIds);
  console.log('(11.0.4 AT2, AT3) S5-AST-25/26/27: close/reopen, retained links, volunteer visibility and HTTP 409 checked.');

  const candidates = await checked(client.from('site_conditions').select('id,description')
    .like('description', `${prefix}%`).order('id'), 'Could not read the scoped fixture conditions.');
  const condition = (name) => {
    const found = candidates.find((item) => item.description === prefix + name);
    assert.ok(found, `Missing synthetic condition ${name}.`);
    return found.id;
  };
  const picked = [condition('Unresolved one'), condition('Unresolved two')];
  const draft = { siteSlug: primarySite, targetDate: '2099-12-31', title: prefix + 'Linked by API' };
  const create = (body, expected = 200) => admin(ordersPath, { method: 'POST', body, expected });
  assert.match((await create({ ...draft, conditionIds: [picked[0], condition('Other site unresolved')] }, 400)).error,
    /One work order covers one site/);
  assert.match((await create({ ...draft, conditionIds: [conditions[0].id] }, 400)).error, /already resolved/);
  assert.match((await create({ ...draft, conditionIds: [combined.conditionIds[0]] }, 400)).error, /already in work order/);
  assert.match((await create({ ...draft, conditionIds: [Number.MAX_SAFE_INTEGER] }, 400)).error, /was not found/);
  for (const body of [{ siteSlug: '' }, { title: '' }, { targetDate: '2000-01-01' }, { estimatedHours: -1 }]) {
    assert.ok((await create({ ...draft, ...body }, 400)).error);
  }
  assert.match((await create({ ...draft, kind: 'standing' }, 400)).error, /standing inspection order has no target date/);
  assert.match((await create({ ...draft, conditionIds: candidates.filter((row) => row.description.startsWith(prefix + 'Selection limit ')).map((row) => row.id) }, 400)).error,
    /at most 50 ids/);
  assert.equal((await list()).length, initial.length);
  const linked = await create({ ...draft, conditionIds: [...picked, picked[0]] });
  assert.deepEqual(linked.conditionIds, picked);
  assert.deepEqual(order('Linked by API', await list()).conditionIds, picked);
  const standing = await create({ siteSlug: primarySite, title: prefix + 'Standing by API', kind: 'standing' });
  assert.equal(standing.kind, 'standing');
  assert.deepEqual(standing.conditionIds, []);
  console.log('(10.0.4 AT1–3, 10.0.5 AT1–3, 10.0.1 AT1) S5-WO-02/09/10/12/13/15/16: linking, validation and limit checks passed.');

  const shared = condition('Other site unresolved');
  const competing = Array.from({ length: 2 }, (_, index) => ({
    ...draft, siteSlug: prefix + 'Other', title: prefix + `Concurrent ${index + 1}`,
    conditionIds: [condition(`Selection limit ${index + 1}`), shared],
  }));
  const attempts = await Promise.all(competing.map((body) => admin(ordersPath, {
    method: 'POST', body, expected: [200, 400, 409], includeStatus: true,
  })));
  assert.equal(attempts.filter((result) => result.status === 200).length, 1);
  const winnerIndex = attempts.findIndex((result) => result.status === 200);
  const saved = attempts[winnerIndex].payload;
  const rejected = attempts[1 - winnerIndex];
  assert.equal(saved.status, 'open');
  if (rejected.status === 409) {
    assert.equal(rejected.payload.error, 'A condition was linked to another order meanwhile. Nothing was saved.');
  } else {
    assert.equal(rejected.status, 400);
    assert.equal(rejected.payload.error, `Condition #${shared} is already in work order #${saved.id}.`);
  }
  const otherSiteOrders = await admin(`${ordersPath}?site=${encodeURIComponent(prefix + 'Other')}`);
  assert.deepEqual(otherSiteOrders.map((item) => item.id), [saved.id]);
  assert.deepEqual(
    [...otherSiteOrders[0].conditionIds].sort((left, right) => left - right),
    [...competing[winnerIndex].conditionIds].sort((left, right) => left - right),
    'The winning order did not keep both condition links.',
  );
  const unused = competing[1 - winnerIndex].conditionIds.find((id) => id !== shared);
  const retained = await checked(client.from('site_conditions').select('status,work_order_id').eq('id', unused).single(),
    'Could not read the unused condition after the conflict.');
  assert.deepEqual(retained, { status: 'reviewed', work_order_id: null });
  if (rejected.status === 409) {
    console.log('(10.0.4 AT2) S5-WO-11 passed: HTTP 409 conflict, both winning links persisted, losing condition unchanged.');
  } else {
    console.log('S5-WO-10: HTTP 400 already-linked validation passed. S5-WO-11: HTTP 409 conflict was not observed.');
  }
}

async function main() {
  const [token, appUrl, ...extra] = process.argv.slice(2);
  assert.ok(!extra.length && /^[a-z0-9]{8}$/.test(token ?? ''),
    'Use an eight-character fixture token and an optional local candidate URL.');
  const app = appUrl === undefined ? null : new URL(appUrl);
  if (app) assert.ok(app.protocol === 'http:' && app.hostname === '127.0.0.1' && app.port && app.href === app.origin + '/',
    'The candidate must be a loopback HTTP origin with an explicit port.');
  const password = process.env.SAPAA_QA_FIXTURE_PASSWORD;
  assert.ok(password && password.length >= 12, 'Set the synthetic fixture password with at least 12 characters.');
  const { status, dockerEnv } = localStatus();
  const client = createClient(localApi, status.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { emails, photo } = await seed(client, token, password, dockerEnv);
  if (!app) return;
  const admin = httpClient(app, await authCookie(status.PUBLISHABLE_KEY, emails.admin, password));
  const steward = httpClient(app, await authCookie(status.PUBLISHABLE_KEY, emails.steward, password));
  await verify(client, admin, steward, token, photo);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
