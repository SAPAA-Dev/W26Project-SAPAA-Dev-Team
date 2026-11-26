/// <reference types="cypress" />

// US 2.0.2 - Add a site through the app's own screens only, so it can run against any deployment.
// For now it runs only on the local stack (E2E_LOCAL_SPECS): a production run would write to the
// production database with an Admin login on the shared runner. Gate it behind a GitHub Environment
// with a required reviewer before adding it to the deployed list.
// add_site.cy.ts needs the local seed and local database tasks, so it cannot run on production.
// This spec uses only the app's own screens: it saves a site named "E2E Prod Check <time>",
// checks that the same name is refused, then archives it and permanently deletes it.
// A run that fails part-way leaves its site behind; the next run deletes every leftover first.
// The AT2 case reuses the site the AT5 case saves, so an AT5 failure also fails AT2.
// Logs in with CYPRESS_ADMIN_EMAIL / CYPRESS_ADMIN_PASSWORD.
// Regression check for #553 (Add Site says the name already exists for a new name).

export {};

const PREFIX = 'E2E Prod Check';

beforeEach(() => {
  cy.viewport(1280, 1000);
  // The first-login tutorial overlay can block clicks, so every tutorial reads as seen.
  cy.on('window:before:load', (win) => {
    const getItem = win.Storage.prototype.getItem;
    win.Storage.prototype.getItem = function (key: string) {
      return key.startsWith('sapaa_tutorial_') ? 'true' : getItem.call(this, key);
    };
  });
});

function loginAsAdmin() {
  cy.clearCookies();
  cy.visit('/');
  cy.get('#email').type(Cypress.env('ADMIN_EMAIL'));
  cy.get('#password').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
  cy.get('button.font-bold').click();
  cy.url().should('include', '/sites');
}

// Card titles of this spec's sites on the page that is open.
function leftoverNames(): Cypress.Chainable<string[]> {
  return cy.get('body').then(($body) =>
    $body.find('h3').toArray().map((h) => h.innerText.trim()).filter((t) => t.startsWith(PREFIX))
  );
}

function archive(name: string) {
  cy.contains('h3', name).closest('.group').find('[data-testid^="archive-site-button-"]').click();
  cy.get('[data-testid="confirm-archive-site"]').should('be.enabled').click();
  cy.contains('h3', name).should('not.exist');
}

function deletePermanently(name: string) {
  cy.contains('h3', name).closest('.group').find('[data-testid^="permanent-delete-site-button-"]').click();
  cy.get('[data-testid="confirm-permanent-delete-site"]').should('be.enabled').click();
  cy.contains('h3', name).should('not.exist');
}

// Archives, then permanently deletes, every "E2E Prod Check" site. Touches no other site.
function removeTestSites() {
  cy.visit('/admin/sites');
  cy.get('[data-testid="add-site-button"]').should('be.visible');
  leftoverNames().each((name: string) => archive(name));
  cy.visit('/admin/sites/archived');
  cy.contains(/\d+ sites? archived|No archived sites/).should('be.visible');
  leftoverNames().each((name: string) => deletePermanently(name));
}

function openAddSite() {
  cy.visit('/admin/sites');
  cy.get('[data-testid="add-site-button"]').click();
  cy.get('[data-testid="add-site-modal"]').should('be.visible');
}

describe('Add a site on the deployed site (US 2.0.2, #553)', () => {
  const name = `${PREFIX} ${Date.now()}`;

  before(() => {
    loginAsAdmin();
    removeTestSites();
  });

  after(() => {
    loginAsAdmin();
    removeTestSites();
  });

  beforeEach(loginAsAdmin);

  it('(2.0.2 AT5) an admin saves a site with a new name and it is listed', () => {
    // #553: a new name must save. Any alert here is the bug, and its text is the failure message.
    cy.on('window:alert', (message) => {
      throw new Error(`Add Site refused a new name: ${message}`);
    });
    openAddSite();
    cy.get('[data-testid="add-site-name-input"]').type(name);
    cy.get('[data-testid="add-site-duplicate-warning"]').should('not.exist');
    cy.get('[data-testid="add-site-save-button"]').click();
    cy.get('[data-testid="add-site-modal"]').should('not.exist');

    cy.get('input[aria-label="Search"]').type(name);
    cy.contains('h3', name).should('be.visible');
  });

  it('(2.0.2 AT3) an empty name blocks saving and highlights the field', () => {
    openAddSite();
    cy.get('[data-testid="add-site-save-button"]').click();
    cy.get('[data-testid="add-site-name-input"]').should('have.attr', 'aria-invalid', 'true');
    cy.get('[data-testid="add-site-modal"]').should('be.visible');
  });

  it('(2.0.2 AT2) the same name shows the duplicate warning and is refused on save', () => {
    const alerts = cy.stub().as('alert');
    cy.on('window:alert', alerts);
    openAddSite();
    cy.get('[data-testid="add-site-name-input"]').type(name).blur();
    cy.get('[data-testid="add-site-duplicate-warning"]').should('contain', name);

    cy.get('[data-testid="add-site-save-button"]').click();
    cy.get('@alert').should('have.been.calledWith', 'A site with this name already exists.');
    cy.get('[data-testid="add-site-modal"]').should('be.visible');
  });
});
