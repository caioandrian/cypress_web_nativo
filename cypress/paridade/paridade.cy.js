/// <reference types="cypress" />
// Suíte de PARIDADE: os mesmos 15 cenários, com as mesmas ações e verificações das versões
// Playwright (event-driven-test/paridade) e Robot (robot_framework/teste_demo), rodando contra a
// MESMA página (robot_framework/app servida em http://localhost:5173).
// Usada só no comparativo de desempenho do portfólio (ver cypress.paridade.config.js).

const transferir = (from, to, valor) => {
  cy.getByData('tx-from').select(from);
  cy.getByData('tx-to').select(to);
  cy.getByData('tx-amount').clear().type(String(valor));
  cy.getByData('transfer-btn').click();
};

describe('Loja', () => {
  it('adiciona produtos ao carrinho e atualiza o contador', () => {
    cy.visitDemo();
    cy.getByData('cart-empty').should('be.visible');
    cy.getByData('add-p1').click().click();
    cy.getByData('add-p3').click();
    cy.getByData('cart-count').should('have.text', '3');
    cy.getByData('cart-item-p1').should('contain', 'Camiseta × 2');
    cy.getByData('cart-item-p3').should('contain', 'Boné × 1');
  });

  it('rejeita pedido de produto sem estoque', () => {
    cy.visitDemo();
    cy.getByData('add-p2').click();
    cy.getByData('cart-count').should('have.text', '1');
    cy.getByData('checkout-btn').click();
    cy.getByData('order-status').should('have.text', 'REJECTED');
    cy.getByData('order').should('contain', 'Estoque indisponível');
  });

  it('clique duplo em "Finalizar compra" não gera pedido duplicado', () => {
    cy.visitDemo();
    cy.getByData('add-p3').click();
    cy.getByData('cart-count').should('have.text', '1');
    cy.getByData('checkout-btn').dblclick();
    cy.aguardarEvento('OrderConfirmed');
    cy.eventos('OrderCreated').should('have.length', 1);
    cy.getByData('order').should('have.length', 1);
  });
});

describe('Banco', () => {
  it('transfere entre contas e atualiza os saldos', () => {
    cy.visitDemo('/#bank');
    transferir('alice', 'bob', 200);
    cy.getByData('transfer-status').should('have.text', 'COMPLETED');
    cy.getByData('bal-alice').should('have.text', 'R$ 800');
    cy.getByData('bal-bob').should('have.text', 'R$ 700');
  });

  it('falha por saldo insuficiente', () => {
    cy.visitDemo('/#bank', { accounts: 'accounts-baixo-saldo.json' });
    cy.getByData('bal-alice').should('have.text', 'R$ 20');
    transferir('alice', 'bob', 100);
    cy.getByData('transfer-status').should('have.text', 'FAILED');
    cy.getByData('transfer').should('contain', 'Saldo insuficiente');
    cy.getByData('bal-bob').should('have.text', 'R$ 0');
  });

  it('a mesma transferência enviada duas vezes só é cobrada uma vez', () => {
    cy.visitDemo('/#bank');
    const payload = { transferId: 'tx-dup', from: 'alice', to: 'bob', amount: 100 };
    cy.publicarEvento('TransferRequested', payload, { correlationId: 'tx-dup' });
    cy.publicarEvento('TransferRequested', payload, { correlationId: 'tx-dup' });
    cy.aguardarEvento('TransferCompleted', { correlationId: 'tx-dup' });
    cy.aguardarEvento('TransferIgnored', { correlationId: 'tx-dup' });
    cy.getByData('bal-alice').should('have.text', 'R$ 900');
    cy.getByData('bal-bob').should('have.text', 'R$ 600');
  });

  it('mensagem reentregue pela infraestrutura é descartada', () => {
    cy.visitDemo('/#bank');
    const payload = { transferId: 'tx-redeliver', from: 'alice', to: 'bob', amount: 50 };
    cy.publicarEvento('TransferRequested', payload).then((evt) =>
      cy.publicarEvento('TransferRequested', payload, { eventId: evt.eventId, correlationId: evt.correlationId }));
    cy.aguardarEvento('TransferRequested', { status: 'DUPLICATE_IGNORED' });
    cy.aguardarEvento('TransferCompleted');
    cy.getByData('bal-alice').should('have.text', 'R$ 950');
    cy.eventos('TransferIgnored').should('have.length', 0);
  });

  it('crédito sem uma transferência correspondente é bloqueado', () => {
    cy.visitDemo('/#bank');
    cy.publicarEvento('BalanceDebited', { transferId: 'tx-ghost', to: 'bob', amount: 999 });
    cy.aguardarEvento('EventRejected').its('payload.transferId').should('eq', 'tx-ghost');
    cy.getByData('bal-bob').should('have.text', 'R$ 500');
  });
});

describe('Fórum', () => {
  it('publica um novo tópico', () => {
    cy.visitDemo('/#forum');
    cy.getByData('forum-author').select('Carla');
    cy.getByData('post-title').type('Dúvida sobre Cypress');
    cy.getByData('new-post-btn').click();
    cy.contains('[data-test^="post-title-"]', 'Dúvida sobre Cypress')
      .parents('[data-test^="post-"]').find('[data-test^="post-author-"]').should('have.text', 'por Carla');
    cy.getByData('post-title').should('have.value', '');
  });

  it('notifica a Ana quando outra pessoa responde o post dela', () => {
    cy.visitDemo('/#forum', { posts: 'posts-do-bruno.json' });
    cy.getByData('forum-author').select('Bruno');
    cy.getByData('reply-input-t1').type('Boa!');
    cy.getByData('reply-btn-t1').click();
    cy.getByData('replies-t1').should('contain', 'Bruno: Boa!');
    cy.getByData('notif-badge').should('have.text', '1');
    cy.getByData('read-notifications').click();
    cy.getByData('notif-badge').should('have.text', '0');
  });

  it('não notifica quando a Ana responde o próprio post', () => {
    cy.visitDemo('/#forum', { posts: 'posts-do-bruno.json' });
    cy.getByData('forum-author').select('Ana');
    cy.getByData('reply-input-t1').type('Atualizando');
    cy.getByData('reply-btn-t1').click();
    cy.getByData('replies-t1').should('contain', 'Ana: Atualizando');
    cy.get('[data-test="log-row"][data-event="NotificationSkipped"]').should('exist');
    cy.getByData('notif-badge').should('have.text', '0');
  });

  it('cliques rápidos em "curtir" terminam com a contagem correta', () => {
    cy.visitDemo('/#forum');
    cy.getByData('like-t1').click();
    cy.getByData('like-t1').click();
    cy.getByData('like-t1').click();
    cy.aguardarEvento('LikeToggled', { count: 3 });
    cy.getByData('like-t1').should('have.text', '❤ 1').and('have.attr', 'aria-pressed', 'true');
  });

  it('aviso "está digitando..." aparece e desaparece sozinho', () => {
    cy.visitDemo('/#forum');
    cy.publicarEvento('UserTyping', { user: 'Carla' });
    cy.getByData('typing').should('have.text', 'Carla está digitando...');
    cy.getByData('typing', { timeout: 5000 }).should('not.be.visible');
  });
});

describe('Resiliência', () => {
  it('enfileira eventos offline e processa ao reconectar', () => {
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

  it('notificação aparece também em outra aba aberta do navegador', () => {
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
