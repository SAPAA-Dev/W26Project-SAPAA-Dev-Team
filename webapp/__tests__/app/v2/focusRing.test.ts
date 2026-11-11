import { readFileSync } from 'fs';
import { join } from 'path';

const source = (path: string) => readFileSync(join(__dirname, '../../../app/v2', path), 'utf8');

describe('v2 focus ring on dark surfaces', () => {
  it('keeps the honey ring on elements marked on-dark', () => {
    expect(source('forest.css')).toMatch(/\.v2 :is\([^)]*\.on-dark[^)]*\) \{\s*--focus-ring: var\(--honey\);/);
  });

  it.each([
    ['sites/[slug]/inspect/Steps.tsx', /className="on-dark [^"]*bg-\[var\(--canopy\)\]/],
    ['photos/Lightbox.tsx', /className="on-dark [^"]*bg-\[var\(--canopy\)\]/],
  ])('marks the canopy surface in %s as on-dark', (path, pattern) => {
    expect(source(path)).toMatch(pattern);
  });
});
