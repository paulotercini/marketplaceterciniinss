// F1242 · autonomia, lote 2: levar caso a outro cliente, juntar cadastros, mover e renomear arquivo, com Histórico. Banco simulado e dados fictícios. Uso: node f1242.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1242";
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

const k1b = base(c1, { origem_lista: "👪 Judicial", beneficio: "Aposentadoria", especie: "B42", fase: "inss" });
T.casos.push(k1b); T.atribuicoes.push({ caso_id: k1b.id, colaborador_id: PAULO });
const ARQ = { id: "a0000000-0000-4000-8000-000000000001", caso_id: k1.id, cliente_id: c1.id, autor_id: PAULO, nome: "laudo.pdf", caminho: "teste/laudo.pdf", tipo: "application/pdf", tamanho: 2048, origem: null, criado_em: ts(-1) };
T.anexos.push(ARQ);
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
  const caso = id => T.casos.find(k => k.id === id);
  // ── arquivo: Mover e Renomear ──
  conf("o arquivo anexado mostra Mover e Renomear", await p.locator(".arq-it button", { hasText: "Mover" }).count() >= 1 && await p.locator(".arq-it button", { hasText: "Renomear" }).count() >= 1);
  await p.evaluate(id => moverArq(id), ARQ.id); await p.waitForTimeout(300);
  await p.locator(".esp-it:visible").first().click(); await p.waitForTimeout(500);
  conf("Mover leva o arquivo ao outro caso", T.anexos[0].caso_id === k1b.id);
  conf("o Histórico do caso de origem registra o arquivo movido", T.historico_edicoes.some(h => h.entidade === "documento" && h.registro_id === k1.id && h.acao === "mover"));
  await p.evaluate(kid => verHistorico("caso", kid), k1.id); await p.waitForTimeout(300);
  conf("o Histórico mostra o arquivo movido", await p.locator("li", { hasText: 'Arquivo "laudo.pdf": movido' }).count() === 1);
  await p.locator("button", { hasText: "Reverter" }).first().click(); await p.waitForTimeout(600);
  conf("Reverter devolve o arquivo ao caso", T.anexos[0].caso_id === k1.id);
  await p.evaluate(id => renomearArq(id), ARQ.id); await p.waitForTimeout(200);
  await p.fill("#gs-nome", "laudo pericial.pdf"); await p.keyboard.press("Enter"); await p.waitForTimeout(500);
  conf("Renomear troca o nome", T.anexos[0].nome === "laudo pericial.pdf");
  await p.evaluate(kid => verHistorico("caso", kid), k1.id); await p.waitForTimeout(300);
  await p.locator("button", { hasText: "Reverter" }).first().click(); await p.waitForTimeout(600);
  conf("Reverter devolve o nome", T.anexos[0].nome === "laudo.pdf");
  // ── caso: Levar a outro cliente ──
  await p.locator(".lc-gestao-bt").click(); await p.waitForTimeout(300);
  conf("Gestão do caso tem Levar", await p.locator(".lc-gestao button", { hasText: "Levar" }).count() === 1);
  await p.evaluate(kid => levarCaso(kid), k1b.id); await p.waitForTimeout(200);
  await p.fill("#gs-busca", "Sem Tarefa"); await p.waitForTimeout(300);
  await p.locator("#gs-res .esp-it").first().click(); await p.waitForTimeout(1200);
  conf("Levar passa o caso ao outro cliente", caso(k1b.id).cliente_id === c2.id);
  await p.evaluate(kid => verHistorico("caso", kid), k1b.id); await p.waitForTimeout(300);
  await p.locator("button", { hasText: "Reverter" }).first().click(); await p.waitForTimeout(1200);
  conf("Reverter devolve o caso ao cliente", caso(k1b.id).cliente_id === c1.id);
  // ── cadastro: Juntar ──
  await p.evaluate(cid => juntarCadastro(cid), c3.id); await p.waitForTimeout(200);
  await p.fill("#gs-busca", "Sem Tarefa"); await p.waitForTimeout(300);
  await p.locator("#gs-res .esp-it").first().click(); await p.waitForTimeout(1500);
  conf("Juntar passa os casos ao cadastro que fica", caso(k3.id).cliente_id === c2.id);
  conf("o cadastro juntado sai da pesquisa", !!(T.clientes.find(c => c.id === c3.id).campos || {}).fundido_para);
  conf("Juntar fica no Histórico dos dois cadastros", T.historico_edicoes.filter(h => h.acao === "fundir").length === 2);
  // ── permissão: colaborador não vê Levar nem Juntar, e move apenas o próprio arquivo ──
  conf("colaborador: sem Levar e Juntar; Mover apenas no próprio arquivo", await p.evaluate(([m, arq]) => { const e = eu; eu = {...e, id:m, papel:"colaborador", gestor_zap:false};
    const r = !podeEstrutural() && botaoExcluirFicha("x") === "" && botoesArq(D.anexos.find(a=>a.id===arq)) === "" && botoesArq({autor_id:m}) !== ""; eu = e; return r; }, [MARCOS, ARQ.id]));
  await ctx.close();
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
