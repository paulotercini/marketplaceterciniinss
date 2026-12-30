// F1386 · tons do componente único: verde acima de 2 dias, âmbar de hoje a 2, vermelho vencida ou fatal
// F1351 · medidor de prazo na linha do cartão Prazos e tarefas (Paulo, 17.12.2026): a barra enche com o tempo consumido entre o pedido
// e a data e muda de tom (verde, amarelo a 7 dias, vermelho a 3 dias ou vencida). Uso: node f1351.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1351";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, AMANDA = "33333333-3333-3333-3333-333333333333", MARCOS = "22222222-2222-2222-2222-222222222222";
const CLAUDE = "44444444-4444-4444-4444-444444444444", SAIU = "55555555-5555-5555-5555-555555555555";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "meudia_horario"]) dados[t] = [];
const col = (id, nome, inicial, o = {}) => ({ id, auth_id: id.replace(/^\d/, "b"), nome, inicial, cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado", ...o });
// o administrador com so_leitura ligado, como nasce pela F660: deve continuar em Quem faz
Object.assign(dados, { colaboradores: [{ ...FIX.colaboradores[0], so_leitura: true }, ...FIX.colaboradores.slice(1), col(AMANDA, "Amanda Fictícia", "A", { cargo: "advogada" }), col(MARCOS, "Marcos Fictício", "M"),
    col(CLAUDE, "Claude", "C", { papel: "assistente_ia", cargo: null }), col(SAIU, "Pessoa Saiu", "S", { ativo: false })],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const c = { id: id("c"), nome: "Cliente Teste", cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) }; T.clientes.push(c);
const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {},
  prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300),
  origem_lista: "🌻 INSS", beneficio: "Auxílio por incapacidade temporária", especie: "B31", fase: "inss" };
T.casos.push(k); T.atribuicoes.push({ caso_id: k.id, colaborador_id: PAULO });
const and = (n, autor, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: autor, texto, origem: "app", origem_id: null, criado_em: ts(n),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, todo_sync: false, ...o }; T.andamentos.push(a);
  T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO }); return a; };
const aP = and(-2, PAULO, "Perícia marcada para janeiro. Pedir o relatório do ortopedista antes da data.");
const aA = and(-1, AMANDA, "Cliente ligou perguntando do benefício; expliquei a fase.");
const tf = (a, n) => { const t = { id: id("t"), andamento_id: a.id, caso_id: k.id, colaborador_id: PAULO, lembrar_em: iso(n), concluida_em: null,
  natureza: "compromisso", titulo: null, importante: false, atribuido_por: PAULO, criado_em: a.criado_em }; T.andamento_tarefas.push(t); return t; };
const tV = tf(and(-3, PAULO, "Protocolar o recurso ordinário."), -1);
const tP = tf(and(-3, PAULO, "Pedir o relatório do ortopedista."), 2);
const tO = tf(and(-10, PAULO, "Conferir o CNIS e os vínculos."), 20);
const conf = (nome, v) => { if (!v) falhas++; console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
let falhas = 0;
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const pagina = async opc => {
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
    return { p, ctx };
  };
  const abrirCaso = async p => { await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [c.id, k.id]);
    await p.waitForSelector(".db-dash"); await p.waitForTimeout(500); };

  for (const larg of [1440, 390]) {
    const { p, ctx } = await pagina({ viewport: { width: larg, height: larg > 500 ? 1000 : 844 } });
    await abrirCaso(p); await p.waitForSelector(`.tq-it[data-tq="${tO.id}"] .tq-med`, { timeout: 5000 }).catch(() => {});
    const m = await p.evaluate(ids => ids.map(i => { const e = document.querySelector(`.tq-it[data-tq="${i}"] .tq-med`);
      const r = e && e.querySelector(".tq-med-r");
      return e ? { cls: e.className, w: r.getBoundingClientRect().width, f: parseFloat(getComputedStyle(r, "::before").width), mk: getComputedStyle(r, "::after").left, cor: getComputedStyle(r, "::before").backgroundColor, datas: e.querySelector(".tq-med-d").textContent, dica: e.title } : null; }), [tV.id, tP.id, tO.id]);
    conf(`${larg}: as três linhas abertas têm medidor`, m.every(Boolean));
    if (m.every(Boolean)) {
      conf(`${larg}: tons vermelho vencida, âmbar a 2 dias, verde a 20 (F1386)`, /tq-med-v/.test(m[0].cls) && /tq-med-p/.test(m[1].cls) && /tq-med-ok/.test(m[2].cls));
      const pc = m.map(x => x.f / x.w);
      conf(`${larg}: enchimento pelo tempo consumido (${pc.map(x => Math.round(x * 100) + "%").join(", ")})`, Math.abs(pc[0] - 1) < .05 && Math.abs(pc[1] - .6) < .05 && Math.abs(pc[2] - 1/3) < .05);
      conf(`${larg}: cores distintas`, new Set(m.map(x => x.cor)).size === 3);
      conf(`${larg}: F1598 marcador de hoje no ponto do enchimento e datas do pedido e do prazo (${m[1].datas})`, Math.abs(parseFloat(m[1].mk) - m[1].f) < 1.5 && /^\d\d\/\d\d\d\d\/\d\d$/.test(m[1].datas));
      conf(`${larg}: F1598 dica com o pedido, o prazo e os dias (${m[1].dica})`, /^pedido em \d\d\/\d\d · prazo \d\d\/\d\d · faltam 2 de 5 dias$/.test(m[1].dica) && /vencida há 1 dia$/.test(m[0].dica));
    }
    if (larg > 500) { const b = await p.locator(".tq-it").first().locator("xpath=..").boundingBox(); if (b) await p.screenshot({ path: OUT + "/cartao.png", clip: { x: b.x - 8, y: b.y - 8, width: b.width + 16, height: b.height + 16 } }); }
    await ctx.close();
  }
  if (erros.length) console.log("erros: " + erros.join(" | "));
  await nav.close(); s.close(); process.exit(falhas || erros.length ? 1 : 0);
})();
