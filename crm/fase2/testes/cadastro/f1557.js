// F1557 · várias tarefas por caso (modelo aprovado pelo Paulo em 29.12.2026): cartão com Responder e Concluir dentro, pergunta "tarefa nova ou uma destas?",
// consequência antes do clique, prazo fatal com segundo clique e recepção. Dados fictícios. Uso: node f1557.js   (FOTOS=pasta grava as imagens)
// sete partes ao mesmo tempo, cada uma com o seu banco: computador, celular, recepção, outras portas, revisão, falhas e o que as outras telas conservam
if (!process.env.PARTE) {
  const { spawn } = require("child_process");
  Promise.all(["pc", "cel", "rec", "por", "rev", "fal", "out"].map(x => new Promise(r => { let s = ""; const f = spawn(process.execPath, [__filename], { env: { ...process.env, PARTE: x } });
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
  config_app: [...(FIX.config_app || []).filter(x => x.chave !== "todo_transicao_ate"), { chave: "todo_transicao_ate", valor: "2000-01-01" }, { chave: "crm_transicao", valor: JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [PAULO]: 4, [AMANDA]: 4, [RECEP]: 3 } }) }] });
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

const c1 = cli("Cliente Teste"), k1 = caso(c1, { prazo: iso(6), origem_lista: "🗓 Tarefas com Prazo" });
const nA = and(k1, -2, "Pedir o CNIS atualizado", { h: "15:00" }), tA = tarefa(nA, AMANDA, iso(5), { oque: "Pedir o CNIS atualizado" });
for (const [n, h, x, q] of [[-2, "16:00", "Pedi pelo Meu INSS", AMANDA], [-1, "09:00", "Saiu com pendência em 2019", AMANDA]]) and(k1, n, x, { h, autor_id: q, responde_a: nA.id });
const nB = and(k1, -2, "Falei com o cliente ontem. Ligar para a empresa e solicitar o PPP. Ele aguarda.", { autor_id: AMANDA }), tB = tarefa(nB, PAULO, iso(-3), { atribuido_por: AMANDA });
const nF = and(k1, -2, `⏰ [PRAZO ${pto(6)}] Manifestar sobre o laudo`), tF = tarefa(nF, PAULO, iso(6), { natureza: "fatal" });
const nR = and(k1, -1, "Digitalizar a carteira de trabalho"), tR = tarefa(nR, RECEP, iso(3), { oque: "Digitalizar a carteira de trabalho" });
const c2 = cli("Cliente Teste Dois"), k2 = caso(c2, {}); and(k2, -1, "Primeiro contato.");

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
  const tab = {};
  for (const cel of PARTE === "pc" ? [false] : PARTE === "cel" ? [true] : []) {
    const P = (cel ? "cel" : "pc") + " · ", p = await abrir(cel ? { width: 390, height: 844 } : { width: 1440, height: 1100 }, cel);
    conf(P + "o modelo novo está ligado", await p.evaluate(() => modeloTf()));
    await ficha(p, c1, k1); await espera(p);
    // ── o cartão ──
    const a = card(p, tA), txA = await tx(a); await foto(a, (cel ? "cel" : "pc") + "-cartao");
    conf(P + "cartão: nome, conversa da mais nova à original, depois Atribuído a e Responder", /Pedir o CNIS atualizado.*pendência em 2019.*Pedi pelo Meu INSS.*Pedir o CNIS atualizado.*Atribuído a:.*Responder$/.test(txA));
    conf(P + "cartão: Concluir, Reagendar e Alterar não ficam à vista", !/Concluir\b(?! em)|Reagendar|Alterar/.test(txA));
    conf(P + "sem nome gravado, a providência do texto dá o nome", /^Venceu há 3 dias.*Ligar para a empresa e solicitar o PPP/.test(await tx(card(p, tB))));
    conf(P + "prazo fatal à parte", /^Prazo fatal/.test(await tx(card(p, tF))));
    // ── Responder: um formulário por vez, o texto não se perde ──
    await bt(a, "Responder").click(); await a.locator(".tm-form textarea").fill("Rascunho da resposta");
    conf(P + "Responder abre texto, microfone, pessoa, data, Concluir à esquerda e Enviar", await a.evaluate(e => { const x = s => e.querySelector(s).getBoundingClientRect(); return !!e.querySelector(".an-mic") && x("[data-a=tm-concluir]").left < x("[data-a=tm-cancelar]").left && x("[data-a=tm-cancelar]").left < x("[data-a=tm-enviar]").left; }));
    await foto(a, (cel ? "cel" : "pc") + "-responder");
    await bt(card(p, tB), "Responder").click();
    conf(P + "um formulário por vez", await p.locator(".tm-form:visible").count() === 1 && /Resposta não enviada: Rascunho da resposta/.test(await tx(card(p, tA))));
    await p.keyboard.press("Escape"); conf(P + "Esc fecha", await p.locator(".tm-form:visible").count() === 0);
    await bt(card(p, tA), "Responder").click(); conf(P + "o rascunho volta", await card(p, tA).locator("textarea").inputValue() === "Rascunho da resposta");
    await card(p, tA).locator(`[data-a=tm-dia]`).nth(1).click();
    conf(P + "nova data: a frase diz o que muda e o que não muda, e o Concluir sai", /A tarefa muda: de .* para .*As outras 2 tarefas e o prazo fatal não mudam\./.test(await tx(card(p, tA).locator(".tm-fr"))) && await card(p, tA).locator("[data-a=tm-concluir]").count() === 0);
    await card(p, tA).locator(`[data-a=tm-dia]`).nth(1).click();
    await card(p, tA).locator("textarea").fill(""); await bt(card(p, tA), "Enviar").click();
    conf(P + "Enviar vazio pede a resposta", /Escreva a resposta ou mude a pessoa ou a data\./.test(await tx(card(p, tA).locator(".tm-fr"))));
    const nAnd = T.andamentos.length; await card(p, tA).locator("textarea").fill(P + "Protocolo aberto"); await card(p, tA).locator("textarea").press("Enter"); await espera(p);
    const rs = T.andamentos.at(-1);
    conf(P + "Enter envia: resposta ligada à tarefa, que segue aberta, com a mesma pessoa e data", T.andamentos.length === nAnd + 1 && rs.responde_a === nA.id && !viva(tA).concluida_em && viva(tA).lembrar_em === iso(5) && viva(tA).colaborador_id === AMANDA);
    conf(P + "a resposta nova vem no alto da conversa", (await tx(card(p, tA).locator(".an-conv"))).indexOf("Protocolo aberto") < (await tx(card(p, tA).locator(".an-conv"))).indexOf("pendência em 2019"));
    // mudar a pessoa: quem entra antes de quem sai, e Desfazer
    await bt(card(p, tR), "Responder").click(); await card(p, tR).locator(`[data-a=tm-quem][data-id="${AMANDA}"]`).click();
    conf(P + "troca de pessoa: a frase nomeia quem sai e quem entra", /passa de Ingrid para Amanda/.test(await tx(card(p, tR).locator(".tm-fr"))));
    await bt(card(p, tR), "Enviar").click(); await espera(p);
    const doR = () => linhas().filter(x => x.andamento_id === nR.id && !x.concluida_em).map(x => x.colaborador_id).join();
    conf(P + "a tarefa passa para a nova pessoa", doR() === AMANDA);
    await p.getByText("Desfazer", { exact: true }).last().click(); await espera(p); conf(P + "Desfazer devolve a pessoa", doR() === RECEP);
    // ── F1588 · a data em dois cliques: abre apenas o calendário e grava na escolha ──
    const dt = t => card(p, t).locator("[data-a=tm-data].an-pz"), nT = T.andamentos.length;
    await dt(tA).click(); await card(p, tA).locator(".tm-dt .mcal").waitFor();
    conf(P + "a data abre apenas o calendário, sem Responder nem Atribuído a", await card(p, tA).locator(".tm-form, .tm-dt .pcl-seg").count() === 0 && await card(p, tA).locator("[data-a=tm-dia-ja]").count() >= 2);
    conf(P + "avisa que a tarefa que vence antes é outra", /A tarefa de .* é outra: Ligar para a empresa e solicitar o PPP\./.test(await tx(card(p, tA).locator(".tm-dt .tm-fr")))); await foto(card(p, tA), (cel ? "cel" : "pc") + "-data");
    conf(P + "o calendário cabe no cartão", await card(p, tA).evaluate(e => e.scrollWidth <= e.clientWidth + 1 && [...e.querySelectorAll(".tm-dt button")].every(b => b.getBoundingClientRect().right <= e.getBoundingClientRect().right + 1)));
    await p.keyboard.press("Escape"); conf(P + "Esc fecha o calendário", await p.locator(".tm-dt:visible").count() === 0 && await card(p, tA).count() === 1);
    await dt(tA).click(); await card(p, tA).locator("[data-a=tm-dia-ja]").nth(1).click(); await espera(p);
    conf(P + "o dia escolhido grava na hora: mesma pessoa, sem anotação", viva(tA).lembrar_em === amanhaUtil && viva(tA).colaborador_id === AMANDA && T.andamentos.length === nT && await p.locator(".tm-dt:visible").count() === 0, viva(tA).lembrar_em);
    await p.getByText("Desfazer", { exact: true }).last().click(); await espera(p); conf(P + "Desfazer devolve a data", viva(tA).lembrar_em === iso(5));
    await dt(tA).click(); await card(p, tA).locator(".tm-dt .mcal-g button.sel").click(); await espera(p);
    conf(P + "a mesma data não grava e explica", viva(tA).lembrar_em === iso(5) && await p.getByText(/Esta tarefa já está para .*é outra: Ligar para a empresa/).count() > 0);
    await dt(tA).click(); await card(p, tA).locator("[data-outra]").click(); await card(p, tB).locator(".tm-dt .mcal").waitFor();
    conf(P + "Mudar a data dela abre o calendário da outra tarefa", await p.locator(".tm-dt:visible").count() === 1); await dt(tB).click(); conf(P + "o segundo clique na data fecha", await p.locator(".tm-dt:visible").count() === 0);
    if (!cel) { await dt(tF).click(); await card(p, tF).locator("[data-a=tm-dia-ja]").nth(1).click();
      conf(P + "prazo fatal: a data nova ainda pede Confirmar", viva(tF).lembrar_em === iso(6) && await bt(card(p, tF), "Confirmar").count() === 1); await bt(card(p, tF), "Cancelar").click(); }
    // ── Concluir ──
    if (!cel) {
      await bt(card(p, tB), "Responder").click(); await card(p, tB).locator("textarea").fill("PPP recebido"); await bt(card(p, tB), "Concluir").click(); await espera(p);
      conf(P + "Concluir encerra apenas a tarefa tocada, com a resposta", !!viva(tB).concluida_em && !viva(tA).concluida_em && !viva(tF).concluida_em && T.andamentos.some(x => /PPP recebido/.test(x.texto) && x.responde_a === nB.id));
      const h = p.locator(".anots details.an-hist:visible", { hasText: "Ligar para a empresa e solicitar o PPP" }).first(); await h.locator("summary").click(); await foto(h, "concluida");
      conf(P + "a concluída abre a conversa, com Reabrir", /PPP recebido/.test(await tx(h)) && await bt(h, "Reabrir").count() === 1);
      await bt(h, "Reabrir").click(); await espera(p); conf(P + "Reabrir devolve a tarefa", !viva(tB).concluida_em && await card(p, tB).count() === 1);
      // prazo fatal: segundo clique
      const f = card(p, tF); await bt(f, "Responder").click(); await f.locator("textarea").fill("Manifestação protocolada"); await bt(f, "Concluir").click();
      conf(P + "prazo fatal: o primeiro clique pede a data do cumprimento", !viva(tF).concluida_em && /foi cumprido\?/.test(await tx(f.locator(".tm-fr"))) && await f.locator(".tm-cumpr").inputValue() === iso(0)); await foto(f, "fatal-concluir");
      await bt(f, "Cancelar").click(); await bt(card(p, tF), "Responder").click(); await card(p, tF).locator("[data-a=tm-cal]").click(); await card(p, tF).locator(".mcal").waitFor(); await foto(card(p, tF), "calendario");
      await p.evaluate(([id, d]) => { tmR(id).data = d; const tq = document.querySelector(`.tm-tq[data-t="${id}"]`), k = D.casoPorId.get(tq.dataset.caso); tmFopPintar(tq, k, tmDoCaso(k.id, id)); }, [tF.id, iso(9)]);
      await bt(card(p, tF), "Enviar").click(); conf(P + "prazo fatal: alterar exige Confirmar", viva(tF).lembrar_em === iso(6) && await bt(card(p, tF), "Confirmar").count() === 1);
      await bt(card(p, tF), "Confirmar").click(); await espera(p);
      conf(P + "prazo fatal alterado na tarefa, no carimbo e no caso", viva(tF).lembrar_em === iso(9) && T.andamentos.find(x => x.id === nF.id).texto.includes(`[PRAZO ${pto(9)}]`) && T.casos.find(x => x.id === k1.id).prazo === iso(9), [viva(tF).lembrar_em, T.andamentos.find(x => x.id === nF.id).texto, T.casos.find(x => x.id === k1.id).prazo].join(" | "));
      await p.getByText("Desfazer", { exact: true }).last().click(); await espera(p);
      conf(P + "Desfazer devolve os três", viva(tF).lembrar_em === iso(6) && T.andamentos.find(x => x.id === nF.id).texto.includes(`[PRAZO ${pto(6)}]`) && T.casos.find(x => x.id === k1.id).prazo === iso(6));
      // renomear pelo ⋯
      await card(p, tB).locator("summary").first().click(); await bt(card(p, tB), "Renomear").or(card(p, tB).getByRole("menuitem", { name: "Renomear" })).first().click(); await p.locator("[data-pcm=oque]").fill("Cobrar o PPP da empresa"); await p.locator("[data-pcm=oque]").press("Enter"); await espera(p);
      conf(P + "Renomear grava o nome, sem tocar o título da ponte", viva(tB).oque === "Cobrar o PPP da empresa" && !viva(tB).titulo && /Cobrar o PPP da empresa/.test(await tx(card(p, tB))));
    }
    // ── Anotar ──
    const c = cx(p);
    conf(P + "o quadro fechado traz apenas o campo", !await c.locator(".tm-op").isVisible());
    await c.locator("#and-texto").click(); await c.locator(".tm-op").waitFor().catch(() => {}); conf(P + "o clique abre pessoa, data e prazo fatal", await c.locator(".tm-op").isVisible() && /Atribuído a:.*Concluir em:.*Prazo fatal/s.test(await tx(c.locator(".tm-op"))), await tx(c.locator(".tm-op")));
    await poe(p, "Cliente informou novo endereço."); conf(P + "apenas texto: anotação", await frase(p) === "Apenas anotação.");
    await poe(p, `Solicitar a certidão até ${dm(4)}`); conf(P + "a data do texto apenas sugere", /Usar a data do texto/.test(await tx(c.locator(".tm-din"))) && await frase(p) === "Apenas anotação.");
    await c.locator(`.tm-op [data-pc=pa-quem][data-id="${AMANDA}"]`).click();
    conf(P + "o clique na opção não fecha o quadro", await c.locator(".tm-op").isVisible());
    conf(P + "com tarefa aberta, pergunta, sem opção marcada", /É uma tarefa nova ou é sobre uma destas\?/.test(await tx(c.locator(".tm-perg"))) && await c.locator(".tm-alvo.on").count() === 0 && await c.locator(".tm-alvo").count() === 4 && await frase(p) === "Escolha: tarefa nova ou uma das abertas.");
    await foto(c, (cel ? "cel" : "pc") + "-pergunta");
    if (cel) conf(P + "as opções rolam dentro do quadro, sem cobrir a tela", await c.locator(".tm-op").evaluate(e => e.getBoundingClientRect().height <= innerHeight * .4 + 1 && getComputedStyle(e).overflowY === "auto"));
    const n0 = linhas().length, a0 = T.andamentos.length; await bt(c, "Anotar").click(); await espera(p); conf(P + "sem a escolha, nada grava e o texto continua", linhas().length === n0 && T.andamentos.length === a0 && /certidão/.test(await c.locator("#and-texto").inputValue()));
    await c.locator(".tm-alvo", { hasText: "Tarefa nova" }).click();
    conf(P + "tarefa nova: a frase traz nome, pessoa, data e o que não muda", /^Nova tarefa: Solicitar a certidão\. Amanda, até .*As outras 3 tarefas e o prazo fatal não mudam\.$|^Nova tarefa: Solicitar a certidão\. Amanda, até .* não mudam\.$/.test(await frase(p)));
    await foto(c, (cel ? "cel" : "pc") + "-nova");
    await bt(c, "Anotar").click(); await espera(p); const nv = linhas().at(-1);
    conf(P + "cria uma tarefa, com o nome, e nenhuma outra é concluída", linhas().length === n0 + 1 && nv.oque === "Solicitar a certidão" && nv.colaborador_id === AMANDA && [tA, tB, tF, tR].every(t => !viva(t).concluida_em));
    conf(P + "gravou: o campo fica vazio e sem escolha", await cx(p).locator("#and-texto").inputValue() === "" && await cx(p).locator(".tm-op .on").count() === 0);
    // sobre uma das abertas
    const n1 = linhas().length; await poe(p, "Nova consulta marcada."); await cx(p).locator(".tm-op [data-pc=pa-dia]").nth(1).click(); await cx(p).locator(".tm-alvo", { hasText: "Digitalizar" }).click();
    conf(P + "uma das abertas: nenhuma tarefa nova é criada", /^Muda esta mesma tarefa\. Digitalizar a carteira de trabalho: de .* para .*Nenhuma tarefa nova é criada\.$/.test(await frase(p)));
    await bt(cx(p), "Anotar").click(); await espera(p);
    conf(P + "a data muda apenas na tarefa escolhida, e o texto é resposta dela", linhas().length === n1 && viva(tR).lembrar_em !== iso(3) && viva(tA).lembrar_em === iso(5) && T.andamentos.at(-1).responde_a === nR.id);
    await p.getByText("Desfazer", { exact: true }).last().click(); await espera(p); conf(P + "Desfazer devolve a data", viva(tR).lembrar_em === iso(3));
    // prazo fatal novo: segundo clique
    if (!cel) {
      const n2 = linhas().length; await poe(p, "Apresentar o recurso inominado"); await cx(p).locator("[data-pc=pa-fatal]").click(); await cx(p).locator(".tm-op [data-pc=pa-dia]").nth(1).click(); await bt(cx(p), "Anotar").click(); await espera(p);
      conf(P + "prazo fatal novo pede Confirmar, com o dia da semana", linhas().length === n2 && /Criar este prazo fatal\?.*(feira|sábado|domingo).*Clique em Confirmar/.test(await frase(p)) && await bt(cx(p), "Confirmar").count() === 1); await foto(cx(p), "fatal-novo");
      await cx(p).locator("#and-texto").fill(""); await cx(p).locator("[data-pc=pa-fatal]").click(); await cx(p).locator(".tm-op [data-pc=pa-dia]").nth(1).click();
    }
    // caso sem tarefa: apenas a pessoa vai para hoje, sem pergunta
    await ficha(p, c2, k2); await espera(p); await poe(p, "Conferir o extrato"); await cx(p).locator(`.tm-op [data-pc=pa-quem][data-id="${AMANDA}"]`).click();
    if (!cel) conf(P + "sem tarefa aberta, não há pergunta; apenas a pessoa vale hoje (amanhã após as 20h)", await cx(p).locator(".tm-perg").count() === 0 && /Nova tarefa: Conferir o extrato\. Amanda, até/.test(await frase(p)));
    conf(P + "sem rolagem lateral", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    // painel lateral da tarefa e do cliente
    if (!cel) {
      await painel(p, c1); const pc = p.locator("#pcli"); await foto(pc, "painel"); conf(P + "o painel lateral usa o mesmo cartão", await pc.locator(".tm-tq").count() >= 4 && await pc.locator(".tm-op").count() === 1);
      await pc.locator(`.tm-tq[data-t="${tA.id}"] .tl-mais summary`).first().click(); await pc.locator(`.tm-tq[data-t="${tA.id}"] [data-a=tq-abrir]`).click(); await espera(p); await foto(pc, "painel-tarefa");
      conf(P + "Abrir mostra a tarefa no mesmo cartão", await pc.locator(".tm-tq").count() === 1 && await bt(pc, "Responder").count() === 1);
      await bt(pc, "Responder").click(); conf(P + "e responde ali", await pc.locator(".tm-form textarea").isVisible());
    }
    await p.context().close();
  }
  // ── recepção ──
  if (PARTE === "rec") { const p = await abrir({ width: 1440, height: 1100 }, false, AUTH_R), P = "recepção · "; await ficha(p, c1, k1); await espera(p);
    await bt(card(p, tA), "Responder").click(); conf(P + "não conclui tarefa de outra pessoa", await card(p, tA).locator("[data-a=tm-concluir]").count() === 0 && /Enviar grava a resposta\. A tarefa continua aberta\./.test(await tx(card(p, tA).locator(".tm-fr"))));
    await bt(card(p, tR), "Responder").click(); conf(P + "conclui a que é dela", await card(p, tR).locator("[data-a=tm-concluir]").count() === 1);
    await card(p, tR).locator(`[data-a=tm-quem][data-id="${AMANDA}"]`).click(); conf(P + "ao passar para advogado, a tarefa vai para hoje", /Da recepção para advogado, a tarefa vai para hoje/.test(await tx(card(p, tR).locator(".tm-fr"))));
    await bt(card(p, tF), "Responder").click(); conf(P + "prazo fatal: apenas a resposta", await card(p, tF).locator("[data-a=tm-concluir],[data-a=tm-dia],[data-a=tm-quem]").count() === 0);
    await card(p, tF).locator("[data-a=tm-cancelar]").click(); await poe(p, "Analisar o laudo"); conf(P + "sem Prazo fatal no Anotar", await cx(p).locator("[data-pc=pa-fatal]").count() === 0);
    await cx(p).locator(`.tm-op [data-pc=pa-quem][data-id="${PAULO}"]`).click(); await cx(p).locator(".tm-op [data-pc=pa-dia]").nth(1).click(); await cx(p).locator(".tm-alvo", { hasText: "Tarefa nova" }).click();
    conf(P + "tarefa nova para advogado, sempre para hoje", /até hoje\. Da recepção para advogado/.test(await frase(p))); await bt(cx(p), "Anotar").click(); await espera(p); conf(P + "e grava com a data de hoje", linhas().at(-1).lembrar_em === iso(0) && linhas().at(-1).colaborador_id === PAULO);
    await p.context().close(); }
  // ── as outras portas: anotação rápida, resumo do WhatsApp e Dar seguimento ──
  if (PARTE === "por") { const p = await abrir({ width: 1440, height: 1100 }), P = "portas · "; await ficha(p, c1, k1); await espera(p);
    const n = () => [linhas().length, T.andamentos.length].join("/"), alvo = (id, t) => p.locator(`#${id} .tm-alvo`, { hasText: t }).click();
    // anotação rápida
    const rapida = async t => { await p.evaluate(() => anotacaoRapida()); await p.locator(".ar-cli").first().click(); await p.selectOption("#ar-caso", k1.id); await p.locator("#ar-texto").fill(t); await espera(p); };
    let a = n(); await rapida("Cliente trouxe a certidão."); await p.evaluate(() => salvarAnotacaoRapida()); await espera(p);
    conf(P + "rápida: apenas texto é anotação", linhas().length === +a.split("/")[0] && T.andamentos.length === +a.split("/")[1] + 1 && !T.andamentos.at(-1).responde_a, n());
    a = n(); await rapida("@Amanda Solicitar a certidão"); await foto(p, "rapida"); await p.evaluate(() => salvarAnotacaoRapida()); await espera(p);
    conf(P + "rápida: com pessoa e sem escolha, nada grava e o texto continua", n() === a && /certidão/.test(await p.locator("#ar-texto").inputValue()), n());
    await alvo("ar-passo-ck", "Tarefa nova"); await p.evaluate(() => salvarAnotacaoRapida()); await espera(p);
    conf(P + "rápida: tarefa nova com nome e pessoa", linhas().length === +a.split("/")[0] + 1 && linhas().at(-1).colaborador_id === AMANDA && /Solicitar a certidão/.test(linhas().at(-1).oque || ""), JSON.stringify(linhas().at(-1)));
    a = n(); await rapida("Falta a carteira antiga."); await alvo("ar-passo-ck", "Digitalizar"); await p.evaluate(() => salvarAnotacaoRapida()); await espera(p);
    conf(P + "rápida: sobre uma das abertas, é resposta dela", linhas().length === +a.split("/")[0] && T.andamentos.at(-1).responde_a === nR.id && viva(tR).lembrar_em === iso(3), n());
    // resumo do WhatsApp
    const zap = (texto, retorno) => p.evaluate(([kid, texto, retorno, quem]) => { document.getElementById("za-teste")?.remove(); document.body.insertAdjacentHTML("beforeend", `<div id="za-teste"><div id="za-passo">${passoCkHtml(kid, "za-passo-ck")}</div><input id="za-data" value="${retorno}"><select id="za-atr"><option value="${quem}" selected></option></select></div>`);
      zapAnot = { r: { caso_id: kid, texto, retorno }, sel: new Set() }; return gravarAnotZap(); }, [k1.id, texto, retorno, AMANDA]);
    a = n(); await zap("Cliente enviará o laudo.", iso(4)); await espera(p); conf(P + "WhatsApp: com data e sem escolha, nada grava", n() === a, n());
    await alvo("za-passo-ck", "Pedir o CNIS"); await p.evaluate(() => gravarAnotZap()); await espera(p);
    conf(P + "WhatsApp: a data muda apenas a tarefa escolhida", linhas().length === +a.split("/")[0] && viva(tA).lembrar_em === iso(4) && T.andamentos.at(-1).responde_a === nA.id && viva(tR).lembrar_em === iso(3) && !viva(tB).concluida_em, n());
    await p.getByText("Desfazer", { exact: true }).last().click(); await espera(p); conf(P + "WhatsApp: Desfazer devolve a data", viva(tA).lembrar_em === iso(5), viva(tA).lembrar_em);
    // Dar seguimento
    await p.evaluate(() => document.getElementById("za-teste")?.remove());
    const seg = async t => { await p.evaluate(([kid, tx]) => abrirSeguimento(segRegistrar(kid, tx, null, false)), [k1.id, "Exigência cumprida pela agência."]); await p.locator("#seg-txt").fill(t); await espera(p); };
    a = n(); await seg("Conferir o cumprimento"); await p.locator("#modal .seg-p, #modal button", { hasText: /^Amanda$/ }).first().click(); await foto(p, "seguimento"); await p.evaluate(() => salvarSeguimento()); await espera(p);
    conf(P + "seguimento: com pessoa e sem escolha, nada grava", n() === a, n());
    await alvo("seg-alvo", "Tarefa nova"); await p.evaluate(() => salvarSeguimento()); await espera(p);
    conf(P + "seguimento: tarefa nova com nome", linhas().length === +a.split("/")[0] + 1 && linhas().at(-1).oque === "Conferir o cumprimento" && linhas().at(-1).colaborador_id === AMANDA, n() + JSON.stringify(linhas().at(-1)));
    a = n(); await seg("Agência confirmou."); await alvo("seg-alvo", "Digitalizar"); await p.evaluate(() => salvarSeguimento()); await espera(p);
    conf(P + "seguimento: sobre uma das abertas, é resposta dela", linhas().length === +a.split("/")[0] && T.andamentos.at(-1).responde_a === nR.id, n());
    await p.context().close(); }
  // ── o que a revisão independente apontou ──
  if (PARTE === "rev") {
    const n2 = and(k1, -1, `⏰ [PRAZO ${pto(12)}] Juntar o laudo complementar`), tF2 = tarefa(n2, PAULO, iso(12), { natureza: "fatal", papel: "executa" }), tV = tarefa(nA, PAULO, iso(5), { papel: "revisa" });
    const p = await abrir({ width: 1440, height: 1100 }), P = "revisão · "; await ficha(p, c1, k1); await espera(p);
    const kDb = () => T.casos.find(x => x.id === k1.id).prazo, aviso = async () => (await p.locator("#aviso, #aviso-extra").allInnerTexts()).join(" ");
    const muda = async (t, d) => { await bt(card(p, t), "Responder").click(); await p.evaluate(([id, d]) => { tmR(id).data = d; const tq = document.querySelector(`.tm-tq[data-t="${id}"]`), k = D.casoPorId.get(tq.dataset.caso); tmFopPintar(tq, k, tmDoCaso(k.id, id)); }, [t.id, d]); };
    // dois prazos fatais: o caso conserva o mais próximo
    await muda(tF, iso(20)); conf(P + "dois prazos fatais: a frase preserva o outro", /o outro prazo fatal não muda/i.test(await tx(card(p, tF).locator(".tm-fr"))), await tx(card(p, tF).locator(".tm-fr")));
    await bt(card(p, tF), "Enviar").click(); await bt(card(p, tF), "Confirmar").click(); await espera(p);
    conf(P + "o caso passa ao prazo fatal mais próximo", viva(tF).lembrar_em === iso(20) && kDb() === iso(12), kDb());
    await p.getByText("Desfazer", { exact: true }).last().click(); await espera(p); conf(P + "Desfazer devolve o prazo do caso", viva(tF).lembrar_em === iso(6) && kDb() === iso(6), kDb());
    // tarefa concluída por outra pessoa enquanto a tela estava aberta
    await muda(tR, iso(8)); await card(p, tR).locator("textarea").fill("Nova data combinada"); viva(tR).concluida_em = ts(0); let a0 = T.andamentos.length;
    await bt(card(p, tR), "Enviar").click(); await espera(p);
    conf(P + "tarefa já concluída por outra pessoa: a data não muda e o aviso diz", viva(tR).lembrar_em === iso(3) && /já foi concluída ou alterada|não mudou/.test(await aviso()), await aviso()); viva(tR).concluida_em = null;
    // queda da internet: nada se perde
    await p.evaluate(async id => { await tqCarregar(D.casoPorId.get(id)); anRepintar(D.casoPorId.get(id)); }, k1.id); await espera(p);
    await poe(p, "Enviar a declaração"); await cx(p).locator(`.tm-op [data-pc=pa-quem][data-id="${AMANDA}"]`).click(); await cx(p).locator(".tm-alvo", { hasText: "Tarefa nova" }).click();
    const corta = r => r.request().method() === "POST" ? r.abort() : r.fallback(); await p.context().route(/rest\/v1\/(andamentos|andamento_tarefas)/, corta);
    let l0 = linhas().length; await bt(cx(p), "Anotar").click(); await espera(p);
    conf(P + "queda da internet: o texto e a escolha continuam", linhas().length === l0 && await cx(p).locator("#and-texto").inputValue() === "Enviar a declaração" && await cx(p).locator(".tm-alvo.on").count() === 1);
    await p.context().unroute(/rest\/v1\/(andamentos|andamento_tarefas)/, corta);
    // Mais aberto: pessoa, data e pergunta continuam; "+ Providência" e a segunda escolha de pessoa saem
    await cx(p).locator(".esc-mais-bt").click(); await espera(p); await foto(cx(p), "mais");
    conf(P + "Mais aberto conserva a pessoa, a data e a escolha", await cx(p).locator(".tm-op").isVisible() && await cx(p).locator(".tm-alvo.on").count() === 1 && await cx(p).locator("#and-texto").inputValue() === "Enviar a declaração");
    conf(P + "sem + Providência nem segunda escolha de pessoa", !await cx(p).getByText("+ Providência").isVisible() && await cx(p).getByText("Atribuído a", { exact: false }).locator("visible=true").count() === 1);
    await cx(p).locator("#tf-rev").selectOption(PAULO); await cx(p).locator("#tf-rep").selectOption({ index: 1 }); l0 = linhas().length; await bt(cx(p), "Anotar").click(); await espera(p);
    const nvs = linhas().slice(l0); conf(P + "Repetir e Revisa valem para a tarefa nova", nvs.length === 2 && nvs.some(x => x.papel === "revisa" && x.colaborador_id === PAULO) && nvs.some(x => x.colaborador_id === AMANDA && x.repetir), JSON.stringify(nvs));
    conf(P + "gravou: o campo fica vazio", await cx(p).locator("#and-texto").inputValue() === "");
    // apenas texto com Repetir: pede a tarefa, sem gravar
    await poe(p, "Lembrar o cliente"); if(!await cx(p).locator("#tf-rep").isVisible()) await cx(p).locator(".esc-mais-bt").click(); await cx(p).locator("#tf-rep").selectOption({ index: 1 }); a0 = T.andamentos.length; await bt(cx(p), "Anotar").click(); await espera(p);
    conf(P + "Repetir sem tarefa: avisa e não grava", T.andamentos.length === a0 && /pertencem à tarefa/.test(await aviso()), await aviso());
    await cx(p).locator("#tf-rep").selectOption({ index: 0 }); await cx(p).locator("#and-texto").fill("");
    // anotação rápida: a data lida no texto vale apenas para a tarefa nova
    await p.evaluate(() => anotacaoRapida()); await p.locator(".ar-cli").first().click(); await p.selectOption("#ar-caso", k1.id); await p.locator("#ar-texto").fill(`Cliente viaja e volta em ${br(9)}`); await espera(p);
    await p.locator("#ar-passo-ck .tm-alvo", { hasText: "Digitalizar" }).click(); await p.evaluate(() => salvarAnotacaoRapida()); await espera(p);
    conf(P + "rápida: a data do texto não muda a tarefa aberta", viva(tR).lembrar_em === iso(3) && T.andamentos.at(-1).responde_a === nR.id, viva(tR).lembrar_em);
    // Dar seguimento: prazo fatal com segundo clique
    await p.evaluate(([kid]) => abrirSeguimento(segRegistrar(kid, "Intimação para contrarrazões.", null, true)), [k1.id]); await p.locator("#seg-txt").fill("Apresentar contrarrazões"); await p.evaluate(d => { const e = document.getElementById("seg-data"); e.value = d; e.dispatchEvent(new Event("change", { bubbles: true })); if(!segAberto.fatal) segFatal(true); }, iso(10)); await espera(p);
    const alv = p.locator("#seg-alvo .tm-alvo", { hasText: "Tarefa nova" }); if(await alv.isVisible()) await alv.click(); l0 = linhas().length; a0 = T.andamentos.length; await p.locator('[onclick="salvarSeguimento()"]').click(); await espera(p);
    conf(P + "seguimento: prazo fatal pede Confirmar", linhas().length === l0 && T.andamentos.length === a0 && await p.locator('[onclick="salvarSeguimento()"]').innerText() === "Confirmar", await aviso());
    await p.locator('[onclick="salvarSeguimento()"]').click(); await espera(p); conf(P + "seguimento: confirmado, grava, e o caso conserva o prazo mais próximo", linhas().length > l0 && kDb() === iso(6), kDb() + JSON.stringify(linhas().slice(l0)));
    // WhatsApp: ninguém vem escolhido
    conf(P + "WhatsApp: a pessoa começa sem escolha", await p.evaluate(([cid, kid]) => { const k = D.casoPorId.get(kid); zapAnot = { conv: "x", caso: kid, fase: "res", sel: new Set(), r: { caso_id: kid, texto: "Teste", retorno: "" } }; const d = document.createElement("div"); d.innerHTML = cardAnotZap({ id: "x", cliente_id: cid }, [k], k); zapAnot = null; return d.querySelector("#za-atr").value === ""; }, [c1.id, k1.id]));
    await p.context().close(); }
  // ── falhas de rede e mudanças feitas por outra pessoa: nada se perde nem se grava pela metade ──
  const noPainel = async (p, t, d, q) => { await bt(card(p, t), "Responder").click(); await p.evaluate(([id, d, q]) => { Object.assign(tmR(id), d ? { data: d } : {}, q ? { quem: [q] } : {}); const tq = document.querySelector(`.tm-tq[data-t="${id}"]`), k = D.casoPorId.get(tq.dataset.caso); tmFopPintar(tq, k, tmDoCaso(k.id, id)); }, [t.id, d, q]); };
  const avisos = async p => (await p.locator("#aviso, #aviso-extra").allInnerTexts()).join(" "), desfaz = async p => { await p.getByText("Desfazer", { exact: true }).last().click(); await espera(p); };
  const corte = async (p, re, metodo) => { const f = r => !metodo || r.request().method() === metodo ? r.abort() : r.fallback(); await p.context().route(re, f); return () => p.context().unroute(re, f); };
  const rele = async (p, k) => { await p.evaluate(async id => { const k = D.casoPorId.get(id); await tqCarregar(k); anRepintar(k); }, k.id); await espera(p); };
  if (PARTE === "fal") {
    const n2 = and(k1, -1, `⏰ [PRAZO ${pto(12)}] Juntar o laudo complementar`), tF2 = tarefa(n2, PAULO, iso(12), { natureza: "fatal", papel: "executa" }), tV = tarefa(nA, PAULO, iso(5), { papel: "revisa", oque: "Pedir o CNIS atualizado" });
    const nP = and(k1, -1, "Conferir o extrato mensal"), tP = tarefa(nP, PAULO, iso(2), { oque: "Conferir o extrato mensal", repetir: { n: 7, un: "d" } }), kd = T.casos.find(x => x.id === k1.id);
    Object.assign(kd, { mover_para: "🗓 Tarefas com Prazo", fase: "outro", ronda: { prazo_de: "🌻 INSS" } });
    const p = await abrir({ width: 1440, height: 1100 }), P = "falhas · ", RE = /rest\/v1\//; await ficha(p, c1, k1); await espera(p); let a0, l0, solta;
    // toda a rede cortada: a lista, o texto e a escolha continuam na tela
    await noPainel(p, tR, iso(8)); await card(p, tR).locator("textarea").fill("Resposta sem rede"); solta = await corte(p, RE); a0 = T.andamentos.length;
    await bt(card(p, tR), "Enviar").click(); await p.waitForTimeout(2500);
    conf(P + "sem rede, Enviar conserva a lista, o texto e a data", await p.locator(".tm-tq:visible").count() >= 5 && await card(p, tR).locator("textarea").inputValue() === "Resposta sem rede" && /para/.test(await tx(card(p, tR).locator(".tm-fr"))), await avisos(p));
    await bt(card(p, tR), "Cancelar").click(); await bt(card(p, tB), "Responder").click(); await card(p, tB).locator("textarea").fill("Feito sem rede"); await bt(card(p, tB), "Concluir").click(); await p.waitForTimeout(2500);
    conf(P + "sem rede, Concluir conserva a tarefa aberta e o texto", !viva(tB).concluida_em && await card(p, tB).locator("textarea").inputValue() === "Feito sem rede" && T.andamentos.length === a0);
    await solta(); await card(p, tB).locator("textarea").fill(""); await bt(card(p, tB), "Cancelar").click();
    // a data mudada por outra pessoa
    await bt(card(p, tR), "Responder").click(); await card(p, tR).locator("textarea").fill(""); await bt(card(p, tR), "Cancelar").click();
    await noPainel(p, tR, iso(8)); viva(tR).lembrar_em = iso(4); await bt(card(p, tR), "Enviar").click(); await espera(p);
    conf(P + "data alterada por outra pessoa não é sobreposta", viva(tR).lembrar_em === iso(4) && /concluída ou alterada por outra pessoa/.test(await avisos(p)), await avisos(p)); await bt(card(p, tR), "Cancelar").click();
    // Desfazer pela metade: a tarefa nunca fica sem ninguém
    const doR = () => linhas().filter(x => x.andamento_id === nR.id).map(x => x.colaborador_id).join(); await noPainel(p, tR, "", AMANDA); await bt(card(p, tR), "Enviar").click(); await espera(p); solta = await corte(p, /andamento_tarefas/, "POST"); await desfaz(p);
    conf(P + "Desfazer que falha deixa a tarefa com alguém", doR() === AMANDA, doR()); await solta(); await desfaz(p); conf(P + "e o segundo Desfazer termina o que faltou", doR() === RECEP, doR());
    // dois prazos fatais: concluir o mais distante não tira o caso de Tarefas com Prazo
    await rele(p, k1); await bt(card(p, tF2), "Responder").click(); await bt(card(p, tF2), "Concluir").click(); await bt(card(p, tF2), "Concluir").click(); await p.waitForTimeout(1200);
    conf(P + "concluir o prazo mais distante mantém o caso em Tarefas com Prazo, com o outro prazo", !!viva(tF2).concluida_em && kd.prazo === iso(6) && kd.mover_para === "🗓 Tarefas com Prazo", [kd.prazo, kd.mover_para].join());
    // a que repete: uma anotação só, e o Desfazer a retira
    a0 = T.andamentos.length; await bt(card(p, tP), "Responder").click(); await card(p, tP).locator("textarea").fill("Extrato conferido"); await bt(card(p, tP), "Concluir").click(); await p.waitForTimeout(1200);
    conf(P + "tarefa que repete: a conclusão grava uma anotação, com a resposta", T.andamentos.length === a0 + 1 && T.andamentos.at(-1).texto === "✔ Extrato conferido" && !!viva(tP).concluida_em, T.andamentos.slice(a0).map(x => x.texto).join("|"));
    await desfaz(p); await espera(p); conf(P + "e o Desfazer retira a anotação e reabre", T.andamentos.filter(x => !x.excluir && /Extrato conferido/.test(x.texto)).length === 0 && !viva(tP).concluida_em);
    await rele(p, k1); solta = await corte(p, /rest\/v1\/andamentos(\?|$)/, "POST"); await bt(card(p, tP), "Responder").click(); await card(p, tP).locator("textarea").fill("Conferido de novo"); await bt(card(p, tP), "Concluir").click(); await p.waitForTimeout(1500); await solta();
    conf(P + "se a anotação falha, a tarefa que repete continua aberta e o texto fica", !viva(tP).concluida_em && await card(p, tP).locator("textarea").inputValue() === "Conferido de novo", await avisos(p)); await card(p, tP).locator("textarea").fill(""); await bt(card(p, tP), "Cancelar").click();
    // quem revisa e quem executa a mesma tarefa
    await noPainel(p, tA, "", PAULO); conf(P + "quem revisa passa a executar: a frase diz que a revisão deixa de existir", /A sua revisão deixa de existir\./.test(await tx(card(p, tA).locator(".tm-fr"))), await tx(card(p, tA).locator(".tm-fr"))); await bt(card(p, tA), "Cancelar").click();
    await noPainel(p, tV, "", AMANDA); await card(p, tV).locator("textarea").fill("Reveja"); a0 = T.andamentos.length; l0 = JSON.stringify([viva(tA), viva(tV)]); await bt(card(p, tV), "Enviar").click(); await espera(p);
    conf(P + "quem executa não recebe a revisão: nada grava e o texto fica", T.andamentos.length === a0 && JSON.stringify([viva(tA), viva(tV)]) === l0 && /já tem esta tarefa em aberto/.test(await avisos(p)) && await card(p, tV).locator("textarea").inputValue() === "Reveja", await avisos(p)); await card(p, tV).locator("textarea").fill(""); await bt(card(p, tV), "Cancelar").click();
    // texto escrito enquanto a gravação falhava, e outra resposta aberta neste meio-tempo
    const lento = async r => { if(r.request().method() !== "POST") return r.fallback(); await new Promise(x => setTimeout(x, 1200)); return r.abort(); }; await p.context().route(/rest\/v1\/andamentos(\?|$)/, lento);
    await noPainel(p, tR, iso(8)); await card(p, tR).locator("textarea").fill("Primeira resposta"); await bt(card(p, tR), "Enviar").click(); await bt(card(p, tB), "Responder").click(); await card(p, tB).locator("textarea").fill("Segunda resposta"); await p.waitForTimeout(2200);
    conf(P + "a falha não fecha a outra resposta aberta, e as duas continuam", await card(p, tB).locator("textarea").inputValue() === "Segunda resposta" && /Resposta não enviada: Primeira resposta/.test(await tx(card(p, tR)))); await card(p, tB).locator("textarea").fill(""); await bt(card(p, tB), "Cancelar").click();
    await poe(p, "Texto que falha"); await cx(p).locator(".tm-op [data-pc=pa-dia]").nth(1).click(); await cx(p).locator(".tm-alvo", { hasText: "Digitalizar" }).click(); await bt(cx(p), "Anotar").click(); await p.waitForTimeout(250); await cx(p).locator("#and-texto").fill("Texto escrito depois"); await p.waitForTimeout(2200);
    const jun = await cx(p).locator("#and-texto").inputValue(); conf(P + "o que falhou e o que se escreveu depois ficam no campo", /Texto que falha/.test(jun) && /Texto escrito depois/.test(jun), jun);
    // outro cliente aberto durante a gravação: o texto não vai para o caso errado
    await cx(p).locator("#and-texto").fill("Texto do primeiro cliente"); if(!await cx(p).locator(".tm-alvo.on").count()) await cx(p).locator(".tm-alvo", { hasText: "Digitalizar" }).click(); await bt(cx(p), "Anotar").click(); await ficha(p, c2, k2); await p.waitForTimeout(2200);
    conf(P + "com outro cliente aberto, o texto fica guardado no caso certo", await cx(p).locator("#and-texto").inputValue() === "" && /primeiro cliente/.test(await p.evaluate(id => lerRascunho(id), k1.id)) && /ficou guardado no campo Anotar do caso de Cliente Teste/.test(await avisos(p)), await avisos(p));
    await p.context().unroute(/rest\/v1\/andamentos(\?|$)/, lento); await p.context().close(); }
  // ── o que as outras telas conservam ──
  if (PARTE === "out") {
    const p = await abrir({ width: 1440, height: 1100 }), P = "telas · "; await ficha(p, c1, k1); await espera(p);
    // o colega passou a tarefa a outra pessoa: o rascunho acompanha
    await bt(card(p, tR), "Responder").click(); await card(p, tR).locator("textarea").fill("Rascunho em andamento"); linhas().splice(linhas().indexOf(viva(tR)), 1); const tR2 = tarefa(nR, AMANDA, iso(3), { oque: "Digitalizar a carteira de trabalho" }); await rele(p, k1);
    conf(P + "a tarefa passada por um colega conserva a resposta em rascunho", await card(p, tR2).locator("textarea").inputValue().catch(() => "") === "Rascunho em andamento"); await card(p, tR2).locator("textarea").fill(""); await bt(card(p, tR2), "Cancelar").click();
    // Repetir e Revisa: a frase diz, e o redesenho conserva
    await poe(p, "Conferir o benefício"); await cx(p).locator(`.tm-op [data-pc=pa-quem][data-id="${AMANDA}"]`).click(); await cx(p).locator(".tm-alvo", { hasText: "Tarefa nova" }).click(); await cx(p).locator(".esc-mais-bt").click(); await cx(p).locator("#tf-rep").selectOption("7d"); await cx(p).locator("#tf-rev").selectOption(PAULO);
    conf(P + "a frase diz que repete e quem revisa", /Repete toda semana\. Você revisa\./.test(await frase(p)), await frase(p));
    await p.evaluate(() => repintarFicha()); await espera(p); conf(P + "o redesenho conserva Repetir e Revisa", await p.evaluate(() => [document.getElementById("tf-rep").value, document.getElementById("tf-rev").value].join()) === "7d," + PAULO && /Repete toda semana/.test(await frase(p)), await frase(p));
    await p.evaluate(() => { Object.assign(_escPa.pa, TM_LIMPO()); document.getElementById("and-texto").value = ""; limparRascunho(casoSel); repintarFicha(); }); await espera(p);
    // calendário: sem o fundo dos botões do quadro, e visível no painel lateral
    await cx(p).locator("#and-texto").click(); await cx(p).locator("[data-pc=pa-cal]").click(); const cor1 = await cx(p).locator(".mcal-g button:not(.sel):not(:disabled)").last().evaluate(e => getComputedStyle(e).backgroundColor); await foto(cx(p), "calendario-caso");
    conf(P + "o calendário do Anotar não vem pintado", /, 0\)$|transparent/.test(cor1), cor1); await cx(p).locator("[data-pc=pa-cal]").click();
    // a providência sugerida no WhatsApp preenche o Anotar
    for (const [tipo, fatal] of [["compromisso", false], ["lembrete", false], ["prazo", true]]) {
      await p.evaluate(() => { document.getElementById("and-texto").value = ""; Object.assign(_escPa.pa, TM_LIMPO()); });
      const r = await p.evaluate(async ([cid, kid, tipo, d]) => { zapConvs = [{ id: "z1", cliente_id: cid, sugestao_ia: { providencia: { tipo, data: d, rotulo: "Enviar o laudo", caso_id: kid } } }]; zapAberta = "z1"; await providenciaZap(); await new Promise(r => setTimeout(r, 600)); return [document.getElementById("and-texto").value, _escPa.pa.data, _escPa.pa.fatal, document.querySelector(".esc-v12").classList.contains("esc-mais-on")].join("|"); }, [c1.id, k1.id, tipo, iso(3)]);
      conf(P + `providência do WhatsApp (${tipo}) preenche texto e data`, r === `Enviar o laudo.|${iso(3)}|${fatal}|false`, r); }
    await p.evaluate(() => { zapAberta = null; zapConvs = []; document.getElementById("and-texto").value = ""; Object.assign(_escPa.pa, TM_LIMPO()); limparRascunho(casoSel); tmPintar(document.querySelector(".esc-v12")); });
    // Dar seguimento: no prazo fatal, a pergunta sai; a frase não repete a pessoa
    await p.evaluate(kid => abrirSeguimento(segRegistrar(kid, "Exigência cumprida pela agência.", null, false)), k1.id); await espera(p); await p.locator("#modal button", { hasText: /^Amanda$/ }).first().click(); await espera(p);
    const segF = () => p.locator("#seg-frase").innerText(); conf(P + "seguimento: a pergunta fica, e a frase não diz duas vezes a pessoa", await p.locator("#seg-alvo").isVisible() && !/Amanda/.test(await segF()), await segF());
    await p.locator("#seg-fatal").click(); await espera(p); conf(P + "seguimento: com Prazo fatal, a pergunta sai e a frase diz o prazo", !await p.locator("#seg-alvo").isVisible() && /PRAZO FATAL/.test(await segF()), await segF());
    await p.locator("#seg-fatal").click(); await espera(p); conf(P + "seguimento: sem Prazo fatal, a pergunta volta", await p.locator("#seg-alvo").isVisible()); await p.evaluate(() => fecharCaixa());
    // resumo do WhatsApp: a mensagem que chega redesenha o painel e conserva a escolha
    const za = await p.evaluate(([cid, kid, quem]) => { const k = D.casoPorId.get(kid), c = { id: "x", cliente_id: cid }; zapAnot = { conv: "x", caso: kid, fase: "res", sel: new Set(), r: { caso_id: kid, texto: "Teste", retorno: hoje() } }; const d = document.createElement("div"); document.body.append(d); d.innerHTML = cardAnotZap(c, [k], k);
      d.querySelectorAll(".tm-alvo")[1].click(); const v = d.querySelector("#za-passo-ck").dataset.v, s = d.querySelector("#za-atr"); s.value = quem; s.onchange(); d.innerHTML = cardAnotZap(c, [k], k); const r = [!!v && d.querySelector("#za-passo-ck").dataset.v === v, d.querySelector("#za-atr").value === quem]; d.remove(); zapAnot = null; return r.join(); }, [c1.id, k1.id, AMANDA]);
    conf(P + "WhatsApp: o redesenho conserva a tarefa e a pessoa escolhidas", za === "true,true", za);
    // Desfazer de um prazo fatal novo devolve o caso
    await ficha(p, c2, k2); await espera(p); await poe(p, "Apresentar o recurso"); await cx(p).locator("[data-pc=pa-fatal]").click(); await cx(p).locator(".tm-op [data-pc=pa-dia]").nth(1).click(); await bt(cx(p), "Anotar").click(); await bt(cx(p), "Confirmar").click(); await p.waitForTimeout(1200);
    const kb = T.casos.find(x => x.id === k2.id), foi = kb.prazo && kb.mover_para === "🗓 Tarefas com Prazo"; await desfaz(p); await espera(p); conf(P + "Desfazer do prazo fatal novo devolve o prazo e a lista do caso", foi && !kb.prazo && !kb.mover_para && kb.fase === "inss", [foi, kb.prazo, kb.mover_para, kb.fase].join());
    // painel lateral: o calendário de Outra aparece
    await painel(p, c1); const pc = p.locator("#pcli"); await pc.locator(".an-esc textarea").first().click(); await pc.locator(".tm-op [data-pc=pa-cal]").click(); conf(P + "painel lateral: Outra abre o calendário no Anotar", await pc.locator(".tm-op .mcal").isVisible()); await foto(pc, "painel-calendario"); await pc.locator(".tm-op [data-pc=pa-cal]").click();
    await bt(pc.locator(`.tm-tq[data-t="${tA.id}"]`), "Responder").click(); await pc.locator(`.tm-tq[data-t="${tA.id}"] [data-a=tm-cal]`).click(); conf(P + "painel lateral: Outra abre o calendário no Responder", await pc.locator(".tm-form .mcal").isVisible());
    await p.context().close();
    // celular com o Mais aberto: o campo e o Anotar continuam na tela
    for (const [w, h] of [[360, 640], [360, 740], [390, 664]]) { const m = await abrir({ width: w, height: h }, true); await ficha(m, c1, k1); await espera(m); await cx(m).locator("#and-texto").click(); await cx(m).locator(`.tm-op [data-pc=pa-quem][data-id="${AMANDA}"]`).click(); await cx(m).locator(".esc-mais-bt").click(); await espera(m); await foto(m, `cel-mais-${w}x${h}`);
      const r = await cx(m).evaluate(e => [e.querySelector("#and-texto"), e.querySelector(".an-esc .esc-reg"), e.querySelector(".pa-res")].map(x => { const b = x.getBoundingClientRect(); return Math.round(b.top) + "-" + Math.round(b.bottom) + (b.top >= 0 && b.bottom <= innerHeight ? "" : "!"); }).join()); conf(P + `celular ${w}x${h}: com o Mais aberto, o campo e o Anotar ficam na tela`, !r.includes("!"), r); await m.context().close(); }
  }
  // ── a chave desligada mantém o modelo atual ──
  if (PARTE === "rec") { T.config_app.find(x => x.chave === "todo_transicao_ate").valor = "2099-12-31"; const p = await abrir({ width: 1440, height: 1100 }); await ficha(p, c1, k1); await espera(p);
    conf("chave desligada: nada do modelo novo aparece", await p.locator(".tm-tq,.tm-op,.tm-perg").count() === 0 && await p.evaluate(() => !modeloTf())); await p.context().close(); }
  await nav.close(); s.close();
  if (erros.length) console.log("erros de página:", [...new Set(erros)].slice(0, 6));
  console.log(`${ok.filter(Boolean).length}/${ok.length} passaram`);
  process.exit(ok.every(Boolean) && !erros.length ? 0 : 1);
})();
