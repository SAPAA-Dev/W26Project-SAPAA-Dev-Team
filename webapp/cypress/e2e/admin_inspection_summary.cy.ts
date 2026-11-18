/// <reference types="cypress" />

import { requireLocalSeed, signInWithLocalSeed } from '../support/organizationSites';

function expectCount(caption: string, category: string, count: number) {
  cy.contains('caption', caption).closest('table').contains('tbody th', category)
    .closest('tr').find('td').should('have.text', String(count));
}

beforeEach(() => {
  cy.viewport(1280, 1000);
  cy.on("window:before:load", (window) => {
    const getItem = window.Storage.prototype.getItem;
    window.Storage.prototype.getItem = function (key: string) {
      return key.startsWith("sapaa_tutorial_") ? "true" : getItem.call(this, key);
    };
  });

  signInWithLocalSeed();
  cy.visit("/admin/dashboard");
});

describe("Admin active SIR summary (US 7.0.3)", () => {
  before(requireLocalSeed);

  it("(7.0.3 AT1) shows all required active SIR groups", () => {
    cy.contains("h2", "Active SIR Overview").should("be.visible");
    cy.contains("Total Reports").should("be.visible");
    cy.contains("Active, unarchived SIRs").should("be.visible");
    cy.contains("Last Record").should("be.visible");
    cy.contains("Active SIR Naturalness Distribution").should("be.visible");
    cy.contains("Top 5 Sites by Active SIRs").should("be.visible");
    cy.contains("h2", "Active SIR Summary").should("be.visible");
    cy.contains("Active SIRs by Site").should("be.visible");
    cy.contains("Active SIRs by Steward Name").should("be.visible");
    cy.contains("Active SIRs by Q42 Visit Reason").should("be.visible");
    cy.contains("Active SIR Q31 Naturalness Spread").should("be.visible");
    expectCount('Active SIR counts by Site', 'Quackberry Duck Park', 51);
    expectCount('Active SIR counts by steward name', 'Donald Quack', 1);
    expectCount('Active SIR counts by Q42 visit reason', 'Routine monitoring', 14);
  });

  it("(7.0.3 AT2) includes the seeded reports on both date boundaries", () => {
    cy.get('[data-testid="active-sir-total"]').should(($total) => {
      expect(Number($total.text())).to.be.greaterThan(3);
    });

    // The SQL seed puts one Quackberry report on each of its 51 consecutive days.
    cy.get('[data-testid="last-active-sir"] time').invoke("attr", "datetime").then((lastDate) => {
      if (!lastDate) throw new Error("The seed must have a latest inspection date.");
      const firstDate = new Date(`${lastDate}T00:00:00Z`);
      firstDate.setUTCDate(firstDate.getUTCDate() - 2);
      cy.get("#sir-summary-from-date").type(firstDate.toISOString().slice(0, 10));
      cy.get("#sir-summary-to-date").type(lastDate);
    });
    cy.contains("button", "Apply date range").click();

    cy.get('[data-testid="active-sir-total"]').should("have.text", "3");
    cy.get('[data-testid="active-site-total"]').should("have.text", "1");
    expectCount('Active SIR counts by Site', 'Quackberry Duck Park', 3);
    expectCount('Active SIR counts by steward name', 'Donald Quack', 1);
    expectCount('Active SIR counts by steward name', 'Duck Norris', 1);
    expectCount('Active SIR counts by Q42 visit reason', 'Routine monitoring', 1);
    expectCount('Active SIR counts by Q42 visit reason', 'Wildlife survey', 1);
    expectCount('Active SIR Q31 naturalness score counts', 'Excellent', 1);
    cy.get('section[aria-labelledby="active-sir-summary-title"]').should('not.contain.text', 'Sir Quacksalot');
    cy.get('[data-testid="overview-active-records"]').should(($total) => {
      expect(Number($total.text())).to.be.greaterThan(3);
    });
  });

  it("(7.0.3 AT2) keeps the overview when a range has no active SIRs", () => {
    cy.get('[data-testid="active-sir-total"]').should("be.visible");
    cy.get('[data-testid="overview-active-records"]').invoke("text").as("overviewTotal");
    cy.get("#sir-summary-from-date").type("2100-01-01");
    cy.get("#sir-summary-to-date").type("2100-12-31");
    cy.contains("button", "Apply date range").click();

    cy.get('[data-testid="active-sir-total"]').should("have.text", "0");
    cy.contains("No active SIRs match this date range.").should("be.visible");
    cy.get("@overviewTotal").then((total) => {
      cy.get('[data-testid="overview-active-records"]').should("have.text", String(total));
    });
    cy.contains("Top 5 Sites by Active SIRs").should("be.visible");
    cy.contains("Active SIR Naturalness Distribution").should("be.visible");
    cy.contains("button", "Clear dates").click();
    cy.contains("Active SIRs by Site").should("be.visible");
  });

  it("(7.0.3 AT2) keeps the date controls inside the dashboard at a narrow width", () => {
    cy.viewport(640, 800);
    cy.get('[data-testid="active-sir-total"]').should("be.visible");
    cy.get('[data-testid="sir-summary-filter"]').within(() => {
      cy.get("#sir-summary-from-date").should("be.visible");
      cy.get("#sir-summary-to-date").should("be.visible");
      cy.contains("button", "Apply date range").should("be.visible");
      cy.contains("button", "Clear dates").should("be.visible");
    });
    cy.document().then((document) => {
      expect(document.documentElement.scrollWidth).to.be.at.most(640);
    });
  });
});
