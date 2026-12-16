// F1335 · pontas da pílula: texto na ponta = preenchimento escrito + 0,1073 × altura; ícone na ponta concêntrico, (altura − ícone) / 2.
// Mede as pílulas visíveis em 1440 e 390 px e confere as corrigidas. Uso: node f1335.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const VISTAS = ["meudia","planejado","importante","clientes","whatsapp","agendaq","agenda","calendario","novidades","mencoes","checagem","contribuicoes","portais","config","periciasaviso","dashboard","rotinas","recebimentos","direito","claude","extensoes"];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(); const saida = [];
  for (const larg of [1440, 390]) {
    const ctx = await nav.newContext({ viewport: { width: larg, height: larg > 500 ? 900 : 844 } });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const u = rota.request().url();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (rota.request().method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1]; let c = FIX[t] || []; const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
      if (f) c = c.filter(x => x.cliente_id === f[1]); return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(c) }); });
    const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
    await p.waitForSelector("#app.logado");
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    const telas = [...VISTAS.map(v => ["v:" + v, v]), ["ficha", null]];
    for (const [nome, v] of telas) {
      try {
        if (v) await p.evaluate(v => irPara(v), v); else await p.evaluate(() => abrirFicha(D.clientes ? D.clientes[0].id : [...D.cliPorId.keys()][0]));
        await p.waitForTimeout(500);
        const m = await p.evaluate(() => {
          const out = [];
          for (const el of document.querySelectorAll("body *")) {
            const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 14 || r.height > 64) continue;
            const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") continue;
            const rad = parseFloat(cs.borderTopLeftRadius); const h = r.height;
            if (!(rad >= h / 2 - 0.5) || r.width < h * 1.3 || !(el.textContent||"").trim() || el.closest("svg")) continue;            // só pílulas com conteúdo (não círculo)
            const pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight);
            const filhos = [...el.childNodes].filter(n => n.nodeType === 1 ? (getComputedStyle(n).display !== "none" && !n.classList.contains("sr-only")) : n.textContent.trim());
            const ponta = n => !n ? "?" : n.nodeType === 3 ? (/^\p{Extended_Pictographic}/u.test(n.textContent.trim()) ? "icone" : "texto")
              : (/^(svg|img|i)$/i.test(n.tagName) || n.classList.contains("ic") || /ico/.test(n.className) ? "icone" : (/^\p{Extended_Pictographic}/u.test(n.textContent.trim()) ? "icone" : "texto"));
            const ini = ponta(filhos[0]), fim = ponta(filhos[filhos.length - 1]);
            let icW = 0; if (ini === "icone" && filhos[0].nodeType === 1) icW = filhos[0].getBoundingClientRect().width;
            const sel = el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "");
            out.push({ sel, txt: (el.textContent || "").trim().slice(0, 24), h: +h.toFixed(1), w: +r.width.toFixed(1), rad: Math.min(rad, h / 2), pl, pr, ini, fim, icW: +icW.toFixed(1), fonte: parseFloat(cs.fontSize) });
          }
          return out;
        });
        m.forEach(x => saida.push({ larg, tela: nome, ...x }));
      } catch (e) { saida.push({ larg, tela: nome, erro: String(e.message).slice(0, 120) }); console.log("erro em", nome, String(e.message).slice(0, 120)); }
    }
    await ctx.close();
  }
  const K = 0.1073, ok = [], conf = (n, v) => ok.push([n, !!v]);
  const ESC = { "zl-chip": h => h > 30 ? 14 : 10, "fchip": () => 12, "jn-tudo": () => 12, "chip-f": () => 12, "btn-rap": () => 14, "priv": () => 6 };
  for (const [cl, p] of Object.entries(ESC)) {
    const xs = saida.filter(x => (x.sel || "").split(".").slice(1).includes(cl));
    conf(`texto na ponta de .${cl}: escrito + 0,1073 × altura (${xs.length} medidos)`, xs.length && xs.every(x => Math.abs(x.pr - p(x.h) - K * x.h) < 0.6 && Math.abs(x.pl - p(x.h) - K * x.h) < 0.6));
  }
  const ic = saida.filter(x => x.ini === "icone" && x.icW && /zag-pilula|cal-leg/.test(x.sel));
  conf(`ícone na ponta concêntrico com a curva (${ic.length} medidos)`, ic.length && ic.every(x => Math.abs(x.pl + 1 - (x.h - x.icW) / 2) < 0.6));
  for (const [n, v] of ok) console.log((v ? "ok   " : "FALHA") + "  " + n);
  const f = ok.filter(x => !x[1]).length; console.log(`${ok.length - f}/${ok.length} passaram`);
  await nav.close(); s.close(); process.exit(f ? 1 : 0);
})();
