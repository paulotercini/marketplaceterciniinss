// F1620 · botões das janelas: escolha sem botão já preenchido, Cancelar com o estilo da casa e seletor dentro da janela.
// Dados fictícios. Uso: node rodar.js f1620
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
let falhas = 0;
const conf = (nome, ok, d = "") => { if (!ok) falhas++; console.log((ok ? "PASSOU  " : "FALHOU  ") + nome + (ok ? "" : `: ${JSON.stringify(d)}`)); };
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", r => { const u = r.request().url(), t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(/\/auth\/v1\//.test(u) ? SESSAO : FIX[t] || []) }); });
  await ctx.route(/script\.google\.com|fonts\.g/, r => r.abort());
  const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  await p.evaluate(() => { D.colaboradores.push({ id: "x1", nome: "Colega Um", inicial: "U" }, { id: "x2", nome: "Colega Dois", inicial: "D" }); zapAux.setores = [["a", "Atendimento", "#2e7d32"], ["b", "Financeiro", "#8d6e63"]].map(([id, nome, cor]) => ({ id, nome, cor })); transferirConversa(); });
  for (const at of ["data-zt", "data-zts"]) { const f = await p.$$eval(`#modal [${at}]`, bs => bs.map(b => getComputedStyle(b).backgroundColor));
    conf(`transferir (${at}): nenhum botão nasce preenchido`, f.length > 0 && f.every(x => x === "rgb(255, 255, 255)"), f); }

  await p.evaluate(() => caixa(`<h3>Teste</h3>Caso: <select id="t-s"><option>${"Aposentadoria por incapacidade permanente ".repeat(4)}</option></select>
    <div class="ae-fim"><button type="button" class="ae-canc">Cancelar</button><button type="button" class="btn-mini forte">Confirmar</button></div>`));
  const m = await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), cx = r("#modal .modal-cx"), c = getComputedStyle(document.querySelector("#modal .ae-canc"));
    return { passa: r("#t-s").right - cx.right, borda: c.borderTopWidth, fundo: c.backgroundColor, vao: r("#modal .forte").left - r("#modal .ae-canc").right }; });
  conf("seletor com opção longa não passa da janela", m.passa < 0, m);
  conf("Cancelar sem a borda e o fundo do navegador, com espaço até o Confirmar", m.borda === "0px" && m.fundo === "rgba(0, 0, 0, 0)" && m.vao >= 8, m);
  await nav.close(); s.close(); console.log(falhas ? `${falhas} falha(s)` : "tudo certo"); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
