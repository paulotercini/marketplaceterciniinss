// F1233 e F1285 · Concluir direto no painel lateral do Meu Dia, sem passar pelo Responder, com resultado e próximo passo; a tarefa seguinte da lista abre no painel.
// Banco simulado e dados fictícios. Uso: node f1230.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1233";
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




const casos = ["Cliente Teste A", "Cliente Teste B"].map(n => { const c = cli(n);
  const k = base(c, { origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(0), todo_prazo: iso(0), todo_task_id: "TD-" + n });
  T.casos.push(k); T.atribuicoes.push({ caso_id: k.id, colaborador_id: PAULO }); and(k, -1, "Anotação de teste."); return { c, k }; });
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined }); const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_painel_cli", "1"); }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
  const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0); await p.waitForTimeout(800);
  await p.evaluate(() => irPara("meudia")); await p.waitForTimeout(1200);
  const linhas = p.locator("#conteudo-meio .cartao[data-cli]");
  conf("0 · o Meu Dia mostra as duas tarefas de hoje", await linhas.count() >= 2);
  const primeiro = await linhas.nth(0).getAttribute("data-cli"), segundo = await linhas.nth(1).getAttribute("data-cli");
  await linhas.nth(0).click(); await p.waitForTimeout(700);
  const bt = p.locator("#pcli .pcl-concluir");
  conf("1 · o painel mostra o Concluir visível, fora do Responder", await bt.count() === 1 && await bt.isVisible());
  await bt.click(); await p.waitForSelector("#modal [data-pcm=data]");
  conf("1b · F1285: a janela pede resultado e próximo passo", await p.locator("#modal [data-pcm=resultado]").count() === 1);
  await p.fill("#modal [data-pcm=resultado]", "Petição protocolada"); await p.fill("#modal [data-pcm=data]", iso(7));
  await p.click("#pcm-ok"); await p.waitForTimeout(1800);
  const k1 = casos.find(x => x.c.id === primeiro).k;
  conf("2 · Concluir dá baixa na tarefa do primeiro caso", k1.prazo !== iso(0) || !!k1.todo_concluido || JSON.stringify(k1).includes("conclu"));
  conf("2b · F1285: o resultado vira a anotação da conclusão e o próximo passo vira tarefa na data", T.andamentos.some(a => a.caso_id === k1.id && a.texto === "✔ Petição protocolada")
    && T.andamento_tarefas.some(t => t.caso_id === k1.id && t.lembrar_em === iso(7) && !t.concluida_em));
  conf("3 · o painel abre a tarefa seguinte da lista", await p.locator("#pcli").isVisible() && await p.evaluate(() => _pcli && _pcli.cliId) === segundo);
  await p.screenshot({ path: path.join(OUT, "painel.png") });
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close(); process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
