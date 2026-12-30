// F1606 (Paulo, 30.12.2026): lista de contato. Conferir, corrigir e aprovar a mensagem de cada pendência; envio com chave própria.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const cli = FIX.clientes[0], caso = { ...FIX.casos[0], id: "f1606000-0000-4000-8000-0000000000d9", cliente_id: cli.id, prazo: "2027-01-12", encerrado_em: null, excluido: null, fase: "escritorio" };
FIX.casos.push(caso);
const ficha = (id, x) => ({ id, dia: "2027-01-12", cliente_id: cli.id, caso_id: null, tratamento: "contatar_cliente", para_nome: "Cliente", para_relacao: "proprio", para_fone: "5500000000001", mensagem: "Bom dia, Cliente. Falta o relatório.", estado: "preparada", ficha: { beneficio: "BPC", situacao: "Aguarda documento", pendencias: [{ item: "Relatório médico", estado: "falta", substituto: "receita" }] }, ...x });
FIX.contato_pendencias = [ficha("p1"), ficha("p2", { para_fone: null }), ficha("p3", { junto_de: "p1" }), ficha("p4", { tratamento: "escritorio", mensagem: null }), ficha("p5", { estado: "respondida", retorno: "leva dia 20" })];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ok = [], erros = [], conf = (n, v, x) => ok.push([n, !!v, x]);
  for (const cel of [false, true]) {
    const grav = [], ctx = await nav.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, deviceScaleFactor: 1, isMobile: cel, hasTouch: cel });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = decodeURIComponent(q.url());
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      const t = (u.match(/\/rest\/v1\/((?:rpc\/)?[a-z_]+)/) || [])[1];
      if (q.method() !== "GET") { grav.push([q.method(), t, JSON.parse(q.postData() || "{}")]);
        return rota.fulfill({ status: 200, contentType: "application/json", body: t === "rpc/contato_decidir" ? "1" : t === "rpc/contato_envio" ? "true" : "[]" }); }
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    await ctx.route(/fonts\./, r => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
    await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0); await p.waitForTimeout(800);
    const pre = cel ? "cel · " : "pc · ";
    await p.evaluate(() => irPara("contatar")); await p.waitForSelector(".ct-lin");
    const grupos = await p.evaluate(() => [...document.querySelectorAll("#conteudo-meio .mtf-h")].map(h => h.firstChild.textContent + " " + h.querySelector("em").textContent).join("|"));
    conf(pre + "grupos, com o caso novo sem ficha", grupos === "Sem ficha 1|Respondidas 1|A aprovar 3|Providência do escritório 1", grupos);
    conf(pre + "envio desligado", await p.evaluate(() => /desligado/.test(document.getElementById("sub-lista").textContent)));
    conf(pre + "sem telefone e ficha junta não entram na aprovação", (await p.textContent("#ct-aprovar")) === "Aprovar 1", await p.textContent("#ct-aprovar"));
    await p.click('[data-ct="p1"] summary'); await p.fill('[data-ct-msg="p1"]', "Bom dia, Cliente. Texto conferido.");
    conf(pre + "sem rolagem lateral", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/contatos-${cel ? "cel" : "pc"}.png` });
    await p.click('[data-ct-id="p1"][data-ct-para="aprovada"]'); await p.waitForTimeout(400);
    const i = grav.findIndex(g => g[1] === "contato_pendencias"), j = grav.findIndex(g => g[1] === "rpc/contato_decidir");
    conf(pre + "Aprovar grava antes o texto digitado", i >= 0 && i < j && grav[i][2].mensagem === "Bom dia, Cliente. Texto conferido." && grav[j][2].p_estado === "aprovada", JSON.stringify(grav));
    await p.evaluate(() => { confirmar = async () => true; }); await p.click("#ct-envio"); await p.waitForTimeout(300);
    conf(pre + "Ligar envio", grav.some(g => g[1] === "rpc/contato_envio" && g[2].p_ligar === true) && await p.evaluate(() => /envio ligado/.test(document.getElementById("sub-lista").textContent)));
    await ctx.close();
  }
  await nav.close(); s.close();
  for (const [n, v, x] of ok) console.log((v ? "PASSOU  " : "FALHOU  ") + n + (v || x === undefined ? "" : "  → " + x));
  if (erros.length) console.log("FALHOU  erros na página: " + erros.join(" | "));
  process.exit(ok.every(o => o[1]) && !erros.length ? 0 : 1);
})();
