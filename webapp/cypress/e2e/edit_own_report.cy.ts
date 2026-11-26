/// <reference types="cypress" />

// US 4.0.4 - Edit My Previous Inspections (acceptance tests in docs/user-stories.md).
// Needs the local seed (scripts/e2e_seed.js): report E2E-ARCHIVE-1 on "Riverlot 56 (NA)" is
// owned by the seeded STEWARD. The profile user A is another approved steward and must be
// refused. Row level security and the server ownership check run for real, with no mocks.

export {};

const SITE = 'Riverlot 56 (NA)';
const REPORT = 'E2E-ARCHIVE-1';
const SITE_PATH = `/detail/${encodeURIComponent(SITE)}`;

type Report = { id: number; site_id: number; is_active: boolean; archived_at: string | null };

beforeEach(() => {
  cy.viewport(1280, 1000);
  // The first-login tutorial overlay can block clicks, so every tutorial reads as seen.
  cy.on('window:before:load', (win) => {
    const getItem = win.Storage.prototype.getItem;
    win.Storage.prototype.getItem = function (key: string) {
      return key.startsWith('sapaa_tutorial_') ? 'true' : getItem.call(this, key);
    };
  });
  cy.task('restoreReport', REPORT);
});

after(() => cy.task('restoreReport', REPORT));

function login(user: 'STEWARD' | 'PROFILE_USER_A' | 'ADMIN') {
  cy.clearCookies();
  cy.visit('/');
  cy.get('#email').type(Cypress.env(`${user}_EMAIL`));
  cy.get('#password').type(Cypress.env(`${user}_PASSWORD`), { log: false });
  cy.get('button.font-bold').click();
  cy.url().should('include', '/sites');
}

function report() {
  return cy.task<Report>('getReport', REPORT);
}

function expectReportEditor(id: number) {
  cy.location('pathname').should('eq', `${SITE_PATH}/edit-report/${id}`);
  cy.contains('h1', 'Edit Inspection Report').should('be.visible');
  cy.contains('button', 'Save Changes').should('be.visible');
}

describe('Edit a previous inspection (US 4.0.4)', () => {
  it('(4.0.4 AT1) (#373 AT2) the owner opens the classic editor with Edit report', () => {
    login('STEWARD');
    report().then(({ id }) => {
      cy.visit(SITE_PATH);
      cy.get(`#report-${id}`).contains('button', /^Edit report$/).click();
      expectReportEditor(id);
    });
  });

  it('(#373 AT2) an admin opens the classic inline editor with Edit report', () => {
    login('ADMIN');
    report().then(({ id }) => {
      cy.visit(`/admin/sites/${encodeURIComponent(SITE)}`);
      // The button holds an icon before the label, so the text is not anchored.
      cy.contains(`button[data-testid="edit-button-${id}"]`, 'Edit report').click();
      cy.contains('h2', /^Edit Report:/).should('be.visible');
      cy.contains('button', 'Cancel').click();
      cy.contains('h2', /^Edit Report:/).should('not.exist');
    });
  });

  it('(#373 AT2) the owner opens the existing editor from the V2 report page', () => {
    login('STEWARD');
    report().then(({ id }) => {
      cy.visit(`/v2/reports/${id}`);
      cy.contains('button', /^Edit report$/).click();
      expectReportEditor(id);
    });
  });

  it('(#373 AT2) an admin opens the existing editor from the V2 report menu', () => {
    login('ADMIN');
    report().then(({ id }) => {
      cy.visit(`/v2/reports/${id}`);
      cy.contains('button', /^Manage$/).click();
      cy.get('dialog[open]').contains('button span', /^Edit report$/).closest('button').click();
      expectReportEditor(id);
    });
  });

  it('(4.0.4 AT2) (#373 AT2) another steward cannot open the editor for the SIR', () => {
    login('PROFILE_USER_A');
    report().then(({ id }) => {
      cy.visit(SITE_PATH);
      cy.get(`#report-${id}`).find('[data-testid="edit-form-button"]').should('not.exist');
      cy.visit(`/v2/reports/${id}`);
      cy.contains('h1', SITE).should('be.visible');
      cy.contains('button', /^Edit report$/).should('not.exist');
      cy.visit(`${SITE_PATH}/edit-report/${id}`);

      cy.contains('h2', 'Access Denied').should('be.visible');
      cy.contains('You can only edit reports that you submitted.').should('be.visible');
      cy.contains('h1', 'Edit Inspection Report').should('not.exist');
      cy.contains('button', 'Save Changes').should('not.exist');
    });
  });
});
