// F1441 · o processo de outro advogado não esconde o cartão do INSS, e o botão Cartões ao lado do Encerrar liga e desliga
// cada cartão e cada pedido do caso (pedido do Paulo, 24.12.2026). Banco simulado e dados fictícios. Uso: node f1441.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1441";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id;
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [],
  modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = n => `${iso(n)}T12:00:00-03:00`;
const C = "c0000000-0000-4000-8000-000000001441", K = "b0000000-0000-4000-8000-000000001441";
const PROC = "00000014520018260000", P1 = "1700000901", P2 = "1700000902";
T.clientes.push({ id: C, nome: "Cliente Teste Cartões", cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) });
// o caso do relato: fase "outro" (lista Tarefas com Prazo), pedido novo no INSS e a ação antiga de outro advogado
T.casos.push({ id: K, cliente_id: C, titulo: "Cliente Teste Cartões", origem_lista: "🗓 Tarefas com Prazo", fase: "outro", etapa: "decidido",
  beneficio: "Aposentadoria da pessoa com deficiência", especie: "B42", der: iso(-50), processo: PROC,
  processos: [{ numero: PROC, nosso: false, acompanhar: true }], protocolos: [P1, P2], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [],
  ronda: {}, trilha: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300) });
T.atribuicoes.push({ caso_id: K, colaborador_id: PAULO });
let seq = 0;
const and = (n, texto, origem_id) => { const a = { id: `e0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`, caso_id: K, autor_id: null, texto,
  origem: "pat", origem_id, criado_em: ts(n), publico: false, excluir: false, importante: false, urgente: false, responde_a: null };
  T.andamentos.push(a); T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO }); };
and(-6, "Exigência cumprida", `pat:${P1}:a1`);
and(-3, "Decisão: benefício concedido", `pat:${P2}:a2`);
T.andamentos.push({ id: "e0000000-0000-4000-8000-000000000099", caso_id: K, autor_id: null, texto: `PJe (1º grau): Arquivado definitivamente — em ${iso(-90)} 10:00 — PJEC ${PROC}`,
  origem: "pje", origem_id: `mov:${PROC}:1`, criado_em: ts(-90), publico: false, excluir: false, importante: false, urgente: false, responde_a: null });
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
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2|cdnjs/, r => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [C, K]);
  await p.waitForTimeout(1200);
  const cartoes = () => p.locator(".db-pe .db-and").count();
  conf("1 · a fase do caso é INSS, apesar da ação de outro advogado", await p.evaluate(k => faseEfetiva(D.casoPorId.get(k)), K) === "inss");
  conf("2 · o caso mostra um cartão por protocolo do INSS e nenhum Judicial", await cartoes() === 2 && await p.locator(".db-pe .db-and.jud").count() === 0);
  const bt = p.locator('.esq-encerrar button:has-text("Cartões")');
  conf("3 · o botão Cartões fica ao lado do Encerrar", await bt.count() >= 1 && await p.locator('.esq-encerrar button:has-text("Encerrar")').count() >= 1);
  await bt.first().click(); await p.waitForTimeout(300);
  const m = p.locator("#modal");
  conf("4 · a janela lista INSS, CRPS, Judicial e Tempo especial, e uma chave por protocolo", await m.locator(".jc-lin").count() === 4 && await m.locator(".jc-peds li").count() === 2);
  await p.screenshot({ path: path.join(OUT, "1-janela.png") });
  await m.locator(".jc-peds li").first().locator("button[role=switch]").click(); await p.waitForTimeout(500);
  conf("5 · desligar um pedido tira apenas o cartão dele", await cartoes() === 1
    && Object.values((T.casos[0].trilha || {}).cartoes_ped || {}).filter(v => v === false).length === 1);
  await m.locator(".jc-lin").first().locator(".jc-cab button[role=switch]").click(); await p.waitForTimeout(500);
  conf("6 · desligar o INSS tira o cartão e grava a escolha à mão", await cartoes() === 0 && T.casos[0].trilha.cartoes.inss === false);
  conf("7 · os andamentos continuam guardados", T.andamentos.filter(a => a.caso_id === K && !a.excluir).length === 3);
  await m.locator(".jc-lin").first().locator('button:has-text("Automático")').click(); await p.waitForTimeout(500);
  conf("8 · Automático devolve o cartão pela fase do caso", await cartoes() === 1 && !("inss" in T.casos[0].trilha.cartoes));
  await m.locator(".jc-lin").nth(2).locator(".jc-cab button[role=switch]").click(); await p.waitForTimeout(500);
  conf("9 · ligar o Judicial à mão mostra o cartão do processo", await p.locator(".db-pe .db-and.jud").count() === 1);
  await p.screenshot({ path: path.join(OUT, "2-caso.png") });
  await ctx.close(); await nav.close(); s.close();
  conf("10 · sem erro de página" + (erros.length ? ": " + erros.join(" | ") : ""), !erros.length);
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
