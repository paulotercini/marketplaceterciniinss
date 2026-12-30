// F1584 · o PPP em vários arquivos: fotos do WhatsApp e PDFs do computador ou do Drive viram um só PDF do caso, na ordem dos cliques.
// PPP fictício em imagens geradas aqui. Uso: node f1584.js [fotos]. Precisa de internet para o pdf-lib e o pdf.js do cdnjs.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", OUT = process.argv[2] || "/tmp/f1584";
fs.mkdirSync(OUT, { recursive: true });
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "zap_mensagens", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "anexos",
  "ppp_empresas", "ppp_canais", "ppp_pedidos", "ppp_transcricoes", "ppp_fila", "ppp_segunda_fila", "matriz_correcoes", "matriz_agentes", "matriz_versao", "analises_ia"]) dados[t] = [];
const EU = FIX.colaboradores[0].id, B = "c0000000-0000-0000-0000-000000001584", KB = "b0000000-0000-0000-0000-000000001584", Z = "d0000000-0000-0000-0000-000000001584";
const M = n => `e000000${n}-0000-0000-0000-000000001584`;
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: [...FIX.atribuicoes, { caso_id: KB, colaborador_id: EU }], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados), T = banco.t;
T.clientes.push({ id: B, nome: "Cliente Teste", cpf: "70010060022", dn: "01011960", telefone: "5500000000015", criado_em: "2025-01-01T12:00:00Z", campos: {} });
T.casos.push({ id: KB, cliente_id: B, titulo: "Cliente Teste", fase: "escritorio", beneficio: "Aposentadoria especial", origem_lista: "🙋 Escritório", criado_em: "2026-11-01T12:00:00Z",
  protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {} });
T.zap_conversas.push({ id: Z, cliente_id: B, telefone: "5500000000015", status: "aberta", ultima_em: "2026-12-29T12:00:00Z" });
const msg = (n, momento, mais = {}) => T.zap_mensagens.push({ id: M(n), conversa_id: Z, direcao: "entrada", tipo: "imagem", texto: null, midia_url: `zap/${n}.png`, midia_nome: null, midia_mime: "image/png", momento, criado_em: momento, apagada_em: null, ...mais });
msg(1, "2026-12-29T12:00:00Z"); msg(2, "2026-12-29T12:01:00Z"); msg(3, "2026-12-20T12:00:00Z", { texto: "RG" });
msg(4, "2026-12-29T12:02:00Z", { apagada_em: "2026-12-29T12:03:00Z" }); msg(5, "2026-12-29T12:04:00Z", { direcao: "saida" });
msg(6, "2026-12-19T12:00:00Z", { tipo: "documento", midia_nome: "planilha.xlsx", midia_mime: "application/vnd.ms-excel" });
const ok = [], conf = (nome, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  let pdfAvulso;
  { const pg = await nav.newPage({ viewport: { width: 600, height: 800 } });
    const foto = async t => { await pg.setContent(`<body style="font:22px Arial;margin:30px"><h2>PPP fictício</h2><p>${t}</p></body>`); return pg.screenshot({ type: "png" }); };
    for (const n of [1, 2, 3]) banco.arquivos.set(`anexos/zap/${n}.png`, { tipo: "image/png", corpo: await foto(n === 3 ? "RG" : `Página ${n}`) });
    await pg.setContent("<h2>PPP fictício, página 3</h2>"); pdfAvulso = await pg.pdf({ format: "A4" }); await pg.close(); }
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_passos_tudo", "1"); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1"); }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  // a view ppp_fila, aqui: o PDF do cliente chamado PPP
  await ctx.route(SUPA + "/rest/v1/ppp_fila**", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(T.anexos.filter(a => /ppp/i.test(a.nome)).map(a => ({ id: a.id }))) }));
  let enviado = null, falhar = false, ia = 0;
  await ctx.route(SUPA + "/storage/v1/object/anexos/**", r => { if (r.request().method() !== "POST") return r.fallback(); if (falhar) return r.fulfill({ status: 500, body: "erro" });
    enviado = r.request().postDataBuffer(); return r.fulfill({ status: 200, contentType: "application/json", body: "{}" }); });
  await ctx.route(SUPA + "/functions/v1/ppp_transcricao", r => { ia++; return r.fulfill({ status: 200, contentType: "application/json", body: "{}" }); });
  const p = await ctx.newPage(), erros = []; p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(([c, k]) => { abrirFicha(c).then(() => { casoSel = k; abaAtiva = 2; repintarFicha(); }); }, [B, KB]);
  const bt = p.locator(".caso-arq button", { hasText: "Anexar PPP" }); await bt.waitFor();
  conf("1 · o botão Anexar PPP está no cartão Arquivos do caso, mesmo sem PPP guardado", await bt.count() === 1);
  await p.screenshot({ path: path.join(OUT, "1-arquivos.png") });
  await bt.click(); await p.waitForSelector(".ppa-r-it"); await p.waitForTimeout(900);
  const ids = () => p.evaluate(() => [...document.querySelectorAll(".ppa-r-it")].map(e => e.dataset.r));
  conf("2 · traz as fotos recebidas, o dia mais recente primeiro e na ordem do envio; sem apagada, enviada nem planilha", JSON.stringify(await ids()) === JSON.stringify([M(1), M(2), M(3)]));
  conf("3 · as miniaturas carregam e o botão Anexar espera a escolha", await p.evaluate(() => [...document.querySelectorAll(".ppa-r-it img")].every(i => i.naturalWidth > 0)) && await p.locator("#ppa-r-ok").isDisabled());
  const it = n => p.locator(`.ppa-r-it[data-r="${n}"]`), num = async n => it(n).locator(".ppa-r-n").innerText();
  await it(M(3)).locator(".ppa-r-foto").click(); await it(M(2)).locator(".ppa-r-foto").click(); await it(M(1)).locator(".ppa-r-foto").click();
  conf("4 · o número segue a ordem dos cliques", await num(M(3)) === "1" && await num(M(2)) === "2" && await num(M(1)) === "3");
  await it(M(3)).locator(".ppa-r-foto").click(); conf("5 · retirar uma página renumera as demais", await num(M(3)) === "" && await num(M(2)) === "1" && await num(M(1)) === "2");
  await it(M(1)).locator("button", { hasText: "Girar" }).click();
  await p.setInputFiles("#ppa-r-arq", [{ name: "2026-12-29 PPP (2).pdf", mimeType: "application/pdf", buffer: pdfAvulso }, { name: "2026-12-29 PPP.pdf", mimeType: "application/pdf", buffer: pdfAvulso }]);
  await p.waitForFunction(() => document.querySelectorAll(".ppa-r-it").length === 5 && !document.querySelector(".ppa-r-pdf"), null, { timeout: 15000 });
  conf("6 · os PDFs do computador entram já escolhidos, PPP antes de PPP (2), com a primeira página à vista",
    JSON.stringify(await p.evaluate(() => [...document.querySelectorAll(".ppa-r-it")].slice(0, 2).map(e => e.querySelector(".ppa-r-nome").textContent + e.querySelector(".ppa-r-n").textContent))) === JSON.stringify(["2026-12-29 PPP.pdf3", "2026-12-29 PPP (2).pdf4"]));
  await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, "2-reunir.png") });
  falhar = true; await p.locator("#ppa-r-ok").click(); await p.waitForFunction(() => !document.getElementById("ppa-r-ok").disabled, null, { timeout: 20000 });
  conf("7 · se o envio falha, a janela e a escolha permanecem", await num(M(1)) === "2" && T.anexos.length === 0);
  falhar = false; await p.fill("#ppa-r-emp", "Empresa Teste"); await p.locator("#ppa-r-ok").click();
  await p.waitForFunction(() => !document.querySelector(".ppa-reunir"), null, { timeout: 20000 }); await p.waitForTimeout(1200);
  const pg = await p.evaluate(async b => { const d = await PDFLib.PDFDocument.load(Uint8Array.from(b)); return d.getPages().map(x => [x.getWidth(), x.getHeight()]); }, [...enviado]);
  conf("8 · um único PDF com as quatro páginas na ordem, e a foto girada deitada", pg.length === 4 && pg[0][0] < pg[0][1] && pg[1][0] > pg[1][1]);
  conf("9 · o arquivo entra no caso com nome de PPP, e a leitura começa na hora", T.anexos.length === 1 && T.anexos[0].nome === "PPP Empresa Teste.pdf" && T.anexos[0].caso_id === KB && ia === 1);
  await p.evaluate(k => { casoSel = k; abaAtiva = 2; repintarFicha(); }, KB); await p.waitForTimeout(900);
  await p.locator(".ppa-lin > summary").first().click(); await p.waitForTimeout(200);
  conf("10 · o cartão Tempo especial mostra o PPP reunido na fila da leitura automática e o Anexar PPP", /na fila da leitura automática/.test(await p.locator(".ppa").innerText()) && await p.locator(".ppa .db-cab button", { hasText: "Anexar PPP" }).count() === 1);
  await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(k => pppReunir(k), KB); await p.waitForSelector(".ppa-r-it"); await p.waitForTimeout(900);
  await it(M(1)).locator(".ppa-r-foto").click(); await p.waitForTimeout(300);
  conf("11 · no celular, a janela cabe na tela, com os botões à vista", await p.evaluate(() => { const m = document.querySelector(".modal-cx"), x = m.getBoundingClientRect(); const ok = document.getElementById("ppa-r-ok").getBoundingClientRect(); return ok.bottom <= x.bottom && m.scrollWidth - m.clientWidth <= 1 && x.right <= innerWidth + 1 && [...m.querySelectorAll("button")].every(b => { const r = b.getBoundingClientRect(); return r.left >= x.left - 1 && r.right <= x.right + 1; }); }));
  await p.screenshot({ path: path.join(OUT, "3-celular.png") });
  // F1593 · o PDF com mais de um PPP: apenas as páginas escolhidas
  const faixa = async t => p.evaluate(async t => { const { PDFDocument } = PDFLib, d = await PDFDocument.create(); for (let i = 0; i < 5; i++) d.addPage([100 + i, 200]);
    return ppaRMontar([{ id: "x", nome: "PPPs.pdf", mime: "application/pdf", pgs: t, arq: new Blob([await d.save()]) }]).then(async r => (await PDFDocument.load(r)).getPages().map(x => x.getWidth()).join(), e => e.message); }, t);
  conf("13 · no PDF, o campo Páginas separa o PPP escolhido e recusa a página que não existe", await faixa("2-3, 5") === "101,102,104" && /tem 5/.test(await faixa("4-9")));
  await p.evaluate(() => { _ppaR.itens.unshift({ id: "pdf1", nome: "PPPs.pdf", mime: "application/pdf", arq: new Blob([]) }); ppaRPintar(); });
  await p.locator('.ppa-r-it[data-r="pdf1"] input').fill("1-2"); await p.evaluate(() => ppaRPintar());
  conf("14 · as páginas digitadas permanecem quando a lista se refaz", await p.locator('.ppa-r-it[data-r="pdf1"] input').inputValue() === "1-2" && await p.locator(".ppa-r-it input").count() === 2);
  await p.locator(".ppa-r-itens").evaluate(e => e.scrollTop = 0); await p.screenshot({ path: path.join(OUT, "4-paginas.png") });
  // F1594 · qualquer PDF do cliente: o que não se chama PPP entra inteiro, com o nome de PPP; o PPP que já está no cartão não é copiado
  await p.setViewportSize({ width: 1440, height: 900 }); banco.arquivos.set("anexos/x/laudo.pdf", { tipo: "application/pdf", corpo: pdfAvulso });
  const L = { id: M(8), nome: "Digitalização 12.pdf", caminho: "x/laudo.pdf", tipo: "application/pdf", cliente_id: B, caso_id: null, criado_em: "2026-12-30T12:00:00Z" }, ja = T.anexos[0].id;
  T.anexos.push(L); await p.evaluate(([k, l]) => { fecharCaixa(); D.anexos.push(l); return pppReunir(k); }, [KB, L]);
  conf("15 · o PDF com outro nome também está na lista, depois dos PPPs e das fotos", (await ids()).at(-1) === L.id);
  await p.fill("#ppa-r-q", "digitalizacao"); conf("16 · a busca pelo nome, sem acento, deixa apenas o arquivo procurado", JSON.stringify(await ids()) === JSON.stringify([L.id]));
  await it(L.id).locator(".ppa-r-foto").click(); await p.waitForTimeout(900); await p.screenshot({ path: path.join(OUT, "5-qualquer.png") });
  const n = T.anexos.length; ia = 0; await p.locator("#ppa-r-ok").click(); await p.waitForFunction(() => !document.querySelector(".ppa-reunir"), null, { timeout: 20000 }); await p.waitForTimeout(700);
  { const a = T.anexos.find(x => x.nome === "PPP Digitalização 12.pdf"); conf("17 · ele entra no caso com o nome de PPP, sem alteração no conteúdo, e a leitura começa", T.anexos.length === n + 1 && !!a && a.caso_id === KB && enviado.includes(pdfAvulso) && ia === 1); }
  await p.evaluate(k => pppReunir(k), KB); await it(ja).locator(".ppa-r-foto").click(); await p.locator("#ppa-r-ok").click(); await p.waitForFunction(() => !document.querySelector(".ppa-reunir")); await p.waitForTimeout(700);
  conf("18 · o PPP que já está no cartão não é copiado: apenas a leitura começa", T.anexos.length === n + 1 && ia === 2);
  // F1594 · a leitura separou o arquivo com vários PPPs: cada um tem a sua linha, em leitura, e o arquivo de origem sai do cartão
  { const N = n => ({ id: `e000001${n}-0000-0000-0000-000000001584`, nome: `PPP Empresa Teste ${n}.pdf`, caminho: `${B}/${ja}-${n}.pdf`, tipo: "application/pdf", paginas: 2, cliente_id: B, caso_id: KB, oculto: false, criado_em: "2026-12-30T12:10:00Z" });
    T.anexos.push(N(1), N(2)); T.anexos.find(x => x.id === ja).ppp_nao_lido = "separado em 2 PPPs"; await ctx.unroute(SUPA + "/rest/v1/ppp_fila**");
    await ctx.route(SUPA + "/rest/v1/ppp_fila**", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(/id=eq/.test(r.request().url()) && r.request().url().includes(ja) ? [] : [{ id: N(1).id }, { id: N(2).id }]) }));
    await p.evaluate(j => { const st = window.setTimeout; window.setTimeout = (f, t, ...r) => st(f, t === 30000 && !window.feito ? (window.feito = 1, 200) : t, ...r); ppaEsperar(D.anexos.find(x => x.id === j), 40); }, ja); await p.waitForTimeout(1500);
    const l = await p.evaluate(() => [...document.querySelectorAll(".ppa-lin > summary")].map(e => e.innerText.replace(/\s+/g, " ")));
    conf("19 · separados os PPPs, cada um aparece em leitura e o arquivo de origem sai do cartão", l.filter(x => /Empresa Teste [12]\.pdf Lendo/.test(x)).length === 2 && !l.some(x => /PPP Empresa Teste\.pdf/.test(x))); if (!l.length) console.log(l);
    await p.locator(".ppa").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "6-separados.png") }); }
  conf("12 · sem erro de página", !erros.length); if (erros.length) console.log(erros);
  await nav.close(); s.close(); process.exit(ok.every(Boolean) ? 0 : 1);
})();
