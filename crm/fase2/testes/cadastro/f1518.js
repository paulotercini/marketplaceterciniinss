// F1518 · o pré-caso encerrado sai dos casos em formação (também o legado em campos.precasos com o mesmo id),
// a contagem não o soma, a ficha abre no caso ativo e, aberto pela lista, mostra só o quadro do desfecho.
// Dados fictícios. Uso: node f1518.js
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
const C1 = "c0000000-0000-0000-0000-0000000015a1", KA = "b0000000-0000-0000-0000-0000000015a1", KP = "b0000000-0000-0000-0000-0000000015a2";
const caso = o => ({ titulo: "Cliente Teste", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], criado_em: "2026-01-01T12:00:00Z", ...o });
T.clientes.push({ id: C1, nome: "Cliente Teste Pré-caso", cpf: null, telefone: "5500000000017", sexo: "F", criado_em: "2025-01-01T12:00:00Z",
  campos: { precasos: [{ id: "pc_teste1518", em: "2026-10-12", marc: {}, especie: "", natureza: "", honorarios: "" }] } });
T.casos.push(
  caso({ id: KA, cliente_id: C1, beneficio: "Aux. Incapacidade Temporária", fase: "inss", todo_task_id: "t15a1" }),
  caso({ id: KP, cliente_id: C1, beneficio: null, fase: "escritorio", pre_caso: true,
    precaso: { id: "pc_teste1518", em: "2026-10-12", marc: {}, natureza: "", honorarios: "" } }));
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
  // abre o pré-caso e o encerra pelo caminho da tela (moverPreCaso com o motivo já escolhido)
  await p.evaluate(([c, k]) => { abrirFicha(c); casoSel = k; repintarFicha(); }, [C1, KP]); await p.waitForTimeout(600);
  await p.evaluate(([c, k]) => moverPreCaso(c, k, "arquivo", { motivo: "Sem contato" }), [C1, KP]); await p.waitForTimeout(900);
  const st = await p.evaluate(([c, k]) => ({ sel: casoSel, lista: pcDaFicha(D.cliPorId.get(c)).lista.length, arq: pcDaFicha(D.cliPorId.get(c)).arq.length,
    fase: D.casoPorId.get(k).fase, txt: document.body.innerText }), [C1, KP]);
  conf(`gravou encerrado (${st.fase})`, st.fase === "encerrado");
  conf(`nenhum "Em formação"; 1 em Pré-casos encerrados (lista ${st.lista}, arq ${st.arq})`, st.lista === 0 && st.arq === 1);
  conf(`a ficha abre no caso ativo (${st.sel})`, st.sel === "b0000000-0000-0000-0000-0000000015a1");
  conf("a aba não diz Casos (2)", !/Casos \(2\)/.test(st.txt) && /Cliente ativo · 1 caso/.test(st.txt));
  await p.evaluate(k => { casoSel = k; repintarFicha(); }, KP); await p.waitForTimeout(600);
  const t2 = await p.evaluate(() => document.body.innerText);
  conf("aberto pela lista, mostra o quadro do encerramento sem a linha do tempo", /Pré-caso encerrado/.test(t2) && !/Caso encerrado\s*em/.test(t2));
  conf("sem erro na página", !erros.length || (console.log(erros), false));
  await nav.close(); s.close();
  console.log(`${ok}/${tot}`); process.exit(ok === tot ? 0 : 1);
})();
