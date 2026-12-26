// F1496 · tela "Casos sem tarefa no To Do": sugestão por caso (fundir, encerrar, criar), bloqueio do Encerrar e o pedido ao To Do
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, CLI_CHEIO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const base = FIX.casos[0];
const caso = (id, o) => ({ ...base, id, protocolos: [], todo_task_id: null, origem_lista: null, criado_em: "2026-10-01T12:00:00Z", ...o });
FIX.casos = [
  caso(base.id, {}),                                                                                   // sem tarefa, repete o de baixo
  caso("b0000000-0000-0000-0000-000000000002", { fase: "judicial", todo_task_id: "T1", origem_lista: "👪 Judicial" }),
  caso("b0000000-0000-0000-0000-000000000003", { beneficio: "Pensão por morte", titulo: "Pensão por morte", situacao_inss: "Concluído" }),
  caso("b0000000-0000-0000-0000-000000000004", { beneficio: "Salário-maternidade", titulo: "Salário-maternidade", situacao_inss: "Concluído", prazo: dia(5) }),
];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
  const ok = []; const conf = (n, v, x) => ok.push([n, !!v, x]); const erros = [], patches = [];
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (q.method() === "PATCH") patches.push([u, q.postData()]);
    if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1]; let corpo = FIX[t] || [];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) }); });
  const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
  await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForTimeout(2500);
  const gs = await p.evaluate(() => casosSemTodo().map(g => ({ cli: g.c.id, l: g.linhas.map(l => [l.k.id.slice(-1), l.acao, l.par && l.par.id.slice(-1), l.bl]) })));
  const l = id => (gs[0] || { l: [] }).l.find(x => x[0] === id) || [];
  conf("um cliente, três casos sem tarefa", gs.length === 1 && gs[0].cli === CLI_CHEIO && gs[0].l.length === 3, gs);
  conf("o que repete o benefício do caso com tarefa: fundir nele", l("1")[1] === "fundir" && l("1")[2] === "2", l("1"));
  conf("concluído no INSS sem pendência: encerrar", l("3")[1] === "encerrar", l("3"));
  conf("concluído com prazo pela frente: não encerrar, criar", l("4")[1] === "criar" && l("4")[3].includes("prazo"), l("4"));
  await p.evaluate(() => irPara("semtodo")); await p.waitForTimeout(300);
  conf("a tela abre com os botões", await p.locator("#conteudo-meio .st-lin").count() === 3, await p.locator("#conteudo-meio .st-lin").count());
  conf("Encerrar desligado no caso com prazo", await p.locator('#conteudo-meio .st-lin').nth(2).locator("button[disabled]").count() === 1);
  p.on("dialog", d => d.accept());
  await p.evaluate(() => { window.confirmar = async () => true; });
  await p.evaluate(id => semTodoCriar(id), "b0000000-0000-0000-0000-000000000004"); await p.waitForTimeout(300);
  const pc = patches.find(x => /criar_todo/.test(x[1] || ""));
  conf("Criar no To Do grava o pedido na lista da fase", pc && JSON.parse(pc[1]).criar_todo.lista === "🌻 INSS", patches);
  conf("a linha passa a aguardar o To Do", /Aguardando o To Do/.test(await p.locator("#conteudo-meio").innerText()));
  conf("o menu da conta mostra a contagem", (await p.evaluate(() => contaSemTodo())) === 3);
  conf("sem erro de página", !erros.length, erros);
  ok.forEach(([t, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + t + (v || x === undefined ? "" : "  → " + JSON.stringify(x))));
  console.log("\n" + ok.filter(x => x[1]).length + "/" + ok.length + " passaram");
  await nav.close(); s.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
