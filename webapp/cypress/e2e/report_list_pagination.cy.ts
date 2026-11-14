/// <reference types="cypress" />

export {};

const site = 'Quackberry Duck Park';
const siteUrl = encodeURIComponent(site);
const pageNav = () => cy.get('nav[aria-label="Report pages"]');
const field = (label: string) => cy.contains('label', label).find('input, select');

beforeEach(() => {
  cy.on('window:before:load', (window) => {
    const getItem = window.Storage.prototype.getItem;
    window.Storage.prototype.getItem = function (key: string) {
      return key.startsWith('sapaa_tutorial_') ? 'true' : getItem.call(this, key);
    };
  });

  cy.visit('/');
  cy.get('#email').type(Cypress.env('ADMIN_EMAIL'));
  cy.get('#password').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
  cy.get('button.font-bold').click();
  cy.url().should('include', '/sites');
});

describe('Report lists (#374)', () => {
  const views = [
    { path: '/reports', allSites: true },
    { path: '/v2/reports', allSites: true },
    { path: `/detail/${siteUrl}`, allSites: false },
    { path: `/v2/sites/${siteUrl}`, allSites: false },
  ];

  for (const { path, allSites } of views) {
    it(`pages, filters and restores controls on ${path} (#374 AT1, AT2, AT3, AT4)`, () => {
      const params = new URLSearchParams({ report: '999999' });
      if (allSites) params.set('site', site);
      if (path === '/v2/reports') params.set('who', 'all');
      cy.visit(`${path}?${params}`);
      pageNav().should('contain.text', 'Page 1 of');
      pageNav().contains('button', 'Previous').should('have.attr', 'aria-disabled', 'true');
      pageNav().contains('button', 'Next').click();
      pageNav().should('contain.text', 'Page 2 of');
      cy.location('search').should('include', 'page=2');

      field('Sort by inspection date').select('Oldest first');
      pageNav().should('contain.text', 'Page 1 of');
      cy.location('search').should('not.include', 'page=2');
      pageNav().contains('button', 'Next').click();
      pageNav().should('contain.text', 'Page 2 of');
      cy.reload();
      pageNav().should('contain.text', 'Page 2 of');
      field('Sort by inspection date').should('have.value', 'oldest');
      cy.location('search').should('include', 'report=999999');

      if (path === '/v2/reports') {
        const whose = () => cy.get('[aria-label="Whose reports"]');
        whose().contains('button', 'All').should('have.attr', 'aria-pressed', 'true');
        whose().contains('button', 'Yours').click();
        cy.location('search').should('not.include', 'page=2');
        whose().contains('button', 'All').click();
        pageNav().should('contain.text', 'Page 1 of');
      }

      if (allSites) {
        field('Site name').should('have.value', site).clear().type('No such SAPAA site');
        cy.contains('No reports match your filters').should('be.visible');
        field('Site name').clear().type(site);
        pageNav().should('contain.text', 'Page 1 of');
      } else {
        cy.contains('label', 'Site name').should('not.exist');
      }

      field('Steward name').type('Donald Quack');
      pageNav().should('contain.text', 'Page 1 of 1 · 1 report');
      pageNav().contains('button', 'Next').should('have.attr', 'aria-disabled', 'true');
      cy.reload();
      field('Steward name').should('have.value', 'Donald Quack');
      pageNav().should('contain.text', 'Page 1 of 1 · 1 report');
      field('Steward name').clear();
      pageNav().should('contain.text', 'Page 1 of');
      field('Steward name').type('No such SAPAA steward');
      cy.contains('No reports match your filters').should('be.visible');
      field('Steward name').clear();
      pageNav().should('contain.text', 'Page 1 of');

      cy.request(`/api/v1/sites/${siteUrl}/reports?paged=1`).its('body.items.0').then(({ date, inspectionNo }) => {
        field('Inspection date from').type(date);
        field('Inspection date to').type(date);
        pageNav().should('contain.text', 'Page 1 of 1');
        if (allSites) {
          const search = path === '/reports'
            ? cy.get('[aria-label="Search reports"]')
            : field('Search reports');
          search.type(inspectionNo);
          pageNav().should('contain.text', 'Page 1 of 1 · 1 report');
        }
      });
      field('Inspection date from').clear();
      field('Inspection date to').clear();
      field('Inspection date from').type('2099-01-01');
      field('Inspection date to').type('2099-12-31');
      cy.contains('No reports match your filters').should('be.visible');
      cy.reload();
      field('Inspection date from').should('have.value', '2099-01-01');
      field('Inspection date to').should('have.value', '2099-12-31');
      cy.contains('No reports match your filters').should('be.visible');
    });
  }
});
