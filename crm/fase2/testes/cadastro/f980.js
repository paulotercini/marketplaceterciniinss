// F980 · propostas 3, 4 e 5 da análise dos vídeos de 01.12.2026: a decisão nova atualiza a etapa com Desfazer,
// o resumo sem gerar com o artigo certo e a manifestação sobre os esclarecimentos do perito no catálogo
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_CHEIO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";

const escritas = [];
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
  }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url(), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    if (m !== "GET") { escritas.push(m + " " + t); return rota.fulfill({ status: 200, contentType: "application/json", body: m === "POST" ? JSON.stringify([{ id: "and-f980", texto: "x" }]) : "[]" }); }
    let corpo = FIX[t] || [];
    const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
    if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED/.test(m.text())) erros.push("console: " + m.text()); });
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  // proposta 3 · a decisão nova atualiza a etapa desatualizada, com andamento e Desfazer
  const r3 = await p.evaluate(async (caso) => {
    const k = D.casoPorId.get(caso), out = {};
    out.criterio = [etapaPorDecisao({etapa:"julgado", velha:true}), etapaPorDecisao({etapa:"sentença publicada", velha:true}),
      etapaPorDecisao({etapa:"decidido", velha:true}), etapaPorDecisao({etapa:"em pauta", velha:true}),
      etapaPorDecisao({etapa:"julgado", velha:false}), etapaPorDecisao({etapa:"julgado", velha:true, mover:"pagamento"}),
      etapaPorDecisao({etapa:"julgado", velha:true, fora:true})];
    k.etapa = "em pauta"; k.trilha = {velha:{etapa:"em pauta", proposta:"julgado", data:"2026-11-26"}};
    const f = await aplicarDecisaoNaEtapa(k, {etapa:"julgado", velha:true, fase:"conselho", data:"2026-11-26", por:"pelo acórdão no e-Recursos"});
    out.depois = k.etapa; out.semMarca = !(k.trilha||{}).velha; out.andId = f && f.andId;
    avisarDecisoesNaEtapa([f]);
    out.aviso = (document.getElementById("aviso")||{}).textContent || "";
    await desfazerAgora();
    out.voltou = k.etapa; out.marcaVoltou = !!((k.trilha||{}).velha);
    return out;
  }, CASO1);
  conf("só a decisão (decidido, julgado, sentença) da mesma fase atualiza sozinha", JSON.stringify(r3.criterio) === JSON.stringify([true,true,true,false,false,false,false]));
  conf("a etapa vai a julgado e perde a marca de desatualizada", r3.depois === "julgado" && r3.semMarca);
  conf("grava o caso e o andamento curto", escritas.includes("PATCH casos") && escritas.includes("POST andamentos") && r3.andId === "and-f980");
  conf("o aviso diz que a decisão atualizou a etapa e oferece Desfazer", /Etapa atualizada pela decisão/.test(r3.aviso) && /desfazer/i.test(r3.aviso));
  conf("Desfazer devolve a etapa e a marca", r3.voltou === "em pauta" && r3.marcaVoltou && escritas.includes("DELETE andamentos"));

  // proposta 4 · o resumo sem gerar não monta mais "Pelo pedido da recurso ordinário."
  const r4 = await p.evaluate(() => [rsArt("Recurso ordinário"), rsArt("Recurso especial"), rsArt("Petição inicial e emenda"),
    document.documentElement.innerHTML.includes("Pelo pedido da")]);
  conf("o artigo segue a peça (do recurso, da petição)", r4[0] === "do" && r4[1] === "do" && r4[2] === "da" && !r4[3]);

  // proposta 5 · o catálogo tem a manifestação sobre os esclarecimentos do perito
  const r5 = await p.evaluate(() => PRAZOS_CATALOGO.find(x => x.id === "escl"));
  conf("catálogo: esclarecimentos do perito em 5 dias úteis (art. 218, § 3º)", r5 && r5.n === 5 && r5.uteis && /218, § 3º/.test(r5.base));

  conf("sem erro de página", !erros.length);
  for (const [n, v] of ok) console.log(`${v ? "ok  " : "FALHOU"}  ${n}`);
  if (erros.length) console.log(erros.join("\n"));
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  console.log(`${ok.length - ok.filter(([, v]) => !v).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error("FALHA", e); process.exit(1); });
