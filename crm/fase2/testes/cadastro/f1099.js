// F1099 · o cartão do caso: espécie, Gestão do caso, feixe na cor da fase, etapas e resumo num cartão só; Prazos e tarefas à esquerda;
// sem Próximo passo; Pedir à IA; Excluir na Gestão; chip conferir; Corrigir no To Do. Banco simulado e dados fictícios. Uso: node f1099.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1099";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: [...FIX.config_app, { chave: "zap_ia_agendar_botao", valor: "sim", atualizado: new Date().toISOString() }] });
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
const k1 = base(c1, { origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(6), der: iso(-400), ronda: { sugere: { der: { motivo: "data anterior ao 1º contato" } } } });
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
  const caixa = p => p.evaluate(() => { const t = document.querySelector(".cx-topo"); return t ? [...t.children].map(e => e.className.split(" ")[0]) : []; });

  let { p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } }, c1, k1);
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  const filhos = await caixa(p);
  conf(`um cartão só: espécie, feixe, etapas e resumo (${filhos.join(", ")})`, filhos[0] === "linha-caso" && filhos[1] === "cx-fio" && filhos.length >= 3);
  conf("o feixe usa a cor da fase", await p.evaluate(() => { const t = document.querySelector(".cx-topo"), f = document.querySelector(".cx-fio i");
    return !!t.style.getPropertyValue("--fase") && getComputedStyle(f).borderTopColor !== "rgba(0, 0, 0, 0)"; }));
  conf("Prazos e tarefas na coluna da esquerda, no lugar da espécie", await p.evaluate(() => { const a = document.querySelector(".caso-esq"); return !!a && a.firstElementChild && a.firstElementChild.matches(".tq") && !a.querySelector(".linha-caso"); }));
  conf("sem o Próximo passo", await p.locator(".ma, .ma-px").count() === 0);
  conf("Gestão do caso no canto direito do cabeçalho", await p.evaluate(() => { const b = document.querySelector(".lc5-cab .lc-gestao-bt"), c = document.querySelector(".lc5-cab");
    return !!b && /Gestão do caso/.test(b.textContent) && c.getBoundingClientRect().right - b.getBoundingClientRect().right < 80; }));
  conf("campo vazio fica oculto com a Gestão fechada", await p.evaluate(() => [...document.querySelectorAll(".cx-topo .lc5-grade > .lc-f")].every(e => !e.querySelector(".lc-vazio") || e.offsetParent === null)));
  conf("o aviso da DER vira o chip conferir, sem Apagar e Manter à vista", await p.locator(".cx-topo .lc-conferir").count() === 1 && await p.locator(".cx-topo .lc-sug-q").count() === 0);
  conf("Excluir e Excluídos saem do cabeçalho do cliente com caso", await p.locator(".det-canto button", { hasText: "Excluídos" }).count() === 0);
  await p.locator(".pedir-ia > summary").click();
  conf("Pedir à IA abre o menu com Agendar atendimento presencial", await p.locator(".pedir-ia .tl-mais-it", { hasText: "Agendar atendimento presencial" }).isVisible());
  await p.screenshot({ path: path.join(OUT, "pedir.png"), clip: { x: 300, y: 0, width: 1140, height: 260 } });
  await p.locator(".pedir-ia > summary").click();
  await p.locator(".cx-topo .lc-conferir").click(); await p.waitForTimeout(300);
  conf("conferir abre a Gestão com Apagar e Manter", await p.locator(".cx-topo .lc-sug-q button", { hasText: "Manter" }).count() === 1 && await p.locator(".lc-gestao").count() === 1);
  conf("Excluir e Excluídos dentro da Gestão do caso", await p.locator(".lc-gestao .lc-linha", { hasText: "Cadastro" }).locator("button", { hasText: "Excluídos" }).count() === 1);
  await p.screenshot({ path: path.join(OUT, "gestao.png"), fullPage: true });
  await p.locator(".lc-gestao-bt").click(); await p.waitForTimeout(300);
  conf("Gestão do caso fecha pelo mesmo botão", await p.locator(".lc-gestao").count() === 0);
  await ctx.close();

  ({ p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } }, c3, k3));
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  const lt = p.locator(".tq .tq-it", { hasText: "To Do" }).first();
  conf("Corrigir na linha do To Do abre Lembretes", await lt.locator("button", { hasText: "Corrigir" }).count() === 1);
  await lt.locator("button", { hasText: "Corrigir" }).click(); await p.waitForTimeout(400);
  conf("Corrigir leva à aba Lembretes", await p.evaluate(() => abaAtiva === 5));
  await ctx.close();

  ({ p, ctx } = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true }, c1, k1));
  await p.waitForSelector(".cx-topo");
  conf("no celular a página não rola de lado", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  conf("no celular a Gestão do caso cabe no cartão", await p.evaluate(() => { const b = document.querySelector(".lc-gestao-bt"), t = document.querySelector(".cx-topo");
    return !!b && b.getBoundingClientRect().right <= t.getBoundingClientRect().right; }));
  await p.locator(".cx-topo").screenshot({ path: path.join(OUT, "celular.png") });
  await ctx.close();

  console.log("=== F1099 · cartão do caso ===");
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
