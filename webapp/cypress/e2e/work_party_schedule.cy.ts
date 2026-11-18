import { createRepairOrder, requireLocalSeed, signInWithLocalSeed } from '../support/organizationSites';

const startsAt = '2026-11-28T09:00';
const endsAt = '2026-11-28T12:00';
const meetingPoint = 'West trailhead';
const briefing = 'Stay clear of the cutting area.';

function openScheduleForm(title: string) {
  signInWithLocalSeed();
  createRepairOrder(title).then((orderId) => {
    cy.wrap(orderId).as('orderId', { type: 'static' });
    cy.visit('/v2/org/work-orders');
    cy.get(`#work-order-${orderId}`).contains('a', 'Schedule a work party').click();
  });
  cy.contains('h1', 'Schedule a work party').should('be.visible');
}

function fillSchedule(end: string) {
  cy.get('input[name="start"]').type(startsAt);
  cy.get('input[name="end"]').type(end);
  cy.get('input[name="meeting"]').type(meetingPoint);
  cy.get('textarea[name="briefing"]').type(briefing);
  cy.contains('summary', 'Certificates').click();
  cy.contains('label', 'E2E First Aid').find('input').check();
}

describe('Schedule a work party (11.0.1)', () => {
  before(requireLocalSeed);

  it('(11.0.1 AT1, AT2, AT3) saves valid details and shows all open spots after reload', () => {
    openScheduleForm('Schedule a repair party');
    fillSchedule(endsAt);
    const roles = [
      ['leader', 'Leader', 1],
      ['chainsaw_operator', 'Chainsaw Operator', 2],
      ['general_labourer', 'General Labourer', 4],
    ] as const;
    for (const [value, label, spots] of roles) {
      cy.contains('label', 'Role to add').invoke('attr', 'for').then((fieldId) => {
        cy.get(`#${fieldId}`).select(value);
      });
      cy.contains('button', /^Add role$/).click();
      cy.focused().should('have.attr', 'type', 'number').clear().type(String(spots));
      cy.contains('label', `Spots for ${label}`).should('be.visible');
    }
    cy.intercept('POST', '**/api/v1/org/work-orders/*/work-parties').as('schedule');
    cy.contains('button', 'Schedule work party').click();
    cy.wait('@schedule').its('response.statusCode').should('eq', 200);
    cy.contains('[role="status"]', 'Work party scheduled.').should('be.visible');

    cy.reload();
    cy.get<number>('@orderId').then((orderId) => cy.get(`#work-order-${orderId} details[open]`)).within(() => {
      cy.contains('summary', '8 open').should('be.visible');
      cy.contains('dd', meetingPoint).should('be.visible');
      cy.contains('dd', briefing).should('be.visible');
      cy.get('dd time').then(($times) => {
        expect([...$times].map((element) => Date.parse(element.getAttribute('datetime') ?? ''))).to.deep.equal([
          Date.parse('2026-11-28T15:00:00Z'), Date.parse('2026-11-28T18:00:00Z'),
        ]);
      });
      for (const [, label, spots] of [...roles, ['first_aider', 'First Aider', 1] as const]) {
        cy.contains('li', label).should('contain.text', `${spots} open`);
      }
      cy.contains('li', 'First Aider').should('contain.text', 'E2E First Aid');
    });
  });

  it('(11.0.1 AT1, AT2, AT3) marks an absent briefing, an absent certificate and an invalid end', () => {
    openScheduleForm('Check a repair party form');
    cy.intercept('POST', '**/api/v1/org/work-orders/*/work-parties').as('schedule');
    fillSchedule(endsAt);
    cy.get('textarea[name="briefing"]').clear();
    cy.contains('button', 'Schedule work party').click();
    cy.get('textarea[name="briefing"]').should('have.attr', 'aria-invalid', 'true').type(briefing);

    cy.contains('label', 'E2E First Aid').find('input').uncheck();
    cy.contains('button', 'Schedule work party').click();
    cy.contains('Choose a certificate type for the First Aider.').should('be.visible');
    cy.contains('label', 'E2E First Aid').find('input').check();

    for (const end of [startsAt, '2026-11-28T08:00']) {
      cy.get('input[name="end"]').clear().type(end);
      cy.contains('button', 'Schedule work party').click();
      cy.contains('The end time must be after the start time.').should('be.visible');
      cy.get('input[name="end"]').should('have.attr', 'aria-invalid', 'true').and('have.focus');
    }
    cy.location('pathname').should('match', /\/schedule$/);
    cy.get('input[name="meeting"]').should('have.value', meetingPoint);
    cy.get('@schedule.all').should('have.length', 0);
  });
});
