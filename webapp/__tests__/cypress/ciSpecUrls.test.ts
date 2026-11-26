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

it('keeps site, asset, condition and work order acceptance specs on the local E2E stack (#416)', () => {
  const localSpecs = readSpecList('E2E_LOCAL_SPECS');
  const deployedSpecs = readSpecList('E2E_SPECS');

  for (const spec of [
    'cypress/e2e/org_sites.cy.ts', 'cypress/e2e/org_boundary_upload.cy.ts', 'cypress/e2e/org_assets.cy.ts',
    'cypress/e2e/condition_reporting.cy.ts', 'cypress/e2e/condition_review.cy.ts',
    'cypress/e2e/work_order_creation.cy.ts', 'cypress/e2e/work_order_combine_conditions.cy.ts',
  ]) {
    expect(localSpecs).toContain(spec);
    expect(deployedSpecs).not.toContain(spec);
  }
});

it.each([
  'admin_inspection_summary.cy.ts',
  'admin_account_member_number.cy.ts',
  'organizations.cy.ts',
  'work_party_schedule.cy.ts',
  'work_order_completion.cy.ts',
])('registers %s only in the local E2E job', (filename) => {
  const spec = `cypress/e2e/${filename}`;
  expect(readSpecList('E2E_LOCAL_SPECS')).toContain(spec);
  expect(readSpecList('E2E_SPECS')).not.toContain(spec);
});
