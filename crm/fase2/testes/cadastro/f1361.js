// F1361 a F1365 · atendimento com roteiro "Falta perguntar" (pedido do Paulo, 18.12.2026). Uso: node f1361.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1361";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const A = "c0000000-0000-0000-0000-000000001361", K1 = "b0000000-0000-0000-0000-000000001361";
const O = "c0000000-0000-0000-0000-000000001362", K2 = "b0000000-0000-0000-0000-000000001362";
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

  // F1361 · períodos
  const def = p.locator(".ben-per button", { hasText: "Período com deficiência" });
  conf("1 · a PcD por tempo traz o período com deficiência marcado pela espécie", await def.isDisabled() && /pela espécie/.test(await def.innerText()));
  await p.locator('[data-periodo="especial"]').click(); await p.waitForTimeout(400);
  conf("2 · o tempo especial escolhido grava em ad.periodos", ((await adDe(K1)).periodos || []).includes("especial"));
  const comp = p.locator('[data-comparar="especial.b46"]');
  conf("3 · o período sugere comparar a aposentadoria especial (melhor benefício)", await comp.count() === 1);
  await comp.click(); await p.waitForTimeout(400);
  conf("4 · Comparar inclui a B46 e o especial passa a vir pela espécie", ((await adDe(K1)).beneficios.especial || []).includes("b46")
    && await p.locator(".ben-per button", { hasText: "Tempo especial" }).isDisabled());
  conf("5 · a linha Vai verificar resume espécies e períodos", /PcD por tempo.*com .*tempo especial/i.test(await p.locator(".ben-resumo").innerText()));

  // F1362 · roteiro
  const abas = (await p.locator(".rt-aba .rt-aba-rot").allInnerTexts()).map(t => t.trim());
  conf(`6 · o roteiro tem uma aba por espécie e período (${abas.join(", ")})`, abas.includes("Tempo especial") && abas.includes("Período com deficiência") && abas.length >= 4);
  await p.locator('.rt-aba[data-rt-aba="p:especial"]').click(); await p.waitForTimeout(300);
  const antes = await p.locator(".rt-lista .rt-q").count();
  await p.locator('.rt-ck[data-rt-q="p:especial:0"]').check(); await p.waitForTimeout(400);
  conf("7 · marcar grava a pergunta feita com quem e quando", !!(((await adDe(K1)).roteiro || {}).feitas || {})["p:especial:0"]);
  conf("8 · sem gravação abre a resposta curta opcional", await p.locator('[data-rt-resp="p:especial:0"]').count() === 1
    && /sem gravação/.test(await p.locator(".rt-nota").innerText()));
  await p.fill('[data-rt-resp="p:especial:0"]', "Metalúrgica, ruído, 1990 a 2000"); await p.waitForTimeout(300);
  await p.locator(".rt-aberta button", { hasText: "Pronto" }).click(); await p.waitForTimeout(300);
  conf("9 · Pronto tira a pergunta feita da lista e grava a resposta", await p.locator(".rt-lista .rt-q").count() === antes - 1
    && (await adDe(K1)).roteiro.resp["p:especial:0"] === "Metalúrgica, ruído, 1990 a 2000");
  conf("10 · a aba mostra quanto falta", /falta 1/.test(await p.locator('.rt-aba[data-rt-aba="p:especial"]').innerText()));
  await p.locator(".rt-feitas").first().click(); await p.waitForTimeout(200);
  await p.locator(".rt-feitas-l button", { hasText: "Desfazer" }).click(); await p.waitForTimeout(300);
  conf("11 · Desfazer devolve a pergunta", !(((await adDe(K1)).roteiro || {}).feitas || {})["p:especial:0"] && await p.locator(".rt-lista .rt-q").count() === antes);
  conf("12 · o texto do roteiro serve ao Conferir sem gravação", await p.evaluate(a => { const c = D.cliPorId.get(a);
    admSalvar(a, x => { x.roteiro = { feitas: { "p:especial:1": { em: "x" } }, resp: { "p:especial:1": "não tem PPP" } }; }); return /Tempo especial: .*PPP.*não tem PPP/.test(roteiroTexto(c)); }, A));
  conf("13 · sem gravação o botão Conferir aparece", await p.evaluate(() => /Conferir/.test(botaoConferirAtend()) && /conferirSemGravar/.test(botaoConferirAtend())));
  conf("14 · gravando, o selo Gravação autorizada aparece e o roteiro diz que a resposta vem da gravação", await p.evaluate(a => { atendRec = {}; const h = botaoGravarAtend();
    rtRepintar(a); const n = document.querySelector(".rt-nota").textContent; atendRec = null; rtRepintar(a); return /Gravação autorizada/.test(h) && /vem da gravação/.test(n); }, A));

  // F1361 · Outro assunto junto da espécie
  await p.locator("[data-outro]").click(); await p.waitForTimeout(300);
  await p.fill("[data-outro-txt]", "Dúvida sobre pensão alimentícia"); await p.waitForTimeout(300);
  conf("15 · Outro assunto grava o assunto e ganha aba com perguntas gerais", (await adDe(K1)).outro && (await adDe(K1)).outro.assunto === "Dúvida sobre pensão alimentícia"
    && /pensão alimentícia/.test(await p.locator('.rt-aba[data-rt-aba="outro"]').innerText()));

  // F1367 · Documentos a pedir apenas na tela Documentos (passo Pedir ao cliente), fora do Primeiro atendimento e da gaveta
  conf("15a · o Primeiro atendimento não traz Documentos a pedir", await p.locator(".pa .atend-docs").count() === 0 && await p.locator("#atend-conversa .atend-docs").count() === 0);
  await p.evaluate(a => { irSubCad("documentos"); if (document.querySelector('[data-tp="doc"]')) passoIr("doc", a, "pedir"); }, A); await p.waitForTimeout(500);
  conf("15b · na tela Documentos, card próprio com o campo",
    await p.locator("section.pa-docs #atend-doc").count() === 1 && await p.locator("#atend-conversa .atend-docs").count() === 0);
  await p.fill("section.pa-docs #atend-doc", "Certidão de nascimento"); await p.click("section.pa-docs .adr-bt"); await p.waitForTimeout(500);
  conf("15c · o documento anotado no card entra na lista", /Certidão de nascimento/.test(await p.locator("section.pa-docs").innerText()));
  await p.evaluate(() => irSubCad("pa")); await p.waitForTimeout(500);
  // F1364 · Solicitei:
  conf("16 · o Solicitei do resumo vira itens (em linha e em lista)", await p.evaluate(() => {
    const a = docsDoResumo("Resumo.\nSolicitei: laudo do ortopedista; PPP da metalúrgica e certidão de casamento.");
    const b = docsDoResumo("Solicitei os seguintes documentos:\n- RG do filho\n- comprovante de endereço\nRetorno em 10 dias.");
    return a.join("|") === "Laudo do ortopedista|PPP da metalúrgica|Certidão de casamento" && b.join("|") === "RG do filho|Comprovante de endereço"; }));
  conf("17 · e grava em Documentos a pedir sem repetir", await p.evaluate(async a => { await docsDoResumoGravar(a, "Solicitei: laudo do ortopedista");
    return await docsDoResumoGravar(a, "Solicitei: laudo do ortopedista"); }, A) === 0
    && ((T.clientes.find(x => x.id === A).campos.docs_pedidos || [])[0] || { itens: [] }).itens.some(i => i.nome === "Laudo do ortopedista" && i.origem === "gravacao"));
  await p.screenshot({ path: path.join(OUT, "1-escolha-roteiro.png"), fullPage: true });

  // F1365 · ata
  await p.evaluate(a => abrirGeradorDoc(a, "ata"), A); await p.waitForSelector("#gd-if"); await p.waitForTimeout(700);
  const folha = await p.evaluate(() => document.getElementById("gd-if").contentDocument.body.textContent);
  conf("18 · a ata abre no gerador com o assunto, os documentos e o aviso", /ATA DO ATENDIMENTO/.test(folha) && /Laudo do ortopedista/.test(folha)
    && /PcD por tempo/.test(folha) && /não substitui a procuração/.test(folha));
  await p.screenshot({ path: path.join(OUT, "2-ata.png") });
  await p.keyboard.press("Escape"); await p.evaluate(() => document.querySelectorAll(".caixa-fundo,.caixa").forEach(e => e.remove()));

  // F1361 · só Outro assunto, sem espécie
  await abrir(O, "pc_o1");
  await p.locator("[data-outro]").click(); await p.waitForTimeout(300);
  const fim = p.locator(".paq-barra .tp-fim");
  conf("19 · sem espécie, só Outro assunto: o roteiro é o geral e o botão conclui e vai aos Documentos",
    (await p.locator(".rt-aba").count()) === 1 && /Concluir e ir aos Documentos/.test(await fim.innerText()) && !(await fim.isDisabled()));
  await fim.click(); await p.waitForTimeout(600);
  conf("20 · Concluir abre o passo Documentos", await p.evaluate(() => typeof subCad !== "undefined" ? subCad === "documentos" : /Documentos/.test(document.querySelector(".pa-passo.cur, [aria-current=step]")?.textContent || "documentos")));
  await p.screenshot({ path: path.join(OUT, "3-outro.png"), fullPage: true });

  conf(`21 · sem erro de página (${erros.join(" | ").slice(0, 200)})`, !erros.length);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length;
  console.log(`\n${ok.length - f}/${ok.length} passaram`);
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
