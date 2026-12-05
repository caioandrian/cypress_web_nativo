/// <reference types="cypress" />
// Aba Cypress: renderiza o relatório a partir de report/results.json (mockado aqui).

describe('Relatório', () => {
  it('renderiza totais e casos do relatório', () => {
    cy.caso('Abrir a aba Cypress com relatório mockado (1 passou, 1 falhou)', 'Status FALHOU, totais corretos e 2 casos listados');
    cy.intercept('GET', '**/report/results.json', { fixture: 'demo/report-exemplo.json' }).as('report');
    cy.visitDemo();
    cy.abrirAba('cypress');
    cy.wait('@report');
    cy.getByData('report-status').should('have.text', 'FALHOU');
    cy.getByData('report-total').should('have.text', '2');
    cy.getByData('report-passed').should('have.text', '1');
    cy.getByData('report-failed').should('have.text', '1');
    cy.getByData('report-case').should('have.length', 2);
    cy.getByData('event-log-panel').should('not.be.visible');
  });

  it('mostra aviso quando não há relatório e recarrega', () => {
    cy.caso('report/results.json inexistente (404) e depois disponível', 'Aviso "Nenhum relatório encontrado"; após recarregar, relatório exibido');
    cy.intercept('GET', '**/report/results.json', { statusCode: 404 }).as('report404');
    cy.visitDemo();
    cy.abrirAba('cypress');
    cy.wait('@report404');
    cy.getByData('report-empty').should('be.visible');
    cy.intercept('GET', '**/report/results.json', { fixture: 'demo/report-exemplo.json' }).as('report');
    cy.getByData('reload-report').click();
    cy.wait('@report');
    cy.getByData('report-case').should('have.length', 2);
  });
});
