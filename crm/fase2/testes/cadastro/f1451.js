// F1451 · o comentário do PAT vai ao cartão do protocolo dele (não ao primeiro), e o painel Detalhes corrige o serviço do
// cartão e o protocolo de cada andamento, com Reverter (pedido do Paulo, 24.12.2026). Banco simulado e dados fictícios.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1451";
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
const C = "c0000000-0000-4000-8000-000000001451", K = "b0000000-0000-4000-8000-000000001451";
const P1 = "1700000911", P2 = "1700000912";
T.clientes.push({ id: C, nome: "Cliente Teste Protocolos", cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) });
const pat = (p, serv, der, coms) => ({ protocolo: p, nomeServico: serv, status: "CONCLUIDA", dataEntradaRequerimento: der, comentarios: coms.map(id => ({ id })), anexos: [] });
T.casos.push({ id: K, cliente_id: C, titulo: "Cliente Teste Protocolos", fase: "inss", etapa: "protocolado", beneficio: "Aposentadoria", especie: "B42", der: iso(-180),
  protocolos: [P1, P2], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], processos: [],
  pat: { [P1]: pat(P1, "Atualizar Cadastro e/ou Benefício", `${iso(-180)}T11:58:55`, [800001, 800002]), [P2]: pat(P2, "Aposentadoria da Pessoa com Deficiência", `${iso(-180)}T12:22:14`, [800003, 800004]) },
  ronda: {}, trilha: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300) });
T.atribuicoes.push({ caso_id: K, colaborador_id: PAULO });
let seq = 0;
const and = (n, texto, origem_id) => { const a = { id: `e0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`, caso_id: K, autor_id: null, texto,
  origem: "pat", origem_id, criado_em: ts(n), publico: false, excluir: false, importante: false, urgente: false, responde_a: null };
  T.andamentos.push(a); T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO }); return a; };
and(-170, "Escritório · Tarefa transferida para análise na fila regional", "800001");
and(-150, "INSS · Atualização cadastral devidamente realizada", "800002");
and(-100, "Escritório · Ciente das avaliações agendadas", "800003");
const indef = and(-60, "INSS · Pelas regras vigentes, o requerimento solicitado foi indeferido", "800004");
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
  await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [C, K]);
  await p.waitForTimeout(1200);
  const card = rx => p.locator(".db-pe .db-and").filter({ has: p.locator("h3", { hasText: rx }) });
  const txt = async rx => (await card(rx).count()) ? (await card(rx).first().evaluate(e=>e.textContent)) : "";
  conf("1 · um cartão por protocolo, com o serviço no título", await card(/Atualizar Cadastro/).count() === 1 && await card(/Pessoa com Defici/).count() === 1);
  conf("2 · o indeferimento fica no cartão da aposentadoria, não no Atualizar cadastro",
    /indeferido/.test(await txt(/Pessoa com Defici/)) && !/indeferido/.test(await txt(/Atualizar Cadastro/)));
  await p.screenshot({ path: path.join(OUT, "1-cartoes.png") });
  const abrir = () => p.evaluate(() => document.querySelectorAll(".db-pe details").forEach(d => { d.open = true; }));
  await abrir(); await card(/Atualizar Cadastro/).first().locator('button:has-text("Detalhes")').click(); await p.waitForTimeout(400);
  const pn = card(/Atualizar Cadastro/).first().locator(".cor-pn");
  conf("3 · o painel Corrigir oferece Serviço e Andamentos", await pn.locator('button[onclick^="corServico"]').count() === 1 && await pn.locator('button[onclick^="corAndamentos"]').count() === 1);
  await pn.locator('button[onclick^="corServico"]').click(); await p.waitForTimeout(300);
  await p.fill("#cor-serv", "Revisão do cadastro"); await p.locator('#modal button:has-text("Gravar")').click(); await p.waitForTimeout(600);
  conf("4 · o serviço corrigido vira o título do cartão e fica na trilha", await card(/Revisão do cadastro/).count() === 1 && T.casos[0].trilha.serv_prot[P1] === "Revisão do cadastro");
  await abrir(); const pn2 = card(/Revisão do cadastro/).first().locator(".cor-pn");
  await pn2.locator('button[onclick^="corReverter"]').first().click(); await p.waitForTimeout(600);
  conf("5 · Reverter devolve o serviço do PAT", await card(/Atualizar Cadastro/).count() === 1 && !(P1 in (T.casos[0].trilha.serv_prot || {})));
  await abrir(); await card(/Atualizar Cadastro/).first().locator('.cor-pn button[onclick^="corAndamentos"]').click(); await p.waitForTimeout(300);
  const m = p.locator("#modal");
  conf("6 · a janela lista os quatro andamentos do PAT, cada um com o protocolo", await m.locator("li.jc-lin select").count() === 4);
  await p.screenshot({ path: path.join(OUT, "2-andamentos.png") });
  const lin = m.locator("li.jc-lin", { hasText: "indeferido" });
  await lin.locator("select").selectOption(P1); await p.waitForTimeout(600);
  conf("7 · levado ao outro protocolo, o andamento passa ao cartão escolhido", /indeferido/.test(await txt(/Atualizar Cadastro/)) && T.casos[0].trilha.ands_prot[indef.id] === P1);
  conf("8 · o andamento no banco fica intacto (nada apagado, origem igual)", T.andamentos.filter(a => a.caso_id === K && !a.excluir).length === 4 && indef.origem_id === "800004");
  // a coleta seguinte: o caso volta do banco com a pat regravada e a trilha preservada
  T.casos[0].pat = JSON.parse(JSON.stringify(T.casos[0].pat));
  await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [C, K]); await p.waitForTimeout(900);
  conf("9 · a correção sobrevive à releitura do caso", /indeferido/.test(await txt(/Atualizar Cadastro/)));
  const h = (T.casos[0].ronda.correcoes || [])[0];
  conf("10 · a correção fica no histórico do caso", h && h.acao === "andamento" && h.aid === indef.id);
  await p.evaluate(([kid, em]) => corReverter(kid, em), [K, h.em]); await p.waitForTimeout(600);
  conf("11 · Reverter devolve o andamento ao protocolo de origem", /indeferido/.test(await txt(/Pessoa com Defici/)) && !(indef.id in (T.casos[0].trilha.ands_prot || {})));
  await ctx.close(); await nav.close(); s.close();
  conf("12 · sem erro de página" + (erros.length ? ": " + erros.join(" | ") : ""), !erros.length);
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
