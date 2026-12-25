// F1475 (Paulo, 25.12: "as demais listas do crm devem seguir esse padrão"): no celular, legenda da Agenda, letras dos Clientes e
// pastilhas de qualquer tela numa linha só; Importante sem o selo fixo; a conta só quando o filtro esconde algo. Base: F1472 (Paulo, 25.12): no celular a lista INSS ganha espaço. A conta "mostrando X de Y" vai ao lado do título, "Só exigências"
// e as espécies ficam numa linha só, rolada de lado, o aviso dos sem prazo vai ao título da seção, e o título que gruda tem fundo.
// No computador nada muda.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const base = FIX.casos[0], cli0 = FIX.clientes.find(c => c.id === base.cliente_id);
const esp = ["B31", "B31", "B42", "B42", "B36", "B87", "B32", "B21", "B41", "B46", "B91"];
esp.forEach((e, i) => {
  const cid = `c147100${String(i).padStart(2, "0")}-0000-0000-0000-000000000001`;
  FIX.clientes.push({ ...cli0, id: cid, nome: `Cliente Teste ${i}`, cpf: `9991471${String(i).padStart(4, "0")}`, telefone: `55000000${String(10 + i)}` });
  FIX.casos.push({ ...base, id: `k147100${String(i).padStart(2, "0")}-0000-0000-0000-000000000001`, cliente_id: cid, especie: e,
    exigencia_prazo: i === 0 ? dia(10) : null, situacao_inss: i < 2 ? "Em exigência" : null, todo_task_id: null });
});
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ok = []; const conf = (n, v, x) => ok.push([n, !!v, x]); const erros = [];
  for (const [nome, vp, cel] of [["cel", { width: 390, height: 844 }, true]]) {
    const ctx = await nav.newContext({ viewport: vp });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    const p = await ctx.newPage(); p.on("pageerror", e => erros.push(nome + ": " + e.message));
    await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForTimeout(2500);
    if (cel) await p.evaluate(() => document.querySelector(".app").classList.add("celular"));
    const linha = sel => p.evaluate(sel => { const e = document.querySelector(sel); return e ? getComputedStyle(e).flexWrap + "/" + Math.round(e.getBoundingClientRect().height) : "ausente"; }, sel);
    await p.evaluate(() => irPara("clientes")); await p.waitForTimeout(700);
    const az = await linha("#conteudo-meio .cli-az"); conf("cel · letras dos Clientes numa linha", /^nowrap\/\d+$/.test(az) && +az.split("/")[1] < 50, az);
    await p.evaluate(() => irPara("agendaq")); await p.waitForTimeout(700);
    const lg = await linha("#conteudo-meio .cal-legenda"); conf("cel · legenda da Agenda numa linha", /^nowrap\/\d+$/.test(lg) && +lg.split("/")[1] < 50, lg);
    await p.evaluate(() => irPara("periciasaviso")); await p.waitForTimeout(700);
    const pf = await linha("#conteudo-meio .per5 .filtros"); conf("cel · pastilhas dos Avisos de perícia numa linha", /^nowrap/.test(pf), pf);
    await p.evaluate(() => irPara("importante")); await p.waitForTimeout(700);
    conf("cel · Importante sem o selo fixo da ordem", !(await p.$("#conteudo-meio .imp-ord")));
    await p.evaluate(() => { filtroColab = null; filtroEsp.clear(); irPara("fase:judicial"); }); await p.waitForTimeout(700);
    conf("cel · sem filtro que esconda caso, a conta não aparece", !(await p.$("#titulo-lista .filtro-conta")));
    await p.evaluate(() => { filtroEsp.add("B31"); irPara("fase:inss"); }); await p.waitForTimeout(700);
    conf("cel · com filtro, a conta segue ao lado do título", /mostrando \d+ de \d+/.test(await p.evaluate(() => (document.querySelector("#titulo-lista .filtro-conta")||{}).textContent||"")));
    await ctx.close();
  }
  await nav.close(); s.close();
  console.log("=== F1475 · demais listas no padrão ===");
  ok.forEach(([n, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n + (v ? "" : "  " + JSON.stringify(x))));
  console.log("erros de página: " + (erros.join(" | ") || "nenhum"));
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  process.exit(ok.every(x => x[1]) && !erros.length ? 0 : 1);
})();
