import { execFileSync, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CreateBucketCommand, DeleteObjectCommand, GetObjectCommand, PutBucketCorsCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

const project = 'sapaa-sprint5-qa';
const storageContainer = `${project}-s3`;
const ownerLabel = 'org.sapaa.sprint5.qa';
const workspace = join(homedir(), '.cache', project);
const sourceRecord = 'source.json';
const local = Object.freeze({
  app: 'http://127.0.0.1:55300',
  api: 'http://127.0.0.1:55321',
  database: '127.0.0.1:55322',
  mail: 'http://127.0.0.1:55324',
  storage: 'http://127.0.0.1:5566',
});

function run(command, arguments_, options = {}) {
  try {
    return execFileSync(command, arguments_, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options }).trim();
  } catch (error) {
    // The Supabase CLI includes local keys in its output.
    throw new Error(`${command} ${arguments_[0]} failed (${error.status ?? error.code}).`);
  }
}

export function qaConfig(config) {
  if (!/^project_id = "webapp"$/m.test(config)) {
    throw new Error('The source Supabase configuration must use the webapp project.');
  }
  if (/^\s*\[auth\.email\.smtp\]/m.test(config)) {
    throw new Error('Use the local mail catcher without a custom SMTP configuration.');
  }
  return config.replace(/^project_id = "webapp"$/m, `project_id = "${project}"`)
    .replace(/^((?:shadow_|smtp_|pop3_)?port = )543(\d{2})$/gm, (_, key, suffix) => `${key}553${suffix}`)
    .replace(/:3000\b/g, ':55300');
}

export function checkServiceUrls(status) {
  const database = new URL(status.DB_URL);
  if (status.API_URL !== local.api || status.MAILPIT_URL !== local.mail
    || database.protocol !== 'postgresql:' || database.host !== local.database
    || database.pathname !== '/postgres' || database.search || database.hash) {
    throw new Error('Supabase API, database, or mail does not match the dedicated QA endpoints.');
  }
}

export function appEnvironment(status, parent) {
  checkServiceUrls(status);
  if (!status.PUBLISHABLE_KEY || !status.SERVICE_ROLE_KEY) throw new Error('Local Supabase keys are missing.');
  const allowed = ['PATH', 'HOME', 'SystemRoot', 'TMPDIR', 'TEMP', 'TMP', 'TERM', 'LANG'];
  return {
    ...Object.fromEntries(allowed.filter((key) => parent[key]).map((key) => [key, parent[key]])),
    NEXT_PUBLIC_SUPABASE_URL: local.api,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
    SUPABASE_SECRET: status.SERVICE_ROLE_KEY,
    AWS_REGION: 'us-east-1',
    AWS_ENDPOINT_URL_S3: local.storage,
    AWS_S3_BUCKET_NAME: project,
    AWS_ACCESS_KEY_ID: randomUUID(),
    AWS_SECRET_ACCESS_KEY: randomUUID(),
    AWS_EC2_METADATA_DISABLED: 'true',
    NEXT_TELEMETRY_DISABLED: '1',
    SITE_URL: local.app,
  };
}

function supabase(projectDirectory, ...arguments_) {
  const projectLine = readFileSync(join(projectDirectory, 'supabase', 'config.toml'), 'utf8')
    .match(/^project_id\s*=.*$/m)?.[0];
  if (projectLine !== `project_id = "${project}"`) throw new Error('Refused to operate on another Supabase project.');
  return run('supabase', ['--workdir', projectDirectory, ...arguments_]);
}

function readStatus(projectDirectory) {
  const status = JSON.parse(supabase(projectDirectory, 'status', '--output', 'json'));
  checkServiceUrls(status);
  return status;
}

function requireLocalDocker() {
  const context = process.env.DOCKER_CONTEXT;
  const endpoint = !context && process.env.DOCKER_HOST
    ? process.env.DOCKER_HOST
    : run('docker', ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}', ...(context ? [context] : [])]);
  if (!/^(unix|npipe):\/\//.test(endpoint)) throw new Error('Sprint 5 QA requires a local Docker socket.');
}

function existingStorage() {
  const containers = run('docker', ['ps', '-a', '--filter', `name=^/${storageContainer}$`, '--format', '{{.Names}}']);
  if (containers !== storageContainer) return null;
  const details = JSON.parse(run('docker', ['inspect', storageContainer]))[0];
  if (details.Config.Labels?.[ownerLabel] !== 'true') throw new Error('The QA S3 container name is in use.');
  return details;
}

async function request(url, method = 'GET') {
  const response = await fetch(url, { method, redirect: 'error', signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error(`Local service ${new URL(url).origin} responded with ${response.status}.`);
  return response;
}

function isolatedStorageClient(status) {
  const app = appEnvironment(status, {});
  return new S3Client({
    region: app.AWS_REGION,
    endpoint: app.AWS_ENDPOINT_URL_S3,
    forcePathStyle: true,
    credentials: { accessKeyId: app.AWS_ACCESS_KEY_ID, secretAccessKey: app.AWS_SECRET_ACCESS_KEY },
  });
}

async function startStorage(status) {
  const current = existingStorage();
  if (!current) {
    run('docker', ['run', '-d', '--name', storageContainer, '--label', `${ownerLabel}=true`,
      '-p', '127.0.0.1:5566:4566', 'localstack/localstack:3']);
  } else if (!current.State.Running) {
    run('docker', ['start', storageContainer]);
  }
  const deadline = Date.now() + 45_000;
  for (;;) {
    try {
      const health = await (await request(`${local.storage}/_localstack/health`)).json();
      if (['available', 'running'].includes(health.services.s3)) break;
    } catch (error) {
      if (Date.now() >= deadline) throw new Error('The dedicated LocalStack S3 service did not start.', { cause: error });
    }
    if (Date.now() >= deadline) throw new Error('The dedicated LocalStack S3 service did not start.');
    await new Promise((resume) => setTimeout(resume, 750));
  }

  const client = isolatedStorageClient(status);
  try {
    await client.send(new CreateBucketCommand({ Bucket: project }));
  } catch (error) {
    if (error.name !== 'BucketAlreadyOwnedByYou') throw error;
  }
  await client.send(new PutBucketCorsCommand({ Bucket: project, CORSConfiguration: { CORSRules: [{
    AllowedHeaders: ['*'], AllowedMethods: ['GET', 'PUT', 'HEAD', 'DELETE'], AllowedOrigins: [local.app],
  }] } }));
  client.destroy();
}

function removeStorage() {
  if (existingStorage()) run('docker', ['rm', '-f', storageContainer]);
}

function targetSource(checkout) {
  const root = realpathSync(checkout);
  const git = (...arguments_) => run('git', ['-C', root, ...arguments_]);
  if (root !== realpathSync(git('rev-parse', '--show-toplevel')) || git('status', '--porcelain', '--', 'webapp')) {
    throw new Error('Use the root of a clean QA candidate checkout.');
  }
  const app = join(root, 'webapp');
  if (readdirSync(app).some((name) => /^\.env(?:\.|$)/.test(name) && name !== '.env.example')) {
    throw new Error('Use a QA candidate checkout without local application environment files.');
  }
  return { app, sha: git('rev-parse', 'HEAD') };
}

function preparedDirectory(cacheDirectory) {
  // Keep pre-existing complete stacks usable. Earlier interrupted copies may have left files here.
  return existsSync(join(cacheDirectory, sourceRecord)) ? cacheDirectory : join(cacheDirectory, 'project');
}

export function provision(source, cacheDirectory) {
  const projectDirectory = preparedDirectory(cacheDirectory);
  const recordFile = join(projectDirectory, sourceRecord);
  if (!existsSync(recordFile)) {
    mkdirSync(cacheDirectory, { recursive: true, mode: 0o700 });
    const staging = mkdtempSync(join(cacheDirectory, '.setup-'));
    try {
      const sourceConfig = join(source.app, 'supabase');
      const stagedConfig = join(staging, 'supabase');
      mkdirSync(stagedConfig);
      for (const name of ['migrations', 'templates', 'seed.sql']) {
        cpSync(join(sourceConfig, name), join(stagedConfig, name), { recursive: true });
      }
      writeFileSync(join(stagedConfig, 'config.toml'), qaConfig(readFileSync(join(sourceConfig, 'config.toml'), 'utf8')));
      writeFileSync(join(staging, sourceRecord), JSON.stringify(source));
      try {
        renameSync(staging, projectDirectory);
      } catch (error) {
        // A parallel setup can publish first. Check its recorded source before using it.
        if (!existsSync(recordFile)) throw error;
      }
    } finally {
      rmSync(staging, { recursive: true, force: true });
    }
  }
  const recorded = JSON.parse(readFileSync(recordFile, 'utf8'));
  if (recorded.app !== source.app || recorded.sha !== source.sha) {
    throw new Error('Stop the existing QA stack before using a different source checkout or SHA.');
  }
  return projectDirectory;
}

async function gate(status) {
  const connection = run('docker', ['exec', `supabase_db_${project}`, 'psql', '-U', 'postgres', '-Atc', 'select current_database()']);
  if (connection !== 'postgres') throw new Error('The dedicated QA database did not answer.');
  await request(`${local.api}/auth/v1/health`);
  await request(`${local.mail}/api/v1/messages`);

  const client = isolatedStorageClient(status);
  const object = { Bucket: project, Key: `gate/${randomUUID()}.txt` };
  try {
    await client.send(new PutObjectCommand({ ...object, Body: 'Sprint 5 QA isolation gate' }));
    const result = await client.send(new GetObjectCommand(object));
    if (await result.Body.transformToString() !== 'Sprint 5 QA isolation gate') {
      throw new Error('The isolated bucket returned the wrong probe object.');
    }
  } finally {
    await client.send(new DeleteObjectCommand(object));
    client.destroy();
  }
}

async function main() {
  const [action, checkout, ...extra] = process.argv.slice(2);
  if (!['start', 'check', 'dev', 'reset', 'stop'].includes(action) || extra.length || (action === 'stop' ? checkout : !checkout)) {
    throw new Error('Usage: node webapp/scripts/sprint5_qa.mjs <start|check|dev|reset> <candidate checkout>; stop takes no checkout.');
  }
  requireLocalDocker();
  const prepared = preparedDirectory(workspace);
  const hasSourceRecord = existsSync(join(prepared, sourceRecord));
  if (action === 'stop') {
    if (hasSourceRecord) {
      supabase(prepared, 'stop', '--no-backup');
      removeStorage();
      rmSync(workspace, { recursive: true, force: true });
    }
    return;
  }
  const source = targetSource(resolve(checkout));
  if (!hasSourceRecord && action !== 'start') throw new Error('Start the dedicated QA stack first.');
  const projectDirectory = provision(source, workspace);
  if (action === 'start') supabase(projectDirectory, 'start', '--exclude', 'postgres-meta,studio,edge-runtime,logflare,vector,imgproxy');
  const status = readStatus(projectDirectory);
  if (action === 'reset') {
    supabase(projectDirectory, 'db', 'reset', '--local', '--yes');
    await request(`${local.mail}/api/v1/messages`, 'DELETE');
    removeStorage();
  }
  if (action === 'start' || action === 'reset') await startStorage(status);
  await gate(status);
  console.log(JSON.stringify({ case: 'S5-X-20', source: source.sha, project, ...local, bucket: project }, null, 2));
  if (action === 'dev') {
    const result = spawnSync(process.execPath, [join(source.app, 'node_modules', 'next', 'dist', 'bin', 'next'),
      'dev', '--hostname', '127.0.0.1', '--port', '55300'], {
      cwd: source.app, env: appEnvironment(status, process.env), stdio: 'inherit',
    });
    process.exitCode = result.status ?? 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
