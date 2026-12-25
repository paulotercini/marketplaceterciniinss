// E3.1 e E3.5 (etapa 3 aprovada pelo Paulo): o Meu Dia com a faixa do prazo fatal, o grupo Corrigir hoje, as Mensagens
// prontas e o Avisar da perícia; o documento do pré-caso em Lembretes e a perícia no dia da Agenda. Computador e celular.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co", OUT = process.argv[2] || "/tmp/saida";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const C1 = FIX.casos[0].cliente_id;
FIX.casos[0].prazo = dia(2); FIX.casos[0].origem_lista = FIX.casos[0].mover_para = "🗓 Tarefas com Prazo"; FIX.casos[0].fase = "outro";
FIX.clientes.push({ id: "c9990000-0000-0000-0000-000000000001", nome: "Cliente Teste Pré-caso", cpf: "99900000001", telefone: "5500000000011", dn: "01011960",
  campos: { docs_pedidos: [{ ate: dia(-3), itens: [{ nome: "CTPS" }, { nome: "Laudo médico" }] }] } });
FIX.pagamentos = [{ id: "p9990000-0000-0000-0000-000000000001", cliente_id: C1, caso_id: FIX.casos[0].id, status: "aberto", vencimento: dia(-4), valor: 1500, natureza: "contrato", descricao: "Parcela 2 de 6" }];
FIX.eventos = [{ id: "e9990000-0000-0000-0000-000000000001", caso_id: FIX.casos[0].id, tipo: "Perícia médica", status: "agendada", data_hora: dia(1) + "T13:30:00Z", local: "APS Centro" }];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ok = []; const conf = (n, v, x) => ok.push([n, !!v, x]); const erros = [];
  for (const [nome, vp, cel] of [["desk", { width: 1280, height: 800 }, false], ["cel", { width: 390, height: 844 }, true]]) {
    const ctx = await nav.newContext({ viewport: vp });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); window.PZ_TODOS_TIPOS = true; }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1]; let corpo = FIX[t] || [];
      const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/); if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) }); });
    const p = await ctx.newPage(); p.on("pageerror", e => erros.push(nome + ": " + e.message));
    await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForTimeout(2500);
    if (cel) await p.evaluate(() => document.querySelector(".app").classList.add("celular"));
    await p.evaluate(() => { irPara("meudia"); }); await p.waitForTimeout(800);
    const md = await p.evaluate(() => ({ sub: document.getElementById("sub-lista").innerText,
      fatal: !!document.querySelector(".md-fatal"), corr: (document.querySelector(".md-corr-tit")||{}).innerText,
      titData: (document.querySelector("#titulo-lista .md-tit-data")||{}).textContent || "", nPl: document.querySelectorAll("#conteudo-meio .md-corr .pl-n").length,
      cab: !!document.querySelector("#conteudo-meio .md-cab"), msg: [...document.querySelectorAll(".md-msg li")].map(l => l.innerText.replace(/\s+/g, " ")),
      avisar: [...document.querySelectorAll(".md-lin .md-sec button.btn-mini")].map(b => b.textContent), visivel: [...document.querySelectorAll(".md-lin > button.btn-mini")].length,
      ordem: [...document.querySelectorAll("#conteudo-meio .md-fatal, #conteudo-meio .md-corr, #conteudo-meio .md-msg")].map(e => e.className.split(" ").find(c => /^md-/.test(c))) }));
    conf(`${nome} · o alto diz o dia por extenso e o total de itens`, /^\p{L}+(-feira)?, \d+ de \p{L}+\. \d+ ite(m|ns)\./u.test(md.sub), md.sub);
    // F1437 · o Meu Dia mostra unicamente o que vence hoje: saem a faixa do próximo fatal e as Mensagens prontas
    conf(`${nome} · F1437 · sem a faixa do prazo fatal e sem Mensagens prontas`, !md.fatal && !md.msg.length && !md.ordem.some(c => c !== "md-corr"), md.ordem);
    if (!cel) conf(`${nome} · o grupo Corrigir hoje conta os itens`, /^Corrigir hoje \d+$/.test((md.corr || "").trim()), md.corr);
    // F1470 · no celular a data, com o ano, fica ao lado do título; o total aparece uma vez (grupo Hoje), sem "Corrigir hoje" nem a linha do dia
    else conf("cel · F1470 · data com ano ao lado do título e total uma única vez", /^\p{L}+(-feira)?, \d+ de \p{L}+ de \d{4}$/u.test(md.titData) && !md.corr && !md.cab && md.nPl === 1, md);
    if (!cel) conf("desk · F1470 · a data ao lado do título é só do celular", !md.titData, md.titData);
    if (!cel) conf("a perícia sem aviso guarda o Avisar no menu, fora da linha (F1089)", md.avisar.includes("Avisar") && md.visivel === 0, md);
    if (!cel) {
      const ag = await p.evaluate(d => periciasDaAgenda(d), dia(1));
      conf("a perícia marcada aparece no dia da Agenda, só para leitura, com Abrir", /Perícias do dia · 1/.test(ag) && /Perícia médica/.test(ag) && /abrirFicha/.test(ag) && !/data-aqvaga/.test(ag));
    }
    if (process.env.CAPTURA) await p.screenshot({ path: `${OUT}/e3a-${nome}-meudia.png`, fullPage: true });
    await p.evaluate(() => { abrirFicha("c9990000-0000-0000-0000-000000000001"); }); await p.waitForTimeout(800);
    await p.evaluate(() => { abaAtiva = 5; repintarFicha(); }); await p.waitForTimeout(500);
    if (!cel) conf("o documento pedido no pré-caso entra nos Lembretes do cliente, com Cobrar", await p.evaluate(() =>
      linhasDeDatas("c9990000-0000-0000-0000-000000000001").linhas.some(l => l.rotulo === "Documento pedido" && /CTPS; Laudo médico/.test(l.resumo) && /cobrarDocsPc/.test(l.acao))));
    await ctx.close();
  }
  console.log("=== E3.1 e E3.5 · Meu Dia e integração ===");
  ok.forEach(([n, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n + (v || x === undefined ? "" : "  → " + JSON.stringify(x))));
  console.log("erros de página:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
