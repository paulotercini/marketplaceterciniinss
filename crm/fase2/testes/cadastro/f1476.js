// F1476 · medida única (Paulo, 25.12.2026: "Os componentes devem manter simetria entre si. Devem manter uma unidade em diversas telas").
// Percorre 37 telas, a ficha e uma janela, no computador e no celular, e barra botão, campo, avatar e cartão fora da medida.
// Dados fictícios. Uso: node f1476.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const VISTAS = "agendaq whatsapp importante meudia planejado novidades config acervo periciasaviso patinss quadro novocliente contatos auditoria vendas tabela sugestoesdia rotinas recebimentos portais pessoas particulares parcerias minhas mencoes marketing extensoes docmodelos direito dashboard contribuicoes clientes claude checagem calendario agenda".split(" ");
// Desenho próprio, fora da medida: menu, flutuantes, letras e filtros em pílula, opções dentro de grupo e o que abre seção
const EXCETO = ".lista-item,.fab-sug,.zag-pilula,.cal-leg,.fchip,.cli-az-l,.zl-chip,.zap-estado,.lc-mais,.lc5-lista,.chip-f,summary,#lateral *,.bgrupo *,[role=group] *,[role=tablist] *,.modal-cab *";
let falhas = 0;
const prova = (nome, ruins) => { if (ruins.length) falhas++; console.log((ruins.length ? "FALHOU  " : "PASSOU  ") + nome + (ruins.length ? `: ${ruins.length}, ex. ${[...new Set(ruins)].slice(0, 6).join(" | ")}` : "")); };
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  for (const larg of [1440, 390]) {
    const cel = larg < 500, ctx = await nav.newContext({ viewport: { width: larg, height: cel ? 844 : 900 }, isMobile: cel, hasTouch: cel });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const u = rota.request().url();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (rota.request().method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1], f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify((FIX[t] || []).filter(x => !f || x.cliente_id === f[1])) }); });
    const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${s.address().port}/`);
    await p.waitForSelector("#app.logado");
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    const achados = { botao: [], campo: [], avatar: [], cartao: [] }; let vistos = 0;
    const medir = async (tela, alt, soJanela = false) => {
      const r = await p.evaluate(([alt, cel, EXCETO, soJanela]) => {
        const o = { botao: [], campo: [], avatar: [], cartao: [], n: 0 }, janela = document.querySelector(".modal-cx");
        const UNICO = ".btn,.btn-mini,.btn-rap:not(.ze-enviar),.btn-sal,.adr-bt,.tl-bt:not(.tl-bt-ic),.cad-mini,.vazio-bt,.v10-cli,.v10-anotar,.nova>button,.form-linha>button:not(.eq-ini)";
        for (const el of document.querySelectorAll("body *")) {
          if (soJanela && !janela.contains(el)) continue;
          const b = el.getBoundingClientRect(), cs = getComputedStyle(el); if (b.width < 8 || b.height < 8 || cs.visibility === "hidden" || +cs.opacity === 0) continue;
          const h = Math.round(b.height), raio = cs.borderTopLeftRadius, ficha = `${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).slice(0, 2).join(".")} ${h}/${raio}`;
          const caixa = cs.backgroundColor !== "rgba(0, 0, 0, 0)" || parseFloat(cs.borderTopWidth) > 0;
          const umaLinha = b.height < alt + 14;   // rótulo em duas linhas cresce; a medida vale para o de uma linha
          if (el.matches(".an-esc .btn-mini,.form-linha>button.principal,.aq-agendar")) { o.n++; if (h !== (cel ? 48 : 40) || raio !== "8px") o.botao.push("principal " + ficha); }   // F1596: o principal da tela é maior
          else if (el.matches(UNICO) && !el.matches(".modal-cab *")) { o.n++; const canto = raio === "8px" || el.matches(".btn-rap");   // pílula: ponta conferida por f1335.js
            if ((umaLinha && h !== alt) || !canto) o.botao.push(ficha); }
          else if (!cel && el.matches("button") && caixa && b.width > b.height && el.textContent.trim() && h <= 60 && !el.matches(EXCETO) && h !== alt) o.botao.push(ficha + " " + el.textContent.trim().slice(0, 16));
          else if (el.matches("input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=file],[type=hidden]),select") && el.closest(".modal-cx,.cfg-cx,.form-linha,.ncl-larga,.cal-topo,.cad-lb,.aq-campo,.adr-campo,.busca,.tj-campo")) { o.n++; if (h !== alt || raio !== "8px") o.campo.push(ficha); }
          else if (el.matches(".avatar,.pz-av,.tq-av")) { const m = el.matches(".avatar:not(.mini):not(.v10-conta *)") ? 40 : 24; o.n++; if (h !== m || Math.round(b.width) !== m || raio !== "25%") o.avatar.push(ficha); }
          else if (el.matches(".card,.caso,.cfg-cx,.coluna,.pat-cx,.modelo,.dk-kpi,.dk-bloco,.dk-mini") && parseFloat(cs.borderTopWidth) > 0 && raio !== "12px") o.cartao.push(ficha);
        } return o; }, [alt, cel, EXCETO, soJanela]);
      vistos += r.n; for (const k in achados) achados[k].push(...r[k].map(x => `${tela}: ${x}`));
    };
    const base = cel ? 44 : 32;
    for (const v of VISTAS) { await p.evaluate(v => irPara(v), v); await p.waitForTimeout(250); await medir(v, base); }
    await p.evaluate(() => abrirFicha([...D.cliPorId.keys()][0])); await p.waitForTimeout(700); await medir("ficha", base);
    await p.evaluate(() => { tqPedirPasso({ desc: "Tarefa de teste", quem: [] }); }); await p.waitForSelector(".modal-cx .td-jan, .modal-cx.td-jan, .td-jan"); await medir("janela", base, true);
    const onde = cel ? "no celular" : "no computador";
    prova(`${onde}: botões com ${base} px e canto 8`, achados.botao); prova(`${onde}: campos com ${base} px e canto 8`, achados.campo);
    prova(`${onde}: avatares quadrados de 24 e 40 px`, achados.avatar); prova(`${onde}: cartões com canto 12`, achados.cartao);
    prova(`${onde}: a varredura encontrou componentes`, vistos > 60 ? [] : [String(vistos)]);
    await ctx.close();
  }
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
