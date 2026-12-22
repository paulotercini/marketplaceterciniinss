// F1299 · LOTE G3: DJEN nas Novidades (com e sem caso), botão Buscar, desfecho da decisão com prazo e tarefa,
// e consentimento antes de gravar o atendimento. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const CASO = FIX.casos[0].id;
const NOVID = [{ id: "d0000000-0000-0000-0000-000000000001", caso_id: CASO, origem: "djen", criado_em: new Date().toISOString(), andamentos_lidos: [],
  texto: "📜 DJEN · TRF3 · Intimação · JEF Catanduva — disponibilizada em 14/12/2026 — processo 5000001-11.2026.4.03.6314\n\nSentença julgada procedente" },
  { id: "d0000000-0000-0000-0000-000000000002", caso_id: CASO, origem: "pat", criado_em: new Date().toISOString(), andamentos_lidos: [],
  texto: "Benefício indeferido por falta de qualidade de segurado" }];
const SEM = [{ id: "777", processo: "10000022220268260368", processo_fmt: "1000002-22.2026.8.26.0368", tribunal: "TJSP", tipo: "Intimação", orgao: "1ª Vara", disponibilizada: "2026-12-14", texto: "Despacho" }];
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  const posts = [];
  await ctx.route(SUPA + "/**", rota => {
    const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (m !== "GET") posts.push([m, u, rota.request().postData() || ""]);
    if (/rpc\/djen_gravar/.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, novos: 1, ligados: 1 }) });
    if (m === "POST" && /\/andamentos/.test(u)) return rota.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify([{ id: "e0000000-0000-0000-0000-000000000001" }]) });
    if (m === "POST" && /andamento_tarefas/.test(u)) return rota.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify([{ id: "e0000000-0000-0000-0000-000000000002", caso_id: CASO }]) });
    if (m === "GET" && /\/andamentos\?/.test(u) && /origem=in/.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(NOVID) });
    if (m === "GET" && /djen_comunicacoes/.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SEM) });
    if (m !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = []; p.on("pageerror", e => erros.push(e.message));
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.evaluate((c) => { window.__confirmarProprio = true; window.FIX_CASO = c; }, CASO);
  await p.evaluate(async () => { await carregarDjenSem(); visao = "novidades"; render(); });
  await p.waitForTimeout(300);
  const tela = await p.textContent("#conteudo-meio");
  conf("INT-13: novidade do DJEN aparece com o rótulo", tela.includes("📜 DJEN") && tela.includes("Sentença julgada procedente"));
  conf("INT-05: intimação sem caso aparece com Vincular e Ignorar", tela.includes("DJEN sem caso no CRM (1)") && tela.includes("1000002-22.2026.8.26.0368"));
  conf("AUT-02: botão Buscar DJEN nas Novidades", tela.includes("Buscar DJEN"));
  conf("NAV-02: decisão tem Favorável e Contrária", tela.includes("Favorável") && tela.includes("Contrária"));
  const plano = await p.evaluate(() => [desfechoPlano("pat", "contraria", "2026-12-15"), desfechoPlano("crps", "contraria", "2026-12-15"), desfechoPlano("djen", "favoravel", "2026-12-15")]);
  conf("AUT-04: INSS contrário vai ao CRPS com 30 dias", plano[0].fase === "conselho" && plano[0].prazo === "2027-01-14" && plano[0].resultado === "indeferido");
  conf("CRPS contrário arma 30 dias sem mudar a lista", !plano[1].fase && plano[1].prazo === "2027-01-14");
  conf("favorável grava deferido sem prazo", plano[2].resultado === "deferido" && !plano[2].prazo);
  // registrar o desfecho contrário da novidade do INSS: confirma, grava caso, andamento e tarefa
  await p.evaluate(() => { registrarDesfecho("d0000000-0000-0000-0000-000000000002", "contraria"); });
  await p.waitForSelector("dialog.confirmar"); await p.click("dialog.confirmar button[value=sim]");
  await p.waitForTimeout(800);
  conf("desfecho grava resultado e fase do caso", posts.some(([m, u, b]) => m === "PATCH" && /\/casos\?id=eq\./.test(u) && /"resultado":"indeferido"/.test(b) && /"fase":"conselho"/.test(b)));
  const emDias = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);   // a ciência é o dia da execução, em Brasília
  conf("desfecho grava a anotação com a ciência e o prazo", posts.some(([m, u, b]) => m === "POST" && /\/andamentos/.test(u) && /Ciência em/.test(b) && b.includes(emDias(30).split("-").reverse().join("."))));
  conf("desfecho cria a tarefa do recurso", posts.some(([m, u, b]) => /andamento_tarefas/.test(u) && b.includes(`"lembrar_em":"${emDias(25)}"`)));
  const pl = await p.evaluate(() => desfechoPlano("pat", "semrecurso", "2026-12-15"));
  conf("F1332: Sem recurso grava indeferido sem tarefa nem prazo", pl.resultado === "indeferido" && pl.semTarefa && !pl.prazo && !pl.fase);
  conf("F1332: linha da decisão tem Sem recurso", tela.includes("Sem recurso"));
  await p.evaluate(() => { _djenFalhas = [{ id: "888", caso_id: FIX_CASO, tribunal: "TRF3", tipo: "Intimação", processo_fmt: "5000001-11.2026.4.03.6314", disponibilizada: "2026-12-10", texto: "Sentença" }]; render(); });
  const t2 = await p.textContent("#conteudo-meio");
  conf("F1332: falha de captura aparece com Conferida", t2.includes("DJEN sem movimento do portal (1)") && t2.includes("Conferida"));
  await p.evaluate(() => marcarDjen("888", "sem_recurso")); await p.waitForTimeout(200);
  conf("F1332: Sem recurso chama djen_marcar", posts.some(([m, u, b]) => /djen_marcar/.test(u) && /sem_recurso/.test(b)));
  // INT-06: recusa não grava e fica registrada
  await p.evaluate(() => { window.__r = consentirGravacao(null); });
  await p.waitForSelector("dialog.confirmar"); await p.click("dialog.confirmar button[value=nao]");
  const r = await p.evaluate(() => window.__r); await p.waitForTimeout(200);
  conf("INT-06: recusa devolve falso e registra a recusa", r === false && posts.some(([m, u, b]) => /consentimentos/.test(u) && /"aceito":false/.test(b)));
  for (const [n, v] of ok) console.log(`${v ? "PASSOU" : "FALHOU"}  ${n}`);
  console.log(`erros de console: ${erros.length ? erros.join(" | ") : "nenhum"}`);
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error("FALHA", e); process.exit(1); });
