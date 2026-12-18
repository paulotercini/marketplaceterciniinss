// F1363 · Conferir automático a cada 5 minutos da gravação, até 6 vezes (pedido do Paulo, 18.12.2026). Uso: node f1363.js
// O relógio do navegador é simulado (page.clock): nada chama a transcrição nem o Claude; o conferirAgora é trocado por um contador.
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
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
const MIN = 60 * 1000;

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.clock.install(); await p.clock.pauseAt(Date.now() + 1000);   // o relógio falso entra depois do login
  // gravação simulada: atendVivo preenchido, e o Conferir de verdade trocado por um contador
  await p.evaluate(() => { window._nConf = 0; conferirAgora = () => { window._nConf++; }; atendVivo = { cli: "x" }; confAutoLigar(); });
  const n = () => p.evaluate(() => window._nConf);
  const vez = () => p.evaluate(() => atendConf.auto || 0);

  await p.clock.runFor(4 * MIN + 59 * 1000);
  conf("1 · antes de 5 minutos de gravação o Conferir não roda", await n() === 0);
  await p.clock.runFor(2 * 1000);
  conf("2 · aos 5 minutos roda sozinho uma vez", await n() === 1 && await vez() === 1);
  await p.evaluate(() => { atendConferindo = true; });
  await p.clock.runFor(5 * MIN);
  conf("3 · com um Conferir em curso a volta é pulada", await n() === 1);
  await p.evaluate(() => { atendConferindo = false; });
  await p.clock.runFor(25 * MIN);
  conf(`4 · roda a cada 5 minutos (${await n()} vezes em 35 minutos, uma pulada)`, await n() === 6);
  await p.clock.runFor(30 * MIN);
  conf("5 · para em 6 vezes, mesmo com a gravação seguindo", await n() === 6 && await p.evaluate(() => _confAuto === null));

  await p.evaluate(() => { window._nConf = 0; confAutoLigar(); });
  conf("6 · cada gravação nova recomeça a contagem", await vez() === 0);
  await p.clock.runFor(5 * MIN + 1000);
  await p.evaluate(() => { atendVivo = null; });
  await p.clock.runFor(5 * MIN);
  conf("7 · ao parar a gravação o relógio desliga", await n() === 1 && await p.evaluate(() => _confAuto === null));

  await p.evaluate(() => { atendVivo = { cli: "x" }; window._nConf = 0; confAutoLigar(); confAutoDesligar(); });
  await p.clock.runFor(20 * MIN);
  conf("8 · confAutoDesligar (botão Parar) cancela as voltas pendentes", await n() === 0);

  conf(`9 · sem erro de página (${erros.join(" | ").slice(0, 200)})`, !erros.length);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length;
  console.log(`\n${ok.length - f}/${ok.length} passaram`);
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
