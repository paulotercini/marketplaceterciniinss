// F1527 · Números do caso: o processo cadastrado no caso errado sai pelo ✕ (com a marca mov:proc) ou vai a outro caso pelo ⇄.
// Dados fictícios. Uso: node f1526.js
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
const C1 = "c0000000-0000-0000-0000-0000000015d1", KJ = "b0000000-0000-0000-0000-0000000015d1", KP = "b0000000-0000-0000-0000-0000000015d2";
const PROC = "5000000-00.2026.4.03.0000";
const caso = o => ({ titulo: "Cliente Teste", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], criado_em: "2026-01-01T12:00:00Z", ...o });
T.clientes.push({ id: C1, nome: "Cliente Teste Numeros", cpf: null, telefone: "5500000000020", sexo: "F", criado_em: "2025-01-01T12:00:00Z", campos: {} });
T.casos.push(
  caso({ id: KJ, cliente_id: C1, beneficio: "Aux. Incapacidade Temporária", fase: "judicial", processo: PROC, ajuizado_em: "2026-12-07", todo_task_id: "t15d1" }),
  caso({ id: KP, cliente_id: C1, beneficio: "Aposentadoria por Idade", fase: "inss", processo: PROC, processos: [{ numero: PROC, nosso: true, acompanhar: true }], nb: "1111111111", nbs: ["2222222222"], protocolos: ["333333333"], ajuizado_em: "2026-12-07", todo_task_id: "t15d2", origem_lista: "INSS" }),
  caso({ id: "b0000000-0000-0000-0000-0000000015d3", cliente_id: C1, beneficio: "Pensão por Morte", fase: "inss", todo_task_id: "t15d3", origem_lista: "INSS" }));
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
  const abrir = () => p.evaluate(([c, k]) => { abrirFicha(c); abaAtiva = 2; casoSel = k; repintarFicha(); }, [C1, KP]);
  await abrir(); await p.waitForTimeout(700); await p.evaluate(k => lcAbrir(k, 2), KP); await p.waitForTimeout(500);
  const extra = await p.evaluate(() => { const on = [...document.querySelectorAll(".linha-caso button")].map(x => x.getAttribute("onclick") || "");
    return { prot: on.some(x => /^corRetirar\(.*'inss','333333333'/.test(x)), protCor: on.some(x => /^corCorrigir\(.*'inss'/.test(x)), nb: on.some(x => /^lcTirarNb\(.*'2222222222'/.test(x)), inf: document.querySelectorAll(".linha-caso .lc-informar").length }; });
  conf(`protocolo com ✕ e ✎, NB com ✕, data a informar clicável (${JSON.stringify(extra)})`, extra.prot && extra.protCor && extra.nb && extra.inf >= 1);
  const bt = await p.evaluate(() => { const n = document.querySelector(".lc-numeros"); if (!n) return {};
    const b = [...n.querySelectorAll("button.lapis")].map(x => x.getAttribute("onclick") || "");
    return { ret: b.some(x => /^corRetirar\(.*'cnj'/.test(x)), mov: b.some(x => /^corMover\(.*'cnj'/.test(x)) }; });
  conf(`Números do caso: ✕ e ⇄ no processo (${JSON.stringify(bt)})`, bt.ret && bt.mov);
  await p.evaluate(() => { window.confirmar = async () => true; });
  await p.click(".lc-numeros button.lapis[onclick^=\"corRetirar\"]"); await p.waitForTimeout(1500);
  const k = await p.evaluate(id => { const x = D.casoPorId.get(id); return { proc: x.processo, procs: (x.processos || []).length, arq: x.arquivados }; }, KP);
  conf(`processo retirado (${k.proc}, ${k.procs})`, !k.proc && !k.procs);
  conf("marca mov:proc gravada", !!(k.arq || {})["mov:proc:" + PROC.replace(/\D/g, "")]);
  await p.evaluate(() => { window.confirmar = async () => true; });
  await p.evaluate(k => lcTirarNb(k, "2222222222"), KP); await p.waitForTimeout(800);
  const nb = await p.evaluate(id => { const x = D.casoPorId.get(id); return { nb: x.nb, nbs: x.nbs, m: !!(x.arquivados || {})["mov:nb:2222222222"] }; }, KP);
  conf(`NB extra retirado com marca (${JSON.stringify(nb)})`, nb.nb === "1111111111" && !(nb.nbs || []).length && nb.m);
  const kj = await p.evaluate(id => D.casoPorId.get(id).processo, KJ);
  conf("o caso judicial mantém o processo", kj === PROC);
  conf("sem erro na página", !erros.length || (console.log(erros), false));
  await nav.close(); s.close();
  console.log(`${ok}/${tot}`); process.exit(ok === tot ? 0 : 1);
})();
