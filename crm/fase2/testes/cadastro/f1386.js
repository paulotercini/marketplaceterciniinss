// F1386 · anotação: componente único em todas as telas (Escritório do caso, pré-caso, painel lateral, cliente sem caso, tarefa pessoal, Unidade)
// Dados fictícios. Uso: node f1386.js   (FOTOS=pasta grava as imagens)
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
const br = n => iso(n).split("-").reverse().join("/"), dm = n => br(n).slice(0, iso(n).slice(0, 4) === iso(0).slice(0, 4) ? 5 : 10);
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "meudia_horario",
  "historico_edicoes", "qualidade_planos", "clientes", "casos", "atribuicoes"]) dados[t] = [];
const col = (id, auth_id, nome, inicial, cor, cargo, papel = "colaborador") => ({ id, auth_id, nome, inicial, cor, papel, ativo: true, cargo });
Object.assign(dados, { colaboradores: [...FIX.colaboradores, col(AMANDA, "cccccccc-cccc-cccc-cccc-cccccccccccc", "Amanda Fictícia", "A", "#f2c811", "advogado"),
  col(RECEP, AUTH_R, "Ingrid Fictícia", "I", "#8a4b9e", "recepcao"), col(ROBO, null, "Claude", "C", "#d97757", null, "assistente_ia")],
  documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento,
  config_app: [...(FIX.config_app || []), { chave: "crm_transicao", valor: JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [PAULO]: 4, [AMANDA]: 4, [RECEP]: 3 } }) }] });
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

const c1 = cli("Cliente Teste"), k1 = caso(c1, { prazo: iso(6) });
T.atribuicoes.push({ caso_id: k1.id, colaborador_id: PAULO });
// hoje: informação da Amanda pelo To Do, com o Ok do Paulo no mesmo texto
and(k1, 0, "Benefício solicitado, em análise. (000000 - protocolo). (P): Ok.", { autor_id: AMANDA, origem: "todo", criado_em: ts(0, "09:00") });
const perg = and(k1, 0, "A cliente pode comparecer em Matão?", { h: "10:00" });
const hPerg = new Date(Date.parse(perg.criado_em) - 3 * 3600e3).toISOString().slice(11, 16);
and(k1, 0, "Ela prefere Taquaritinga.", { h: "11:00", autor_id: AMANDA, responde_a: perg.id });
const nTq = and(k1, -2, "Pedir o CNIS atualizado", { h: "15:00" }), tA = tarefa(nTq, AMANDA, iso(5));
for(const [n, h, x, q] of [[-2, "16:00", "Pedi pelo Meu INSS", AMANDA], [-1, "09:00", "Certo", PAULO], [-1, "10:00", "Saiu com pendência em 2019", AMANDA], [-1, "11:00", "Vamos corrigir o vínculo", PAULO]]) and(k1, n, x, { h, autor_id: q, responde_a: nTq.id });
const nV = and(k1, -8, "Ligar para a empresa e pedir o PPP", { autor_id: AMANDA }); const tV = tarefa(nV, PAULO, iso(-3), { atribuido_por: AMANDA });
const nF = and(k1, -20, "Conferir a procuração", {}); tarefa(nF, RECEP, iso(-18), { concluida_em: ts(-19, "14:00") });
and(k1, -9, "Exigência cumprida pelo Meu INSS.", { autor_id: AMANDA });
and(k1, -10, "Conferido o portal: sem novidade", { autor_id: ROBO }); and(k1, -11, "Conferida a pasta do Drive", { autor_id: ROBO });
and(k1, -12, "Imprimir a carta. (ME): Ok, pronto. (P): Avisado. (x): isto fica", { origem: "todo" });
and(k1, -30, Array.from({ length: 26 }, (_, i) => `Linha ${i + 1} do atendimento, com o número 0000000-00.2026.4.03.0000`).join("\n"), {});
and(k1, -40, "Documentos recebidos.", {}); and(k1, -41, "Primeiro contato.", {});
// pré-caso, cliente sem caso, futura
const c2 = cli("Cliente Teste Pre"), k2 = caso(c2, { pre_caso: true, fase: "escritorio", origem_lista: "🙋 Escritório", precaso: { id: "pc_2", especie: "Aposentadoria por idade" } });
tarefa(and(k2, -1, "Pedir as carteiras de trabalho", {}), PAULO, iso(1));
const c3 = cli("Cliente Teste Sem Caso", { campos: { atendimento: [{ em: ts(-1), quem: "Amanda", autor_id: AMANDA, texto: "Perguntou sobre pensão" }] } });
const c4 = cli("Cliente Teste Futura");
T.lembretes.push({ id: "l0000000-0000-4000-8000-000000000001", cliente_id: c4.id, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: iso(340), todo_prazo: iso(30),
  detalhes: { anotacoes: [{ data: iso(-3), texto: "Segue trabalhando registrado. (P): Ok" }] }, crm: { etapa: "analisado", data_direito: iso(400) } });

const ok = [], conf = (nome, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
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

  // ── cliente sem caso, pré-caso e futura: em paralelo com o resto, por não dependerem dele ──
  const outras = (async () => {
    const p = await abrir({ width: 1440, height: 1100 }), pc = p.locator("#pcli .pa-sec");
    await painel(p, c3); await foto(p.locator("#pcli"), "sem-caso");
    conf("sem caso · a anotação do atendimento aparece, com Responder", /Perguntou sobre pensão/.test(await tx(pc)) && await pc.locator("[data-a=responder]").count() === 1);
    await pc.locator("[data-a=responder]").click(); await pc.locator(".an-campo input").fill("Orientada a trazer a certidão"); await pc.locator(".an-campo input").press("Enter"); await p.waitForTimeout(900);
    conf("sem caso · a resposta grava no atendimento e indica a anotação de origem", (T.clientes.find(c => c.id === c3.id).campos.atendimento || []).length === 2 && /resposta a \d\d\/\d\d.*Orientada a trazer/.test(await tx(pc)));
    await p.evaluate(() => fecharPainelCli()); await ficha(p, c2, k2); await p.waitForTimeout(500);
    conf("pré-caso · mesmo componente, com a tarefa em âmbar", await p.locator(".anots .an-tq.perto", { hasText: "Pedir as carteiras" }).count() >= 1); await foto(p.locator(".painel.ativo"), "precaso");
    await ficha(p, c4, null); await foto(p.locator(".painel.ativo"), "futura");
  conf("futura · mesmo componente, com o Ok do To Do como fala", /Segue trabalhando registrado\. ?P ?Ok/.test(await tx(p.locator(".un-notas .anots:visible"))));
    await p.context().close();
  })(); outras.catch(() => {});

  // ── Escritório do caso, no computador ──
  let p = await abrir({ width: 1440, height: 1100 }); await ficha(p, c1, k1);
  const db = p.locator(".db-desp .anots"), lidas = q => T.andamentos_lidos.filter(l => l.colaborador_id === q).map(l => T.andamentos.find(a => a.id === l.andamento_id).texto).sort().join("|");
  // F1387 · selo Nova: fala de colega dos últimos 7 dias, ainda não lida; a exibição grava a leitura uma vez
  conf("nova · na resposta da colega de hoje e na da tarefa; não na vencida, de 8 dias atrás", (await db.locator(":scope>.an-nota").evaluateAll(l => l.slice(0, 3).map(e => !!e.querySelector(".an-selo.an-nv")))).join() === "true,true,false");
  await p.waitForTimeout(400); conf("nova · a exibição grava a leitura das falas da colega, e apenas delas", lidas(PAULO) === "Ela prefere Taquaritinga.|Pedi pelo Meu INSS|Saiu com pendência em 2019");
  await p.evaluate(() => repintarFicha()); await p.waitForTimeout(400);
  conf("nova · o redesenho da tela mantém o selo e não grava de novo", await db.locator(".an-selo.an-nv").count() === 2 && T.andamentos_lidos.filter(l => l.colaborador_id === PAULO).length === 3);
  await foto(p.locator(".db-desp"), "caso");
  conf("caso · ordem decrescente de data, com a tarefa no dia em que foi escrita (F1387)", (await db.locator(":scope>.an-nota").evaluateAll(l => l.map(e => e.dataset.dia + (e.querySelector(".an-tq") ? "T" : "")))).join() === [iso(0), iso(-2) + "T", iso(-8) + "T"].join());
  conf("caso · o dia que tem apenas a tarefa não repete o Responder no rodapé, e o ⋯ é um só", await cor(p, tV).evaluate(e => { const d = e.closest(".an-dia"); return !d.querySelector(":scope>.an-lks") && d.querySelectorAll(".an-mais").length === 1; }) && (t => /Abrir.*Copiar/.test(t) && !/Tarefa/.test(t))((await cor(p, tV).locator(".tl-mais-it").allTextContents()).join()));
  conf("caso · Ver mais avisa a tarefa aberta que está nos dias recolhidos", await p.evaluate(() => { const [ch, x] = [..._AN].find(([c]) => c.startsWith("caso-")), d = x.o.dias; x.o.dias = 1; anPintar(ch); const t = document.querySelector(".db-desp [data-a=anteriores]").textContent; x.o.dias = d; anPintar(ch); return / · 2 tarefas abertas/.test(t); }));
  conf("caso · cor pelo prazo: 5 dias em verde e vencida em vermelho", await cor(p, tA).evaluate(e => e.classList.contains("ok")) && await cor(p, tV).evaluate(e => e.classList.contains("venc")));
  conf("caso · o texto da tarefa aparece uma única vez", (await tx(db)).split("Pedir o CNIS atualizado").length === 2);
  conf("caso · Atribuído a, Concluir em e os botões", /Tarefa aberta/.test(await tx(cor(p, tA))) && new RegExp(`Atribuído a: A Alterar · Concluir em ${dm(5)}`).test(await tx(cor(p, tA))) && /Responder Concluir$/.test(await tx(cor(p, tA))));
  conf("caso · acima de 3 respostas, a mais antiga recolhe", await cor(p, tA).locator(".an-r:visible").count() === 3 && /Ver 1 resposta anterior/.test(await tx(cor(p, tA))));
  const hj = db.locator(".an-dia").first();
  conf("caso · hoje: a data uma vez, a anotação mais nova no alto e cada resposta sob a sua: P, A, A, P (F1427)", await tx(hj.locator(".an-cab")) === "Hoje" && (await hj.locator(".an-avf").allInnerTexts()).join("") === "PAAP");
  conf("caso · a resposta do dia e o Ok ficam recuados sob a anotação", (await hj.locator(".an-txt").evaluateAll(l => l.map(e => getComputedStyle(e).marginLeft))).join() === "0px,24px,0px,24px");
  conf("caso · a hora à vista em cada fala e na dica do avatar (F1427)", (await hj.locator(".an-avf").evaluateAll(l => l.map(e => e.title).join("|"))).includes(hPerg.replace(":", "h")) && (await hj.locator(".an-hora").allInnerTexts()).includes(hPerg) && await hj.locator(".an-hora").count() >= 3);
  conf("caso · Ok disponível quando a última fala é de outra pessoa", await hj.locator("[data-a=ok]").count() === 1);
  conf("caso · registros automáticos seguidos em uma linha", (await db.locator(":scope>.an-autos").count()) === 1 || /Ver mais/.test(await tx(db)));
  await db.locator("[data-a=anteriores]").click(); await p.waitForTimeout(300);
  conf("caso · Ver mais abre os outros dias e agrupa os registros automáticos", /2 registros automáticos/.test(await tx(db)) && await db.locator("[data-a=recolher]").count() === 1);
  const me = db.locator(".an-dia", { hasText: "Imprimir a carta" });
  conf("caso · (ME) abre fala e (x) permanece no texto", (await me.locator(".an-avf").allInnerTexts()).join() === "P,ME,P" && /\(x\): isto fica/.test(await tx(me)));
  const lg = db.locator(".an-dia", { hasText: "Linha 1 do" });
  conf("caso · texto longo recolhe em 20 linhas com Ver tudo", await lg.locator("[data-a=tudo]").isVisible()); await lg.locator("[data-a=tudo]").click();
  conf("caso · Ver tudo abre o texto inteiro", await lg.locator(".an-txt").evaluate(e => e.scrollHeight <= e.clientHeight + 1));
  await lg.locator("[data-a=tudo]").click();
  conf("caso · texto de 14 linhas aparece inteiro, sem Ver tudo", await lg.locator(".an-txt").evaluate(e => { const t = [...e.childNodes]; e.textContent = Array(14).fill("Linha comum").join("\n"); anMedir(e.parentElement);
    const ok = e.classList.contains("an-cl") && e.nextElementSibling.hidden && e.scrollHeight <= e.clientHeight + 1; e.replaceChildren(...t); anMedir(e.parentElement); return ok; }));
  const ht = db.locator(".an-hist");
  conf("caso · a concluída é uma linha cinza com a data", new RegExp(`Tarefa de Ingrid concluída em ${dm(-19)}`).test(await tx(ht.locator("summary")))); await ht.locator("summary").click(); await p.waitForTimeout(300);
  conf("caso · o clique abre o histórico", /Paulo criou, para Ingrid/.test(await tx(ht))); await foto(p.locator(".db-desp"), "caso-aberto");
  await db.locator("[data-a=recolher]").click();
  // Ok em um toque
  await db.locator(".an-dia").first().locator("[data-a=ok]").click(); await p.waitForTimeout(900);
  const okA = T.andamentos.find(a => a.texto === "Ok" && a.autor_id === PAULO);
  conf("caso · Ok grava a resposta ligada à anotação e o Ok some do bloco", !!okA && !!okA.responde_a && await db.locator(".an-dia").first().locator("[data-a=ok]").count() === 0);
  // responder na tarefa com Enter, sem perder o texto no redesenho
  await cor(p, tA).locator("[data-a=responder]").click(); await cor(p, tA).locator(".an-campo input").fill("Vínculo corrigido");
  await foto(cor(p, tA), "responder"); await p.evaluate(() => repintarFicha()); await p.waitForTimeout(500);
  conf("caso · o texto digitado sobrevive ao redesenho da tela", await cor(p, tA).locator(".an-campo input").inputValue() === "Vínculo corrigido");
  await cor(p, tA).locator(".an-campo input").press("Enter"); await p.waitForTimeout(900);
  const rA = T.andamentos.filter(a => a.texto === "Vínculo corrigido");
  conf("caso · Enter envia a resposta uma vez, na conversa da tarefa", rA.length === 1 && rA[0].responde_a === nTq.id && /Vínculo corrigido/.test(await tx(cor(p, tA).locator(".an-conv"))));
  // reagendar
  await cor(p, tV).locator("[data-a=reagendar]").click(); await foto(cor(p, tV), "reagendar"); await cor(p, tV).locator("[data-a=data]", { hasText: "Amanhã" }).click(); await p.waitForTimeout(1200);
  const am = await p.evaluate(() => maisDias(1));
  conf("caso · Reagendar grava a data e a cor segue a distância", T.andamento_tarefas.find(t => t.id === tV.id).lembrar_em === am && await cor(p, tV).evaluate((e, c) => e.classList.contains(c), am <= iso(2) ? "perto" : "ok"));   // Amanhã = próximo dia útil: na véspera de feriado passa de 2 dias e fica verde
  // ⋯: editar e apagar apenas para o autor
  const itens = async n => (await n.locator(".an-mais").first().locator(".tl-mais-it").evaluateAll(l => l.map(e => e.textContent.trim())));
  const minhaN = db.locator(".an-fl", { hasText: "pode comparecer em Matão" }), dela = db.locator(".an-fl", { hasText: "Benefício solicitado" });
  conf("caso · ⋯ da minha anotação tem Editar e Apagar; a de outra pessoa, não", (await itens(minhaN)).join().includes("Editar,Apagar") && !/Editar|Apagar/.test((await itens(dela)).join()));
  await minhaN.locator(".an-mais summary").click(); await p.waitForTimeout(300); await foto(p.locator(".db-desp"), "menu");
  conf("caso · o menu ⋯ abre inteiro à vista", await minhaN.locator(".tl-mais-menu").evaluate(e => { const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + 20, r.top + 20), y = document.elementFromPoint(r.left + 20, r.bottom - 20); return e.contains(x) && e.contains(y); }));
  await p.keyboard.press("Escape"); await p.mouse.click(5, 5);
  // F1521 · Responder com Atribuir a: a resposta grava e a tarefa passa também a quem foi marcado (Paulo segue marcado)
  await cor(p, tV).locator("[data-a=responder]").click(); await cor(p, tV).locator(".an-campo input").fill("Trazer a CTPS física");
  conf("caso · o Responder da tarefa tem Atribuir a (F1521)", await cor(p, tV).locator(".an-rq [data-a=rq]").count() >= 3);
  for(const q of [PAULO, AMANDA]) await cor(p, tV).locator(`.an-rq [data-p="${q}"]`).click();
  await cor(p, tV).locator("[data-a=enviar]").click(); await p.waitForTimeout(1500);
  conf("caso · Enviar grava a resposta e atribui a Amanda a mesma tarefa, sem tarefa nova", T.andamentos.some(a => a.texto === "Trazer a CTPS física" && a.responde_a === nV.id)
    && T.andamento_tarefas.filter(t => t.andamento_id === nV.id && !t.concluida_em).map(t => t.colaborador_id).sort().join() === [PAULO, AMANDA].sort().join());
  // concluir
  await cor(p, tV).locator("[data-a=concluir]").click(); await p.waitForTimeout(500);
  if(await p.locator("#modal .adr-primario, #modal .forte").count()) await p.locator("#modal button", { hasText: /^Concluir$/ }).click(); await p.waitForTimeout(1200);
  conf("caso · Concluir encerra a tarefa e o cartão vira a linha cinza", !!T.andamento_tarefas.find(t => t.id === tV.id).concluida_em && await cor(p, tV).count() === 0);

  // ── painel lateral ──
  await painel(p, c1); const pc = p.locator("#pcli .pa-sec"); await foto(p.locator("#pcli"), "painel");
  conf("painel · Anotações uma única vez, com a conta de tarefas", (await tx(pc.locator("h3"))) === "Anotações 1 tarefa aberta");
  conf("painel · Escrever em uma linha com Anotar ao lado; + Tarefa aparece ao clicar", await pc.locator(".an-esc").evaluate(e => { const a = e.querySelector("textarea").getBoundingClientRect(), b = e.querySelector("button").getBoundingClientRect(); return e.offsetHeight <= 52 && Math.abs(a.top + a.height / 2 - b.top - b.height / 2) < 4; }) && await pc.locator("[data-pc=pa-modo]").count() === 0 && !(await pc.locator(".pa-tf-op").isVisible()));
  conf("painel · mesmo cartão do caso", await pc.locator(`.an-tq[data-t="${tA.id}"] .an-conv`).count() === 1 && (await tx(pc)).split("Pedir o CNIS atualizado").length === 2);
  await pc.locator("textarea.ae-nota").click(); await pc.locator("textarea.ae-nota").pressSequentially("a"); conf("painel · a primeira letra abre o card de Atribuir a e Prazo (F1427)", await pc.locator(".pa-tf-op").isVisible()); await pc.locator("textarea.ae-nota").fill("");
  await pc.locator("textarea.ae-nota").fill("Cliente trouxe os holerites"); await pc.locator("[data-pc=anotar]").click(); await p.waitForTimeout(1000);
  conf("painel · a anotação nova entra em Hoje", T.andamentos.some(a => a.texto === "Cliente trouxe os holerites") && /Cliente trouxe os holerites/.test(await tx(pc.locator(".an-dia").first())));
  // F1427 · o Responder tem apenas Enviar: a tarefa nasce no Anotar
  await cor(p, tA).locator("[data-a=responder]").click();
  conf("painel · o Responder da tarefa tem Enviar e não tem + Tarefa (F1427)", await cor(p, tA).locator("[data-a=enviar]").count() === 1 && await cor(p, tA).locator("[data-a=mais-tarefa]").count() === 0);
  // a tarefa para a recepção nasce no Anotar, pelo card
  await pc.locator("textarea.ae-nota").fill("Imprimir a guia"); await pc.locator(`[data-pc=pa-quem][data-id="${RECEP}"]`).click(); await pc.locator("[data-pc=anotar]").click(); await p.waitForTimeout(1200);
  conf("painel · Anotar com Atribuir a cria a tarefa da recepção", T.andamento_tarefas.some(t => t.colaborador_id === RECEP && !t.concluida_em && (T.andamentos.find(a => a.id === t.andamento_id) || {}).texto === "Imprimir a guia"));

  await p.context().close();

  // ── celular ──
  p = await abrir({ width: 390, height: 844 }, true); await painel(p, c1); conf("nova · na abertura seguinte, a anotação lida não tem selo", await p.locator("#pcli .anots .an-selo.an-nv").count() === 0); await foto(p.locator("#pcli"), "celular");
  conf("celular · nada sai da largura da tela", await p.evaluate(() => { const L = innerWidth; return [...document.querySelectorAll("#pcli .anots *, #pcli .an-esc *")].every(e => !e.offsetParent || e.closest(".tl-mais-menu,.sr-only") || e.getBoundingClientRect().right <= L + 1); }));
  conf("celular · botões com 44 px", await p.evaluate(() => [...document.querySelectorAll("#pcli .anots button, #pcli .an-esc button, #pcli .anots summary")].filter(e => e.offsetParent && !e.closest(".tl-mais-menu")).every(e => e.getBoundingClientRect().height >= 43.5)));
  await cor(p, tA).locator("[data-a=responder]").click(); await foto(cor(p, tA), "celular-responder"); await p.context().close();

  // ── recepção ──
  p = await abrir({ width: 1440, height: 1000 }, false, AUTH_R); await painel(p, c1); await p.waitForTimeout(400); conf("nova · a leitura é de cada um: a recepção ainda tem as dela", await p.locator("#pcli .anots .an-selo.an-nv").count() >= 2 && !!lidas(RECEP)); await foto(p.locator("#pcli"), "recepcao");
  conf("recepção · Reagendar disponível; Concluir apenas na tarefa dela", await cor(p, tA).locator("[data-a=reagendar]").isVisible() && await cor(p, tA).locator("[data-a=concluir]").count() === 0 && await p.locator("#pcli .an-tq", { hasText: "Imprimir a guia" }).locator("[data-a=concluir]").isVisible());
  await cor(p, tA).locator("[data-a=reagendar]").click(); await cor(p, tA).locator("[data-a=data]", { hasText: "+7" }).click(); await p.waitForTimeout(1200);
  conf("recepção · a nova data é gravada", T.andamento_tarefas.find(t => t.id === tA.id).lembrar_em === await p.evaluate(() => maisDias(7)));

  await outras;
  conf("nenhum erro na página", !erros.length); if(erros.length) console.log(erros);
  console.log(`${ok.filter(Boolean).length}/${ok.length} passaram`); await nav.close(); s.close(); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(String(e).slice(0, 1500)); process.exit(1); });
