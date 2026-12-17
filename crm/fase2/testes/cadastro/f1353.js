// F1353 · lista de passos no aviso do Atualizar dossiê (Paulo, 17.12.2026): o passo em curso gira, os feitos ficam
// marcados e o resultado final substitui a lista. Uso: node f1353.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, n) => { if (!c) falhas++; console.log((c ? "PASSOU  " : "FALHOU  ") + n); };
  for (const larg of [1440, 390]) {
    const ctx = await nav.newContext({ viewport: { width: larg, height: larg > 500 ? 900 : 844 }, hasTouch: larg < 500, isMobile: larg < 500 });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const u = rota.request().url();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (/\/functions\/v1\//.test(u)) return new Promise(r => setTimeout(r, 900)).then(() => rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ documentos: 2, campos: {} }) }));
      if (rota.request().method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1]; return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
    await p.waitForSelector("#app.logado"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    const id = await p.evaluate(() => { const c = [...D.cliPorId.values()].find(c => String(c.cpf || "").replace(/\D/g, "").length === 11) || [...D.cliPorId.values()][0];
      c.cpf = "00000000191"; CAD_DO_DOSSIE.forEach(k => { c[k] = null; }); return c.id; });
    await p.evaluate(id => { window._fimDossie = atualizarDossie(id); }, id);
    await p.waitForFunction(() => document.querySelector("#aviso .ps-agora") && document.querySelectorAll("#aviso .ps-lista li")[1].classList.contains("ps-agora"), null, { timeout: 8000 }).catch(() => {});
    const m = await p.evaluate(() => { const li = [...document.querySelectorAll("#aviso .ps-lista li")], a = document.getElementById("aviso"), r = a.getBoundingClientRect();
      return { n: li.length, est: li.map(l => l.className), cur: li.findIndex(l => l.getAttribute("aria-current") === "step"), on: a.classList.contains("on"),
        dentro: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
    ok(m.n === 3 && m.on && m.dentro, `${larg}: aviso mostra a lista de 3 passos dentro da tela`);
    ok(m.est.join() === "ps-feito,ps-agora,ps-falta" && m.cur === 1, `${larg}: 1º feito, 2º em curso (Drive), 3º a fazer (${m.est.join()})`);
    await p.evaluate(() => window._fimDossie);
    const f = await p.evaluate(() => ({ lista: !!document.querySelector("#aviso .ps-lista"), t: document.getElementById("aviso").textContent }));
    ok(!f.lista && /Pasta do Drive lida: 2 documentos/.test(f.t), `${larg}: ao terminar, o resultado substitui a lista ("${f.t}")`);
    await ctx.close();
  }
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})();
