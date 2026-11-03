/// <reference types="cypress" />

// US 2.0.8 - View a Site's Details From the Map (acceptance tests in docs/user-stories.md).
// Needs the local seed (scripts/e2e_seed.js): "Riverlot 56 (NA)" is linked to its boundary and
// has report E2E-ARCHIVE-1, so the popup has a county and a last inspection date.
// The base map style is stubbed with an empty local one, so no Protomaps key is needed.
// Since the go-live an approved user's /sites redirects to /v2/sites, so this drives the v2 map
// (/v2/sites?mode=map). Clicking a linked area there opens its popup and the site's card in the side panel.

export {};

// Relative: Cypress adds baseUrl, which CI sets to the port its server got (CYPRESS_BASE_URL).
const APP = '';
const MAP = `${APP}/v2/sites?mode=map`;
const SITE = 'Riverlot 56 (NA)';
const DETAIL_PATH = `/detail/${encodeURIComponent(SITE)}`;
// The boundary popup. The hover tooltip is a MapLibre popup too, so it is left out.
const POPUP = '.maplibregl-popup:not(.boreal-tip)';

beforeEach(() => {
  cy.viewport(1280, 1000);
  // The first-login tutorial overlay can block clicks, so every tutorial reads as seen.
  cy.on('window:before:load', (win) => {
    const getItem = win.Storage.prototype.getItem;
    win.Storage.prototype.getItem = function (key: string) {
      return key.startsWith('sapaa_tutorial_') ? 'true' : getItem.call(this, key);
    };
  });
  cy.intercept('GET', 'https://api.protomaps.com/**', {
    version: 8,
    sources: {},
    layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#ffffff' } }],
  });

  cy.clearCookies();
  cy.visit(`${APP}/`);
  cy.get('#email').type(Cypress.env('STEWARD_EMAIL'));
  cy.get('#password').type(Cypress.env('STEWARD_PASSWORD'), { log: false });
  cy.get('button.font-bold').click();
  cy.url().should('include', '/sites');
  cy.visit(MAP);
  cy.get('.maplibregl-canvas').should('be.visible');
});

// Clicks the middle of the map. A popup opens only when a boundary is under that point.
function clickMapCentre() {
  cy.get('.maplibregl-canvas').click();
}

// The search list centres the map on the chosen area, so the centre then holds that boundary.
function focusArea(name: string) {
  cy.get('input[aria-label="Search"]').clear().type(name);
  cy.get('ul[aria-label="Matching protected areas"]').contains('li', name).click();
  // Fixed wait for the fitBounds animation (about 1 s); poll the camera if this gets flaky.
  cy.wait(2000);
}

describe('Site details from the map (US 2.0.8)', () => {
  it('(2.0.8 AT1) selecting a Site opens its detail view, and a click with no Site opens nothing', () => {
    // At the start the map fits the seeded sites, which are far apart, so no boundary is under its centre.
    clickMapCentre();
    cy.get(POPUP).should('not.exist');
    cy.get('section[aria-label="Selected site"]').should('not.exist');

    focusArea(SITE);
    clickMapCentre();
    cy.get(POPUP).should('contain', SITE);
    cy.get('section[aria-label="Selected site"] h2').should('have.text', SITE);
  });

  it('(2.0.8 AT2) the popup shows the name, county and last inspection date of the Site', () => {
    focusArea(SITE);
    clickMapCentre();

    cy.get(`${POPUP} [data-site-name="true"]`).should('have.text', SITE);
    cy.get(`${POPUP} [data-site-county="true"] [data-field-value="true"]`).should('have.text', 'Strathcona');
    cy.get(`${POPUP} [data-last-inspection="true"] [data-field-value="true"]`).should('have.text', 'Jan 15, 2026');
  });

  it('(2.0.8 AT3) "View site & SIRs" opens the Site page, and no link shows for an unlinked area', () => {
    focusArea(SITE);
    clickMapCentre();

    cy.get(`${POPUP} [data-view-sirs="true"]`)
      .should('have.attr', 'href', DETAIL_PATH)
      .click();
    cy.url().should('include', DETAIL_PATH);

    // E2E Unlinked Fen has no Site, so its popup offers no link. Search centres it in turn.
    cy.visit(MAP);
    cy.get('.maplibregl-canvas').should('be.visible');
    focusArea('E2E Unlinked Fen');
    clickMapCentre();
    cy.get(POPUP).should('contain', 'No linked site');
    cy.get(`${POPUP} [data-view-sirs="true"]`).should('not.exist');
  });
});
