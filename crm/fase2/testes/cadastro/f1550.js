// F1550 · o processo pelos atrasados e a prorrogação no INSS no mesmo caso: cartão próprio, perícia, nova DCB e a segunda linha do tempo
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, CLI_CHEIO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co", K = FIX.casos[0].id;
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
const br = iso => iso.split("-").reverse().join("/");
const P0 = `5000001-02.${dia(-250).slice(0, 4)}.4.03.6314`;
const K0 = { titulo: "Auxílio por incapacidade temporária", beneficio: "Auxílio por incapacidade temporária", especie: "B31", fase: "inss", etapa: "decidido", resultado: "deferido", decisao_em: dia(-130),
  nb: "1112223334", der: dia(-450), dib: null, dcb: dia(15), dcb_prorrogar_em: null, dcb_prorrogacao_pedida: false, ajuizado_em: dia(-250), processo: P0, processos: [{ numero: P0, nosso: true }],
  crps_nups: [], crps: [], pat: {}, ro_protocolado_em: null, re_protocolado_em: null, trilha: { cartoes: { judicial: true } }, ronda: {}, datajud: null };
Object.assign(FIX.casos[0], K0); FIX.eventos = []; FIX.pagamentos = [];
const A = (n, texto, o = {}) => ({ id: `e0000000-0000-4000-8000-${String(500 - n).padStart(12, "0")}`, caso_id: K, autor_id: FIX.colaboradores[0].id, texto, origem: "todo", origem_id: null, criado_em: dia(n) + "T12:00:00-03:00", publico: false, excluir: false, ...o });
const mov = (n, t) => A(n, `PJe (1º grau): ${t} — em ${br(dia(n)).replace(/\//g, ".")} 10:00 — PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL ${P0}`, { origem: "pje", origem_id: `mov:${P0.replace(/\D/g, "")}:${dia(n)}T10:00:x${-n}`, autor_id: null });
FIX.andamentos = [mov(-249, "Distribuído por sorteio"), mov(-145, "Homologada a Transação · 📎 Sentença"), mov(-144, "Transitado em Julgado em " + br(dia(-144))), A(-143, "Benefício foi implantado com DCB em " + br(dia(15)) + "."),
  mov(-140, "Evoluída a classe de PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL (436) para CUMPRIMENTO DE SENTENÇA CONTRA A FAZENDA PÚBLICA (12078)"), mov(-41, "Requisição de pagamento de pequeno valor preparada para envio · 📎 Ofício Requisitório de RPV")];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 1600, height: 1150 }, deviceScaleFactor: 2 });
  const ok = []; const conf = (t, v, x) => ok.push([t, !!v, x]); const erros = [], patches = [], posts = [];
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (q.method() === "PATCH") patches.push(q.postData());
    if (q.method() === "POST" && /\/(eventos|andamentos)/.test(u)) { const b = { id: "f0000000-0000-4000-8000-00000000000" + posts.length, criado_em: new Date().toISOString(), status: "agendada", ...JSON.parse(q.postData()) }; posts.push(b); return rota.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify([b]) }); }
    if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
  const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
  await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForTimeout(2500);
  const abrir = async () => { await p.evaluate(([c, k]) => { abrirFicha(c).then(() => { casoSel = k; abaAtiva = 2; repintarFicha(); }); }, [CLI_CHEIO, K]); await p.waitForTimeout(1200); };
  const foto = n => p.screenshot({ path: path.join(process.argv[2] || "/tmp", n + ".png") });
  const card = () => p.locator(".db-prorrog").innerText().catch(() => "").then(t => t.replace(/\s+/g, " "));
  const muda = c => p.evaluate(([k, x]) => { Object.assign(D.casoPorId.get(k), x); }, [K, c]);
  const m = () => p.evaluate(k => { const m = modeloTempo(D.casoPorId.get(k), false); return { at: (m.S[m.at] || {}).f, fut: m.S.filter(x => x.fut).map(x => x.f), S: m.S.filter(x => !x.fut).map(x => x.f), st: m.pr && m.pr.st, mc: m.mc.filter(x => x.fr).map(x => x.s) }; }, K);
  await abrir(); await p.evaluate(() => document.querySelector(".db-prorrog")?.scrollIntoView({ block: "end" })); await foto("f1550-abrir");
  conf("o cartão da prorrogação está aceso, com o prazo até a véspera", /Prorrogação no INSS/i.test(await card()) && (await card()).includes("até " + br(dia(14))), await card());
  conf("o cartão do Judicial continua ao lado", await p.locator(".db-and.jud").count() >= 1);
  const m1 = await m();
  conf("a fase atual é a do processo; Conselho e Implantação não estão a vir", m1.at === "judicial" && m1.fut.join() === "honorarios" && m1.S.join() === "inss,judicial" && m1.mc.includes("Implant."), m1);
  conf("a segunda linha e a DCB em vermelho estão na linha do tempo", await p.locator(".ltc .ltc-fr").count() === 1 && /DCB/.test(await p.locator(".ltc ltc-datas").innerText()));
  conf("a altura da linha do tempo não mudou", await p.evaluate(() => document.querySelector(".ltc.jn-l").offsetHeight) === 76);
  await p.click(".db-prorrog button:text-is(\"Requerida\")"); await p.waitForTimeout(900);
  conf("Requerida grava a data e pede a perícia", (await m()).st === "pedida" && patches.some(x => /"pedida_em"/.test(x)) && /Perícia/.test(await card()), await card());
  await p.click(".db-prorrog button:text-is(\"Perícia\")"); await p.fill("#pp-data", dia(20)); await p.fill("#pp-local", "Rua Teste, 1, Monte Alto"); await p.click("#per-locais-pp + button"); await p.waitForTimeout(900);
  conf("a perícia entra na agenda como do INSS e aparece no cartão e na linha", (await card()).includes("Perícia em " + br(dia(20))) && posts.some(x => x.tipo === "Perícia") && (await m()).mc.includes("Perícia"), [await card(), await m()]);
  await foto("f1550-pericia");
  await p.click(".db-prorrog button:text-is(\"Negado\")"); await p.waitForTimeout(300); await p.click("#pp-neg + button"); await p.waitForTimeout(1500);
  conf("a negativa traz o prazo do recurso e cria a anotação com a tarefa", (await card()).includes(br(dia(30))) && posts.some(x => /Prorrogação negada/.test(x.texto || "")), await card());
  await p.click(".db-prorrog button:text-is(\"Prorrogado\")"); await p.fill("#pp-dcb", dia(135)); await p.click("#pp-dcb + button"); await p.waitForTimeout(1500);
  conf("a nova DCB recomeça a prorrogação", (await m()).st === "espera" && (await card()).includes(br(dia(120))), await card());
  await foto("f1550-nova");
  await muda({ trilha: { cartoes: { judicial: true, inss: false } } }); await abrir();
  conf("desligado o cartão INSS, o da prorrogação sai", await p.locator(".db-prorrog").count() === 0);
  await muda({ trilha: {}, dcb: null }); await abrir();
  conf("sem DCB não há frente nem segunda linha", await p.locator(".db-prorrog, .ltc-fr").count() === 0);
  conf("sem erro de página", !erros.length, erros);
  ok.forEach(([t, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + t + (v || x === undefined ? "" : "  → " + JSON.stringify(x))));
  console.log("\n" + ok.filter(x => x[1]).length + "/" + ok.length + " passaram");
  await nav.close(); s.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
