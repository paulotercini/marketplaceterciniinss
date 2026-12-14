// F1107 · várias tarefas por caso, cada uma com os seus atribuídos (um ou mais) e a estrela Importante comum à equipe,
// percorridas em 30 verificações sobre dois casos simulados (dados fictícios): B31 no INSS com três tarefas de pessoas
// diferentes e B41 no CRPS com tarefa e prazo fatal. Uso: node f1107.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1107";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222", AMANDA = "33333333-3333-3333-3333-333333333333";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" }, { id: AMANDA, auth_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", nome: "Amanda Fictícia", inicial: "A",
    cor: "#a07a00", papel: "colaborador", ativo: true, cargo: "advogada" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const base = (c, extra) => ({ id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300), ...extra });
const cli = nome => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) }; T.clientes.push(c); return c; };

const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n, o.h || "12:00"),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; delete a.h; T.andamentos.push(a);
  T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO }); return a; };
const tf = (a, k, quem, n, o = {}) => { const t = { id: id("t"), andamento_id: a.id, caso_id: k.id, colaborador_id: quem, lembrar_em: iso(n), concluida_em: null,
  natureza: "compromisso", titulo: null, pai_id: null, importante: false, atribuido_por: PAULO, criado_em: a.criado_em, ...o }; T.andamento_tarefas.push(t); return t; };
// caso A · B31 no INSS: perícia (Paulo e Amanda), honorários (Marcos) e CNIS vencido (Amanda)
const cA = cli("Cliente Teste A");
const kA = base(cA, { origem_lista: "🌻 INSS", beneficio: "Auxílio por incapacidade temporária", especie: "B31", fase: "inss" });
T.casos.push(kA); T.atribuicoes.push({ caso_id: kA.id, colaborador_id: PAULO });
const aA1 = and(kA, -5, "Agendar a perícia do B31 e juntar os laudos do ortopedista antes da data marcada.");
const aA2 = and(kA, -4, "Cobrar a 2ª parcela dos honorários do contrato.");
const aA3 = and(kA, -6, "Conferir o CNIS e os vínculos sem data de saída.");
const tA1p = tf(aA1, kA, PAULO, 3), tA1a = tf(aA1, kA, AMANDA, 3), tA2 = tf(aA2, kA, MARCOS, 5), tA3 = tf(aA3, kA, AMANDA, -2);
// caso B · B41 no CRPS: CTC ao recurso (Paulo) e prazo fatal do recurso ordinário
const cB = cli("Cliente Teste B");
const kB = base(cB, { origem_lista: "📑 CRPS", beneficio: "Aposentadoria por idade", especie: "B41", fase: "crps", prazo: iso(10) });
T.casos.push(kB); T.atribuicoes.push({ caso_id: kB.id, colaborador_id: PAULO });
and(kB, -3, `⏰ [PRAZO ${iso(10).split("-").reverse().join(".")}] Recurso ordinário à Junta de Recursos: 30 dias da ciência.`);
const aB1 = and(kB, -2, "Juntar a CTC do município ao recurso ordinário.");
const tB1 = tf(aB1, kB, PAULO, 2);

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
const linhasDe = a => T.andamento_tarefas.filter(t => t.andamento_id === a.id);

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }   // o ícone do AdvPrev só existe em docs/crm
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const pagina = async (opc, c, k) => {
    const ctx = await nav.newContext(opc);
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss));
      localStorage.setItem("crm_tema", "v10");
      localStorage.setItem("crm_dash_caso", "1");
    }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    const p = await ctx.newPage();
    p.on("pageerror", e => erros.push(e.message));
    p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
    await p.waitForSelector("#app.logado", { timeout: 15000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.evaluate(([cid, kid]) => { abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }); }, [c.id, k.id]);
    await p.waitForSelector(".db-dash");
    await p.waitForTimeout(400);
    return { p, ctx };
  };
  const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }, sel);

  let { p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } }, cA, kA);
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  const lin = t => p.locator(`.tq-it:not(.tq-feita)[data-tq="${t.id}"]`);
  const avs = async t => (await lin(t).locator(".tq-av").allInnerTexts()).join("");
  const irPara = async (c, k) => { await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [c.id, k.id]);
    await p.waitForTimeout(600); };

  // 1-5 · o cartão: uma linha por tarefa, com os atribuídos dela
  conf("1 · o caso A mostra 3 tarefas, embora tenha 4 linhas de pessoas", await p.locator(".tq .tq-it:not(.tq-feita)").count() === 3 && /3/.test(await p.locator(".tq-n").innerText()));
  conf("2 · a tarefa da perícia mostra Paulo e Amanda", (await avs(tA1p)) === "PA");
  conf("3 · a tarefa dos honorários mostra somente Marcos, e não a atribuição do caso", (await avs(tA2)) === "M");
  conf("4 · as tarefas seguem a ordem de data, vencida primeiro", (await p.locator(".tq .tq-it:not(.tq-feita)").evaluateAll(x => x.map(e => e.dataset.tq))).join() === [tA3.id, tA1p.id, tA2.id].join());
  conf("5 · a vencida mostra Vencido há 2 dias", /Vencido há 2 dias/.test(await lin(tA3).innerText()));

  // 6-9 · Importante na linha, comum a todos
  conf("6 · cada tarefa tem a estrela apagada", await p.locator(".tq .tq-it:not(.tq-feita) .tq-imp[aria-pressed=false]").count() === 3);
  await lin(tA1p).locator(".tq-imp").click(); await p.waitForTimeout(500);
  conf("7 · a estrela marca as duas linhas da tarefa (Paulo e Amanda)", tA1p.importante === true && tA1a.importante === true);
  conf("8 · a estrela fica acesa e não acende as outras tarefas", await lin(tA1p).locator(".tq-imp.on").count() === 1 && tA2.importante === false && tA3.importante === false);
  conf("9 · o caso entra na lista Importante pela tarefa marcada", await p.evaluate(id => tarefaImportante(D.casoPorId.get(id)), kA.id));

  // 10-11 · Abrir: a atribuição e a estrela são da tarefa
  await lin(tA1p).locator("button", { hasText: "Abrir" }).click(); await p.waitForTimeout(500);
  const marcados = async () => (await p.locator("#pcli [data-pc=tqpara][aria-pressed=true]").evaluateAll(x => x.map(b => b.dataset.id))).sort().join();
  conf("10 · o painel mostra Atribuída a com Paulo e Amanda marcados", /Atribuída a/.test(await p.locator("#pcli").innerText()) && (await marcados()) === [PAULO, AMANDA].sort().join());
  conf("11 · o painel mostra a estrela da tarefa acesa", await p.locator("#pcli [data-pc=tqimp][aria-pressed=true]").count() === 1);
  await p.screenshot({ path: path.join(OUT, "1-painel.png") });

  // 12-14 · atribuir também ao Marcos
  let nM = T.mencoes.length;
  await p.locator(`#pcli [data-pc=tqpara][data-id="${MARCOS}"]`).click(); await p.waitForTimeout(600);
  const tA1m = linhasDe(aA1).find(t => t.colaborador_id === MARCOS);
  conf("12 · Marcos ganha a linha dele na mesma tarefa, com data e estrela", !!tA1m && tA1m.lembrar_em === iso(3) && tA1m.importante === true && tA1m.natureza === "compromisso");
  conf("13 · o cartão mostra Paulo, Amanda e Marcos na tarefa", (await avs(tA1p)) === "PAM");
  conf("14 · Marcos recebe o aviso da atribuição", T.mencoes.slice(nM).some(m => m.para_id === MARCOS && /atribuiu a você uma tarefa/.test(m.texto)));

  // 15-16 · adiar a tarefa inteira
  await p.locator("#pcli [data-pc=dia]", { hasText: "Amanhã" }).click(); await p.waitForTimeout(600);
  const amanha = await p.evaluate(() => proxDiaUtil(somaDias(hoje(), 1)));
  conf("15 · Amanhã muda a data das três linhas da tarefa", linhasDe(aA1).every(t => t.lembrar_em === amanha));
  conf("16 · o cartão mostra a nova data na tarefa", (await lin(tA1p).innerText()).includes(amanha.slice(8, 10) + "/" + amanha.slice(5, 7)));

  // 17-18 · retirar a Amanda; a última pessoa não sai
  await p.locator(`#pcli [data-pc=tqpara][data-id="${AMANDA}"]`).click(); await p.waitForTimeout(600);
  conf("17 · retirar Amanda apaga apenas a linha dela", !linhasDe(aA1).some(t => t.colaborador_id === AMANDA) && linhasDe(aA1).length === 2 && (await avs(tA1p)) === "PM");
  await p.locator(`#pcli [data-pc=tqpara][data-id="${PAULO}"]`).click(); await p.waitForTimeout(500);
  await p.locator(`#pcli [data-pc=tqpara][data-id="${MARCOS}"]`).click(); await p.waitForTimeout(500);
  conf("18 · a tarefa não fica sem ninguém: Marcos permanece", linhasDe(aA1).length === 1 && linhasDe(aA1)[0].colaborador_id === MARCOS);

  // 19-20 · as listas: o caso aparece para quem tem tarefa nele
  conf("19 · Amanda segue com o caso A pela tarefa do CNIS", await p.evaluate(([k, a]) => ehDoColab(D.casoPorId.get(k), a), [kA.id, AMANDA]));
  conf("20 · Marcos não tem o caso B, onde não há tarefa dele", !(await p.evaluate(([k, m]) => ehDoColab(D.casoPorId.get(k), m), [kB.id, MARCOS])));

  // 21-23 · responder sem concluir e concluir para todos
  const resta = linhasDe(aA1)[0];
  await p.locator("#pcli .pcl-rsp-bt").click(); await p.fill("#pcli .pcl-rsp-tx", "Perícia agendada; laudos pedidos ao ortopedista.");
  let n = T.andamentos.length;
  await p.locator("#pcli .pcl-rsp button", { hasText: "Anotar" }).click(); await p.waitForTimeout(500);
  conf("21 · Responder/Anotar liga a resposta à anotação e mantém a tarefa aberta", T.andamentos.slice(n).some(a => a.responde_a === aA1.id) && !resta.concluida_em);
  await p.locator("#pcli [data-pc=tqpara][data-id=\"" + PAULO + "\"]").click(); await p.waitForTimeout(500);   // Paulo volta à tarefa
  if(!(await p.locator("#pcli .pcl-rsp-tx").isVisible())) await p.locator("#pcli .pcl-rsp-bt").click();
  await p.fill("#pcli .pcl-rsp-tx", "Laudos juntados.");
  await p.locator("#pcli .pcl-rsp button", { hasText: "Concluir" }).click(); await p.waitForSelector("#pcm-ok"); await p.click("#pcm-ok"); await p.waitForTimeout(800);   // F1259 · janela do próximo passo, sem data
  conf("22 · Concluir conclui a tarefa para Paulo e Marcos", linhasDe(aA1).length === 2 && linhasDe(aA1).every(t => !!t.concluida_em));
  conf("23 · o cartão passa a 2 tarefas pendentes", await p.locator(".tq .tq-it:not(.tq-feita)").count() === 2);
  await p.locator(".tq-rod .tq-link").click(); await p.waitForTimeout(200);
  await p.locator(".tq-it.tq-feita button", { hasText: "Desfazer" }).first().click(); await p.waitForTimeout(600);
  conf("24 · Desfazer reabre a tarefa para os dois", linhasDe(aA1).every(t => !t.concluida_em));

  // 25 · a outra tarefa tem atribuição própria
  await p.locator(`.tq-it:not(.tq-feita)[data-tq="${tA2.id}"] button`, { hasText: "Abrir" }).click(); await p.waitForTimeout(500);
  conf("25 · a tarefa dos honorários abre com somente Marcos marcado", (await marcados()) === MARCOS);
  await p.locator("#pcli [data-pc=fechar]").click(); await p.waitForTimeout(300);

  // 26-28 · Escrever: uma tarefa nova para Amanda e Marcos
  await p.click("#and-texto"); await p.waitForTimeout(200);
  await p.fill("#and-texto", "Pedir ao INSS a cópia do processo administrativo.");
  await p.evaluate(([pa, am, mc]) => { const b = id => document.querySelector(`#esc-pnl-tf .tf-eq[data-tfp="${id}"]`);
    if(b(pa).classList.contains("on")) b(pa).click(); b(am).click(); b(mc).click(); document.querySelector('#esc-pnl-tf .tf-dt[data-tfd="7"]').click(); }, [PAULO, AMANDA, MARCOS]);
  const nAtr = T.atribuicoes.length;
  await p.evaluate(id => novoAndamento(id), kA.id); await p.waitForTimeout(900);
  const aNova = T.andamentos.find(a => /cópia do processo administrativo/.test(a.texto || ""));
  const novas = aNova ? linhasDe(aNova) : [];
  conf("26 · o Escrever cria a tarefa para Amanda e Marcos, uma linha para cada", novas.length === 2 && novas.map(t => t.colaborador_id).sort().join() === [AMANDA, MARCOS].sort().join() && novas[0].lembrar_em === novas[1].lembrar_em);
  conf("27 · a atribuição do caso continua com Paulo", T.atribuicoes.length === nAtr && T.atribuicoes.filter(a => a.caso_id === kA.id).map(a => a.colaborador_id).join() === PAULO);
  await p.evaluate(id => tqCarregar(D.casoPorId.get(id)), kA.id); await p.waitForTimeout(500);
  conf("28 · o cartão mostra a tarefa nova numa linha só, com Amanda e Marcos", novas.length === 2 && (await p.locator(`.tq-it:not(.tq-feita)[data-tq="${novas[0].id}"] .tq-av`).allInnerTexts()).sort().join("") === "AM");

  // 29 · caso B: o prazo fatal não tem estrela; a tarefa tem
  await irPara(cB, kB);
  conf("29 · no caso B a tarefa tem estrela e o prazo fatal não", await p.locator(`.tq-it[data-tq="${tB1.id}"] .tq-imp`).count() === 1
    && await p.locator(".tq .tq-it", { hasText: "Prazo fatal" }).locator(".tq-imp").count() === 0);

  // 30 · a lista Importante traz o cliente A
  await p.evaluate(() => { visao = "importante"; render(); }); await p.waitForTimeout(500);
  conf("30 · a lista Importante mostra o caso com tarefa marcada", /Cliente Teste A/.test(await p.locator("#meio, main").first().innerText()) && !/Cliente Teste B/.test(await p.locator("#meio, main").first().innerText()));
  await ctx.close();

  // 31 · celular
  ({ p, ctx } = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true }, cA, kA));
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  conf("31 · no celular o cartão com três tarefas não rola de lado", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.locator(".tq").screenshot({ path: path.join(OUT, "31-celular.png") });
  await ctx.close();

  console.log("=== F1107 · tarefas com vários atribuídos e Importante ===");
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
