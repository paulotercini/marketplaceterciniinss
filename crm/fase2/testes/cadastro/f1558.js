// F1558 · as listas do modelo de várias tarefas por caso (etapa 3, 29.12.2026): Respostas novas, Atribuído a mim, +N, contagem que abre a lista,
// Adiar e o Responder dos Lembretes. Dados fictícios. Uso: node f1558.js   (FOTOS=pasta grava as imagens; PARTE=pc roda uma parte)
// cada parte com o seu banco, ao mesmo tempo: computador, celular, recepção, Lembretes, a chave desligada e os casos-limite da revisão
if (!process.env.PARTE) {
  const { spawn } = require("child_process");
  Promise.all(["pc", "cel", "rec", "lem", ...(process.env.ANTES ? ["ant", "dia"] : ["off"]), "rev"].map(x => new Promise(r => { let s = ""; const f = spawn(process.execPath, [__filename], { env: { ...process.env, PARTE: x } });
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
  config_app: [...(FIX.config_app || []).filter(x => x.chave !== "todo_transicao_ate"), { chave: "todo_transicao_ate", valor: PARTE === "off" || process.env.ANTES ? "2099-12-31" : "2000-01-01" }, ...(process.env.ANTES ? [{ chave: "anotar_novo", valor: "1" }, { chave: "telas_novas_de", valor: "2000-01-01" }] : []), { chave: "crm_transicao", valor: JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [PAULO]: 4, [AMANDA]: 4, [RECEP]: 3 } }) }] });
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

const c1 = cli("Cliente Teste"), k1 = caso(c1, {}); T.atribuicoes.push({ id: id("a"), caso_id: k1.id, colaborador_id: PAULO });
const nA = and(k1, -2, "Pedir o CNIS atualizado"), tA = tarefa(nA, AMANDA, iso(5), { oque: "Pedir o CNIS atualizado" });          // passada a colega
const nB = and(k1, -2, "Ligar para a empresa", { autor_id: AMANDA }), tB = tarefa(nB, PAULO, iso(-3), { atribuido_por: AMANDA, oque: "Ligar para a empresa" });   // vencida
const nH = and(k1, -1, "Conferir a procuração"), tH = tarefa(nH, PAULO, iso(0), { oque: "Conferir a procuração" });                // hoje
const nF = and(k1, -2, `⏰ [PRAZO ${pto(4)}] Manifestar sobre o laudo`), tF = tarefa(nF, PAULO, iso(4), { natureza: "fatal" });    // prazo fatal, próximos sete dias
const r1 = and(k1, -1, "Saiu com pendência em 2019", { autor_id: AMANDA, responde_a: nA.id, h: "09:00" }), r2 = and(k1, 0, "Já corrigi a pendência", { autor_id: AMANDA, responde_a: nA.id, h: "09:00" });
and(k1, 0, "🗓 Concluir em alterado", { autor_id: AMANDA, responde_a: nA.id, h: "10:00" });                                            // registro automático não é resposta
and(k1, 0, "Resposta do robô", { autor_id: ROBO, responde_a: nA.id, h: "10:00" });
const c2 = cli("Cliente Teste Dois"), k2 = caso(c2, {}); T.atribuicoes.push({ id: id("a"), caso_id: k2.id, colaborador_id: PAULO }); and(k2, -1, "Primeiro contato.");   // sob minha responsabilidade, sem tarefa
const c3 = cli("Cliente Teste Três"), k3 = caso(c3, {}); const nC = and(k3, -5, "Digitalizar a carteira"), tC = tarefa(nC, RECEP, iso(-1), { oque: "Digitalizar a carteira", concluida_em: ts(-1) });   // concluída pela colega
const rC = and(k3, -1, "✔ Tarefa concluída.", { autor_id: RECEP, responde_a: nC.id });
const nM = and(k3, -1, "Juntar o laudo"), tM = tarefa(nM, PAULO, iso(30), { oque: "Juntar o laudo" });                                // mais tarde
const nX = and(k3, -1, "Assunto entre as duas", { autor_id: AMANDA }), rX = and(k3, 0, "Não é comigo", { autor_id: RECEP, responde_a: nX.id, h: "08:00" });
tarefa(nX, RECEP, iso(9), { atribuido_por: AMANDA, oque: "Assunto entre as duas" });
const c4 = cli("Cliente Teste Quatro"), k4 = caso(c4, { ronda: {} });

let kT;   // F1574 · datas que existem apenas no To Do
const kD = {};
if (PARTE === "ant" || PARTE === "dia") {
  const doTodo = (nome, quem, n, o = {}) => { const k = caso(cli(nome), { todo_task_id: "t-" + nome, prazo: iso(n), todo_prazo: iso(n), ...o }); T.atribuicoes.push({ id: id("a"), caso_id: k.id, colaborador_id: quem }); return k; };
  if (PARTE === "ant") { kT = doTodo("Cliente Do To Do", PAULO, 3); doTodo("Cliente De Colega", AMANDA, 3); doTodo("Cliente Da Lista Pessoal", PAULO, 0, { fase: "outro", origem_lista: "Lista pessoal" }); }
  else {
    const k = doTodo("Cliente Da Perícia", PAULO, 4); T.eventos.push({ id: id("9"), caso_id: k.id, cliente_id: k.cliente_id, tipo: "Perícia médica", data_hora: ts(4, "14:00"), status: "agendada", local: "" });
    kD.pje = doTodo("Cliente Do PJe", PAULO, 4, { prazos_tribunal: [{ sistema: "pje", numero: "1", ato: "Intimação", fim: iso(4), situacao: "aberto" }] });
    doTodo("Cliente Reagendado", PAULO, 9, { todo_prazo: iso(4) });
    const kc = doTodo("Cliente Com Colega", PAULO, -2); tarefa(and(kc, -1, "Pedir o laudo"), AMANDA, iso(10), { oque: "Pedir o laudo" });
    kD.pessoal = doTodo("Cliente Pessoal", PAULO, 4, { fase: "outro", origem_lista: "Lista pessoal", exigencia_em: iso(-20), exigencia_prazo: iso(-3), exigencia_descricao: "Juntar a carteira", prazos_tribunal: [{ sistema: "pje", numero: "1", ato: "Intimação", fim: iso(2), situacao: "aberto" }] });
    const pje = { prazos_tribunal: [{ sistema: "pje", numero: "1", ato: "Intimação", ciencia_em: iso(-3), fim: iso(4), situacao: "aberto" }] };
    kD.par = doTodo("Cliente PJe E Colega", PAULO, 4, pje); tarefa(and(kD.par, -1, "Pedir o extrato"), AMANDA, iso(4), { oque: "Pedir o extrato" });
    kD.vira = doTodo("Cliente PJe Virada", PAULO, 4, pje); tarefa(and(kD.vira, -1, "Concluir em do To Do"), PAULO, iso(4), { caminho: "virada_todo", oque: "Falar com o perito" });
    kD.velha = doTodo("Cliente Remarcado", PAULO, -1); tarefa(and(kD.velha, -1, "Ligar para o cliente"), PAULO, iso(6), { oque: "Ligar para o cliente" });
    kD.velhaC = doTodo("Cliente Remarcado Colega", PAULO, -1); tarefa(and(kD.velhaC, -1, "Juntar o extrato"), AMANDA, iso(6), { oque: "Juntar o extrato", todo_lembrar: iso(-1) });
    for (let n = 1; n <= 9; n++) doTodo("Cliente Exigência " + n, PAULO, n, { exigencia_em: iso(-20), exigencia_prazo: iso(n), exigencia_descricao: "Juntar a carteira" });
    const kp = caso(cli("Cliente Do Pacote"), {}); T.atribuicoes.push({ id: id("a"), caso_id: kp.id, colaborador_id: PAULO }); tarefa(and(kp, -1, "Perícia agendada"), PAULO, iso(1), { titulo: "Orientar o cliente para a perícia" });
  }
}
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

  if (PARTE === "pc") {
    const p = await abrir(PC); await p.waitForFunction(() => (_rsp || []).length > 0);
    const mn = p.locator('#grupo-dinamicas [data-v="minhas"], .lista-item[data-v="minhas"]').first();
    conf("menu: nome, tarefas abertas e respostas novas", /Atribuído a mim 4 2$/.test(await tx(mn)), await tx(mn));
    await ir(p, "minhas");
    conf("título e subtítulo", /Atribuído a mim/.test(await tx(p.locator("#titulo-lista"))) && /^Todas as tarefas de \S+, por data\.$/.test(await tx(p.locator("#sub-lista"))));
    const gs = await grupos(p); conf("grupos por data, com Respostas novas no alto", JSON.stringify(gs) === JSON.stringify(["Respostas novas 2", "Vencidas 1", "Hoje 1", "Próximos sete dias 1", "Mais tarde 1"]), gs);
    const rs = p.locator(".rsp-lin"), a0 = await tx(rs.first()), a1 = await tx(rs.nth(1));
    conf("uma linha por tarefa, com a resposta mais recente", (await rs.count()) === 2 && /Cliente Teste Pedir o CNIS atualizado · Amanda respondeu: Já corrigi a pendência/.test(a0) && /^\d\d:\d\d/.test(a0), a0);
    conf("conclusão de colega diz concluiu, sem texto repetido", /Digitalizar a carteira · Ingrid concluiu$/.test(a1.replace(/ I$/, "")), a1);
    conf("registro automático, robô e conversa alheia ficam fora", !/alterado|robô|Não é comigo/.test(await tx(p.locator("#conteudo-meio"))));
    conf("cada tarefa tem a sua linha, sem +N", (await p.locator(".md-n").count()) === 0);
    conf("caixas fechadas até o clique", (await p.locator("details.lt-f[open]").count()) === 0 && /Passadas a colegas/.test(await tx(p.locator('details[data-lt="pass"] summary'))) && /1$/.test(await tx(p.locator('details[data-lt="sem"] summary'))));
    await foto(p, "1-atribuido");
    await p.locator('details[data-lt="pass"] summary').click(); await p.locator("#lt-feitas .rsp-lin").first().waitFor();
    conf("Passadas a colegas: aberta e concluída", /Cliente Teste/.test(await tx(p.locator('details[data-lt="pass"] .md-lista').first())) && /Digitalizar a carteira/.test(await tx(p.locator("#lt-feitas"))), await tx(p.locator('details[data-lt="pass"]')));
    await p.locator('details[data-lt="sem"] summary').click(); await p.waitForTimeout(200);
    conf("Casos sem tarefa aberta: apenas o caso sem tarefa", /Cliente Teste Dois/.test(await tx(p.locator('details[data-lt="sem"]'))) && (await p.locator('details[data-lt="sem"] .cartao').count()) === 1);
    conf("a caixa aberta continua aberta e com o foco", (await p.locator("details.lt-f[open]").count()) === 2 && await p.evaluate(() => document.activeElement.closest("details")?.dataset.lt === "sem"));
    await foto(p, "2-caixas");
    await rs.first().focus(); await p.keyboard.press("Enter"); await p.locator("#pcli .an-tq").first().waitFor();
    await p.waitForFunction(() => document.querySelector("#pcli .lt-foco")).catch(() => {});
    conf("Enter abre o painel na tarefa respondida", await p.evaluate(t => { const e = document.querySelector("#pcli .lt-foco"); return !!e && e.dataset.t === t; }, tA.id));
    await p.waitForTimeout(300); await foto(p, "3-painel");
    const li = T.andamentos_lidos.filter(x => x.colaborador_id === PAULO).map(x => x.andamento_id);
    conf("as respostas da tarefa ficam lidas", li.includes(r1.id) && li.includes(r2.id) && !li.includes(rC.id), li.length);
    conf("menu e lista descontam", /4 1$/.test(await tx(mn)) && (await p.locator("#rsp-grupo .rsp-lin").count()) === 1, await tx(mn));
    // a contagem do painel
    const cn = p.locator("#pcli button.an-cnt"); conf("contagem do painel com o prazo fatal", /^4 tarefas abertas · 1 vencida · 1 prazo fatal$/.test(await tx(cn)), await tx(cn));
    conf("a lista do painel nasce fechada", !(await p.locator("#pcli .an-tfs").isVisible()));
    await cn.click(); const tf = await p.locator("#pcli .lt-tf").allInnerTexts();
    conf("a lista abre pelo clique, com o prazo fatal primeiro", tf.length === 4 && /^Prazo fatal/.test(tf[0]) && /Ligar para a empresa/.test(tf[1]) && await cn.getAttribute("aria-expanded") === "true", tf);
    await foto(p, "4-contagem");
    await p.locator("#pcli .lt-tf").nth(1).click(); conf("a linha da lista vai ao cartão", await p.evaluate(t => document.querySelector("#pcli .lt-foco")?.dataset.t === t, tB.id));
    await cn.click(); conf("o segundo clique fecha a lista", !(await p.locator("#pcli .an-tfs").isVisible()));
    // a tarefa concluída, que está recolhida no histórico
    await ir(p, "minhas"); await p.locator(".rsp-lin", { hasText: "concluiu" }).first().click();
    await p.waitForFunction(() => document.querySelector("#pcli .lt-foco")).catch(() => {});
    conf("a concluída abre em leitura", await p.evaluate(t => { const e = document.querySelector("#pcli details.an-hist[data-t='" + t + "']"); return !!e && e.open; }, tC.id));
    conf("sem respostas novas, o grupo sai", await p.evaluate(() => rspGrupo()) === "");
    // Importante e listas de casos: +N e prazo fatal na linha
    await ir(p, "fase:inss"); const l1 = p.locator(`.cartao[data-casos="${k1.id}"]`).first(); await l1.waitFor();
    conf("lista de casos: +N e prazo fatal", /\+2/.test(await tx(l1)) && /Prazo fatal \d\d\/\d\d/.test(await tx(l1)), await tx(l1));
    conf("o +N diz os nomes e as datas", /Conferir a procuração, \d\d\/\d\d/.test(await l1.locator(".md-n").getAttribute("title")), await l1.locator(".md-n").getAttribute("title"));
    await foto(p, "5-lista");
    // Meu Dia
    await ir(p, "meudia"); const sb = await tx(p.locator("#sub-lista"));
    conf("Meu Dia: vencidas no Planejado, sem respostas novas", /1 vencida no Planejado/.test(sb) && !/resposta/.test(sb), sb); await foto(p, "6-meudia");
    // resposta que chega
    const rN = and(k1, 0, "Falei com o INSS", { autor_id: AMANDA, responde_a: nA.id, h: "23:00" }); await p.evaluate(() => rspCarregar());
    const sb2 = await tx(p.locator("#sub-lista")); conf("a resposta que chega aparece no Meu Dia e no menu", /1 resposta nova em Atribuído a mim/.test(sb2) && /4 1$/.test(await tx(mn)), sb2);
    await p.locator("#sub-lista .ag-link", { hasText: "resposta" }).click(); await p.waitForTimeout(300); conf("o link leva a Atribuído a mim", await p.evaluate(() => visao) === "minhas" && (await p.locator(".rsp-lin").count()) >= 1);
    // Adiar
    await p.evaluate(kid => despachar(kid), k1.id); await p.locator("#desp-ok").waitFor();
    conf("a janela se chama Adiar", /^Adiar/.test(await tx(p.locator("#desp-ok").locator("xpath=ancestor::*[.//h3][1]").locator("h3").first())) && (await tx(p.locator("#desp-ok"))) === "Adiar");
    await foto(p, "7-adiar");
    // F1559 · o guia da equipe: o "?" do quadro aberto e os textos do modelo
    await p.evaluate(() => fecharCaixa()); await painel(p, c1); const aj = p.locator("#pcli .pa-fim .ajuda-bt"), ta = p.locator("#pcli .an-esc textarea").first();
    conf("guia: fora do quadro fechado", !(await aj.isVisible())); await ta.click(); await ta.fill("Pedir o laudo"); await foto(p, "8-quadro"); await aj.click();
    const g = await tx(p.locator("#modal")); conf("guia: o ? do Anotar abre Como anotar", /Ajuda: Como anotar/.test(g) && /Sem a pessoa, a tarefa é sua; sem a data, vence hoje/.test(g) && /Responder na tarefa e depois em Concluir/.test(g), g.slice(0, 200));
    await foto(p, "9-guia"); await p.evaluate(() => fecharCaixa()); conf("guia: o texto escrito continua no campo", (await ta.inputValue()) === "Pedir o laudo");
    const aju = await p.evaluate(() => Object.keys(AJUDA).map(k => ajudaDe(k)));
    conf("ajuda: nenhum texto com os nomes antigos", !aju.some(([t, x]) => /Concluir por hoje|Atribuídas a mim|lembrete\. Escreva/.test(t + x)), aju.filter(([t, x]) => /Concluir por hoje|Atribuídas a mim/.test(t + x)).map(x => x[0]));
    conf("ajuda: todo texto do modelo tem assunto e não tem travessão", await p.evaluate(() => Object.entries(AJUDA_TAREFAS).every(([k, [t, x]]) => AJUDA[k] && !/—/.test(t + x))));
  }
  if (PARTE === "cel") {
    const p = await abrir(CEL, 1); await p.waitForFunction(() => (_rsp || []).length > 0); await ir(p, "minhas");
    conf("celular: sem rolagem lateral", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    conf("celular: linha de toque com 44", (await p.locator(".rsp-lin").first().boundingBox()).height >= 44); await foto(p, "c1-atribuido");
    await ir(p, "meudia"); conf("celular: vencidas e respostas no Meu Dia", /1 vencida no Planejado 2 respostas novas/.test(await tx(p.locator("#conteudo-meio"))), (await tx(p.locator("#conteudo-meio"))).slice(0, 200)); await foto(p, "c2-meudia");
    await ir(p, "minhas"); await p.locator(".rsp-lin").first().tap(); await p.waitForFunction(() => document.querySelector("#pcli .lt-foco")).catch(() => {});
    conf("celular: o toque abre a tarefa", await p.evaluate(() => !!document.querySelector("#pcli .an-tq"))); await foto(p, "c3-painel");
    await p.locator("#pcli button.an-cnt").tap(); const bx = await p.locator("#pcli .lt-tf").first().evaluate(e => ({ height: e.offsetHeight, m: getComputedStyle(e).minHeight })); conf("celular: linhas da contagem com 44", bx.height >= 44 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), JSON.stringify(bx)); await foto(p, "c4-contagem");
    await p.locator("#pcli button.an-cnt").tap(); const ta = p.locator("#pcli .an-esc textarea").first(); await ta.tap(); await ta.fill("Pedir o laudo"); await foto(p, "c5-quadro");
    await p.locator("#pcli .pa-fim .ajuda-bt").tap(); conf("celular: o ? abre o guia, sem rolagem lateral", /Ajuda: Como anotar/.test(await tx(p.locator("#modal"))) && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await foto(p, "c6-guia");
  }
  if (PARTE === "rec") {
    const rq = and(k3, 0, "Pode conferir?", { responde_a: nX.id, h: "11:00" });
    const p = await abrir(PC, 0, AUTH_R); await p.waitForFunction(() => (_rsp || []).length > 0); const mn = p.locator('.lista-item[data-v="minhas"]').first();
    conf("recepção: Atribuído a mim à vista no menu", await mn.isVisible() && /1 1$/.test(await tx(mn)), await tx(mn));
    await ir(p, "minhas"); conf("recepção: vê a própria tarefa e a resposta", /Assunto entre as duas · Paulo respondeu: Pode conferir\?/.test(await tx(p.locator(".rsp-lin").first())), await tx(p.locator("#conteudo-meio"))); await foto(p, "r1");
  }
  if (PARTE === "lem") {
    const p = await abrir(PC); 
    await p.evaluate(async cid => { await abrirFicha(cid); const b = [...document.querySelectorAll("button,[role=tab]")].find(e => /^Lembretes/.test(e.textContent.trim()) && e.offsetParent); if(b) b.click(); }, c1.id); await p.locator(".pzc-ok").first().waitFor();
    const bt = p.locator(".pzc-ok"); conf("Lembretes: o botão da linha é Responder", (await bt.allInnerTexts()).every(x => x === "Responder"), (await bt.allInnerTexts()).join()); await foto(p, "l1");
    await bt.first().click(); await p.locator("#pcli .tm-form textarea").waitFor(); conf("Responder abre o cartão da tarefa com o campo", await p.evaluate(() => !!document.activeElement.closest(".tm-form")), await p.evaluate(() => document.activeElement.className)); await foto(p, "l2");
    // linha sem tarefa: o painel do prazo
    T.casos.find(x => x.id === k4.id).prazo = iso(2);
    await p.evaluate(kid => { const k = D.casoPorId.get(kid); _pzCli = [{ casoId: kid, data: hoje(), rotulo: "Recurso ordinário", resumo: "Recurso", natureza: "compromisso" }]; fecharFicha(false); lbResponder(0); }, k4.id); await p.locator("#pp-com").waitFor(); await p.waitForTimeout(300);
    conf("sem tarefa: o Concluir aparece com o campo aberto", await p.locator("#lb-conc").isVisible() && await p.evaluate(() => document.activeElement.id) === "pp-com", await p.evaluate(() => document.activeElement.outerHTML.slice(0, 200))); await foto(p, "l3");
    await p.fill("#pp-com", "Não cabe recurso neste caso"); await p.locator("#lb-conc").click(); await p.waitForTimeout(600);
    conf("Concluir grava antes o que foi escrito", T.andamentos.some(a => a.texto === "Não cabe recurso neste caso" && a.caso_id === k4.id) && !!(T.casos.find(x => x.id === k4.id).ronda.pz_fora || {}).rec);
    await p.evaluate(kid => { _pzCli = [{ casoId: kid, data: hoje(), rotulo: "Recurso ordinário", resumo: "Recurso", natureza: "compromisso" }]; abrirPainelPrazo(0, "cli"); }, k4.id);
    conf("aberto pelo Abrir, o Concluir fica oculto até o Responder", !(await p.locator("#lb-conc").isVisible()) && /Responder/.test(await tx(p.locator(".pp-pri").first())));
    await p.evaluate(([kid, a]) => { fecharPainelPrazo(); janelaPrazoCumprido(kid, a); }, [k1.id, nF.id]); conf("cumprimento sem comprovante, com a data", (await p.locator("#pz-arq").count()) === 0 && await p.locator("#pz-data").isVisible());
    await p.fill("#pz-txt", "Protocolado"); await p.locator("#pz-ok").click(); await p.waitForTimeout(700); conf("o cumprimento grava sem comprovante", !!T.andamento_tarefas.find(t => t.id === tF.id).concluida_em);
  }
  if (PARTE === "rev") {
    // a tarefa que se repete: a rodada nova fica presa à conclusão, e a resposta é dela
    const nR = and(k3, -6, "Conferir a caixa postal"), t0 = tarefa(nR, AMANDA, iso(-2), { oque: "Conferir a caixa postal", concluida_em: ts(-2) }), fim = and(k3, -2, "✔ Tarefa concluída.", { responde_a: nR.id }), t1 = tarefa(fim, AMANDA, iso(6), { oque: "Conferir a caixa postal, rodada nova" });
    const rR = and(k3, 0, "Já vi a de hoje", { autor_id: AMANDA, responde_a: fim.id, h: "10:00" });
    const nP = and(k3, -3, `⏰ [PRAZO ${pto(-1)}] Juntar a guia`); tarefa(nP, AMANDA, iso(-1), { natureza: "fatal", oque: "Juntar a guia" }); and(k3, 0, "✖ [PRAZO NÃO CUMPRIDO] Faltou a guia", { autor_id: AMANDA, responde_a: nP.id, h: "09:30" });
    // o prazo fatal que está apenas no caso, com tarefa comum antes dele
    k4.prazo = iso(40); k4.lembrar_motivo = "Recurso"; k4.origem_lista = "🗓 Tarefas com Prazo"; T.atribuicoes.push({ id: id("a"), caso_id: k4.id, colaborador_id: PAULO }); const n4 = and(k4, -1, "Pedir a senha"); tarefa(n4, PAULO, iso(8), { oque: "Pedir a senha" });
    // aviso antecipado: o prazo fatal a cinco dias úteis não toma o lugar da tarefa de amanhã
    let d = 0, u = 0; while (u < 5) { d++; if (![0, 6].includes(new Date(iso(d) + "T12:00:00Z").getUTCDay())) u++; }
    const c5 = cli("Cliente Teste Cinco"), k5 = caso(c5, {}); const n5 = and(k5, -1, "Ligar amanhã"); tarefa(n5, PAULO, iso(1), { oque: "Ligar amanhã" }); for (const x of [d, d + 1, d + 2, d + 3]) tarefa(and(k5, -1, `⏰ [PRAZO ${pto(x)}] Prazo ${x}`), PAULO, iso(x), { natureza: "fatal", oque: `Prazo ${x}` });
    T.tarefas.push({ id: id("9"), caso_id: k4.id, titulo: "Buscar a carteira", prazo: iso(2), concluida: false, criado_em: ts(-1) }); const solta = T.tarefas[T.tarefas.length - 1];
    const p = await abrir(PC); await p.waitForFunction(() => (_rsp || []).length > 0); await ir(p, "minhas");
    const g = await tx(p.locator("#rsp-grupo"));
    conf("a resposta à rodada nova leva o nome dela", /rodada nova · Amanda respondeu: Já vi a de hoje/.test(g), g); conf("o cumprimento diz o que houve, sem carimbo", /Juntar a guia · Amanda não cumpriu o prazo: Faltou a guia/.test(g) && !/\[PRAZO/.test(g), g);
    const m = await p.evaluate(async i => { const c = rspCarregar(); rspAbrir(i); await c; return _rsp.some(x => x.id === i); }, rR.id); conf("a resposta aberta durante a recarga não volta", m === false);
    await p.locator("#pcli .an-tq").first().waitFor(); await ir(p, "minhas");
    await p.locator("#conteudo-meio .cartao[data-tq]").first().click({ modifiers: ["Shift"] }); const br_ = await tx(p.locator("#sel-barra"));
    conf("seleção de tarefa: apenas Estrela e Reagendar", !/Adiar|Passar/.test(br_) && /Reagendar/.test(br_), br_); await p.evaluate(() => limparSel());
    await ir(p, "fase:inss"); const l4 = await tx(p.locator(`.cartao[data-casos="${k4.id}"]`).first()), l5 = await tx(p.locator(`.cartao[data-casos="${k5.id}"]`).first());
    conf("prazo fatal apenas do caso aparece na linha", l4.includes(`Prazo fatal até ${br(40).slice(0, 5)}`) && (l4.match(/Prazo fatal/g) || []).length === 1, l4);
    conf("o aviso antecipado não toma o lugar da tarefa de amanhã", l5.startsWith(iso(1).slice(8)) && l5.includes(`Prazo fatal ${dm(d)}`), l5); await foto(p, "r1-lista");
    await p.evaluate(async ([cid, sid]) => { await abrirFicha(cid); _pzCli = prazosDoCliente(cid).lista; abrirPainelPrazo(_pzCli.findIndex(x => (x.acao || "").includes(sid)), "cli"); }, [c4.id, solta.id]);
    conf("tarefa solta: Concluir oculto até o Responder", !(await p.locator("#lb-conc").isVisible()) && (await p.locator(".ppz button:visible,.pp-pe button:visible", { hasText: /^Concluir$/ }).count()) === 0);
    await p.locator(".pp-pri", { hasText: "Responder" }).first().click(); await p.locator("#lb-conc").click(); await p.waitForTimeout(500); conf("tarefa solta: conclui pelo Responder", !!solta.concluida);
  }
  // F1574 · as telas novas com o To Do ainda em uso (ANTES=1, pelo f1574.js): a data que existe apenas no To Do também aparece
  if (PARTE === "ant") {
    const p = await abrir(PC); await p.waitForFunction(() => (_rsp || []).length > 0); const mn = p.locator('.lista-item[data-v="minhas"]').first();
    conf("menu soma a data do To Do", /Atribuído a mim 6 2$/.test(await tx(mn)), await tx(mn)); await ir(p, "minhas");
    const gs = await grupos(p); conf("a data do To Do entra no grupo do dia", JSON.stringify(gs) === JSON.stringify(["Respostas novas 2", "Vencidas 1", "Hoje 2", "Próximos sete dias 2", "Mais tarde 1"]), gs);
    conf("e sai dos casos sem tarefa", (await p.evaluate(() => { _ltAb.sem = true; renderAtribuido(); return document.querySelector('details[data-lt="sem"]').innerText; })).includes("Cliente Teste Dois") && !(await tx(p.locator('details[data-lt="sem"]'))).includes("Cliente Do To Do"));
    conf("a data de colega no To Do não é minha", !(await tx(p.locator("#conteudo-meio"))).includes("Cliente De Colega"));
    await foto(p, "7-antes"); await ir(p, "meudia");
    conf("Meu Dia: a data de hoje do To Do, também da lista pessoal", (await tx(p.locator("#conteudo-meio"))).includes("Cliente Da Lista Pessoal"));
    await ir(p, "fase:inss"); const l = p.locator(`.cartao[data-casos="${kT.id}"]`).first(); conf("a data do To Do não vira prazo fatal", !/Prazo fatal/.test(await tx(l)), await tx(l));
    conf("a ajuda é a nova e diz que o To Do segue", await p.evaluate(() => /Respostas novas/.test(ajudaDe("minhas")[1]) && /Microsoft To Do está em uso/.test(ajudaDe("caso:escrever")[1])));
    const v = d => p.evaluate(d => { D.config.set("telas_novas_de", d); return [ltRotMinhas(), PZ_SO_TODO, nasTelas("Adiar", "Concluir")].join("|"); }, d);
    conf("a véspera ainda é a tela antiga", await v(iso(1)) === "👤 Atribuídas a mim|true|Concluir"); conf("no dia marcado, a nova", await v(iso(0)) === "👤 Atribuído a mim|false|Adiar"); conf("chave inválida espera o fim do To Do", await v("logo") === "👤 Atribuídas a mim|true|Concluir");
  }
  // F1574 · no mesmo caso, a data do To Do com outras datas: uma linha só, e o que é da tela antiga não se perde
  if (PARTE === "dia") {
    const p = await abrir(PC); await p.waitForFunction(() => (_rsp || []).length > 0); await ir(p, "minhas");
    const linhas = nome => p.locator("#conteudo-meio .pl-grupo .cartao, #conteudo-meio .pl-grupo li").filter({ hasText: nome }).evaluateAll(es => es.filter(e => !es.some(o => o !== e && o.contains(e))).map(e => e.innerText.replace(/\s+/g, " ")));
    const um = async (nome, d, rx) => { const l = await linhas(nome); conf(`${nome}: uma linha em Atribuído a mim`, l.length === 1 && l[0].startsWith(d) && (!rx || rx.test(l[0])), l); };
    await um("Cliente Da Perícia", iso(4).slice(8), /Retorno ao caso/); await um("Cliente Do PJe", iso(4).slice(8), /Retorno ao caso/); await um("Cliente Reagendado", iso(9).slice(8)); await um("Cliente Com Colega", iso(-2).slice(8)); await um("Cliente Do Pacote", iso(1).slice(8), /Orientar o cliente/);
    const sem = await p.evaluate(() => { _ltAb.sem = true; renderAtribuido(); return document.querySelector('details[data-lt="sem"]').innerText; });
    conf("nenhum deles consta como sem tarefa", !/Da Perícia|Do PJe|Reagendado|Com Colega|Do Pacote/.test(sem), sem);
    const nm = +(/Atribuído a mim (\d+)/.exec(await tx(p.locator('.lista-item[data-v="minhas"]').first())) || [])[1], nt = (await grupos(p)).filter(g => !/^Respostas/.test(g)).reduce((n, g) => n + +g.split(" ").pop(), 0);
    conf("o menu conta o que a tela traz", nm === nt && nm > 5, [nm, nt]);
    const ag = await p.evaluate(id => itensAgendaTodos().filter(i => i.k && i.k.id === id).map(i => [i.data, i.selo].join(" ")), kD.pessoal.id);
    const it = async k => await p.evaluate(id => itensAgendaTodos().filter(i => i.k && i.k.id === id).map(i => [i.tc ? D.colPorId.get(i.tc.colaborador_id).inicial : i.selo, i.data].join(" ")).sort(), k.id);
    const igual = async (nome, k, v) => { const l = await it(k); conf(nome, JSON.stringify(l) === JSON.stringify(v), l); };
    await igual("PJe no dia da tarefa de um colega: o aviso fica para quem cuida do caso", kD.par, [`A ${iso(4)}`, `Aviso PJe ${iso(4)}`]);
    await igual("PJe no dia da tarefa da virada: uma linha, a da tarefa", kD.vira, [`P ${iso(4)}`]);
    await igual("tarefa remarcada: a data velha não volta", kD.velha, [`P ${iso(6)}`]); await igual("remarcada por colega: a data velha não volta", kD.velhaC, [`A ${iso(6)}`]);
    conf("o aviso antecipado da exigência não conta de novo", await p.evaluate(() => { const l = ltDoTodo().map(i => i.k.id); return l.length === new Set(l).size && itensAgendaTodos().some(i => i.antes); }));
    const fic = []; for (const k of [kD.par, kD.vira, kD.velha]) fic.push(await p.evaluate(async ([c, k]) => { await abrirFicha(c); const n = prazosDoCliente(c).lista.filter(x => x.casoId === k).map(x => x.rotulo + " " + x.data); fecharFicha(false); return n; }, [k.cliente_id, k.id]));
    conf("ficha: as mesmas linhas da lista", fic.map(x => x.length).join() === "2,1,1", JSON.stringify(fic)); await ir(p, "minhas");
    await p.evaluate(id => registrarCumprimento(id, { concluir: false, texto: "Manifestação protocolada" }), kD.par.id); await p.waitForTimeout(500);
    const kP = T.casos.find(x => x.id === kD.par.id); conf("aviso do PJe cumprido: o To Do fica com a tarefa do colega", kP.prazo === iso(4) && ((kP.ronda || {}).despacho || {}).prazo === iso(4), JSON.stringify([kP.prazo, kP.ronda]));
    await igual("aviso do PJe cumprido: resta a tarefa do colega", kD.par, [`A ${iso(4)}`]);
    conf("da lista pessoal, apenas a data do To Do", ag.length === 1 && ag[0].startsWith(iso(4)), ag);
    conf("a data do To Do no dia do PJe se reagenda", await p.evaluate(id => itensAgendaTodos().filter(i => i.k && i.k.id === id).every(i => i.selo === rotTodo() && reagendavel(i)), kD.pje.id));
    await p.evaluate(async ([cid, kid]) => { await abrirFicha(cid); _pzCli = prazosDoCliente(cid).lista; abrirPainelPrazo(_pzCli.findIndex(x => x.casoId === kid), "cli"); }, [kD.pje.cliente_id, kD.pje.id]);
    conf("ficha: uma data no dia do PJe", await p.evaluate(d => _pzCli.filter(x => x.data === d).length, iso(4)) === 1);
    await p.locator(".pp-pri", { hasText: "Responder" }).first().click(); await p.fill("#pp-com", "Feito"); await p.locator("#lb-conc").click(); await p.waitForTimeout(700);
    conf("concluir grava o que a ponte leva ao To Do", !kD.pje.prazo && ((kD.pje.ronda || {}).despacho || {}).concluido === true, [kD.pje.prazo, kD.pje.ronda]);
  }
  if (PARTE === "off") {
    const p = await abrir(PC); await p.waitForTimeout(600); const mn = p.locator('.lista-item[data-v="minhas"]').first();
    conf("transição: o menu não muda", /Atribuídas a mim/.test(await mn.innerText()), await mn.innerText()); await ir(p, "minhas");
    conf("transição: a tela não muda", /Atribuídas a mim/.test(await tx(p.locator("#titulo-lista"))) && (await p.locator(".rsp-lin,.lt-f,.md-n").count()) === 0 && (await p.evaluate(() => _rsp.length)) === 0);
    await painel(p, c1); conf("transição: contagem sem botão", (await p.locator("#pcli span.an-cnt").count()) === 1 && (await p.locator("#pcli button.an-cnt").count()) === 0);
    conf("transição: a ajuda não muda", (await p.locator("#pcli .pa-fim .ajuda-bt").count()) === 0 && await p.evaluate(() => Object.keys(AJUDA).every(k => ajudaDe(k) === AJUDA[k])));
    await p.evaluate(kid => despachar(kid), k1.id); await p.locator("#desp-ok").waitFor(); conf("transição: Concluir por hoje continua", /Concluir/.test(await tx(p.locator("#desp-ok"))));
    await p.evaluate(([kid, a]) => janelaPrazoCumprido(kid, a), [k1.id, nF.id]); conf("transição: o comprovante continua", (await p.locator("#pz-arq").count()) === 1);
    await p.evaluate(() => fecharJanela()); await p.evaluate(async cid => { await abrirFicha(cid); const b = [...document.querySelectorAll("button,[role=tab]")].find(e => /^Lembretes/.test(e.textContent.trim()) && e.offsetParent); if(b) b.click(); }, c1.id); await p.locator(".pzc-ok").first().waitFor();
    await foto(p, "o1"); conf("transição: Lembretes com Concluir", (await p.locator(".pzc-ok").allInnerTexts()).every(x => x === "Concluir"));
  }
  conf(`${PARTE}: sem erro de página`, !erros.length, erros.join(" | "));
  await nav.close(); s.close(); console.log(`${ok.filter(Boolean).length}/${ok.length} (${PARTE})`); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.log("ERRO " + PARTE + ": " + e.message.slice(0, 600)); process.exit(1); });
