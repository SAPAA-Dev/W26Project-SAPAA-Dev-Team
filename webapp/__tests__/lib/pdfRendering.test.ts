/** @jest-environment node */
import { execFileSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';

// The renderer uses ES modules. A separate Node process loads the real renderer
// without the CommonJS Jest loader or any Supabase, S3 or network connection.
const renderFixture = String.raw`
  const fs = require('node:fs');
  const typescript = require('typescript');
  const compile = (module, filename) => module._compile(typescript.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: typescript.ModuleKind.CommonJS, jsx: typescript.JsxEmit.ReactJSX, esModuleInterop: true, target: typescript.ScriptTarget.ES2020 },
  }).outputText, filename);
  require.extensions['.tsx'] = compile;
  require.extensions['.ts'] = compile;
  const React = require('react');
  const { renderToBuffer } = require('@react-pdf/renderer');
  const { InspectionReportDocument } = require('./lib/pdf/inspectionReport.tsx');
  const [count, includeImages, separateSites] = JSON.parse(process.argv[1]);
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
  const responses = Array.from({ length: count }, (_, index) => ({
    id: index + 1, user_id: 'local-owner', created_at: '2026-11-01T12:00:00Z', inspection_no: 'REPORT' + String(index + 1).padStart(4, '0'),
    inspection_date: '2026-11-01', steward: 'Local Steward', naturalness_score: null, naturalness_details: null,
    answers: [{ question_id: 1, question_text: 'Local question', obs_value: 'ANSWER' + String(index + 1).padStart(4, '0'),
      obs_comm: 'COMMENT' + String(index + 1).padStart(4, '0'), section_id: 1, section_title: 'Local section' }],
  }));
  const site = (rows, index) => ({ siteName: 'LOCAL_SITE_' + index, county: null, responses: rows,
    attachmentsByResponse: new Map(rows.map((row) => [row.id, [{ filename: 'local.png', contentType: 'image/png', imageBuffer: image,
      caption: 'PHOTO' + String(row.id).padStart(4, '0'), identifier: null }]])),
  });
  const data = {
    sites: separateSites ? responses.map((row, index) => site([row], index)) : [site(responses, 0)],
    generatedAt: '2026-11-08T12:00:00Z',
    options: { includeImages, maxImagesPerInspection: 5, includeEmptyAnswers: false, includeCoverPage: true,
      includeNaturalnessSummary: false, selectedSections: 'all', hiddenQuestionIds: [], sortOrder: 'newest', pageSize: 'LETTER' },
  };
  const started = performance.now();
  renderToBuffer(React.createElement(InspectionReportDocument, { data })).then((buffer) => {
    process.stdout.write(JSON.stringify({ pdf: buffer.toString('base64'), durationMs: Math.round(performance.now() - started),
      peakRssKiB: process.resourceUsage().maxRSS }));
  }).catch((error) => { console.error(error); process.exitCode = 1; });
`;

function readFixtureText(buffer: Buffer): string {
  const source = buffer.toString('latin1');
  return [...source.matchAll(/\bstream\r?\n/g)].map((match) => {
    const header = source.slice(source.lastIndexOf(' obj', match.index), match.index);
    const length = header.match(/\/Length (\d+)/)?.[1];
    if (!length) return '';
    const start = match.index + match[0].length;
    let inflated: string;
    try { inflated = inflateSync(buffer.subarray(start, start + Number(length))).toString('latin1'); }
    catch { return ''; }
    return [...inflated.matchAll(/<([0-9a-f]+)>/gi)].map(([, hex]) => Buffer.from(hex, 'hex').toString('latin1')).join('');
  }).join('');
}

it.each([
  [51, false, false], [60, true, false], [270, false, true], [270, true, true],
])('(7.0.6 AT1, AT2; #358) renders %i selected reports, images=%s, separate sites=%s', (count, images, separateSites) => {
  const result = JSON.parse(execFileSync(process.execPath, ['-e', renderFixture, JSON.stringify([count, images, separateSites])], {
    cwd: process.cwd(), encoding: 'utf8', timeout: 120000, maxBuffer: 20 * 1024 * 1024,
  }));
  const buffer = Buffer.from(result.pdf, 'base64');
  expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
  const text = readFixtureText(buffer);
  for (let identifier = 1; identifier <= Number(count); identifier += 1) {
    const suffix = String(identifier).padStart(4, '0');
    expect(text).toContain(`REPORT${suffix}`);
    expect(text).toContain(`ANSWER${suffix}`);
    expect(text).toContain(`COMMENT${suffix}`);
    if (images) expect(text).toContain(`PHOTO${suffix}`);
  }
  expect(text).not.toContain(`REPORT${String(Number(count) + 1).padStart(4, '0')}`);
  console.info('Local PDF fixture', { count, images, separateSites, durationMs: result.durationMs, peakRssKiB: result.peakRssKiB, bytes: buffer.length });
}, 120000);
