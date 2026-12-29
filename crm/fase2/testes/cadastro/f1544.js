// F1544 · o filtro por pessoa das listas: o caso entra pelo que a linha pode mostrar, a linha mostra o item dessa pessoa e a ordem segue a data da linha
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const MARCOS = "22222222-2222-2222-2222-222222222222";
const EU = FIX.colaboradores[0].id, K = FIX.casos[0];
FIX.colaboradores = [...FIX.colaboradores, { id: MARCOS, auth_id: null, nome: "Marcos Teste", inicial: "M", cor: "#3a7d44", papel: "colab", ativo: true, cargo: "advogado", setor: null }];
FIX.atribuicoes = [{ caso_id: K.id, colaborador_id: EU }, { caso_id: K.id, colaborador_id: MARCOS }];
const tq = (id, col, d) => ({ id, caso_id: K.id, colaborador_id: col, atribuido_por: EU, lembrar_em: d, natureza: "compromisso", andamento_id: null, titulo: null, todo_task_id: null, concluida_em: null, criado_em: "2026-12-27T12:00:00Z" });
FIX.andamento_tarefas = [tq("e0000000-0000-0000-0000-000000001544", MARCOS, dia(6))];
// a avaliação social de fevereiro cobra de todos os atribuídos do caso, mas não é item do To Do
FIX.eventos = [...(FIX.eventos || []), { id: "e1544000-0000-0000-0000-000000000001", caso_id: K.id, cliente_id: K.cliente_id, tipo: "Avaliação social", data_hora: dia(36) + "T15:00:00+00:00", status: "agendada", local: null }];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
  const ok = []; const conf = (n, v, x) => ok.push([n, !!v, x]); const erros = [];
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
  const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
  await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForTimeout(2500);
  const r = await p.evaluate(m => { const k = ativos()[0]; return { so: PZ_SO_TODO, eu: ehDaListaDe(k, eu.id), outro: ehDaListaDe(k, m) }; }, MARCOS);
  conf("tarefa do colega e perícia de todos: o caso sai das minhas", !r.so || r.eu === false, r);
  conf("e fica nas do colega", r.outro === true, r);
  // com uma tarefa minha mais tarde, o caso volta às minhas e a linha mostra a MINHA data, não a do colega
  const r2 = await p.evaluate(([m, d6, d9]) => { const k = ativos()[0];
    D.tarefasPorCaso.set(k.id, [...D.tarefasPorCaso.get(k.id), { id: "e0000000-0000-0000-0000-000000009544", caso_id: k.id, colaborador_id: eu.id, atribuido_por: eu.id, lembrar_em: d9, natureza: "compromisso", titulo: null, concluida_em: null }]);
    _agPorCaso = null; filtroColab = eu.id; visao = "fase:prazo";
    return { eu: ehDaListaDe(k, eu.id), dEu: itemDaLista(null, k).data, dTodos: (agendaPorCaso().get(k.id) || {}).data, dCol: (agendaPorCaso(m).get(k.id) || {}).data, d6, d9 }; }, [MARCOS, dia(6), dia(9)]);
  conf("com tarefa minha, o caso volta às minhas", r2.eu === true, r2);
  conf("filtrada em mim, a linha mostra a minha data", r2.dEu === r2.d9, r2);
  conf("sem filtro, a data mais cedo; no colega, a dele", r2.dTodos === r2.d6 && r2.dCol === r2.d6, r2);
  // a ordem segue a data que a linha mostra
  const r3 = await p.evaluate(() => { filtroColab = null; const ks = ativos().slice(0, 2);
    return ks.length < 2 ? null : grupoClientes(ks, null).map(([c, kk]) => dataQueCobra(kk, null)); });
  conf("ordem crescente pela data da linha", !r3 || r3.every((d, i) => !i || r3[i - 1] <= d), r3);
  conf("sem erro de página", !erros.length, erros);
  ok.forEach(([t, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + t + (v || x === undefined ? "" : "  → " + JSON.stringify(x))));
  console.log("\n" + ok.filter(x => x[1]).length + "/" + ok.length + " passaram");
  await nav.close(); s.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
