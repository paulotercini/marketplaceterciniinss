const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
// F980 · caso na lista Tarefas com Prazo com recurso no CRPS e apenas MS: fase Conselho e MS como trilha paralela. Dados fictícios.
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
    const base = {id:"x", fase:"outro", origem_lista:"🗓 Tarefas com Prazo", ronda:{}, processos:[], processo:"5000000-00.2026.4.03.6100",
      classe_judicial:"MSCiv", crps_nups:["44230000000202600"]};
    const ms = base, acao = {...base, classe_judicial:"ProCiv"}, semRec = {...base, crps_nups:[]};
    return [faseEfetiva(ms), !!trilhaParalela(ms), faseEfetiva(acao), faseEfetiva(semRec)];
  });
  const esp = ["conselho", true, "judicial", "judicial"];
  await nav.close(); s.close();
  if (JSON.stringify(r) !== JSON.stringify(esp)) { console.error("F980 falhou:", r); process.exit(1); }
  console.log("F980 ok");
})();
