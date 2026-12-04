// F1060 · o movimento "Perícia marcada" com data agenda a perícia (POST em eventos, como o 📌), sem o lembrete do dia;
// já agendada não duplica o evento; data passada fica só com o lembrete de antes
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
let escritas = [], seq = 0;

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
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (m === "POST") { const b = rota.request().postData() || "{}"; escritas.push({ u, m, b });
      return rota.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify([{ id: "00000000-0000-4000-8000-" + String(++seq).padStart(12, "0"), ...JSON.parse(b) }]) }); }
    if (m !== "GET") { escritas.push({ u, m, b: rota.request().postData() }); return rota.fulfill({ status: 200, contentType: "application/json", body: "[]" }); }
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) });
  });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  // #app.logado aparece antes de a carga montar os índices (D.casoPorId): espera a carga
  await p.waitForFunction(() => typeof D !== "undefined" && D.casoPorId && D.tarefasPorCaso, null, { timeout: 15000 });
  const caso = FIX.casos[0].id;
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  const registrar = async (data, det) => {
    escritas = [];
    await p.evaluate(c => movimentou(c), caso);
    await p.waitForSelector("#mov-data");
    await p.fill("#mov-data", data); await p.fill("#mov-txt", det);
    const i = await p.evaluate(c => movOps(D.casoPorId.get(c)).findIndex(o => o[0] === "Perícia marcada"), caso);
    await p.evaluate(([c, i]) => registrarMovimento(c, i), [caso, i]);
    await p.waitForTimeout(300);
  };
  const posts = re => escritas.filter(w => re.test(w.u));
  const lembreteDoDia = d => posts(/andamento_tarefas/).some(w => JSON.parse(w.b).natureza === "lembrete" && JSON.parse(w.b).lembrar_em === d);

  await registrar("2027-03-10", "às 14:30 na APS Centro");
  const ev = posts(/\/eventos/).map(w => JSON.parse(w.b));
  conf("perícia marcada com data faz POST em eventos", ev.length === 1 && ev[0].caso_id === caso && ev[0].tipo === "Perícia" && ev[0].status === "agendada");
  conf("com a data e a hora do detalhe", ev[0] && ev[0].data_hora === "2027-03-10T14:30:00-03:00");
  conf("os avisos do agendamento respondem à anotação do movimento", posts(/\/andamentos/).filter(w => JSON.parse(w.b).responde_a).length === 2);
  conf("sem o lembrete do dia (o evento já marca o dia)", !lembreteDoDia("2027-03-10"));

  await registrar("2027-03-10", "");
  conf("a mesma data de novo não duplica o evento", posts(/\/eventos/).length === 0 && !lembreteDoDia("2027-03-10"));

  await registrar("2020-01-10", "");
  conf("data passada: sem evento, fica o lembrete de sempre", posts(/\/eventos/).length === 0 && lembreteDoDia("2020-01-10"));

  // Desfazer: o evento, os avisos e as tarefas deles saem do banco e da memória
  const nT = await p.evaluate(c => (D.tarefasPorCaso.get(c) || []).length, caso);
  await registrar("2027-04-12", "às 9:00");
  const evId = await p.evaluate(() => (D.eventos.find(e => e.data_hora.startsWith("2027-04-12")) || {}).id);
  const tIds = await p.evaluate(([c, n]) => (D.tarefasPorCaso.get(c) || []).slice(n).map(t => t.id), [caso, nT]);
  await p.evaluate(() => desfazerAgora()); await p.waitForTimeout(300);
  const del = escritas.filter(w => w.m === "DELETE").map(w => decodeURIComponent(w.u));
  conf("Desfazer apaga o evento e os avisos do agendamento", evId && del.some(u => u.includes(`eventos?id=eq.${evId}`)) && del.some(u => /andamentos\?responde_a=eq\./.test(u)));
  conf("e tira da memória o evento e as tarefas do aviso e da véspera", await p.evaluate(([c, e, ts]) =>
    !D.eventos.some(x => x.id === e) && !(D.tarefasPorCaso.get(c) || []).some(t => ts.includes(t.id)), [caso, evId, tIds]) && tIds.length >= 2);
  conf("sem erro de página", erros.length === 0);
  console.log("=== F1060 · perícia pelo movimento ===");
  ok.forEach(([n, v]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n));
  if (erros.length) console.log(erros);
  const ruins = ok.filter(x => !x[1]).length;
  console.log(`${ok.length - ruins}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
