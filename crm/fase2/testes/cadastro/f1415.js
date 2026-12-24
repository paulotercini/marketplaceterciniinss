// F1415 · cliente novo: Casos ▾ oferece apenas o Novo pré-caso; o encerrado não conta no Casos (n) (pedido do Paulo, 24.12.2026). Uso: node f1415.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1415";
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
const N = "c0000000-0000-0000-0000-000000000b62", E = "c0000000-0000-0000-0000-000000000b63";
T.clientes.push({ id: N, nome: "Cliente Teste Novo", cpf: "70010060033", dn: "01011970", telefone: "(16) 5500000003", criado_em: "2026-12-20T12:00:00Z", campos: {} });
T.clientes.push({ id: E, nome: "Cliente Teste Encerrado", cpf: "70010060044", dn: "01011965", telefone: "(16) 5500000004", criado_em: "2025-01-01T12:00:00Z", campos: {} });
for (const i of [1, 2]) T.casos.push({ id: "b0000000-0000-0000-0000-00000000e" + i + "00", cliente_id: E, titulo: "Cliente Teste Encerrado", fase: "encerrado", beneficio: "Revisão",
  criado_em: "2024-01-01T12:00:00Z", encerrado_em: "2025-01-01", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [] });
T.casos.push({ id: "b0000000-0000-0000-0000-00000000e300", cliente_id: E, titulo: "Cliente Teste Encerrado", fase: "escritorio", pre_caso: true, precaso: { id: "pc_e1", especie: "" },
  beneficio: "", origem_lista: "🙋 Escritório", criado_em: "2026-12-20T12:00:00Z", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [] });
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
    await p.evaluate(i => { abaAtiva = 0; casoSel = null; abrirFicha(i); }, B); await p.waitForTimeout(900);
    return { p, ctx };
  };
  let { p, ctx } = await pagina({ viewport: { width: 1440, height: 900 } });
  await p.evaluate(i => { abaAtiva = 0; casoSel = null; abrirFicha(i); }, N); await p.waitForTimeout(800);
  const bt = p.locator("#btn-processos");
  conf("1 · cliente novo: a aba Casos aparece sem número", await bt.count() === 1 && /^Casos ▾$/.test((await bt.innerText()).trim()));
  await bt.click(); await p.waitForTimeout(300);
  const its = await p.locator("#menu-processos .mp-it").allInnerTexts();
  conf("2 · o menu oferece apenas o Novo pré-caso: " + its.join(" | "), its.length === 1 && /Novo pré-caso/.test(its[0]));
  conf("3 · o ? saiu do menu da ficha", await p.locator(".menu-topo .ajuda-bt").count() === 0);
  await p.screenshot({ path: path.join(OUT, "1-novo.png") });
  conf("3b · a linha Próximo passo saiu do alto da ficha", await p.locator(".det-topo .fx-px").count() === 0);
  await p.evaluate(i => { fecharMenuProcessos(); abaAtiva = 0; casoSel = null; abrirFicha(i); }, E); await p.waitForTimeout(800);
  const t2 = (await p.locator("#btn-processos").innerText()).trim();
  conf("4 · dois encerrados e um pré-caso: Casos sem número (" + t2 + ")", /^Casos ▾$/.test(t2));
  await p.locator("#btn-processos").click(); await p.waitForTimeout(300);
  const its2 = await p.locator("#menu-processos .mp-it").allInnerTexts();
  conf("5 · com histórico, o menu mantém os encerrados e o Novo processo", its2.some(x => /Novo processo/.test(x)) && its2.length >= 4);
  await ctx.close(); await nav.close(); s.close();
  conf("6 · sem erro de página" + (erros.length ? ": " + erros.join(" | ") : ""), !erros.length);
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
