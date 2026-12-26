// F1482 · a baixa dada em outro aparelho: a ficha busca as tarefas de novo e o Meu Dia adota as mesmas (uma linha a menos)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const EU = "11111111-1111-1111-1111-111111111111", K = FIX.casos[0];
const tf = (id, txt) => ({ id, andamento_id: "an" + id, caso_id: K.id, colaborador_id: EU, lembrar_em: dia(0), concluida_em: null, titulo: null, todo_task_id: null, natureza: "compromisso" });
FIX.andamento_tarefas = [tf("a1"), tf("a2")];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const ok = []; const conf = (n, v, x) => ok.push([n, !!v, x]); const erros = [];
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1]; let corpo = FIX[t] || [];
    const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/); if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) }); });
  const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
  await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForTimeout(2500);
  const n = () => p.evaluate(id => itensAgenda(eu.id).filter(i => i.data === hoje() && i.tc && i.k.id === id).length, K.id);
  conf("antes: duas tarefas do caso no Meu Dia", (await n()) === 2, await n());
  FIX.andamento_tarefas[1].concluida_em = new Date().toISOString();   // a baixa dada em outro aparelho
  await p.evaluate(id => buscarFicha(D.casoPorId.get(id).cliente_id, id), K.id); await p.waitForTimeout(300);
  conf("a ficha busca de novo e o Meu Dia fica com uma", (await n()) === 1, await n());
  conf("sem erro de página", !erros.length, erros);
  ok.forEach(([t, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + t + (v || x === undefined ? "" : "  → " + JSON.stringify(x))));
  console.log("\n" + ok.filter(x => x[1]).length + "/" + ok.length + " passaram");
  await nav.close(); s.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
