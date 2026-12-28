// F1543 · Concluir em toda linha dos Lembretes (Paulo, 28.12.2026): a exigência vencida pela decisão some, o mandado de segurança já
// distribuído tira a linha do MS, e o recurso que não se aplica sai num clique, com registro e Desfazer. Dados fictícios. Uso: node f1543.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "analises_ia",
  "caso_claude_msgs", "djen_comunicacoes", "andamentos_editados", "andamentos_apagados", "caso_seguidores", "historico_edicoes"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, credenciais: FIX.credenciais, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados), T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10), pt = d => d.split("-").reverse().join(".");
const C = "c0000000-0000-0000-0000-000000001543", id = n => `b0000000-0000-0000-0000-00000000154${n}`;
const caso = o => ({ cliente_id: C, titulo: "Cliente Teste", especie: "B42", fase: "inss", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {},
  situacao_inss: "Concluído", criado_em: "2025-01-01T12:00:00Z", ...o });
T.clientes.push({ id: C, nome: "Cliente Teste Lembretes", cpf: null, telefone: "5500000000043", sexo: "F", campos: {}, criado_em: "2025-01-01T12:00:00Z" });
T.casos.push(
  // decidido depois da exigência e com o MS já distribuído no PJe
  caso({ id: id(1), decisao_em: iso(-8), exigencia_prazo: iso(16), exigencia_descricao: `Envie os documentos · prazo estimado: 30 dias do ato de ${pt(iso(-14))} no PAT (a ciência não vem do portal)` }),
  caso({ id: id(2), decisao_em: iso(-5) }),                                                     // decidido, sem MS
  caso({ id: id(3), situacao_inss: "Em exigência", exigencia_prazo: iso(10), exigencia_descricao: `Envie a CTPS · prazo estimado: 30 dias do ato de ${pt(iso(-20))} no PAT` }));
T.andamentos.push({ id: "d0000000-0000-0000-0000-000000015431", caso_id: id(1), autor_id: null, origem: "pje", texto: "PJe (1º grau): Distribuído por sorteio — MSCiv 5000000-00.2026.4.03.6100",
  criado_em: new Date(Date.now() - 864e5).toISOString() });
let ok = 0, tot = 0; const conf = (nome, v) => { tot++; if (v) ok++; console.log(`${v ? "✔" : "✘"} ${nome}`); };
(async () => {
  const app = fs.readFileSync(path.join(__dirname, "../../app.html"));
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(app); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  const p = await ctx.newPage(); const erros = [];
  p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(i => { abrirFicha(i); }, C);
  await p.waitForTimeout(500);
  await p.evaluate(() => { abaAtiva = 5; repintarFicha(); });
  // a aba aparece depois da triagem (F29): o painel da aba é posto à parte, e pzPintar o redesenha
  await p.evaluate(i => document.body.insertAdjacentHTML("beforeend", painelPrazosCliente(i)), C);
  const linhas = () => p.evaluate(() => [...document.querySelectorAll("#pz-cli .pzc-lin")].map(li => ({ t: li.querySelector(".pzc-t").textContent, caso: (_pzCli[[...document.querySelectorAll("#pz-cli .pzc-lin")].indexOf(li)]||{}).casoId,
    ok: !!li.querySelector(".pzc-ok") })));
  const rotulos = () => p.evaluate(() => { pzPintar(); return _pzCli.map(x => `${x.casoId.slice(-1)}:${x.rotulo}`); });
  let r = await rotulos();
  conf(`a exigência anterior à decisão não vira prazo (${r.join(" | ")})`, !r.includes("1:Exigência do INSS"));
  conf("a exigência em aberto continua", r.includes("3:Exigência do INSS"));
  conf("o MS já distribuído tira a linha do mandado de segurança", !r.includes("1:Mandado de segurança até") && r.includes("2:Mandado de segurança até"));
  conf("o MS distribuído tira também o recurso (F1541); o do caso 2 continua (prazo real)", !r.includes("1:Recurso ordinário") && r.includes("2:Recurso ordinário"));
  const ls = await linhas();
  conf(`toda linha tem Concluir (${ls.filter(l => !l.ok).map(l => l.t).join(", ")})`, ls.length >= 3 && ls.every(l => l.ok));
  // Concluir no recurso do caso 2
  const rec = await p.evaluate(i => recorrerAte(D.casoPorId.get(i)), id(2));
  await p.evaluate(i => { const j = _pzCli.findIndex(x => x.casoId === i && x.rotulo === "Recurso ordinário");
    const li = [...document.querySelectorAll("#pz-cli .pzc-lin")].find(li => li.querySelector(".pzc-ok") && li.querySelector(".pzc-ok").getAttribute("onclick").includes(`pzDispensar('${i}','rec'`)); li.querySelector(".pzc-ok").click(); }, id(2));
  await p.waitForTimeout(600);
  const k1 = () => T.casos.find(x => x.id === id(2));
  conf("o Concluir grava a dispensa no caso, com a data", ((k1().ronda || {}).pz_fora || {}).rec === rec);
  r = await rotulos();
  conf("a linha do recurso sai dos lembretes", !r.includes("2:Recurso ordinário") && r.includes("3:Exigência do INSS"));
  const nota = T.andamentos.find(a => a.caso_id === id(2) && /não se aplica/.test(a.texto || ""));
  conf("o registro fica no caso, sem ir ao To Do", !!nota && nota.ao_todo === false);
  conf("o aviso tem Desfazer", /Desfazer/.test(await p.textContent("#aviso")));
  await p.evaluate(() => desfazerAgora());
  await p.waitForTimeout(600);
  r = await rotulos();
  conf("Desfazer devolve a linha e apaga o registro", r.includes("2:Recurso ordinário") && !T.andamentos.some(a => a.caso_id === id(2) && /não se aplica/.test(a.texto || "")));
  // o painel do prazo tem Concluir também na linha do MS
  await p.evaluate(i => abrirPainelPrazo(_pzCli.findIndex(x => x.casoId === i && x.rotulo === "Mandado de segurança até"), "cli"), id(2));
  await p.waitForTimeout(300);
  conf("o painel do mandado de segurança tem Concluir", await p.evaluate(() => [...document.querySelectorAll("#painel-prazo .pp-pri")].some(b => /Concluir/.test(b.textContent))));
  conf("a exigência do caso decidido não conta como em exigência", await p.evaluate(i => { const k = D.casoPorId.get(i); return !exigAberta(k) && emExigencia(k)===false; }, id(1)));
  conf("sem erro na página", !erros.length);
  await nav.close(); s.close();
  console.log(`${ok}/${tot}`); process.exit(ok === tot ? 0 : 1);
})();
