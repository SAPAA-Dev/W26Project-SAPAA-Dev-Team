/// <reference types="cypress" />

import { addSite, openOrganizationSites, organization, requireLocalSeed, selectOrganization } from '../support/organizationSites';

// This polygon is small enough to disappear if the map rounds the uploaded coordinates.
const ring = [[-113.5, 53.5], [-113.499996, 53.5], [-113.499996, 53.500004], [-113.5, 53.5]];
const upload = { type: 'Polygon', coordinates: [ring] };
const savedGeometry = { type: 'MultiPolygon', coordinates: [[ring]] };

describe('Organization boundary upload (US 8.0.3)', () => {
  before(requireLocalSeed);

  it('(8.0.3 AT1, AT2, AT3) saves a previewed boundary, keeps it after a bad upload, and finds it on the map', () => {
    const name = `E2E Boundary Site ${Date.now()}`;
    cy.viewport(1280, 1000);
    openOrganizationSites();
    selectOrganization(organization);
    addSite(name);
    cy.contains('a', name).click();
    cy.contains('h1', name).should('be.visible');

    cy.intercept('PUT', `/api/v1/sites/${encodeURIComponent(name)}/boundary`).as('saveBoundary');
    cy.contains('h3', /^Site boundary$/).closest('section').within(() => {
      cy.get('input[type="file"]').selectFile({
        contents: Cypress.Buffer.from(JSON.stringify(upload)),
        fileName: 'boundary.geojson',
      }, { force: true });
      cy.get('[role="img"][aria-label="Preview of boundary.geojson"]').should('be.visible');
      cy.contains('button', /^Save boundary$/).click();
      cy.contains('[role="status"]', 'The boundary was saved.').should('be.visible');
    });
    cy.wait('@saveBoundary').its('response.statusCode').should('eq', 200);

    cy.contains('h3', /^Site boundary$/).closest('section').within(() => {
      cy.contains('A boundary is saved.').should('be.visible');
      cy.get('input[type="file"]').selectFile({
        contents: Cypress.Buffer.from('{"type":"FeatureCollection","features":[]}'),
        fileName: 'invalid.geojson',
      }, { force: true });
      cy.get('[role="alert"]').should('contain.text', 'The file has no polygon.')
        .and('contain.text', 'The saved boundary was not changed.');
      cy.get('input[type="file"]').should('have.attr', 'aria-invalid', 'true');
      cy.contains('button', /^Save boundary$/).should('not.exist');
    });
    cy.get('@saveBoundary.all').should('have.length', 1);

    cy.intercept('GET', 'https://api.protomaps.com/**', {
      version: 8,
      sources: {},
      layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#ffffff' } }],
    });
    cy.intercept('GET', '/api/v1/map/boundaries').as('mapBoundaries');
    cy.visit('/v2/sites?mode=map');
    cy.wait('@mapBoundaries').then(({ response }) => {
      expect(response?.statusCode).to.equal(200);
      const boundary = response?.body.features.find(
        (feature: { properties: { siteSlug: string } }) => feature.properties.siteSlug === name,
      );
      expect(boundary, 'saved boundary in the map response').to.have.property('geometry').that.deep.equals(savedGeometry);
    });
    cy.get('.maplibregl-canvas').should('be.visible');
    cy.get('input[placeholder="Search protected areas"]').type(name);
    cy.contains('ul[aria-label="Matching protected areas"] li', name).should('be.visible').click();
  });
});
