import { requireLocalSeed, signInWithLocalSeed } from '../support/organizationSites';

describe('Admin Accounts member number (F010h)', () => {
  before(requireLocalSeed);
  beforeEach(() => {
    cy.viewport(320, 720);
    signInWithLocalSeed();
    cy.visit('/v2/admin/accounts');
  });

  it('(F010h AT1) shows the saved member number in the email search result', () => {
    const email = Cypress.env('STEWARD_EMAIL');
    const memberNo = Cypress.env('STEWARD_MEMBER_NO');
    expect(memberNo, 'saved member number from the local seed').to.match(/^SAPAA-\d+$/);

    cy.contains('button', email).should('exist');
    cy.get('input[placeholder="Search by email"]').type(email);
    cy.contains('button', Cypress.env('UNLINKED_ACCOUNT_EMAIL')).should('not.exist');
    cy.contains('button', email).within(() => {
      cy.contains(`Member number: ${memberNo}`).should('be.visible');
    });
    cy.get('dialog[open]').should('not.exist');
  });

  it('(F010h AT2) shows the empty state for an account with no person link', () => {
    const email = Cypress.env('UNLINKED_ACCOUNT_EMAIL');

    cy.contains('button', email).should('exist');
    cy.get('input[placeholder="Search by email"]').type(email);
    cy.contains('button', Cypress.env('STEWARD_EMAIL')).should('not.exist');
    cy.contains('button', email).within(() => {
      cy.contains(/^No member number$/).should('be.visible');
      cy.contains(/SAPAA-|Member number unavailable/).should('not.exist');
    });
    cy.get('dialog[open]').should('not.exist');
  });
});
