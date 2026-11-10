#!/usr/bin/env node
// SAPAA command-line tool (US 6.0.3). One file, no dependencies, Node 20 or newer.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const VERSION = '1.0.0';
const DEFAULT_URL = 'https://w26-project-sapaa-dev-team.vercel.app';
const TOKEN_PREFIX = 'sapaa_pat_';
const PAGE_SIZE = 1000;

const USAGE = `Usage: sapaa <command> [options]

Commands:
  login [--url <url>] [--token-stdin]   Save a personal access token
  logout                                Delete the saved token
  whoami                                Show the token name and expiry
  datasets [--json]                     List the datasets you can export
  sites list [--json]                   List the active sites
  sites get <slug> [--json]             Show one site
  reports list --site <slug> [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--json]
  reports get <id> [--json]             One report with its answers
  export <dataset> [--format csv|json] [--out <file>]
                                        Every row of a dataset (default format: csv,
                                        default output: standard output)
  dump [--out-dir <folder>]             Every dataset as CSV, plus report-headers.csv
                                        (one row per report) and report-answers.csv
                                        (one row per answer), ready for a spreadsheet
  get </api/v1/path>                    Raw GET of an API path, printed as JSON
                                        (only the read routes that allow a token work)
  help, --help, --version

Environment:
  SAPAA_TOKEN   Token to use instead of the saved one
  SAPAA_URL     Server address (default ${DEFAULT_URL})`;

class UsageError extends Error {}
class CliError extends Error {
  constructor(message, status = null) {
    super(message);
    this.status = status;
  }
}

// ---- Saved settings ----

function configPath() {
  const base = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(base, 'sapaa', 'config.json');
}

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(configPath(), 'utf8'));
  } catch {
    return {};
  }
}

function writeConfig(config) {
  const file = configPath();
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.chmodSync(path.dirname(file), 0o700);
  fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });
  // writeFileSync keeps the mode of a file that already exists.
  fs.chmodSync(file, 0o600);
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

// The token is a bearer secret, so it must not cross the network in clear text.
function resolveBaseUrl(options, config) {
  const url = (options.url || process.env.SAPAA_URL || config.url || DEFAULT_URL).replace(/\/+$/, '');
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new UsageError(`"${url}" is not a web address.`);
  }
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && LOCAL_HOSTS.includes(parsed.hostname))) {
    throw new UsageError(`Refusing to send a token to ${url}. Use an https:// address.`);
  }
  return url;
}

function resolveToken(config) {
  const token = process.env.SAPAA_TOKEN || config.token;
  if (!token) throw new CliError('You are not logged in. Run "sapaa login" first.');
  return token;
}

// ---- HTTP ----

// A stalled connection would otherwise hang a scheduled export forever. Covers reading the body too.
const TIMEOUT_SECONDS = Number(process.env.SAPAA_TIMEOUT_SECONDS) || 60;

async function request(baseUrl, token, apiPath) {
  let response;
  try {
    // A redirect could send the token to another host.
    response = await fetch(baseUrl + apiPath, {
      headers: { Authorization: `Bearer ${token}` },
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_SECONDS * 1000),
    });
  } catch (error) {
    if (error.name === 'TimeoutError') throw error; // reported below, the same as a timeout while reading the body
    if (/redirect/i.test(error.cause?.message ?? '')) {
      throw new CliError(`${baseUrl} tried to redirect the request. The CLI does not follow redirects. Check the server address.`);
    }
    const reason = error.cause?.code || error.cause?.message || error.message;
    throw new CliError(`Cannot reach ${baseUrl}: ${reason}`);
  }
  if (response.status === 401) {
    throw new CliError('Your token is expired or revoked. Run "sapaa login" again.', 401);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new CliError(body?.error || `The server answered ${response.status}.`, response.status);
  }
  return response;
}

async function requestJson(baseUrl, token, apiPath) {
  return (await request(baseUrl, token, apiPath)).json();
}

// ---- Output ----

function printJson(value) {
  console.log(JSON.stringify(value, null, 2));
}

// Server text can hold control characters; they must not reach the terminal.
function cell(value) {
  if (value === null || value === undefined || value === '') return '-';
  return String(value).replace(/[\u0000-\u001f\u007f]/g, ' ');
}

function printTable(headers, rows) {
  const lines = [headers, ...rows.map((row) => row.map(cell))];
  const widths = headers.map((_, column) => Math.max(...lines.map((line) => line[column].length)));
  for (const line of lines) {
    console.log(line.map((text, column) => text.padEnd(widths[column])).join('  ').trimEnd());
  }
}

// Export text goes to the terminal as the server sent it; escape sequences in it must not run.
function stripControls(text) {
  // Keeps tab, line feed and carriage return.
  return process.stdout.isTTY ? text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, '') : text;
}

// ---- Input ----

function promptHidden(question) {
  return new Promise((resolve) => {
    const { stdin, stderr } = process;
    let typed = '';
    const finish = (result) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off('data', onData);
      stderr.write('\n');
      resolve(result);
    };
    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === '\r' || character === '\n') return finish(typed);
        if (character === '\u0003') {
          finish('');
          process.exit(130);
        }
        if (character === '\u007f' || character === '\b') typed = typed.slice(0, -1);
        else typed += character;
      }
    };
    stderr.write(question);
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
}

async function readFirstLine(stream) {
  let text = '';
  for await (const chunk of stream) text += chunk;
  return text.split(/\r?\n/)[0];
}

// ---- Commands ----

async function login(options, config) {
  const baseUrl = resolveBaseUrl(options, config);
  const readFromPipe = options['token-stdin'] || !process.stdin.isTTY;
  const typed = readFromPipe
    ? await readFirstLine(process.stdin)
    : await promptHidden('Paste your SAPAA token (it will not show): ');
  const token = typed.trim();
  if (!token.startsWith(TOKEN_PREFIX)) {
    throw new CliError(`That is not a SAPAA token. A token starts with "${TOKEN_PREFIX}".`);
  }
  try {
    await requestJson(baseUrl, token, '/api/v1/data');
  } catch (error) {
    if (error.status === 401) throw new CliError('The server did not accept that token. Check that you pasted all of it.');
    throw error;
  }
  writeConfig({ url: baseUrl, token });
  console.log(`Logged in to ${baseUrl}. Token saved to ${configPath()}`);
}

function logout() {
  fs.rmSync(configPath(), { force: true });
  console.log('Logged out. The saved token is deleted.');
}

async function whoami(baseUrl, token) {
  const index = await requestJson(baseUrl, token, '/api/v1/data');
  if (!index.token) {
    console.log(`Server: ${baseUrl}\nNot using a token (signed-in Admin).`);
    return;
  }
  // The server stores the end of an Edmonton day as a UTC instant, which can read as the next day.
  const expires = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton' }).format(new Date(index.token.expiresAt));
  console.log(`Server:  ${baseUrl}\nToken:   ${cell(index.token.name)}\nExpires: ${expires} (end of day, Edmonton time)`);
}

async function datasets(baseUrl, token, options) {
  const index = await requestJson(baseUrl, token, '/api/v1/data');
  if (options.json) printJson(index.datasets);
  else index.datasets.forEach((name) => console.log(name));
}

async function sitesList(baseUrl, token, options) {
  const sites = (await requestJson(baseUrl, token, '/api/v1/sites')).filter((site) => site.isActive);
  if (options.json) return printJson(sites);
  printTable(
    ['SLUG', 'NAME', 'COUNTY', 'LAST INSPECTION', 'STATUS'],
    sites.map((site) => [site.slug, site.name, site.county, site.lastInspection, site.status]),
  );
}

async function sitesGet(baseUrl, token, slug, options) {
  if (!slug) throw new UsageError('Give a site slug: sapaa sites get <slug>');
  const site = await requestJson(baseUrl, token, `/api/v1/sites/${encodeURIComponent(slug)}`);
  if (options.json) return printJson(site);
  for (const [key, value] of Object.entries(site)) {
    if (value === null || typeof value !== 'object') console.log(`${key}: ${cell(value)}`);
  }
}

function validateDate(label, value) {
  const parsed = new Date(`${value}T00:00:00Z`);
  const isRealDate = /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
  if (!isRealDate) throw new UsageError(`${label} must be a date like 2026-07-31.`);
}

async function reportsList(baseUrl, token, options) {
  const { site, from, to } = options;
  if (!site) throw new UsageError('Give a site: sapaa reports list --site <slug>');
  if (from) validateDate('--from', from);
  if (to) validateDate('--to', to);
  if (from && to && from > to) throw new UsageError('--from must not be after --to.');

  const reports = await requestJson(baseUrl, token, `/api/v1/sites/${encodeURIComponent(site)}/reports`);
  // Dates are YYYY-MM-DD, so string comparison is date comparison.
  const inRange = reports.filter((report) => {
    if (!from && !to) return true;
    return report.date && (!from || report.date >= from) && (!to || report.date <= to);
  });
  if (options.json) return printJson(inRange);
  printTable(
    ['ID', 'DATE', 'INSPECTION', 'STEWARD', 'NATURALNESS'],
    inRange.map((report) => [
      report.id,
      report.date,
      report.inspectionNo,
      report.submittedBy?.name || report.stewardName,
      report.naturalness?.label,
    ]),
  );
}

async function reportsGet(baseUrl, token, id, options) {
  if (!/^\d+$/.test(id ?? '')) throw new UsageError('Give a report id: sapaa reports get <id>');
  const report = await requestJson(baseUrl, token, `/api/v1/reports/${id}`);
  if (options.json) return printJson(report);
  console.log(`Report ${report.id}: ${cell(report.siteName)}, ${cell(report.date)}, inspection ${cell(report.inspectionNo)}`);
  console.log(`Naturalness: ${cell(report.naturalness?.label)}\n`);
  printTable(['SECTION', 'QUESTION', 'ANSWER', 'COMMENT'], (report.answers ?? []).map((a) => [a.section, a.question, a.value, a.comment]));
}

function openOutput(file) {
  if (!file) return { write: (text) => process.stdout.write(stripControls(text)), finish() {}, discard() {} };
  // Written beside the target and renamed at the end, so a failed download never looks complete.
  // One file per process, so two exports to the same --out cannot remove or mix each other's pages.
  const partial = `${file}.${process.pid}.partial`;
  // A leftover from a crashed run with the same pid (or a symlink planted there) is removed first.
  // 'wx' then creates a new file with mode 0600, and fails if anything recreated the path in between.
  fs.rmSync(partial, { force: true });
  fs.writeFileSync(partial, '', { mode: 0o600, flag: 'wx' });
  return {
    write: (text) => fs.appendFileSync(partial, text),
    finish: () => fs.renameSync(partial, file),
    discard: () => fs.rmSync(partial, { force: true }),
  };
}

function nextPageCursor(after, next) {
  if (next === null || next === undefined) return null;
  if (!Number.isInteger(next) || next <= after) throw new CliError('The server sent a page cursor that does not move forward.');
  return next;
}

async function exportCsv(baseUrl, token, dataset, output) {
  let after = 0;
  let wroteHeader = false;
  while (after !== null) {
    const query = `after=${after}&limit=${PAGE_SIZE}&format=csv`;
    const response = await request(baseUrl, token, `/api/v1/data/${encodeURIComponent(dataset)}?${query}`);
    let text = await response.text();
    if (text) {
      if (!text.endsWith('\n')) text += text.includes('\r\n') ? '\r\n' : '\n';
      output.write(wroteHeader ? text.slice(text.indexOf('\n') + 1) : text);
      wroteHeader = true;
    }
    const header = response.headers.get('x-next-after');
    after = nextPageCursor(after, header === null ? null : Number(header));
  }
}

async function exportJson(baseUrl, token, dataset, output) {
  let after = 0;
  let rowCount = 0;
  output.write('[');
  while (after !== null) {
    const query = `after=${after}&limit=${PAGE_SIZE}&format=json`;
    const page = await requestJson(baseUrl, token, `/api/v1/data/${encodeURIComponent(dataset)}?${query}`);
    for (const row of page.rows) {
      output.write(`${rowCount === 0 ? '\n' : ',\n'}${JSON.stringify(row)}`);
      rowCount += 1;
    }
    after = nextPageCursor(after, page.nextAfter);
  }
  output.write(rowCount === 0 ? ']\n' : '\n]\n');
}

async function exportDataset(baseUrl, token, dataset, options) {
  if (!dataset) throw new UsageError('Give a dataset: sapaa export <dataset>');
  const format = options.format || 'csv';
  if (format !== 'csv' && format !== 'json') throw new UsageError('--format must be csv or json.');
  const output = openOutput(options.out);
  try {
    await (format === 'csv' ? exportCsv : exportJson)(baseUrl, token, dataset, output);
  } catch (error) {
    output.discard();
    throw error;
  }
  output.finish();
  if (options.out) console.error(`Wrote ${options.out}`);
}

// ---- Dump: everything for analytics in one folder ----

async function fetchAllRows(baseUrl, token, dataset) {
  const rows = [];
  let after = 0;
  while (after !== null) {
    const page = await requestJson(baseUrl, token, `/api/v1/data/${encodeURIComponent(dataset)}?after=${after}&limit=${PAGE_SIZE}&format=json`);
    rows.push(...page.rows);
    after = nextPageCursor(after, page.nextAfter);
  }
  return rows;
}

// The same rules as the server's CSV: RFC 4180 quoting, and a leading ' on text a spreadsheet would run as a formula.
function csvField(value) {
  if (value === null || value === undefined) return '';
  const raw = typeof value === 'object' ? JSON.stringify(value) : String(value);
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${raw}` : raw;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function writeCsvFile(file, headers, rows) {
  const output = openOutput(file);
  output.write([headers, ...rows].map((row) => row.map(csvField).join(',')).join('\r\n') + '\r\n');
  output.finish();
}

/**
 * Writes every dataset as CSV, plus the two flat files Frank asked for (November 6): one row for each
 * inspection report, and one row for each answer of each report, with the site, date and question beside it.
 */
async function dump(baseUrl, token, options) {
  const dir = options['out-dir'] || `sapaa-data-${new Date().toISOString().slice(0, 10)}`;
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const { datasets: names } = await requestJson(baseUrl, token, '/api/v1/data');
  const failed = [];
  const skipped = [];
  let written = 0;
  for (const name of names) {
    console.error(`Exporting ${name}...`);
    const output = openOutput(path.join(dir, `${name}.csv`));
    try {
      await exportCsv(baseUrl, token, name, output);
      output.finish();
      written += 1;
    } catch (error) {
      output.discard();
      // A dataset whose table the server does not have yet (404) is skipped, not a failure.
      if (error instanceof CliError && error.status === 404) {
        skipped.push(name);
        continue;
      }
      // A bad token or a lost connection stops the dump; one dataset the server cannot read does not.
      if (!(error instanceof CliError) || error.status === null || error.status === 401) throw error;
      failed.push(`${name} (${error.message})`);
    }
  }

  console.error('Building the flat report files...');
  try {
    await writeFlatReports(baseUrl, token, dir);
    written += 2;
  } catch (error) {
    if (!(error instanceof CliError) || error.status === null || error.status === 401) throw error;
    failed.push(`report-headers.csv and report-answers.csv (${error.message})`);
  }
  console.error(`Wrote ${written} files to ${dir}`);
  if (skipped.length) console.error(`Skipped, not on this server yet: ${skipped.join(', ')}`);
  if (failed.length) throw new CliError(`These could not be exported, so the folder is not complete:\n  ${failed.join('\n  ')}`);
}

async function writeFlatReports(baseUrl, token, dir) {
  const [sites, counties, inspections, sections, questions, answers] = await Promise.all(
    ['sites', 'counties', 'inspections', 'form_sections', 'questions', 'answers'].map((name) => fetchAllRows(baseUrl, token, name)),
  );
  const byId = (rows) => new Map(rows.map((row) => [row.id, row]));
  const siteById = byId(sites);
  const countyById = byId(counties);
  const sectionById = byId(sections);
  const questionById = byId(questions);
  const inspectionById = byId(inspections);
  const siteOf = (inspection) => siteById.get(inspection?.site_id);
  const countyOf = (site) => countyById.get(site?.ab_county)?.county ?? site?.ab_county ?? null;
  const keyOf = (question) => question?.['question key'] ?? null;

  const naturalness = new Map();
  const answerCount = new Map();
  for (const answer of answers) {
    answerCount.set(answer.response_id, (answerCount.get(answer.response_id) ?? 0) + 1);
    if (/^Q31/.test(keyOf(questionById.get(answer.question_id)) ?? '')) naturalness.set(answer.response_id, answer.obs_value);
  }

  writeCsvFile(
    path.join(dir, 'report-headers.csv'),
    ['report_id', 'site', 'county', 'inspection_date', 'inspection_no', 'submitted_at', 'active', 'naturalness', 'answer_count'],
    inspections.map((r) => [
      r.id, siteOf(r)?.namesite ?? null, countyOf(siteOf(r)), r.inspection_date, r.inspection_no, r.created_at,
      r.is_active, naturalness.get(r.id) ?? null, answerCount.get(r.id) ?? 0,
    ]),
  );
  writeCsvFile(
    path.join(dir, 'report-answers.csv'),
    ['report_id', 'site', 'inspection_date', 'inspection_no', 'section', 'question_key', 'question', 'answer', 'comment'],
    answers.map((a) => {
      const report = inspectionById.get(a.response_id);
      const question = questionById.get(a.question_id);
      return [
        a.response_id, siteOf(report)?.namesite ?? null, report?.inspection_date ?? null, report?.inspection_no ?? null,
        sectionById.get(question?.section_id)?.title ?? null, keyOf(question), question?.form_question ?? null, a.obs_value, a.obs_comm,
      ];
    }),
  );
}

async function rawGet(baseUrl, token, apiPath) {
  if (!apiPath || !/^\/api\/v1(\/|$)/.test(apiPath)) throw new UsageError('Give a path that starts with /api/v1/');
  const text = await (await request(baseUrl, token, apiPath)).text();
  try {
    printJson(JSON.parse(text));
  } catch {
    process.stdout.write(stripControls(text));
  }
}

// ---- Entry point ----

async function main(argv) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        url: { type: 'string' },
        json: { type: 'boolean' },
        site: { type: 'string' },
        from: { type: 'string' },
        to: { type: 'string' },
        format: { type: 'string' },
        out: { type: 'string' },
        'out-dir': { type: 'string' },
        'token-stdin': { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean' },
      },
    });
  } catch (error) {
    throw new UsageError(error.message);
  }
  const { values: options, positionals } = parsed;
  const [command, subcommand] = positionals;

  if (options.version) return console.log(VERSION);
  if (options.help || command === 'help') return console.log(USAGE);
  if (!command) throw new UsageError('Give a command.');

  const config = readConfig();
  if (command === 'login') return login(options, config);
  if (command === 'logout') return logout();

  const known = ['whoami', 'datasets', 'sites', 'reports', 'export', 'dump', 'get'];
  if (!known.includes(command)) throw new UsageError(`Unknown command "${command}".`);
  if (command === 'sites' && !['list', 'get'].includes(subcommand)) throw new UsageError('Use "sites list" or "sites get <slug>".');
  if (command === 'reports' && !['list', 'get'].includes(subcommand)) throw new UsageError('Use "reports list --site <slug>" or "reports get <id>".');

  const baseUrl = resolveBaseUrl(options, config);
  const token = resolveToken(config);
  if (command === 'whoami') return whoami(baseUrl, token);
  if (command === 'datasets') return datasets(baseUrl, token, options);
  if (command === 'sites' && subcommand === 'list') return sitesList(baseUrl, token, options);
  if (command === 'sites') return sitesGet(baseUrl, token, positionals[2], options);
  if (command === 'reports' && subcommand === 'get') return reportsGet(baseUrl, token, positionals[2], options);
  if (command === 'reports') return reportsList(baseUrl, token, options);
  if (command === 'export') return exportDataset(baseUrl, token, subcommand, options);
  if (command === 'dump') return dump(baseUrl, token, options);
  return rawGet(baseUrl, token, subcommand);
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  if (error instanceof UsageError) {
    console.error(`${error.message}\n\n${USAGE}`);
    process.exitCode = 2;
  } else if (error.name === 'TimeoutError') {
    console.error(`The server did not answer within ${TIMEOUT_SECONDS} seconds. Try again later.`);
    process.exitCode = 1;
  } else {
    console.error(error instanceof CliError ? error.message : `Unexpected error: ${error.message}`);
    process.exitCode = 1;
  }
}
