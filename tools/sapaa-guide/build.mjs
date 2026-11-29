#!/usr/bin/env node
// Builds docs/sapaa-guide/sapaa-guide.md into a navigable PDF (bookmarks, linked contents, page numbers).
// Usage: node tools/sapaa-guide/build.mjs [output.pdf]
// Needs: webapp dependencies installed (npm ci in webapp/) and Google Chrome or Chromium (or CHROME_PATH).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const src = path.join(root, 'docs/sapaa-guide/sapaa-guide.md');
const out = path.resolve(process.argv[2] ?? path.join(root, 'docs/assets/sapaa-app-guide.pdf'));
const repoUrl = 'https://github.com/UAlberta-CMPUT401/F26project-SAPAA/blob/main/';

// micromark is already a webapp dependency (through react-markdown and remark-gfm).
const req = createRequire(path.join(root, 'webapp/package.json'));
const load = (name) => import(pathToFileURL(req.resolve(name)).href);
const { micromark } = await load('micromark');
const { gfm, gfmHtml } = await load('micromark-extension-gfm');

const md = fs.readFileSync(src, 'utf8');
let html = micromark(md, { allowDangerousHtml: true, extensions: [gfm()], htmlExtensions: [gfmHtml()] });

// Heading ids use GitHub-style slugs, so `#section` links written for GitHub/MkDocs also work in the PDF.
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&[a-z]+;|&#\d+;/g, '');
const used = new Map();
const slug = (text) => {
  const base = strip(text).toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
  const n = used.get(base) ?? 0;
  used.set(base, n + 1);
  return n ? `${base}-${n}` : base;
};
const toc = [];
let chapter = 0;
html = html.replace(/<h([1-3])>([\s\S]*?)<\/h\1>/g, (_, level, inner) => {
  const id = slug(inner);
  if (level === '1') {
    chapter += 1;
    toc.push({ level: 1, id, text: strip(inner), num: chapter });
    return `<div class="chapter-num">Chapter ${chapter}</div><h1 id="${id}">${inner}</h1>`;
  }
  if (level === '2') toc.push({ level: 2, id, text: strip(inner) });
  return `<h${level} id="${id}">${inner}</h${level}>`;
});

// Images become captioned figures; a missing image stops the build.
const srcDir = path.dirname(src);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sapaa-guide-'));
// On macOS, sips shrinks each screenshot to print size (about 1300 px, JPEG quality 60), which keeps
// the PDF small. Elsewhere the original files are used and the PDF is larger.
let shrunk = 0;
const shrink = (file) => {
  if (process.platform !== 'darwin') return file;
  const copy = path.join(tmp, `img-${shrunk++}.jpg`);
  try {
    execFileSync('sips', ['-Z', '1300', '-s', 'format', 'jpeg', '-s', 'formatOptions', '60', file, '--out', copy], { stdio: 'ignore' });
    return copy;
  } catch {
    return file;
  }
};
html = html.replace(/<img src="([^"]+)" alt="([^"]*)" ?\/?>/g, (_, ref, alt) => {
  const file = path.resolve(srcDir, decodeURIComponent(ref));
  if (!fs.existsSync(file)) throw new Error(`Missing image: ${ref}`);
  const caption = alt ? `<figcaption>${alt}</figcaption>` : '';
  return `<figure><img src="${pathToFileURL(shrink(file)).href}" alt="${alt}">${caption}</figure>`;
});

// Links to other repository docs point at GitHub, because the PDF travels without the docs folder.
html = html.replace(/href="(?!https?:|mailto:|#)([^"]+)"/g, (_, ref) => {
  const target = path.relative(root, path.resolve(srcDir, ref.split('#')[0]));
  const hash = ref.includes('#') ? `#${ref.split('#')[1]}` : '';
  return `href="${repoUrl}${target}${hash}"`;
});

// `> **Tip:**`, `> **Note:**`, `> **Important:**`, `> **Warning:**` become coloured callouts.
html = html.replace(/<blockquote>\s*<p><strong>(Tip|Note|Important|Warning):?<\/strong>:?/g,
  (_, kind) => `<blockquote class="callout callout-${kind.toLowerCase()}"><p><span class="callout-label">${kind}</span>`);

let version = '';
try {
  version = execFileSync('git', ['-C', root, 'log', '-1', '--format=%h', '--', 'docs/sapaa-guide'], { encoding: 'utf8' }).trim();
} catch { /* not a git checkout */ }
const date = new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
const logo = pathToFileURL(path.join(root, 'webapp/public/images/sapaa-full-white.png')).href;

const tocHtml = toc.map((t) => t.level === 1
  ? `<li class="toc-chapter"><a href="#${t.id}"><span class="toc-num">${t.num}</span>${t.text}</a></li>`
  : `<li class="toc-section"><a href="#${t.id}">${t.text}</a></li>`).join('\n');

const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>The SAPAA App Guide</title>
<link rel="stylesheet" href="${pathToFileURL(path.join(here, 'style.css')).href}"></head>
<body>
<section class="cover">
  <img class="cover-logo" src="${logo}" alt="SAPAA">
  <div class="cover-eyebrow">Stewards of Alberta's Protected Areas Association</div>
  <div class="cover-title">The SAPAA App Guide</div>
  <div class="cover-subtitle">How the Site Inspection Report app works, and how to use every part of it.
  For stewards, members, admins and everyone new to SAPAA.</div>
  <div class="cover-meta">Prepared for Frank and the SAPAA team<br>${date}${version ? ` · version ${version}` : ''}</div>
</section>
<div class="toc"><div class="toc-title" id="contents">Contents</div><ol>${tocHtml}</ol></div>
<main>${html}</main>
</body></html>`;

const htmlFile = path.join(tmp, 'sapaa-guide.html');
fs.writeFileSync(htmlFile, page);

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => p && fs.existsSync(p));
if (!chrome) throw new Error('Chrome or Chromium not found. Set CHROME_PATH.');

fs.mkdirSync(path.dirname(out), { recursive: true });
execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--generate-pdf-document-outline',
  '--allow-file-access-from-files', `--print-to-pdf=${out}`, pathToFileURL(htmlFile).href,
], { stdio: 'ignore' });
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Wrote ${path.relative(process.cwd(), out)} (${chapter} chapters, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
