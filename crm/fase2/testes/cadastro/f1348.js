// F1348 · acabamento das janelas caixa() (Paulo, 17.12.2026): Lançar honorários e Novo contato com rótulo acima do campo,
// campos de 40 px, opção marcada em ficha com a cor do sistema, rodapé à direita com Cancelar branco. Uso: node f1348.js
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
    const ctx = await nav.newContext({ viewport: { width: larg, height: larg > 500 ? 900 : 844 } });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const u = rota.request().url();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (rota.request().method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1]; return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
    await p.waitForSelector("#app.logado"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.waitForTimeout(500);
    await p.evaluate(() => abrirMaisHonorarios()); await p.waitForSelector("#mh-cli");
    const m = await p.evaluate(() => {
      const r = id => document.getElementById(id).getBoundingClientRect(), rot = document.getElementById("mh-cli").closest("label");
      const ficha = document.querySelector('input[name="mh-forma"]:checked').closest("label"), cs = getComputedStyle(ficha);
      const rad = getComputedStyle(document.querySelector('input[name="mh-forma"]:checked'));
      const rod = document.querySelector(".modal-cab>div>.form-linha:last-child"), bts = [...rod.querySelectorAll("button")];
      const cx = document.querySelector(".modal-cx").getBoundingClientRect();
      return { hCli: r("mh-cli").height, hCaso: r("mh-caso").height, hValor: r("mh-valor").height,
        vao: r("mh-cli").top - rot.getBoundingClientRect().top, fichaCor: cs.borderTopColor, sist: getComputedStyle(document.documentElement).getPropertyValue("--p-vermelho-23").trim(),
        radioOculto: rad.opacity === "0", fichaH: ficha.getBoundingClientRect().height,
        rodDir: Math.abs(bts.at(-1).getBoundingClientRect().right - rod.getBoundingClientRect().right) < 2,
        cancelBranco: getComputedStyle(bts[0]).backgroundColor === "rgb(255, 255, 255)", nBts: bts.length,
        sugOculta: getComputedStyle(document.getElementById("mh-sug")).display === "none", cabe: cx.right <= innerWidth && cx.left >= 0 };
    });
    const hex = c => "#" + c.match(/\d+/g).slice(0, 3).map(n => (+n).toString(16).padStart(2, "0")).join("").toUpperCase();
    ok([m.hCli, m.hCaso, m.hValor].every(h => Math.abs(h - (larg < 700 ? 44 : 32)) < 0.6), `${larg}: campos na medida única, F1473 (${m.hCli}/${m.hCaso}/${m.hValor})`);
    ok(m.vao >= 20 && m.vao <= 28, `${larg}: rótulo acima do campo com espaço (${m.vao.toFixed(1)} px)`);
    ok(hex(m.fichaCor) === m.sist.toUpperCase(), `${larg}: ficha marcada na cor do sistema (${hex(m.fichaCor)})`);
    ok(m.radioOculto && m.fichaH >= 32, `${larg}: bolinha fora da vista e ficha de ${m.fichaH} px`);
    ok(m.rodDir && m.nBts === 2 && m.cancelBranco, `${larg}: rodapé à direita com Cancelar branco e Lançar`);
    ok(m.sugOculta && m.cabe, `${larg}: sugestões vazias recolhidas e janela dentro da tela`);
    await p.evaluate(() => novoContato()); await p.waitForSelector("#ct-nome");
    const c = await p.evaluate(() => { const n = document.getElementById("ct-nome"), cat = document.getElementById("ct-cat");
      return { col: getComputedStyle(n.closest("label")).flexDirection, h: cat.getBoundingClientRect().height,
        abaixo: cat.getBoundingClientRect().top > cat.closest("label").getBoundingClientRect().top + 14 }; });
    ok(c.col === "column" && c.abaixo && c.h >= 31.5, `${larg}: Novo contato com rótulo acima do campo`);
    await ctx.close();
  }
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})();
