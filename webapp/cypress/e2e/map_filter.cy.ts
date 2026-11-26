/// <reference types="cypress" />

// US 2.0.6 - Search and Filter Sites by County on the Map (acceptance tests in docs/user-stories.md).
// Needs the local seed (scripts/e2e_seed.js): three small boundaries, "Riverlot 56 (NA)"
// (Strathcona), "E2E Lamont Meadow" (Lamont) and "E2E Unlinked Fen" (no site, no county).
// The base map style is stubbed with an empty local one, so no Protomaps key or network is needed.
// Since the go-live an approved user's /sites redirects to /v2/sites, so this drives the v2 map
// (/v2/sites?mode=map). Its side panel lists the sites whose areas pass the search and filter, so
// the counts below are sites ("N sites, A to Z"), not areas: the unlinked area has no site to list.

export {};

// Relative: Cypress adds baseUrl, which CI sets to the port its server got (CYPRESS_BASE_URL).
const APP = '';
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
  cy.task('setSiteActive', { namesite: 'Riverlot 56 (NA)', is_active: true });

  cy.clearCookies();
  cy.visit('/');
  cy.get('#email').type(Cypress.env('STEWARD_EMAIL'));
  cy.get('#password').type(Cypress.env('STEWARD_PASSWORD'), { log: false });
  cy.get('button.font-bold').click();
  cy.url().should('include', '/sites');
  cy.visit(`${APP}/v2/sites?mode=map`);
  cy.get('.maplibregl-canvas').should('be.visible');
  sitesPanel().should('contain', 'Riverlot 56 (NA)').and('contain', 'E2E Lamont Meadow');
});

// The map's side panel: the sites left by the search and filter.
function sitesPanel() {
  return cy.get('section[aria-label="Sites"]');
}

function siteCount(n: number) {
  cy.contains('section[aria-label="Sites"] p[aria-live="polite"]', new RegExp(`^${n} sites?,`)).should('be.visible');
}

function countySection() {
  return cy.get('dialog[aria-label="Filter protected areas"] section[aria-label="County"]');
}

function openFilter() {
  cy.get('[aria-label="Protected area search and filters"]').contains('button', 'Filter').click();
  countySection().should('be.visible');
}

// Clicks the middle of the map. A popup opens only when a boundary is under that point.
function clickMapCentre() {
  cy.get('.maplibregl-canvas').click();
}

describe('Map search and county filter (US 2.0.6)', () => {
  it('(v2 contrast AT1) gives site search and sort one rounded forest/birch ring', () => {
    cy.visit('/v2/sites');
    const assertFieldRing = (selector: string) => {
      // `match: :focus-visible` throws in Cypress: jQuery 3 has no `:focus-visible` selector.
      // `be.focused` plus the ring assertions below prove the visible focus state.
      cy.get(selector).should('be.focused')
        .and(($el) => expect(($el[0] as HTMLElement).matches(':focus-visible')).to.equal(true))
        .and('have.css', 'outline-style', 'none').and('have.css', 'box-shadow', 'none');
      cy.get(selector).closest('label').should('have.css', 'outline-color', 'rgb(27, 58, 42)')
        .and('have.css', 'outline-width', '2px')
        .should(($label) => {
          const label = $label[0];
          const style = label.ownerDocument.defaultView!.getComputedStyle(label);
          expect(style.boxShadow).to.contain('rgb(244, 241, 232) 0px 0px 0px 2px');
          const radius = parseFloat(style.borderTopLeftRadius);
          expect(radius).to.be.at.least(label.getBoundingClientRect().height / 2);
        });
    };
    cy.get('#site-search').focus();
    assertFieldRing('#site-search');
    cy.contains('button', /^Filter/).focus();
    cy.get('#site-search').closest('label').should('have.css', 'outline-style', 'none');
    cy.press(Cypress.Keyboard.Keys.TAB);
    assertFieldRing('select[aria-label="Sort sites"]');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.get('select[aria-label="Sort sites"]').closest('label').should('have.css', 'outline-style', 'none');
  });

  it('(2.0.6 AT1) only areas in the chosen counties stay on the map', () => {
    openFilter();
    countySection().contains('button', 'Select all').click(); // clears every county
    siteCount(0);

    countySection().contains('label', 'Lamont').find('input').check();
    siteCount(1);
    sitesPanel().should('contain', 'E2E Lamont Meadow').and('not.contain', 'Riverlot 56 (NA)');
    countySection().contains('1 selected').should('be.visible');

    countySection().contains('label', 'Strathcona').find('input').check();
    siteCount(2);
    sitesPanel().should('contain', 'E2E Lamont Meadow').and('contain', 'Riverlot 56 (NA)');
  });

  it('(2.0.6 AT2) clearing the filter brings every active area back', () => {
    openFilter();
    countySection().contains('label', 'Strathcona').find('input').uncheck();
    siteCount(1);
    sitesPanel().should('not.contain', 'Riverlot 56 (NA)');

    countySection().contains('button', 'Select all').click();
    sitesPanel().should('contain', 'Riverlot 56 (NA)').and('contain', 'E2E Lamont Meadow');
    countySection().contains('All').should('be.visible');
  });

  it('(2.0.6 AT3) picking a search match centres the map on that area', () => {
    // At the start the map fits the seeded sites, which are far apart, so no boundary is under its centre.
    clickMapCentre();
    cy.get(POPUP).should('not.exist');

    cy.get('input[aria-label="Search"]').type('Lamont');
    siteCount(1);
    cy.get('ul[aria-label="Matching protected areas"]').contains('li', 'E2E Lamont Meadow').click();

    // ponytail: fixed wait for the fitBounds animation (about 1 s); poll the map camera if it gets flaky.
    cy.wait(2000);
    clickMapCentre();
    cy.get(POPUP).should('contain', 'E2E Lamont Meadow');
  });

  it('(2.0.6 AT3) failure case: a name with no match lists nothing and leaves the map in place', () => {
    cy.get('input[aria-label="Search"]').type('No such protected area');
    siteCount(0);
    cy.get('ul[aria-label="Matching protected areas"]').should('not.exist');
    clickMapCentre();
    cy.get(POPUP).should('not.exist');
  });
});
