// F1590 · o caso não previdenciário (Dr. Marcos) nasce pelo atendimento ("Outra matéria") e pelo Novo caso com a matéria,
// na lista ☕ Marcos, sem espécie; a lista mostra o selo da matéria; trocar a matéria oferece levar o caso à lista dele.
// Banco simulado, dados fictícios. Uso: node f1590.js [pasta-das-fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1590";
fs.mkdirSync(OUT, { recursive: true });

const MARCOS = "22222222-2222-2222-2222-222222222222";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const A = "c0000000-0000-0000-0000-000000001590", B = "c0000000-0000-0000-0000-000000002590", C = "c0000000-0000-0000-0000-000000003590";
const KC = "b0000000-0000-0000-0000-000000003590", E = "c0000000-0000-0000-0000-000000004590";
const caso = o => ({ titulo: "", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, ...o });
T.clientes.push({ id: A, nome: "Cliente Teste Atendimento", cpf: null, telefone: null, criado_em: "2026-10-01T12:00:00Z",
  campos: { precasos: [{ id: "pc_1590", especie: "", natureza: "", marc: {}, honorarios: "", quem: null, em: "2026-12-01" }] } });
T.clientes.push({ id: B, nome: "Cliente Teste Novo Caso", cpf: null, telefone: null, campos: {}, criado_em: "2025-01-01T12:00:00Z" });
T.clientes.push({ id: C, nome: "Cliente Teste Judicial", cpf: null, telefone: null, campos: {}, criado_em: "2025-01-01T12:00:00Z" });
T.clientes.push({ id: E, nome: "Cliente Teste Inventario", cpf: null, telefone: null, criado_em: "2026-10-01T12:00:00Z",
  campos: { precasos: [{ id: "pc_1591", especie: "Inventário Extrajudicial", natureza: "", marc: {}, honorarios: "", quem: null, em: "2026-12-01" }] } });
T.casos.push(caso({ id: KC, cliente_id: C, titulo: "Cliente Teste Judicial", fase: "judicial", origem_lista: "👪 Judicial", processo: "10000000020268260002", criado_em: "2026-01-01T12:00:00Z" }));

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
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_passos_tudo", "1");
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  // 1 · atendimento: Outra matéria (Dr. Marcos) cria o caso sem espécie, na lista dele
  await p.evaluate(a => gravarPrecasos(a, precasosDe(D.cliPorId.get(a))), A);
  await p.evaluate(a => { abrirFicha(a); _atendAberto.add(a); irSubCad("documentos"); }, A);
  await p.waitForTimeout(900);
  conf("o Criar caso oferece Outra matéria (Dr. Marcos)", await p.evaluate(() => [...document.querySelectorAll("#cc-inicio option")].some(o => o.value === "outra")));
  conf("sem espécie, o botão começa desligado", await p.evaluate(() => document.getElementById("cc-criar").disabled));
  await p.selectOption("#cc-inicio", "outra");
  conf("Outra matéria mostra a matéria e liga o botão", await p.evaluate(() => !document.getElementById("cc-area-l").hidden && !document.getElementById("cc-criar").disabled));
  conf("F1592 · Outra matéria pergunta Extrajudicial ou Judicial e esconde o número no extrajudicial", await p.evaluate(() => !document.getElementById("cc-via-l").hidden && document.getElementById("cc-num-l").hidden));
  await p.selectOption("#cc-via", "judicial");
  conf("F1592 · no Judicial o número do processo aparece", await p.evaluate(() => !document.getElementById("cc-num-l").hidden));
  conf("F1599 · a Lista aparece com o Dr. Marcos marcado e o Escritório como opção", await p.evaluate(() => { const l = document.getElementById("cc-ol"); return !document.getElementById("cc-ol-l").hidden && /Marcos/.test(l.selectedOptions[0].textContent) && [...l.options].some(o => /Escritório/.test(o.textContent)); }));
  await p.selectOption("#cc-area", "trabalhista"); await p.fill("#cc-num", "10000000020265150001");
  await p.screenshot({ path: path.join(OUT, "1-outra-materia.png") });
  await p.click("#cc-criar"); await p.waitForTimeout(700);
  const assim = await p.$("button:has-text('Criar o caso assim mesmo')"); if (assim) { await assim.click(); }
  await p.waitForTimeout(2000);
  const kA = T.casos.find(k => k.cliente_id === A);
  conf(`o caso nasce trabalhista, na lista ☕ Marcos, fase outro, com o processo (${kA && [kA.area, kA.origem_lista, kA.fase, kA.processo].join(" | ")})`,
    kA && kA.area === "trabalhista" && kA.origem_lista === "☕ Marcos" && kA.fase === "outro" && !kA.pre_caso && /^1000000/.test(String(kA.processo || "").replace(/\D/g, "")) && !kA.especie);
  conf("o andamento [DECISÃO] diz a matéria e a lista do Dr. Marcos", T.andamentos.some(a => a.caso_id === (kA || {}).id && /matéria trabalhista, judicial nº \S+, na lista do Dr\. Marcos/.test(a.texto || "")));
  conf("o responsável presumido é o Dr. Marcos", await p.evaluate(([k, m]) => donosDoCaso(D.casoPorId.get(k))[0] === m, [(kA || {}).id, MARCOS]));

  // 2 · Novo caso na ficha com a matéria
  await p.evaluate(b => { abrirFicha(b); abaAtiva = 7; repintarFicha(); }, B); await p.waitForTimeout(500);
  conf("o Novo caso tem o seletor da matéria", !!(await p.$("#nk-area")));
  await p.selectOption("#nk-area", "civil"); await p.fill("#nk-ben", "Cobrança");
  await p.evaluate(b => novoCaso(b), B); await p.waitForTimeout(800);
  const kB = T.casos.find(k => k.cliente_id === B);
  conf(`o caso cível nasce na lista ☕ Marcos (${kB && [kB.area, kB.origem_lista, kB.fase].join(" | ")})`, kB && kB.area === "civil" && kB.origem_lista === "☕ Marcos" && kB.fase === "outro");

  // 3 · a lista do Marcos mostra o selo da matéria
  await p.evaluate(() => { if (typeof fecharFicha === "function") fecharFicha(); visao = "fase:marcos"; filtroColab = null; render(); });
  await p.waitForTimeout(500);
  const linhas = await p.evaluate(() => [...document.querySelectorAll("#conteudo-meio .cartao")].map(c => c.textContent.replace(/\s+/g, " ")));
  await p.screenshot({ path: path.join(OUT, "3-lista-marcos.png") });
  conf("a lista ☕ Marcos mostra o selo Trabalhista e o Cível", linhas.some(t => /Trabalhista/.test(t)) && linhas.some(t => /Cível/.test(t)));

  // 4 · trocar a matéria de um caso do Judicial oferece levá-lo à lista do Dr. Marcos
  await p.evaluate(([c, k]) => { abrirFicha(c); casoSel = k; abaAtiva = 2; repintarFicha(); }, [C, KC]); await p.waitForTimeout(500);
  await p.evaluate(k => gravarArea(k, "civil"), KC); await p.waitForTimeout(500);
  conf("ao virar cível, o CRM pergunta se leva à lista do Dr. Marcos", !!(await p.$("#area-marcos")));
  await p.click("button:has-text('Levar')"); await p.waitForTimeout(700);
  const kc = T.casos.find(k => k.id === KC);
  conf("Levar move o caso à lista ☕ Marcos", kc.area === "civil" && (kc.mover_para === "☕ Marcos" || kc.origem_lista === "☕ Marcos"));

  // 5 · F1592 · o botão Criar caso do pré-caso de espécie não previdenciária pergunta Extrajudicial ou Judicial, sem INSS
  await p.evaluate(e => gravarPrecasos(e, precasosDe(D.cliPorId.get(e))), E); await p.waitForTimeout(300);
  const kE0 = T.casos.find(k => k.cliente_id === E);
  await p.evaluate(e => abrirFicha(e), E); await p.waitForTimeout(300);
  p.evaluate(([e, k]) => moverPreCaso(e, k, "caso"), [E, kE0.id]); await p.waitForTimeout(600);
  const modal = await p.evaluate(() => { const m = document.querySelector("#modal .adr-modal"); return m ? { ops: [...m.querySelectorAll('[data-pcm="via"] option')].map(o => o.value), txt: m.textContent } : null; });
  await p.screenshot({ path: path.join(OUT, "5-inventario.png") });
  conf(`F1592 · a janela oferece Extrajudicial e Judicial, sem INSS nem data do requerimento (${modal && modal.ops.join(",")})`,
    modal && modal.ops.join(",") === "extrajudicial,judicial" && !/INSS|requerimento/.test(modal.txt));
  // F1596 · a troca entre as duas janelas, quando o texto da espécie engana
  await p.selectOption('[data-pcm="area"]', "previdenciaria"); await p.waitForTimeout(300);
  conf("F1596 · Previdenciária na matéria abre a janela do INSS", await p.evaluate(() => !!document.querySelector('[data-pcm="inicio"]') && !document.querySelector('[data-pcm="via"]')));
  await p.selectOption('[data-pcm="inicio"]', "outra"); await p.waitForTimeout(300);
  conf("F1596 · Outra matéria volta à janela Extrajudicial ou Judicial, em Cível", await p.evaluate(() => (document.querySelector('[data-pcm="via"]')||{}).value === "extrajudicial" && document.querySelector('[data-pcm="area"]').value === "civil"));
  await p.click("#pcm-ok"); await p.waitForTimeout(700);
  const assim2 = await p.$("button:has-text('Criar o caso assim mesmo')"); if (assim2) { await assim2.click(); }
  await p.waitForTimeout(1500);
  const kE = T.casos.find(k => k.cliente_id === E && !k.pre_caso && k.fase !== "encerrado");
  conf(`F1592 · o caso nasce cível, extrajudicial, na ☕ Marcos, com o título da espécie e sem DER (${kE && [kE.area, kE.origem_lista, kE.beneficio, kE.der, kE.processo].join(" | ")})`,
    kE && kE.area === "civil" && kE.origem_lista === "☕ Marcos" && kE.beneficio === "Inventário Extrajudicial" && !kE.der && !kE.processo);
  conf("F1592 · o andamento diz extrajudicial", T.andamentos.some(a => a.caso_id === (kE || {}).id && /cível, extrajudicial, na lista do Dr\. Marcos/.test(a.texto || "")));

  // 6 · F1596 · Desfazer devolve o pré-caso com a matéria e a espécie de antes
  await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /^Desfazer/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(800);
  const kD = T.casos.find(k => k.id === kE0.id);
  conf(`F1596 · Desfazer volta a pré-caso, com a matéria e a espécie (${[kD.pre_caso, kD.area, kD.beneficio].join(" | ")})`, kD.pre_caso === true && kD.area === "previdenciaria" && kD.beneficio === "Inventário Extrajudicial");
  // 7 · F1596 · a classificação das espécies escritas à mão, com as formas curtas que o To Do trouxe
  const erradas = await p.evaluate(() => {
    const prev = ["Apos. por Idade", "Apos. Especial", "Apos. Tempo de Contribuição", "Aux. Acidente", "Aux. Incapacidade Temporária", "Rural", "Espécie 94", "B94", "Acerto de CNIS", "Revisão",
      "BPC/LOAS", "Pensão por Morte", ...ESPECIES.map(e => e[1]), ...ESPECIES.map(e => e[0]), ...Object.values(SUBESPECIES).flat().map(e => e[1])];
    const fora = ["Inventário Extrajudicial", "Divórcio", "Pensão alimentícia", "Revisão de alimentos", "Revisional de contrato", "Acidente de trânsito", "Execução de título extrajudicial", "Usucapião rural", "Reclamação trabalhista"];
    return [...prev.filter(e => especieNaoPrev({ especie: e })), ...fora.filter(e => !especieNaoPrev({ especie: e }))]; });
  conf(`F1596 · nenhuma espécie classificada errado (${erradas.join(", ") || "ok"})`, erradas.length === 0);

  // 8 · F1599 · o mesmo pré-caso, agora na lista Escritório, e os documentos sem o que é do INSS
  await p.evaluate(e => abrirFicha(e), E); await p.waitForTimeout(300);
  p.evaluate(([e, k]) => moverPreCaso(e, k, "caso"), [E, kE0.id]); await p.waitForTimeout(600);
  conf("F1599 · a janela traz a Lista com o Dr. Marcos marcado", await p.evaluate(() => /Marcos/.test(document.querySelector('[data-pcm="lista"]').selectedOptions[0].textContent)));
  await p.selectOption('[data-pcm="lista"]', "escritorio"); await p.screenshot({ path: path.join(OUT, "8-lista.png") });
  await p.click("#pcm-ok"); await p.waitForTimeout(700);
  const assim3 = await p.$("button:has-text('Criar o caso assim mesmo')"); if (assim3) { await assim3.click(); }
  await p.waitForTimeout(1500);
  const kF = T.casos.find(k => k.cliente_id === E && !k.pre_caso && k.fase !== "encerrado");
  conf(`F1599 · o caso nasce no 🙋 Escritório, e não como pré-caso (${kF && [kF.area, kF.origem_lista, kF.fase, kF.mover_para].join(" | ")})`,
    kF && kF.area === "civil" && kF.origem_lista === "🙋 Escritório" && kF.fase === "escritorio" && kF.pre_caso === false);
  conf("F1599 · o andamento diz a lista Escritório", T.andamentos.some(a => a.caso_id === (kF || {}).id && /cível, extrajudicial, na lista Escritório/.test(a.texto || "")));
  const doc = ch => p.evaluate(([e, ch]) => { const c = D.cliPorId.get(e); return corpoDoDoc(ch, c, especieDoContrato(c, D.casosDoCliente.get(e) || [])).corpo; }, [E, ch]);
  await p.evaluate(([c, k]) => { abrirFicha(c); casoSel = k; repintarFicha(); abrirGeradorDoc(c, "contrato"); }, [E, (kF || {}).id]); await p.waitForTimeout(600);
  const abas = await p.evaluate(() => [...document.querySelectorAll("[data-gd-aba]")].map(b => b.dataset.gdAba));
  conf(`F1599 · o gerador oferece apenas os documentos da matéria (${abas.join(",")})`, ["proc_judicial", "contrato", "pobreza"].every(x => abas.includes(x)) && !abas.some(x => /proc_adm|termo|beneficiario|b31|ppp/.test(x)));
  const semInss = t => !/INSS|PREVIDENCI[ÁA]RI|GOV\.BR|benef[íi]cio/i.test(t);
  const pj = await doc("proc_judicial"), pob = await doc("pobreza"), en = await doc("endereco"), c0 = await doc("contrato");
  conf("F1599 · a procuração nomeia a matéria, sem ação previdenciária", /para atuar em INVENTÁRIO EXTRAJUDICIAL/.test(pj) && semInss(pj));
  conf("F1599 · a declaração de pobreza e a de endereço não citam o INSS", semInss(pob.replace("benefícios da Justiça Gratuita", "")) && semInss(en));
  conf("F1599 · o contrato tem o objeto da matéria, sem INSS, com as cláusulas em sequência e os valores em branco",
    /em INVENTÁRIO EXTRAJUDICIAL;/.test(c0) && semInss(c0) && !/DÉCIMA QUARTA/.test(c0) && /DÉCIMA SEGUNDA: Os canais/.test(c0) && /DÉCIMA TERCEIRA: Estipulam/.test(c0) && /R\$ ____/.test(c0));
  for (const [k, v] of [["valor", "5000"], ["pct", "10"], ["entrada", "1000"]]) {
    await p.fill(`[data-gd="hon_${k}"]`, v); await p.press(`[data-gd="hon_${k}"]`, "Tab"); await p.waitForTimeout(500); }
  await p.screenshot({ path: path.join(OUT, "8-contrato.png") });
  const c1 = await doc("contrato");
  conf("F1599 · os valores informados pelo advogado entram no contrato", /5\.000,00/.test(c1) && /1\.000,00/.test(c1) && /10% .*proveito econômico/.test(c1) && !/R\$ ____/.test(c1) && semInss(c1));
  conf("F1599 · os valores ficam gravados no cliente", (((T.clientes.find(c => c.id === E).campos || {}).honor_estrut || {}).outra || {}).valor === 5000);
  const prev = await p.evaluate(() => ({ t: textoContrato("padrao"), v: ["Aposentadoria por idade", "CTC", "Revisão de benefício", "Rural"].map(variantePorEspecie) }));
  conf(`F1599 · o contrato previdenciário segue igual (${prev.v.join(",")})`, /PEDIDO ADMINISTRATIVO/.test(prev.t) && /GOV\.BR/.test(prev.t) && /DÉCIMA QUARTA/.test(prev.t) && !prev.v.includes("outra"));
  fs.writeFileSync(path.join(OUT, "contrato.txt"), [pj, pob, c1].join("\n\n=====\n\n"));

  conf("sem erro na página", erros.length === 0);
  if (erros.length) console.log(erros);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length;
  console.log(`\n${ok.length - f}/${ok.length}`);
  process.exit(f ? 1 : 0);
})();
