// F1546 · auditoria de 29.12.2026: o clique vazio avisa, a tarefa solta é "Tarefa", o cartão sem destino não é botão,
// toda gravação atualiza o menu, a etapa automática não toma o Desfazer e a frase pronta tem Excluir
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const hojeSP = new Date().toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
const EU = FIX.colaboradores[0].id;
FIX.tarefas = [{ id: "t1546000-0000-4000-8000-000000000001", cliente_id: null, caso_id: null, titulo: "Renovar a anuidade", prazo: hojeSP, concluida: false, particular_de: null, colaborador_id: EU, criado_em: "2026-12-20T12:00:00Z" }];
FIX.frases_prontas = [{ id: "f1546000-0000-4000-8000-000000000001", texto: "Frase de teste", categoria: null }];
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
  const ok = []; const conf = (n, v, x) => ok.push([n, !!v, x]); const erros = [];
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (q.method() !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
  const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
  await p.goto("http://127.0.0.1:" + s.address().port + "/"); await p.waitForTimeout(2500);
  const avisoTx = () => p.evaluate(() => (document.getElementById("aviso") || {}).innerText || "");
  // 1 · tarefa solta, sem caso, no Planejado: selo Tarefa, não Lembrete
  const l1 = await p.evaluate(async () => { irPara("planejado"); await new Promise(r => setTimeout(r, 500));
    const el = document.querySelector('#conteudo-meio .cartao[data-tarefa="t1546000-0000-4000-8000-000000000001"]'); return el ? el.innerText : null; });
  conf("tarefa solta aparece no Planejado com o selo Tarefa", l1 && /Tarefa/.test(l1) && !/Lembrete/.test(l1), l1);
  // 2 · o menu acompanha a gravação feita fora da ficha
  const c0 = await p.evaluate(() => (document.querySelector('.lista-item[data-v="planejado"] .cont') || {}).innerText || "");
  await p.evaluate(() => concluirTarefaSolta("t1546000-0000-4000-8000-000000000001")); await p.waitForTimeout(900);
  const c1 = await p.evaluate(() => (document.querySelector('.lista-item[data-v="planejado"] .cont') || {}).innerText || "");
  conf("concluir fora da ficha muda o número do Planejado na hora", c0 !== c1, [c0, c1]);
  // 3 · clique vazio avisa
  for (const [rot, campo, fn, re] of [["Minhas Tarefas", "nt-titulo", "novaTarefa", /Escreva a tarefa/], ["Insumos", "ins-novo", "insIncluir", /Escreva o item/], ["Vendas", "nl-nome", "novoLead", /Escreva o nome/]]) {
    await p.evaluate(([c, f]) => { document.getElementById(c)?.remove(); const i = document.createElement("input"); i.id = c; document.body.appendChild(i); return window[f](); }, [campo, fn]);
    await p.waitForTimeout(150); const a = await avisoTx(); conf(`${rot}: Adicionar vazio avisa`, re.test(a), a);
  }
  // 4 · cartão do painel sem destino não é botão
  const k = await p.evaluate(() => [cartaoKpi("Concessões no mês", 3, "", "", "", ""), cartaoKpi("Vencidas", 2, "", "", "planejado", "")]);
  conf("KPI sem destino é div, com destino é botão", /^<div/.test(k[0].trim()) && !/abrir a lista/.test(k[0]) && /^<button/.test(k[1].trim()), k.map(x => x.slice(0, 60)));
  // 5 · a etapa automática espera o Desfazer de quem acabou de agir
  const d = await p.evaluate(async () => { let voltou = 0; avisoDesfazer("Caso excluído.", () => { voltou = 1; });
    const kk = D.casos[0]; avisarDecisoesNaEtapa([{ k: kk, antes: { etapa: kk.etapa || null }, andId: null }]);
    await new Promise(r => setTimeout(r, 300)); const tx = document.getElementById("aviso").innerText; await desfazerAgora(); return { tx, voltou }; });
  conf("a etapa automática não toma o Desfazer", /Caso excluído/.test(d.tx) && d.voltou === 1, d);
  // 6 · a frase pronta tem Excluir, com Desfazer
  const f = await p.evaluate(async () => { const h = lbFormHtml(D.casos[0].id); await excluirFrase("f1546000-0000-4000-8000-000000000001", D.casos[0].id); return { h: /excluirFrase\('f1546/.test(h), n: D.frases.length, a: document.getElementById("aviso").innerText }; });
  conf("frase pronta: botão Excluir e Desfazer", f.h && f.n === 0 && /Frase excluída/.test(f.a), f);
  // 7 · prospecto de Vendas e tarefa pessoal se editam, com Desfazer
  const e7 = await p.evaluate(async () => { D.leads = [{ id: "l1546", nome: "Prospecto Teste", telefone: null, etapa: "novo" }];
    const pp = window.pedirPc; window.pedirPc = async () => ({ nome: "Prospecto Corrigido", telefone: "5500000000046", beneficio_interesse: "" });
    irPara("vendas"); await new Promise(r => setTimeout(r, 300)); const tem = !!document.querySelector('[onclick="editarLead(\'l1546\')"]');
    await editarLead("l1546"); window.pedirPc = pp; return { tem, nome: D.leads[0].nome, a: document.getElementById("aviso").innerText }; });
  conf("Vendas: Editar no cartão grava e oferece Desfazer", e7.tem && e7.nome === "Prospecto Corrigido" && /Prospecto alterado/.test(e7.a), e7);
  conf("tarefa pessoal tem Editar no painel", fs.readFileSync(path.join(__dirname, "app.html"), "utf8").includes('data-pc="renomear"'));
  conf("sem erro de página", !erros.length, erros);
  ok.forEach(([t, v, x]) => console.log((v ? "PASSOU  " : "FALHOU  ") + t + (v || x === undefined ? "" : "  → " + JSON.stringify(x))));
  console.log("\n" + ok.filter(x => x[1]).length + "/" + ok.length + " passaram");
  await nav.close(); s.close(); process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
