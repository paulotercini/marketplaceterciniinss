// F1580 · análise do PPP por instância: leitura automática pela rotina, sem a API (F1586), PPP em branco, conferência lado a lado, frações e quadro.
// PPP fictício gerado aqui como imagem (sem camada de texto), com o campo GFIP cortado e ruído de 85,40 dB. Uso: node f1580.js [fotos]
// Precisa de internet para o pdf.js do cdnjs, como os demais testes que mostram PDF.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1580";
fs.mkdirSync(OUT, { recursive: true });

const MATRIZ = JSON.parse(execFileSync("python3", [path.join(__dirname, "../../matriz_agentes.py"), "--json"], { encoding: "utf-8" }));
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais",
  "ppp_empresas", "ppp_canais", "ppp_pedidos", "ppp_transcricoes", "ppp_fila", "ppp_segunda_fila", "matriz_correcoes", "analises_ia"]) dados[t] = [];
const EU = FIX.colaboradores[0].id;
const B = "c0000000-0000-0000-0000-000000001580", KB = "b0000000-0000-0000-0000-000000001580";
const A_DIG = "a0000000-0000-0000-0000-000000001580", A_BR = "a1000000-0000-0000-0000-000000001580";
// o PPP eletrônico do Meu INSS com os campos vazios: o texto traz só os títulos
const BRANCO = ["Perfil Profissiográfico Previdenciário - PPP", "DADOS ADMINISTRATIVOS", "1 - CNPJ do Domicílio Tributário/CEI/CAEPF/CNO 2 - Nome Empresarial 3 - CNAE",
  "15 - EXPOSIÇÃO A FATORES DE RISCOS:", "15.1 - Período 15.2 - Tipo 15.3 - Fator de Risco 15.4 - Intensidade", "16 - RESPONSÁVEL PELOS REGISTROS AMBIENTAIS:"].join("\n");
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: [...FIX.atribuicoes, { caso_id: KB, colaborador_id: EU }], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app,
  anexos: [
    { id: A_DIG, cliente_id: B, caso_id: KB, autor_id: EU, origem: null, nome: "PPP Empresa Teste.pdf", caminho: "fichas/ppp-1580.pdf", tipo: "application/pdf", texto: "", paginas: 1, criado_em: "2026-12-20T12:00:00Z" },
    { id: A_BR, cliente_id: B, origem: "dossie", nome: "Meu INSS · PPP", texto: BRANCO, tipo: "application/pdf", criado_em: "2026-12-01T12:00:00Z" }],
  ppp_fila: [{ id: A_DIG, cliente_id: B }],
  matriz_agentes: MATRIZ, matriz_versao: [{ id: 1, versao: MATRIZ[0].versao, linhas: MATRIZ.length, carregada_em: "2026-12-30T06:00:00Z" }] });
const banco = new Banco(dados);
const T = banco.t;
T.clientes.push({ id: B, nome: "Cliente Teste", cpf: "70010060022", dn: "01011960", telefone: "(16) 5500000015", estado_civil: "casado", criado_em: "2025-01-01T12:00:00Z", campos: {} });
T.casos.push({ id: KB, cliente_id: B, titulo: "Cliente Teste", fase: "escritorio", beneficio: "Aposentadoria especial", origem_lista: "🙋 Escritório", criado_em: "2026-11-01T12:00:00Z",
  protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {} });
// o que a função ppp_transcricao devolveria para a imagem: a margem direita cortou o GFIP; nada deduzido nem arredondado
const L = (valor, pagina = 1) => ({ valor, pagina, estado: "lido" });
const LEITURA = {
  cadastro: { empresa: L("Empresa Teste Ltda"), cnpj: L("11.222.333/0001-81"), admissao: L("01/02/2005"), emissao: L("10/10/2026"), representante: L("Representante Teste") },
  periodos: [{ inicio: L("01/02/2005"), fim: L("31/12/2020"), setor: L("Produção"), cargo: L("Operador"), funcao: L("Operador de máquina"), cbo: L("7842-05"),
    gfip: { valor: null, pagina: 1, estado: "cortado" }, atividades: L("Opera a prensa"), agente: L("Ruído"), intensidade: L("85,40 dB(A)"), tecnica: L("NHO-01"),
    norma: L("NR-15"), epc_eficaz: L("N"), epi_eficaz: L("S"), ca: L("12345"), responsavel: L("Engenheiro Teste"), conselho: L("CREA 0000000000"), responsavel_periodo: L("01/02/2005 a 31/12/2020") }],
  observacao: "Margem direita cortada na digitalização.", falta_pagina: "página 2 de 3" };
// o texto que a função monta (montar), no formato do lerPppTexto
const TXT = ["Perfil Profissiográfico Previdenciário - PPP (transcrito pela IA, a conferir)", "1 - CNPJ do Domicílio Tributário", "11.222.333/0001-81 Empresa Teste Ltda 0000-0/00",
  "15 - EXPOSIÇÃO A FATORES DE RISCOS:", "F 00.00.000 - Ruído 85,40 decibel dB(A) NHO-01 NR-15 EPC N CA 12345 S", "01/02/2005 a 31/12/2020", "16 - RESPONSÁVEL PELOS REGISTROS AMBIENTAIS:", "Engenheiro Teste"].join("\n");
const chamadas = [];

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  // o PPP fictício como imagem: a página é fotografada e a foto vira o PDF, sem camada de texto
  { const pg = await nav.newPage({ viewport: { width: 820, height: 1100 } });
    await pg.setContent(`<body style="font:15px Arial;margin:30px;width:900px;overflow-x:hidden"><h2>PERFIL PROFISSIOGRÁFICO PREVIDENCIÁRIO - PPP</h2>
      <p>1 - CNPJ 11.222.333/0001-81 &nbsp; 2 - Nome Empresarial: Empresa Teste Ltda</p><p>4 - Nome do trabalhador: Cliente Teste &nbsp; Admissão 01/02/2005</p>
      <p style="white-space:nowrap">13 - Lotação: 01/02/2005 a 31/12/2020 &nbsp; Setor Produção &nbsp; Cargo Operador &nbsp; CBO 7842-05 &nbsp; 13.7 GFIP: <span style="margin-left:120px">04</span></p>
      <p>15 - Exposição: F &nbsp; Ruído &nbsp; 85,40 dB(A) &nbsp; NHO-01 &nbsp; EPC N &nbsp; EPI S &nbsp; CA 12345</p>
      <p>16 - Responsável: Engenheiro Teste, CREA 0000000000, 01/02/2005 a 31/12/2020</p><p>20 - Representante legal: Representante Teste &nbsp; Emissão 10/10/2026</p></body>`);
    const foto = await pg.screenshot({ type: "png" });
    await pg.setContent(`<body style="margin:0"><img style="width:100%" src="data:image/png;base64,${foto.toString("base64")}"></body>`);
    banco.arquivos.set("anexos/fichas/ppp-1580.pdf", { tipo: "application/pdf", corpo: await pg.pdf({ format: "A4" }) });
    await pg.close(); }
  const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_passos_tudo", "1"); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  // a função ppp_transcricao simulada, registrada depois para prevalecer sobre a do banco
  await ctx.route(SUPA + "/functions/v1/ppp_transcricao", rota => {
    const c = JSON.parse(rota.request().postData() || "{}"); chamadas.push(c);
    if (c.acao === "segunda") return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ iniciada: true }) });
    if (c.acao === "agora") { Object.assign(T.anexos.find(x => x.id === c.anexo_id), { ppp_pedido_em: new Date().toISOString(), ppp_nao_lido: null });
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ iniciada }) }); }
    const tr = T.ppp_transcricoes.find(x => x.id === c.id);
    Object.assign(tr, { estado: "conferido", conferido_por: EU, conferido_em: new Date().toISOString(), texto: TXT.replace("a conferir", "conferido") });
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(e.message));
  let iniciada = false; const dialogos = []; p.on("dialog", d => { dialogos.push(d.message()); d.accept(); });
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(([cid, kid]) => { abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }); }, [B, KB]);
  await p.waitForSelector(".ppa-lin"); await p.waitForTimeout(800);
  const card = () => p.locator(".ppa").innerText();
  // o cartão começa recolhido; as linhas abertas continuam abertas quando a tela se refaz
  const abre = async () => { await p.waitForSelector(".ppa-lin"); await p.evaluate(() => document.querySelectorAll(".ppa-lin").forEach(d => { d.open = true; })); await p.waitForTimeout(200); };
  { const t = await card();
    conf(`0 · o cartão traz uma linha por PPP e uma da retificação, sem detalhe nem botão à vista (${t.replace(/\s+/g, " ")})`, await p.locator(".ppa-lin").count() === 3 && /PPP Empresa Teste\.pdf\s+Na fila/.test(t) && /Meu INSS · PPP\s+Em branco/.test(t) && /Retificação do PPP\s+Falta pedir/.test(t)
      && !/peça a retificação|Digitalizado/.test(t) && await p.locator(".ppa-lin button:visible").count() === 0);
    const h = await p.evaluate(() => document.querySelector(".ppa").getBoundingClientRect().height); conf(`0a · recolhido, o cartão ocupa pouco da página (${Math.round(h)} px)`, h < 190);
    await p.locator(".ppa").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "0-recolhido.png") });
    await p.locator(".ppa-lin > summary").first().click(); await p.waitForTimeout(200);
    conf("0b · o clique na linha abre o detalhe só dela", await p.locator(".ppa-lin[open]").count() === 1); }
  await abre();
  { const t = await card();
    conf("1 · o PPP eletrônico em branco aparece como vício no cartão, sem chamar a IA", /PPP em branco/.test(t) && /peça a retificação/.test(t) && chamadas.length === 0);
    conf("2 · o PPP digitalizado sem texto está na fila da leitura automática, com o Ler agora, e nada é chamado sozinho", /Digitalizado, sem texto · 1 página · na fila da leitura automática/.test(t) && await p.locator(".ppa-lin button", { hasText: "Ler agora" }).count() === 2 && chamadas.length === 0); }
  { const o = await p.evaluate(() => [...document.querySelectorAll(".caso-esq .caso-arq, .caso-esq .ppa, .caso-esq .pcf-ppp")].map(e => ({ c: e.className, y: e.getBoundingClientRect() })).map(x => [x.c, x.y.top, x.y.bottom]));
    conf("2a · na coluna do caso: Arquivos e, abaixo, um só cartão Tempo especial, com a retificação dentro dele", o.length === 3 && /caso-arq/.test(o[0][0]) && /\bppa\b/.test(o[1][0]) && /pcf-ppp/.test(o[2][0]) && o[1][1] - o[0][2] >= 8 && o[2][2] <= o[1][2]);
    conf("2c · o PPP marcado em branco também tem o Ler agora", await p.locator(".ppa-lin:not(.pcf-ppp)", { has: p.locator("button", { hasText: "Pedir" }) }).locator("button", { hasText: "Ler agora" }).count() === 1);
    conf("2b · o PPP em branco leva à carta de retificação, e o cartão Arquivos não tem mais o Ler PPP", await p.locator(".ppa-lin:not(.pcf-ppp) button", { hasText: "Pedir" }).count() === 1 && await p.locator(".caso-arq button", { hasText: "Ler PPP" }).count() === 0);
    conf("2c · PPP_empresa.pdf é reconhecido e APPPLICA.pdf não", await p.evaluate(() => PPA_NOME.test("PPP_empresa.pdf") && PPA_NOME.test("doc_ppp.pdf") && !PPA_NOME.test("applppplo.pdf"))); }
  await p.locator(".ppa").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "1-cartao.png") });
  // o documento que a rotina não leu mostra o motivo, e o Ler o põe de volta na fila
  { const a = T.anexos.find(x => x.id === A_DIG), rec = () => p.evaluate(([c, i, m]) => { D.anexos.find(x => x.id === i).ppp_nao_lido = m; ppaReler(c); }, [B, A_DIG, a.ppp_nao_lido]);
    T.ppp_fila.splice(0); a.ppp_nao_lido = "arquivo que não abre"; await rec(); await p.waitForSelector(".ppa button:has-text('Ler')");
    conf("3 · fora da fila, o cartão traz o motivo e o Ler agora", /Não lido: arquivo que não abre/.test(await card()));
    await p.screenshot({ path: path.join(OUT, "1a-nao-lido.png") });
    T.ppp_fila.push({ id: A_DIG, cliente_id: B });   // a view, depois do pedido
    await p.locator(`.ppa-lin[data-lin="${A_DIG}"] button`, { hasText: "Ler" }).click(); await p.waitForFunction(() => /na fila/.test(document.querySelector(".ppa").innerText));
    await p.waitForFunction(() => /em primeiro lugar na fila/.test(document.body.innerText));
    conf("4 · sem a tarefa disponível, o Ler agora deixa o PPP em primeiro lugar na fila e avisa", !!a.ppp_pedido_em && a.ppp_nao_lido === null && chamadas.length === 1 && chamadas[0].acao === "agora" && chamadas[0].anexo_id === A_DIG);
    // com a tarefa: o cartão mostra a hora do início e, ao sair da fila, a leitura aparece com o aviso
    iniciada = true; await p.evaluate(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...r) => st(f, t === 30000 ? 1500 : t, ...r); });
    await p.locator(`.ppa-lin[data-lin="${A_DIG}"] button`, { hasText: "Ler agora" }).click(); await p.waitForSelector(".ppa-lin [role=status]");
    conf("4a · com a tarefa, o cartão mostra a leitura iniciada e o botão sai", /Leitura iniciada às \d\d:\d\d/.test(await card()) && await p.locator(`.ppa-lin[data-lin="${A_DIG}"] button`, { hasText: "Ler agora" }).count() === 0);
    await p.screenshot({ path: path.join(OUT, "1c-lendo.png") }); chamadas.splice(0); }
  // a rotina do Claude grava a leitura (gravar_ppp)
  T.ppp_fila.splice(0); T.ppp_transcricoes.push({ id: "f0000000-0000-0000-0000-000000001580", anexo_id: A_DIG, cliente_id: B, caso_id: KB, dados: LEITURA,
    texto: TXT, paginas: 1, estado: "a conferir", conferencia: {}, criado_por: EU, criado_em: new Date().toISOString() });
  await p.waitForSelector(".ppa button:has-text('Conferir')");
  conf("4b · terminada a leitura, o cartão se atualiza sozinho e avisa", /lido, com página faltante: página 2 de 3/.test(await p.evaluate(() => document.body.innerText)));
  await p.waitForSelector(".ppa button:has-text('Conferir')");
  conf("5 · a leitura fica a conferir", /Lido em .*segunda leitura/.test(await card()) && !(await card()).includes("Quadro"));
  conf("5a · a página faltante aparece na linha e, no detalhe, com o que fazer", /Empresa Teste Ltda\s+Aguarda a 2ª leitura · Falta página/.test(await card()) && /Falta página do PPP: página 2 de 3\. Obtenha a página e anexe o PPP de novo\./.test(await card()));
  { const f = await p.evaluate(() => [["Página 1 de 3 x Página 3 de 3", 2], ["Pág. 1/4", 1], ["Página 1 de 2 Página 2 de 2", 2], ["Página 1 de 3", 3], ["Página 1 de 3 Página 1 de 5", 1], ["pág. 1/12/2020", 1], ["", 1]].map(([texto, paginas]) => ppaFaltaPagina({ texto, paginas })));
    conf(`5b · no PPP com texto, vale a numeração impressa (${JSON.stringify(f)})`, JSON.stringify(f) === JSON.stringify(["página 2 de 3", "páginas 2, 3 e 4 de 4", "", "", "", "", ""])); }
  // a leitura automática corre sem ninguém na tela: Novidades reúne os clientes com PPP a conferir, e o clique abre a ficha
  { const nov = () => p.evaluate(async () => { const v = visao; visao = "novidades"; _ppaLidos.em = 0; secaoPppConferir(); await new Promise(r => setTimeout(r, 1500)); const h = secaoPppConferir(); visao = v; return h; }), t0 = await nov(), tr = T.ppp_transcricoes[0]; tr.divergencias = [{ k: "cadastro.cnpj", b: "1" }]; const t = await nov(); tr.divergencias = null;
    conf("5c · Novidades traz apenas o PPP em que as duas leituras divergem, com o cliente", t0 === "" && /PPP com divergência a decidir \(1, 1 cliente\)/.test(t) && t.includes(`data-cli="${B}"`)); }
  // o nome por extenso do ruído, o EPI "S" e a leitura ainda não conferida no dossiê
  { const r = await p.evaluate(([c, id]) => { const t = ppaTr(id), o = t.texto, e = t.criado_em, cli = D.cliPorId.get(c), ver = x => { t.texto = x; t.criado_em = e + x.length + x.slice(200, 260); return { f: fontesDoDossie(c).ppps[0], tx: fatosDoMapa(cli, D.casosDoCliente.get(c) || [], null).filter(y => y.grupo === "ppp").map(y => y.texto).join(" | ") }; };
      const a = ver(o.replace("Ruído 85,40", "Ruído Contínuo ou Intermitente 85,40")), q = ver(o.replace("F 00.00.000 - Ruído 85,40 decibel dB(A) NHO-01 NR-15", "Q 00.00.000 - Chumbo")), z = ver(o.replace("Ruído 85,40 decibel dB(A)", "Ruído"));
      t.texto = o; t.criado_em = e; return { db: a.f.riscos[0].db, a: a.tx, q: q.tx, z: z.tx }; }, [B, T.ppp_transcricoes[0].id]);
    conf(`5d · o dossiê lê o nível do ruído escrito por extenso e avisa que a leitura está a conferir (${r.db})`, r.db === 85.4 && /lido pela IA, a conferir/.test(r.a) && /85,4 dB/.test(r.a));
    conf("5e · o químico com EPI eficaz S e o ruído sem nível não entram como especial", /com EPI eficaz, o INSS não conta/.test(r.q) && /ruído sem o nível/.test(r.z) && !/, conta como especial:/.test(r.q + r.z)); }
  await p.locator(".ppa button", { hasText: "Conferir" }).click();
  await p.waitForSelector(".ppa-tela"); await p.waitForFunction(() => (document.getElementById("ppa-cv") || {}).dataset?.pronta === "1", null, { timeout: 20000 }).catch(() => {});
  conf("8a · a conferência repete o aviso da página faltante", /Falta página do PPP/.test(await p.locator(".ppa-tela").innerText()));
  conf("6 · a página do PDF aparece ao lado dos campos", await p.evaluate(() => (document.getElementById("ppa-cv") || {}).dataset?.pronta === "1"));
  { const g = p.locator(".ppa-cp", { has: p.locator("[id='ppa-periodos.0.gfip']") });
    conf("7 · o GFIP cortado vem em destaque, vazio, sem dedução", (await g.getAttribute("class")).includes("ppa-ruim") && /cortado/.test(await g.innerText()) && await p.inputValue("[id='ppa-periodos.0.gfip']") === "");
    conf("8 · a intensidade vem como está, com os decimais", await p.inputValue("[id='ppa-periodos.0.intensidade']") === "85,40 dB(A)"); }
  conf("9 · sem as confirmações, a conferência não conclui", await p.locator(".ppa-tela button", { hasText: "Concluir conferência" }).isDisabled());
  await p.fill("[id='ppa-periodos.0.setor']", "Produção - Prensas"); await p.locator("[id='ppa-periodos.0.setor']").dispatchEvent("change"); await p.waitForTimeout(500);
  { const c = T.ppp_transcricoes[0].conferencia["periodos.0.setor"] || {};
    conf("10 · a correção guarda o valor da IA, o corrigido, quem e quando", c.ia === "Produção" && c.valor === "Produção - Prensas" && c.por === EU && !!c.em
      && /IA: Produção · corrigido por/.test(await p.locator(".ppa-tela").innerText())); }
  conf("11 · sem a segunda leitura, a confirmação é uma por página, e não por período", await p.locator(".ppa-tela button", { hasText: /^Confirmar/ }).count() === 1 && /Falta a segunda leitura/.test(await p.locator(".ppa-intro").innerText()));
  await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, "2-conferencia.png") });
  await p.locator(".ppa-tela button", { hasText: "Confirmar esta página" }).click(); await p.waitForTimeout(400);
  await p.locator(".ppa-tela button", { hasText: "Concluir conferência" }).click(); await p.waitForTimeout(1500);
  conf("12 · Concluir grava conferido por e a data", chamadas[0] && chamadas[0].acao === "concluir" && T.ppp_transcricoes[0].estado === "conferido"
    && /Conferido por .* em/.test(await card()));
  { const t = await card();
    conf("12a · o cartão do caso mostra a melhor posição e uma linha por instância", /Melhor posição|nenhum período enquadra/.test(t) && await p.locator(".ppa-rola tbody tr").count() === 6 && await p.locator(".ppa-rola thead th").count() === 3); }
  { const r = await p.evaluate(c => { const k = D.casoPorId.get(casoSel), f = fontesDoDossie(c).ppps, d = documentosDoCaso(k).find(x => /Empresa Teste/.test(x.nome));
      return { n: f.length, tr: (f[0] || {}).transcrito, db: ((f[0] || {}).riscos || [{}])[0].db, pac: /transcrito pela IA, conferido/.test(d.texto || "") }; }, B);
    conf("12b · o dossiê (contagem, análise e retificação) e o pacote do Claude recebem a leitura", r.n === 1 && r.tr === "conferido" && r.db === 85.4 && r.pac); }
  await p.locator(".ppa").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "1b-cartao-conferido.png") });
  // reabrir: a correção de um campo não exige nova leitura pela IA
  await p.locator(".ppa button", { hasText: "Ver leitura" }).click(); await p.locator(".ppa-tela button", { hasText: "Editar" }).click(); await p.waitForTimeout(500);
  conf("12c · Editar volta a leitura a conferir, sem nova chamada à IA e sem perder as confirmações", T.ppp_transcricoes[0].estado === "a conferir" && /a conferir\)/.test(T.ppp_transcricoes[0].texto) && chamadas.length === 1
    && await p.locator(".ppa-tela button", { hasText: "Concluir conferência" }).isEnabled());
  await p.locator(".ppa-tela button", { hasText: "Concluir conferência" }).click(); await p.waitForTimeout(1500);
  await p.locator(".ppa button", { hasText: "Quadro" }).click(); await p.waitForSelector(".ppa-tela .ppa-q"); await p.waitForTimeout(500);
  const q = () => p.locator(".modal-cx, #caixa, .caixa").last().innerText();
  { const t = await q();
    conf("13a · à vista, o quadro traz a diferença entre as instâncias e a providência, sem código de linha nem fundamento", /O que fazer/.test(t) && /Exige prova: INSS\./.test(t) && /Pedir que o PPP escreva/.test(t) && !/RU-1[24]|Fundamento|versão/.test(t));
    await p.screenshot({ path: path.join(OUT, "3a-quadro-curto.png") });
    conf("13c · o quadro avisa que considera apenas as páginas existentes", /O quadro considera apenas as páginas existentes/.test(await p.locator(".ppa-quadro").innerText()));
    await p.locator(".ppa-fundo > summary").click(); await p.waitForTimeout(300);
    conf("13b · Aprofundar traz o fundamento, e o ruído com EPI, aceito em todas as instâncias, não aparece", /Fundamento de cada linha/.test(await q()) && !/RU-12/.test(await q())); }
  { const t = await q();
    conf("13 · o período se divide em 13/11/2019 e cada fração tem a linha que a cobre (ruído de 85,40 com NHO-01: RU-14, pois o PPP cita a NHO-01 e a NR-15)",
      /01\/02\/2005 a 13\/11\/2019/.test(t) && /14\/11\/2019 a 31\/12\/2020/.test(t) && /RU-14/.test(t) && /85,40 dB\(A\) · NHO-01/.test(t) && !/85,4(?!0)|86 dB/.test(t));
    conf("14 · o quadro tem as seis instâncias", ["INSS", "CRPS", "Catanduva", "Turmas Recursais", "TNU", "TRF3"].every(x => t.includes(x)));
    conf("15 · o GFIP cortado vira vício de legibilidade para a retificação", /Legibilidade|ilegível ou cortado|cortado/i.test(t));
    conf("16 · o rodapé traz a versão da matriz e a data de geração", t.includes(MATRIZ[0].versao) && /Gerado em|gerado em/.test(t));
  }
  await p.screenshot({ path: path.join(OUT, "3-quadro.png") });
  // correção de célula: marcada no quadro, na lista a fazer, e sai da lista em Feita
  await p.locator(".ppa-tela .ppa-cel").first().click();
  { const atual = await p.inputValue("#ppa-cv-v"), novo = atual === "NEGA" ? "ACEITA" : "NEGA";
    await p.selectOption("#ppa-cv-v", novo); await p.locator("button", { hasText: "Gravar correção" }).click(); await p.waitForTimeout(300);
    conf("16a · a correção sem motivo e fonte não grava", T.matriz_correcoes.length === 0);
    await p.fill("#ppa-cv-m", "Motivo teste"); await p.fill("#ppa-cv-f", "Fonte teste"); await p.locator("button", { hasText: "Gravar correção" }).click(); await p.waitForSelector(".ppa-tela .ppa-corr");
    conf("16b · a correção fica marcada e entra na lista, sem dado do cliente", /Correções da matriz a fazer/.test(await q()) && !/Cliente Teste|Empresa Teste/.test(JSON.stringify(T.matriz_correcoes)));
    await p.locator(".ppa-tela button", { hasText: "Feita" }).click(); await p.waitForTimeout(600);
    conf("16c · Feita tira a correção da lista", T.matriz_correcoes[0].feita === true && !/Correções da matriz a fazer/.test(await q())); }
  await p.locator("button", { hasText: "Gravar análise" }).click(); await p.waitForTimeout(1200);
  { const a = T.analises_ia[0] || {};
    conf("17 · Gravar análise grava em analises_ia com o título da spec", a.cliente_id === B && a.titulo === "PPP de Empresa Teste Ltda: posição de cada instância por período" && !!a.hash); }
  conf("18 · a tela nunca pede leitura à função: depois da leitura, as chamadas apenas concluem a conferência", chamadas.every(c => c.acao === "concluir"));
  { const n = dialogos.length; await p.locator(".ppa button", { hasText: "Ler de novo" }).click(); await p.waitForTimeout(1200);
    conf("18a · Ler de novo avisa que a conferência será substituída e a mantém até a nova chegar", /será substituída/.test(dialogos[n] || "") && T.ppp_transcricoes[0].estado === "conferido"); }
  conf("17a · a análise gravada registra a página faltante", /Falta página/i.test((T.analises_ia[0] || {}).texto || ""));
  await p.locator(".ppa button", { hasText: "Está completo" }).click(); await p.waitForTimeout(800);
  conf("18c · Está completo retira o aviso, mantém a conferência e registra quem conferiu", !/Falta página/.test(await card()) && T.ppp_transcricoes[0].estado === "conferido" && T.ppp_transcricoes[0].conferencia.completo.por === EU);
  // regras da etapa 4 sobre um período longo: os cinco marcos, o limite sem arredondar e a escolha entre duas linhas
  { const r = await p.evaluate(() => { const L = v => ({ valor: v, pagina: 1, estado: "lido" }), tr = (ag, med, tec, ini, fim) => ({ dados: { cadastro: {}, periodos: [{ inicio: L(ini), fim: L(fim), agente: L(ag), intensidade: L(med), tecnica: L(tec), responsavel: L("Engenheiro Teste") }] } });
      const f = x => ppaCruzar(x).fr;
      return { longo: f(tr("Ruído", "90,00 dB(A)", "NHO-01", "01/01/1997", "31/12/2023")).map(y => [y.b, y.id]), q: f(tr("Hidrocarbonetos aromáticos (benzeno)", "", "", "01/01/2005", "31/12/2010")).map(y => [y.cand.length, y.id]),
        x: f(tr("Agente inexistente zzzz", "", "", "01/01/2005", "31/12/2010")).map(y => [y.id, y.nota]) }; });
    conf(`16d · período longo: seis frações nos cinco marcos, e 90,00 dB não passa de "superior a 90" (${JSON.stringify(r.longo)})`, r.longo.map(y => y[0]).join() === "1997-03-05,2003-11-18,2003-12-31,2019-11-13,2022-12-31,2023-12-31" && r.longo[1][1] === "RU-03" && r.longo[0][1] === "RU-01");
    conf(`16e · duas linhas possíveis ficam à escolha, sem decisão automática (${JSON.stringify(r.q)})`, r.q[0][0] > 1 && r.q[0][1] === "");
    conf("16f · agente fora da matriz: sem linha e com o aviso de pesquisar", r.x[0][0] === "" && r.x[0][1] === "pesquisar antes de usar"); }
  // a espécie do caso decide se o PPP solto na ficha do cliente abre os dois cartões
  { const r = await p.evaluate(k => { const e = x => ppaEspecie({ ...x }), base = D.casoPorId.get(k), a = D.anexos.find(x => x.cliente_id === base.cliente_id && ppaEhPpp(x)), de = a.caso_id;
      const n = (esp, caso) => { a.caso_id = caso; const c = { ...base, id: "outro", beneficio: "", especie: esp }; return [ppaDocs(c).some(x => x === a), !!pppCartaoCaso(c)]; };
      const s = { sim: ["B41", "B42", "B46", "B57", "REV", ""].map(x => e({ especie: x })), nao: ["B31", "B32", "B92", "B94", "B87", "B88", "B21", "B80", "B29", "B04"].map(x => e({ especie: x })), rural: e({ especie: "B31", subespecie: "B31.RURAL" }), pre: e({ precaso: { especie: "B87" } }),
        apos: n("B42", null), bpc: n("B87", null), bpcProprio: n("B87", "outro") }; a.caso_id = de; return s; }, KB);
    conf(`16g · os cartões seguem a espécie: aposentadoria e revisão sim, incapacidade, BPC e pensão não (${JSON.stringify(r)})`, r.sim.every(Boolean) && !r.nao.some(Boolean) && !r.rural && !r.pre);
    conf("16h · no BPC, o PPP solto do cliente não abre os cartões, e o PPP do próprio caso abre", r.apos.join() === "true,true" && r.bpc.join() === "false,false" && r.bpcProprio.join() === "true,true"); }
  // o botão Especial, ao lado do Encerrar, liga e desliga os dois cartões à mão; o caso passa a BPC para a prova
  { const bt = p.locator(".esq-encerrar .bt-especial"), n = () => p.locator(".pcf.ppa").count(), pr = () => bt.getAttribute("aria-pressed");
    const antes = await p.evaluate(k => { const c = D.casoPorId.get(k), a = D.anexos.find(x => x.cliente_id === c.cliente_id && ppaEhPpp(x)), g = [c.especie, a.caso_id]; c.especie = "B87"; a.caso_id = null; repintarFicha(); return g; }, KB);
    await p.waitForTimeout(300); conf("16i · no BPC, os cartões saem e o botão Especial aparece desligado, ao lado do Encerrar", await n() === 0 && await pr() === "false" && await p.locator(".esq-encerrar button", { hasText: "Encerrar" }).count() === 1);
    await p.screenshot({ path: path.join(OUT, "5-especial-desligado.png") });
    await bt.click(); await p.waitForTimeout(500);
    conf("16j · Especial liga o cartão à mão e grava no caso", await n() === 1 && await pr() === "true" && T.casos.find(c => c.id === KB).trilha.cartoes.ppp === true);
    await p.evaluate(() => { document.querySelectorAll(".toast, #toast").forEach(x => x.remove()); document.querySelector(".bt-especial").scrollIntoView({ block: "end" }); }); await p.mouse.move(1300, 700); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(OUT, "6-especial-ligado.png") });
    await bt.click(); await p.waitForTimeout(500); conf("16k · o segundo clique desliga", await n() === 0 && await pr() === "false");
    await p.locator('.esq-encerrar button:has-text("Cartões")').click(); await p.waitForTimeout(300);
    await p.locator(".jc-lin", { hasText: "Tempo especial" }).locator("button", { hasText: "Automático" }).click(); await p.waitForTimeout(500);
    conf("16l · Automático, na janela Cartões, devolve a escolha à espécie", !("ppp" in T.casos.find(c => c.id === KB).trilha.cartoes));
    await p.evaluate(([k, g]) => { document.querySelector("#modal, .modal")?.remove(); const c = D.casoPorId.get(k); c.especie = g[0]; D.anexos.find(x => x.cliente_id === c.cliente_id && ppaEhPpp(x)).caso_id = g[1]; }, [KB, antes]); }
  // F1583 · PPP de duas páginas digitalizado de lado: posição da tela, giro, pendência indicada e a retificação ao lado
  { const TR = "f1000000-0000-0000-0000-000000001583";
    const pg = await nav.newPage();
    await pg.setContent(`<style>section{height:1040px;page-break-after:always;font:16px Arial}div{transform:rotate(-90deg);transform-origin:0 0;position:absolute;left:20px;top:940px;width:900px}</style>
      <section style="position:relative"><div><h2>PPP · página 1</h2><p>Empresa Teste Ltda · 11.222.333/0001-81</p><p>13 - Setor Produção · Cargo Operador</p></div></section>
      <section style="position:relative"><div><h2>PPP · página 2</h2><p>15 - 01/02/2005 a 31/12/2020 · Ruído · 92,3 dB(A) · Dosimetria · EPI S</p></div></section>`);
    banco.arquivos.set("anexos/fichas/ppp-1580.pdf", { tipo: "application/pdf", corpo: await pg.pdf({ format: "A4" }) }); await pg.close();
    const per = { inicio: L("01/02/2005", 2), fim: L("31/12/2020", 2), setor: L("Produção"), cargo: L("Operador"), funcao: L("Operador de máquina"), cbo: L("7842-05"), gfip: L("04"), atividades: L("Opera a prensa"), agente: L("Ruído", 2),
      intensidade: L("92,3 dB(A)", 2), tecnica: L("Dosimetria", 2), norma: { valor: null, pagina: null, estado: "em branco" }, epc_eficaz: L("N", 2), epi_eficaz: L("S", 2), ca: L("12345", 2), responsavel: L("Engenheiro Teste", 2), conselho: L("CREA 0", 2), responsavel_periodo: L("01/02/2005 a 31/12/2020", 2) };
    T.ppp_transcricoes.splice(0); T.ppp_transcricoes.push({ id: TR, anexo_id: A_DIG, cliente_id: B, caso_id: KB, dados: { cadastro: LEITURA.cadastro, periodos: [per, { ...per, inicio: L("01/01/2021", 2), fim: L("30/06/2022", 2) }] },
      texto: TXT, paginas: 2, estado: "a conferir", conferencia: {}, analise: {}, criado_por: EU, criado_em: new Date().toISOString() });
    T.ppp_empresas.push({ id: "e0000000-0000-0000-0000-000000001583", cnpj: "11222333", razao: "EMPRESA TESTE LTDA", endereco: "Rua Teste, 1", situacao: "ativa" });
    await p.setViewportSize({ width: 1440, height: 640 }); await p.reload(); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.evaluate(([cid, kid]) => { abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }); }, [B, KB]);
    await abre(); await p.locator(".ppa button", { hasText: "Conferir" }).click();
    const pronta = n => p.waitForFunction(x => { const c = document.getElementById("ppa-cv"); return c && c.dataset.pag === String(x); }, n, { timeout: 20000 });
    await pronta(1);
    const med = () => p.evaluate(() => { const c = document.getElementById("ppa-cv"); return [c.width, c.height]; }), m0 = await med();
    await p.locator(".ppa-barra button", { hasText: "Girar" }).click(); await p.waitForFunction(w => document.getElementById("ppa-cv").width !== w, m0[0]);
    { const m = await med(); conf("20 · Girar põe a página deitada em pé", m[0] === m0[1] && m[1] === m0[0]); }
    conf("21 · a norma em branco fica na página dos campos vizinhos, e não na primeira", !(await p.locator(".ppa-campos").innerText()).includes("Norma citada"));
    await p.locator(".ppa-tela button", { hasText: "Confirmar esta página" }).click(); await p.waitForTimeout(400);
    { const t = await p.locator(".ppa-rodape").innerText();
      conf(`22 · com a página 1 conferida, a tela diz o que falta e em que página (${t.replace(/\s+/g, " ")})`, /Página 1 ✓/.test(t) && /Página 2 · falta/.test(t) && /Falta confirmar a página 2/.test(t)); }
    await p.locator(".ppa-prox").click(); await pronta(2);
    conf("23 · o aviso leva à página, destacada no rodapé, e à confirmação que falta", await p.locator(".ppa-rodape [aria-pressed=true]").innerText().then(t => /Página 2/.test(t)) && await p.evaluate(() => document.activeElement.dataset.ppaK) === "pagina.2" && await med().then(m => m[0] > m[1]));
    { const b = p.locator('[data-ppa-k="pagina.2"]'); await b.scrollIntoViewIfNeeded();
      const y = () => p.evaluate(() => [document.querySelector(".ppa-campos").scrollTop, document.querySelector(".modal-cx").scrollTop]), y0 = await y(); await p.evaluate(() => { document.getElementById("ppa-cv").marca = 1; });
      await b.click(); await p.waitForTimeout(500); const y1 = await y();
      conf(`24 · confirmar não volta a tela ao início nem recarrega o PDF (${y0} e ${y1})`, y0[0] > 100 && Math.abs(y1[0] - y0[0]) < 40 && y1[1] === y0[1] && await p.evaluate(() => document.getElementById("ppa-cv").marca === 1));
      await p.fill("[id='ppa-periodos.1.ca']", "54321"); await p.press("[id='ppa-periodos.1.ca']", "Tab"); await p.waitForTimeout(500);
      conf("24a · ao corrigir e passar ao campo seguinte, o cursor permanece nele", await p.evaluate(() => document.activeElement.id) === "ppa-periodos.1.responsavel"); }
    await p.setViewportSize({ width: 1440, height: 900 }); await p.screenshot({ path: path.join(OUT, "5-conferencia-girada.png") });
    conf("25 · conferidos todos os itens, Concluir fica ativo com a norma em branco", await p.locator(".ppa-prox").count() === 0 && await p.locator(".ppa-tela button", { hasText: "Concluir conferência" }).isEnabled());
    await p.locator(".ppa-tela button", { hasText: "Concluir conferência" }).click(); await p.waitForTimeout(1500);
    await p.locator(".ppa button", { hasText: "Quadro" }).click(); await p.waitForSelector(".ppa-quadro"); await p.screenshot({ path: path.join(OUT, "6-quadro-curto.png") });
    { const t = await q(); conf("26 · o mesmo erro em frações seguidas aparece uma vez, com o intervalo inteiro", (t.match(/Falta o NEN pela NHO-01/g) || []).length === 1 && /de 01\/02\/2005 a 30\/06\/2022/.test(t)); }
    await p.locator(".ppa-fundo > summary").click(); await p.locator(".ppa-prova input").first().check(); await p.waitForTimeout(500);
    conf("27 · a escolha dentro do Aprofundar não o fecha", await p.evaluate(() => document.querySelector(".ppa-fundo").open));
    await p.locator(".ppa-quadro button", { hasText: "Pedir retificação" }).click(); await p.waitForSelector(".gd-ppp"); await pronta(2); await p.waitForTimeout(700);
    const x = () => T.clientes.find(c => c.id === B).campos.ppp;
    { const o = x(); conf("28 · o pedido vem preenchido com a empresa, o vínculo, a função, a data do PPP e o erro", o.razao === "Empresa Teste Ltda" && o.cnpj === "11222333000181" && o.admissao === "01/02/2005" && o.saida === "30/06/2022" && o.funcao === "Operador de máquina" && o.ppp_data === "10/10/2026" && o.endereco === "Rua Teste, 1"
        && /Técnica “Dosimetria”, sem a norma de medição, de 01\/02\/2005 a 30\/06\/2022/.test(o.vicios.tecnica.esta) && !!o.vicios.tecnica.deve && !/RU-|PR-|EP-/.test(JSON.stringify(o.vicios))); }
    { const g = await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(); return [r(".gd-ppp .ppa-pdf"), r("#gd-campos"), r("#gd-if")].map(b => [b.left, b.right, b.top]); });
      conf("29 · o PPP, os campos e a carta ficam lado a lado, com os erros primeiro", g[0][1] <= g[1][0] && g[1][1] <= g[2][0] && await p.evaluate(() => document.querySelector("[data-gd='ppp_e_tecnica']").compareDocumentPosition(document.querySelector("[data-gd='ppp_razao']")) === 4)); }
    await p.screenshot({ path: path.join(OUT, "7-retificacao-ao-lado.png") });
    // o link de e-mail é interceptado: a prova lê o destinatário, o assunto e o texto sem abrir programa algum
    await p.evaluate(() => { window._mails = []; document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[href^='mailto:']"); if (a) { e.preventDefault(); window._mails.push(a.href); } }, true); });
    const mail = async () => { await p.locator("#gd-mail").click(); await p.waitForTimeout(400); const u = new URL(await p.evaluate(() => window._mails.pop() || "mailto:nada")); return { para: decodeURIComponent(u.pathname), assunto: u.searchParams.get("subject"), texto: u.searchParams.get("body") || "", tam: u.href.length }; };
    const canal = (tipo, endereco, situacao) => p.evaluate(x => { _pppEmp.can.push({ id: "c" + _pppEmp.can.length, empresa_id: "e0000000-0000-0000-0000-000000001583", ...x }); }, { tipo, endereco, situacao });
    { const m = await mail(); conf("34 · sem e-mail da empresa, a mensagem abre pronta e o CRM avisa que falta o destinatário", m.para === "" && /Solicitação de retificação de PPP/.test(m.assunto) && /Sem e-mail da empresa/.test(await p.locator("body").innerText())); }
    await canal("email", "antigo@empresa-teste.invalid", "invalido"); await canal("email", "rh@empresa-teste.invalid", "a_confirmar");
    { const m = await mail(); conf(`35 · E-mail abre com o endereço válido do cadastro, o assunto e o texto do caso (${m.tam} caracteres)`, m.para === "rh@empresa-teste.invalid" && /CLIENTE TESTE/.test(m.assunto) && /de 01\/02\/2005 a 30\/06\/2022, na função de Operador de máquina/.test(m.texto) && !/\[/.test(m.texto) && m.tam < 2000); }
    await p.evaluate(() => { _pppEmp.emp.find(e => e.id.endsWith("1583")).situacao = "falida"; }); await canal("administrador", "adm@empresa-teste.invalid", "a_confirmar");
    { const m = await mail(); conf("36 · na massa falida, o destinatário é o administrador judicial", m.para === "adm@empresa-teste.invalid"); }
    await p.evaluate(() => { _pppEmp.emp.find(e => e.id.endsWith("1583")).situacao = "ativa"; });
    await p.locator("[data-gd-aba='ppp_proc']").click(); conf("37 · o botão E-mail aparece apenas na carta", !(await p.locator("#gd-mail").isVisible()));
    await p.locator("[data-gd-aba='ppp_carta']").click(); await p.waitForTimeout(300);
    await p.fill("[data-gd='ppp_e_tecnica']", "Texto da pessoa"); await p.locator("[data-gd='ppp_e_tecnica']").dispatchEvent("change"); await p.waitForTimeout(700);
    conf("30 · a carta muda ao lado, e a página do PPP permanece", /Texto da pessoa/.test(await p.evaluate(() => document.getElementById("gd-if").contentDocument.body.innerText)) && await p.evaluate(() => document.getElementById("ppa-cv").dataset.pag === "2"));
    await p.locator(".gd-ppp button", { hasText: "Voltar ao PPP" }).click(); await p.waitForSelector(".ppa-quadro");
    await p.locator(".ppa-quadro button", { hasText: "Pedir retificação" }).click(); await p.waitForSelector(".gd-ppp"); await p.waitForTimeout(500);
    conf("31 · Voltar ao PPP retorna ao quadro, e reabrir o pedido não apaga o que a pessoa escreveu", x().vicios.tecnica.esta === "Texto da pessoa");
    await p.locator("[data-gd='ppp_v_tecnica']").uncheck(); await p.waitForTimeout(500);
    await p.locator(".gd-ppp button", { hasText: "Voltar ao PPP" }).click(); await p.locator(".ppa-quadro button", { hasText: "Pedir retificação" }).click(); await p.waitForSelector(".gd-ppp"); await p.waitForTimeout(500);
    conf("32 · o ponto desmarcado pela pessoa não volta sozinho", !x().vicios.tecnica);
    { const n = dialogos.length; await p.evaluate(([c, a]) => { Object.assign(D.cliPorId.get(c).campos.ppp, { razao: "Outra Empresa", cnpj: "99888777000166", anexo_id: a }); }, [B, ""]);
      await p.locator(".gd-ppp button", { hasText: "Voltar ao PPP" }).click(); await p.locator(".ppa-quadro button", { hasText: "Pedir retificação" }).click(); await p.waitForTimeout(900);
      conf("33 · dados de outra empresa preenchidos à mão só são trocados com confirmação", /Trocar os dados da retificação guardada \(Outra Empresa\)/.test(dialogos[n] || "") && x().razao === "Empresa Teste Ltda"); }
    // os botões de cada tela, no computador e no celular, sem alargar a janela
    for (const [w, h, onde] of [[1440, 900, "computador"], [390, 844, "celular"]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400);
      const tela = async (nome, bts) => { await p.waitForTimeout(500); const r = await p.evaluate(() => { const m = document.querySelector(".modal-cx"), x = m.getBoundingClientRect(); return { bts: [...m.querySelectorAll("button,summary")].filter(b => b.offsetWidth).map(b => b.innerText.trim()), largo: m.scrollWidth - m.clientWidth, fora: [...m.querySelectorAll("button")].filter(b => b.offsetWidth && !b.closest(".ppa-rola") && b.getBoundingClientRect().right > x.right + 1).map(b => b.innerText) }; });
        const falta = bts.filter(b => !r.bts.some(t => t.startsWith(b)));
        conf(`38 · ${onde}, ${nome}: ${bts.join(", ")}${falta.length ? ` · FALTA ${falta}` : ""}${r.fora.length ? ` · FORA ${r.fora}` : ""}${r.largo > 1 ? ` · LARGO ${r.largo}` : ""}`, !falta.length && !r.fora.length && r.largo <= 1);
        await p.screenshot({ path: path.join(OUT, `8-${onde}-${nome.split(" ")[0]}.png`) }); };
      await tela("retificação", ["Voltar ao PPP", "Página 1", "Girar", "Ampliar", "E-mail", "WhatsApp", "Guardar", "Imprimir", "✕"]);
      await p.locator(".gd-ppp button", { hasText: "Voltar ao PPP" }).click(); await tela("quadro", ["Aprofundar", "Ver leitura", "Pedir retificação", "Gravar análise", "✕"]);
      await p.locator(".ppa-quadro .ppa-cel:visible").first().click(); await tela("célula da matriz", ["Voltar", "Gravar correção", "✕"]);
      await p.locator(".modal-cx button", { hasText: /^Voltar$/ }).click(); await p.locator(".ppa-quadro button", { hasText: "Ver leitura" }).click(); await tela("leitura", ["Voltar ao quadro", "Editar", "Girar", "Ampliar", "Página 1", "✕"]);
      await p.locator(".ppa-tela button", { hasText: "Editar" }).click(); await tela("edição da leitura", ["Concluir conferência", "Girar", "Página 2", "✕"]);
      conf(`39 · ${onde}: Editar libera os campos`, await p.locator("[id='ppa-cadastro.empresa']").isEnabled());
      await p.locator(".ppa-tela button", { hasText: "Concluir conferência" }).click(); await p.waitForTimeout(1200);
      await p.evaluate(([t, k]) => pppConferirTr(t, k), [TR, KB]); await p.locator(".ppa-tela button", { hasText: "Voltar ao quadro" }).click(); await p.waitForSelector(".ppa-quadro");
      await p.locator(".ppa-quadro button", { hasText: "Pedir retificação" }).click(); await p.waitForSelector(".gd-ppp"); }
  }
  // agente químico com EPI eficaz, desde antes de 28/04/1995: a linha é escolha, o obstáculo e a categoria profissional ficam à vista
  { const TR = T.ppp_transcricoes[0].id; await p.evaluate(() => fecharCaixa()); await p.waitForTimeout(300);
    const antes = await p.evaluate(([t, k]) => { const tr = ppaTr(t), L = v => ({ valor: v, pagina: 1, estado: "lido" }), g = JSON.stringify([tr.dados, tr.conferencia, tr.analise]);
      tr.dados = { cadastro: { ...tr.dados.cadastro }, periodos: [{ inicio: L("01/02/1990"), fim: L("31/12/2002"), cargo: L("Soldador"), agente: L("Chumbo"), intensidade: L("qualitativa"), tecnica: L("NR-15, Anexo 13"), epi_eficaz: L("S"), ca: L("12345"),
        epi_requisitos: L("troca N"), responsavel: L("Engenheiro Teste"), responsavel_periodo: L("01/01/1998 a 31/12/2002") }] }; tr.conferencia = {}; tr.analise = {}; pppQuadro(t, k); return g; }, [TR, KB]);
    await p.waitForSelector(".ppa-quadro"); const txt = () => p.locator(".ppa-quadro").innerText();
    conf("40 · com a linha a escolher, o quadro não afirma recusa e avisa a categoria profissional e o requisito do EPI", /linha a escolher/.test(await txt()) && !/nenhum período enquadra/.test(await txt()) && /categoria profissional pelo cargo \(Soldador\)/.test(await txt()) && /permite impugnar/.test(await txt()));
    const sel = await p.evaluate(() => [...document.querySelectorAll(".ppa-quadro .ppa-sem select")].map(x => Math.round(x.getBoundingClientRect().right - x.closest(".ppa-sem").getBoundingClientRect().right)));
    conf(`40a · trechos com as mesmas linhas têm uma escolha só, e o campo cabe na janela (${sel})`, sel.length === 2 && sel.every(x => x <= 0));
    await p.screenshot({ path: path.join(OUT, "9-quadro-escolha.png") });
    const op = await p.locator(".ppa-quadro .ppa-sem select").first().locator("option").allInnerTexts(); await p.locator(".ppa-quadro .ppa-sem select").first().selectOption("QU-01"); await p.waitForTimeout(700);
    conf("41 · escolhida a linha, a posição traz o obstáculo do responsável no trecho descoberto", op.includes("Nenhuma destas") && /Aceita pelo agente, com obstáculo/.test(await txt()) && /falta o responsável pelos registros/.test(await txt()));
    await p.screenshot({ path: path.join(OUT, "9a-quadro-obstaculo.png") });
    await p.evaluate(([t, g]) => { const tr = ppaTr(t); [tr.dados, tr.conferencia, tr.analise] = JSON.parse(g); fecharCaixa(); }, [TR, antes]); }
  // F1596 · a dupla leitura: 24 anos com ruído e calor (48 linhas) e apenas três decisões
  { const tr = T.ppp_transcricoes[0], L = (v, pg = 2) => ({ valor: v, pagina: pg, estado: "lido" }), base = tr.dados.periodos[0], antes = JSON.stringify(tr);
    const per = [...Array(24)].flatMap((_, i) => ["Ruído", "Calor"].map(ag => ({ ...base, inicio: L(`01/01/${1998 + i}`), fim: L(`31/12/${1998 + i}`), agente: L(ag), intensidade: L(ag === "Ruído" ? "88,4 dB(A)" : i % 2 ? "27,1 °C" : "31,5 °C") })));
    Object.assign(tr, { dados: { cadastro: tr.dados.cadastro, periodos: per }, estado: "a conferir", conferencia: {}, conferido_por: null, conferido_em: null, segunda: null, divergencias: null });
    const rele = async () => { await p.evaluate(c => { fecharCaixa(); ppaReler(c); }, B); await p.waitForTimeout(900); await abre(); }, linha = p.locator(`.ppa-lin[data-lin="${A_DIG}"]`);
    await p.setViewportSize({ width: 1440, height: 900 }); await rele();
    conf("42 · com uma só leitura, a linha aguarda a segunda e oferece iniciá-la", /Aguarda a 2ª leitura/.test(await linha.innerText()) && await linha.locator("button", { hasText: "2ª leitura agora" }).count() === 1);
    T.ppp_segunda_fila.push({ id: A_DIG }); chamadas.splice(0); await p.evaluate(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...r) => st(f, t === 30000 ? 1500 : t, ...r); }); await linha.locator("button", { hasText: "2ª leitura agora" }).click(); await p.waitForTimeout(500);
    conf("42a · o botão inicia a segunda leitura desta transcrição", chamadas.length === 1 && chamadas[0].acao === "segunda" && chamadas[0].id === tr.id && /Leitura iniciada/.test(await linha.innerText()));
    Object.assign(tr, { segunda: {}, divergencias: [...per.map((_, i) => ({ k: `periodos.${i}.responsavel`, b: "Engenheira Teste" })), { k: "periodos.4.intensidade", b: "83,4 dB(A)" }, { k: "periodos.47.linha", so: 1 }] }); T.ppp_segunda_fila.splice(0);
    await p.waitForFunction(() => /3 pontos a decidir/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {}); await abre();
    conf(`43 · as 50 divergências viram três decisões, e a linha diz quantas faltam`, /3 a decidir/.test(await linha.innerText()));
    await p.locator(".ppa").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "10-cartao-dupla.png") });
    await linha.locator("button", { hasText: "Decidir" }).click(); await p.waitForSelector(".ppa-div"); await p.waitForFunction(() => (document.getElementById("ppa-cv") || {}).dataset?.pag === "2", null, { timeout: 20000 }).catch(() => {});
    const div = p.locator(".ppa-div"), concluir = p.locator(".ppa-tela button", { hasText: "Concluir conferência" });
    conf("44 · a tela traz apenas as divergências, com a página delas ao lado e sem confirmação por período", await div.count() === 3 && await p.locator(".ppa-tela button", { hasText: /^Confirmar/ }).count() === 0 && await concluir.isDisabled() && await p.evaluate(() => document.getElementById("ppa-cv").dataset.pag) === "2");
    await p.screenshot({ path: path.join(OUT, "11-divergencias.png") });
    await div.filter({ hasText: "Intensidade" }).locator("button", { hasText: "83,4" }).click(); await p.waitForTimeout(400);
    await div.filter({ hasText: "Responsável" }).locator("input").fill("Engenheira Teste Silva"); await div.filter({ hasText: "Responsável" }).locator("input").press("Enter"); await p.waitForTimeout(400);
    await p.locator(".ppa-todos > summary").click(); await p.waitForTimeout(200);
    await div.first().locator("button", { hasText: "Não existe" }).click(); await p.waitForTimeout(400);
    { const c = tr.conferencia; conf("45 · cada escolha grava o valor, quem e quando; a repetida vale em todos os períodos", c["periodos.4.intensidade"].valor === "83,4 dB(A)" && c["periodos.4.intensidade"].ia === "88,4 dB(A)" && c["periodos.4.intensidade"].por === EU
      && per.every((_, i) => (c[`periodos.${i}.responsavel`] || {}).valor === "Engenheira Teste Silva") && c["periodos.47.linha"].excluir === true); }
    conf("46 · decididas as três, Concluir fica ativo e os campos seguem abertos para correção", await div.count() === 0 && await concluir.isEnabled() && await p.locator(".ppa-todos[open]").count() === 1);
    chamadas.splice(0); await concluir.click(); await p.waitForTimeout(900); conf("46a · Concluir chama a função", chamadas.some(c => c.acao === "concluir"));
    Object.assign(tr, { divergencias: [], conferencia: {}, estado: "conferido", conferido_por: null, conferido_em: new Date().toISOString() }); await rele();
    conf("47 · sem divergência, o PPP aparece conferido por dupla leitura, com o Quadro, sem clique algum", /Conferido por dupla leitura em/.test(await linha.innerText()) && await linha.locator("button", { hasText: "Quadro" }).count() === 1);
    await p.screenshot({ path: path.join(OUT, "12-conferido-dupla.png") });
    conf("47a · com muitos períodos, o cartão não traz a tabela, que não caberia, e indica o Quadro", await linha.locator("table").count() === 0 && /a posição de cada instância está no Quadro/.test(await linha.innerText()));
    await linha.locator("button", { hasText: "Quadro" }).click(); await p.waitForSelector(".ppa-quadro"); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, "13-quadro-longo.png") });
    { const sel = p.locator(".ppa-quadro .ppa-sem select"), n = await sel.count(), medida = /Medidas: 31,5 °C, 27,1 °C/.test(await p.locator(".ppa-quadro").innerText()), v = await sel.first().locator("option").nth(2).getAttribute("value");
      await sel.first().selectOption(v); await p.waitForTimeout(700); const e = Object.values(tr.analise.escolhas || {}).filter(x => x === v).length;
      conf(`48 · o calor de 24 anos pede uma só escolha, com as medidas à vista, e ela vale em todos os períodos (${n}, ${e})`, n === 1 && medida && e >= 24);
      conf("48a · os anos do mesmo agente na mesma linha formam uma coluna: o Quadro cabe em um bloco por tipo", await p.locator(".ppa-quadro > .ppa-rola").count() <= 2);
      { const er = await p.evaluate(t => ppaCruzar(ppaTr(t)).faltas.filter(f => f[0] === "responsavel").map(f => f[1]), tr.id); conf(`48b · o mesmo erro do PPP em 24 anos é um item só, com os intervalos somados (${er.join(" / ")})`, er.length === 1 && /01\/01\/1998 a 31\/01\/2005 e de 01\/01\/2021 a 31\/12\/2021/.test(er[0])); }
      await p.screenshot({ path: path.join(OUT, "14-quadro-escolhido.png") }); }
    Object.assign(tr, JSON.parse(antes)); await rele(); }
  // celular: o cartão está no Escritório do caso, sem rolagem lateral da página
  await p.setViewportSize({ width: 390, height: 844 }); await p.reload(); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(([c, k]) => abrirFicha(c, k), [B, KB]); await p.waitForTimeout(800);
  await p.evaluate(k => celCasoIr(k), KB); await p.locator(".cg-ppp").click(); await p.waitForTimeout(1200);
  conf("18b · no celular, o cartão Tempo especial da grade do caso abre a análise e não alarga a página", await p.locator(".ppa").isVisible() && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.mouse.move(380, 820); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, "4-celular.png") });
  conf("19 · sem erro de página", !erros.length);
  if (erros.length) console.log(erros);
  await nav.close(); s.close();
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
