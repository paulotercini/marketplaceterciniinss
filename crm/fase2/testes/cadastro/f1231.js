// F1231 · Corrigir no painel Detalhes dos cartões INSS, CRPS e Judicial: Arquivar, Retirar, Mover, Advogado, com Desfazer e Reverter.
// Banco simulado e dados fictícios. Uso: node f1231.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1231";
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

const PROC = "50000420420264036102", PROC2 = "50000430420264036102";

// A · INSS (protocolo) e B · Judicial do mesmo cliente, em dois casos
const cA = cli("Cliente Teste Corrigir");
const kA = base(cA, { origem_lista: "🌻 INSS", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "inss", protocolos: ["1700000801"],
  pat: { "1700000801": { protocolo: "1700000801", nomeServico: "Auxílio por incapacidade temporária", status: "Em análise", dataEntradaRequerimento: iso(-90), anexos: [] } } });
T.casos.push(kA); T.atribuicoes.push({ caso_id: kA.id, colaborador_id: PAULO });
and(kA, -4, "Perícia médica agendada. Agendado para 20/11/2026", { origem: "pat", origem_id: "pat:1700000801:ag1", autor_id: null });
const kB = base(cA, { origem_lista: "⚖️ Judicial", beneficio: "Aposentadoria por idade", especie: "B41", fase: "judicial", processo: PROC,
  processos: [{ numero: PROC, classe: "Procedimento Comum" }] });
T.casos.push(kB); T.atribuicoes.push({ caso_id: kB.id, colaborador_id: PAULO });
and(kB, -5, `PJe (1º grau): Conclusos para decisão — em ${iso(-5)} 10:00 — PJEC ${PROC}`, { origem: "pje", origem_id: `mov:${PROC}:1`, autor_id: null });
kB.processos.push({ numero: PROC2, classe: "Mandado de Segurança" }); kB.todo_task_id = "todo-ficticio-1";
const movB = T.andamentos[T.andamentos.length - 1];
T.andamento_tarefas.push({ id: id("t"), andamento_id: movB.id, caso_id: kB.id, texto: "Tarefa do movimento", feita: false });
kB.prazos_tribunal = [{ numero: PROC, ato: "Intimação", fim: iso(10), origem: "pje", sistema: "PJe" }];
// D · Conselho com o mesmo recurso cadastrado duas vezes (NUP repetido com dígito trocado)
const NUP1 = "35014000001202699", NUP2 = "35014000001202698";
const kD = base(cA, { origem_lista: "🖥 Conselho de Recursos", beneficio: "Aposentadoria por idade", especie: "B41", fase: "conselho", crps_nups: [NUP1, NUP2],
  crps: [{ nup: NUP1, eventos: [{ data: iso(-6), tipo: "tramitacao", resumo: "Encaminhado à Junta", bruto: "Encaminhado à Junta" }] },
         { nup: NUP2, eventos: [{ data: iso(-3), tipo: "tramitacao", resumo: "Distribuído ao conselheiro", bruto: "Distribuído ao conselheiro" }] }] });
T.casos.push(kD); T.atribuicoes.push({ caso_id: kD.id, colaborador_id: PAULO });
// C · outro cliente, destino do botão Cliente
const cC = cli("Cliente Teste Destino");
const kC = base(cC, { origem_lista: "⚖️ Judicial", beneficio: "Pensão por morte", especie: "B21", fase: "judicial" });
T.casos.push(kC); T.atribuicoes.push({ caso_id: kC.id, colaborador_id: PAULO });

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2|cdnjs/, r => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const abrir = async k => { await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [cA.id, k.id]); await p.waitForSelector(".db-and"); await p.waitForTimeout(400); modal = await p.evaluate(() => { const m = document.getElementById("modal"); const t = m && m.style.display !== "none" ? m.innerText.slice(0, 80) : ""; if(t) fecharCaixa(); return t; }); };
  let modal = "";
  const caso = id => T.casos.find(k => k.id === id);
  const bts = () => p.evaluate(() => [...document.querySelectorAll(".cor-pn .db-bts button")].map(b => b.querySelector("[aria-hidden]").textContent.trim()).join(","));
  const det = async sel => { await p.locator(`${sel} .db-bts button:has-text("Detalhes")`).first().click(); await p.waitForTimeout(300); };

  // ── 1 · INSS: Detalhes abre o painel com a seção Corrigir ──
  await abrir(kA); await det(".db-and");
  conf("Detalhes do INSS abre o painel sob o cartão", await p.locator(".db-and .db-pn h4:has-text('Detalhes do requerimento')").count() === 1);
  const b1 = await bts();
  conf(`a seção Corrigir traz os botões (${b1})`, b1 === "Arquivar,Mover,Cliente,Retirar,Advogado,Ignorar,Corrigir,Serviço");
  // Arquivar
  await p.locator('.cor-pn button:has-text("Arquivar")').click(); await p.waitForTimeout(400);
  conf("Arquivar grava a marca arq:prot", !!(caso(kA.id).arquivados || {})["arq:prot:1700000801"]);
  conf("o cartão arquivado mostra o selo e fica recolhido", await p.locator(".db-and .chip:has-text('Arquivado')").count() === 1 && await p.locator(".db-and details.pcf-dt").count() === 1);
  conf("o histórico registra a correção", (caso(kA.id).ronda.correcoes || [])[0].acao === "arquivar");
  await p.evaluate(kid => corReverter(kid, D.casoPorId.get(kid).ronda.correcoes[0].em), kA.id); await p.waitForTimeout(400);
  conf("Reverter tira a marca e o histórico", !(caso(kA.id).arquivados || {})["arq:prot:1700000801"] && !(caso(kA.id).ronda.correcoes || []).length);
  // Retirar
  await p.evaluate(kid => corRetirar(kid, "inss", "1700000801"), kA.id); await p.waitForTimeout(500);
  conf("Retirar tira o protocolo e grava mov:prot", !(caso(kA.id).protocolos || []).length && !!caso(kA.id).arquivados["mov:prot:1700000801"]);
  conf("Retirar exclui os andamentos do protocolo", T.andamentos.find(a => a.origem === "pat").excluir === true);
  await p.evaluate(kid => desfazerAgora(), kA.id); await p.waitForTimeout(500);
  conf("Desfazer devolve o protocolo, a marca add:prot e os andamentos", (caso(kA.id).protocolos || []).includes("1700000801") && !caso(kA.id).arquivados["mov:prot:1700000801"]
    && !!caso(kA.id).arquivados["add:prot:1700000801"] && T.andamentos.find(a => a.origem === "pat").excluir === false);

  // ── 2 · Judicial: Mover ao outro caso do cliente e Reverter ──
  await abrir(kB); await det(".db-and.jud");
  conf("o cartão Judicial mantém o cabeçalho do PJe no Detalhes", await p.locator(".db-and.jud .db-pn h4:has-text('Detalhes do processo')").count() === 1);
  await p.evaluate(([a, b, d]) => corLevar(b, "cnj", d, a, "mover"), [kA.id, kB.id, PROC]); await p.waitForTimeout(800);
  conf("Mover leva o processo e grava mov:proc", (caso(kA.id).processos || []).some(x => x.numero === PROC) && !!caso(kB.id).arquivados[`mov:proc:${PROC}`]
    && T.andamentos.find(a => a.origem === "pje").caso_id === kA.id);
  await p.evaluate(kid => corReverter(kid, D.casoPorId.get(kid).ronda.correcoes[0].em), kB.id); await p.waitForTimeout(800);
  conf("Reverter traz o processo de volta", (caso(kB.id).processos || []).some(x => x.numero === PROC) && T.andamentos.find(a => a.origem === "pje").caso_id === kB.id);
  // Advogado
  await p.evaluate(([kid, d]) => corAdvogado(kid, "cnj", d), [kB.id, PROC]); await p.fill("#cor-adv", "Dr. Fictício");
  await p.locator('#modal button:has-text("Gravar")').click(); await p.waitForTimeout(500);
  conf("Advogado marca o processo como não nosso e mostra o selo", caso(kB.id).processos.find(x => x.numero === PROC).nosso === false
    && await p.locator(".db-and.jud .chip:has-text('Outro advogado: Dr. Fictício')").count() === 1);

  conf("Advogado tira os prazos do tribunal do processo", !(caso(kB.id).prazos_tribunal || []).length);
  // ── 3 · Principal, Duplicado, Ignorar, Corrigir e a lista Soltos ──
  const ult = kid => p.evaluate(k => corReverter(k, D.casoPorId.get(k).ronda.correcoes[0].em), kid).then(() => p.waitForTimeout(500));
  await ult(kB.id);
  conf("Reverter do Advogado devolve os prazos do tribunal", (caso(kB.id).prazos_tribunal || []).length === 1);
  conf("Reverter do Advogado devolve o processo ao escritório", caso(kB.id).processos.find(x => x.numero === PROC).nosso !== false && caso(kB.id).processo === PROC);
  await p.evaluate(([kid, d]) => corPrincipal(kid, d), [kB.id, PROC2]); await p.waitForTimeout(500);
  conf("Principal troca o processo principal", caso(kB.id).processo === PROC2);
  await ult(kB.id);
  conf("Reverter devolve o principal anterior", caso(kB.id).processo === PROC);
  await p.evaluate(([kid, d]) => corRetirar(kid, "cnj", d, "duplicado"), [kB.id, PROC2]); await p.waitForTimeout(500);
  conf("Duplicado retira o número e mantém os andamentos", !caso(kB.id).processos.some(x => x.numero === PROC2) && !!caso(kB.id).arquivados[`mov:proc:${PROC2}`]
    && T.andamentos.filter(a => a.caso_id === kB.id && a.excluir).length === 0);
  await ult(kB.id);
  await p.evaluate(([kid, d]) => corRetirar(kid, "cnj", d, "ignorar"), [kB.id, PROC2]); await p.waitForTimeout(500);
  conf("Ignorar retira o número e grava ign:proc", !caso(kB.id).processos.some(x => x.numero === PROC2) && !!caso(kB.id).arquivados[`ign:proc:${PROC2}`]);
  await p.evaluate(() => corSoltos()); await p.waitForTimeout(300);
  conf("a lista Soltos mostra o ignorado com Reverter", /Ignorados \(1\)/.test(await p.locator("#modal").innerText()) && await p.locator('#modal button:has-text("Reverter")').count() === 1);
  await p.evaluate(kid => corArquivar(kid, "inss", "1700000801"), kA.id); await p.waitForTimeout(400);
  await p.evaluate(() => corSoltos()); await p.waitForTimeout(300);
  conf("a lista mostra o cartão arquivado com Abrir e Reativar", /Arquivados \(1\)/.test(await p.locator("#modal").innerText())
    && await p.locator('#modal button:has-text("Abrir")').count() === 1);
  await p.evaluate(() => fecharCaixa()); await abrir(kA);
  conf("o caso mostra o botão Arquivados (1) junto aos cartões", await p.locator('.db-pe .cor-arq-lin button:has-text("Arquivados (1)")').count() === 1);
  await p.locator('.db-pe .cor-arq-lin button').click(); await p.waitForTimeout(300);
  conf("a lista do caso traz Ver e Reativar", /Cartões arquivados \(1\)/.test(await p.locator("#modal").innerText()) && await p.locator('#modal button:has-text("Ver")').count() === 1);
  await p.evaluate(() => corSoltos()); await p.waitForTimeout(300);
  await p.locator('#modal button:has-text("Reativar")').click(); await p.waitForTimeout(600);
  conf("Reativar na lista tira a marca arq:prot", !(caso(kA.id).arquivados || {})["arq:prot:1700000801"] && /Arquivados \(0\)/.test(await p.locator("#modal").innerText()));
  await p.locator('#modal button:has-text("Reverter")').click(); await p.waitForTimeout(600);
  conf("Reverter na lista devolve o número e tira a marca", caso(kB.id).processos.some(x => x.numero === PROC2) && !caso(kB.id).arquivados[`ign:proc:${PROC2}`]);
  await p.evaluate(([kid, d]) => corCorrigir(kid, "cnj", d), [kB.id, PROC2]); await p.fill("#cor-num", "5000044-04.2026.4.03.6102");
  await p.locator('#modal button:has-text("Gravar")').click(); await p.waitForTimeout(600);
  conf("Corrigir troca o número e marca o errado", caso(kB.id).processos.some(x => x.numero.replace(/\D/g, "") === "50000440420264036102") && !caso(kB.id).processos.some(x => x.numero === PROC2)
    && !!caso(kB.id).arquivados[`mov:proc:${PROC2}`]);
  await ult(kB.id);
  conf("Reverter da correção devolve o número antigo", caso(kB.id).processos.some(x => x.numero === PROC2) && !caso(kB.id).processos.some(x => x.numero.replace(/\D/g, "") === "50000440420264036102"));
  // ── 4 · Juntar e Separar o subprocesso ──
  const ch = `${PROC}|Cumprimento de Sentença`;
  await p.evaluate(([kid, c]) => corJuntar(kid, c), [kB.id, ch]); await p.waitForTimeout(500);
  conf("Juntar grava o subprocesso como desfeito", (caso(kB.id).ronda.subs_desfeitos || []).includes(ch));
  await p.evaluate(([kid, c]) => corSeparar(kid, c), [kB.id, ch]); await p.waitForTimeout(500);
  conf("Separar devolve o cartão próprio", !(caso(kB.id).ronda.subs_desfeitos || []).includes(ch));
  // ── 5 · Cliente: leva o processo, o andamento e a tarefa ao caso de outro cliente; a marca impede a volta pelo To Do ──
  await p.evaluate(([kid, d, para]) => corLevar(kid, "cnj", d, para, "cliente"), [kB.id, PROC, kC.id]); await p.waitForTimeout(800);
  conf("Cliente leva o processo ao caso do outro cliente", (caso(kC.id).processos || []).some(x => x.numero === PROC) && !caso(kB.id).processos.some(x => x.numero === PROC));
  conf("a tarefa do andamento acompanha o processo", T.andamento_tarefas[0].caso_id === kC.id && movB.caso_id === kC.id);
  conf("o caso de origem, ligado ao To Do, guarda mov:proc", caso(kB.id).todo_task_id && caso(kB.id).arquivados[`mov:proc:${PROC}`].para === kC.id);
  // ── 7 · Duplicado no CRPS une os eventos ao recurso que fica; Reverter devolve o bloco ──
  await p.evaluate(kid => corRetirar(kid, "crps", "35014000001202698", "duplicado"), kD.id); await p.waitForTimeout(500);
  const blD = (caso(kD.id).crps || []);
  conf("Duplicado no CRPS une os eventos ao recurso que fica", blD.length === 1 && blD[0].eventos.length === 2 && !caso(kD.id).crps_nups.includes(NUP2));
  await ult(kD.id);
  conf("Reverter devolve o recurso duplicado com os eventos", (caso(kD.id).crps || []).some(b => b.nup === NUP2 && b.eventos.length === 1) && caso(kD.id).crps_nups.includes(NUP2));
  // ── 8 · Cliente sem destino oferece Retirar ──
  await p.evaluate(kid => corCliente(kid, "inss", "1700000801"), kA.id); await p.fill("#cor-busca", "Destino"); await p.waitForTimeout(300);
  conf("Cliente localiza o outro cliente pelo nome", /Cliente Teste Destino/.test(await p.locator("#cor-res").innerText()));
  conf("Cliente oferece Retirar quando não há destino", await p.locator('#modal button:has-text("Retirar")').count() === 1);
  await p.evaluate(() => fecharCaixa());
  // ── 6 · Advogado no INSS: o andamento do protocolo deixa de mover a etapa ──
  await p.evaluate(kid => corAdvogado(kid, "inss", "1700000801"), kA.id); await p.locator('#modal button:has-text("Gravar")').click(); await p.waitForTimeout(500);
  conf("Advogado no INSS torna alheio o andamento do protocolo", await p.evaluate(kid => { const k = D.casoPorId.get(kid);
    return corAlheio(k, { origem: "pat", origem_id: "pat:1700000801:ag1" }) && !corAlheio(k, { origem: "pat", origem_id: "pat:1700000999:x" }); }, kA.id));

  conf(`sem erro de página (${erros.slice(0, 2).join(" | ")})`, !erros.length);
  await ctx.close(); await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length;
  console.log(`\n${ok.length - f}/${ok.length} passaram`);
  process.exit(f ? 1 : 0);
})();
