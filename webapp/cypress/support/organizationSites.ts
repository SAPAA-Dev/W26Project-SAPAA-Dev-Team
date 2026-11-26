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

export function signInWithLocalSeed(role: 'ADMIN' | 'STEWARD' = 'ADMIN') {
  cy.clearCookies();
  cy.visit('/login');
  cy.get('#email').type(Cypress.env(`${role}_EMAIL`));
  cy.get('#password').type(Cypress.env(`${role}_PASSWORD`), { log: false });
  cy.contains('button', /^Sign In$/).click();
  cy.location('pathname').should('match', /^\/(?:v2\/)?sites\/?$/);
}

export const workPartySite = 'E2E Work Party Meadow';

export function createRepairOrder(title: string, conditionIds: number[] = []) {
  const targetDate = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
  return cy.request<{ id: number }>('POST', '/api/v1/org/work-orders', {
    siteSlug: workPartySite, title, kind: 'repair', targetDate, conditionIds,
  }).its('body.id');
}

export function openOrganizationSites() {
  signInWithLocalSeed();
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

export function createOrganizationSite(prefix: string) {
  const name = `E2E ${prefix} ${Date.now()}`;
  openOrganizationSites();
  selectOrganization(organization);
  addSite(name);
  // A cold read checks persistence rather than the list's optimistic or cached state.
  cy.visit(`/v2/sites/${encodeURIComponent(name)}`);
  return cy.contains('h1', name).should('be.visible').then(() => name);
}

export function fillCondition(category: string, description: string, latitude = '53.5') {
  // The button holds an icon before the label, so the text is not anchored.
  cy.contains('button', 'Report a condition').click();
  cy.get('#cond-category').select(category);
  cy.get('#cond-description').type(description);
  cy.get('#cond-severity').select('high');
  cy.get('#cond-lat').type(latitude);
  cy.get('#cond-lng').type('-113.5');
}

export function sendConditionPhoto() {
  cy.get('#cond-photo').selectFile('cypress/fixtures/test-image.jpg');
  cy.contains('button', /^Send report$/).click();
  cy.contains('[role="status"]', 'Your report was saved.').should('be.visible');
}
