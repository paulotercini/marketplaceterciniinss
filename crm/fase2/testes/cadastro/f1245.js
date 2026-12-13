// F1245 · autonomia, lote 4: modelos de mensagem e expediente em Configurações, com Histórico e Reverter. Banco simulado e dados fictícios. Uso: node f1245.js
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
  "vinculos", "anexos", "conversas", "coletas", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "historico_edicoes",
  "zap_avisos", "zap_bot_passos", "zap_setores", "colaborador_setores"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: FIX.clientes || [], casos: FIX.casos || [], atribuicoes: FIX.atribuicoes || [],
  documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: [...FIX.config_app],
  modelos_mensagem: [{ id: "m0000000-0000-4000-8000-000000000001", titulo: "Perícia marcada", texto: "Olá, {primeiro_nome}. Perícia em {data}.", contexto: "pericia", atalho: "per", excluido: false },
    { id: "m0000000-0000-4000-8000-000000000002", titulo: "Modelo antigo", texto: "Texto antigo.", contexto: "geral", atalho: null, excluido: true }] });
const banco = new Banco(dados);
const T = banco.t;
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
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && Array.isArray(D.modelos));
  conf("o modelo excluído não carrega", await p.evaluate(() => D.modelos.length === 1 && D.modelos[0].titulo === "Perícia marcada"));
  await p.evaluate(() => { visao = "config"; render(); }); await p.waitForSelector(".cfg-msg"); await p.waitForTimeout(300);
  conf("Configurações lista os modelos de mensagem", await p.locator(".cfg-msg").count() === 1);
  conf("Configurações mostra o expediente do advogado", await p.locator('[data-exp-ini="paulo"]').inputValue() === "09:00");
  // ── modelo: editar, Reverter ──
  await p.locator('.cfg-msg [data-c="texto"]').fill("Olá, {primeiro_nome}. Perícia em {data}, às {hora}.");
  await p.locator('.cfg-msg [data-c="texto"]').dispatchEvent("change"); await p.waitForTimeout(500);
  const M1 = () => T.modelos_mensagem[0];
  conf("editar grava o texto do modelo", M1().texto.endsWith("às {hora}."));
  await p.evaluate(() => verHistorico("config", "modelos", "Modelos de mensagem")); await p.waitForTimeout(400);
  await p.locator("li", { hasText: "Editou" }).locator("button", { hasText: "Reverter" }).click(); await p.waitForTimeout(700);
  conf("Reverter devolve o texto anterior", M1().texto === "Olá, {primeiro_nome}. Perícia em {data}.");
  // ── modelo: excluir (lógico), Reverter ──
  await p.locator(".cfg-msg button", { hasText: "Excluir" }).click(); await p.waitForTimeout(600);
  conf("Excluir é lógico e tira da tela", M1().excluido === true && T.modelos_mensagem.length === 2 && await p.locator(".cfg-msg").count() === 0);
  await p.evaluate(() => verHistorico("config", "modelos", "Modelos de mensagem")); await p.waitForTimeout(400);
  await p.locator("li", { hasText: "Excluiu" }).locator("button", { hasText: "Reverter" }).click(); await p.waitForTimeout(700);
  conf("Reverter devolve o modelo excluído", M1().excluido === false && await p.evaluate(() => D.modelos.length === 1));
  // ── novo modelo ──
  await p.locator(".cfg-cx button", { hasText: "Modelo" }).filter({ hasText: "mensagem" }).click(); await p.waitForTimeout(500);
  conf("Modelo novo cria a linha", T.modelos_mensagem.length === 3 && await p.locator(".cfg-msg").count() === 2);
  // ── expediente: editar, Meu Dia, Reverter ──
  await p.locator('[data-exp-ini="paulo"]').fill("08:00"); await p.locator('[data-exp-ini="paulo"]').dispatchEvent("change"); await p.waitForTimeout(500);
  const exp = () => (T.config_app.find(c => c.chave === "expedientes") || {}).valor;
  conf("o expediente grava em config_app", JSON.parse(exp() || "{}").paulo?.[0] === 480);
  conf("o Meu Dia passa a oferecer 08:00", await p.evaluate(() => opcoesHora()[0] === "08:00"));
  await p.locator('[data-exp-fim="paulo"]').fill("07:00"); await p.locator('[data-exp-fim="paulo"]').dispatchEvent("change"); await p.waitForTimeout(400);
  conf("fim antes do início não grava", JSON.parse(exp()).paulo[1] === 1020);
  await p.evaluate(() => verHistorico("config", "expedientes", "Expediente")); await p.waitForTimeout(400);
  await p.locator("li", { hasText: "Editou" }).locator("button", { hasText: "Reverter" }).first().click(); await p.waitForTimeout(700);
  conf("Reverter devolve o expediente anterior", await p.evaluate(() => opcoesHora()[0] === "09:00"));
  await ctx.close();
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
