const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
// F988 · tela 🔑 Portais: o Entrar grava o pedido, o pedido de código da extensão aparece e o código digitado
// vai só para o pedido pendente. Dados fictícios.
const DIR = path.join(__dirname, "..", "..");
const { FIX, SESSAO } = require(DIR + "/testes/cadastro/fixturas");
const SUPA = "https://ficticio.supabase.co";
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(DIR, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end(); } r.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}); r.end(fs.readFileSync(a)); }).listen(0,"127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ctx = await nav.newContext();
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({url:u,key:"a".repeat(60)})); localStorage.setItem("crm_sessao", JSON.stringify(ss)); }, [SUPA, SESSAO]);
  let fila = [];
  const escritas = [];
  await ctx.route(SUPA + "/**", rota => { const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(SESSAO)});
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/)||[])[1];
    if (t === "portais_pedidos" && m !== "GET") {
      escritas.push([m, u.split("portais_pedidos")[1], rota.request().postData()]);
      // a extensão, fingida: ao receber o "entrar", passa a pedir o código do PJe
      if (m === "POST") fila = [{id:"c1", tipo:"codigo", portal:"PJe 1º grau", estado:"pendente", codigo:null, criado:new Date().toISOString()},
                               {id:"e1", tipo:"entrar", estado:"rodando", criado:new Date().toISOString()}];
      if (m === "PATCH") fila = [{id:"e1", tipo:"entrar", estado:"feito", detalhe:"PJe pje1g: ok", criado:new Date().toISOString()}];
    }
    return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(m==="GET" ? (t==="portais_pedidos" ? fila : (FIX[t]||[])) : [])}); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(() => { visao = "portais"; render(); });
  await p.click("#conteudo-meio button:has-text(\"Entrar\")");
  await p.fill("#portais-codigo", "123 456");
  await p.click("#conteudo-meio button:has-text(\"Enviar\")");
  await p.waitForSelector("text=PJe pje1g: ok");
  const semCodigo = await p.$("#portais-codigo") === null;
  await nav.close(); s.close();
  const esp = JSON.stringify([["POST", "", '{"tipo":"entrar"}'], ["PATCH", "?id=eq.c1&estado=eq.pendente", '{"codigo":"123456"}']]);
  if (JSON.stringify(escritas) !== esp || !semCodigo) { console.error("F988 falhou:", escritas, semCodigo); process.exit(1); }
  console.log("F988 ok");
})();
