import { requireLocalSeed, signInWithLocalSeed } from '../support/organizationSites';

// Stub the organization APIs for the guide walkthrough so it never changes seeded organizations.
const list = '/api/v1/org/organizations';
const detail = `${list}/42`;
const name = 'Demo Land Trust';
const organization = { id: 42, name, createdAt: '2026-11-01T12:00:00Z', canManage: true, sites: [] };

describe('Manage organizations (F023)', () => {
  before(requireLocalSeed);
  beforeEach(() => signInWithLocalSeed());

  it('(F023 AT1, AT2, AT3) follows the guide to find, rename and remove an unlinked organization', () => {
    let current = organization;
    let removed = false;
    cy.intercept('GET', list, (request) => request.reply(removed ? [] : [{ id: 42, name: current.name }]));
    cy.intercept('GET', detail, (request) => request.reply(current));
    cy.intercept('PATCH', detail, (request) => {
      current = { ...current, name: request.body.name };
      request.reply({ id: current.id, name: current.name });
    });
    cy.intercept('DELETE', detail, (request) => {
      removed = true;
      request.reply({ id: 42 });
    }).as('removeOrganization');

    cy.visit('/v2/manage');
    cy.contains('a', /^Organization tools/).click();
    cy.contains('a', /^Organizations/).click();
    cy.get('#organization-search').type('No match');
    cy.contains('No organizations match your search.').should('be.visible');
    cy.get('#organization-search').clear().type('land');
    cy.contains('a', name).click();
    cy.contains('h1', name).should('be.visible');
    cy.contains('button', /^Edit name$/).click();
    cy.get('#organization-name').clear().type('Demo Conservancy');
    cy.contains('button', /^Save name$/).click();
    cy.contains('h1', 'Demo Conservancy').should('be.visible');
    cy.reload();
    cy.contains('h1', 'Demo Conservancy').should('be.visible');
    cy.contains('button', /^Remove organization$/).click();
    cy.get('dialog[open]').contains('button', /^Cancel$/).should('be.focused').click();
    cy.get('@removeOrganization.all').should('have.length', 0);
    cy.contains('button', /^Remove organization$/).click();
    cy.get('dialog[open]').contains('button', /^Remove organization$/).click();
    cy.location('pathname').should('eq', '/v2/org/organizations');
    cy.contains('There are no organizations yet.').should('be.visible');
  });

  it('(F023 AT2, AT3, AT4) follows the guide for a linked site and read-only admin', () => {
    let canManage = true;
    cy.intercept('GET', detail, (request) => request.reply({
      ...organization,
      canManage,
      sites: [{ id: 1, name: 'Archived Meadow', archived: true }],
    })).as('organizationDetail');
    cy.visit('/v2/org/organizations/42');
    cy.wait('@organizationDetail').its('response.body.canManage').should('equal', true);
    cy.contains('button', /^Remove organization$/).click();
    cy.get('dialog[open]').contains('button', /^Remove organization$/).should('be.disabled').then(() => {
      // Flip the stub only now: a bare assignment above runs before any queued command does.
      canManage = false;
    });
    cy.reload();
    cy.contains('Archived Meadow').should('be.visible');
    cy.contains('button', /^Edit name$/).should('not.exist');
    cy.contains('button', /^Remove organization$/).should('not.exist');
  });
});
