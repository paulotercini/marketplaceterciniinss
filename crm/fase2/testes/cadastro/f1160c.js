// F1160c · botão Antecipar/Não antecipar da ficha grava clientes.campos.nao_antecipar e alterna
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent('<html><body></body></html>');
  const js = fs.readFileSync(path.join(__dirname, '../../src/js/41-agenda.js'), 'utf8');
  const r = await p.evaluate((js) => {
    const out = {};
    const c = { id: 'c1', campos: {} };
    window.D = { cliPorId: new Map([['c1', c]]) };
    window.aviso = () => {}; window.render = () => {};
    window.gravarCamposBalcao = async (cl, f) => { cl.campos = f({ ...(cl.campos || {}) }); };
    const s = document.createElement('script');
    s.textContent = js.match(/function botaoNaoAntecipar[\s\S]*?\nasync function alternarNaoAntecipar[\s\S]*?\n}\n/)[0];
    document.body.appendChild(s);
    out.antes = botaoNaoAntecipar(c);
    return alternarNaoAntecipar('c1').then(() => { out.depois = botaoNaoAntecipar(c); out.campo = c.campos.nao_antecipar;
      return alternarNaoAntecipar('c1'); }).then(() => { out.volta = 'nao_antecipar' in c.campos; return out; });
  }, js);
  const ok = (n, v) => { if (!v) { console.error('FALHA', n); process.exitCode = 1; } else console.log('ok', n); };
  ok('começa oferecendo', r.antes.includes('>Antecipar<') && r.antes.includes('aria-pressed="false"'));
  ok('marca não antecipar', r.campo === true && r.depois.includes('Não antecipar'));
  ok('desmarca e apaga o campo', r.volta === false);
  await b.close();
})();
