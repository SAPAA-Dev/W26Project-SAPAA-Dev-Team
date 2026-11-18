/// <reference types="cypress" />

import { createOrganizationSite, fillCondition, requireLocalSeed, sendConditionPhoto, sitesPath } from '../support/organizationSites';

describe('Review site conditions (US 10.0.3)', () => {
  before(requireLocalSeed);
  let slug: string;
  let conditionId: number;
  const description = 'Review the sign at the gate.';

  beforeEach(() => {
    createOrganizationSite('Review Site').then((name) => {
      slug = name;
      cy.intercept('POST', `/api/v1/sites/${encodeURIComponent(name)}/conditions`).as('reported');
      fillCondition('missing_sign', description);
      sendConditionPhoto();
      cy.wait('@reported').then(({ response }) => { conditionId = response!.body.id; });
      cy.request('POST', `/api/v1/sites/${encodeURIComponent(name)}/conditions`, {
        category: 'litter', description: 'Low reviewed condition.', latitude: 53.6, longitude: -113.5, severity: 'low',
      }).then(({ body }) => cy.request('PATCH', `/api/v1/org/conditions/${body.id}`, { status: 'reviewed' }));
      cy.request(sitesPath).then(({ body }) => {
        const organizationId = body.find((site: { name: string }) => site.name === name).organizationId;
        cy.request('POST', sitesPath, { name: `${name} Other`, organizationId }).then(({ body: site }) => {
          cy.request('POST', `/api/v1/sites/${encodeURIComponent(site.slug)}/conditions`, {
            category: 'fallen_tree', description: 'Other site condition.', latitude: 53.7, longitude: -113.5, severity: 'high',
          });
        });
      });
    });
  });

  function openReview() {
    cy.visit(`/v2/org/conditions?site=${encodeURIComponent(slug)}`);
    cy.contains('h1', 'Site conditions').should('be.visible');
    return cy.contains('li', description);
  }

  it('(10.0.3 AT1 success) combines site, severity and status filters and shows the photo and pin', () => {
    openReview();
    cy.get('#f-severity').select('high');
    cy.get('#f-status').select('reported');
    cy.contains('li', description).should('contain.text', 'Status: Reported').and('contain.text', 'Severity: High')
      .and('contain.text', '53.50000, -113.50000').within(() => {
        cy.get(`img[alt="Photo of condition ${conditionId}"]`).should('be.visible');
        cy.contains('a', 'Open in a map').should('have.attr', 'href').and('include', 'mlat=53.5&mlon=-113.5');
      });
    cy.contains('Low reviewed condition.').should('not.exist');
    cy.contains('Other site condition.').should('not.exist');
    cy.reload();
    cy.get('#f-site').should('have.value', slug);
    cy.get('#f-severity').should('have.value', 'high');
    cy.get('#f-status').should('have.value', 'reported');
    cy.contains(description).should('be.visible');
  });

  it('(10.0.3 AT1 failure) shows an empty result without leaking conditions outside the filters', () => {
    openReview();
    cy.get('#f-severity').select('low');
    cy.get('#f-status').select('reported');
    cy.contains('No conditions match').should('be.visible');
    cy.contains(description).should('not.exist');
    cy.contains('Other site condition.').should('not.exist');
    cy.get('#f-status').select('reviewed');
    cy.contains('Low reviewed condition.').should('be.visible');
  });

  it('(10.0.3 AT2 success) saves a changed severity and Reviewed status and reopens them', () => {
    openReview().within(() => {
      cy.get('select[aria-label^="Severity for condition"]').select('medium');
      cy.contains('button', /^Mark reviewed$/).click();
    });
    cy.contains('li', description).should('contain.text', 'Status: Reviewed').and('contain.text', 'Severity: Medium');
    cy.reload();
    cy.contains('li', description).should('contain.text', 'Status: Reviewed').and('contain.text', 'Severity: Medium');
  });

  it('(10.0.3 AT2 failure) keeps the saved status and reports a failed review', () => {
    cy.intercept('PATCH', `/api/v1/org/conditions/${conditionId}`, { statusCode: 500, body: { error: 'Review save failed.' } });
    openReview().within(() => {
      cy.get('select[aria-label^="Severity for condition"]').select('medium');
      cy.contains('button', /^Mark reviewed$/).click();
      cy.contains('[role="alert"]', 'Review save failed.').should('be.visible');
      cy.contains('Status: Reported').should('be.visible');
    });
    cy.request(`/api/v1/sites/${encodeURIComponent(slug)}/conditions`).then(({ body }) => {
      expect(body.find((condition: { id: number }) => condition.id === conditionId)).to.include({ status: 'reported', severity: 'high' });
    });
  });

  it('(10.0.3 AT3 success and failure) keeps Resolved after a refused backwards transition', () => {
    cy.request('PATCH', `/api/v1/org/conditions/${conditionId}`, { status: 'resolved' });
    openReview().within(() => {
      cy.contains('Status: Resolved').should('be.visible');
      cy.get('select[aria-label^="Severity for condition"]').should('be.disabled');
      cy.contains('button', /^Mark reviewed$/).should('not.exist');
    });
    cy.request({ method: 'PATCH', url: `/api/v1/org/conditions/${conditionId}`, body: { status: 'reported' }, failOnStatusCode: false })
      .its('status').should('eq', 409);
    cy.reload();
    cy.contains('li', description).should('contain.text', 'Status: Resolved');
  });
});
