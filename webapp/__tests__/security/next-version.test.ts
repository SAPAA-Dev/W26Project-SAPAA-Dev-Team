/**
 * @jest-environment node
 */
// Issue #417: GHSA-p3m5-59mp-jv5r, a denial of service in App Router Server Actions.
// The advisory covers next 13.0.0 to 15.5.27 and 16.0.0 to 16.4.0. A live reproduction needs
// a running Next server and the advisory's request details, so this test guards the version.
import { readFileSync } from 'node:fs';
import path from 'node:path';

type SemanticVersion = [major: number, minor: number, patch: number];

function parse(version: string): SemanticVersion {
  const [major, minor, patch] = version.split('.').map(Number);
  return [major, minor, patch];
}

function compare(left: SemanticVersion, right: SemanticVersion): number {
  const [leftMajor, leftMinor, leftPatch] = left;
  const [rightMajor, rightMinor, rightPatch] = right;
  if (leftMajor !== rightMajor) return leftMajor - rightMajor;
  if (leftMinor !== rightMinor) return leftMinor - rightMinor;
  return leftPatch - rightPatch;
}

const inRange = (version: SemanticVersion, from: SemanticVersion, to: SemanticVersion) =>
  compare(version, from) >= 0 && compare(version, to) <= 0;

it('(issue 417) installs a Next.js version outside the Server Actions DoS ranges', () => {
  const lockfile = JSON.parse(readFileSync(path.join(__dirname, '../../package-lock.json'), 'utf8'));
  const installed = lockfile.packages?.['node_modules/next']?.version;
  if (typeof installed !== 'string') throw new Error('package-lock.json has no installed next version');

  const version = parse(installed);
  expect(inRange(version, [13, 0, 0], [15, 5, 27])).toBe(false);
  expect(inRange(version, [16, 0, 0], [16, 4, 0])).toBe(false);
});
