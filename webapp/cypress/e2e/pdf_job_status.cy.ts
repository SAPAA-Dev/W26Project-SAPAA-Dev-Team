/// <reference types="cypress" />
export {};

describe('Recent PDF export status (#358)', () => {
  let jobStatus: string;
  const timeoutMessage = 'The export did not finish within 5 minutes. Start a new export.';

  beforeEach(() => {
    jobStatus = 'processing';
    cy.intercept('GET', '**/api/pdf', (request) => request.reply({ jobs: [{
      id: 'local-pdf-job', mode: 'multi-site', status: jobStatus, created_at: '2026-01-01T12:00:00Z',
      request_payload: { siteNames: ['Local site'] }, error: jobStatus === 'failed' ? timeoutMessage : null,
    }] })).as('exports');
    cy.visit('/login');
    cy.get('#email').type(Cypress.env('ADMIN_EMAIL'), { log: false });
    cy.get('#password').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
    cy.contains('button', 'Sign In').click();
    cy.location('pathname').should('include', '/v2');
    cy.visit('/v2/sites');
    cy.get('button[aria-label="More admin tools"]').click();
    cy.contains('button', 'Recent exports').click();
  });

  it('(7.0.6 AT1, AT4) shows a failed job and its recovery message instead of Making', () => {
    cy.contains('Making').should('be.visible');
    cy.then(() => { jobStatus = 'failed'; });
    cy.contains(timeoutMessage, { timeout: 10000 }).should('be.visible');
    cy.contains('Making').should('not.exist');
    cy.contains('a', 'Open PDF').should('not.exist');
  });

  it('(F004 #473 AT1, AT2, AT3) offers a keyboard-operated new-tab link', () => {
    cy.then(() => { jobStatus = 'complete'; });
    cy.contains('a', 'Open PDF (opens in a new tab)', { timeout: 10000 })
      .should('have.attr', 'href', '/api/pdf/status/local-pdf-job?open=1')
      .and('have.attr', 'target', '_blank')
      .and('have.attr', 'rel', 'noopener noreferrer');
    cy.contains('a', 'Open PDF (opens in a new tab)').then(($link) => {
      // Cypress controls one tab. Observe activation without opening the fixture URL.
      const activate = cy.stub().callsFake((event: Event) => event.preventDefault()).as('activatePdf');
      $link[0].addEventListener('click', activate);
    }).focus();
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.get('@activatePdf').should('have.been.calledOnce');
    cy.location('pathname').should('eq', '/v2/sites');
    cy.contains('Recent exports').should('be.visible');
  });
});
