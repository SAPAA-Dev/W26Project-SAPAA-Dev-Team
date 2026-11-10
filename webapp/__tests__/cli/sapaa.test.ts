/** @jest-environment node */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';

const CLI = path.resolve(__dirname, '../../public/cli/sapaa.mjs');
const VALID_TOKEN = 'sapaa_pat_validValidValidValidValidValidValidValid1';
// whoami prints the token name; this one holds a newline and an ANSI colour sequence.
const CONTROL_NAME_TOKEN = 'sapaa_pat_controlControlControlControlControlCont1';
const REVOKED_TOKEN = 'sapaa_pat_revokedRevokedRevokedRevokedRevokedRevo1';
// 04:00Z on January 1 is still December 31 in Edmonton at UTC-6 or UTC-7, whichever the runner's tzdata says.
const EXPIRES_AT = '2027-01-01T04:00:00.000Z';
const ROW_COUNT = 2500; // 3 pages of 1000
const NOTE_WITH_COMMA = 'north, near "gate"';

const SITES = [
  { id: 1, slug: 'Beaverhill', name: 'Beaverhill Lake', county: 'Beaver', isActive: true, lastInspection: '2026-06-01', status: 'recent' },
  { id: 2, slug: 'Hand Hills', name: 'Hand Hills', county: 'Starland', isActive: true, lastInspection: null, status: 'never' },
  { id: 3, slug: 'Old Pit', name: 'Old Pit', county: null, isActive: false, lastInspection: null, status: 'never' },
];
// A token gets null where the server hides a person's details.
const SITE_FOR_TOKEN = { id: 1, slug: 'Beaverhill', name: 'Beaverhill Lake', steward: null, email: null, phone: null, photographer: null };
// As the server sends them to a token: redactPersonal in lib/api/v1/server/auth.ts nulls both names.
const REPORTS = [
  { id: 10, date: '2026-01-15', inspectionNo: 'A-10', submittedBy: null, stewardName: null, naturalness: { score: 3, label: 'Good' } },
  { id: 11, date: '2026-03-10', inspectionNo: 'A-11', submittedBy: null, stewardName: null, naturalness: null },
  { id: 12, date: '2026-05-20', inspectionNo: 'A-12', submittedBy: null, stewardName: null, naturalness: null },
  { id: 13, date: null, inspectionNo: 'A-13', submittedBy: null, stewardName: null, naturalness: null },
];
const inspectionRows = Array.from({ length: ROW_COUNT }, (_, index) => ({
  id: index + 1,
  note: (index + 1) % 500 === 0 ? NOTE_WITH_COMMA : `row ${index + 1}`,
}));

function csvField(value: string) {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function reply(response: http.ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

// The real server ends CSV lines with CRLF.
const CRLF_DATASET = '/api/v1/data/inspections-crlf';
// Holds every page after the first until two exports wait for one, so they overlap.
const SLOW_DATASET = '/api/v1/data/inspections-slow';
let waitingForPage2: (() => void)[] | null = null;

function handleDataset(url: URL, response: http.ServerResponse) {
  const eol = url.pathname === CRLF_DATASET ? '\r\n' : '\n';
  if (!['/api/v1/data/inspections', CRLF_DATASET, SLOW_DATASET].includes(url.pathname)) {
    return reply(response, 404, { error: 'Unknown dataset.' });
  }
  const after = Number(url.searchParams.get('after') ?? 0);
  if (url.pathname === SLOW_DATASET && after > 0 && waitingForPage2 !== null) {
    waitingForPage2.push(() => handleDataset(url, response));
    if (waitingForPage2.length < 2) return;
    const release = waitingForPage2;
    waitingForPage2 = null;
    return release.forEach((answer) => answer());
  }
  const limit = Number(url.searchParams.get('limit') ?? 1000);
  const rows = inspectionRows.filter((row) => row.id > after).slice(0, limit);
  const nextAfter = rows.length === limit ? rows[rows.length - 1].id : null;
  if (url.searchParams.get('format') === 'csv') {
    const body = rows.length ? `id,note${eol}` + rows.map((row) => `${row.id},${csvField(row.note)}${eol}`).join('') : '';
    response.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', ...(nextAfter ? { 'X-Next-After': String(nextAfter) } : {}) });
    return response.end(body);
  }
  return reply(response, 200, { dataset: 'inspections', rows, nextAfter });
}

function handle(request: http.IncomingMessage, response: http.ServerResponse) {
  const url = new URL(request.url ?? '/', 'http://localhost');
  if (request.headers.authorization === `Bearer ${CONTROL_NAME_TOKEN}` && url.pathname === '/api/v1/data') {
    return reply(response, 200, { token: { name: 'Ada\n\u001b[31mred\u001b[0m laptop', expiresAt: EXPIRES_AT }, datasets: [] });
  }
  if (request.headers.authorization !== `Bearer ${VALID_TOKEN}`) {
    return reply(response, 401, { error: 'The token is expired or revoked.' });
  }
  if (url.pathname === '/api/v1/data') {
    return reply(response, 200, { token: { name: 'Ada laptop', expiresAt: EXPIRES_AT }, datasets: ['sites', 'inspections'] });
  }
  if (url.pathname.startsWith('/api/v1/data/')) return handleDataset(url, response);
  if (url.pathname === '/api/v1/sites') return reply(response, 200, SITES);
  if (url.pathname === '/api/v1/sites/Beaverhill') return reply(response, 200, SITE_FOR_TOKEN);
  if (url.pathname === '/api/v1/stalled') return; // never answers
  if (url.pathname === '/api/v1/moved') {
    response.writeHead(302, { Location: '/api/v1/sites' });
    return response.end();
  }
  if (url.pathname === '/api/v1/reports/10') {
    return reply(response, 200, { ...REPORTS[0], siteName: 'Beaverhill Lake', answers: [{ section: 'Visit', question: 'Trail state', value: 'Clear', comment: null }] });
  }
  const reportsMatch = url.pathname.match(/^\/api\/v1\/sites\/([^/]+)\/reports$/);
  if (reportsMatch) {
    return decodeURIComponent(reportsMatch[1]) === 'Beaverhill'
      ? reply(response, 200, REPORTS)
      : reply(response, 404, { error: 'Site not found.' });
  }
  return reply(response, 404, { error: 'Not found.' });
}

let server: http.Server;
let serverUrl: string;
let homeDirectory: string;

beforeAll(async () => {
  server = http.createServer(handle);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  serverUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.closeAllConnections(); // the stalled request's connection
  return new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
  homeDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'sapaa-cli-'));
});

afterEach(() => {
  fs.rmSync(homeDirectory, { recursive: true, force: true });
});

interface RunOptions {
  token?: string;
  nodeArgs?: string[];
  input?: string;
  url?: string;
  extraEnv?: Record<string, string>;
}

function run(args: string[], { token, input = '', url = serverUrl, extraEnv = {}, nodeArgs = [] }: RunOptions = {}) {
  const env = {
    ...process.env,
    ...extraEnv,
    HOME: homeDirectory,
    XDG_CONFIG_HOME: path.join(homeDirectory, '.config'),
    SAPAA_URL: url,
    SAPAA_TOKEN: token,
  };
  if (!token) delete env.SAPAA_TOKEN;
  return new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
    const child = execFile(process.execPath, [...nodeArgs, CLI, ...args], { env }, (error, stdout, stderr) => {
      resolve({ code: error ? (error.code as number) : 0, stdout, stderr });
    });
    child.stdin?.end(input);
  });
}

const configFile = () => path.join(homeDirectory, '.config', 'sapaa', 'config.json');
const loginWith = (token: string) => run(['login', '--token-stdin'], { input: `${token}\n` });

describe('sapaa CLI', () => {
  describe('AT1 login and whoami', () => {
    it('saves the token with mode 600 and whoami shows the name and expiry (6.0.3 AT1)', async () => {
      const login = await loginWith(VALID_TOKEN);
      expect(login.code).toBe(0);
      expect(login.stdout).not.toContain(VALID_TOKEN);

      const whoami = await run(['whoami']);
      expect(whoami.code).toBe(0);
      expect(whoami.stdout).toContain('Ada laptop');
      expect(whoami.stdout).toContain('Expires: 2026-12-31 (end of day, Edmonton time)');
      expect(whoami.stdout).not.toContain('2027-01-01');

      expect(JSON.parse(fs.readFileSync(configFile(), 'utf8')).token).toBe(VALID_TOKEN);
      if (process.platform !== 'win32') {
        expect(fs.statSync(configFile()).mode & 0o777).toBe(0o600);
        expect(fs.statSync(path.dirname(configFile())).mode & 0o777).toBe(0o700);
      }
    });

    it('makes an existing token file private again on login (6.0.3 AT1)', async () => {
      fs.mkdirSync(path.dirname(configFile()), { recursive: true });
      fs.writeFileSync(configFile(), '{}', { mode: 0o644 });
      fs.chmodSync(configFile(), 0o644);
      expect((await loginWith(VALID_TOKEN)).code).toBe(0);
      if (process.platform !== 'win32') expect(fs.statSync(configFile()).mode & 0o777).toBe(0o600);
    });

    it('refuses a value that is not a SAPAA token and saves nothing (6.0.3 AT1)', async () => {
      const login = await loginWith('hunter2');
      expect(login.code).toBe(1);
      expect(login.stderr).toContain('sapaa_pat_');
      expect(fs.existsSync(configFile())).toBe(false);
    });

    it('does not save a token the server rejects (6.0.3 AT1)', async () => {
      const login = await loginWith(REVOKED_TOKEN);
      expect(login.code).toBe(1);
      expect(login.stderr + login.stdout).not.toContain(REVOKED_TOKEN);
      expect(fs.existsSync(configFile())).toBe(false);
    });

    it('refuses a plain http address that is not this computer and exits 2 (6.0.3 AT1)', async () => {
      const result = await run(['datasets'], { token: VALID_TOKEN, url: 'http://example.com' });
      expect(result.code).toBe(2);
      expect(result.stderr).toContain('https://');
      expect(result.stderr).not.toContain(VALID_TOKEN);
      const login = await run(['login', '--token-stdin'], { input: `${VALID_TOKEN}\n`, url: 'http://example.com' });
      expect(login.code).toBe(2);
      expect(fs.existsSync(configFile())).toBe(false);
    });

    it('accepts http for localhost and an https address (6.0.3 AT1)', async () => {
      const local = await run(['datasets'], { token: VALID_TOKEN, url: 'http://localhost:1' });
      expect(local.code).toBe(1);
      expect(local.stderr).toContain('Cannot reach');
      const secure = await run(['datasets'], { token: VALID_TOKEN, url: 'https://127.0.0.1:1' });
      expect(secure.code).toBe(1);
      expect(secure.stderr).toContain('Cannot reach');
    });

    it('logout deletes the saved token and whoami then asks for a login (6.0.3 AT1)', async () => {
      await loginWith(VALID_TOKEN);
      expect((await run(['logout'])).code).toBe(0);
      const whoami = await run(['whoami']);
      expect(whoami.code).toBe(1);
      expect(whoami.stderr).toContain('sapaa login');
    });
  });

  it('whoami prints a token name without its control characters (6.0.3 AT1)', async () => {
    const result = await run(['whoami'], { token: CONTROL_NAME_TOKEN });
    expect(result.code).toBe(0);
    const tokenLine = result.stdout.split('\n').find((line) => line.startsWith('Token:'));
    expect(tokenLine).toBe('Token:   Ada  [31mred [0m laptop');
    expect(result.stdout.replace(/\n/g, '')).not.toMatch(/[\u0000-\u001f\u007f]/);
  });

  // A child process has no terminal, so this preload makes stdin look like one and logs the raw-mode calls.
  // The typed text then reaches the prompt's own keypress handler, as it would from a real terminal.
  const FAKE_TTY = `--import=data:text/javascript,${encodeURIComponent(
    "Object.defineProperty(process.stdin, 'isTTY', { value: true });"
    + 'process.stdin.setRawMode = (mode) => { process.stderr.write(`raw:${mode}\\n`); return process.stdin; };',
  )}`;

  it('login reads a pasted token from the hidden prompt, with backspace, and saves it (6.0.3 AT1)', async () => {
    const result = await run(['login'], { input: `${VALID_TOKEN}XY\u007f\b\r`, nodeArgs: [FAKE_TTY] });
    expect(result.code).toBe(0);
    expect(result.stderr).toContain('Paste your SAPAA token (it will not show): ');
    expect(result.stderr).toContain('raw:true');
    expect(result.stderr).toContain('raw:false');
    expect(result.stdout + result.stderr).not.toContain(VALID_TOKEN);
    expect(JSON.parse(fs.readFileSync(configFile(), 'utf8')).token).toBe(VALID_TOKEN);
  });

  it('login stops with code 130 on Ctrl-C at the prompt and saves nothing (6.0.3 AT1)', async () => {
    const result = await run(['login'], { input: 'sapaa_pat_part\u0003', nodeArgs: [FAKE_TTY] });
    expect(result.code).toBe(130);
    expect(result.stderr).toContain('raw:false');
    expect(fs.existsSync(configFile())).toBe(false);
  });

  describe('AT2 SAPAA_TOKEN', () => {
    it('works with no login when SAPAA_TOKEN is set (6.0.3 AT2)', async () => {
      const result = await run(['datasets'], { token: VALID_TOKEN });
      expect(result.code).toBe(0);
      expect(result.stdout.split('\n')).toEqual(['sites', 'inspections', '']);
      expect(fs.existsSync(configFile())).toBe(false);
    });

    it('exits 1 and asks for a login when there is no token at all (6.0.3 AT2)', async () => {
      const result = await run(['datasets']);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain('sapaa login');
    });
  });

  describe('AT3 sites list', () => {
    it('prints the active sites as a table (6.0.3 AT3)', async () => {
      const result = await run(['sites', 'list'], { token: VALID_TOKEN });
      expect(result.code).toBe(0);
      const lines = result.stdout.trimEnd().split('\n');
      expect(lines[0]).toMatch(/^SLUG\s+NAME\s+COUNTY\s+LAST INSPECTION\s+STATUS$/);
      expect(lines).toHaveLength(3);
      expect(lines[1]).toMatch(/Beaverhill\s+Beaverhill Lake\s+Beaver\s+2026-06-01\s+recent/);
      expect(result.stdout).not.toContain('Old Pit');
    });

    it('shows a hidden person field as "-" in sites get and keeps it null in JSON (6.0.3 AT3)', async () => {
      const table = await run(['sites', 'get', 'Beaverhill'], { token: VALID_TOKEN });
      expect(table.code).toBe(0);
      expect(table.stdout).toContain('steward: -');
      expect(table.stdout).toContain('email: -');
      const json = await run(['sites', 'get', 'Beaverhill', '--json'], { token: VALID_TOKEN });
      expect(JSON.parse(json.stdout).steward).toBeNull();
    });

    it('prints the active sites as JSON with --json (6.0.3 AT3)', async () => {
      const result = await run(['sites', 'list', '--json'], { token: VALID_TOKEN });
      expect(result.code).toBe(0);
      expect(JSON.parse(result.stdout).map((site: { slug: string }) => site.slug)).toEqual(['Beaverhill', 'Hand Hills']);
    });

    it('prints a one-line message and exits 1 when the server cannot be reached (6.0.3 AT3)', async () => {
      const result = await run(['sites', 'list'], { token: VALID_TOKEN, url: 'http://127.0.0.1:1' });
      expect(result.code).toBe(1);
      expect(result.stderr.trim().split('\n')).toHaveLength(1);
      expect(result.stderr).toContain('Cannot reach');
    });
  });

  describe('AT3 redirects', () => {
    it('does not follow a redirect and prints a one-line error (6.0.3 AT3)', async () => {
      const result = await run(['get', '/api/v1/moved'], { token: VALID_TOKEN });
      expect(result.code).toBe(1);
      expect(result.stderr.trim().split('\n')).toHaveLength(1);
      expect(result.stderr).toContain('redirect');
      expect(result.stdout).toBe('');
    });
  });

  describe('AT3 stalled server', () => {
    it('gives up after the timeout with a one-line error instead of hanging (6.0.3 AT3)', async () => {
      const result = await run(['get', '/api/v1/stalled'], { token: VALID_TOKEN, extraEnv: { SAPAA_TIMEOUT_SECONDS: '1' } });
      expect(result.code).toBe(1);
      expect(result.stderr.trim()).toBe('The server did not answer within 1 seconds. Try again later.');
      expect(result.stdout).toBe('');
    });
  });

  describe('AT4 reports list', () => {
    const list = (...extra: string[]) => run(['reports', 'list', '--site', 'Beaverhill', ...extra, '--json'], { token: VALID_TOKEN });

    it('prints only the reports in the date range, ends included (6.0.3 AT4)', async () => {
      const result = await list('--from', '2026-03-10', '--to', '2026-05-20');
      expect(result.code).toBe(0);
      expect(JSON.parse(result.stdout).map((report: { id: number }) => report.id)).toEqual([11, 12]);
    });

    it('prints "-" for a hidden steward and does not crash on null names (6.0.3 AT4)', async () => {
      const table = await run(['reports', 'list', '--site', 'Beaverhill'], { token: VALID_TOKEN });
      expect(table.code).toBe(0);
      expect(table.stderr).toBe('');
      expect(table.stdout).toMatch(/^13\s+-\s+A-13\s+-\s+-$/m);
    });

    it('prints a table of the reports and skips undated ones when a date is given (6.0.3 AT4)', async () => {
      const result = await run(['reports', 'list', '--site', 'Beaverhill', '--from', '2026-01-01'], { token: VALID_TOKEN });
      expect(result.code).toBe(0);
      expect(result.stdout).toMatch(/A-10\s+-\s+Good/);
      expect(result.stdout).toMatch(/A-11\s+-/);
      expect(result.stdout).not.toContain('A-13');
    });

    it('exits 2 with usage when --from is after --to or a date is not real (6.0.3 AT4)', async () => {
      const backwards = await list('--from', '2026-05-01', '--to', '2026-01-01');
      expect(backwards.code).toBe(2);
      expect(backwards.stderr).toContain('Usage:');
      const impossible = await list('--from', '2026-02-30');
      expect(impossible.code).toBe(2);
      for (const bad of ['2026-13-01', '2026-01-32', '2026-00-10']) {
        const result = await list('--to', bad);
        expect(result.code).toBe(2);
        expect(result.stderr).not.toContain('Unexpected error');
      }
    });

    it('prints the server error and exits 1 for an unknown site (6.0.3 AT4)', async () => {
      const result = await run(['reports', 'list', '--site', 'nowhere'], { token: VALID_TOKEN });
      expect(result.code).toBe(1);
      expect(result.stderr).toContain('Site not found.');
    });
  });

  describe('AT5 export', () => {
    it('writes every row of the dataset across all pages as CSV with one header (6.0.3 AT5)', async () => {
      const out = path.join(homeDirectory, 'inspections.csv');
      const result = await run(['export', 'inspections', '--format', 'csv', '--out', out], { token: VALID_TOKEN });
      expect(result.code).toBe(0);
      const lines = fs.readFileSync(out, 'utf8').trimEnd().split('\n');
      expect(lines[0]).toBe('id,note');
      expect(lines).toHaveLength(ROW_COUNT + 1);
      expect(lines.filter((line) => line === 'id,note')).toHaveLength(1);
      expect(lines[1000]).toBe('1000,"north, near ""gate"""');
      expect(lines[ROW_COUNT]).toBe(`${ROW_COUNT},"north, near ""gate"""`);
      expect(fs.readdirSync(homeDirectory).filter((name) => name.endsWith('.partial'))).toEqual([]);
    });

    it('keeps the CRLF line endings of the server: one header, every row, no stray CR (6.0.3 AT5)', async () => {
      const out = path.join(homeDirectory, 'crlf.csv');
      const result = await run(['export', 'inspections-crlf', '--out', out], { token: VALID_TOKEN });
      expect(result.code).toBe(0);
      const text = fs.readFileSync(out, 'utf8');
      const expected = 'id,note\r\n' + inspectionRows.map((row) => `${row.id},${csvField(row.note)}\r\n`).join('');
      expect(text).toBe(expected);
      expect(text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    });

    it('makes the downloaded file private (6.0.3 AT5)', async () => {
      const out = path.join(homeDirectory, 'private.csv');
      const result = await run(['export', 'inspections', '--out', out], { token: VALID_TOKEN });
      expect(result.code).toBe(0);
      if (process.platform !== 'win32') expect(fs.statSync(out).mode & 0o777).toBe(0o600);
    });

    it('two overlapping exports to the same file each finish with every row and a private file (6.0.3 AT5)', async () => {
      waitingForPage2 = [];
      const out = path.join(homeDirectory, 'overlap.json');
      const args = ['export', 'inspections-slow', '--format', 'json', '--out', out];
      const results = await Promise.all([run(args, { token: VALID_TOKEN }), run(args, { token: VALID_TOKEN })]);
      expect(results.map((result) => result.code)).toEqual([0, 0]);
      expect(JSON.parse(fs.readFileSync(out, 'utf8'))).toEqual(inspectionRows);
      if (process.platform !== 'win32') expect(fs.statSync(out).mode & 0o777).toBe(0o600);
      expect(fs.readdirSync(homeDirectory).filter((name) => name.endsWith('.partial'))).toEqual([]);
    });

    it('writes every row as one JSON array and to stdout without --out (6.0.3 AT5)', async () => {
      const out = path.join(homeDirectory, 'inspections.json');
      await run(['export', 'inspections', '--format', 'json', '--out', out], { token: VALID_TOKEN });
      expect(JSON.parse(fs.readFileSync(out, 'utf8'))).toEqual(inspectionRows);

      const stdout = await run(['export', 'inspections', '--format', 'json'], { token: VALID_TOKEN });
      expect(JSON.parse(stdout.stdout)).toHaveLength(ROW_COUNT);
    });

    it('exits 1 and leaves no file for an unknown dataset (6.0.3 AT5)', async () => {
      const out = path.join(homeDirectory, 'nothing.csv');
      const result = await run(['export', 'nothing', '--out', out], { token: VALID_TOKEN });
      expect(result.code).toBe(1);
      expect(result.stderr).toContain('Unknown dataset.');
      expect(fs.existsSync(out)).toBe(false);
      expect(fs.readdirSync(homeDirectory).filter((name) => name.endsWith('.partial'))).toEqual([]);
    });

    it('exits 2 with usage for a format other than csv or json (6.0.3 AT5)', async () => {
      const result = await run(['export', 'inspections', '--format', 'xml'], { token: VALID_TOKEN });
      expect(result.code).toBe(2);
      expect(result.stderr).toContain('Usage:');
    });
  });

  describe('AT6 revoked or expired token', () => {
    it.each([['sites', 'list'], ['whoami'], ['datasets'], ['export', 'inspections'], ['get', '/api/v1/sites']])(
      'says to run "sapaa login" again and exits 1 for "%s" (6.0.3 AT6)',
      async (...args) => {
        const result = await run(args, { token: REVOKED_TOKEN });
        expect(result.code).toBe(1);
        expect(result.stderr).toContain('Run "sapaa login" again.');
        expect(result.stdout + result.stderr).not.toContain(REVOKED_TOKEN);
      },
    );

    it('does not say so for a valid token, and get prints JSON (6.0.3 AT6)', async () => {
      const result = await run(['get', '/api/v1/data'], { token: VALID_TOKEN });
      expect(result.code).toBe(0);
      expect(result.stderr).toBe('');
      expect(JSON.parse(result.stdout).token.name).toBe('Ada laptop');
    });
  });
});

describe('sapaa reports get (6.0.3 AT4)', () => {
  it('prints one report with its answers, and exits 2 without a number', async () => {
    const result = await run(['reports', 'get', '10'], { token: VALID_TOKEN });
    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Report 10: Beaverhill Lake, 2026-01-15');
    expect(result.stdout).toMatch(/Trail state\s+Clear/);
    expect((await run(['reports', 'get', 'ten'], { token: VALID_TOKEN })).code).toBe(2);
  });
});

// A second server with the tables the dump joins, so the flat files can be checked cell by cell.
describe('sapaa dump (6.0.3 AT5)', () => {
  const tables: Record<string, Record<string, unknown>[]> = {
    sites: [{ id: 1, namesite: 'Beaverhill Lake', ab_county: 4 }],
    counties: [{ id: 4, county: 'Beaver' }],
    inspections: [{ id: 7, site_id: 1, inspection_no: 'A-7', inspection_date: '2026-10-03', created_at: '2026-11-03T18:00:00Z', is_active: true }],
    form_sections: [{ id: 2, title: 'Site condition' }],
    questions: [
      { id: 31, 'question key': 'Q31_Naturalness', section_id: 2, form_question: 'Naturalness' },
      { id: 40, 'question key': 'Q40_Trail', section_id: 2, form_question: 'Trail, state' },
    ],
    answers: [
      { id: 1, response_id: 7, question_id: 31, obs_value: 'Good', obs_comm: null },
      { id: 2, response_id: 7, question_id: 40, obs_value: '=cmd', obs_comm: 'near "gate"' },
    ],
  };
  let broken = '';
  let dumpServer: http.Server;
  let dumpUrl: string;

  beforeAll(async () => {
    dumpServer = http.createServer((request, response) => {
      const url = new URL(request.url ?? '/', 'http://localhost');
      if (url.pathname === '/api/v1/data') return reply(response, 200, { token: null, datasets: [...Object.keys(tables), 'work_orders'] });
      const name = url.pathname.replace('/api/v1/data/', '');
      if (name === broken) return reply(response, 500, { error: 'Something went wrong.' });
      if (name === 'work_orders') return reply(response, 404, { error: 'This dataset is not available on this server yet.' });
      const rows = tables[name];
      if (!rows) return reply(response, 404, { error: 'Unknown dataset.' });
      if (url.searchParams.get('format') === 'csv') {
        const header = Object.keys(rows[0]);
        const lines = [header, ...rows.map((row) => header.map((key) => csvField(String(row[key] ?? ''))))];
        response.writeHead(200, { 'Content-Type': 'text/csv' });
        return response.end(lines.map((line) => line.join(',')).join('\r\n') + '\r\n');
      }
      return reply(response, 200, { dataset: name, rows, nextAfter: null });
    });
    await new Promise<void>((resolve) => dumpServer.listen(0, '127.0.0.1', resolve));
    dumpUrl = `http://127.0.0.1:${(dumpServer.address() as AddressInfo).port}`;
  });

  afterAll(() => new Promise<void>((resolve) => dumpServer.close(() => resolve())));
  beforeEach(() => {
    broken = '';
  });

  const readCsv = (file: string) => fs.readFileSync(file, 'utf8').trim().split('\r\n');

  it('writes every dataset and the two flat report files, joined by site, date and question', async () => {
    const out = path.join(homeDirectory, 'dump');
    const result = await run(['dump', '--out-dir', out], { token: VALID_TOKEN, url: dumpUrl });
    expect(result.code).toBe(0);
    for (const name of Object.keys(tables)) expect(fs.existsSync(path.join(out, `${name}.csv`))).toBe(true);
    // A dataset the server does not have yet (404) is skipped and named, not a failure.
    expect(fs.existsSync(path.join(out, 'work_orders.csv'))).toBe(false);
    expect(result.stderr).toContain('Skipped, not on this server yet: work_orders');
    expect(readCsv(path.join(out, 'report-headers.csv'))).toEqual([
      'report_id,site,county,inspection_date,inspection_no,submitted_at,active,naturalness,answer_count',
      '7,Beaverhill Lake,Beaver,2026-10-03,A-7,2026-11-03T18:00:00Z,true,Good,2',
    ]);
    expect(readCsv(path.join(out, 'report-answers.csv'))).toEqual([
      'report_id,site,inspection_date,inspection_no,section,question_key,question,answer,comment',
      '7,Beaverhill Lake,2026-10-03,A-7,Site condition,Q31_Naturalness,Naturalness,Good,',
      `7,Beaverhill Lake,2026-10-03,A-7,Site condition,Q40_Trail,"Trail, state",'=cmd,"near ""gate"""`,
    ]);
  });

  it('exports the other datasets when one fails, then names it and exits 1', async () => {
    broken = 'counties';
    const out = path.join(homeDirectory, 'dump');
    const result = await run(['dump', '--out-dir', out], { token: VALID_TOKEN, url: dumpUrl });
    expect(result.code).toBe(1);
    expect(result.stderr).toContain('counties (Something went wrong.)');
    expect(fs.existsSync(path.join(out, 'sites.csv'))).toBe(true);
    expect(fs.existsSync(path.join(out, 'counties.csv'))).toBe(false);
  });

  it('stops at once on a revoked token', async () => {
    const result = await run(['dump', '--out-dir', path.join(homeDirectory, 'dump')], { token: REVOKED_TOKEN, url: serverUrl });
    expect(result.code).toBe(1);
    expect(result.stderr).toContain('expired or revoked');
  });
});
