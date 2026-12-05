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

describe('Resiliência — várias abas', () => {
  it('notificação aparece também em outra aba aberta do navegador', () => {
    cy.caso('Ana está com o fórum aberto em duas abas (a 2ª simulada por um iframe da mesma origem). Carla responde ao tópico dela pela primeira', 'A segunda aba também mostra a notificação e a resposta, sem precisar recarregar');
    cy.visitDemo('/#forum');
    // O Cypress não controla uma 2ª aba: um iframe da mesma página é outro documento da mesma origem
    // e recebe o mesmo evento "storage" que uma aba real receberia.
    cy.document().then((doc) => {
      const frame = doc.createElement('iframe');
      frame.setAttribute('data-test', 'outra-aba');
      frame.style.cssText = 'width:900px;height:600px';
      frame.src = '/#forum';
      doc.body.appendChild(frame);
    });
    const outraAba = (dt) => cy.get('[data-test="outra-aba"]').its('0.contentDocument.body').find(`[data-test="${dt}"]`);
    outraAba('notif-badge').should('have.text', '0');
    cy.getByData('forum-author').select('Carla');
    cy.getByData('reply-input-t1').type('Vi pela outra aba?');
    cy.getByData('reply-btn-t1').click();
    outraAba('notif-badge').should('have.text', '1');
    outraAba('replies-t1').should('contain', 'Vi pela outra aba?');
  });
});
