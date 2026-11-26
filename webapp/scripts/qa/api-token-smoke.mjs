import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServerClient } from '@supabase/ssr';

function localOrigin(variable) {
  const url = new URL(process.env[variable] ?? '');
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.href !== url.origin + '/') {
    throw new Error(`${variable} must be a loopback HTTP origin with an explicit port.`);
  }
  return url.origin;
}

async function expectJson(response, label, status = 200) {
  assert.equal(response.status, status, `${label}: unexpected HTTP status`);
  return response.json().catch(() => {
    throw new Error(`${label}: expected JSON.`);
  });
}

async function smoke() {
  const app = localOrigin('SAPAA_QA_APP_URL');
  const auth = localOrigin('SAPAA_QA_SUPABASE_URL');
  if (new URL(auth).port === '54321') {
    throw new Error('Use a dedicated QA Supabase project on a different port from the standard local project.');
  }
  const { SAPAA_QA_ADMIN_EMAIL: email, SAPAA_QA_ADMIN_PASSWORD: password, SAPAA_QA_PUBLISHABLE_KEY: key } = process.env;
  if (!email?.endsWith('@example.test') || !password || !key) {
    throw new Error('Set the synthetic QA admin email, password and local publishable key.');
  }

  const cookies = new Map();
  const supabase = createServerClient(auth, key, {
    cookies: {
      getAll: () => Array.from(cookies, ([name, value]) => ({ name, value })),
      setAll: (entries) => entries.forEach(({ name, value }) => cookies.set(name, value)),
    },
    global: { fetch: (input, init) => fetch(input, { ...init, redirect: 'error', signal: AbortSignal.timeout(15000) }) },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  assert.ok(!error, 'The synthetic QA admin could not sign in.');
  assert.equal(data.user?.app_metadata?.role, 'admin');
  assert.equal(data.user?.app_metadata?.authenticated, true);
  const cookie = Array.from(cookies, ([name, value]) => `${name}=${value}`).join('; ');

  const request = (path, init) => fetch(app + path, {
    ...init,
    redirect: 'manual',
    signal: AbortSignal.timeout(20000),
  });
  const tokenPath = '/api/v1/admin/tokens';
  const dataPath = '/api/v1/data';
  const tomorrow = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton' })
    .format(new Date(Date.now() + 86_400_000));
  const tokenName = `Sprint 5 QA ${randomUUID()}`;
  let tokenId;
  let tokenHeaders;

  try {
    const response = await request(tokenPath, {
      method: 'POST',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: tokenName, expiresAt: tomorrow }),
    });
    const created = await expectJson(response, 'Create token');
    tokenId = created.apiToken?.id;
    assert.ok(Number.isSafeInteger(tokenId), 'Create token: missing token ID.');
    assert.ok(created.token?.startsWith('sapaa_pat_'), 'Create token: missing personal access token.');
    assert.equal(response.headers.get('cache-control'), 'no-store', 'Create token response must not be cached.');
    tokenHeaders = { Authorization: `Bearer ${created.token}` };

    const index = await expectJson(await request(dataPath, { headers: tokenHeaders }), 'Read dataset index');
    assert.ok(Array.isArray(index.datasets) && index.datasets.includes('sites'), 'Dataset index is missing sites.');
    for (const dataset of index.datasets) {
      assert.ok(typeof dataset === 'string' && /^[a-z_]+$/.test(dataset), 'Invalid dataset name.');
      const page = await expectJson(
        await request(`${dataPath}/${dataset}?limit=1`, { headers: tokenHeaders }),
        `Read ${dataset}`,
      );
      assert.equal(page.dataset, dataset);
      assert.ok(Array.isArray(page.rows) && page.rows.length <= 1, `Invalid first page for ${dataset}.`);
      console.log(`GET ${dataPath}/${dataset}: HTTP 200, valid first page`);
    }

    const filteredReportsPath = '/api/v1/reports?paged=1&inactiveSites=1';
    await expectJson(await request(filteredReportsPath, { headers: { cookie } }), 'Read filtered reports as Admin');
    const filteredReportsRefusal = await expectJson(
      await request(filteredReportsPath, { headers: tokenHeaders }), 'Read filtered reports with a token', 403,
    );
    assert.equal(filteredReportsRefusal.error, 'Sign in to use the report list filters.');
    console.log('S5-DASH-15: signed-in Admin HTTP 200, token HTTP 403 with the filter refusal.');

    const missingSite = await expectJson(
      await request(`/api/v1/sites/qa575-missing-${randomUUID()}`, { headers: { cookie } }), 'Read a missing site', 404,
    );
    assert.equal(missingSite.error, 'Site not found.');
    console.log('S5-ODOC-12: missing site HTTP 404 with the site refusal.');
  } finally {
    if (!Number.isSafeInteger(tokenId)) {
      const tokens = await expectJson(await request(tokenPath, { headers: { cookie } }), 'Find cleanup token');
      tokenId = tokens.find((token) => token.name === tokenName)?.id;
    }
    if (Number.isSafeInteger(tokenId)) {
      await expectJson(await request(`${tokenPath}/${tokenId}`, { method: 'DELETE', headers: { cookie } }), 'Revoke token');
    }
  }

  const refused = await expectJson(
    await request(dataPath, { headers: tokenHeaders }), 'Read data with a revoked token', 401,
  );
  assert.equal(refused.error, 'The token is expired or revoked.');
  console.log('S5-PM-54: dataset index and first pages HTTP 200, revoked token HTTP 401.');
}

smoke().catch((error) => {
  console.error(`Sprint 5 API smoke: ${error.message}`);
  process.exitCode = 1;
});
