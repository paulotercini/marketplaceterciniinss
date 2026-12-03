const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
// F987 · caso na lista Tarefas com Prazo com cartão do INSS no cumprimento do acórdão e liga e desliga manual. Dados fictícios.
const DIR = path.join(__dirname, "..", "..");
const { FIX, SESSAO } = require(DIR + "/testes/cadastro/fixturas");
const SUPA = "https://ficticio.supabase.co";
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(DIR, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end(); } r.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}); r.end(fs.readFileSync(a)); }).listen(0,"127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ctx = await nav.newContext();
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({url:u,key:"a".repeat(60)})); localStorage.setItem("crm_sessao", JSON.stringify(ss)); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const u = decodeURIComponent(rota.request().url());
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(SESSAO)});
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/)||[])[1];
    return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(rota.request().method()==="GET" ? (FIX[t]||[]) : [])}); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const r = await p.evaluate(() => {
    const k = {id:"x", fase:"conselho", ronda:{}, processos:[], crps_nups:["44230000000202600"], trilha:{},
      crps:[{nup:"44230000000202600", eventos:[{data:"10/06/2026 10:00:00", bruto:"Conhecer do recurso e dar-lhe provimento - Acórdão"}]}]};
    const pat = d => [{origem:"pat", origem_id:`atualizacao:1:${d}120000`, texto:"INSS"}];
    const antes = cartoesDoCaso(k, pat("20260601")).liga("inss"), depois = cartoesDoCaso(k, pat("20260701")).liga("inss");
    k.trilha = {cartoes:{inss:false, judicial:true}};
    const c = cartoesDoCaso(k, pat("20260701"));
    return [antes, depois, c.liga("inss"), c.liga("judicial"), c.liga("conselho")];
  });
  const esp = [false, true, false, true, true];
  await nav.close(); s.close();
  if (JSON.stringify(r) !== JSON.stringify(esp)) { console.error("F987 falhou:", r); process.exit(1); }
  console.log("F987 ok");
})();
