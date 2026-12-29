// F1484 (Paulo, 26.12.2026, "Aplicar tudo"): Minhas Tarefas com grupos por data, listas, repetição, Passadas a colegas e Excluir com Desfazer.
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
    const toca = async sel => { await p.evaluate(sel => document.querySelector(sel).click(), sel); await p.waitForTimeout(250); };
    const desfaz = () => toca("#aviso .aviso-bt");
    const n = cel ? "cel · " : "pc · ", g0 = await grupos();
    conf(n + "grupos por data, Passadas, Sem data e Concluídas", g0 === "Vencidas 1|Hoje 2|Próximos 7 dias 1|Mais tarde 1|Passadas a colegas 1|Sem data 1|Concluídas 1", g0);
    conf(n + "Sem data e Concluídas recolhidas, sem círculo de concluir", await p.evaluate(() => !document.querySelector(".mtf-f[open]") && !document.querySelector("#conteudo-meio .check")));
    conf(n + "sem rolagem lateral da tela", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/lista-${cel ? "cel" : "pc"}.png` });
    const l2 = await p.evaluate(() => ["t2", "t4", "t6"].map(i => document.querySelector(`[data-tarefa="${i}"] small`).textContent).join("|"));
    conf(n + "a linha diz lista, repetição e com quem está", l2 === `Rotina · repete todo dia útil|Bancos · repete todo dia 30|Escritório · com ${colega.nome.split(" ")[0]}`, l2);
    const ch = await p.evaluate(() => [...document.querySelectorAll(".mtf-ch .fchip")].map(b => b.textContent.trim()).join("|"));
    conf(n + "listas próprias com a contagem", ch === "Todas|Bancos 2|Escrita 1|Escritório 2|Rotina 1|+ Lista", ch);
    await abre("t2");
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/painel-${cel ? "cel" : "pc"}.png` });
    const sec = await p.evaluate(() => [...document.querySelectorAll("#pcli h3")].map(h => h.textContent).join("|") + "|" + !!document.querySelector('#pcli [data-pc="excluir"]'));
    conf(n + "painel: Atribuído a, Concluir em, Repetir, Lista, Anotações e Excluir", sec === "Atribuído a|Concluir em|Repetir|Lista|Anotações|true", sec);
    // a que se repete não fecha: vai ao próximo dia útil, e o Desfazer devolve
    await toca('#pcli [data-pc="concluir"]'); await p.waitForTimeout(400);
    const c = grav.at(-1) || [0, 0, {}]; conf(n + "concluir a repetida passa à próxima data", c[1] === "t2" && c[2].prazo > dia(0) && !("concluida" in c[2]), c);
    await desfaz(); conf(n + "Desfazer devolve a data", grav.at(-1)[2].prazo === dia(0), grav.at(-1));
    await abre("t5"); await toca('#pcli [data-pc="repetir"][data-val="m"]');
    conf(n + "Repetir por mês guarda o dia", JSON.stringify(grav.at(-1)[2].repetir) === JSON.stringify({ n: 1, un: "m", dia: +dia(20).slice(8) }), grav.at(-1));
    conf(n + "31 de janeiro repetido por mês não perde o dia", await p.evaluate(() => { const r = { n: 1, un: "m", dia: 31 }; const f = somarRepetir("2027-01-31", r); return f === "2027-02-28" && somarRepetir(f, r) === "2027-03-31"; }));
    await toca('#pcli [data-pc="lista"][data-val="Bancos"]'); conf(n + "a lista muda", grav.at(-1)[2].lista === "Bancos", grav.at(-1));
    // passar a um colega
    await toca(`#pcli [data-pc="tpara"][data-id="${colega.id}"]`);
    conf(n + "passar ao colega grava o dono e quem passou", grav.at(-1)[2].particular_de === colega.id && grav.at(-1)[2].passada_por.includes(eu.id) && /Passadas a colegas 2/.test(await grupos()), grav.at(-1));
    conf(n + "a passada não conta no Meu Dia de quem passou", await p.evaluate(() => { const t = D.tarefas.find(x => x.id === "t6"), a = quantosNoMeuDia(), z = t.prazo; t.prazo = hoje(); const b = quantosNoMeuDia(); t.prazo = z; return a === b; }));
    await desfaz(); conf(n + "Desfazer traz de volta", grav.at(-1)[2].particular_de === eu.id && !grav.at(-1)[2].passada_por.length, grav.at(-1));
    const antes = grav.length; await toca(`#pcli [data-pc="tpara"][data-id="${eu.id}"]`); conf(n + "a pessoal não fica sem dono", grav.length === antes);
    await toca('#pcli [data-pc="excluir"]'); conf(n + "Excluir é lógica", grav.at(-1)[0] === "PATCH" && grav.at(-1)[2].excluida_em && !(await p.$('.mtf-l[data-tarefa="t5"]')), grav.at(-1));
    await desfaz(); conf(n + "Desfazer a exclusão", grav.at(-1)[2].excluida_em === null && grav.at(-1)[2].concluida === false && !!(await p.$('.mtf-l[data-tarefa="t5"]')), grav.at(-1));
    // filtro e nova tarefa na lista escolhida
    await toca('.mtf-ch [data-mtl="Bancos"]'); await p.fill("#nt-titulo", "Ligar ao gerente amanhã"); await p.press("#nt-titulo", "Enter"); await p.waitForTimeout(400);
    const nv = grav.at(-1); conf(n + "a nova entra na lista escolhida, com a data do texto", nv[0] === "POST" && nv[2].lista === "Bancos" && nv[2].prazo === dia(1) && nv[2].titulo === "Ligar ao gerente", nv);
    await toca("#mtf-mais"); await p.fill('#modal [data-pcm="nome"]', "Compras"); await toca("#pcm-ok");
    conf(n + "+ Lista cria e abre a lista", await p.evaluate(() => document.querySelector(".mtf-ch .fchip.on").textContent.trim()) === "Compras 0");
    await ctx.close();
  }
  await nav.close(); s.close();
  console.log("=== F1484 · Minhas Tarefas ===");
  ok.forEach(([n, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n + (v ? "" : "  " + JSON.stringify(x))));
  console.log("erros de página: " + (erros.join(" | ") || "nenhum"));
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  process.exit(ok.every(x => x[1]) && !erros.length ? 0 : 1);
})();
