import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { appEnvironment, checkServiceUrls, provision, qaConfig } from './sprint5_qa.mjs';

const status = {
  API_URL: 'http://127.0.0.1:55321',
  DB_URL: 'postgresql://127.0.0.1:55322/postgres',
  MAILPIT_URL: 'http://127.0.0.1:55324',
  PUBLISHABLE_KEY: 'local-fixture-publishable',
  SERVICE_ROLE_KEY: 'local-fixture-service-role',
};

test('(S5-X-20) use a separate Supabase project and port range', () => {
  const config = readFileSync(new URL('../supabase/config.toml', import.meta.url), 'utf8');
  const isolated = qaConfig(config);
  assert.match(isolated, /^project_id = "sapaa-sprint5-qa"$/m);
  assert.match(isolated, /^port = 55321$/m);
  assert.match(isolated, /^port = 55322$/m);
  assert.match(isolated, /^port = 55324$/m);
  assert.match(isolated, /^site_url = "http:\/\/127\.0\.0\.1:55300"$/m);
  assert.doesNotMatch(isolated, /^port = 543\d{2}$/m);
  assert.throws(() => qaConfig('project_id = "foreign"'), /must use the webapp project/);
  assert.throws(() => qaConfig(`${config}\n[auth.email.smtp]`), /local mail catcher/);
});

test('(S5-X-20) publish only the selected candidate after interrupted setup', (context) => {
  const temporary = mkdtempSync(join(tmpdir(), 'sapaa-qa-setup-'));
  context.after(() => rmSync(temporary, { recursive: true, force: true }));
  const cache = join(temporary, 'cache');
  const first = { app: join(temporary, 'first'), sha: 'first-sha' };
  const second = { app: join(temporary, 'second'), sha: 'second-sha' };
  const oldMigration = '20261124000100_old.sql';
  const selectedMigration = '20261124000200_selected.sql';

  for (const directory of [cache, join(cache, '.setup-interrupted'), first.app]) {
    const migrations = join(directory, 'supabase', 'migrations');
    mkdirSync(migrations, { recursive: true });
    writeFileSync(join(migrations, oldMigration), 'select 1;');
  }
  assert.throws(() => provision(first, cache), { code: 'ENOENT' });
  assert.equal(existsSync(join(cache, 'project')), false);
  assert.equal(existsSync(join(cache, 'source.json')), false);
  assert.deepEqual(readdirSync(cache).sort(), ['.setup-interrupted', 'supabase']);

  const selectedConfig = join(second.app, 'supabase');
  mkdirSync(join(selectedConfig, 'migrations'), { recursive: true });
  mkdirSync(join(selectedConfig, 'templates'));
  writeFileSync(join(selectedConfig, 'migrations', selectedMigration), 'select 2;');
  writeFileSync(join(selectedConfig, 'seed.sql'), 'select 3;');
  writeFileSync(join(selectedConfig, 'config.toml'), 'project_id = "webapp"\n');

  const ready = provision(second, cache);
  assert.deepEqual(JSON.parse(readFileSync(join(ready, 'source.json'), 'utf8')), second);
  assert.deepEqual(readdirSync(join(ready, 'supabase', 'migrations')), [selectedMigration]);
  assert.equal(provision(second, cache), ready);
  assert.throws(() => provision(first, cache), /Stop the existing QA stack/);
});

test('(S5-X-20) fail closed for remote endpoints and the normal local project', () => {
  assert.doesNotThrow(() => checkServiceUrls(status));
  const invalidEndpoints = {
    API_URL: ['http://127.0.0.1:54321', 'https://database.example.test', 'http://127.0.0.1:55321@database.example.test'],
    DB_URL: ['postgresql://127.0.0.1:54322/postgres', 'postgresql://db.example.test:55322/postgres',
      'postgresql://127.0.0.1:55322/postgres?host=db.example.test'],
    MAILPIT_URL: ['http://127.0.0.1:54324', 'https://mail.example.test'],
  };
  for (const [property, urls] of Object.entries(invalidEndpoints)) {
    for (const value of urls) assert.throws(() => checkServiceUrls({ ...status, [property]: value }), /dedicated QA endpoints/);
  }
  assert.throws(() => appEnvironment({ ...status, SERVICE_ROLE_KEY: undefined }, {}), /keys are missing/);
});

test('(S5-X-20) ignore cloud overrides and sign storage URLs against local S3', async () => {
  const environment = appEnvironment(status, {
    PATH: '/bin', AWS_ENDPOINT_URL_S3: 'https://bucket.example.test', AWS_PROFILE: 'production',
    AWS_IGNORE_CONFIGURED_ENDPOINT_URLS: 'true', NEXT_PUBLIC_SUPABASE_URL: 'https://db.example.test',
    SUPABASE_SECRET: 'ignore-this-value', HTTP_PROXY: 'https://proxy.example.test',
  });
  assert.equal(environment.PATH, '/bin');
  assert.equal(environment.NEXT_PUBLIC_SUPABASE_URL, status.API_URL);
  assert.equal(environment.SUPABASE_SECRET, status.SERVICE_ROLE_KEY);
  assert.equal(environment.AWS_S3_BUCKET_NAME, 'sapaa-sprint5-qa');
  assert.equal(environment.AWS_PROFILE, undefined);
  assert.equal(environment.AWS_IGNORE_CONFIGURED_ENDPOINT_URLS, undefined);
  assert.equal(environment.HTTP_PROXY, undefined);

  const previousEndpoint = process.env.AWS_ENDPOINT_URL_S3;
  process.env.AWS_ENDPOINT_URL_S3 = environment.AWS_ENDPOINT_URL_S3;
  const sdkClient = new S3Client({
    region: environment.AWS_REGION,
    credentials: { accessKeyId: environment.AWS_ACCESS_KEY_ID, secretAccessKey: environment.AWS_SECRET_ACCESS_KEY },
  });
  try {
    const link = new URL(await getSignedUrl(sdkClient, new GetObjectCommand({
      Bucket: environment.AWS_S3_BUCKET_NAME, Key: 'gate/test.txt',
    })));
    assert.equal(link.origin, 'http://127.0.0.1:5566');
    assert.equal(link.pathname, '/sapaa-sprint5-qa/gate/test.txt');
  } finally {
    sdkClient.destroy();
    if (previousEndpoint === undefined) delete process.env.AWS_ENDPOINT_URL_S3;
    else process.env.AWS_ENDPOINT_URL_S3 = previousEndpoint;
  }
});
