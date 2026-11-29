import { formatDate } from '../../lib/dates';
import { createRepairOrder, requireLocalSeed, signInWithLocalSeed, workPartySite } from '../support/organizationSites';

const sitePath = `/api/v1/sites/${encodeURIComponent(workPartySite)}/conditions`;
const title = 'Replace the sign and clear the fallen tree';
const tasks = [
  { category: 'missing_sign', description: 'Replace the sign beside the gate.' },
  { category: 'fallen_tree', description: 'Clear the tree across the trail.' },
];

function openVolunteerOrder(orderId: number) {
  cy.visit(`/v2/work-orders?site=${encodeURIComponent(workPartySite)}`);
  return volunteerOrder(orderId);
}

function volunteerOrder(orderId: number) {
  return cy.contains('li', `#${orderId} · ${workPartySite}`);
}

function expectAfterPhoto() {
  cy.contains('a', 'See the after photo').should('have.attr', 'href').then((href) => {
    cy.request<string>({ url: String(href), encoding: 'base64' }).then(({ body, headers }) => {
      expect(headers['content-type']).to.include('image/jpeg');
      cy.fixture<string>('test-image.jpg', 'base64').should('eq', body);
    });
  });
}

describe('Complete a repair work order (11.0.4)', () => {
  before(requireLocalSeed);

  it('(11.0.4 AT1, AT2, AT3) saves the proof, refuses an open clock and closes both tasks after clock-out', () => {
    const conditionIds: number[] = [];
    signInWithLocalSeed();
    for (const task of tasks) {
      cy.request<{ id: number }>('POST', sitePath, {
        ...task, latitude: 53.6, longitude: -113.6,
      }).then(({ body }) => { conditionIds.push(body.id); });
    }
    cy.then(() => createRepairOrder(title, conditionIds)).then((orderId) => {
      cy.visit('/v2/org/work-orders');
      cy.get(`#work-order-${orderId}`).contains('button', 'Confirm and close').click();
      cy.get(`#work-order-${orderId}`).find('dialog[open]').within(() => {
        cy.contains('button', 'Close work order').click();
        cy.contains('[role="alert"]', 'A person must report the work done').should('be.visible');
        cy.contains('button', 'Cancel').click();
      });

      signInWithLocalSeed('STEWARD');
      cy.request<{ person: { name: string } }>('GET', '/api/v1/me').its('body.person.name').as('volunteer');
      openVolunteerOrder(orderId).contains('button', 'Pick up this order').click();
      cy.intercept('POST', `**/api/v1/work-orders/${orderId}/clock-in`).as('clockIn');
      volunteerOrder(orderId).contains('button', 'Clock in').click();
      cy.wait('@clockIn').its('response.statusCode').should('eq', 200);
      volunteerOrder(orderId).contains('button', 'Report done').click();
      // The report sheet is a native <dialog>, so the role is implicit, not an attribute.
      cy.get('dialog[open]').within(() => {
        for (const task of tasks) {
          cy.contains('label', task.description).find('input').check().should('be.checked');
        }
        cy.contains('button', 'Report done').click();
        cy.contains('[role="alert"]', 'Add an after photo').should('be.visible');
        cy.get('input[type="file"]').selectFile('cypress/fixtures/test-image.jpg', { force: true });
        cy.contains('button', 'Report done').click();
      });
      volunteerOrder(orderId).contains('You reported this done').should('be.visible');

      signInWithLocalSeed();
      cy.intercept('GET', '**/api/v1/org/work-orders').as('readWorkOrders');
      cy.visit('/v2/org/work-orders');
      cy.wait<unknown, Array<{ id: number; assignments: Array<{ reportedAt: string | null }> }>>('@readWorkOrders')
        .then(({ response }) => {
          const order = response?.body.find((order) => order.id === orderId);
          const reportedAt = order?.assignments[0]?.reportedAt;
          if (!reportedAt || Number.isNaN(Date.parse(reportedAt))) {
            throw new Error(`Work order #${orderId} has no valid report time.`);
          }
          const expected = `Reported ${formatDate(reportedAt, 'medium', { includeTime: true })}`;
          cy.get(`#work-order-${orderId}`).contains('p', expected).should('have.text', expected).and('be.visible');
        });
      cy.get(`#work-order-${orderId}`).within(() => {
        cy.contains('p', `Tasks done: ${conditionIds.map((id) => `#${id}`).join(', ')}`).should('be.visible');
        expectAfterPhoto();
        cy.contains('button', 'Confirm and close').click();
        cy.get('dialog[open]').within(() => {
          cy.contains('button', 'Close work order').click();
          cy.get<string>('@volunteer').then((name) => {
            cy.contains('[role="alert"]', 'Still clocked in:').should('contain.text', name);
          });
          cy.contains('button', 'Cancel').click();
        });
        cy.contains('dd', 'Open').should('be.visible');
      });

      signInWithLocalSeed('STEWARD');
      openVolunteerOrder(orderId).contains('button', 'Clock out').click();
      volunteerOrder(orderId).contains('Your time was saved').should('be.visible');

      signInWithLocalSeed();
      cy.visit('/v2/org/work-orders');
      cy.get(`#work-order-${orderId}`).within(() => {
        cy.contains('button', 'Confirm and close').click();
        cy.get('dialog[open]').contains('button', 'Close work order').click();
        cy.contains('dd', 'Completed').should('be.visible');
        cy.contains('button', 'Confirm and close').should('not.exist');
      });

      cy.visit(`/v2/org/conditions?site=${encodeURIComponent(workPartySite)}&status=resolved`);
      for (const [index, conditionId] of conditionIds.entries()) {
        cy.contains('label', new RegExp(`^Select condition ${conditionId}$`)).closest('li').within(() => {
          cy.contains(tasks[index].description).should('be.visible');
          cy.contains(`Work order #${orderId}`).should('be.visible');
          cy.contains('Status: Resolved').should('be.visible');
          expectAfterPhoto();
        });
      }
    });
  });
});
