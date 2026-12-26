// F1466 · linha do tempo em escala (projeto B, Paulo, 25.12.2026): linha contínua na proporção do tempo real, um ponto por ato, alfinete em hoje,
// leitura pelo cursor, pelo dedo e pelo teclado; no celular, no lugar da barra INSS | CRPS | Judicial. Dados fictícios. Uso: node f1466.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1466";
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
const CASOS = {
  completo: caso({ ...JUD, der: iso(-350), ro_protocolado_em: iso(-203), ajuizado_em: iso(-100), crps_nups: ["44233000000202611"], crps: [{ nup: "44233.000000/2026-11", situacao: "Em análise", eventos: [] }] }),
  curto: caso({ origem_lista: "🌻 INSS", especie: "B31", beneficio: "Auxílio por incapacidade temporária", fase: "inss", der: iso(-5), nb: "1234567891", criado_em: ts(-5) }),
  semData: caso({ origem_lista: "🌻 INSS", especie: "B41", beneficio: "Aposentadoria por idade", fase: "inss", nb: "1234567892" }),
  estourado: caso({ ...JUD, nb: "1234567893", nbs: ["1234567893"], der: iso(-900), ajuizado_em: iso(-500), processo: cnj(-500, "01"), processos: [{ numero: cnj(-500, "01"), tribunal: "TRF3" }] }),
  longo: caso({ ...JUD, nb: "1234567894", nbs: ["1234567894"], der: iso(-4400), ajuizado_em: iso(-30), processo: cnj(-30, "02"), processos: [{ numero: cnj(-30, "02"), tribunal: "TRF3" }] }),
  pago: caso({ ...JUD, origem_lista: "💰 Pagamento", fase: "pagamento", nb: "1234567895", nbs: ["1234567895"], der: iso(-900), ajuizado_em: iso(-600), dib: iso(-900), processo: cnj(-600, "03"), processos: [{ numero: cnj(-600, "03"), tribunal: "TRF3" }] }),
  // o levantamento de 25.12.2026 nos casos ativos: a DER com a data do recurso e o ajuizamento com a distribuição do recurso na Turma
  derRecurso: caso({ ...JUD, fase: "conselho", origem_lista: "🧩 Conselho", processos: [], processo: null, nb: "1234567896", nbs: ["1234567896"], der: iso(-200), re_protocolado_em: iso(-200), crps_nups: ["44233000000202612"],
    crps: [{ nup: "44233.000000/2026-12", eventos: [{ data: `${iso(-500).split("-").reverse().join("/")} 10:00`, resumo: "Recurso Ordinário protocolado", bruto: "Recurso Ordinário" },
      { data: `${iso(-260).split("-").reverse().join("/")} 10:00`, resumo: "Conhecer do recurso e negar-lhe provimento", bruto: "Conhecer do recurso e negar-lhe provimento" }] }] }),
  ajuizTurma: caso({ ...JUD, nb: "1234567897", nbs: ["1234567897"], der: iso(-900), ajuizado_em: iso(-40), processo: cnj(-700, "04"), processos: [{ numero: cnj(-700, "04"), tribunal: "TRF3" }],
    datajud: { processo: cnj(-700, "04"), ajuizado_em: iso(-40), grau: "TR", instancias: [{ grau: "TR", ajuizado_em: iso(-40), historico: [] }, { grau: "JE", ajuizado_em: iso(-700), historico: [] }] } }),
  coleta: caso({ origem_lista: "🌻 INSS", especie: "B42", beneficio: "Aposentadoria por tempo de contribuição", fase: "inss", nb: "1234567898", nbs: ["1234567898"], der: iso(-120), protocolos: ["900000001"],
    trilha: { m: { "inss_apos:Em análise": { s: "f", d: iso(-3) } } }, pat: { "900000001": { protocolo: "900000001", status: "CONCLUIDA", nomeServico: "Aposentadoria por Tempo de Contribuição", siglaServico: "TATCMI",
      dataEntradaRequerimento: `${iso(-120)}T10:00:00`, dataUltimaAtualizacao: `${iso(-60)}T10:00:00`, comentarios: [], agendamentos: [] } } }),
  doisPedidos: caso({ origem_lista: "🌻 INSS", especie: "B87", beneficio: "BPC/LOAS", fase: "inss", nb: "1234567899", nbs: ["1234567899"], der: iso(-90), protocolos: ["900000002", "900000003"],
    pat: Object.fromEntries([["900000002", -150], ["900000003", -90]].map(([p, n]) => [p, { protocolo: p, status: "PENDENTE", nomeServico: "Benefício Assistencial à Pessoa com Deficiência", siglaServico: "BPC",
      dataEntradaRequerimento: `${iso(n)}T10:00:00`, dataUltimaAtualizacao: `${iso(n + 5)}T10:00:00`, comentarios: [], agendamentos: [] }])) }),
  escritorio: caso({ origem_lista: "🏢 Escritório", especie: "B41", beneficio: "Aposentadoria por idade", fase: "analise", criado_em: ts(-20) }),
};
T.pagamentos.push({ id: id("d"), caso_id: CASOS.pago.id, cliente_id: CASOS.pago.cliente_id, status: "recebido", pago_em: iso(-20), valor: 100, criado_em: ts(-20) });
and(CASOS.completo, -400, "Primeiro atendimento realizado.");
and(CASOS.coleta, -5, "INSS · situação: Concluído", { origem: "pat", origem_id: "situacao:900000001:Concluído", autor_id: null });
pje(CASOS.completo, -9, "Juntada de laudo pericial", "a1"); pje(CASOS.completo, -2, "Conclusos para decisão", "a2");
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

  const ler = p => p.evaluate(() => { const P = [...document.querySelectorAll('.painel[data-p="2"] .ltc-p')].find(e => e.offsetParent), c = P.parentElement, r = e => e.getBoundingClientRect(), v = e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden";
    const nomes = [...P.querySelectorAll(".ltc-b")].map(b => [...b.querySelectorAll(".jn-txt,.ltc-ab")].map(e => { const g = document.createRange(); g.selectNodeContents(e); const cur = r(e).width > 1.5 || e.dataset.a; if (!cur || !v(e)) return null;
      const w = e.dataset.a ? (getComputedStyle(e, "::after").display === "none" ? 0 : e.offsetWidth) : g.getBoundingClientRect().width; return w ? { n: e.dataset.a || e.textContent, x: r(e).left, f: r(e).left + w, y: 1 } : null; }).filter(Boolean)[0]);
    const topo = [...P.querySelectorAll(".ltc-t,.ltc-h,.ltc-d,.ltc-fx,.ltc-fh")].filter(v).map(e => ({ n: e.textContent, x: r(e).left, f: r(e).right, y: 0 }));
    const tx = [...nomes.filter(Boolean), ...topo], bate = []; tx.forEach((a, i) => tx.slice(i + 1).forEach(b => { if (a.y === b.y && a.x < b.f - 1 && b.x < a.f - 1) bate.push(a.n + "×" + b.n); }));
    const bs = [...P.querySelectorAll(".ltc-b")].map(r), vao = bs.slice(1).map((b, i) => Math.abs(b.left - bs[i].right)).reduce((a, b) => Math.max(a, b), 0);
    return { alt: Math.round(r(c.classList.contains("ltc") ? c : P).height), nomes: nomes.map(x => x && x.n).join("|"), topo: topo.map(x => x.n).join("|"), bate, vao, larg: r(P).width, soma: bs.reduce((a, b) => a + b.width, 0),
      fora: tx.filter(t => t.f > r(P).right + 14 || t.x < r(P).left - 14).map(t => t.n), info: (c.querySelector(".ltc-i") || { innerText: "" }).innerText.replace(/\n+/g, " / "), pontos: P.querySelectorAll(".ltc-e").length,
      pin: (r(P.querySelector(".ltc-pino")).left - r(P).left) / r(P).width, sobra: document.documentElement.scrollWidth - innerWidth, linha: P.querySelector(".ltc-l").textContent, vendo: P.classList.contains("ltc-vendo") }; });
  const bom = d => !d.bate.length && !d.fora.length && d.vao < 1.5 && Math.abs(d.soma - d.larg) < 2 && d.sobra <= 0;

  const troca = (p, k) => p.evaluate(([cid, kid]) => { abaAtiva = 2; return abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; subAba = "escritorio"; repintarFicha(); document.querySelector(".det-principal")?.removeAttribute("data-cel-so"); }); }, [k.cliente_id, k.id]).then(() => p.waitForTimeout(900));
  const pc = await pagina({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 }, { id: CASOS.completo.cliente_id }, CASOS.completo);
  const cel = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, { id: CASOS.completo.cliente_id }, CASOS.completo);
  for (const x of [pc, cel]) await x.p.addStyleTag({ content: "#fab-juntos,[class*=fab],.toast{visibility:hidden!important}" });
  const d = {};
  for (const [n, k] of Object.entries(CASOS)) { await troca(pc.p, k); const a = d[n] = await ler(pc.p);
    conf(`computador, ${n}: sem vão, sem sobreposição, 76px (${a.nomes}; ${a.topo}; ${a.info}; ${a.pontos} pontos${a.bate.length ? "; BATE " + a.bate : ""}${a.fora.length ? "; FORA " + a.fora : ""})`, bom(a) && a.alt === 76);
    if (process.argv[2]) await (await pc.p.$(".cx-topo")).screenshot({ path: `${OUT}/pc-${n}.png` }); }
  await troca(pc.p, CASOS.estourado);
  const est = await pc.p.evaluate(() => { const m = ltcM[casoSel + ":pc"]; return ltcDaFase(m, m.at); });
  conf(`fase além da média: vermelho e sem previsão (${est.a}, ${est.c})`, est.al && /274/.test(est.c) && !/previsão/.test(d.estourado.topo));
  conf("a previsão é o ajuizamento mais 274 dias", /previsão/.test(d.completo.topo) && await pc.p.evaluate(([i, e]) => ltcM[casoSel + ":pc"] && ltcIso(ltcDia(i) + 274) === e, [iso(-100), iso(174)]));
  conf("sem data de início, o quadro diz que falta", /sem data de início/.test(d.semData.info));
  // as datas conferidas
  const lerM = async k => { await troca(pc.p, k); return pc.p.evaluate(() => { const m = ltcM[casoSel + ":pc"], f = q => { const j = m.S.findIndex(p => p.f === q); return j < 0 ? null : { i: m.S[j].i, o: m.S[j].o, sd: !!m.S[j].sd, ...ltcDaFase(m, j) }; };
    return { inss: f("inss"), conselho: f("conselho"), judicial: f("judicial"), impl: f("implantacao"), atos: m.atos, cf: document.querySelectorAll(".ltc .ltc-cf").length }; }); };
  let z = await lerM(CASOS.derRecurso);
  conf(`a DER com a data do recurso não vale como DER (${z.inss.b}; ${z.inss.c})`, z.inss.sd && /DER é a data do recurso/.test(z.inss.c) && z.cf === 1);
  conf(`o Conselho começa no recurso ordinário do e-Recursos, e não no especial (${z.conselho.i})`, z.conselho.i === iso(-500));
  conf("o acórdão da Junta não vale também como acórdão da Câmara", z.atos.some(a => /Junta/.test(a.n) && a.d === iso(-260)) && !z.atos.some(a => /C[âa]mara/.test(a.n)));
  z = await lerM(CASOS.ajuizTurma);
  conf(`o ajuizamento é o do ano do processo, e não a distribuição na Turma (${z.judicial.i}; ${z.judicial.c})`, z.judicial.i === iso(-700) && /^cadastro: /.test(z.judicial.c));
  z = await lerM(CASOS.coleta);
  conf(`a decisão do INSS tem a data do PAT, e não a da coleta (${z.inss.o})`, z.atos.some(a => a.f === "inss" && a.d === iso(-60)) && !z.atos.some(a => a.d === iso(-5)));
  conf("a marca feita à mão na trilha não vira data de ato", !z.atos.some(a => a.d === iso(-3)));
  z = await lerM(CASOS.completo); conf("a data que confere não recebe aviso", z.cf === 0 && z.judicial.i === iso(-100));
  // F1469 · a linha começa no primeiro pedido, e não na visita ao escritório
  const ini = async k => { await troca(pc.p, k); return pc.p.evaluate(() => { const m = ltcM[casoSel + ":pc"]; return { i: m.S[0].i, f: m.S[0].f, tot: ltcAgora(m).c, atos: m.atos, botoes: document.querySelectorAll(".jn-tudo,.ltc-esc").length }; }); };
  let v = await ini(CASOS.completo);
  conf(`a visita de 400 dias não abre a linha: ela começa na DER, e o total conta dela (${v.f} ${v.i}; ${v.tot})`, v.f === "inss" && v.i === iso(-350) && /^11 meses no total/.test(v.tot) && v.atos.every(a => a.d >= v.i && a.f !== "escritorio"));
  conf("F1497 · sem os botões Escritório e Tudo, a linha vai até o fim do cartão", v.botoes === 0 && await pc.p.evaluate(() => { const l = document.querySelector(".ltc").getBoundingClientRect(), p = document.querySelector(".ltc .ltc-p").getBoundingClientRect(); return l.right - p.right <= 17; }));
  v = await ini(CASOS.doisPedidos); conf(`com dois pedidos, vale o primeiro, e a DER do caso segue como ato (${v.i})`, v.i === iso(-150) && v.atos.some(a => a.d === iso(-90) && /DER/.test(a.n)));
  v = await ini(CASOS.semData); conf(`sem a data do pedido, o quadro pede a data (${v.tot})`, /falta a data do pedido/.test(v.tot));
  v = await ini(CASOS.escritorio); conf(`o caso ainda sem pedido mantém o Escritório (${v.f})`, v.f === "escritorio");
  // posição proporcional ao tempo
  await troca(pc.p, CASOS.completo);
  const pr = await pc.p.evaluate(() => { const m = ltcM[casoSel + ":pc"], g = (a, b) => (m.x[b] - m.x[a]) / (m.b[b] - m.b[a]); return [g(0, 1), g(1, 2), g(2, 3)]; });
  conf(`largura da fase na proporção do tempo (${pr.map(x => x.toFixed(3))})`, pr[0] / pr[1] < 1.02 && pr[0] / pr[1] > .98 && pr[1] / pr[2] < 1.02 && pr[1] / pr[2] > .98);
  // cursor
  const P = await pc.p.locator(".ltc .ltc-p").boundingBox(), X = await pc.p.evaluate(() => { const m = ltcM[casoSel + ":pc"]; return { der: ltcX(m, m.b[0]), meio: (m.x[0] + m.x[1]) / 2, fut: ltcX(m, ltcDia(hoje()) + 60) }; });
  const em = async v => { await pc.p.mouse.move(P.x + P.width * v / 100, P.y + 26); return ler(pc.p); };
  const br = s => s.split("-").reverse().join("/");
  let r = await em(X.der); conf(`o cursor no ponto da DER lê a data e o ato (${r.info})`, r.info.includes(br(iso(-350))) && /Requerimento/i.test(r.info));
  if (process.argv[2]) await (await pc.p.$(".ltc")).screenshot({ path: `${OUT}/pc-cursor.png` });
  r = await em(X.meio); conf(`entre dois atos, lê o último com a data dele (${r.info})`, /em \d\d\/\d\d\/\d{4}$/.test(r.info));
  r = await em(X.fut); conf(`depois de hoje, lê a previsão (${r.info})`, /previsão/.test(r.info));
  r = await em(99); conf(`na fase futura (${r.info})`, /Honorários.*fase futura/.test(r.info));
  await pc.p.mouse.move(5, 5); r = await ler(pc.p); conf(`ao sair, volta ao estado atual (${r.info})`, /^Judicial há 100 dias/.test(r.info));
  // clique e teclado
  await pc.p.click('.ltc [data-f="inss"]', { position: { x: 20, y: 50 } }); await pc.p.waitForTimeout(400); await pc.p.mouse.move(5, 5); r = await ler(pc.p);
  conf(`o clique na fase abre os andamentos dela e diz a duração (${r.info})`, /^INSS: 147 dias/.test(r.info) && /habitual: 45 dias/.test(r.info) && await pc.p.evaluate(() => subAba === "inss" && document.querySelector(".ltc .jn-and .jn-txt").textContent === "INSS"));
  conf("a fase aberta diz como voltar", /Clique de novo para voltar às anotações do Escritório/.test(await pc.p.getAttribute('.ltc [data-f="inss"]', "title")));
  await pc.p.click('.ltc [data-f="inss"]', { position: { x: 20, y: 50 } }); await pc.p.waitForTimeout(400); await pc.p.mouse.move(5, 5); r = await ler(pc.p);
  conf("F1497 · o segundo clique na fase volta às anotações e ao estado atual", /^Judicial há/.test(r.info) && await pc.p.evaluate(() => subAba === "escritorio" && !document.querySelector(".ltc .jn-and") && !!document.querySelector("#and-texto")));
  await pc.p.focus('.ltc [data-f="inss"]'); for (let i = 0; i < 9 && !(await pc.p.evaluate(() => document.activeElement.dataset.f === "judicial")); i++) await pc.p.keyboard.press("Tab"); r = await ler(pc.p); conf(`o teclado lê a fase (${r.info})`, /^Judicial: 100 dias/.test(r.info));
  conf("sem animação infinita", await pc.p.evaluate(() => document.querySelector(".ltc").getAnimations({ subtree: true }).every(a => a.effect.getTiming().iterations !== Infinity)));

  // celular
  for (const n of ["completo", "curto", "semData", "estourado", "longo", "pago"]) { await troca(cel.p, CASOS[n]); const a = await ler(cel.p);
    conf(`celular, ${n}: 40px, sem vão nem sobreposição (${a.nomes}; ${a.pontos} pontos${a.bate.length ? "; BATE " + a.bate : ""}${a.fora.length ? "; FORA " + a.fora : ""})`, bom(a) && a.alt === 40);
    if (process.argv[2]) await cel.p.screenshot({ path: `${OUT}/cel-${n}.png`, clip: { x: 0, y: 0, width: 390, height: 560 } }); }
  await troca(cel.p, CASOS.escritorio);
  conf("celular, sem cartão de processo, a linha não aparece, como a barra de antes", !(await cel.p.$$eval(".menu-andamentos", a => a.some(e => e.offsetParent))));
  await troca(cel.p, CASOS.completo);
  await cel.p.locator('.ltc-cel [data-f="inss"]').tap({ position: { x: 10, y: 30 } }); await cel.p.waitForTimeout(500); let c = await ler(cel.p);
  conf(`o toque abre o cartão e diz a duração (${c.linha})`, c.vendo && /^INSS: 147 dias, habitual 45/.test(c.linha) && await cel.p.evaluate(() => subAba === "inss"));
  if (process.argv[2]) await (await cel.p.$(".ltc-cel")).screenshot({ path: `${OUT}/cel-toque.png` });
  await cel.p.waitForTimeout(3700); c = await ler(cel.p); conf("os nomes voltam depois do toque", !c.vendo);
  const q = await cel.p.locator(".ltc-cel").boundingBox(), cdp = await cel.ctx.newCDPSession(cel.p), tq = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: q.y + 18 }] });
  const xh = await cel.p.evaluate(() => { const m = ltcM[casoSel + ":cel"]; return m.hj; });
  await tq("touchStart", q.x + 20); for (const v of [.1, .2, xh / 100 - .01]) await tq("touchMove", q.x + q.width * v); c = await ler(cel.p);
  conf(`o dedo que arrasta lê a data e o ato (${c.linha})`, c.vendo && /^\d\d\/\d\d\/\d{4}: /.test(c.linha));
  if (process.argv[2]) await (await cel.p.$(".ltc-cel")).screenshot({ path: `${OUT}/cel-dedo.png` });
  await tq("touchEnd"); await cel.p.waitForTimeout(200); conf("arrastar não troca de cartão", await cel.p.evaluate(() => subAba === "inss"));

  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log("erros de console:", erros.length ? erros : "nenhum");
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
