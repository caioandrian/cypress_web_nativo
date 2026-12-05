// "API" REST mock: os dados iniciais vêm de app/api/*.json via fetch.
// Nos testes Cypress esses endpoints são interceptados (cy.intercept) para simular
// sucesso, lista vazia, erro 500 e lentidão.
const Api = {
  async get(resource) {
    const res = await fetch(`api/${resource}.json`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`GET api/${resource}.json → HTTP ${res.status}`);
    return res.json();
  },

  // Carrega o seed a partir da API. Retorna null se o estado já existe no localStorage.
  async bootstrap() {
    if (Store.has()) return null;
    const [products, accounts, posts] = await Promise.all([this.get('products'), this.get('accounts'), this.get('posts')]);
    if (!Array.isArray(products) || !Array.isArray(posts) || typeof accounts !== 'object') {
      throw new Error('Resposta da API em formato inesperado');
    }
    Store.init({ products, accounts, posts });
    return { products, accounts, posts };
  },
};
