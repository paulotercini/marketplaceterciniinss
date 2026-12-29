// F1540 (Paulo, 28.12.2026): "concluí a tarefa da cliente. O problema é que a aba da esquerda não atualiza". Com a ficha aberta,
// a gravação repinta a ficha (abrirFicha do mesmo cliente ou repintarFicha na mesma tela) e a lista ao lado acompanha.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const EU = FIX.colaboradores[0].id, base = FIX.casos[0], cli0 = FIX.clientes.find(c => c.id === base.cliente_id);
const id = (p, n) => `${p}154000${n}-0000-0000-0000-000000000001`;
["Alfa", "Beta"].forEach((nome, i) => {
  FIX.clientes.push({ ...cli0, id: id("c", i), nome: `Cliente Teste ${nome}`, cpf: `99915400${i}00`, telefone: `55000000${50 + i}` });
  FIX.casos.push({ ...base, id: id("k", i), cliente_id: id("c", i), especie: "B41", der: dia(-30), prazo: dia(-5 - i), todo_prazo: dia(-5 - i), todo_task_id: "tt" + i });
  FIX.atribuicoes.push({ caso_id: id("k", i), colaborador_id: EU });
});
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ok = [], erros = [], conf = (n, v, x) => ok.push([n, !!v, x]);
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
  const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
  await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0); await p.waitForTimeout(800);
  await p.evaluate(() => { visao = "planejado"; render(); }); await p.waitForTimeout(300);
  const naLista = nome => p.evaluate(n => document.querySelector(".meio").innerText.includes(n), nome);
  conf("antes: os dois vencidos na lista", await naLista("Cliente Teste Alfa") && await naLista("Cliente Teste Beta"));
  const adia = (i, via) => p.evaluate(([k, c, d, via]) => { const x = D.casoPorId.get(k); x.prazo = d; x.todo_prazo = d;
    if (via === "abrir") return abrirFicha(c); repintarFicha(); }, [id("k", i), id("c", i), null, via]);
  await p.evaluate(c => abrirFicha(c), id("c", 0)); await p.waitForTimeout(600);
  await p.evaluate(() => { document.querySelector(".meio").scrollTop = 40; });
  await adia(0, "abrir"); await p.waitForTimeout(600);
  conf("gravar com a ficha aberta (abrirFicha do mesmo cliente) tira a linha da lista ao lado", !await naLista("Cliente Teste Alfa") && await naLista("Cliente Teste Beta"));
  conf("a ficha continua aberta", await p.evaluate(c => clienteAberto === c && !!document.querySelector("#detalhe").innerText.trim(), id("c", 0)));
  await p.evaluate(c => abrirFicha(c), id("c", 1)); await p.waitForTimeout(600);
  await p.evaluate(() => repintarFicha()); await adia(1, "repintar"); await p.waitForTimeout(400);
  conf("repintar na mesma tela também atualiza a lista", !await naLista("Cliente Teste Beta"));
  await nav.close(); s.close();
  console.log("=== F1540 · a lista ao lado acompanha a ficha ===");
  ok.forEach(([n, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n + (v ? "" : "  " + JSON.stringify(x))));
  console.log("erros de página: " + (erros.join(" | ") || "nenhum"));
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  process.exit(ok.every(x => x[1]) && !erros.length ? 0 : 1);
})();
