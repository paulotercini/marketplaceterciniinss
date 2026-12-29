// F1553 · com a janela abrindo hoje e uma tarefa aberta do caso remarcada até a véspera da DCB, o lembrete da prorrogação vai à véspera
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, CLI_CHEIO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co", K = FIX.casos[0].id;
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const br = iso => iso.split("-").reverse().join("/");
Object.assign(FIX.casos[0], { titulo: "Auxílio por incapacidade temporária", beneficio: "Auxílio por incapacidade temporária", especie: "B31", nb: "1112223334", dib: dia(-90), dcb: dia(10), dcb_prorrogar_em: dia(-1) });
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  const ok = []; const conf = (t, v, x) => ok.push([t, !!v, x]); const erros = [], patches = [];
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (q.method() === "PATCH") patches.push(q.postData());
    if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
  const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
  await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForTimeout(2500);
  let abrir = async () => { await p.evaluate(([c, k]) => { abrirFicha(c).then(() => { casoSel = k; abaAtiva = 2; repintarFicha(); }); }, [CLI_CHEIO, K]); await p.waitForTimeout(1200); };
  const cor = sel => p.evaluate(x => { const e = [...document.querySelectorAll(x)].find(y => y.offsetHeight); return e && getComputedStyle(e).color; }, sel);
  const muda = c => (Object.assign(FIX.casos[0], c), p.evaluate(([k, x]) => Object.assign(D.casoPorId.get(k), x), [K, c]));
  const linha = () => p.evaluate(k => { const e = document.querySelector(`[data-tq="dcb-${k}"]`); return e && e.offsetHeight ? e.innerText.replace(/\s+/g, " ") + (e.classList.contains("pzc-c-fatal") ? " [fatal]" : "") : null; }, K);
  const VERM = await p.evaluate(() => { const e = document.createElement("i"); e.style.color = "var(--vermelho)"; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; });

  const agenda = () => p.evaluate(k => itensAgenda(null).filter(i => i.k && i.k.id === k && i.lembDcb).map(i => ({ d: i.data, hoje: contaNoDia(i, hoje()) })), K);
  const hoje0 = await p.evaluate(() => hoje());
  await muda({ dcb_prorrogar_em: hoje0 });
  let a = await agenda();
  conf("sem tarefa, a janela que abre hoje é de hoje", a.length === 1 && a[0].d === hoje0 && a[0].hoje, a);
  // a tarefa do caso remarcada para dois dias antes da DCB
  // a ficha remonta a base: a tarefa volta a cada passo
  const poeTf = (fim = null) => p.evaluate(([k, d, f]) => { const l = (D.tarefasPorCaso.get(k) || []).filter(t => t.id !== "tc-f1553"); l.push({ id: "tc-f1553", caso_id: k, lembrar_em: d, natureza: "compromisso", concluida_em: f }); D.tarefasPorCaso.set(k, l); }, [K, dia(8), fim]);
  const _abrir = abrir; abrir = async () => { await _abrir(); await poeTf(); await p.evaluate(() => repintarFicha()); await p.waitForTimeout(600); };
  await poeTf();
  a = await agenda();
  conf("com a tarefa remarcada, o lembrete sai de hoje e vai à véspera da DCB", a.length === 1 && a[0].d === dia(9) && !a[0].hoje, a);
  await abrir(); const l = await linha();
  conf("o cartão traz a véspera, como prazo fatal", l && l.startsWith(dia(9).slice(8)) && /\[fatal\]/.test(l), l);
  await poeTf(); const lemb = await p.evaluate(() => { abaAtiva = 5; repintarFicha(); return new Promise(r => setTimeout(() => r((document.querySelector("#pz-cli") || {}).innerText || ""), 600)); });
  conf("nos Lembretes da ficha, Pedir a prorrogação com a véspera", /Pedir a prorroga/i.test(lemb) && lemb.includes(br(dia(9)).slice(0, 5)), lemb.slice(0, 300));
  // concluída a tarefa, o lembrete volta a hoje
  await poeTf(new Date().toISOString());
  a = await agenda();
  conf("concluída a tarefa, o lembrete volta a hoje", a.length === 1 && a[0].d === hoje0, a);
  conf("sem erro de página", !erros.length, erros);
  ok.forEach(([t, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + t + (v || x === undefined ? "" : "  → " + JSON.stringify(x))));
  console.log("\n" + ok.filter(x => x[1]).length + "/" + ok.length + " passaram");
  await nav.close(); s.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
