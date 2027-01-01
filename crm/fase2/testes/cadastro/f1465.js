// F1465 · opção Suave (Paulo, 25.12.2026): Prazos e tarefas, Anotações, INSS, CRPS e Judicial com degradê suave no próprio tom,
// nos dois temas; no celular, também o cartão da espécie. Banco simulado e dados fictícios. Uso: node f1465.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1465";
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
const kJ = caso({ origem_lista: "👪 Judicial", beneficio: "Aposentadoria por tempo de contribuição da pessoa com deficiência", especie: "B42", fase: "judicial", der: iso(-400), ajuizado_em: iso(-100), nbs: ["1234567890"], trilha: { cartoes: { inss: true, conselho: true, judicial: true } }, crps: [{ nup: "44233.000000/2026-11", situacao: "Em pauta", eventos: [{ data: iso(-5).split("-").reverse().join("/"), tipo: "pauta", resumo: "Incluído em pauta de julgamento", bruto: "Incluído em pauta", texto: "Incluído em pauta de julgamento", desc: "Incluído em pauta de julgamento", evento: "Incluído em pauta de julgamento" }] }], protocolos: [{ numero: "1234567890", servico: "Aposentadoria", desde: iso(-300) }],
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
  { const a = and(kJ, -3, "Conferir o laudo pericial."); T.andamento_tarefas.push({ id: id("f"), andamento_id: a.id, caso_id: kJ.id, para: [PAULO], lembrar_em: iso(2), feito_em: null,
    feito_por: null, natureza: "compromisso", titulo: null, importante: false, atribuido_por: PAULO, criado_em: a.criado_em }); }
  and(kJ, -2, "PJe (1º grau): Conclusos para decisão", { origem: "pje", origem_id: `mov:50000000020264036314:${iso(-2)}T10:00:a1`, autor_id: null });
  and(kJ, -4, "Perícia médica agendada.", { origem: "pat", origem_id: "evento:1234567890:pericia:2026-12-30", autor_id: null });
  // cada cabeçalho: as duas pontas do degradê, o tom do cartão e a cor de cada texto, em rgb
  const ler = p => p.evaluate(() => {
    const tela = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgb = c => { tela.clearRect(0, 0, 1, 1); tela.fillStyle = c; tela.fillRect(0, 0, 1, 1); return [...tela.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    return [...document.querySelectorAll('.painel[data-p="2"] :is(.db-cab,.tq-cab,.lc5-cab)')].filter(e => e.offsetHeight).map(e => {
      const g = getComputedStyle(e), pontas = (g.backgroundImage.match(/(?:color|rgba?)\([^()]*\)/g) || []).map(rgb);
      const textos = [...e.querySelectorAll("h3,.db-ant,.db-par,.db-when,.lc-ben,.tq-n")].filter(x => x.offsetHeight && x.textContent.trim()).map(x => rgb(getComputedStyle(x).color));
      const tom = g.getPropertyValue(e.matches(".lc5-cab") ? "--lc-cor" : "--db-cor").trim(), prova = document.createElement("i");
      prova.style.color = tom; e.append(prova); const cor = rgb(getComputedStyle(prova).color); prova.remove();
      return { nome: e.innerText.replace(/\s+/g, " ").slice(0, 26), sistema: !!e.closest(".cx-ia"), pontas, textos: [...textos, rgb(g.color)], cor, sobra: e.scrollWidth - e.clientWidth };
    });
  });
  const mistura = (cor, k, base) => cor.map((x, i) => base[i] + (x - base[i]) * k);
  const perto = (a, b) => a.every((x, i) => Math.abs(x - b[i]) <= 2);

  for (const [nome, larg, tema] of [["computador claro", 1440], ["computador escuro", 1440, "dark"], ["celular claro", 390], ["celular escuro", 390, "dark"]]) {
    const cel = larg === 390;
    const { p, ctx } = await pagina({ viewport: { width: larg, height: 1500 }, isMobile: cel, deviceScaleFactor: 2 }, { id: kJ.cliente_id }, kJ);
    if (tema) await p.evaluate(t => document.documentElement.setAttribute("data-theme", t), tema);
    if (cel) await p.evaluate(() => document.querySelector(".det-principal")?.removeAttribute("data-cel-so"));
    await p.waitForFunction(() => document.querySelector('.painel[data-p="2"] .tq-cab')?.offsetHeight);
    await p.waitForTimeout(400);
    const cabs = (await ler(p)).filter(c => !c.sistema);   // o cartão da espécie no computador é conferido no f1464
    await p.screenshot({ path: path.join(OUT, nome.replace(/ /g, "-") + ".png"), fullPage: true });
    conf(`${nome}: os cinco cartões presentes${cel ? " e o da espécie" : ""} (${cabs.map(c => c.nome).join(" | ")})`,
      ["Prazos", "Anotações", "INSS", "CRPS", "Judicial"].every(n => cabs.some(c => c.nome.includes(n))) && cabs.length === (cel ? 6 : 5));
    const base = tema ? [29, 30, 34] : [255, 255, 255];   // F1612 · no escuro, o degradê parte do cartão escuro (--p-branco do tema)
    for (const c of cabs) {
      const min = Math.min(...c.textos.flatMap(t => c.pontas.map(f => contraste(t, f)))), ini = c.nome.includes("B42") ? .28 : .22;
      conf(`${nome}: ${c.nome} com degradê suave no próprio tom`, c.pontas.length === 2 && perto(c.pontas[0], mistura(c.cor, ini, base)) && perto(c.pontas[1], mistura(c.cor, .05, base)));
      conf(`${nome}: ${c.nome} com contraste de ${min.toFixed(1)}`, min >= 4.5 && c.sobra <= 0);
    }
    await ctx.close();
  }

  console.log("=== F1465 · degradê suave nos cabeçalhos do caso ===");
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
