/// <reference types="cypress" />

describe('Access request status after sign-in (US 5.0.9)', () => {
  function signIn(account: 'UNAPPROVED' | 'REJECTED') {
    cy.visit('/login');
    cy.get('#email').type(Cypress.env(`${account}_EMAIL`));
    cy.get('#password').type(Cypress.env(`${account}_PASSWORD`), { log: false });
    cy.contains('button', /^Sign In$/).click();
  }

  it('shows the awaiting approval screen and checks status (5.0.9 AT1)', () => {
    signIn('UNAPPROVED');
    cy.contains('h1', 'Awaiting Admin Approval').should('be.visible');

    cy.contains("Your account has been created successfully").should("be.visible");
    cy.contains("an administrator needs to review and approve your access").should("be.visible");

    cy.contains("You'll receive an email notification").should("be.visible");
    cy.contains("within 24 hours").should("be.visible");

    cy.contains('button', /^Check status$/).should('be.enabled').click();
    cy.contains('h1', 'Awaiting Admin Approval').should('be.visible');
    cy.contains('button', /^Sign out$/).should('be.visible').and('be.enabled');
  });

  it('shows rejection on the same screen after a status check (5.0.9 AT2)', function () {
    // A deployed test site needs its own rejected test account. The local seed supplies one.
    if (!Cypress.env('REJECTED_EMAIL') || !Cypress.env('REJECTED_PASSWORD')) this.skip();
    signIn('REJECTED');
    cy.contains('h1', 'Your request was rejected').should('be.visible');
    cy.contains('button', /^Check status$/).should('be.enabled').click();
    cy.contains('h1', 'Your request was rejected').should('be.visible');
    cy.contains('h1', 'Awaiting Admin Approval').should('not.exist');
    cy.contains('button', /^Sign out$/).should('be.visible').and('be.enabled');
  });
});
