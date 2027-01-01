// F1614 · visual claro das listas: a faixa da caixa do dia traz a cor de quem está atribuído, da mesma lista dos quadrados;
// dividida entre dois atribuídos, nenhuma sem atribuído, e o fatal na própria caixa, em vermelho
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const EU = FIX.colaboradores[0].id, MARC = "22222222-2222-2222-2222-222222222222", AMAN = "33333333-3333-3333-3333-333333333333";
FIX.colaboradores.push({ ...FIX.colaboradores[0], id: MARC, auth_id: null, nome: "Marcos Teste", inicial: "M", cor: "#4f7662" },
  { ...FIX.colaboradores[0], id: AMAN, auth_id: null, nome: "Amanda Teste", inicial: "A", cor: "#f5b800" });
const base = FIX.casos[0], cli0 = FIX.clientes.find(c => c.id === base.cliente_id);
[[EU], [MARC], [AMAN], [EU, MARC]].forEach((qs, i) => {
  const cid = `c16130${i}00-0000-0000-0000-000000000001`, kid = `b16130${i}00-0000-0000-0000-000000000001`;
  FIX.clientes.push({ ...cli0, id: cid, nome: "Cliente Teste " + i, cpf: "9991613000" + i, telefone: "550000000" + (30 + i) });
  FIX.casos.push({ ...base, id: kid, cliente_id: cid, prazo: dia(0), todo_prazo: dia(0), todo_task_id: "t1613" + i, fase: "inss" });
  qs.forEach(q => FIX.atribuicoes.push({ caso_id: kid, colaborador_id: q }));
});
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(); const ok = []; const conf = (t, v, x) => ok.push([t, !!v, x]); const erros = [];
  for (const cel of [false, true]) {
    const ctx = await nav.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1280, height: 900 } });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
    await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForTimeout(2500);
    if (cel) await p.evaluate(() => document.querySelector(".app").classList.add("celular"));
    await p.evaluate(() => { filtroColab = null; irPara("meudia"); }); await p.waitForTimeout(900);
    const tela = cel ? "celular" : "computador";
    const lin = await p.evaluate(() => [...document.querySelectorAll("li.md-lin")].filter(l => /Cliente Teste \d/.test(l.innerText)).map(l => {
      const d = l.querySelector(".pzc-dia"), rgb = c => { const e = document.createElement("i"); e.style.color = c; document.body.append(e); const v = getComputedStyle(e).color; e.remove(); return v; };
      return { n: l.querySelector(".pzc-t").textContent.trim(), faixa: (d.getAttribute("style") || "").match(/#[0-9a-f]{6}/gi)?.map(rgb) || [],
        avs: [...l.querySelectorAll(".pzc-quem .pz-av")].map(a => getComputedStyle(a).backgroundColor), borda: getComputedStyle(d).borderLeftColor,
        visiveis: [...l.querySelectorAll(".pzc-quem .pz-av")].filter(a => a.offsetWidth).length };
    }));
    const de = n => lin.find(l => l.n === "Cliente Teste " + n) || {};
    conf(`${tela}: as quatro linhas aparecem`, lin.length === 4, lin);
    conf(`${tela}: a faixa e os quadrados vêm da mesma lista, nas mesmas cores`, lin.length && lin.every(l => l.faixa.length === l.avs.length && l.faixa.every((c, i) => c === l.avs[i])), lin);
    conf(`${tela}: dois atribuídos dividem a faixa e mostram os dois quadrados`, de(3).faixa.length === 2 && de(3).visiveis === 2, de(3));
    conf(`${tela}: a borda colorida pelo tipo do prazo sai`, lin.every(l => /0\)$|transparent/.test(l.borda)), lin.map(l => l.borda));
    conf(`${tela}: fundo liso, sem pontos`, await p.evaluate(() => getComputedStyle(document.querySelector(".meio") || document.body).backgroundImage === "none"));
    if (!cel) {
      const r = await p.evaluate(() => {
        const sem = faixaPz([]), ul = document.createElement("ul"); ul.className = "pzc-lista";
        ul.innerHTML = `<li class="pzc-lin pzc-c-fatal"><span class="pzc-dia"${sem}><b>05</b></span></li><li class="pzc-lin pzc-c-comp"><span class="pzc-dia"${sem}><b>05</b></span></li>`;
        document.body.append(ul); const [f, c] = [...ul.querySelectorAll(".pzc-dia")].map(d => ({ fundo: getComputedStyle(d).backgroundColor, num: getComputedStyle(d.querySelector("b")).color, img: getComputedStyle(d).backgroundImage }));
        const e = document.createElement("i"); e.style.color = "var(--venc)"; document.body.append(e); const venc = getComputedStyle(e).color; ul.remove(); e.remove();
        return { f, c, venc, sem };
      });
      conf("sem atribuído, nenhuma faixa", r.f.img === "none" && r.c.img === "none", r);
      conf("o fatal pinta a caixa e o número de vermelho", r.f.fundo !== r.c.fundo && r.f.num === r.venc && r.c.num !== r.venc, r);
    }
    await ctx.close();
  }
  conf("sem erro de página", !erros.length, erros);
  ok.forEach(([t, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + t + (v || x === undefined ? "" : "  → " + JSON.stringify(x).slice(0, 600))));
  console.log("\n" + ok.filter(x => x[1]).length + "/" + ok.length + " passaram");
  await nav.close(); s.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
