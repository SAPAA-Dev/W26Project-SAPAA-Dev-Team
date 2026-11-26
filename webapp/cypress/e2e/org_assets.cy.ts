/// <reference types="cypress" />

import { createOrganizationSite, requireLocalSeed } from '../support/organizationSites';

describe('Fixed site assets (US 8.0.6)', () => {
  before(requireLocalSeed);
  let name: string;
  let assetsPath: string;

  beforeEach(() => {
    createOrganizationSite('Asset Site').then((site) => {
      name = site;
      assetsPath = `/api/v1/sites/${encodeURIComponent(site)}/assets`;
      cy.intercept('POST', assetsPath).as('saveAsset');
    });
  });

  function openForm() {
    // The button holds a plus icon before the label, so the text is not anchored.
    cy.get('section[aria-labelledby="site-assets-title"]').contains('button', 'Add asset').click();
  }

  function save() {
    cy.contains('button', /^Save asset$/).click();
    return cy.wait('@saveAsset').its('response.statusCode').should('eq', 200);
  }

  function createGateWithSigns() {
    openForm();
    cy.get('#asset-kind').select('gate');
    cy.get('#asset-name').type('Riverlot gate');
    cy.get('#asset-lock').select('locked');
    save();
    for (const sign of ['Welcome', 'Rules', 'Trail map']) {
      openForm();
      cy.get('#asset-kind').select('sign');
      cy.get('#asset-name').type(sign);
      cy.get('#asset-parent').should('contain.text', 'Riverlot gate (gate)').select('Riverlot gate (gate)');
      save();
    }
    return cy.contains('p.font-semibold', /^Riverlot gate$/).closest('li').should('contain.text', '3 signs')
      .and('contain.text', 'locked').and('contain.text', 'Welcome').and('contain.text', 'Rules').and('contain.text', 'Trail map');
  }

  it('(8.0.6 AT1 success) saves an asset with its type and location and reopens it', () => {
    openForm();
    cy.get('#asset-kind').select('gate');
    cy.get('#asset-name').type('North gate');
    cy.get('#asset-lat').type('53.5');
    cy.get('#asset-lng').type('-113.5');
    save();
    cy.reload();
    cy.contains('section', 'Assets').should('contain.text', 'North gate').and('contain.text', '53.50000, -113.50000');
    cy.request(assetsPath).its('body.0').should('include', { kind: 'gate', name: 'North gate', latitude: 53.5, longitude: -113.5 });
  });

  it('(8.0.6 AT1 failure) rejects an incomplete location without creating an asset', () => {
    openForm();
    cy.get('#asset-kind').select('gate');
    cy.get('#asset-name').type('Unlocated gate');
    cy.get('#asset-lat').type('53.5');
    cy.contains('button', /^Save asset$/).click();
    cy.contains('Give both latitude and longitude, or neither.').should('be.visible');
    cy.get('#asset-lat').should('have.attr', 'aria-invalid', 'true');
    cy.get('@saveAsset.all').should('have.length', 0);
    cy.request(assetsPath).its('body').should('deep.equal', []);
  });

  it('(8.0.6 AT2 success) records three signs under a locked gate and preserves the summary on reload', () => {
    createGateWithSigns();
    cy.reload();
    cy.contains('p.font-semibold', /^Riverlot gate$/).closest('li').should('contain.text', '3 signs')
      .and('contain.text', 'locked').and('contain.text', 'Welcome').and('contain.text', 'Rules').and('contain.text', 'Trail map');
  });

  it('(8.0.6 AT2 failure) hides the saved gate summary when its reload fails', () => {
    createGateWithSigns();
    cy.intercept('GET', assetsPath, { statusCode: 500, body: { error: 'Asset store unavailable.' } }).as('assetRead');
    cy.reload();
    cy.wait('@assetRead').its('response.statusCode').should('eq', 500);
    cy.get('section[aria-labelledby="site-assets-title"]').should('contain.text', 'Asset store unavailable.')
      .and('not.contain.text', 'Riverlot gate').and('not.contain.text', '3 signs');
  });

  it('(8.0.6 AT3 failure and success) marks a missing type, saves nothing, then accepts the corrected form', () => {
    openForm();
    cy.get('#asset-name').type('South shelter');
    cy.contains('button', /^Save asset$/).click();
    cy.contains('Choose an asset type.').should('be.visible');
    cy.get('#asset-kind').should('have.attr', 'aria-invalid', 'true');
    cy.get('@saveAsset.all').should('have.length', 0);
    cy.request(assetsPath).its('body').should('deep.equal', []);
    cy.get('#asset-kind').select('shelter');
    save();
    cy.request(assetsPath).its('body.0').should('include', { kind: 'shelter', name: 'South shelter' });
    cy.contains('h1', name).should('be.visible');
  });


  it('(#365 AT1 success) edits a nested asset and keeps the change after reload', () => {
    createGateWithSigns();
    cy.intercept('PATCH', `${assetsPath}/*`).as('editAsset');
    cy.contains('button', /^Edit$/).should('be.visible');
    cy.get('button[aria-label="Edit Welcome"]').click();
    cy.contains('button', /^Save asset$/).click();
    cy.contains('[role="status"]', 'No changes to save.').should('be.visible');
    cy.get('@editAsset.all').should('have.length', 0);
    cy.get('#asset-name').should('have.value', 'Welcome').clear().type('Welcome to Riverlot');
    cy.get('#asset-parent').should('not.contain.text', 'Welcome (sign)');
    cy.contains('button', /^Save asset$/).click();
    cy.wait('@editAsset').its('response.statusCode').should('eq', 200);
    cy.contains('[role="status"]', 'Asset saved.').should('be.visible');
    cy.reload();
    cy.contains('p.font-semibold', /^Riverlot gate$/).closest('li').should('contain.text', 'Welcome to Riverlot');
    cy.request(assetsPath).its('body').then((assets: { name: string; parentId: number | null }[]) => {
      expect(assets.find((asset) => asset.name === 'Welcome to Riverlot')?.parentId).to.be.a('number');
    });
  });

  it('(#365 AT1 failure) keeps the saved asset and the edited form when the update fails', () => {
    createGateWithSigns();
    cy.intercept('PATCH', `${assetsPath}/*`, { statusCode: 500, body: { error: 'Asset store unavailable.' } }).as('editAsset');
    cy.get('button[aria-label="Edit Welcome"]').click();
    cy.get('#asset-name').clear().type('Unsaved sign');
    cy.contains('button', /^Save asset$/).click();
    cy.wait('@editAsset');
    cy.contains('[role="alert"]', 'Asset store unavailable.').should('be.visible');
    cy.get('#asset-name').should('have.value', 'Unsaved sign');
    cy.contains('button', /^Cancel$/).click();
    cy.reload();
    cy.contains('p.font-semibold', /^Welcome$/).should('be.visible');
    cy.contains('p.font-semibold', /^Unsaved sign$/).should('not.exist');
  });
});
