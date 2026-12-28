// F1515 · barra do celular igual para todos: Agenda, Meu Dia, WhatsApp e Listas (Paulo, 28.12.2026).
// Banco simulado e dados fictícios. Uso: node f1515.js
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
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = []; p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector(".lista-item .ic", { timeout: 20000 });
  await p.waitForTimeout(1500);
  const vis = () => p.evaluate(() => [...document.querySelectorAll("#barra-cel button")].filter(b => b.getClientRects().length).map(b => b.dataset.cel).join(","));
  const T = "agendaq,meudia,whatsapp,menu";
  const completo = await vis();
  conf("administrador: Agenda, Meu Dia, WhatsApp e Listas (" + completo + ")", completo === T);
  const nivel = async n => { await p.evaluate(n => document.documentElement.setAttribute("data-nivel", n), n); return vis(); };
  for (const n of ["0", "1", "2"]) { const v = await nivel(n); conf("nível " + n + " igual ao administrador (" + v + ")", v === T); }
  await p.evaluate(() => { document.documentElement.removeAttribute("data-nivel"); });
  await p.click('#barra-cel [data-cel="agendaq"]'); await p.waitForTimeout(800);
  conf("o toque na Agenda abre a Agenda", await p.evaluate(() => /Agenda/.test((document.getElementById("titulo-lista")||{}).textContent||"")));
  conf("sem erro na página", !erros.length);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length; console.log(`\n${ok.length - f}/${ok.length}`); process.exit(f ? 1 : 0);
})();
