/// <reference types="cypress" />
import { requireLocalSeed } from '../support/organizationSites';

// US 10.0.5 (#458): combine two conditions of one site into one work order, check both tasks
// with their pins and photos, and refuse conditions from two sites. The seed script creates the
// reported conditions. Run `node scripts/e2e_seed.js` before this spec.

function signIn() {
  cy.visit('/login');
  cy.get('#email').type(Cypress.env('ADMIN_EMAIL'), { log: false });
  cy.get('#password').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
  cy.contains('button', 'Sign In').click();
  cy.location('pathname').should('include', '/v2');
}

// A fixed date would become a past date and fail the success case. Use a date in the future.
function futureDate(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

function pickCondition(description: string, alias: string) {
  cy.contains('li', description).within(() => {
    cy.contains('label', /Select condition \d+/)
      .invoke('text')
      .then((text) => {
        const id = Number(/Select condition (\d+)/.exec(text)?.[1]);
        expect(id).to.be.greaterThan(0);
        cy.wrap(id).as(alias);
      });
    cy.contains('label', /Select condition \d+/).click();
  });
}

describe('US 10.0.5 combined work order (#458)', () => {
  before(requireLocalSeed);

  beforeEach(() => {
    signIn();
    cy.visit('/v2/org/conditions');
  });

  it('(10.0.5 AT1, AT2) retries a failed read and saves both tasks, pins and photos in one order', () => {
    cy.get('#f-site').select('Riverlot 56 (NA)');
    pickCondition('E2E fallen tree', 'firstConditionId');
    pickCondition('E2E missing sign', 'secondConditionId');
    cy.intercept({
      method: 'GET', pathname: '/api/v1/org/conditions', query: { site: 'Riverlot 56 (NA)' }, times: 1,
    }, { statusCode: 500, body: { error: 'Condition store unavailable.' } }).as('failedConditionRead');
    // Open the real link with a cold cache so the first conditions read can fail.
    cy.contains('a', 'Create work order (2)').invoke('attr', 'href').then((href) => {
      expect(href).to.match(/^\/v2\/org\/work-orders\?/);
      cy.visit(href!);
    });
    cy.location('pathname').should('eq', '/v2/org/work-orders');
    cy.wait('@failedConditionRead');
    cy.contains('[role="alert"]', 'Conditions did not load').should('be.visible');
    cy.get('#wo-title').type('E2E combine two conditions');
    cy.get('#wo-date').type(futureDate(8));
    cy.contains('button', 'Save work order').should('be.disabled');
    cy.contains('button', 'Try again').click();

    cy.get('@firstConditionId').then((firstConditionId) => {
      cy.get('@secondConditionId').then((secondConditionId) => {
        cy.get('#wo-site option:selected').should('have.text', 'Riverlot 56 (NA)');
        cy.contains('label', new RegExp(`Condition ${firstConditionId}: fallen tree`))
          .find('input[type="checkbox"]')
          .should('be.checked');
        cy.contains('label', new RegExp(`Condition ${secondConditionId}: missing sign`))
          .find('input[type="checkbox"]')
          .should('be.checked');

        cy.get('#wo-title').should('have.value', 'E2E combine two conditions');
        cy.contains('button', 'Save work order').click();
        cy.contains('[role="status"]', /Work order #\d+ saved/)
          .invoke('text')
          .then((saved) => {
            const orderId = Number(/Work order #(\d+) saved/.exec(saved)?.[1]);
            expect(orderId).to.be.greaterThan(0);

            cy.get(`#work-order-${orderId}`).within(() => {
              cy.contains('dt', 'Linked conditions')
                .next('dd')
                .should('contain', `#${firstConditionId}`)
                .and('contain', `#${secondConditionId}`);
            });

            cy.get(`ul[aria-label="Tasks of work order ${orderId}"]`).within(() => {
              cy.contains(`#${firstConditionId} Fallen tree`);
              cy.contains(`#${secondConditionId} Missing sign`);
              cy.contains('Pin 53.60500, -112.99500');
              cy.contains('Pin 53.60600, -112.99600');
              for (const conditionId of [firstConditionId, secondConditionId]) {
                cy.get(`img[alt="Photo of condition ${conditionId}"]`)
                  .should('be.visible')
                  .invoke('attr', 'src')
                  .then((src) => {
                    // The browser cannot decode the 1x1 fixture in this Electron build, so check the
                    // attached photo instead: a signed storage URL that serves an image.
                    expect(src, 'photo src').to.match(/\/storage\/v1\/object\/sign\/site-condition-photos\//);
                    cy.request({ url: src!, encoding: 'binary' })
                      .its('headers.content-type')
                      .should('include', 'image/');
                  });
              }
            });

            // AT2: the combine makes exactly one order for the two conditions.
            cy.get('[id^="work-order-"]')
              .filter(':contains("E2E combine two conditions")')
              .should('have.length', 1);

            cy.visit('/v2/org/conditions');
            cy.get('#f-site').select('Riverlot 56 (NA)');
            cy.contains('li', 'E2E fallen tree').within(() => {
              cy.contains('Status: In work order');
              cy.contains(`Work order #${orderId}`);
            });
            cy.contains('li', 'E2E missing sign').within(() => {
              cy.contains('Status: In work order');
              cy.contains(`Work order #${orderId}`);
            });
          });
      });
    });
  });

  it('(10.0.5 AT3 failure) refuses conditions from two sites and says why', () => {
    pickCondition('E2E washed out culvert', 'riverlotConditionId');
    pickCondition('E2E trail erosion', 'lamontConditionId');

    cy.contains(
      '[role="alert"]',
      'E2E Lamont Meadow is a different site from Riverlot 56 (NA). One work order covers one site, so make one order per site.',
    ).should('be.visible');
    cy.contains('a', 'Create work order (1)').should('be.visible');
    cy.contains('a', 'Create work order (2)').should('not.exist');
  });
});
