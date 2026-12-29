// F1494 · a janela Dar seguimento das Novidades no padrão do Anotar (pedido do Paulo, 26.12.2026)
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_CHEIO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";

// datas RELATIVAS (a suíte roda todo dia): julgamento num dia útil de seg a
// qui, alguns dias à frente — assim o "dia seguinte útil" é o dia corrido
const iso = d => d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
const mais = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const br = d => iso(d).split("-").reverse().join(".");
// o dia seguinte também não pode ser feriado nacional fixo (20/11 caía na sexta e o app pulava a segunda)
// shortcut: só os feriados fixos; os móveis (Sexta-feira Santa) podem voltar a quebrar perto da Páscoa
const FERIADO = d => ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"].includes(iso(d).slice(5));
let SALTO = 3; while ([0, 5, 6].includes(mais(SALTO).getDay()) || FERIADO(mais(SALTO)) || FERIADO(mais(SALTO + 1))) SALTO++;
const dJul = mais(SALTO), dLem = mais(SALTO + 1);
const curto = br(dJul).slice(0, 6) + iso(dJul).slice(2, 4);   // dd.mm.aa → dd/mm/aa
const curtoBarra = curto.replace(/\./g, "/");

const NOV = "a0000000-0000-0000-0000-00000001494a";
FIX.andamentos = FIX.andamentos || [];
FIX.andamentos.push({ id: NOV, caso_id: CASO1, origem: "pat", origem_id: "nov1494",
  criado_em: "2026-08-17T09:00:00Z", andamentos_lidos: [],
  texto: `Encaminhado para julgamento - Agendado para ${curtoBarra} 14:20 - 25ª Junta de Recursos` });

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
  }, [SUPA, SESSAO]);
  const escritos = [];
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url(), m = rota.request().method();
    if (/\/auth\/v1\//.test(u))
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    if (m !== "GET") {
      const corpo = JSON.parse(rota.request().postData() || "{}");
      escritos.push({ m, t, corpo });
      const rep = /return=representation/.test(JSON.stringify(rota.request().headers()));
      return rota.fulfill({ status: rep ? 201 : 204, contentType: "application/json",
        body: rep ? JSON.stringify([{ id: "n" + escritos.length, ...corpo }]) : "" });
    }
    let corpo = FIX[t] || [];
    const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
    if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error") erros.push("console: " + m.text()); });
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);

  // F1494 · Dar seguimento no padrão do Anotar: Lista com a atual, Lembrar em Hoje/Amanhã/mês, Prazo fatal; sem catálogo nem intimação
  const NOVS = await p.evaluate(() => JSON.stringify(D.novid || []));
  const reabrir = async () => { await p.evaluate(n => { if (document.querySelector(".seg-v2")) fecharCaixa(); D.novid = JSON.parse(n); visao = "novidades"; render(); }, NOVS);
    await p.click('.nov button:has-text("dar seguimento")'); await p.waitForSelector(".seg-v2"); };
  for (const larg of [1440, 390]) {
    await p.setViewportSize({ width: larg, height: larg > 500 ? 1000 : 844 });
    await reabrir();
    const t = `[${larg}] `;
    const r = await p.evaluate(() => { const v = document.querySelector(".seg-v2"), atual = [...v.querySelectorAll(".seg-lista.on")];
      return { listas: v.querySelectorAll(".seg-lista").length, atual: atual.map(b => b.dataset.l), selo: atual.length && /atual/.test(atual[0].textContent),
        esperado: listaDe(D.casoPorId.get(segAberto.casoId)), dias: [...v.querySelectorAll(".seg-dia")].map(b => b.textContent.trim()),
        cal: !!v.querySelector(".mcal button[data-d]"), fatal: !!v.querySelector("#seg-fatal"),
        velhos: !!(document.getElementById("seg-prazo") || document.getElementById("seg-cat") || document.getElementById("seg-de")) || /intimado em|calcule pelo catálogo/.test(v.textContent),
        larguraOk: v.scrollWidth <= v.clientWidth + 1 }; });
    conf(t + "a lista atual do caso aparece marcada como atual", r.listas >= 8 && r.atual.length === 1 && r.atual[0] === r.esperado && r.selo);
    conf(t + "Concluir em tem Hoje, Amanhã, os atalhos do julgamento e o calendário do mês", r.dias.includes("Hoje") && r.dias.includes("Amanhã") && r.dias.includes("dia seguinte") && r.cal);
    conf(t + "o Prazo fatal é botão; catálogo e intimação saíram", r.fatal && !r.velhos);
    conf(t + "a janela não transborda na largura", r.larguraOk);
    // um clique no dia do calendário escolhe a data e marca o atalho
    const amanha = await p.evaluate(() => maisDias(1));
    await p.evaluate(d => { const b = document.querySelector(`.seg-v2 .mcal button[data-d="${d}"]`); if (b) b.click(); else segData(d, true); }, amanha);
    conf(t + "o dia do calendário vira a data e acende Amanhã", await p.evaluate(d => document.getElementById("seg-data").value === d && [...document.querySelectorAll('.seg-dia.on')].some(b => b.textContent.trim() === "Amanhã"), amanha));
    // trocar de lista, marcar prazo fatal e registrar com Enter
    await p.click('.seg-lista[data-l="👪 Judicial"]');
    await p.click("#seg-fatal");
    conf(t + "a frase diz que move o caso e marca o prazo fatal", /move o caso para .*Judicial/.test(await p.textContent("#seg-frase")) && /PRAZO FATAL/.test(await p.textContent("#seg-frase")));
    escritos.length = 0;
    await p.focus("#seg-txt"); await p.keyboard.press("Enter");
    await p.waitForTimeout(800);
    const mv = escritos.findIndex(x => x.m === "PATCH" && x.t === "casos" && x.corpo.mover_para === "👪 Judicial" && x.corpo.fase === "judicial");
    const pz = escritos.findIndex(x => x.m === "PATCH" && x.t === "casos" && x.corpo.mover_para === "🗓 Tarefas com Prazo");
    conf(t + "o Enter registra: move para Judicial e depois vai a Tarefas com Prazo, de volta ao Judicial", mv >= 0 && pz > mv && escritos[pz].corpo.ronda.prazo_de === "👪 Judicial" && escritos[pz].corpo.prazo === amanha);
    conf(t + "a tarefa nasce de natureza fatal na data escolhida", escritos.some(x => x.m === "POST" && /tarefas/.test(x.t) && x.corpo.natureza === "fatal" && x.corpo.lembrar_em === amanha));
    conf(t + "a anotação sai com o carimbo [PRAZO]", escritos.some(x => x.m === "POST" && x.t === "andamentos" && /^⏰ \[PRAZO /.test(x.corpo.texto || "")));
    if (larg === 1440) {
      await reabrir();
      await p.locator(".modal-cx").screenshot({ path: path.join(process.env.SHOT_DIR || __dirname, "f1494-seguimento.png") }).catch(() => {});
      // só a lista, sem anotação: registra a troca
      await p.fill("#seg-txt", "");
      await p.click('.seg-lista[data-l="🌻 INSS"]');
      escritos.length = 0;
      await p.click('.modal-cx button:has-text("Registrar")'); await p.waitForTimeout(600);
      conf(t + "trocar só a lista também registra, sem anotação", escritos.some(x => x.m === "PATCH" && x.corpo.mover_para === "🌻 INSS") && !escritos.some(x => x.t === "andamentos" && x.m === "POST"));
      // nova novidade some ao marcar lida; reabre a caixa para a largura do celular
      await p.evaluate(id => { const n = (D.novid || []).find(x => x.id === id); if (n) n.andamentos_lidos = []; }, NOV);
    }
  }

  // F1494 · a Fase atual do caso abre o seletor com as dez listas e a atual marcada
  await p.setViewportSize({ width: 1440, height: 1000 });
  await p.evaluate(c => { fecharCaixa && fecharCaixa(); const k = D.casoPorId.get(c); k.mover_para = "👪 Judicial"; k.fase = "judicial"; const d = document.createElement("div"); d.id = "t1494"; d.innerHTML = linhaCaso(k); document.body.appendChild(d); }, CASO1);
  await p.waitForSelector(".lc5-lista", { timeout: 8000 }).catch(() => {});
  const temBt = await p.evaluate(() => !!document.querySelector(".lc5-lista"));
  conf("a Fase atual é botão", temBt);
  if (temBt) {
    await p.evaluate(() => document.querySelector("#t1494 .lc5-lista").click());
    const mm = await p.evaluate(() => { const m = document.getElementById("menu-mover"); return m ? { its: [...m.querySelectorAll(".mm-it")].map(x => x.dataset.l), atual: (m.querySelector(".mm-it.atual") || {}).dataset } : null; });
    conf("o seletor traz as dez listas na ordem pedida, com a atual marcada", mm && mm.its.length === 10 && mm.its[0] === "🙋 Escritório" && mm.its[9] === "🗓 Tarefas com Prazo" && mm.its.includes("💰 Contribuições") && mm.atual && mm.atual.l === "👪 Judicial");
    escritos.length = 0;
    await p.evaluate(() => [...document.querySelectorAll("#menu-mover .mm-it")].find(x => x.dataset.l === "🗓 Tarefas com Prazo").click());
    await p.waitForTimeout(500);
    const w = escritos.find(x => x.m === "PATCH" && x.t === "casos");
    conf("ir a Tarefas com Prazo guarda a lista de volta e não mexe no prazo", w && w.corpo.mover_para === "🗓 Tarefas com Prazo" && w.corpo.ronda && w.corpo.ronda.prazo_de === "👪 Judicial" && !("prazo" in w.corpo));
    escritos.length = 0;
    await p.evaluate(() => document.querySelector("#t1494 .lc5-lista").click());
    await p.evaluate(() => [...document.querySelectorAll("#menu-mover .mm-it")].find(x => x.dataset.l === "💰 Contribuições").click());
    await p.waitForTimeout(500);
    const c = escritos.find(x => x.m === "PATCH" && x.t === "casos");
    conf("Contribuições leva a Aposentadorias Futuras no To Do", c && c.corpo.mover_para === "🙏 Aposentadorias Futuras" && c.corpo.fase === "aposentadoria_futura");
  }

  for (const [n, v] of ok) console.log(`${v ? "PASSOU" : "FALHOU"}  ${n}`);
  console.log(`erros de console: ${erros.length ? erros.join(" | ") : "nenhum"}`);
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  await nav.close(); s.close();
  process.exit(falhas ? 1 : 0);
})();
