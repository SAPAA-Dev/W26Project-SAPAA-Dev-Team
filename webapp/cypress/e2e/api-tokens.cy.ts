/// <reference types="cypress" />

// US 6.0.2 (AT1, AT6). The test revokes the token it creates, so it leaves no active token behind.
const TOKEN_NAME = `Cypress token ${Date.now()}`;

function loginAsAdmin() {
  cy.visit('http://localhost:3000/');
  cy.get('#email').type(Cypress.env('ADMIN_EMAIL'));
  cy.get('#password').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
  cy.get('button.font-bold').click();
  cy.url().should('include', '/sites', { timeout: 15000 });
}

describe('Admin API tokens (US 6.0.2)', () => {
  it('creates a token, shows it once, lists it and revokes it (6.0.2 AT1, AT6)', () => {
    loginAsAdmin();
    cy.visit('http://localhost:3000/v2/admin/api-tokens');
    cy.contains('h1', 'API tokens').should('be.visible');

    cy.get('#api-token-name').type(TOKEN_NAME);
    cy.contains('button', 'Create token').click();

    cy.get('[data-testid="api-token-value"]', { timeout: 10000 })
      .should('be.visible')
      .invoke('text')
      .should('match', /^sapaa_pat_/);
    cy.contains('This is the only time the token is shown').should('be.visible');
    cy.contains('button', 'Copy').should('be.visible');

    cy.contains('li', TOKEN_NAME).within(() => {
      cy.contains('Never used').should('be.visible');
      cy.contains('Active').should('be.visible');
    });

    cy.visit('http://localhost:3000/v2/admin/api-tokens');
    cy.get('[data-testid="api-token-value"]').should('not.exist');

    cy.contains('li', TOKEN_NAME).within(() => {
      cy.contains('button', 'Revoke').click();
    });
    cy.contains('dialog button', 'Revoke token').click();
    cy.contains('li', TOKEN_NAME, { timeout: 10000 }).within(() => {
      cy.contains('Revoked').should('be.visible');
      cy.contains('button', 'Revoke').should('not.exist');
    });
  });
});
