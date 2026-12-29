// F1505 · carta de retificação do PPP e procuração PPP/LTCAT no gerador de documentos (pedido do Paulo, 27.12.2026). Uso: node f1505.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1505";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const ULT = (d => `${String(d.getMonth()+1).padStart(2,"0")}/${d.getFullYear()}`)(new Date(Date.now() - 30*864e5));
// F1509 · a empresa do vínculo 2 tem cadastro de canais por outra filial (mesma raiz do CNPJ)
const EMP = "e0000000-0000-0000-0000-000000000b61";
Object.assign(dados, { ppp_empresas: [{ id: EMP, cnpj: "11222333000299", razao: "EMPRESA TESTE LTDA", endereco: "Av. Teste, 1, Centro, Matão/SP", situacao: "ativa" },
    { id: "e3000000-0000-0000-0000-000000000b61", cnpj: null, razao: "Outra (grupo teste)", situacao: "ativa" }],
  ppp_canais: [{ id: "e1000000-0000-0000-0000-000000000b61", empresa_id: EMP, tipo: "email", endereco: "rh@empresa-teste.invalid", documentos: "identidade, CTPS e procuração específica", situacao: "a_confirmar", confirmado_em: "2026-12-22", criado_em: "2026-12-22T12:00:00Z" },
    { id: "e2000000-0000-0000-0000-000000000b61", empresa_id: EMP, tipo: "email", endereco: "antigo@empresa-teste.invalid", situacao: "invalido", criado_em: "2026-12-01T12:00:00Z" }], ppp_pedidos: [] });
const banco = new Banco(dados);
const T = banco.t;
const B = "c0000000-0000-0000-0000-000000000b61", KB = "b0000000-0000-0000-0000-000000000b61";
// B: pré-caso de aposentadoria por invalidez, cadastro sem profissão nem endereço
T.clientes.push({ id: B, nome: "Cliente Teste Dois", cpf: "70010060022", dn: "01011960", telefone: "(16) 5500000002", estado_civil: "casado", criado_em: "2025-01-01T12:00:00Z", campos: { triagem: { pdf: { cnis: { vinculos: [
  { seq: 1, tipo: "Empregado", origem: "OUTRA EMPRESA TESTE", codigo: "99.888.777/0001-66", inicio: "01/01/1990", fim: "31/12/1994", indicadores: [] },
  { seq: 2, tipo: "Empregado", origem: "EMPRESA TESTE LTDA", codigo: "11.222.333/0001-81", inicio: "01/02/2005", fim: "", ultRemun: ULT, indicadores: ["IEAN"], aberto: true },
  { seq: 3, tipo: "Empregado", origem: "TERCEIRA EMPRESA TESTE", codigo: "55.444.333/0001-22", inicio: "01/03/1996", fim: "", ultRemun: "05/1999", indicadores: [] }] } } } } });
T.casos.push({ id: KB, cliente_id: B, titulo: "Cliente Teste Dois", fase: "escritorio", pre_caso: true, precaso: { id: "pc_b1", especie: "Aposentadoria por invalidez" },
  beneficio: "Aposentadoria por invalidez", origem_lista: "🙋 Escritório", criado_em: "2026-11-01T12:00:00Z", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [] });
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
  const erros = [];
  const pagina = async opc => {
    const ctx = await nav.newContext(opc);
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss));
      localStorage.setItem("crm_passos_tudo", "1"); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
    }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    const p = await ctx.newPage();
    p.on("pageerror", e => erros.push(e.message));
    p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
    await p.waitForSelector("#app.logado", { timeout: 15000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.evaluate(i => { abaAtiva = 0; casoSel = null; abrirFicha(i).then(() => abrirPreCasoDoMenu(i)); }, B); await p.waitForTimeout(900);
    return { p, ctx };
  };
  const folha = p => p.evaluate(() => document.getElementById("gd-if").contentDocument.querySelector("section").innerHTML);
  let { p, ctx } = await pagina({ viewport: { width: 1440, height: 900 } });
  const cli = () => T.clientes.find(c => c.id === B);
  const preenche = async (sel, v) => { await p.fill(sel, v); await p.press(sel, "Tab"); await p.waitForTimeout(500); };
  await p.locator(".pcf-docs-imp button", { hasText: "Gerar" }).click(); await p.waitForSelector("#gd-if"); await p.waitForTimeout(600);
  conf("1 · o gerador tem as abas Retificação do PPP e Procuração PPP e LTCAT", await p.locator(".gd-aba", { hasText: "Retificação do PPP" }).count() === 1
    && await p.locator(".gd-aba", { hasText: "Procuração PPP e LTCAT" }).count() === 1);
  await p.locator(".gd-aba", { hasText: "Retificação do PPP" }).click(); await p.waitForTimeout(600);
  conf("2 · a lista do que falta inclui a empresa e o vínculo", /razão social da empresa.*CNPJ.*endereço da empresa.*admissão.*saída.*função.*data do PPP/.test(await p.locator(".gd-faltam").innerText()));
  await p.locator(".gd-bts button", { hasText: "Imprimir" }).click(); await p.waitForTimeout(500);
  conf("3 · com dado faltando, a carta não sai e o aviso lista o que falta", !T.anexos.length && /Antes de gerar, preencha: razão social/.test(await p.locator("body").innerText()));
  await preenche("[data-gd=profissao]", "operador de máquinas");
  conf("2b · a escolha da empresa vem do CNIS, com o vínculo de exposição informada primeiro", (await p.locator("[data-gd=ppp_vinc] option").allInnerTexts())[1].startsWith("EMPRESA TESTE LTDA"));
  await p.selectOption("[data-gd=ppp_vinc]", "3"); await p.waitForTimeout(700);
  conf("2a · vínculo sem fim e sem remuneração recente deixa a saída em branco e pede conferir na CTPS", await p.inputValue("[data-gd=ppp_saida]") === ""
    && /confira na CTPS/.test(await p.locator(".gd-campos").innerText()));
  await p.locator(".gd-campos button", { hasText: "Cadastrar empresa" }).click(); await p.waitForTimeout(600);
  conf("17 · empresa sem cadastro: Cadastrar empresa grava razão social e CNPJ", T.ppp_empresas.some(e => e.cnpj === "55444333000122" && e.razao === "TERCEIRA EMPRESA TESTE"));
  await p.selectOption("[data-gd=ppp_vinc]", "2"); await p.waitForTimeout(700);
  await p.evaluate(() => { document.getElementById("gd-campos").scrollTop = 0; }); await p.screenshot({ path: path.join(OUT, "0-vinculo.png") });
  await p.locator(".ppp-canais").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "3-canais.png") });
  conf("2c · o vínculo preenche razão social, CNPJ, admissão e saída", await p.inputValue("[data-gd=ppp_razao]") === "EMPRESA TESTE LTDA" && await p.inputValue("[data-gd=ppp_cnpj]") === "11.222.333/0001-81"
    && await p.inputValue("[data-gd=ppp_admissao]") === "01/02/2005" && await p.inputValue("[data-gd=ppp_saida]") === "até hoje");
  { const t = await p.locator(".gd-campos").innerText();
    conf("12 · pela raiz do CNPJ, o endereço e o e-mail válido vêm do cadastro da empresa", await p.inputValue("[data-gd=ppp_endereco]") === "Av. Teste, 1, Centro, Matão/SP"
      && await p.inputValue("[data-gd=ppp_email]") === "rh@empresa-teste.invalid");
    conf("13 · os canais aparecem com o que a empresa exige e o inválido marcado", await p.locator(".ppp-canais li").count() === 2
      && t.includes("Exige: identidade, CTPS e procuração específica") && t.includes("Inválido: não usar") && t.includes("A confirmar no próximo envio (informado em 22/12/2026)")); }
  await p.locator(".ppp-canais button", { hasText: "Confirmado hoje" }).click(); await p.waitForTimeout(600);
  conf("14 · Confirmado hoje grava a situação e a data", T.ppp_canais[0].situacao === "valido" && /^\d{4}-\d{2}-\d{2}$/.test(T.ppp_canais[0].confirmado_em));
  await p.fill("#ppp-n-end", "Portaria, falar com o RH"); await p.selectOption("#ppp-n-tipo", "maos");
  await p.locator(".gd-campos button", { hasText: "Adicionar canal" }).click(); await p.waitForTimeout(600);
  conf("15 · Adicionar canal grava o canal na empresa", T.ppp_canais.length === 3 && T.ppp_canais[2].tipo === "maos" && T.ppp_canais[2].empresa_id === EMP
    && /Entrega em mãos/.test(await p.locator(".ppp-canais").innerText()));
  await p.selectOption("[data-gd=ppp_emp_situacao]", "falida"); await p.waitForTimeout(600);
  conf("16 · empresa falida avisa que o pedido vai ao administrador judicial", T.ppp_empresas[0].situacao === "falida" && /administrador judicial/.test(await p.locator(".gd-campos").innerText()));
  await p.selectOption("[data-gd=ppp_emp_situacao]", "ativa"); await p.waitForTimeout(500);
  await preenche("[data-gd=ppp_endereco]", "Rua Teste, 100, Centro, Monte Alto/SP");
  await preenche("[data-gd=ppp_funcao]", "operador de máquinas"); await preenche("[data-gd=ppp_ppp_data]", "10/10/2026");
  await p.check("[data-gd=ppp_v_ruido_nen]"); await p.waitForTimeout(600);
  conf("4 · o ponto marcado já traz o pedido conforme o laudo e cobra o como está", await p.inputValue("[data-gd=ppp_d_ruido_nen]") === "Nível de Exposição Normalizado (NEN) apurado no laudo"
    && await p.locator(".gd-falta [data-gd=ppp_e_ruido_nen]").count() === 1);
  await preenche("[data-gd=ppp_e_ruido_nen]", "88 dB(A), sem identificar a grandeza");
  const pp = cli().campos.ppp;
  conf("5 · a empresa, o vínculo e o ponto gravam no cadastro", pp.razao === "EMPRESA TESTE LTDA" && pp.cnpj === "11222333000181" && pp.vicios.ruido_nen.esta.startsWith("88 dB"));
  const h = await folha(p), txt = h.replace(/<[^>]+>/g, "");
  conf("6 · a carta sai com a tabela do ponto, a metodologia do ruído e as quatro seções", /<table class="tab-doc">(<tbody>)?<tr><th>Campo do PPP<\/th>/.test(h) && txt.includes("15.4 Intensidade (ruído)")
    && txt.includes("NHO-01") === false && txt.includes("art. 292, IV") && /1\. DA RETIFICAÇÃO DO PPP.*2\. DA ENTREGA DO LTCAT.*3\. DA DECLARAÇÃO.*4\. DO PRAZO E DA RESPOSTA/.test(txt));
  conf("7 · a carta não tem colchete, lacuna nem realce de falta", !/[\[\]]/.test(txt) && !h.includes("gd-lac") && !/_{20}/.test(txt.replace(/_{28,}/g, ""))
    && /EMPRESA TESTE LTDA, CNPJ nº 11\.222\.333\/0001-81/.test(txt) && /de 01\/02\/2005 até hoje, na função de operador de máquinas/.test(txt));
  conf("8 · a qualificação segue sem RG (F23)", !/\bRG\b/.test(txt));
  await p.screenshot({ path: path.join(OUT, "1-carta.png") });
  await p.locator(".gd-bts button", { hasText: "Guardar" }).click(); await p.waitForTimeout(800);
  conf("9 · completa, a carta se guarda em Documentos", T.anexos.length === 1);
  await p.locator(".gd-aba", { hasText: "Procuração PPP e LTCAT" }).click(); await p.waitForTimeout(600);
  { const t = (await folha(p)).replace(/<[^>]+>/g, "");
    conf("10 · a procuração traz a empresa e o CNPJ da carta, sem colchete", /perante EMPRESA TESTE LTDA, CNPJ 11\.222\.333\/0001-81, suas filiais/.test(t) && !/[\[\]]/.test(t) && /SOLICITAÇÃO E RETIFICAÇÃO DE PPP E LTCAT/.test(t)); }
  await p.screenshot({ path: path.join(OUT, "2-procuracao.png") });
  conf("18 · sem CNPJ no cadastro, a empresa se acha pela primeira palavra da razão social", await p.evaluate(() => (pppEmpresa("99888777000166", "OUTRA EMPRESA TESTE")||{}).razao) === "Outra (grupo teste)"
    && await p.evaluate(() => pppEmpresa("12345678000199", "EMPRESA QUALQUER")) === null);
  conf("11 · sem erro de página", !erros.length);
  if (erros.length) console.log(erros);
  await nav.close(); s.close();
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
