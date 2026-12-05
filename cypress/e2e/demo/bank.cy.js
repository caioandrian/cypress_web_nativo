/// <reference types="cypress" />
// Banco: transferência como saga de eventos, com saldos vindos da API (mockável).

const transferir = (from, to, valor) => {
  cy.getByData('tx-from').select(from);
  cy.getByData('tx-to').select(to);
  cy.getByData('tx-amount').clear().type(String(valor));
  cy.getByData('transfer-btn').click();
};

describe('Banco', () => {
  beforeEach(() => {
    cy.visitDemo('/#bank');
    cy.getByData('panel-bank').should('be.visible');
  });

  it('transfere entre contas e atualiza os saldos', () => {
    cy.caso('Transferir R$ 200 de Alice para Bob', 'Status COMPLETED, Alice com R$ 800 e Bob com R$ 700');
    transferir('alice', 'bob', 200);
    cy.getByData('transfer-status').should('have.text', 'COMPLETED');
    cy.getByData('bal-alice').should('have.text', 'R$ 800');
    cy.getByData('bal-bob').should('have.text', 'R$ 700');
  });

  it('falha com valor inválido', () => {
    cy.caso('Transferir valor negativo', 'Status FAILED com motivo "Dados inválidos" e saldos inalterados');
    transferir('alice', 'bob', -5);
    cy.getByData('transfer-status').should('have.text', 'FAILED');
    cy.getByData('transfer').should('contain', 'Dados inválidos');
    cy.getByData('bal-alice').should('have.text', 'R$ 1000');
  });
});

describe('Banco com saldos mockados', () => {
  it('falha por saldo insuficiente', () => {
    cy.caso('API retorna Alice com R$ 20; transferir R$ 100', 'Status FAILED com motivo "Saldo insuficiente"');
    cy.visitDemo('/#bank', { accounts: 'accounts-baixo-saldo.json' });
    cy.getByData('bal-alice').should('have.text', 'R$ 20');
    transferir('alice', 'bob', 100);
    cy.getByData('transfer-status').should('have.text', 'FAILED');
    cy.getByData('transfer').should('contain', 'Saldo insuficiente');
    cy.getByData('bal-bob').should('have.text', 'R$ 0');
  });
});
