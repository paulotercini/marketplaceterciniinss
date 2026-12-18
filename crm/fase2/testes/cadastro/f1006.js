// F1006 · o pré-caso abre como caso (pedido do Paulo, 03.12.2026): Escritório à esquerda; Formação do Caso, Análise de Direito
// e Documentos de Representação à direita; o atendimento abre pelo botão; o documento abre num editor; o menu tem
// Identificação e Pré-caso. Base: f601.
// (origem) F601 e F668 · o pré-caso como caso em formação (onda 1, aprovada em 21.11.2026): a aba Pré-caso saiu; o Casos ▾ traz
// o caso em formação primeiro, com o selo, e os encerrados recolhidos; a tela do caso abre com o quadro no alto;
// sem caso nem pré-caso, o advogado vê "＋ Pré-caso"; o prazo do pré-caso entra nas datas do cliente com o rótulo
// "Pré-caso". Banco simulado e dados fictícios.
// Uso: node f601.js [pasta-das-fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1006";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const A = "c0000000-0000-0000-0000-000000000a61", B = "c0000000-0000-0000-0000-000000000b61", C = "c0000000-0000-0000-0000-000000000c61", D = "c0000000-0000-0000-0000-000000000d61";
const KA = "b0000000-0000-0000-0000-000000000a61", KE = "b0000000-0000-0000-0000-000000000e61", KB = "b0000000-0000-0000-0000-000000000b61";
const d5 = new Date(Date.now() - 5 * 864e5);
const cien = `${String(d5.getDate()).padStart(2, "0")}/${String(d5.getMonth() + 1).padStart(2, "0")}/${d5.getFullYear()}`;
const caso = o => ({ titulo: "", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ...o });
// A: um caso ativo e um encerrado, sem pré-caso
T.clientes.push({ id: A, nome: "Cliente Teste Um", cpf: "70010060011", telefone: "(16) 5500000001", campos: {}, criado_em: "2025-01-01T12:00:00Z" });
// B: só um pré-caso vivo, com o relato do indeferimento (prazo do recurso)
T.clientes.push({ id: B, nome: "Cliente Teste Dois", cpf: "70010060022", telefone: "(16) 5500000002", criado_em: "2025-01-01T12:00:00Z",
  campos: { atendimento: [{ id: "n1", texto: `Benefício indeferido pelo INSS, ciência em ${cien}.`, em: new Date().toISOString(), quem: null }] } });
// C: só um pré-caso arquivado
T.clientes.push({ id: C, nome: "Cliente Teste Tres", cpf: "70010060033", telefone: "(16) 5500000003", criado_em: "2025-01-01T12:00:00Z",
  campos: { pc_arquivados: [{ id: "pc_c1", especie: "BPC/LOAS", desfecho: { tipo: "arquivado", motivo: "Renda acima do limite", em: "2026-11-02" } }] } });
// D: sem caso e sem pré-caso
T.clientes.push({ id: D, nome: "Cliente Teste Quatro", cpf: "70010060044", telefone: "(16) 5500000004", campos: {}, criado_em: "2025-01-01T12:00:00Z" });
T.casos.push(caso({ id: KA, cliente_id: A, titulo: "Cliente Teste Um", fase: "inss", beneficio: "Aposentadoria por idade", criado_em: "2025-02-01T12:00:00Z" }),
  caso({ id: KE, cliente_id: A, titulo: "Cliente Teste Um", fase: "encerrado", encerrado: true, encerrado_em: "2025-06-01T12:00:00Z", beneficio: "Auxílio-doença", criado_em: "2025-01-02T12:00:00Z" }),
  caso({ id: KB, cliente_id: B, titulo: "Cliente Teste Dois", fase: "escritorio", pre_caso: true, precaso: { id: "pc_b1", especie: "Aposentadoria por invalidez" },
    beneficio: "Aposentadoria por invalidez", origem_lista: "🙋 Escritório", criado_em: "2026-11-01T12:00:00Z" }));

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
    localStorage.setItem("crm_dash_caso", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const abrir = async id => { await p.evaluate(i => { abaAtiva = 0; casoSel = null; _atendAberto.delete(i); abrirFicha(i); }, id); await p.waitForTimeout(700); };
  const abas = () => p.evaluate(() => [...document.querySelectorAll(".mt")].filter(b => b.offsetParent).map(b => b.textContent.trim()));

  // B · pré-caso vivo: o menu tem Identificação e Pré-caso; o Pré-caso abre a tela do caso
  await abrir(B);
  const aB = await abas();
  conf(`F1168 · o menu tem Identificação e Casos, sem item Pré-caso (${aB.join(", ")})`, aB.some(t => /^Identificação/.test(t)) && aB.some(t => /^Casos/.test(t)) && !aB.includes("Pré-caso") && !aB.some(t => /^Cadastro/.test(t)));
  await p.evaluate(() => abrirPreCasoDoMenu(clienteAberto)); await p.waitForTimeout(600);
  const t = await p.evaluate(() => ({ aba: abaAtiva, sel: casoSel, atend: document.getElementById("detalhe").classList.contains("atend-tela"),
    esq: !!document.querySelector(".db-col-esq .composer, .db-col-esq textarea"),
    dir: [...document.querySelectorAll(".db-col-dir .db.pcf .db-cab h3")].map(h => h.textContent),
    quadroDir: !!document.querySelector(".db-col-dir .pc-quadro"), quadroFora: !!document.querySelector(".pc-quadro:not(.db-col-dir .pc-quadro)") }));
  conf("o Pré-caso abre a tela do caso, não o atendimento", t.aba === 2 && t.sel === KB && !t.atend);
  conf("à esquerda, o Escrever do caso", t.esq);
  // F1169 · o caso em formação mostra apenas os andamentos do escritório e o Atender
  conf(`F1171 · à direita, Formação do Caso com o Atender e Atendimentos (${t.dir.join(", ")})`, t.dir.join("|") === "Formação do Caso|Atendimentos do cliente|Anotações" && !!(await p.$(".db-col-dir .pcf-atender button")));
  conf("F1168 · o Casos fica aceso no pré-caso", await p.evaluate(() => document.getElementById("btn-processos").classList.contains("on")));
  conf("F1169 · a Identificação não tem o Atender", await p.evaluate(() => { abaAtiva = 0; subCad = "identificacao"; repintarFicha(); return ![...document.querySelectorAll(".sub-menu .atend-novo")].some(b => /Atender/.test(b.textContent)); }));
  await p.evaluate(() => abrirPreCasoDoMenu(clienteAberto)); await p.waitForTimeout(500);
  await p.click(".pcf-atender button"); await p.waitForTimeout(700);
  await p.evaluate(() => irSubCad("direito")); await p.waitForTimeout(400);   // F1173 · Criar e Encerrar ficam na parte 2, a conclusão
  conf("F1172 · o Atender abre a Análise de Direito em uma etapa, com Criar e Encerrar ao fim e sem a segunda barra", await p.evaluate(() => abaAtiva === 0 && document.getElementById("detalhe").classList.contains("atend-tela")
    && !document.querySelector(".atend-passos, .pcq-passos") && !!document.querySelector(".pcf-na-tela [data-pc-gerar]") && !!document.querySelector(".pcf-na-tela [data-pc-encerrar]")));
  await p.screenshot({ path: path.join(OUT, "b-precaso.png"), fullPage: true });

  // F1171 · os documentos moram no cartão Documentos do caso em formação, na ordem pedida
  await p.evaluate(() => sairModoAtendimento(clienteAberto)); await p.evaluate(() => abrirPreCasoDoMenu(clienteAberto)); await p.waitForTimeout(500);
  // F1359 · o cartão Documentos tem um botão só (Gerar), que abre o gerador com os documentos em abas
  conf("o cartão Documentos tem só o botão Gerar e a situação do cadastro", await p.locator(".pcf-docs-imp .db-cab button").allInnerTexts().then(b => b.join("|") === "Gerar")
    && await p.locator(".pcf-docs-imp .gd-sit").count() === 1);
  await p.locator(".pcf-docs-imp .db-cab button").click(); await p.waitForSelector(".gd #gd-if"); await p.waitForTimeout(500);
  const docs = await p.locator(".gd-aba").allInnerTexts();
  conf(`os documentos de representação (${docs.join(", ")})`, ["Procuração Administrativa", "Termo de Representação", "Declaração de Pobreza", "Procuração Judicial", "Declaração de Endereço"].every(d => docs.includes(d)));
  await p.locator(".gd-aba", { hasText: "Procuração Administrativa" }).click(); await p.waitForTimeout(500);
  const ed = await p.evaluate(() => document.getElementById("gd-if").srcdoc);
  conf("o documento abre na prévia do gerador (folha editável)", /<section contenteditable="true"/.test(ed) && /PROCURAÇÃO/.test(ed));
  conf("a prévia não imprime sozinha", !/<script>window.print\(\)<\/script>/.test(ed));
  conf("o documento sai preenchido com o cliente", ed.includes("Cliente Teste Dois"));
  await p.evaluate(() => fecharCaixa());

  conf("F1173 · rito e foro pela cidade: Monte Alto em Catanduva, Guariba em Ribeirão Preto, cidade fora do mapa pede verificação", await p.evaluate(() => {
    const f = cid => ritoForoHtml({ ...D.clientes[0], cidade: cid, campos: { ...(D.clientes[0].campos || {}), cidade: cid } });
    return /Catanduva/.test(f("Monte Alto")) && /Ribeirão Preto/.test(f("Guariba")) && /verificar/.test(f("Campinas")); }));
  // o pré-caso no Casos ▾ também abre como caso
  await abrir(B);
  await p.click("#btn-processos"); await p.waitForTimeout(200);
  await p.click("#menu-processos .mp-pc"); await p.waitForTimeout(500);
  conf("o pré-caso do Casos ▾ abre como caso", await p.evaluate(k => abaAtiva === 2 && casoSel === k, KB));

  // D · sem pré-caso: o item Pré-caso existe e cria um, que abre como caso
  await abrir(D);
  conf("F1168 · o cliente sem pré-caso tem Casos, com o Novo pré-caso", (await abas()).some(t => /^Casos/.test(t)));
  await p.evaluate(() => abrirPreCasoDoMenu(clienteAberto)); await p.waitForTimeout(800);
  const nD = await p.evaluate(i => { const k = D.casoPorId.get(casoSel); return { aba: abaAtiva, pre: !!(k && k.pre_caso && k.cliente_id === i), banco: 0 }; }, D);
  conf("o Pré-caso cria o pré-caso e o abre como caso", nD.aba === 2 && nD.pre);
  conf("o pré-caso novo foi gravado no banco", T.casos.some(k => k.cliente_id === D && k.pre_caso));

  conf("sem erro de página", erros.length === 0);
  if (erros.length) console.log(erros);
  const n = ok.filter(x => x[1]).length;
  console.log(`\n${n}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(n === ok.length ? 0 : 1);
})();
