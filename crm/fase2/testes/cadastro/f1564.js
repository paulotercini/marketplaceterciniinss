// F1564 · o Anotar novo com o To Do ainda em uso (pedido do Paulo, 29.12.2026): a data do To Do aparece no cartão novo, vira tarefa antes de
// outra data entrar, e a data do caso acompanha a próxima tarefa. Sem a chave, nada muda. Dados fictícios. Uso: node f1564.js   (FOTOS=pasta; PARTE=on)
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
const amanhaUtil = [1, 2, 3].map(iso).find(d => ![0, 6].includes(new Date(d + "T12:00:00Z").getUTCDay()));   // o atalho Amanhã pula o fim de semana
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "meudia_horario",
  "historico_edicoes", "qualidade_planos", "clientes", "casos", "atribuicoes"]) dados[t] = [];
const col = (id, auth_id, nome, inicial, cor, cargo, papel = "colaborador") => ({ id, auth_id, nome, inicial, cor, papel, ativo: true, cargo });
Object.assign(dados, { colaboradores: [...FIX.colaboradores, col(AMANDA, "cccccccc-cccc-cccc-cccc-cccccccccccc", "Amanda Fictícia", "A", "#f2c811", "advogado"),
  col(RECEP, AUTH_R, "Ingrid Fictícia", "I", "#8a4b9e", "recepcao"), col(ROBO, null, "Claude", "C", "#d97757", null, "assistente_ia")],
  documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento,
  config_app: [...(FIX.config_app || []).filter(x => x.chave !== "todo_transicao_ate"), { chave: "todo_transicao_ate", valor: "2099-12-31" }, ...(PARTE === "on" ? [{ chave: "anotar_novo", valor: "1" }] : []), { chave: "crm_transicao", valor: JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [PAULO]: 4, [AMANDA]: 4, [RECEP]: 3 } }) }] });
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


const td = (n, d, tar = []) => { const c = cli("Cliente Teste " + n), k = caso(c, { todo_task_id: "t-" + n, todo_prazo: iso(d), prazo: iso(d) }); T.atribuicoes.push({ id: id("a"), caso_id: k.id, colaborador_id: PAULO });
  and(k, -4, "Primeiro contato do caso " + n); const a = and(k, -2, "Pedir o laudo ao médico", { origem: "todo" });
  return { c, k, a, ts: tar.map(([txt, dia]) => tarefa(and(k, -3, txt), PAULO, iso(dia), { oque: txt })) }; };
const x1 = td("Um", 3), x2 = td("Dois", 3), x3 = td("Três", 2, [["Conferir o CNIS", -2]]), x4 = td("Quatro", 2), x5 = td("Cinco", 4), x6 = td("Seis", 5, [["Conferir o CNIS", 5], ["Juntar a procuração", 9]]), x7 = td("Sete", 6, [["Ligar para a empresa", -2]]);
const x8 = td("Oito", 3), x9 = td("Nove", 4), xa = td("Dez", 6, [["Cobrar a empresa", -1]]), xb = td("Onze", 7), xc = td("Doze", -1, [["Pedir o CNIS", -1]]), xd = td("Treze", 5), xe = td("Catorze", 5), xf = td("Quinze", 12, [["Pedir a CTC", 4], ["Conferir a CTC", 6]]), xg = td("Dezesseis", 5), xh = td("Dezessete", 2), xi = td("Dezoito", 5), xj = td("Dezenove", 4, [["Pedir a CTC", 4], ["Conferir a CTC", 2], ["Protocolar", 15]]), xl = td("Vinte", 8, [["Pedir a CTC", 8], ["Conferir a CTC", 10], ["Protocolar", 15]]), xm = td("Vinte e um", 5);
xa.ts[0].repetir = { a: "semana", n: 1 }; Object.assign(xc.k, { todo_prazo: iso(4), ronda: { despacho: { em: ts(0), por: PAULO, prazo: iso(-1), todo: null } } });
banco.rpc = { todo_vira_tarefa: a => { const k = T.casos.find(x => x.id === a.p_caso), ab = T.andamento_tarefas.filter(t => t.caso_id === k.id && !t.concluida_em && t.lembrar_em === a.p_data);
  if (ab.length || ![k.prazo, k.todo_prazo].includes(a.p_data)) return []; const n = T.andamentos.filter(x => x.caso_id === k.id && x.origem === "todo").pop();
  return T.atribuicoes.filter(x => x.caso_id === k.id).map(x => tarefa(n, x.colaborador_id, a.p_data, { atribuido_por: null, caminho: "virada_todo", todo_lembrar: a.p_data })); } };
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
  const cor = (p, t) => p.locator(`.anots .an-tq[data-t="${t.id}"]:visible`).first();


  const linhas = () => T.andamento_tarefas, viva = t => linhas().find(x => x.id === t.id), espera = p => p.waitForTimeout(700);
  const cx = p => p.locator(".esc-v12:visible").first(), card = (p, t) => p.locator(`.anots .tm-tq[data-t="${t.id}"]:visible`).first();
  const frase = async p => (await cx(p).locator(".pa-res").innerText()).replace(/\s+/g, " ").trim();
  const poe = async (p, t) => { await cx(p).locator("#and-texto").click(); await cx(p).locator("#and-texto").fill(t); };
  const bt = (l, t) => l.getByRole("button", { name: t, exact: true });
  const abertas = x => linhas().filter(t => t.caso_id === x.k.id && !t.concluida_em).map(t => t.lembrar_em).sort().join(), vira = () => banco.escritas.filter(e => e.t === "rpc:todo_vira_tarefa").length;
  const todo = p => p.locator(".anots .tm-tq:visible", { hasText: "To Do" }).first(), resp = async (p, t) => { await bt(todo(p), "Responder").click(); await todo(p).locator(".tm-form textarea").fill(t); };
  const p = await abrir({ width: 1440, height: 1100 }); await ficha(p, x1.c, x1.k); await espera(p);
  if (PARTE === "off") {
    conf("sem a chave · nada do modelo novo aparece", !await p.evaluate(() => modeloTf()) && await p.locator(".tm-tq:visible, .esc-v12 .tm-op:visible").count() === 0);
    await painel(p, x3.c); conf("sem a chave · a contagem do painel é a antiga", await p.locator("#pcli button.an-cnt").count() === 0);
    conf("sem a chave · nenhuma data vira tarefa", vira() === 0);
  } else {
    conf("o modelo novo liga pela chave, com o To Do em uso", await p.evaluate(() => modeloTf() && emTransicaoTodo()));
    conf("a data do To Do aparece no cartão novo, sem estrela nem Renomear", /Tarefa do Microsoft To Do|To Do/.test(await tx(todo(p))) && await bt(todo(p), "Responder").count() === 1 && await todo(p).locator("[data-a=tq-imp],[data-a=tm-renomear]").count() === 0, await tx(todo(p)).catch(e => e.message)); await foto(todo(p), "cartao-todo");
    const conclui = async (p, l) => { await bt(l, "Responder").click(); await l.locator(".tm-form textarea").fill("Feito."); await l.locator("[data-a=tm-concluir]").click(); await espera(p); if (await l.locator("[data-a=tm-concluir]:visible").count()) { await l.locator("[data-a=tm-concluir]").click(); await espera(p); } await espera(p); };
    const desfaz = async p => { await p.getByRole("button", { name: "Desfazer" }).last().click(); await espera(p); await espera(p); };
    // resposta sem mudança: não converte
    await resp(p, "Laudo solicitado ao médico."); await todo(p).locator("[data-a=tm-enviar]").click(); await espera(p);
    conf("resposta sem mudança: grava a nota e a data segue no To Do", T.andamentos.some(a => /Laudo solicitado/.test(a.texto)) && vira() === 0 && abertas(x1) === "", abertas(x1));
    // tarefa nova: a data do To Do não se perde
    await poe(p, "Enviar a declaração"); await cx(p).locator(`.tm-op [data-pc=pa-quem][data-id="${AMANDA}"]`).click(); await cx(p).locator(".tm-op [data-pc=pa-dia]").nth(1).click(); await espera(p);
    conf("o Anotar oferece a do To Do entre as tarefas abertas", /To Do/.test((await cx(p).locator(".tm-alvo").allInnerTexts()).join("|")), (await cx(p).locator(".tm-alvo").allInnerTexts()).join("|"));
    await cx(p).locator(".tm-alvo", { hasText: "Tarefa nova" }).click(); await foto(cx(p), "anotar");
    // F1573 · os atalhos de data e a ajuda como no protótipo aprovado
    const dias = await cx(p).locator(".tm-op [aria-label='Concluir em'] .esp-it").allInnerTexts(), seg = await p.evaluate(() => [proxSegunda(), maisDias(1)]), rs = `Segunda, ${seg[0].slice(8)}/${seg[0].slice(5, 7)}`;
    conf("Concluir em: Hoje, Amanhã, a próxima segunda (uma vez só), Outra e Prazo fatal na mesma linha", dias.join("|") === ["Hoje", "Amanhã", ...(seg[0] === seg[1] ? [] : [rs]), "Outra", "Prazo fatal"].join("|"), dias.join("|"));
    const aj = await cx(p).locator(".ajuda-bt").evaluate(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [r.width, r.height, c.borderRadius, c.paddingLeft].join(); });
    conf("a ajuda do campo é o botão redondo, sem corte", aj === "24,24,50%,0px", aj);
    const RT = /rpc\/todo_vira_tarefa/, n0 = linhas().length; await p.route(RT, x => x.fulfill({ status: 400, contentType: "application/json", body: "{\"message\":\"fora do ar\"}" })); await bt(cx(p), "Anotar").click(); await p.waitForTimeout(2500);
    conf("falha na conversão: nada é criado e o texto permanece", linhas().length === n0 && await cx(p).locator("#and-texto").inputValue() === "Enviar a declaração", linhas().length - n0);
    await p.unroute(RT); await bt(cx(p), "Anotar").click(); await espera(p); await espera(p);
    conf("tarefa nova: a data do To Do continua, como tarefa do CRM", abertas(x1).split(",").length === 2 && abertas(x1).includes(iso(3)), abertas(x1));
    conf("os dois cartões aparecem", await p.locator(".anots .tm-tq:visible").count() === 2, await p.locator(".anots .tm-tq:visible").count());
    const cv = linhas().find(t => t.caso_id === x1.k.id && t.lembrar_em === iso(3)); await conclui(p, card(p, cv));
    conf("concluir a que veio do To Do: a data do caso passa à outra", !!viva(cv).concluida_em && x1.k.prazo === amanhaUtil && abertas(x1) === amanhaUtil, x1.k.prazo + " " + abertas(x1));
    // nova pessoa na do To Do
    await ficha(p, x2.c, x2.k); await espera(p); await resp(p, "Passo para você."); await todo(p).locator(`[data-a=tm-quem][data-id="${AMANDA}"]`).click(); await todo(p).locator("[data-a=tm-enviar]").click(); await espera(p); await espera(p);
    const l2 = linhas().filter(t => t.caso_id === x2.k.id && !t.concluida_em); conf("nova pessoa: a do To Do passa a ela, com a mesma data", l2.length === 1 && l2[0].colaborador_id === AMANDA && l2[0].lembrar_em === iso(3), JSON.stringify(l2.map(t => [t.colaborador_id.slice(0, 2), t.lembrar_em])));
    // concluir a do To Do com outra tarefa aberta
    await ficha(p, x3.c, x3.k); await espera(p); await conclui(p, todo(p));
    conf("concluir a do To Do com outra vencida: a data do caso passa à vencida, que continua aberta", x3.k.prazo === iso(-2) && x3.k.ronda.despacho.prazo === iso(-2) && abertas(x3) === iso(-2), x3.k.prazo + " " + abertas(x3));
    await desfaz(p); conf("Desfazer devolve a data do To Do", x3.k.prazo === iso(2), x3.k.prazo);
    await ficha(p, x4.c, x4.k); await espera(p); await conclui(p, todo(p));
    conf("concluir a única: o caso fica sem data e o To Do recebe a conclusão", x4.k.prazo === null && x4.k.ronda.despacho.concluido === true, JSON.stringify(x4.k.ronda));
    // concluir a tarefa do CRM que dá a data ao To Do
    await ficha(p, x6.c, x6.k); await espera(p); await conclui(p, card(p, x6.ts[0]));
    conf("concluir a do CRM que dá a data ao caso: passa à próxima", !!viva(x6.ts[0]).concluida_em && !viva(x6.ts[1]).concluida_em && x6.k.prazo === iso(9), x6.k.prazo);
    await desfaz(p); conf("Desfazer reabre a tarefa e devolve a data", !viva(x6.ts[0]).concluida_em && x6.k.prazo === iso(5), x6.k.prazo);
    // reabrir devolve ao caso a data da tarefa, que é a mais próxima
    await ficha(p, x6.c, x6.k); await conclui(p, card(p, x6.ts[0])); await p.evaluate(([k, t]) => tqConcluir(k, t, false), [x6.k.id, x6.ts[0].id]); await espera(p);
    conf("Reabrir: a tarefa volta e a data do caso também", !viva(x6.ts[0]).concluida_em && x6.k.prazo === iso(5), x6.k.prazo);
    // passar e adiar levam a tarefa que veio do To Do
    const naTela = (f, x, ...a) => p.evaluate(([f, k, a]) => window.eval(`(async (k, a) => { if(!_TQ.has(k.id)) await tqCarregar(k); return !!(await (${f})(k, a)); })`)(D.casoPorId.get(k), a), [f, x.k.id, a]);
    await naTela("k => tmGuardaTodo(k)", x8); await naTela("(k, a) => passarComDesfazer(k, a[0], a[1])", x8, AMANDA, PAULO);
    const l8 = linhas().filter(t => t.caso_id === x8.k.id && !t.concluida_em); conf("passar o caso: a tarefa que veio do To Do vai junto", l8.length === 1 && l8[0].colaborador_id === AMANDA, JSON.stringify(l8.map(t => t.colaborador_id)));
    await naTela("(k, a) => aplicarDespacho(k, {data:a[0]}, '')", x8, iso(10)); await espera(p);
    conf("Concluir por hoje: a tarefa e a data do caso vão à volta", abertas(x8) === iso(10) && x8.k.prazo === iso(10), abertas(x8) + " " + x8.k.prazo);
    // a data mudou no To Do com a ficha aberta: vale a de agora
    await ficha(p, x9.c, x9.k); await espera(p); Object.assign(x9.k, { prazo: iso(8), todo_prazo: iso(8) }); await naTela("k => tmGuardaTodo(k)", x9);
    conf("data mudada no To Do com a tela aberta: a tarefa nasce na data nova", abertas(x9) === iso(8), abertas(x9));
    // a tarefa que se repete, vencida, com a data do To Do adiante
    await ficha(p, xa.c, xa.k); await espera(p); await p.evaluate(t => concluirDeVez(t, "Feito"), xa.ts[0].id); await espera(p);
    conf("rodada nova da que se repete: a data do To Do permanece como tarefa", abertas(xa).split(",").length === 2 && abertas(xa).includes(iso(6)), abertas(xa));
    // prazo fatal pelo Dar seguimento e, depois de cumprido, a data que o To Do tinha
    await p.evaluate(([k, d]) => { segAberto = { casoId: k, fatal: true, conf: true, quem: new Set(), lista: "", listaAtual: "", texto: "" }; const x = document.createElement("div"); x.innerHTML = `<textarea id="seg-txt">Contestar</textarea><input id="seg-data" value="${d}">`; document.body.prepend(x); return salvarSeguimento().finally(() => x.remove()); }, [xb.k.id, iso(3)]); await espera(p);
    conf("prazo fatal pelo Dar seguimento: a data do To Do vira tarefa", abertas(xb).includes(iso(7)), abertas(xb));
    Object.assign(xd.k, { prazo: null }); await p.evaluate(([k, f]) => tmSegueTodo(D.casoPorId.get(k), null, f), [xd.k.id, iso(2)]);
    conf("prazo fatal cumprido: a data que o To Do tinha volta a ser a do caso", xd.k.prazo === iso(5) && abertas(xd) === iso(5), xd.k.prazo + " " + abertas(xd));
    // a data que já foi tarefa concluída não volta com o prazo fatal, mas volta quando o caso está nela de novo
    const feita = x => tarefa(x.a, PAULO, iso(5), { caminho: "virada_todo", todo_lembrar: iso(5), concluida_em: ts(0) }); [xe, xg].forEach(feita);
    Object.assign(xe.k, { prazo: null }); await p.evaluate(([k, f]) => tmSegueTodo(D.casoPorId.get(k), null, f), [xe.k.id, iso(2)]);
    conf("prazo fatal cumprido: a tarefa já concluída não volta", !abertas(xe) && !xe.k.prazo, xe.k.prazo + " " + abertas(xe));
    await naTela("k => tmGuardaTodo(k)", xg); conf("data marcada de novo no To Do depois de concluída: vira tarefa", abertas(xg) === iso(5), abertas(xg));
    // reabrir a tarefa que veio do To Do, com o caso ainda na data dela: uma só, sem repetir
    feita(xi); await ficha(p, xi.c, xi.k); await espera(p); const ti = linhas().find(t => t.caso_id === xi.k.id); await p.evaluate(([k, t]) => tqConcluir(k, t, false), [xi.k.id, ti.id]); await espera(p);
    conf("Reabrir a que veio do To Do não cria outra igual", abertas(xi) === iso(5) && !viva(ti).concluida_em, abertas(xi));
    // a data do caso é a de tarefa já concluída fora da tela: ao reabrir outra, vale a aberta mais próxima
    xj.ts.slice(0, 2).forEach(t => { viva(t).concluida_em = ts(0); }); await ficha(p, xj.c, xj.k); await espera(p); await p.evaluate(([k, t]) => tqConcluir(k, t, false), [xj.k.id, xj.ts[1].id]); await espera(p);
    conf("Reabrir leva a data do caso à aberta mais próxima", xj.k.prazo === iso(2), xj.k.prazo);
    // a data do Adiar no dia de uma tarefa concluída antes dele permanece
    xl.k.ronda = { despacho: { em: new Date().toISOString(), por: PAULO, prazo: iso(8), todo: iso(8) } }; xl.ts.slice(0, 2).forEach(t => { viva(t).concluida_em = ts(-1); }); await ficha(p, xl.c, xl.k); await espera(p); await p.evaluate(([k, t]) => tqConcluir(k, t, false), [xl.k.id, xl.ts[1].id]); await espera(p);
    conf("Reabrir não apaga a data do Adiar no dia de tarefa já concluída", xl.k.prazo === iso(8) && !viva(xl.ts[1]).concluida_em, xl.k.prazo);
    // a tarefa com título (pacote da perícia) não vai ao To Do: a data do caso não se perde ao reabri-la
    const tt = tarefa(xm.a, PAULO, iso(5), { titulo: "Estudo pré-perícia", concluida_em: ts(0) }); await ficha(p, xm.c, xm.k); await espera(p); await p.evaluate(([k, t]) => tqConcluir(k, t, false), [xm.k.id, tt.id]); await espera(p);
    conf("Reabrir a tarefa com título não apaga a data do caso", xm.k.prazo === iso(5) && !viva(tt).concluida_em, xm.k.prazo);
    // reabrir não troca a data do Adiar, que não é de tarefa nenhuma
    viva(xf.ts[0]).concluida_em = ts(0); await ficha(p, xf.c, xf.k); await espera(p); await p.evaluate(([k, t]) => tqConcluir(k, t, false), [xf.k.id, xf.ts[0].id]); await espera(p);
    conf("Reabrir não apaga a data do Adiar", !viva(xf.ts[0]).concluida_em && xf.k.prazo === iso(12), xf.k.prazo);
    // a tarefa no dia da exigência só dá lugar a ela quando é a data do To Do
    const vi = await p.evaluate(([k, d]) => { const c = D.casoPorId.get(k), t = { caminho: "virada_todo", natureza: "compromisso", colaborador_id: donosDoCaso(c)[0], lembrar_em: d };
      Object.assign(c, { exigencia_prazo: d, exigencia_em: hoje(), exigencia: "Laudo" }); return [igualDoPrazo(c, d), viradaIgual(c, t), viradaIgual({ ...c, prazo: d, todo_prazo: d }, t), viradaIgual(c, t, true)]; }, [xh.k.id, iso(9)]);
    conf("tarefa no dia da exigência fica nas listas enquanto o To Do está em outra data", vi[0] === "exig" && vi[1] === "" && vi[2] === "exig" && vi[3] === "exig", JSON.stringify(vi));
    // a data que o To Do ainda não recebeu não ressurge
    await ficha(p, xc.c, xc.k); await espera(p); conf("data já trocada no CRM: a antiga do To Do não reaparece", await todo(p).count() === 0);
    // nova data em tarefa vencida, com a data do To Do adiante
    await ficha(p, x7.c, x7.k); await espera(p); const c7 = card(p, x7.ts[0]); await bt(c7, "Responder").click(); await c7.locator(".tm-form textarea").fill("Empresa pediu mais prazo."); await c7.locator("[data-a=tm-dia]").nth(1).click(); await c7.locator("[data-a=tm-enviar]").click(); await espera(p); await espera(p);
    conf("nova data na vencida: a do To Do vira tarefa e permanece", abertas(x7).includes(iso(6)) && abertas(x7).split(",").length === 2, abertas(x7));
    // painel lateral e celular
    await painel(p, x3.c); const cnt = p.locator("#pcli button.an-cnt"); conf("painel: a contagem abre a lista das tarefas", await cnt.isVisible()); await cnt.click(); await espera(p);
    conf("painel: as duas tarefas na lista", await p.locator("#pcli .lt-tf").count() === 2, (await p.locator("#pcli .lt-tf").allInnerTexts()).join("|")); await foto(p.locator("#pcli"), "painel");
    conf("a ajuda explica a data única do To Do", /uma data por caso/.test(await p.evaluate(() => ajudaDe("caso:escrever")[1])) && !/Atribuído a mim/.test(await p.evaluate(() => ajudaDe("caso:escrever")[1])));
    const m = await abrir({ width: 390, height: 844 }, true); await ficha(m, x5.c, x5.k); await espera(m); await bt(todo(m), "Responder").click(); await espera(m);
    conf("celular: o formulário da do To Do cabe na tela", await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await todo(m).locator("[data-a=tm-concluir]").isVisible()); await foto(todo(m), "celular");
  }
  conf("sem erro de página", !erros.length, erros.join(" | "));
  await nav.close(); s.close(); process.exit(ok.every(Boolean) ? 0 : 1);
})();
