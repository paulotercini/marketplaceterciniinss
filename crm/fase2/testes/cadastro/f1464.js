// F1464 · variação E (Paulo, 24.12.2026): no computador, o cabeçalho do cartão do caso leva o degradê e o Pergunte à IA; a linha em movimento
// sai; no celular a barra segue abaixo do cartão. Banco simulado e dados fictícios. Uso: node f1464.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1464";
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
const base = (c, extra) => ({ id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300), ...extra });
const cli = nome => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) }; T.clientes.push(c); return c; };
const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n, o.h || "12:00"),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; delete a.h; T.andamentos.push(a);
  T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO }); return a; };


const caso = extra => { const k = base(cli("Cliente Teste"), { prazo: iso(4), ...extra }); T.casos.push(k); T.atribuicoes.push({ caso_id: k.id, colaborador_id: PAULO }); and(k, -1, "Cliente avisado."); return k; };
const kI = caso({ origem_lista: "🌻 INSS", beneficio: "Auxílio por incapacidade temporária", especie: "B31", fase: "inss" });
const kJ = caso({ origem_lista: "👪 Judicial", beneficio: "Aposentadoria por tempo de contribuição da pessoa com deficiência", especie: "B42", fase: "judicial", der: iso(-400), ajuizado_em: iso(-100),
  processos: [{ numero: "50000000020264036314", tribunal: "TRF3" }], crps_nups: ["44233000000202611"] });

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
  // razão de contraste da WCAG entre duas cores rgb
  const lum = c => { const v = c.map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  const ler = p => p.evaluate(() => {
    const tela = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgb = c => { tela.clearRect(0, 0, 1, 1); tela.fillStyle = c; tela.fillRect(0, 0, 1, 1); return [...tela.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const pn = document.querySelector('.painel[data-p="2"]'), cab = pn.querySelector(".lc5-cab"), ia = pn.querySelector(".ia-barra"), g = e => getComputedStyle(e), r = e => e.getBoundingClientRect();
    const par = (q, fundo) => { const e = cab.querySelector(q); return e ? [q, rgb(g(e).color), rgb(fundo || g(e).backgroundColor)] : null; };
    const topo = pn.querySelector(".cx-topo"), et = topo.querySelector(".tr-faixa"), bt = cab.querySelector(".lc-gestao-bt");
    return { fundo: g(cab).backgroundImage, dentro: cab.contains(ia), barras: pn.querySelectorAll(".ia-barra").length, fio: !!pn.querySelector(".cx-fio"),
      anima: topo.getAnimations({ subtree: true }).filter(a => a.effect.getTiming().iterations === Infinity).length,
      pares: [par(".lc-ben", "rgb(163,38,29)"), par(".lc-ben", "rgb(107,63,160)"), par(".lc5-esp"), par(".lc5-lugar"), par(".lc-gestao-bt"), par(".lc-menu > summary"), par(".ia-barra button[type=submit]"), par(".ia-barra input", g(ia).backgroundColor)].filter(Boolean),
      vao: et ? r(et).top - r(topo.querySelector(".lc-placa").offsetHeight ? topo.querySelector(".lc-placa") : cab).bottom : 0,
      cabe: [...cab.children].every(e => r(e).left >= r(cab).left - 1 && r(e).right <= r(cab).right + 1), nome: r(cab.querySelector(".lc-ben")).width,
      ordem: ia ? r(ia).top >= r(bt).bottom : false, abaixo: ia ? r(ia).top >= r(topo).bottom : false, prazos: !!pn.querySelector(".caso-esq > .tq"), sobra: document.documentElement.scrollWidth - innerWidth };
  });
  const legivel = d => d.pares.map(([q, a, b]) => [q, +contraste(a, b).toFixed(1)]);

  for (const [nome, k, larg, tema] of [["INSS 1440", kI, 1440], ["Judicial 1440", kJ, 1440], ["Judicial 1100", kJ, 1100], ["INSS escuro", kI, 1440, "dark"]]) {
    const { p, ctx } = await pagina({ viewport: { width: larg, height: 1000 }, deviceScaleFactor: 2 }, { id: k.cliente_id }, k);
    if (tema) { await p.evaluate(t => document.documentElement.setAttribute("data-theme", t), tema); await p.waitForTimeout(300); }
    const d = await ler(p), c = legivel(d);
    await p.screenshot({ path: path.join(OUT, nome.replace(/ /g, "-") + ".png") });
    conf(`${nome}: degradê no cabeçalho e uma única barra da IA, dentro dele`, /linear-gradient/.test(d.fundo) && /163, 38, 29/.test(d.fundo) && /107, 63, 160/.test(d.fundo) && d.dentro && d.barras === 1 && d.ordem && d.prazos);
    conf(`${nome}: sem linha em movimento`, !d.fio && d.anima === 0);
    conf(`${nome}: contraste mínimo de 4,5 (${c.map(x => x.join(" ")).join(", ")})`, c.length === 8 && c.every(x => x[1] >= 4.5));
    conf(`${nome}: tudo cabe no cartão, nome legível (${Math.round(d.nome)} px), vão de ${Math.round(d.vao)} px`, d.cabe && d.nome >= 170 && d.sobra <= 0 && d.vao >= 0 && d.vao <= 14);
    if (k === kI && !tema) {
      await p.evaluate(() => { _iaConv = { casoId: casoSel, itens: [{ q: "Pergunta", texto: "Resposta de teste.", estado: "pronto" }] }; repintarFicha(); });
      await p.waitForTimeout(300);
      conf("a resposta abre dentro do cabeçalho e fecha", await p.locator(".lc5-cab .ia-resp .ia-a").isVisible());
      await p.screenshot({ path: path.join(OUT, "resposta.png") });
      await p.locator(".lc5-cab .ia-fechar").click();
      conf("fechar limpa a resposta", await p.locator(".lc5-cab .ia-resp .ia-a").count() === 0);
      await p.locator(".lc5-cab .lc-menu > summary").click(); await p.waitForTimeout(200);
      conf("o menu ⋯ abre inteiro por cima do campo da IA", await p.evaluate(() => { const i = [...document.querySelectorAll(".lc5-cab .lc-menu .tl-mais-it")]; return i.length > 2 && i.every(e => { const r = e.getBoundingClientRect(), a = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return a && (a === e || e.contains(a)); }); }));
      await p.screenshot({ path: path.join(OUT, "menu.png") });
      await p.keyboard.press("Escape"); await p.evaluate(() => document.querySelectorAll(".lc-menu[open]").forEach(e => e.removeAttribute("open")));
      await p.locator(".lc5-cab .lc-gestao-bt").click(); await p.waitForTimeout(400);
      conf("a Gestão do caso abre com a barra ainda no cabeçalho", await p.locator(".lc-gestao").count() === 1 && await p.locator(".lc5-cab > .ia-barra").count() === 1);
      await p.screenshot({ path: path.join(OUT, "gestao.png") });
    }
    await ctx.close();
  }
  { const { p, ctx } = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2 }, { id: kI.cliente_id }, kI);
    await p.evaluate(() => document.querySelector(".det-principal")?.removeAttribute("data-cel-so")); await p.waitForTimeout(300);
    const d = await ler(p);
    conf("celular: a barra segue abaixo do cartão, sem o degradê do vermelho ao roxo e sem a linha", !d.dentro && d.barras === 1 && !/163, 38, 29/.test(d.fundo) && !d.fio && d.sobra <= 0);
    await p.screenshot({ path: path.join(OUT, "celular.png") }); await ctx.close(); }

  console.log("=== F1464 · degradê e Pergunte à IA no cartão do caso ===");
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
