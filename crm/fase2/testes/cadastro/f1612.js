// F1612 · tema escuro em todo o CRM (Paulo, 01.01.2027). Percorre as telas, a ficha, o caso e uma janela, no computador e no celular,
// e barra letra que era legível no claro e ficou apagada no escuro, e superfície clara que sobrou. O claro segue como padrão.
// Dados fictícios. Uso: node f1612.js   (FOTOS=pasta grava as imagens das telas no escuro)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const VISTAS = /VISTAS = "([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, "f1476.js"), "utf8"))[1].split(" ");
let falhas = 0;
const prova = (nome, ruins) => { if (ruins.length) falhas++; console.log((ruins.length ? "FALHOU  " : "PASSOU  ") + nome + (ruins.length ? `: ${ruins.length}, ex. ${[...new Set(ruins)].slice(0, +process.env.MAX || 8).join(" | ")}` : "")); };
// toda cor da paleta tem valor escuro em dia (rode tema_escuro.py ao criar ou mudar cor)
{ const r = require("child_process").spawnSync("python3", [path.join(__dirname, "../../tema_escuro.py"), "--conferir"], { encoding: "utf8" });
  prova("toda cor da paleta tem valor no tema escuro (tema_escuro.py)", r.status === 0 ? [] : [r.stderr.trim()]); }
const medirContraste = () => {
  const rgba = c => { const s = /^color\(srgb/.test(c), n = (c.match(/-?[\d.]+(?:e-?\d+)?/g) || [0, 0, 0, 0]).map(Number); if (s) for (let i = 0; i < 3; i++) n[i] *= 255; return [n[0], n[1], n[2], n.length > 3 ? n[3] : 1]; };
  const sobre = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const fundo = el => { const pilha = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (/url\(|linear/.test(s.backgroundImage)) return null; const c = rgba(s.backgroundColor); if (c[3] > 0) { pilha.push(c); if (c[3] === 1) break; } }
    let b = document.documentElement.dataset.theme === "dark" ? [19, 20, 23, 1] : [255, 255, 255, 1]; for (const c of pilha.reverse()) b = sobre(c, b); return b; };
  const txt = [], sup = [];
  for (const el of document.querySelectorAll("body *")) {
    const b = el.getBoundingClientRect(), s = getComputedStyle(el); if (b.width < 4 || b.height < 4 || s.visibility === "hidden" || !el.checkVisibility({ opacityProperty: true }) || el.closest("iframe,svg,.sr-only,:disabled")) continue;
    const nome = `${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).slice(0, 3).join(".")}`;
    const c = rgba(s.backgroundColor); if (c[3] > .6 && lum(c) > .6 && el.ariaPressed !== "true" && b.width * b.height > 2500) sup.push(nome);
    const t = [...el.childNodes].filter(n => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.data)).map(n => n.data.trim()).join(" "); if (!t) continue;
    const f = fundo(el); if (!f) continue; const x = lum(sobre(rgba(s.color), f)), y = lum(f);
    txt.push({ nome: `${nome} "${t.slice(0, 18)}"`, k: (Math.max(x, y) + .05) / (Math.min(x, y) + .05), cor: s.color, f: f.slice(0, 3).map(Math.round).join() });
  } return { txt, sup };
};
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  for (const larg of [1440, 390]) {
    const cel = larg < 500, onde = cel ? "no celular" : "no computador", ctx = await nav.newContext({ viewport: { width: larg, height: cel ? 844 : 900 }, isMobile: cel, hasTouch: cel, colorScheme: "dark", reducedMotion: "reduce" });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const u = rota.request().url();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (rota.request().method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1], f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify((FIX[t] || []).filter(x => !f || x.cliente_id === f[1])) }); });
    const p = await ctx.newPage(), abrir = async () => { await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForSelector("#app.logado"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0); };
    await abrir();
    const modo = () => p.evaluate(() => document.documentElement.dataset.theme);
    prova(`${onde}: o claro é o padrão, mesmo com o aparelho no escuro`, await modo() === "light" ? [] : [await modo()]);
    await p.evaluate(() => document.querySelector('[data-conta="modo"]').click());
    const depois = await modo(); await abrir();
    prova(`${onde}: a opção do menu da conta liga o escuro, que permanece ao reabrir`, depois === "dark" && await modo() === "dark" ? [] : [depois]);
    const apagadas = [], claras = []; let n = 0;
    const medir = async tela => {
      const esc = await p.evaluate(medirContraste); if (process.env.FOTOS) await p.screenshot({ path: path.join(process.env.FOTOS, `${cel ? "cel" : "pc"}-${tela}.png`) });
      await p.evaluate(() => { document.documentElement.dataset.theme = "light"; }); await p.waitForTimeout(60);
      const cla = await p.evaluate(medirContraste); await p.evaluate(() => { document.documentElement.dataset.theme = "dark"; }); await p.waitForTimeout(60);
      n += esc.txt.length; claras.push(...esc.sup.map(x => `${tela}: ${x}`));
      if (esc.txt.length !== cla.txt.length) { apagadas.push(...esc.txt.filter(e => e.k < 3).map(e => `${tela}: ${e.nome} ${e.k.toFixed(1)}`)); return; }
      esc.txt.forEach((e, i) => { if (e.k < 4.4 && e.k < cla.txt[i].k * .9) apagadas.push(`${tela}: ${e.nome} ${e.k.toFixed(1)} (claro ${cla.txt[i].k.toFixed(1)}) ${process.env.MAX ? e.cor + " em " + e.f : ""}`); });
    };
    for (const v of VISTAS) { await p.evaluate(v => irPara(v), v); await p.waitForTimeout(250); await medir(v); }
    await p.evaluate(() => abrirFicha([...D.cliPorId.keys()][0])); await p.waitForTimeout(700); await medir("ficha");
    for (const i of [0, 1, 2, 3, 4, 5, 6]) { const ok = await p.evaluate(i => { const a = [...document.querySelectorAll("#detalhe [data-aba],#detalhe .abas button,#detalhe [role=tab]")][i]; if (a) a.click(); return !!a; }, i); if (ok) { await p.waitForTimeout(350); await medir("ficha-aba" + i); } }
    const caso = await p.evaluate(() => { const k = D.casos.find(k => k.fase !== "encerrado"); if (k) abrirFicha(k.cliente_id, k.id); return !!k; }); if (caso) { await p.waitForTimeout(700); await medir("caso"); }
    await p.evaluate(() => { tqPedirPasso({ desc: "Tarefa de teste", quem: [] }); }); await p.waitForSelector(".td-jan"); await medir("janela");
    prova(`${onde}: nenhuma letra apagada no escuro (${n} textos)`, n > 800 || cel && n > 400 ? apagadas : ["varredura curta: " + n]);
    prova(`${onde}: nenhuma superfície clara no escuro`, claras);
    await ctx.close();
  }
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
