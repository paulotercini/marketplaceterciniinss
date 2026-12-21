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
  const tit = (await p.locator(".cel-grade .cg-t").allInnerTexts()).map(t => t.trim());
  conf("1 · o Abrir leva à grade de cartões", await p.locator(".cel-grade").isVisible());
  conf("2 · cartões com dado: Escritório, INSS e Identificação", ["Andamentos do Escritório", "INSS", "Identificação"].every(t => tit.includes(t)));
  conf("3 · cartão sem dado não aparece (Judicial, CRPS, Perícias)", !tit.some(t => /Judicial|CRPS|Perícias/.test(t)));
  conf("4 · o resumo do Escritório traz a última anotação", /holerites/.test(await p.locator(".cg-esc .cg-r").innerText()));
  conf("4b · o próximo prazo aparece no alto", /próximo prazo/i.test(await p.locator(".cel-grade").innerText()) && /23\/12/.test(await p.locator(".cg-heroi").innerText()));
  conf("5 · na grade, as partes da ficha e as abas ficam escondidas", !(await p.locator(".painel.ativo").first().isVisible()) && !(await p.locator(".cel-abas").isVisible()));
  if(process.env.F1381_SHOT) await p.screenshot({ path: process.env.F1381_SHOT });
  await p.locator(".cg-inss").click(); await p.waitForTimeout(400);
  conf("6 · o cartão INSS abre os andamentos do INSS", await p.locator(".cel-grade").count() === 0 && await p.evaluate(() => subAba === "inss" && abaAtiva === 2));
  conf("7 · a faixa de atalhos tem o ‹ Início", await p.locator(".cel-abas button", { hasText: "Início" }).isVisible());
  await p.locator(".cel-abas button", { hasText: "Início" }).click(); await p.waitForTimeout(400);
  conf("8 · o ‹ Início volta à grade", await p.locator(".cel-grade").isVisible());
  await p.locator(".cg-cad").click(); await p.waitForTimeout(400);
  conf("9 · o cartão Identificação abre a Identificação", await p.evaluate(() => abaAtiva === 0) && await p.locator(".cel-grade").count() === 0);
  conf("10 · nenhum erro na página", !erros.length);
  if(erros.length) console.log(erros);
  await nav.close(); s.close();
  process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
