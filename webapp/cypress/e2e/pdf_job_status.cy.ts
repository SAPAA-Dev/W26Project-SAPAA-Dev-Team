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
    cy.intercept('GET', '**/api/pdf/status/local-pdf-job', {
      status: 'complete', downloadUrl: 'https://example.test/local.pdf',
    }).as('download');
    cy.visit('/login');
    cy.get('#email').type(Cypress.env('ADMIN_EMAIL'), { log: false });
    cy.get('#password').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
    cy.contains('button', 'Sign In').click();
    cy.location('pathname').should('include', '/v2');
    cy.visit('/v2/sites', {
      onBeforeLoad(window) {
        // The root watcher can download before the sheet. Keep its anchor click
        // from leaving the test page for the cross-origin fixture URL.
        cy.stub(window.HTMLAnchorElement.prototype, 'click').as('automaticDownload');
      },
    });
    cy.get('button[aria-label="More admin tools"]').click();
    cy.contains('button', 'Recent exports').click();
  });

  it('(7.0.6 AT1, AT4) shows a failed job and its recovery message instead of Making', () => {
    cy.contains('Making').should('be.visible');
    cy.then(() => { jobStatus = 'failed'; });
    cy.contains(timeoutMessage, { timeout: 10000 }).should('be.visible');
    cy.contains('Making').should('not.exist');
    cy.contains('button', 'Download').should('not.exist');
  });

  it('(7.0.6 AT1) preserves a completed download', () => {
    cy.window().then((window) => cy.stub(window, 'open').as('openDownload'));
    cy.then(() => { jobStatus = 'complete'; });
    cy.contains('button', 'Download', { timeout: 10000 }).click();
    cy.wait('@download');
    cy.get('@openDownload').should('have.been.calledWith', 'https://example.test/local.pdf', '_blank', 'noopener');
  });
});
