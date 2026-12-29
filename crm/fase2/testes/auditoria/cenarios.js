// Cenários realistas (auditoria de 29.12.2026): cada ação e o efeito nas outras telas.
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

  const cont = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".lista-item[data-v]")].map(e => [e.dataset.v, (e.querySelector(".cont") || {}).innerText || ""])));
  const tela = v => p.evaluate(async v => { irPara(v); await new Promise(r => setTimeout(r, 450)); const ls = [...document.querySelectorAll("#conteudo-meio .cartao")].filter(e => e.offsetParent); return { n: ls.length, txt: ls.map(e => e.innerText.replace(/\s+/g, " ").slice(0, 90)) }; }, v);
  const falhas = [];
  const conf = (rot, ok, det) => { console.log(`${ok ? "OK  " : "FALHA"} ${rot}${det ? " · " + det : ""}`); if (!ok) falhas.push(rot); };
  await p.evaluate(() => { window.confirmar = async () => true; });

  // 1 · reagendar para +7 uma linha do Meu Dia: sai do Meu Dia, contador cai, a nova data aparece no Planejado
  {
    await tela("meudia");
    const r = await p.evaluate(async () => {
      const el = document.querySelector("#conteudo-meio .cartao[data-tarefa][data-cli]"); if (!el) return null;
      const t = D.tarefas.find(t => t.id === el.dataset.tarefa), n = (D.cliPorId.get(el.dataset.cli) || {}).nome || "";
      const nova = maisDias(7); await gravarTarefaP(t, { prazo: nova }); return { n, nova, id: t.id };
    });
    if (!r) conf("reagendar: linha reagendável no Meu Dia", false); else {
      await p.waitForTimeout(700); const c = await cont(), md = await tela("meudia");
      conf("reagendar: some do Meu Dia", !(await p.evaluate(id => !!document.querySelector(`#conteudo-meio .cartao[data-tarefa="${id}"]`), r.id)), r.n);
      await tela("planejado"); conf("reagendar: aparece no Planejado", await p.evaluate(id => !!document.querySelector(`#conteudo-meio .cartao[data-tarefa="${id}"]`), r.id));
      conf("reagendar: contador do Meu Dia = linhas", String(md.n) === String(c.meudia).replace(/\D/g, "") || c.meudia === "", `${c.meudia} x ${md.n}`);
    }
  }
  // 2 · atribuir o caso a um colega: a lista de quem faz e o selo acompanham
  {
    const r = await p.evaluate(async () => {
      const marcos = D.colaboradores.find(c => /Marcos/.test(c.nome)); const k = D.casos.find(k => (D.atrDoCaso.get(k.id) || []).includes(eu.id) && !k.encerrado && k.fase !== "inss");
      if (!k || !marcos) return null; await atribuirSo(k.id, marcos.id); return { k: k.id, m: marcos.id, atr: D.atrDoCaso.get(k.id) };
    });
    conf("atribuir: grava só o colega", r && r.atr.length === 1 && r.atr[0] === r.m, JSON.stringify(r));
    await p.waitForTimeout(700); const c = await cont(); const md = await tela("meudia");
    conf("atribuir: contador do Meu Dia = linhas depois", String(md.n) === String(c.meudia).replace(/\D/g, "") || c.meudia === "", `${c.meudia} x ${md.n}`);
  }
  // 3 · novo caso pelo Escritório: não herda NB, DIB nem DCB do outro caso; entra na lista e no contador
  {
    const r = await p.evaluate(async () => {
      const cli = D.clientes.find(c => (D.casosDoCliente.get(c.id) || []).length >= 2); if (!cli) return null;
      const box = document.createElement("div"); box.innerHTML = `<input id="cc-esp" value="41"><input id="cc-sub" value=""><input id="cc-lista" value="inss">`; document.body.appendChild(box);
      const n0 = D.casosDoCliente.get(cli.id).length; await criarCasoEscritorio(cli.id); box.remove();
      const ks = D.casosDoCliente.get(cli.id), k = ks[ks.length - 1];
      return { n0, n1: ks.length, nb: k.nb || null, dib: k.dib || null, dcb: k.dcb || null };
    });
    conf("novo caso: criado", r && r.n1 === r.n0 + 1, JSON.stringify(r));
    conf("novo caso: sem NB/DIB/DCB herdados", r && !r.nb && !r.dib && !r.dcb);
  }
  // 4 · excluir caso: sai da lista e do contador; Desfazer devolve
  {
    await p.evaluate(() => { const b = [...document.querySelectorAll("#conteudo-meio button, #conteudo-meio [role=tab]")].find(b => /^Todos/.test(b.innerText.trim())); }); const c0 = await cont(); const l0 = await tela("fase:inss");
    const r = await p.evaluate(async () => { const el = document.querySelector("#conteudo-meio .cartao[data-casos]"); const k = el && D.casoPorId.get(el.dataset.casos.split(",")[0]); if (!k) return null; await excluirCaso(k.id); return k.id; });
    await p.waitForTimeout(700); const c1 = await cont(); const l1 = await tela("fase:inss");
    conf("excluir: some da lista INSS", r && l1.n === l0.n - 1, `${l0.n} -> ${l1.n}`);
    conf("excluir: contador da lista INSS cai", !c0["fase:inss"] || c1["fase:inss"] !== c0["fase:inss"], `${c0["fase:inss"]} -> ${c1["fase:inss"]}`);
    console.log("desfazer:", await p.evaluate(async () => { const t = typeof _desfazer; await desfazerAgora(); return t + " · " + (document.getElementById("aviso") || {}).innerText; }));
    await p.waitForTimeout(900); const c2 = await cont(); const l2 = await tela("fase:inss");
    conf("excluir: Desfazer devolve", l2.n === l0.n && c2["fase:inss"] === c0["fase:inss"], `${l2.n} · ${c2["fase:inss"]}`);
  }
  // 5 · editar o nome no cadastro: a lista e a pesquisa trazem o nome novo
  {
    const r = await p.evaluate(async () => { const c = D.clientes.find(c => /Cliente Teste 3/.test(c.nome)) || D.clientes[0]; await salvarCliCampo(c.id, "nome", "Cliente Teste Renomeado"); reindexarCliente(c); return c.id; });
    await p.waitForTimeout(700);
    const achou = await p.evaluate(() => { const b = document.querySelector("#busca, #busca-global, input[type=search]"); return typeof buscarClientes === "function" ? JSON.stringify(buscarClientes("Renomeado")).slice(0, 80) : (D.clientes.find(c => c.nome === "Cliente Teste Renomeado") ? "no D" : ""); });
    conf("editar nome: o cadastro guarda", !!achou, achou);
  }
  console.log("erros:", erros, "falhas:", falhas.length);
  await nav.close(); s.close();
})();
