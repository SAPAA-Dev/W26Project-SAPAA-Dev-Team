import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const webapp = resolve(__dirname, '../..');
const workflow = readFileSync(resolve(webapp, '../.github/workflows/e2e.yaml'), 'utf8');

function readSpecList(key: 'E2E_SPECS' | 'E2E_LOCAL_SPECS') {
  const list = workflow.match(new RegExp(`^\\s*${key}:[ \\t]*(\\S+)[ \\t]*$`, 'm'))?.[1];
  if (!list) throw new Error(`${key} is missing from the Cypress workflow`);
  return list.split(',');
}

it('keeps CI specs from overriding the configured Cypress origin (#414)', () => {
  const localOrigin = /\bhttps?:\/\/(?:localhost|127\.0\.0\.1)(?=[:/"'`])/i;
  const specs = [...readSpecList('E2E_SPECS'), ...readSpecList('E2E_LOCAL_SPECS')];
  const specsWithFixedOrigins = specs.filter((spec) =>
    localOrigin.test(readFileSync(resolve(webapp, spec), 'utf8')),
  );

  expect(specsWithFixedOrigins).toEqual([]);
});

it('runs both organization site specs only against the local E2E stack (#416)', () => {
  const localSpecs = readSpecList('E2E_LOCAL_SPECS');
  const deployedSpecs = readSpecList('E2E_SPECS');

  for (const spec of ['cypress/e2e/org_sites.cy.ts', 'cypress/e2e/org_boundary_upload.cy.ts']) {
    expect(localSpecs).toContain(spec);
    expect(deployedSpecs).not.toContain(spec);
  }
});
