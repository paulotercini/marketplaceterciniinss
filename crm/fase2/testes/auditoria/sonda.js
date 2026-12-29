// Sonda de um achado da varredura: abre a tela e executa passos (JS no contexto da página),
// imprime o resultado e grava um retrato. Uso: node sonda.js "<js de entrada>" "<js do passo>" [retrato.png]
const path = require("path");
process.argv[2] = process.argv[2] || "irPara('meudia')";
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs");
const CAD = path.join(__dirname, "..", "cadastro");
const { SESSAO } = require(path.join(CAD, "fixturas"));
const { Banco, instalarBanco } = require(path.join(CAD, "banco-simulado"));
const { montarDados } = require("./dados");
const SUPA = "https://ficticio.supabase.co";
const APP = process.env.APP_HTML || path.join(__dirname, "..", "..", "app.html");
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(APP)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), banco = new Banco(montarDados());
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_passos_tudo", "1"); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }); window.open = () => null;
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|ficticio)/, r => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", e => console.log("ERRO_JS", e.message, String(e.stack).split("\n")[1]));
  p.on("console", m => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 200)); });
  p.on("dialog", d => { console.log("DIALOGO", d.message()); d.accept(); });
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.waitForTimeout(600);
  await p.evaluate(process.argv[2]); await p.waitForTimeout(700);
  const n0 = banco.escritas.length;
  const r = await p.evaluate(process.argv[3] || "1"); await p.waitForTimeout(900);
  console.log("RESULTADO", JSON.stringify(r)?.slice(0, 1500));
  console.log("ESCRITAS", JSON.stringify(banco.escritas.slice(n0)).slice(0, 1500));
  if (process.argv[4]) await p.screenshot({ path: process.argv[4] });
  if (process.argv[5]) console.log("DEPOIS", JSON.stringify(await p.evaluate(process.argv[5])).slice(0, 2000));
  await nav.close(); s.close();
})();
