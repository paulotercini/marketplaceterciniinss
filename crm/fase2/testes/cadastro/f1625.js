// F1625 · as partes do caso na Gestão: um ou mais autores e réus; o INSS como réu fica discreto e a outra parte aparece no
// cartão. Banco simulado, dados fictícios. Uso: node f1625.js [pasta-das-fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1625";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const cli = nome => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos: {}, telefones: [], criado_em: "2025-01-01T12:00:00Z" }; T.clientes.push(c); return c; };
const caso = (c, o) => { const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, criado_em: "2026-01-01T12:00:00Z", ...o }; T.casos.push(k); return k; };

const N = "10000000020264036100", INSS = "INSTITUTO NACIONAL DO SEGURO SOCIAL - INSS";
const det = (pa, pp, grau = "1º grau") => ({ detalhes: { [`${N}|${grau}`]: { "Polo ativo": pa, "Polo passivo": pp } } });
const prev = (nome, o, cl = {}) => { const c = Object.assign(cli(nome), cl); return caso(c, { beneficio: "Apos. por Idade", especie: "B41", fase: "judicial", origem_lista: "👪 Judicial", processo: N, der: "2026-01-10", ...o }); };
const kInss = prev("Cliente Teste Um", { ronda: det("CLIENTE TESTE UM", INSS) });
const kAdm = prev("Cliente Teste Dois", { fase: "inss", origem_lista: "🌻 INSS", processo: null }, { campos: { representante: { nome: "Mãe Teste", qualidade: "mãe" } } });
const kOutros = prev("Cliente Teste Três", { ronda: det("C. T. T.", INSS + " e outros") });
const kMs = prev("Cliente Teste Quatro", { ronda: det("CLIENTE TESTE QUATRO", "GERENTE EXECUTIVO DO INSS DE TESTE e outros") });
const kRec = prev("Cliente Teste Cinco", { ronda: det(INSS, "CLIENTE TESTE CINCO", "2º grau") });
const kUniao = prev("Cliente Teste Seis", { ronda: det("CLIENTE TESTE SEIS", "UNIAO FEDERAL - FAZENDA NACIONAL") });
const kDef = prev("Cliente Teste Sete", { ronda: det("D CHEF TESTE LTDA e outros", "CLIENTE TESTE SETE") });
const kCiv = caso(cli("Cliente Teste Oito"), { titulo: "Cobrança", area: "civil", fase: "outro", origem_lista: "☕ Marcos", processo: N });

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
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const abrir = (c, k) => p.evaluate(async ([c, k]) => { await abrirFicha(c); const m = document.getElementById("modal"); if (m) m.style.display = "none";
    casoSel = k; abaAtiva = 2; subAba = "escritorio"; repintarFicha(); }, [c, k]);
  const cartao = () => p.evaluate(() => { const c = document.querySelector(".linha-caso.lc5"); return c ? c.textContent.replace(/\s+/g, " ") : ""; });

  const P = k => p.evaluate(i => partesDoCaso(D.casoPorId.get(i)), k.id);
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const no = k => T.casos.find(x => x.id === k.id);
  const ver = async (k, gestao = true) => { await p.evaluate(([c, i]) => { fecharCaixa(); casoSel = i; }, [k.cliente_id, k.id]); await abrir(k.cliente_id, k.id); await p.waitForTimeout(400);
    if (gestao) { await p.evaluate(i => lcAbrir(i, 2), k.id); await p.waitForTimeout(300); } };
  const txt = s => p.evaluate(q => { const e = document.querySelector(q); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, s);
  const CARTAO = ".linha-caso .lc-contraria", LA = '.lc-parte[data-lado="ativo"]', LP = '.lc-parte[data-lado="passivo"]';

  await ver(kInss);
  conf("INSS como réu: autor com o nome do cadastro e INSS discreto na Gestão", /^Autor ?Cliente Teste Um/.test(await txt(LA)) && /^Réu ?INSS/.test(await txt(LP)) && !(await p.$(LP + " b")));
  conf("INSS como réu: nada no cartão", (await txt(CARTAO)) === null);
  await p.screenshot({ path: path.join(OUT, "a-inss.png") });
  await ver(kAdm);
  conf("sem processo: requerente, requerido e representante", /^Requerente ?Cliente Teste Dois ?representado\(a\) por Mãe Teste/.test(await txt(LA)) && /^Requerido ?INSS/.test(await txt(LP)));
  await ver(kOutros);
  conf("INSS e outros: o cartão aponta a outra parte a informar; iniciais viram o nome do cliente", /^Outra parte ?a informar/.test(await txt(CARTAO)) && /Cliente Teste Três/.test(await txt(LA)) && /Réus/.test(await txt(LP)));
  conf("mandado de segurança: a autoridade é o INSS e não aparece no cartão", await p.evaluate(i => lcContraria(D.casoPorId.get(i)) === "", kMs.id));
  conf("recurso do INSS no 2º grau: o cliente segue autor", igual(await P(kRec), { ativo: ["Cliente Teste Cinco"], passivo: ["INSS"], mais: { ativo: false, passivo: false } }));
  await ver(kUniao, false);
  conf("réu que não é o INSS aparece no cartão, com a Gestão fechada", /^Réu ?Uniao Federal/.test(await txt(CARTAO)) && !(await p.$(".lc-partes-bl")));
  await ver(kDef, false);
  conf("cliente réu: a parte contrária é o autor", /^Autor ?D Chef Teste Ltda ?e outros/.test(await txt(CARTAO)));

  // dois autores e dois réus
  await ver(kInss);
  await p.click(LA + " .lc-add"); await p.fill('.pt-lado[data-lado="ativo"] .pt-lin:nth-of-type(2) input', "Coautora  Teste");
  await p.click('.pt-lado[data-lado="passivo"] .pt-mais'); await p.fill('.pt-lado[data-lado="passivo"] .pt-lin:nth-of-type(2) input', "Ex-Cônjuge <Teste>");
  await p.screenshot({ path: path.join(OUT, "b-janela.png") });
  await p.click('button[onclick^="gravarPartes"]'); await p.waitForTimeout(500);
  conf("grava dois autores e dois réus em trilha.partes", igual(no(kInss).trilha.partes, { ativo: ["Cliente Teste Um", "Coautora Teste"], passivo: ["INSS", "Ex-Cônjuge <Teste>"] }));
  conf("a Gestão diz Autores e Réus; o cartão traz a outra parte, sem o INSS", /^Autores/.test(await txt(LA)) && /^Réus/.test(await txt(LP)) && /^Réu ?Ex-Cônjuge <Teste>/.test(await txt(CARTAO)));
  conf("a janela fecha depois de gravar", !(await p.$(".pt-lado")));
  await p.screenshot({ path: path.join(OUT, "c-dois.png") });
  // F1626 · a pesquisa acha o cliente pelo coautor e pela outra parte, e a linha diz de quem é o nome
  const acha = q => p.evaluate(async q => { const i = document.getElementById("busca"); i.value = q; i.dispatchEvent(new Event("input", { bubbles: true })); await new Promise(r => setTimeout(r, 500));
    return [...document.querySelectorAll("#conteudo-meio .cartao .ag-txt")].map(e => e.textContent.replace(/\s+/g, " ").trim()); }, q);
  const l1 = await acha("coautora teste"); await p.screenshot({ path: path.join(OUT, "e-pesquisa.png") });
  conf("pesquisa pelo coautor", l1.length === 1 && /^Cliente Teste Um.* · Autor: Coautora Teste/.test(l1[0]));
  const l2 = await acha("ex-conjuge"); conf("pesquisa pelo réu, sem acento", l2.length === 1 && /Cliente Teste Um.* · Réu: Ex-Cônjuge <Teste>/.test(l2[0]));
  conf("pesquisa pelo réu do PJe", /^Cliente Teste Seis.* · Réu: Uniao Federal/.test((await acha("uniao federal"))[0] || ""));
  conf("o nome do cliente não repete a parte, e INSS não traz todos", !/Autor|Réu/.test((await acha("teste um")).join()) && !(await acha("seguro social")).length);
  conf("onde se escolhe a pessoa, a parte não entra", await p.evaluate(() => pesquisar("coautora").length === 0));
  await p.evaluate(() => { limparBusca(); render(); });
  const desf = await p.$("#aviso button, .aviso button"); if (desf) await desf.click(); await p.waitForTimeout(400);
  conf("o Desfazer retira as partes", !((no(kInss).trilha || {}).partes));
  conf("desfeito, a pesquisa não acha mais o coautor", await p.evaluate(() => pesquisar("coautora teste", true).length === 0));
  // gravar sem mudar não grava; confirmar "e outros" grava; esvaziar volta ao automático
  await p.evaluate(i => editarPartes(i), kInss.id); await p.click('button[onclick^="gravarPartes"]'); await p.waitForTimeout(300);
  conf("gravar sem mudança não escreve nada", !((no(kInss).trilha || {}).partes));
  await ver(kOutros); await p.click(CARTAO + " .lc-informar"); await p.keyboard.type("Outra Parte Teste"); await p.click('button[onclick^="gravarPartes"]'); await p.waitForTimeout(500);
  conf("o a informar do cartão abre a janela no campo novo e grava o nome", igual(no(kOutros).trilha.partes, { passivo: ["INSS", "Outra Parte Teste"] }) && /Outra Parte Teste/.test(await txt(CARTAO)));
  await p.click(LP + " .lc-add"); for (const b of await p.$$('.pt-lado[data-lado="passivo"] .pt-lin .btn-mini')) await b.click();
  await p.click('button[onclick^="gravarPartes"]'); await p.waitForTimeout(500);
  conf("lado esvaziado volta ao automático", !no(kOutros).trilha.partes && igual((await P(kOutros)).passivo, ["INSS"]));

  await ver(kCiv);
  conf("cível sem PJe: cliente autor e réu a informar, no cartão e na Gestão", /Cliente Teste Oito × a informar/.test(await txt(".lc5-grade .lc-partes")) && /a informar/.test(await txt(LP)));
  await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(i => editarPartes(i, "passivo"), kCiv.id); await p.waitForTimeout(300);
  conf("no celular a janela cabe na tela", await p.evaluate(() => [...document.querySelectorAll(".pt-lin .btn-mini")].every(b => b.getBoundingClientRect().right <= innerWidth)));
  await p.screenshot({ path: path.join(OUT, "d-celular.png") });

  conf("sem erro na página", erros.length === 0);
  if (erros.length) console.log(erros);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length;
  console.log(`\n${ok.length - f}/${ok.length}`);
  process.exit(f ? 1 : 0);
})();
