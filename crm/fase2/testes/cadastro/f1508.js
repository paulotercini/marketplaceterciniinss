// F1508 · ícone no lugar do emoji no menu lateral e no Calendário (Paulo, 27.12.2026).
// Banco simulado e dados fictícios. Uso: node f1508.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [],
  modelos_documento: FIX.modelos_documento, config_app: FIX.config_app || [] });
const banco = new Banco(dados);
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = []; p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector(".lista-item .ic", { timeout: 20000 });
  const menu = await p.evaluate(() => {
    const ics = [...document.querySelectorAll(".lista-item .ic")];
    return { n: ics.length, sem: ics.filter(e => !e.querySelector("svg")).map(e => e.textContent.trim()),
      manuais: !!document.querySelector('.lista-item[data-v="extensoes"] .ic svg'),
      rotulo: (document.querySelector('.lista-item[data-v="extensoes"]') || {}).ariaLabel };
  });
  conf("menu: todo ícone é SVG (" + menu.n + " itens; sem SVG: " + menu.sem.join(" ") + ")", menu.n > 10 && !menu.sem.length);
  conf("menu: Manuais com SVG e nome sem emoji no leitor", menu.manuais && menu.rotulo === "Manuais");
  const cal = await p.evaluate(() => {
    window.calFiltro = null; renderCalendario();
    const leg = [...document.querySelectorAll(".cal-leg:not(.limpar)")];
    const em = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u;
    return { n: leg.length, svg: leg.filter(b => b.querySelector(".cal-ic[aria-hidden=true] svg")).length,
      emoji: leg.filter(b => em.test(b.textContent)).map(b => b.textContent.trim()) };
  });
  conf("calendário: legenda com SVG em todos os " + cal.n + " tipos", cal.n > 5 && cal.svg === cal.n);
  conf("calendário: legenda sem emoji (" + cal.emoji.join(" | ") + ")", !cal.emoji.length);
  const it = await p.evaluate(() => { const h = itemCal({ tipo: "prazo", texto: "Cliente Teste", dia: "2027-01-05" }, true);
    return { svg: /cal-ic" aria-hidden="true"><svg/.test(h), emoji: h.includes("⏰") }; });
  conf("calendário: item leva SVG calado e não o emoji", it.svg && !it.emoji);
  conf("sem erro na página", !erros.length);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length; console.log(`\n${ok.length - f}/${ok.length}`); process.exit(f ? 1 : 0);
})();
