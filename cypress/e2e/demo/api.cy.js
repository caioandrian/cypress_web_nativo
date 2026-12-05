/// <reference types="cypress" />
// API mockada com cy.intercept: contrato, lentidão, erro e lista vazia.

describe('API (mock)', () => {
  it('carrega os dados iniciais da API com o contrato esperado', () => {
    cy.caso('Requisições GET de produtos, contas e posts ao abrir a página', 'HTTP 200 e payloads com os campos esperados');
    cy.visitDemo('/', { skipWait: true });
    cy.wait('@products').then(({ request, response }) => {
      expect(request.method).to.eq('GET');
      expect(response.statusCode).to.eq(200);
      expect(response.body).to.be.an('array').and.not.be.empty;
      response.body.forEach((p) => expect(p).to.include.all.keys('id', 'name', 'price', 'stock'));
    });
    cy.wait('@accounts').its('response.body').should('include.all.keys', 'alice', 'bob');
    cy.wait('@posts').its('response.statusCode').should('eq', 200);
    cy.getByData('products').find('[data-test^="product-"]').should('have.length', 3);
  });

  it('exibe estado de carregamento enquanto a API responde', () => {
    cy.caso('API de produtos com atraso de 1,5s', 'Mensagem "Carregando dados da API..." visível e depois some');
    cy.visitDemo('/', { products: { fixture: 'demo/products-caros.json', delay: 1500 }, skipWait: true });
    cy.getByData('api-loading').should('be.visible');
    cy.wait('@products');
    cy.getByData('api-status').should('not.be.visible');
    cy.getByData('product-p9').should('be.visible');
  });

  it('exibe erro quando a API falha e recupera com "Tentar novamente"', () => {
    cy.caso('API de produtos responde HTTP 500; depois volta ao normal', 'Mensagem de erro com botão de retry; após retry os produtos aparecem');
    cy.visitDemo('/', { products: { statusCode: 500, body: { error: 'boom' } }, skipWait: true });
    cy.getByData('api-error').should('contain', 'HTTP 500');
    cy.getByData('products-empty').should('be.visible');
    // req.continue() encerra a cadeia: a requisição vai ao servidor real, ignorando o stub 500 anterior
    cy.intercept('GET', '**/api/products.json', (req) => req.continue()).as('productsOk');
    cy.getByData('retry-api').click();
    cy.wait('@productsOk').its('response.statusCode').should('eq', 200);
    cy.getByData('api-status').should('not.be.visible');
    cy.getByData('product-p1').should('be.visible');
  });

  it('lida com catálogo vazio', () => {
    cy.caso('API de produtos retorna lista vazia', 'Mensagem "Nenhum produto disponível" e checkout desabilitado');
    cy.visitDemo('/', { products: 'lista-vazia.json' });
    cy.getByData('products-empty').should('be.visible');
    cy.getByData('checkout-btn').should('be.disabled');
  });

  it('não chama a API de novo quando o estado já existe (cache local)', () => {
    cy.caso('Recarregar a página após adicionar item ao carrinho', 'Carrinho preservado e nenhuma nova requisição à API');
    cy.visitDemo();
    cy.getByData('add-p1').click();
    cy.getByData('cart-count').should('have.text', '1');
    cy.intercept('GET', '**/api/*.json', cy.spy().as('apiAfterReload'));
    cy.reload();
    cy.getByData('cart-count').should('have.text', '1');
    cy.get('@apiAfterReload').should('not.have.been.called');
  });
});
