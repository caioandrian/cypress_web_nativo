/// <reference types="cypress" />
// Resiliência: modo offline com fila de eventos e reset do ambiente.

describe('Resiliência', () => {
  it('enfileira eventos offline e processa ao reconectar', () => {
    cy.caso('Ficar offline, adicionar item e voltar online', 'Banner offline, evento QUEUED e contador atualizado só ao reconectar');
    cy.visitDemo();
    cy.window().then((win) => win.__bus.setOffline(true));
    cy.getByData('offline-banner').should('be.visible');
    cy.getByData('add-p1').click();
    cy.get('[data-test="log-row"].st-QUEUED').should('exist');
    cy.getByData('cart-count').should('have.text', '0');
    cy.window().then((win) => win.__bus.setOffline(false));
    cy.getByData('offline-banner').should('not.be.visible');
    cy.getByData('cart-count').should('have.text', '1');
  });

  it('reseta o ambiente para os dados da API', () => {
    cy.caso('Comprar um item e clicar em "Resetar ambiente"', 'Pedidos e log limpos, estoque volta ao valor da API');
    cy.visitDemo();
    cy.getByData('add-p1').click();
    cy.getByData('cart-count').should('have.text', '1'); // evento assíncrono processado
    cy.getByData('checkout-btn').click();
    cy.getByData('order-status').should('have.text', 'CONFIRMED');
    // aguarda os consumidores paralelos terminarem antes de resetar (eventos em voo)
    ['OrderConfirmed', 'EmailQueued', 'PaymentProcessed', 'StockReserved'].forEach((evt) =>
      cy.get(`[data-test="log-row"][data-event="${evt}"]`).should('exist'));
    cy.getByData('reset-btn').click();
    cy.getByData('orders').should('contain', 'Nenhum pedido');
    cy.getByData('stock-p1').should('have.text', 'Estoque: 10');
    cy.getByData('log-row').should('not.exist');
  });
});
