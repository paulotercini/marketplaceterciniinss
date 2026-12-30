// F1586 · o PPP no primeiro atendimento: incluir, ler na hora e ver o resultado (pedido do Paulo, 30.12.2026). Uso: node f1586.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1586";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "ppp_empresas", "ppp_canais", "ppp_pedidos", "ppp_transcricoes", "ppp_fila", "ppp_segunda_fila", "matriz_correcoes", "analises_ia", "matriz_agentes", "matriz_versao", "zap_mensagens"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const A = "c0000000-0000-0000-0000-000000001586", K1 = "b0000000-0000-0000-0000-000000001586";
const O = "c0000000-0000-0000-0000-000000001587", K2 = "b0000000-0000-0000-0000-000000001587";
const pre = (id, cli, pc, ad) => ({ id, cliente_id: cli, titulo: "", fase: "escritorio", pre_caso: true, beneficio: "", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [],
  arquivados: {}, marcadores: [], origem_lista: "🙋 Escritório", precaso: { id: pc, natureza: "", marc: {}, honorarios: "", quem: null, em: "2026-12-18" }, ad, criado_em: "2026-12-18T12:00:00Z" });
dados.clientes.push({ id: A, nome: "Cliente Teste", cpf: "70010061361", dn: "1966-03-10", sexo: "M", telefone: "5500000000013", criado_em: "2026-12-01T12:00:00Z", campos: {} },
  { id: O, nome: "Cliente Teste Dois", cpf: "70010061362", dn: "1970-05-05", sexo: "F", telefone: "5500000000014", criado_em: "2026-12-01T12:00:00Z", campos: {} });
dados.casos.push(pre(K1, A, "pc_a1", { fora: [], beneficios: { tempo: ["pcd"] }, valores: {}, tempos: [] }),
  pre(K2, O, "pc_o1", { fora: [], beneficios: {}, valores: {}, tempos: [] }));
const banco = new Banco(dados);
const T = banco.t;
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
let p;
const adDe = k => p.evaluate(id => { const k = D.casoPorId.get(id); return JSON.parse(JSON.stringify((k && k.ad) || {})); }, k);

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_passos_tudo", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const chamadas = [];
  await ctx.route(SUPA + "/functions/v1/ppp_transcricao", r => { chamadas.push(JSON.parse(r.request().postData() || "{}")); return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ iniciada: true }) }); });
  p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const abrir = async (cli, pc) => { await p.evaluate(([a, x]) => abrirAtendimentoDe(a, x), [cli, pc]); await p.waitForTimeout(500);
    await p.evaluate(() => irSubCad("pa")); await p.waitForTimeout(500); };
  await abrir(A, "pc_a1");
  await p.evaluate(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...r) => st(f, t === 30000 ? 2500 : t, ...r); });
  const slot = p.locator("#paq-escolha .ppa-slot"), lin = p.locator("#paq-escolha .ppa-lin");
  conf("1 · sem tempo especial escolhido e sem PPP, o atendimento não traz o cartão", await slot.count() === 0);
  await p.locator('[data-periodo="especial"]').click(); await p.waitForTimeout(700);
  conf("2 · escolhido o tempo especial, o cartão aparece no passo dos benefícios, com Anexar PPP", await slot.count() === 1 && await slot.locator("button", { hasText: "Anexar PPP" }).count() === 1 && /Nenhum PPP/.test(await slot.innerText()));
  await slot.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "1-atendimento.png") });
  await slot.locator("button", { hasText: "Anexar PPP" }).click(); await p.waitForSelector(".ppa-reunir");
  const pdf = await nav.newPage(); await pdf.setContent("<h2>PPP fictício · página 1 de 2</h2><p>Empresa Teste</p>"); const corpo = await pdf.pdf({ format: "A4" }); await pdf.close();
  await p.setInputFiles("#ppa-r-arq", { name: "PPP.pdf", mimeType: "application/pdf", buffer: corpo }); await p.waitForTimeout(900);
  await p.fill("#ppa-r-emp", "Empresa Teste"); await p.locator("#ppa-r-ok").click();
  for (let i = 0; i < 50 && !chamadas.length; i++) await p.waitForTimeout(200);
  await p.waitForFunction(() => /Lendo/.test((document.querySelector("#paq-escolha .ppa-lin") || {}).textContent || ""), null, { timeout: 15000 });
  const an = T.anexos[0];
  conf("3 · incluído o PPP, ele fica no caso em formação e a leitura começa na hora, sem outro clique", T.anexos.length === 1 && an.caso_id === K1 && chamadas.length === 1 && chamadas[0].acao === "agora" && chamadas[0].anexo_id === an.id);
  await p.screenshot({ path: path.join(OUT, "2-lendo.png") });
  // a leitura chega: o atendimento mostra o resultado na mesma linha, com a página faltante
  const L = valor => ({ valor, pagina: 1, estado: "lido" });
  T.ppp_transcricoes.push({ id: "f0000000-0000-0000-0000-000000001586", anexo_id: an.id, cliente_id: A, caso_id: K1, paginas: 1, texto: "x", estado: "a conferir", conferencia: {}, analise: {}, criado_por: FIX.colaboradores[0].id, criado_em: new Date().toISOString(),
    dados: { cadastro: { empresa: L("Empresa Teste Ltda") }, periodos: [], falta_pagina: "página 2 de 2" } });
  await p.waitForFunction(() => /Falta página/.test((document.querySelector("#paq-escolha .ppa-lin") || {}).textContent || ""), null, { timeout: 15000 });
  conf("4 · terminada a leitura, a linha traz a empresa e a página faltante, sem sair do atendimento", /Empresa Teste Ltda\s+Aguarda a 2ª leitura · Falta página/.test(await lin.innerText()));
  await lin.locator("summary").click(); await p.waitForTimeout(300);
  conf("5 · o clique abre o detalhe, com o que fazer e o Conferir", /Obtenha a página/.test(await lin.innerText()) && await lin.locator("button", { hasText: "Conferir" }).isVisible());
  await slot.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "3-lido.png") });
  await lin.locator("button", { hasText: "Conferir" }).click(); await p.waitForTimeout(500);
  conf("6 · a conferência abre por cima do atendimento e, fechada, volta a ele", await p.locator(".ppa-tela").count() === 1); await p.evaluate(() => fecharCaixa()); await p.waitForTimeout(300); conf("6a · de volta ao atendimento, a linha segue aberta", await p.locator("#paq-escolha .ppa-lin[open]").count() === 1);
  // sem caso algum, o documento fica na ficha do cliente
  await p.evaluate(c => { document.body.insertAdjacentHTML("beforeend", `<div id="prova" class="ppa-slot" data-pa="1" data-cli="${c}" data-caso="">${ppaCartao(ppaCasoPa(c, ""), true)}</div>`); return pppReunir("", c); }, O);
  await p.setInputFiles("#ppa-r-arq", { name: "PPP.pdf", mimeType: "application/pdf", buffer: corpo }); await p.waitForTimeout(700); const antes = T.andamentos.length;
  await p.locator("#ppa-r-ok").click(); await p.waitForTimeout(1500);
  { const x = T.anexos.find(y => y.cliente_id === O); conf("7 · cliente ainda sem caso: o PPP fica na ficha, sem andamento, e a leitura também começa", !!x && x.caso_id === null && T.andamentos.length === antes && chamadas.some(c => c.anexo_id === x.id)); }
  await p.evaluate(() => { const e = document.getElementById("prova"); if (e) e.remove(); });
  await p.setViewportSize({ width: 390, height: 844 }); await p.reload(); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0); await abrir(A, "pc_a1"); await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector("#paq-escolha .ppa-slot").scrollIntoView({ block: "center" })); await p.waitForTimeout(300);
  conf("8 · no celular, o atendimento e o cartão estão à vista e não alargam a página", await slot.isVisible() && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.screenshot({ path: path.join(OUT, "4-celular.png") });
  conf("9 · sem erro de página", !erros.length); if (erros.length) console.log(erros);
  await nav.close(); s.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
