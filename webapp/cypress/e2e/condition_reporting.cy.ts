/// <reference types="cypress" />

import { createOrganizationSite, fillCondition, requireLocalSeed, sendConditionPhoto } from '../support/organizationSites';

describe('Report pinned site conditions (US 10.0.2)', () => {
  before(requireLocalSeed);
  let slug: string;
  let conditionsPath: string;
  let gateId: number;
  let inspectionOrderId: number;

  beforeEach(() => {
    cy.intercept('GET', 'https://api.protomaps.com/**', { version: 8, sources: {}, layers: [] });
    createOrganizationSite('Condition Site').then((name) => {
      slug = name;
      conditionsPath = `/api/v1/sites/${encodeURIComponent(name)}/conditions`;
      cy.intercept('POST', conditionsPath).as('saveCondition');
      cy.request('POST', `/api/v1/sites/${encodeURIComponent(name)}/assets`, { kind: 'gate', name: 'Three-sign gate', lockStatus: 'locked' })
        .then(({ body }) => {
          gateId = body.id;
          for (const sign of ['Welcome', 'Rules', 'Trail map']) {
            cy.request('POST', `/api/v1/sites/${encodeURIComponent(name)}/assets`, { kind: 'sign', name: sign, parentId: gateId });
          }
        });
      cy.request('POST', '/api/v1/org/work-orders', { siteSlug: name, kind: 'standing', title: 'Trail inspection', locationNote: 'North gate' })
        .then(({ body }) => { inspectionOrderId = body.id; });
      cy.reload();
    });
  });

  function report(category: string, description: string, latitude = '53.5') {
    fillCondition(category, description, latitude);
    cy.get('#cond-order').type(String(inspectionOrderId));
    if (category === 'missing_sign') cy.get('#cond-asset').select(String(gateId));
    sendConditionPhoto();
    return cy.wait('@saveCondition').then(({ response }) => {
      expect(response?.statusCode).to.eq(200);
      expect(response!.body).to.include({ category, description, inspectionOrderId, severity: 'high' });
      expect(response!.body.photoUrl).to.be.a('string');
      expect(response!.body.photoUrl).not.to.eq('');
    });
  }

  it('(10.0.2 AT1 success, AT3 success) saves the missing sign, pin, photo and inspection link', () => {
    report('missing_sign', 'Expected three signs; only two remain.');
    cy.contains('Expected three signs; only two remain.').should('be.visible');
    cy.get('img[alt="Photo of missing sign"]').should('be.visible');
    cy.request(conditionsPath).its('body.0').should('include', { assetId: gateId, inspectionOrderId, latitude: 53.5, longitude: -113.5 });
    cy.reload();
    cy.contains('Expected three signs; only two remain.').should('be.visible');
  });

  it('(10.0.2 AT1 failure) refuses a missing problem type without saving a condition', () => {
    fillCondition('missing_sign', 'Missing category');
    cy.get('#cond-category').select('');
    cy.contains('button', /^Send report$/).click();
    cy.contains('Choose what the problem is.').should('be.visible');
    cy.get('#cond-category').should('have.attr', 'aria-invalid', 'true');
    cy.get('@saveCondition.all').should('have.length', 0);
    cy.request(conditionsPath).its('body').should('deep.equal', []);
  });

  it('(10.0.2 AT2 success) keeps two conditions of one inspection as separate pins and photos', () => {
    report('missing_sign', 'One sign missing.');
    report('fallen_tree', 'Tree about 50 metres down the trail.', '53.50045');
    cy.get('[aria-label="Map of reported conditions"] button[aria-label^="Missing sign pin"]').should('be.visible');
    cy.get('[aria-label="Map of reported conditions"] button[aria-label^="Fallen tree pin"]').should('be.visible');
    cy.get('img[alt="Photo of missing sign"]').should('be.visible');
    cy.get('img[alt="Photo of fallen tree"]').should('be.visible');
    cy.request(conditionsPath).then(({ body }) => {
      expect(body).to.have.length(2);
      expect(new Set(body.map((condition: { id: number }) => condition.id)).size).to.eq(2);
      expect(body.find((condition: { category: string }) => condition.category === 'missing_sign'))
        .to.include({ inspectionOrderId, latitude: 53.5, longitude: -113.5 });
      expect(body.find((condition: { category: string }) => condition.category === 'fallen_tree'))
        .to.include({ inspectionOrderId, latitude: 53.50045, longitude: -113.5 });
    });
  });

  it('(10.0.2 AT2 failure) keeps the first report when saving the second report fails', () => {
    report('missing_sign', 'First condition stays.');
    cy.intercept({ method: 'POST', url: conditionsPath, times: 1 }, { statusCode: 500, body: { error: 'Condition save failed.' } });
    fillCondition('fallen_tree', 'Second condition is not complete.', '53.50045');
    cy.contains('button', /^Send report$/).click();
    // The alert sits at the end of the sheet form, under the sticky footer until it scrolls into view.
    cy.contains('[role="alert"]', 'Condition save failed.').scrollIntoView().should('be.visible');
    cy.get('#cond-description').should('have.value', 'Second condition is not complete.');
    cy.request(conditionsPath).its('body').should('have.length', 1);
    cy.contains('First condition stays.').should('exist');
  });

  it('(10.0.2 AT3 failure) retains the form and creates no report when the photo upload fails', () => {
    cy.intercept('PUT', '**/storage/v1/object/upload/sign/**', { statusCode: 503, body: { error: 'Upload unavailable.' } }).as('failedPhoto');
    fillCondition('missing_sign', 'Keep this description for retry.');
    cy.get('#cond-photo').selectFile('cypress/fixtures/test-image.jpg');
    cy.contains('button', /^Send report$/).click();
    cy.wait('@failedPhoto');
    cy.contains('[role="alert"]', 'The photo did not save.').should('be.visible');
    cy.get('#cond-description').should('have.value', 'Keep this description for retry.');
    cy.get('@saveCondition.all').should('have.length', 0);
    cy.request(conditionsPath).its('body').should('deep.equal', []);
    cy.contains('[role="status"]', 'Your report was saved.').should('not.exist');
    cy.location('pathname').should('eq', `/v2/sites/${encodeURIComponent(slug)}`);
  });
});
