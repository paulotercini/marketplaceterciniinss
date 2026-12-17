// F1349 · dica estilizada no lugar da dica nativa do title (Paulo, 17.12.2026): aparece ao passar o mouse, some ao sair
// ou com Esc, e o title volta ao elemento. No celular não há dica. Uso: node f1349.js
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
      if (rota.request().method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1]; return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
    await p.waitForSelector("#app.logado"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.waitForTimeout(500);
    const alvo = await p.evaluate(() => { const a = [...document.querySelectorAll("[title]")].find(e => { const r = e.getBoundingClientRect();
        return r.width > 8 && r.height > 8 && r.top > 0 && r.bottom < innerHeight && e.getAttribute("title").trim(); });
      if (!a) return null; a.id = a.id || "alvo-dica"; return { id: a.id, t: a.getAttribute("title").trim() }; });
    ok(!!alvo, `${larg}: há botão com dica na tela`);
    if (!alvo) { await ctx.close(); continue; }
    if (larg > 500) await p.hover("#" + alvo.id); else await p.evaluate(id => document.getElementById(id).dispatchEvent(new MouseEvent("mouseover", { bubbles: true })), alvo.id);
    await p.waitForTimeout(650);
    const v = await p.evaluate(id => { const d = document.getElementById("dica"), a = document.getElementById(id);
      return { on: !!d && d.classList.contains("on") && getComputedStyle(d).opacity === "1", txt: d && d.textContent, semTitle: !a.hasAttribute("title"),
        desc: a.getAttribute("aria-describedby"), dentro: !!d && d.getBoundingClientRect().left >= 0 && d.getBoundingClientRect().right <= innerWidth }; }, alvo.id);
    if (larg > 500) {
      ok(v.on && v.txt === alvo.t && v.dentro, `${larg}: dica visível com o texto do title ("${alvo.t}")`);
      ok(v.semTitle && v.desc === "dica", `${larg}: sem dica nativa por cima e ligada por aria-describedby`);
      await p.keyboard.press("Escape"); await p.waitForTimeout(200);
      const f = await p.evaluate(id => ({ off: !document.getElementById("dica").classList.contains("on"), t: document.getElementById(id).getAttribute("title") }), alvo.id);
      ok(f.off && f.t === alvo.t, `${larg}: Esc esconde a dica e devolve o title`);
    } else ok(!v.on && !v.semTitle, `${larg}: celular sem dica e com o title intacto`);
    await ctx.close();
  }
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})();
