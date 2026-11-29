/// <reference types="cypress" />

import { requireLocalSeed } from '../support/organizationSites';

describe('Access request status after sign-in (US 5.0.9)', () => {
  function signIn(account: 'UNAPPROVED' | 'REJECTED' | 'STEWARD' | 'STATUS_PENDING' | 'STATUS_REJECTED') {
    cy.visit('/login');
    cy.intercept('POST', '**/auth/v1/token*').as('signIn');
    cy.get('#email').type(Cypress.env(`${account}_EMAIL`));
    cy.get('#password').type(Cypress.env(`${account}_PASSWORD`), { log: false });
    cy.contains('button', /^Sign In$/).click();
    return cy.wait('@signIn', { log: false }).then(({ response }) => {
      expect(response?.statusCode).to.equal(200);
      return response!.body as { access_token: string; user: { id: string } };
    });
  }

  it('shows the awaiting approval screen and checks status (5.0.9 AT1)', () => {
    signIn('UNAPPROVED');
    cy.contains('h1', 'Awaiting Admin Approval').should('be.visible');

    cy.contains("Your account has been created successfully").should("be.visible");
    cy.contains("an administrator needs to review and approve your access").should("be.visible");

    cy.contains("Select Check status now, or sign in again later to see the decision.").should("be.visible");
    cy.contains(/email notification|within 24 hours/i).should("not.exist");

    cy.contains('button', /^Check status$/).should('be.enabled').click();
    cy.contains('h1', 'Awaiting Admin Approval').should('be.visible');
    cy.contains('button', /^Sign out$/).should('be.visible').and('be.enabled');
  });

  it('shows rejection on the same screen after a status check (5.0.9 AT2)', function () {
    // A deployed test site needs its own rejected test account. The local seed supplies one.
    if (!Cypress.env('REJECTED_EMAIL') || !Cypress.env('REJECTED_PASSWORD')) this.skip();
    signIn('REJECTED');
    cy.contains('h1', 'Your request was rejected').should('be.visible');
    cy.contains('button', /^Check status$/).should('be.enabled').click();
    cy.contains('h1', 'Your request was rejected').should('be.visible');
    cy.contains('h1', 'Awaiting Admin Approval').should('not.exist');
    cy.contains('button', /^Sign out$/).should('be.visible').and('be.enabled');
  });

  it('(5.0.9 AT1 failure, AT2 success) does not label a rejected account as pending', function () {
    if (!Cypress.env('REJECTED_EMAIL') || !Cypress.env('REJECTED_PASSWORD')) this.skip();
    signIn('REJECTED');
    cy.contains('h1', 'Your request was rejected').should('be.visible');
    cy.contains('h1', /Awaiting Admin Approval|waiting for review/).should('not.exist');
    cy.contains("Select Check status now, or sign in again later to see the decision.").should('not.exist');
    cy.contains("You'll receive an email notification").should('not.exist');
  });

  it('(5.0.9 AT2 failure) does not label a pending account as rejected', () => {
    signIn('UNAPPROVED');
    cy.contains('h1', 'Awaiting Admin Approval').should('be.visible');
    cy.contains('h1', 'Your request was rejected').should('not.exist');
  });

  it('(5.0.9 AT3 success, AT6 success) admits an approved signed-in account', () => {
    signIn('STEWARD');
    cy.location('pathname').should('eq', '/v2/sites');
    cy.request('/api/v1/me').its('status').should('eq', 200);
    cy.contains('h1', /Awaiting Admin Approval|Your request was rejected/).should('not.exist');
  });

  it('(5.0.9 AT3 failure, AT7 failure) refuses protected data to a pending applicant', () => {
    signIn('UNAPPROVED');
    cy.contains('h1', 'Awaiting Admin Approval').should('be.visible');
    cy.request({ url: '/api/v1/sites', failOnStatusCode: false }).its('status').should('eq', 403);
  });

  it('(5.0.9 AT5 success) shows status controls without administrator review fields', () => {
    signIn('UNAPPROVED');
    cy.contains('h1', 'Awaiting Admin Approval').should('be.visible');
    cy.contains('button', /^Check status$/).should('be.enabled');
    cy.get('body').should('not.contain.text', 'decided_by').and('not.contain.text', 'decided_at');
    cy.contains(/Decision by|Reviewed by|Rejection reason/).should('not.exist');
  });

  describe('Applicant database permissions', () => {
    before(requireLocalSeed);

    for (const account of ['STATUS_PENDING', 'STATUS_REJECTED'] as const) {
      it(`(5.0.9 AT4 success and failure) keeps ${account} isolated from the other seeded request`, () => {
        const other = account === 'STATUS_PENDING' ? 'STATUS_REJECTED' : 'STATUS_PENDING';
        const expectedStatus = account === 'STATUS_PENDING' ? 'pending' : 'rejected';
        const heading = account === 'STATUS_PENDING' ? 'Awaiting Admin Approval' : 'Your request was rejected';
        const otherId = Cypress.env(`${other}_USER_ID`);
        expect(otherId, 'second seeded applicant ID').to.be.a('string');
        signIn(account).then((session) => {
          expect(otherId).not.to.eq(session.user.id);
          const request = {
            url: `${Cypress.env('SUPABASE_URL')}/rest/v1/access_requests`,
            headers: { apikey: Cypress.env('SUPABASE_ANON_KEY'), Authorization: `Bearer ${session.access_token}` },
            log: false,
          };
          cy.request({ ...request, qs: { select: 'user_id,status', user_id: `eq.${session.user.id}` } })
            .its('body').should('deep.equal', [{ user_id: session.user.id, status: expectedStatus }]);
          cy.request({ ...request, qs: { select: 'user_id,status', user_id: `eq.${otherId}` } })
            .its('body').should('deep.equal', []);
        });
        cy.contains('h1', heading).should('be.visible');
        cy.visit(`/sites?user_id=${encodeURIComponent(otherId)}&status=${other === 'STATUS_PENDING' ? 'pending' : 'rejected'}`);
        cy.contains('h1', heading).should('be.visible');
        cy.contains('button', /^Check status$/).click();
        cy.contains('h1', heading).should('be.visible');
        cy.contains('h1', other === 'STATUS_PENDING' ? 'Awaiting Admin Approval' : 'Your request was rejected').should('not.exist');
      });
    }

    it('(5.0.9 AT5 failure) refuses private decision columns even with a signed-in applicant token', () => {
      signIn('UNAPPROVED').then((session) => {
        cy.request({
          url: `${Cypress.env('SUPABASE_URL')}/rest/v1/access_requests`,
          qs: { select: 'decided_by,decided_at' },
          headers: { apikey: Cypress.env('SUPABASE_ANON_KEY'), Authorization: `Bearer ${session.access_token}` },
          log: false,
          failOnStatusCode: false,
        }).its('status').should('eq', 403);
      });
    });
  });

  it('(5.0.9 AT6 failure) sends a signed-out visitor to login without request data', () => {
    cy.visit('/access-request?user_id=00000000-0000-4000-8000-000000000001');
    cy.location('pathname').should('eq', '/login');
    cy.contains('h1', /Your request|Awaiting Admin Approval/).should('not.exist');
    cy.request({ url: '/api/v1/me', followRedirect: false, failOnStatusCode: false }).then((response) => {
      expect(response.status).to.be.within(300, 399);
      expect(new URL(String(response.headers.location), Cypress.config('baseUrl')!).pathname).to.eq('/login');
    });
  });

  it('(5.0.9 AT6 success and failure) removes access to status after sign-out', () => {
    signIn('UNAPPROVED');
    cy.contains('h1', 'Awaiting Admin Approval').should('be.visible');
    cy.contains('button', /^Sign out$/).click();
    cy.location('pathname').should('eq', '/login');
    cy.visit('/sites');
    cy.location('pathname').should('eq', '/login');
    cy.contains('button', /^Check status$/).should('not.exist');
  });

  it('(5.0.9 AT7 success) sends an existing approved user past onboarding and terms', () => {
    signIn('STEWARD');
    cy.location('pathname').should('eq', '/v2/sites');
    cy.visit('/access-request');
    cy.location('pathname').should('eq', '/v2/sites');
    cy.contains('h1', 'Request access').should('not.exist');
    cy.contains('button', 'Send access request').should('not.exist');
    cy.get('input[type="checkbox"][name*="term"]').should('not.exist');
  });
});
