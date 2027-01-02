// F1616 · o telefone se formata ao digitar e colar; a espera da IA traz a previsão (Paulo, 01.01.2027).
// Dados fictícios. Uso: node f1616.js [pasta das fotos]
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co", OUT = process.argv[2];
let falhas = 0;
const conf = (nome, ok, d = "") => { if (!ok) falhas++; console.log((ok ? "PASSOU  " : "FALHOU  ") + nome + (ok ? "" : `: ${JSON.stringify(d)}`)); };
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  await Promise.all([1440, 390].map(async larg => {
    const cel = larg < 500, onde = cel ? "celular" : "computador";
    const ctx = await nav.newContext({ viewport: { width: larg, height: cel ? 844 : 900 }, isMobile: cel, hasTouch: cel });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const u = rota.request().url();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (rota.request().method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    await ctx.route(/script\.google\.com|fonts\.g/, r => r.abort());
    const p = await ctx.newPage(), erros = []; p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForSelector("#app.logado");
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

    // ── telefone, no Novo Cliente
    await p.evaluate(() => irNovoCliente()); await p.waitForSelector("#ncl-tel", { state: "attached" });
    await p.evaluate(() => document.body.insertAdjacentHTML("beforeend", `<input id="t-tel" type="tel" style="position:fixed;top:0;left:0;z-index:99999">`));
    const por = async (txt, ini = "", sel = "#t-tel") => { await p.evaluate(([q, i]) => { const e = document.querySelector(q); e.value = i; e.focus(); e.setSelectionRange(i.length, i.length); }, [sel, ini]);
      await p.keyboard.type(txt); return p.evaluate(q => document.querySelector(q).value, sel); };
    const colar = (txt, ini = "") => p.evaluate(([t, i]) => { const e = document.querySelector("#t-tel"); e.value = i + t; e.dispatchEvent(new Event("input", { bubbles: true })); return e.value; }, [txt, ini]);
    const ig = (nome, v, esp) => conf(`${onde}: ${nome}`, v === esp, v);
    ig("celular digitado", await por("16000000001"), "(16) 00000-0001");
    ig("fixo digitado", await por("1600000001"), "(16) 0000-0001");
    ig("digitado depois do (16) do campo", await por("000000001", "(16) "), "(16) 00000-0001");
    ig("colado com +55", await colar("+55 16 00000-0001"), "(16) 00000-0001");
    ig("colado com DDD depois do (16) do campo", await colar("16000000001", "(16) "), "(16) 00000-0001");
    ig("colado com 55 depois do (16) do campo", await colar("5516000000001", "(16) "), "(16) 00000-0001");
    ig("outro país fica como veio", await por("+351 000 000 001"), "+351 000 000 001");
    ig("0800 fica como veio", await por("0800 000 0001"), "0800 000 0001");
    ig("dígito a mais não se corta", await colar("160000000012"), "160000000012");
    await por("16000000001"); await p.evaluate(() => document.querySelector("#t-tel").setSelectionRange(7, 7)); await p.keyboard.press("Backspace");
    const cur = await p.evaluate(() => { const e = document.querySelector("#t-tel"); return [e.value, e.value.slice(0, e.selectionStart).replace(/\D/g, "").length]; });
    conf(`${onde}: ao apagar no meio, o cursor fica no mesmo dígito`, cur[0] === "(16) 0000-0001" && cur[1] === 3, cur);
    const campos = await p.evaluate(() => ["ncl-tel"].map(i => document.getElementById(i).inputMode));
    conf(`${onde}: Novo Cliente abre o teclado numérico`, campos.every(x => x === "tel"), campos);
    await p.evaluate(() => document.getElementById("t-tel").remove());

    // ── previsão da espera
    const txt = () => p.evaluate(() => { const e = document.querySelector(".ia-espera .ia-prev"); return e ? e.textContent : null; });
    await p.evaluate(() => { esquecer("crm_ia_tempos"); window._w = comEspera("Lendo o documento", "documento", () => new Promise(r => { window._fim = r; })); });
    conf(`${onde}: sem medida, não há número`, await txt() === null && await p.isVisible(".ia-espera"), await txt());
    await p.evaluate(() => { _fim({ erro: "x" }); return _w; });
    conf(`${onde}: resposta com erro não entra na medida e a faixa sai`, await p.evaluate(() => iaTempos("documento").length === 0 && !document.querySelector(".ia-espera")));
    await p.evaluate(() => { [12, 40, 20].forEach(s => iaMediu("documento", Date.now() - s * 1000)); window._w = comEspera("Lendo o documento", "documento", () => new Promise(r => { window._fim = r; })); });
    conf(`${onde}: previsão pela mediana`, await txt() === "costuma levar 20 s", await txt());
    await p.evaluate(() => aviso("Outro aviso", false)); await p.waitForTimeout(400);
    const cx = await p.evaluate(() => [".ia-espera", "#aviso"].map(q => { const b = document.querySelector(q).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }));
    conf(`${onde}: a faixa não cobre o aviso e cabe na tela`, cx[0][3] <= cx[1][1] && cx[0][0] >= 0 && cx[0][2] <= larg, cx);
    if (OUT) await p.screenshot({ path: path.join(OUT, `${onde}-espera.png`) });
    await p.evaluate(() => { document.querySelector(".ia-espera time").dataset.ini = Date.now() - 34000; }); await p.waitForTimeout(250);
    conf(`${onde}: passada a previsão, a faixa informa a demora`, await txt() === "demora acima do habitual", await txt());
    await p.evaluate(() => { _fim({ texto: "ok" }); return _w; });
    conf(`${onde}: a resposta entra na medida`, await p.evaluate(() => iaTempos("documento").length) === 4);
    conf(`${onde}: sem erro de página`, !erros.length, erros);
  }));
  await nav.close(); s.close(); console.log(falhas ? `${falhas} falha(s)` : "TUDO PASSOU"); process.exit(falhas ? 1 : 0);
})();
