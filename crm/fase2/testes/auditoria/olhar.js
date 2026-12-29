// O QUE O COLABORADOR VÊ (29.12.2026, pedido do Paulo): cada lista do menu, cada aba da ficha e cada caso, com o perfil real
// da equipe, clicando como a pessoa clica. Confere: botão coberto ou fora da tela, rolagem lateral, texto cortado sem
// reticências, palavra espremida, quadro em branco ou lista desenhada mais de uma vez na troca de tela, salto do conteúdo e
// tela que se redesenha parada. O banco responde com atraso (ATRASO, 120 ms), como na internet real; dados fictícios.
// Uso: PAPEL=recepcao|advogado [CELULAR=1] [LARG=1366] [VER=pasta] node olhar.js [saida.json] [regex de telas]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const CAD = path.join(__dirname, "..", "cadastro"), { SESSAO, EU } = require(path.join(CAD, "fixturas")), { Banco, instalarBanco } = require(path.join(CAD, "banco-simulado"));
const { comEsquema } = require("./esquema"), { montarDados, comPapel } = require("./dados");
const SUPA = "https://ficticio.supabase.co", APP = process.env.APP_HTML || path.join(__dirname, "..", "..", "app.html");
const { CELULAR, VER } = process.env, PAPEL = process.env.PAPEL || "recepcao", LARG = +(process.env.LARG || 1366), ATRASO = +(process.env.ATRASO || 120), RX = new RegExp(process.argv[3] || ".", "i");
function naPagina() {
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== "hidden" && +c.opacity > .05 && r.width * r.height > 4; };
  const rot = e => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}.${[...e.classList].slice(0, 3).join(".")} "${(e.innerText || e.getAttribute("aria-label") || e.title || e.placeholder || "").trim().replace(/\s+/g, " ").slice(0, 40)}"`;
  const rolaX = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (/auto|scroll/.test(o) && p.scrollWidth > p.clientWidth) return true; } return false; };
  const tampa = () => document.querySelector("#modal .modal-fundo") || (innerWidth < 500 && document.querySelector("#pcli")?.getBoundingClientRect().width >= innerWidth - 2 ? document.querySelector("#pcli") : null);
  const fora = e => (t => t && t.offsetParent !== undefined && t.getClientRects().length && !t.contains(e))(tampa()) || innerWidth < 500 && e.getBoundingClientRect().right <= 0 && !!e.closest(".lista-item,[id^=btn-v10],#btn-conta");   // menu lateral recolhido
  // as regras de tela, uma por vez; devolve [tipo, elemento, detalhe]
  window.__olhar = async () => {
    const out = [], L = document.documentElement.clientWidth, A = innerHeight; if (document.documentElement.scrollWidth > L + 1) out.push(["rolagem lateral", "página", `${document.documentElement.scrollWidth} px numa tela de ${L}`]);
    if ((document.body.innerText || "").trim().length < 40) out.push(["tela vazia", "página", ""]);
    const bts = [...document.querySelectorAll("button,a[href],[role=button],input,select,textarea,summary,[onclick]")].filter(e => vis(e) && !e.disabled && !e.closest("[inert],.sr-only,[aria-hidden=true]") && !fora(e) && !(e.closest("details:not([open])") && !e.closest("summary")));
    for (const e of bts) {
      const r = e.getBoundingClientRect(); if ((r.right > L + 2 || r.left < -2) && !rolaX(e) && getComputedStyle(e).position !== "absolute") out.push(["fora da tela", rot(e), `${Math.round(r.left)} a ${Math.round(r.right)} de ${L}`]);
      const cs = getComputedStyle(e);
      if (/^(BUTTON|A|SUMMARY)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 2 && /hidden|clip/.test(cs.overflowX) && cs.textOverflow !== "ellipsis" && e.innerText.trim()) out.push(["texto cortado", rot(e), `${e.scrollWidth} em ${e.clientWidth}`]);
    }
    // palavra partida ou coluna espremida: a caixa mais estreita que a palavra mais longa
    for (const e of document.querySelectorAll("body *")) { if (e.children.length || !e.textContent.trim() || !vis(e) || e.closest("svg,script,style,.sr-only,textarea,select")) continue; const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (r.right > L + 2 && !rolaX(e) && r.left < L) out.push(["texto fora da tela", rot(e), `até ${Math.round(r.right)} de ${L}`]);
      if (c.display === "inline") continue; const w = Math.max(...e.textContent.trim().split(/\s+/).map(x => x.length)); if (w >= 5 && w < 22 && r.height > parseFloat(c.lineHeight || 16) * 1.8 && r.width < w * parseFloat(c.fontSize) * .38) out.push(["palavra partida", rot(e), `${Math.round(r.width)} px`]); }
    // botão coberto: rola até ele e pergunta ao navegador o que está no ponto do clique
    const tops = [...document.querySelectorAll("*")].filter(x => x.scrollTop).map(x => [x, x.scrollTop]);
    for (const e of bts.slice(0, 500)) { e.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || x > L || y < 0 || y > A) continue;
      const t = document.elementFromPoint(x, y); if (t && t !== e && !e.contains(t) && !t.contains(e) && !(t.closest("label") && t.closest("label").contains(e)) && !(e.closest("label") && e.closest("label").contains(t))) out.push(["botão coberto", rot(e), `por ${rot(t)}`]); }
    document.querySelectorAll("*").forEach(x => { if (x.scrollTop) x.scrollTop = 0; }); tops.forEach(([x, t]) => { x.scrollTop = t; });
    return out;
  };
  // filma a troca: a cada quadro, quanto texto há no miolo; e quantas vezes o miolo foi refeito
  const miolo = () => [...document.querySelectorAll("#detalhe,.detalhe,#lista,.meio,#meio")].filter(vis);
  window.__filmar = () => { const f = window.__f = { q: [], refez: new Map(), txt: new Map(), igual: [], salto: 0, anim: [], on: true, t0: performance.now() };
    f.mo = new MutationObserver(ms => { const t = Math.round(performance.now() - f.t0), v = new Set(); for (const m of ms) if (m.type === "childList" && m.addedNodes.length && m.removedNodes.length !== undefined) { const e = m.target; if (e.nodeType === 1 && e.getBoundingClientRect().height > innerHeight * .35 && e.getBoundingClientRect().width > innerWidth * .25) v.add(rot(e).split(' "')[0]); } ms.forEach(m => { const e = m.target; if (e.nodeType !== 1 || !m.addedNodes.length || !m.removedNodes.length || !v.has(rot(e).split(' "')[0])) return; const tx = e.innerText.trim(), k = rot(e).split(' "')[0]; if (tx && f.txt.get(e) === tx && !f.igual.some(z => z[0] === k && z[1] === t)) f.igual.push([k, t]); f.txt.set(e, tx); });
      v.forEach(k => { const a = f.refez.get(k) || []; if (a[a.length - 1] !== t) a.push(t); f.refez.set(k, a); }); });
    f.mo.observe(document.body, { childList: true, subtree: true });
    f.po = new PerformanceObserver(l => l.getEntries().forEach(e => { f.salto += e.value; f.quem = (f.quem || []).concat([...(e.sources || [])].slice(0, 2).map(s => s.node && s.node.nodeType === 1 ? rot(s.node) + ` ${Math.round(s.previousRect.y)}→${Math.round(s.currentRect.y)}` : "")).slice(0, 5); })); f.po.observe({ type: "layout-shift" });
    f.an = ev => { const e = ev.target, r = e.getBoundingClientRect(); if (r.width * r.height > innerWidth * innerHeight * .15) f.anim.push(`${ev.animationName} ${rot(e).split(' "')[0]} ${Math.round(performance.now() - f.t0)}`); }; document.addEventListener("animationstart", f.an, true);
    const q = () => { if (!f.on) return; const ms = miolo(); f.q.push([Math.round(performance.now() - f.t0), ms.reduce((s, e) => s + e.innerText.trim().length + e.querySelectorAll("[class*=sk-]").length * 20, 0)]); requestAnimationFrame(q); }; requestAnimationFrame(q); };
  window.__cortar = () => { const f = window.__f; f.on = false; f.mo.disconnect(); f.po.disconnect(); document.removeEventListener("animationstart", f.an, true); let vazio = 0, i0 = null; for (const [t, n] of f.q) { if (n < 15) { i0 ??= t; vazio = Math.max(vazio, t - i0); } else i0 = null; } return { vazio, refez: [...f.refez].map(([k, a]) => [k, a]).filter(([, a]) => a.length > 3), igual: f.igual, salto: +f.salto.toFixed(3), quem: f.quem || [], anim: f.anim, pior: Math.max(0, ...f.q.map((x, i, a) => i ? x[0] - a[i - 1][0] : 0)) }; };
}
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(__dirname, "../../../../docs/crm", path.basename(q.url.split("?")[0])); if (/\.(png|json|webmanifest)$/.test(f) && fs.existsSync(f)) { r.writeHead(200); return r.end(fs.readFileSync(f)); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(APP)); }).listen(0, "127.0.0.1"); await new Promise(r => s.on("listening", r));
  const dados = montarDados(), quem = comPapel(dados, PAPEL), banco = comEsquema(new Banco(dados)); banco.quem = quem; banco.rpc = { zap_painel: () => ({}) };
  const nav = await chromium.launch(), ctx = await nav.newContext(CELULAR ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: LARG, height: 768 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }); window.open = () => null; }, [SUPA, SESSAO]);
  await ctx.addInitScript(naPagina); await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(SUPA + "/rest/**", async r => { await new Promise(f => setTimeout(f, ATRASO)); return r.fallback(); });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|ficticio)/, r => r.abort()); await require("./agenda-simulada").ligarAgenda(ctx, banco);
  const p = await ctx.newPage(), res = []; let erros = []; p.setDefaultTimeout(5000); p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`); await p.waitForFunction(() => document.querySelector("#app.logado") && D.cliPorId && D.cliPorId.size > 0, null, { timeout: 20000 }); await p.waitForTimeout(1500);
  const reg = (tela, tipo, onde, det) => { res.push({ tela, tipo, onde, det }); }; const visto = [];
  async function ver(nome, ir) {
    if (!RX.test(nome)) return; erros = []; visto.push(nome);
    try { await p.evaluate(n => { if (!n.startsWith("caso ") && document.querySelector("#modal .modal-fundo")) { try { fecharEscolha(); } catch (e) {} try { fecharCaixa(); } catch (e) {} } window.__filmar(); }, nome); await ir(); await p.waitForTimeout(1700); const f = await p.evaluate(() => window.__cortar());
      if (f.vazio > 250) reg(nome, "tela em branco na troca", "", `${f.vazio} ms`); if (f.salto > .1) reg(nome, "conteúdo salta", f.quem.join(" | "), String(f.salto));
      for (const [k, a] of f.refez) reg(nome, "lista refeita", k, a.join(",") + " ms"); for (const [k, t] of f.igual) reg(nome, "redesenho sem mudança", k, t + " ms"); if (f.anim.filter(a => !/^sk-/.test(a)).length > 1) reg(nome, "animação repetida", "", f.anim.join(" | "));
      await p.evaluate(() => window.__filmar()); await p.waitForTimeout(700); const g = await p.evaluate(() => window.__cortar()); if (g.refez.length || g.salto > .02 || g.anim.length) reg(nome, "muda parada", JSON.stringify(g.refez), `salto ${g.salto} ${g.anim}`);
      if (VER) { fs.mkdirSync(VER, { recursive: true }); await p.screenshot({ path: `${VER}/${nome.replace(/[^\p{L}\d]+/gu, "_")}.png` }); }
      for (const [t, o, d] of await p.evaluate(() => window.__olhar())) reg(nome, t, o, d);
      for (const e of erros) reg(nome, "erro de página", "", e);
    } catch (e) { reg(nome, "não abriu", "", e.message.split("\n")[0].slice(0, 200)); }
  }
  const telas = await p.evaluate(() => [...new Set([...document.querySelectorAll(".lista-item[data-v]")].map(e => e.dataset.v))]);
  const js = (f, a) => p.evaluate(f, a);
  for (const v of telas) await ver(`lista ${v}`, async () => { const l = p.locator(`.lista-item[data-v="${v}"]`).first(); if (await l.isVisible() && !CELULAR) await l.click(); else await js(v => { irPara(v); }, v); });
  const casos = await js(() => { const o = [], f = new Set(); for (const k of D.casos) if (!f.has(k.fase)) { f.add(k.fase); o.push({ id: k.id, cli: k.cliente_id, fase: k.fase }); } return o; });
  for (const k of casos) { await ver(`ficha para ${k.fase}`, () => js(async k => { clienteAberto = null; await abrirFicha(k.cli); }, k)); await ver(`caso ${k.fase}`, () => js(k => { escolhido(k.cli, k.id); }, k)); }
  const abas = await js(() => SUB_CAD.map(x => x[0]));
  for (const a of abas) await ver(`cadastro ${a}`, () => js(async ([c, a]) => { casoSel = null; await abrirFicha(c); abaAtiva = 0; subCad = a; escolhido(c, null); }, [casos[0].cli, a]));
  for (const a of [3, 4, 5, 7, 8]) await ver(`aba ${a}`, () => js(async ([c, k, a]) => { casoSel = null; await abrirFicha(c); escolhido(c, k); abaAtiva = a; repintarFicha(); }, [casos[0].cli, casos[0].id, a]));
  for (const v of ["meudia", "planejado", "minhas", "importante", "fase:inss", "fase:escritorio"]) await ver(`painel de ${v}`, async () => { await js(v => { fecharFicha(false); irPara(v); }, v); await p.waitForTimeout(700); await p.evaluate(() => { window.__cortar(); window.__filmar(); }); await p.locator(".linha,.cartao").filter({ visible: true }).first().click({ position: { x: 120, y: 12 } }); });
  // PARADO: ninguém toca em nada por 14 s (os relógios do CRM seguem ligados); a lista não pode se refazer nem perder a rolagem
  for (const v of ["meudia", "planejado", "whatsapp", "agendaq"]) if (RX.test("parado " + v)) { const nome = "parado " + v; visto.push(nome); await js(v => { if (clienteAberto) fecharFicha(false); fecharCaixa(); irPara(v); }, v); await p.waitForTimeout(2500);
    if (v === "whatsapp") { await p.locator("[data-zc]").first().click(); await p.waitForTimeout(1200); }
    await js(() => { window.__rl = [...document.querySelectorAll("*")].filter(e => e.scrollHeight > e.clientHeight + 60 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map(e => { e.scrollTop = 40; return [e, e.scrollTop, (e.id ? "#" + e.id : "") + "." + e.className]; }); window.__filmar(); }); await p.waitForTimeout(14000);
    const g = await js(() => { const g = window.__cortar(); g.rolou = window.__rl.filter(([e, t]) => e.isConnected ? Math.abs(e.scrollTop - t) > 2 : true).map(x => x[2]); return g; });
    for (const [k, t] of g.igual) reg(nome, "pisca parada", k, t + " ms"); if (g.salto > .02) reg(nome, "salta parada", g.quem.join(" | "), String(g.salto)); if (g.rolou.length) reg(nome, "perde a rolagem", g.rolou.join(" "), ""); }
  // junta o mesmo defeito em várias telas
  const jt = new Map(); for (const r of res) { const k = r.tipo + "|" + r.onde.replace(/\d+/g, "#"); const j = jt.get(k) || { ...r, telas: [] }; if (!j.telas.includes(r.tela)) j.telas.push(r.tela); jt.set(k, j); }
  for (const j of [...jt.values()].sort((a, b) => a.tipo.localeCompare(b.tipo))) console.log(`${j.tipo} · ${j.onde} · ${j.det} · [${j.telas.length}] ${j.telas.slice(0, 4).join(", ")}`);
  const ruins = new Set(res.map(r => r.tela)); console.log(`\n${visto.length - ruins.size}/${visto.length} telas sem achado (${PAPEL}${CELULAR ? ", celular" : ", " + LARG + " px"})`);
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(res, null, 1)); await nav.close(); s.close();
})().catch(e => { console.error(e); process.exit(2); });
