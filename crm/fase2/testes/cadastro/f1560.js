// F1560 · a virada do To Do (etapa 4 do modelo de várias tarefas por caso, 29.12.2026): depois da chave nenhuma tela fala do To Do, a
// tarefa convertida aparece uma vez, a espelhada vira tarefa comum, a Futura cria o próprio card e o Adiar não some atrás de outra tarefa.
// Com a chave por vir, nada muda. Dados fictícios. Uso: node f1560.js   (FOTOS=pasta grava as imagens; PARTE=on roda uma parte)
if (!process.env.PARTE) {
  const { spawn } = require("child_process");
  Promise.all(["on", "off"].map(x => new Promise(r => { let s = ""; const f = spawn(process.execPath, [__filename], { env: { ...process.env, PARTE: x } });
    f.stdout.on("data", d => s += d); f.stderr.on("data", d => s += d); f.on("close", c => { console.log(s.trim()); r(c); }); }))).then(cs => process.exit(cs.some(Boolean) ? 1 : 0));
  return;
}
const PARTE = process.env.PARTE;
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", PAULO = FIX.colaboradores[0].id;
const AMANDA = "33333333-3333-3333-3333-333333333333", RECEP = "44444444-4444-4444-4444-444444444444", ROBO = "55555555-5555-5555-5555-555555555555", AUTH_R = "dddddddd-dddd-dddd-dddd-dddddddddddd";
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10), ts = (n, h = "12:00") => {
  if(n) return `${iso(n)}T${h}:00-03:00`;
  // hoje: a hora é proporcional ao dia já decorrido, para a nota nunca ficar depois do que o teste grava agora
  const m0 = Date.parse(`${iso(0)}T00:00:00-03:00`), [hh, mm] = h.split(":").map(Number);
  return new Date(m0 + (Date.now() - m0) * (hh * 60 + mm) / 1440).toISOString();
};
const pto = n => iso(n).split("-").reverse().join("."), br = n => iso(n).split("-").reverse().join("/"), dm = n => br(n).slice(0, iso(n).slice(0, 4) === iso(0).slice(0, 4) ? 5 : 10);
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "meudia_horario",
  "historico_edicoes", "qualidade_planos", "clientes", "casos", "atribuicoes"]) dados[t] = [];
const col = (id, auth_id, nome, inicial, cor, cargo, papel = "colaborador") => ({ id, auth_id, nome, inicial, cor, papel, ativo: true, cargo });
Object.assign(dados, { colaboradores: [...FIX.colaboradores, col(AMANDA, "cccccccc-cccc-cccc-cccc-cccccccccccc", "Amanda Fictícia", "A", "#f2c811", "advogado"),
  col(RECEP, AUTH_R, "Ingrid Fictícia", "I", "#8a4b9e", "recepcao"), col(ROBO, null, "Claude", "C", "#d97757", null, "assistente_ia")],
  documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento,
  config_app: [...(FIX.config_app || []).filter(x => x.chave !== "todo_transicao_ate"), { chave: "todo_transicao_ate", valor: PARTE === "off" ? "2099-12-31" : "2000-01-01" }, { chave: "crm_transicao", valor: JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [PAULO]: 4, [AMANDA]: 4, [RECEP]: 3 } }) }] });
const banco = new Banco(dados), T = banco.t; let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const cli = (nome, o = {}) => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400), ...o }; T.clientes.push(c); return c; };
const caso = (c, o) => { const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {},
  prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS", beneficio: "Aposentadoria por idade", especie: "B41",
  fase: "inss", criado_em: ts(-300), ...o }; T.casos.push(k); return k; };
const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n, o.h || "12:00"),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; delete a.h; T.andamentos.push(a); return a; };
const tarefa = (a, quem, d, o = {}) => { const t = { id: id("f"), andamento_id: a.id, caso_id: a.caso_id, colaborador_id: quem, atribuido_por: PAULO, lembrar_em: d, natureza: "compromisso", papel: "faz",
  concluida_em: null, titulo: null, importante: false, criado_em: a.criado_em, ...o }; T.andamento_tarefas.push(t); return t; };

const LIG = PARTE === "on", V = LIG ? null : iso(3), FUT = "🙏 Aposentadorias Futuras";
// k1: convertido (a data do caso virou tarefa); com a chave por vir, a data ainda está no caso
const c1 = cli("Cliente Teste"), k1 = caso(c1, { todo_task_id: "t-1", todo_prazo: iso(3), prazo: V }); T.atribuicoes.push({ id: id("a"), caso_id: k1.id, colaborador_id: PAULO });
const n1 = and(k1, -2, "Pedir o laudo ao médico", { origem: "todo" }); const t1 = LIG && tarefa(n1, PAULO, iso(3), { caminho: "virada_todo" });
// k2: tarefa espelhada do To Do, com título e sem anotação
const c2 = cli("Cliente Teste Dois"), k2 = caso(c2, { todo_task_id: "t-2", todo_prazo: iso(2), prazo: LIG ? null : iso(2) }); T.atribuicoes.push({ id: id("a"), caso_id: k2.id, colaborador_id: PAULO });
const t2 = tarefa({ id: null, caso_id: k2.id, criado_em: ts(-3) }, PAULO, iso(2), { titulo: "Conferir o CNIS", todo_task_id: "t-2" });
// k3: adiado para amanhã, com outra tarefa mais adiante; movido de lista no CRM
const c3 = cli("Cliente Teste Três"), k3 = caso(c3, { prazo: iso(1), ronda: { despacho: { em: ts(0), por: PAULO, prazo: iso(1) } }, mover_para: "🌻 INSS", origem_lista: "🖥 Conselho de Recursos" });
T.atribuicoes.push({ id: id("a"), caso_id: k3.id, colaborador_id: PAULO }); const n3 = and(k3, -1, "Juntar a procuração"); tarefa(n3, PAULO, iso(20), { oque: "Juntar a procuração" });
// k4: pré-caso que vira Futura; c5: card que já existe
const c4 = cli("Cliente Teste Quatro"), k4 = caso(c4, { fase: "escritorio", pre_caso: true, origem_lista: "🙋 Escritório", todo_task_id: "t-4", precaso: { id: "pc_4", especie: "Aposentadoria por idade" } });
const c5 = cli("Cliente Teste Cinco"); T.lembretes.push({ id: id("d"), cliente_id: c5.id, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: iso(40), todo_prazo: iso(40), detalhes: { todo_task_id: "t-5", anotacoes: [] }, crm: {} });
// k6: prazo fatal do 🗓 Tarefas com Prazo, com a data igual à do To Do: continua retorno, e não prazo fatal
const c6 = cli("Cliente Teste Seis"), k6 = caso(c6, { fase: "judicial", origem_lista: "🗓 Tarefas com Prazo", todo_task_id: "t-6", todo_prazo: iso(5), prazo: iso(5) });
// k7: exigência no mesmo dia da tarefa convertida; k8: lista pessoal do To Do; k9: convertido vencido, para o Sem novidade; k10: convertido, para o Adiar; k11: adiado dentro do 🗓
const extra = (n, d, kO, tO) => { const c = cli("Cliente Teste " + n), k = caso(c, kO); T.atribuicoes.push({ id: id("a"), caso_id: k.id, colaborador_id: PAULO });
  const a = and(k, -2, "Tarefa " + n), t = LIG && d != null && tarefa(a, PAULO, iso(d), { caminho: "virada_todo", ...tO }); return { c, k, t }; };
const x7 = extra("Sete", 4, { exigencia_em: iso(-3), exigencia_prazo: iso(4) }), x8 = extra("Oito", 6, { fase: "outro", origem_lista: "Mercado" }),
  x9 = extra("Nove", -1, {}), x10 = extra("Dez", 0, {}), x12 = extra("Doze", 0, {}), x11 = extra("Onze", null, { fase: "judicial", origem_lista: "🗓 Tarefas com Prazo", todo_prazo: iso(30), prazo: iso(2), ronda: { despacho: { em: ts(0), por: PAULO, prazo: iso(2) } } });

// k13: o caso é de outra pessoa; k14: sem atribuição; k15: passado pela Tabela; k16: as duas pessoas já têm a tarefa; k17: fica sem responsável
const mais = (n, atr, tar) => { const c = cli("Cliente Teste " + n), k = caso(c, LIG ? {} : { todo_prazo: iso(4), prazo: iso(4) }), a = and(k, -2, "Tarefa " + n);
  atr.forEach(q => T.atribuicoes.push({ id: id("a"), caso_id: k.id, colaborador_id: q })); if (LIG) tar.forEach(q => tarefa(a, q, iso(4), { caminho: "virada_todo" })); return k; };
const k13 = mais("Treze", [RECEP], [RECEP]), k14 = mais("Catorze", [], [PAULO]), k15 = mais("Quinze", [PAULO], [PAULO]), k16 = mais("Dezesseis", [PAULO, AMANDA], [PAULO, AMANDA]), k17 = mais("Dezessete", [RECEP], [RECEP]);
if (LIG) tarefa({ id: x12.t.andamento_id, caso_id: x12.k.id, criado_em: ts(-2) }, AMANDA, iso(20));
const ok = [], conf = (nome, v, x) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + nome + (v || !x ? "" : ` [${x}]`)); };
const FOTOS = process.env.FOTOS;
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  const abrir = async (vp, cel, auth) => {
    const ctx = await nav.newContext({ viewport: vp, isMobile: !!cel, hasTouch: !!cel, deviceScaleFactor: FOTOS ? 2 : 1 }), SS = auth ? { ...SESSAO, user: { id: auth, email: "colaborador@exemplo.invalido" } } : SESSAO;
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss));
      for(const [c, v] of [["crm_tema", "v10"], ["crm_painel_cli", "1"], ["crm_dash_caso", "1"]]) localStorage.setItem(c, v); }, [SUPA, SS]);
    await instalarBanco(ctx, { SUPA, SESSAO: SS, banco });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    return p; };
  const ficha = async (p, c, k) => { await p.evaluate(async ([cid, kid]) => { await abrirFicha(cid); if(kid){ casoSel = kid; abaAtiva = 2; repintarFicha(); } }, [c.id, k && k.id]); if(!await p.locator(".anots:visible").first().waitFor().then(() => 1, () => 0)) console.log("anotações fora da vista:", (await p.locator(".mt:visible").allInnerTexts()).join("|"), await p.evaluate(() => abaAtiva)); await p.waitForTimeout(400); };
  const painel = async (p, c) => { await p.evaluate(cid => { fecharFicha(false); const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, c.id); await p.waitForSelector("#pcli .anots"); await p.waitForTimeout(900); };
  const foto = async (l, n) => { if(FOTOS) await l.screenshot({ path: path.join(FOTOS, n + ".png") }); };
  const tx = async l => (await l.innerText()).replace(/\s+/g, " ").trim();
  const ir = async (p, v) => { await p.evaluate(v => { fecharFicha(false); irPara(v); }, v); await p.waitForTimeout(350); };
  const PC = { width: 1360, height: 900 }, CEL = { width: 390, height: 844 };
  const grupos = p => p.locator("#conteudo-meio .pl-grupo h3").allInnerTexts().then(x => x.map(s => s.replace(/\s+/g, " ").trim()));

  const p = await abrir(PC); await p.waitForTimeout(500);
  const semTodo = async (onde, l) => { const t = await l.evaluateAll(es => es.map(e => e.innerText + " " + [...e.querySelectorAll("[title]")].map(x => x.title).join(" ")).join(" ")), m = t.match(/.{0,50}To Do.{0,40}/s);
    if(LIG) conf(`${onde}: sem menção ao To Do`, !m, m && m[0].replace(/\s+/g, " ")); return !!m; };
  const meio = p.locator("#conteudo-meio, #titulo-lista, #sub-lista");
  await semTodo("menu lateral", p.locator(".sidebar"));
  for(const v of ["meudia", "planejado", "minhas", "importante", "fase:inss", "fase:escritorio", "fase:judicial", "parcerias"]){ await ir(p, v); await foto(p, `${PARTE}-${v.replace(":", "-")}`); await semTodo(v, meio); }
  await p.locator("#btn-conta").click(); const conta = await p.locator("#menu-conta").innerText();
  conf(LIG ? "menu da conta: saem as opções do To Do" : "transição: o menu da conta não muda", LIG === !/To Do|Sincronizar/.test(conta) && /Configurações/.test(conta), conta.replace(/\n/g, " · ")); await p.keyboard.press("Escape");
  for(const [c, k, n] of [[c1, k1, "ficha do convertido"], [c2, k2, "ficha da espelhada"], [c3, k3, "ficha do adiado"], [c6, k6, "ficha do prazo"]]){
    await ficha(p, c, k); await p.waitForTimeout(300); await foto(p, `${PARTE}-${n.replace(/ /g, "-")}`); const tem = await semTodo(n, p.locator("#detalhe")); if(!LIG && k === k1) conf("transição: a ficha mostra a data do To Do", tem); }
  const linhas = c => p.evaluate(async id => { await abrirFicha(id); return linhasDeDatas(id).linhas.filter(x => x.data).map(x => `${x.data} ${x.rotulo || ""} ${String(x.rot).replace(/<[^>]*>/g, "")}`); }, c.id);
  const l1 = await linhas(c1), d1 = l1.filter(x => x.startsWith(iso(3)));
  conf("a data do caso aparece uma vez", d1.length === 1 && (LIG ? !/To Do/.test(d1[0]) : /Prazo do Microsoft To Do/.test(d1[0])), l1.join(" | "));
  conf(LIG ? "a espelhada entra nas listas, com o nome" : "transição: a espelhada fica fora das listas", (await p.evaluate(k => (D.tarefasPorCaso.get(k) || []).length, k2.id)) === (LIG ? 1 : 0));
  if(LIG) conf("a espelhada aparece com o nome", (await linhas(c2)).some(x => x.includes("Conferir o CNIS")), (await linhas(c2)).join(" | "));
  await ir(p, "planejado"); const pl = await tx(p.locator("#conteudo-meio"));
  // o banco recusa a saída da pessoa: nada muda, e a tela avisa
  await p.route(u => /\/atribuicoes/.test(u.pathname), (r) => r.request().method() === "DELETE" && r.request().url().includes(PAULO) ? r.fulfill({ status: 500, body: "{}" }) : r.fallback());
  const rec = await p.evaluate(async ([k, de, q]) => [await passarCaso(k, de, q), D.atrDoCaso.get(k).join(), document.body.innerText.includes("Não foi possível passar o caso")], [k15.id, PAULO, AMANDA]);
  conf("a recusa do banco ao passar o caso não muda nada e aparece", !rec[0] && rec[1] === PAULO && rec[2] && T.atribuicoes.filter(a => a.caso_id === k15.id).map(a => a.colaborador_id).join() === PAULO && T.andamento_tarefas.filter(t => t.caso_id === k15.id && !t.concluida_em).every(t => t.colaborador_id === PAULO), JSON.stringify(rec));
  await p.unroute(u => /\/atribuicoes/.test(u.pathname)).catch(() => {}); await p.unrouteAll();
  if(LIG){
    conf("Planejado: convertida, espelhada e adiado", /Pedir o laudo/.test(pl) && /Conferir o CNIS/.test(pl) && /Cliente Teste Três[^|]*Volta à fila/.test(pl), pl.slice(0, 900));
    conf("Movido sai: não há lista antiga", (await p.evaluate(k => movidoNoCrm(D.casoPorId.get(k)), k3.id)) === false);
    conf("a data do To Do não vira prazo fatal", await p.evaluate(k => prazoEhRetorno(D.casoPorId.get(k)), k6.id));
    const ag = await p.evaluate(ks => ks.map(k => itensAgendaTodos().filter(i => i.k && i.k.id === k).map(i => `${i.data} ${i.selo || ""}${i.tc ? " tarefa" : ""}${i.fatal ? " fatal" : ""}`)), [x7.k.id, x8.k.id, x11.k.id]);
    conf("a exigência e a tarefa do mesmo dia são um item", ag[0].filter(x => x.startsWith(iso(4))).length === 1 && !ag[0].some(x => /tarefa/.test(x)), JSON.stringify(ag));
    conf("a data da lista pessoal do To Do não some", ag[1].length === 1 && ag[1][0].startsWith(iso(6)), JSON.stringify(ag));
    conf("o adiado em Tarefas com Prazo não vira prazo fatal", ag[2].length === 1 && !/fatal/.test(ag[2][0]) && await p.evaluate(k => prazoEhRetorno(D.casoPorId.get(k)), x11.k.id), JSON.stringify(ag));
    conf("a ficha da exigência também mostra o dia uma vez", (await linhas(x7.c)).filter(x => x.startsWith(iso(4))).length === 1, (await linhas(x7.c)).join(" | "));
    conf("Quadro e Tabela seguem a tarefa", await p.evaluate(([k, d]) => { const c = D.casoPorId.get(k); return dataDoCaso(c) === d && linhaTabela(c).includes(fmt(d)); }, [k1.id, iso(3)]));
    await p.evaluate(k => semNovidade(k, 7), x9.k.id); const nove = () => T.andamento_tarefas.filter(t => t.caso_id === x9.k.id && !t.concluida_em);
    conf("Sem novidade muda a data da tarefa convertida, sem criar outra", nove().length === 1 && nove()[0].lembrar_em > iso(5), JSON.stringify(nove()));
    await p.locator("button:visible", { hasText: /^Desfazer$/ }).last().click(); await p.waitForTimeout(700); conf("e o Desfazer a devolve", nove().length === 1 && nove()[0].lembrar_em === iso(-1), JSON.stringify(nove()));
    await p.evaluate(([k, d]) => aplicarDespacho(D.casoPorId.get(k), { data: d }, ""), [x10.k.id, iso(9)]); const dez = () => [T.andamento_tarefas.find(t => t.id === x10.t.id).lembrar_em, T.casos.find(k => k.id === x10.k.id).prazo];
    conf("Adiar leva a tarefa convertida, sem segunda data", dez()[0] === iso(9) && !dez()[1], JSON.stringify(dez()));
    await p.locator("button:visible", { hasText: /^Desfazer$/ }).last().click(); await p.waitForTimeout(700); conf("e o Desfazer a devolve ao dia", dez()[0] === iso(0) && !dez()[1], JSON.stringify(dez()));
    const pas = (k, d) => p.evaluate(([k, d, para]) => aplicarDespacho(D.casoPorId.get(k), { data: d, para }, ""), [k, d, AMANDA]), quem = k => T.andamento_tarefas.filter(t => t.caso_id === k && !t.concluida_em).map(t => [t.colaborador_id === AMANDA ? "A" : "P", t.lembrar_em, t.oque || ""].join(" ")).sort();
    const vis = k => p.evaluate(([k, a]) => itensAgendaTodos().filter(i => i.k && i.k.id === k && (i.donos || (i.tc ? [i.tc.colaborador_id] : [])).includes(a)).length, [k, AMANDA]);
    const desf = async () => { await p.locator("button:visible", { hasText: /^Desfazer$/ }).last().click(); await p.waitForTimeout(700); };
    await pas(x10.k.id, iso(9)); conf("Adiar com Passar a leva a tarefa à pessoa nova", quem(x10.k.id).join() === `A ${iso(9)} ` && await vis(x10.k.id) === 1, JSON.stringify([quem(x10.k.id), await vis(x10.k.id)]));
    await desf(); conf("e o Desfazer a devolve a quem passou", quem(x10.k.id).join() === `P ${iso(0)} `, quem(x10.k.id).join());
    await pas(x12.k.id, iso(9)); conf("quem já tinha outra tarefa na anotação recebe a dela com nome", quem(x12.k.id).join() === `A ${iso(9)} Verificar o caso,A ${iso(20)} `, quem(x12.k.id).join());
    await desf(); conf("e o Desfazer repõe a anotação", quem(x12.k.id).join() === `A ${iso(20)} ,P ${iso(0)} ` && !!T.andamento_tarefas.find(t => t.id === x12.t.id).andamento_id, quem(x12.k.id).join());
    // o banco, a memória da tela e a atribuição, juntos: quem tem a data em cada um
    const L = { [PAULO]: "P", [AMANDA]: "A", [RECEP]: "R" }, tres = async k => { const m = await p.evaluate(k => [(D.tarefasPorCaso.get(k) || []).map(t => (t.concluida_em ? "concluída " : "") + t.colaborador_id), D.atrDoCaso.get(k) || []], k.id);
      const f = x => x.map(q => q.replace(/[0-9a-f-]{36}/, i => L[i] || i)).sort().join("+"); return [f(T.andamento_tarefas.filter(t => t.caso_id === k.id && !t.concluida_em && t.lembrar_em === iso(4)).map(t => t.colaborador_id)), f(m[0]), f(m[1]), f(T.atribuicoes.filter(a => a.caso_id === k.id).map(a => a.colaborador_id))].join(" "); };
    const passa = async (nome, k, f, arg, foi, era, recarrega) => { await p.evaluate(`(async () => { window._v = await (${f})(${JSON.stringify(arg)}); })()`); const a = await tres(k); if (recarrega) await p.evaluate(() => carregar()); await p.evaluate(() => _v()); const b = await tres(k);
      conf(nome, a === foi && b === era, `${a} / ${b}`); };
    await passa("quem passa não é o atribuído: a pessoa nova também recebe a data, e o Desfazer a retira", k13, "([k, q]) => passarComDesfazer(D.casoPorId.get(k), q)", [k13.id, AMANDA], "A+R A+R A+R A+R", "R R R R");
    await passa("caso sem atribuição: a data sai do dono presumido", k14, "([k, q]) => passarComDesfazer(D.casoPorId.get(k), q, null)", [k14.id, AMANDA], "A A A A", "P P  ");
    await passa("Quadro e Tabela levam a data, e o Desfazer vale depois de recarregar", k15, "([k, de, q]) => passarCaso(k, de, q)", [k15.id, PAULO, AMANDA], "A A A A", "P P P P", true);
    await passa("as duas pessoas já a tinham: fica uma, sem a concluída na lista", k16, "([k, de, q]) => passarCaso(k, de, q)", [k16.id, PAULO, AMANDA], "A A A A", "A+P A+P A+P A+P");
    await passa("sem responsável, a data vai ao dono presumido", k17, "([k, de, q]) => passarCaso(k, de, q)", [k17.id, RECEP, ""], "P P  ", "R R R R");
    await p.evaluate(([c, k]) => { moverPreCaso(c, k, "futuro", {}); }, [c4.id, k4.id]); await p.locator('[data-pcm="data"]').fill(iso(300)); await p.getByRole("button", { name: "Futura", exact: true }).last().click();
    await p.waitForFunction(() => /Pré-caso em Futuro/.test(document.body.innerText)); await p.waitForTimeout(400);
    const nv = T.lembretes.filter(l => l.cliente_id === c4.id), pc = T.casos.find(k => k.id === k4.id);
    conf("a Futura cria o card e liga o pré-caso", nv.length === 1 && nv[0].ativo && nv[0].tipo === "aposentadoria_futura" && pc.precaso.lembrete_id === nv[0].id && !pc.mover_para && nv[0].crm.data_direito === iso(300), JSON.stringify([nv, pc.precaso, pc.mover_para]));
    await semTodo("ficha da Futura", p.locator("#detalhe")); await foto(p, "on-futura");
    await p.locator("button:visible", { hasText: /^Desfazer$/ }).last().click(); await p.waitForTimeout(900);
    conf("o Desfazer devolve o pré-caso e desativa o card", nv[0].ativo === false && T.casos.find(k => k.id === k4.id).fase === "escritorio", JSON.stringify([nv[0].ativo, T.casos.find(k => k.id === k4.id).fase]));
    await p.evaluate(([i, d]) => adiarLembrete(i, d), [T.lembretes[0].id, iso(60)]); conf("adiar o card muda as duas datas", T.lembretes[0].proximo_em === iso(60) && T.lembretes[0].todo_prazo === iso(60));
  } else {
    conf("transição: Planejado com a data do To Do e sem a tarefa adiante", !/Retorno ao caso|Conferir o CNIS/.test(pl), pl.slice(0, 600));
    const at = () => T.atribuicoes.filter(a => a.caso_id === k15.id).map(a => a.colaborador_id).join(), n0 = T.andamento_tarefas.length;
    await p.evaluate(async ([k, de, q]) => { window._v = await passarCaso(k, de, q); }, [k15.id, PAULO, AMANDA]); const foi = at(); await p.evaluate(() => _v());
    conf("transição: passar o caso muda apenas a atribuição", foi === AMANDA && at() === PAULO && T.andamento_tarefas.length === n0 && T.casos.find(k => k.id === k15.id).prazo === iso(4), `${foi} ${at()}`);
    conf("transição: Movido continua", await p.evaluate(k => movidoNoCrm(D.casoPorId.get(k)), k3.id));
    await p.evaluate(([i, d]) => adiarLembrete(i, d), [T.lembretes[0].id, iso(60)]); conf("transição: adiar o card grava apenas o retorno", T.lembretes[0].proximo_em === iso(60) && T.lembretes[0].todo_prazo === iso(40));
  }
  conf(`${PARTE}: sem erro de página`, !erros.length, erros.join(" | "));
  await nav.close(); s.close(); console.log(`${ok.filter(Boolean).length}/${ok.length} (${PARTE})`); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.log("ERRO " + PARTE + ": " + e.message.slice(0, 600)); process.exit(1); });
