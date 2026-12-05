// ***********************************************
// This example commands.js shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************
//
//
// -- This is a parent command --
// Cypress.Commands.add('login', (email, password) => { ... })
//
//
// -- This is a child command --
// Cypress.Commands.add('drag', { prevSubject: 'element'}, (subject, options) => { ... })
//
//
// -- This is a dual command --
// Cypress.Commands.add('dismiss', { prevSubject: 'optional'}, (subject, options) => { ... })
//
//
// -- This will overwrite an existing command --
// Cypress.Commands.overwrite('visit', (originalFn, url, options) => { ... })

Cypress.Commands.add('stepNotImplemented', () => { 
  console.log('O step não foi implementado!');
  cy.log('O step não foi implementado!');
});

Cypress.on('uncaught:exception', (err, runnable) => {
  return false;
});

Cypress.Commands.add('acessar_dominio_externo', (site, sent_args = {}) => {
  return cy.origin(site, { args: sent_args }, ({ sent_args }) => {
    cy.visit('/');
  });
});
// ---------------- Demo (app/) ----------------
// Seleciona pelo atributo data-test (padrão de identificadores da página de teste).
Cypress.Commands.add('getByData', (value, options) => cy.get(`[data-test="${value}"]`, options));

// Abre a demo interceptando a API. Cada recurso aceita:
//  - undefined          -> resposta real (app/api/*.json), apenas observada
//  - 'fixture.json'     -> mock com fixture
//  - objeto intercept   -> ex.: { statusCode: 500 } ou { fixture, delay }
Cypress.Commands.add('visitDemo', (path = '/', mocks = {}) => {
  ['products', 'accounts', 'posts'].forEach((r) => {
    const m = mocks[r];
    const reply = m === undefined ? undefined : typeof m === 'string' ? { fixture: `demo/${m}` } : m;
    cy.intercept('GET', `**/api/${r}.json`, reply).as(r);
  });
  cy.visit(path);
  if (!mocks.skipWait) cy.wait(['@products', '@accounts', '@posts']);
});

Cypress.Commands.add('abrirAba', (tab) => {
  cy.getByData(`tab-${tab}`).click();
  cy.getByData(`panel-${tab}`).should('be.visible');
});

// Registra o "o que foi testado / resultado esperado" exibidos na aba Cypress.
Cypress.Commands.add('caso', (testado, esperado) => {
  const title = Cypress.currentTest.titlePath.join(' ');
  cy.task('demo:meta', { title, testado, esperado }, { log: false });
});
