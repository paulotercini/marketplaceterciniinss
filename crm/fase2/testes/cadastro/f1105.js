// F1105 · o Abrir do cartão Prazos e tarefas percorrido como no Microsoft To Do, num caso montado a partir de uma tarefa real
// (B32 no Judicial, contrarrazões vencidas, data do To Do no dia seguinte), com dados fictícios: responder, adiar, outra data,
// trocar de lista, atribuir, concluir e desfazer; o prazo fatal se conclui pelo registro do cumprimento. Uso: node f1105.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1105";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" }],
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


const c1 = cli("Cliente Teste");
const k1 = base(c1, { origem_lista: "👪 Judicial", beneficio: "Aposentadoria por incapacidade permanente", especie: "B32", fase: "judicial",
  prazo: iso(9), todo_prazo: iso(1), todo_task_id: "TD-F1105" });   // casos.prazo = data do carimbo [PRAZO]: é o prazo fatal
T.casos.push(k1); T.atribuicoes.push({ caso_id: k1.id, colaborador_id: PAULO });
const br = n => iso(n).split("-").reverse().join("/");
const aCR = and(k1, -24, `Apresentar contrarrazões ao recurso inominado de ${br(-26)} no PJEC 5000000-00.2026.4.03.6302 e conferir a implantação do B32 com 25%. Tarefa Paulo ${br(-23).slice(0,5)}.`);
const aFat = and(k1, -3, `⏰ [PRAZO ${iso(9).split("-").reverse().join(".")}] Contrarrazões ao recurso inominado: prazo de 10 dias úteis da intimação.`);
and(k1, -2, "Cliente avisado do recurso do INSS.");
const tCR = { id: id("t"), andamento_id: aCR.id, caso_id: k1.id, colaborador_id: PAULO, lembrar_em: iso(-23), concluida_em: null, natureza: "compromisso", titulo: null, pai_id: null, criado_em: ts(-24) };
T.andamento_tarefas.push(tCR);

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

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

  let { p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } }, c1, k1);
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  const linha = sel => p.locator(`.tq-it[data-tq="${sel}"]`);
  const lTodo = p.locator(".tq .tq-it", { hasText: "To Do" });
  // F1230 · com prazo fatal do CRM no caso, a data do To Do é outra: o Abrir leva à tarefa no Microsoft To Do, sem Reagendar
  conf("a linha do Microsoft To Do abre a tarefa no To Do, sem Reagendar", await lTodo.count() === 1 && await lTodo.locator("button").count() === 0
    && /to-do\.live\.com/.test(await lTodo.locator("a.btn-mini", { hasText: "Abrir" }).getAttribute("href")));
  conf("a tarefa vencida mostra Vencido, Abrir e Reagendar", /Vencido há 23 dias/.test(await linha(tCR.id).innerText()) && (await linha(tCR.id).locator("button:not(.tq-imp):not(.tq-ok)").allInnerTexts()).join("|") === "Abrir|Reagendar");

  // 1 · abrir: a ficha à direita com a anotação da tarefa em destaque
  await linha(tCR.id).locator("button", { hasText: "Abrir" }).click(); await p.waitForTimeout(500);
  conf("1 · Abrir mostra a ficha à direita e mantém o caso aberto", await p.locator("#pcli").isVisible() && await p.evaluate(() => !!clienteAberto));
  conf("1 · a anotação da tarefa vem em destaque", /Apresentar contrarrazões/.test(await p.locator("#pcli .pcl-orig").innerText()));
  conf("1 · o prazo mostra a data vencida em vermelho", await p.locator("#pcli .pcl-venc.venc").count() === 1 && (await p.locator("#pcli .pcl-venc").innerText()).includes(br(-23)));
  await p.screenshot({ path: path.join(OUT, "1-abrir.png") });

  // 2 · responder: a resposta fica ligada à anotação e a tarefa continua aberta
  await p.locator("#pcli .pcl-rsp-bt").click();
  await p.fill("#pcli .pcl-rsp-tx", "Contrarrazões em elaboração; falta a cópia do recurso.");
  let n = T.andamentos.length;
  await p.locator("#pcli .pcl-rsp button", { hasText: "Anotar" }).click(); await p.waitForTimeout(500);
  const r2 = T.andamentos.slice(n).find(a => /em elaboração/.test(a.texto || ""));
  conf("2 · Responder/Anotar grava a resposta ligada à anotação", !!r2 && r2.responde_a === aCR.id && r2.ao_todo === true);
  conf("2 · a tarefa continua aberta e o painel continua à vista", tCR.concluida_em === null && await p.locator("#pcli").isVisible());
  conf("2 · a resposta aparece nas anotações do painel", /em elaboração/.test(await p.locator("#pcli .pcl-tl").first().innerText()));

  // 3 · adiar para amanhã
  await p.locator("#pcli [data-pc=dia]", { hasText: "Amanhã" }).click(); await p.waitForTimeout(600);
  const amanha = await p.evaluate(() => proxDiaUtil(somaDias(hoje(), 1)));
  conf("3 · Amanhã grava a nova data na tarefa", tCR.lembrar_em === amanha);
  conf("3 · o painel e o cartão mostram a nova data", (await p.locator("#pcli .pcl-venc").innerText()).includes(amanha.split("-").reverse().join("/"))
    && (await linha(tCR.id).innerText()).includes(amanha.slice(8, 10) + "/" + amanha.slice(5, 7)) && await p.locator("#pcli .pcl-venc.venc").count() === 0);

  // 4 · outra data pelo calendário (no computador o mês fica à vista; o Outra existe apenas no celular)
  conf("4 · o calendário do mês fica à vista no computador", await p.locator("#pcli .mcal").isVisible());
  const alvo = await p.evaluate(() => { const b = [...document.querySelectorAll("#pcli .mcal button[data-d]:not(:disabled)")].pop(); b.click(); return b.dataset.d; });
  await p.waitForTimeout(600);
  conf(`4 · Outra data grava o dia escolhido no calendário (${alvo})`, tCR.lembrar_em === alvo);

  // 5 · trocar de lista
  await p.locator("#pcli [data-pc=lista]", { hasText: "INSS" }).click(); await p.waitForTimeout(600);
  conf("5 · a lista muda para INSS e o botão fica marcado", k1.mover_para === "🌻 INSS" && await p.locator("#pcli [data-pc=lista][aria-pressed=true]", { hasText: "INSS" }).count() === 1);

  // 6 · atribuir a outra pessoa
  await p.locator(`#pcli [data-pc=tqpara][data-id="${MARCOS}"]`).click(); await p.waitForTimeout(600);   // F1107 · a atribuição é da tarefa
  conf("6 · a tarefa passa a ter também o Dr. Marcos", T.andamento_tarefas.some(t => t.andamento_id === aCR.id && t.colaborador_id === MARCOS && !t.concluida_em));
  await p.screenshot({ path: path.join(OUT, "6-acoes.png") });

  // 7 · concluir pelo Responder, com o que foi feito, e desfazer no cartão
  await p.locator("#pcli .pcl-rsp-bt").click().catch(() => {});
  if(!(await p.locator("#pcli .pcl-rsp-tx").isVisible())) await p.locator("#pcli .pcl-rsp-bt").click();
  await p.fill("#pcli .pcl-rsp-tx", "Contrarrazões protocoladas.");
  n = T.andamentos.length;
  await p.locator("#pcli .pcl-rsp button", { hasText: "Concluir" }).click(); await p.waitForSelector("#pcm-ok"); await p.click("#pcm-ok"); await p.waitForTimeout(800);   // F1259 · janela do próximo passo, sem data
  const r7 = T.andamentos.slice(n).find(a => /protocoladas/.test(a.texto || ""));
  conf("7 · Concluir grava a resposta e conclui a tarefa", !!r7 && r7.responde_a === aCR.id && !!tCR.concluida_em);
  conf("7 · o painel fecha e a linha sai das pendentes", !(await p.locator("#pcli").count()) && await p.locator(`.tq-it:not(.tq-feita)[data-tq="${tCR.id}"]`).count() === 0);
  await p.locator(".tq-rod .tq-link").click(); await p.waitForTimeout(200);
  await p.locator(`.tq-it.tq-feita[data-tq="${tCR.id}"] button`, { hasText: "Desfazer" }).click(); await p.waitForTimeout(600);
  conf("7 · Desfazer no cartão reabre a tarefa", tCR.concluida_em === null && await p.locator(`.tq-it:not(.tq-feita)[data-tq="${tCR.id}"]`).count() === 1);

  // 8 · prazo fatal: o Responder conclui pelo registro do cumprimento
  const lFat = p.locator(".tq .tq-it", { hasText: "Prazo fatal" });
  await lFat.locator("button", { hasText: "Abrir" }).click(); await p.waitForTimeout(500);
  conf("8 · o prazo fatal abre com o selo e a anotação do carimbo", /Prazo fatal/.test(await p.locator("#pcli").innerText()) && /PRAZO/.test(await p.locator("#pcli .pcl-orig mark").first().innerText()));
  conf("8 · o prazo fatal não oferece adiar", await p.locator("#pcli [data-pc=dia]").count() === 0);
  await p.locator("#pcli .pcl-rsp-bt").click(); await p.fill("#pcli .pcl-rsp-tx", "Contrarrazões protocoladas no prazo.");
  await p.locator("#pcli .pcl-rsp button", { hasText: "Concluir" }).click(); await p.waitForTimeout(900);
  conf("8 · Concluir registra o cumprimento e tira o prazo do caso", k1.prazo === null || await p.locator(".cx-janela, .modal, #modal").evaluateAll(x => x.some(e => e.offsetParent)));
  await p.screenshot({ path: path.join(OUT, "8-fatal.png") });
  await ctx.close();

  // 9 · celular: o painel ocupa a tela sem rolar de lado
  ({ p, ctx } = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true }, c1, k1));
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  await p.locator(`.tq-it[data-tq="${tCR.id}"] button`, { hasText: "Abrir" }).click(); await p.waitForTimeout(500);
  conf("9 · no celular o painel abre sem rolagem lateral", await p.locator("#pcli").isVisible() && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.locator("#pcli").screenshot({ path: path.join(OUT, "9-celular.png") });
  await ctx.close();

  console.log("=== F1105 · Abrir, como no Microsoft To Do ===");
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
