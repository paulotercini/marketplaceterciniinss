// F1486 (Paulo, 25.12.2026): "o crm indica tarefas vencidas que não seguem as datas do to do" e os vencidos da lista INSS não
// constavam no Planejado. Regra única: a data e o vencido de cada caso são os mesmos em todas as listas, e todo vencido de
// qualquer lista está nas Vencidas do Planejado. A mora do INSS não tem aparência de vencida; a exigência fora do To Do fica
// escrita na linha. O teste falha se duas listas mostrarem data ou vencido diferentes para o mesmo caso.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const EU = FIX.colaboradores[0].id, base = FIX.casos[0], cli0 = FIX.clientes.find(c => c.id === base.cliente_id);
const id = (p, n) => `${p}148600${n}-0000-0000-0000-000000000001`;
const casos = {
  mora:  { especie: "B42", der: dia(-200) },
  exig:  { especie: "B42", der: dia(-60), exigencia_prazo: dia(-20), situacao_inss: "Em exigência" },
  todo:  { especie: "B41", der: dia(-30), prazo: dia(-5), todo_prazo: dia(-5), todo_task_id: "tt1" },
  tarefa:{ especie: "B31", der: dia(-30) },
};
Object.entries(casos).forEach(([nome, x], i) => {
  FIX.clientes.push({ ...cli0, id: id("c", i), nome: `Cliente Teste ${nome}`, cpf: `99914860${i}00`, telefone: `55000000${40 + i}` });
  FIX.casos.push({ ...base, id: id("k", i), cliente_id: id("c", i), importante: true, todo_task_id: null, ...x });
  FIX.atribuicoes.push({ caso_id: id("k", i), colaborador_id: EU });
});
FIX.andamento_tarefas = [{ id: "t14850", caso_id: id("k", 3), colaborador_id: EU, atribuido_por: EU, lembrar_em: dia(-3),
  titulo: null, natureza: "compromisso", concluida_em: null }];
const LISTAS = ["fase:inss", "planejado", "meudia", "minhas", "importante"];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ok = []; const conf = (n, v, x) => ok.push([n, !!v, x]); const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
  const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
  await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForTimeout(2500);
  conf("transição To Do ativa (a regra vale nela)", await p.evaluate(() => PZ_SO_TODO));
  // por lista: caso -> {data, venc, texto}
  const vistas = {};
  for (const v of LISTAS) {
    await p.evaluate(v => { filtroColab = null; filtroDia = null; irPara(v); }, v); await p.waitForTimeout(700);
    vistas[v] = await p.evaluate(() => {
      const m = {};
      document.querySelectorAll("#conteudo-meio li[data-casos]").forEach(li => {
        const d = li.querySelector(".pzc-dia"), k = li.dataset.casos;
        const data = d && !d.classList.contains("pzc-sem") ? (d.getAttribute("title") || "hoje") : "";
        (m[k] = m[k] || []).push({ data, venc: li.classList.contains("pzc-venc"), texto: li.textContent.replace(/\s+/g, " ") });
      });
      return m;
    });
  }
  const inss = vistas["fase:inss"], plan = vistas.planejado;
  const vencDe = (m, k) => (m[k] || []).filter(x => x.venc).map(x => x.data).sort();
  conf("mora do INSS sem aparência de vencida", (inss[id("k", 0)] || [{}]).every(x => !x.venc && !x.data), inss[id("k", 0)]);
  conf("exigência fora do To Do sem data vermelha", (inss[id("k", 1)] || [{}]).every(x => !x.venc), inss[id("k", 1)]);
  conf("exigência fora do To Do continua escrita na linha", (inss[id("k", 1)] || []).some(x => /Exigência venceu em/.test(x.texto)), inss[id("k", 1)]);
  conf("To Do vencido: vencido na lista INSS", vencDe(inss, id("k", 2)).length === 1, inss[id("k", 2)]);
  conf("tarefa de retorno vencida: vencida na lista INSS", vencDe(inss, id("k", 3)).length === 1, inss[id("k", 3)]);
  // a regra entre listas: todo vencido de qualquer lista está no Planejado com a mesma data; a mesma data em toda lista
  for (const v of LISTAS) for (const k of Object.keys(vistas[v])) {
    if (!Object.values(casos).length || !k.includes("148600")) continue;
    const vs = vencDe(vistas[v], k), vp = vencDe(plan, k);
    conf(`${v} · ${k.slice(0, 9)}: vencido também no Planejado, mesma data`, vs.every(d => vp.includes(d)), { lista: vs, planejado: vp });
    if (v !== "planejado" && v !== "meudia") {
      const datas = vistas[v][k].map(x => x.data).filter(Boolean), di = (inss[k] || []).map(x => x.data).filter(Boolean);
      if (inss[k]) conf(`${v} · ${k.slice(0, 9)}: mesma data da lista INSS`, JSON.stringify(datas) === JSON.stringify(di), { lista: datas, inss: di });
    }
  }
  await ctx.close(); await nav.close(); s.close();
  console.log("=== F1486 · uma regra de data e de vencida em todas as listas ===");
  ok.forEach(([n, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n + (v ? "" : "  " + JSON.stringify(x))));
  console.log("erros de página: " + (erros.join(" | ") || "nenhum"));
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  process.exit(ok.every(x => x[1]) && !erros.length ? 0 : 1);
})();
