// F1395 · PAINEL DO CLIENTE NO WHATSAPP (pedido do Paulo, 22.12.2026): nome e senha copiam em um clique; cada caso tem Abrir, Resumir,
// Ver anotações e Fazer anotação, com o conteúdo logo abaixo; Prazos e tarefas reúne todos os casos e o clique explica cada linha.
// Dados fictícios. Uso: node f1395.js   (FOTOS=pasta grava as imagens; VP=pc ou VP=cel roda só um dos tamanhos)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", PAULO = FIX.colaboradores[0].id, AMANDA = "33333333-3333-3333-3333-333333333333";
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10), ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
const FOTOS = process.env.FOTOS, ok = [], conf = (n, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
const montar = nivel => {
  const d = {}; for(const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas", "lembrar_motivos", "rotinas", "rotinas_feitas",
    "aposentadorias", "lista_pref", "zap_conversas", "zap_mensagens", "inss_calendario", "andamento_tarefas", "lembretes", "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis",
    "analises_direito", "apagados", "credenciais", "meudia_horario", "historico_edicoes", "qualidade_planos", "clientes", "casos", "atribuicoes"]) d[t] = [];
  Object.assign(d, { colaboradores: [...FIX.colaboradores, { id: AMANDA, auth_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", nome: "Amanda Fictícia", inicial: "A", cor: "#f2c811", papel: "colaborador", ativo: true, cargo: "advogado" }],
    documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento,
    config_app: [...(FIX.config_app || []), { chave: "crm_transicao", valor: JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [PAULO]: nivel, [AMANDA]: 4 } }) }] });
  const banco = new Banco(d), T = banco.t; let seq = 0; banco.rpc = { zap_painel: () => ({ totais: {}, setores: [], atendentes: [] }) };
  const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
  const cli = (nome, tel) => { const c = { id: id("c"), nome, cpf: "00000000000", telefone: tel, campos: {}, telefones: [], criado_em: ts(-400) }; T.clientes.push(c); return c; };
  const caso = (c, o) => { const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false,
    urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS", beneficio: "Aposentadoria por idade", especie: "B41", fase: "inss", criado_em: ts(-300), ...o }; T.casos.push(k); return k; };
  const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n, "09:00"), publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; T.andamentos.push(a); return a; };
  const tarefa = (a, quem, dia, o = {}) => T.andamento_tarefas.push({ id: id("f"), andamento_id: a.id, caso_id: a.caso_id, colaborador_id: quem, atribuido_por: PAULO, lembrar_em: dia, natureza: "compromisso", papel: "faz", concluida_em: null, titulo: null, importante: false, criado_em: a.criado_em, ...o });
  const conv = (c, n) => { const v = { id: id("d"), telefone: "55" + c.telefone, chave: c.telefone.slice(-8), nome_perfil: c.nome, cliente_id: c.id, atendente_id: null, status: "aberta", nao_lidas: 0, ultima_em: ts(0, "0" + n + ":00"), ultimo_texto: "oi" }; T.zap_conversas.push(v);
    T.zap_mensagens.push({ id: id("a"), seq: ++seq, conversa_id: v.id, direcao: "entrada", tipo: "texto", texto: "A perícia foi remarcada?", status: "entregue", criado_em: ts(0, "08:00") }, { id: id("a"), seq: ++seq, conversa_id: v.id, direcao: "saida", tipo: "texto", texto: "Sim, para o dia 18.", status: "entregue", criado_em: ts(0, "08:05") }); return v; };
  const c1 = cli("Cliente Teste Nome Comprido da Silva", "00000000011"), k1 = caso(c1, { fase: "judicial", beneficio: "Auxílio por incapacidade temporária", especie: "B31", processos: ["0000000-00.2026.4.03.0000"] }), k2 = caso(c1, {}), k3 = caso(c1, { beneficio: "Pensão por morte", especie: "B21", prazo: iso(20), todo_task_id: "x1" });
  T.credenciais.push({ id: id("9"), cliente_id: c1.id, tipo: "meu_inss", valor: "Senha@Ficticia1" });
  tarefa(and(k1, -1, "Enviar os documentos", { autor_id: AMANDA }), AMANDA, iso(1));
  for(let i = 2; i < 8; i++) and(k1, -i, `Andamento de ${i} dias atrás`, { autor_id: i % 2 ? AMANDA : PAULO });
  and(k1, -1, "Conferido o tribunal: sem novidade", { origem: "sistema", autor_id: null });
  tarefa(and(k2, -3, "Protocolar o requerimento no Meu INSS"), PAULO, iso(-2)); tarefa(and(k2, -2, "Pedir o laudo ao ortopedista", { autor_id: AMANDA }), AMANDA, iso(1));
  and(k3, -6, "Aguardar a certidão de óbito", { origem: "todo" });
  const c2 = cli("Cliente Teste Dois", "00000000022"); caso(c2, {});
  return { banco, T, c1, k1, k2, k3, c2, v1: conv(c1, 9), v2: conv(c2, 8) };
};

(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]); if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  const abrir = async (vp, cel, banco) => {
    const ctx = await nav.newContext({ viewport: vp, isMobile: cel, hasTouch: cel, deviceScaleFactor: FOTOS ? 2 : 1 });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
      window._copias = []; const w = async t => { _copias.push(t); }; Object.defineProperty(navigator, "clipboard", { value: { writeText: w, write: async its => { for(const i of its) _copias.push(await (await i.getType("text/plain")).text()); } } }); }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    let ia = 0; await ctx.route(/functions\/v1\/zap_assistente/, async r => { ia++; await new Promise(f => setTimeout(f, 400)); r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ texto: "Informei a nova data da perícia.", retorno: iso(5) }) }); });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept()); p.ia = () => ia;
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 }); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.evaluate(() => { zapFiltro = "sem"; irPara("whatsapp"); }); await p.waitForSelector(".zap-conv"); return p; };

  for(const [nome, vp, cel] of [["pc", { width: 1440, height: 1000 }, false], ["cel", { width: 390, height: 844 }, true]].filter(x => !process.env.VP || x[0] === process.env.VP)){
    const { banco, T, c1, k1, k2, k3, v1, v2 } = montar(4), p = await abrir(vp, cel, banco), C = (n, v) => conf(`${nome}: ${n}`, v);
    const foto = async n => { if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}-${n}.png`) }); }, toca = async l => { await l.scrollIntoViewIfNeeded(); cel ? await l.tap() : await l.click(); await p.waitForTimeout(250); };
    const conversa = async v => { await p.evaluate(i => abrirConversa(i), v.id); await p.waitForTimeout(700); if(cel) await p.evaluate(() => { if(!document.getElementById("zap-painel").getClientRects().length) document.querySelector(".zt-info").click(); }); await p.waitForSelector("#zap-painel .zp-caso"); await p.waitForTimeout(500); };
    const P = p.locator("#zap-painel"), cx = n => P.locator(".zp-caso").nth(n), copias = () => p.evaluate(() => _copias.splice(0)), bt = (n, t) => cx(n).locator(".zp-acoes button", { hasText: t });
    await conversa(v1); await foto("1-painel");
    // 1 · nome e senha
    await toca(P.locator(".zp-nome").first()); C("o clique no nome copia o nome e não sai da conversa", (await copias()).join() === c1.nome && await p.evaluate(() => visao === "whatsapp" && !clienteAberto));
    C("F1517 · a senha está à vista, sem Mostrar nem Copiar", /Senha@Ficticia1/.test(await P.innerText()) && !/Mostrar|Copiar\b/.test(await P.locator(".zp-card").filter({ hasText: "Meu INSS" }).first().innerText()));
    await toca(P.locator("[data-zp-senha]")); await p.waitForTimeout(300);
    C("um clique copia a senha e registra a consulta", (await copias()).join() === "Senha@Ficticia1" && T.credencial_vis.length === 1);
    // 2 · botões do caso
    const rot = await cx(0).locator(".zp-acoes button").allInnerTexts(); C(`cada caso tem os quatro botões (${rot.length})`, rot.map(x => x.trim().split("\n")[0]).join() === "Abrir,Resumir,Ver anotações,Fazer anotação" && await P.locator(".zp-caso").count() === 3);
    C("botões inteiros, sem corte e sem um sobre o outro" + (cel ? ", com 44 px" : ""), await P.evaluate((r, cel) => [...r.querySelectorAll(".zp-caso .zp-acoes button")].every(b => { const R = b.getBoundingClientRect(); return b.scrollWidth <= b.clientWidth + 1 && R.right <= innerWidth && (!cel || R.height >= 43.5); }), cel));
    // 3 · Resumir em um clique, logo abaixo dos botões
    await toca(bt(0, "Resumir")); await p.waitForSelector("#za-txt");
    C("um clique em Resumir traz o resumo dentro do cartão do caso", p.ia() === 1 && await cx(0).locator("#za-txt").inputValue() === "Informei a nova data da perícia."); await cx(0).locator("#za-txt").scrollIntoViewIfNeeded(); await foto("2-resumo");
    C("com um resumo em andamento, os outros Resumir ficam no lugar, desligados", await bt(1, "Resumir").isDisabled());
    await toca(cx(0).locator(".zp-anot .zp-anot-bt")); await p.waitForTimeout(700);
    C("Anotar grava o resumo no caso certo", T.andamentos.at(-1).caso_id === k1.id && /^WhatsApp · manual\nInformei/.test(T.andamentos.at(-1).texto) && !await P.locator("#za-txt").count());
    // 4 · Ver anotações: os 3 últimos dias, Ver mais, sem registro do sistema
    await toca(bt(0, "Ver anotações")); await p.waitForTimeout(500); const N0 = cx(0).locator(".zp-notas"), dias = () => N0.locator(".an-dia").count();
    C(`Ver anotações abre os 3 últimos (${await dias()}) e diz que está aberto`, await dias() === 3 && await bt(0, "Ver anotações").getAttribute("aria-expanded") === "true"); await N0.scrollIntoViewIfNeeded(); await foto("3-anotacoes");
    C("a anotação recém-gravada pelo resumo aparece", /Informei a nova data/.test(await N0.innerText()) && /Tarefa aberta/.test(await N0.locator(".an-dia").first().innerText()));
    await toca(N0.locator("button", { hasText: "Ver mais" })); C(`Ver mais amplia (${await dias()})`, await dias() > 3);
    await toca(bt(0, "Ver anotações")); C("o segundo clique recolhe", !await N0.isVisible());
    // 5 · Fazer anotação: o cursor já no campo, e o que se digita resiste à mensagem que chega
    await toca(bt(1, "Fazer anotação")); const N1 = cx(1).locator(".zp-notas"), ta = N1.locator(".ae-nota");
    C("Fazer anotação abre o campo com o cursor nele", await ta.evaluate(e => e === document.activeElement));
    await ta.pressSequentially("Liguei para o cliente"); await p.evaluate(() => pintarConversa(true)); await p.waitForTimeout(200);
    C("a mensagem que chega não apaga o texto nem tira o cursor", await ta.inputValue() === "Liguei para o cliente" && await ta.evaluate(e => e === document.activeElement)); await foto("4-fazer");
    await p.evaluate(() => pintarPainelZap(zapConvs.find(x => x.id === zapAberta))); C("nem o painel redesenhado por outra ação", await ta.inputValue() === "Liguei para o cliente");
    const nA = T.andamentos.length; await toca(N1.locator("[data-pc=anotar]").filter({ visible: true }).first()); await p.waitForTimeout(800);
    C("Anotar grava uma vez, no caso certo, e a anotação entra na lista", T.andamentos.length === nA + 1 && T.andamentos.at(-1).caso_id === k2.id && /Liguei para o cliente/.test(await N1.locator(".pa-lista").innerText()) && await ta.inputValue() === "" && await p.evaluate(() => visao === "whatsapp"));
    // + Tarefa no mesmo campo
    const nT = T.andamento_tarefas.length; await toca(ta); await ta.fill("Juntar a carteira"); await toca(N1.locator(".pa-tf-op .pcl-seg button").nth(0)); await toca(N1.locator("[data-pc=pa-dia]").nth(1)); await foto("5-tarefa"); await toca(N1.locator("[data-pc=anotar]").filter({ visible: true }).last()); await p.waitForTimeout(900);
    const Z = p.locator("#zp-pz"); C("+ Tarefa grava a tarefa e ela entra em Prazos e tarefas", T.andamento_tarefas.length > nT && T.andamento_tarefas.at(-1).caso_id === k2.id && /Juntar a carteira/.test(await Z.innerText()));
    // 6 · Prazos e tarefas de todos os casos
    const lins = () => Z.locator(".tq-it").allInnerTexts(); const L = await lins();
    C(`Prazos e tarefas reúne os três casos, do mais antigo ao mais novo (${L.length})`, ["Caso 1", "Caso 2", "Caso 3"].every(x => L.some(l => l.includes(x))) && /Protocolar/.test(L[0]) && L.length === 5);
    await toca(Z.locator(".tq-it", { hasText: "Pedir o laudo" }).locator(".tq-dsc")); await p.waitForTimeout(500); const det = Z.locator(".zp-pzd");
    C("o clique abre logo abaixo do que se trata e a atribuição", await det.count() === 1 && /Pedir o laudo ao ortopedista/.test(await det.innerText()) && /Atribuída a/.test(await det.innerText()) && await det.evaluate(e => /Pedir o laudo/.test(e.previousElementSibling.innerText))); await det.scrollIntoViewIfNeeded(); await foto("6-prazos");
    await toca(Z.locator(".tq-it", { hasText: "Caso 3" }).locator(".tq-dsc")); await p.waitForTimeout(400); C("a data do To Do também abre, e uma de cada vez", await det.count() === 1 && /To Do|certidão/.test(await det.innerText())); await foto("7-todo");
    await toca(Z.locator(".tq-it", { hasText: "Pedir o laudo" }).locator(".tq-dsc")); await p.waitForTimeout(400);
    await toca(det.locator("button", { hasText: "Concluir" })); await toca(p.locator("button:text-is('Concluir')").filter({ visible: true }).last()); await p.waitForTimeout(1200); await foto("8-concluida");
    C("Concluir no detalhe conclui e a linha sai do cartão, sem sair da conversa", !/Pedir o laudo/.test(await Z.innerText()) && T.andamento_tarefas.some(t => t.caso_id === k2.id && t.concluida_em) && await p.evaluate(() => visao === "whatsapp" && !!zapAberta));
    // 7 · trocar de conversa: tudo fechado, com o cliente certo
    await conversa(v2); C("na outra conversa, o painel é o do outro cliente e as anotações começam fechadas", /Cliente Teste Dois/.test(await P.innerText()) && !await P.locator(".zp-notas:visible").count() && /Sem prazo em aberto/.test(await P.innerText()));
    C("sem rolagem de lado", await p.evaluate(() => { const e = document.getElementById("zap-painel"); return e.scrollWidth <= e.clientWidth + 1; }));
    await p.context().close();
    // 8 · permissões: no nível 1 nada se grava no caso
    const m1 = montar(1), q = await abrir(vp, cel, m1.banco); await q.evaluate(i => abrirConversa(i), m1.v1.id); await q.waitForSelector("#zap-painel .zp-caso", { state: "attached" }); await q.waitForTimeout(400);
    const r1 = await q.locator("#zap-painel .zp-caso").first().locator(".zp-acoes button").allTextContents(); C(`no nível 1 não há Resumir nem anotações (${r1.join(", ") || "sem botão"})`, !r1.some(x => /Resumir|anota/.test(x)));
    await q.context().close();
  }
  conf("sem erro na página" + (erros.length ? ": " + erros.join(" | ").slice(0, 400) : ""), !erros.length);
  console.log(`${ok.filter(Boolean).length}/${ok.length} passaram`); await nav.close(); s.close(); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error("FALHA", e); process.exit(1); });
