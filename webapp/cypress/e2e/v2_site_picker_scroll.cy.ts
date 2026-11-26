/// <reference types="cypress" />

export {};

const sites = Array.from({ length: 60 }, (_, index) => ({
  id: index + 1,
  slug: `scroll-test-site-${index + 1}`,
  name: `Scroll Test Site ${String(index + 1).padStart(2, "0")}`,
  county: "Test County",
  isActive: true,
  lastInspection: null,
  daysSince: null,
  status: "never",
  reportCount: 0,
  avgNaturalness: null,
  steward: null,
  areaType: "Natural Area",
  hectares: null,
  center: null,
}));

beforeEach(() => {
  cy.clearCookies();
  cy.visit("/");
  cy.get("#email").type(Cypress.env("ADMIN_EMAIL"));
  cy.get("#password").type(Cypress.env("ADMIN_PASSWORD"), { log: false });
  cy.get("button.font-bold").click();
  cy.url().should("include", "/sites");
});

function openLongSitePicker(width: number, height: number) {
  cy.viewport(width, height);
  cy.intercept("GET", "**/api/v1/sites", {
    statusCode: 200,
    headers: { "content-type": "application/json" },
    body: sites,
  }).as("sites");
  cy.intercept("GET", "**/api/v1/me", {
    statusCode: 200,
    headers: { "content-type": "application/json" },
    body: {
      userId: "e2e-admin",
      email: "admin@example.com",
      role: "admin",
      approved: true,
      person: { id: 1, name: "E2E Admin" },
      stats: { reports: 0, sites: 0 },
      assignedSiteIds: [],
    },
  }).as("me");

  cy.visit("/v2");
  cy.wait(["@sites", "@me"]);
  cy.contains("button", "Inspect").click();
  cy.get('dialog[open][aria-labelledby]').should("be.visible");
}

function assertInternalScrolling() {
  cy.get('[data-testid="sheet-scroll-region"]')
    .should(($region) => {
      expect($region[0].scrollHeight).to.be.greaterThan($region[0].clientHeight);
    })
    .scrollTo("bottom");

  cy.contains("button", "Scroll Test Site 60").should("be.visible");
  cy.window().then((appWindow) => {
    // Retry until the sheet's slide-in transition finishes; a single read can catch it mid-move.
    cy.get('dialog[open]').should(($dialog) => {
      const bounds = $dialog[0].getBoundingClientRect();
      expect(bounds.top).to.be.at.least(0);
      expect(bounds.bottom).to.be.at.most(appWindow.innerHeight);
    });
  });
  cy.get('dialog[open] button[aria-label="Close"]').should("be.visible");
}

describe("v2 Site picker scrolling", () => {
  for (const width of [390, 1280]) {
    it(`(v2 contrast AT1) keeps admin and KML button rings inside scroll edges at ${width}px`, () => {
      cy.viewport(width, 900);
      cy.visit('/v2/sites');
      // Wait for the list to render before the admin bar is checked.
      cy.get('#site-search').should('exist');
      cy.get('[role="toolbar"][aria-label="Admin"]').as('toolbar');
      // The headless AUT window never takes OS focus, so document.activeElement stays on <body>.
      // Focus each button and check the ring it gets, inside one retrying assertion that re-queries
      // the bar, which the arriving counts re-render.
      cy.get('@toolbar').find('button:not(:disabled)').should(($buttons) => {
        $buttons.each((index, element) => {
          const button = element as HTMLElement;
          button.focus();
          const style = getComputedStyle(button);
          const label = (button.textContent ?? button.getAttribute('aria-label') ?? '').trim().replace(/\s+/g, ' ') || `button ${index}`;
          expect(button.matches(':focus-visible'), `${label} is focus-visible`).to.equal(true);
          expect(style.outlineOffset, `${label} outline-offset`).to.equal('-4px');
          expect(style.outlineWidth, `${label} outline-width`).to.equal('2px');
          expect(style.boxShadow, `${label} box-shadow`).to.include('rgb(244, 241, 232) 0px 0px 0px 2px inset');
        });
      });
      cy.get('@toolbar').then(($toolbar) => {
        if ($toolbar[0].scrollWidth > $toolbar[0].clientWidth) cy.wrap($toolbar).scrollTo('right');
      });
      cy.get('@toolbar').contains('button', 'Upload KML/KMZ').focus()
        .should('have.css', 'outline-offset', '-4px')
        .and('have.css', 'box-shadow').and('include', 'rgb(244, 241, 232) 0px 0px 0px 2px inset');
    });
  }

  it("keeps the Site list inside a scrollable mobile dialog", () => {
    openLongSitePicker(390, 700);
    assertInternalScrolling();
  });

  it("keeps the Site list inside a scrollable desktop dialog", () => {
    openLongSitePicker(1280, 900);
    assertInternalScrolling();
  });
});
