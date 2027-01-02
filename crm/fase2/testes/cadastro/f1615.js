// F1615 · o calendário da contagem do prazo: os dias marcados são os da conta (contarPrazo), com recesso, feriado e
// data corrigida à mão. Dados fictícios. Molde: f384.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_CHEIO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (rota.request().method() !== "GET") return rota.fulfill({ status: 201, contentType: "application/json", body: "[]" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) });
  });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);


  // 1. o calendário e a conta são a mesma regra
  const r = await p.evaluate(() => {
    const bate = [], dias = (c, t) => { const l = []; for (let d = c.de; d <= c.fatal; d = somaDias(d, 1)) if (diaDaContagem(d, c) === t) l.push(d); return l; };
    for (const x of PRAZOS_CATALOGO) for (const de of ["2026-12-15", "2026-03-31", "2026-08-10", "2026-02-12", "2027-01-08"]) for (const jf of [false, true]) {
      const k = jf ? { processo: "5000123-45.2026.4.03.6136" } : null, c = { ...x, de, fatal: contarPrazo(de, x, k), jf: x.uteis && jf };
      const n = dias(c, "conta").length + 1;   // os contados mais o vencimento
      if (x.uteis ? n !== x.n : x.dec ? n > x.n : n < x.n) bate.push(`${x.id} ${de} ${jf} ${n}`);
    }
    const u10 = PRAZOS_CATALOGO.find(x => x.id === "u10"), c = { ...u10, de: "2026-12-16", fatal: contarPrazo("2026-12-16", u10), jf: false };
    return { bate, fatal: c.fatal, contados: dias(c, "conta"), recesso: dias(c, "recesso").length, nao: dias(c, "nao") };
  });
  conf("em todo o catálogo, os dias marcados somam o prazo " + r.bate.join("; "), !r.bate.length);
  conf("10 dias úteis de 16/12/2026: vence em 01/02/2027, com o recesso de 32 dias fora da conta", r.fatal === "2027-02-01" && r.contados.length === 9
    && r.contados[0] === "2026-12-17" && r.recesso === 32 && r.nao.includes("2027-01-23"));

  // 2. na tela: o painel Prazo fatal do Escrever
  await p.evaluate(cli => abrirFicha(cli), CLI_CHEIO);
  await p.waitForSelector("#and-cat", { state: "attached" });
  const abrir = () => p.evaluate(() => { escMais(true); const ck = document.getElementById("and-prazo-ck"); ck.checked = true; pzToggle(ck);
    const cat = document.getElementById("and-cat"), de = document.getElementById("and-de"); cat.value = "u10"; de.value = "2026-12-16"; aplicarCatalogoPrazo("and"); pzxPintar();
    document.getElementById("and-cal").scrollIntoView({ block: "center" }); });
  await abrir();
  const tela = await p.evaluate(() => ({ meses: [...document.querySelectorAll("#and-cal .pzk-m > b")].map(b => b.textContent).join(), vence: document.querySelector("#and-cal .pzk-g .pzk-vence").textContent,
    vis: document.querySelector("#and-cal .pzk-ms").offsetHeight > 0, leg: document.querySelector("#and-cal .pzk-leg").textContent }));
  conf("o painel mostra os três meses, o vencimento e a legenda", tela.vis && tela.meses === "Dezembro de 2026,Janeiro de 2027,Fevereiro de 2027" && tela.vence === "1" && /Recesso forense/.test(tela.leg));
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + "-pc.png" });
  await p.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + "-escuro.png" });
  await p.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  await p.evaluate(() => { const d = document.getElementById("and-prazo-data"); d.value = "2027-02-02"; pzxPintar(); });
  conf("data corrigida à mão esconde a contagem", await p.evaluate(() => document.getElementById("and-cal").offsetHeight === 0));
  await p.evaluate(() => { document.getElementById("and-cat").value = "ms"; aplicarCatalogoPrazo("and"); pzxPintar(); });
  conf("prazo de mais de três meses nasce recolhido", await p.evaluate(() => !document.querySelector("#and-cal .pzk").open));
  await p.evaluate(() => { document.getElementById("and-cat").value = ""; aplicarCatalogoPrazo("and"); pzxPintar(); });
  conf("sem prazo do catálogo, sem calendário", await p.evaluate(() => !document.getElementById("and-cal").innerHTML));
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(400); await p.evaluate(cli => abrirFicha(cli), CLI_CHEIO); await p.waitForTimeout(600);
  if (await p.$("#and-cat")) { await abrir(); await p.waitForTimeout(200);
    conf("no celular o calendário cabe na largura", await p.evaluate(() => { const e = document.querySelector("#and-cal .pzk-ms"), q = e.getBoundingClientRect(); return q.width > 0 && q.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1; }));
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + "-cel.png" }); }
  else console.log("celular: painel do Escrever não abriu direto");

  // 3. a mesma marcação nos demais calendários de mês, e a contagem no painel que abre ao clicar no prazo
  await p.setViewportSize({ width: 1440, height: 1000 }); await p.waitForTimeout(300);
  const m = await p.evaluate(() => {
    const mini = document.createElement("div"); mini.innerHTML = mcalMiolo("2026-12-01", "2026-12", ""); document.body.appendChild(mini);
    const risco = s => { const e = mini.querySelector(s); return getComputedStyle(e).textDecorationLine; };
    const r = { natal: risco('[data-d="2026-12-25"]'), sabado: risco('[data-d="2026-12-19"]'), util: risco('[data-d="2026-12-22"]') }; mini.remove();
    const cartao = D.casoPorId.values().next().value, u10 = PRAZOS_CATALOGO.find(x => x.id === "u10"), de = "2026-10-05", data = contarPrazo(de, u10, cartao);
    const antes = D._andsFicha; D._andsFicha = [{ id: "a-1615", texto: `⏰ [PRAZO ${fmtBarra(data).replace(/\//g, ".")}] ${u10.rot} — 10 dias úteis (${u10.base}), intimação de 05.10.2026. Manifestar.` }];
    const x = { andId: "a-1615", casoId: cartao.id, data };
    r.cal = contagemPz(x).cal; r.mudado = contagemPz({ ...x, data: somaDias(data, 1) }).cal; D._andsFicha = antes; return r;
  });
  conf("calendário de escolher a data: feriado e fim de semana riscados, dia útil não", m.natal === "line-through" && m.sabado === "line-through" && m.util === "none");
  conf("painel do prazo: a contagem aparece, e some quando a data foi mudada à mão", /pzk-vence/.test(m.cal) && m.mudado === "");

  // F1619 · quanto falta: dias corridos no INSS e no CRPS, dias úteis no judicial
  const q = await p.evaluate(() => {
    const k = D.casoPorId.values().next().value, fase = k.fase, data = proxDiaUtil(somaDias(hoje(), 20)), n = diasAte(data), x = { data, natureza: "fatal", casoId: k.id };
    const un = (f, e) => { k.fase = f; const v = faltaPz({ ...x, ...e }); return `${v.n} ${v.un}`; };
    const carimbo = (f, conta) => { const antes = D._andsFicha; D._andsFicha = [{ id: "a-1619", texto: `⏰ [PRAZO ${fmtBarra(data).replace(/\//g, ".")}] Prazo — ${conta} (base), intimação de 05.10.2026. Manifestar.` }];
      const v = un(f, { andId: "a-1619" }); D._andsFicha = antes; return v; };
    const r = { c: `${n} dias corridos`, u: `${uteisEntre(hoje(), data)} dias úteis`, inss: un("inss"), crps: un("conselho"), jud: un("judicial"), exig: un("judicial", { rotulo: "Exigência do INSS" }),
      dcb: un("judicial", { dcbDe: k.id }), uteisNoInss: carimbo("inss", "10 dias úteis"), corridosNoJud: carimbo("judicial", "30 dias corridos") };
    k.fase = "inss"; r.venc = faltaPz({ ...x, data: somaDias(hoje(), -9) }).txt; k.fase = fase; return r;
  });
  conf("caso no INSS ou no CRPS: o que falta vem em dias corridos", q.inss === q.c && q.crps === q.c && q.venc === "venceu há 9 dias corridos");
  conf("caso judicial: dias úteis, salvo exigência do INSS e DCB", q.jud === q.u && q.exig === q.c && q.dcb === q.c);
  conf("a conta do carimbo vale mais que a fase do caso", q.uteisNoInss === q.u && q.corridosNoJud === q.c);
  await p.evaluate(cli => abrirFicha(cli), CLI_CHEIO); await p.waitForSelector("#and-cat", { state: "attached" }); await abrir();
  const t2 = await p.evaluate(() => { const de = document.getElementById("and-de"); document.getElementById("and-cat").value = "crps"; de.value = hoje(); aplicarCatalogoPrazo("and"); pzxPintar();
    document.getElementById("and-cal").scrollIntoView({ block: "center" });
    return [document.getElementById("pzx-n").textContent, document.querySelector("#and-cal summary").textContent, [...document.querySelectorAll("#and-cal .pzk-g .pzk-conta")].length].join("|"); });
  conf("no painel, o recurso ao CRPS conta os 30 dias corridos, com fim de semana " + t2, /^3\d/.test(t2) && /dias corridos\|Contagem dia a dia, em dias corridos\|(29|30)$/.test(t2));
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + "-crps.png" });

  let pts = 0; ok.forEach(([n, v]) => { console.log((v ? "✔ " : "✘ ") + n); if (v) pts++; });
  console.log(`\n${pts}/${ok.length}`); if (erros.length) console.log(erros.join("\n"));
  await nav.close(); s.close(); process.exit(pts === ok.length ? 0 : 1);
})();
