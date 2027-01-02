// F1532 (Paulo, 28.12.2026): Insumos do escritório. Falta cria a compra como tarefa de quem compra; Comprado conclui a tarefa.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const hoje = new Date().toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
const eu = FIX.colaboradores[0], colega = { ...eu, id: "c1532000-0000-0000-0000-000000000002", nome: "Colega Teste", inicial: "C", auth_id: null, papel: "colaborador" };
FIX.colaboradores.push(colega);
FIX.tarefas = [...(FIX.tarefas || []), { id: "tc1", titulo: "Comprar Café", prazo: hoje, concluida: false, concluida_em: null, particular_de: colega.id, passada_por: [eu.id], lista: "🛒 Insumos", anotacoes: [], anotacoes_todo: [] }];
FIX.insumos = [
  { id: "i1", nome: "Café", local: "Copa", quantidade: "2 pacotes", responsavel_id: colega.id, situacao: "falta", tarefa_id: "tc1", faltou_em: hoje + "T12:00:00-03:00", excluido_em: null },
  { id: "i2", nome: "Papel A4", local: "Papelaria", quantidade: null, responsavel_id: colega.id, situacao: "ok", tarefa_id: null, excluido_em: null },
];
FIX.insumos_mov = [{ id: "m1", insumo_id: "i1", tipo: "falta", por: eu.id, em: hoje + "T12:00:00-03:00" }];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ok = [], erros = [], conf = (n, v, x) => ok.push([n, !!v, x]);
  for (const cel of [false, true]) {
    const grav = [], ctx = await nav.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, deviceScaleFactor: 1, isMobile: cel, hasTouch: cel });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    let n = 0;
    const itens = JSON.parse(JSON.stringify(FIX.insumos));   // o banco guarda o que a tela grava: a releitura depois do Comprado devolvia os itens do começo
    await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = decodeURIComponent(q.url());
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
      if (q.method() !== "GET") { const c = JSON.parse(q.postData() || "{}"); grav.push([q.method(), t, (u.match(/id=eq\.([\w-]+)/) || [])[1], c]);
        const alvo = (u.match(/id=eq\.([\w-]+)/) || [])[1];
        if (q.method() === "PATCH" && t === "insumos") Object.assign(itens.find(i => i.id === alvo) || {}, c);
        if (q.method() === "PATCH" && t === "tarefas" && c.concluida) Object.assign(itens.find(i => i.tarefa_id === alvo) || {}, { situacao: "ok", tarefa_id: null });   // gatilho insumo_da_tarefa
        if (q.method() === "POST" && ["tarefas", "insumos"].includes(t)) { const novo = { id: t + "-novo" + (++n), excluido_em: null, situacao: "ok", concluida: false, anotacoes: [], ...c };
          if (t === "insumos") itens.push(novo); return rota.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify([novo]) }); }
        return rota.fulfill({ status: 204, body: "" }); }
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(t === "insumos" ? itens : FIX[t] || []) }); });
    await ctx.route(/fonts\./, r => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
    await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0); await p.waitForTimeout(800);
    const pre = cel ? "cel · " : "pc · ";
    conf(pre + "Insumos no menu com o número do que falta", await p.evaluate(() => { const el = document.querySelector('.lista-item[data-v="insumos"]'); return el && /1/.test(el.textContent); }));
    await p.evaluate(() => irPara("insumos")); await p.waitForTimeout(500);
    const grupos = () => p.evaluate(() => [...document.querySelectorAll("#conteudo-meio .mtf-h")].map(h => h.firstChild.textContent + " " + h.querySelector("em").textContent).join("|"));
    conf(pre + "Faltam e Em estoque", (await grupos()) === "Faltam 1|Em estoque 1", await grupos());
    conf(pre + "a linha diz onde fica, quanto e com quem", await p.evaluate(() => document.querySelector('[data-ins="i1"] small').textContent), await p.evaluate(() => document.querySelector('[data-ins="i1"] small').textContent));
    conf(pre + "sem rolagem lateral", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/insumos-${cel ? "cel" : "pc"}.png` });
    // Falta no Papel A4: a compra vai a quem está escolhido em "Quem compra"
    await p.selectOption("#ins-quem", colega.id);
    await p.click('[data-ins-falta="i2"]'); await p.waitForTimeout(300);
    const tf = grav.find(g => g[0] === "POST" && g[1] === "tarefas");
    conf(pre + "Falta cria a tarefa de quem compra, na lista Insumos, com data de hoje", tf && tf[3].particular_de === colega.id && tf[3].lista === "🛒 Insumos" && tf[3].prazo === hoje && tf[3].passada_por[0] === eu.id && /Papel A4/.test(tf[3].titulo), JSON.stringify(tf && tf[3]));
    conf(pre + "o item passa a faltar, com o histórico", grav.some(g => g[1] === "insumos" && g[0] === "PATCH" && g[3].situacao === "falta") && grav.some(g => g[1] === "insumos_mov" && g[3].tipo === "falta"));
    conf(pre + "Faltam 2", (await grupos()) === "Faltam 2", await grupos());
    // item novo escrito e Enter: nasce já em falta
    await p.fill("#ins-novo", "Copos descartáveis"); await p.press("#ins-novo", "Enter"); await p.waitForTimeout(400);
    conf(pre + "Enter inclui o item novo em falta", grav.some(g => g[0] === "POST" && g[1] === "insumos" && g[3].nome === "Copos descartáveis") && (await grupos()) === "Faltam 3", await grupos());
    // busca filtra
    await p.fill("#ins-novo", "caf"); await p.waitForTimeout(200);
    conf(pre + "a busca filtra a lista", (await grupos()) === "Faltam 1", await grupos());
    await p.fill("#ins-novo", ""); await p.waitForTimeout(200);
    // Comprado no Café conclui a tarefa
    await p.click('[data-ins-ok="i1"]'); await p.waitForTimeout(300);
    conf(pre + "Comprado conclui a tarefa da compra", grav.some(g => g[0] === "PATCH" && g[1] === "tarefas" && g[2] === "tc1" && g[3].concluida === true));
    conf(pre + "Café volta ao estoque", (await grupos()) === "Faltam 2|Em estoque 1", await grupos());
    await ctx.close();
  }
  await nav.close(); s.close();
  for (const [n, v, x] of ok) console.log((v ? "PASSOU  " : "FALHOU  ") + n + (v || x === undefined ? "" : "  → " + x));
  if (erros.length) console.log("FALHOU  erros na página: " + erros.join(" | "));
  process.exit(ok.every(o => o[1]) && !erros.length ? 0 : 1);
})();
