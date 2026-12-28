// F1516 (Paulo, 28.12.2026, "O botão de concluir deve ir para o canto superior direito"): no painel da tarefa pessoal, Concluir no cartão do título, à direita.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const eu = FIX.colaboradores[0], colega = { ...eu, id: "c1484000-0000-0000-0000-000000000002", nome: "Colega Teste", inicial: "C", auth_id: null, papel: "colaborador" };
FIX.colaboradores.push(colega);
const T = (id, titulo, prazo, o = {}) => ({ id, titulo, prazo, concluida: false, concluida_em: null, particular_de: eu.id, importante: false, anotacoes: [], anotacoes_todo: [], lista: null, repetir: null, passada_por: [], ...o });
FIX.tarefas = [
  T("t1", "Renovar o certificado digital", dia(-3), { lista: "🏢 Escritório" }),
  T("t2", "Conferir as publicações da OAB", dia(0), { lista: "Rotina", repetir: { n: 1, un: "u" }, anotacoes: [{ em: dia(-1) + "T13:10:00-03:00", autor_id: eu.id, texto: "Nenhuma publicação nova." }] }),
  T("t3", "Ligar para a contadora sobre a guia do mês", dia(0), { lista: "Bancos", importante: true }),
  T("t4", "Pagar a mensalidade do sistema de cálculo", dia(5), { lista: "Bancos", repetir: { n: 1, un: "m", dia: 30 } }),
  T("t5", "Revisar o texto do informativo", dia(20), { lista: "Escrita" }),
  T("t6", "Organizar o armário de processos antigos", dia(4), { lista: "🏢 Escritório", particular_de: colega.id, passada_por: [eu.id] }),
  T("t7", "Comprar um arquivo novo", null, { lista: "🏢 Escritório" }),
  T("t8", "Trocar a lâmpada", dia(-9), { concluida: true, concluida_em: dia(-2) + "T12:00:00-03:00" }),
];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ok = [], erros = [], conf = (n, v, x) => ok.push([n, !!v, x]);
  for (const cel of [false, true]) {
    const grav = [], ctx = await nav.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, deviceScaleFactor: 2, isMobile: cel, hasTouch: cel });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_painel_cli", "1"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = decodeURIComponent(q.url());
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
      if (q.method() !== "GET") { const c = JSON.parse(q.postData() || "{}"); if (t === "tarefas") grav.push([q.method(), (u.match(/id=eq\.(\w+)/) || [])[1], c]);
        return q.method() === "POST" && t === "tarefas" ? rota.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify([T("nova", c.titulo, c.prazo, c)]) }) : rota.fulfill({ status: 204, body: "" }); }
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    await ctx.route(/fonts\./, r => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
    await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0); await p.waitForTimeout(800);
    await p.evaluate(() => irPara("particulares")); await p.waitForTimeout(400);
    const grupos = () => p.evaluate(() => [...document.querySelectorAll(".mtf-h,.mtf-f > summary")].map(h => h.firstChild.textContent + " " + h.querySelector("em").textContent).join("|"));
    const abre = async id => { await p.evaluate(id => document.querySelector(`.mtf-l[data-tarefa="${id}"]`).click(), id); await p.waitForSelector("#pcli .pcl-nome"); await p.waitForTimeout(150); };
    const n = cel ? "cel · " : "pc · ", toca = async sel => { await p.evaluate(sel => document.querySelector(sel).click(), sel); await p.waitForTimeout(250); };
    await abre("t3");
    const m = await p.evaluate(() => { const b = document.querySelector('#pcli [data-pc="concluir"]'), cab = document.querySelector("#pcli .pcl-cab"), x = document.querySelector("#pcli .pcl-x");
      if (!b || !cab) return null; const rb = b.getBoundingClientRect(), rc = cab.getBoundingClientRect(), rx = x.getBoundingClientRect();
      return { noCab: cab.contains(b), dir: rc.right - rb.right, alto: rb.top - rc.top, sobreX: !(rb.bottom <= rx.top || rb.top >= rx.bottom || rb.right <= rx.left || rb.left >= rx.right),
        noPrazo: [...document.querySelectorAll("#pcli .pcl-cx")].some(c => c.querySelector("h3")?.textContent.startsWith("Prazo") && c.querySelector(".pcl-concluir")) }; });
    conf(n + "Concluir no cartão do título, no canto superior direito", m && m.noCab && m.dir < 24 && m.alto < 24 && !m.sobreX && !m.noPrazo, m);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/f1516-${cel ? "cel" : "pc"}.png` });
    await toca('#pcli [data-pc="concluir"]'); await p.waitForTimeout(400);
    const c = grav.at(-1) || [0, 0, {}]; conf(n + "o Concluir do canto conclui a tarefa", c[1] === "t3" && c[2].concluida === true, c);
    await ctx.close();
  }
  await nav.close(); s.close();
  console.log("=== F1516 · Concluir no canto superior direito ===");
  ok.forEach(([n, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n + (v ? "" : "  " + JSON.stringify(x))));
  console.log("erros de página: " + (erros.join(" | ") || "nenhum"));
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  process.exit(ok.every(x => x[1]) && !erros.length ? 0 : 1);
})();
