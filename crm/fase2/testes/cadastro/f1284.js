// F1284 · conversa lida mas sem resposta da equipe continua em Novas (pedido do Paulo, 14.12.2026): a cortesia depois
// de uma resposta humana vai a Minhas; a pergunta lida e não respondida, ou a conversa que ninguém respondeu desde que abriu, fica em Novas. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, EU } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const ha = min => new Date(Date.now() - min * 60000).toISOString();
const Z = n => `d1284000-0000-0000-0000-00000000000${n}`;
const base = { atendente_id: EU, status: "aberta", nao_lidas: 0 };
const T = {
  zap_conversas: [
    { ...base, id: Z(1), telefone: "5500000000011", chave: "11", nome_perfil: "Cliente Sem Resposta", criado_em: ha(300), ultima_em: ha(200), ultimo_texto: "Ok", ultima_entrada_em: ha(200), ultima_resposta_em: ha(90000) },
    { ...base, id: Z(2), telefone: "5500000000012", chave: "12", nome_perfil: "Cliente Cortesia", criado_em: ha(300), ultima_em: ha(100), ultimo_texto: "Tá bom", ultima_entrada_em: ha(100), ultima_resposta_em: ha(110) },
    { ...base, id: Z(3), telefone: "5500000000013", chave: "13", nome_perfil: "Cliente Pergunta", criado_em: ha(300), ultima_em: ha(100), ultimo_texto: "E a parcela do mês que vem?", ultima_entrada_em: ha(100), ultima_resposta_em: ha(110) },
    { ...base, id: Z(5), telefone: "5500000000015", chave: "15", nome_perfil: "Cliente Antigo", criado_em: ha(30000), ultima_em: ha(20000), ultimo_texto: "Alguma novidade?", ultima_entrada_em: ha(20000), ultima_resposta_em: ha(25000) },
    { ...base, id: Z(4), telefone: "5500000000014", chave: "14", nome_perfil: "Cliente Respondido", criado_em: ha(300), ultima_em: ha(50), ultimo_texto: "Até amanhã", ultima_entrada_em: ha(60), ultima_resposta_em: ha(50) },
  ],
};
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ok = []; const conf = (n, v) => ok.push([n, !!v]); const erros = [];
  for (const [larg, alt, rot] of [[1440, 1000, "computador"]]) {
    if (rot === "colaborador") FIX.colaboradores[0] = { ...FIX.colaboradores[0], papel: "colaborador", cargo: "estagiario", gestor_zap: false };
    const ctx = await nav.newContext({ viewport: { width: larg, height: alt } });
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
    }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => {
      const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (m !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(T[t] || FIX[t] || []) });
    });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
    await p.waitForSelector("#app.logado");
    await p.waitForFunction(() => typeof D !== "undefined" && Array.isArray(D.casos) && D.colPorId && D.colPorId.size > 0);
    await p.evaluate(() => { zapFiltro = "novas"; irPara("whatsapp"); });
    await p.waitForSelector(".zl-filas button");
    const abas = await p.$$eval(".zl-filas button", bs => bs.map(b => [b.dataset.zf, b.title, b.scrollWidth <= b.clientWidth + 1]));
    const lista = async f => { await p.click(`.zl-filas [data-zf="${f}"]`); await p.waitForTimeout(150); return p.textContent(".zl-lista"); };
    const nv = await lista("novas"), mi = await lista("minhas");
    conf("lida e ninguém respondeu desde que abriu: fica em Novas, mesmo com Ok no fim", nv.includes("Cliente Sem Resposta") && !mi.includes("Cliente Sem Resposta"));
    conf("pergunta lida depois da resposta: fica em Novas", nv.includes("Cliente Pergunta") && !mi.includes("Cliente Pergunta"));
    conf("cortesia depois da resposta: vai a Minhas", mi.includes("Cliente Cortesia") && !nv.includes("Cliente Cortesia"));
    conf("pergunta com mais de 7 dias não lota Novas", mi.includes("Cliente Antigo") && !nv.includes("Cliente Antigo"));
    conf("F1285 · faixa em Minhas conta a conversa parada há mais de 7 dias", /1 conversa sem resposta da equipe há mais de 7 dias/.test(await p.textContent(".zl-semresp")));
    await p.click(".zl-semresp"); await p.waitForTimeout(150);
    const sr = await p.textContent(".zl-lista");
    conf("F1285 · Ver lista só a parada", sr.includes("Cliente Antigo") && !sr.includes("Cliente Cortesia") && !sr.includes("Cliente Respondido"));
    conf("respondida depois da última mensagem: vai a Minhas", mi.includes("Cliente Respondido") && !nv.includes("Cliente Respondido"));
    await ctx.close();
  }
  conf("sem erro de página", !erros.length);
  await nav.close(); s.close();
  let falhou = 0;
  for (const [n, v] of ok) { console.log((v ? "ok   " : "FALHA ") + n); if (!v) falhou++; }
  if (erros.length) console.log(erros.join("\n"));
  console.log(`${ok.length - falhou}/${ok.length}`);
  process.exit(falhou ? 1 : 0);
})();
