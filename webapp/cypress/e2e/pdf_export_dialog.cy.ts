/// <reference types="cypress" />
export {};

const dialogSelector = 'dialog[open][aria-modal="true"]';
const panelSelector = `${dialogSelector} > div`;
const exportError = 'Failed to create export job';

function pressActivationKey(key: 'Enter' | 'Escape') {
  // Chromium needs the virtual key code for native button activation and dialog cancellation.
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

function visitSiteExport(width: number, height: number) {
  cy.viewport(width, height);
  cy.intercept('POST', '**/api/pdf', { statusCode: 500, body: { error: exportError } }).as('exportFailure');
  cy.visit('/login');
  cy.get('#email').type(Cypress.env('ADMIN_EMAIL'), { log: false });
  cy.get('#password').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
  cy.contains('button', 'Sign In').click();
  cy.location('pathname').should('include', '/v2');
  cy.visit('/v2/sites/Riverlot%2056%20(NA)');
  openExport();
}

function openExport() {
  cy.contains('button', /^Manage$/).click();
  cy.contains('button', 'Export PDF').click();
  cy.get(dialogSelector).should('be.visible').and('match', ':modal');
  cy.get('[data-testid="pdf-export-footer"]').contains('button', 'Export PDF').should('be.enabled');
}

function checkFooterVisibility() {
  cy.get('[data-testid="pdf-export-footer"] button').should('have.length', 2).each(($button) => {
    cy.wrap($button).should('be.visible');
    cy.window().then((appWindow) => {
      const button = $button[0];
      const bounds = button.getBoundingClientRect();
      const panel = appWindow.document.querySelector(panelSelector)!.getBoundingClientRect();
      expect(bounds.top).to.be.at.least(Math.max(0, panel.top));
      expect(bounds.left).to.be.at.least(Math.max(0, panel.left));
      expect(bounds.bottom).to.be.at.most(Math.min(appWindow.innerHeight, panel.bottom));
      expect(bounds.right).to.be.at.most(Math.min(appWindow.innerWidth, panel.right));
      const hit = appWindow.document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
      expect(hit === button || button.contains(hit)).to.equal(true);
    });
  });
}

for (const [width, height] of [[320, 568], [390, 700], [1280, 900]]) {
  describe(`Site export dialog at ${width} by ${height}`, () => {
    beforeEach(() => {
      visitSiteExport(width, height);
    });

    it('(#366) covers the Sites tab bar and keeps the footer clear of page panels', () => {
      cy.get('nav[aria-label="Main"]').then(($navigation) => {
        const bounds = $navigation[0].getBoundingClientRect();
        cy.document().then((document) => {
          const hit = document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
          expect(document.querySelector(dialogSelector)?.contains(hit)).to.equal(true);
        });
      });
      checkFooterVisibility();
      cy.get(dialogSelector).contains('button', 'Advanced Options').click();
      checkFooterVisibility();
      pressActivationKey('Escape');
      cy.get(dialogSelector).should('not.exist');
      cy.contains('button', /^Manage$/).should('have.focus');
      cy.get('nav[aria-label="Main"]').should('be.visible');
    });

    it('(#366) reaches and activates both footer buttons by keyboard, including after an error', () => {
      cy.get('[data-testid="pdf-export-scroll-region"] button').last().focus();
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get('[data-testid="pdf-export-footer"]').contains('button', 'Cancel').should('have.focus');
      pressActivationKey('Enter');
      cy.get(dialogSelector).should('not.exist');

      openExport();
      cy.get('[data-testid="pdf-export-scroll-region"] button').last().focus();
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get('[data-testid="pdf-export-footer"]').contains('button', 'Cancel').should('have.focus');
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get('[data-testid="pdf-export-footer"]').contains('button', 'Export PDF').should('have.focus');
      pressActivationKey('Enter');
      cy.wait('@exportFailure');
      cy.get(dialogSelector).contains(exportError).should('be.visible');
      checkFooterVisibility();

      // Disabling Export during the request can clear focus, so restart from a known body control.
      cy.get('[data-testid="pdf-export-scroll-region"] button').last().focus();
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get('[data-testid="pdf-export-footer"]').contains('button', 'Cancel').should('be.enabled').and('have.focus');
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get('[data-testid="pdf-export-footer"]').contains('button', 'Export PDF').should('be.enabled').and('have.focus');
      pressActivationKey('Enter');
      cy.wait('@exportFailure');
      cy.get(dialogSelector).contains(exportError).should('be.visible');

      cy.get('[data-testid="pdf-export-scroll-region"] button').last().focus();
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get('[data-testid="pdf-export-footer"]').contains('button', 'Cancel').should('be.enabled').and('have.focus');
      pressActivationKey('Enter');
      cy.get(dialogSelector).should('not.exist');
      cy.contains('button', /^Manage$/).should('have.focus');
    });
  });
}

describe('Site export dialog on a short landscape screen', () => {
  beforeEach(() => visitSiteExport(568, 320));

  it('(#366) scrolls the full panel to reach both footer buttons after an export error at 568 by 320', () => {
    cy.get('[data-testid="pdf-export-footer"]').contains('button', 'Export PDF').click();
    cy.wait('@exportFailure');
    cy.get(dialogSelector).contains(exportError).should('exist');

    cy.get(panelSelector).should(($panel) => {
      const panel = $panel[0];
      const style = panel.ownerDocument.defaultView!.getComputedStyle(panel);
      expect(panel.scrollHeight).to.be.greaterThan(panel.clientHeight);
      // overflow:hidden permits programmatic scrolling, but does not let a user scroll the panel.
      expect(style.overflowY).to.be.oneOf(['auto', 'scroll']);
    }).scrollTo('top');

    cy.get('[data-testid="pdf-export-scroll-region"]').scrollTo('bottom', { ensureScrollable: false });
    cy.get(panelSelector).scrollTo('bottom').should(($panel) => {
      expect($panel[0].scrollTop).to.be.greaterThan(0);
    });
    checkFooterVisibility();

    cy.get('[data-testid="pdf-export-scroll-region"] button').last().focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.get('[data-testid="pdf-export-footer"]').contains('button', 'Cancel').should('have.focus');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.get('[data-testid="pdf-export-footer"]').contains('button', 'Export PDF').should('have.focus');
    cy.get(panelSelector).scrollTo('bottom');
    checkFooterVisibility();
  });
});
