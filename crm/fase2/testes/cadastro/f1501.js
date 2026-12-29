// F1501 · o selo "Cliente ativo · N casos" conta como o menu Casos: o caso em Pagamentos não entra no número.
// Dados fictícios. Uso: node f1501.js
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
const C1 = "c0000000-0000-0000-0000-0000000014b1", C2 = "c0000000-0000-0000-0000-0000000014b2";
const caso = o => ({ titulo: "Cliente Teste", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], criado_em: "2026-01-01T12:00:00Z", ...o });
T.clientes.push({ id: C1, nome: "Cliente Teste Selo", cpf: null, telefone: "5500000000015", sexo: "M", campos: {}, criado_em: "2025-01-01T12:00:00Z" },
  { id: C2, nome: "Cliente Teste Recebimento", cpf: null, telefone: "5500000000016", sexo: "F", campos: {}, criado_em: "2025-01-01T12:00:00Z" });
T.casos.push(
  caso({ id: "b0000000-0000-0000-0000-0000000014b1", cliente_id: C1, beneficio: "Aposentadoria por incapacidade permanente", fase: "judicial", todo_task_id: "t14b1" }),
  caso({ id: "b0000000-0000-0000-0000-0000000014b2", cliente_id: C1, beneficio: "Honorários", fase: "pagamento", todo_task_id: "t14b2" }),
  caso({ id: "b0000000-0000-0000-0000-0000000014b3", cliente_id: C2, beneficio: "Honorários", fase: "pagamento", todo_task_id: "t14b3" }));
let ok = 0, tot = 0; const conf = (nome, v) => { tot++; if (v) ok++; console.log(`${v ? "✔" : "✘"} ${nome}`); };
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
  const selo = async id => { await p.evaluate(i => abrirFicha(i), id); await p.waitForTimeout(800);
    return p.evaluate(() => [...document.querySelectorAll(".cli-st")].map(e => e.textContent).join(" | ")); };
  const s1 = await selo(C1);
  conf(`processo + Pagamentos: selo diz 1 caso (${s1})`, /Cliente ativo · 1 caso\b/.test(s1) && !/2 casos/.test(s1));
  const s2 = await selo(C2);
  conf(`só Pagamentos: cliente segue ativo, sem número (${s2})`, /Cliente ativo · honorários em recebimento/.test(s2));
  conf("sem erro na página", !erros.length);
  await nav.close(); s.close();
  console.log(`${ok}/${tot}`); process.exit(ok === tot ? 0 : 1);
})();
