// F1320 · lote T2: chave única da transição do To Do (AGD-04), botão Liberar da trava do dia (TDO-02) e a lista
// pessoal do Dr. Marcos (ACE-14). As datas da chave são fixadas no teste (antes e depois de hoje), sem bomba-relógio.
// Banco simulado e dados fictícios. Uso: node f1320.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const ok = [];
const conf = (nome, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

async function abrir(nav, porta, colabs, sessao) {
  const d = {};
  for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
    "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
    "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) d[t] = [];
  Object.assign(d, { colaboradores: colabs, clientes: FIX.clientes, casos: FIX.casos, atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [],
    modelos_documento: FIX.modelos_documento, config_app: [...(FIX.config_app || [])] });
  const banco = new Banco(d);
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
  }, [SUPA, sessao]);
  await instalarBanco(ctx, { SUPA, SESSAO: sessao, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const pg = await ctx.newPage();
  const erros = []; pg.on("pageerror", e => erros.push(String(e)));
  await pg.goto(`http://127.0.0.1:${porta}/app.html?tema=v10`);
  await pg.waitForSelector("#app.logado", { timeout: 20000 });
  await pg.waitForFunction(() => typeof D !== "undefined" && D.config);
  return { pg, banco, erros, ctx };
}

(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, "..", "..", "app.html"); r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); });
  await new Promise(r => s.listen(0, r));
  const porta = s.address().port, nav = await chromium.launch();

  // 1. Administrador: a chave decide a transição; o botão Liberar grava o dia
  const a = await abrir(nav, porta, FIX.colaboradores, SESSAO);
  const r1 = await a.pg.evaluate(() => {
    const out = {};
    D.config.set("todo_transicao_ate", "2099-12-31");
    out.dentro = [emTransicaoTodo(), PZ_SO_TODO, editaPzTodo(true, "X") === "", transicaoTodoAte()];
    avisoAtribTodo(); const av = document.getElementById("aviso-atrib-todo"); out.faixa = [!!av && av.style.display !== "none"];
    D.config.set("todo_transicao_ate", "2000-01-01");
    out.fora = [emTransicaoTodo(), PZ_SO_TODO, editaPzTodo(true, "X") === "X", contTodo("fase:inss") === null];
    avisoAtribTodo(); out.faixa.push(!!av && av.style.display === "none");
    D.config.set("todo_transicao_ate", "2099-12-31"); avisoAtribTodo(); out.faixa.push(!!av && av.style.display !== "none");
    D.config.set("todo_transicao_ate", "lixo");
    out.padrao = transicaoTodoAte();
    D.config.set("todo_transicao_ate", "\"2099-12-31\"");
    out.aspas = transicaoTodoAte();
    window.PZ_TODOS_TIPOS = true; out.todos = PZ_SO_TODO; delete window.PZ_TODOS_TIPOS;
    return out;
  });
  conf("na transição o prazo do To Do não se edita e o CRM mostra só o To Do", r1.dentro.slice(0, 3).every(Boolean) && r1.dentro[3] === "2099-12-31");
  conf("depois do último dia a data volta a ser editável e o contador do To Do some", !r1.fora[0] && !r1.fora[1] && r1.fora[2] && r1.fora[3]);
  conf("a faixa de atribuição some e volta com a chave, sem recarregar", r1.faixa.length === 3 && r1.faixa.every(Boolean));
  conf("chave ilegível cai no padrão de 03/01/2027", r1.padrao === "2027-01-03");
  conf("chave gravada com aspas é lida", r1.aspas === "2099-12-31");
  conf("PZ_TODOS_TIPOS continua mostrando todos os tipos", r1.todos === false);

  await a.pg.evaluate(() => { D.config.set("todo_transicao_ate", "2099-12-31"); D.config.delete("trava_massa_liberada");
    D.config.set("trava_massa_aviso", JSON.stringify({ dia: hoje(), motivos: ["mais de 20 casos novos"] })); window.confirmar = async () => true; });
  conf("menu da conta tem Liberar a criação de casos hoje", await a.pg.evaluate(() => { montarConta();
    return document.body.innerHTML.includes("Liberar a criação de casos hoje"); }));
  await a.pg.evaluate(async () => { visao = "config"; await renderConfig(); });
  conf("Configurações mostra a transição e a trava acionada", await a.pg.evaluate(() => !!document.getElementById("cfg-trans-ate")
    && document.body.innerText.includes("1 trava(s) acionada(s) hoje")));
  await a.pg.evaluate(() => liberarTravaHoje()); await a.pg.waitForTimeout(500);
  const lib = await a.pg.evaluate(() => [String(cfgApp("trava_massa_liberada")), hoje(), travaResumo()]);
  conf("Liberar grava o dia de hoje em trava_massa_liberada", lib[0] === lib[1] && lib[2] === "liberada hoje");
  conf("com a trava liberada o botão fica desativado", await a.pg.evaluate(async () => { await renderConfig();
    return [...document.querySelectorAll("button")].some(b => b.textContent.trim() === "Liberar" && b.disabled); }));
  conf("administrador: sem erro de página", a.erros.length === 0);
  await a.ctx.close();

  // 2. Colaborador: não libera a trava; o Dr. Marcos vê a lista pessoal ☕ Marcos
  const MAR = { id: "33333333-3333-3333-3333-333333333333", auth_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", nome: "Marcos Teste", inicial: "M",
    cor: "#3d7a5a", papel: "colaborador", ativo: true, cargo: "advogado" };
  const m = await abrir(nav, porta, [...FIX.colaboradores, MAR], { ...SESSAO, user: { id: MAR.auth_id, email: "marcos@exemplo.invalido" } });
  const r2 = await m.pg.evaluate(async () => {
    D.config.delete("trava_massa_liberada"); await liberarTravaHoje();
    const l = _listasDoColab();
    const c0 = eu.cargo; eu.cargo = "recepcao"; const rec = _listasDoColab().includes("fase:marcos"); eu.cargo = c0;
    return { lib: !!cfgApp("trava_massa_liberada"), marcos: l.includes("fase:marcos"), uma: l.filter(x => x === "fase:marcos").length, rec };
  });
  conf("colaborador não libera a trava", !r2.lib);
  conf("Dr. Marcos (advogado) tem a lista ☕ Marcos, uma vez", r2.marcos && r2.uma === 1);
  conf("outro Marcos fora do cargo de advogado não recebe a lista", !r2.rec);
  conf("colaborador: sem erro de página", m.erros.length === 0);
  await m.ctx.close();

  await nav.close(); s.close();
  console.log(`${ok.filter(Boolean).length}/${ok.length} passaram`);
  process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
