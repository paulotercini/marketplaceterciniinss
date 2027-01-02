// F1623 · dupla checagem: a perícia lida de anotação só entra na agenda depois de confirmada. Dados fictícios.
// Uso: node rodar.js f1623
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
let falhas = 0, nEv = 0;
const conf = (nome, ok, d = "") => { if (!ok) falhas++; console.log((ok ? "PASSOU  " : "FALHOU  ") + nome + (ok ? "" : `: ${JSON.stringify(d)}`)); };
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", r => { const u = r.request().url(), t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(/\/auth\/v1\//.test(u) ? SESSAO : t === "eventos" && r.request().method() === "POST" ? [{ id: "ev-" + (++nEv), ...r.request().postDataJSON() }] : FIX[t] || []) }); });
  await ctx.route(/script\.google\.com|fonts\.g/, r => r.abort());
  const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  const ler = t => p.evaluate(async txt => { D.eventosConferir = []; const k = D.casos[0].id, evs = await extrairEvento(txt, k);
    return (evs || []).map(e => [e.status, dataSP(e.data_hora).slice(5), horaSP(e.data_hora)]); }, t);
  for (const t of ["Falta agendar. A perícia não foi agendada, tentar 22/01", "Perícia: há vaga agendada para 22/01", "A perícia será agendada para 22/01 às 10h"])
    conf(`não é evento: ${t}`, (await ler(t)).length === 0);
  const sem = await ler("Perícia agendada para 20/12"); conf("sem hora no texto, a hora fica não informada (nunca 09:00)", sem.length === 1 && sem[0][2] === "00:00", sem);
  const com = await ler("Perícia agendada para 21/12 às 10h30"); conf("com hora, nasce a confirmar", com.length === 1 && com[0].join() === "a_confirmar,12-21,10:30", com);
  conf("fora de D.eventos enquanto aguarda", await p.evaluate(() => !D.eventos.some(e => e.status === "a_confirmar")));
  const naTela = async v => p.evaluate(async v => { clienteAberto = null; visao = v; render(); await new Promise(r => setTimeout(r, 300)); return document.querySelectorAll("#conteudo-meio .cal-susp-linha").length; }, v);
  conf("o quadro aparece no Calendário", await naTela("calendario") === 1);
  conf("o quadro aparece nos Avisos de perícia", await naTela("periciasaviso") === 1);
  await p.evaluate(() => { D.eventosConferir[0].conferencia = { veredito: "nao_agendada" }; render(); });
  conf("o que o Claude apurou que não está agendado sai do quadro", await naTela("calendario") === 0);
  await p.evaluate(() => { D.eventosConferir[0].conferencia.era_agendada = true; });
  conf("a que estava na agenda e foi desmarcada aparece para a equipe", await naTela("calendario") === 1);
  await p.evaluate(() => { D.eventosConferir[0].conferencia = { veredito: "duvida", motivo: "a anotação não diz se foi marcada" }; });
  await naTela("periciasaviso"); conf("a dúvida dele aparece com o motivo", await p.evaluate(() => /não diz se foi marcada/.test(document.querySelector(".cal-susp").textContent)));
  await p.click(".cal-susp-linha button:last-child"); await p.waitForTimeout(300);
  conf("É real leva à agenda e esvazia o quadro", await p.evaluate(() => D.eventos.some(e => e.status === "agendada" && /^ev-/.test(e.id)) && !document.querySelector(".cal-susp")));
  conf("tarefa sem hora diz que o horário não foi informado", await p.evaluate(() => asHora("00:00") === " (horário não informado)" && asHora("14:20") === " às 14:20"));
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})();
