// F1526 · pré-caso já requerido: o botão Requerido (e a Fase atual do cartão) vira caso na fase escolhida, com DER e número;
// o processo judicial de outro caso do cliente não passa ao caso administrativo, e o cartão do pré-caso não mostra Ajuizamento.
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
const C1 = "c0000000-0000-0000-0000-0000000015c1", KJ = "b0000000-0000-0000-0000-0000000015c1", KP = "b0000000-0000-0000-0000-0000000015c2";
const PROC = "5000000-00.2026.4.03.0000";
const caso = o => ({ titulo: "Cliente Teste", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], criado_em: "2026-01-01T12:00:00Z", ...o });
T.clientes.push({ id: C1, nome: "Cliente Teste Requerido", cpf: null, telefone: "5500000000019", sexo: "F", criado_em: "2025-01-01T12:00:00Z", campos: {} });
T.casos.push(
  caso({ id: KJ, cliente_id: C1, beneficio: "Aux. Incapacidade Temporária", fase: "judicial", processo: PROC, nb: "9990001112", dib: "2026-06-24", dcb: "2026-09-23", ajuizado_em: "2026-12-07", todo_task_id: "t15c1" }),
  caso({ id: KP, cliente_id: C1, beneficio: "Aux. Incapacidade Temporária", fase: "escritorio", pre_caso: true, processo: PROC, nb: "9990001112", dib: "2026-06-24", dcb: "2026-09-23", dcb_prorrogacao_pedida: true, ajuizado_em: "2026-12-07", todo_task_id: "t15c2", origem_lista: "🙋 Escritório", precaso: { marc: {} } }));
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
  await p.evaluate(([c, k]) => { abrirFicha(c); abaAtiva = 2; casoSel = k; repintarFicha(); }, [C1, KP]); await p.waitForTimeout(700);
  const cab = await p.evaluate(() => (document.querySelector(".linha-caso") || {}).innerText || "");
  conf("o cartão do pré-caso não mostra Ajuizamento", !/Ajuizamento/.test(cab));
  const cab2 = await p.evaluate(() => { const l = document.querySelector(".linha-caso .lc5-lugar.lc5-lista"), c = document.querySelector(".linha-caso .lc-criar");
    return { lista: l ? l.textContent.trim() : "", menu: l ? l.getAttribute("onclick") : "", criar: !!c, req: [...document.querySelectorAll("button")].some(x => /^Requerido/.test(x.textContent.trim())) }; });
  conf(`F1530 · cabeçalho com a lista Escritório (menu) e Criar caso, sem Requerido (${JSON.stringify(cab2)})`, /Escritório/.test(cab2.lista) && /^menuLista/.test(cab2.menu) && cab2.criar && !cab2.req);
  await p.click(".linha-caso .lc5-lugar.lc5-lista"); await p.waitForTimeout(300);
  const menu = await p.evaluate(() => [...document.querySelectorAll("#menu-mover .mm-it")].map(x => x.dataset.l));
  conf(`o clique na lista abre o menu de listas (${menu.length})`, menu.length >= 3);
  await p.evaluate(() => fecharMenuMover());
  await p.click(".linha-caso .lc-criar"); await p.waitForSelector("#pcm-ok", { timeout: 3000 });
  await p.fill('[data-pcm="numero"]', "5000000-00.2026.4.03.0001");
  const ini = await p.evaluate(() => [document.querySelector('[data-pcm="inicio"]').value, document.getElementById("pcm-der-rot").textContent]);
  conf(`F1530 · número de processo escolhe o Judicial e a data do ajuizamento (${ini})`, ini[0] === "judicial" && /ajuizamento/.test(ini[1]));
  await p.fill('[data-pcm="numero"]', "123456789");
  await p.fill('[data-pcm="der"]', "2026-12-28");
  await p.click("#pcm-ok"); await p.waitForTimeout(1500);
  const k = await p.evaluate(id => { const x = D.casoPorId.get(id); return { pre: x.pre_caso, fase: x.fase, der: x.der, prot: x.protocolos, proc: x.processo, aj: x.ajuizado_em, mp: x.mover_para, arq: x.arquivados, nb: x.nb, dib: x.dib, dcb: x.dcb }; }, KP);
  conf(`virou caso no INSS (${k.pre}, ${k.fase})`, k.pre === false && k.fase === "inss");
  conf(`DER e número do pedido (${k.der}, ${k.prot})`, k.der === "2026-12-28" && (k.prot || []).includes("123456789"));
  conf(`sem o processo do outro caso (${k.proc}, ${k.aj})`, !k.proc && !k.aj);
  conf(`a tarefa do To Do acompanha (${k.mp})`, !!k.mp);
  conf("marca mov:proc contra a volta pela sincronização (F1527)", !!(k.arq || {})["mov:proc:" + PROC.replace(/\D/g, "")]);
  conf(`F1531 · sem NB, DIB e DCB do outro benefício (${k.nb}, ${k.dib}, ${k.dcb})`, !k.nb && !k.dib && !k.dcb && !!(k.arq || {})["mov:nb:9990001112"]);
  const proc = await p.evaluate(id => D.casoPorId.get(id).processo, KJ);
  conf("o caso judicial mantém o processo", proc === PROC);
  conf("sem erro na página", !erros.length || (console.log(erros), false));
  await nav.close(); s.close();
  console.log(`${ok}/${tot}`); process.exit(ok === tot ? 0 : 1);
})();
