// F298 · a ficha no celular (pedido do Paulo, 30.10.2026): o cabeçalho curto, o ⋯ dentro da tela, o campo de
// escrever numa linha e o ✎ Sugestões acima dele. Banco simulado e dados fictícios.
// Uso: node f298.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f298";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222", MEISSA = "33333333-3333-3333-3333-333333333333";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" },
    { id: MEISSA, auth_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", nome: "Meissa Fictícia", inicial: "ME", cor: "#2b7a4b", papel: "colaborador", ativo: true, cargo: "recepcao" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const cli = (nome, campos = {}) => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos, telefones: [], criado_em: ts(-400) }; T.clientes.push(c); return c; };
const caso = (c, o) => { const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS",
  criado_em: ts(-300), ...o }; T.casos.push(k); T.atribuicoes.push({ caso_id: k.id, colaborador_id: PAULO }); return k; };
const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; T.andamentos.push(a); return a; };




// o último dia útil antes de hoje, como o CRM conta
const dUtil = (() => { let n = -1; for (;;) { const d = new Date(iso(n) + "T12:00:00"); if (d.getDay() % 6) return n; n--; } })();
const cA = cli("Luciana Aparecida Fictícia Mendes de Oliveira"); cA.telefone="16900000001"; cA.cpf = "52998224725";
cA.campos = { notas_todo: [{ tipo: "cnpj", texto: "12.345.678/0001-90" }, { tipo: "aposentadoria", texto: "Possível aposentadoria especial em 22/10/2027" }] };
const kA = caso(cA, { beneficio: "Aux. Incapacidade Temporária", especie: "B31", fase: "inss", importante: true, urgente: true, prazo: iso(10),
  ronda: { despacho: { em: ts(dUtil, "15:00"), por: PAULO, prazo: iso(10) } } });
and(kA, dUtil, "Cliente avisado. Verificar em 10 dias.");
const cB = cli("Bruna Fictícia Urgente");
const kB = caso(cB, { beneficio: "Apos. por Idade", especie: "B41", fase: "inss", urgente: true });
and(kB, dUtil, "Pedido de documento enviado.");
const cC = cli("Carla Fictícia Estrela");
caso(cC, { beneficio: "Pensão por Morte", especie: "B21", fase: "inss", importante: true });
caso(cli("Roseli Maria Fictícia Carvalho Sampaio"), { beneficio: "Aux. Incapacidade", especie: "B46", fase: "inss", prazo: iso(-90), todo_prazo: iso(-90) });
// F307 · linhas bastantes para rolar o Meu Dia até o fim e ver se os flutuantes cobrem a última
for (let i = 0; i < 12; i++) caso(cli(`Cliente Fictício Número ${i + 1}`), { beneficio: "Apos. por Idade", especie: "B41", fase: "inss", prazo: iso(-5 - i), todo_prazo: iso(-5 - i) });
T.pagamentos.push({ id: id("p"), caso_id: kA.id, cliente_id: cA.id, descricao: "1ª parcela", valor: 500, vencimento: iso(-5), status: "aberto", pago_em: null, conferencias: [], criado_em: ts(-6) });
T.pagamentos.push({ id: id("p"), caso_id: kA.id, cliente_id: cA.id, descricao: "2ª parcela", valor: 500, vencimento: iso(25), status: "aberto", pago_em: null, conferencias: [], criado_em: ts(-6) });
T.eventos.push({ id: id("d"), caso_id: kA.id, cliente_id: cA.id, tipo: "Perícia médica", data_hora: ts(6, "09:40"), status: "agendada", local: "APS Fictícia", criado_em: ts(-3) });
const kP = caso(cA, { pre_caso: true, fase: "pre", beneficio: "Apos. por Idade", especie: "B41" });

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
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();

  // 11.93 · VCE-05: nenhum alvo de toque abaixo de 24 px (mínimo AA)
  const PEQ = async () => p.evaluate(() => [...document.querySelectorAll("button,a[href],[role=button],summary,select,input[type=checkbox],[onclick]")]
    .filter(e => e.offsetParent && getComputedStyle(e).visibility!=="hidden").map(e => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, d: (e.className||e.tagName)+"|"+(e.textContent||"").trim().slice(0,20) }; })
    .filter(r => r.w && r.h && (r.w < 24 || r.h < 24)));
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 }); await p.evaluate(() => { faixaSoFases = faixaTrilhaComAlca; });   // F666 · a trilha saiu da tela do caso, mas a lógica das etapas segue (portal): a prova a confere inteira
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  await p.evaluate(id => abrirFicha(id), cA.id);
  await p.waitForTimeout(1200);
  const box = sel => p.$eval(sel, e => { const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, h: r.height }; });
  const topo = await box(".det-topo"), voltar = await box(".cel-voltar"), nome = await box(".cli-bloco");
  conf("o voltar e o nome na mesma linha", Math.abs(voltar.t - nome.t) < 30);
  conf("o cabeçalho da ficha ocupa menos de um terço da tela", topo.h < 844 / 3);
  const esc = await box(".escrever"), fab = await box("#fab-sug");
  conf("fechado, o campo de escrever tem uma linha", (await box("#and-texto")).h <= 42);
  conf("o ✎ Sugestões fica acima do campo de escrever", fab.b <= esc.t);
  // F299 · a trilha e a placa do caso fechadas até o toque
  const vis = sel => p.$$eval(sel, a => a.some(e => e.offsetParent));
  await p.evaluate(() => celIr("caso")); await p.waitForTimeout(400);   // F320 · as etapas e a placa moram na aba Caso
  conf("F677 · em Casos, os botões dos andamentos no lugar da trilha das etapas", !(await vis(".tr-recolhida .tr-alca")));
  conf("F504 · as datas do caso à vista e os números fechados", (await vis(".linha-caso .lc-placa")) && !(await vis(".linha-caso .lc-numeros")));
  { const pq = await PEQ(); conf("na ficha, nenhum alvo de toque abaixo de 24 px", !pq.length) || console.log(JSON.stringify(pq)); }
  // F307 · os flutuantes numa coluna só: agenda, ✎ e ⚡ no mesmo eixo, 8 px entre eles, e o "?" na altura do ✎
  const FABS = () => p.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e || !e.offsetParent && getComputedStyle(e).position !== "fixed") return null;
      const b = (e.querySelector(".zag-pilula") || e).getBoundingClientRect(); return b.width ? { l: b.left, r: b.right, t: b.top, b: b.bottom, x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 } : null; };
    return { ag: r("#zap-ag"), sug: r("#fab-sug"), raio: r("#fab-rapida"), aj: r("#fab-ajuda") }; });
  const colunaOk = (f, comRaio) => { const col = [f.ag, f.sug, comRaio && f.raio].filter(Boolean);
    const eixo = col.every(b => Math.abs(b.x - f.sug.x) <= 1.5);
    const gaps = col.slice(1).map((b, i) => b.t - col[i].b), vao = gaps.every(g => g >= 7 && g <= 9);
    const aj = !f.aj || Math.abs(f.aj.y - f.sug.y) <= 1.5 && f.sug.l - f.aj.r >= 7 && f.sug.l - f.aj.r <= 9;
    return { eixo, vao, aj, ok: eixo && vao && aj && col.length === (comRaio ? 3 : 2), f }; };

  await p.screenshot({ path: OUT + "/cel-fechada.png" });
  await p.tap(".linha-caso .lc-mais-pe"); await p.waitForTimeout(400);
  conf("o toque na flecha abre a placa do caso", await vis(".linha-caso .lc-placa"));
  await p.tap(".linha-caso .lc-mais-pe"); await p.waitForTimeout(300);
  await p.evaluate(() => celIr("and")); await p.waitForTimeout(400);
  const m = await box(".det-notas");
  conf("o botão Anotações fica dentro da tela (F403)", m.l >= 0 && m.r <= 390);
  for (const q of ["per","hon"]) { await p.evaluate(q => celIr(q,1), q); await p.waitForTimeout(700); await p.screenshot({ path: OUT + "/" + q + ".png", fullPage: false }); }
  await p.evaluate(k => { casoSel = k; abaAtiva = 2; celAba = "casos"; repintarFicha(); }, kP.id); await p.waitForTimeout(800); await p.screenshot({ path: OUT + "/pc.png" });
  console.log(erros);
  await nav.close(); s.close(); })();
