/// <reference types="cypress" />

// US 5.0.6 - Complete an Access Request With Google or Microsoft.
// A real Google or Microsoft sign-in needs a provider account and a manual check. This spec
// covers the part that does not need a provider. The access_terms migration must be applied
// to the test database first, or the form shows "Access requests are not available yet".

describe('Access request (US 5.0.6)', () => {
  beforeEach(() => {
    cy.viewport(1280, 1000);
  });

  function loginUnapproved() {
    cy.visit('/login');
    // Wait for the token exchange: visiting /access-request before the cookie is set lands on /login.
    cy.intercept('POST', '**/auth/v1/token*').as('signIn');
    cy.get('#email').type(Cypress.env('UNAPPROVED_EMAIL'));
    cy.get('#password').type(Cypress.env('UNAPPROVED_PASSWORD'), { log: false });
    cy.contains('button', /^Sign In$/).click();
    cy.wait('@signIn', { log: false }).its('response.statusCode').should('equal', 200);
    // The cookie is written after the token exchange; wait for the app to move on before visiting.
    cy.url().should('include', '/sites');
  }

  it('(5.0.6 AT1) keeps the Google and Microsoft buttons on the sign-in page', () => {
    cy.visit('/login');
    cy.contains('button', 'Continue with Google').should('be.visible').and('be.enabled');
    cy.contains('button', 'Continue with Microsoft').should('be.visible').and('be.enabled');
  });

  it('(5.0.6 AT1) keeps the Google and Microsoft buttons on the sign-up page', () => {
    cy.visit('/signup');
    cy.contains('button', 'Continue with Google').should('be.visible').and('be.enabled');
    cy.contains('button', 'Continue with Microsoft').should('be.visible').and('be.enabled');
  });

  it('(5.0.6 AT6) lets an unapproved user open the form but not a protected page', () => {
    loginUnapproved();

    cy.visit('/access-request');
    cy.contains('h1', 'Request access').should('be.visible');

    cy.visit('/profile');
    cy.url().should('include', '/sites');
    cy.contains('Awaiting Admin Approval').should('be.visible');
  });

  it('(5.0.6 AT7) restores a draft when the applicant returns', () => {
    loginUnapproved();
    cy.visit('/access-request');

    // The form asks for a reason from a list and free-text details; it has no phone field.
    cy.get('#reason').select('Ministry Official');
    cy.get('#otherDetails').type('I monitor a site in my county.');
    cy.reload();

    cy.get('#reason').should('have.value', 'Ministry Official');
    cy.get('#otherDetails').should('have.value', 'I monitor a site in my county.');
  });

  it('(5.0.6 AT4) refuses to send a request with no reason and no terms', () => {
    loginUnapproved();
    cy.visit('/access-request');

    cy.contains('button', 'Send access request').click();
    cy.contains('Choose a reason for access.').should('be.visible');
    cy.contains('Accept both terms to continue.').should('be.visible');
  });
});
