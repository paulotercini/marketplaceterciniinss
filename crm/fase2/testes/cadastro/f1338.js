// F1338 · + Tarefa em cada anotação e a tarefa recebida (círculo, painel, avisos ao autor), em dados fictícios:
// um caso B31 com anotação do Paulo e da Amanda, a equipe com o Claude e uma pessoa inativa. Uso: node f1338.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1338";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, AMANDA = "33333333-3333-3333-3333-333333333333", MARCOS = "22222222-2222-2222-2222-222222222222";
const CLAUDE = "44444444-4444-4444-4444-444444444444", SAIU = "55555555-5555-5555-5555-555555555555";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "meudia_horario"]) dados[t] = [];
const col = (id, nome, inicial, o = {}) => ({ id, auth_id: id.replace(/^\d/, "b"), nome, inicial, cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado", ...o });
// o administrador com so_leitura ligado, como nasce pela F660: deve continuar em Quem faz
Object.assign(dados, { colaboradores: [{ ...FIX.colaboradores[0], so_leitura: true }, ...FIX.colaboradores.slice(1), col(AMANDA, "Amanda Fictícia", "A", { cargo: "advogada" }), col(MARCOS, "Marcos Fictício", "M"),
    col(CLAUDE, "Claude", "C", { papel: "assistente_ia", cargo: null }), col(SAIU, "Pessoa Saiu", "S", { ativo: false })],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const c = { id: id("c"), nome: "Cliente Teste", cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) }; T.clientes.push(c);
const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {},
  prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300),
  origem_lista: "🌻 INSS", beneficio: "Auxílio por incapacidade temporária", especie: "B31", fase: "inss" };
T.casos.push(k); T.atribuicoes.push({ caso_id: k.id, colaborador_id: PAULO });
const and = (n, autor, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: autor, texto, origem: "app", origem_id: null, criado_em: ts(n),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, todo_sync: false, ...o }; T.andamentos.push(a);
  T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO }); return a; };
const aP = and(-2, PAULO, "Perícia marcada para janeiro. Pedir o relatório do ortopedista antes da data.");
const aA = and(-1, AMANDA, "Cliente ligou perguntando do benefício; expliquei a fase.");
// a tarefa de hoje para Paulo e Amanda (duas linhas, uma tarefa), para o círculo do Meu Dia
const aH = and(-3, PAULO, "Conferir o CNIS e os vínculos sem data de saída.");
const tf = (a, quem, n) => { const t = { id: id("t"), andamento_id: a.id, caso_id: k.id, colaborador_id: quem, lembrar_em: iso(n), concluida_em: null,
  natureza: "compromisso", titulo: null, importante: false, atribuido_por: PAULO, criado_em: a.criado_em }; T.andamento_tarefas.push(t); return t; };
const tH1 = tf(aH, PAULO, 0), tH2 = tf(aH, AMANDA, 0);
// a tarefa que repete toda semana, de Paulo e Amanda, para amanhã (fora do Meu Dia de hoje)
const aR = and(-4, PAULO, "Conferir o andamento do processo administrativo.");
const tR1 = tf(aR, PAULO, 1), tR2 = tf(aR, AMANDA, 1);
tR1.repetir = tR2.repetir = { n: 7, un: "d" };
// a segunda tarefa que repete, com a linha do Paulo primeiro, para o círculo do cartão clicado pela Amanda
const aS = and(-5, PAULO, "Ligar ao cliente para saber da perícia.");
const tS1 = tf(aS, PAULO, 2), tS2 = tf(aS, AMANDA, 2);
tS1.repetir = tS2.repetir = { n: 7, un: "d" };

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
  const pagina = async opc => {
    const ctx = await nav.newContext(opc);
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss));
      localStorage.setItem("crm_tema", "v10");
      localStorage.setItem("crm_dash_caso", "1");
    }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    const p = await ctx.newPage();
    p.on("pageerror", e => erros.push(e.message));
    p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
    await p.waitForSelector("#app.logado", { timeout: 15000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    return { p, ctx };
  };
  const abrirCaso = async p => { await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [c.id, k.id]);
    await p.waitForSelector(".db-dash"); await p.waitForTimeout(500); };
  const nota = (p, a) => p.locator(`.db-desp .an-nota[data-id="${a.id}"]`).first();   // F1386 · componente único (59-anotacoes.js)
  const menuDe = (p, a) => nota(p, a).locator(".an-nc .tl-mais-menu button").allTextContents().then(x => x.join("|"));

  let { p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } });
  await abrirCaso(p);
  // 1-3 · o botão em toda anotação, de qualquer autor
  conf("1 · a anotação do Paulo não tem + Tarefa (F1427) e o ⋯ no canto tem Editar e Apagar (F1383)", await nota(p, aP).locator(".an-lks [data-a=tarefa]").count() === 0
    && /Editar\|Apagar$/.test(await menuDe(p, aP)) && await nota(p, aP).locator(".an-nc .tl-mais-menu").isHidden());
  conf("2 · a anotação da Amanda não tem + Tarefa, e o ⋯ sem Editar nem Apagar", await nota(p, aA).locator(".an-lks [data-a=tarefa]").count() === 0 && !/Editar|Apagar/.test(await menuDe(p, aA)));
  conf("3 · quem faz exclui o Claude e quem saiu da equipe", await p.evaluate(([cl, sa]) => { const ids = pessoasQueFazem().map(c => c.id); return !ids.includes(cl) && !ids.includes(sa) && ids.length === 3; }, [CLAUDE, SAIU]));

  // 4-9 · a janela: texto da 1ª frase selecionado, quem faz pelo caso, data por atalho
  await p.evaluate(([kid, aid]) => { tarefaDaAnotacao(kid, aid); }, [k.id, aP.id]); await p.waitForSelector("#pcm-ok");   // F1427 · a janela não tem mais botão na anotação
  const foco = await p.evaluate(() => { const i = document.activeElement; return { pcm: i && i.dataset.pcm, v: i && i.value, sel: i && i.selectionEnd - i.selectionStart }; });
  conf("4 · O que fazer vem com a 1ª frase da anotação, com o cursor e o texto selecionado", foco.pcm === "oque" && foco.v === "Perícia marcada para janeiro" && foco.sel === foco.v.length);
  conf("5 · Quem faz começa pela atribuição do caso (Paulo)", (await p.locator("[data-pcm=quem]:checked").evaluateAll(x => x.map(i => i.value))).join() === PAULO);
  conf("6 · a janela mostra de qual anotação a tarefa nasce", /Da anotação de Paulo/.test(await p.locator(".td-de").innerText()));
  await p.locator(".td-mods button", { hasText: "Pedir documento" }).click();
  const pilula = v => p.locator("label.tj-pl", { has: p.locator(`[data-pcm=quem][value="${v}"]`) });
  await pilula(PAULO).click(); await pilula(AMANDA).click();
  await p.locator(".td-dia", { hasText: /^\+7 ·/ }).click();
  const sete = await p.evaluate(() => maisDias(7));
  conf("7 · +7 põe a data e a frase diz quem faz, o dia e que recebe o aviso", (await p.inputValue("[data-pcm=data]")) === sete && /^Amanda faz \S+ \d\d\/\d\d e recebe aviso agora\.$/.test(await p.locator(".td-frase").innerText()));
  // 37 · a janela segue o desenho do protótipo: rótulo, pílulas de modelo, quem faz e quando, Mais fechado, botão Criar
  conf("37 · janela do protótipo: O que fazer, pílulas, Quem faz e Quando em pílulas, Mais recolhido e Criar",
    await p.locator(".td-jan .tj-rot", { hasText: "O que fazer" }).count() === 1 && await p.locator(".td-jan .td-mods .tj-pl").count() >= 3
    && await p.locator(".td-jan label.tj-pl:has([data-pcm=quem]:checked)").count() === 1 && (await p.locator(".td-jan .td-dia").allInnerTexts()).map(t => t.split(" ·")[0]).join("|").replace("|+3", "") === "Hoje|Amanhã|+7"
    && await p.locator(".td-jan details.tj-mais:not([open])").count() === 1 && (await p.locator("#pcm-ok").innerText()).trim() === "Criar"
    && await p.locator("#modal [data-pcm=fatal]").count() === 0);   // o prazo fatal nasce só na tarefa sem anotação
  await p.screenshot({ path: path.join(OUT, "1-janela.png") });
  await p.fill("[data-pcm=oque]", "Pedir o relatório do ortopedista");
  const nA = T.andamentos.length, nT = T.andamento_tarefas.length;
  await p.press("[data-pcm=oque]", "Enter"); await p.waitForTimeout(900);
  const f = T.andamentos.slice(nA).find(a => /^↳ /.test(a.texto || ""));
  const novas = T.andamento_tarefas.slice(nT);
  conf("8 · Enter cria a resposta ↳ ligada à anotação, já marcada para a ponte do To Do", !!f && f.responde_a === aP.id && f.texto === "↳ Pedir o relatório do ortopedista" && f.todo_sync === true);
  conf("9 · a tarefa é da Amanda, na data, pedida pelo Paulo", novas.length === 1 && novas[0].colaborador_id === AMANDA && novas[0].lembrar_em === sete && novas[0].atribuido_por === PAULO && novas[0].andamento_id === (f || {}).id && novas[0].caminho === "tarefa");

  // 10-12 · a tarefa à vista: selo sob a anotação e linha do cartão com o círculo
  const selo = nota(p, aP).locator(".an-tq");
  conf("10 · a tarefa aparece uma única vez, sob a anotação, com o que fazer, quem faz e o prazo", await selo.count() === 1 && /^Tarefa aberta[\s\S]*Pedir o relatório do ortopedista[\s\S]*Atribuído a:\s*A\s*Alterar\s*·\s*Concluir em \d\d\/\d\d/.test((await selo.innerText()).trim())
    && (await nota(p, aP).innerText()).split("Pedir o relatório do ortopedista").length === 3);   // uma na anotação ("... antes da data"), uma na tarefa
  conf("11 · o cartão Prazos e tarefas mostra a tarefa sem o círculo de concluir (F1355)", await p.locator(`.tq-it[data-tq="${novas[0].id}"]`).count() === 1 && await p.locator(`.tq-it[data-tq="${novas[0].id}"] .tq-ok`).count() === 0);
  // F1355 · sem o círculo na linha, a conclusão vai pelo mesmo tqConcluir que o Concluir do painel chama
  const conc = id => p.evaluate(([c, i]) => { tqConcluir(c, i, true); }, [k.id, id]);
  // a anotação com tarefa aberta de outra pessoa não se apaga
  const nEx = T.andamentos.filter(a => a.excluir).length, nDel = T.andamentos.length;
  await nota(p, aP).locator(".an-mais > summary").first().click(); await nota(p, aP).locator(".an-mais[open] .tl-mais-menu button", { hasText: "Apagar" }).click(); await p.waitForTimeout(500);
  conf("12 · Apagar recusa a anotação com tarefa aberta da Amanda e diz por quê", T.andamentos.length === nDel && T.andamentos.filter(a => a.excluir).length === nEx && /tarefa aberta de outra pessoa/.test(await p.locator("body").innerText()));
  await p.screenshot({ path: path.join(OUT, "2-anotacao.png") });

  // 13-15 · o selo abre o painel da tarefa; a Amanda muda a data e o Paulo é avisado
  const abrirTq = async () => { await selo.locator(".an-tqr .an-mais > summary").click(); await selo.locator("[data-a=tq-abrir]").click(); };
  await abrirTq(); await p.waitForSelector("#pcli"); await p.waitForTimeout(400);
  conf("13 · Abrir, no ⋯ da tarefa, leva ao painel da tarefa com Concluir, os atalhos Hoje, Amanhã e +7 e o Responder", await p.locator("#pcli .pcl-tf [data-pc=concluir]").count() === 1 && (await p.locator("#pcli [data-pc=dia]").allInnerTexts()).map(t => t.split(" ·")[0]).join("|") === "Hoje|Amanhã|+7" && await p.locator("#pcli .pcl-tf .pcl-rsp-tx").count() === 1);
  await p.evaluate(a => { eu = D.colPorId.get(a); }, AMANDA);   // a partir daqui, quem usa é a Amanda
  let nM = T.mencoes.length;
  if(!(await p.locator("#pcli .pcl-cal-box").first().isVisible())) await p.locator("#pcli button.pcl-para").first().click();
  await p.locator("#pcli [data-pc=dia]", { hasText: "Amanhã" }).click(); await p.waitForTimeout(700);
  const amanha = await p.evaluate(() => proxDiaUtil(somaDias(hoje(), 1)));
  conf("14 · Amanhã muda a data da tarefa", novas[0].lembrar_em === amanha);
  conf("15 · o Paulo recebe o aviso 🗓 da data nova", T.mencoes.slice(nM).some(m => m.para_id === PAULO && m.de_id === AMANDA && /^🗓 Amanda mudou a tarefa/.test(m.texto)));
  // 26 · o Desfazer da data retira o aviso 🗓, que ficou sem valor; depois a Amanda muda a data de novo
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(700);
  conf("26 · o Desfazer da data volta a data e retira o aviso 🗓 do Paulo", novas[0].lembrar_em !== amanha && !T.mencoes.some(m => m.para_id === PAULO && /^🗓 Amanda mudou a tarefa/.test(m.texto)));
  if(!(await p.locator("#pcli").count())){ await abrirTq(); await p.waitForSelector("#pcli"); await p.waitForTimeout(400); }
  if(!(await p.locator("#pcli .pcl-cal-box").first().isVisible())) await p.locator("#pcli button.pcl-para").first().click();
  await p.locator("#pcli [data-pc=dia]", { hasText: "Amanhã" }).click(); await p.waitForTimeout(700);
  nM = T.mencoes.length;
  await p.fill("#pcli .pcl-rsp-tx", "Relatório pedido ao consultório.");
  await p.locator("#pcli [data-pc=resp-anotar]").click(); await p.waitForTimeout(900);
  conf("16 · a resposta avisa o Paulo (↩) e a tarefa segue aberta", T.mencoes.slice(nM).some(m => m.para_id === PAULO && /^↩ Amanda respondeu/.test(m.texto)) && !novas[0].concluida_em);
  conf("38 · a resposta aparece na conversa do painel", /Relatório pedido ao consultório\./.test(await p.locator("#pcli .pcl-tf-conv").innerText().catch(() => "")));
  await p.screenshot({ path: path.join(OUT, "4-painel.png") });
  await p.locator("#pcli [data-pc=fechar]").click(); await p.waitForTimeout(300);

  // 17-18 · o círculo da linha conclui e avisa o autor
  nM = T.mencoes.length; const nA1 = T.andamentos.length;
  const okA = () => T.andamentos.slice(nA1).filter(a => /^✔ /.test(a.texto || ""));
  await conc(novas[0].id); await p.waitForSelector("#pcm-ok");
  await p.screenshot({ path: path.join(OUT, "5-concluir.png") });
  await p.fill("[data-pcm=resultado]", "Relatório chegou"); await p.click("#pcm-ok"); await p.waitForTimeout(900);
  conf("17 · o círculo conclui a tarefa", !!novas[0].concluida_em);
  conf("18 · o Paulo recebe o aviso ✔ com o resultado", T.mencoes.slice(nM).some(m => m.para_id === PAULO && /^✔ Amanda concluiu.*Relatório chegou/.test(m.texto)));
  conf("18b · uma anotação ✔ apenas, com o resultado, sem o ✔ padrão repetido", okA().length === 1 && /Relatório chegou/.test(okA()[0].texto));
  // 29 · o Desfazer da conclusão reabre a tarefa e retira o aviso ✔ do Paulo; a Amanda conclui de novo
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(800);
  conf("29 · o Desfazer da conclusão reabre a tarefa e retira o aviso ✔", !novas[0].concluida_em && !T.mencoes.some(m => m.para_id === PAULO && /^✔ Amanda concluiu/.test(m.texto)));
  conf("29b · o Desfazer retira também a anotação ✔ do caso", okA().length === 0);
  await conc(novas[0].id); await p.waitForSelector("#pcm-ok");
  await p.click("#pcm-ok"); await p.waitForTimeout(900);
  conf("19 · a tarefa sob a anotação passa à linha de concluída", /Tarefa de Amanda concluída em/.test(await nota(p, aP).locator(".an-hist > summary").innerText().catch(() => "")));
  // 30 · depois de recarregar (a memória traz apenas as abertas), o selo concluído vem do cartão
  await p.evaluate(kid => { D.tarefasPorCaso.set(kid, (D.tarefasPorCaso.get(kid) || []).filter(t => !t.concluida_em)); return tqCarregar(D.casoPorId.get(kid)); }, k.id); await p.waitForTimeout(400);
  conf("30 · recarregadas as tarefas, a linha de concluída continua sob a anotação", /Tarefa de Amanda concluída em/.test(await nota(p, aP).locator(".an-hist > summary").innerText().catch(() => "")));
  await p.evaluate(a => { eu = D.colPorId.get(a); }, PAULO);

  // 20-21 · nível 3 da recepção: o próprio círculo à vista, o dos outros escondido
  await p.evaluate(kid => tqCarregar(D.casoPorId.get(kid)), k.id); await p.waitForTimeout(300);
  const vis = sel => p.evaluate(s => [...document.querySelectorAll(s)].map(e => getComputedStyle(e).display !== "none"), sel);
  await p.evaluate(() => document.documentElement.setAttribute("data-so-anotacao", ""));
  conf("20 · no nível 3 a linha da própria tarefa fica à vista, sem círculo (F1355)", (await vis(`.tq-it[data-tq="${tH1.id}"]`)).join() === "true" && await p.locator(`.tq-it[data-tq="${tH1.id}"] .tq-ok`).count() === 0);
  conf("21 · no nível 3 a linha do cartão segue à vista e abre a tarefa", (await vis(`.tq-it[data-tq="${tH1.id}"] button.tq-dsc`)).join() === "true" && /tqAbrir/.test(await p.locator(`.tq-it[data-tq="${tH1.id}"]`).getAttribute("onclick")));
  await p.evaluate(() => document.documentElement.removeAttribute("data-so-anotacao"));
  // 27 · a recepção conclui e escolhe a data do próximo passo
  await p.evaluate(async ([m, pa]) => { await guardarCfgApp("crm_transicao", JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [m]: 3, [pa]: 4 } })); eu = { ...D.colPorId.get(m), cargo: "recepcao" }; tqPedirPasso({ desc: "Ligar" }); }, [MARCOS, PAULO]);
  await p.waitForSelector("#pcm-ok");
  conf("27 · na recepção a conclusão oferece a data do próximo passo (Paulo, 21.12.2026, revoga o F1224)", await p.evaluate(() => soAnotacao()) && await p.locator("#modal .td-px").count() > 0 && await p.locator("#modal [data-pcm=resultado]").count() === 1);
  await p.click("#pcm-nao"); await p.waitForTimeout(200);
  await p.evaluate(async pa => { await guardarCfgApp("crm_transicao", JSON.stringify({ ligada: false })); eu = D.colPorId.get(pa); }, PAULO);

  // 22-24 · Meu Dia (F1347): a linha não tem círculo; o toque abre o painel da tarefa, e o Concluir dele conclui para Paulo e Amanda
  await p.evaluate(() => { fecharFicha && fecharFicha(false); visao = "meudia"; render(); }); await p.waitForTimeout(700);
  const md = p.locator(`.md-lin.md-tf[data-tq="${tH1.id}"]`);
  const col = await p.evaluate(() => [...document.querySelectorAll(".md-lista>.md-lin")].map(l => Math.round((l.querySelector(".pzc-dia") || l).getBoundingClientRect().left)));
  conf("22 · nenhuma linha do Meu Dia tem círculo, e o dia de todas as linhas fica na mesma coluna", await md.count() === 1 && await p.locator(".md-lin .md-ok, .md-lin .md-circ, .md-lin .tq-ok").count() === 0 && new Set(col).size === 1);
  if (new Set(col).size !== 1) console.log("colunas", JSON.stringify(col));
  conf("39 · a linha do Meu Dia segue o protótipo: cliente em negrito e embaixo o que fazer com quem pediu", /pedido por/.test(await p.locator(`.md-lin.md-tf[data-tq="${tH1.id}"] .pzc-sub`).innerText().catch(() => "")));
  await p.screenshot({ path: path.join(OUT, "3-meudia.png") });
  const lH1 = await p.evaluate(id => { const l = document.querySelector(`.md-lin.md-tf[data-tq="${id}"]`); return l && { sub: (l.querySelector(".pzc-sub") || {}).innerText || "", avs: l.querySelectorAll(".md-tf-avs .pz-av").length }; }, tH1.id);
  conf("49 · a linha do Meu Dia mostra a pessoa dela, e os outros atribuídos vão no \"com\"", lH1 && lH1.avs === 1 && /com Amanda/.test(lH1.sub));
  if (!(lH1 && /com Amanda/.test(lH1.sub))) console.log("lH1", JSON.stringify(lH1));
  const nA2 = T.andamentos.length;
  await p.evaluate(() => localStorage.setItem("crm_painel_cli", "1"));   // o painel lateral, desligado sob o webdriver
  await md.click(); await p.waitForSelector(`#pcli .an-tq[data-t="${tH1.id}"] [data-a=concluir]`, { timeout: 6000 }).catch(() => {});
  conf("22b · o nome do cliente no Meu Dia abre o painel completo, com a tarefa dentro das anotações (F1383)", await p.locator("#pcli .pcl-cab").count() === 1 && await p.locator("#pcli .pcl-tf").count() === 0);
  await p.click(`#pcli .an-tq[data-t="${tH1.id}"] [data-a=concluir]`); await p.waitForSelector("#pcm-ok", { timeout: 3000 }).catch(() => {});
  const pediuPasso = await p.locator("#modal [data-pcm=resultado]").count() === 1;
  if (await p.locator("#pcm-ok").count()) await p.click("#pcm-ok");
  await p.waitForTimeout(1200); await p.evaluate(() => { localStorage.removeItem("crm_painel_cli"); fecharPainelCli(); });
  conf("23 · concluir no Meu Dia conclui as duas linhas (Paulo e Amanda)", !!tH1.concluida_em && !!tH2.concluida_em);
  conf("28 · o Concluir do painel aberto pelo Meu Dia pede o Resultado e, sem ele, anota o ✔ ao To Do, como fazia o círculo", pediuPasso
    && T.andamentos.slice(nA2).filter(a => /^✔/.test(a.texto) && a.ao_todo === true && a.responde_a === tH1.andamento_id).length === 1);
  conf("24 · a linha sai do Meu Dia", await p.locator(`.md-lin[data-tq="${tH1.id}"], .md-lin[data-tq="${tH2.id}"]`).count() === 0);
  // 31 · o Desfazer do Meu Dia reabre as duas linhas
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(900);
  conf("31 · o Desfazer do Meu Dia reabre as linhas do Paulo e da Amanda e retira o ✔", !tH1.concluida_em && !tH2.concluida_em
    && !T.andamentos.slice(nA2).some(a => /^✔/.test(a.texto)));
  // 36 · a linha do Meu Dia abre o painel em modo tarefa: anotação de origem, Responder e troca de data
  await p.evaluate(() => { localStorage.setItem("crm_painel_cli", "1"); render(); }); await p.waitForTimeout(600);
  await p.locator(`.md-lin[data-tq="${tH1.id}"] .pzc-t`).click(); await p.waitForSelector(`#pcli .an-tq[data-t="${tH1.id}"] [data-a=reagendar]`, { timeout: 6000 }).catch(() => {});
  const temRsp = await p.locator(`#pcli .an-tq[data-t="${tH1.id}"] [data-a=responder]`).count() === 1;
  await p.click(`#pcli .an-tq[data-t="${tH1.id}"] [data-a=reagendar]`);
  await p.locator(`#pcli .an-tq[data-t="${tH1.id}"] [data-a=data]`, { hasText: "Amanhã" }).click(); await p.waitForTimeout(900);
  const amanhaUtil = await p.evaluate(() => maisDias(1));   // Amanhã = próximo dia útil; +3 some quando cai no mesmo dia
  conf("36 · pela linha do Meu Dia o painel traz o Responder e a troca de data vale para as duas linhas", temRsp && tH1.lembrar_em === amanhaUtil && tH2.lembrar_em === amanhaUtil);
  // 67 · Responder e Concluir: a resposta escrita é a anotação da conclusão, sem o ✔ padrão a mais
  const nA67 = T.andamentos.length;
  await p.evaluate(([kid, id]) => { fecharPainelCli(); tqAbrir(kid, id); }, [k.id, tH1.id]); await p.waitForSelector("#pcli .pcl-rsp-tx", { timeout: 5000 }).catch(() => {});   // o cartão Prazos e tarefas abre o painel da tarefa
  await p.fill("#pcli .pcl-rsp-tx", "Cliente avisado por telefone.");
  await p.locator("#pcli .pcl-tf [data-pc=concluir]").click(); await p.waitForSelector("#pcm-ok", { timeout: 3000 }).catch(() => {});
  const semRes67 = await p.locator("#modal [data-pcm=resultado]").count() === 0;
  if (await p.locator("#pcm-ok").count()) await p.click("#pcm-ok");
  await p.waitForTimeout(1200);
  const n67 = T.andamentos.slice(nA67);
  conf("67 · Responder e Concluir grava a resposta uma vez e não acrescenta o ✔ padrão", !!tH1.concluida_em && semRes67
    && n67.filter(a => a.texto === "Cliente avisado por telefone.").length === 1 && !n67.some(a => /^✔ /.test(a.texto || "")));
  if (!(semRes67 && !n67.some(a => /^✔ /.test(a.texto || "")))) console.log("n67", semRes67, JSON.stringify(n67.map(a => a.texto)));
  // 68 · F64 pelo painel: a tarefa da anotação com [PRAZO] baixa o prazo do caso ao concluir, e o Desfazer o devolve
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(900);
  const aH0 = aH.texto; aH.texto += " [PRAZO 20.01.2027]"; k.prazo = "2027-01-20";
  await p.evaluate(([kid, andId, tx]) => { D.casoPorId.get(kid).prazo = "2027-01-20"; const a = (D._andsFicha || []).find(x => x.id === andId); if (a) a.texto = tx; }, [k.id, aH.id, aH.texto]);
  await p.evaluate(([kid, id]) => { tqConcluir(kid, id, true); }, [k.id, tH1.id]); await p.waitForSelector("#pcm-ok", { timeout: 3000 }).catch(() => {});
  if (await p.locator("#pcm-ok").count()) await p.click("#pcm-ok");
  await p.waitForTimeout(1200);
  const av68 = await p.textContent("#aviso").catch(() => ""), pz68 = await p.evaluate(kid => D.casoPorId.get(kid).prazo, k.id);
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(900);
  const pz68b = await p.evaluate(kid => D.casoPorId.get(kid).prazo, k.id);
  conf("68 · concluir pelo painel a tarefa do [PRAZO] baixa o prazo do caso, e o Desfazer o devolve", !!tH1.concluida_em === false && !pz68 && /prazo fatal de 20\.01\.2027 baixado junto/.test(av68) && pz68b === "2027-01-20");
  if (pz68 || pz68b !== "2027-01-20") console.log("f68", pz68, pz68b, av68);
  // 68b · F236 fora da ficha: com outra tarefa de quem executa ainda aberta na mesma anotação, concluir pelo painel não baixa o prazo
  const tO = tf(aH, AMANDA, 5);
  await p.evaluate(([kid, t]) => { tarefaNaMemoria(t); return tqCarregar(D.casoPorId.get(kid)); }, [k.id, tO]);
  await p.evaluate(([kid, id]) => { tqConcluir(kid, id, true); }, [k.id, tH1.id]); await p.waitForSelector("#pcm-ok", { timeout: 3000 }).catch(() => {});
  if (await p.locator("#pcm-ok").count()) await p.click("#pcm-ok");
  await p.waitForTimeout(1200);
  const pz68c = await p.evaluate(kid => D.casoPorId.get(kid).prazo, k.id), av68c = await p.textContent("#aviso").catch(() => "");
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(900);
  conf("68b · com outra tarefa de quem executa aberta na mesma anotação, o prazo fica (F236), mesmo fora da ficha", !!tH1.concluida_em === false && pz68c === "2027-01-20" && !/baixado junto/.test(av68c));
  if (pz68c !== "2027-01-20") console.log("f68b", pz68c, av68c, tO.concluida_em, await p.evaluate(([kid, id]) => [((D.tarefasPorCaso.get(kid) || []).map(x => x.id + ":" + x.concluida_em)).join(" "), JSON.stringify(((_TQ.get(kid) || {}).abertas || []).map(r => r.ids))], [k.id, tO.id]));
  T.andamento_tarefas.splice(T.andamento_tarefas.indexOf(tO), 1);
  await p.evaluate(([kid, id]) => { D.tarefasPorCaso.set(kid, (D.tarefasPorCaso.get(kid) || []).filter(x => x.id !== id)); return tqCarregar(D.casoPorId.get(kid)); }, [k.id, tO.id]);
  aH.texto = aH0; k.prazo = null; await p.evaluate(kid => { D.casoPorId.get(kid).prazo = null; }, k.id);
  await p.evaluate(() => { fecharPainelCli(); localStorage.removeItem("crm_painel_cli"); });
  // 32 · a tarefa que repete: cada atribuído conclui a própria linha e ganha a própria rodada
  const nTf = T.andamento_tarefas.length;
  await p.evaluate(id => concluirDeVez(id, ""), tR1.id); await p.waitForTimeout(900);
  const rod = T.andamento_tarefas.slice(nTf);
  conf("32 · na tarefa que repete, concluir a do Paulo não conclui a da Amanda e a rodada nova é do Paulo", !!tR1.concluida_em && !tR2.concluida_em && rod.length === 1 && rod[0].colaborador_id === PAULO && !!rod[0].repetir);
  // 33 · o administrador com so_leitura (F660) continua em Quem faz
  conf("33 · o administrador com so_leitura ligado aparece em Quem faz", await p.evaluate(id => pessoasQueFazem().some(c => c.id === id), PAULO));
  // 34 · o círculo do cartão numa tarefa que repete, clicado pela Amanda, conclui apenas a linha dela
  const nTf2 = T.andamento_tarefas.length;
  await abrirCaso(p);
  await p.evaluate(a => { eu = { ...eu, id: a }; }, AMANDA);
  await conc(tS1.id); await p.waitForTimeout(900);
  const rod2 = T.andamento_tarefas.slice(nTf2);
  conf("34 · a Amanda clica o círculo da tarefa que repete: conclui a linha dela, não a do Paulo", !!tS2.concluida_em && !tS1.concluida_em && rod2.length === 1 && rod2[0].colaborador_id === AMANDA);
  // 35 · na tarefa que repete, quem não está atribuído não vê o círculo; o atribuído vê "Concluir a sua rodada"
  await p.evaluate(() => repintarFicha()); await p.waitForTimeout(500);
  conf("35 · nenhuma linha aberta do cartão mostra círculo de concluir (F1355)", await p.locator(".tq-it:not(.tq-feita) .tq-ok").count() === 0);
  await p.evaluate(a => { eu = D.colPorId.get(a); }, PAULO);

  // 40-42 · o prazo fatal do + Tarefa do cartão (sem anotação): o selo no painel, a linha do Meu Dia e o Desfazer que tira o caso da fila
  const fatalPeloCartao = async oque => {
    await p.evaluate(kid => { tarefaDaAnotacao(kid, null); }, k.id); await p.waitForSelector("#pcm-ok");   // F1427 · sem botão no cabeçalho
    await p.fill("[data-pcm=oque]", oque);
    await p.locator(".td-dia", { hasText: /^Hoje ·/ }).click();
    await p.locator(".td-jan details.tj-mais summary").click(); await p.locator("[data-pcm=fatal]").check();
    const n0 = T.andamento_tarefas.length; await p.click("#pcm-ok"); await p.waitForTimeout(1000);
    return T.andamento_tarefas.slice(n0)[0];
  };
  const kBanco = () => T.casos.find(x => x.id === k.id);
  const faseAntes = kBanco().fase;
  const tF = await fatalPeloCartao("Recurso ao CRPS");
  const naFila = !!tF && tF.natureza === "fatal" && kBanco().mover_para === "🗓 Tarefas com Prazo";
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(900);
  conf("40 · o Desfazer do prazo fatal apaga a tarefa e devolve o caso à lista e à fase de antes", naFila && !T.andamentos.some(a => a.id === tF.andamento_id)   // a tarefa sai em cascata no banco real
    && kBanco().fase === faseAntes && !kBanco().mover_para && !kBanco().prazo);
  const tF2 = await fatalPeloCartao("Recurso ao CRPS");
  await p.locator(`.tq-it[data-tq="${tF2.id}"]`).click(); await p.waitForSelector("#pcli .pcl-tf"); await p.waitForTimeout(400);
  conf("41 · o painel da tarefa de prazo fatal diz Prazo fatal", (await p.locator("#pcli .pcl-tf .pcl-tipo.fatal").innerText().catch(() => "")).trim() === "Prazo fatal");
  await p.screenshot({ path: path.join(OUT, "7-painel-fatal.png") });
  // 45 · a conversa que não carrega diz que falhou, em vez de "Sem respostas ainda"
  await p.evaluate(() => { _pcli.tq.conv = null; _pcli.tq.convErro = true; pcliMontar(); }); await p.waitForTimeout(200);
  conf("45 · a falha ao carregar as respostas aparece como falha", /Não consegui carregar as respostas/.test(await p.locator("#pcli .pcl-tf-conv").innerText()));
  await p.evaluate(() => fecharPainelCli());
  await p.evaluate(() => { fecharFicha && fecharFicha(false); visao = "meudia"; render(); }); await p.waitForTimeout(700);
  conf("42 · a linha do Meu Dia da tarefa de prazo fatal diz Prazo fatal", /^Prazo fatal · Recurso ao CRPS/.test(await p.locator(`.md-lin.md-tf[data-tq="${tF2.id}"] .pzc-sub`).innerText().catch(() => "")));
  await p.screenshot({ path: path.join(OUT, "6-meudia-fatal.png") });
  // 43 · a contagem do uso lê o caminho gravado em cada tarefa
  const uso = await p.evaluate(async () => { document.body.insertAdjacentHTML("beforeend", `<div id="uso-t">${cfgUsoTarefas()}</div>`); await contarUsoTarefas();
    const t = document.getElementById("cfg-uso-tf").innerText; document.getElementById("uso-t").remove(); return t; });
  conf("43 · a contagem do uso lê o caminho gravado: o + Tarefa conta, a tarefa sem caminho não", /^\+ Tarefa \d+/.test(uso) && !/Escrever/.test(uso));
  // 44 · a recepção: janela com Hoje e Amanhã e painel sem troca de data
  await abrirCaso(p);
  await p.evaluate(async ([m, pa]) => { await guardarCfgApp("crm_transicao", JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [m]: 3, [pa]: 4 } })); eu = { ...D.colPorId.get(m), cargo: "recepcao" }; }, [MARCOS, PAULO]);
  await p.evaluate(([kid, aid]) => { tarefaDaAnotacao(kid, aid); }, [k.id, aP.id]); await p.waitForSelector("#pcm-ok");
  const diasRec = (await p.locator(".td-jan .td-dia").allInnerTexts()).map(t => t.split(" ·")[0]).join("|");
  const escolher = await p.locator(".td-jan .tj-outra").count();
  await p.click("#pcm-nao"); await p.waitForTimeout(200);
  // a linha da tarefa que a recepção não recebeu guarda a vaga do círculo: a caixa do dia não sai da coluna
  await p.evaluate(() => repintarFicha()); await p.waitForSelector(`.tq-it[data-tq="${tF2.id}"]`, { timeout: 3000 }).catch(() => {});
  const lay = await p.evaluate(id => { const l = document.querySelector(`.tq-it[data-tq="${id}"]`); if (!l) return null;
    const x = s => { const e = l.querySelector(s); return e ? Math.round(e.getBoundingClientRect().left - l.getBoundingClientRect().left) : -1; };
    return { ok: l.querySelectorAll(".tq-ok").length, vago: l.querySelectorAll(".tq-ok-vago").length, dia: x(".tq-dia"), dsc: x(".tq-dsc") }; }, tF2.id);
  await p.locator(`.tq-it[data-tq="${tF2.id}"]`).click(); await p.waitForSelector("#pcli .pcl-tf"); await p.waitForTimeout(300);
  conf("44 · a recepção escolhe a data ao criar (Paulo, 21.12.2026, revoga o F1224); o prazo fatal não troca de data e ela conclui apenas o que recebeu", diasRec.replace("|+3", "") === "Hoje|Amanhã|+7" && escolher === 1 && await p.locator("#pcli [data-pc=dia], #pcli [data-pc=outra]").count() === 0
    && await p.locator("#pcli .pcl-tf [data-pc=concluir]").count() === 0);   // a recepção conclui só o que recebeu
  conf("46 · sem círculo em linha aberta (F1355), o dia abre a linha e o que fazer vem ao lado", lay && lay.ok === 0 && lay.vago === 0 && lay.dia >= 0 && lay.dsc >= 40); if (!lay || lay.dia < 0) console.log("lay", JSON.stringify(lay));
  // 51 · no Meu Dia a recepção não conclui a tarefa de outra pessoa
  await p.evaluate(() => { fecharPainelCli(); fecharFicha && fecharFicha(false); visao = "meudia"; filtroDia = null; render(); }); await p.waitForTimeout(700);
  const mdRec = await p.evaluate(id => ({ linha: !!document.querySelector(`.md-lin[data-tq="${id}"]`), ok: document.querySelectorAll(`.md-lin .md-ok`).length }), tF2.id);
  let concRec = -1;
  if (mdRec.linha) { await p.evaluate(() => localStorage.setItem("crm_painel_cli", "1")); await p.click(`.md-lin[data-tq="${tF2.id}"]`);
    await p.waitForSelector(`#pcli .an-tq[data-t="${tF2.id}"]`, { timeout: 6000 }).catch(() => {});
    concRec = await p.locator(`#pcli .an-tq[data-t="${tF2.id}"]`).count() ? await p.locator(`#pcli .an-tq[data-t="${tF2.id}"] [data-a=concluir]`).count() : -1;
    await p.evaluate(() => { localStorage.removeItem("crm_painel_cli"); fecharPainelCli(); }); }
  conf("51 · no Meu Dia a recepção não conclui a tarefa de outra pessoa: sem círculo na linha e sem Concluir no painel que ela abre", mdRec.ok === 0 && concRec === 0) || console.log("51", JSON.stringify(mdRec), concRec);
  if (!mdRec.linha) console.log("aviso 51: a linha de Paulo não aparece no Meu Dia da recepção", JSON.stringify(mdRec));
  await p.evaluate(async pa => { fecharPainelCli(); await guardarCfgApp("crm_transicao", JSON.stringify({ ligada: false })); eu = D.colPorId.get(pa); }, PAULO);
  // 47 · o prazo fatal concluído pelo círculo do cartão baixa o prazo do caso, como no Meu Dia
  await abrirCaso(p); await p.waitForSelector(`.tq-it[data-tq="${tF2.id}"]`, { timeout: 3000 }).catch(() => {});
  await conc(tF2.id); await p.waitForTimeout(1200);
  const kF = kBanco(), tF2b = T.andamento_tarefas.find(x => x.id === tF2.id);
  conf("47 · o círculo do cartão conclui o prazo fatal e baixa o prazo do caso", !!(tF2b && tF2b.concluida_em) && !kF.prazo && kF.mover_para !== "🗓 Tarefas com Prazo");
  await p.evaluate(kid => tqFeitas(kid), k.id); await p.waitForTimeout(300);
  conf("50 · a linha concluída do prazo fatal não reabre pelo ✓ (o prazo volta pelo Desfazer do aviso)", await p.locator(".tq-it.tq-feita.pzc-c-fatal button.tq-ok").count() === 0
    && await p.locator(".tq-it.tq-feita.pzc-c-fatal").count() >= 1);
  await p.evaluate(kid => tqFeitas(kid), k.id);
  if (!(tF2b && tF2b.concluida_em && !kF.prazo)) console.log("kF", JSON.stringify({ prazo: kF.prazo, mover: kF.mover_para, conc: tF2b && tF2b.concluida_em }));
  // 48 · a tarefa sem anotação (com título) mostra o título no painel, e não uma anotação que só cita a mesma data
  const dT = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), dm = dT.slice(8, 10) + "/" + dT.slice(5, 7);
  T.andamentos.push({ id: "a0000000-0000-0000-0000-0000000000f8", caso_id: k.id, autor_id: PAULO, texto: `Cliente viaja em ${dm} e volta depois.`, criado_em: new Date().toISOString() });
  T.andamento_tarefas.push({ id: "f0000000-0000-0000-0000-0000000000f8", caso_id: k.id, colaborador_id: PAULO, andamento_id: null, titulo: "Ligar ao INSS sobre a carta",
    lembrar_em: dT, natureza: "compromisso", papel: "executa", criado_em: new Date().toISOString() });
  await abrirCaso(p); await p.waitForSelector('.tq-it[data-tq="f0000000-0000-0000-0000-0000000000f8"]', { timeout: 3000 }).catch(() => {});
  await p.locator('.tq-it[data-tq="f0000000-0000-0000-0000-0000000000f8"]').click().catch(() => {}); await p.waitForTimeout(800);
  const ped = await p.locator("#pcli .pcl-tf-ped").innerText().catch(() => "");
  conf("48 · a tarefa sem anotação mostra o próprio título no painel", /Ligar ao INSS sobre a carta/.test(ped) && !/viaja/.test(ped));
  if (!/Ligar ao INSS/.test(ped)) console.log("ped", JSON.stringify(ped));
  // 53 · a porta de origem (WhatsApp) age depois da tarefa criada e o Desfazer da tarefa desfaz também o que ela fez
  await p.evaluate(([kid, aid]) => { window._t53 = { q: null, desf: 0 };
    tarefaDaAnotacao(kid, aid, null, { data: maisDias(7), depois: async q => { window._t53.q = q; return async () => { window._t53.desf++; }; } }); }, [k.id, aP.id]);
  await p.waitForSelector("#pcm-ok"); const dia53 = await p.locator(".td-jan [data-pcm=data]").inputValue();
  await p.click("#pcm-ok"); await p.waitForTimeout(900);
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(700);
  const t53 = await p.evaluate(() => window._t53);
  conf("53 · a janela abre na data trazida pela porta de origem, e o Desfazer chama o desfazer dela", dia53 === await p.evaluate(() => maisDias(7)) && Array.isArray(t53.q) && t53.q.length >= 1 && t53.desf === 1);
  if (t53.desf !== 1) console.log("t53", JSON.stringify(t53), dia53);
  // 52 · o rascunho do Responder não passa de uma tarefa para outra
  await p.fill("#pcli .pcl-tf .pcl-rsp-tx", "RASCUNHO DA TAREFA A");
  T.andamento_tarefas.push({ id: "f0000000-0000-0000-0000-0000000000f9", caso_id: k.id, colaborador_id: PAULO, andamento_id: null, titulo: "Pedir a carta de concessão",
    lembrar_em: dT, natureza: "compromisso", papel: "executa", criado_em: new Date().toISOString() });
  await p.evaluate(kid => tqCarregar(D.casoPorId.get(kid)), k.id); await p.waitForSelector('.tq-it[data-tq="f0000000-0000-0000-0000-0000000000f9"]', { timeout: 3000 }).catch(() => {});
  await p.locator('.tq-it[data-tq="f0000000-0000-0000-0000-0000000000f9"]').click().catch(() => {}); await p.waitForTimeout(600);
  const r52 = { ped: await p.locator("#pcli .pcl-tf-ped").innerText().catch(() => ""), tx: await p.locator("#pcli .pcl-tf .pcl-rsp-tx").inputValue().catch(() => "?") };
  conf("52 · o rascunho do Responder fica na tarefa em que foi escrito", /Pedir a carta/.test(r52.ped) && r52.tx === "");
  if (!(/Pedir a carta/.test(r52.ped) && r52.tx === "")) console.log("r52", JSON.stringify(r52));
  // 54 · pelo teclado: abrir a tarefa leva o foco ao painel, e fechar devolve o foco à linha
  await p.evaluate(() => fecharPainelCli()); await p.waitForTimeout(200);
  await p.locator('.tq-it[data-tq="f0000000-0000-0000-0000-0000000000f9"] .tq-dsc').focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(700);
  const f54a = await p.evaluate(() => !!document.getElementById("pcli")?.contains(document.activeElement));
  await p.keyboard.press("Enter"); await p.waitForTimeout(400);   // o foco está no × do painel
  const f54b = await p.evaluate(() => ({ aberto: !!document.getElementById("pcli"), linha: !!document.activeElement?.closest('.tq-it[data-tq="f0000000-0000-0000-0000-0000000000f9"]') }));
  conf("54 · o painel recebe o foco ao abrir pelo teclado e o devolve à linha ao fechar", f54a && !f54b.aberto && f54b.linha);
  if (!(f54a && !f54b.aberto && f54b.linha)) console.log("f54", f54a, JSON.stringify(f54b));
  // 55 · o + Tarefa do WhatsApp sem Retorno não usa a Atribuição oculta: não marca quem faz nem reatribui o caso
  T.atribuicoes.push({ caso_id: k.id, colaborador_id: AMANDA });
  await p.evaluate(([kid, am]) => { window.repintarAnotZap = () => {}; const s0 = document.createElement("select"); s0.id = "za-atr"; s0.hidden = true;
    s0.innerHTML = `<option value="${am}" selected>A</option>`; document.body.appendChild(s0);
    zapAnot = { r: { caso_id: kid, texto: "Cliente pediu a cópia do processo.", retorno: "" }, sel: new Set() }; gravarAnotZap(true); }, [k.id, AMANDA]);
  await p.waitForSelector("#pcm-ok", { timeout: 4000 }).catch(() => {});
  const ab55 = await p.locator("#pcm-ok").count(), am55 = await p.evaluate(am => !!document.querySelector(`[data-pcm=quem][value="${am}"]:checked`), AMANDA);
  await p.click("#pcm-ok").catch(() => {}); await p.waitForTimeout(900);
  const atr55 = T.atribuicoes.filter(x => x.caso_id === k.id).map(x => x.colaborador_id);
  conf("55 · o + Tarefa do WhatsApp sem Retorno não marca nem reatribui pela Atribuição oculta", ab55 === 1 && !am55 && atr55.includes(PAULO) && atr55.includes(AMANDA));
  if (am55 || !atr55.includes(AMANDA)) console.log("t55", am55, JSON.stringify(atr55));
  await p.evaluate(() => { document.getElementById("za-atr")?.remove(); fecharPainelCli(); });
  // 56 · o foco volta à linha mesmo depois de o cartão ser redesenhado por uma ação do painel
  const F9 = '.tq-it[data-tq="f0000000-0000-0000-0000-0000000000f9"]';
  await abrirCaso(p); await p.waitForSelector(F9, { timeout: 3000 }).catch(() => {});
  await p.locator(F9 + " .tq-dsc").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(600);
  await p.evaluate(kid => tqCarregar(D.casoPorId.get(kid)), k.id); await p.waitForTimeout(500);
  await p.locator("#pcli .pcl-x").first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(400);
  const f56 = await p.evaluate(sel => !!document.activeElement?.closest(sel), F9);
  conf("56 · o foco volta à linha redesenhada ao fechar o painel", f56);
  // 57 · o Esc fecha o painel e mantém a ficha do cliente aberta
  await p.locator(F9 + " .tq-dsc").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(600);
  await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  const f57 = await p.evaluate(() => ({ painel: !!document.getElementById("pcli"), ficha: !!clienteAberto }));
  conf("57 · o Esc fecha só o painel, sem fechar a ficha", !f57.painel && f57.ficha); if (f57.painel || !f57.ficha) console.log("f57", JSON.stringify(f57));
  // 60 · o Esc de um campo em edição (que trata o próprio Esc) não fecha o painel
  await p.locator(F9 + " .tq-dsc").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(600);
  await p.evaluate(() => { const i = document.createElement("input"); i.id = "t60"; i.onkeydown = e => { if (e.key === "Escape") { e.stopPropagation(); i.dataset.esc = "1"; } };
    document.querySelector(".ficha, #ficha, main, body").appendChild(i); i.focus(); });
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  const f60 = await p.evaluate(() => ({ painel: !!document.getElementById("pcli"), campo: document.getElementById("t60")?.dataset.esc === "1" }));
  conf("60 · o Esc do campo em edição fica com o campo e o painel segue aberto", f60.painel && f60.campo);
  await p.evaluate(() => { document.getElementById("t60")?.remove(); fecharPainelCli(); });
  // 58 · Ctrl+Enter duas vezes grava uma resposta só
  await p.locator(F9 + " .tq-dsc").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(600);
  const n58 = T.andamentos.length;
  await p.evaluate(() => { const p = document.getElementById("pcli"); p.querySelector(".pcl-rsp-tx").value = "Resposta única"; pcliResponder(p, false); pcliResponder(p, false); });
  await p.waitForTimeout(900);
  conf("58 · dois envios seguidos do Responder gravam uma resposta só", T.andamentos.length - n58 === 1 && T.andamentos.filter(x => x.texto === "Resposta única").length === 1);
  await p.evaluate(() => fecharPainelCli());
  // 61 · concluir de novo a tarefa já concluída (segundo clique antes do redesenho) não grava outra conclusão
  const n61 = T.andamentos.length;
  await p.evaluate(async kid => { await tqCarregar(D.casoPorId.get(kid)); await concluirDeVez("f0000000-0000-0000-0000-0000000000f9", ""); await concluirDeVez("f0000000-0000-0000-0000-0000000000f9", ""); }, k.id);
  await p.waitForTimeout(500);
  const c61 = T.andamento_tarefas.find(x => x.id === "f0000000-0000-0000-0000-0000000000f9");
  conf("61 · a segunda conclusão da mesma tarefa não grava nada", !!(c61 && c61.concluida_em) && T.andamentos.length - n61 <= 1);
  if (!(c61 && c61.concluida_em) || T.andamentos.length - n61 > 1) console.log("t61", !!(c61 && c61.concluida_em), T.andamentos.length - n61);
  // 62 · o Esc no Responder com texto não fecha o painel nem perde o rascunho
  await p.evaluate(kid => tqCarregar(D.casoPorId.get(kid)).then(() => repintarFicha()), k.id); await p.waitForTimeout(400);
  const a62 = await p.evaluate(() => { const r = [..._TQ.values()].flatMap(q => q.abertas)[0]; return r ? r.id : ""; });
  if (a62) { await p.locator(`.tq-it[data-tq="${a62}"] .tq-dsc`).first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(600); }
  const tem62 = await p.evaluate(() => !!document.querySelector("#pcli .pcl-rsp-tx"));
  if (tem62) { await p.locator("#pcli .pcl-rsp-tx").fill("Rascunho do Esc"); await p.keyboard.press("Escape"); await p.waitForTimeout(300); }
  const r62 = await p.evaluate(() => [!!_pcli, document.querySelector("#pcli .pcl-rsp-tx")?.value || ""]);
  conf("62 · o Esc no Responder escrito deixa o painel aberto com o rascunho", tem62 && r62[0] && r62[1] === "Rascunho do Esc");
  if (!(tem62 && r62[0])) console.log("t62", a62, tem62, JSON.stringify(r62));
  await p.evaluate(() => { const t = document.querySelector("#pcli .pcl-rsp-tx"); if (t) t.value = ""; fecharPainelCli(); });
  // 63 · a recepção reagenda a tarefa do CRM (Paulo, 21.12.2026, revoga o F1224) e a tarefa pessoal dela
  const r63 = await p.evaluate(async ([m, pa]) => { await guardarCfgApp("crm_transicao", JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [m]: 3, [pa]: 4 } })); eu = { ...D.colPorId.get(m), cargo: "recepcao" };
    const r = [soAnotacao(), reagendavel({ tc: { natureza: "compromisso" } }), reagendavel({ t: { id: "x" } })];
    await guardarCfgApp("crm_transicao", JSON.stringify({ ligada: false })); eu = D.colPorId.get(pa); return r; }, [MARCOS, PAULO]);
  conf("63 · a recepção reagenda a tarefa do CRM e a própria tarefa pessoal", r63[0] === true && r63[1] === true && r63[2] === true);
  // 59 · o clique duplo no + Tarefa do WhatsApp grava uma anotação só; cancelar a janela avisa que o retorno não foi criado
  const n59 = T.andamentos.filter(x => /^WhatsApp · manual/.test(x.texto || "")).length;
  await p.evaluate(kid => { window.repintarAnotZap = () => {};
    zapAnot = { r: { caso_id: kid, texto: "Cliente mandou o laudo.", retorno: maisDias(7) }, sel: new Set() }; gravarAnotZap(true); gravarAnotZap(true); }, k.id);
  const jan59 = await p.waitForSelector("#pcm-nao", { timeout: 4000 }).then(() => 1, () => 0); await p.click("#pcm-nao").catch(() => {}); await p.waitForTimeout(700);
  const av59 = await p.evaluate(() => ["aviso-extra", "aviso"].map(i => document.getElementById(i)?.innerText || "").join(" | "));
  const d59 = T.andamentos.filter(x => /^WhatsApp · manual/.test(x.texto || "")).length - n59;
  conf("59 · o + Tarefa do WhatsApp grava uma anotação no clique duplo e avisa quando a janela é cancelada", d59 === 1 && /sem tarefa/.test(av59) && /não foi criado/.test(av59));
  if (d59 !== 1 || !/sem tarefa/.test(av59)) console.log("t59", d59, jan59, JSON.stringify(av59), await p.evaluate(() => [typeof _tdGravando !== "undefined" && _tdGravando, !!document.getElementById("modal")?.innerHTML]));
  // 64 · a janela do + Tarefa do WhatsApp recusada (ninguém em Quem faz) diz o motivo no aviso final
  await p.evaluate(kid => { zapAnot = { r: { caso_id: kid, texto: "Cliente pediu retorno.", retorno: "" }, sel: new Set() }; gravarAnotZap(true); }, k.id);
  const jan64 = await p.waitForSelector("#pcm-ok", { timeout: 4000 }).then(() => 1, () => 0);
  if (jan64) { await p.evaluate(() => document.querySelectorAll("#modal [data-pcm=quem]:checked").forEach(c => { c.checked = false; c.dispatchEvent(new Event("change", { bubbles: true })); })); await p.click("#pcm-ok"); await p.waitForTimeout(700); }
  const av64 = await p.evaluate(() => ["aviso-extra", "aviso"].map(i => document.getElementById(i)?.innerText || "").join(" | "));
  conf("64 · a tarefa recusada no WhatsApp mantém o motivo no aviso", jan64 && /sem tarefa: escolha a pessoa em Atribuído a/.test(av64));
  if (!jan64 || !/escolha a pessoa em Atribuído a/.test(av64)) console.log("t64", jan64, JSON.stringify(av64));
  // 65 · a tarefa concluída do próprio atribuído tem o ✓ de reabrir fora da regra que esconde o concluir da recepção
  const h65 = await p.evaluate(kid => tqLinha(kid, { id: "x65", ids: ["x65"], quem: [eu.id], natureza: "compromisso", lembrar_em: hoje(), concluida_em: new Date().toISOString(), desc: "Teste" }, true), k.id);
  conf("65 · o ✓ de reabrir a própria tarefa leva tf-minha", /class="tq-ok feito tf-minha"/.test(h65));
  // 66 · o Reagendar em lote (linha crua da tarefa, sem desc) nomeia a tarefa no aviso a quem a pediu
  const a66 = and(-1, PAULO, "Pedir o PPP da empresa. Depois conferir."), t66 = tf(a66, AMANDA, -1);
  const n66 = T.mencoes.length;
  await p.evaluate(async ([am, tid]) => { eu = D.colPorId.get(am); const [tc] = await api(`/rest/v1/andamento_tarefas?id=eq.${tid}&select=*`) || []; _reagVenc = [{ tc, data: tc.lembrar_em }]; await aplicarReagendar(maisDias(3)); }, [AMANDA, t66.id].map(String)).catch(e => console.log("t66 erro", e.message));
  await p.waitForTimeout(500);
  const m66 = T.mencoes.slice(n66).find(m => m.para_id === PAULO && /^🗓 Amanda mudou a tarefa/.test(m.texto));
  conf("66 · o aviso do Reagendar em lote diz qual tarefa mudou", !!m66 && /Pedir o PPP da empresa/.test(m66.texto));
  if (!m66 || !/Pedir o PPP da empresa/.test(m66.texto)) console.log("t66", m66 && m66.texto, JSON.stringify(T.andamento_tarefas.find(x => x.id === t66.id)), JSON.stringify(T.mencoes.slice(n66)));
  await p.evaluate(pa => { eu = D.colPorId.get(pa); }, PAULO);
  await ctx.close();

  // 25 · celular
  ({ p, ctx } = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true }));
  await abrirCaso(p);
  conf("25 · no celular a anotação com o selo e o + Tarefa não rola de lado", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.screenshot({ path: path.join(OUT, "4-celular.png"), fullPage: false });
  await ctx.close();

  console.log("=== F1338 · + Tarefa em cada anotação ===");
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
