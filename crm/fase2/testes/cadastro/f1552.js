// F1552 · espécie "Aposentadoria por idade rural (empregado rural)" (pedido do Paulo, 29.12.2026).
// Banco simulado e dados fictícios.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1552";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id;
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [],
  modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = n => `${iso(n)}T12:00:00-03:00`;
const C = "c0000000-0000-4000-8000-000000001552", KA = "b0000000-0000-4000-8000-00000000155a", KB = "b0000000-0000-4000-8000-00000000155b";
T.clientes.push({ id: C, nome: "Cliente Teste Mover", cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) });
const caso = (id, fase, ben, extra) => Object.assign({ id, cliente_id: C, titulo: "Cliente Teste Mover", fase, etapa: "decidido", beneficio: ben, especie: null,
  protocolos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], processos: [], ronda: {}, trilha: {}, prazos_tribunal: [], pje_links: {},
  importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300) }, extra);
T.casos.push(caso(KA, "inss", "Aposentadoria por idade rural (empregado rural)", { especie: "B41", subespecie: "B41.RURAL.EMP" }));
T.atribuicoes.push({ caso_id: KA, colaborador_id: PAULO });
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2|cdnjs/, r => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const r = await p.evaluate(() => ({
    lista: subespeciesDe("B41").some(([ch, n]) => ch === "B41.RURAL.EMP" && /empregado rural/.test(n)),
    emp: (opcaoDe("B41.RURAL.EMP")||{}).o, se: (opcaoDe("B41.RURAL")||{}).o, urb: (opcaoDe("B41")||{}).o }));
  conf("a lista de subespécies do B41 traz o empregado rural", r.lista);
  conf("o empregado rural usa a análise da idade rural", r.emp === "idade_rural");
  conf("o segurado especial e a urbana continuam iguais", r.se === "idade_rural" && r.urb === "idade");
  await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [C, KA]); await p.waitForTimeout(1200);
  conf("o cabeçalho do caso mostra a espécie", await p.evaluate(() => /idade rural \(empregado rural\)/.test(document.body.innerText)));
  conf("sem erro de página", erros.length === 0); if(erros.length) console.log(erros.slice(0, 3));
  await ctx.close(); await nav.close(); s.close();
  process.exit(ok.every(([, v]) => v) ? 0 : 1);
})();
