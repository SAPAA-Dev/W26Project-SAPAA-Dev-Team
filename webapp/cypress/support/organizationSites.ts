export const organization = 'Riverlot 56 Natural Area Society';
export const sitesPath = '/api/v1/org/sites';

function isLocalUrl(value: unknown) {
  if (typeof value !== 'string') return false;
  const url = new URL(value);
  return url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
}

export function requireLocalSeed(this: Mocha.Context) {
  // These specs write site records, so they require the local E2E seed.
  if (!isLocalUrl(Cypress.config('baseUrl'))) this.skip();
  expect(isLocalUrl(Cypress.env('SUPABASE_URL')), 'local Supabase from the E2E seed').to.equal(true);
}

export function openOrganizationSites() {
  cy.visit('/login');
  cy.get('#email').type(Cypress.env('ADMIN_EMAIL'));
  cy.get('#password').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
  cy.contains('button', /^Sign In$/).click();
  cy.location('pathname').should('match', /^\/(?:v2\/)?sites\/?$/);

  cy.intercept('POST', sitesPath).as('createSite');
  cy.visit('/v2/org/sites');
  cy.contains('h1', 'Organization sites').should('be.visible');
}

export function selectOrganization(name: string) {
  cy.get('#org-picker').select(name);
  return cy.get('#org-picker').invoke('val').then(Number);
}

export function addSite(name: string) {
  cy.get('#site-name').type(name);
  cy.contains('button', /^Add site$/).click();
  cy.contains('[role="status"]', `${name} was added.`).should('be.visible');
  return cy.wait('@createSite').its('response.statusCode').should('eq', 200);
}
