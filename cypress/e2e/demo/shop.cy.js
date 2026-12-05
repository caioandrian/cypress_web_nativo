/// <reference types="cypress" />
// Loja: carrinho e checkout coreografado por eventos, com produtos vindos da API (mockável).

describe('Loja', () => {
  it('adiciona produtos ao carrinho e atualiza o contador', () => {
    cy.caso('Adicionar duas camisetas e um boné ao carrinho', 'Contador = 3 e itens listados no carrinho');
    cy.visitDemo();
    cy.getByData('cart-empty').should('be.visible');
    cy.getByData('add-p1').click().click();
    cy.getByData('add-p3').click();
    cy.getByData('cart-count').should('have.text', '3');
    cy.getByData('cart-item-p1').should('contain', 'Camiseta × 2');
    cy.getByData('cart-item-p3').should('contain', 'Boné × 1');
  });

  it('confirma o pedido e baixa o estoque', () => {
    cy.caso('Finalizar compra de 2 camisetas com estoque disponível', 'Pedido CONFIRMED, estoque de 10 para 8 e carrinho vazio');
    cy.visitDemo();
    cy.getByData('add-p1').click().click();
    cy.getByData('cart-count').should('have.text', '2');
    cy.getByData('checkout-btn').should('be.enabled').click();
    cy.getByData('order-status').should('have.text', 'CONFIRMED');
    cy.getByData('stock-p1').should('have.text', 'Estoque: 8');
    cy.getByData('cart-empty').should('be.visible');
    cy.getByData('checkout-btn').should('be.disabled');
  });

  it('rejeita pedido de produto sem estoque', () => {
    cy.caso('Comprar a caneca, que está com estoque 0', 'Pedido REJECTED com motivo "Estoque indisponível"');
    cy.visitDemo();
    cy.getByData('add-p2').click();
    cy.getByData('cart-count').should('have.text', '1');
    cy.getByData('checkout-btn').click();
    cy.getByData('order-status').should('have.text', 'REJECTED');
    cy.getByData('order').should('contain', 'Estoque indisponível');
  });

  it('recusa pagamento acima de R$ 1000 (produtos mockados)', () => {
    cy.caso('Catálogo mockado com um notebook de R$ 1500 e checkout dele', 'Antifraude recusa: pedido REJECTED por "Pagamento recusado" e estoque devolvido');
    cy.visitDemo('/', { products: 'products-caros.json' });
    cy.getByData('name-p9').should('have.text', 'Notebook');
    cy.getByData('add-p9').click();
    cy.getByData('cart-count').should('have.text', '1');
    cy.getByData('checkout-btn').click();
    cy.getByData('order-status').should('have.text', 'REJECTED');
    cy.getByData('order').should('contain', 'Pagamento recusado');
    cy.getByData('stock-p9').should('have.text', 'Estoque: 5');
  });
});

describe('Loja — eventos', () => {
  it('clique duplo em "Finalizar compra" não gera pedido duplicado', () => {
    cy.caso('O cliente clica duas vezes seguidas, rapidamente, no botão "Finalizar compra"', 'Apenas UM pedido é criado e cobrado');
    cy.visitDemo();
    cy.getByData('add-p3').click();
    cy.getByData('cart-count').should('have.text', '1');
    cy.getByData('checkout-btn').dblclick();
    cy.aguardarEvento('OrderConfirmed');
    cy.eventos('OrderCreated').should('have.length', 1);
    cy.getByData('order').should('have.length', 1);
  });
});
