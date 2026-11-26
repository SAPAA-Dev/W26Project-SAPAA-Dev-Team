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
    cy.visit(`/v2/sites/${encodeURIComponent(name)}`);
    cy.contains('h1', name).should('be.visible');

    cy.intercept('PUT', `/api/v1/sites/${encodeURIComponent(name)}/boundary`).as('saveBoundary');
    cy.contains('h3', /^Site boundary$/).closest('section').within(() => {
      // Start at the prior control so Tab sets the browser's keyboard focus state.
      cy.get('input[type="file"]').then(($input) => {
        const input = $input[0];
        const controls = Array.from(input.ownerDocument.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]'));
        const previous = controls.filter(control => control.tabIndex >= 0 && !control.matches(':disabled')
          && Cypress.dom.isVisible(control) && (control.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING)).at(-1);
        expect(Boolean(previous), '(v2 contrast AT3) prior keyboard control').to.equal(true);
        previous!.focus();
      });
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get('input[type="file"]').should('be.focused')
        .and(($el) => expect(($el[0] as HTMLElement).matches(':focus-visible')).to.equal(true));
      cy.get('label.file-picker').should('have.css', 'outline-width', '2px')
        .and('have.css', 'outline-color', 'rgb(27, 58, 42)')
        .and('have.css', 'box-shadow').and('include', 'rgb(244, 241, 232) 0px 0px 0px 2px');
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get('label.file-picker').should('have.css', 'outline-style', 'none');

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
      cy.get('input[type="file"]').selectFile({
        contents: Cypress.Buffer.from(JSON.stringify(upload)),
        fileName: 'cancelled.geojson',
      }, { force: true });
      cy.get('[role="img"][aria-label="Preview of cancelled.geojson"]').should('be.visible');
      cy.contains('button', /^Cancel$/).click();
      cy.get('[role="img"]').should('not.exist');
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
    cy.get('input[aria-label="Search"]').type(name);
    cy.contains('ul[aria-label="Matching protected areas"] li', name).should('be.visible').click();
  });

  it('(8.0.3 AT1 failure, AT2 failure, AT3 success) keeps the preview and previous geometry after a refused save', () => {
    const name = `E2E Boundary Retry ${Date.now()}`;
    openOrganizationSites();
    selectOrganization(organization);
    addSite(name);
    cy.visit(`/v2/sites/${encodeURIComponent(name)}`);
    const boundaryPath = `/api/v1/sites/${encodeURIComponent(name)}/boundary`;
    cy.request('PUT', boundaryPath, { fileName: 'original.geojson', geometry: savedGeometry });
    cy.reload();
    cy.intercept('PUT', boundaryPath, { statusCode: 500, body: { error: 'Boundary save failed.' } }).as('refusedBoundary');
    const changed = { type: 'Polygon', coordinates: [ring.map(([longitude, latitude]) => [longitude + 0.001, latitude])] };
    cy.contains('h3', /^Site boundary$/).closest('section').within(() => {
      cy.get('input[type="file"]').selectFile({ contents: Cypress.Buffer.from(JSON.stringify(changed)), fileName: 'replacement.geojson' }, { force: true });
      cy.contains('button', /^Save boundary$/).click();
      cy.contains('[role="alert"]', 'Boundary save failed.').should('be.visible');
      cy.get('[role="img"][aria-label="Preview of replacement.geojson"]').should('be.visible');
    });
    cy.wait('@refusedBoundary');
    cy.request('/api/v1/map/boundaries').then(({ body }) => {
      const feature = body.features.find((item: { properties: { siteSlug: string } }) => item.properties.siteSlug === name);
      expect(feature.geometry).to.deep.equal(savedGeometry);
    });
  });
});
