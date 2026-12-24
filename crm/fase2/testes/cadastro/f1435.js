// F1435 · "Não é perícia": o registro que o leitor tomou por perícia sai da lista sem gravar comparecimento nem falta,
// com Desfazer; a escolha do Resultado e a lista "sem desfecho" oferecem a opção. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => new Date(Date.now() + n * 864e5).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
const EV = "e0000000-0000-0000-0000-000000001435", EV2 = "e0000000-0000-0000-0000-000000001436", EV3 = "e0000000-0000-0000-0000-000000001437";
const TUDO = { ...FIX, casos: [{ ...FIX.casos[0] }], pericia_avisos: [],
  eventos: [{ id: EV, caso_id: CASO1, tipo: "Perícia", status: "agendada", local: "", obs: "perícia) e de 22/12", data_hora: dia(-2) + "T03:00:00.000Z" },
    { id: EV2, caso_id: CASO1, tipo: "Avaliação social", status: "agendada", local: "", obs: "", data_hora: dia(-3) + "T13:00:00.000Z" },
    { id: EV3, caso_id: CASO1, tipo: "Avaliação social", status: "agendada", local: "", obs: "", data_hora: dia(9) + "T03:00:00.000Z" }] };
const patches = [], ok = [], conf = (n, v) => ok.push([n, !!v]);
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(/script\.google\.com/, r => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }));
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url(), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (m === "PATCH" && /\/rest\/v1\/eventos\?id=eq\./.test(u)) patches.push({ id: u.split("eq.")[1], b: JSON.parse(rota.request().postData()) });
    if (m !== "GET") return rota.fulfill({ status: 201, contentType: "application/json", body: "[]" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(TUDO[t] || []) });
  });
  const p = await ctx.newPage(), erros = [];
  p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 20000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(() => { visao = "periciasaviso"; render(); }); await p.waitForTimeout(500);
  const txt = () => p.evaluate(() => document.body.innerText);
  const abrirGrupo = () => p.evaluate(() => { const d = document.querySelector(".per5 details.per-passadas"); if (d) d.open = true; });
  conf("o bloco de cima saiu: o resultado mora no grupo recolhido no fim da lista", await p.evaluate(() => { const d = document.querySelector(".per5 #lista details.per-passadas");
    return !!d && !d.open && !document.querySelector(".per5 > details") && d === d.parentNode.lastElementChild; }));
  await abrirGrupo();
  conf("a lista sem desfecho tem as duas e o botão Não é perícia", /2\s*já passaram sem resultado/.test(await txt())
    && await p.evaluate(ev => !!document.querySelector(`button[onclick="naoEhEvento('${ev}')"]`), EV) && /Não é perícia/.test(await txt()) && /Não é avaliação/.test(await txt()));
  await p.click(`button[onclick="naoEhEvento('${EV}')"]`); await p.waitForTimeout(400);
  const b = (patches[0] || {}).b || {};
  conf("grava cancelada com a marca, sem comparecimento nem falta", patches.length === 1 && b.status === "cancelada" && /✕ não é perícia$/.test(b.obs) && !/compareceu/.test(b.obs));
  await abrirGrupo(); conf("a perícia sai da lista e da contagem", /1\s*já passou sem resultado/.test(await txt()));
  conf("o aviso oferece Desfazer", await p.evaluate(() => /Desfazer/.test((document.getElementById("aviso")||{}).innerText || "")));
  await p.evaluate(() => desfazerAgora()); await p.waitForTimeout(400);
  const v = (patches[1] || {}).b || {};
  conf("Desfazer devolve status e observação anteriores", patches.length === 2 && v.status === "agendada" && v.obs === "perícia) e de 22/12");
  await abrirGrupo(); conf("a perícia volta à lista", /2\s*já passaram sem resultado/.test(await txt()));
  await p.evaluate(ev => escolhaDoPassado(ev), EV2); await p.waitForTimeout(300);
  conf("a escolha do Resultado oferece Não é avaliação social", await p.evaluate(() => /Não é avaliação social/.test(document.body.innerText)));
  await p.evaluate(ev => { const e = D.eventos.find(x => x.id === ev); e.status = "cancelada"; e.obs = "✕ não é perícia"; }, EV);
  conf("o estado do cartão diz não é perícia", await p.evaluate(ev => periciaInfo(D.eventos.find(x => x.id === ev)).estado[0] === "não é perícia", EV));
  // a linha da perícia futura corrige sem abrir a ficha
  await p.evaluate(() => { visao = "periciasaviso"; render(); }); await p.waitForTimeout(400);
  conf("a linha de Avisos tem o ⋯ com Editar, Remarcar e Não é avaliação social", await p.evaluate(ev => { const l = document.querySelector(`.per5 article.linha[data-id="${ev}"]`);
    const t = l && l.querySelector("details.tl-mais") && l.querySelector("details.tl-mais").textContent; return /Editar/.test(t) && /Remarcar/.test(t) && /Não é avaliação social/.test(t); }, EV3));
  conf("o seletor de advogado tem o Dr. Marcos", await p.evaluate(ev => !!document.querySelector(`.per5 article.linha[data-id="${ev}"] .ctrl button[data-adv="marcos"]`), EV3));
  conf("o nome do cliente leva ao caso da perícia", await p.evaluate(caso => !!document.querySelector(`.per5 .cli[data-caso="${caso}"]`), CASO1));
  await p.evaluate(ev => editarEvento(ev), EV3); await p.waitForTimeout(200);
  conf("Editar abre com a hora vazia quando o registro não tem hora", await p.evaluate(() => document.getElementById("ed-hora").value === "" && !!document.getElementById("ed-local")));
  await p.evaluate(() => { document.getElementById("ed-hora").value = "10:20"; document.getElementById("ed-local").value = "Rua Teste, 10, Monte Alto"; });
  const n0 = patches.length; await p.evaluate(ev => salvarEdicaoEvento(ev), EV3); await p.waitForTimeout(400);
  const ed = (patches[n0] || {}).b || {};
  conf("Gravar manda a hora e o local novos ao evento", patches.length === n0 + 1 && /T10:20:00-03:00$/.test(ed.data_hora) && ed.local === "Rua Teste, 10, Monte Alto" && ed.tipo === "Avaliação social");
  conf("a linha mostra a hora nova sem recarregar", /10:20/.test(await p.evaluate(ev => (document.querySelector(`.per5 article.linha[data-id="${ev}"]`)||{}).innerText || "", EV3)));
  await p.evaluate(() => desfazerAgora()); await p.waitForTimeout(400);
  conf("Desfazer devolve a hora e o local anteriores", (patches[n0 + 1] || {}).b && patches[n0 + 1].b.local === null && patches[n0 + 1].b.data_hora === TUDO.eventos[2].data_hora);
  conf("nenhum erro de página", erros.length === 0);
  console.log("=== F1435 · Não é perícia ===");
  ok.forEach(([n, v]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n));
  if (erros.length) console.log(erros);
  const ruins = ok.filter(x => !x[1]).length; console.log(`${ok.length - ruins}/${ok.length} passaram`);
  await nav.close(); s.close(); process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
