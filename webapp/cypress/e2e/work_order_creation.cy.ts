/// <reference types="cypress" />
import { requireLocalSeed } from '../support/organizationSites';

// US 10.0.4 (#457): create a repair work order in the browser, link a reported condition, and
// check that a past target date is refused. The seed script creates the site, the North gate
// asset and the reported conditions. Run `node scripts/e2e_seed.js` before this spec.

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

// The same format that app/v2/_components/flows/format.ts uses for a stored calendar day.
function displayDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(isoDate));
}

function newOrderForm() {
  cy.visit('/v2/org/work-orders');
  cy.contains('h2', 'New work order').should('be.visible');
}

describe('US 10.0.4 work order creation (#457)', () => {
  before(requireLocalSeed);

  beforeEach(() => {
    signIn();
    newOrderForm();
  });

  it('(10.0.4 AT1, AT2) creates a work order with a site, asset, date, hours and skills, and links a condition', () => {
    const targetDate = futureDate(7);
    cy.get('#wo-site').select('Riverlot 56 (NA)');
    cy.get('#wo-asset').select('North gate');
    cy.get('#wo-title').type('E2E repair the north gate');
    cy.get('#wo-where').type('North gate hinge');
    cy.get('#wo-date').type(targetDate);
    cy.get('#wo-hours').type('2.5');
    cy.get('#wo-skills').type('Chainsaw, Carpentry');

    cy.contains('label', /Condition \d+: damaged asset/)
      .invoke('text')
      .then((label) => {
        const conditionId = Number(/Condition (\d+)/.exec(label)?.[1]);
        expect(conditionId).to.be.greaterThan(0);
        cy.contains('label', /Condition \d+: damaged asset/).find('input[type="checkbox"]').check();
        cy.contains('button', 'Save work order').click();
        cy.contains('[role="status"]', /Work order #\d+ saved/)
          .invoke('text')
          .then((saved) => {
            const orderId = Number(/Work order #(\d+) saved/.exec(saved)?.[1]);
            expect(orderId).to.be.greaterThan(0);

            cy.get(`#work-order-${orderId}`).within(() => {
              cy.contains('E2E repair the north gate');
              cy.contains('Riverlot 56 (NA)');
              cy.contains('North gate');
              cy.contains('dt', 'Target date').next('dd').should('have.text', displayDate(targetDate));
              cy.contains('dt', 'Estimated hours').next('dd').should('have.text', '2.5');
              cy.contains('dt', 'Skills needed').next('dd').should('have.text', 'Chainsaw, Carpentry');
              cy.contains('North gate hinge');
              cy.contains('dt', 'Linked conditions').next('dd').should('contain', `#${conditionId}`);
            });

            cy.visit('/v2/org/conditions');
            cy.get('#f-site').select('Riverlot 56 (NA)');
            cy.contains('li', 'E2E damaged gate').within(() => {
              cy.contains('Status: In work order');
              cy.contains(`Work order #${orderId}`);
            });
          });
      });
  });

  it('(10.0.4 AT3 failure) refuses a target date in the past and keeps the answers', () => {
    cy.get('#wo-site').select('Riverlot 56 (NA)');
    cy.get('#wo-title').type('E2E past target date');
    cy.get('#wo-date').type('2020-01-01');
    cy.contains('button', 'Save work order').click();

    cy.contains('[role="alert"]', 'The target date is in the past.').should('be.visible');
    cy.get('#wo-title').should('have.value', 'E2E past target date');
    cy.contains('[role="status"]', /Work order #\d+ saved/).should('not.exist');
  });
});
