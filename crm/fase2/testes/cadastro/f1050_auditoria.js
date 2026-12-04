// F1050 · auditoria da tela: dias úteis pulam feriado, mover só muda a memória depois de gravar,
// o upload renova a sessão vencida, o download falha em erro do Storage e dataBR(null) não quebra
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
let falharPatch = false, uploads = 0, refresh = 0;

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
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url(), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) { if (/refresh_token/.test(u)) refresh++;
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) }); }
    if (m === "GET" && /\/storage\/v1\/object\//.test(u))
      return rota.fulfill({ status: 404, contentType: "application/json", body: '{"error":"not_found"}' });
    if (/\/storage\/v1\/object\/sign\//.test(u))
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ signedURL: "/object/sign/anexos/sumido.pdf?token=x" }) });
    if (m === "POST" && /\/storage\/v1\/object\//.test(u)) { uploads++;
      return uploads === 1 ? rota.fulfill({ status: 400, contentType: "application/json", body: '{"statusCode":"403","error":"Unauthorized","message":"jwt expired"}' })
        : rota.fulfill({ status: 200, contentType: "application/json", body: "{}" }); }
    if (m === "PATCH" && /\/rest\/v1\/casos/.test(u) && falharPatch)
      return rota.fulfill({ status: 500, contentType: "application/json", body: '{"message":"falha"}' });
    if (m !== "GET") return rota.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) });
  });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  // 21/04/2027 (quarta) é Tiradentes
  conf("EST-02 · 1 dia útil antes de 22/04/2027 é 20/04, como na tela de perícias",
    await p.evaluate(() => diasUteisAntes("2027-04-22", 1) === "2027-04-20" && uteisAntesPer("2027-04-22", 1) === "2027-04-20"));
  conf("EST-03 · o aviso que cai no feriado recua ao dia útil anterior", await p.evaluate(() => diaUtilAntes("2027-04-21") === "2027-04-20" && diaUtilAntes("2027-04-25") === "2027-04-23"));
  conf("EST-04 · o último dia útil é antes de hoje e útil", await p.evaluate(() => { const d = ultimoDiaUtil(); return d < hoje() && ehDiaUtil(d); }));
  conf("EST-04 · perProxUtil pula o feriado", await p.evaluate(() => perProxUtil("2027-04-20") === "2027-04-22"));
  conf("EST-16 · dataBR(null) devolve vazio", await p.evaluate(() => dataBR(null) === "" && dataBR("2026-12-04") === "04/12/2026"));
  falharPatch = true;
  const mov = await p.evaluate(async id => { const k = D.casoPorId.get(id), antes = k.mover_para;
    const outra = LISTAS_MOVER.map(([l]) => l).find(l => l !== listaDe(k));
    await moverCaso(id, outra); return { igual: k.mover_para === antes }; }, CASO1);
  conf("EST-06 · gravação recusada deixa o caso onde estava", mov.igual);
  falharPatch = false;
  conf("EST-09 · o upload com jwt vencido renova a sessão e tenta de novo",
    await p.evaluate(async () => { try { await subirArquivo("teste/x.txt", new Blob(["x"], { type: "text/plain" })); return true; } catch (e) { return false; } }) && uploads === 2 && refresh >= 1);
  conf("EST-08 · download com erro do Storage lança em vez de devolver o corpo",
    await p.evaluate(async () => { try { await baixarArquivo("sumido.pdf"); return false; } catch (e) { return /HTTP 404/.test(e.message); } }));
  conf("sem erro de página", erros.length === 0);
  console.log("=== F1050 · auditoria da tela ===");
  ok.forEach(([n, v]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n));
  if (erros.length) console.log(erros);
  const ruins = ok.filter(x => !x[1]).length;
  console.log(`${ok.length - ruins}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
