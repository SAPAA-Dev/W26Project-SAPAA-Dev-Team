import '@testing-library/jest-dom';
import 'whatwg-fetch';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Jest replaces CSS imports with mocks, so drawing tools need the real root tokens here.
if (typeof document !== 'undefined') {
  const stylesheet = readFileSync(path.join(__dirname, 'app/globals.css'), 'utf8');
  const palette = document.createElement('style');
  palette.textContent = stylesheet.match(/:root\s*\{[^}]+\}/)?.[0] ?? '';
  document.head.append(palette);
}

process.env.AWS_REGION = "ca-central-1";
process.env.AWS_S3_BUCKET_NAME = "test-bucket";
process.env.AWS_ACCESS_KEY_ID = "test-key";
process.env.AWS_SECRET_ACCESS_KEY = "test-secret";

// JSDOM does not implement the native dialog methods used by map filters.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
}
