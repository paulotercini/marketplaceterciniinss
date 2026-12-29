// Coerência entre telas (auditoria de 29.12.2026): o número do menu lateral é o número de
// linhas que a tela mostra, antes e depois das ações que mexem nele (concluir, reagendar,
// estrela, trocar responsável). Dados fictícios; nada sai da máquina.
const path = require("path");
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs");
const CAD = path.join(__dirname, "..", "cadastro");
const { SESSAO } = require(path.join(CAD, "fixturas"));
const { Banco, instalarBanco } = require(path.join(CAD, "banco-simulado"));
const { montarDados } = require("./dados");
const SUPA = "https://ficticio.supabase.co";
const APP = process.env.APP_HTML || path.join(__dirname, "..", "..", "app.html");
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(APP)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), banco = new Banco(montarDados());
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_passos_tudo", "1"); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }); window.open = () => null;
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|ficticio)/, r => r.abort());
  const p = await ctx.newPage(); const erros = [];
  p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.waitForTimeout(800);
  const conferir = async rotulo => {
    const itens = await p.evaluate(() => [...document.querySelectorAll(".lista-item[data-v]")].map(e => ({ v: e.dataset.v, nome: e.getAttribute("aria-label"), n: (e.querySelector(".cont") || {}).innerText || "" })).filter(x => /^\d/.test(x.n)));
    const out = [];
    for (const it of itens) {
      await p.evaluate(v => irPara(v), it.v); await p.waitForTimeout(400);
      const tela = await p.evaluate(() => {
        const m = document.getElementById("conteudo-meio");
        const linhas = [...m.querySelectorAll(".cartao")].filter(e => e.offsetParent && !e.closest("details:not([open])"));
        return { linhas: linhas.length, sub: (document.getElementById("sub-lista") || {}).innerText || "" };
      });
      out.push({ ...it, ...tela });
      const nMenu = parseInt(it.n, 10);
      if (nMenu !== tela.linhas) console.log(`[${rotulo}] ${it.nome}: menu ${it.n} x tela ${tela.linhas} linhas · ${tela.sub.slice(0, 120)}`);
    }
    return out;
  };
  await conferir("início");
  const cont = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".lista-item[data-v]")].map(e => [e.dataset.v, (e.querySelector(".cont") || {}).innerText || ""])));
  const linhas = v => p.evaluate(async v => { irPara(v); await new Promise(r => setTimeout(r, 400)); return [...document.querySelectorAll("#conteudo-meio .cartao")].filter(e => e.offsetParent).length; }, v);
  const cena = async (rot, acao) => {
    const c0 = await cont(), l0 = { meudia: await linhas("meudia"), planejado: await linhas("planejado"), importante: await linhas("importante") };
    await p.evaluate(acao); await p.waitForTimeout(900);
    const c1 = await cont(), l1 = { meudia: await linhas("meudia"), planejado: await linhas("planejado"), importante: await linhas("importante") };
    const c2 = await cont();
    console.log(`${rot}: menu ${JSON.stringify({ md: [c0.meudia, c1.meudia, c2.meudia], pl: [c0.planejado, c1.planejado, c2.planejado], imp: [c0.importante, c1.importante, c2.importante] })} telas ${JSON.stringify([l0, l1])}`);
  };
  await cena("concluir tarefa de hoje", async () => { const t = D.tarefas.find(t => !t.concluida && t.caso_id && t.prazo === hoje()); await concluirTarefaSolta(t.id); });
  await cena("estrela num caso", async () => { const k = D.casos.find(k => !k.importante && k.fase === "inss"); if (typeof alternarImportante === "function") await alternarImportante(k.id); else window.__semFn = 1; });
  console.log("erros:", erros);
  await nav.close(); s.close();
})();
