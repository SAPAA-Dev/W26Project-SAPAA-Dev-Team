import { execFileSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';
import { createElement } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import sharp from 'sharp';
import { ReportDetails } from '@/components/site-detail/SiteDetailCards';
import { SiteImageGallery } from '@/components/site-detail/ReportViews';
import type { GalleryItem } from '@/components/site-detail/siteDetailHelpers';
import { fetchReportData } from '@/lib/pdf/pdfDataFetcher';
import { getAttachmentsByResponseId, getReportQuestionKeyMap } from '@/lib/pdf/reportQueries';
import type { PdfReportData } from '@/lib/pdf/types';
import { createServerSupabase } from '@/utils/supabase/server';
import { getFormResponsesBySite, type FormResponse } from '@/utils/supabase/reports';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

jest.mock('@/utils/supabase/server', () => ({ createServerSupabase: jest.fn() }));
jest.mock('@/utils/supabase/reports', () => ({ getFormResponsesBySite: jest.fn() }));
jest.mock('@/lib/pdf/reportQueries', () => ({
  getAttachmentsByResponseId: jest.fn(),
  getReportQuestionKeyMap: jest.fn(),
}));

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
  const [count, includeImages, separateSites, includeCoverPage = true] = JSON.parse(process.argv[1]);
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
  const fixture = JSON.parse(fs.readFileSync(0, 'utf8'));
  if (fixture) {
    for (const site of fixture.sites) {
      site.attachmentsByResponse = new Map(site.attachmentsByResponse.map(([responseId, attachments]) => [
        responseId, attachments.map((attachment) => ({
          ...attachment,
          imageBuffer: attachment.imageBuffer && Buffer.from(attachment.imageBuffer, 'base64'),
        })),
      ]));
    }
  }
  const data = fixture ?? {
    sites: count === 0 ? [] : separateSites ? responses.map((row, index) => site([row], index)) : [site(responses, 0)],
    generatedAt: '2026-11-08T12:00:00Z',
    options: { includeImages, maxImagesPerInspection: 5, includeEmptyAnswers: false, includeCoverPage,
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

function renderPdf(countOrData: number | PdfReportData, images = false, separateSites = false, includeCoverPage = true) {
  const count = typeof countOrData === 'number' ? countOrData : 0;
  const data = typeof countOrData === 'number' ? null : countOrData;
  const input = data && {
    ...data,
    sites: data.sites.map((site) => ({
      ...site,
      attachmentsByResponse: [...(site.attachmentsByResponse ?? [])].map(([responseId, attachments]) => [
        responseId, attachments.map((attachment) => ({ ...attachment, imageBuffer: attachment.imageBuffer?.toString('base64') })),
      ]),
    })),
  };
  const result = JSON.parse(execFileSync(process.execPath, ['-e', renderFixture, JSON.stringify([count, images, separateSites, includeCoverPage])], {
    cwd: process.cwd(), encoding: 'utf8', input: JSON.stringify(input ?? null), timeout: 120000, maxBuffer: 20 * 1024 * 1024,
  }));
  return { ...result, buffer: Buffer.from(result.pdf, 'base64') };
}

it.each([
  [51, false, false], [60, true, false], [270, false, true], [270, true, true],
])('(7.0.6 AT1, AT2; #358) renders %i selected reports, images=%s, separate sites=%s', (count, images, separateSites) => {
  const { buffer, durationMs, peakRssKiB } = renderPdf(Number(count), Boolean(images), Boolean(separateSites));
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
  console.info('Local PDF fixture', { count, images, separateSites, durationMs, peakRssKiB, bytes: buffer.length });
}, 120000);

it.each([true, false])('(F004 #472 AT3) renders a one-page empty result with cover option %s', (cover) => {
  const { buffer } = renderPdf(0, false, true, cover);
  const text = readFixtureText(buffer);
  expect(buffer.toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(1);
  expect(text).toContain('No inspections match your selection.');
  expect(text).not.toMatch(/Sites Included|LOCAL_SITE_/i);
}, 120000);

it('(F004 #472 AT1, AT4) renders the same matching sites and count on the cover and report pages', () => {
  const { buffer } = renderPdf(2, false, true);
  const text = readFixtureText(buffer);
  expect(text).toMatch(/Sites2Inspections2/i);
  expect(text).toMatch(/Sites Included/i);
  expect(text).toContain('LOCAL_SITE_0 (1 inspection)');
  expect(text).toContain('LOCAL_SITE_1 (1 inspection)');
  expect(text).toContain('REPORT0001');
  expect(text).toContain('REPORT0002');
  expect(text).not.toContain('LOCAL_SITE_2');
}, 120000);

it.each([false, true])('(7.0.1 AT3) compares the SIR answers and photo bytes with its PDF (one photo unavailable: %s)', async (missingPhoto) => {
  const siteName = 'Local trail';
  const report: FormResponse = {
    id: 31, user_id: 'local-owner', created_at: '2026-11-01T12:00:00Z',
    inspection_no: 'LOCAL031', inspection_date: '2026-11-01',
    steward: null, naturalness_score: null, naturalness_details: null,
    answers: [
      { question_id: 1, question_text: 'Trail surface', obs_value: 'Packed gravel', obs_comm: 'Wet at the bridge', section_id: 1, section_title: 'Trail' },
      { question_id: 2, question_text: 'Field notes', obs_value: null, obs_comm: 'Counted three spruces', section_id: 1, section_title: 'Trail' },
      { question_id: 3, question_text: 'Unused question', obs_value: null, obs_comm: null, section_id: 1, section_title: 'Trail' },
    ],
  };
  const otherReport = {
    ...report, id: 32, inspection_no: 'LOCAL032',
    answers: [{ ...report.answers[0], obs_value: 'Other inspection answer' }],
  };
  const photos = await Promise.all([
    { filename: 'bridge.jpg', caption: 'North bridge decking', color: '#326483' },
    { filename: 'trail.jpg', caption: 'Gravel trail surface', color: '#568234' },
  ].map(async (entry, index) => ({
    ...entry, id: index + 1, storage_key: `reports/${report.id}/${entry.filename}`,
    imageUrl: `https://test.invalid/${entry.filename}`,
    bytes: await sharp({
      create: { width: 24 + index, height: 24, channels: 3, background: entry.color },
    }).jpeg().toBuffer(),
  })));
  const galleryItems: GalleryItem[] = photos.map((photo) => ({
    ...photo, id: String(photo.id), response_id: String(report.id), content_type: 'image/jpeg',
  }));

  render(createElement(ReportDetails, { response: report, hideEmptyAnswers: true }));
  render(createElement(SiteImageGallery, { items: galleryItems, siteName, loading: false }));
  const answerText = report.answers.flatMap((answer) => {
    if (!answer.obs_value && !answer.obs_comm) return [];
    const comment = answer.obs_value ? `(Other: ${answer.obs_comm})` : answer.obs_comm;
    return [`${answer.question_text}:`, answer.obs_value, comment].filter((value): value is string => !!value);
  }).map((value) => screen.getByText(value).textContent!.trim());
  expect(screen.queryByText('Unused question:')).not.toBeInTheDocument();

  const pagePhotos = photos.map((photo) => {
    const image = screen.getByRole('img', { name: photo.filename });
    const url = image.getAttribute('src');
    fireEvent.click(image);
    const caption = screen.getByText(photo.caption).textContent;
    fireEvent.click(screen.getByRole('button', { name: 'Close image' }));
    return { url, caption, bytes: photo.bytes };
  });

  const databaseRead = {
    select: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(), is: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValueOnce({ data: { site_id: 9 }, error: null })
      .mockResolvedValueOnce({ data: { namesite: siteName, ab_counties: null }, error: null }),
  };
  jest.mocked(createServerSupabase).mockReturnValue({ from: () => databaseRead } as unknown as ReturnType<typeof createServerSupabase>);
  jest.mocked(getFormResponsesBySite).mockResolvedValue([report, otherReport]);
  jest.mocked(getReportQuestionKeyMap).mockResolvedValue({});
  jest.mocked(getAttachmentsByResponseId).mockImplementation(async (responseId) =>
    responseId === report.id ? photos.map((photo) => ({
      ...photo, site_id: 9, content_type: 'image/jpeg', file_size_bytes: photo.bytes.length,
      question_id: null, identifier: null,
    })) : []);
  jest.mocked(getSignedUrl).mockImplementation(async (_client, command) => {
    const key = (command.input as { Key: string }).Key;
    return photos.find((photo) => photo.storage_key === key)!.imageUrl;
  });
  const fetchPhoto = jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const index = pagePhotos.findIndex((photo) => photo.url === url);
    if (index < 0 || (missingPhoto && index === 0)) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(pagePhotos[index].bytes));
  });

  try {
    const data = await fetchReportData({
      mode: 'single',
      responseId: report.id,
      options: {
        includeImages: true, maxImagesPerInspection: 20, includeEmptyAnswers: false,
        includeCoverPage: true, includeNaturalnessSummary: true, selectedSections: 'all',
        hiddenQuestionIds: [], sortOrder: 'newest', pageSize: 'LETTER',
      },
    });
    expect(getAttachmentsByResponseId).toHaveBeenLastCalledWith(report.id);
    const { buffer } = renderPdf(data);
    const text = readFixtureText(buffer);
    expect(text).toContain('LOCAL031');
    expect(text).not.toMatch(/LOCAL032|Other inspection answer|Unused question/);
    for (const value of answerText) expect(text).toContain(value.replace(/:$/, ''));
    for (const [index, photo] of pagePhotos.entries()) {
      if (missingPhoto && index === 0) {
        expect(text).not.toContain(photo.caption);
        expect(buffer.includes(photo.bytes)).toBe(false);
      } else {
        expect(text).toContain(photo.caption);
        expect(buffer.includes(photo.bytes)).toBe(true);
      }
    }
    if (missingPhoto) expect(text).toContain('1 photo could not be included in this PDF.');
    else expect(text).not.toContain('could not be included');
  } finally {
    fetchPhoto.mockRestore();
  }
}, 120000);
