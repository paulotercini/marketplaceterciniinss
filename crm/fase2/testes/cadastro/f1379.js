// F1379 · painel lateral no celular: o caso sem data deixa pôr o Concluir em (Hoje, Amanhã, +7 dias, Outra), que segue ao To Do
// pelo despacho (ponte_despacho.py). Dados fictícios. Uso: node f1379.js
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
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "meudia_horario"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [],
  modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados), T = banco.t;
const c = { id: "c0000000-0000-4000-8000-000000000001", nome: "Cliente Teste", cpf: null, telefone: null, campos: {}, telefones: [], criado_em: "2026-01-01T12:00:00-03:00" };
const k = { id: "b0000000-0000-4000-8000-000000000002", cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [],
  arquivados: {}, marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false,
  criado_em: "2026-01-02T12:00:00-03:00", origem_lista: "🌻 INSS", beneficio: "Aposentadoria por idade", especie: "B41", fase: "inss", prazo: null, todo_task_id: "tt1" };
T.clientes.push(c); T.casos.push(k);
const ok = [];
const conf = (nome, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_painel_cli", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  // a linha sem caso (como a da busca): só o cliente
  await p.evaluate(cid => { const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, c.id);
  await p.waitForSelector("#pcli"); await p.waitForTimeout(300);
  const txt = await p.locator("#pcli").innerText();
  conf("1 · o caso sem data não diz mais apenas Sem prazo: oferece Definir data", !/Sem prazo/.test(txt) && /Definir data/.test(txt));
  await p.locator("#pcli button.pcl-para").click();
  conf("2 · Definir data abre os atalhos Hoje, Amanhã, +7 dias e o calendário (F1383)", /Definir data/.test(await p.locator("#pcli button.pcl-para").innerText()) && (await p.locator("#pcli [data-pc=dia]").allInnerTexts()).map(t => t.trim()).join("|") === "Hoje|Amanhã|+7 dias" && await p.locator("#pcli .mcal").isVisible());
  conf("3 · sem data não há Concluir", await p.locator("#pcli [data-pc=concluir]").count() === 0);
  await p.locator("#pcli [data-pc=dia]", { hasText: "+7 dias" }).click(); await p.waitForTimeout(700);
  const kb = T.casos[0], dsp = (kb.ronda || {}).despacho || {};
  conf("4 · grava casos.prazo e o despacho pendente que a ponte leva ao To Do", !!kb.prazo && dsp.prazo === kb.prazo && dsp.todo === null);
  const t2 = await p.locator("#pcli").innerText();
  conf("5 · o painel passa a mostrar a data em Para… (F1383)", /Para /.test(t2) && t2.includes(kb.prazo.split("-").reverse().join("/")));
  conf("6 · o aviso diz Data definida", /Data definida/.test(await p.locator("body").innerText()));
  conf("7 · nenhum erro na página", !erros.length);
  if(erros.length) console.log(erros);
  await nav.close(); s.close();
  process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
