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
  conf("contagem em dias, em vermelho até 3 dias", /em 3 dias/.test(await p.locator(".tq .tq-it .pzc-dia").first().getAttribute("title")) && await p.locator(".tq .tq-it").first().evaluate(e => e.classList.contains("tq-urg"))
    && /em 6 dias/.test(await p.locator(".tq .tq-it .pzc-dia").nth(1).getAttribute("title")));
  conf("a descrição vem da anotação, sem o carimbo", /Manifestar sobre o laudo pericial/.test(linhas[1]) && !/\[PRAZO/.test(linhas[1]));
  conf("sem campo de criar tarefa no cartão", await p.locator(".tq input, .tq textarea").count() === 0);
  // F1099: Prazos e tarefas na coluna da esquerda, no lugar do cartão da espécie; o Escrever segue dentro dos Andamentos do Escritório, abaixo do título
  conf("o cartão fica na coluna da esquerda e os Andamentos do Escritório trazem o Escrever logo abaixo do título", await p.evaluate(() => { const e = document.querySelector(".db-col-esq textarea"), t = document.querySelector(".tq"), d = document.querySelector(".db-col-esq .db-desp");
    return !!e && d.contains(e) && !!t.closest(".caso-esq") && t.getBoundingClientRect().right <= d.getBoundingClientRect().left + 1 && d.querySelector(".db-cab").getBoundingClientRect().bottom <= e.getBoundingClientRect().top + 1; }));
  conf("os Andamentos do Escritório mostram as 3 últimas e contam 2 anteriores (F986)", await p.locator(".db-desp .db-corpo").count() === 3 && /Anteriores \(2\)/.test(await p.locator(".db-desp .db-ant").textContent()));
  await p.screenshot({ path: path.join(OUT, "cartao.png") });
  // F1105 · um botão só, Abrir, que mostra a ficha à direita com a anotação do prazo em destaque e o Responder
  // F1230 · Abrir e Reagendar em cada linha; o prazo fatal pede registro, e não data nova
  conf("cada linha tem Abrir e Reagendar, e o prazo fatal apenas Abrir", (await p.locator(".tq .tq-it:not(.tq-feita)").evaluateAll(xs => xs.map(x => [...x.querySelectorAll("button:not(.tq-imp)")].map(b => b.textContent.trim()).join("|")))).join(",") === "Abrir|Reagendar,Abrir,Abrir|Reagendar");
  await p.locator(".tq .tq-it").nth(1).locator("button", { hasText: "Abrir" }).click(); await p.waitForTimeout(500);
  conf("Abrir mostra a ficha à direita sem fechar o caso", await p.locator("#pcli").isVisible() && await p.evaluate(() => !!clienteAberto) && await p.locator(".tq").count() === 1);
  conf("a anotação do prazo vem em destaque com a data marcada", /Manifestar sobre o laudo/.test(await p.locator("#pcli .pcl-orig").innerText()) && /PRAZO/.test(await p.locator("#pcli .pcl-orig mark").first().innerText()));
  conf("Responder apenas na anotação do prazo", await p.locator("#pcli button", { hasText: "Responder" }).count() === 1 && await p.locator("#pcli .pcl-orig button", { hasText: "Responder" }).count() === 1);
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
  await p.locator(`.tq-it[data-tq="${tM.id}"] button`, { hasText: "Abrir" }).click(); await p.waitForTimeout(400);
  await p.locator("#pcli .pcl-rsp-bt").click(); await p.locator("#pcli .pcl-rsp button", { hasText: "Concluir" }).click(); await p.waitForTimeout(600);
  conf("F990 · Concluir pelo Responder grava a conclusão e a linha vai para as concluídas", !!tM.concluida_em && await p.locator(`.tq-it.tq-feita[data-tq="${tM.id}"]`).count() <= 1 && await p.locator(`.tq-it:not(.tq-feita)[data-tq="${tM.id}"]`).count() === 0);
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
  conf("F1009 · o Concluir em do To Do aparece como linha To Do, com Abrir e Reagendar (F1230)", await lt.count() === 1 && /To Do/.test(await lt.locator(".tq-tipo").innerText())
    && (await lt.locator(".pzc-dia").getAttribute("title")).includes(br(4).slice(0, 5)) && (await lt.locator("button").allInnerTexts()).join("|") === "Abrir|Reagendar");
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
