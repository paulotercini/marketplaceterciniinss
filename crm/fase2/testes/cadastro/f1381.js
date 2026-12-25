// F1381 · ficha no celular: o Abrir do painel lateral leva à grade de cartões-botão; cada cartão abre a sua parte e "‹ Início" volta.
// Dados fictícios. Uso: node f1381.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "meudia_horario"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [],
  modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados), T = banco.t;
const c = { id: "c0000000-0000-4000-8000-000000000001", nome: "Cliente Teste", cpf: null, telefone: null, campos: {}, telefones: [], criado_em: "2026-01-01T12:00:00-03:00" };
const k = { id: "b0000000-0000-4000-8000-000000000002", cliente_id: c.id, titulo: c.nome, protocolos: ["000000000"], processos: [], crps_nups: [], crps: [], nbs: [],
  arquivados: {}, marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false,
  criado_em: "2026-01-02T12:00:00-03:00", origem_lista: "🌻 INSS", beneficio: "Aposentadoria por idade", especie: "B41", fase: "inss", prazo: "2099-12-23", todo_task_id: "tt1" };
T.clientes.push(c); T.casos.push(k);
T.casos.push({ ...k, id: "b0000000-0000-4000-8000-000000000009", especie: "B87", beneficio: "BPC", fase: "judicial", origem_lista: "👪 Judicial", todo_task_id: "tt2", prazo: null, protocolos: [] });   // F1479 · dois casos em aberto
T.andamentos.push({ id: "a0000000-0000-4000-8000-000000000003", caso_id: k.id, texto: "Cliente traz os holerites na segunda", autor_id: FIX.colaboradores[0].id,
  criado_em: "2026-12-19T10:00:00-03:00", origem: "manual" });
const ok = [];
const conf = (nome, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_painel_cli", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(cid => { const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, c.id);
  await p.waitForSelector("#pcli"); await p.waitForTimeout(300);
  await p.locator("#pcli [data-pc=ficha]").first().click();
  await p.waitForSelector(".cel-grade", { timeout: 5000 }).catch(()=>{});
  const tit = async () => (await p.locator(".cel-grade .cg-t").allInnerTexts()).map(t => t.trim());
  const t1 = await tit();
  conf("0 · com dois casos, o Abrir não mostra a janela Em qual caso (F1479)", !(await p.locator("#esc-t").count()));
  conf("1 · o Abrir leva à grade de cartões do cliente", await p.locator(".cel-grade").isVisible());
  conf("2 · ordem: Identificação, o caso, Lembretes (F1477)", t1[0] === "Identificação" && /idade/i.test(t1[1]) && t1.includes("Lembretes"));
  conf("3 · sem WhatsApp, Escritório, INSS nem Judicial na grade do cliente", !t1.some(t => /WhatsApp|Anotações|INSS|Judicial|CRPS/.test(t)));
  conf("4 · o próximo prazo aparece no alto", /próximo prazo/i.test(await p.locator(".cel-grade").innerText()) && /23\/12/.test(await p.locator(".cg-heroi").innerText()));
  conf("5 · na grade, as partes da ficha e as abas ficam escondidas", !(await p.locator(".painel.ativo").first().isVisible()) && !(await p.locator(".cel-abas").isVisible()));
  if(process.env.F1381_SHOT) await p.screenshot({ path: process.env.F1381_SHOT });
  await p.locator(".cg-caso", { hasText: "idade" }).click(); await p.waitForTimeout(400);
  const t2 = await tit();
  conf("6 · o cartão do caso abre a grade do caso com Escritório e INSS", /próximo prazo do caso/i.test(await p.locator(".cg-heroi").innerText()) && t2.includes("Anotações do escritório") && t2.includes("INSS") && !t2.includes("Identificação"));
  conf("6b · o Escritório traz a última anotação", /holerites/.test(await p.locator(".cg-esc .cg-r").innerText()));
  if(process.env.F1381_SHOT) await p.screenshot({ path: process.env.F1381_SHOT.replace(".png", "-caso.png") });
  await p.locator(".cg-inss").click(); await p.waitForTimeout(400);
  conf("7 · o cartão INSS abre os andamentos do INSS", await p.locator(".cel-grade").count() === 0 && await p.evaluate(() => subAba === "inss" && abaAtiva === 2));
  await p.locator(".cel-voltar").click(); await p.waitForTimeout(400);
  conf("8 · o voltar leva à grade do caso", await p.locator(".cg-do-caso").isVisible());
  await p.locator(".cel-voltar").click(); await p.waitForTimeout(400);
  conf("8b · e de novo à grade do cliente", await p.locator(".cel-grade:not(.cg-do-caso)").isVisible());
  await p.locator(".cg-cad").click(); await p.waitForTimeout(400);
  conf("9 · o cartão Identificação abre a Identificação", await p.evaluate(() => abaAtiva === 0) && await p.locator(".cel-grade").count() === 0);
  await p.evaluate(() => voltarUmPasso()); await p.waitForTimeout(300); await p.evaluate(() => voltarUmPasso()); await p.waitForTimeout(400);
  conf("9b · o voltar do aparelho fecha a ficha a partir da grade do cliente", await p.evaluate(() => !clienteAberto));
  await p.evaluate(() => irPara("clientes")); await p.waitForTimeout(500);
  await p.locator(".cli-todos-it").first().click(); await p.waitForTimeout(600);
  conf("9c · a tela Clientes abre direto a grade", await p.locator(".cel-grade").isVisible());
  await p.evaluate(() => { fecharFicha(); irPara("fase:inss"); }); await p.waitForTimeout(500);
  await p.locator("#busca-cel").fill("Cliente Teste"); await p.waitForTimeout(700);
  await p.locator(".cartao[data-cli]").first().click(); await p.waitForTimeout(700);
  conf("9d · quem pesquisa o nome vai direto à grade, sem o painel lateral", await p.locator(".cel-grade").isVisible() && !(await p.locator("#pcli").count()));
  await p.evaluate(() => { fecharFicha(); document.getElementById("busca-cel-x").click(); }); await p.waitForTimeout(500);
  await p.locator(".cartao[data-cli]").first().click(); await p.waitForTimeout(700);
  const clienteAbertoAgora = await p.evaluate(() => !!clienteAberto);
  conf("9e · sem pesquisa, a linha da lista abre o painel lateral", await p.locator("#pcli").count() === 1 && !clienteAbertoAgora);
  conf("10 · nenhum erro na página", !erros.length);
  if(erros.length) console.log(erros);
  await nav.close(); s.close();
  process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
