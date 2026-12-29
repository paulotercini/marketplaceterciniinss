// F1542 (Paulo, 28.12.2026): "a tarefa já está agendada para o dia 04/01 e ainda está aparecendo para o dia de hoje. O calendário também tem erro de página".
// A linha de hoje era outra tarefa do caso (tarefas, criada pelo Gerar do pré-caso), e o clique abria o painel do cliente com a tarefa de 04/01.
// Agora a linha diz o que é e abre a própria tarefa, com Concluir e Reagendar; o calendário do cartão da tarefa ocupa a largura do cartão.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const EU = FIX.colaboradores[0].id, base = FIX.casos[0], cli0 = FIX.clientes.find(c => c.id === base.cliente_id);
const C = "c1542000-0000-0000-0000-000000000001", K = "k1542000-0000-0000-0000-000000000001";
FIX.clientes.push({ ...cli0, id: C, nome: "Cliente Teste Gama", cpf: "99915420000", telefone: "5500000052" });
FIX.casos.push({ ...base, id: K, cliente_id: C, fase: "inss", especie: "B31", der: dia(-30), prazo: dia(7), todo_prazo: dia(7), todo_task_id: "tt1542" });
FIX.atribuicoes.push({ caso_id: K, colaborador_id: EU });
FIX.andamentos = (FIX.andamentos || []).concat([{ id: "a1542", caso_id: K, autor_id: EU, texto: "Solicitei o benefício. Verificar.", criado_em: dia(0) + "T12:00:00-03:00", ao_todo: true }]);
FIX.andamento_tarefas = (FIX.andamento_tarefas || []).concat([{ id: "q1542", andamento_id: "a1542", caso_id: K, colaborador_id: EU, atribuido_por: EU, lembrar_em: dia(7), natureza: "compromisso", papel: "executa", etapas: [], concluida_em: null, criado_em: dia(0) + "T12:00:00-03:00" }]);
FIX.tarefas = (FIX.tarefas || []).concat([{ id: "t1542", caso_id: K, cliente_id: null, titulo: "⏰ Recurso ao CRPS contra a negativa da prorrogação do auxílio-doença", prazo: dia(0),
  concluida: false, concluida_em: null, particular_de: null, importante: false, anotacoes: [], anotacoes_todo: [], lista: null, repetir: null, passada_por: [] }]);
FIX.mencoes = (FIX.mencoes || []).concat(Array.from({ length: 12 }, (_, j) => j + 1).map(i => ({ id: "m154" + i, de_id: EU, para_id: EU, caso_id: K, conversa_id: "z154" + i, lida: false, lida_em: null, criado_em: dia(-i) + "T10:00:00-03:00",
  texto: "💬 Colega pede que a conversa com Cliente Teste Gama seja transferida para ele(a). Para atender, abra a conversa e use Transferir." })));
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ok = [], erros = [], conf = (n, v, x) => ok.push([n, !!v, x]);
  for (const cel of [false, true]) {
    const grav = [], ctx = await nav.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, isMobile: cel, hasTouch: cel });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_painel_cli", "1"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = decodeURIComponent(q.url());
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
      if (q.method() !== "GET") { const c = JSON.parse(q.postData() || "{}"); if (t === "tarefas") grav.push([q.method(), (u.match(/id=eq\.(\w+)/) || [])[1], c]); return rota.fulfill({ status: 204, body: "" }); }
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    await ctx.route(/fonts\./, r => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
    await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0); await p.waitForTimeout(800);
    await p.evaluate(() => irPara("meudia")); await p.waitForTimeout(500);
    const n = cel ? "cel · " : "pc · ";
    const av = await p.evaluate(() => { const sec = document.querySelector(".md-avisos"); if (!sec) return null; const h = sec.querySelector("h3").getBoundingClientRect(), l = sec.querySelector(".ag-linha"),
        t = l.querySelector(".ag-txt").getBoundingClientRect(), dt = l.querySelector(".ag-data").getBoundingClientRect(), bt = l.querySelector(".acoes .btn-mini").getBoundingClientRect(), ck = l.querySelector(".check").getBoundingClientRect();
      const cruza = (a, b) => !(a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right);
      return { titSobreTexto: cruza(h, t), botaoSobreData: cruza(bt, dt), botaoSobreCaixa: cruza(bt, ck) }; });
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/f1542-avisos-${cel ? "cel" : "pc"}.png` });
    await p.evaluate(() => { document.querySelector(".meio").scrollTop = 300; }); await p.waitForTimeout(200);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/f1542-avisos2-${cel ? "cel" : "pc"}.png` });
    const fixo = await p.evaluate(() => { const h = document.querySelector(".md-avisos h3").getBoundingClientRect(), m = document.querySelector(".meio").getBoundingClientRect();
      return [...document.querySelectorAll(".md-avisos .ag-txt")].some(t => { const r = t.getBoundingClientRect(); return r.top < h.bottom && r.bottom > h.top; }) ? h.top - m.top : null; });
    conf(n + "Avisos: rolada a lista, o título não fica por cima das linhas", fixo === null, fixo);
    await p.evaluate(() => { document.querySelector(".meio").scrollTop = 0; });
    conf(n + "Avisos: o título não cobre a linha e Conversa não cobre a data", av && !av.titSobreTexto && !av.botaoSobreData && !av.botaoSobreCaixa, av);
    const lin = await p.evaluate(() => { const l = document.querySelector('.md-lin[data-tarefa="t1542"]'); return l && l.innerText.replace(/\s+/g, " "); });
    conf(n + "a linha de hoje diz o que é a tarefa", lin && /Recurso ao CRPS/.test(lin), lin);
    await p.evaluate(() => document.querySelector('.md-lin[data-tarefa="t1542"] .pzc-t').click()); await p.waitForSelector("#pcli .pcl-nome"); await p.waitForTimeout(300);
    const pn = await p.evaluate(() => ({ nome: document.querySelector("#pcli .pcl-nome").textContent, conc: !!document.querySelector('#pcli [data-pc="concluir"]'), cli: (document.querySelector('#pcli [data-pc="ficha"]') || {}).textContent }));
    conf(n + "o clique abre a própria tarefa, com Concluir e o nome do cliente", /Recurso ao CRPS/.test(pn.nome) && pn.conc && /Gama/.test(pn.cli || ""), pn);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/f1542-tarefa-${cel ? "cel" : "pc"}.png` });
    await p.evaluate(() => document.querySelector('#pcli [data-pc="concluir"]')?.click()); await p.waitForTimeout(500);
    const c = grav.find(g => g[1] === "t1542") || [0, 0, {}]; conf(n + "Concluir conclui a tarefa da linha", c[2].concluida === true, c);
    // o calendário do cartão da tarefa do caso (pclTarefa)
    await p.evaluate(() => { fecharPainelCli(); irPara("planejado"); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const l = document.querySelector('.cartao[data-tq="q1542"]'); if (l) l.querySelector(".pzc-t").click(); }); await p.waitForTimeout(400);
    await p.evaluate(() => { const b = [...document.querySelectorAll('#pcli .an-tq [data-a="reagendar"]')].pop(); if (b) b.click(); }); await p.waitForTimeout(300);
    const cal = await p.evaluate(() => { const m = [...document.querySelectorAll("#pcli .an-reag .mcal")].find(x => x.offsetParent);
      if (!m) return null; const box = m.closest(".an-reag"), rm = m.getBoundingClientRect(), rb = box.getBoundingClientRect(),
        t = m.querySelector(".mcal-cab b").getBoundingClientRect(), nv = [...m.querySelectorAll(".mcal-nav")].map(x => x.getBoundingClientRect());
      return { larg: Math.round(rm.width), caixa: Math.round(rb.width), folgaTit: Math.round(Math.min(t.left - nv[0].right, nv[1].left - t.right)) }; });
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/f1542-cal-${cel ? "cel" : "pc"}.png` });
    conf(n + "o calendário ocupa a largura do cartão e o mês não encosta nas setas", cal && cal.larg >= Math.min(300, cal.caixa - 48) && cal.folgaTit >= 8, cal);
    await ctx.close();
  }
  await nav.close(); s.close();
  console.log("=== F1542 · tarefa da linha e calendário do cartão ===");
  ok.forEach(([n, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n + (v ? "" : "  " + JSON.stringify(x))));
  console.log("erros de página: " + (erros.join(" | ") || "nenhum"));
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  process.exit(ok.every(x => x[1]) && !erros.length ? 0 : 1);
})();
