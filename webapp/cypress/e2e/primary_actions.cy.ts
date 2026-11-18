/// <reference types="cypress" />

export {};

describe('Green primary actions and account choices (#371)', () => {
  it('(371 AT1, AT2) uses the same green primary action on sign-up and authentication retry', () => {
    cy.visit('/signup');
    cy.contains('button', /^Create Account$/).should('have.css', 'background-color', 'rgb(53, 107, 67)')
      .and('have.css', 'color', 'rgb(255, 255, 255)').and('have.css', 'background-image', 'none');
    cy.visit('/auth/auth-code-error');
    cy.contains('a', 'Try Signing Up Again').should('have.css', 'background-color', 'rgb(53, 107, 67)')
      .and('have.css', 'color', 'rgb(255, 255, 255)').and('have.attr', 'href', '/signup');
    cy.contains('a', 'Try Signing Up Again').focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.contains('a', 'Back to Login').should('be.focused');
  });

  it('(#371 AT1, AT2; #368 AT1) keeps selected colors visible on account controls', () => {
    cy.visit('/login');
    cy.get('#email').type(Cypress.env('ADMIN_EMAIL'));
    cy.get('#password').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
    cy.contains('button', /^Sign In$/).click();
    cy.url().should('include', '/sites');
    cy.visit('/admin/account-management');
    cy.get('.cursor-pointer.group').first().click();
    cy.contains('h2', 'Edit User Account').should('be.visible');
    for (const name of [/^Steward$/, /^Admin$/, /Approved/, /Pending/]) {
      cy.contains('button', name).click().should('have.attr', 'aria-pressed', 'true')
        .and('have.css', 'background-color', 'rgb(27, 58, 42)')
        .and('have.css', 'color', 'rgb(244, 241, 232)');
    }
    // Cancel keeps these presentation checks from saving account changes.
    cy.contains('button', /^Cancel$/).click();
    cy.contains('h2', 'Edit User Account').should('not.exist');

    cy.visit('/v2/admin/accounts');
    const show = '[role="group"][aria-label="Show"]';
    cy.get('input[placeholder="Search by email"]').focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.get(show).contains('button', /People/).should('be.focused').and('match', ':focus-visible')
      .and('have.attr', 'aria-pressed', 'true');
    cy.get(show).contains('button', /People/).should(($filter) => {
      const filter = $filter[0];
      const view = filter.ownerDocument.defaultView!;
      expect(view.getComputedStyle(filter).outlineOffset).to.equal('-4px');
      expect(view.getComputedStyle(filter, '::after').backgroundColor).to.equal('rgb(27, 58, 42)');
    });
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.get(show).contains('button', /Waiting/).should('be.focused').and('have.attr', 'aria-pressed', 'false');

    cy.visit('/admin/sites');
    const viewMode = '[role="group"][aria-label="View mode"]';
    cy.get(viewMode).contains('button', 'Cards View').should('have.attr', 'aria-pressed', 'true')
      .and('have.css', 'background-color', 'rgb(27, 58, 42)');
    cy.get(viewMode).contains('button', 'Map View').click().should('have.attr', 'aria-pressed', 'true')
      .and('have.css', 'background-color', 'rgb(27, 58, 42)');
    cy.get(viewMode).contains('button', 'Cards View').should('have.attr', 'aria-pressed', 'false')
      .and('have.css', 'background-color', 'rgb(255, 255, 255)');

    cy.viewport(1280, 900);
    cy.visit('/v2/sites/Riverlot%2056%20(NA)');
    cy.contains('header a', 'Start inspection').should('be.visible')
      .and('have.css', 'background-color', 'rgb(53, 107, 67)')
      .and('have.css', 'border-top-width', '2px')
      .and('have.css', 'border-top-color', 'rgb(244, 241, 232)');
    cy.viewport(390, 844);
    cy.contains('header a', 'Start inspection').should('not.be.visible');
    cy.contains('main > div.fixed a', 'Start inspection').should('be.visible')
      .and('have.css', 'border-radius', '14px');
  });
});
