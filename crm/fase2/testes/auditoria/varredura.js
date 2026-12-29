// Varredura de cliques do CRM (auditoria de 29.12.2026, pedido do Paulo).
// Abre cada tela do menu, a ficha e o caso com dados FICTÍCIOS e realistas (várias
// tarefas, pessoas e benefícios no mesmo cliente), clica cada botão visível, um por
// vez, e anota: erro de JavaScript, erro no console, chamada rejeitada pelo banco
// simulado e botão que não faz nada (nem tela, nem banco, nem diálogo).
// Não fala com banco real nem envia mensagem. Uso:
//   node crm/fase2/testes/auditoria/varredura.js [saida.json] [filtro-de-tela]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const CAD = path.join(__dirname, "..", "cadastro");
const { FIX, SESSAO, EU } = require(path.join(CAD, "fixturas"));
const { Banco, instalarBanco } = require(path.join(CAD, "banco-simulado"));
const SUPA = "https://ficticio.supabase.co";
const APP = process.env.APP_HTML || path.join(__dirname, "..", "..", "app.html");
const SAIDA = process.argv[2] || "/tmp/varredura.json";
const FILTRO = process.argv[3] || "";
const MAX_POR_TELA = Number(process.env.MAX_POR_TELA || 90);
const PROF2 = new RegExp(process.env.PROF2 || "^(ficha|painel)");
const MAX_FILHOS = Number(process.env.MAX_FILHOS || 10);

const { montarDados } = require("./dados");
const semHash = u => u.split("#")[0];

(async () => {
  const s = http.createServer((q, r) => {
    if (q.url.split("?")[0] !== "/app.html") { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(APP));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const achados = [];
  let ctx, p, banco, eventos;

  async function iniciar() {
    if (ctx) await ctx.close().catch(() => {});
    banco = new Banco(montarDados());
    ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss));
      localStorage.setItem("crm_passos_tudo", "1"); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
      // o app desliga partes sob automação (painel lateral, linha estendida, Voltar): a varredura vê o que o usuário vê
      Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
      window.open = () => null; window.print = () => {};
      // os botões de copiar não podem travar a página sem permissão
      try { Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {}, readText: async () => "" } }); } catch (e) {}
    }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|ficticio)/, r => r.abort());
    p = await ctx.newPage();
    const principal = p; ctx.on("page", np => { if (np !== principal) np.close().catch(() => {}); });
    eventos = [];
    p.on("pageerror", e => eventos.push({ tipo: "erro_js", msg: e.message, pilha: String(e.stack || "").split("\n").slice(0, 3).join(" | ") }));
    p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|net::ERR|favicon/.test(m.text())) eventos.push({ tipo: "console", msg: m.text().slice(0, 300) }); });
    p.on("dialog", dlg => { eventos.push({ tipo: "dialogo", msg: dlg.message().slice(0, 160) }); dlg.type() === "prompt" ? dlg.accept("Teste") : dlg.accept(); });
    p.on("response", r => { const u = r.url(); if (u.startsWith(SUPA) && r.status() >= 400) eventos.push({ tipo: "banco", msg: `${r.status()} ${r.request().method()} ${u.replace(SUPA, "").slice(0, 160)}` }); });
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
    await p.waitForSelector("#app.logado", { timeout: 20000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0, null, { timeout: 20000 });
    await p.waitForTimeout(800);
  }

  // elementos clicáveis visíveis fora do menu lateral, com uma assinatura estável
  const coletar = () => p.evaluate(() => {
    const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
      const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) return false;
      const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
      if (el.tagName !== "SUMMARY" && el.closest("details:not([open])")) return false;
      const t = document.elementFromPoint(x, y); return t && (t === el || el.contains(t) || t.contains(el)); };
    const lado = document.querySelector("#sidebar, .sidebar, nav.lateral");
    const els = [...document.querySelectorAll("button, [role=button], [onclick], a[href^='javascript'], summary, .bt, input[type=checkbox]")]
      .filter(el => !el.disabled && vis(el) && !(lado && lado.contains(el)) && !el.closest(".lista-item"));
    const vistos = new Map();
    return els.map(el => {
      const txt = (el.getAttribute("aria-label") || el.title || el.innerText || el.value || "").trim().replace(/\s+/g, " ").slice(0, 50);
      const base = `${el.tagName}.${[...el.classList].slice(0, 2).join(".")}|${txt}`;
      const n = vistos.get(base) || 0; vistos.set(base, n + 1);
      return { sig: base + "#" + n, txt, oc: (el.getAttribute("onclick") || "").slice(0, 80) };
    });
  });
  const clicarSig = sig => p.evaluate(sig => {
    const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
      const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) return false;
      const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
      if (el.tagName !== "SUMMARY" && el.closest("details:not([open])")) return false;
      const t = document.elementFromPoint(x, y); return t && (t === el || el.contains(t) || t.contains(el)); };
    const lado = document.querySelector("#sidebar, .sidebar, nav.lateral");
    const els = [...document.querySelectorAll("button, [role=button], [onclick], a[href^='javascript'], summary, .bt, input[type=checkbox]")]
      .filter(el => !el.disabled && vis(el) && !(lado && lado.contains(el)) && !el.closest(".lista-item"));
    const vistos = new Map();
    for (const el of els) {
      const txt = (el.getAttribute("aria-label") || el.title || el.innerText || el.value || "").trim().replace(/\s+/g, " ").slice(0, 50);
      const base = `${el.tagName}.${[...el.classList].slice(0, 2).join(".")}|${txt}`;
      const n = vistos.get(base) || 0; vistos.set(base, n + 1);
      if (base + "#" + n === sig) {
        window.__mut = 0; const mo = new MutationObserver(m => { window.__mut += m.length; });
        mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); window.__mo = mo;
        const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
    }
    return null;
  }, sig);

  async function telaPronta(entrar) {
    await p.keyboard.press("Escape").catch(() => {});
    await p.evaluate(() => { document.querySelectorAll("#modal, .modal-fundo, .pop, .menu-ctx").forEach(m => { if (m.id === "modal") m.hidden = true; else m.remove?.(); }); }).catch(() => {});
    await entrar();
    await p.waitForTimeout(350);
  }

  async function varrer(nome, entrar) {
    if (FILTRO && !nome.includes(FILTRO)) return;
    await iniciar();
    try { await telaPronta(entrar); } catch (e) { achados.push({ tela: nome, botao: "(abrir a tela)", eventos: [{ tipo: "erro_js", msg: e.message }] }); return; }
    const abertura = eventos.splice(0);
    if (abertura.some(e => e.tipo !== "dialogo")) achados.push({ tela: nome, botao: "(abrir a tela)", eventos: abertura });
    const lista = (await coletar()).slice(0, MAX_POR_TELA);
    console.log(`${nome}: ${lista.length} botões`);
    let n = 0;
    for (const b of lista) {
      if (/Sair|sair\(\)/.test(b.txt + b.oc)) continue;
      if (++n % 25 === 0) { await iniciar(); }
      try { await telaPronta(entrar); } catch (e) { await iniciar(); await telaPronta(entrar).catch(() => {}); }
      eventos.length = 0;
      const escAntes = banco.escritas.length;
      const pos = await clicarSig(b.sig).catch(() => null);
      if (!pos) continue;   // o botão só aparece em outro estado da tela
      const urlAntes = p.url();
      await p.mouse.click(pos.x, pos.y).catch(e => eventos.push({ tipo: "clique", msg: e.message.slice(0, 120) }));
      await p.waitForTimeout(700);
      const mut = await p.evaluate(() => { window.__mo && window.__mo.disconnect(); return window.__mut || 0; }).catch(() => 1);
      if (semHash(p.url()) !== semHash(urlAntes)) { await iniciar(); }
      const gravou = banco.escritas.length > escAntes;
      const ev = eventos.splice(0);
      const morto = !mut && !gravou && !ev.length;
      if (morto) ev.push({ tipo: "morto", msg: "clique sem efeito na tela, no banco ou em diálogo" });
      if (ev.some(e => e.tipo !== "dialogo")) { achados.push({ tela: nome, botao: b.txt || b.sig, oc: b.oc, eventos: ev }); console.log("  !", b.txt || b.sig, ev.map(e => e.tipo + ":" + e.msg.slice(0, 90)).join(" ; ")); }
      // segundo nível: o que o botão abriu (menu, painel, janela) também é clicado
      if (PROF2.test(nome) && mut && !ev.some(e => e.tipo === "erro_js")) {
        const base = new Set(lista.map(x => x.sig));
        const filhos = (await coletar().catch(() => [])).filter(x => !base.has(x.sig) && !/Sair|Fechar|Cancelar|✕|×/.test(x.txt)).slice(0, MAX_FILHOS);
        for (const f of filhos) {
          try { await telaPronta(entrar); } catch (e) { await iniciar(); continue; }
          const pb = await clicarSig(b.sig).catch(() => null); if (!pb) continue;
          await p.mouse.click(pb.x, pb.y).catch(() => {}); await p.waitForTimeout(600);
          eventos.length = 0; const e2 = banco.escritas.length;
          const pf = await clicarSig(f.sig).catch(() => null); if (!pf) continue;
          const u2 = p.url();
          await p.mouse.click(pf.x, pf.y).catch(er => eventos.push({ tipo: "clique", msg: er.message.slice(0, 120) }));
          await p.waitForTimeout(700);
          const m2 = await p.evaluate(() => { window.__mo && window.__mo.disconnect(); return window.__mut || 0; }).catch(() => 1);
          if (semHash(p.url()) !== semHash(u2)) await iniciar();
          const v2 = eventos.splice(0);
          if (!m2 && banco.escritas.length === e2 && !v2.length) v2.push({ tipo: "morto", msg: "clique sem efeito" });
          if (v2.some(e => e.tipo !== "dialogo")) { achados.push({ tela: nome, botao: `${b.txt || b.sig} > ${f.txt || f.sig}`, oc: f.oc, eventos: v2 }); console.log("  !!", b.txt, ">", f.txt || f.sig, v2.map(e => e.tipo + ":" + e.msg.slice(0, 90)).join(" ; ")); }
        }
      }
    }
  }

  // telas do menu lateral
  await iniciar();
  const telas = await p.evaluate(() => [...document.querySelectorAll(".lista-item[data-v]")].map(e => [e.dataset.v, e.innerText.trim().split("\n")[0]]));
  const cli = (await p.evaluate(() => D.clientes.find(c => /Cliente Teste 3/.test(c.nome)).id));
  for (const [v, rot] of telas) await varrer(`menu:${rot || v}`, async () => { await p.evaluate(v => irPara(v), v); });
  // ficha, caso e painel lateral do cliente com dois benefícios
  await varrer("ficha:cadastro", async () => { await p.evaluate(i => { abaAtiva = 0; casoSel = null; return abrirFicha(i); }, cli); await p.waitForTimeout(500); });
  await varrer("ficha:caso", async () => { await p.evaluate(i => { abaAtiva = 0; casoSel = null; return abrirFicha(i).then(() => { const k = D.casos.find(k => k.cliente_id === i); irAoCaso(k.id); }); }, cli); await p.waitForTimeout(600); });
  await varrer("painel-lateral", async () => { await p.evaluate(() => irPara("fase:inss")); await p.waitForTimeout(300); await p.locator(".linha, .tarefa-linha, [data-caso]").first().click().catch(() => {}); await p.waitForTimeout(500); });

  fs.writeFileSync(SAIDA, JSON.stringify({ telas: telas.length, achados }, null, 1));
  console.log(`\n${achados.length} achados em ${SAIDA}`);
  await nav.close(); s.close();
})().catch(e => { console.error(e); process.exit(2); });
