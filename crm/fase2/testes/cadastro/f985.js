// F985 · cartão Prazos e tarefas: selo, data com contagem, Ver com a anotação de origem, concluídas no rodapé; sem campo de criar.
// Banco simulado e dados fictícios. Uso: node f985.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f985";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const base = (c, extra) => ({ id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300), ...extra });
const cli = nome => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) }; T.clientes.push(c); return c; };
const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n, o.h || "12:00"),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; delete a.h; T.andamentos.push(a);
  T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO }); return a; };


const c1 = cli("Cliente Teste");
const k1 = base(c1, { origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(6) });
T.casos.push(k1); T.atribuicoes.push({ caso_id: k1.id, colaborador_id: PAULO });
const br = n => iso(n).split("-").reverse().join("/");
const nota = and(k1, -1, `⏰ [PRAZO ${iso(6).split("-").reverse().join(".")}] Manifestar sobre o laudo pericial. Tarefa Paulo ${br(3).slice(0,5)}.`);
const outra = and(k1, -3, `Cobrar documentos do cliente até ${br(14).slice(0,5)}.`);
T.andamento_tarefas.push({ id: id("t"), andamento_id: nota.id, caso_id: k1.id, colaborador_id: PAULO, lembrar_em: iso(3), concluida_em: null, natureza: "compromisso", titulo: null, pai_id: null, criado_em: ts(-1) });
T.andamento_tarefas.push({ id: id("t"), andamento_id: outra.id, caso_id: k1.id, colaborador_id: MARCOS, lembrar_em: iso(14), concluida_em: null, natureza: "compromisso", titulo: null, pai_id: null, criado_em: ts(-3) });
T.andamento_tarefas.push({ id: id("t"), andamento_id: outra.id, caso_id: k1.id, colaborador_id: PAULO, lembrar_em: iso(-2), concluida_em: ts(-2), natureza: "compromisso", titulo: null, pai_id: null, criado_em: ts(-5) });
and(k1, -6, "Perícia judicial designada."); and(k1, -8, "Cliente avisado."); and(k1, -9, "Processo distribuído.");
const c2 = cli("Cliente Teste Sem Tarefa");
const k2 = base(c2, { origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(9) });
T.casos.push(k2); T.atribuicoes.push({ caso_id: k2.id, colaborador_id: PAULO });
and(k2, -1, "Retorno sem carimbo de prazo.");
const c3 = cli("Cliente Teste Com To Do");
const k3 = base(c3, { origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(4), todo_prazo: iso(4), todo_task_id: "TD-F1006" });
T.casos.push(k3); T.atribuicoes.push({ caso_id: k3.id, colaborador_id: PAULO });
and(k3, -1, "Anotação sem tarefa no CRM.");

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }   // o ícone do AdvPrev só existe em docs/crm
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const pagina = async (opc, c, k) => {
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
    await p.evaluate(([cid, kid]) => { abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }); }, [c.id, k.id]);
    await p.waitForSelector(".db-dash");
    await p.waitForTimeout(400);
    return { p, ctx };
  };
  const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }, sel);

  let { p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } }, c1, k1);
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  const linhas = await p.locator(".tq .tq-it").evaluateAll(es => es.map(e => e.innerText.replace(/\s+/g, " ")));
  // F1090: cabeçalho rosa com texto vermelho escuro e linha vermelha interna embaixo (mescla aprovada pelo Paulo, 05.12)
  conf("cabeçalho rosa Prazos e tarefas com a contagem e linha vermelha", /Prazos e tarefas\s*3/i.test(await p.locator(".tq .tq-cab").innerText()) && await p.evaluate(() => { const s = getComputedStyle(document.querySelector(".tq-cab")); return s.backgroundColor === "rgb(252, 238, 237)" && s.color === "rgb(140, 29, 24)" && s.boxShadow.includes("rgb(179, 38, 30)"); }));
  conf("três linhas em ordem de data, a tarefa, o prazo fatal e a do Marcos", linhas.length === 3 && !/Prazo fatal/.test(linhas[0]) && /Prazo fatal/.test(linhas[1]) && /M/.test(linhas[2]));
  conf("contagem em dias, em vermelho até 3 dias", /em 3 dias/.test(await p.locator(".tq .tq-it .tq-dia").first().getAttribute("title")) && await p.locator(".tq .tq-it").first().evaluate(e => e.classList.contains("tq-urg"))
    && /em 6 dias/.test(await p.locator(".tq .tq-it .tq-dia").nth(1).getAttribute("title")));
  conf("a descrição vem da anotação, sem o carimbo", /Manifestar sobre o laudo pericial/.test(linhas[1]) && !/\[PRAZO/.test(linhas[1]));
  conf("sem campo de criar tarefa no cartão", await p.locator(".tq input, .tq textarea").count() === 0);
  // F1099: Prazos e tarefas na coluna da esquerda, no lugar do cartão da espécie; o Escrever segue dentro dos Andamentos do Escritório, abaixo do título
  conf("o cartão fica na coluna da esquerda e os Andamentos do Escritório trazem o Escrever logo abaixo do título", await p.evaluate(() => { const e = document.querySelector(".db-col-esq textarea"), t = document.querySelector(".tq"), d = document.querySelector(".db-col-esq .db-desp");
    return !!e && d.contains(e) && !!t.closest(".caso-esq") && t.getBoundingClientRect().right <= d.getBoundingClientRect().left + 1 && d.querySelector(".db-cab").getBoundingClientRect().bottom <= e.getBoundingClientRect().top + 1; }));
  conf("os Andamentos do Escritório trazem os 3 últimos dias em ordem decrescente, com a tarefa no dia em que foi escrita (F1387)", (await p.locator(".db-desp .an-fixa").evaluateAll(es => es.map(e => [/Manifestar sobre o laudo/.test(e.innerText) ? "laudo" : "documentos", e.querySelectorAll(".an-tq").length, e.innerText.split("Manifestar sobre").length - 1]))).join("|") === "laudo,2,1|documentos,1,0"
    && (await p.locator(".db-desp .an-dia").evaluateAll(es => es.map(e => e.dataset.dia))).join() === [iso(-1), iso(-3), iso(-6)].join() && /Anteriores \(2\)/.test(await p.locator(".db-desp").innerText()));
  await p.screenshot({ path: path.join(OUT, "cartao.png") });
  // F1105 · um botão só, Abrir, que mostra a ficha à direita com a anotação do prazo em destaque e o Responder
  // F1230 · Abrir e Reagendar em cada linha; o prazo fatal pede registro, e não data nova
  // F1341 · a linha inteira abre (protótipo aprovado): sem os botões Abrir e Reagendar; a data muda no painel
  conf("cada linha abre pelo clique, sem botões Abrir e Reagendar", (await p.locator(".tq .tq-it:not(.tq-feita)").evaluateAll(xs => xs.map(x => /tqAbrir/.test(x.getAttribute("onclick") || "") && !x.querySelector("button:not(.tq-imp):not(.tq-ok):not(.tq-dsc)")))).join() === "true,true,true");
  await p.locator(".tq .tq-it").nth(1).click(); await p.waitForTimeout(500);
  conf("Abrir mostra a ficha à direita sem fechar o caso", await p.locator("#pcli").isVisible() && await p.evaluate(() => !!clienteAberto) && await p.locator(".tq").count() === 1);
  conf("a anotação do prazo vem em destaque com a data marcada", /Manifestar sobre o laudo/.test(await p.locator("#pcli .pcl-orig").innerText()) && /PRAZO/.test(await p.locator("#pcli .pcl-orig mark").first().innerText()));
  // F1382 · a seção Anotações tem Responder em cada anotação (proposta aprovada pelo Paulo, 20.12.2026): fora dela, apenas o da anotação do prazo
  conf("Responder apenas na anotação do prazo", await p.locator("#pcli button:not(.pa-sec button)", { hasText: "Responder" }).count() === 1 && await p.locator("#pcli .pcl-orig button", { hasText: "Responder" }).count() === 1);
  await p.locator("#pcli .pcl-rsp-bt").click();
  conf("Responder abre Anotar e Concluir", await p.locator("#pcli .pcl-rsp button", { hasText: "Anotar" }).isVisible() && await p.locator("#pcli .pcl-rsp button", { hasText: "Concluir" }).isVisible());
  await p.screenshot({ path: path.join(OUT, "abrir.png") });
  const nR = T.andamentos.length, origId = T.andamentos.find(x => /Manifestar sobre o laudo/.test(x.texto || "")).id;
  await p.fill("#pcli .pcl-rsp-tx", "Prazo em andamento, laudo lido."); await p.locator("#pcli .pcl-rsp button", { hasText: "Anotar" }).click(); await p.waitForTimeout(500);
  const resp = T.andamentos.slice(nR).find(x => /laudo lido/.test(x.texto || ""));
  conf("Anotar grava a resposta ligada à anotação do prazo", !!resp && resp.responde_a === origId);
  await p.locator("#pcli .pcl-x").click(); await p.waitForTimeout(200);
  await p.locator(".tq-rod .tq-link").click();
  conf("ver concluídas (1) mostra a concluída riscada", await p.locator(".tq .tq-feita").count() === 1 && /ocultar/.test(await p.locator(".tq-rod").innerText()));
  await p.screenshot({ path: path.join(OUT, "concluidas.png") });
  // F990 · Concluir em cada linha, com Desfazer na concluída; a providência nasce no Escrever
  const tM = T.andamento_tarefas[1];
  await p.locator(`.tq-it[data-tq="${tM.id}"]`).click(); await p.waitForTimeout(400);
  await p.locator("#pcli .pcl-tf [data-pc=concluir]").click();
  // F1259 · a conclusão pede o próximo passo: +7 dias com a mesma pessoa (maisDias pula feriado e recesso: em 17.12, +7 cai em 24.12)
  await p.waitForSelector("#pcm-ok");
  const nTf = T.andamento_tarefas.length;
  await p.locator(".td-px", { hasText: /^\+7 ·/ }).click(); await p.click("#pcm-ok"); await p.waitForTimeout(800);
  const novaTf = T.andamento_tarefas.slice(nTf)[0];
  conf("F1259 · o próximo passo da conclusão cria a tarefa em +7 dias, para quem fazia a anterior", !!novaTf && novaTf.lembrar_em === await p.evaluate(() => maisDias(7)) && novaTf.colaborador_id === tM.colaborador_id);
  conf("F990 · Concluir no painel grava a conclusão e a linha vai para as concluídas", !!tM.concluida_em && await p.locator(`.tq-it.tq-feita[data-tq="${tM.id}"]`).count() <= 1 && await p.locator(`.tq-it:not(.tq-feita)[data-tq="${tM.id}"]`).count() === 0);
  await p.evaluate(([k, t]) => tqConcluir(k, t, false), [k1.id, tM.id]); await p.waitForTimeout(400);
  conf("F990 · Desfazer reabre a tarefa", tM.concluida_em === null && await p.locator(`.tq-it:not(.tq-feita)[data-tq="${tM.id}"]`).count() === 1);
  await p.click("#and-texto"); await p.waitForTimeout(200);
  const nAnd = T.andamentos.length, nTar = T.andamento_tarefas.length;
  await p.evaluate(([k, d]) => { const t = document.getElementById("and-texto"); t.value = "Laudo juntado"; t.dispatchEvent(new Event("input", { bubbles: true }));
    provNova(); const l = document.querySelector("#esc-provs .esc-prov"); l.querySelector(".esc-prov-t").value = "Pedir prontuário"; l.querySelector(".esc-prov-d").value = d;
    return novoAndamento(k); }, [k1.id, iso(5)]); await p.waitForTimeout(600);
  const novas = T.andamentos.slice(nAnd), filha = novas.find(a => /^↳ Pedir prontuário/.test(a.texto || "")), mae = novas.find(a => /Laudo juntado/.test(a.texto || ""));
  const tarP = T.andamento_tarefas.slice(nTar).find(t => filha && t.andamento_id === filha.id);
  conf("F990 · a providência grava como resposta da anotação, com tarefa e data próprias", !!mae && /• Pedir prontuário/.test(mae.texto) && !!filha && filha.responde_a === mae.id && !!tarP && tarP.lembrar_em === iso(5) && tarP.colaborador_id === PAULO);
  // F1259 · linha Próximo passo do Escrever: com retorno aberto, Manter (padrão) não mexe; Concluir dá baixa; data nova conclui e cria
  await p.evaluate(() => abrirFicha(clienteAberto)); await p.waitForTimeout(500);
  await p.click("#and-texto"); await p.click(".esc-mais-bt"); await p.waitForTimeout(200);   // F1391
  const abertasAntes = await p.evaluate(k => retornoDaLinha(k).map(t => t.id), k1.id);
  conf("F1259 · o Escrever mostra o retorno aberto com Manter (aceso) e Concluir", abertasAntes.length > 0
    && await p.locator(".esc-passo").isVisible() && await p.locator('.esc-passo-bt[data-passo="manter"].on').count() === 1
    && /Próximo passo/.test(await p.locator("#esc-pnl-tf").innerText()));
  await p.evaluate(k => { const t = document.getElementById("and-texto"); t.value = "Cliente ligou, sem novidade"; t.dispatchEvent(new Event("input", { bubbles: true })); return novoAndamento(k); }, k1.id);
  await p.waitForTimeout(600);
  conf("F1259 · Manter grava a anotação e deixa o retorno aberto", abertasAntes.every(id => !T.andamento_tarefas.find(t => t.id === id).concluida_em));
  await p.evaluate(() => abrirFicha(clienteAberto)); await p.waitForTimeout(500);
  await p.click("#and-texto"); await p.waitForTimeout(200);
  const nTar2 = T.andamento_tarefas.length;
  await p.evaluate(k => { const t = document.getElementById("and-texto"); t.value = "Cliente trouxe o laudo"; t.dispatchEvent(new Event("input", { bubbles: true }));
    tfDia("7", document.querySelector('.tf-dt[data-tfd="7"]')); return novoAndamento(k); }, k1.id);
  await p.waitForTimeout(800);
  const novo = T.andamento_tarefas.slice(nTar2).find(t => !t.concluida_em);
  conf("F1259 · a data nova conclui o retorno anterior e cria o próximo passo", abertasAntes.every(id => !!T.andamento_tarefas.find(t => t.id === id).concluida_em) && !!novo
    && /retorno anterior concluído/.test(await p.evaluate(() => ["aviso", "aviso-extra"].map(i => (document.getElementById(i) || {}).textContent || "").join(" "))));
  await p.evaluate(() => abrirFicha(clienteAberto)); await p.waitForTimeout(500);
  await p.click("#and-texto"); await p.waitForTimeout(200);
  const linha3 = await p.evaluate(k => retornoDaLinha(k).map(t => t.id), k1.id), nTar3 = T.andamento_tarefas.length;
  await p.evaluate(k => { const t = document.getElementById("and-texto"); t.value = "Protocolo feito"; t.dispatchEvent(new Event("input", { bubbles: true }));
    escPasso("concluir"); return novoAndamento(k); }, k1.id);
  await p.waitForTimeout(800);
  conf("F1259 · Concluir na linha dá baixa no retorno sem criar outro", !!novo && linha3.length > 0 && linha3.every(id => !!T.andamento_tarefas.find(t => t.id === id).concluida_em)
    && !T.andamento_tarefas.slice(nTar3).some(t => !t.concluida_em));
  const sp = await p.evaluate(() => { const b = {fase:"escritorio", origem_lista:"🙋 Escritório", cliente_id:"cli-sp1"};
    D.casos.push({id:"sp-card", ...b, todo_task_id:"tt", prazo:"2027-01-10"});
    const r = [semProximoPasso({id:"sp-pc", ...b}), semProximoPasso({id:"sp-sem", ...b, cliente_id:"cli-sp2"}),
      semProximoPasso({id:"sp-jud", ...b, origem_lista:"👪 Judicial", cliente_id:"cli-sp2"}), semProximoPasso({id:"sp-inss", ...b, origem_lista:"🌻 INSS", cliente_id:"cli-sp2", prazo:"2027-02-01"})];
    D.casos.pop(); return r; });
  conf("F1259 · Sem próximo passo: o pré-caso segue a data do To Do do cliente; sem data entra; Judicial e caso com data ficam fora", JSON.stringify(sp) === "[false,true,false,false]");
  // F1285 · selo Tarefa nas linhas de Andamentos
  await p.evaluate(() => abrirFicha(clienteAberto)); await p.waitForTimeout(500);
  conf("F1285 · a anotação que gerou tarefa traz a tarefa em Andamentos", await p.locator(".db-desp .an-tq, .db-desp .an-hist").count() > 0);
  // F1285 · + Tarefa com prazo fatal e providência
  const nA = T.andamentos.length, nT = T.andamento_tarefas.length;
  await p.evaluate(k => { novaTarefaPreCaso(k); }, k1.id); await p.waitForSelector("#pcm-ok");
  // F1341 · a janela do + Tarefa é a mesma da anotação: Escolher abre a data; Mais traz Prazo fatal, Repetir e as providências
  await p.fill('[data-pcm="oque"]', "Recurso ordinário"); await p.click(".tj-outra"); await p.fill('[data-pcm="data"]', iso(20));
  await p.click(".tj-mais summary"); await p.check('[data-pcm="fatal"]');
  conf("F1285 · prazo fatal desliga o Repetir", await p.locator("#tq-rep").isDisabled());
  await p.fill('[data-pcm="prov1"]', "Pedir o PPP"); await p.fill('[data-pcm="prov1d"]', iso(5));
  await p.click("#pcm-ok"); await p.waitForTimeout(800);
  const andF = T.andamentos.slice(nA).find(a => /^⏰ \[PRAZO/.test(a.texto || "")), prov = T.andamentos.slice(nA).find(a => a.texto === "↳ Pedir o PPP");
  const tfsF = T.andamento_tarefas.slice(nT);
  conf("F1285 · + Tarefa com prazo fatal grava a tarefa fatal e leva o caso a Tarefas com Prazo", !!andF && tfsF.some(t => t.andamento_id === andF.id && t.natureza === "fatal")
    && await p.evaluate(k => D.casoPorId.get(k).prazo, k1.id) === iso(20));
  conf("F1285 · a providência vira resposta com tarefa própria na data dela", !!prov && prov.responde_a === andF.id && tfsF.some(t => t.andamento_id === prov.id && t.lembrar_em === iso(5)));
  const nT2 = T.andamento_tarefas.length;
  await p.evaluate(k => { novaTarefaPreCaso(k); }, k1.id); await p.waitForSelector("#pcm-ok");
  await p.fill('[data-pcm="oque"]', "Conferir o CNIS"); await p.click(".tj-outra"); await p.fill('[data-pcm="data"]', iso(7)); await p.click(".tj-mais summary"); await p.selectOption("#tq-rep", "1m");
  await p.click("#pcm-ok"); await p.waitForTimeout(800);
  conf("F1285 · + Tarefa com Repetir grava a regra", T.andamento_tarefas.slice(nT2).some(t => t.repetir && t.repetir.n === 1 && t.repetir.un === "m"));
  // F1285 · anotação rápida com o caso escolhido oferece concluir o retorno aberto
  const linhaR = await p.evaluate(k => retornoDaLinha(k).map(t => t.id), k1.id);
  await p.evaluate(() => anotacaoRapida(null, clienteAberto)); await p.waitForSelector("#ar-caso");
  await p.selectOption("#ar-caso", k1.id); await p.waitForTimeout(200);
  const temCk = await p.locator("#ar-passo-ck").count() === 1;
  await p.check("#ar-passo-ck"); await p.fill("#ar-texto", "Cliente avisado");
  await p.evaluate(() => salvarAnotacaoRapida()); await p.waitForTimeout(800);
  conf("F1285 · anotação rápida: Concluir dá baixa no retorno aberto do caso", temCk && linhaR.length > 0 && linhaR.every(id => !!T.andamento_tarefas.find(t => t.id === id).concluida_em));
  conf("F1285 · sem retorno aberto, a caixa não aparece", await p.evaluate(() => passoCkHtml(null, "x") === ""));
  await ctx.close();
  ({ p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } }, c2, k2));
  await p.waitForTimeout(500);
  await p.click('.db-desp .db-mais');
  await p.waitForTimeout(300);
  conf("F1255 · + Andamento do cartão Andamentos do Escritório abre o Escrever", await p.evaluate(() => document.activeElement && document.activeElement.id === "and-texto" && !!document.activeElement.closest(".esc-aberto")));
  conf("sem pendência e sem carimbo, o cartão fica vazio com o + Tarefa (F1254; retorno não é prazo fatal)", await p.locator(".tq").evaluate(e => !e.hidden && !e.querySelector(".tq-it") && /\+ Tarefa/.test(e.textContent)));
  await ctx.close();
  ({ p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } }, c3, k3));
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  const lt = p.locator(".tq .tq-it");
  conf("F1009 · o Concluir em do To Do aparece como linha To Do, que abre pelo clique (F1341)", await lt.count() === 1 && /To Do/.test(await lt.innerText())
    && (await lt.locator(".tq-dia").getAttribute("title")).includes(br(4).slice(0, 5)) && /tqAbrir/.test(await lt.getAttribute("onclick")));
  await ctx.close();
  ({ p, ctx } = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true }, c1, k1));
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  conf("no celular a página não rola de lado", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.locator(".tq").screenshot({ path: path.join(OUT, "celular.png") });
  await ctx.close();

  console.log("=== F985 · cartão Prazos e tarefas ===");
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
