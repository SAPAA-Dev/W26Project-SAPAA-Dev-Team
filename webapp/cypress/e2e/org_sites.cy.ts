/// <reference types="cypress" />

import { addSite, openOrganizationSites, organization, requireLocalSeed, selectOrganization, sitesPath } from '../support/organizationSites';

const otherOrganization = 'Edmonton Area Land Trust';

describe('Organization sites (US 8.0.2)', () => {
  before(requireLocalSeed);
  beforeEach(openOrganizationSites);

  it('(8.0.2 AT1) lists a new site under the selected organization', () => {
    const name = `E2E Organization Meadow ${Date.now()}`;
    selectOrganization(organization).then((organizationId) => {
      addSite(name);
      cy.contains('a', name).should('be.visible');
      cy.request({ url: sitesPath, qs: { organization: organizationId } }).then(({ body }) => {
        const site = body.find((record: { name: string }) => record.name === name);
        expect(site).to.include({ name, organizationId, hasBoundary: false });
      });
    });

    selectOrganization(otherOrganization).then((organizationId) => {
      cy.request({ url: sitesPath, qs: { organization: organizationId } }).then(({ body }) => {
        expect(body.map((site: { name: string }) => site.name)).not.to.include(name);
      });
      cy.contains('a', name).should('not.exist');
    });
  });

  it('(8.0.2 AT2) reopens a saved site without a government boundary', () => {
    const name = `E2E Organization Trail ${Date.now()}`;
    selectOrganization(organization);
    addSite(name);

    cy.reload();
    selectOrganization(organization);
    cy.contains('a', name).should('contain.text', 'No boundary yet').click();
    cy.location('pathname').should('eq', `/v2/sites/${encodeURIComponent(name)}`);
    cy.contains('h1', name).should('be.visible');
    cy.task('getSiteInfo', name).should('have.property', 'protected_area_id', null);
  });

  it('(8.0.2 AT3) marks a blank name and leaves the organization list unchanged', () => {
    selectOrganization(organization).then((organizationId) => {
      const request = { url: sitesPath, qs: { organization: organizationId } };
      cy.request(request).then(({ body: before }) => {
        cy.get('#site-name').should('have.value', '');
        cy.contains('button', /^Add site$/).click();
        cy.contains('Enter the site name.').should('be.visible');
        cy.get('#site-name').should('have.attr', 'aria-invalid', 'true');
        cy.get('@createSite.all').should('have.length', 0);
        cy.request(request).its('body').should('deep.equal', before);
      });
    });
  });
});
