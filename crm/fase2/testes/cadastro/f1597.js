// F1597 · botão principal maior e em lugar fixo; Sugestões, + Honorários, Senha e Portais sem o vermelho (Paulo, 30.12.2026).
// Dados fictícios. Uso: node f1597.js [pasta das fotos]
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co", OUT = process.argv[2];
let falhas = 0;
const conf = (nome, ok, d = "") => { if (!ok) falhas++; console.log((ok ? "PASSOU  " : "FALHOU  ") + nome + (ok ? "" : `: ${JSON.stringify(d)}`)); };
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  await Promise.all([1440, 390].map(async larg => {
    const cel = larg < 500, alt = cel ? 48 : 40, onde = cel ? "celular" : "computador", H = cel ? 844 : 900;
    const ctx = await nav.newContext({ viewport: { width: larg, height: H }, isMobile: cel, hasTouch: cel });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_agenda_token", "tok-teste"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const u = rota.request().url();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (rota.request().method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1], f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify((FIX[t] || []).filter(x => !f || x.cliente_id === f[1])) }); });
    await ctx.route(/script\.google\.com|fonts\.g/, r => r.abort());
    const p = await ctx.newPage(), erros = []; p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForSelector("#app.logado");
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    const med = sel => p.evaluate(q => { const e = [...document.querySelectorAll(q)].find(x => x.getClientRects().length && getComputedStyle(x).visibility !== "hidden"); if (!e) return null;
      const b = e.getBoundingClientRect(), v = document.createElement("i"); v.style.color = "var(--azul)"; document.body.append(v); const verm = getComputedStyle(v).color; v.remove();
      return { w: Math.round(b.width), h: Math.round(b.height), y: Math.round(b.top), fim: Math.round(b.bottom), dir: Math.round(innerWidth - b.right), cheio: getComputedStyle(e).backgroundColor === verm }; }, sel);
    const foto = async n => { if (OUT) { await p.waitForTimeout(6000 * (n === "agenda")); await p.screenshot({ path: path.join(OUT, `${onde}-${n}.png`) }); } };
    const principal = (nome, m) => conf(`${onde}: ${nome} é o principal, com ${alt} px e 104 ou mais de largura`, m && m.cheio && m.h === alt && m.w >= 104, m);

    await p.evaluate(() => irPara("agendaq")); await p.waitForTimeout(400);
    const ag = await med(".aq-agendar"); principal("+ Agendar", ag); await foto("agenda");
    if (cel) conf("celular: + Agendar no rodapé, acima da barra", ag && ag.y > H - 130 && ag.fim <= (await med(".barra-cel")).y, ag);

    await p.evaluate(() => irPara("meudia")); await p.waitForTimeout(400);
    const sug = await med("#fab-sug");
    conf(`${onde}: Sugestões ${cel ? "dentro do ⋯" : "em lápis de 32 px, sem o vermelho"}`, cel ? !sug : sug && !sug.cheio && sug.w === 32 && sug.h === 32, sug);
    if (!cel) { const h = await med("#btn-v10-hon"), c = await med("#btn-v10-cli"); conf("computador: + Honorários com contorno e + Cliente cheio", h && c && !h.cheio && c.cheio, [h, c]); }
    await foto("meudia");

    await p.evaluate(() => irNovoCliente()); await p.waitForTimeout(300);
    principal("Seguir", await med('[onclick="nclEtapa1()"]'));
    const cheios = await p.evaluate(() => [...document.querySelectorAll("#conteudo-meio .ncl-larga button")].filter(b => b.getClientRects().length && !b.matches(".principal") && getComputedStyle(b).backgroundColor === getComputedStyle(document.querySelector(".principal")).backgroundColor).map(b => b.textContent.trim()));
    conf(`${onde}: no Novo Cliente apenas o Seguir é cheio`, !cheios.length, cheios); await foto("novocliente");

    await p.evaluate(() => { const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = [...D.casosDoCliente.keys()][0]; document.body.appendChild(el); abrirPainelCli(el); });
    await p.waitForSelector("#pcli .an-esc .btn-mini"); await p.waitForTimeout(400);
    let a = await med("#pcli .an-esc .btn-mini"); principal("Anotar do painel", a); await foto("painel");
    if (cel) {
      conf("celular: Anotar do painel no rodapé, à direita", a && a.fim > H - 30 && a.dir < 30, a);
      await p.tap("#pcli .an-esc textarea"); await p.fill("#pcli .an-esc textarea", "teste"); await p.waitForTimeout(200);
      a = await med("#pcli .an-esc .btn-mini"); const op = await med("#pcli .pa-tf-op");
      conf("celular: ao escrever, o Anotar e as opções ficam na tela", a && op && a.y > 0 && a.fim <= H && op.y > 0 && op.fim <= H, [a, op]); await foto("painel-escrevendo");
      await p.fill("#pcli .an-esc textarea", ""); await p.evaluate(() => { document.activeElement.blur(); document.querySelector("#pcli .pa-sec").classList.remove("escrevendo"); });
      const [ult, rod] = await p.evaluate(() => { const q = document.getElementById("pcli"); q.scrollTop = 1e6; return [".pa-lista", ".pa-rod"].map((x, i) => q.querySelector(x).getBoundingClientRect()[i ? "top" : "bottom"]); });
      conf("celular: o rodapé não cobre a última anotação", ult <= rod, [ult, rod]);
    }
    await p.evaluate(() => { document.getElementById("pcli")?.remove(); document.body.classList.remove("pcli-aberto"); const c = [...D.casosDoCliente.keys()][0], k = D.casosDoCliente.get(c)[0]; return abrirFicha(c).then(() => { casoSel = k.id; abaAtiva = 2; repintarFicha(); }); });
    await p.waitForTimeout(700); principal("Anotar do caso", await med(".esc-v12 .an-esc .btn-mini")); await foto("caso");
    conf(`${onde}: sem erro de página e sem rolagem lateral`, !erros.length && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), erros);
    await ctx.close();
  }));
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
