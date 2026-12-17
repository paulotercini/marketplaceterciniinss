// F1353 · menu do botão direito com Mover para… em submenu (Paulo, 17.12.2026, Context Menu da BoardUI): o submenu abre ao lado,
// marca a lista atual, move pelo clique e se percorre pelo teclado. Uso: node f1353.js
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
    await p.evaluate(() => { visao = "fase:inss"; render(); window._movido = null; moverCaso = (k, l) => { window._movido = l; }; });
    await p.waitForTimeout(400);
    const lin = p.locator("[data-cli]").first(), b = await lin.boundingBox();
    await p.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y).closest("[data-cli]");
      el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y })); }, [b.x + Math.min(200, b.width / 2), b.y + b.height / 2]);
    await p.waitForSelector("#menu-mover");
    const m0 = await p.evaluate(() => ({ sub: document.querySelectorAll("#menu-mover > .mm-sub").length, soltos: document.querySelectorAll("#menu-mover > [data-mv]").length,
      oculto: getComputedStyle(document.querySelector("#menu-mover .mm-subm")).display === "none", role: document.getElementById("menu-mover").getAttribute("role") }));
    ok(m0.sub === 1 && m0.soltos === 0 && m0.oculto && m0.role === "menu", `${larg}: Mover para… recolhido em submenu`);
    if (larg > 500) await p.hover("#menu-mover .mm-sub"); else await p.click("#menu-mover .mm-sub");
    await p.waitForTimeout(150);
    const m1 = await p.evaluate(() => { const sm = document.querySelector("#menu-mover .mm-subm"), r = sm.getBoundingClientRect(), pai = document.getElementById("menu-mover").getBoundingClientRect();
      return { vis: getComputedStyle(sm).display === "block", dentro: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1,
        lado: r.left >= pai.right - 1 || r.right <= pai.left + 1, atual: (sm.querySelector(".atual") || {}).textContent || "" }; });
    ok(m1.vis && m1.dentro, `${larg}: submenu visível e dentro da tela`);
    if (larg > 500) ok(m1.lado, `${larg}: submenu ao lado do menu`);
    ok(/INSS/.test(m1.atual), `${larg}: lista atual marcada (${m1.atual.trim()})`);
    await p.click('#menu-mover [data-mv$="Judicial"]');
    const mv = await p.evaluate(() => ({ l: window._movido, fechou: !document.getElementById("menu-mover") }));
    ok(/Judicial/.test(mv.l || "") && mv.fechou, `${larg}: o clique move para a lista e fecha o menu`);
    if (larg > 500) {
      await p.evaluate(() => { const el = document.querySelector("[data-cli]"); menuMover({ preventDefault() {}, clientX: 0, clientY: 0 }, el.dataset.cli, el); });
      await p.waitForTimeout(100);
      const n = await p.evaluate(() => document.querySelectorAll("#menu-mover > .mm-it").length);
      await p.keyboard.press("ArrowUp"); await p.keyboard.press("ArrowRight"); await p.waitForTimeout(100);
      const k = await p.evaluate(() => ({ foco: document.activeElement.closest(".mm-subm") !== null, aberto: document.querySelector(".mm-sub").classList.contains("on") }));
      ok(n > 1 && k.foco && k.aberto, `${larg}: teclado abre o submenu com a seta para a direita`);
      await p.keyboard.press("Escape");
      ok(!(await p.$("#menu-mover")), `${larg}: Esc fecha o menu`);
    }
    await ctx.close();
  }
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})();
