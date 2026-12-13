// F1247 · comentário fixo no alto do caso e datas com nome livre e escolha do cartão principal. Banco simulado e dados fictícios. Uso: node f1247.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "historico_edicoes", "andamentos_apagados", "andamentos_editados"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: [...FIX.config_app, { chave: "zap_ia_agendar_botao", valor: "sim", atualizado: new Date().toISOString() }] });
dados.modelos_mensagem = [{ id: "m0000000-0000-4000-8000-000000000001", titulo: "Perícia marcada", texto: "Olá, {primeiro_nome}. A sua perícia foi marcada para {data}, às {hora}, em {local}.", contexto: "pericia", atalho: "per", excluido: false },
  { id: "m0000000-0000-4000-8000-000000000002", titulo: "Documentos pendentes", texto: "Olá, {primeiro_nome}. Precisamos dos documentos até {prazo}.", contexto: "geral", atalho: "doc", excluido: false }];
for (const t of ["zap_avisos", "zap_bot_passos", "zap_setores", "colaborador_setores"]) dados[t] = dados[t] || [];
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
const pericia = and(k1, -6, "Perícia judicial designada."); and(k1, -8, "Cliente avisado."); and(k1, -9, "Processo distribuído.");
T.anexos.push({ id: "a0000000-0000-4000-8000-000000000002", caso_id: k1.id, cliente_id: c1.id, autor_id: PAULO, nome: "antigo-oculto.pdf", caminho: "teste/antigo.pdf", tipo: "application/pdf", tamanho: 2048, origem: null, oculto: true, criado_em: ts(-2) });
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
  const K = () => T.casos.find(x => x.id === k1.id);
  // ── comentário fixo no alto, antes do cartão do caso ──
  K().fixo = { texto: "Cliente surdo: atender por escrito.", por: PAULO, em: ts(-1) };
  await p.evaluate(kid => { const k = D.casoPorId.get(kid); k.fixo = { texto: "Cliente surdo: atender por escrito." }; repintarFicha(); }, k1.id); await p.waitForTimeout(300);
  conf("o comentário fixo aparece acima do cartão do caso", await p.evaluate(() => { const f = document.querySelector(".fixo-caso"), c = document.querySelector(".linha-caso");
    return !!f && !!c && (f.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) > 0; }));
  conf("o comentário fixo está em destaque (negrito, sem itálico)", await p.evaluate(() => { const t = getComputedStyle(document.querySelector(".fixo-caso .fixo-txt"));
    return t.fontStyle !== "italic" && +t.fontWeight >= 600; }));
  // ── cartão Arquivos (F1247) ──
  conf("o arquivo antes ocultado aparece", await p.locator(".caso-arq .arq-it", { hasText: "antigo-oculto.pdf" }).count() === 1);
  conf("não há Ocultar nem Ocultos", await p.locator("button", { hasText: /^Ocult/ }).count() === 0);
  conf("o cartão Arquivos fica logo abaixo de Prazos e tarefas", await p.evaluate(() => { const t = document.querySelector(".tq"), a = document.querySelector(".caso-arq");
    return !!t && !!a && t.nextElementSibling === a; }));
  conf("o cartão tem Pasta e Adicionar", await p.locator(".caso-arq .arq-cab button", { hasText: "Pasta" }).count() === 1 && await p.locator(".caso-arq .arq-cab button", { hasText: "Adicionar" }).count() === 1);
  // ── data com nome livre, levada ao cartão ──
  await p.evaluate(kid => lcNovaData(kid), k1.id); await p.waitForSelector("#lc-dt-campo");
  conf("o ＋ oferece as siglas (DIP, DCB) e Outra data", await p.evaluate(() => { const o = [...document.getElementById("lc-dt-campo").options].map(x => x.textContent);
    return o.includes("DIP") && o.includes("DCB") && o.some(x => /Outra data/.test(x)); }));
  conf("o ＋ pergunta se a data vai ao cartão principal", await p.locator("#lc-dt-cartao").count() === 1);
  await p.selectOption("#lc-dt-campo", "__outra");
  conf("Outra data abre o campo do nome", await p.locator("#lc-dt-nome").isVisible());
  await p.fill("#lc-dt-nome", "Perícia judicial"); await p.fill("#lc-dt-valor", iso(20)); await p.check("#lc-dt-cartao");
  await p.locator("button[onclick^=lcGuardarData]").click(); await p.waitForTimeout(600);
  const tr = () => K().trilha || {};
  conf("a data de nome livre grava na trilha e no cartão", (tr().datas_outras || [])[0]?.rot === "Perícia judicial" && (tr().datas_cartao || []).includes(tr().datas_outras[0].id));
  conf("o cartão principal mostra a data de nome livre", await p.locator(".lc-placa .lc-k", { hasText: "Perícia judicial" }).count() === 1);
  // ── DIP fora do cartão, depois levada pela Gestão ──
  await p.evaluate(kid => lcNovaData(kid), k1.id); await p.waitForSelector("#lc-dt-campo");
  await p.selectOption("#lc-dt-campo", "dip"); await p.fill("#lc-dt-valor", iso(-10));
  await p.locator("button[onclick^=lcGuardarData]").click(); await p.waitForTimeout(600);
  conf("a DIP sem a marca fica fora do cartão", K().dip === iso(-10) && await p.locator(".lc-placa .lc-k", { hasText: "DIP" }).count() === 0);
  await p.evaluate(kid => lcAbrir(kid, 2), k1.id); await p.waitForTimeout(400);
  const linhaDatas = p.locator(".lc-gestao .lc-linha", { hasText: "Datas" });
  conf("a Gestão lista a DIP e a data livre com o botão do cartão", await linhaDatas.locator(".lc-k", { hasText: "DIP" }).count() === 1 && await linhaDatas.locator("button", { hasText: "Tirar do cartão" }).count() === 1);
  await linhaDatas.locator("button", { hasText: "No cartão" }).first().click(); await p.waitForTimeout(500);
  conf("No cartão leva a DIP ao cartão principal", tr().datas_cartao.includes("dip") && await p.locator(".lc-placa .lc-k", { hasText: "DIP" }).count() === 1);
  // ── Retirar e Reverter ──
  await p.locator(".lc-gestao .lc-linha", { hasText: "Datas" }).locator("button", { hasText: "Retirar" }).click(); await p.waitForTimeout(500);
  conf("Retirar tira a data livre do caso e do cartão", !(tr().datas_outras || []).length && await p.locator(".lc-placa .lc-k", { hasText: "Perícia judicial" }).count() === 0);
  conf("cada mudança entra no Histórico do caso", T.historico_edicoes.filter(h => h.registro_id === k1.id).length >= 4);
  await ctx.close();
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
