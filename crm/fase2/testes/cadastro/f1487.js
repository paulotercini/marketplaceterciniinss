// F1487 · datas exatas na linha do tempo (Paulo, 26.12.2026): INSS, CRPS, Judicial, cumprimento e honorários, cada uma com o documento
// que abre em nova aba; a data que a fonte não traz não aparece. Dados fictícios. Uso: node f1487.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1487";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: [...FIX.config_app, { chave: "zap_ia_agendar_botao", valor: "sim", atualizado: new Date().toISOString() }] });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
// o número traz o ano do ajuizamento: 5000000-DD.AAAA.4.03.6314
const cnj = (n, seq) => `50000${seq}01${iso(n).slice(0, 4)}4036314`;
const base = (c, extra) => ({ id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300), ...extra });
const cli = nome => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) }; T.clientes.push(c); return c; };
const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n, o.h || "12:00"),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; delete a.h; T.andamentos.push(a);
  T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO }); return a; };


const caso = extra => { const k = base(cli("Cliente Teste"), { prazo: iso(4), ...extra }); T.casos.push(k); T.atribuicoes.push({ caso_id: k.id, colaborador_id: PAULO }); and(k, -1, "Cliente avisado."); return k; };
const pje = (k, n, t, c) => and(k, n, `PJe (1º grau): ${t}`, { origem: "pje", origem_id: `mov:${cnj(-100, "00")}:${iso(n)}T10:00:${c}`, autor_id: null });
const JUD = { origem_lista: "👪 Judicial", especie: "B42", beneficio: "Aposentadoria por tempo de contribuição", fase: "judicial", nbs: ["1234567890"], nb: "1234567890", trilha: { ritos: { judicial: "jef_apos" } },
  processos: [{ numero: cnj(-100, "00"), tribunal: "TRF3" }], processo: cnj(-100, "00") };

const br = n => iso(n).split("-").reverse().join("/");
const N = cnj(-1500, "00"), NC = `${N.slice(0,7)}-${N.slice(7,9)}.${N.slice(9,13)}.4.03.6314`;
const base2 = { ...JUD, processos: [{ numero: N, tribunal: "TRF3" }], processo: N };
const CASOS = {
  cheio: caso({ ...base2, der: iso(-2300), ajuizado_em: iso(-1500), protocolos: ["900000009"], re_protocolado_em: iso(-1900), fase: "pagamento", origem_lista: "💰 Pagamento", dib: iso(-2300), crps_nups: ["44233000000202011"],
    pat: { "900000009": { protocolo: "900000009", status: "CONCLUIDA", nomeServico: "Aposentadoria por Tempo de Contribuição", siglaServico: "TATCMI", dataEntradaRequerimento: `${iso(-2300)}T10:00:00`, dataUltimaAtualizacao: `${iso(-2200)}T10:00:00`,
      comentarios: [], agendamentos: [{ data: br(-2250), tipo: "Perícia médica", situacaoAgendamento: "CUMPRIDO" }] } },
    crps: [{ nup: "44233.000000/2020-11", eventos: [
      { data: `${br(-2150)} 10:00`, resumo: "Recurso Ordinário protocolado", bruto: "Recurso Ordinário" },
      { data: `${br(-2000)} 10:00`, tipo: "decisao", bruto: "Conhecer do recurso e negar-lhe provimento - Acórdão: 9ª JR/1/2020", arquivos: [{ nome: "acordao.pdf", storage: "crps/teste/junta.pdf" }] },
      { data: `${br(-1930)} 10:00`, tipo: "decisao", bruto: "Conhecer do Embargo e rejeitar - Acórdão: 9ª JR/2/2020", arquivos: [] },
      { data: `${br(-1650)} 10:00`, tipo: "decisao", bruto: "Conhecer do recurso e negar-lhe provimento - Acórdão: 1ª CAJ/3/2021", arquivos: [{ nome: "acordao.pdf", storage: "crps/teste/camara.pdf" }] }] }],
    datajud: { processo: N, ajuizado_em: iso(-1500), grau: "JE", instancias: [{ grau: "JE", ajuizado_em: iso(-1500), historico: [{ data: iso(-1097), nome: "Improcedência" }] }, { grau: "TR", historico: [{ data: iso(-800), nome: "Não-Acolhimento de Embargos de Declaração" }] }] } }),
  // F1498 · o campo processo guarda a ação de outro advogado (N); a principal da ficha é a nova
  origem: caso({ ...base2, especie: "B31", beneficio: "Auxílio por incapacidade temporária", nb: "1234567802", nbs: ["1234567802"], der: iso(-1800), ajuizado_em: iso(-300),
    processos: [{ numero: N, tribunal: "TRF3" }, { numero: cnj(-300, "77"), tribunal: "TJSP", principal: true }], processo: N }),
  pouco: caso({ ...base2, nb: "1234567801", nbs: ["1234567801"], der: iso(-1800), ajuizado_em: iso(-1500) }),
};
const mov = (k, n, g, t, c) => and(k, n, `PJe (${g}º grau): ${t} — em ${br(n).replace(/\//g, ".")} 10:00 — PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL ${NC}`, { origem: "pje", origem_id: `mov:${N}:${iso(n)}T10:00:${c}`, autor_id: null });
const anx = (k, a, nome, o = {}) => { const x = { id: id("a"), caso_id: k.id, cliente_id: k.cliente_id, andamento_id: a && a.id, nome, caminho: `pje/${N}/${seq}`, tipo: "application/pdf", origem: "pje", texto: "", criado_em: ts(-1), ...o }; T.anexos.push(x); return x; };
const K = CASOS.cheio;
anx(K, null, "Processo administrativo integral.pdf", { origem: "pat", caminho: "pat/900000009/processo-integral" });
anx(K, mov(K, -1200, 1, "📎 Laudo Pericial", "l"), "Laudo Pericial", { texto: `Data da perícia: ${br(-1260)}` });
const SENT = anx(K, mov(K, -1100, 1, "Concedida a gratuidade da justiça. · Julgado improcedente o pedido · 📎 Sentença", "s"), "Sentença");
mov(K, -801, 2, "Deliberado em Sessão - Julgado - Mérito", "ds"); mov(K, -1095, 1, "Publicado Sentença em " + br(-1095), "p"); anx(K, null, "Ofício (RPV (perícia médica))", { texto: "x" }); mov(K, -1050, 1, "Embargos de Declaração Não-acolhidos · 📎 Sentença tipo M", "e");
mov(K, -900, 2, "Deliberado em Sessão - Julgado - Mérito", "d"); mov(K, -899, 2, "Conhecido o recurso de CLIENTE TESTE (RECORRENTE) e provido · 📎 Acórdão", "a"); mov(K, -700, 1, `Transitado em Julgado em ${br(-720)} · 📎 Certidão Trânsito em Julgado`, "t");
mov(K, -600, 1, "Evoluída a classe de PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL (436) para CUMPRIMENTO DE SENTENÇA CONTRA A FAZENDA PÚBLICA (12078)", "c");
mov(K, -400, 1, "Requisição de pagamento de pequeno valor preparada para envio · 📎 Ofício Requisitório de RPV", "r"); mov(K, -200, 1, "Extinta a execução ou o cumprimento da sentença · 📎 Sentença tipo B", "x");
for (const [n, s] of [[-150, "recebido"], [-90, "recebido"], [-30, "recebido"], [-10, "cancelado"]]) T.pagamentos.push({ id: id("d"), caso_id: K.id, cliente_id: K.cliente_id, status: s, pago_em: iso(n), valor: 100, criado_em: ts(n) });
const ev = (k, n, obs) => T.eventos.push({ id: id("f"), caso_id: k.id, cliente_id: k.cliente_id, tipo: "Perícia", status: "realizada", data_hora: ts(n), local: "", obs });
const P2 = CASOS.pouco;
and(P2, -1000, "Verificar o resultado da perícia em 10/05"); ev(P2, -990, "perícia em 10/05"); ev(P2, -980, "perícia. Ver o resultado em 11/06");
and(P2, -700, "Perícia agendada para o dia 12/12 às 14h00"); ev(P2, -690, "Perícia agendada para o dia 12/12 às 14h00");
const P3 = CASOS.origem;
for (const [n, t] of [[-320, "Perícia agendada para o dia 01/02 às 08h10"], [-250, "Perícia de prorrogação agendada para o dia 01/03 às 13h50"], [-200, "Perícia agendada para o dia 01/04 às 09h00, sala 2"],
  [-120, "Perícia agendada para o dia 01/05 às 10h00, sala 3"], [-40, "Perícia agendada para o dia 01/06 às 11h00, sala 4"]]) ev(P3, n, t);
and(P3, -210, "Perícia agendada para o dia 01/04 às 09h00, sala 2. O juiz abriu prazo para quesitos.");
and(P3, -119, "Solicitei a prorrogação do benefício.");
// F1499
const INC = n => ({ ...JUD, especie: "B31", beneficio: "Auxílio por incapacidade temporária", nb: `12345679${n}`, nbs: [`12345679${n}`], der: iso(-300), ajuizado_em: iso(-100), trilha: { ritos: { judicial: "jef_inc" } } });
const mv = (k, n, t, c) => and(k, n, `PJe (1º grau): ${t} — em ${br(n).replace(/\//g, ".")} 10:00 — PJEC ${NC}`, { origem: "pje", origem_id: `mov:${cnj(-100, "00")}:${iso(n)}T10:00:${c}`, autor_id: null });
for (const [i, n] of ["marcada", "conclusos", "nota", "velha", "dossie"].entries()) CASOS[n] = caso(INC(10 + i));
T.eventos.push({ id: id("f"), caso_id: CASOS.marcada.id, cliente_id: CASOS.marcada.cliente_id, tipo: "Perícia", status: "agendada", data_hora: ts(12), local: "Juizado Especial Federal", obs: "", criado_em: ts(-10) });
mv(CASOS.conclusos, -20, "Conclusos para julgamento", "k");
mv(CASOS.nota, -20, "Conclusos para julgamento", "k"); and(CASOS.nota, -5, "Falei com a vara. Aguardar a designação de nova perícia.");
and(CASOS.velha, -240, "Aguardar o julgamento do recurso.");
// F1500 · o acordo: proposta, aceite, conclusão e homologação, com a etapa do cadastro atrasada
for (const [i, n] of ["proposta", "aceite", "acordo", "homologado", "recusado"].entries()) {
  const k = CASOS[n] = caso({ ...INC(20 + i), etapa: "perícia realizada" });
  mv(k, -12, "Juntada de Petição de proposta de acordo", "p1");
  if (i) mv(k, -10, i === 1 ? "Juntada de Petição de petição intercorrente · 📎 Petição Intercorrente (Aceitação de proposta de acordo)" : "Juntada de Petição de petição intercorrente · 📎 Petição Intercorrente", "p2");
  if (i > 1) mv(k, -9, "Conclusos para julgamento", "p3");
  if (i === 3) mv(k, -3, "Homologada a Transação · 📎 Sentença tipo B", "p4");
  if (i === 4) and(k, -10, "Apresentei manifestação recusando a proposta de acordo do INSS.");
}
mv(CASOS.dossie, -30, "Juntada de laudo pericial · 📎 Laudo Pericial (000 Relatório Dados Cadastrais CNIS.pdf)", "d1"); mv(CASOS.dossie, -30, "Juntada de laudo pericial", "d2");
// F1502 · dez casos reais conferidos: o recurso contado pelo PAT, o cumprimento extinto, o dossiê sem nome no movimento, o mandado de segurança e a perícia agendada no PAT
const F2 = {}; const pat = (k, n, t) => and(k, n, `Escritório · ${t}`, { origem: "pat", origem_id: String(700000000 + ++seq), autor_id: null });
F2.sisrec = caso({ ...INC(30), especie: "B42", beneficio: "Aposentadoria", fase: "conselho", origem_lista: "⚖ Conselho", ajuizado_em: null, processos: [], processo: null, trilha: null, ro_protocolado_em: iso(-290), re_protocolado_em: iso(-90), crps_nups: ["44233000000202012"] });
for (const [n, t] of [[-200, "Conhecer do Recurso e dar-lhe provimento parcial, por unanimidade - Acórdão: 1ªCA 15ª JR/1/2026. Órgão: 1ªCA 15ª JR"], [-90, "Interposição de Recurso Especial - (Por: CLIENTE TESTE). Órgão: 21150513"], [-20, "Anular o acórdão da Junta de Recursos - Acórdão: 2ª CAJ/2/2026. Órgão: 2ª CAJ"], [-20, "Encaminhamento automático - 2ª CAJ para 21150513"]])
  pat(F2.sisrec, n, `Atualização e-SISREC: Protocolo (GET): 1. Protocolo (e-Sisrec): 44233000000202012. Último evento: ${t}. Situação do processo: Teste.`);
for (const [d, a] of [[-60, -50], [-55, -40]]) pat(F2.sisrec, d, `Agendamento de perícia realizado com sucesso (protocolo: 1 - data e hora da solicitação: ${br(d)} 11:53 - data e hora agendada: ${br(a)} 07:00 (horário de Brasília) - unidade: (1) - APS TESTE)`);
F2.extinto = caso({ ...INC(31), fase: "pagamento", origem_lista: "💰 Pagamento" });
mv(F2.extinto, -80, `Transitado em Julgado em ${br(-80)}`, "t1"); mv(F2.extinto, -60, "Requisição de pagamento de pequeno valor preparada para envio", "r"); mv(F2.extinto, -40, "Requisição de pagamento de pequeno valor paga", "g"); mv(F2.extinto, -20, "Extinta a execução ou o cumprimento da sentença", "x"); mv(F2.extinto, -5, `Transitado em Julgado em ${br(-5)}`, "t2");
F2.anexos = caso(INC(32)); anx(F2.anexos, mv(F2.anexos, -30, "Juntada de laudo pericial", "l"), "Laudo Pericial (000 Extrato CNIS.pdf)");
F2.ms = caso({ ...INC(33), trilha: null, especie: "B42", beneficio: "Aposentadoria" }); and(F2.ms, -30, `PJe (1º grau): Distribuído por sorteio — em ${br(-30).replace(/\//g, ".")} 10:00 — MSCiv ${NC}`, { origem: "pje", origem_id: `mov:${N}:${iso(-30)}T10:00:m`, autor_id: null });
// F1503 · dezoito rodadas de dez casos reais: cada linha é a redação que a frase do "hoje" lia errado, com dados fictícios
const INSS = { ajuizado_em: null, processos: [], processo: null, trilha: null, fase: "inss", origem_lista: "🌻 INSS" }, F3 = [];
const f3 = (nome, extra, atos, t, mc) => { const k = caso({ ...INC(40 + F3.length), ...extra }); atos(k); F3.push([nome, k, t, mc]); };
const pj = (k, n, t, g = 1) => and(k, n, `PJe (${g}º grau): ${t} — em ${br(n).replace(/\//g, ".")} 10:00 — PJEC ${NC}`, { origem: "pje", origem_id: `mov:${N}:${iso(n)}T10:00:${++seq}`, autor_id: null });
const nt = (k, n, t) => and(k, n, t, { origem: "todo", autor_id: null });
const sis = (k, n, t) => pat(k, n, `Atualização e-SISREC: Protocolo (GET): 1. Protocolo (e-Sisrec): 44233000000202013. Último evento: ${t}. Situação do processo: Teste.`);
const CRP = { ...INSS, especie: "B42", beneficio: "Aposentadoria", fase: "conselho", origem_lista: "⚖ Conselho", ro_protocolado_em: iso(-290), crps_nups: ["44233000000202013"] };
f3("benefício solicitado na nota, sem protocolo", { ...INSS, der: null }, k => nt(k, -10, "✔ Benefício solicitado (123)."), "Aguarda a análise do INSS");
f3("benefício solicitado, com perícia a agendar", INSS, k => nt(k, -10, "Benefício solicitado. Necessário agendar perícia médica."), "Aguarda o agendamento da perícia");
f3("a resposta do colega na mesma nota", INSS, k => nt(k, -10, "Benefício solicitado - em análise (123) (A): Benefício concedido."), "Benefício concedido", "Conclusão " + iso(-10));
f3("a nota mais nova diz em análise", INSS, k => nt(k, -5, "Em análise, sem movimentação."), "Aguarda a análise do INSS");
f3("a cessação escrita na nota", INSS, k => nt(k, -20, `Benefício foi prorrogado - Data da cessação do benefício: ${br(40)}.`), "Benefício ativo");
f3("prorrogação não substitui a primeira concessão", INSS, k => { nt(k, -200, `Senha alterada - Benefício concedido até ${br(-30)}.`); nt(k, -60, "Prorrogação solicitada."); nt(k, -20, `Benefício concedido até ${br(40)}.`); }, "Benefício ativo", "Conclusão " + iso(-200));
f3("benefício ainda não implantado", { ...INSS, der: iso(-500) }, k => { nt(k, -30, "Benefício ainda não foi implantado."); nt(k, 0, "Não foi implantado."); }, "Aguarda a implantação do benefício");
f3("a oração que segue a espera sai da frase", {}, k => nt(k, -5, "Somente aguardar o pagamento do precatório que é da Dra. Fulana."), "Aguarda o pagamento do precatório");
f3("pedido novo depois da ação encerrada", { ...INSS, ajuizado_em: iso(-900), processo: N, processos: [{ numero: N }], der: iso(-60) }, k => { pj(k, -700, "Julgado improcedente o pedido · 📎 Sentença"); nt(k, -30, "Benefício indeferido."); }, null, "DER " + iso(-60));
f3("ação de outro pedido, sem processo no caso", { ...INSS, ajuizado_em: iso(-320) }, k => nt(k, -30, "Benefício indeferido."), null, "Conclusão " + iso(-30));
f3("autos arquivados", {}, k => { pj(k, -60, `Transitado em Julgado em ${br(-70)}`); pj(k, -50, "Arquivado Definitivamente"); and(k, -900, "PJe (1º grau): 📎 Petição inicial", { origem: "pje", origem_id: `mov:${N}:${iso(-900)}T10:00:z`, autor_id: null }); }, "Autos arquivados");
f3("arquivado, com embargos na nota posterior", {}, k => { pj(k, -60, "Julgado improcedente o pedido · 📎 Sentença"); pj(k, -50, "Arquivado Definitivamente"); nt(k, -10, "Apresentei os embargos de declaração."); }, "Aguarda o julgamento dos embargos de declaração");
f3("conclusos para despacho", {}, k => pj(k, -10, "Conclusos para despacho"), "Conclusos para despacho");
f3("sessão adiada", {}, k => { pj(k, -90, "Remetidos os Autos (em grau de recurso) para Turma Recursal"); pj(k, -30, "Incluído em pauta para " + br(-10), 2); pj(k, -8, "Deliberado em Sessão - Adiado", 2); }, "Aguarda a nova sessão de julgamento");
f3("o trânsito do dia escrito na certidão", { fase: "judicial" }, k => { pj(k, -90, "Julgado improcedente o pedido · 📎 Sentença"); pj(k, -20, `Transitado em Julgado em ${br(-40)}`); }, "Trânsito em julgado", "Trânsito " + iso(-40));
f3("distribuído ao relator", CRP, k => sis(k, -30, "Distribuído ao Conselheiro Relator - Conselheiro: TESTE. Órgão: 1ª JR"), "Aguarda o julgamento do recurso");
f3("acórdão da Junta anulado pela Câmara", CRP, k => { sis(k, -200, "Conhecer do Recurso e negar-lhe provimento, por unanimidade - Acórdão: 1ª JR/1/2026. Órgão: 1ª JR"); sis(k, -20, "Anular o acórdão da Junta de Recursos - Acórdão: 2ª CAJ/2/2026. Órgão: 2ª CAJ"); }, "Acórdão da Junta anulado: aguarda o novo julgamento");
f3("embargos depois do acórdão da Junta", CRP, k => { sis(k, -30, "Conhecer do Recurso e negar-lhe provimento, por unanimidade - Acórdão: 1ª JR/1/2026. Órgão: 1ª JR"); nt(k, -5, "Apresentei embargos de declaração."); }, "Aguarda o julgamento dos embargos de declaração");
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

  const abre = (p, k) => p.evaluate(([cid, kid]) => { abaAtiva = 2; return abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; subAba = "escritorio"; repintarFicha(); }); }, [k.cliente_id, k.id]).then(() => p.waitForTimeout(900));
  const lerD = (p, q) => p.evaluate(q => [...document.querySelectorAll(`.painel[data-p="2"] ${q} .ltc-d`)].map(e => { const r = e.getBoundingClientRect(); return { s: e.children[0].textContent, d: e.children[1].textContent, doc: e.tagName === "BUTTON", x: r.left, f: r.right, y: r.top, b: r.bottom, vis: !!e.getClientRects().length, t: e.title, tam: parseFloat(getComputedStyle(e).fontSize) }; }), q);
  const c2 = n => { const [d, m, a] = br(n).split("/"); return `${d}/${m}/${a.slice(2)}`; };
  const pc = await pagina({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 2 }, { id: K.cliente_id }, K);
  await pc.p.addStyleTag({ content: "#fab-juntos,[class*=fab],.toast{visibility:hidden!important}" }); await abre(pc.p, K);
  const L = await lerD(pc.p, ".ltc"), tem = (s, n, doc) => L.some(x => x.s === s && x.d === c2(n) && (doc == null || x.doc === doc));
  console.log(L.map(x => `${x.s} ${x.d}${x.doc ? "*" : ""}${x.vis ? "" : " (fora)"}`).join(" | "));
  conf("INSS: DER, perícia e conclusão, com o processo administrativo", tem("DER", -2300, true) && tem("Perícia", -2250) && tem("Conclusão", -2200, true));
  conf("CRPS: acórdão e embargos da Junta e acórdão da Câmara; sem PDF, sem clique", tem("Ac. Junta", -2000, true) && tem("ED Junta", -1930, false) && tem("Ac. Câmara", -1650, true));
  conf("a perícia judicial tem a data do laudo, e não a da juntada", tem("Perícia", -1260, true) && !tem("Perícia", -1200));
  conf("a sentença tem a data do julgamento, e não a da publicação nem a do DataJud", tem("Sentença", -1100, true) && L.filter(x => x.s === "Sentença").length === 1);
  conf("embargos da sentença e do acórdão (este pelo DataJud)", tem("ED sent.", -1050) && tem("ED acórdão", -800, false));
  conf("um acórdão, na data do julgamento do recurso", tem("Acórdão", -899) && L.filter(x => x.s === "Acórdão").length === 1);
  conf("o trânsito tem a data escrita no movimento", tem("Trânsito", -720) && !tem("Trânsito", -700));
  conf("cumprimento: início, RPV e sentença", tem("Cumprim.", -600) && tem("RPV", -400) && tem("Sent. cumpr.", -200));
  conf("honorários: primeiro e último recebidos, sem o cancelado", tem("1º honor.", -150) && tem("Últ. honor.", -30) && !tem("Últ. honor.", -10));
  for (const w of [1900, 1500, 1100]) { await pc.p.setViewportSize({ width: w, height: 900 }); await pc.p.waitForTimeout(500);
    const l = await pc.p.evaluate(() => { const P = document.querySelector(".ltc .ltc-p"), R = P.getBoundingClientRect(); return { alt: Math.round(P.parentElement.getBoundingClientRect().height), r: [...P.querySelectorAll(".ltc-d,.ltc-fx")].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.bottom, e.innerText]; }).sort((a, b) => a[0] - b[0]), L: R.left, D: R.right, y: P.querySelector(".ltc-r").getBoundingClientRect().top, sobra: document.documentElement.scrollWidth - innerWidth }; });
    conf(`largura ${w}: ${l.r.length} rótulos sem encostar, dentro da linha, 76px`, l.alt === 76 && l.sobra <= 0 && l.r.length >= 6 && l.r.every((a, i) => (!i || a[0] >= l.r[i - 1][1] + 3) && a[0] >= l.L - 1 && a[1] <= l.D + 1 && a[2] < l.y));
    if (process.argv[2]) await (await pc.p.$(".cx-topo")).screenshot({ path: `${OUT}/pc-${w}.png` }); }
  await pc.p.setViewportSize({ width: 1500, height: 900 }); await pc.p.waitForTimeout(400);
  await pc.p.hover('.ltc .ltc-d:has-text("Trânsito")'); const q = await pc.p.$eval(".ltc-i", e => e.innerText.replace(/\n+/g, " / ")); conf(`o cursor no rótulo lê a data e o ato (${q})`, q.includes(br(-720)) && /Trânsito em julgado/.test(q));
  await pc.p.evaluate(() => { window._ab = []; window.abrirAnexo = i => _ab.push(i); window.abrirDecisao = c => _ab.push(c); });
  const aba = await pc.p.evaluate(() => subAba);
  await pc.p.click('.ltc button.ltc-d:has-text("Sentença")'); await pc.p.click('.ltc button.ltc-d:has-text("Ac. Junta")');
  const ab = await pc.p.evaluate(() => [_ab, subAba]); conf(`o clique abre a sentença e o acórdão da Junta (${ab[0].length}), sem trocar de cartão`, ab[0][0] === SENT.id && ab[0][1] === "crps/teste/junta.pdf" && ab[1] === aba);
  const ver = f => pc.p.evaluate(async f => { ltcSel = f ? { [casoSel]: f } : {}; document.querySelector(".ltc").outerHTML = linhaTempoCaso(D.casoPorId.get(casoSel)).match(/<div class="ltc [\s\S]*/)[0]; await new Promise(r => setTimeout(r, 200)); return [...document.querySelectorAll(".ltc .ltc-d")].filter(e => !e.hidden).map(e => e.textContent); }, f);
  const vj = await ver("judicial"); conf(`a fase clicada tem todas as datas à vista (${vj.length})`, ["Perícia", "Sentença", "ED sent.", "Acórdão", "ED acórdão", "Trânsito"].every(n => vj.some(x => x.startsWith(n)))); await ver("");
  await abre(pc.p, P2); const M = await lerD(pc.p, ".ltc"); console.log(M.map(x => `${x.s} ${x.d}`).join(" | "));
  conf("o dia de ver o resultado não é data de perícia; a agendada é", M.filter(x => x.s === "Perícia").length === 1 && M.some(x => x.s === "Perícia" && x.d === c2(-690) && /pela agenda/.test(x.t)));
  conf("sem data na fonte, não há sentença nem trânsito", M.length === 3);
  await abre(pc.p, P3); const O = await lerD(pc.p, ".ltc"), og = n => (O.find(x => x.s === "Perícia" && x.d === c2(n)) || { t: "" }).t; console.log(O.map(x => `${x.s} ${x.d}: ${x.t}`).join(" | "));
  if (process.argv[2]) await (await pc.p.$(".cx-topo")).screenshot({ path: `${OUT}/pc-origem.png` });
  conf("F1498: antes da ação principal, a prorrogação e a nota vizinha de prorrogação são do INSS", [-320, -250, -120].every(n => /no INSS/.test(og(n))));
  conf("F1498: a nota com quesitos do juízo faz a perícia judicial", /judicial/i.test(og(-200)) && !/Não consta/.test(og(-200)));
  conf("F1498: sem prova, a perícia não é dada por judicial", /Não consta se é do INSS ou judicial/.test(og(-40)));
  conf("F1498: o ajuizamento é o da ação principal da ficha", O.some(x => x.s === "Ajuizam." && x.d === c2(-300)) && !O.some(x => x.s === "Ajuizam." && x.d === c2(-1500)));
  // F1499 · o que se aguarda hoje, somente com o cursor sobre o alfinete
  const hojeDe = async n => { await abre(pc.p, CASOS[n]); const c = await pc.p.$eval(".ltc .ltc-pino", e => { const r = e.getBoundingClientRect(); return [r.left, document.querySelector(".ltc .ltc-p").getBoundingClientRect()]; });
    await pc.p.mouse.move(5, 5); await pc.p.waitForTimeout(80); const le = () => pc.p.$eval(".ltc-i", e => e.innerText.replace(/\n+/g, " / ")), fora = await le();
    const y = await pc.p.$eval(".ltc .ltc-b:last-of-type", e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }); await pc.p.mouse.move(c[0] + 2, y, { steps: 3 }); await pc.p.waitForTimeout(80);
    const sobre = await le(), alt = await pc.p.$eval(".ltc", e => Math.round(e.getBoundingClientRect().height)); if (process.argv[2]) await (await pc.p.$(".cx-topo")).screenshot({ path: `${OUT}/hoje-${n}.png` });
    await pc.p.mouse.move(5, 5); console.log(`${n}: ${fora} >> ${sobre}`); return { fora, sobre, alt }; };
  const h1 = await hojeDe("marcada"), h2 = await hojeDe("conclusos"), h3 = await hojeDe("nota"), h4 = await hojeDe("velha"), h5 = await hojeDe("dossie");
  conf("F1499: perícia marcada, com a data", h1.sobre.startsWith(`Aguarda a perícia / marcada para ${br(12)}`) && h1.alt === 76);
  conf("F1499: conclusos para sentença, pelo movimento", h2.sobre.startsWith(`Conclusos para sentença / desde ${br(-20)}`));
  conf("F1499: a anotação mais nova que o ato prevalece", h3.sobre.startsWith("Aguarda a designação de nova perícia / em " + br(-5)));
  conf("F1499: a frase aparece apenas sobre o hoje", [h1, h2, h3].every(h => !/Aguarda|Conclusos/.test(h.fora)));
  conf("F1499: anotação antiga, sem ato, não vira espera", !/Aguarda|Conclusos/.test(h4.sobre));
  conf("F1499: o dossiê do INSS juntado como laudo não é o laudo do perito", !/laudo|sentença/i.test(h5.sobre));
  const ac = await (async () => { const r = []; for (const n of ["proposta", "aceite", "acordo", "homologado", "recusado"]) { await abre(pc.p, CASOS[n]);
    r.push(await pc.p.evaluate(i => { const k = D.casoPorId.get(i), a = aguardaDoCaso(k, andsDoCaso(k)); return [a && a.t, [...document.querySelectorAll('.painel[data-p="2"] .ltc .jn-b.jn-a')].map(e => e.title || e.dataset.dica || "").join()]; }, CASOS[n].id)); } return r; })();
  conf("F1500: proposta, aceite, conclusos, homologação e recusa dizem o passo certo", ac.map(x => x[0]).join("|") === "Proposta de acordo do INSS a responder|Aguarda a homologação do acordo|Conclusos para homologação do acordo|Aguarda a implantação do benefício|Conclusos para sentença");
  conf("F1500: a dica da fase atual segue os andamentos, e não a etapa atrasada", ac.every(x => x[1].toLowerCase().includes(x[0].toLowerCase()) && !/perícia realizada/.test(x[1])));
  if (process.argv[2]) await hojeDe("acordo");
  const f2 = {}; for (const [n, k] of Object.entries(F2)) { await abre(pc.p, k);
    f2[n] = await pc.p.evaluate(i => { const m = modeloTempo(D.casoPorId.get(i), false); return { t: m.ag && m.ag.t, q: m.ag && m.ag.q, mc: m.mc.map(x => `${x.s} ${x.d}`) }; }, k.id); }
  conf(`F1502: o recurso contado pelo PAT traz os acórdãos e o julgamento (${f2.sisrec.t})`, f2.sisrec.t === "Acórdão da Junta anulado: aguarda o novo julgamento" && f2.sisrec.q === "desde " + br(-20) && f2.sisrec.mc.includes("Ac. Junta " + iso(-200)) && f2.sisrec.mc.includes("Ac. Câmara " + iso(-20)));
  conf("F1502: a perícia agendada no PAT entra, e a remarcada substitui a anterior", f2.sisrec.mc.filter(x => /^Perícia/.test(x)).join() === "Perícia " + iso(-40));
  conf(`F1502: cumprimento extinto não aguarda a implantação (${f2.extinto.t})`, f2.extinto.t === "Cumprimento de sentença encerrado" && f2.extinto.q.endsWith(br(-5)));
  conf(`F1502: o dossiê reconhecido pelos arquivos não é o laudo do perito (${f2.anexos.t})`, !/laudo|sentença/i.test(f2.anexos.t || ""));
  conf(`F1502: mandado de segurança aguarda a liminar (${f2.ms.t})`, f2.ms.t === "Aguarda a decisão sobre a liminar");
  for (const [n, k, t, mc] of F3) { const r = await pc.p.evaluate(async ([i, c]) => { await abrirFicha(c); const m = modeloTempo(D.casoPorId.get(i), false); return { t: m && m.ag && m.ag.t, mc: m ? m.mc.map(x => `${x.s} ${x.d}`) : [] }; }, [k.id, k.cliente_id]);
    conf(`F1503: ${n} (${r.t}${mc ? " · " + r.mc.join(", ") : ""})`, (t === null || r.t === t) && (!mc || r.mc.includes(mc))); }
  conf("F1499: caso encerrado não aguarda nada", await pc.p.evaluate(i => aguardaDoCaso({ ...D.casoPorId.get(i), fase: "encerrado" }, andsDoCaso(D.casoPorId.get(i))) === null, CASOS.marcada.id));
  // as redações reais dos tribunais
  const cl = await pc.p.evaluate(() => [["Homologada a Transação · 📎 Sentença tipo B", 0], ["📎 Sentença - ID de origem 9", 1], ["Publicado Sentença em 1/1/2020", 0], ["Negado monocraticamente o provimento do recurso", 1], ["Conhecido o recurso e não-provido · 📎 Decisão", 1], ["Julgado virtualmente — Rejeitaram os embargos. V. U.", 1],
    ["Requisição de pagamento de pequeno valor paga", 0], ["Requisição de pagamento de precatório preparada para envio", 0], ["Baixa Definitiva — Extinto com fulcro no art. 9", 0], ["Concedida a Medida Liminar", 0], ["Concedida a Segurança", 0], ["Conclusos para julgamento", 0], ["Incidente Processual Instaurado — Seq.: 9 - Requisição de Pequeno Valor", 0], ["Negação de seguimento", 1]].map(([t, g]) => (atoDoTribunal(t, !!g) || ["-"])[0]).join());
  conf(`redações dos tribunais (${cl})`, cl === "se,-,-,mo,mo,ed,-,pc,-,-,se,-,rp,-");
  const cel = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, { id: K.cliente_id }, K); await abre(cel.p, K);
  const F = await lerD(cel.p, ".ltc-fita"), g = await cel.p.evaluate(() => ({ bar: Math.round(document.querySelector(".ltc-cel").getBoundingClientRect().height), fita: Math.round(document.querySelector(".ltc-fita").getBoundingClientRect().height), sobra: document.documentElement.scrollWidth - innerWidth }));
  conf(`celular: a barra segue com 40px e a fita traz todas as datas (${F.length}, ${g.fita}px)`, g.bar === 40 && g.fita <= 40 && F.length === L.length && g.sobra <= 0 && F.every(x => x.tam >= 11));
  if (process.argv[2]) { await cel.p.addStyleTag({ content: "#fab-juntos,[class*=fab],.toast{visibility:hidden!important}" }); await cel.p.evaluate(() => document.querySelector(".ltc-cel").scrollIntoView({ block: "center" })); await cel.p.waitForTimeout(300); await cel.p.screenshot({ path: `${OUT}/cel.png` }); }

  await abre(cel.p, CASOS.conclusos); const t0 = await cel.p.$eval(".ltc-cel .ltc-l", e => getComputedStyle(e).display);
  const pt = await cel.p.evaluate(() => { document.querySelector(".ltc-cel").scrollIntoView({ block: "center" }); const a = document.querySelector(".ltc-cel .ltc-pino").getBoundingClientRect(), b = document.querySelector(".ltc-cel .ltc-p, .ltc-cel").getBoundingClientRect(); return [a.left - 3, b.top + b.height / 2]; });
  await cel.p.touchscreen.tap(...pt); await cel.p.waitForTimeout(400); const lc = await cel.p.$eval(".ltc-cel .ltc-l", e => getComputedStyle(e).display === "none" ? "" : e.textContent);
  conf(`F1499: no celular, o toque no hoje traz a frase (${lc})`, t0 === "none" && lc === `Conclusos para sentença · desde ${br(-20)}`);
  if (process.argv[2]) await cel.p.screenshot({ path: `${OUT}/hoje-cel.png`, clip: { x: 0, y: Math.max(0, pt[1] - 120), width: 390, height: 240 } });
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log("erros de console:", erros.length ? erros : "nenhum");
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
