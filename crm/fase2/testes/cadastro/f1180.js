// F1180 · a unidade visual das etapas (pedido do Paulo, 10.12.2026): o cliente em Orientação, Aposentadoria futura ou
// Futura com contribuição abre na aba da etapa, com Pergunte à IA no alto e três colunas (Prazos e tarefas, Anotações do
// escritório, o cartão da etapa); o Avisar do cartão Contribuições liga o WhatsApp do plano; o atendimento ganha os
// desfechos Futura e Orientar. Banco simulado e dados fictícios.
// Uso: node f1180.js [pasta-das-fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1180";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "qualidade_planos"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: "22222222-2222-2222-2222-222222222222", nome: "Colaboradora Teste", inicial: "C", ativo: true, papel: "colaborador", cargo: "recepcao" }], clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const E = "c0000000-0000-0000-0000-000000000e75", F = "c0000000-0000-0000-0000-000000000f75", G = "c0000000-0000-0000-0000-000000000a75", H = "c0000000-0000-0000-0000-000000000b75";
const KG = "b0000000-0000-0000-0000-000000000a75", KH = "b0000000-0000-0000-0000-000000000b75";
const I = "c0000000-0000-0000-0000-000000000c75", J = "c0000000-0000-0000-0000-000000000d75";
const KI = "b0000000-0000-0000-0000-000000000c75", KI2 = "b0000000-0000-0000-0000-0000000c2c75", KJ = "b0000000-0000-0000-0000-000000000d75";
const K = "c0000000-0000-0000-0000-000000000175", KK = "b0000000-0000-0000-0000-000000000175", LJ = "l0000000-0000-0000-0000-000000000d75";
const LE = "l0000000-0000-0000-0000-000000000e75", LF = "l0000000-0000-0000-0000-000000000f75", QF = "q0000000-0000-0000-0000-000000000f75";
const iso = n => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); };
const br = s => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
const caso = o => ({ titulo: "", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ...o });
const cli = (id, nome, tel) => ({ id, nome, cpf: "700100" + id.slice(-5), telefone: `5500000000${tel}`, campos: {}, criado_em: "2025-01-01T12:00:00Z" });
T.clientes.push(cli(E, "Cliente Teste Futura", "51"), cli(F, "Cliente Teste Contribui", "52"), cli(G, "Cliente Teste Orientado", "53"), cli(H, "Cliente Teste Formacao", "54"),
  cli(I, "Cliente Teste Antigo", "55"), cli(J, "Cliente Teste Desfecho", "56"), cli(K, "Cliente Teste Falha", "57"));
const DIR = iso(400);
T.lembretes.push({ id: LE, cliente_id: E, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: iso(340), todo_prazo: iso(30),
  detalhes: { anotacoes: [{ data: iso(-3), texto: "Cliente informou que segue trabalhando registrado." }] }, crm: { etapa: "analisado", data_direito: DIR, data_fonte: "análise de direito", analise_id: "a-e" } },
  { id: LF, cliente_id: F, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: iso(200), detalhes: {}, crm: { data_direito: iso(260) } });
T.qualidade_planos.push({ id: QF, cliente_id: F, modalidade: "mensal", codigo: "1406", valor: 303.6, dia: 15, pagar_ate: iso(10), inicio: iso(10).slice(0, 7) + "-01",
  meses: [], aviso_zap: false, ativo: true, finalidade: "aposentadoria", lembrete_id: LF });
T.casos.push(caso({ id: KG, cliente_id: G, titulo: "Cliente Teste Orientado", fase: "encerrado", pre_caso: true, encerrado_em: iso(-2) + "T12:00:00Z",
    precaso: { id: "pc_g1", orientacao: { assunto: "revisão da RMI", texto: "Aguardar a carta de concessão completa.", retomar_em: iso(40), em: iso(-2) + "T12:00:00Z" },
      arquivo: { em: iso(-2) + "T12:00:00Z", origem: "crm", motivo: "Orientação" } }, criado_em: "2026-11-01T12:00:00Z" }),
  caso({ id: KH, cliente_id: H, titulo: "Cliente Teste Formacao", fase: "escritorio", pre_caso: true, precaso: { id: "pc_h1", especie: "Aposentadoria por idade" },
    beneficio: "Aposentadoria por idade", origem_lista: "🙋 Escritório", todo_task_id: "t-h", criado_em: "2026-11-01T12:00:00Z" }),
  // I · a orientação de outubro e um caso aberto (e já encerrado) em novembro: a orientação não volta a valer
  caso({ id: KI, cliente_id: I, titulo: "Cliente Teste Antigo", fase: "encerrado", pre_caso: true, encerrado_em: "2026-10-01T12:00:00Z",
    precaso: { id: "pc_i1", orientacao: { assunto: "BPC", texto: "Sem renda declarada.", em: "2026-10-01T12:00:00Z" } }, criado_em: "2026-09-20T12:00:00Z" }),
  caso({ id: KI2, cliente_id: I, titulo: "Cliente Teste Antigo", fase: "encerrado", pre_caso: false, encerrado_em: "2026-12-01T12:00:00Z", criado_em: "2026-11-05T12:00:00Z" }),
  caso({ id: KJ, cliente_id: J, titulo: "Cliente Teste Desfecho", fase: "escritorio", pre_caso: true, precaso: { id: "pc_j1", especie: "Aposentadoria por idade" },
    beneficio: "Aposentadoria por idade", origem_lista: "🙋 Escritório", todo_task_id: "t-j", criado_em: "2026-11-01T12:00:00Z" }),
  caso({ id: KK, cliente_id: K, titulo: "Cliente Teste Falha", fase: "escritorio", pre_caso: true, precaso: { id: "pc_k1", especie: "Aposentadoria por idade" },
    beneficio: "Aposentadoria por idade", origem_lista: "🙋 Escritório", criado_em: "2026-11-01T12:00:00Z" }));
const L = "c0000000-0000-0000-0000-000000000275", KL = "b0000000-0000-0000-0000-000000000275", QL = "q0000000-0000-0000-0000-000000000275";
const M = "c0000000-0000-0000-0000-000000000375", KM = "b0000000-0000-0000-0000-000000000375", LM = "l0000000-0000-0000-0000-000000000375";
T.clientes.push(cli(L, "Cliente Teste Pendente", "58"), cli(M, "Cliente Teste Card", "59"));
T.casos.push(caso({ id: KL, cliente_id: L, titulo: "Cliente Teste Pendente", fase: "encerrado", pre_caso: true, encerrado_em: iso(-1) + "T12:00:00Z", mover_para: "🙏 Aposentadorias Futuras",
    precaso: { id: "pc_l1", especie: "Aposentadoria por idade", so_lembrete: true, data_direito: iso(300) }, beneficio: "Aposentadoria por idade", criado_em: "2026-11-01T12:00:00Z" }),
  caso({ id: KM, cliente_id: M, titulo: "Cliente Teste Card", fase: "escritorio", pre_caso: true, precaso: { id: "pc_m1", especie: "Aposentadoria por idade" },
    beneficio: "Aposentadoria por idade", origem_lista: "🙋 Escritório", todo_task_id: "t-m", criado_em: "2026-11-01T12:00:00Z" }));
T.qualidade_planos.push({ id: QL, cliente_id: L, modalidade: "mensal", codigo: "1406", valor: 303.6, dia: 15, pagar_ate: iso(12), inicio: iso(12).slice(0, 7) + "-01",
  meses: [], aviso_zap: true, ativo: true, finalidade: "aposentadoria" });
T.lembretes.push({ id: LM, cliente_id: M, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: iso(200), detalhes: {},
  crm: { data_direito: iso(700), data_fonte: "análise de direito" } });
// N · card livre, pré-caso do To Do e Análise de Direito: a Futura pelo botão do caso em formação
const N = "c0000000-0000-0000-0000-000000000376", KN = "b0000000-0000-0000-0000-000000000376", LN = "l0000000-0000-0000-0000-000000000376", DN = iso(450);
T.clientes.push(cli(N, "Cliente Teste Analisado", "60"));
T.casos.push(caso({ id: KN, cliente_id: N, titulo: "Cliente Teste Analisado", fase: "escritorio", pre_caso: true, precaso: { id: "pc_n1", especie: "Aposentadoria por idade" },
  beneficio: "Aposentadoria por idade", origem_lista: "🙋 Escritório", todo_task_id: "t-n", criado_em: "2026-11-01T12:00:00Z" }));
T.lembretes.push({ id: LN, cliente_id: N, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: iso(200), detalhes: {},
  crm: { data_direito: iso(700), data_fonte: "análise de direito" } });
T.analises_direito.push({ id: "a-n", cliente_id: N, data_analise: iso(-1), cenarios: [{ regra: "Regra permanente", data: DN, melhor: true }], detalhes: { data_direito: DN, precaso_id: "pc_n1" } });
// P · card e plano de contribuições, sem pré-caso: o atendimento pelo card e o Arquivar da análise com Cancelar
const P = "c0000000-0000-0000-0000-000000000377", LP = "l0000000-0000-0000-0000-000000000377", QP = "q0000000-0000-0000-0000-000000000377";
T.clientes.push(cli(P, "Cliente Teste Plano", "61"));
T.lembretes.push({ id: LP, cliente_id: P, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: iso(200), detalhes: {}, crm: { data_direito: iso(600) } });
T.qualidade_planos.push({ id: QP, cliente_id: P, modalidade: "mensal", codigo: "1406", valor: 303.6, dia: 15, pagar_ate: iso(20), inicio: iso(20).slice(0, 7) + "-01",
  meses: [], aviso_zap: false, ativo: true, finalidade: "aposentadoria" });
// a anotação do atendimento de H (andamento do pré-caso) segue nas Anotações do escritório depois do Orientar
T.andamentos.push({ id: "and-h1", caso_id: KH, autor_id: "11111111-1111-1111-1111-111111111111", texto: "Cliente trouxe a CTPS antiga para conferir.",
  criado_em: iso(-3) + "T13:00:00Z", origem: "app", excluir: false });
// R · pré-caso aberto no CRM, sem card: a Futura com contribuições e o plano guardado
const R = "c0000000-0000-0000-0000-000000000378", KR = "b0000000-0000-0000-0000-000000000378";
T.clientes.push(cli(R, "Cliente Teste Plano Futura", "62"));
T.casos.push(caso({ id: KR, cliente_id: R, titulo: "Cliente Teste Plano Futura", fase: "escritorio", pre_caso: true, precaso: { id: "pc_r1", especie: "Aposentadoria por idade" },
  beneficio: "Aposentadoria por idade", criado_em: "2026-11-01T12:00:00Z" }));
const DJ = iso(500);
T.analises_direito.push({ id: "a-e", cliente_id: E, data_analise: iso(-20), cenarios: [{ regra: "Transição EC 103, art. 18", data: DIR, melhor: true }], detalhes: {} },
  { id: "a-j", cliente_id: J, data_analise: iso(-1), cenarios: [{ regra: "Regra permanente", data: DJ, melhor: true }], detalhes: { data_direito: DJ } });

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_passos_tudo", "1");
    localStorage.setItem("crm_tema", "v10");
    localStorage.setItem("crm_dash_caso", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  // com a máquina carregada a ficha demora: espera o painel do cliente e só então o respiro de sempre
  const abrir = async id => { await p.evaluate(i => { clienteAberto = null; _atendAberto.delete(i); abrirFicha(i); }, id);
    await p.waitForFunction(i => clienteAberto === i && !!document.querySelector("#detalhe .painel.ativo"), id, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(700); };
  // o pedido que o Pergunte à IA manda à função (a resposta é simulada aqui)
  const pedidoIA = (cliId, tema) => p.evaluate(async ([c, t]) => { const o = api; let corpo = null;
    api = async (u, op) => { if (/caso_claude/.test(u)) { corpo = JSON.parse(op.body); return { texto: "ok" }; } return o(u, op); };
    try { await perguntarIA("cli:" + c, "o que foi combinado?", t); } finally { api = o; } return corpo ? corpo.pedido : ""; }, [cliId, tema]);
  const txt = s => p.evaluate(q => [...document.querySelectorAll(q)].map(e => e.textContent.replace(/\s+/g, " ").trim()).join(" | "), s);
  // F1416 · a etapa saiu do menu e é item do Casos ▾: a "aba" da etapa conta como presente quando o item está na lista
  const abas = () => p.evaluate(() => { const t = [...document.querySelectorAll(".mt")].filter(b => b.offsetParent).map(b => b.textContent.trim());
    const bt = document.getElementById("btn-processos"); if (!bt) return t;
    bt.click(); const it = document.querySelector("#menu-processos .mp-un b"); const u = etapaUnidade(clienteAberto); fecharMenuProcessos();
    return it && u ? [...t, UN_ABA[u.etapa]] : t; });
  const selo = () => txt("#detalhe .cli-st");
  const avisoTxt = () => p.evaluate(() => ["aviso", "aviso-extra"].map(id => (document.getElementById(id) || {}).textContent || "").join(" "));   // VIS-03 · com Desfazer na tela, o aviso novo vai ao #aviso-extra

  // E · aposentadoria futura sem plano: abre na unidade
  await abrir(E);
  conf("a ficha da futura abre na aba da etapa", await p.evaluate(() => abaAtiva === ABA_UNIDADE && !!document.querySelector(".painel.ativo .un")));
  const aE = await abas();
  conf(`o menu tem a aba Futura (${aE.join(", ")})`, aE.includes("Futura"));
  conf("F1416 · sem aba da etapa no menu; a Futura é item do Casos ▾", await p.locator(".mt-un").count() === 0);
  await p.click("#btn-processos"); await p.click("#menu-processos .mp-un"); await p.waitForTimeout(300);
  conf("F1416 · o item Aposentadoria futura do Casos ▾ abre a unidade", await p.evaluate(() => abaAtiva === ABA_UNIDADE && !!document.querySelector(".painel.ativo .un")));
  conf("o selo ao lado do nome diz Aposentadoria futura", /^Aposentadoria futura$/.test(await selo()) && !(await p.evaluate(() => document.querySelector(".un-cab"))));
  conf("Pergunte à IA no alto, sobre a aposentadoria futura", await p.evaluate(() => { const u = document.querySelector(".un"), b = u.querySelector(".ia-barra"), g = u.querySelector(".un-grade");
    return !!b && !!g && (b.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING) && /aposentadoria futura/.test(b.querySelector("input").placeholder); }));
  conf("três colunas lado a lado na tela larga", await p.evaluate(() => { const g = document.querySelector(".un-grade"); const cs = [...g.children].map(x => x.getBoundingClientRect());
    return g.children.length === 3 && cs[0].right <= cs[1].left + 1 && cs[1].right <= cs[2].left + 1 && Math.abs(cs[0].top - cs[2].top) < 2; }));
  const pz = await txt(".un-tq");
  conf("Prazos e tarefas no cartão do caso em formação: o prazo do To Do, o pedido de documentos e o direito provável", await p.evaluate(() => !!document.querySelector(".un .tq .tq-cab"))
    && pz.includes(br(iso(30)).slice(0, 5)) && /Prazo no To Do/.test(pz) && /Juntar os documentos/.test(pz) && pz.includes(br(DIR).slice(0, 5)) && /Direito provável/.test(pz) && !/Concluir em/.test(pz));
  conf("a data de outro ano traz o ano (o direito provável de daqui a 400 dias)", pz.includes(br(DIR)));
  conf("Anotações do escritório: a do To Do, com Escrever", /segue trabalhando registrado/.test(await txt(".un-notas")) && await p.locator(".un-notas .an-esc textarea").count() === 1 && await p.locator(".un-notas .db-cab .un-mais, .un-tq .un-mais").count() === 0);
  const bf = await txt(".un-futuro");
  conf("Benefício futuro: espécie, regra, data provável e etapa, com Atender, Abrir e Arquivar", /Aposentadoria por idade/.test(bf) && /Transição EC 103, art\. 18/.test(bf) && bf.includes(br(DIR)) && /Analisado/.test(bf) && /Atender/.test(bf) && /Abrir/.test(bf) && /Arquivar/.test(bf));
  conf("a futura sem plano não tem o cartão Contribuições: o Planejar fica no Benefício futuro", await p.evaluate(() => !document.querySelector(".un-contrib")) && /Planejar/.test(bf));
  // o Em atendimento fica entre o Monitorando e o Analisado: nenhum passo é o atual
  await p.evaluate(l => { const c = D.lembretes.find(x => x.id === l); c._crm = c.crm; c.crm = { ...c.crm, etapa: "atendimento", analise_id: null }; repintarFicha(); }, LE);
  await p.waitForTimeout(200);
  conf("Em atendimento: o Monitorando feito e nenhum passo marcado como atual", await p.evaluate(() => !document.querySelector(".un-passos [aria-current]")
    && document.querySelector(".un-passos li").classList.contains("ok") && !document.querySelector(".un-passos li.at")) && /Em atendimento/i.test(await txt(".un-futuro")));
  await p.evaluate(l => { const c = D.lembretes.find(x => x.id === l); c.crm = c._crm; delete c._crm; repintarFicha(); }, LE);
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(OUT, "01-futura.png"), fullPage: true });

  // F1430 · a tarefa do cliente sem caso nasce no Anotar, pelo card (Atribuir a e Prazo), sem Prazo fatal
  banco.escritas.length = 0;
  const unTa = p.locator(".un-notas .an-esc textarea");
  await unTa.fill("Ligar para conferir o CNIS");
  conf("o card da unidade tem Atribuir a e Prazo, sem Prazo fatal", await p.locator(".un-notas .pa-tf-op").isVisible() && await p.locator(".un-notas [data-pc=pa-fatal]").count() === 0);
  const amanha = await p.locator(".un-notas [data-pc=pa-dia]").last().getAttribute("data-data");
  await p.locator(".un-notas [data-pc=pa-dia]").last().click();
  await p.locator(".un-notas .an-esc .btn-mini.forte").click();
  await p.waitForTimeout(600);
  const wT = banco.escritas.find(x => x.m === "POST" && x.t === "tarefas"), cT = wT && [].concat(wT.corpo)[0];
  conf("Anotar com prazo grava a tarefa do cliente sem caso, de quem escreve", cT && cT.cliente_id === E && cT.caso_id === null && cT.prazo === amanha && !!cT.particular_de);
  conf("e a tarefa aparece na coluna, com Feita", /Ligar para conferir o CNIS/.test(await txt(".un-tq")) && /Feita/.test(await txt(".un-tq")));
  // sem pessoa e sem prazo, o Anotar grava a anotação no cliente já distribuída (não acende o "para distribuir")
  banco.escritas.length = 0;
  await p.locator(".un-notas .an-esc textarea").fill("Cliente pediu retorno por telefone em janeiro.");
  await p.locator(".un-notas .an-esc .btn-mini.forte").click();
  await p.waitForTimeout(900);
  const wEs = banco.escritas.filter(x => x.m === "PATCH" && x.t === "clientes").pop(), nEs = wEs && ((wEs.corpo.campos || {}).atendimento || []).slice(-1)[0];
  conf("Anotar sem card grava a anotação já distribuída: o botão Anotações rápidas não acende e a coluna a mostra", nEs
    && nEs.distribuida && nEs.distribuida.unidade === true && await p.evaluate(() => !document.querySelector(".det-notas.on")) && !banco.escritas.some(x => x.t === "tarefas")
    && /retorno por telefone em janeiro/.test(await txt(".un-notas")));
  // mais de seis datas: o ver todos abre a lista inteira
  await p.evaluate(c => { for (let n = 1; n <= 5; n++) D.tarefas.push({ id: "tx" + n, cliente_id: c, caso_id: null, titulo: `📌 x: tarefa ${n}`, prazo: new Date(Date.now() + (50 + n) * 864e5).toISOString().slice(0, 10) }); repintarFicha(); }, E);
  await p.waitForTimeout(300);
  const nIt = await p.evaluate(() => document.querySelectorAll(".painel.ativo .un-tq .tq-it").length);
  conf(`seis linhas à vista e "ver todos" com o total (${nIt})`, nIt === 6 && /ver todos \(9\)/.test(await txt(".un-tq .tq-rod")));
  await p.click(".un-tq .tq-link");
  await p.waitForTimeout(300);
  conf("o ver todos mostra as nove datas", await p.evaluate(() => document.querySelectorAll("#modal .un-tq .tq-it").length === 9));
  await p.evaluate(() => { fecharCaixa(); D.tarefas = D.tarefas.filter(t => !/^tx/.test(t.id)); });

  // F · futura com contribuição
  await abrir(F);
  conf("o selo ao lado do nome diz Futura com contribuição e a aba diz Contribuição", /^Futura com contribuição$/.test(await selo()) && (await abas()).includes("Contribuição"));
  const ct = await txt(".un-contrib");
  conf("Contribuições: a competência em aberto (a primeira do plano), as seguintes e o andamento", /Em aberto/.test(ct) && ct.includes(`competência ${br(iso(10)).slice(3)} · pagar até ${br(iso(10))}`)
    && /Seguintes/.test(ct) && new RegExp(`primeira guia em ${br(iso(10))}`).test(ct));
  conf("o Avisar fica no alto do cartão e o Incluir junto do Abrir do plano", await p.evaluate(() => !!document.querySelector(".un-contrib .db-cab [data-un-avisar]")
    && /Incluir/.test(document.querySelector(".un-contrib .un-plano .un-bts").textContent) && !document.querySelector(".un-contrib .db-cab .un-mais:not([data-un-avisar])")));
  conf("Contribuições: a guia, o valor, a forma, a finalidade e os próximos vencimentos", /GPS código 1406/.test(ct) && /303,60/.test(ct) && /todo mês/.test(ct) && /aposentadoria/.test(ct) && ct.includes(br(iso(10))));
  conf("o Avisar começa desligado", await p.evaluate(() => document.querySelector('.un-contrib [data-un-avisar]').getAttribute("data-un-avisar") === "desligado" && document.querySelector('.un-contrib [data-un-avisar]').textContent.trim() === "Avisar"));
  banco.escritas.length = 0;
  await p.click('.un-contrib [data-un-avisar]');
  await p.waitForTimeout(500);
  const wQ = banco.escritas.find(x => x.m === "PATCH" && x.t === "qualidade_planos");
  conf("o Avisar liga o WhatsApp automático do plano", wQ && wQ.corpo.aviso_zap === true);
  conf("e o cartão mostra o aviso ligado, com a data do aviso", await p.evaluate(() => document.querySelector('.un-contrib [data-un-avisar]').getAttribute("data-un-avisar") === "ligado") && /aviso no WhatsApp em \d\d\/\d\d/.test(await txt(".un-contrib")) && /1º dia útil do mês/.test(await txt(".un-contrib")));
  conf("o botão passa a dizer Aviso ligado, com nome fixo e aria-pressed", await p.evaluate(() => { const b = document.querySelector('.un-contrib [data-un-avisar]');
    return b.textContent.trim() === "Aviso ligado" && b.getAttribute("aria-pressed") === "true" && b.getAttribute("aria-label") === "Aviso pelo WhatsApp"; }));
  conf("depois de repintar, o foco do teclado volta ao Avisar", await p.evaluate(() => document.activeElement && document.activeElement.matches(".un-contrib [data-un-avisar]")));
  // o fim do plano é a data da última guia (o mês final guardado no dia 28 não é data de pagamento)
  conf("o Andamento do plano com fim diz a data da última guia, não o dia 28", await p.evaluate(() => {
    const t = unAndamento({ modalidade: "mensal", dia: 15, pagar_ate: "2026-11-15", inicio: "2026-10-01", fim: "2027-03-28" });
    return /a última em 15\/03\/2027/.test(t) && !/28\/03/.test(t); }));
  const pedF = await pedidoIA(F, "futura");
  conf("o Pergunte à IA da Futura leva o card e o plano: espécie, data provável, guia e próximas guias", /Etapa do cliente no CRM/.test(pedF) && /Futura com contribuição/.test(pedF)
    && pedF.includes(iso(260)) && /GPS código 1406/.test(pedF) && /proximas_guias/.test(pedF) && pedF.includes(iso(10)));
  conf("Gerar guia abre o SAL da Receita em nova aba (GPS)", await p.evaluate(() => { const a = [...document.querySelectorAll(".un-contrib a.btn-mini")].find(x => x.textContent.trim() === "Gerar guia");
    return !!a && a.href.startsWith("https://sal.rfb.gov.br") && a.target === "_blank" && /noopener/.test(a.rel); }));
  conf("cada vencimento lê \"competência mm/aaaa · pagar até dd/mm/aaaa\"", /competência \d\d\/\d{4} · pagar até \d\d\/\d\d\/\d{4}/.test(await txt(".un-contrib li")));
  conf("o aviso cuja data já passou não aparece", await p.evaluate(() => [...document.querySelectorAll(".un-contrib li")].every(li => {
    const m = li.textContent.match(/pagar até (\d\d)\/(\d\d)\/(\d{4})/), d = m && `${m[3]}-${m[2]}-${m[1]}`; return !d || qualidadeAviso(d) >= hoje() || !/aviso/.test(li.textContent); })));
  await p.screenshot({ path: path.join(OUT, "02-contribuicao.png"), fullPage: true });

  // G · orientação
  await abrir(G);
  conf("a orientação abre na aba Orientação", (await abas()).includes("Orientação") && await p.evaluate(() => abaAtiva === ABA_UNIDADE));
  const or = await txt(".un-orient");
  conf("Orientação prestada: assunto, orientação e retomar em, com Virar pré-caso", /revisão da RMI/.test(or) && /carta de concessão/.test(or) && or.includes(br(iso(40))) && /Virar pré-caso/.test(or));
  conf("o selo ao lado do nome diz Orientação", /^Orientação$/.test(await selo()));
  const pedG = await pedidoIA(G, "orientacao");
  conf("o Pergunte à IA da Orientação leva o assunto, o que foi orientado e o retomar", /revisão da RMI/.test(pedG) && /carta de concessão completa/.test(pedG) && pedG.includes(iso(40)));
  conf("sem o mover_para, nada falta no To Do", !(await p.evaluate(() => document.querySelector(".un-orient [data-un-todo]"))));
  conf("o retomar entra em Prazos e tarefas", (await txt(".un-tq")).includes(br(iso(40)).slice(0, 5)) && /Retomar a orientação/.test(await txt(".un-tq")));
  conf("a orientação não se repete nas Anotações", !/Aguardar a carta/.test(await txt(".un-notas")));
  conf("o cartão tem Pré-caso e Encerrar", /Encerrar/.test(or));
  await p.screenshot({ path: path.join(OUT, "03-orientacao.png"), fullPage: true });
  banco.escritas.length = 0;
  await p.click('.un-orient button:has-text("Encerrar")');
  await p.waitForTimeout(700);
  const wE = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos" && x.corpo.precaso);
  conf("Encerrar grava quando a orientação acabou", wE && wE.corpo.precaso.orientacao.encerrada_em && wE.corpo.precaso.orientacao.assunto === "revisão da RMI");
  conf("e a ficha sai da unidade (sem a aba Orientação, selo de inativo)", await p.evaluate(() => abaAtiva === 0) && !(await abas()).includes("Orientação") && !/Orientação prestada/.test(await txt("#detalhe")));
  banco.escritas.length = 0;
  await p.click("#aviso .aviso-bt");
  await p.waitForTimeout(700);
  const wDz = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos" && x.corpo.precaso);
  conf("Desfazer devolve a orientação aberta e a ficha à aba Orientação", wDz && wDz.corpo.precaso.orientacao && !wDz.corpo.precaso.orientacao.encerrada_em
    && await p.evaluate(() => abaAtiva === ABA_UNIDADE) && (await abas()).includes("Orientação"));
  // a tarefa do retorno que o banco recusa concluir fica aberta, e o aviso diz onde concluir
  await p.evaluate(([c, k]) => { D.tarefas.push({ id: "tg1", cliente_id: c, caso_id: null, titulo: "↩ Cliente Teste Orientado: retomar a orientação", prazo: new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10), concluida: false });
    const x = D.casoPorId.get(k); x.precaso = { ...x.precaso, orientacao: { ...x.precaso.orientacao, tarefa_id: "tg1" } };
    window._apiOrig = api; api = async (u, o) => { if (/\/tarefas/.test(u) && o && o.method === "PATCH") throw new Error("falha simulada"); return window._apiOrig(u, o); }; repintarFicha(); }, [G, KG]);
  await p.waitForTimeout(300);
  await p.click('.un-orient button:has-text("Encerrar")');
  await p.waitForTimeout(700);
  conf("o banco recusa concluir o retorno: a tarefa segue aberta e o aviso manda concluir em Prazos e tarefas", /segue aberta: conclua em Prazos e tarefas/.test(await avisoTxt())
    && await p.evaluate(() => D.tarefas.find(t => t.id === "tg1").concluida === false));
  await p.evaluate(() => { api = window._apiOrig; });
  await p.click("#aviso .aviso-bt");
  await p.waitForTimeout(700);
  // o Desfazer que o banco recusa avisa, e a orientação segue encerrada (nada some calado)
  await p.click('.un-orient button:has-text("Encerrar")');
  await p.waitForTimeout(700);
  await p.evaluate(() => { window._apiOrig = api; api = async (u, o) => { if (/\/casos/.test(u) && o && o.method === "PATCH") throw new Error("falha simulada"); return window._apiOrig(u, o); }; });
  await p.click("#aviso .aviso-bt");
  await p.waitForTimeout(700);
  conf("o Desfazer que o banco recusa avisa Não desfiz e a orientação segue encerrada", /Não desfiz/.test(await avisoTxt())
    && await p.evaluate(k => !!D.casoPorId.get(k).precaso.orientacao.encerrada_em, KG));
  await p.evaluate(k => { api = window._apiOrig; delete D.casoPorId.get(k).precaso.orientacao.encerrada_em; }, KG);   // a orientação volta para o celular

  // I · a orientação antiga não volta a valer depois de um caso aberto após ela
  await abrir(I);
  conf("a orientação anterior a um caso não abre a unidade", await p.evaluate(() => abaAtiva !== ABA_UNIDADE && !etapaUnidade(clienteAberto)) && !(await abas()).includes("Orientação"));

  // H · pré-caso vivo: os desfechos Futura e Orientar; Orientar encerra e mostra a unidade
  await abrir(H);
  conf("o pré-caso vivo não abre na unidade (fica sem a aba da etapa)", await p.evaluate(() => abaAtiva !== ABA_UNIDADE) && !(await abas()).some(t => /^(Futura|Orientação)$/.test(t)));
  await p.evaluate(([c, k]) => abrirPreCasoDe(c, k), [H, "pc_h1"]);
  await p.waitForTimeout(800);
  conf("o selo Em formação fica ao lado do nome, como as etapas, e não na segunda linha", await p.evaluate(() => {
    const b = document.querySelector("#detalhe .cli-casos .cli-st.atend"); return !!b && /^Em formação/.test(b.textContent.trim()) && !document.querySelector("#detalhe .linha2 .cli-st.atend"); }));
  await p.screenshot({ path: path.join(OUT, "06-em-formacao.png") });
  conf("Em formação na mesma moldura: Anotações do escritório, as colunas na mesma linha e o Prazos vazio com respiro", await p.evaluate(() => {
    const t = document.querySelector(".db-desp h3"), e = document.querySelector(".caso-esq .tq"), d = document.querySelector(".db-desp"), v = document.querySelector(".caso-esq .tq-vazio");
    return !!t && t.textContent.trim() === "Anotações do escritório" && !!e && !!d && Math.abs(e.getBoundingClientRect().top - d.getBoundingClientRect().top) < 2
      && !!v && parseFloat(getComputedStyle(v).paddingLeft) >= 10 && ![...document.querySelectorAll(".tl-vazio")].some(x => x.offsetParent); }));
  // F1427 · a tarefa do caso em formação nasce no Anotar: texto, Atribuir a e Prazo no card abaixo do campo
  banco.escritas.length = 0;
  const campoPc = p.locator(".esc-v12 textarea").first();
  await campoPc.fill("pedir o CNIS atualizado");
  const qBts = p.locator(".esc-v12 [data-pc=pa-quem]");
  conf("F1427 · Atribuir a não vem com ninguém marcado", (await qBts.count()) >= 2 && (await p.locator(".esc-v12 [data-pc=pa-quem][aria-pressed=true]").count()) === 0);
  await qBts.nth(0).click(); await qBts.nth(1).click();
  const btAm = p.locator(".esc-v12 [data-pc=pa-dia]", { hasText: "Amanhã" }), dAm = await btAm.getAttribute("data-data"); await btAm.click();
  const btAnotar = p.locator(".esc-v12 .an-esc .btn-mini.forte");
  await btAnotar.click();
  await p.waitForTimeout(900);
  conf("Em formação: o Anotar com Atribuir a e Prazo cria a tarefa do caso com a data, e ela aparece no cartão", (() => { const wTa = banco.escritas.find(x => x.m === "POST" && x.t === "andamentos"), wTt = banco.escritas.find(x => x.m === "POST" && x.t === "andamento_tarefas");
    return wTa && wTa.corpo.caso_id === KH && wTa.corpo.texto === "pedir o CNIS atualizado" && wTt && [].concat(wTt.corpo).length === 2 && [].concat(wTt.corpo)[0].lembrar_em === dAm && [].concat(wTt.corpo)[0].caso_id === KH; })() && /pedir o CNIS atualizado/.test(await txt(".caso-esq .tq")));
  await p.evaluate(() => { window._apiOrig = api; api = async (u, o) => { if (/\/andamento_tarefas/.test(u) && o && o.method === "POST") throw new Error("falha simulada"); return window._apiOrig(u, o); }; });
  banco.escritas.length = 0;
  await campoPc.fill("conferir a CTPS"); await qBts.nth(0).click(); await btAnotar.click();
  await p.waitForTimeout(900);
  await p.evaluate(() => { api = window._apiOrig; });
  const wTf = banco.escritas.find(x => x.m === "POST" && x.t === "andamentos" && x.corpo.texto === "conferir a CTPS");
  conf("a tarefa que não grava apaga a anotação criada para ela (o tente de novo não repete a anotação)", wTf && /Não gravei a tarefa/.test(await avisoTxt())
    && banco.escritas.some(x => x.m === "DELETE" && x.t === "andamentos") && !T.andamentos.some(a => a.texto === "conferir a CTPS"));
  conf("o fim do atendimento tem Criar, Futura, Orientar e Encerrar", await p.evaluate(k => { const h = gerarPcHtml(D.casoPorId.get(k)); return ["Criar", "Futura", "Orientar", "Encerrar"].every(r => h.includes(`>${r}<`)); }, KH));
  // o Orientar pelo botão do fim do atendimento (Análise de Direito)
  await p.evaluate(c => abrirAtendimentoDe(c, "pc_h1"), H); await p.waitForTimeout(500);
  // antes, uma anotação pela gaveta Anotações do atendimento (campos.atendimento, com o pré-caso)
  await p.evaluate(() => { const ta = document.getElementById("atend-nota"); ta.value = "Combinado trazer o PPP da usina."; ta.closest(".an-esc").querySelector(".btn-mini").click(); });
  await p.waitForTimeout(700);
  await p.evaluate(() => irSubCad("direito")); await p.waitForTimeout(300);
  banco.escritas.length = 0;
  await p.click(`[data-pc-orientar="${KH}"]`);
  await p.waitForSelector('[data-pcm="assunto"]');
  await p.fill('[data-pcm="assunto"]', "aposentadoria por idade");
  await p.fill('[data-pcm="texto"]', "Faltam contribuições; voltar com o CNIS atualizado.");
  await p.fill('[data-pcm="retomar"]', iso(60));
  await p.click("#pcm-ok");
  await p.waitForTimeout(900);
  const wC = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos" && x.corpo.precaso && x.corpo.precaso.orientacao);
  conf("Orientar encerra o pré-caso com a orientação e pede a conclusão da tarefa do To Do (mover_para concluir)", wC && wC.corpo.fase === "encerrado" && wC.corpo.mover_para === "concluir" && wC.corpo.precaso.orientacao.retomar_em === iso(60) && wC.corpo.precaso.arquivo.motivo === "Orientação");
  conf("até 31/12 (ponte desligada) o aviso manda concluir a tarefa no To Do e diz que o retorno é tarefa do CRM", /conclua a tarefa da lista 🙋 Escritório no Microsoft To Do/.test(await avisoTxt())
    && new RegExp(`o retorno de ${br(iso(60))} fica como tarefa do CRM`).test(await avisoTxt()));
  const wR = banco.escritas.find(x => x.m === "POST" && x.t === "tarefas");
  conf("o retorno combinado vira tarefa do CRM na data", wR && wR.corpo.cliente_id === H && wR.corpo.prazo === iso(60) && /retomar a orientação/.test(wR.corpo.titulo));
  conf("a tarefa é criada antes e o id dela fica na orientação", wR && wC && wC.corpo.precaso.orientacao.tarefa_id === (await p.evaluate(() => (D.tarefas.find(t => /retomar a orientação/.test(t.titulo || "") && t.cliente_id === clienteAberto) || {}).id)));
  conf("a ficha passa à aba Orientação", await p.evaluate(() => abaAtiva === ABA_UNIDADE) && /aposentadoria por idade/.test(await txt(".un-orient")));
  conf("o retorno aparece uma vez só, como tarefa com Feita", await p.evaluate(d => [...document.querySelectorAll(".painel.ativo .un-tq .tq-it")].filter(e => e.textContent.includes(d)).length === 1, br(iso(60)).slice(0, 5))
    && /Retorno/.test(await txt(".un-tq")) && /Feita/.test(await txt(".un-tq")));
  conf("a tarefa criada no caso em formação segue no Prazos e tarefas depois do Orientar, com Feita", /pedir o CNIS atualizado/.test(await txt(".un-tq"))
    && await p.evaluate(() => !!document.querySelector('.painel.ativo .un-tq .tq-it:has(button[onclick^="unConcluirTq"])')));
  banco.escritas.length = 0;
  await p.click('.painel.ativo .un-tq .tq-it:has-text("pedir o CNIS atualizado") button:has-text("Feita")');
  await p.waitForSelector("#pcm-ok");
  // F1259 · a conclusão pede o resultado e o próximo passo; sem data, conclui sem próximo passo
  conf("F1259 · Feita abre a janela com Resultado e Próximo passo", await p.evaluate(() => !!document.querySelector('[data-pcm="resultado"]') && !!document.querySelector('.td-jan .td-px') && !!document.querySelector('.td-jan [data-pcm="data"]')));
  await p.click("#pcm-ok");
  await p.waitForTimeout(900);
  const wTq = banco.escritas.find(x => x.m === "PATCH" && x.t === "andamento_tarefas");
  conf("Feita conclui a tarefa do caso em formação e ela sai da coluna", wTq && !!wTq.corpo.concluida_em && !/pedir o CNIS atualizado/.test(await txt(".un-tq"))
    && !banco.escritas.some(x => x.m === "POST" && x.t === "andamento_tarefas"));
  await p.click("#aviso .aviso-bt");
  await p.waitForTimeout(900);
  conf("o Desfazer reabre a tarefa e ela volta à coluna", /pedir o CNIS atualizado/.test(await txt(".un-tq")));
  conf("o cartão diz o que falta no To Do enquanto a tarefa não se conclui", /Falta concluir a tarefa da lista 🙋 Escritório/.test(await txt(".un-orient")));
  conf("a anotação da gaveta do atendimento também segue nas Anotações do escritório", /PPP da usina/.test(await txt(".un-notas")));
  conf("as Anotações do escritório trazem a anotação do atendimento, com a data e o autor", /CTPS antiga/.test(await txt(".un-notas")) && await p.locator(".un-notas .an-avf[title^=Paulo]").count() > 0
    && (await txt(".un-notas")).includes(br(iso(-3))));
  // o retorno segue a tarefa: remarcada, o cartão mostra a data nova; Feita, mostra o retorno feito
  await p.evaluate(d => { const t = D.tarefas.find(x => /retomar a orientação/.test(x.titulo || "") && x.cliente_id === clienteAberto); t.prazo = d; repintarFicha(); }, iso(70));
  await p.waitForTimeout(200);
  conf("Retomar em segue a data da tarefa remarcada", (await txt(".un-orient")).includes(br(iso(70))) && !(await txt(".un-orient")).includes(br(iso(60))));
  banco.escritas.length = 0;
  await p.click('.painel.ativo .un-tq .tq-it:has-text("Retorno") button:has-text("Feita")');
  await p.waitForTimeout(600);
  const wFe = banco.escritas.find(x => x.m === "PATCH" && x.t === "tarefas");
  conf("Feita dá a tarefa do retorno por concluída", wFe && wFe.corpo.concluida === true && /retorno feito/.test(await txt(".un-orient")) && !/Retorno/.test(await txt(".un-tq")));
  // Virar pré-caso: o pré-caso nasce e o retorno combinado se dá por feito
  await p.evaluate(() => { const t = D.tarefas.find(x => /retomar a orientação/.test(x.titulo || "") && x.cliente_id === clienteAberto); t.concluida = false; repintarFicha(); });
  await p.waitForTimeout(200);
  // um Desfazer do Orientar ainda na tela não pode reabrir o pré-caso antigo ao lado do novo
  await p.evaluate(() => { window._velho = false; avisoDesfazer("Orientação registrada", async () => { window._velho = true; }); });
  banco.escritas.length = 0;
  await p.click('.un-orient button:has-text("Virar pré-caso")');
  await p.waitForTimeout(1200);
  conf("Virar pré-caso tira da tela o Desfazer do Orientar", await p.evaluate(async () => { const b = document.querySelector("#aviso.com-bt .aviso-bt"); if (b) { b.click(); await new Promise(r => setTimeout(r, 300)); } return window._velho === false; }));
  const wPn = banco.escritas.find(x => x.m === "POST" && x.t === "casos" && x.corpo.pre_caso), wPt = banco.escritas.find(x => x.m === "PATCH" && x.t === "tarefas");
  conf("Virar pré-caso abre o pré-caso novo e conclui a tarefa do retorno", wPn && wPn.corpo.cliente_id === H && wPt && wPt.corpo.concluida === true
    && await p.evaluate(() => !etapaUnidade(clienteAberto) && abaAtiva !== ABA_UNIDADE));

  // K · se a orientação não grava, a tarefa do retorno criada antes se conclui (nada fica pendurado)
  await abrir(K);
  banco.escritas.length = 0;
  await p.evaluate(() => { window._pcOrig = patchCaso; patchCaso = async () => { throw new Error("falha simulada"); }; });
  await p.evaluate(([c, k]) => { moverPreCaso(c, k, "orientacao"); }, [K, KK]);
  await p.waitForSelector('[data-pcm="assunto"]');
  await p.fill('[data-pcm="assunto"]', "BPC");
  await p.fill('[data-pcm="texto"]', "Sem renda; voltar com o CadÚnico.");
  await p.fill('[data-pcm="retomar"]', iso(20));
  await p.click("#pcm-ok");
  await p.waitForTimeout(900);
  await p.evaluate(() => { patchCaso = window._pcOrig; });
  const wKp = banco.escritas.find(x => x.m === "POST" && x.t === "tarefas"), wKc = banco.escritas.find(x => x.m === "PATCH" && x.t === "tarefas");
  conf("falha ao gravar a orientação: a tarefa do retorno se conclui e o pré-caso fica vivo", wKp && wKc && wKc.corpo.concluida === true
    && /Não foi possível gravar/.test(await avisoTxt()) && await p.evaluate(k => D.casoPorId.get(k).fase === "escritorio" && !etapaUnidade(clienteAberto), KK));
  // o pré-caso aberto no CRM não tem tarefa no To Do: o Orientar não manda concluir nada (sem mover_para, sem nota)
  banco.escritas.length = 0;
  await p.evaluate(([c, k]) => { moverPreCaso(c, k, "orientacao"); }, [K, KK]);
  await p.waitForSelector('[data-pcm="assunto"]');
  await p.fill('[data-pcm="assunto"]', "BPC");
  await p.fill('[data-pcm="texto"]', "Sem renda; voltar com o CadÚnico.");
  await p.fill('[data-pcm="retomar"]', iso(20));
  await p.click("#pcm-ok");
  await p.waitForTimeout(900);
  const wKo = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos" && x.corpo.precaso && x.corpo.precaso.orientacao);
  conf("sem tarefa no To Do, o Orientar não pede concluir nada (mover_para vazio, aviso e cartão sem o To Do)", wKo && wKo.corpo.mover_para === null
    && /o cliente sai da lista Escritório/.test(await avisoTxt()) && !/Microsoft To Do/.test(await avisoTxt()) && !(await p.evaluate(() => document.querySelector(".un-orient [data-un-todo]"))));
  // o Desfazer que o banco recusa avisa, e a tarefa do retorno não se conclui antes da orientação voltar
  await p.evaluate(() => { window._pcOrig = patchCaso; patchCaso = async () => { throw new Error("falha simulada"); }; });
  banco.escritas.length = 0;
  await p.click("#aviso .aviso-bt");
  await p.waitForTimeout(700);
  await p.evaluate(() => { patchCaso = window._pcOrig; });
  conf("Desfazer recusado no Orientar: aviso Não desfiz e a tarefa do retorno segue aberta", /Não desfiz/.test(await avisoTxt())
    && !banco.escritas.some(x => x.t === "tarefas") && await p.evaluate(() => D.tarefas.some(t => t.cliente_id === clienteAberto && /retomar a orientação/.test(t.titulo || "") && !t.concluida)));
  await p.evaluate(k => Object.assign(D.casoPorId.get(k), { fase: "escritorio", mover_para: null, encerrado_em: null, precaso: { id: "pc_k1", especie: "Aposentadoria por idade" } }), KK);   // volta ao caso em formação, para o celular

  // L · a Futura ainda sem card, nascida no CRM (sem tarefa no To Do), com plano e aviso
  await abrir(L);
  conf("sem tarefa no To Do, a Futura pede criar a tarefa nas Aposentadorias Futuras (não mover)", /Falta criar a tarefa do cliente na lista 🙏 Aposentadorias Futuras/.test(await txt(".un-futuro")));
  banco.escritas.length = 0;
  await p.click(".un-futuro [data-un-atender]");
  await p.waitForTimeout(700);
  const wLa = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos");
  conf("sem tarefa no To Do, o Atender reabre sem mover_para e sem falar do To Do", wLa && wLa.corpo.fase === "escritorio" && wLa.corpo.mover_para === null
    && /Pré-caso de volta ao atendimento/.test(await avisoTxt()) && !/Microsoft To Do/.test(await avisoTxt()));
  await p.click("#aviso .aviso-bt");
  await p.waitForTimeout(700);
  banco.escritas.length = 0;
  await p.selectOption(".un-futuro [data-un-arquivar]", "Outro");
  await p.waitForSelector('[data-pcm="plano"]');
  conf("Arquivar a Futura pendente com plano pergunta o destino do plano (Outro mantém o plano por padrão)", await p.evaluate(() => document.querySelector('[data-pcm="plano"]').value === "manter"));
  await p.selectOption('[data-pcm="plano"]', "fim");
  await p.click("#pcm-ok");
  await p.waitForSelector('[data-pcm="outro"]');
  conf("Outro abre o motivo por extenso, já marcado", await p.evaluate(() => document.querySelector('[data-pcm="motivo"]').value === "Outro"));
  await p.fill('[data-pcm="outro"]', "mudou de cidade");
  await p.click("#pcm-ok");
  await p.waitForTimeout(900);
  const wLc = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos"), wLq = banco.escritas.find(x => x.m === "PATCH" && x.t === "qualidade_planos");
  conf("e encerra o pré-caso com o motivo e o plano com o aviso (sem mover_para: não há tarefa)", wLc && wLc.corpo.precaso.arquivo && wLc.corpo.precaso.arquivo.motivo === "Outro: mudou de cidade"
    && wLc.corpo.mover_para === null && wLq && wLq.corpo.ativo === false && await p.evaluate(() => !qualidadeDe(clienteAberto).length && abaAtiva !== ABA_UNIDADE));

  // M · o cliente já tem um card nas Aposentadorias Futuras, sem pré-caso: a Futura fica com ele
  await abrir(M);
  banco.escritas.length = 0;
  await p.evaluate(([c, k]) => { moverPreCaso(c, k, "futuro", { data: "" }); }, [M, KM]);
  await p.waitForSelector('[data-pcm="data"]');
  conf("sem análise, a data da Futura vem do card que o cliente já tem", await p.evaluate(d => document.querySelector('[data-pcm="data"]').value === d, iso(700)));
  await p.fill('[data-pcm="data"]', DIR);
  await p.click("#pcm-ok");
  await p.waitForTimeout(900);
  const wMc = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos"), wMl = banco.escritas.find(x => x.m === "PATCH" && x.t === "lembretes");
  conf("com um card livre, a Futura liga o pré-caso a ele e pede concluir a tarefa da 🙋 Escritório", wMc && wMc.corpo.precaso.lembrete_id === LM && wMc.corpo.mover_para === "concluir"
    && wMl && wMl.corpo.crm.data_direito === DIR && /no card que o cliente já tem/.test(await avisoTxt()) && /conclua a tarefa da lista 🙋 Escritório/.test(await avisoTxt())
    && !/Falta mover/.test(await txt(".un-futuro")));
  banco.escritas.length = 0;
  await p.click("#aviso .aviso-bt");
  await p.waitForTimeout(900);
  const wMd = banco.escritas.find(x => x.m === "PATCH" && x.t === "lembretes");
  conf("o Desfazer devolve o pré-caso e o card com a data e a fonte de antes", wMd && wMd.corpo.crm.data_direito === iso(700) && wMd.corpo.crm.data_fonte === "análise de direito"
    && await p.evaluate(k => D.casoPorId.get(k).fase === "escritorio", KM));
  // de novo a Futura e, em seguida, Atender pelo card: o Desfazer da Futura sai da tela (desfeito depois, deixaria dois pré-casos)
  await p.evaluate(([c, k]) => { moverPreCaso(c, k, "futuro", { data: "" }); }, [M, KM]);
  await p.waitForSelector('[data-pcm="data"]');
  await p.fill('[data-pcm="data"]', DIR);
  await p.click("#pcm-ok");
  await p.waitForTimeout(900);
  const desfM = await p.evaluate(() => !!document.querySelector("#aviso.com-bt .aviso-bt"));
  await p.click('.un-futuro .un-bts button:has-text("Atender")');
  await p.waitForTimeout(1200);
  conf("Atender pelo card tira da tela o Desfazer da Futura: fica um pré-caso vivo só", desfM && await p.evaluate(async ([c, k]) => {
    const b = document.querySelector("#aviso.com-bt .aviso-bt"); if (b) { b.click(); await new Promise(r => setTimeout(r, 600)); }
    return _desfazer === null && D.casoPorId.get(k).fase !== "escritorio" && precasosDe(D.cliPorId.get(c)).filter(x => !x.so_lembrete).length === 1; }, [M, KM]));

  // N · a Futura pelo botão do caso em formação, com card livre e análise: a análise vai ao card sem apagar o aviso com o
  // Desfazer, o card mostra a tarefa a concluir e o Desfazer devolve o card, o aviso dos documentos e o lembrete
  await abrir(N);
  await p.evaluate(c => abrirAtendimentoDe(c, "pc_n1"), N); await p.waitForTimeout(500);
  await p.evaluate(() => irSubCad("direito")); await p.waitForTimeout(400);
  await p.waitForSelector(`[data-pc-futura="${KN}"]`);
  banco.escritas.length = 0;
  await p.click(`[data-pc-futura="${KN}"]`);
  await p.waitForSelector('[data-pcm="data"]');
  const dnPre = await p.evaluate(() => document.querySelector('[data-pcm="data"]').value);
  await p.click("#pcm-ok");
  await p.waitForTimeout(1200);
  const wNl = banco.escritas.filter(x => x.m === "PATCH" && x.t === "lembretes").pop(), wNa = banco.escritas.find(x => x.m === "POST" && x.t === "aposentadorias");
  const prox = await p.evaluate(d => avisoDocs(d), DN);
  conf("a Futura com análise grava no card a etapa, a análise, a data e o aviso dos documentos, e cria o lembrete da aposentadoria", dnPre === DN
    && wNl && wNl.corpo.crm.etapa === "analisado" && wNl.corpo.crm.analise_id === "a-n" && wNl.corpo.crm.data_direito === DN && wNl.corpo.proximo_em === prox && wNa && wNa.corpo.data === DN);
  conf("o aviso que fica é o da Futura, com o Desfazer e a tarefa a concluir", /conclua a tarefa da lista 🙋 Escritório/.test(await avisoTxt())
    && await p.evaluate(() => !!document.querySelector("#aviso .aviso-bt")));
  conf("o card da unidade diz que falta concluir a tarefa da 🙋 Escritório", /Falta concluir a tarefa da lista 🙋 Escritório/.test(await txt(".un-futuro [data-un-todo]")));
  banco.escritas.length = 0;
  await p.click("#aviso .aviso-bt");
  await p.waitForTimeout(1200);
  const wNd = banco.escritas.filter(x => x.m === "PATCH" && x.t === "lembretes").pop(), wNx = banco.escritas.find(x => x.m === "DELETE" && x.t === "aposentadorias");
  conf("o Desfazer devolve o card (data, fonte, sem análise), o aviso dos documentos e apaga o lembrete criado", wNd && wNd.corpo.crm.data_direito === iso(700)
    && !wNd.corpo.crm.analise_id && wNd.corpo.proximo_em === iso(200) && !!wNx && await p.evaluate(k => D.casoPorId.get(k).fase === "escritorio", KN));

  // P · o atendimento aberto pelo card: o selo é o Em formação; o Arquivar da análise pergunta o plano antes de gravar
  await abrir(P);
  await p.evaluate(([c, l]) => abrirAtendimentoDoCard(c, l), [P, LP]);
  await p.waitForTimeout(700);
  conf("com o atendimento aberto pelo card, o selo diz Em formação, e não Futura", /^Em formação/.test(await selo()) && !/Futura|Aposentadoria futura/.test(await selo()));
  banco.escritas.length = 0;
  await p.evaluate(c => { desfechoArquivar(c, "Faleceu"); }, P);
  await p.waitForSelector('[data-pcm="plano"]');
  await p.click("#pcm-nao");
  await p.waitForTimeout(600);
  conf("Cancelar a pergunta do plano não arquiva nada: o pré-caso e o card seguem vivos", !banco.escritas.some(x => x.m === "PATCH" || x.m === "POST")
    && await p.evaluate(([c, l]) => precasosDe(D.cliPorId.get(c)).some(x => x.lembrete_id === l && !x.so_lembrete) && (D.lembretes || []).some(x => x.id === l && x.ativo !== false), [P, LP]));

  // R · Futura com contribuições pelo botão: guardado o plano, o Desfazer da Futura volta e, desfeito, encerra o plano novo
  await abrir(R);
  await p.evaluate(c => abrirAtendimentoDe(c, "pc_r1"), R); await p.waitForTimeout(500);
  await p.evaluate(() => irSubCad("direito")); await p.waitForTimeout(300);
  await p.click(`[data-pc-futura="${KR}"]`);
  await p.waitForSelector('[data-pcm="data"]');
  await p.fill('[data-pcm="data"]', iso(800));
  await p.selectOption('[data-pcm="contrib"]', "sim");
  await p.click("#pcm-ok");
  await p.waitForSelector("#modal .mq-modal");
  await p.evaluate(d => { const v = (i, x) => { const e = document.getElementById(i); e.value = x; e.dispatchEvent(new Event("change", { bubbles: true })); };
    v("mq-ini", d.slice(0, 7)); v("mq-ate", d); v("mq-cod", "1406"); v("mq-valor", "303.6"); }, iso(15));
  banco.escritas.length = 0;
  await p.click('#modal .mq-modal button[onclick^="salvarQualidade"]');
  await p.waitForTimeout(900);
  const wRq = banco.escritas.find(x => x.m === "POST" && x.t === "qualidade_planos");
  conf("guardado o plano, o aviso é o da Futura, com o Desfazer e a tarefa a criar no To Do", wRq && wRq.corpo.aviso_zap === true && /plano de contribuições guardado/.test(await avisoTxt())
    && /crie a tarefa do cliente na lista 🙏 Aposentadorias Futuras/.test(await avisoTxt()) && await p.evaluate(() => !!document.querySelector("#aviso .aviso-bt")));
  banco.escritas.length = 0;
  await p.click("#aviso .aviso-bt");
  await p.waitForTimeout(900);
  const wRd = banco.escritas.find(x => x.m === "PATCH" && x.t === "qualidade_planos"), wRc = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos");
  conf("o Desfazer devolve o pré-caso ao atendimento e encerra o plano novo", wRd && wRd.corpo.ativo === false && wRc && wRc.corpo.fase === "escritorio"
    && await p.evaluate(c => !qualidadeDe(c).length, R));

  // J · o desfecho Futura: a data da análise vem preenchida; com contribuições, o plano abre em seguida
  await abrir(J);
  banco.escritas.length = 0;
  await p.evaluate(([c, k]) => { futuraDoPc(c, k); }, [J, KJ]);
  await p.waitForSelector('[data-pcm="data"]');
  conf("Futura traz a data do direito da análise", await p.evaluate(d => document.querySelector('[data-pcm="data"]').value === d, DJ));
  await p.selectOption('[data-pcm="contrib"]', "sim");
  await p.click("#pcm-ok");
  await p.waitForTimeout(900);
  const wF = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos" && x.corpo.mover_para);
  conf("Futura move o pré-caso a Aposentadorias Futuras com a data e a análise", wF && wF.corpo.mover_para === "🙏 Aposentadorias Futuras" && wF.corpo.precaso.data_direito === DJ && wF.corpo.precaso.analise_id === "a-j" && wF.corpo.precaso.so_lembrete === true);
  conf("com contribuições a fazer, o plano abre já como aposentadoria", await p.evaluate(() => !!document.querySelector("#modal .mq-modal") && document.getElementById("mq-fim-de").value === "aposentadoria"));
  await p.evaluate(() => fecharCaixa());
  await p.waitForTimeout(300);
  conf("até o card nascer, a Futura manda mover a tarefa no To Do (ponte desligada até 31/12)", await p.evaluate(() => abaAtiva === ABA_UNIDADE)
    && /Falta mover a tarefa do Microsoft To Do para a lista 🙏 Aposentadorias Futuras/.test(await txt(".un-futuro")) && /Analisado/.test(await txt(".un-futuro")) && (await txt(".un-tq")).includes(br(DJ)));
  conf("e o aviso do desfecho diz o mesmo", /mova a tarefa para 🙏 Aposentadorias Futuras no Microsoft To Do/.test(await avisoTxt()));
  conf("antes do card, o Benefício futuro já tem a regra da análise, Atender e Arquivar", /Regra permanente/.test(await txt(".un-futuro"))
    && await p.evaluate(() => !!document.querySelector(".un-futuro [data-un-atender]") && !!document.querySelector(".un-futuro [data-un-arquivar]")));
  banco.escritas.length = 0;
  await p.click(".un-futuro [data-un-atender]");
  await p.waitForTimeout(700);
  const wAt = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos" && x.corpo.fase);
  conf("Atender devolve o pré-caso ao atendimento na lista Escritório (sem a marca de Futura)", wAt && wAt.corpo.fase === "escritorio" && wAt.corpo.mover_para === "🙋 Escritório"
    && !wAt.corpo.precaso.so_lembrete && wAt.corpo.precaso.data_direito === DJ && /segue na lista 🙋 Escritório/.test(await avisoTxt()));
  await p.click("#aviso .aviso-bt");
  await p.waitForTimeout(700);
  conf("e o Desfazer volta à Futura, na aba da etapa", await p.evaluate(k => { const x = D.casoPorId.get(k); return x.fase === "encerrado" && x.precaso.so_lembrete === true && x.mover_para === "🙏 Aposentadorias Futuras" && abaAtiva === ABA_UNIDADE; }, KJ));
  // a tarefa movida à mão vira card no To Do e o migrar.py liga o card ao pré-caso (estados_precaso, passo e; provado no
  // test_crm_fase2): aqui a ligação é posta à mão, no lugar da sincronização, e a data e a análise do desfecho valem no card
  await p.evaluate(([c, k, l]) => { const kk = D.casoPorId.get(k); kk.mover_para = null; kk.precaso = { ...kk.precaso, lembrete_id: l };
    D.lembretes.push({ id: l, cliente_id: c, tipo: "aposentadoria_futura", titulo: "Aposentadoria futura", ativo: true, detalhes: {}, crm: {} }); repintarFicha(); }, [J, KJ, LJ]);
  await p.waitForTimeout(300);
  const bJ = await txt(".un-futuro");
  conf("o card ligado mostra a data e a análise do desfecho (regra, etapa Analisado)", bJ.includes(br(DJ)) && /desfecho do atendimento/.test(bJ) && /Regra permanente/.test(bJ) && /Analisado/.test(bJ) && !/Falta mover/.test(bJ));

  // E · o pré-caso que nasceu do card: a tarefa já está nas Aposentadorias Futuras, então nada se move no To Do
  const KE = "b0000000-0000-0000-0000-0000000e0e75";
  const kE = caso({ id: KE, cliente_id: E, titulo: "Cliente Teste Futura", fase: "escritorio", pre_caso: true, precaso: { id: "pc_e1", lembrete_id: LE },
    beneficio: "Aposentadoria por idade", origem_lista: "🙋 Escritório", criado_em: "2026-12-01T12:00:00Z" });
  T.casos.push(JSON.parse(JSON.stringify(kE)));
  await p.evaluate(k => { D.casoPorId.set(k.id, k); const l = D.casosDoCliente.get(k.cliente_id) || []; l.push(k); D.casosDoCliente.set(k.cliente_id, l); }, kE);
  await abrir(E);
  banco.escritas.length = 0;
  await p.evaluate(([c, k]) => { moverPreCaso(c, k, "futuro", { data: "" }); }, [E, KE]);
  await p.waitForSelector('[data-pcm="data"]');
  await p.fill('[data-pcm="data"]', DIR);
  await p.click("#pcm-ok");
  await p.waitForTimeout(800);
  const wKE = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos" && x.corpo.precaso);
  conf("Futura do pré-caso do card não pede mover a tarefa (mover_para vazio, card mantido)", wKE && wKE.corpo.mover_para === null && wKE.corpo.precaso.lembrete_id === LE
    && /no card das Aposentadorias Futuras/.test(await avisoTxt()) && !/Falta mover/.test(await txt(".un-futuro")));

  // E · Arquivar pela unidade (sem plano, sem pergunta): o card sai e a ficha volta ao Cadastro
  await abrir(E);
  banco.escritas.length = 0;
  await p.selectOption(".un-futuro .card-arquivar", { index: 1 });
  await p.waitForTimeout(900);
  conf("Arquivar pela unidade tira a aba Futura e volta ao Cadastro", await p.evaluate(() => abaAtiva === 0 && !document.querySelector(".painel.ativo .un")) && !(await abas()).includes("Futura")
    && banco.escritas.some(x => x.m === "PATCH" && x.t === "lembretes" && x.corpo.ativo === false) && !banco.escritas.some(x => x.t === "qualidade_planos"));
  // o pré-caso que veio do card arquivado: a Futura não guarda a ligação morta, e o card novo se liga pelo migrar.py
  banco.escritas.length = 0;
  await p.evaluate(([c, k]) => { moverPreCaso(c, k, "futuro", { data: "" }); }, [E, KE]);
  await p.waitForSelector('[data-pcm="data"]');
  await p.fill('[data-pcm="data"]', DIR);
  await p.click("#pcm-ok");
  await p.waitForTimeout(800);
  const wKE2 = banco.escritas.find(x => x.m === "PATCH" && x.t === "casos" && x.corpo.precaso);
  conf("com o card arquivado, a Futura sai sem a ligação morta e com a marca das Aposentadorias Futuras", wKE2 && !("lembrete_id" in wKE2.corpo.precaso)
    && wKE2.corpo.mover_para === "🙏 Aposentadorias Futuras" && await p.evaluate(() => abaAtiva === ABA_UNIDADE) && /Falta criar a tarefa/.test(await txt(".un-futuro")));


  // celular: as colunas viram pilha
  // as colunas seguem a largura da ficha (container), não a da tela: três só com folga
  const colunas = () => p.evaluate(() => { const u = document.querySelector(".painel.ativo .un"), g = u.querySelector(".un-grade"), cs = getComputedStyle(u);
    const w = u.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return { n: getComputedStyle(g).gridTemplateColumns.split(" ").length, w }; });
  await p.setViewportSize({ width: 1180, height: 900 });
  await abrir(F);
  const c1180 = await colunas();
  conf(`1180 px: a grade segue a largura da ficha (${c1180.w} px, ${c1180.n} colunas)`, c1180.n === (c1180.w > 940 ? 3 : c1180.w > 600 ? 2 : 1));
  await p.setViewportSize({ width: 820, height: 900 });
  await abrir(F);
  conf("tela média: duas colunas e o cartão da etapa embaixo", await p.evaluate(() => { const g = document.querySelector(".un-grade"); return getComputedStyle(g).gridTemplateColumns.split(" ").length === 2; }));
  await p.screenshot({ path: path.join(OUT, "04-media.png"), fullPage: true });

  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(300);
  await abrir(F);
  conf("celular: a aba Contribuição e uma pilha na ordem das colunas (Prazos, Anotações, Benefício futuro, Contribuições), com o fim livre dos botões flutuantes", await p.evaluate(() => {
    const u = document.querySelector(".painel.ativo .un"), g = u.querySelector(".un-grade"), ab = [...document.querySelectorAll(".cel-abas button")].map(b => b.textContent.trim());
    const ys = [".un-tq", ".un-notas", ".un-futuro", ".un-contrib"].map(q => document.querySelector(".painel.ativo " + q).getBoundingClientRect().top);
    return !!g && getComputedStyle(g).gridTemplateColumns.split(" ").length === 1 && ab.includes("Contribuição") && ys.every((y, i) => !i || y > ys[i - 1])
      && parseFloat(getComputedStyle(u).paddingBottom) >= 96; }));
  const celSub = () => p.evaluate(() => { const e = document.querySelector("#detalhe .cel-sub"); return e && e.offsetParent ? e.textContent.trim() : ""; });
  conf("celular: a etapa sob o nome (Futura com contribuição)", await celSub() === "Futura com contribuição");
  await abrir(G);
  conf("celular: a Orientação diz Orientação sob o nome, não Encerrado", await celSub() === "Orientação");
  // o caso em formação no celular segue a tela larga: Pergunte à IA no alto e a Formação do Caso nos cartões (sem o quadro de cima)
  await p.evaluate(c => abrirPreCasoDe(c, "pc_k1"), K);
  await p.waitForTimeout(500);
  conf("celular: o caso em formação abre sem o quadro de cima, com Pergunte à IA no alto e o Atender nos cartões", await p.evaluate(() => {
    const vis = q => [...document.querySelectorAll("#detalhe " + q)].filter(e => e.offsetParent), ia = vis(".ia-barra")[0], at = vis(".pcf-atender")[0];
    return !vis(".pc-quadro").length && !!ia && !!at && ia.getBoundingClientRect().top < at.getBoundingClientRect().top; }));
  await abrir(F);
  await p.setViewportSize({ width: 390, height: 2400 });
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(OUT, "05-celular.png") });

  // F · Arquivar com plano de contribuições: pergunta o destino do plano (Não voltou mantém; Faleceu encerra)
  await p.setViewportSize({ width: 1440, height: 900 });
  await abrir(F);
  banco.escritas.length = 0;
  await p.selectOption(".un-futuro .card-arquivar", "Não voltou");
  await p.waitForSelector('[data-pcm="plano"]');
  conf("Não voltou: o plano fica marcado para manter", await p.evaluate(() => document.querySelector('[data-pcm="plano"]').value === "manter"));
  await p.click("#pcm-nao");
  await p.waitForFunction(() => (document.querySelector(".un-futuro .card-arquivar") || {}).value === "", null, { timeout: 3000 }).catch(() => {});
  // só as escritas do arquivamento contam: com a máquina carregada, um Desfazer antigo que vence agora grava em outra tabela
  const wCan = banco.escritas.filter(x => ["lembretes", "qualidade_planos", "casos", "aposentadorias"].includes(x.t));
  if (wCan.length) console.log("escritas depois do Cancelar:", JSON.stringify(wCan).slice(0, 600));
  conf("Cancelar não arquiva nada e o seletor volta ao Arquivar", !wCan.length && await p.evaluate(() => document.querySelector(".un-futuro .card-arquivar").value === ""));
  await p.selectOption(".un-futuro .card-arquivar", "Faleceu");
  await p.waitForSelector('[data-pcm="plano"]');
  conf("Faleceu: o plano já vem marcado para encerrar", await p.evaluate(() => document.querySelector('[data-pcm="plano"]').value === "fim"));
  await p.click("#pcm-ok");
  await p.waitForTimeout(900);
  const wAl = banco.escritas.find(x => x.m === "PATCH" && x.t === "lembretes"), wAq = banco.escritas.find(x => x.m === "PATCH" && x.t === "qualidade_planos");
  conf("Arquivar encerra o card e o plano (o WhatsApp para de avisar) e lembra a pensão por morte", wAl && wAl.corpo.ativo === false && wAq && wAq.corpo.ativo === false
    && /pensão por morte/.test(await avisoTxt()) && await p.evaluate(() => abaAtiva === 0 && !qualidadeDe(clienteAberto).length));


  conf("sem erro de página", !erros.length || (console.log(erros), false));
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length;
  console.log(`\n${ok.length - f}/${ok.length} provas passaram`);
  process.exit(f ? 1 : 0);
})();
