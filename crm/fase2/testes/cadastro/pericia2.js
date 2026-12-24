// Integração, etapa 2 — a perícia no cartão dos andamentos, "+ perícia",
// perícia no Caso completo e no Pede ação, laudo ligado à perícia.
// Dados fictícios.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_CHEIO, CLI_VAZIO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
    window.__abertos = []; window.open = (u) => { window.__abertos.push(u); return null; };
  }, [SUPA, SESSAO]);
  const posts = [];
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (rota.request().method() === "POST" && /\/rest\/v1\/andamentos\b/.test(u)) {
      const b = JSON.parse(rota.request().postData() || "{}"); posts.push(b);
      return rota.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify([{ id: "and-novo", criado_em: new Date().toISOString(), ...b }]) });
    }
    if (rota.request().method() === "PATCH" && /\/rest\/v1\/eventos\b/.test(u)) posts.push({ patch: u, ...JSON.parse(rota.request().postData() || "{}") });
    if (rota.request().method() !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    let corpo = FIX[t] || [];
    const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
    if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(cli => abrirFicha(cli), CLI_CHEIO);
  const K = await p.evaluate(cli => {
    const k = (D.casosDoCliente.get(cli) || [])[0]; k.fase = "judicial"; k.pje_links = { "1º grau": "https://pje1g.trf3.jus.br/pje/ficticio" };
    const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv"); };
    D.eventos.push(
      { id: "ev-fut", caso_id: k.id, tipo: "Perícia", status: "agendada", data_hora: dia(12) + "T09:00:00-03:00", local: "JEF fictício, sala 2", obs: null },
      { id: "ev-avis", caso_id: k.id, tipo: "Avaliação social", status: "agendada", data_hora: dia(20) + "T14:00:00-03:00", local: null, obs: "📞 avisado" },
      { id: "ev-pass", caso_id: k.id, tipo: "Perícia", status: "agendada", data_hora: dia(-30) + "T10:00:00-03:00", local: null, obs: null },
      { id: "ev-canc", caso_id: k.id, tipo: "Perícia", status: "cancelada", data_hora: dia(-60) + "T10:00:00-03:00", local: null, obs: null });
    D._andsFicha = [...(D._andsFicha || []), { id: "and-laudo", caso_id: k.id, origem: "pje", texto: "PJe (1º grau): Juntada de laudo pericial.", criado_em: dia(-10) + "T12:00:00-03:00", andamentos_lidos: [] }];
    abaAtiva = 3; repintarFicha(); return { id: k.id, futura: dia(12) };
  }, CLI_CHEIO);
  await p.waitForTimeout(300);
  const ab = await p.evaluate(() => { const P = document.querySelector('.painel[data-p="3"]');
    const card = id => { const l = P.querySelector(`li.tl-pericia[data-ev="${id}"]`); return l ? { bar: [...l.querySelectorAll(".tl-mais-it")].map(b => b.textContent.trim()).join(" · "), txt: l.textContent.replace(/\s+/g, " "), sub: (l.querySelector(".pzc-sub") || {}).textContent || "",
      chip: (l.querySelector(".per-chip") || {}).textContent || "", forte: (l.querySelector(".per-acao") || {}).textContent || "", acoes: l.querySelectorAll(".per-acao").length, linha: l.classList.contains("pzc-lin") && !!l.querySelector(".pzc-dia") && !!l.querySelector(".pzc-quem .pz-av") } : null; };
    return { fut: card("ev-fut"), avis: card("ev-avis"), pass: card("ev-pass"), canc: card("ev-canc"),
      form: !!P.querySelector("details.per-novo:not([open]) #ne-data"), velho: !!P.querySelector(".data-box"), ordem: [...P.querySelectorAll("li.tl-pericia")].map(l => l.dataset.ev).join(",") }; });
  conf("a aba Perícias usa a linha única (data, título, chip, quem age, uma ação), sem o bloco roxo antigo", ab.fut && ab.fut.linha && !ab.velho && [ab.fut, ab.avis, ab.pass, ab.canc].every(c => c && c.acoes === 1));
  conf("perícia futura sem aviso: Avisar é o botão cheio, com Preparar, portal e mensagem no ⋯", ab.fut && ab.fut.forte === "Avisar" && /Preparar/.test(ab.fut.bar) && /Abrir no/.test(ab.fut.bar) && /Mensagem/.test(ab.fut.bar) && ab.fut.chip === "Sem aviso" && /^Aviso pendente · atendimento/.test(ab.fut.sub));   // E2.4 · o estado virou o chip "Sem aviso"
  conf("depois do aviso, a ação é Abrir, com Preparar no ⋯ e o chip Agendada", ab.avis && ab.avis.forte === "Abrir" && /Preparar/.test(ab.avis.bar) && !/Avisar/.test(ab.avis.bar) && ab.avis.chip === "Agendada" && /^Aviso feito/.test(ab.avis.sub));
  conf("perícia que passou: Compareceu, Não compareceu e Remarcada no ⋯, e mostra o laudo juntado com o documento do processo", ab.pass && ab.pass.forte === "Resultado" && /Compareceu · Não compareceu · Remarcada/.test(ab.pass.bar) && ab.pass.chip === "A confirmar" && /laudo juntado em/.test(ab.pass.sub) && /Laudo juntado em/.test(ab.pass.txt));
  conf("cancelada fica no histórico, só com Abrir e sem o laudo da outra", ab.canc && !ab.canc.bar && ab.canc.forte === "Abrir" && ab.canc.chip === "Cancelada" && !/Laudo/i.test(ab.canc.txt));
  conf("o formulário de agendar fica atrás do + perícia", ab.form);
  conf(`as futuras vêm primeiro, depois as anteriores (${ab.ordem})`, ab.ordem === "ev-fut,ev-avis,ev-pass,ev-canc");
  const menu = await p.evaluate(() => [...document.querySelectorAll('li.tl-pericia[data-ev="ev-fut"] .tl-mais-it')].map(b => b.textContent.trim()));
  conf(`o ⋯ guarda Preparar, portal, mensagem, Google Agenda, copiar, enviar e cancelar (${menu.join(" · ")})`, menu.length === 10 && menu[0] === "Abrir" && menu[1] === "Preparar" && /^Abrir no/.test(menu[2]) && menu[3] === "Mensagem" && /Google Agenda/.test(menu[4]) && /^Enviar/.test(menu[6]) && menu[7] === "Editar" && /^Não é/.test(menu[8]) && /Cancelar/.test(menu[9]));   // F1435: Editar e Não é   // F1060 · E2.4 · uma ação à vista
  if (process.env.SHOTS) await (await p.$('.painel[data-p="3"]')).screenshot({ path: path.join(process.env.SHOTS, "pericias.png") });

  // Preparar abre o seguimento com o roteiro da perícia
  await p.evaluate(() => prepararPericia("ev-fut")); await p.waitForTimeout(250);
  conf("Preparar abre o seguimento com o roteiro (atendimento, véspera, estudo)", await p.evaluate(() => !!document.getElementById("rot-atend") && segAberto && segAberto.prep === true));
  await p.evaluate(() => fecharCaixa());
  // Mensagem ao cliente: o lembrete pronto, para conferir
  await p.evaluate(() => msgPericia("ev-fut")); await p.waitForTimeout(150);
  conf("Mensagem ao cliente abre o lembrete pronto, editável", await p.evaluate(() => (document.getElementById("msg-and") || {}).value.length > 10));
  await p.evaluate(() => fecharCaixa());

  // Caso completo e Pede ação
  await p.evaluate(id => { casoSel = id; abaAtiva = 2; subAba = "tudo"; filtroTudo = "tudo"; repintarFicha(); }, K.id); await p.waitForTimeout(300);
  const cc = await p.evaluate(() => ({ n: document.querySelectorAll('.painel[data-p="2"] li.tl-pericia').length,
    acao: ((document.querySelector(".cc-acao-n") || {}).textContent || "").trim() }));
  conf(`no Caso completo a perícia é o mesmo cartão (${cc.n})`, cc.n === 3);
  await p.evaluate(() => { filtroTudo = "acao"; repintarFicha(); });
  const ac = await p.evaluate(() => [...document.querySelectorAll('.painel[data-p="2"] li.tl-pericia')].map(l => l.dataset.ev).sort().join(","));
  conf(`Pede ação conta a perícia sem aviso e a que passou sem confirmação (${ac})`, ac === "ev-fut,ev-pass");
  await p.evaluate(() => { filtroTudo = "tudo"; repintarFicha(); });

  // E1.2 · a realizada sem laudo: chip âmbar Sem laudo e a ação Resultado, que grava a anotação [PERÍCIA] no caso
  await p.evaluate(id => { const d = new Date(); d.setDate(d.getDate() - 5);
    D.eventos.push({ id: "ev-real", caso_id: id, tipo: "Perícia", status: "realizada", data_hora: d.toLocaleDateString("sv") + "T09:00:00-03:00", local: "JEF fictício", obs: null });
    casoSel = id; abaAtiva = 3; repintarFicha(); }, K.id); await p.waitForTimeout(250);
  const re = await p.evaluate(() => { const l = document.querySelector('.painel[data-p="3"] li.tl-pericia[data-ev="ev-real"]');
    return l ? { chip: (l.querySelector(".per-chip") || {}).textContent, acao: (l.querySelector(".per-acao") || {}).textContent } : null; });
  conf(`realizada sem laudo: chip Sem laudo e a ação Resultado (${JSON.stringify(re)})`, re && re.chip === "Sem laudo" && re.acao === "Resultado");
  await p.evaluate(() => document.querySelector('.painel[data-p="3"] li.tl-pericia[data-ev="ev-real"] .per-acao').click()); await p.waitForTimeout(150);
  const cx = await p.evaluate(() => ({ ops: [...document.querySelectorAll('input[name="per-res"]')].map(i => i.value), txt: (document.getElementById("per-res-txt") || {}).value || "" }));
  conf("Resultado abre a caixa com Favorável, Desfavorável e Aguardando laudo, e o molde [PERÍCIA]", cx.ops.join("|") === "Favorável|Desfavorável|Aguardando laudo" && /O que o perito considerou:/.test(cx.txt));
  await p.evaluate(() => { document.querySelector('input[name="per-res"][value="Favorável"]').checked = true;
    const t = document.getElementById("per-res-txt"); t.value = t.value.replace("O que o perito considerou: ", "O que o perito considerou: capacidade reduzida"); });
  await p.evaluate(() => salvarResultadoPericia("ev-real")); await p.waitForTimeout(400);
  const an = posts.find(b => /^\[PERÍCIA\] Resultado: Favorável/.test(b.texto || "")), pt = posts.find(b => b.patch && /ev-real/.test(b.patch));
  conf("grava a anotação no caso, só com as linhas preenchidas", an && /O que o perito considerou: capacidade reduzida/.test(an.texto) && !/Próximo passo:/.test(an.texto) && an.publico === false);
  conf("e o resultado no evento (obs), que tira a perícia de Sem laudo", pt && /⚖ resultado: favorável/.test(pt.obs) && await p.evaluate(() => {
    const e = D.eventos.find(x => x.id === "ev-real"), u = document.createElement("ul"); if (!e) return false; u.innerHTML = linhaPericia(e);
    return /favorável/.test(e.obs) && u.querySelector(".per-chip").textContent === "Concluída" && /resultado favorável/.test(u.querySelector(".pzc-sub").textContent); }));

  for (const [nome, v] of ok) console.log(`${v ? "PASSOU" : "FALHOU"}  ${nome}`);
  console.log(`erros de console: ${erros.length ? erros.join(" | ") : "nenhum"}`);
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  console.log(`${ok.length - ok.filter(([, v]) => !v).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error("FALHA", e); process.exit(1); });
