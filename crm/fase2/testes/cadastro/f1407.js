// F1407 · Agenda: dois cliques (computador) ou dois toques (celular) no atendimento abrem a ficha; um clique segue com o menu.
// Dados fictícios; Code.gs de verdade com dublês do Google (agendagas.js).
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, CLI_CHEIO } = require("./fixturas");
const { criarAgenda, quartas } = require("./agendagas");
const SUPA = "https://ficticio.supabase.co", URL_AG = "https://script.google.com/macros/s/TESTE/exec";
FIX.config_app = [...(FIX.config_app || []), { chave: "agenda_url", valor: URL_AG }];
const g = criarAgenda({ "t-adm": { nome: "Paulo", papel: "admin" } }, { aberta: true });
const q = quartas(2)[1];   // a quarta seguinte, sem horário já passado
g.evento(q, "14:00", "14:45", "001 - Aurélia Ficta de Souza - Não confirmado");
(async () => {
  const s = http.createServer((qq, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(); const ok = [];
  for (const [nome, op] of [["computador", { viewport: { width: 1440, height: 1000 } }], ["celular", devices["iPhone 13"]]]) {
    const ctx = await nav.newContext(op);
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_agenda_token", "t-adm"); }, [SUPA, SESSAO]);
    await ctx.route(URL_AG, r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(g.chamar(r.request().postData())) }));
    await ctx.route(SUPA + "/**", r => { const u = r.request().url();
      if (/\/auth\/v1\//.test(u)) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (r.request().method() !== "GET") return r.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    const p = await ctx.newPage(); const er = []; p.on("pageerror", e => er.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/`);
    await p.waitForSelector("#app.logado");
    await p.waitForFunction(() => typeof D !== "undefined" && D._completo);
    await p.evaluate(() => { window._fichas = []; const o = abrirFicha; abrirFicha = id => { window._fichas.push(id); }; irPara("agendaq"); });
    await p.evaluate(d => { agq.sel = d; agq.prof = "paulo"; agq.aba = "paulo"; }, q);
    await p.waitForFunction(() => agq.disp !== null, null, { timeout: 8000 });
    await p.evaluate(d => { agq.sel = d; pintarAgenda(); }, q);
    const ev = p.locator("[data-aqev]").first(); await ev.waitFor({ timeout: 8000 });
    await ev.click(); await p.waitForTimeout(500);
    const menu = await p.locator(".aq-menu").count(), f1 = await p.evaluate(() => window._fichas.length);
    ok.push([`${nome}: um clique abre o menu e não a ficha`, menu === 1 && f1 === 0]);
    await p.waitForTimeout(500);
    await ev.click(); await ev.click(); await p.waitForTimeout(300);
    const f2 = await p.evaluate(() => window._fichas), menu2 = await p.locator(".aq-menu").count();
    ok.push([`${nome}: dois ${nome === "celular" ? "toques" : "cliques"} abrem a ficha do cliente e fecham o menu`, f2.length === 1 && f2[0] === CLI_CHEIO && menu2 === 0]);
    ok.push([`${nome}: sem erro de página`, !er.length]);
    await ctx.close();
  }
  ok.forEach(([n, v]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n));
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.log("FALHOU: " + e.message); process.exit(1); });
