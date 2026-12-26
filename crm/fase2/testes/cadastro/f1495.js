// F1495 · botão Caso no cartão do processo: leva o processo, com os andamentos, a outro caso do mesmo cliente, com Desfazer
// (pedido do Paulo, 26.12.2026). Banco simulado e dados fictícios.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1495";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id;
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [],
  modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = n => `${iso(n)}T12:00:00-03:00`;
const C = "c0000000-0000-4000-8000-000000001495", KA = "b0000000-0000-4000-8000-00000000149a", KB = "b0000000-0000-4000-8000-00000000149b";
const PROC = "1000014-95.2019.8.26.0000", PD = "10000149520198260000";
T.clientes.push({ id: C, nome: "Cliente Teste Mover", cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) });
const caso = (id, fase, ben, extra) => Object.assign({ id, cliente_id: C, titulo: "Cliente Teste Mover", fase, etapa: "decidido", beneficio: ben, especie: null,
  protocolos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], processos: [], ronda: {}, trilha: {}, prazos_tribunal: [], pje_links: {},
  importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300) }, extra);
T.casos.push(caso(KA, "judicial", "Isenção de Imposto de Renda", { processo: PROC, processos: [{ numero: PROC, nosso: true, acompanhar: true }] }));
T.casos.push(caso(KB, "encerrado", "Apos. Especial", {}));
T.atribuicoes.push({ caso_id: KA, colaborador_id: PAULO }, { caso_id: KB, colaborador_id: PAULO });
let seq = 0;
const and = (n, texto, origem_id) => { const a = { id: `e0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`, caso_id: KA, autor_id: null, texto,
  origem: "pje", origem_id, criado_em: ts(n), publico: false, excluir: false, importante: false, urgente: false, responde_a: null };
  T.andamentos.push(a); T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO }); return a; };
and(-500, `TJSP (1º grau): Sentença registrada — em ${iso(-500)} 10:00 — Procedimento Comum Cível ${PROC}`, `mov:${PD}:1`);
and(-140, `TJSP (1º grau): Arquivado Definitivamente — em ${iso(-140)} 10:00 — Cumprimento de Sentença contra a Fazenda Pública ${PROC}`, `mov:${PD}:2`);
const pj = id => T.andamentos.filter(a => a.origem === "pje" && a.caso_id === id).length;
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
  const abrirCaso = kid => p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [C, kid]);
  await abrirCaso(KA); await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelectorAll(".db-pe details").forEach(d => { d.open = true; }));
  const bt = p.locator('.db-pe .db-and button[onclick^="corMover"]');
  conf("1 · o cartão do Judicial traz o botão Caso, sem abrir o Detalhes", await bt.count() >= 1 && /Caso/.test(await bt.first().innerText()));
  await bt.first().click(); await p.waitForTimeout(300);
  const op = p.locator("#modal .esp-it");
  conf("2 · a janela oferece o outro caso do cliente, mesmo encerrado", await op.count() === 1 && /Especial/.test(await op.first().innerText()));
  await p.screenshot({ path: path.join(OUT, "1-mover.png") });
  await op.first().click(); await p.waitForTimeout(1200);
  const A = T.casos.find(k => k.id === KA), B = T.casos.find(k => k.id === KB);
  conf("3 · os andamentos do processo vão ao outro caso", pj(KB) === 2 && pj(KA) === 0);
  conf("4 · o número sai do caso de origem, entra no destino e ganha a marca que a sincronização respeita",
    !(A.processos || []).some(x => x.numero === PROC) && (B.processos || []).some(x => x.numero === PROC) && !!(A.arquivados || {})[`mov:proc:${PD}`]);
  conf("5 · nada é apagado", T.andamentos.filter(a => a.excluir).length === 0 && T.andamentos.filter(a => a.origem === "pje").length === 2);
  const h = ((A.ronda || {}).correcoes || [])[0];
  conf("6 · a correção fica no histórico do caso", h && h.acao === "mover" && h.para === KB);
  await p.evaluate(([kid, em]) => corReverter(kid, em), [KA, h.em]); await p.waitForTimeout(1200);
  conf("7 · Reverter devolve o processo e os andamentos", pj(KA) === 2 && (A.processos || []).some(x => x.numero === PROC));
  await ctx.close(); await nav.close(); s.close();
  conf("8 · sem erro de página" + (erros.length ? ": " + erros.join(" | ") : ""), !erros.length);
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
