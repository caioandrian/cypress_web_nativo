// Gera app/report/results.json a partir do resultado do `cypress run`,
// consumido pela aba "Cypress" da demo (app/js/report.js).
// Só grava quando a suíte demo completa roda (variável DEMO_REPORT=1, ver `npm run test:demo`).
const fs = require('fs');
const path = require('path');

const OUTPUT = path.join(__dirname, '..', '..', 'app', 'report', 'results.json');
const AREA = { shop: 'Loja', bank: 'Banco', forum: 'Fórum', api: 'API (mock)', resilience: 'Resiliência', 'report-tab': 'Relatório' };
const stripAnsi = (s = '') => s.replace(/\u001b\[[0-9;]*m/g, '');
const meta = new Map(); // título completo -> { testado, esperado }

// Traduz o erro técnico do Cypress em uma frase legível.
function obtainedFromError(msg) {
  if (!msg) return 'O teste foi interrompido sem detalhes de erro.';
  msg = stripAnsi(msg);
  const exp = msg.match(/expected (.+?) to (?:have|be|contain|equal|include)(.*?)(?:,|$)/m);
  if (/Timed out retrying/i.test(msg) && exp) return `A tela não chegou ao estado esperado dentro do tempo limite: ${exp[0].trim()}.`;
  if (/never found it|Expected to find element/i.test(msg)) return 'O elemento esperado não apareceu na tela.';
  if (/Timed out/i.test(msg)) return 'O sistema não reagiu dentro do tempo limite (o evento ou a mudança na tela não aconteceu).';
  return msg.split('\n')[0];
}

function register(on) {
  on('task', {
    'demo:meta'({ title, testado, esperado }) {
      meta.set(title, { testado, esperado });
      return null;
    },
  });
}

function write(results) {
  if (process.env.DEMO_REPORT !== '1' || !results || !results.runs) return;
  const tests = results.runs.flatMap((run) => {
    const file = path.basename(run.spec.relative).replace('.cy.js', '');
    return run.tests.map((t) => {
      const full = t.title.join(' ');
      const attempts = t.attempts || [];
      const status = t.state === 'passed' ? (attempts.length > 1 ? 'flaky' : 'passed') : t.state === 'failed' ? 'failed' : 'skipped';
      const passed = status === 'passed' || status === 'flaky';
      const duration = t.duration ?? attempts.reduce((n, a) => n + (a.duration || 0), 0);
      const m = meta.get(full) || {};
      return {
        area: AREA[file] || file,
        file: run.spec.relative.split(path.sep).join('/'),
        suite: t.title.slice(0, -1).join(' › '),
        title: t.title[t.title.length - 1],
        status,
        duration,
        retries: Math.max(0, attempts.length - 1),
        tested: m.testado || '—',
        expected: m.esperado || '—',
        obtained: passed
          ? `Comportamento conforme o esperado (${(duration / 1000).toFixed(1)}s).`
          : status === 'skipped' ? 'Teste não executado.' : obtainedFromError(t.displayError),
        technicalError: t.displayError ? stripAnsi(t.displayError).slice(0, 2000) : null,
      };
    });
  });
  const count = (s) => tests.filter((t) => t.status === s).length;
  const report = {
    tool: 'cypress',
    generatedAt: new Date().toISOString(),
    status: count('failed') === 0 ? 'passed' : 'failed',
    duration: results.totalDuration,
    browser: `${results.browserName} ${results.browserVersion}`,
    cypressVersion: results.cypressVersion,
    totals: { total: tests.length, passed: count('passed'), failed: count('failed'), skipped: count('skipped'), flaky: count('flaky') },
    tests,
  };
  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, JSON.stringify(report, null, 2));
  console.log(`\n[demo-report] app/report/results.json atualizado (${report.totals.passed}/${report.totals.total} passaram)`);
}

module.exports = { register, write };
