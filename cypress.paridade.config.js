// Configuração do comparativo de desempenho (suíte de paridade com Playwright e Robot).
// A página (robot_framework/app) precisa estar servida em http://localhost:5173.
// Rodar: npx cypress run -C cypress.paridade.config.js --browser chrome
const { defineConfig } = require('cypress')

module.exports = defineConfig({
  viewportWidth: 1280,
  viewportHeight: 720,
  defaultCommandTimeout: 4000,
  video: false,
  screenshotOnRunFailure: false,
  retries: 0,
  reporter: 'spec',
  e2e: {
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/paridade/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
  },
})
