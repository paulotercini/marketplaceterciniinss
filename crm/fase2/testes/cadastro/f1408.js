// F1408 · passado o horário do atendimento de hoje, o aviso sai do Meu Dia, da etiqueta da ficha e do WhatsApp; o
// atendimento ainda por vir continua. Relógio fixo às 15h do dia W. Dados fictícios. Uso: node f1408.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const { criarGoogle, proximo, quando } = require("./google-simulado");
const SUPA = "https://ficticio.supabase.co";

const W = proximo(3);
const A = "c0000000-0000-4000-8000-000000000001", B = "c0000000-0000-4000-8000-000000000002", C = "c0000000-0000-4000-8000-000000000003";
const marca = (eventId, data, inicio) => ({ agenda_quarta: { eventId, data, inicio, tipo: "002", profissional: "paulo" } });
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores,
  clientes: [{ id: A, nome: "Ana Fictícia Passada", telefone: "(16) 99999-0001", campos: marca("EA", W, "10:00"), telefones: [], criado_em: "2026-01-01T12:00:00Z" },
    { id: B, nome: "Bruno Fictício Tarde de Albuquerque Cavalcanti Nogueira", telefone: "(16) 99999-0002", campos: marca("EB", W, "16:00"), telefones: [], criado_em: "2026-01-01T12:00:00Z" },
    { id: C, nome: "Clara Fictícia Longa", telefone: null, campos: marca("EC", W, "14:30"), telefones: [], criado_em: "2026-01-01T12:00:00Z" }],
  casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app || [] });
const banco = new Banco(dados);
const ev = (id, s, ini, fim, priv) => ({ id, summary: s, start: quando(W, ini), end: quando(W, fim), ...(priv ? { extendedProperties: { private: priv } } : {}) });
// a Clara tem atendimento de 14h30 às 15h30 no Google: às 15h ainda não terminou (vale o fim do evento, não 1 h)
const google = criarGoogle({ tokens: { "tok-adm": { nome: "Paulo", papel: "admin" } }, eventos: [
  ev("EA", "002 - Ana Fictícia Passada - Confirmado", "10:00", "10:30", { origem: "crm-agenda", clienteId: A, nome: "Ana Fictícia Passada" }),
  ev("EB", "002 - Bruno Fictício Tarde de Albuquerque Cavalcanti Nogueira - Confirmado", "16:00", "16:30", { origem: "crm-agenda", clienteId: B, nome: "Bruno Fictício Tarde de Albuquerque Cavalcanti Nogueira" }),
  ev("EC", "002 - Clara Fictícia Longa - Confirmado", "14:30", "15:30", { origem: "crm-agenda", clienteId: C, nome: "Clara Fictícia Longa" })] });

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, "app.html");
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
    localStorage.setItem("crm_agenda_token", "tok-adm");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(/script\.google\.com/, r => r.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify(google.post(JSON.parse(r.request().postData() || "{}"))) }));
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(`${W}T15:00:00-03:00`));
  const erros = []; p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.evaluate(async () => { await carregarAgenda("paulo"); });
  await p.waitForTimeout(800);
  const r = await p.evaluate(([A, B, C, W]) => {
    const chip = id => chipAgendaCliente(D.cliPorId.get(id));
    const meuDia = itensAgendaTodos().filter(i => i.selo === "Atendimento" && i.data === W).map(i => i.cli.id);
    const zap = htmlAtend({ k: "t", fut: [{ data: W, inicio: "10:00", fim: "10:30", profissional: "paulo" },
      { data: W, inicio: "16:00", fim: "16:30", profissional: "paulo" }], ant: [] }, "zapbarra");
    const zapVazio = htmlAtend({ k: "u", fut: [{ data: W, inicio: "10:00", fim: "10:30", profissional: "paulo" }], ant: [] }, "zapbarra");
    return { a: chip(A), b: chip(B), c: chip(C), meuDia, zap, zapVazio,
      ontem: atendPassou({ data: "2000-01-01", inicio: "10:00" }), semHora: atendPassou({ data: W }) };
  }, [A, B, C, W]);
  conf("ficha: a etiqueta do atendimento das 10h some às 15h", r.a === "");
  conf("ficha: a etiqueta do atendimento das 16h continua", /aq-chip/.test(r.b));
  conf("ficha: o atendimento que vai até 15h30 continua às 15h", /aq-chip/.test(r.c));
  conf("Meu Dia: sai o das 10h e ficam o das 16h e o de 14h30", !r.meuDia.includes(A) && r.meuDia.includes(B) && r.meuDia.includes(C));
  conf("WhatsApp: a barra mostra o das 16h e não o das 10h", /16h00/.test(r.zap) && !/10h00/.test(r.zap));
  conf("WhatsApp: só com o atendimento passado, a barra fica vazia", /vazio/.test(r.zapVazio) && !/10h00/.test(r.zapVazio));
  conf("dia anterior conta como passado; sem horário, não", r.ontem && !r.semHora);
  // F1420 · a lista de atendimentos da Agenda no Meu Dia também tira o já terminado, e a hora cabe na caixa
  const r2 = await p.evaluate(() => {
    const quem = (D.colaboradores||[]).find(c => /^paulo/i.test(c.nome||"")); const ats = quem ? atendimentosHoje(quem.id) : null;
    const box = document.createElement("div"); box.style.width = "280px"; box.innerHTML = `<ul>${linhaAtendimento({hora:"14:15", tipo:"002", nome:"X"})}</ul>`;
    document.body.appendChild(box); const b = box.querySelector(".pzc-hm"), d = b.parentElement;
    const cabe = b.getBoundingClientRect().width <= d.getBoundingClientRect().width - 3; box.remove();
    return { horas: ats && ats.map(a => a.hora), cabe };
  });
  conf("Meu Dia (Agenda): sai o das 10h e ficam 14h30 e 16h", r2.horas && !r2.horas.includes("10:00") && r2.horas.includes("14:30") && r2.horas.includes("16:00"));
  conf("a hora cabe na caixa da linha em 280 px", r2.cabe);
  // F1420 · a linha do atendimento no Meu Dia fica em uma linha só (o ⋯ ao lado da estrela), em monitor, notebook e celular
  await p.evaluate(() => irPara("meudia")); await p.waitForTimeout(600);
  for (const [w, h, cel] of [[1630, 900, false], [1280, 760, false], [390, 844, true]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400);
    const m = await p.evaluate(() => [...document.querySelectorAll("#conteudo-meio .md-atend")].map(li => {
      const r = li.getBoundingClientRect(), d = li.querySelector(".pzc-dia").getBoundingClientRect(), b = li.querySelector(".pzc-hm").getBoundingClientRect();
      const mais = li.querySelector(".md-mais"), mr = mais && mais.offsetParent ? mais.getBoundingClientRect() : null;
      return { alt: r.height, cabe: b.left >= d.left && b.right <= d.right, mesma: !mr || (mr.top < d.bottom && mr.left > d.right) };
    }));
    conf(`${w}px: ${m.length} linhas de atendimento em uma linha só, hora na caixa`, m.length >= 2 && m.every(x => x.alt < 80 && x.cabe && x.mesma));
    await p.screenshot({ path: `${process.env.TMPDIR || "/tmp"}/f1420-${w}.png` });
  }
  const tot = await p.evaluate(() => (document.querySelector(".ag-n, .ag-venc") || {}).textContent || "");
  conf(`o total do alto conta os atendimentos (${tot})`, /^\d+ ite/.test(tot) && +tot.split(" ")[0] >= 2);
  conf(`sem erro na página${erros.length ? " (" + erros[0] + ")" : ""}`, !erros.length);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length; console.log(`${ok.length - f}/${ok.length} passaram`); process.exit(f ? 1 : 0);
})();
