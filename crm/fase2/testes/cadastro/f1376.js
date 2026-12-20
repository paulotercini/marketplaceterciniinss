// F1376 · listas no celular (Paulo, 19.12.2026) e botão Topo. Antes: F1373 · checagem de usabilidade (Paulo, 19.12.2026): + Honorários com cifrão no menu recolhido, flutuantes sem emoji e com nome,
// ⋯ na ficha do celular, área de toque de 44 px, escolhas das Configurações no desenho dos campos. Banco simulado e dados fictícios.
// Uso: node f1376.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1376";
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





const NOMES = ["Luciana Aparecida Fictícia Mendes de Oliveira", "Cliente Teste", "Roseli Maria Fictícia Carvalho Sampaio", "Ana", "José Fictício dos Santos Filho Neto",
  "Maria Conceição Fictícia", "Carla Fictícia Estrela"];
const FASES_T = ["escritorio", "inss", "judicial", "conselho", "peticao_inicial", "aposentadoria_futura", "pagamento", "outro"];
const LISTA_F = { escritorio: "🙋 Escritório", inss: "🌻 INSS", judicial: "👪 Judicial", conselho: "🖥 Conselho de Recursos", peticao_inicial: "💡 Petições Iniciais",
  aposentadoria_futura: "🙏 Aposentadorias Futuras", pagamento: "💵 Pagamentos", outro: "☕ Marcos" };
let n = 0;
for (const f of FASES_T) for (let i = 0; i < 7; i++) {
  const c = cli(NOMES[i] + " " + (++n)); c.telefone = "55000000" + String(n).padStart(4, "0");
  const k = caso(c, { beneficio: i % 2 ? "Aposentadoria por Tempo de Contribuição da Pessoa com Deficiência" : "Aux. Incapacidade", especie: i % 2 ? "B42" : "B31", fase: f,
    origem_lista: LISTA_F[f], todo_task_id: i < 5 ? "todo" + n : null, prazo: i === 6 ? null : iso([-40, -2, 0, 1, 5, 60][i]), importante: i === 1, urgente: i === 2,
    processos: i === 3 ? ["5001234-56.2026.4.03.6314"] : [] });
  and(k, -i, i === 4 ? "Anotação longa de teste para conferir a quebra de linha no celular, com texto que passa de duas linhas inteiras na tela estreita do aparelho." : "Anotação " + n);
}

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  const s = http.createServer((q, r) => { try { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]); const b = fs.readFileSync(a); r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(b); } catch { if (!r.headersSent) r.writeHead(404); r.end(); } }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const pagina = async (opc) => {
    const ctx = await nav.newContext(opc);
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    const p = await ctx.newPage(); p.on("dialog", d => d.accept()); p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
    await p.waitForSelector("#app.logado", { timeout: 15000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.waitForTimeout(600); return p;
  };
  const m = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const ir = async v => { await m.evaluate(v => { document.querySelector(`.sidebar .lista-item[data-v="${v}"]`).click(); document.getElementById("principal").scrollTop = 0; }, v); await m.waitForTimeout(700); };
  await ir("fase:inss");
  const semData = await m.evaluate(() => { const l = [...document.querySelectorAll("#conteudo-meio .pzc-lin")].find(e => e.querySelector(".pzc-dia.pzc-sem"));
    return l && { nome: Math.round(l.querySelector(".pzc-t").getBoundingClientRect().width), dia: getComputedStyle(l.querySelector(".pzc-dia")).display }; });
  conf(`no celular, a linha sem data guarda a coluna do dia e o nome não encolhe (${JSON.stringify(semData)})`, semData && semData.dia !== "none" && semData.nome > 150);
  await m.screenshot({ path: OUT + "/cel-inss.png" });
  await ir("minhas");
  const topo = await m.evaluate(async () => { const p = document.getElementById("principal"), b = document.getElementById("topo-bt"), a = b.hidden;
    p.scrollTop = 900; p.dispatchEvent(new Event("scroll")); await new Promise(r => setTimeout(r, 50));
    const r = b.getBoundingClientRect(), nav = document.getElementById("barra-cel").getBoundingClientRect(), depois = !b.hidden;
    return { a, depois, acimaDaBarra: r.bottom <= nav.top, rente: nav.top - r.bottom, altura: Math.round(r.height), centro: Math.round(r.left + r.width / 2) }; });
  await m.screenshot({ path: OUT + "/cel-topo.png" });
  conf(`o Topo aparece só depois de rolar, acima da barra do celular (${JSON.stringify(topo)})`, topo.a && topo.depois && topo.acimaDaBarra && topo.rente <= 40 && topo.altura === 36)  // F1380 · altura cheia e rente à barra;
  await m.click("#topo-bt"); await m.waitForTimeout(900);
  conf("o Topo devolve a lista ao início", await m.evaluate(() => document.getElementById("principal").scrollTop === 0));
  const fim = await m.evaluate(async () => { const p = document.getElementById("principal"); p.scrollTop = p.scrollHeight; await new Promise(r => setTimeout(r, 50));
    const ls = [...document.querySelectorAll("#conteudo-meio .pzc-lin")], u = ls[ls.length - 1].querySelector(".md-est button").getBoundingClientRect();
    const fab = document.getElementById("zap-ag") || document.querySelector(".fab-rapida"), f = [...document.querySelectorAll("#zap-ag,.fab-rapida,.fab-sug,#fab-juntos")].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect());
    return f.every(x => u.bottom <= x.top || u.top >= x.bottom || u.right <= x.left || u.left >= x.right); });
  conf("rolada até o fim, a estrela da última linha não fica sob os flutuantes", fim);
  await ir("fase:aposentadoria_futura");
  const cab = await m.evaluate(() => { const h = document.getElementById("titulo-lista").getBoundingClientRect(), t = document.querySelector("#topo-mais summary").getBoundingClientRect();
    return Math.abs((h.top + h.height / 2) - (t.top + t.height / 2)) < 12; });
  conf("título longo no celular deixa o ⋯ na mesma linha", cab);
  const p = await pagina({ viewport: { width: 1440, height: 900 } });
  await p.evaluate(() => { document.querySelector('.sidebar .lista-item[data-v="minhas"]').click(); }); await p.waitForTimeout(700);
  const pc = await p.evaluate(async () => { const m = document.getElementById("principal"), b = document.getElementById("topo-bt"); m.scrollTop = 900; await new Promise(r => setTimeout(r, 50));
    const r = b.getBoundingClientRect(), mr = m.getBoundingClientRect(); return !b.hidden && Math.round(r.height) === 36 && innerHeight - r.bottom <= 60 && Math.abs((r.left + r.width / 2) - (mr.left + mr.width / 2)) < 30 && r.bottom <= innerHeight; });
  await p.screenshot({ path: OUT + "/pc-topo.png" });
  conf("no computador, o Topo fica centralizado no pé da lista", pc);
  await m.evaluate(() => { document.querySelector('.sidebar .lista-item[data-v="clientes"]').click(); }); await m.waitForTimeout(700);
  conf("Clientes sem filtro não diz “Ninguém com “””", await m.evaluate(() => !/Ninguém com “”/.test(document.getElementById("conteudo-meio").innerText)));
  conf("sem erro de página", !erros.length); if (erros.length) console.log(erros.slice(0, 5));
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
