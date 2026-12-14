// F1241 · Histórico de edições com Reverter: excluir caso grava no histórico e o Reverter devolve o caso. Banco simulado e dados fictícios. Uso: node f1241.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1241";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "historico_edicoes"]) dados[t] = [];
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
const k1 = base(c1, { protocolos: ["1700000801"], origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(6), der: iso(-400), ronda: { sugere: { der: { motivo: "data anterior ao 1º contato" } } } });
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

  const { p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } }, c1, k1);
  await p.evaluate(kid => excluirCaso(kid), k1.id);
  await p.waitForFunction(kid => !D.casoPorId.get(kid), k1.id);
  await p.waitForTimeout(300);
  conf("excluir o caso grava no histórico", T.historico_edicoes.some(h => h.entidade === "caso" && h.registro_id === k1.id && h.acao === "excluir"));
  await p.evaluate(kid => verHistorico("caso", kid, "caso"), k1.id);
  const bt = p.locator("button", { hasText: "Reverter" });
  conf("o Histórico mostra Reverter ao administrador", await bt.count() === 1);
  await bt.click();
  await p.waitForFunction(kid => !!D.casoPorId.get(kid), k1.id, { timeout: 8000 }).catch(() => {});
  conf("Reverter devolve o caso às listas", await p.evaluate(kid => !!D.casoPorId.get(kid), k1.id));
  await p.waitForTimeout(500);
  conf("a reversão fica registrada", T.historico_edicoes.some(h => h.acao === "reverter") && T.historico_edicoes.some(h => h.acao === "excluir" && h.revertido_em));
  // edição de campo do caso: Urgente e Reverter
  T.historico_edicoes.length = 0;
  await p.evaluate(kid => toggleUrg(kid), k1.id); await p.waitForTimeout(500);
  const hu = T.historico_edicoes.find(h => h.acao === "editar");
  conf("editar campo do caso grava antes e depois", hu && hu.antes.urgente === false && hu.depois.urgente === true && hu.campo === "urgência");
  await p.evaluate(kid => verHistorico("caso", kid), k1.id); await p.waitForTimeout(300);
  await p.locator("button", { hasText: "Reverter" }).first().click(); await p.waitForTimeout(600);
  conf("Reverter devolve o campo editado", T.casos.find(k => k.id === k1.id).urgente === false);
  // correção do cartão do processo entra no histórico do caso e reverte por ele
  T.historico_edicoes.length = 0;
  await p.evaluate(kid => corArquivar(kid, "inss", "1700000801"), k1.id); await p.waitForTimeout(500);
  conf("Arquivar o cartão grava no histórico com a marca do Reverter", T.historico_edicoes.some(h => h.entidade === "processo" && h.acao === "arquivar" && h.antes.em));
  await p.evaluate(kid => verHistorico("caso", kid), k1.id); await p.waitForTimeout(300);
  conf("o Histórico do caso mostra a correção do processo", await p.locator("li", { hasText: "Processo: arquivado" }).count() === 1);
  await p.locator("button", { hasText: "Reverter" }).first().click(); await p.waitForTimeout(600);
  conf("Reverter pelo Histórico desarquiva o cartão", !(T.casos.find(k => k.id === k1.id).arquivados || {})["arq:prot:1700000801"]);
  // edição de campo do cliente
  T.historico_edicoes.length = 0;
  await p.evaluate(cid => salvarCliCampo(cid, "email", "teste@exemplo.invalid"), c1.id); await p.waitForTimeout(400);
  conf("editar campo do cliente grava no histórico", T.historico_edicoes.some(h => h.entidade === "cliente" && h.acao === "editar" && h.depois.email === "teste@exemplo.invalid"));
  await p.evaluate(cid => verHistorico("cliente", cid), c1.id); await p.waitForTimeout(300);
  await p.locator("button", { hasText: "Reverter" }).first().click(); await p.waitForTimeout(600);
  conf("Reverter devolve o campo do cliente", !T.clientes.find(c => c.id === c1.id).email);
  // permissão por cargo
  conf("colaborador reverte edição de campo e não reverte exclusão", await p.evaluate(m => { const e = eu; eu = {...e, id:m, papel:"colaborador", gestor_zap:false};
    const r = podeReverter({acao:"editar"}) && !podeReverter({acao:"excluir"}); eu = e; return r; }, MARCOS));
  // botão Histórico na Gestão do caso
  await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [c1.id, k1.id]); await p.waitForTimeout(500);
  await p.locator(".lc-gestao-bt").click(); await p.waitForTimeout(300);
  conf("Gestão do caso tem o botão Histórico", await p.locator(".lc-gestao .lc-linha", { has: p.locator(".lc-k", { hasText: /^Histórico$/ }) }).locator("button").count() === 1);
  await ctx.close();
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
