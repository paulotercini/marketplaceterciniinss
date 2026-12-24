// F1425 · o caso fundido em outro sai da ficha (lista e contagem de Casos), da Tabela e da pesquisa;
// a fusão leva também as análises da IA e o Desfazer fica na linha Fundidos do destino.
// Dados fictícios. Uso: node f1425.js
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
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "analises_ia",
  "caso_claude_msgs", "djen_comunicacoes", "andamentos_editados", "andamentos_apagados", "caso_seguidores", "historico_edicoes"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, credenciais: FIX.credenciais, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados), T = banco.t;
const CLI = "c0000000-0000-0000-0000-0000000014a1";
const K1 = "b0000000-0000-0000-0000-0000000014a1", K2 = "b0000000-0000-0000-0000-0000000014a2", K3 = "b0000000-0000-0000-0000-0000000014a3", K4 = "b0000000-0000-0000-0000-0000000014a4";
const caso = o => ({ titulo: "Cliente Teste", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], criado_em: "2026-01-01T12:00:00Z", ...o });
T.clientes.push({ id: CLI, nome: "Cliente Teste Fusão", cpf: null, telefone: "5500000000014", sexo: "F", campos: {}, criado_em: "2025-01-01T12:00:00Z" });
T.casos.push(
  caso({ id: K1, cliente_id: CLI, beneficio: "Aposentadoria por tempo de contribuição", fase: "inss", origem_lista: "🌻 INSS", der: "2026-12-21", todo_task_id: "t14a1" }),
  // fusão antiga (sem registro do Desfazer): continua fora das listas
  caso({ id: K2, cliente_id: CLI, beneficio: "Acerto de CNIS", fase: "encerrado", encerrado_em: "2026-12-20T12:00:00Z", todo_task_id: "t14a2",
    arquivados: { fundido: { para: K1, por: FIX.colaboradores[0].id } } }),
  caso({ id: K3, cliente_id: CLI, beneficio: "Revisão da vida toda", fase: "inss", origem_lista: "🌻 INSS", todo_task_id: "t14a3" }),
  // encerrado sem fusão: continua à vista
  caso({ id: K4, cliente_id: CLI, beneficio: "Salário-maternidade", fase: "encerrado", encerrado_em: "2026-10-01T12:00:00Z", todo_task_id: "t14a4" }));
T.analises_ia.push({ id: "e0000000-0000-0000-0000-0000000014a1", cliente_id: CLI, caso_id: K3, hash: "h1", texto: "Análise fictícia" });
let pontos = 0, total = 0; const falhas = [];
const conf = (peso, nome, ok) => { total += peso; if (ok) pontos += peso; else falhas.push(nome); console.log(`${ok ? "✔" : "✘"} [${peso}] ${nome}`); };

(async () => {
  const app = fs.readFileSync(path.join(__dirname, "../../app.html"));
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(app); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  const p = await ctx.newPage(); const erros = [];
  p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  const estado = () => p.evaluate(([c, k2]) => ({ n: (D.casosDoCliente.get(c) || []).length, ids: (D.casosDoCliente.get(c) || []).map(k => k.id),
    naLista: D.casos.some(k => k.id === k2), noMapa: D.casoPorId.has(k2) }), [CLI, K2]);
  let e = await estado();
  conf(3, "a fusão antiga sai da ficha e da contagem; o encerrado sem fusão fica", e.n === 3 && !e.ids.includes(K2) && e.ids.includes(K4) && !e.naLista && e.noMapa);
  await p.evaluate(id => abrirFicha(id), CLI); await p.waitForTimeout(800);
  const esc1 = await p.evaluate(() => document.body.innerText);
  await p.evaluate(() => { if (typeof fecharJanela === "function") fecharJanela(); if (typeof fecharCaixa === "function") fecharCaixa(); }); await p.waitForTimeout(400);
  const aba = await p.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
  conf(2, "a escolha do caso e a aba Casos não mostram o Acerto de CNIS fundido", !/Acerto de CNIS/.test(esc1) && !/Acerto de CNIS/.test(aba) && /2 casos em aberto/.test(esc1));

  await p.evaluate(([a, b]) => fundirCasos(a, b), [K3, K1]); await p.waitForTimeout(2000);
  e = await estado();
  const k3 = T.casos.find(k => k.id === K3);
  conf(2, "fundir agora tira o caso das listas e guarda o registro do Desfazer", e.n === 2 && !e.ids.includes(K3) && !!((k3.arquivados || {}).fundido || {}).reg);
  conf(2, "a análise da IA passa ao destino", T.analises_ia[0].caso_id === K1);
  conf(1, "o Histórico do destino registra a fusão", T.historico_edicoes.some(h => h.registro_id === K1 && h.acao === "fundir"));
  const linha = await p.evaluate(id => typeof casosFundidosEm === "function" ? casosFundidosEm(id).map(x => x.id) : [], K1);
  conf(2, "a linha Fundidos do destino lista os dois casos", linha.includes(K2) && linha.includes(K3));

  await p.evaluate(id => desfazerFusaoDe(id), K3); await p.waitForTimeout(2000);
  e = await estado();
  conf(2, "o Desfazer devolve o caso e a análise", e.ids.includes(K3) && T.analises_ia[0].caso_id === K3 && !(T.casos.find(k => k.id === K3).arquivados || {}).fundido);
  conf(1, "sem erro de tela", !erros.length);
  if (erros.length) console.log(erros.join(" | "));
  console.log(`\nNOTA F1425: ${pontos}/${total}${falhas.length ? "\nfaltou: " + falhas.join("; ") : ""}`);
  await nav.close(); s.close();
  process.exit(pontos === total ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
