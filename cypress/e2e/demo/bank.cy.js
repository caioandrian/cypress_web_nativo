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

describe('Banco — eventos', () => {
  beforeEach(() => cy.visitDemo('/#bank'));

  it('a mesma transferência enviada duas vezes só é cobrada uma vez', () => {
    cy.caso('Um outro sistema envia por engano o mesmo pedido de transferência de R$ 100 duas vezes', 'O dinheiro sai da conta de Alice apenas uma vez (R$ 900) e a segunda solicitação é ignorada');
    const payload = { transferId: 'tx-dup', from: 'alice', to: 'bob', amount: 100 };
    cy.publicarEvento('TransferRequested', payload, { correlationId: 'tx-dup' });
    cy.publicarEvento('TransferRequested', payload, { correlationId: 'tx-dup' });
    cy.aguardarEvento('TransferCompleted', { correlationId: 'tx-dup' });
    cy.aguardarEvento('TransferIgnored', { correlationId: 'tx-dup' });
    cy.getByData('bal-alice').should('have.text', 'R$ 900');
    cy.getByData('bal-bob').should('have.text', 'R$ 600');
  });

  it('mensagem reentregue pela infraestrutura é descartada', () => {
    cy.caso('A fila de mensagens entrega a mesma mensagem de transferência (R$ 50) duas vezes, situação comum em sistemas distribuídos', 'A cópia repetida é descartada automaticamente e Alice é debitada uma única vez (R$ 950)');
    const payload = { transferId: 'tx-redeliver', from: 'alice', to: 'bob', amount: 50 };
    cy.publicarEvento('TransferRequested', payload).then((evt) =>
      cy.publicarEvento('TransferRequested', payload, { eventId: evt.eventId, correlationId: evt.correlationId }));
    cy.aguardarEvento('TransferRequested', { status: 'DUPLICATE_IGNORED' });
    cy.aguardarEvento('TransferCompleted');
    cy.getByData('bal-alice').should('have.text', 'R$ 950');
    cy.eventos('TransferIgnored').should('have.length', 0);
  });

  it('crédito sem uma transferência correspondente é bloqueado', () => {
    cy.caso('Chega uma mensagem de crédito de R$ 999 para Bob sem que exista uma transferência que a originou (fora de ordem ou fraudulenta)', 'A mensagem é rejeitada e o saldo de Bob continua R$ 500');
    cy.publicarEvento('BalanceDebited', { transferId: 'tx-ghost', to: 'bob', amount: 999 });
    cy.aguardarEvento('EventRejected').its('payload.transferId').should('eq', 'tx-ghost');
    cy.getByData('bal-bob').should('have.text', 'R$ 500');
  });
});
