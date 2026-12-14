// Meu Dia por horário (Paulo, 10.12.2026): a hora escolhida na linha ordena o Hoje por período e grava em meudia_horario. Molde: f436.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, EU } = require("./fixturas");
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
  }, [SUPA, SESSAO]);
  const ia = [], gravou = [];
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (/functions\/v1\/anotacao_ia/.test(u)) { ia.push(JSON.parse(rota.request().postData() || "{}"));
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ cliente: "", caso_id: "", anotacao: "Juntada: laudo entregue no balcão.",
        juntada: true, lembrete_data: "2099-01-15", lembrete_texto: "ligar ao cliente", data_duvidosa: true, motivo_duvida: "sexta sem data" }) }); }
    if (/meudia_horario|andamento_tarefas/.test(u) && rota.request().method() !== "GET") gravou.push(rota.request().method() + " " + (rota.request().postData() || u));
    if (rota.request().method() !== "GET") return rota.fulfill({ status: 201, contentType: "application/json", body: "[]" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) });
  });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);

  const r = await p.evaluate(async () => {
    visao = "meudia"; filtroDia = null;
    const hj = hoje(), k = ativos()[0], cli = D.cliPorId.get(k.cliente_id);
    const a = {data: hj, k, cli, selo: "Prazo", resumo: "réplica", quem: [], donos: []};
    const b = {data: hj, k: null, cli, selo: "Prazo", resumo: "recurso", quem: [], donos: []};
    const d0 = document.createElement("div"); d0.innerHTML = ulDia(linhaDia(a));
    const sel = d0.querySelector("select.md-hora");
    mapaHora().set(chaveHora(a), "15:00");
    const d1 = document.createElement("div"); d1.innerHTML = hojePorPeriodo([a, b], [{atend: true, hora: "09:00", tipo: "001", cli: null, nome: "Fulano"}]);
    const ops = opcoesHora();
    // gravar pela tela
    document.body.appendChild(d0); const s2 = d0.querySelector("select.md-hora"); s2.value = "10:00"; await gravarHora(s2);
    const depois = mapaHora().get(chaveHora(a));
    s2.value = ""; await gravarHora(s2);
    return {temSel: !!sel, rot: sel && sel.options[0].textContent, per: [...d1.querySelectorAll(".md-per")].map(h=>h.textContent),
      ordem: [...d1.querySelectorAll("li")].map(l=>l.classList.contains("md-atend") ? "at" : l.textContent.includes("15:00") ? "a" : "b"),
      ops: [ops[0], ops[1]], depois, tirou: !mapaHora().has(chaveHora(a))};
  });
  // F1260 · "14h" na anotação, a tarefa do CRM em lembrar_hora e o choque com o atendimento
  const r2 = await p.evaluate(async () => {
    const txt = ["ligar às 14h", "retorno 9h30", "às 10:40", "prazo 10/12", "3h de trabalho", "sem hora"].map(horaDoTexto);
    const k = ativos()[0], tc = {id: "tf-hora", caso_id: k.id, colaborador_id: eu.id, lembrar_em: hoje(), lembrar_hora: null, andamento_id: "x"};
    D.tarefasPorCaso.set(k.id, [...(D.tarefasPorCaso.get(k.id)||[]), tc]);
    await gravarHoraChave("tctf-hora", "14:15");
    const it = {data: hoje(), k, cli: D.cliPorId.get(k.cliente_id), tc, quem: [], donos: []};
    return {txt, hora: horaEscolhida(it), lembrar: tc.lembrar_hora};
  });
  conf("a linha do Meu Dia tem o seletor Hora", r.temSel && r.rot === "Hora");
  conf("F1260 · com hora em ordem (atendimento 9h, item 15h) e depois Ao longo do dia", r.per.join("|") === "Ao longo do dia" && r.ordem.join(",") === "at,a,b");
  conf("F1260 · opções de 15 em 15 min no expediente", /^\d\d:\d\d$/.test(r.ops[0]) && (+r.ops[1].slice(3) - +r.ops[0].slice(3) + 60) % 60 === 15);
  conf("F1260 · '14h' na anotação vira hora; data e duração não", r2.txt.join(",") === "14:00,09:30,10:45,,,", r2.txt);
  conf("F1260 · a tarefa do CRM grava a hora em lembrar_hora", r2.lembrar === "14:15" && r2.hora === "14:15" && gravou.some(g => g.startsWith("PATCH") && g.includes('"lembrar_hora":"14:15"')));
  conf("escolher grava em meudia_horario", r.depois === "10:00" && gravou.some(g => g.startsWith("POST") && g.includes('"hora":"10:00"')));
  conf("Tirar apaga o horário", r.tirou && gravou.some(g => g.startsWith("DELETE")));
  // a tarefa do CRM no dia do To Do mostra a atribuição do caso (a do To Do), não a do autor da tarefa
  const atr = await p.evaluate(() => {
    const k = ativos().find(x => !foraDoFluxo(x)) || ativos()[0], outro = {id: "c0000000-0000-0000-0000-0000000000aa", nome: "Ingrid Teste", inicial: "I", ativo: true}, hj = hoje();
    D.colPorId.set(outro.id, outro);
    k.prazo = hj; D.atrDoCaso.set(k.id, [outro.id]);
    D.tarefasPorCaso.set(k.id, [{id: "tc-teste", caso_id: k.id, colaborador_id: eu.id, lembrar_em: hj, natureza: "compromisso"}]);
    const it = itensAgendaTodos().find(i => i.tc && i.tc.id === "tc-teste");
    return {ok: prazoEhRetorno(k), quem: it && it.quem[0] && it.quem[0].id, donos: it && it.donos, outro: outro.id, eu: eu.id};
  });
  conf("tarefa no dia do To Do mostra a atribuição do caso", !atr.ok || (atr.quem === atr.outro && atr.donos.includes(atr.eu)));
  conf("sem erro de página", !erros.length);

  let pts = 0; ok.forEach(([n, v]) => { console.log((v ? "✔ " : "✘ ") + n); if (v) pts++; });
  console.log(`\n${pts}/${ok.length}`); if (erros.length) console.log(erros.join("\n"));
  await nav.close(); s.close(); process.exit(pts === ok.length ? 0 : 1);
})();
