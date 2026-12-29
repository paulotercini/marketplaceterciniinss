// F1359 · gerador de documentos com prévia no cartão Documentos (pedido do Paulo, 18.12.2026). Uso: node f1359.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1359";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const B = "c0000000-0000-0000-0000-000000000b61", KB = "b0000000-0000-0000-0000-000000000b61";
// B: pré-caso de aposentadoria por invalidez, cadastro sem profissão nem endereço
T.clientes.push({ id: B, nome: "Cliente Teste Dois", cpf: "70010060022", dn: "01011960", telefone: "(16) 5500000002", estado_civil: "casado", criado_em: "2025-01-01T12:00:00Z", campos: {} });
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
  conf("1 · o cartão Documentos diz o que falta e tem só o Gerar", /^Faltam \d+ campos: .*profissão/.test(await p.locator(".pcf-docs-imp .gd-sit").innerText())
    && (await p.locator(".pcf-docs-imp .db-cab button").allInnerTexts()).join("|") === "Gerar");
  await p.screenshot({ path: path.join(OUT, "1-cartao.png") });
  await p.locator(".pcf-docs-imp button", { hasText: "Gerar" }).click(); await p.waitForSelector("#gd-if"); await p.waitForTimeout(700);
  const bts = (await p.locator(".gd-bts button").allInnerTexts()).map(t => t.trim());
  conf("2 · o gerador abre na primeira aba (Procuração Judicial), com Todos, Incluir, WhatsApp, Guardar e Imprimir",
    await p.locator('.gd-aba[aria-selected="true"]').innerText() === "Procuração Judicial"
    && ["Todos", "Incluir", "WhatsApp", "Guardar", "Imprimir"].every(t => bts.includes(t)));
  let h = await folha(p);
  conf("3 · o dado do cliente sai sublinhado, em maiúsculas, e o dado faltante (profissão) é suprimido", /<span class="gd-dado">CLIENTE TESTE DOIS<\/span>|<span class="gd-dado"><b>CLIENTE TESTE DOIS<\/b><\/span>/.test(h) && !/class="gd-lac"/.test(h) && !/_{5}/.test(h.split("PODERES")[0]));
  conf("4 · o campo faltante aparece em vermelho", await p.locator(".gd-falta [data-gd=profissao]").count() === 1);
  await p.screenshot({ path: path.join(OUT, "2-gerador.png") });
  // 5-6 · o campo grava no cadastro e a folha se refaz; Desfazer volta
  await p.fill("[data-gd=profissao]", "lavradora"); await p.press("[data-gd=profissao]", "Tab"); await p.waitForTimeout(800);
  const cli = () => T.clientes.find(c => c.id === B);
  const prof = () => cli().profissao || ((cli().campos || {}).civil || {}).profissao;
  h = await folha(p);
  conf("5 · a profissão gravou no cadastro e entrou na folha", prof() === "lavradora" && h.includes(">lavradora<") && await p.locator(".gd-falta [data-gd=profissao]").count() === 0);
  await p.evaluate(() => desfazerAgora()); await p.waitForTimeout(800);
  conf("6 · Desfazer volta o cadastro e a folha", !prof() && !(await folha(p)).includes("lavradora"));
  await p.fill("[data-gd=profissao]", "lavradora"); await p.press("[data-gd=profissao]", "Tab"); await p.waitForTimeout(800);
  // 7 · o contrato mostra a espécie e o ajuste de honorários, que grava no cadastro
  await p.locator(".gd-aba", { hasText: "Contrato de Honorários" }).click(); await p.waitForTimeout(600);
  conf("7 · o contrato mostra a espécie do caso", /Espécie: Aposentadoria por invalidez/.test(await p.locator(".gd-esp").innerText()));
  await p.fill("[data-gd=ajuste]", "Honorários de 25% sobre os atrasados."); await p.press("[data-gd=ajuste]", "Tab"); await p.waitForTimeout(800);
  conf("8 · o ajuste grava no cadastro e entra no contrato", /25% sobre os atrasados/.test(JSON.stringify(cli().campos.honor_ajuste)) && (await folha(p)).includes("25% sobre os atrasados"));
  // 14 · F1360 · o termo segue o modelo do escritório: timbre com o símbolo, lista do modelo com o X na espécie, rodapé do endereço
  await p.locator(".gd-aba", { hasText: "Termo de Representação" }).click(); await p.waitForTimeout(600);
  { const h = await folha(p);
    conf("14 · o termo sai com o timbre, a lista do modelo e o rodapé do escritório",
      /class="timbre"><img src="data:image\/jpeg/.test(h) && h.includes("Advocacia Previdenciária") && h.includes("(   ) Aposentadoria por Idade")
      && h.includes("( X ) Atualização Cadastral") && h.includes("( X ) Outros: ") && h.includes("Monte Alto – SP, CEP 15910-000") && !/ na na /.test(h)); }
  // 16 · F1368 · Outros serviços do termo grava no cadastro e sai marcado
  await p.fill("[data-gd=termo_outros]", "Revisão de benefício"); await p.press("[data-gd=termo_outros]", "Tab"); await p.waitForTimeout(800);
  conf("16 · Outros serviços do termo grava e sai com X", cli().campos.termo_outros === "Revisão de benefício" && /\( X \) Outros: .*Revisão de benefício/.test(await folha(p)));
  // 17 · F1368 · a declaração de endereço é do declarante (terceiro), com o requerente no texto e o nome em maiúsculas
  await p.locator(".gd-aba", { hasText: "Declaração de Endereço" }).click(); await p.waitForTimeout(600);
  await p.fill("[data-gd=decl_nome]", "Declarante Teste"); await p.press("[data-gd=decl_nome]", "Tab"); await p.waitForTimeout(800);
  { const h = (await folha(p)).replace(/<[^>]+>/g, "");
    conf("17 · a declaração começa pelo declarante e traz o requerente", (cli().campos.declarante||{}).nome === "Declarante Teste"
      && /Eu, DECLARANTE TESTE, inscrito\(a\) no CPF/.test(h) && /que CLIENTE TESTE DOIS, inscrito\(a\) no CPF nº 700\.100\.600-22, reside/.test(h)); }
  // 18 · F1368 · CEP pela rua, na base de Monte Alto
  conf("18 · Buscar CEP pela rua acha o CEP em Monte Alto", await p.evaluate(async () => (await cepsPelaRua("rui barbosa", "Monte Alto", "SP")).some(x => /^15910\d{3}$/.test(x.cep) && /Rui Barbosa/.test(x.logradouro))));
  // 15 · F1368 · o contrato segue a forma do modelo Word: 10 pt, data centralizada, as duas assinaturas lado a lado e inteiras
  await p.locator(".gd-aba", { hasText: "Contrato" }).first().click(); await p.waitForTimeout(600);
  conf("15 · o contrato sai em 10 pt, com a data ao centro e as assinaturas lado a lado", await p.evaluate(() => {
    const d = document.getElementById("gd-if").contentDocument, w = d.querySelector(".doc-contrato"), abs = d.querySelector(".abs");
    return !!w && Math.abs(parseFloat(getComputedStyle(w).fontSize) - 10*96/72) < 0.05 && getComputedStyle(d.querySelector("p.data")).textAlign === "center"
      && !!abs && abs.querySelectorAll(".ab").length === 2 && getComputedStyle(abs).display === "flex" && /Advogados Contratados/.test(abs.textContent); }));
  // 19 · F1369 · benefício por incapacidade: a fase do contrato escolhe o contrato só do INSS (B31), do modelo Word
  { const antes = await folha(p);
    await p.selectOption("[data-gd=contrato_fase]", "inss"); await p.waitForTimeout(800);
    const h = (await folha(p)).replace(/<[^>]+>/g, "");
    conf("19 · Só a fase do INSS troca o contrato pelo da B31, com as assinaturas lado a lado",
      /Recurso Administrativo ou na esfera Judicial/.test(antes) && cli().campos.contrato_fase === "inss" && /exclusivamente na esfera administrativa/.test(h)
      && /20% \(vinte por cento\) sobre cada uma das 6 \(seis\) primeiras mensalidades/.test(h) && !/Recurso Administrativo ou na esfera Judicial/.test(h)
      && await p.evaluate(() => document.getElementById("gd-if").contentDocument.querySelectorAll(".abs .ab").length === 2)); }
  // 20 · F1370 · aposentadoria PCD por tempo de contribuição e auxílio-acidente cobram 30% dos atrasados já no INSS
  conf("20 · PCD por tempo e auxílio-acidente: 30% dos atrasados também na fase do INSS", await p.evaluate(() => {
    const inss = v => CONTRATO_VARIANTES[v].honor.split("Recurso Administrativo")[0];
    return variantePorEspecie("Aposentadoria por tempo de contribuição da pessoa com deficiência") === "pcd"
      && variantePorEspecie("Aposentadoria por idade da pessoa com deficiência (LC 142/2013)") === "padrao"
      && variantePorEspecie("Auxílio-acidente previdenciário") === "acidente"
      && variantePorEspecie("BPC/LOAS à pessoa com deficiência") === "padrao" && variantePorEspecie("B88") === "padrao"
      && /30% \(trinta por cento\) sobre o valor bruto dos atrasados/.test(inss("pcd")) && /30% \(trinta por cento\) sobre o valor bruto dos atrasados/.test(inss("acidente"))
      && !/30%/.test(inss("padrao")); }));
  // 9-12 · a edição livre vale só para a folha, avisa e é ela que se guarda, sem o sublinhado
  await p.locator(".gd-aba", { hasText: "Procuração Administrativa" }).click(); await p.waitForTimeout(600);
  await p.evaluate(() => { const d = document.getElementById("gd-if").contentDocument, sec = d.querySelector("section"), pp = sec.querySelector("p:not(.vazio)");
    pp.textContent = "Parágrafo escrito à mão pelo advogado."; sec.dispatchEvent(new Event("input")); });
  conf("9 · a edição manual mostra o aviso com Refazer", await p.locator("#gd-ed:not([hidden])").count() === 1);
  await p.locator(".gd-aba", { hasText: "Procuração Judicial" }).click(); await p.waitForTimeout(400);
  await p.locator(".gd-aba", { hasText: "Procuração Administrativa" }).click(); await p.waitForTimeout(600);
  conf("10 · a edição sobrevive à troca de aba", (await folha(p)).includes("escrito à mão"));
  const nArq = banco.arquivos.size;
  await p.locator(".gd-bts button", { hasText: "Guardar" }).click(); await p.waitForTimeout(900);
  const arq = [...banco.arquivos.values()].pop();
  const an = T.anexos.find(a => /Procuração Administrativa/.test(a.nome || ""));
  conf("11 · Guardar arquiva a folha editada, sem o sublinhado da prévia", banco.arquivos.size === nArq + 1 && arq.corpo.includes("escrito à mão") && !/gd-dado|gd-lac|contenteditable/.test(arq.corpo) && !!an);
  await p.locator("#gd-ed button", { hasText: "Refazer" }).click(); await p.waitForTimeout(600);
  conf("12 · Refazer descarta a edição e volta ao cadastro", !(await folha(p)).includes("escrito à mão") && await p.locator("#gd-ed[hidden]").count() === 1);
  await p.screenshot({ path: path.join(OUT, "3-contrato.png") });
  // 21-24 · Guia do Cliente: a um clique nas abas de procuração, sem sair no Todos nem ser enviado sozinho
  conf("21 · a procuração oferece o Guia do Cliente; o contrato não", /ainda não gerado/.test(await p.locator("#gd-guia").innerText())
    && await p.evaluate(() => { _gd.chave = "contrato"; gdRefazer(); const h = document.getElementById("gd-guia").hidden; _gd.chave = "proc_adm"; gdRefazer(); return h && !DOCS_FORMACAO.includes("guia") && !DOCS_PADRAO.includes("guia"); }));
  const nMsg = (T.zap_mensagens || []).length;
  await p.locator("#gd-guia button").click(); await p.waitForSelector("#dz-ok");
  const guia = [...banco.arquivos.values()].pop().corpo;
  conf("22 · o clique guarda o guia sem marcador pendente e abre a conferência, sem enviar", /GUIA DO CLIENTE/.test(guia) && /golpe do falso advogado/i.test(guia)
    && /responsável pelo seu caso/.test(guia) && !/&lt;[A-Z_]+&gt;|undefined/.test(guia) && (T.zap_mensagens || []).length === nMsg);
  conf("23 · o guia não leva a marca de lacunas do cadastro", T.anexos.some(a => a.nome === "Gerado · Guia do Cliente"));
  fs.writeFileSync(path.join(OUT, "guia.html"), guia);
  // 25-27 · o guia muda com o benefício, e os honorários dele não divergem dos do contrato
  const gs = await p.evaluate(i => { const c = D.cliPorId.get(i); delete (c.campos||{}).contrato_fase; const t = e => corpoDoDoc("guia", c, e).corpo, o = {}; _gd.via = "inss";
    for(const e of ["B31","B32","B91","B94","Aposentadoria por tempo de contribuição da pessoa com deficiência","B42","Aposentadoria especial","Aposentadoria por idade rural (segurado especial)","B87","B88","B21","B80","REV","IIR",""]) o[e] = t(e);
    const num = x => [...new Set(x.match(/\d+%/g)||[])].sort().join(), cort = x => x.split("QUANTO CUSTA")[1].split("COMO FALAR")[0];
    const dif = Object.keys(CONTRATO_VARIANTES).filter(v => v!=="servico" && num(GUIA_HONOR[v]) !== num(CONTRATO_VARIANTES[v].honor));
    c.campos = {...(c.campos||{}), honor_ajuste:{padrao:"entrada de teste"}, honor_estrut:{padrao:{nben:2, pct:25}}};
    const comb = cort(t("B42")); delete c.campos.honor_ajuste; delete c.campos.honor_estrut;
    c.campos.contrato_fase = "inss"; delete _gd.via; const so = cort(t("B31")); delete c.campos.contrato_fase;
    const vias = {}; for(const v of Object.keys(GUIA_VIAS)){ _gd = {..._gd, cliId:i, via:v}; vias[v] = folhaDoc(corpoDoDoc("guia", c, "B87"), c); } delete _gd.via;
    return {o, dif, comb, so, vias}; }, B);
  conf("28 · a linha do tempo muda com a via, com quem decide e o que o escritório faz em cada fase", /gl-inss.*gl-crps.*gl-just.*gl-pago/s.test(gs.vias.inss)
    && !/gl-inss|gl-just/.test(gs.vias.crps) && !/gl-crps|gl-inss/.test(gs.vias.judicial) && !/gl-crps|gl-just/.test(gs.vias.so_inss) && Object.values(gs.vias).every(x => /profissão de meio/.test(x) && /O que nós fazemos:/.test(x) && !/¤/.test(x)));
  if(process.env.GUIAS) fs.writeFileSync(path.join(OUT, "guias.json"), JSON.stringify(await p.evaluate(i => { const c = D.cliPorId.get(i), o = {};
    const nomes = ["B31","B91","B32","B92","B36","B94","B41","B41.RURAL","B41.RURAL.EMP","B41.HIBRIDA","B41.PCD","B42","B42.PCD","B42.ESP.RUR","B46","B57","B21.CONJ","B21.COMP","B21.FILHO","B21.INVAL","B25","B80.EMP","B80.CI","B80.RURAL","B80.DESEMP","B87","B87.TEA","B87.FIBRO","B87.MENOR","B88","REV","REST","CNIS","CTC","COPIA","JA","IIR","GPS","SD"].map(k => nomeDaSubespecie(k) || k);
    for(const e of nomes) for(const v of ["inss","so_inss","crps","judicial"]){ c.campos = {...c.campos, contrato_fase: /^Aux.*tempor/.test(e) && v==="so_inss" ? "inss" : undefined}; _gd = {..._gd, cliId:i, via:v}; o[e+"|"+v] = htmlImpressao("Guia", folhaDoc(corpoDoDoc("guia", c, e), c)); }
    delete _gd.via; return o; }, B)));
  const g = (e, rx) => rx.test(gs.o[e]);
  conf("25 · perícia, avaliação social, audiência e foro conforme o benefício, com o preparo e a ausência na perícia", Object.values(gs.o).every(x => !/<GUIA|undefined/.test(x) && /até 1 dia útil/.test(x))
    && g("Aposentadoria por tempo de contribuição da pessoa com deficiência", /Avaliação social: [\s\S]*não entram com você na perícia[\s\S]*no escritório ou por telefone/)
    && g("B88", /Não há perícia médica/) && g("B42", /Perícia médica, não/) && !g("B42", /não entram com você/) && g("B94", /Justiça Estadual/) && g("B31", /Justiça Federal/)
    && g("Aposentadoria por idade rural (segurado especial)", /É provável/) && g("Aposentadoria especial", /PPP/) && !g("Aposentadoria por idade rural (segurado especial)", /PPP/));
  const vp = gs.vias;
  conf("29 · andamento, contato do escritório e pagamento mudam com a via, sem limite de perguntas", /trf3\.jus\.br/.test(vp.judicial) && !/Meu INSS, em/.test(vp.judicial) && /Meu INSS, em/.test(vp.crps) && !/Jusbrasil/.test(vp.crps)
    && /tjsp\.jus\.br/.test(gs.o.B94) && /RPV ou precatório, conforme/.test(vp.judicial) && !/RPV ou precatório, conforme/.test(vp.so_inss) && !/propuser acordo/.test(vp.crps) && /Nenhum acordo é fechado sem/.test(vp.inss)
    && Object.values(vp).every(x => /class="gl-p"/.test(x) && /<th>Você<\/th>/.test(x) && /sempre que quiser/.test(x)) && !/QUANDO O DINHEIRO/.test(gs.o.IIR));
  // 31-32 · cada benefício tem o próprio guia: título, requisitos, provas, negativas e cuidados, sem texto de outro benefício
  const pr = await p.evaluate(i => { const c = D.cliPorId.get(i), o = {}; _gd.via = "inss";
    for(const [k, n] of [...Object.values(SUBESPECIES).flat(), ...ESPECIES]){ const d = corpoDoDoc("guia", c, n); o[k] = {n, tit:d.titulo, t:d.corpo, k:(guiaTipo(n, guiaPerfil(n))||{}).k}; } delete _gd.via; return {o, tipos:Object.keys(GUIA_BEN)}; }, B);
  const semTipo = Object.entries(pr.o).filter(([, x]) => !x.k).map(([k]) => k), usados = new Set(Object.values(pr.o).map(x => x.k)), G = k => pr.o[k];
  if(semTipo.length || pr.tipos.some(t => !usados.has(t))) console.log("sem tipo:", semTipo.join(), "| sem uso:", pr.tipos.filter(t => !usados.has(t)).join());
  conf("31 · toda espécie do catálogo tem guia próprio, com requisitos, provas, negativas e o que vem depois", semTipo.every(k => ["B29","B30","B40","B56","B89","B96","REV.INDEB"].includes(k)) && pr.tipos.every(t => usados.has(t))
    && Object.values(pr.o).every(x => !/<GUIA|undefined|null/.test(x.t)) && Object.values(pr.o).filter(x => x.k).every(x => /GUIA DO CLIENTE · /.test(x.tit) && ["QUEM TEM DIREITO","AS PROVAS QUE DECIDEM","POR QUE ESSE PEDIDO","DEPOIS "].every(y => x.t.includes(y))));
  conf("32 · o guia não traz texto de outro benefício", G("B41.PCD").k==="pcd_idade" && G("B42.PCD.ESP").k==="pcd_tempo" && G("B41.RUR").k==="idade_urb" && G("B41.RURAL").k==="idade_rural" && G("B41.RURAL.EMP").k==="idade_emp" && G("B91").k==="b91" && G("B92").k==="b92" && G("B94").k==="b94" && G("B36").k==="b36" && G("B46.CONV").k==="especial"
    && !/CadÚnico|PPP|biopsicossocial/.test(G("B21").t) && !/PPP|CadÚnico/.test(G("B31").t) && !/carência|contribuições mensais/i.test(G("B87").t) && /24 meses anteriores/.test(G("B21.COMP").t) && !/24 meses anteriores/.test(G("B21.FILHO").t)
    && /Períodos especiais: PPP/.test(G("B42.ESP").t) && !/PPP/.test(G("B42").t) && /mesma idade/.test(G("B87.MENOR").t) && !/mesma idade/.test(G("B87").t) && /pesca/.test(G("SD").t) && /ex-cônjuge/i.test(G("B21.EX").tit));
  conf("26 · as porcentagens do guia são as do contrato, em cada variante", gs.dif.length === 0);
  conf("27 · o combinado do atendimento e o contrato só do INSS prevalecem no guia", /25%/.test(gs.comb) && !/30% dos atrasados/.test(gs.comb) && /entrada de teste/.test(gs.comb) && /novo contrato/.test(gs.so) && !/Justiça, a parte/.test(gs.so));
  await p.evaluate(i => { fecharCaixa(); abrirGeradorDoc(i, "proc_judicial"); }, B); await p.waitForTimeout(700);
  conf("24 · gerado, a linha traz a situação e ainda permite enviar", /Guia do Cliente gerado/.test(await p.locator("#gd-guia").innerText()) && await p.locator("#gd-guia button").count() === 1);
  await p.screenshot({ path: path.join(OUT, "5-guia-oferta.png") });
  await ctx.close();
  // 13 · celular: campos em cima, folha embaixo, sem rolar de lado
  ({ p, ctx } = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true }));
  await p.evaluate(i => abrirGeradorDoc(i), B); await p.waitForTimeout(700);
  conf("13 · no celular a folha vem abaixo dos campos, com Ver folha, sem rolar de lado", await p.evaluate(() => {
    const c = document.querySelector(".gd-campos").getBoundingClientRect(), f = document.querySelector(".gd-folha").getBoundingClientRect();
    return f.top >= c.bottom - 1 && !!document.querySelector(".gd-ver").offsetParent && document.documentElement.scrollWidth <= innerWidth + 1; }));
  await p.screenshot({ path: path.join(OUT, "4-celular.png") });
  conf("sem erro de página", !erros.length); if (erros.length) console.log(erros);
  await nav.close(); s.close();
  const n = ok.filter(x => x[1]).length; console.log(`\n${n}/${ok.length} passaram`); process.exit(n === ok.length ? 0 : 1);
})();
