// F1601 · Enquadramento: todos os PPPs lidos do cliente em uma tela, com a posição de cada instância por período, o que retificar e as cartas prontas.
// PPPs fictícios já transcritos; não abre PDF. Uso: node f1601.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1601";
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
const TXT = ["Perfil Profissiográfico Previdenciário - PPP (transcrito pela IA, a conferir)", "1 - CNPJ do Domicílio Tributário", "11.222.333/0001-81 Empresa Teste Ltda 0000-0/00",
  "15 - EXPOSIÇÃO A FATORES DE RISCOS:", "F 00.00.000 - Ruído 85,40 decibel dB(A) NHO-01 NR-15 EPC N CA 12345 S", "01/02/2005 a 31/12/2020", "16 - RESPONSÁVEL PELOS REGISTROS AMBIENTAIS:", "Engenheiro Teste"].join("\n");
const conferido = { id: "d1000000-0000-0000-0000-000000001599", anexo_id: A_DIG, cliente_id: B, estado: "conferido", dados: LEITURA, conferencia: {}, analise: {}, texto: "", criado_em: "2026-12-30T10:00:00Z", conferido_em: "2026-12-30T11:00:00Z" };
T.ppp_transcricoes.push(conferido); T.ppp_fila.splice(0);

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
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_passos_tudo", "1"); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on("pageerror", e => erros.push(e.message)); const dialogos = []; p.on("dialog", d => { dialogos.push(d.message()); d.accept(); });
  const abre = async () => { await p.waitForSelector(".ppa-lin"); };
  // F1601 · Enquadramento: todos os PPPs lidos em uma tela, com as correções e as cartas prontas
  { const A2 = "a2000000-0000-0000-0000-000000001599", A3 = "a3000000-0000-0000-0000-000000001599", tr = T.ppp_transcricoes[0], c0 = T.clientes.find(x => x.id === B), L = (v, pg = 1) => ({ valor: v, pagina: pg, estado: "lido" });
    const cop = (id, an, emp, cnpj, ini, fim, estado) => { const d = JSON.parse(JSON.stringify(tr.dados)); Object.assign(d.cadastro, { empresa: L(emp), cnpj: L(cnpj), admissao: L(ini), emissao: L("10/10/2026") }); d.periodos = [{ ...d.periodos[0], inicio: L(ini), fim: L(fim), intensidade: L("93,0 dB(A)"), responsavel_periodo: L("01/01/2000 a " + fim) }];
      T.anexos.push({ ...T.anexos.find(x => x.id === A_DIG), id: an, nome: `PPP ${emp}.pdf` }); T.ppp_transcricoes.push({ ...JSON.parse(JSON.stringify(tr)), id, anexo_id: an, dados: d, conferencia: {}, analise: {}, estado }); };
    cop("d2000000-0000-0000-0000-000000001599", A2, "Segunda Empresa Teste Ltda", "44.555.666/0001-81", "01/03/1996", "31/01/2004", "conferido"); cop("d3000000-0000-0000-0000-000000001599", A3, "Terceira Empresa Teste Ltda", "77.888.999/0001-81", "01/03/1990", "31/01/1995", "a conferir");
    Object.assign(tr, { estado: "conferido" });
    T.ppp_empresas.push({ id: "e2000000-0000-0000-0000-000000001599", cnpj: "44555666000181", razao: "Segunda Empresa Teste Ltda", endereco: "Rua Teste, 2, Monte Alto/SP", situacao: "ativa" });
    Object.assign(c0, { estado_civil: "casado" }); c0.campos = { ...c0.campos, civil: { profissao: "operador", logradouro: "Rua Teste", numero: "1", bairro: "Centro", cidade: "Monte Alto", uf: "SP", cep: "15910000", nacionalidade: "brasileiro" } };
    await p.setViewportSize({ width: 1440, height: 900 }); await p.goto(`http://127.0.0.1:${s.address().port}/app.html`); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.evaluate(([cid, kid]) => { abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }); }, [B, KB]); await abre(); await p.waitForTimeout(800);
    await p.locator(".ppa").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "15-cartao-enquadramento.png") });
    await p.locator(".ppa button", { hasText: "Enquadramento" }).click(); await p.waitForSelector(".ppa-geral"); await p.waitForTimeout(500);
    const um = p.locator(".ppa-um"), tx = async i => (await um.nth(i).innerText()).replace(/\s+/g, " "), salvo = JSON.stringify(c0.campos.ppp || null);
    const geral = (await p.locator(".ppa-geral").innerText()).replace(/\s+/g, " ");
    conf(`49 · o botão reúne os três PPPs lidos, do mais antigo ao mais recente, e aponta o PPP em branco`, await um.count() === 3 && /Terceira/.test(await tx(0)) && /Segunda/.test(await tx(1)) && /1 em branco/i.test(geral));
    conf("49a · cada período tem uma linha com as seis instâncias", await um.nth(1).locator("tr:not(.ppa-emp):not(.ppa-ret)").count() >= 3 && await um.nth(1).locator("tr:not(.ppa-emp)").first().locator(".ppa-cel").count() === 6);
    { const l = await um.nth(1).locator("tr:not(.ppa-emp)").allInnerTexts(); conf(`49e · com obstáculo que a instância não supera, a célula diz Depende, e não Aceita; frações iguais são uma linha, e a resposta unânime, uma célula`, (l[0].match(/Depende/g) || []).length === 5 && (l[0].match(/Aceita/g) || []).length === 1 && /01\/03\/1996 a 31\/12\/1999/.test(l[0]) && /Aceita em todas/.test(l[1])); }
    conf(`49b · cada PPP traz o que retificar (${(await tx(1)).slice(-260)})`, /Retificar: .*responsável pelos registros/i.test(await tx(1)) && /Ver carta/.test(await tx(1)));
    conf("49c · o PPP sem conferência aparece com a marca e sem carta", /A conferir/.test(await tx(0)) && !/carta/i.test(await tx(0)) && await um.nth(0).locator("button", { hasText: "Conferir" }).count() === 1);
    await p.screenshot({ path: path.join(OUT, "16-enquadramento.png") });
    await p.locator(".ppa-geral .ppa-rodape").scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, "17-enquadramento-fim.png") });
    const n = +(/Imprimir cartas \((\d+)\)/.exec(await p.locator(".ppa-geral .ppa-rodape").innerText()) || [])[1];
    await p.evaluate(() => { window._imp = []; janelaImpressao = (t, f) => { window._imp.push(f); }; });
    await p.locator(".ppa-geral button", { hasText: "Imprimir cartas" }).click(); await p.waitForTimeout(900);
    const f = await p.evaluate(() => window._imp[0] || ""), sec = (f.match(/<section>/g) || []).length;
    conf(`50 · a impressão reúne carta e procuração de cada PPP pronto, sem lacuna (${n} PPP, ${sec} folhas)`, n === 1 && sec === 2 * n && /Segunda Empresa Teste/i.test(f) && !/Terceira Empresa/i.test(f) && !/(?:CNPJ|CPF|CEP|emitido em|de) (?:nº )?_/.test(f));
    conf("50a · gerar as cartas não altera a carta guardada do cliente", JSON.stringify(c0.campos.ppp || null) === salvo);
    // a carta de um PPP e a de outro convivem: o texto da pessoa volta quando ela reabre a primeira
    await um.nth(1).locator("button", { hasText: "Ver carta" }).click(); await p.waitForSelector(".gd-ppp"); await p.waitForTimeout(700);
    const v = await p.locator("[data-gd^='ppp_e_']").first().getAttribute("data-gd"); await p.fill(`[data-gd='${v}']`, "Redação da pessoa"); await p.locator(`[data-gd='${v}']`).dispatchEvent("change"); await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(OUT, "18-carta-pronta.png") });
    const volta = async i => { await p.evaluate(([c, k]) => pppTodos(c, k), [B, KB]); await p.waitForSelector(".ppa-geral"); await um.nth(i).locator("button", { hasText: /Ver carta|Completar carta/ }).click(); await p.waitForSelector(".gd-ppp"); await p.waitForTimeout(700); };
    const d0 = dialogos.length; await volta(2); const outra = c0.campos.ppp.razao; await volta(1);
    conf(`51 · abrir a carta de outro PPP guarda a primeira, sem pergunta, e ela volta com o texto da pessoa (${outra})`, outra === "Empresa Teste Ltda" && dialogos.length === d0 && c0.campos.ppp.razao === "Segunda Empresa Teste Ltda" && c0.campos.ppp.vicios[v.slice(6)].esta === "Redação da pessoa");
    await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(([c, k]) => pppTodos(c, k), [B, KB]); await p.waitForTimeout(600);
    conf("52 · no celular, a tabela rola dentro dela, sem alargar a janela", await p.evaluate(() => { const m = document.querySelector("#modal .modal-cx"); return m.scrollWidth <= m.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; }));
    await p.screenshot({ path: path.join(OUT, "19-enquadramento-celular.png") }); await p.evaluate(() => fecharCaixa());
    // F1603 · resposta definida: ruído em dB(C) por dosimetria e calor até o limite escrito no PPP não enquadram; o ruído indica o efeito da retificação
    await p.setViewportSize({ width: 1440, height: 900 });
    const usa = (ps) => p.evaluate(([t, k, ps]) => { const tr = ppaTr(t), l = v => ({ valor: v, pagina: 1, estado: "lido" }); tr.dados = { cadastro: { ...tr.dados.cadastro }, periodos: ps.map(([a, b, ag, i, te]) => ({ ...tr.dados.periodos[0], inicio: l(a), fim: l(b), agente: l(ag), intensidade: l(i), tecnica: l(te), norma: { valor: null, pagina: null, estado: "em branco" }, epi_eficaz: l("S") })) }; tr.conferencia = {}; tr.analise = {}; pppQuadro(t, k); return ppaCruzar(tr).fr.map(f => ({ id: f.id, fora: !!f.fora, livre: !!f.livre, nota: f.nota })); }, [tr.id, KB, ps]);
    const P = ["01/01/2023", "31/12/2024"], CAL = "Temperaturas anormais (calor)", LT = (m, l) => `${m} grau Celsius (ºC) (Limite de Tolerância aplicável: ${l})`;
    let r = await usa([[...P, "Ruído", "87.5 decibel (C) (dB(C))", "DOSIMETRIA"], [...P, CAL, LT("24.3", "26.7"), "AVALIACAO QUANTITATIVA"]]); await p.waitForTimeout(300);
    let q = await p.locator(".ppa-quadro").innerText();
    conf("54 · ruído em dB(C) e calor até o limite têm resposta definida, sem condicional nem linha a escolher", r.length === 2 && r.every(f => f.fora && !f.id && !f.livre) && /nenhum período enquadra pelo agente\./.test(q) && !/Condicional|Exige prova|Escolha a linha|EPI eficaz/.test(q));
    conf("54a · o quadro diz o motivo, o efeito da retificação e a medição a corrigir", /dB\(C\), e a norma exige dB\(A\)/.test(q) && /sem superar o limite de 26,7 °C/.test(q) && /Com o PPP retificado, o ruído é aceito em todas as instâncias, se o NEN superar 85 dB\(A\)/.test(q) && /Ruído em dB\(C\)/.test(q));
    await p.screenshot({ path: path.join(OUT, "20-quadro-definido.png") });
    await p.evaluate(([c, k]) => pppTodos(c, k), [B, KB]); await p.waitForSelector(".ppa-geral"); await p.waitForTimeout(300);
    { const l = p.locator(`.ppa-um[data-tr='${tr.id}']`), t = await l.innerText(); conf("54b · o Enquadramento traz a mesma resposta", (t.match(/Não enquadra/g) || []).length === 2 && /Com o PPP retificado/.test(t)); await l.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "21-enquadramento-definido.png") }); }
    r = await usa([[...P, "Ruído de impacto", "125 dB(C)", "NR-15, Anexo 2"], [...P, CAL, LT("29.2", "28.5"), "AVALIACAO QUANTITATIVA"], [...P, "Ruído", "84 dB(C)", "DOSIMETRIA"]]);
    conf("54c · o ruído de impacto declarado e o calor acima do limite seguem na matriz; abaixo de 85 em dB(C), sem promessa de retificação", r[0].id === "RU-15" && !r[1].fora && r[2].fora && !/dB\(C\)/.test(r[2].nota));
    // F1604 · após 13/11/2019 o tempo especial serve apenas à aposentadoria especial: a resposta segue a espécie do caso
    const esp = (e, sub) => p.evaluate(([k, e, sub]) => { const c = D.casoPorId.get(k); c.especie = e; c.subespecie = sub; }, [KB, e, sub]), quadro = async () => { await p.evaluate(([t, k]) => pppQuadro(t, k), [tr.id, KB]); await p.waitForTimeout(300); return p.locator(".ppa-quadro").innerText(); };
    const NEN = [["01/01/2015", "31/12/2024", "Ruído", "NEN 95 dB(A)", "NHO-01"], [...P, "Ruído", "79 dB(A)", "NHO-01"], [...P, "Hidrocarbonetos", "", ""]];
    await usa(NEN); q = await quadro();
    conf("55 · na aposentadoria especial, o período após a reforma conta por inteiro", !/Não converte|13\/11\/2019 não converte/i.test(q) && /aceita em todas as instâncias/.test(q));
    await esp("B42", "B42.ESP"); q = await quadro(); const frase = await p.locator(".ppa-quadro .ppa-frase").innerText();
    conf("55a · na de tempo de contribuição, a melhor posição termina em 13/11/2019 e o período posterior não converte", /Melhor posição: 01\/01\/2015 a 13\/11\/2019/.test(frase) && /após 13\/11\/2019 não converte em tempo comum/.test(frase) && /não converte\. Serve apenas à aposentadoria especial \(aceita em todas as instâncias\)/i.test(q) && !/pessoa com deficiência/.test(frase));
    conf("55b · o que não enquadra em nenhum benefício mantém o próprio motivo", /não enquadra\. Nível abaixo do limite/i.test(q));
    conf("55c · o texto da análise gravada traz a mesma conclusão", await p.evaluate(([t, k]) => /Não converte: serve apenas à aposentadoria especial/.test(ppaTexto(ppaTr(t), k)), [tr.id, KB]));
    await p.screenshot({ path: path.join(OUT, "22-quadro-ec103.png") });
    await usa([[...P, "Ruído", "87.5 decibel (C) (dB(C))", "DOSIMETRIA"], [...P, CAL, LT("24.3", "26.7"), "AVALIACAO QUANTITATIVA"]]); await esp("B42", "B42.PCD.ESP"); q = await quadro();
    conf("55d · na da pessoa com deficiência, o INSS nega e o TRF3 diverge", /IN 128, art\. 310/.test(q) && /9ª Turma do TRF3 converte/.test(q) && /: INSS não converte\. O TRF3 diverge/.test(q) && /10ª Turma/.test(q) && !/serve apenas à aposentadoria especial/i.test(q) && /após a retificação do PPP/.test(q) && !/Com o PPP retificado, o ruído é aceito/.test(q));
    await p.screenshot({ path: path.join(OUT, "23-quadro-pcd.png") });
    await p.evaluate(([c, k]) => pppTodos(c, k), [B, KB]); await p.waitForSelector(".ppa-geral"); await p.waitForTimeout(300);
    { const l = p.locator(`.ppa-um[data-tr='${tr.id}']`), t = await l.innerText(); conf("55e · o Enquadramento e o cartão distinguem o INSS e o TRF3", /INSS não converte/.test(t) && /na 9ª Turma do TRF3, à da pessoa com deficiência/.test(t) && await p.evaluate(([t, k]) => { const h = ppaResumo(ppaTr(t), k); return /Não converte/.test(h) && /Diverge/.test(h); }, [tr.id, KB])); await l.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "24-enquadramento-ec103.png") }); }
    conf("55f · a espécie decide: texto livre, conversão, caso sem aposentadoria e caso indefinido", await p.evaluate(([c, k]) => { const d = (o) => ppaDestino({ id: "z", cliente_id: "nenhum", ...o }), t = b => d({ beneficio: b }), x = D.casoPorId.get(k), v = [x.especie, x.subespecie];
      x.especie = "B46"; x.subespecie = null; const s = ppaDestino({ id: "z", cliente_id: c, especie: "B31" }); [x.especie, x.subespecie] = v;
      return [t("Aposentadoria especial"), d({ especie: "B46" }), d({ especie: "B46", subespecie: "B46.CONV" }), t("Aposentadoria por idade"), d({ especie: "B57" }), d({ especie: "B41", subespecie: "B41.PCD" }), t("Aposentadoria"), d({ especie: "B31" }), d({ especie: "B32" }), s].join() === "especial,especial,comum,comum,comum,pcd,,,,especial"; }, [B, KB]));
    await esp(null, null); await p.evaluate(k => { D.casoPorId.get(k).beneficio = ""; }, KB); await usa(NEN); q = await quadro();
    conf("55g · sem espécie, o quadro mantém a posição e avisa a condição", /aceita em todas as instâncias/.test(q) && /Após 13\/11\/2019, o período serve apenas à aposentadoria especial/.test(q));
    await p.evaluate(() => fecharCaixa()); }
  conf("53 · sem erro de página", !erros.length); if (erros.length) console.log(erros);
  await nav.close(); s.close();
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.log("FALHOU  " + e.message); process.exit(1); });
