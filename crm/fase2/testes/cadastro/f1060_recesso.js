// F1060 · calendário do escritório: ehDiaUtilEscritorio pula o recesso de Configurações (o ehDiaUtil dos prazos não),
// e os campos "Recesso de" e "até" gravam escritorio_fechado_desde e escritorio_fechado_ate em config_app
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const escritas = [];

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  const fix = { ...FIX, config_app: [...FIX.config_app, { chave: "escritorio_fechado_desde", valor: "2026-12-24" },
    { chave: "escritorio_fechado_ate", valor: "2027-01-03" }, { chave: "feriados_extra", valor: "09/07" }] };
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url(), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (m !== "GET") { escritas.push({ u, b: rota.request().postData() }); return rota.fulfill({ status: 200, contentType: "application/json", body: "[]" }); }
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fix[t] || []) });
  });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.config && D.config.get("escritorio_fechado_desde"));
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  // 28/12/2026 é segunda: útil para o prazo, fechado para o escritório
  conf("28/12/2026 útil para o prazo, fechado para o escritório", await p.evaluate(() => ehDiaUtil("2026-12-28") && !ehDiaUtilEscritorio("2026-12-28")));
  conf("23/12/2026 e 04/01/2027 abertos", await p.evaluate(() => ehDiaUtilEscritorio("2026-12-23") && ehDiaUtilEscritorio("2027-01-04")));
  conf("feriado e fim de semana fecham o escritório", await p.evaluate(() => !ehDiaUtilEscritorio("2026-11-20") && !ehDiaUtilEscritorio("2027-07-09") && !ehDiaUtilEscritorio("2027-01-09")));
  conf("o aviso da qualidade de janeiro sai em 04/01/2027", await p.evaluate(() => qualidadeAviso("2027-01-15") === "2027-01-04"));
  conf("sem até, fechado até nova ordem", await p.evaluate(() => { D.config.set("escritorio_fechado_ate", "");
    const r = !ehDiaUtilEscritorio("2027-03-01"); D.config.set("escritorio_fechado_ate", "2027-01-03"); return r; }));
  conf("sem recesso, o escritório segue o dia útil", await p.evaluate(() => { D.config.set("escritorio_fechado_desde", "");
    const r = ehDiaUtilEscritorio("2026-12-28"); D.config.set("escritorio_fechado_desde", "2026-12-24"); return r; }));
  await p.evaluate(() => irPara("config"));
  await p.waitForSelector("#cf-recesso-de", { timeout: 10000 });
  conf("os campos mostram o recesso gravado", await p.evaluate(() =>
    document.getElementById("cf-recesso-de").value === "2026-12-24" && document.getElementById("cf-recesso-ate").value === "2027-01-03"
    && document.getElementById("cf-recesso-de").type === "date"));
  await p.fill("#cf-recesso-ate", "2027-01-10");
  await p.dispatchEvent("#cf-recesso-ate", "change");
  await p.waitForTimeout(300);
  conf("o até grava escritorio_fechado_ate em config_app", escritas.some(w => /config_app/.test(w.u) && /escritorio_fechado_ate/.test(w.b || "") && /2027-01-10/.test(w.b || "")));
  conf("e já vale na tela", await p.evaluate(() => !ehDiaUtilEscritorio("2027-01-08")));
  await p.fill("#cf-recesso-de", "");
  await p.dispatchEvent("#cf-recesso-de", "change");
  await p.waitForTimeout(300);
  conf("apagar o de grava vazio (sem recesso)", escritas.some(w => /escritorio_fechado_desde/.test(w.b || "") && /"valor":""/.test(w.b || "")));
  conf("sem erro de página", erros.length === 0);
  console.log("=== F1060 · recesso do escritório ===");
  ok.forEach(([n, v]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n));
  if (erros.length) console.log(erros);
  const ruins = ok.filter(x => !x[1]).length;
  console.log(`${ok.length - ruins}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
