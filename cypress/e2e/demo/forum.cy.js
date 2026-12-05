/// <reference types="cypress" />
// Fórum: posts vindos da API (mockável), notificações e likes.

describe('Fórum', () => {
  it('publica um novo tópico', () => {
    cy.caso('Publicar o tópico "Dúvida sobre Cypress" como Carla', 'Tópico aparece na lista com autor Carla');
    cy.visitDemo('/#forum');
    cy.getByData('forum-author').select('Carla');
    cy.getByData('post-title').type('Dúvida sobre Cypress');
    cy.getByData('new-post-btn').click();
    cy.contains('[data-test^="post-title-"]', 'Dúvida sobre Cypress')
      .parents('[data-test^="post-"]').find('[data-test^="post-author-"]').should('have.text', 'por Carla');
    cy.getByData('post-title').should('have.value', '');
  });

  it('notifica a Ana quando outra pessoa responde o post dela', () => {
    cy.caso('Bruno responde o post da Ana', 'Resposta listada e badge de notificações = 1');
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
    cy.caso('Ana responde o próprio post', 'Resposta listada e nenhuma notificação');
    cy.visitDemo('/#forum', { posts: 'posts-do-bruno.json' });
    cy.getByData('forum-author').select('Ana');
    cy.getByData('reply-input-t1').type('Atualizando');
    cy.getByData('reply-btn-t1').click();
    cy.getByData('replies-t1').should('contain', 'Ana: Atualizando');
    cy.get('[data-test="log-row"][data-event="NotificationSkipped"]').should('exist');
    cy.getByData('notif-badge').should('have.text', '0');
  });

  it('curte e descurte um post', () => {
    cy.caso('Clicar duas vezes no like do post do Bruno (2 likes)', '3 likes após o 1º clique e 2 após o 2º');
    cy.visitDemo('/#forum', { posts: 'posts-do-bruno.json' });
    cy.getByData('like-t2').click();
    cy.getByData('like-t2').should('have.attr', 'aria-pressed', 'true').and('contain', '3');
    cy.getByData('like-t2').click();
    cy.getByData('like-t2').should('have.attr', 'aria-pressed', 'false').and('contain', '2');
  });
});

describe('Fórum — eventos', () => {
  beforeEach(() => cy.visitDemo('/#forum'));

  it('cliques rápidos em "curtir" terminam com a contagem correta', () => {
    cy.caso('O usuário clica 3 vezes seguidas no botão de curtir (curtir, descurtir, curtir)', 'O tópico termina curtido, com exatamente 1 curtida');
    cy.getByData('like-t1').click();
    cy.getByData('like-t1').click();
    cy.getByData('like-t1').click();
    cy.aguardarEvento('LikeToggled', { count: 3 });
    cy.getByData('like-t1').should('have.text', '❤ 1').and('have.attr', 'aria-pressed', 'true');
  });

  it('aviso "está digitando..." aparece e desaparece sozinho', () => {
    cy.caso('Carla começa a digitar uma resposta em outro computador', 'Aparece "Carla está digitando..." e o aviso some sozinho poucos segundos depois que ela para');
    cy.publicarEvento('UserTyping', { user: 'Carla' });
    cy.getByData('typing').should('have.text', 'Carla está digitando...');
    cy.getByData('typing', { timeout: 5000 }).should('not.be.visible');
  });
});
