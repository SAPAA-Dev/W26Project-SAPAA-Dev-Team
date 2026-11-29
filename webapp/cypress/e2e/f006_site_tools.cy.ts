/// <reference types="cypress" />

export {};

const riverlot = '/v2/sites/Riverlot%2056%20(NA)';
const openDialog = () => cy.get('dialog[open]');

// Chromium needs the virtual key code for native button activation and dialog cancellation,
// so cy.press is not enough for Escape and Enter on a native <dialog>.
function pressActivationKey(key: 'Enter' | 'Escape') {
  const windowsVirtualKeyCode = key === 'Enter' ? 13 : 27;
  return cy.then(async () => {
    await Cypress.automation('remote:debugger:protocol', {
      command: 'Input.dispatchKeyEvent',
      params: {
        type: key === 'Enter' ? 'keyDown' : 'rawKeyDown',
        key,
        code: key,
        windowsVirtualKeyCode,
        ...(key === 'Enter' ? { text: '\r', unmodifiedText: '\r' } : {}),
      },
    });
    await Cypress.automation('remote:debugger:protocol', {
      command: 'Input.dispatchKeyEvent',
      params: { type: 'keyUp', key, code: key, windowsVirtualKeyCode },
    });
  });
}

function openSiteTool(label: string) {
  cy.contains('button', /^Manage$/).click();
  openDialog().contains('button', new RegExp(`^${label}`)).click();
}

describe('F006 site tools', () => {
  beforeEach(() => {
    expect(new URL(Cypress.config('baseUrl') ?? '').hostname).to.be.oneOf(['localhost', '127.0.0.1']);
    cy.visit('/login');
    cy.get('#email').type(Cypress.env('ADMIN_EMAIL'), { log: false });
    cy.get('#password').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
    cy.get('button.font-bold').click();
    cy.url().should('include', '/sites');
  });

  for (const [width, height] of [[360, 560], [1280, 800]]) {
    it(`(F006 AT1) keeps the export dialog in view at ${width} × ${height}`, () => {
      cy.viewport(width, height);
      cy.visit(riverlot);
      openSiteTool('Export PDF');
      openDialog().should(($dialog) => {
        const modal = $dialog[0];
        const bounds = modal.getBoundingClientRect();
        expect(modal.matches(':modal')).to.equal(true);
        expect(bounds.top).to.be.at.least(0);
        expect(bounds.bottom).to.be.at.most(height);
        expect(bounds.left).to.be.at.least(0);
        expect(bounds.right).to.be.at.most(width);
      });
      openDialog().contains('h2', 'Export PDF Report').should('be.visible');
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.focused().closest('dialog[open]').should('exist');
      openDialog().contains('button', /^Export PDF$/).scrollIntoView().should(($button) => {
        const button = $button[0];
        const bounds = button.getBoundingClientRect();
        const target = button.ownerDocument.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
        expect(button.contains(target)).to.equal(true);
      });
      pressActivationKey('Escape');
      openDialog().should('not.exist');
      cy.contains('button', /^Manage$/).should('have.focus');
    });
  }

  it('(F006 AT2) prevents an empty export and submits only a reselected inspection', () => {
    cy.intercept('POST', '/api/pdf', { statusCode: 202, body: { jobId: 'f006-test' } }).as('export');
    cy.visit(riverlot);
    openSiteTool('Export PDF');
    openDialog().contains('button', 'Deselect all').scrollIntoView().click();
    openDialog().contains('No inspections selected.').should('be.visible');
    openDialog().contains('button', /^Export PDF$/).should('be.disabled');
    cy.get('@export.all').should('have.length', 0);
    // The inspection list follows the "No inspections selected" status. A bare aria-pressed
    // selector also matches the option toggles above it, such as Include Images when it is off.
    openDialog().contains('No inspections selected.').closest('[role="status"]').next()
      .find('button[aria-pressed="false"]').first().scrollIntoView().click();
    openDialog().contains('button', /^Export PDF$/).scrollIntoView().click();
    cy.wait('@export').its('request.body.options.selectedResponseIds').should('have.length', 1);
  });

  it('(F006 AT3, F006 AT4) saves county and content, then keeps the description cleared after reload', () => {
    const name = `F006 Test Site ${Date.now()}`;
    const description = 'The entrance is on the east side.';
    cy.visit('/v2/sites');
    cy.contains('button', /^Add site$/).click();
    openDialog().find('#admin-site-name').type(name);
    openDialog().find('#admin-site-county').select('Strathcona');
    openDialog().find('#admin-site-description').type(description);
    openDialog().contains('button', 'Add highlight').click();
    openDialog().find('#admin-site-highlight-0').type('Stay on the marked trail.');
    openDialog().find('#admin-site-source-link').type('https://example.org/site');
    openDialog().contains('button', /^Add site$/).click();
    cy.contains('h1', name).should('be.visible');
    cy.contains(description).should('exist');

    openSiteTool('Edit site');
    openDialog().find('#admin-site-county').select('Lamont');
    openDialog().find('#admin-site-description').should('have.value', description).clear();
    openDialog().contains('button', /^Save site$/).click();
    openDialog().should('not.exist');
    cy.reload();
    cy.contains('h1', name).should('be.visible');
    cy.contains('Lamont').should('exist');
    cy.contains('Stay on the marked trail.').should('exist');
    cy.contains('a', 'Read more on example.org').should('have.attr', 'href', 'https://example.org/site');
    cy.contains(description).should('not.exist');
    openSiteTool('Edit site');
    openDialog().find('#admin-site-description').should('have.value', '');
  });

  it('(F006b AT1, F006b AT2, F006b AT3) keeps the draft until the admin confirms discard', () => {
    const draftLink = 'https://example.org/f006b-draft';
    cy.viewport(1280, 800);
    cy.visit(riverlot);
    openSiteTool('Links and visibility');
    openDialog().find('#admin-field-sapaa_website').clear().type(draftLink);
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'role', 'switch');
    cy.press(Cypress.Keyboard.Keys.SPACE);
    openDialog().trigger('click', { clientX: 10, clientY: 10, force: true });
    openDialog().find('#admin-field-sapaa_website').should('have.value', draftLink);
    pressActivationKey('Escape');
    openDialog().contains('button', 'Keep editing').should('have.focus');
    pressActivationKey('Enter');
    openDialog().find('#admin-field-sapaa_website').should('have.value', draftLink);
    openDialog().contains('button', /^Cancel$/).click();
    openDialog().contains('button', 'Discard changes').click();
    openDialog().should('not.exist');
    cy.contains('button', /^Manage$/).should('have.focus');
    openSiteTool('Links and visibility');
    openDialog().find('#admin-field-sapaa_website').should('not.have.value', draftLink);
  });

  it('(F006b AT4, 2.0.5 AT3, 2.0.5 AT4) keeps saved visibility when the admin reopens the editor and saves again', () => {
    const name = `F006b Test Site ${Date.now()}`;
    const savedLink = 'https://example.org/f006b-saved';
    const updatedLink = 'https://example.org/f006b-updated';
    cy.visit('/v2/sites');
    cy.contains('button', /^Add site$/).click();
    openDialog().find('#admin-site-name').type(name);
    openDialog().contains('button', /^Add site$/).click();
    cy.contains('h1', name).should('be.visible');
    openSiteTool('Links and visibility');
    openDialog().find('#admin-field-sapaa_website').clear().type(savedLink);
    openDialog().contains('[role="switch"]', 'iNaturalist').click();
    openDialog().contains('button', 'Save site page').click();
    openDialog().should('not.exist');

    openSiteTool('Links and visibility');
    openDialog().find('#admin-field-sapaa_website').should('have.value', savedLink).clear().type(updatedLink);
    openDialog().contains('[role="switch"]', 'iNaturalist').should('have.attr', 'aria-checked', 'false');
    openDialog().contains('button', 'Save site page').click();
    openDialog().should('not.exist');

    cy.reload();
    cy.contains('a', 'SAPAA website').should('have.attr', 'href', updatedLink);
    cy.contains('a', 'iNaturalist').should('not.exist');
    openSiteTool('Links and visibility');
    openDialog().find('#admin-field-sapaa_website').should('have.value', updatedLink);
    openDialog().contains('[role="switch"]', 'iNaturalist').should('have.attr', 'aria-checked', 'false');
  });

  it('(F006 AT3, F006 AT4) keeps the default site card after a county-only edit', () => {
    const name = `F006 Fallback Test Site ${Date.now()}`;
    const defaultCard = /website has no page for this site yet/;
    cy.visit('/v2/sites');
    cy.contains('button', /^Add site$/).click();
    openDialog().find('#admin-site-name').type(name);
    openDialog().contains('button', /^Add site$/).click();
    cy.contains('h1', name).should('be.visible');
    cy.contains(defaultCard).scrollIntoView().should('exist');

    openSiteTool('Edit site');
    openDialog().find('#admin-site-county').select('Strathcona');
    openDialog().contains('button', /^Save site$/).click();
    openDialog().should('not.exist');
    cy.reload();
    cy.contains('Strathcona').should('exist');
    // The card is present with its default text. Its scroll-driven reveal stays at opacity 0 in this
    // headless browser, so assert the content rather than the animated visibility.
    cy.contains(defaultCard).scrollIntoView().should('exist');
  });
});
